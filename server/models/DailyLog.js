const mongoose = require('mongoose');

const dailyLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // "YYYY-MM-DD" format
  completedHabits: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Habit' }],
  totalHabitsCount: { type: Number, required: true, default: 0 },
  isRestDay: { type: Boolean, default: false }
}, { timestamps: true });

dailyLogSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DailyLog', dailyLogSchema);