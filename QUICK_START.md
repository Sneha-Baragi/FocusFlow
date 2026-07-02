# ⚡ Quick Start Guide

## Windows Users

### Option 1: Use the Batch Script (Easiest)
1. Double-click `start.bat`
2. Wait for servers to start
3. Open http://localhost:3000 in your browser

### Option 2: Manual Start
```bash
# Terminal 1 - Backend
cd backend
npm install
npm start

# Terminal 2 - Frontend (new terminal)
cd client
npm install
npm start
```

## Mac/Linux Users

### Option 1: Use the Shell Script
```bash
chmod +x start.sh
./start.sh
```

### Option 2: Manual Start
```bash
# Terminal 1 - Backend
cd backend
npm install
npm start

# Terminal 2 - Frontend (new terminal)
cd client
npm install
npm start
```

## Prerequisites Check

Before starting:
- [ ] Node.js installed (`node --version`)
- [ ] MongoDB installed and running (`mongod --version`)
- [ ] Ports 3000 and 5000 available

## First Time Setup

1. **Install MongoDB** (if not installed):
   - Windows: https://www.mongodb.com/try/download/community
   - Mac: `brew install mongodb-community`
   - Linux: `sudo apt-get install mongodb`

2. **Start MongoDB**:
   ```bash
   mongod
   ```

3. **Install Dependencies**:
   ```bash
   cd backend && npm install
   cd ../client && npm install
   ```

4. **Start Servers**:
   - Use `start.bat` (Windows) or `start.sh` (Mac/Linux)
   - Or manually start both servers

## Login Credentials

**Teacher:**
- Email: `admin@example.com`
- Password: `admin`

**Student:**
- Email: `student@example.com`
- Password: `student`

## Verify It's Working

1. Backend: http://localhost:5000 should show "FocusFlow backend running"
2. Frontend: http://localhost:3000 should show login page
3. Login with credentials above
4. You should see dashboard

## Troubleshooting

**"Cannot find module"**
→ Run `npm install` in both `backend/` and `client/` directories

**"Port already in use"**
→ Kill process using port or change port in `.env` file

**"MongoDB connection error"**
→ Start MongoDB: `mongod` or `sudo systemctl start mongod`

**"EADDRINUSE"**
→ Another instance is running, close it first

## Need More Help?

See `README.md` or `START_HERE.md` for detailed instructions.

