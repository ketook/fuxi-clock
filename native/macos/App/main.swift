import AppKit
import WebKit
import ServiceManagement
import ObjectiveC
import CoreGraphics


// 关闭 WebKit 遮挡检测，避免屏保/桌面层级下 WebView 渲染暂停或黑屏
private func disableWebViewOcclusion(_ web: WKWebView) {
    let sel = Selector(("_setWindowOcclusionDetectionEnabled:"))
    guard web.responds(to: sel) else { return }
    typealias Fn = @convention(c) (AnyObject, Selector, ObjCBool) -> Void
    let imp = class_getMethodImplementation(WKWebView.self, sel)
    unsafeBitCast(imp, to: Fn.self)(web, sel, ObjCBool(false))
}

private func makeFuxiConfig() -> WKWebViewConfiguration {
    let config = WKWebViewConfiguration()
    config.preferences.setValue(true, forKey: "developerExtrasEnabled")
    let vis = WKUserScript(source: """
    (function(){
      try {
        Object.defineProperty(Document.prototype, "visibilityState", {get:function(){return "visible";}, configurable:true});
        Object.defineProperty(Document.prototype, "hidden", {get:function(){return false;}, configurable:true});
      } catch(e) {}
    })();
    """, injectionTime: .atDocumentStart, forMainFrameOnly: false)
    config.userContentController.addUserScript(vis)
    let chrome = WKUserScript(source: "document.addEventListener('contextmenu', e => e.preventDefault());",
                              injectionTime: .atDocumentEnd, forMainFrameOnly: false)
    config.userContentController.addUserScript(chrome)
    return config
}

final class WallpaperWindow: NSWindow {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

final class AppDelegate: NSObject, NSApplicationDelegate, NSMenuDelegate {
    var windows: [WallpaperWindow] = []
    var enabled = true
    var statusItem: NSStatusItem!
    var toggleItem: NSMenuItem!
    var previewWindow: NSWindow?
    var previewMonitor: Any?
    var saverOverlayWindows: [NSWindow] = []
    var saverWatchdog: Timer?
    var idleTimer: Timer?
    var overlayFromSystem = false
    var manualSaverActive = false
    var overlayStartAt = Date()
    var lastSaverReload = Date()
    var staleChecks: [NSWindow: Int] = [:]
    var screensDebounce: Timer?
    let webRootName = "web"

    // 关闭预览窗口或任意普通窗口时不退出应用（仅「退出伏羲钟」菜单项可退出）
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { false }

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)
        setupMenu()
        setupActivityWatch()
        try? SMAppService.mainApp.register()
        buildWindows()
        NotificationCenter.default.addObserver(self, selector: #selector(screensChanged),
                                               name: NSApplication.didChangeScreenParametersNotification, object: nil)
        // 系统屏保启动/结束时由 .saver 插件发来通知，由 App 在所有屏幕铺同款钟面
        let dc = DistributedNotificationCenter.default()
        dc.addObserver(self, selector: #selector(systemSaverDidStart),
                       name: Notification.Name("com.ketoo.fuxiclock.saverStart"), object: nil)
        dc.addObserver(self, selector: #selector(systemSaverDidStop),
                       name: Notification.Name("com.ketoo.fuxiclock.saverStop"), object: nil)
    }

    func webRoot() -> URL? {
        guard let res = Bundle.main.resourceURL else { return nil }
        return res.appendingPathComponent(webRootName, isDirectory: true)
    }

    func setupMenu() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        if let btn = statusItem.button {
            if let img = NSImage(systemSymbolName: "clock", accessibilityDescription: "伏羲钟") {
                img.isTemplate = true
                btn.image = img
                btn.imagePosition = .imageLeading
            }
            btn.title = "伏羲钟"
        }
        let menu = NSMenu()
        menu.delegate = self
        toggleItem = NSMenuItem(title: "显示桌面动态壁纸", action: #selector(toggleWallpaper), keyEquivalent: "")
        toggleItem.target = self
        menu.addItem(toggleItem)
        let reloadItem = NSMenuItem(title: "刷新壁纸", action: #selector(reloadWallpaper), keyEquivalent: "r")
        reloadItem.target = self
        menu.addItem(reloadItem)
        menu.addItem(.separator())
        let previewItem = NSMenuItem(title: "预览屏保", action: #selector(openSaverPreview), keyEquivalent: "p")
        previewItem.target = self
        menu.addItem(previewItem)
        let folderItem = NSMenuItem(title: "打开系统屏保设置…", action: #selector(openSaverSettings), keyEquivalent: "")
        folderItem.target = self
        menu.addItem(folderItem)
        let revealItem = NSMenuItem(title: "在访达中显示屏保文件", action: #selector(revealSaverFile), keyEquivalent: "")
        revealItem.target = self
        menu.addItem(revealItem)
        let nowItem = NSMenuItem(title: "立即进入屏保", action: #selector(startIdleSaverNow), keyEquivalent: "")
        nowItem.target = self
        menu.addItem(nowItem)
        menu.addItem(.separator())
        let aboutItem = NSMenuItem(title: "关于伏羲钟…", action: #selector(showAbout), keyEquivalent: "")
        aboutItem.target = self
        menu.addItem(aboutItem)
        let quitItem = NSMenuItem(title: "退出伏羲钟", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        menu.addItem(quitItem)
        statusItem.menu = menu
    }

    func buildWindows() {
        for w in windows { w.orderOut(nil); w.close() }
        windows.removeAll()
        guard let root = webRoot() else { return }
        let index = root.appendingPathComponent("index.html")
        for screen in NSScreen.screens {
            let w = WallpaperWindow(contentRect: screen.frame, styleMask: [.borderless], backing: .buffered, defer: false, screen: screen)
            w.level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopWindow)))
            w.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenAuxiliary]
            w.isOpaque = true
            w.backgroundColor = NSColor(calibratedRed: 0.04, green: 0.07, blue: 0.1, alpha: 1)
            w.hasShadow = false
            w.ignoresMouseEvents = true
            w.isReleasedWhenClosed = false
            w.setFrame(screen.frame, display: true)

            let config = makeFuxiConfig()
            let web = WKWebView(frame: w.contentView!.bounds, configuration: config)
            web.autoresizingMask = [.width, .height]
            web.setValue(false, forKey: "drawsBackground")
            disableWebViewOcclusion(web)
            w.contentView?.addSubview(web)
            // 壁纸模式带上 ?wallpaper=1：页面据此显示左侧信息卡片；屏保与预览保持极简全屏
            let wpURL = URL(string: index.absoluteString + "?wallpaper=1") ?? index
            web.loadFileURL(wpURL, allowingReadAccessTo: root)
            if enabled { w.orderFrontRegardless() }
            windows.append(w)
        }
    }

    @objc func screensChanged() {
        // 显示器插拔/分辨率变化会连续发多次通知，去抖后重建，避免连续闪屏
        screensDebounce?.invalidate()
        screensDebounce = Timer.scheduledTimer(withTimeInterval: 0.6, repeats: false) { [weak self] _ in
            self?.buildWindows()
        }
    }

    @objc func toggleWallpaper() {
        enabled.toggle()
        toggleItem.title = enabled ? "隐藏桌面动态壁纸" : "显示桌面动态壁纸"
        for w in windows {
            if enabled { w.orderFrontRegardless() } else { w.orderOut(nil) }
        }
    }

    @objc func reloadWallpaper() { buildWindows() }

    func endSaverPreview() {
        if let m = previewMonitor { NSEvent.removeMonitor(m); previewMonitor = nil }
        if let w = previewWindow { w.orderOut(nil); w.close(); previewWindow = nil }
    }

    @objc func openSaverPreview() {
        // 以全屏窗口直接预览同款页面（不依赖系统屏保设置）
        endSaverPreview()
        if let root = webRoot() {
            let index = root.appendingPathComponent("index.html")
            let win = NSWindow(contentRect: NSScreen.main?.frame ?? NSRect(x: 0, y: 0, width: 1440, height: 900),
                               styleMask: [.borderless], backing: .buffered, defer: false)
            win.isReleasedWhenClosed = false
            win.level = .screenSaver
            win.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
            let cfg = makeFuxiConfig()
            let web = WKWebView(frame: win.contentView!.bounds, configuration: cfg)
            web.autoresizingMask = [.width, .height]
            web.setValue(false, forKey: "drawsBackground")
            disableWebViewOcclusion(web)
            win.contentView?.addSubview(web)
            web.loadFileURL(index, allowingReadAccessTo: root)
            win.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            previewWindow = win
            // 任意按键或点击退出预览（只关闭预览窗口，不退出伏羲钟）
            previewMonitor = NSEvent.addLocalMonitorForEvents(matching: [.keyDown, .leftMouseDown]) { [weak self] ev in
                self?.endSaverPreview()
                return nil
            }
        }
    }

    // ---------------- 系统屏保联动：在所有屏幕显示同款钟面 ----------------
    @objc func systemSaverDidStart() {
        DispatchQueue.main.async {
            self.overlayFromSystem = true
            self.showSaverOverlay()
        }
    }

    @objc func systemSaverDidStop() {
        DispatchQueue.main.async {
            self.overlayFromSystem = false
            if !self.manualSaverActive { self.hideSaverOverlay() }
        }
    }

    func hideSaverOverlay() {
        saverWatchdog?.invalidate()
        saverWatchdog = nil
        for w in saverOverlayWindows {
            w.orderOut(nil)
            w.close()
        }
        saverOverlayWindows.removeAll()
    }

    private func dismissSaver() {
        if manualSaverActive || overlayFromSystem {
            CGDisplayShowCursor(kCGNullDirectDisplay)
        }
        manualSaverActive = false
        overlayFromSystem = false
        hideSaverOverlay()
    }

    func showSaverOverlay() {
        if !saverOverlayWindows.isEmpty { return }
        overlayStartAt = Date()
        endSaverPreview()
        guard let root = webRoot() else { return }
        let index = root.appendingPathComponent("index.html")
        let saverLevel = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.screenSaverWindow)) + 100)
        for screen in NSScreen.screens {
            let win = NSWindow(contentRect: screen.frame, styleMask: [.borderless],
                               backing: .buffered, defer: false)
            win.isReleasedWhenClosed = false
            win.level = saverLevel
            win.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenAuxiliary]
            win.isOpaque = true
            win.backgroundColor = NSColor(calibratedRed: 0.043, green: 0.078, blue: 0.125, alpha: 1)
            win.hasShadow = false
            win.ignoresMouseEvents = true
            let cfg = makeFuxiConfig()
            let web = WKWebView(frame: win.contentView!.bounds, configuration: cfg)
            web.autoresizingMask = [.width, .height]
            web.setValue(false, forKey: "drawsBackground")
            disableWebViewOcclusion(web)
            win.contentView?.addSubview(web)
            web.loadFileURL(index, allowingReadAccessTo: root)
            win.orderFrontRegardless()
            saverOverlayWindows.append(win)
        }
        // 看门狗：只检测页面心跳，不依赖系统屏保进程是否存活
        // （macOS 26 宿主可能异常退出，此时覆盖层仍应保持显示直到用户有输入）
        saverWatchdog = Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in
            guard let self = self, !self.saverOverlayWindows.isEmpty else { return }
            // 若某个屏幕的 WebView 被系统挂起（心跳停滞），自动重载恢复呼吸动画
            for w in self.saverOverlayWindows {
                guard let web = w.contentView?.subviews.first as? WKWebView else { continue }
                web.evaluateJavaScript("window.__fuxiHeartbeat || 0") { result, _ in
                    let ts = (result as? NSNumber)?.doubleValue ?? 0
                    let now = Date().timeIntervalSince1970 * 1000
                    if ts == 0 || now - ts > 6000 {
                        let cnt = (self.staleChecks[w] ?? 0) + 1
                        self.staleChecks[w] = cnt
                        // 连续两次检测停滞且距上次重载超过 15 秒才重载，避免休眠唤醒时频繁闪屏
                        if cnt >= 2 && Date().timeIntervalSince(self.lastSaverReload) > 15 {
                            self.staleChecks[w] = 0
                            self.lastSaverReload = Date()
                            web.reload()
                        }
                    } else { self.staleChecks[w] = 0 }
                }
            }
        }
    }

    // ---------------- 系统屏保兼容：等待时间/密码/多屏均由系统设置管理 ----------------
    // 仅在用户移动鼠标或按键时收起覆盖层（防止系统屏保宿主异常时不唤醒）
    private func setupActivityWatch() {
        idleTimer = Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { [weak self] _ in
            guard let self = self else { return }
            if self.saverOverlayWindows.isEmpty { return }
            if Date().timeIntervalSince(self.overlayStartAt) < 1.5 { return }
            let anyInput = CGEventType(rawValue: 0xFFFFFFFF)!
            let idle = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: anyInput)
            if idle < 1.5 { self.dismissSaver() }
        }
    }

    @objc func startIdleSaverNow() {
        manualSaverActive = true
        CGDisplayHideCursor(kCGNullDirectDisplay)
        showSaverOverlay()
    }

    func menuWillOpen(_ menu: NSMenu) {
        toggleItem.title = enabled ? "隐藏桌面动态壁纸" : "显示桌面动态壁纸"
    }

    @objc func showAbout() {
        NSApp.activate(ignoringOtherApps: true)
        let ver = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.2.1"
        let alert = NSAlert()
        alert.icon = NSApp.applicationIconImage
        alert.messageText = "伏羲钟 · 望舒月鉴"
        alert.informativeText = """
        版本 \(ver) · 动态桌面与屏保
        依张远山《伏羲之道》伏羲卦序复原的先天六十四卦历法钟：六十四卦值日、二十四节气、七十二候、真实月相。

        官方网站：https://www.fuxiclock.com
        © 2026 可途科技 保留所有权利
        """
        alert.addButton(withTitle: "访问官方网站")
        alert.addButton(withTitle: "关闭")
        if alert.runModal() == .alertFirstButtonReturn, let url = URL(string: "https://www.fuxiclock.com") {
            NSWorkspace.shared.open(url)
        }
    }

    @objc func openSaverSettings() {
        // macOS Ventura 起屏保与墙纸合并为「墙纸」设置面板；旧系统仍用独立屏保面板
        let modern = URL(string: "x-apple.systempreferences:com.apple.Wallpaper-Settings.extension")
        let legacy = URL(string: "x-apple.systempreferences:com.apple.Screen-Saver-Settings.extension")
        let fm = FileManager.default
        if fm.fileExists(atPath: "/System/Library/ExtensionKit/Extensions/Wallpaper.appex"), let u = modern {
            NSWorkspace.shared.open(u)
        } else if let u = legacy {
            NSWorkspace.shared.open(u)
        } else if let app = NSWorkspace.shared.urlForApplication(withBundleIdentifier: "com.apple.systempreferences") {
            NSWorkspace.shared.open(app)
        }
    }

    @objc func revealSaverFile() {
        let paths = ["/Library/Screen Savers/伏羲钟屏保.saver", "/System/Library/Screen Savers/伏羲钟屏保.saver"]
        for p in paths where FileManager.default.fileExists(atPath: p) {
            NSWorkspace.shared.activateFileViewerSelecting([URL(fileURLWithPath: p)])
            return
        }
        NSWorkspace.shared.open(URL(fileURLWithPath: "/Library/Screen Savers"))
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.run()
