const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

const DEFAULT_DEPARTMENTS = [
  'Computer Science',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Business Administration',
  'Information Technology',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
];

function getAdminDb() {
  return mongoose.connection;
}

function getCachedModel(db, name, schema) {
  try {
    return db.model(name);
  } catch (_) {
    return db.model(name, schema);
  }
}

const departmentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  status: { type: String, default: 'active' },
});

const courseSchema = new mongoose.Schema({
  courseCode: { type: String, required: true },
  courseName: { type: String, required: true },
  credits: { type: Number, required: true },
  department: { type: String, required: true },
  semester: { type: String },
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty' },
  maxStudents: { type: Number, default: 50 },
  enrolledStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  status: { type: String, default: 'active' },
});

const facultySchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String },
});

// Get available departments directly from university_system DB
router.get('/departments', async (req, res) => {
  try {
    const db = getAdminDb();
    const Department = getCachedModel(db, 'Department', departmentSchema);
    const departments = await Department.find({ status: { $in: ['active', null] } }).sort({ name: 1 }).lean();

    if (departments.length > 0) {
      const names = departments.map(d => d.name).filter(Boolean);
      if (names.length) return res.json(names);
    }
    res.json(DEFAULT_DEPARTMENTS);
  } catch (error) {
    console.error('Failed to fetch departments:', error.message);
    res.json(DEFAULT_DEPARTMENTS);
  }
});

// Get available courses for a department directly from university_system DB
router.get('/courses/:department', async (req, res) => {
  try {
    const { department } = req.params;
    const db = getAdminDb();
    getCachedModel(db, 'Faculty', facultySchema);
    const Course = getCachedModel(db, 'Course', courseSchema);

    const courses = await Course.find({ department, status: 'active' })
      .populate('faculty', 'name')
      .lean();

    const activeCourses = courses.map(course => ({
      _id: course._id,
      courseCode: course.courseCode,
      courseName: course.courseName,
      credits: course.credits,
      faculty: course.faculty?.name || 'TBA',
      department: course.department,
      semester: course.semester,
      maxStudents: course.maxStudents,
      enrolledStudents: course.enrolledStudents?.length || 0,
    }));

    res.json(activeCourses);
  } catch (error) {
    console.error('Failed to fetch courses:', error.message);
    res.json([]);
  }
});

// Get course details by ID directly from university_system DB
router.get('/course/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;
    const db = getAdminDb();
    getCachedModel(db, 'Faculty', facultySchema);
    const Course = getCachedModel(db, 'Course', courseSchema);

    const course = await Course.findOne({ _id: courseId, status: 'active' })
      .select('courseCode courseName department credits faculty semester maxStudents enrolledStudents')
      .populate('faculty', 'name')
      .lean();

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    res.json({
      ...course,
      faculty: course.faculty?.name || 'TBA',
      enrolledStudents: course.enrolledStudents?.length || 0,
    });
  } catch (error) {
    console.error('Failed to fetch course details:', error.message);
    res.status(404).json({ error: 'Course not found' });
  }
});

module.exports = router;
