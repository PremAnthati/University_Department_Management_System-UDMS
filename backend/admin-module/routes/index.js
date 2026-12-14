const express = require('express');
const { auth, requireAdmin } = require('../middleware/auth');
const router = express.Router();

router.use('/auth', require('./auth'));
router.use(auth, requireAdmin);
router.use('/students', require('./students'));
router.use('/courses', require('./courses'));
router.use('/departments', require('./departments'));
router.use('/faculty', require('./faculty'));
router.use('/attendance', require('./attendance'));
router.use('/grades', require('./grades'));
router.use('/notifications', require('./notifications'));
router.use('/reports', require('./reports'));
router.use('/resources', require('./resources'));
router.use('/inventory', require('./inventory'));

module.exports = router;
