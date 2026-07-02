@echo off
echo ====================================
echo   FocusFlow - Starting System
echo ====================================
echo.

echo [1/3] Starting MongoDB check...
mongod --version >nul 2>&1
if %errorlevel% neq 0 (
    echo WARNING: MongoDB might not be installed or running
    echo Please ensure MongoDB is running before continuing
    pause
)

echo [2/3] Installing dependencies (if needed)...
cd backend
if not exist node_modules (
    echo Installing backend dependencies...
    call npm install
)
cd ..

cd client
if not exist node_modules (
    echo Installing frontend dependencies...
    call npm install
)
cd ..

echo [3/3] Starting servers...
echo.
echo Backend will run on: http://localhost:5000
echo Frontend will run on: http://localhost:3000
echo.
echo Press Ctrl+C to stop all servers
echo.

start "FocusFlow Backend" cmd /k "cd backend && npm start"
timeout /t 3 /nobreak >nul
start "FocusFlow Frontend" cmd /k "cd client && npm start"

echo.
echo Servers are starting in separate windows...
echo Open http://localhost:3000 in your browser
echo.
pause

