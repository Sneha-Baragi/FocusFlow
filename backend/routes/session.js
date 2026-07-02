const express = require('express');
const Session = require('../models/Session');
const User = require('../models/User');
const MonitorEvent = require('../models/MonitorEvent');
const router = express.Router();

// start a session
router.post('/start', async (req, res) => {
  try {
    const { userId, testId, type } = req.body;

    // Validate userId is a valid ObjectId
    if (!userId) {
      return res.status(400).json({ ok: false, message: 'userId is required' });
    }

    // Check if userId is a valid MongoDB ObjectId
    const mongoose = require('mongoose');
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        ok: false,
        message: 'Invalid userId format. Please login again.'
      });
    }

    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ ok: false, message: 'User not found. Please login again.' });
    }

    const session = await Session.create({
      userId,
      testId: testId || `T-${type}-${Date.now()}`,
      type: type || 'exam',
      startTime: new Date(),
      status: 'running'
    });
    res.json({ ok: true, session });
  } catch (err) {
    console.error("Session start error:", err);
    res.status(400).json({ ok: false, message: err.message });
  }
});

// finish a session
router.post('/:id/finish', async (req, res) => {
  try {
    const updates = {
      status: 'finished',
      endTime: new Date()
    };

    // Allow updating score and meta if provided
    if (req.body.score !== undefined) updates.score = req.body.score;
    if (req.body.meta) updates.meta = req.body.meta;

    const s = await Session.findByIdAndUpdate(req.params.id, updates, { new: true });
    
    // Notify mobile/clients that session is finished
    const io = req.app.get('io');
    if (io) {
      io.to(req.params.id).emit('session-finished', { session: s });
    }

    res.json({ ok: true, session: s });
  } catch (err) {
    res.status(400).json({ ok: false, message: err.message });
  }
});

// Get all active sessions
router.get('/active', async (req, res) => {
  try {
    // If query param 'all' is true, return everything. Otherwise return running only.
    const filter = req.query.all ? {} : { status: 'running' };

    const sessions = await Session.find(filter)
      .populate('userId', 'name email')
      .sort({ startTime: -1 })
      .lean();
    res.json({ ok: true, sessions });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// Get session details with events
router.get('/:id', async (req, res) => {
  try {
    const session = await Session.findById(req.params.id)
      .populate('userId', 'name email')
      .lean();
    if (!session) return res.status(404).json({ ok: false, message: 'Session not found' });

    const events = await MonitorEvent.find({ sessionId: req.params.id })
      .sort({ ts: -1 })
      .lean();

    res.json({ ok: true, session, events });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// Get all sessions for a user
router.get('/user/:userId', async (req, res) => {
  try {
    const sessions = await Session.find({ userId: req.params.userId })
      .sort({ startTime: -1 })
      .lean();
    res.json({ ok: true, sessions });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

module.exports = router;
