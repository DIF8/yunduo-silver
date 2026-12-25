@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
set "LAYER=%APPDATA%\codex-plusplus"
set "TARGET=%LAYER%\tweaks\io.github.dif8.yunduo-silver"
echo Yunduo Silver 1.0.0
echo.
if not defined APPDATA goto failed
if not exist "plugin\index.js" goto failed
if not exist "plugin\manifest.json" goto failed
if exist "%LAYER%\runtime\preload.js" goto ready
type "loader.txt" || goto failed
echo.
choice /C YN /N /M "Install ChatGPT Layer 1.1.4 from npm? [Y/N] "
if errorlevel 2 goto cancelled
if not errorlevel 1 goto cancelled
where npx.cmd >nul 2>nul || goto runtime
node -e "process.exit(+process.versions.node.split('.')[0] >= 20 ? 0 : 1)" || goto runtime
call npx.cmd --yes chatgpt-layer@1.1.4 install --no-watcher
if errorlevel 1 goto failed
if not exist "%LAYER%\runtime\preload.js" goto failed
:ready
if exist "%TARGET%\" if not exist "%TARGET%\.yunduo-package" goto occupied
if not exist "%TARGET%\" mkdir "%TARGET%" || goto failed
> "%TARGET%\.yunduo-package" echo io.github.dif8.yunduo-silver
for %%F in (index.js eye.png LICENSE manifest.json) do (
  copy /Y "plugin\%%F" "%TARGET%\%%F" >nul || goto failed
)
type "installed.txt"
echo.
echo Installed. Restart the app via the ChatGPT Layer shortcut.
goto done
:runtime
echo Node.js 20 or newer with npm is required for Layer. See https://nodejs.org/
goto failed
:occupied
echo An unmanaged folder already exists. Please check "%TARGET%".
goto failed
:cancelled
echo Cancelled.
goto done
:failed
echo Installation failed. Extract the entire ZIP and check the messages above.
popd
pause
exit /b 1
:done
popd
pause
exit /b 0
