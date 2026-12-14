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
}, { timestamps: true });

function getNotificationModel() {
  const db = mongoose.connection;
  try {
    return db.model('Notification');
  } catch (_) {
    return db.model('Notification', notificationSchema);
  }
}

// Get notifications for student from university_system DB
router.get('/', auth, async (req, res) => {
  try {
    const Notification = getNotificationModel();
    const notifications = await Notification.find({
      $or: [
        { recipientType: 'all' },
        { recipientType: 'students' },
        { recipients: req.student._id },
        { student: req.student._id },
      ],
      status: 'sent',
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.json(notifications);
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

router.notifyAdminOfRegistration = notifyAdminOfRegistration;

module.exports = router;
