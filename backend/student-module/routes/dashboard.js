const express = require('express');
const mongoose = require('mongoose');
const { auth } = require('../middleware/auth');
const { getStudentModel } = require('../models/SharedStudent');

const router = express.Router();

// ─── Shared model helpers ────────────────────────────────────────────────────
function getAdminDb() {
  return mongoose.connection;
}

function getCachedModel(db, name, schema) {
  try { return db.model(name); }
  catch (_) { return db.model(name, schema); }
}

const gradeSchema = new mongoose.Schema({
  student:        { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  course:         { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  faculty:        { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty', required: true },
  assessmentType: { type: String, enum: ['quiz', 'midterm', 'final', 'assignment', 'project', 'lab', 'presentation'], required: true },
  assessmentName: { type: String, required: true },
  score:          { type: Number, required: true, min: 0 },
  maxScore:       { type: Number, required: true, min: 1 },
  weightage:      { type: Number, required: true, min: 0, max: 100 },
  grade:          { type: String, required: true },
  gradePoints:    { type: Number, required: true },
  remarks:        { type: String },
  gradedDate:     { type: Date, default: Date.now },
  gradedBy:       { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty', required: true },
  semester:       { type: String, required: true },
  year:           { type: Number, required: true },
  status:         { type: String, enum: ['draft', 'published', 'finalized'], default: 'draft' },
}, { timestamps: true });

const attendanceSchema = new mongoose.Schema({
  student:   { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  course:    { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  faculty:   { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty', required: true },
  date:      { type: Date, required: true },
  status:    { type: String, enum: ['present', 'absent', 'late', 'excused'], required: true },
  classType: { type: String, enum: ['lecture', 'lab', 'tutorial', 'seminar'], default: 'lecture' },
  duration:  { type: Number, default: 60 },
  remarks:   { type: String },
  markedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty', required: true },
}, { timestamps: true });

const feeSchema = new mongoose.Schema({
  student:       { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  semester:      { type: String, required: true },
  year:          { type: Number, required: true },
  tuition_fee:   { type: Number, default: 0 },
  lab_fee:       { type: Number, default: 0 },
  library_fee:   { type: Number, default: 0 },
  other_fees:    { type: Number, default: 0 },
  total_amount:  { type: Number, required: true },
  paid_amount:   { type: Number, default: 0 },
  pending_amount: { type: Number, default: 0 },
  status:        { type: String, enum: ['pending', 'partial', 'paid', 'overdue'], default: 'pending' },
  due_date:      { type: Date },
}, { timestamps: true });

const courseSchema = new mongoose.Schema({
  courseCode:       { type: String, required: true, unique: true },
  courseName:       { type: String, required: true },
  description:      { type: String },
  department:       { type: String, required: true },
  credits:          { type: Number, required: true },
  semester:         { type: String },
  year:             { type: Number },
  faculty:          { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty' },
  maxStudents:      { type: Number, default: 50 },
  enrolledStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  status:           { type: String, enum: ['active', 'inactive', 'cancelled'], default: 'active' },
}, { timestamps: true });

const notificationSchema = new mongoose.Schema({
  title:         { type: String, required: true },
  message:       { type: String, required: true },
  recipientType: { type: String, enum: ['all', 'students', 'faculty', 'admins', 'specific_users'], default: 'all' },
  recipients:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  student:       { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
  priority:      { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  isRead:        { type: Boolean, default: false },
  status:        { type: String, enum: ['draft', 'scheduled', 'sent', 'failed'], default: 'sent' },
}, { timestamps: true });

const resultSchema = new mongoose.Schema({
  student:     { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  course:      { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  subject:     { type: String, required: true },
  grade:       { type: String, required: true },
  gradePoints: { type: Number, required: true },
  credits:     { type: Number, required: true },
  semester:    { type: String, required: true },
  year:        { type: Number, required: true },
}, { timestamps: true });

// ─── Route Helpers ───────────────────────────────────────────────────────────
function getModels() {
  const db = getAdminDb();
  return {
    Grade:        getCachedModel(db, 'Grade',        gradeSchema),
    Attendance:   getCachedModel(db, 'Attendance',   attendanceSchema),
    Fee:          getCachedModel(db, 'Fee',           feeSchema),
    Course:       getCachedModel(db, 'Course',        courseSchema),
    Notification: getCachedModel(db, 'Notification', notificationSchema),
    Result:       getCachedModel(db, 'Result',        resultSchema),
  };
}

// ─── GET /api/dashboard (student dashboard overview) ────────────────────────
router.get('/', auth, async (req, res) => {
  try {
    const student = req.student;
    const { Grade, Attendance, Fee, Course, Notification } = getModels();

    // Run all data fetches in parallel
    const [
      enrolledCourses,
      recentGrades,
      attendanceRecords,
      latestFee,
      notifications,
    ] = await Promise.all([
      Course.find({ _id: { $in: student.enrolledCourses } }).lean(),
      Grade.find({ student: student._id, status: { $in: ['published', 'finalized', null] } }).sort({ gradedDate: -1 }).limit(5)
        .populate('course', 'courseCode courseName').populate('faculty', 'name').lean(),
      Attendance.find({ student: student._id }).lean(),
      Fee.findOne({ student: student._id }).sort({ year: -1 }).lean(),
      Notification.find({
        $or: [
          { recipientType: 'all' },
          { recipientType: 'students' },
          { recipients: student._id },
          { student: student._id },
        ],
        status: 'sent',
      }).sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    const totalClasses      = attendanceRecords.length;
    const presentCount      = attendanceRecords.filter(a => a.status === 'present').length;
    const attendancePct     = totalClasses > 0 ? ((presentCount / totalClasses) * 100).toFixed(2) : 0;

    const completedCourses  = student.completedCourses || [];
    const totalCredits      = completedCourses.reduce((s, c) => s + (c.course?.credits || 0), 0);
    const weightedPoints    = completedCourses.reduce((s, c) => s + ((c.gradePoints || 0) * (c.course?.credits || 0)), 0);
    const gpa               = totalCredits > 0 ? (weightedPoints / totalCredits).toFixed(2) : (student.academicInfo?.gpa || 0);

    res.json({
      personalInfo: {
        name: student.name, email: student.email, studentId: student.studentId,
        dateOfBirth: student.dateOfBirth, phone: student.phone,
        address: student.address, emergencyContact: student.emergencyContact,
      },
      academicInfo: {
        department: student.department, year: student.year, semester: student.semester,
        major: student.academicInfo?.major || student.department,
        minor: student.academicInfo?.minor || '',
        gpa: parseFloat(gpa),
        totalCredits: totalCredits || student.academicInfo?.totalCredits || 0,
      },
      enrollmentStatus: {
        status: student.status, registrationDate: student.registrationDate,
        isActive: student.isActive, lastLogin: student.lastLogin,
      },
      courseRegistrations: { enrolledCourses, completedCourses },
      grades: recentGrades,
      attendance: {
        totalClasses, present: presentCount,
        absent:   attendanceRecords.filter(a => a.status === 'absent').length,
        late:     attendanceRecords.filter(a => a.status === 'late').length,
        excused:  attendanceRecords.filter(a => a.status === 'excused').length,
        attendancePercentage: parseFloat(attendancePct),
      },
      fees: latestFee || null,
      accountSettings: { role: student.role, isActive: student.isActive },
      documents: student.documents || [],
      stats: {
        enrolledCourses: enrolledCourses.length,
        completedCourses: completedCourses.length,
        notifications: notifications.length,
      },
      notifications,
    });
  } catch (error) {
    console.error('Dashboard error:', error.message);
    res.status(500).json({ error: 'Failed to load dashboard data.' });
  }
});

// ─── GET /api/dashboard/courses ─────────────────────────────────────────────
router.get('/courses', auth, async (req, res) => {
  try {
    const { Course } = getModels();
    const courses = await Course.find({ _id: { $in: req.student.enrolledCourses } })
      .populate('faculty', 'name email')
      .lean();
    res.json(courses);
  } catch (error) {
    console.error('Courses error:', error.message);
    res.status(500).json({ error: 'Failed to fetch courses.' });
  }
});

// ─── GET /api/dashboard/grades ───────────────────────────────────────────────
router.get('/grades', auth, async (req, res) => {
  try {
    const { Grade } = getModels();
    const grades = await Grade.find({ student: req.student._id, status: { $in: ['published', 'finalized', null] } })
      .populate('course', 'courseCode courseName credits')
      .populate('faculty', 'name email')
      .sort({ gradedDate: -1 })
      .lean();
    res.json(grades);
  } catch (error) {
    console.error('Grades error:', error.message);
    res.status(500).json({ error: 'Failed to fetch grades.' });
  }
});

// ─── GET /api/dashboard/attendance ──────────────────────────────────────────
router.get('/attendance', auth, async (req, res) => {
  try {
    const { Attendance } = getModels();
    const attendance = await Attendance.find({ student: req.student._id })
      .populate('course', 'courseCode courseName')
      .populate('faculty', 'name')
      .sort({ date: -1 })
      .lean();

    const total      = attendance.length;
    const present    = attendance.filter(a => a.status === 'present').length;
    const attendancePct = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

    res.json({
      attendance,
      summary: {
        totalClasses: total, present,
        absent:  attendance.filter(a => a.status === 'absent').length,
        late:    attendance.filter(a => a.status === 'late').length,
        excused: attendance.filter(a => a.status === 'excused').length,
        attendancePercentage: parseFloat(attendancePct),
      },
    });
  } catch (error) {
    console.error('Attendance error:', error.message);
    res.status(500).json({ error: 'Failed to fetch attendance.' });
  }
});

// ─── GET /api/dashboard/notifications ───────────────────────────────────────
router.get('/notifications', auth, async (req, res) => {
  try {
    const { Notification } = getModels();
    const notifications = await Notification.find({
      $or: [
        { recipientType: 'all' },
        { recipientType: 'students' },
        { recipients: req.student._id },
        { student: req.student._id },
      ],
      status: 'sent',
    }).sort({ createdAt: -1 }).lean();
    res.json(notifications);
  } catch (error) {
    console.error('Notifications error:', error.message);
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
});

// ─── GET /api/dashboard/fees ─────────────────────────────────────────────────
router.get('/fees', auth, async (req, res) => {
  try {
    const { Fee } = getModels();
    const fees = await Fee.find({ student: req.student._id }).sort({ year: -1 }).lean();
    res.json(fees);
  } catch (error) {
    console.error('Fees error:', error.message);
    res.status(500).json({ error: 'Failed to fetch fees.' });
  }
});

// ─── GET /api/dashboard/results ──────────────────────────────────────────────
router.get('/results', auth, async (req, res) => {
  try {
    const { Result } = getModels();
    const results = await Result.find({ student: req.student._id })
      .populate('course', 'courseCode courseName')
      .sort({ year: -1 })
      .lean();
    res.json(results);
  } catch (error) {
    console.error('Results error:', error.message);
    res.status(500).json({ error: 'Failed to fetch results.' });
  }
});

module.exports = router;
