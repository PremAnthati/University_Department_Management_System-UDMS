const { getStudentModel } = require('../models/SharedStudent');
const { createSessions } = require('../../sessions');

const isEligible = (account) =>
  account.role === 'student' && account.status === 'approved' && account.isActive === true;
const sessions = createSessions('student', getStudentModel, isEligible);

module.exports = { auth: sessions.auth, isEligible, sessions };
