const Admin = require('../models/Admin');
const { createSessions } = require('../../sessions');

const isEligible = (account) => account.role === 'admin' && account.isActive !== false;
const sessions = createSessions('admin', () => Admin, isEligible);
const requireAdmin = (req, res, next) => {
  if (req.userRole !== 'admin') return res.status(403).json({ error: 'Administrator access required.' });
  next();
};

module.exports = { auth: sessions.auth, requireAdmin, isEligible, sessions };
