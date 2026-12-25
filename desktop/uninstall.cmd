@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
if not defined APPDATA exit /b 1
set "TARGET=%APPDATA%\codex-plusplus\tweaks\io.github.dif8.yunduo-silver"
if not exist "%TARGET%\.yunduo-package" goto manual
findstr /x /l /c:"io.github.dif8.yunduo-silver" "%TARGET%\.yunduo-package" >nul || goto manual
echo ChatGPT Layer and other plugins will be kept.
choice /C YN /N /M "Uninstall Yunduo Silver? [Y/N] "
if errorlevel 2 exit /b 0
if not errorlevel 1 exit /b 0
for %%F in (manifest.json index.js eye.png LICENSE .yunduo-package) do (
  if exist "%TARGET%\%%F" del /Q "%TARGET%\%%F"
  if exist "%TARGET%\%%F" goto failed
)
rmdir "%TARGET%" 2>nul
echo Uninstalled. Restart the desktop app.
pause
exit /b 0
:manual
echo No managed installation found. For a manual install, move the plugin folder out of tweaks.
pause
exit /b 0
:failed
echo Cannot remove plugin files. Exit the desktop app and try again.
pause
exit /b 1
