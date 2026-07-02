@echo off
echo ==========================================
echo      FOCUSFLOW SYSTEM STARTUP
echo ==========================================

echo [1/5] Cleaning up old processes...
taskkill /F /IM node.exe >nul 2>&1
taskkill /F /IM mongod.exe >nul 2>&1
taskkill /F /IM python.exe >nul 2>&1

echo [2/5] Starting MongoDB...
if not exist "mongo_data" mkdir "mongo_data"
start "MongoDB" cmd /k "mongod --dbpath ./mongo_data"
timeout /t 3 >nul

echo [3/5] Starting Backend (Port 5000)...
cd backend
start "Backend API" cmd /k "npm start"
cd ..
timeout /t 5 >nul

echo [4/5] Starting Client (Port 3000)...
cd client
start "React Frontend" cmd /k "npm start"
cd ..

echo [5/5] Starting Mobile Companion (Expo)...
cd mobile
start "Mobile App" cmd /k "npx expo start"
cd ..

echo ==========================================
echo      SYSTEM IS RUNNING!
echo ==========================================
echo Client: http://localhost:3000
echo Server: http://localhost:5000
echo Mobile: Scan QR in the 'Mobile App' window
echo ==========================================
pause
