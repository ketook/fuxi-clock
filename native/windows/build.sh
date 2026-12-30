#!/bin/zsh
# 伏羲钟 Windows 安装包构建脚本（在 macOS 上交叉编译）
# 依赖：.NET 8 SDK、7zz（7-Zip for macOS）、7zSD.sfx（LZMA SDK）
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
DOTNET="${DOTNET:-/tmp/dotnet}"
SEVENZ="${SEVENZ:-/tmp/7zmac/7zz}"
SFX="${SFX:-/tmp/lzma/bin/7zSD.sfx}"
DIST="$HERE/dist"
BUILD="$HERE/build"

rm -rf "$BUILD" "$DIST" && mkdir -p "$BUILD/payload/web" "$DIST"

export PATH="$DOTNET:$PATH" DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1
cd "$HERE/FuxiClock"
rm -rf web && cp -R "$ROOT/screensaver" web && rm -f web/.DS_Store
"$DOTNET/dotnet" publish -c Release -r win-x64 --self-contained true -o "$BUILD/pub" 2>&1 | tail -3

cp "$BUILD/pub/FuxiClock.exe" "$BUILD/payload/FuxiClock.exe"
cp -R "$ROOT/screensaver/." "$BUILD/payload/web/"
cp "$HERE/setup.cmd" "$HERE/uninstall.cmd" "$BUILD/payload/"
find "$BUILD/payload" -name ".DS_Store" -delete

cd "$BUILD/payload"
"$SEVENZ" a -t7z -mx=9 "$BUILD/payload.7z" ./* >/dev/null

cat > "$BUILD/config.txt" << 'CFG'
;!@Install@!UTF-8!
Title="伏羲钟 1.0.0"
BeginPrompt="安装伏羲钟？将同时安装「桌面动态壁纸」与「系统屏保」。"
ExtractDialogText="正在解压安装文件..."
Progress="yes"
RunProgram="setup.cmd"
;!@InstallEnd@!
CFG
cat "$SFX" "$BUILD/config.txt" "$BUILD/payload.7z" > "$DIST/伏羲钟-1.0.0-Windows-Setup.exe"
echo "已生成：$DIST/伏羲钟-1.0.0-Windows-Setup.exe"
du -sh "$DIST/伏羲钟-1.0.0-Windows-Setup.exe"
