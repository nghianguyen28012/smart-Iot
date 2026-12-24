$ErrorActionPreference = "Stop"
$bin = Join-Path $env:ProgramFiles "mosquitto"
$dir = Join-Path $env:LOCALAPPDATA "GAM-IOT-v1"
New-Item -Path $dir -ItemType Directory -Force | Out-Null
Set-Location $dir
if (!(Test-Path "$bin\mosquitto.exe")) { throw "Install Mosquitto x64 first" }
if (!(Test-Path "ready")) {
  Write-Host "Create password for ESP32 (esp32)"
  & "$bin\mosquitto_passwd.exe" -c users.txt esp32
  if ($LASTEXITCODE) { throw "Password error" }
  Write-Host "Create a DIFFERENT password for backend (web)"
  & "$bin\mosquitto_passwd.exe" users.txt web
  if ($LASTEXITCODE) { throw "Password error" }
  New-Item ready -ItemType File | Out-Null
}
@"
listener 1884 0.0.0.0
allow_anonymous false
password_file users.txt
acl_file acl.txt
persistence false
"@ | Set-Content -Encoding ASCII demo.conf
@"
user esp32
topic write smartHome/ESP32_01/state
topic write smartHome/ESP32_01/status
topic read smartHome/ESP32_01/control

user web
topic read smartHome/ESP32_01/state
topic read smartHome/ESP32_01/status
topic write smartHome/ESP32_01/control
"@ | Set-Content -Encoding ASCII acl.txt
& "$bin\mosquitto.exe" -c demo.conf -v
