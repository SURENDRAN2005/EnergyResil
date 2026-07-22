@echo off
echo ============================================
echo  AI Energy Supply Chain Resilience System
echo  Web Frontend Startup
echo ============================================

cd /d "%~dp0web"

echo Installing dependencies (if needed)...
call npm install

echo.
echo Starting development server on http://localhost:5173
echo.

call npm run dev

pause
