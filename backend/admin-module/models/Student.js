const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  studentId: { type: String, required: true, unique: true },
  registration_id: { type: String, default() { return this._id.toString(); } },
  department: { type: String, required: true },
  year: { type: Number, required: true },
  semester: { type: String, required: true }, // e.g., "Fall 2024", "Spring 2025"
  dateOfBirth: { type: Date },
  phone: { type: String },
  address: {
    street: { type: String },
    city: { type: String },
    state: { type: String },
    zipCode: { type: String },
    country: { type: String, default: 'India' }
  },
  emergencyContact: {
    name: { type: String },
    relationship: { type: String },
    phone: { type: String }
  },
  academicInfo: {
    gpa: { type: Number, min: 0, max: 10, default: 0 },
    totalCredits: { type: Number, default: 0 },
    major: { type: String },
    minor: { type: String }
  },
  enrolledCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  completedCourses: [{
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
    grade: { type: String },
    gradePoints: { type: Number },
    semester: { type: String },
    year: { type: Number }
  }],
  documents: [{
    type: { type: String, enum: ['transcript', 'id_card', 'certificate', 'other'] },
    filename: { type: String },
    url: { type: String },
    uploadedAt: { type: Date, default: Date.now }
  }],
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'graduated', 'withdrawn'],
    default: 'pending'
  },
  registrationDate: { type: Date, default: Date.now },
  password: { type: String, required: true }, // For authentication
  role: { type: String, default: 'student' },
  lastLogin: { type: Date },
  sessionVersion: { type: Number, default: 0 },
  isActive: { type: Boolean, default: false },
}, {
  // ✅ Use Mongoose built-in timestamps instead of manually managing createdAt/updatedAt
  timestamps: true,
});

// ✅ Index for fast department/year/status filtering
studentSchema.index({ department: 1, year: 1, status: 1 });

// Remove password from JSON output
studentSchema.methods.toJSON = function () {
  const studentObject = this.toObject();
  delete studentObject.password;
  return studentObject;
};

module.exports = mongoose.model('Student', studentSchema);
