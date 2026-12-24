@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where node.exe >nul || goto fail
where npm.cmd >nul || goto fail
for %%F in (Broker.ps1 backend\server.js backend\.env backend\package-lock.json backend\package.json frontend\src\) do if not exist "%%F" (
 echo Thieu %%F
 goto fail
)
if not exist frontend\package.json (
 echo Ghep frontend vao thu muc co src. Giu nguyen ban goc.
 if not exist frontend\frontend\package.json goto fail
 robocopy frontend\frontend frontend /E /XD node_modules src .git dist /XC /XN /XO /R:1 /W:1
 if errorlevel 8 goto fail
)
for %%F in (frontend\index.html frontend\package-lock.json frontend\package.json) do if not exist "%%F" (
 echo Thieu %%F
 goto fail
)
call :install backend || goto fail
call :install frontend || goto fail
pushd backend
node -e "const DB=require('better-sqlite3');new DB(':memory:').close();console.log('SQLite OK')"
if errorlevel 1 goto fail
popd
if not exist frontend\node_modules\.bin\vite.cmd goto fail
powershell.exe -NoProfile -Command "if(Get-NetTCPConnection -State Listen -LocalPort 5173 -ErrorAction SilentlyContinue){exit 1}"
if errorlevel 1 (
 echo Cong 5173 dang ban. Kiem tra web da chay chua.
 goto fail
)
powershell.exe -NoProfile -Command "if(Get-NetTCPConnection -State Listen -LocalPort 1884 -ErrorAction SilentlyContinue){exit 0};exit 1"
if errorlevel 1 (
 start "SmartHome MQTT" powershell.exe -NoProfile -NoExit -ExecutionPolicy RemoteSigned -File ".\Broker.ps1"
 powershell.exe -NoProfile -Command "foreach($i in 1..60){if(Get-NetTCPConnection -State Listen -LocalPort 1884 -ErrorAction SilentlyContinue){exit 0};Start-Sleep 1};exit 1"
 if errorlevel 1 (
  echo Xem loi trong cua so MQTT, cong 1884 chua mo.
  goto fail
 )
)
start "SmartHome Backend" /D "%~dp0backend" cmd.exe /k node server.js
start "SmartHome Web" /D "%~dp0frontend" cmd.exe /k npm.cmd run dev -- --host 0.0.0.0 --port 5173 --strictPort
echo Xem Network o cua so Web va kiem tra ket noi MQTT o Backend.
echo De dung hay nhan Ctrl+C trong tung cua so dich vu.
pause
exit /b 0

:install
pushd "%~1" || exit /b 1
node -e "const fs=require('fs'),p='node_modules/.smarthome-ready';process.exit(fs.existsSync(p)&&fs.readFileSync(p,'utf8')===process.version+fs.readFileSync('package-lock.json','utf8')?0:1)"
if errorlevel 1 (
 echo Cai lai node_modules cho %~1. Can Internet...
 call npm.cmd ci --no-audit --no-fund
 if errorlevel 1 exit /b 1
 node -e "const fs=require('fs');fs.writeFileSync('node_modules/.smarthome-ready',process.version+fs.readFileSync('package-lock.json','utf8'))"
 if errorlevel 1 exit /b 1
)
popd
exit /b 0

:fail
echo Chua khoi dong xong. Kiem tra dong loi phia tren.
pause
exit /b 1
