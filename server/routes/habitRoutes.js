const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const { getHabits, createHabit, deleteHabit } = require('../controllers/habitController');

router.get('/', auth, getHabits);
router.post('/', auth, createHabit);
router.delete('/:id', auth, deleteHabit);

module.exports = router;