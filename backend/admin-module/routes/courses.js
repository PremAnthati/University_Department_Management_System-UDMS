const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const Student = require('../models/Student');
const { changeEnrollment } = require('./enrollment');
const { auth } = require('../middleware/auth');

// Get all courses
router.get('/', auth, async (req, res) => {
  try {
    const { department, semester, status } = req.query;
    let query = {};

    if (department) query.department = department;
    if (semester) query.semester = semester;
    if (status) query.status = status;

    const courses = await Course.find(query)
      .populate('faculty', 'name email')
      .populate('enrolledStudents', 'name email studentId')
      .sort({ createdAt: -1 });

    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get course by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('faculty', 'name email')
      .populate('enrolledStudents', 'name email studentId');

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    res.json(course);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create new course
router.post('/', auth, async (req, res) => {
  try {
    const course = new Course(req.body);
    const savedCourse = await course.save();
    res.status(201).json(savedCourse);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update course
router.put('/:id', auth, async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      req.body,
      { returnDocument: 'after', runValidators: true }
    ).populate('faculty', 'name email');

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    res.json(course);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete course
router.delete('/:id', auth, async (req, res) => {
  try {
    const course = await Course.findByIdAndDelete(req.params.id);

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

function manageEnrollment(enroll) {
  return async (req, res) => {
    try {
      const problem = await changeEnrollment(req.body.studentId, req.params.id, enroll);
      if (problem) return res.status(problem.status).json({ message: problem.message });

      const course = await Course.findById(req.params.id)
        .populate('faculty', 'name email')
        .populate('enrolledStudents', 'name email studentId');
      res.json(course);
    } catch (error) {
      console.error('Course enrollment error:', error.message);
      res.status(500).json({ message: 'Could not update enrollment. Try again.' });
    }
  };
}

router.post('/:id/enroll', auth, manageEnrollment(true));
router.post('/:id/unenroll', auth, manageEnrollment(false));

// Get courses by faculty
router.get('/faculty/:facultyId', auth, async (req, res) => {
  try {
    const courses = await Course.find({ faculty: req.params.facultyId })
      .populate('enrolledStudents', 'name email studentId')
      .sort({ createdAt: -1 });

    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get courses by student
router.get('/student/:studentId', auth, async (req, res) => {
  try {
    const student = await Student.findById(req.params.studentId).select('enrolledCourses');
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    const courses = await Course.find({
      $or: [{ enrolledStudents: student._id }, { _id: { $in: student.enrolledCourses || [] } }],
    })
      .populate('faculty', 'name email')
      .sort({ createdAt: -1 });

    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;