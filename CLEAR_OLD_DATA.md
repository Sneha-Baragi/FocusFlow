# 🔧 Clear Old Invalid Data - Quick Fix

## The Problem
You're seeing the error because old localStorage data contains invalid user IDs like `"offline_student_id"`.

## Quick Fix (Choose One)

### Option 1: Clear Browser Data (Easiest)
1. Open browser DevTools (F12)
2. Go to **Application** tab (Chrome) or **Storage** tab (Firefox)
3. Click **Local Storage** → `http://localhost:3000`
4. Click **Clear All** or delete all items
5. **Refresh the page** and login again

### Option 2: Use Browser Console
1. Open browser DevTools (F12)
2. Go to **Console** tab
3. Type and press Enter:
   ```javascript
   localStorage.clear(); location.reload();
   ```
4. Login again

### Option 3: Logout and Login
1. Click **Logout** button
2. Login again with:
   - Email: `student@example.com`
   - Password: `student`

## After Clearing Data

1. **Make sure backend is running** (restart if needed):
   ```bash
   cd backend
   npm start
   ```

2. **Login again** - The system will now create a real user with proper ObjectId

3. **Try starting a session** - Should work now!

## Verification

After login, check browser console (F12):
- You should see: `Login successful, user ID: [24-character hex string]`
- NOT: `offline_student_id`

The user ID should look like: `507f1f77bcf86cd799439011` (24 hex characters)

---

**The code now automatically detects and clears invalid IDs, but you need to clear old data first!**

