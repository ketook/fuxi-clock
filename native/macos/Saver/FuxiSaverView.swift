import ScreenSaver
import AppKit

/// 纯原生屏保插件（不依赖 WKWebView）：
/// macOS 26 的 legacyScreenSaver 宿主在沙盒内运行，第三方 WebView 屏保存在 3 秒黑屏、
/// 副屏不刷新、沙盒内分布式通知受限等问题。本插件用 AppKit/CoreGraphics 直接绘制
/// 同款伏羲钟面，因此系统设置预览、多屏、锁屏、唤醒等属性全部与系统自带屏保一致。
@objc(FuxiSaverView)
final class FuxiSaverView: ScreenSaverView {
    private let gold = NSColor(calibratedRed: 0.847, green: 0.710, blue: 0.416, alpha: 1)
    private let ivory = NSColor(calibratedRed: 0.957, green: 0.953, blue: 0.937, alpha: 1)
    private let azure = NSColor(calibratedRed: 0.231, green: 0.431, blue: 0.408, alpha: 1)
    private let muted = NSColor(calibratedRed: 0.62, green: 0.66, blue: 0.69, alpha: 1)

    override init?(frame: NSRect, isPreview: Bool) {
        super.init(frame: frame, isPreview: isPreview)
        animationTimeInterval = 1.0 / 12.0
        wantsLayer = true
    }

    required init?(coder: NSCoder) {
        super.init(coder: coder)
        animationTimeInterval = 1.0 / 12.0
        wantsLayer = true
    }

    override func startAnimation() {
        super.startAnimation()
        // 若菜单栏 App 正在运行，通知它叠加完整网页版钟面（含真实月相与节气信息）
        DistributedNotificationCenter.default().post(
            name: Notification.Name("com.ketoo.fuxiclock.saverStart"),
            object: "com.ketoo.fuxiclock.saver")
    }

    override func stopAnimation() {
        super.stopAnimation()
        DistributedNotificationCenter.default().post(
            name: Notification.Name("com.ketoo.fuxiclock.saverStop"),
            object: "com.ketoo.fuxiclock.saver")
    }

    override func animateOneFrame() {
        needsDisplay = true
    }

    override var hasConfigureSheet: Bool { false }

    override func draw(_ rect: NSRect) {
        // 背景：与网页版一致的深墨蓝渐变 + 中心微光
        let bg = NSGradient(starting: NSColor(calibratedRed: 0.045, green: 0.080, blue: 0.120, alpha: 1),
                            ending: NSColor(calibratedRed: 0.032, green: 0.056, blue: 0.086, alpha: 1))!
        bg.draw(in: rect, angle: 118)
        let cx = rect.midX, cy = rect.midY
        let R = min(rect.width / 1.12, rect.height) * 0.39

        let glow = NSGradient(starting: NSColor(calibratedRed: 0.14, green: 0.26, blue: 0.25, alpha: 0.42),
                              ending: NSColor(calibratedRed: 0.14, green: 0.26, blue: 0.25, alpha: 0))!
        glow.draw(in: NSRect(x: cx - R * 1.4, y: cy - R * 1.4, width: R * 2.8, height: R * 2.8), angle: 0)

        // 外圈：64 卦（先天二进制序，每卦六爻，阳为整横、阴为断横）
        guard R > 30 else { return }
        let outer = R * 0.985, inner = R * 0.875
        for i in 0..<64 {
            let a = Double(i) * (2 * Double.pi / 64) - Double.pi / 2
            for line in 0..<6 {
                let rr = outer - (outer - inner) * (Double(line) + 0.5) / 6.0
                let yang = ((i >> line) & 1) == 1
                let half = 0.0085
                let color: NSColor = (i % 16 == 0) ? gold : (i < 16 || i >= 48 ? azure.withAlphaComponent(0.85) : ivory.withAlphaComponent(0.55))
                color.setStroke()
                let w = max(0.7, R * 0.006)
                let p = NSBezierPath()
                p.lineWidth = w
                p.lineCapStyle = .round
                if yang {
                    p.move(to: polar(cx, cy, rr, a - half))
                    p.line(to: polar(cx, cy, rr, a + half))
                } else {
                    p.move(to: polar(cx, cy, rr, a - half))
                    p.line(to: polar(cx, cy, rr, a - half * 0.22))
                    p.move(to: polar(cx, cy, rr, a + half * 0.22))
                    p.line(to: polar(cx, cy, rr, a + half))
                }
                p.stroke()
            }
        }

        // 装饰圆环
        for (rad, alpha, width) in [(0.995, 0.30, 1.0), (0.855, 0.35, 1.0), (0.72, 0.22, 0.8), (0.62, 0.18, 0.8)] {
            ivory.withAlphaComponent(alpha).setStroke()
            let ring = NSBezierPath(ovalIn: NSRect(x: cx - R * rad, y: cy - R * rad, width: R * rad * 2, height: R * rad * 2))
            ring.lineWidth = max(0.6, R * width / 100.0)
            ring.stroke()
        }

        // 24 节气刻度与 60 分钟刻度
        for i in 0..<24 {
            let a = Double(i) * (2 * Double.pi / 24) - Double.pi / 2
            let major = i % 6 == 0
            (major ? gold : muted.withAlphaComponent(0.55)).setStroke()
            let p = NSBezierPath()
            p.lineWidth = major ? max(1.2, R * 0.008) : max(0.6, R * 0.004)
            p.move(to: polar(cx, cy, R * 0.845, a))
            p.line(to: polar(cx, cy, R * (major ? 0.775 : 0.805), a))
            p.stroke()
        }
        for i in 0..<60 {
            let a = Double(i) * (2 * Double.pi / 60) - Double.pi / 2
            let five = i % 5 == 0
            (five ? ivory.withAlphaComponent(0.8) : muted.withAlphaComponent(0.35)).setStroke()
            let p = NSBezierPath()
            p.lineWidth = five ? max(0.9, R * 0.006) : max(0.5, R * 0.003)
            p.move(to: polar(cx, cy, R * 0.70, a))
            p.line(to: polar(cx, cy, R * (five ? 0.655 : 0.675), a))
            p.stroke()
        }

        // 月相盘（依据朔望月 29.530588853 天近似，以 2000-01-06 18:14 UTC 为新月基准）
        let moonR = R * 0.34
        let moonCenter = NSPoint(x: cx, y: cy - R * 0.02)
        NSColor(calibratedRed: 0.075, green: 0.105, blue: 0.13, alpha: 1).setFill()
        NSBezierPath(ovalIn: NSRect(x: moonCenter.x - moonR, y: moonCenter.y - moonR,
                                    width: moonR * 2, height: moonR * 2)).fill()
        let epoch: Double = 946728000 + 18 * 3600 + 14 * 60
        let synodic: Double = 29.530588853 * 86400
        let age = ((Date().timeIntervalSince1970 - epoch).truncatingRemainder(dividingBy: synodic) + synodic).truncatingRemainder(dividingBy: synodic) / synodic
        let phase = age < 0.5 ? age * 2 : (1 - age) * 2 // 0 新月 → 1 满月
        let waxing = age < 0.5
        let lit = moonR * (0.12 + phase * 0.88)
        ivory.withAlphaComponent(0.86).setFill()
        let moonPath = NSBezierPath()
        moonPath.appendArc(withCenter: moonCenter, radius: moonR, startAngle: 90, endAngle: 270, clockwise: waxing)
        moonPath.appendArc(withCenter: moonCenter, radius: lit, startAngle: 270, endAngle: 90, clockwise: !waxing)
        moonPath.close()
        moonPath.fill()
        ivory.withAlphaComponent(0.20).setStroke()
        let moonEdge = NSBezierPath(ovalIn: NSRect(x: moonCenter.x - moonR, y: moonCenter.y - moonR,
                                                   width: moonR * 2, height: moonR * 2))
        moonEdge.lineWidth = max(0.6, R * 0.004)
        moonEdge.stroke()

        // 时分秒指针
        let cal = Calendar(identifier: .gregorian)
        let now = cal.dateComponents([.hour, .minute, .second], from: Date())
        let h = Double(now.hour ?? 0) + Double(now.minute ?? 0) / 60.0
        let m = Double(now.minute ?? 0) + Double(now.second ?? 0) / 60.0
        let s = Double(now.second ?? 0)
        hand(cx, cy, R * 0.40, R * 0.012, (h / 12.0) * 2 * Double.pi - Double.pi / 2, ivory.withAlphaComponent(0.92))
        hand(cx, cy, R * 0.58, R * 0.009, (m / 60.0) * 2 * Double.pi - Double.pi / 2, ivory.withAlphaComponent(0.92))
        hand(cx, cy, R * 0.62, R * 0.004, (s / 60.0) * 2 * Double.pi - Double.pi / 2, gold)
        gold.setFill()
        NSBezierPath(ovalIn: NSRect(x: cx - R * 0.018, y: cy - R * 0.018,
                                    width: R * 0.036, height: R * 0.036)).fill()

        // 顶部标题与底部数字时间
        let titleSize = max(9, R * 0.055)
        let title = NSAttributedString(string: "伏 羲 钟 · 望 舒 月 鉴", attributes: [
            .font: NSFont.systemFont(ofSize: titleSize, weight: .medium),
            .foregroundColor: gold.withAlphaComponent(0.92)
        ])
        title.draw(at: NSPoint(x: cx - title.size().width / 2, y: cy + R * 1.08))

        let f = DateFormatter()
        f.dateFormat = "HH:mm:ss"
        let timeStr = f.string(from: Date())
        let timeSize = max(12, R * 0.11)
        let timeAtt = NSAttributedString(string: timeStr, attributes: [
            .font: NSFont.monospacedDigitSystemFont(ofSize: timeSize, weight: .light),
            .foregroundColor: ivory
        ])
        timeAtt.draw(at: NSPoint(x: cx - timeAtt.size().width / 2, y: cy - R * 1.12))
    }

    private func polar(_ cx: CGFloat, _ cy: CGFloat, _ r: CGFloat, _ angle: Double) -> NSPoint {
        NSPoint(x: cx + r * CGFloat(cos(angle)), y: cy + r * CGFloat(sin(angle)))
    }

    private func hand(_ cx: CGFloat, _ cy: CGFloat, _ len: CGFloat, _ width: CGFloat,
                      _ angle: Double, _ color: NSColor) {
        color.setStroke()
        let p = NSBezierPath()
        p.lineWidth = max(0.8, width)
        p.lineCapStyle = .round
        p.move(to: NSPoint(x: cx - len * 0.12 * CGFloat(cos(angle)),
                           y: cy - len * 0.12 * CGFloat(sin(angle))))
        p.line(to: polar(cx, cy, len, angle))
        p.stroke()
    }
}
