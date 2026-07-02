// backend/routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'secret';

// Register
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    if (!email || !password) {
      return res.status(400).json({ ok: false, message: 'Email and password required' });
    }
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash: hash, role });
    return res.json({ ok: true, userId: user._id, user: { id: user._id, name: user.name, role: user.role } });
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(409).json({ ok: false, message: 'Email already registered' });
    }
    return res.status(400).json({ ok: false, message: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    // Handle default admin account - create if doesn't exist
    if (email === 'admin@example.com' && password === 'admin') {
      let user = await User.findOne({ email: 'admin@example.com' });
      if (!user) {
        // Create default admin user
        const hash = await bcrypt.hash('admin', 10);
        user = await User.create({ 
          name: 'Admin', 
          email: 'admin@example.com', 
          passwordHash: hash, 
          role: 'teacher' 
        });
        console.log("✅ Created default admin user");
      }
      await User.findByIdAndUpdate(user._id, { $inc: { loginCount: 1 }, lastLoginAt: new Date() });
      const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
      return res.json({ ok: true, token, user: { id: user._id, name: user.name, role: user.role } });
    }

    // Handle default student account - create if doesn't exist
    if (email === 'student@example.com' && password === 'student') {
      let user = await User.findOne({ email: 'student@example.com' });
      if (!user) {
        // Create default student user
        const hash = await bcrypt.hash('student', 10);
        user = await User.create({ 
          name: 'Student', 
          email: 'student@example.com', 
          passwordHash: hash, 
          role: 'student' 
        });
        console.log("✅ Created default student user");
      }
      await User.findByIdAndUpdate(user._id, { $inc: { loginCount: 1 }, lastLoginAt: new Date() });
      const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
      return res.json({ ok: true, token, user: { id: user._id, name: user.name, role: user.role } });
    }

    // Regular login for other users
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ ok: false, message: 'Invalid credentials' });
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ ok: false, message: 'Invalid credentials' });
    await User.findByIdAndUpdate(user._id, { $inc: { loginCount: 1 }, lastLoginAt: new Date() });
    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
    return res.json({ ok: true, token, user: { id: user._id, name: user.name, role: user.role } });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ ok: false, message: err.message });
  }
});

// POST /api/auth/face - save face descriptor for user (enrollment)
router.post('/face', async (req, res) => {
  try {
    const { userId, descriptor } = req.body;
    if (!userId || !descriptor) return res.status(400).json({ ok: false, message: 'userId & descriptor required' });
    // Save descriptor array as-is
    const user = await User.findByIdAndUpdate(userId, { faceDescriptor: descriptor }, { new: true });
    if (!user) return res.status(404).json({ ok: false, message: 'User not found' });
    return res.json({ ok: true, userId: user._id });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
});

// GET /api/auth/descriptor/:userId - return stored descriptor
router.get('/descriptor/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).lean();
    if (!user) return res.status(404).json({ ok: false, message: 'User not found' });
    return res.json({ ok: true, descriptor: user.faceDescriptor || [] });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
});

// List users (basic admin/diagnostic)
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({}, { passwordHash: 0 }).sort({ createdAt: -1 }).lean();
    return res.json({ ok: true, users });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
});

module.exports = router;
