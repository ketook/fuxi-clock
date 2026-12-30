import ScreenSaver
import WebKit

@objc(FuxiSaverView)
final class FuxiSaverView: ScreenSaverView {
    var webView: WKWebView!

    override init?(frame: NSRect, isPreview: Bool) {
        super.init(frame: frame, isPreview: isPreview)
        setupWeb()
    }

    required init?(coder: NSCoder) {
        super.init(coder: coder)
        setupWeb()
    }

    func setupWeb() {
        wantsLayer = true
        layer?.backgroundColor = NSColor(calibratedRed: 0.04, green: 0.07, blue: 0.10, alpha: 1).cgColor
        let config = WKWebViewConfiguration()
        let web = WKWebView(frame: bounds, configuration: config)
        web.autoresizingMask = [.width, .height]
        web.setValue(false, forKey: "drawsBackground")
        addSubview(web)
        webView = web
        loadIndex()
    }

    func loadIndex() {
        guard let res = Bundle(for: FuxiSaverView.self).resourceURL else { return }
        let root = res.appendingPathComponent("web", isDirectory: true)
        let index = root.appendingPathComponent("index.html")
        if FileManager.default.fileExists(atPath: index.path) {
            webView.loadFileURL(index, allowingReadAccessTo: root)
        }
    }

    override func layout() {
        super.layout()
        webView?.frame = bounds
    }

    override func startAnimation() {
        super.startAnimation()
        webView?.frame = bounds
    }

    override func animateOneFrame() {
        // 页面内部自行驱动时钟与月面重绘，这里无需逐帧绘制
    }

    override var hasConfigureSheet: Bool { false }
}
