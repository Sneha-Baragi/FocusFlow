#!/bin/bash

echo "===================================="
echo "  FocusFlow - Starting System"
echo "===================================="
echo ""

echo "[1/3] Checking MongoDB..."
if ! command -v mongod &> /dev/null; then
    echo "WARNING: MongoDB might not be installed"
    echo "Please ensure MongoDB is running: sudo systemctl start mongod"
    read -p "Press enter to continue anyway..."
else
    echo "MongoDB check passed"
fi

echo ""
echo "[2/3] Installing dependencies (if needed)..."
cd backend
if [ ! -d "node_modules" ]; then
    echo "Installing backend dependencies..."
    npm install
fi
cd ..

cd client
if [ ! -d "node_modules" ]; then
    echo "Installing frontend dependencies..."
    npm install
fi
cd ..

echo ""
echo "[3/3] Starting servers..."
echo ""
echo "Backend will run on: http://localhost:5000"
echo "Frontend will run on: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop all servers"
echo ""

# Start backend in background
cd backend
npm start &
BACKEND_PID=$!
cd ..

# Wait a bit for backend to start
sleep 3

# Start frontend
cd client
npm start &
FRONTEND_PID=$!
cd ..

echo ""
echo "Servers are running!"
echo "Backend PID: $BACKEND_PID"
echo "Frontend PID: $FRONTEND_PID"
echo ""
echo "Open http://localhost:3000 in your browser"
echo ""
echo "Press Ctrl+C to stop all servers"

# Wait for user interrupt
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait

