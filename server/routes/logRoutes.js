const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const { toggleHabit, getCalendarLogs, getAnalytics } = require('../controllers/logController');

router.post('/toggle', auth, toggleHabit);
router.get('/calendar', auth, getCalendarLogs);
router.get('/analytics', auth, getAnalytics);

module.exports = router;