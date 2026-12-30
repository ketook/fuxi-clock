#!/bin/zsh
# 伏羲钟 macOS 安装包构建脚本：一个 .pkg 同时安装「动态桌面 App」与「系统屏保」
# 产物：dist/伏羲钟-1.0.0.pkg
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"      # 伏羲钟/
HERE="$(cd "$(dirname "$0")" && pwd)"
BUILD="$HERE/build"
DIST="$HERE/dist"
APP_NAME="伏羲钟"
SAVER_NAME="伏羲钟屏保"
VERSION="1.2.1"
MIN_OS="13.0"

rm -rf "$BUILD" "$DIST"
mkdir -p "$BUILD" "$DIST"

# 生成应用图标（取站点封面图裁成方形）
ICONSET="$BUILD/AppIcon.iconset"
mkdir -p "$ICONSET"
python3 - "$ROOT/site/assets/apple-touch-icon.png" "$ICONSET" << 'PY'
import sys, os
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA')
for s in (16, 32, 64, 128, 256, 512):
    im.resize((s, s), Image.LANCZOS).save(os.path.join(out, f'icon_{s}x{s}.png'))
    im.resize((s * 2, s * 2), Image.LANCZOS).save(os.path.join(out, f'icon_{s}x{s}@2x.png'))
PY
iconutil -c icns "$ICONSET" -o "$BUILD/AppIcon.icns"

# ---------- 编译通用二进制（x86_64 + arm64） ----------
compile_universal() {
  local src="$1" out="$2"; shift 2
  swiftc -O -target x86_64-apple-macosx${MIN_OS} "$@" "$src" -o "${out}.x86_64" 2>&1 | grep -v warning || true
  swiftc -O -target arm64-apple-macosx${MIN_OS} "$@" "$src" -o "${out}.arm64" 2>&1 | grep -v warning || true
  lipo -create "${out}.x86_64" "${out}.arm64" -output "$out"
  rm -f "${out}.x86_64" "${out}.arm64"
}

# ---------- 1) 动态桌面 App ----------
APP="$BUILD/${APP_NAME}.app"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
compile_universal "$HERE/App/main.swift" "$APP/Contents/MacOS/FuxiClock" \
  -framework AppKit -framework WebKit -framework ServiceManagement
cp "$BUILD/AppIcon.icns" "$APP/Contents/Resources/AppIcon.icns"
cp -R "$ROOT/screensaver" "$APP/Contents/Resources/web"
find "$APP" -name ".DS_Store" -delete; xattr -cr "$APP"
cat > "$APP/Contents/Info.plist" << PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>${APP_NAME}</string>
  <key>CFBundleDisplayName</key><string>${APP_NAME}</string>
  <key>CFBundleIdentifier</key><string>com.ketoo.fuxiclock</string>
  <key>CFBundleVersion</key><string>${VERSION}</string>
  <key>CFBundleShortVersionString</key><string>${VERSION}</string>
  <key>CFBundleExecutable</key><string>FuxiClock</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>LSMinimumSystemVersion</key><string>${MIN_OS}</string>
  <key>LSUIElement</key><true/>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSHumanReadableCopyright</key><string>© 2026 可途科技 保留所有权利</string>
</dict></plist>
PLIST
codesign --force --deep --sign - "$APP" >/dev/null 2>&1

# ---------- 2) 屏保 .saver ----------
SAVER="$BUILD/${SAVER_NAME}.saver"
mkdir -p "$SAVER/Contents/MacOS" "$SAVER/Contents/Resources"
# 关键：屏保必须是 loadable bundle（MH_BUNDLE），否则系统无法 dlopen 加载，预览黑屏
compile_universal "$HERE/Saver/FuxiSaverView.swift" "$SAVER/Contents/MacOS/FuxiSaver" \
  -module-name FuxiSaver -Xlinker -bundle -framework ScreenSaver -framework AppKit
cp -R "$ROOT/screensaver" "$SAVER/Contents/Resources/web"
find "$SAVER" -name ".DS_Store" -delete; xattr -cr "$SAVER"
cat > "$SAVER/Contents/Info.plist" << PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>${SAVER_NAME}</string>
  <key>CFBundleIdentifier</key><string>com.ketoo.fuxiclock.saver</string>
  <key>CFBundleVersion</key><string>${VERSION}</string>
  <key>CFBundleShortVersionString</key><string>${VERSION}</string>
  <key>CFBundleExecutable</key><string>FuxiSaver</string>
  <key>CFBundlePackageType</key><string>BNDL</string>
  <key>NSPrincipalClass</key><string>FuxiSaverView</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>LSMinimumSystemVersion</key><string>${MIN_OS}</string>
  <key>NSHumanReadableCopyright</key><string>© 2026 可途科技 保留所有权利</string>
</dict></plist>
PLIST
codesign --force --deep --sign - "$SAVER" >/dev/null 2>&1

# ---------- 3) 合成一个 .pkg ----------
STAGE="$BUILD/stage"
mkdir -p "$STAGE/Applications" "$STAGE/Library/Screen Savers"
cp -R "$APP" "$STAGE/Applications/"
cp -R "$SAVER" "$STAGE/Library/Screen Savers/"
# 标记 bundle 不可迁移：否则安装器可能因本机存在同 Bundle ID 的副本（例如构建目录里的临时产物）
# 把 App 装到别处而不是 /Applications
pkgbuild --analyze --root "$STAGE" "$BUILD/component.plist" >/dev/null
python3 - "$BUILD/component.plist" << 'PY'
import sys, plistlib
p = sys.argv[1]
with open(p, 'rb') as f:
    items = plistlib.load(f)
for it in items:
    it['BundleIsRelocatable'] = False
with open(p, 'wb') as f:
    plistlib.dump(items, f)
PY
pkgbuild --root "$STAGE" --component-plist "$BUILD/component.plist" \
  --identifier com.ketoo.fuxiclock.pkg --version "$VERSION" \
  --install-location / "$BUILD/component.pkg" >/dev/null
productbuild --package "$BUILD/component.pkg" "$DIST/伏羲钟-${VERSION}.pkg" --product "$BUILD/component.pkg" >/dev/null 2>&1 || \
  productbuild --package "$BUILD/component.pkg" "$DIST/伏羲钟-${VERSION}.pkg" >/dev/null
echo "已生成：$DIST/伏羲钟-${VERSION}.pkg"
du -sh "$DIST/伏羲钟-${VERSION}.pkg" "$APP" "$SAVER"
