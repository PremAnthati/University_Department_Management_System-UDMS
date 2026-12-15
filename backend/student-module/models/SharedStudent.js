/**
 * SharedStudent.js
 * ─────────────────────────────────────────────────────────────────
 * Retrieves the Student model from the configured shared database.
 * Uses Mongoose's model
 * cache so the schema is never registered twice, even when this
 * file is required from multiple route files in the same process.
 */
const mongoose = require('mongoose');

const STUDENT_SCHEMA = new mongoose.Schema({
  name:       { type: String, required: true },
  email:      { type: String, required: true, unique: true },
  studentId:  { type: String, required: true, unique: true },
  registration_id: { type: String, default() { return this._id.toString(); } },
  department: { type: String, required: true },
  year:       { type: Number, required: true },
  semester:   { type: String, required: true },
  dateOfBirth: { type: Date },
  phone:      { type: String },
  address: {
    street:  { type: String },
    city:    { type: String },
    state:   { type: String },
    zipCode: { type: String },
    country: { type: String, default: 'India' },
  },
  emergencyContact: {
    name:         { type: String },
    relationship: { type: String },
    phone:        { type: String },
  },
  academicInfo: {
    gpa:          { type: Number, min: 0, max: 10, default: 0 },
    totalCredits: { type: Number, default: 0 },
    major:        { type: String },
    minor:        { type: String },
  },
  enrolledCourses:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  completedCourses: [{
    course:      { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
    grade:       { type: String },
    gradePoints: { type: Number },
    semester:    { type: String },
    year:        { type: Number },
  }],
  documents: [{
    type:       { type: String, enum: ['transcript', 'id_card', 'certificate', 'proof_of_enrollment', 'other'] },
    filename:   { type: String },
    url:        { type: String },
    uploadedAt: { type: Date, default: Date.now },
  }],
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'graduated', 'withdrawn'],
    default: 'pending',
  },
  registrationDate: { type: Date, default: Date.now },
  password:    { type: String, required: true },
  role:        { type: String, default: 'student' },
  lastLogin:   { type: Date },
  sessionVersion: { type: Number, default: 0 },
  isActive:    { type: Boolean, default: false },
}, { timestamps: true });

// Remove password from JSON responses
STUDENT_SCHEMA.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

/**
 * Returns the Student model for the configured MongoDB database.
 * Safe to call multiple times – returns cached model after first call.
 */
function getStudentModel() {
  const adminDb = mongoose.connection;
  try {
    return adminDb.model('Student');
  } catch (_) {
    return adminDb.model('Student', STUDENT_SCHEMA);
  }
}

module.exports = { getStudentModel };
