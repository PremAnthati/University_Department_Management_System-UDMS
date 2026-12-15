const { isObjectIdOrHexString } = require('mongoose');
const Course = require('../models/Course');
const Student = require('../models/Student');

async function changeEnrollment(studentId, courseId, enroll) {
  if (!isObjectIdOrHexString(studentId) || !isObjectIdOrHexString(courseId)) {
    return { status: 400, message: 'Choose a student and a course.' };
  }

  const [student, course] = await Promise.all([
    Student.findById(studentId).select('enrolledCourses'),
    Course.exists({ _id: courseId }),
  ]);
  if (!student) return { status: 404, message: 'Student not found.' };
  if (!course) return { status: 404, message: 'Course not found.' };

  if (enroll) {
    const alreadyEnrolled = (student.enrolledCourses || []).some(id => id.toString() === courseId);
    const capacity = {
      $expr: { $lt: [{ $size: { $ifNull: ['$enrolledStudents', []] } }, { $ifNull: ['$maxStudents', 50] }] },
    };
    const result = await Course.updateOne(
      { _id: courseId, ...(alreadyEnrolled ? {} : { $or: [{ enrolledStudents: studentId }, capacity] }) },
      { $addToSet: { enrolledStudents: studentId } }
    );
    if (!result.matchedCount) return { status: 409, message: 'The course is full or no longer available.' };

    // The course already records membership if this second write needs to be retried.
    const updated = await Student.updateOne({ _id: studentId }, { $addToSet: { enrolledCourses: courseId } });
    if (!updated.matchedCount) {
      await Course.updateOne({ _id: courseId }, { $pull: { enrolledStudents: studentId } });
      return { status: 404, message: 'Student not found.' };
    }
  } else {
    await Student.updateOne({ _id: studentId }, { $pull: { enrolledCourses: courseId } });
    await Course.updateOne({ _id: courseId }, { $pull: { enrolledStudents: studentId } });
  }

  return null;
}

module.exports = { changeEnrollment };
