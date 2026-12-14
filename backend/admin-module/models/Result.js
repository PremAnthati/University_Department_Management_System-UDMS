const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  subject: { type: String, required: true },
  grade: {
    type: String,
    enum: ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F', 'I', 'W'],
    required: true
  },
  gradePoints: { type: Number, required: true, min: 0, max: 4 },
  credits: { type: Number, required: true, min: 0 },
  semester: { type: String, required: true },
  year: { type: Number, required: true },
  status: {
    type: String,
    enum: ['draft', 'published', 'finalized'],
    default: 'finalized'
  },
  remarks: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt field before saving
resultSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

// Index for efficient queries
resultSchema.index({ student: 1, course: 1, semester: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Result', resultSchema);