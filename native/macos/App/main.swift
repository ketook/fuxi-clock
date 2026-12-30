import AppKit
import WebKit
import ServiceManagement

final class WallpaperWindow: NSWindow {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

final class AppDelegate: NSObject, NSApplicationDelegate, NSMenuDelegate {
    var windows: [WallpaperWindow] = []
    var enabled = true
    var statusItem: NSStatusItem!
    var toggleItem: NSMenuItem!
    let webRootName = "web"

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)
        setupMenu()
        try? SMAppService.mainApp.register()
        buildWindows()
        NotificationCenter.default.addObserver(self, selector: #selector(screensChanged),
                                               name: NSApplication.didChangeScreenParametersNotification, object: nil)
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
        let folderItem = NSMenuItem(title: "在系统设置中打开屏保选项…", action: #selector(openSaverSettings), keyEquivalent: "")
        folderItem.target = self
        menu.addItem(folderItem)
        menu.addItem(.separator())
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

            let config = WKWebViewConfiguration()
            config.preferences.setValue(true, forKey: "developerExtrasEnabled")
            let web = WKWebView(frame: w.contentView!.bounds, configuration: config)
            web.autoresizingMask = [.width, .height]
            web.setValue(false, forKey: "drawsBackground")
            let userScript = WKUserScript(source: "document.addEventListener('contextmenu', e => e.preventDefault());",
                                          injectionTime: .atDocumentEnd, forMainFrameOnly: false)
            config.userContentController.addUserScript(userScript)
            w.contentView?.addSubview(web)
            web.loadFileURL(index, allowingReadAccessTo: root)
            if enabled { w.orderFrontRegardless() }
            windows.append(w)
        }
    }

    @objc func screensChanged() { buildWindows() }

    @objc func toggleWallpaper() {
        enabled.toggle()
        toggleItem.title = enabled ? "隐藏桌面动态壁纸" : "显示桌面动态壁纸"
        for w in windows {
            if enabled { w.orderFrontRegardless() } else { w.orderOut(nil) }
        }
    }

    @objc func reloadWallpaper() { buildWindows() }

    @objc func openSaverPreview() {
        // 以全屏窗口直接预览同款页面（不依赖系统屏保设置）
        if let root = webRoot() {
            let index = root.appendingPathComponent("index.html")
            let win = NSWindow(contentRect: NSScreen.main?.frame ?? NSRect(x: 0, y: 0, width: 1440, height: 900),
                               styleMask: [.borderless], backing: .buffered, defer: false)
            win.level = .screenSaver
            win.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
            let cfg = WKWebViewConfiguration()
            let web = WKWebView(frame: win.contentView!.bounds, configuration: cfg)
            web.autoresizingMask = [.width, .height]
            win.contentView?.addSubview(web)
            web.loadFileURL(index, allowingReadAccessTo: root)
            win.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            // 任意按键或点击退出预览
            NSEvent.addLocalMonitorForEvents(matching: [.keyDown, .leftMouseDown]) { ev in
                win.close()
                return ev
            }
        }
    }

    @objc func openSaverSettings() {
        if let url = URL(string: "x-apple.systempreferences:com.apple.Screen-Saver-Settings.extension") {
            NSWorkspace.shared.open(url)
        }
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.run()
