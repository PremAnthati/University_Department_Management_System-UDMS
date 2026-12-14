const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty', required: true },
  date: { type: Date, required: true },
  status: {
    type: String,
    enum: ['present', 'absent', 'late', 'excused'],
    required: true
  },
  classType: {
    type: String,
    enum: ['lecture', 'lab', 'tutorial', 'seminar'],
    default: 'lecture'
  },
  duration: { type: Number, default: 60 }, // Duration in minutes
  remarks: { type: String },
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty', required: true },
  markedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Compound index to prevent duplicate attendance records
attendanceSchema.index({ student: 1, course: 1, date: 1, classType: 1 }, { unique: true });

// Update the updatedAt field before saving
attendanceSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('Attendance', attendanceSchema);