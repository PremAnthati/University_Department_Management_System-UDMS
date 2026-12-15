const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  category: { type: String, default: 'General' },
  type: {
    type: String,
    enum: ['info', 'success', 'warning', 'error', 'announcement', 'reminder'],
    default: 'info'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  recipientType: {
    type: String,
    enum: ['all', 'students', 'faculty', 'admins', 'specific_users'],
    default: 'all'
  },
  recipients: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }], // For specific users
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' }, // For student-specific notifications
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  relatedEntity: {
    type: {
      type: String,
      enum: ['course', 'grade', 'attendance', 'resource', 'general']
    },
    id: { type: mongoose.Schema.Types.ObjectId }
  },
  channels: [{
    type: String,
    enum: ['in_app', 'email', 'sms'],
    default: ['in_app']
  }],
  scheduledDate: { type: Date },
  expiryDate: { type: Date },
  isRead: { type: Boolean, default: false },
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'sent', 'failed'],
    default: 'sent'
  },
  sentAt: { type: Date, default: Date.now },
  metadata: { type: Object }, // Additional data for specific notification types
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt field before saving
notificationSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

// Index for efficient queries
notificationSchema.index({ recipientType: 1, status: 1, createdAt: -1 });
notificationSchema.index({ 'recipients': 1 });
notificationSchema.index({ scheduledDate: 1 });

module.exports = mongoose.model('Notification', notificationSchema);