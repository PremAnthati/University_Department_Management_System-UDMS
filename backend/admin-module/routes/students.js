const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const { auth } = require('../middleware/auth');
const bcrypt = require('bcryptjs');

// Get all students
router.get('/', auth, async (req, res) => {
  try {
    const { department, year, semester, status } = req.query;
    let query = {};

    if (department) query.department = department;
    if (year) query.year = parseInt(year);
    if (semester) query.semester = semester;
    if (status) query.status = status;

    const students = await Student.find(query)
      .populate('enrolledCourses', 'courseCode courseName')
      .sort({ createdAt: -1 });

    res.json(students);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ✅ Static routes MUST come before /:id to prevent "pending" being matched as an ObjectId
// Get pending students
router.get('/pending', auth, async (req, res) => {
  try {
    const pendingStudents = await Student.find({ status: 'pending' })
      .sort({ createdAt: -1 });

    res.json(pendingStudents);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get student statistics (must also be before /:id)
router.get('/stats/overview', auth, async (req, res) => {
  try {
    const stats = await Student.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
          rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
          graduated: { $sum: { $cond: [{ $eq: ['$status', 'graduated'] }, 1, 0] } },
          departments: { $addToSet: '$department' },
          years: { $addToSet: '$year' }
        }
      }
    ]);

    res.json(stats[0] || { total: 0, approved: 0, pending: 0, rejected: 0, graduated: 0, departments: [], years: [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get student by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('enrolledCourses', 'courseCode courseName department credits')
      .populate('completedCourses.course', 'courseCode courseName');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json(student);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Student self-registration (UC-UDMS-SR)
router.post('/register', async (req, res) => {
  try {
    const {
      name,
      email,
      studentId,
      department,
      year,
      semester,
      dateOfBirth,
      phone,
      address,
      emergencyContact,
      password
    } = req.body;

    // Check if student already exists
    const existingStudent = await Student.findOne({
      $or: [{ email }, { studentId }]
    });

    if (existingStudent) {
      return res.status(400).json({
        message: 'Student with this email or student ID already exists'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const student = new Student({
      name,
      email,
      studentId,
      department,
      year,
      semester,
      dateOfBirth,
      phone,
      address,
      emergencyContact,
      password: hashedPassword,
      status: 'pending' // Requires admin approval
    });

    const savedStudent = await student.save();
    res.status(201).json({
      message: 'Registration successful. Please wait for admin approval.',
      student: savedStudent
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Create new student (admin)
router.post('/', auth, async (req, res) => {
  try {
    const { password, ...studentData } = req.body;

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const student = new Student({
      ...studentData,
      password: hashedPassword
    });

    const savedStudent = await student.save();
    res.status(201).json(savedStudent);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update student
router.put('/:id', auth, async (req, res) => {
  try {
    const { password, sessionVersion, ...updateData } = req.body;

    if (password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(password, salt);
    }

    const update = { $set: updateData };
    if (['status', 'isActive', 'role'].some((field) => Object.hasOwn(updateData, field))) {
      update.$inc = { sessionVersion: 1 };
    }
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      update,
      { returnDocument: 'after', runValidators: true }
    ).populate('enrolledCourses', 'courseCode courseName');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json(student);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete student
router.delete('/:id', auth, async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Approve student
router.patch('/:id/approve', auth, async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { status: 'approved', isActive: true },
      { returnDocument: 'after' }
    ).populate('enrolledCourses', 'courseCode courseName');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json(student);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Reject student
router.patch('/:id/reject', auth, async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { $set: { status: 'rejected', isActive: false }, $inc: { sessionVersion: 1 } },
      { returnDocument: 'after' }
    );

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json(student);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Enroll student in course (UC-UDMS-CR)
router.post('/:id/enroll/:courseId', auth, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    const course = await require('../models/Course').findById(req.params.courseId);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check if student is already enrolled
    if (student.enrolledCourses.includes(req.params.courseId)) {
      return res.status(400).json({ message: 'Student already enrolled in this course' });
    }

    // Check course capacity
    if (course.enrolledStudents.length >= course.maxStudents) {
      return res.status(400).json({ message: 'Course is full' });
    }

    student.enrolledCourses.push(req.params.courseId);
    course.enrolledStudents.push(req.params.id);

    await student.save();
    await course.save();

    const updatedStudent = await Student.findById(req.params.id)
      .populate('enrolledCourses', 'courseCode courseName department credits');

    res.json(updatedStudent);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Unenroll student from course
router.post('/:id/unenroll/:courseId', auth, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    const course = await require('../models/Course').findById(req.params.courseId);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    student.enrolledCourses = student.enrolledCourses.filter(
      courseId => courseId.toString() !== req.params.courseId
    );

    course.enrolledStudents = course.enrolledStudents.filter(
      studentId => studentId.toString() !== req.params.id
    );

    await student.save();
    await course.save();

    const updatedStudent = await Student.findById(req.params.id)
      .populate('enrolledCourses', 'courseCode courseName department credits');

    res.json(updatedStudent);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get student's grades (UC-UDMS-VG)
router.get('/:id/grades', auth, async (req, res) => {
  try {
    const { semester, year } = req.query;
    const student = await Student.findById(req.params.id)
      .populate('completedCourses.course', 'courseCode courseName credits');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    let grades = student.completedCourses;

    if (semester) {
      grades = grades.filter(grade => grade.semester === semester);
    }

    if (year) {
      grades = grades.filter(grade => grade.year === parseInt(year));
    }

    // Also get grades from the grades collection
    const Grade = require('../models/Grade');
    let gradeRecords = await Grade.find({ student: req.params.id })
      .populate('course', 'courseCode courseName credits')
      .populate('faculty', 'name')
      .sort({ gradedDate: -1 });

    if (semester) {
      gradeRecords = gradeRecords.filter(grade => grade.semester === semester);
    }

    if (year) {
      gradeRecords = gradeRecords.filter(grade => grade.year === parseInt(year));
    }

    // Calculate GPA
    const totalCredits = grades.reduce((sum, grade) => sum + grade.course.credits, 0);
    const weightedPoints = grades.reduce((sum, grade) => sum + (grade.gradePoints * grade.course.credits), 0);
    const gpa = totalCredits > 0 ? (weightedPoints / totalCredits).toFixed(2) : 0;

    res.json({
      student: {
        name: student.name,
        studentId: student.studentId,
        department: student.department
      },
      grades: gradeRecords,
      summary: {
        totalCourses: grades.length,
        totalCredits,
        gpa: parseFloat(gpa)
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get student's attendance (UC-UDMS-VA)
router.get('/:id/attendance', auth, async (req, res) => {
  try {
    const { courseId, startDate, endDate } = req.query;
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    let attendanceQuery = { student: req.params.id };

    if (courseId) attendanceQuery.course = courseId;
    if (startDate && endDate) {
      attendanceQuery.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const attendance = await require('../models/Attendance').find(attendanceQuery)
      .populate('course', 'courseCode courseName')
      .populate('faculty', 'name')
      .sort({ date: -1 });

    // Calculate attendance percentage
    const totalClasses = attendance.length;
    const presentCount = attendance.filter(a => a.status === 'present').length;
    const attendancePercentage = totalClasses > 0 ? ((presentCount / totalClasses) * 100).toFixed(2) : 0;

    res.json({
      student: {
        name: student.name,
        studentId: student.studentId
      },
      attendance,
      summary: {
        totalClasses,
        present: presentCount,
        absent: attendance.filter(a => a.status === 'absent').length,
        late: attendance.filter(a => a.status === 'late').length,
        excused: attendance.filter(a => a.status === 'excused').length,
        attendancePercentage: parseFloat(attendancePercentage)
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Upload document
router.post('/:id/documents', auth, async (req, res) => {
  try {
    const { type, filename, url } = req.body;
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    student.documents.push({
      type,
      filename,
      url
    });

    await student.save();

    res.json(student);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get student's fees
router.get('/:id/fees', auth, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const Fee = require('../models/Fee');
    const fees = await Fee.find({ student: req.params.id })
      .sort({ year: -1, semester: -1 });

    res.json({
      student: {
        name: student.name,
        studentId: student.studentId
      },
      fees
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get student's notifications
router.get('/:id/notifications', auth, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const Notification = require('../models/Notification');
    const notifications = await Notification.find({ student: req.params.id })
      .sort({ createdAt: -1 });

    res.json({
      student: {
        name: student.name,
        studentId: student.studentId
      },
      notifications
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get student's results
router.get('/:id/results', auth, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const Result = require('../models/Result');
    const results = await Result.find({ student: req.params.id })
      .populate('course', 'courseCode courseName')
      .sort({ year: -1, semester: -1 });

    res.json({
      student: {
        name: student.name,
        studentId: student.studentId
      },
      results
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
