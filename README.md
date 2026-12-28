# 伏羲钟 · 桌面版（Windows / macOS）

> 本目录 / 分支是《伏羲钟 · 望舒月鉴》**桌面端版本**的开发基线，与仓库 `main` 分支的**网站版**并行维护。

## 当前状态

- 2026-12-28：从网站版同一基线备份，`index.html` 与网站版逐字节一致，**尚未做桌面端专项改造**。
- 目录内只保留桌面端运行所需文件，不含 `robots.txt`、`sitemap.xml`、`og-cover.jpg`、`_headers` 等网站专用文件。
- 版权：© 2026 可途科技（Ketoo）· https://www.ketoo.top
- 典籍依据：张远山《伏羲之道》伏羲卦序；先天六十四卦 · 分卦值日 · 二十四节气 · 七十二候 · 真实月相。

## 目录结构

```
desktop/
├── index.html            # 伏羲钟单文件页面（SVG 钟面 + Canvas 月面 + 历法内核，无外部依赖）
├── site.webmanifest      # 应用图标与名称（PWA / 宿主读取）
├── assets/
│   ├── favicon.svg / favicon-32.png / apple-touch-icon.png
│   └── ketoo-logo-white.png   # 右下角版权徽标用白色 Logo
└── fuxi_assets/
    ├── paper_qinglong.jpg  # 春·青龙 纸纹
    ├── paper_zhuque.jpg    # 夏·朱雀 纸纹
    ├── paper_baihu.jpg     # 秋·白虎 纸纹
    └── paper_xuanwu.jpg    # 冬·玄武 纸纹
```

## 在桌面宿主中试用（无需构建）

- **Windows · Lively Wallpaper**（免费开源，WebView2）：Add Wallpaper → 选择本目录（或直接把文件夹拖入窗口）。
- **Windows · Wallpaper Engine**：创建 Web 类型项目，指向本目录的 `index.html`；自带屏保可通过 `wallpaperGetUtilities().isScreensaver()` 区分。
- **macOS · Plash**（免费开源）：Add Local Website → 选择本目录（Local Website 模式）。
- **macOS · 屏保**：不建议再走 `.saver`（macOS 15 起被折叠到「其他」，macOS 26 基本不可用），后续用菜单栏 App + 空闲检测 + 全屏 WKWebView。

## 桌面端改造待办（Phase 0，在本分支进行）

1. **显示模式**：新增 `?view=wallpaper|screensaver|app`——壁纸/屏保隐藏左侧面板、按钮、悬停提示、鼠标与底部下载占位（保留版权徽标），21:9 宽屏才在侧边保留信息卡。
2. **功耗**：壁纸模式降频到 1Hz，仅更新变化的 SVG 节点；秒线只改新旧两根；月晕呼吸交给 CSS；`body.night` 整页 filter 改为局部变量。
3. **高清月面**：`#moon` canvas 按显示尺寸 × DPR 自适应到 512–720，仍按阈值重绘。
4. **离线优先**：壁纸/屏保默认关闭外部授时（苏宁/淘宝/TimeAPI/腾讯），直接使用系统时间，仅 `?sync=1` 手动开启。
5. **字体与主题**：常用字子集化 woff2 内嵌（避免 Windows 退到宋体/新宋体）；主题切换原地换色，不再 `location.reload()`。
6. **宿主适配**：读取 Lively / Plash / Wallpaper Engine 的注入属性与暂停事件；支持多屏每屏一个实例；OLED 防灼屏缓慢漂移（可选）。
7. **打包发布**：Windows 产出 Lively 文件夹 / `.lively` 包与屏保安装包；macOS 产出 Plash 站点文件夹与菜单栏 App（如需独立分发再做签名、公证）。安装包就绪后上传到网站版 `site/downloads/`，并给网站版底部 `.dl-btn` 加上 `data-href` 即可开放下载。

## 与网站版的关系

| 版本 | 位置 | 用途 |
|---|---|---|
| 网站版（main 分支根目录） | https://www.fuxiclock.com/ | 在线直接访问、SEO、提供桌面版下载入口 |
| 桌面版（desktop 分支根目录） | 本目录 | Windows / macOS 动态壁纸与屏保开发基线 |

网站版改动后如涉及内核（历法、钟面、月相），记得同步到本分支（`index.html` 保持一致，桌面端专用逻辑用 `view` 参数或宿主环境判断隔离）。
