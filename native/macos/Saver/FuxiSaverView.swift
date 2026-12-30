import ScreenSaver
import AppKit

/// 轻量系统屏保插件：
/// macOS 26 的 legacyScreenSaver 宿主对 WKWebView 屏保存在黑屏/副屏不刷新等系统级缺陷，
/// 因此插件本身不再嵌入 WebView，只负责响应系统屏保的启动/停止事件，
/// 由常驻的「伏羲钟.app」在所有屏幕铺同款钟面。这样系统设置里的等待时间、
/// 预览、密码锁屏、多显示器等属性全部保持系统原生行为。
@objc(FuxiSaverView)
final class FuxiSaverView: ScreenSaverView {
    private let appBundleId = "com.ketoo.fuxiclock"
    private let appPath = "/Applications/伏羲钟.app"

    override init?(frame: NSRect, isPreview: Bool) {
        super.init(frame: frame, isPreview: isPreview)
        wantsLayer = true
        layer?.backgroundColor = NSColor(calibratedRed: 0.043, green: 0.078, blue: 0.125, alpha: 1).cgColor
    }

    required init?(coder: NSCoder) {
        super.init(coder: coder)
        wantsLayer = true
        layer?.backgroundColor = NSColor(calibratedRed: 0.043, green: 0.078, blue: 0.125, alpha: 1).cgColor
    }

    override func draw(_ rect: NSRect) {
        NSColor(calibratedRed: 0.043, green: 0.078, blue: 0.125, alpha: 1).setFill()
        rect.fill()
    }

    private func notify(_ name: String) {
        DistributedNotificationCenter.default().post(
            name: Notification.Name(name),
            object: "com.ketoo.fuxiclock.saver")
    }

    private func ensureAppRunning() {
        if NSWorkspace.shared.runningApplications.contains(where: { $0.bundleIdentifier == appBundleId }) {
            return
        }
        if FileManager.default.fileExists(atPath: appPath) {
            NSWorkspace.shared.open(URL(fileURLWithPath: appPath))
        } else {
            NSWorkspace.shared.launchApplication(withBundleIdentifier: appBundleId,
                                                 options: [], additionalEventParamDescriptor: nil,
                                                 launchIdentifier: nil)
        }
    }

    override func startAnimation() {
        super.startAnimation()
        ensureAppRunning()
        notify("com.ketoo.fuxiclock.saverStart")
    }

    override func stopAnimation() {
        super.stopAnimation()
        notify("com.ketoo.fuxiclock.saverStop")
    }

    override func animateOneFrame() {
        // 画面由伏羲钟 App 的覆盖层渲染，此处仅维持系统屏保时序
    }

    override var hasConfigureSheet: Bool { false }
}
