const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  studentId: { type: String, required: true, unique: true },
  department: { type: String, required: true },
  year: { type: Number, required: true },
  semester: { type: String, required: true },
  dateOfBirth: { type: Date },
  phone: { type: String },
  address: {
    street: { type: String },
    city: { type: String },
    state: { type: String },
    zipCode: { type: String },
    country: { type: String, default: 'USA' }
  },
  emergencyContact: {
    name: { type: String },
    relationship: { type: String },
    phone: { type: String }
  },
  academicInfo: {
    gpa: { type: Number, min: 0, max: 4, default: 0 },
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
    type: { type: String, enum: ['transcript', 'id_card', 'certificate', 'proof_of_enrollment', 'other'] },
    filename: { type: String },
    url: { type: String },
    uploadedAt: { type: Date, default: Date.now }
  }],
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'graduated', 'withdrawn'], default: 'pending' },
  registrationDate: { type: Date, default: Date.now },
  password: { type: String, required: true },
  role: { type: String, default: 'student' },
  lastLogin: { type: Date },
  isActive: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt field before saving
studentSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

// Remove password from JSON output
studentSchema.methods.toJSON = function() {
  const studentObject = this.toObject();
  delete studentObject.password;
  return studentObject;
};

module.exports = mongoose.model('Student', studentSchema);
