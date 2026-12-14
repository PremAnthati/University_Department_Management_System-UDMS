const express = require('express');
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const { auth, requireAdmin, isEligible, sessions } = require('../middleware/auth');
const { authenticationLimiter } = require('../../security');

const router = express.Router();

router.post('/login', authenticationLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password || Buffer.byteLength(password) > 72) {
      return res.status(400).send({ error: 'Email and password are required' });
    }

    const user = await Admin.findOne({ email: email.trim().toLowerCase() });
    const role = 'admin';

    if (!user || !isEligible(user)) {
      return res.status(401).send({ error: 'Invalid credentials' });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).send({ error: 'Invalid credentials' });
    }

    await sessions.start(req, res, user);

    // Remove password from response
    const userResponse = { ...user.toObject() };
    delete userResponse.password;

    res.send({
      user: userResponse,
      role
    });
  } catch (e) {
    console.error('Login error:', e);
    res.status(500).send({ error: 'Internal server error' });
  }
});

router.post('/logout', sessions.logout);

// Existing administrators can create additional administrator accounts.
router.post('/register-admin', auth, requireAdmin, async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' ||
        password.length < 10 || Buffer.byteLength(password) > 72) {
      return res.status(400).json({ error: 'Valid email and a 10–72 byte password are required.' });
    }
    const admin = new Admin({
      username, email: email.trim().toLowerCase(), password: await bcrypt.hash(password, 12),
    });
    await admin.save();
    const response = admin.toObject();
    delete response.password;
    res.status(201).send({ admin: response });
  } catch (e) {
    res.status(400).json({ error: 'Could not create the administrator account.' });
  }
});

router.get('/profile', auth, requireAdmin, (req, res) => {
  try {
    const userResponse = req.user.toObject ? req.user.toObject() : { ...req.user };
    delete userResponse.password;
    res.send({ user: userResponse, role: req.userRole });
  } catch (e) {
    console.error('Profile fetch error:', e.message);
    res.status(500).send({ error: 'Internal server error' });
  }
});

module.exports = router;
