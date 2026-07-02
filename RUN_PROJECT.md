# 🚀 RUN THE PROJECT - Complete Instructions

## ✅ Pre-Flight Checklist

Before starting, ensure you have:
- [x] Node.js installed (check: `node --version`)
- [x] MongoDB installed and running
- [x] Ports 3000 and 5000 available

## 🎯 EASIEST WAY TO START (Windows)

**Just double-click `start.bat`** - That's it!

The script will:
1. Check MongoDB
2. Install dependencies if needed
3. Start both servers automatically

Then open: **http://localhost:3000**

## 🎯 EASIEST WAY TO START (Mac/Linux)

```bash
chmod +x start.sh
./start.sh
```

Then open: **http://localhost:3000**

## 📝 Manual Start (Step by Step)

### Step 1: Start MongoDB
```bash
# Windows (if installed as service, it auto-starts)
# Or manually:
mongod

# Mac/Linux
sudo systemctl start mongod
# or
mongod
```

### Step 2: Start Backend
Open Terminal/PowerShell:
```bash
cd backend
npm install    # First time only
npm start
```

You should see:
```
✅ MongoDB connected
🚀 Server running on port 5000
```

### Step 3: Start Frontend
Open a **NEW** Terminal/PowerShell window:
```bash
cd client
npm install    # First time only
npm start
```

Browser will automatically open to `http://localhost:3000`

## 🔑 Login

**Teacher Account:**
- Email: `admin@example.com`
- Password: `admin`

**Student Account:**
- Email: `student@example.com`
- Password: `student`

## ✅ Verify It's Working

1. **Backend Check**: Visit http://localhost:5000
   - Should show: "FocusFlow backend running"

2. **Frontend Check**: Visit http://localhost:3000
   - Should show: Login page

3. **Login Test**: Use credentials above
   - Should redirect to dashboard

4. **Student Test**: 
   - Login as student → Select "Exam Mode" → Start session

5. **Teacher Test**:
   - Login as teacher → See student in dashboard → Click to monitor

## 🐛 Troubleshooting

### "MongoDB connection error"
**Solution:**
```bash
# Start MongoDB
mongod

# Or check if it's running
# Windows: Check Services
# Mac/Linux: sudo systemctl status mongod
```

### "Port 5000 already in use"
**Solution:**
1. Find and kill the process using port 5000
2. Or change port in `backend/.env`:
   ```
   PORT=5001
   ```
3. Update frontend API URL if you change port

### "Cannot find module"
**Solution:**
```bash
# Reinstall dependencies
cd backend
npm install

cd ../client
npm install
```

### "EADDRINUSE" or "Port already in use"
**Solution:**
- Close other instances of the app
- Kill processes using ports 3000 or 5000
- Windows: `netstat -ano | findstr :5000` then `taskkill /PID <pid> /F`
- Mac/Linux: `lsof -ti:5000 | xargs kill`

### Camera not working
**Solution:**
- Allow browser permissions for camera/microphone
- Use Chrome or Firefox (best compatibility)
- Ensure you're using HTTPS in production
- Check browser console for errors

### "Module not found" errors
**Solution:**
```bash
# Clean install
cd backend
rm -rf node_modules package-lock.json
npm install

cd ../client
rm -rf node_modules package-lock.json
npm install
```

## 📱 Mobile App (Optional)

```bash
cd mobile
npm install
expo start
```

Scan QR code with Expo Go app.

## 🎓 Test the Complete Flow

### As Student:
1. Login → Home → Select "Exam Mode"
2. Connect phone (or skip)
3. Complete 360° scan
4. Start exam
5. Complete session
6. View report

### As Teacher:
1. Login → Dashboard
2. See active student sessions
3. Click on a student
4. View live video and logs
5. Monitor all activities

## 📊 What's Running

- **Backend**: http://localhost:5000
  - API endpoints: `/api/auth`, `/api/session`, `/api/monitor`
  - Socket.IO for real-time communication

- **Frontend**: http://localhost:3000
  - React app with all UI components

- **MongoDB**: localhost:27017
  - Database: `focusflow`
  - Collections: users, sessions, monitorevents

## 🛑 Stopping the Servers

**Windows:**
- Close the terminal windows
- Or press `Ctrl+C` in each terminal

**Mac/Linux:**
- Press `Ctrl+C` in terminal
- Or use `./start.sh` and press `Ctrl+C` to stop all

## 📞 Still Having Issues?

1. Check `README.md` for detailed docs
2. Check `START_HERE.md` for step-by-step guide
3. Verify all prerequisites are installed
4. Check console/terminal for error messages

## ✨ Success Indicators

You'll know it's working when:
- ✅ Backend shows "Server running on port 5000"
- ✅ Frontend opens in browser
- ✅ Can login with default credentials
- ✅ Can see dashboard after login
- ✅ Can start a session as student
- ✅ Can see student in teacher dashboard

---

**Ready to go!** 🚀

