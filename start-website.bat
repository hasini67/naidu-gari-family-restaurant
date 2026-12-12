@echo off
cd /d "%~dp0"
set PATH=C:\Users\DELL\bin\nodejs;%PATH%
echo Starting Naidu Gari Family Restaurant server on http://localhost:5000 ...
start "" http://localhost:5000
"C:\Users\DELL\bin\nodejs\node.exe" dist\server\index.js
pause
