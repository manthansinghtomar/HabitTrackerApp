const DailyLog = require('../models/DailyLog');
const Habit = require('../models/Habit');

exports.toggleHabit = async (req, res) => {
  try {
    const { date, habitId } = req.body;
    const userId = req.user.id;
    const activeHabitsCount = await Habit.countDocuments({ userId, isActive: true });

    let log = await DailyLog.findOne({ userId, date });

    if (!log) {
      log = await DailyLog.create({
        userId,
        date,
        completedHabits: [habitId],
        totalHabitsCount: activeHabitsCount
      });
    } else {
      const exists = log.completedHabits.some(id => id.toString() === habitId);
      if (exists) {
        log.completedHabits = log.completedHabits.filter(id => id.toString() !== habitId);
      } else {
        log.completedHabits.push(habitId);
      }
      log.totalHabitsCount = Math.max(activeHabitsCount, log.completedHabits.length);
      await log.save();
    }

    res.json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getCalendarLogs = async (req, res) => {
  try {
    const { month } = req.query; // Format: "YYYY-MM"
    const logs = await DailyLog.find({
      userId: req.user.id,
      date: { $regex: `^${month}` }
    }).populate('completedHabits', 'title category color');

    const formatted = logs.map(log => {
      const completed = log.completedHabits.length;
      const total = log.totalHabitsCount || 1;
      const percentage = Math.round((completed / total) * 100);
      return {
        date: log.date,
        completedCount: completed,
        totalCount: total,
        percentage: Math.min(percentage, 100),
        completedHabits: log.completedHabits,
        isRestDay: log.isRestDay
      };
    });

    res.json(formatted);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAnalytics = async (req, res) => {
  try {
    const userId = req.user.id;
    const allLogs = await DailyLog.find({ userId }).sort({ date: -1 });
    const activeHabits = await Habit.find({ userId, isActive: true });

    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;

    const ascLogs = [...allLogs].reverse();
    let prevDate = null;

    for (const log of ascLogs) {
      const ratio = log.totalHabitsCount > 0 ? log.completedHabits.length / log.totalHabitsCount : 0;
      const isSuccessfulDay = ratio >= 0.5 || log.isRestDay;

      if (isSuccessfulDay) {
        if (prevDate) {
          const diffDays = (new Date(log.date) - new Date(prevDate)) / (1000 * 60 * 60 * 24);
          tempStreak = diffDays === 1 ? tempStreak + 1 : 1;
        } else {
          tempStreak = 1;
        }
        longestStreak = Math.max(longestStreak, tempStreak);
        prevDate = log.date;
      } else {
        tempStreak = 0;
        prevDate = null;
      }
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (prevDate === todayStr || prevDate === yesterdayStr) {
      currentStreak = tempStreak;
    }

    const last30Logs = allLogs.slice(0, 30);
    let totalPercentageSum = 0;
    last30Logs.forEach(log => {
      if (log.totalHabitsCount > 0) {
        totalPercentageSum += Math.min((log.completedHabits.length / log.totalHabitsCount) * 100, 100);
      }
    });
    const consistencyScore = last30Logs.length > 0 ? Math.round(totalPercentageSum / last30Logs.length) : 0;

    const habitStats = activeHabits.map(habit => {
      const doneCount = last30Logs.filter(log =>
        log.completedHabits.some(id => id.toString() === habit._id.toString())
      ).length;
      const rate = last30Logs.length > 0 ? Math.round((doneCount / last30Logs.length) * 100) : 0;

      return {
        habitId: habit._id,
        title: habit.title,
        category: habit.category,
        color: habit.color,
        completedDays: doneCount,
        consistencyRate: rate
      };
    });

    res.json({
      currentStreak,
      longestStreak,
      consistencyScore,
      totalTrackedDays: allLogs.length,
      habitStats
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};