@echo off
echo ============================================
echo  AI Energy Supply Chain Resilience System
echo  Backend Startup
echo ============================================

cd /d "%~dp0backend"

if not exist "venv" (
    echo Creating Python virtual environment...
    py -m venv venv
)

echo Activating virtual environment...
call venv\Scripts\activate.bat

echo Installing dependencies...
pip install -r requirements.txt

echo.
echo Starting FastAPI server on http://localhost:8000
echo API Docs: http://localhost:8000/docs
echo.

uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

pause
