const express = require('express');
const MonitorEvent = require('../models/MonitorEvent');
const Session = require('../models/Session');
const User = require('../models/User');

const router = express.Router();

// ingest an event
router.post('/event', async (req, res) => {
  try {
    const { userId, sessionId, type, meta } = req.body;
    const ev = await MonitorEvent.create({ userId, sessionId, type, meta, ts: new Date() });
    
    // Risk scoring
    let scoreInc = 0;
    if (type === 'PASTE') scoreInc = 20;
    else if (type === 'COPY') scoreInc = 15;
    else if (type === 'TAB_SWITCH') scoreInc = 10;
    else if (type === 'MULTIPLE_FACES') scoreInc = 25;
    else if (type === 'FACE_MISMATCH') scoreInc = 30;
    else if (type === 'MOBILE_USE_DETECTED') scoreInc = 40;
    else if (type === 'OBJECT_DETECTED') scoreInc = 35;
    else if (type === 'VOICE_DETECTED') scoreInc = 15;
    else if (type === 'FACE_MISSING') scoreInc = 5;
    else scoreInc = 1;
    
    if (sessionId) {
      await Session.findByIdAndUpdate(sessionId, { $inc: { riskScore: scoreInc } });
    }
    
    // Get user name for teacher dashboard
    let userName = null;
    if (userId) {
      try {
        const user = await User.findById(userId).lean();
        if (user) userName = user.name;
      } catch (e) {
        // Ignore user fetch errors
      }
    }
    
    // Emit to teacher room via socket
    const io = req.app.get('io');
    io.to('teacher-room').emit('student-alert', { 
      userId, 
      sessionId, 
      type, 
      meta, 
      ts: new Date(),
      userName 
    });
    
    // Also emit to session room
    io.to(sessionId).emit('monitor-event', {
      userId,
      sessionId,
      type,
      meta,
      timestamp: new Date()
    });
    
    res.json({ ok: true, ev });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// Get events for a session
router.get('/events/:sessionId', async (req, res) => {
  try {
    const events = await MonitorEvent.find({ sessionId: req.params.sessionId })
      .sort({ ts: -1 })
      .lean();
    res.json({ ok: true, events });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

module.exports = router;
