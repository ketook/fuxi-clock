@echo off
chcp 65001 >nul
net session >nul 2>&1
if %errorlevel% neq 0 (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs -Wait"
  exit /b
)
taskkill /IM FuxiClock.exe /F >nul 2>&1
set "DEST=%ProgramFiles%\FuxiClock"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "Remove-Item -Force -ErrorAction SilentlyContinue ([Environment]::GetFolderPath('Startup')+'\伏羲钟.lnk');" ^
  "Remove-Item -Force -ErrorAction SilentlyContinue ([Environment]::GetFolderPath('Programs')+'\伏羲钟.lnk')"
reg delete "HKCU\Control Panel\Desktop" /v SCRNSAVE.EXE /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\FuxiClock" /f >nul 2>&1
if exist "%DEST%" rmdir /S /Q "%DEST%"
echo 伏羲钟已卸载。
powershell -NoProfile -Command "Start-Sleep -Seconds 2"
exit /b 0
