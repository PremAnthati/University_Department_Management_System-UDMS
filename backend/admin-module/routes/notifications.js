const express = require('express');
const router = express.Router();
const { isObjectIdOrHexString } = require('mongoose');
const Notification = require('../models/Notification');
const Student = require('../models/Student');
const { auth } = require('../middleware/auth');

// Get notifications
router.get('/', auth, async (req, res) => {
  try {
    const { type, priority, status, recipientType, limit = 50 } = req.query;
    let query = {};

    if (type) query.type = type;
    if (priority) query.priority = priority;
    if (status) query.status = status;
    if (recipientType) query.recipientType = recipientType;

    const notifications = await Notification.find(query)
      .populate('sender', 'username email')
      .populate('recipients', 'name email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get notification by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id)
      .populate('sender', 'username email')
      .populate('recipients', 'name email')
      .populate('readBy', 'name email');

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json(notification);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create new notification
router.post('/', auth, async (req, res) => {
  try {
    const { title, message, type, recipientType = 'all', priority, scheduledDate, recipients = [] } = req.body;
    if (recipientType === 'specific_users') {
      if (!Array.isArray(recipients) || !recipients.length || !recipients.every(isObjectIdOrHexString)) {
        return res.status(400).json({ message: 'Select at least one student.' });
      }
      if (await Student.countDocuments({ _id: { $in: recipients } }) !== new Set(recipients).size) {
        return res.status(400).json({ message: 'One or more selected students no longer exist.' });
      }
    }

    const scheduled = scheduledDate ? new Date(scheduledDate) : null;
    if (scheduled && !(scheduled.getTime() > Date.now())) {
      return res.status(400).json({ message: 'Choose a future delivery date.' });
    }

    const notification = new Notification({
      title, message, type, recipientType, priority,
      recipients: recipientType === 'specific_users' ? recipients : [],
      sender: req.user._id,
      status: scheduled ? 'scheduled' : 'sent',
      scheduledDate: scheduled || undefined,
      sentAt: scheduled ? null : new Date(),
    });
    const savedNotification = await notification.save();
    const populatedNotification = await Notification.findById(savedNotification._id)
      .populate('sender', 'username email')
      .populate('recipients', 'name email');

    res.status(201).json(populatedNotification);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update notification
router.put('/:id', auth, async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      req.body,
      { returnDocument: 'after', runValidators: true }
    )
      .populate('sender', 'username email')
      .populate('recipients', 'name email');

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json(notification);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete notification
router.delete('/:id', auth, async (req, res) => {
  try {
    const notification = await Notification.findByIdAndDelete(req.params.id);

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json({ message: 'Notification deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Mark notification as read
router.put('/:id/read', auth, async (req, res) => {
  try {
    const { userId } = req.body;
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    if (!notification.readBy.includes(userId)) {
      notification.readBy.push(userId);
    }

    await notification.save();

    const updatedNotification = await Notification.findById(req.params.id)
      .populate('sender', 'username email')
      .populate('readBy', 'name email');

    res.json(updatedNotification);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Send notification (change status to sent)
router.put('/:id/send', auth, async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      {
        status: 'sent',
        sentAt: new Date()
      },
      { returnDocument: 'after' }
    )
      .populate('sender', 'username email')
      .populate('recipients', 'name email');

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json(notification);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get notifications for a specific user
router.get('/user/:userId', auth, async (req, res) => {
  try {
    const { limit = 20, unreadOnly = false } = req.query;

    let query = {
      $or: [
        { recipientType: 'all' },
        { recipientType: 'specific_users', recipients: req.params.userId }
      ]
    };

    if (unreadOnly === 'true') {
      query.readBy = { $ne: req.params.userId };
    }

    const notifications = await Notification.find(query)
      .populate('sender', 'username email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    // Mark as read if requested
    if (req.query.markAsRead === 'true') {
      await Notification.updateMany(
        { _id: { $in: notifications.map(n => n._id) } },
        { $addToSet: { readBy: req.params.userId } }
      );
    }

    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get notification statistics
router.get('/stats/overview', auth, async (req, res) => {
  try {
    const stats = await Notification.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          sent: { $sum: { $cond: [{ $eq: ['$status', 'sent'] }, 1, 0] } },
          scheduled: { $sum: { $cond: [{ $eq: ['$status', 'scheduled'] }, 1, 0] } },
          draft: { $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 1, 0] } },
          byType: { $push: '$type' },
          byPriority: { $push: '$priority' }
        }
      }
    ]);

    if (stats.length === 0) {
      return res.json({
        total: 0,
        sent: 0,
        scheduled: 0,
        draft: 0,
        typeDistribution: {},
        priorityDistribution: {}
      });
    }

    const result = stats[0];

    // Calculate distributions
    const typeDistribution = {};
    const priorityDistribution = {};

    result.byType.forEach(type => {
      typeDistribution[type] = (typeDistribution[type] || 0) + 1;
    });

    result.byPriority.forEach(priority => {
      priorityDistribution[priority] = (priorityDistribution[priority] || 0) + 1;
    });

    res.json({
      total: result.total,
      sent: result.sent,
      scheduled: result.scheduled,
      draft: result.draft,
      typeDistribution,
      priorityDistribution
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Bulk create notifications
router.post('/bulk', auth, async (req, res) => {
  try {
    const { notifications } = req.body;

    const savedNotifications = await Notification.insertMany(notifications);
    const populatedNotifications = await Notification.find({
      _id: { $in: savedNotifications.map(n => n._id) }
    })
      .populate('sender', 'username email')
      .populate('recipients', 'name email');

    res.status(201).json(populatedNotifications);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;