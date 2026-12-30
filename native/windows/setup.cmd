@echo off
chcp 65001 >nul
rem 伏羲钟 一键安装：同时安装桌面动态壁纸（托盘程序）与系统屏保（.scr）
net session >nul 2>&1
if %errorlevel% neq 0 (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs -Wait"
  exit /b
)

set "SRC=%~dp0"
set "DEST=%ProgramFiles%\FuxiClock"
echo 正在安装伏羲钟到 %DEST% ...
if not exist "%DEST%" mkdir "%DEST%"
if not exist "%DEST%\web" mkdir "%DEST%\web"

copy /Y "%SRC%FuxiClock.exe" "%DEST%\FuxiClock.exe" >nul
copy /Y "%SRC%FuxiClock.exe" "%DEST%\FuxiClock.scr" >nul
xcopy /E /I /Y /Q "%SRC%web" "%DEST%\web" >nul

rem 开机启动壁纸 + 开始菜单快捷方式
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$s=(New-Object -ComObject WScript.Shell);" ^
  "$lnk=$s.CreateShortcut([Environment]::GetFolderPath('Startup')+'\伏羲钟.lnk');$lnk.TargetPath='%DEST%\FuxiClock.exe';$lnk.WorkingDirectory='%DEST%';$lnk.Save();" ^
  "$m=[Environment]::GetFolderPath('Programs')+'\伏羲钟.lnk';$l2=$s.CreateShortcut($m);$l2.TargetPath='%DEST%\FuxiClock.exe';$l2.WorkingDirectory='%DEST%';$l2.Save();"

rem 注册系统屏保
reg add "HKCU\Control Panel\Desktop" /v SCRNSAVE.EXE /t REG_SZ /d "%DEST%\FuxiClock.scr" /f >nul
reg add "HKCU\Control Panel\Desktop" /v ScreenSaveActive /t REG_SZ /d "1" /f >nul

rem 卸载信息
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\FuxiClock" /v DisplayName /t REG_SZ /d "伏羲钟 · 动态桌面与屏保" /f >nul
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\FuxiClock" /v DisplayVersion /t REG_SZ /d "1.0.0" /f >nul
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\FuxiClock" /v Publisher /t REG_SZ /d "可途科技" /f >nul
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\FuxiClock" /v DisplayIcon /t REG_SZ /d "%DEST%\FuxiClock.exe" /f >nul
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\FuxiClock" /v UninstallString /t REG_SZ /d "\"%LOCALAPPDATA%\FuxiClock\uninstall.cmd\"" /f >nul

if not exist "%LOCALAPPDATA%\FuxiClock" mkdir "%LOCALAPPDATA%\FuxiClock"
copy /Y "%SRC%uninstall.cmd" "%LOCALAPPDATA%\FuxiClock\uninstall.cmd" >nul

rem 启动桌面动态壁纸（托盘）
start "" "%DEST%\FuxiClock.exe"

echo.
echo 安装完成！
echo   • 桌面动态壁纸已在托盘运行（右下角时钟图标）
echo   • 屏保已安装：右键桌面 → 个性化 → 屏幕保护程序 → 「FuxiSaver / 伏羲钟」
echo.
powershell -NoProfile -Command "Start-Sleep -Seconds 2"
exit /b 0
