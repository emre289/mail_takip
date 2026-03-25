@echo off
echo Sunucular kapatiliyor...
taskkill /FI "WINDOWTITLE eq Backend - Flask*" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Frontend - Vite*" /F >nul 2>&1
echo Tamam, sunucular kapatildi.
timeout /t 2 /nobreak >nul
