# 🚀 START HERE - FocusFlow Setup Guide

## Step-by-Step Setup

### Step 1: Install MongoDB
If you don't have MongoDB installed:
- **Windows**: Download from https://www.mongodb.com/try/download/community
- **Mac**: `brew install mongodb-community`
- **Linux**: `sudo apt-get install mongodb`

Start MongoDB:
```bash
mongod
```

### Step 2: Install Backend Dependencies
```bash
cd backend
npm install
```

### Step 3: Start Backend Server
```bash
# In backend directory
npm start
```

You should see:
```
✅ MongoDB connected
🚀 Server running on port 5000
```

### Step 4: Install Frontend Dependencies
Open a NEW terminal window:
```bash
cd client
npm install
```

### Step 5: Start Frontend
```bash
# In client directory
npm start
```

Browser will automatically open to `http://localhost:3000`

### Step 6: Login
- Go to `http://localhost:3000`
- Use default credentials:
  - **Teacher**: `admin@example.com` / `admin`
  - **Student**: `student@example.com` / `student`

## ✅ Verification Checklist

- [ ] MongoDB is running
- [ ] Backend server shows "Server running on port 5000"
- [ ] Frontend opens in browser
- [ ] Can login with default credentials
- [ ] Can see student dashboard or teacher dashboard

## 🎯 Quick Test

1. **As Student**: Login → Select "Exam Mode" → Start session
2. **As Teacher**: Login → See student in dashboard → Click to monitor

## 🐛 Common Issues

**"MongoDB connection error"**
- Start MongoDB: `mongod`
- Or update `MONGO_URI` in `backend/.env`

**"Port 5000 already in use"**
- Change `PORT` in `backend/.env` to another port (e.g., 5001)
- Update frontend API URL accordingly

**"Cannot find module"**
- Run `npm install` in both `backend/` and `client/` directories

**"Camera not working"**
- Allow browser permissions
- Use Chrome or Firefox
- Ensure HTTPS in production

## 📞 Need Help?

Check `README.md` for detailed documentation.

