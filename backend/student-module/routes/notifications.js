const express = require('express');
const mongoose = require('mongoose');
const { auth } = require('../middleware/auth');

const router = express.Router();

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  category: { type: String, default: 'General' },
  type: { type: String, default: 'info' },
  priority: { type: String, default: 'medium' },
  recipientType: { type: String, default: 'all' },
  recipients: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
  readBy: [{ type: mongoose.Schema.Types.ObjectId }],
  status: { type: String, default: 'sent' },
  sentAt: { type: Date, default: Date.now },
  scheduledDate: Date,
  expiryDate: Date,
}, { timestamps: true });

function getNotificationModel() {
  const db = mongoose.connection;
  try {
    return db.model('Notification');
  } catch (_) {
    return db.model('Notification', notificationSchema);
  }
}

async function getStudentNotifications(id, limit) {
  const now = new Date();
  const notifications = await getNotificationModel().find({
    $and: [
      { $or: [{ status: 'sent' }, { status: 'scheduled', scheduledDate: { $lte: now } }] },
      { $or: [{ expiryDate: null }, { expiryDate: { $gt: now } }] },
      { $or: [
        { student: id, recipientType: { $nin: ['admins', 'faculty'] } },
        { student: null, recipients: id, recipientType: { $nin: ['admins', 'faculty'] } },
        { student: null, 'recipients.0': { $exists: false }, recipientType: { $in: ['all', 'students'] } },
      ] },
    ],
  })
    .select('title message type priority readBy sentAt scheduledDate createdAt status')
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .lean();

  return notifications.map(({ _id, title, message, type, priority, sentAt, scheduledDate, createdAt, status, readBy }) => ({
    _id, id: _id, title, message, type, priority,
    date: (status === 'scheduled' ? scheduledDate : sentAt) || createdAt,
    read: readBy?.some(studentId => String(studentId) === String(id)) ?? false,
  }));
}

router.get('/', auth, async (req, res) => {
  try {
    res.json(await getStudentNotifications(req.student._id, 50));
  } catch (error) {
    console.error('Notifications error:', error.message);
    res.status(500).json({ error: 'Failed to load notifications' });
  }
});

// Create admin notification directly in university_system DB when a student registers
const notifyAdminOfRegistration = async (studentData) => {
  try {
    const Notification = getNotificationModel();
    await Notification.create({
      title: 'New Student Registration',
      message: `New student ${studentData.name} (${studentData.email}) has registered and is pending approval.`,
      category: 'Academic',
      type: 'announcement',
      priority: 'medium',
      recipientType: 'admins',
      status: 'sent',
    });
  } catch (error) {
    console.error('Failed to notify admin:', error.message);
  }
};

router.getStudentNotifications = getStudentNotifications;
router.notifyAdminOfRegistration = notifyAdminOfRegistration;

module.exports = router;
