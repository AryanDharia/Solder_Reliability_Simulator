@echo off
setlocal

set "TARGET=%USERPROFILE%\Desktop\solder-simulator-react-fastapi"

if not exist "%TARGET%" mkdir "%TARGET%"

powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -LiteralPath '%~dp0solder-simulator-react-fastapi-launchers.zip' -DestinationPath '%TARGET%' -Force"

start "" "%TARGET%\start-app.bat"
