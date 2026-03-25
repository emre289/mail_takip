@echo off
title Sabit ICT Analitik Platformu
echo ==========================================
echo   Sabit ICT Analitik Platformu
echo ==========================================
echo.
echo [1/2] Backend baslatiliyor (port 5001)...
start "Backend - Flask" cmd /k "cd /d "%~dp0backend" && py app.py"
echo [2/2] Frontend baslatiliyor (port 5173)...
timeout /t 4 /nobreak >nul
start "Frontend - Vite" cmd /k "cd /d "%~dp0frontend" && npm run dev"
echo.
echo ==========================================
echo   Her sey hazirlandi!
echo   Tarayicida ac: http://localhost:5173
echo ==========================================
echo.
timeout /t 3 /nobreak >nul
start http://localhost:5173
