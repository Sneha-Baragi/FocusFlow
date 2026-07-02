const express = require('express');
const Exam = require('../models/Exam');
const User = require('../models/User');
const router = express.Router();

// Create a new exam
router.post('/create', async (req, res) => {
    try {
        const { title, subject, durationMinutes, createdBy } = req.body;
        if (!title || !createdBy) {
            return res.status(400).json({ ok: false, message: 'Title and Creator are required' });
        }

        const newExam = await Exam.create({
            title,
            subject,
            durationMinutes,
            createdBy,
            isActive: true
        });
        res.json({ ok: true, exam: newExam });
    } catch (err) {
        res.status(500).json({ ok: false, message: err.message });
    }
});

// Get all active exams
router.get('/list', async (req, res) => {
    try {
        const exams = await Exam.find({ isActive: true }).sort({ createdAt: -1 });
        res.json({ ok: true, exams });
    } catch (err) {
        res.status(500).json({ ok: false, message: err.message });
    }
});

module.exports = router;
