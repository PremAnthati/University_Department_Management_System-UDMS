const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { notifyAdminOfRegistration } = require('./notifications');
const { getStudentModel } = require('../models/SharedStudent');
const { auth, isEligible, sessions } = require('../middleware/auth');
const { authenticationLimiter, passwordChangeLimiter, registrationLimiter } = require('../../security');

const router = express.Router();

// ─── POST /api/auth/register ─────────────────────────────────────────────────
router.post('/register', registrationLimiter, [
  body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('studentId').trim().notEmpty().withMessage('Student ID is required'),
  body('department').trim().notEmpty().withMessage('Department is required'),
  body('year').isInt({ min: 1, max: 4 }).withMessage('Year must be 1–4'),
  body('semester').trim().notEmpty().withMessage('Semester is required'),
  body('password').isString().bail().isLength({ min: 10 }).custom(value => Buffer.byteLength(value) <= 72).withMessage('Password must be at least 10 characters and at most 72 bytes'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array().map(({ msg, path }) => ({ msg, path })) });
    }

    const Student = getStudentModel();
    const { name, email, studentId, department, year, semester,
            dateOfBirth, phone, address, emergencyContact, password } = req.body;

    // Check for duplicate email or studentId
    const existing = await Student.findOne({ $or: [{ email }, { studentId }] });
    if (existing) {
      return res.status(409).json({ error: 'Student with this email or student ID already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const student = new Student({
      name, email, studentId, department, year, semester,
      dateOfBirth, phone, address, emergencyContact,
      password: hashedPassword,
      status: 'pending',
      isActive: false,
      role: 'student',
    });

    const saved = await student.save();
    await notifyAdminOfRegistration(saved);

    res.status(201).json({
      message: 'Registration successful. Please wait for admin approval.',
      student: { name: saved.name, email: saved.email, studentId: saved.studentId, status: saved.status },
    });
  } catch (error) {
    console.error('Registration error:', error.message);
    if (error.code === 11000) {
      return res.status(409).json({ error: 'Student with this email or student ID already exists' });
    }
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
router.post('/login', authenticationLimiter, [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isString().bail().notEmpty().custom(value => Buffer.byteLength(value) <= 72).withMessage('A valid password is required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array().map(({ msg, path }) => ({ msg, path })) });
    }

    const { email, password } = req.body;
    const Student = getStudentModel();

    const student = await Student.findOne({ email });
    if (!student) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, student.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Must be approved to log in
    if (!isEligible(student)) {
      const messages = {
        pending: 'Your access request is awaiting administrator approval.',
        rejected: 'Your access request was declined. Contact your department for help.',
      };
      return res.status(401).json({ error: messages[student.status] || 'Your account is inactive. Contact your department for help.' });
    }

    // Update last login (best-effort)
    Student.findByIdAndUpdate(student._id, { lastLogin: new Date() }).catch(() => {});

    await sessions.start(req, res, student);

    const studentResponse = student.toJSON(); // password removed by toJSON()
    res.json({ student: studentResponse, role: 'student' });
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

router.post('/logout', sessions.logout);

// ─── GET /api/auth/profile ────────────────────────────────────────────────────
router.get('/profile', auth, async (req, res) => {
  try {
    res.json(req.student.toJSON());
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch profile.' });
  }
});

// ─── PUT /api/auth/profile ────────────────────────────────────────────────────
router.put('/profile', auth, [
  body('name').optional().trim().isLength({ min: 2 }).withMessage('Name must be ≥ 2 characters'),
  body('phone').optional().isMobilePhone().withMessage('Valid phone required'),
  body('dateOfBirth').optional().isISO8601().withMessage('Valid date required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array().map(({ msg, path }) => ({ msg, path })) });
    }

    const fields = ['name', 'phone', 'dateOfBirth', 'address', 'emergencyContact'];
    const updates = Object.fromEntries(fields
      .filter((field) => Object.hasOwn(req.body, field))
      .map((field) => [field, req.body[field]]));

    const Student = getStudentModel();
    const updated = await Student.findByIdAndUpdate(req.student._id, { $set: updates }, { returnDocument: 'after', runValidators: true });
    if (!updated) return res.status(404).json({ error: 'Student not found' });

    res.json(updated.toJSON());
  } catch (error) {
    console.error('Profile update error:', error.message);
    res.status(400).json({ error: 'Failed to update profile.' });
  }
});

// ─── PUT /api/auth/change-password ───────────────────────────────────────────
router.put('/change-password', auth, passwordChangeLimiter, [
  body('currentPassword').isString().bail().notEmpty().custom(value => Buffer.byteLength(value) <= 72).withMessage('Current password required'),
  body('newPassword').isString().bail().isLength({ min: 10 }).custom(value => Buffer.byteLength(value) <= 72).withMessage('New password must be at least 10 characters and at most 72 bytes'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array().map(({ msg, path }) => ({ msg, path })) });
    }

    const { currentPassword, newPassword } = req.body;
    const isValid = await bcrypt.compare(currentPassword, req.student.password);
    if (!isValid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    const Student = getStudentModel();
    const { modifiedCount } = await Student.updateOne(
      { _id: req.student._id, password: req.student.password },
      { $set: { password: hashed } }
    );
    if (!modifiedCount) return res.status(409).json({ error: 'The password has already changed.' });

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error.message);
    res.status(500).json({ error: 'Failed to change password.' });
  }
});

module.exports = router;
