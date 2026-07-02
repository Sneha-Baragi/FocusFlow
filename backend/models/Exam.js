const mongoose = require('mongoose');

const ExamSchema = new mongoose.Schema({
    title: { type: String, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    subject: { type: String },
    durationMinutes: { type: Number, default: 60 },
    accessCode: { type: String }, // Optional code for students to enter
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    description: { type: String }
});

module.exports = mongoose.model('Exam', ExamSchema);
