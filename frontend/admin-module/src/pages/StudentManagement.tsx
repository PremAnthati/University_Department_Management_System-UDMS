import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './StudentManagement.css';

interface Student {
  _id: string;
  name?: string;
  full_name?: string;
  email: string;
  studentId?: string;
  registration_id?: string;
  department: string;
  year: number;
  semester: string;
  status?: string;
  academicInfo?: {
    gpa?: number;
    totalCredits: number;
    major: string;
    minor?: string;
  };
  registrationDate?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface Course {
  _id: string;
  courseCode: string;
  courseName: string;
  status?: string;
}

const studentName = (student: Student) =>
  student.name || student.full_name || student.studentId || student.registration_id || 'Student';

const StudentManagement: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [pendingStudents, setPendingStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [reviewing, setReviewing] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState('');
  const [courseBusy, setCourseBusy] = useState(false);
  const [courseError, setCourseError] = useState('');
  const coursePanel = React.useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    if (selectedStudent) coursePanel.current?.focus();
  }, [selectedStudent]);

  async function fetchStudents() {
    setLoadError(false);
    setLoading(true);
    const [all, pending] = await Promise.allSettled([
      api.get<Student[]>('/students'),
      api.get<Student[]>('/students/pending'),
    ]);
    if (all.status === 'fulfilled') setStudents(all.value.data);
    if (pending.status === 'fulfilled') setPendingStudents(pending.value.data);
    if (all.status === 'rejected' || pending.status === 'rejected') setLoadError(true);
    setLoading(false);
  }

  async function reviewStudent(id: string, decision: 'approve' | 'reject') {
    setError('');
    setReviewing(id);
    try {
      await api.patch(`/students/${id}/${decision}`);
      await fetchStudents();
    } catch {
      setError(`Couldn't ${decision} the request. Try again.`);
    } finally {
      setReviewing('');
    }
  }

  async function openCourses(student: Student) {
    setSelectedStudent(student);
    setCourseId('');
    setAvailableCourses([]);
    setEnrolledCourses([]);
    setCourseError('');
    setCourseBusy(true);
    try {
      const [all, enrolled] = await Promise.all([
        api.get<Course[]>('/courses'),
        api.get<Course[]>(`/courses/student/${student._id}`),
      ]);
      setAvailableCourses(all.data);
      setEnrolledCourses(enrolled.data);
    } catch {
      setCourseError('Could not load courses. Close this panel and try again.');
    } finally {
      setCourseBusy(false);
    }
  }

  async function updateEnrollment(id: string, action: 'enroll' | 'unenroll') {
    if (!selectedStudent || !id) return;
    setCourseBusy(true);
    setCourseError('');
    try {
      await api.post(`/students/${selectedStudent._id}/${action}/${id}`);
      const enrolled = await api.get<Course[]>(`/courses/student/${selectedStudent._id}`);
      setEnrolledCourses(enrolled.data);
      setCourseId('');
    } catch (err: any) {
      setCourseError(err.response?.data?.message || 'Could not update enrollment. Try again.');
    } finally {
      setCourseBusy(false);
    }
  }

  const assignableCourses = availableCourses.filter(course =>
    (!course.status || course.status === 'active') && !enrolledCourses.some(enrolled => enrolled._id === course._id)
  );

  return (
    <div className="student-management-container">
      {/* Advanced Navigation with Glassmorphism */}
      <nav className="glass-nav">
        <div className="nav-container">
          <div className="nav-content">
            <div className="nav-left">
              <div className="nav-logo-container">
                <div className="nav-logo">
                  <svg className="h-7 w-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                </div>
                <div>
                  <h1 className="nav-title">
                    Student Management
                  </h1>
                  <p className="nav-subtitle">Manage student registrations and approvals</p>
                </div>
              </div>
            </div>
            <div className="nav-right">
              <div className="nav-status">
                <div className="status-indicator"></div>
                <span>System Online</span>
              </div>
              <Link
                to="/dashboard"
                className="back-button"
              >
                ← Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="main-content">
        <div className="content-wrapper">
          {loading && <p role="status">Loading students…</p>}
          {loadError && (
            <div role="alert">
              Could not load all student records. <button type="button" onClick={fetchStudents}>Retry</button>
            </div>
          )}
          {error && <p role="alert">{error}</p>}

          {/* Stats Overview Cards */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon pending">
                <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="stat-number">{pendingStudents.length}</h3>
              <p className="stat-label">Pending Approvals</p>
              <div className="stat-sublabel">Awaiting review</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon approved">
                <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="stat-number">
                {students.filter(s => s.status === 'approved').length}
              </h3>
              <p className="stat-label">Approved Students</p>
              <div className="stat-sublabel">Active enrollments</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon total">
                <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="stat-number">{students.length}</h3>
              <p className="stat-label">Total Students</p>
              <div className="stat-sublabel">All registered users</div>
            </div>
          </div>

          {/* Pending Approvals Section */}
          <div className="section">
            <div className="section-header">
              <div className="section-title-container">
                <div className="section-icon pending">
                  <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h2 className="section-title">
                    Pending Approvals
                  </h2>
                  <p className="section-subtitle">Review and approve student registration requests</p>
                </div>
              </div>
              <div className="section-badge">
                {pendingStudents.length} pending
              </div>
            </div>

            <div className="table-container">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="text-left">Student Details</th>
                      <th className="text-left">Academic Info</th>
                      <th className="text-left">Status</th>
                      <th className="text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingStudents.map((student, index) => (
                      <tr key={student._id} style={{ animationDelay: `${index * 0.1}s` }}>
                        <td>
                          <div className="student-info">
                            <div className="student-avatar pending">
                              {studentName(student).charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="student-name">{studentName(student)}</div>
                              <div className="student-email">{student.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="academic-info">
                            <div className="student-id">{student.studentId || student.registration_id || '—'}</div>
                            <div className="student-department">{student.department || '—'}</div>
                            <div className="student-year">{student.year ? `Year ${student.year}` : 'Year unavailable'}</div>
                          </div>
                        </td>
                        <td>
                          <span className="status-badge pending">
                            Pending Review
                          </span>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button
                              type="button"
                              disabled={!!reviewing}
                              onClick={() => reviewStudent(student._id, 'approve')}
                              className="action-btn approve"
                            >
                              ✓ Approve
                            </button>
                            <button
                              type="button"
                              disabled={!!reviewing}
                              onClick={() => reviewStudent(student._id, 'reject')}
                              className="action-btn reject"
                            >
                              ✗ Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {!loading && !loadError && pendingStudents.length === 0 && (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <svg className="h-10 w-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="empty-state-title">All Caught Up!</h3>
                <p className="empty-state-description">No pending student approvals at the moment. All registration requests have been processed.</p>
              </div>
            )}
          </div>

          {/* All Students Section */}
          <div className="section" style={{ animationDelay: '0.2s' }}>
            <div className="section-header">
              <div className="section-title-container">
                <div className="section-icon students">
                  <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <div>
                  <h2 className="section-title students">
                    All Students
                  </h2>
                  <p className="section-subtitle">Complete overview of all registered students</p>
                </div>
              </div>
              <div className="section-badge">
                {students.length} total students
              </div>
            </div>

            {selectedStudent && (
              <div className="student-enrollment-panel" aria-labelledby="course-panel-title">
                <div className="action-buttons">
                  <h3 id="course-panel-title" ref={coursePanel} tabIndex={-1}>
                    Courses for {studentName(selectedStudent)}
                  </h3>
                  <button type="button" className="action-btn" disabled={courseBusy}
                    onClick={() => setSelectedStudent(null)}>Close</button>
                </div>
                {courseError && <p role="alert">{courseError}</p>}
                {courseBusy && <p role="status">Updating courses…</p>}
                {enrolledCourses.length > 0 ? (
                  <ul>
                    {enrolledCourses.map(course => (
                      <li key={course._id}>
                        <span>{course.courseCode} · {course.courseName}</span>
                        <button type="button" className="action-btn reject" disabled={courseBusy}
                          aria-label={`Remove ${course.courseName}`}
                          onClick={() => updateEnrollment(course._id, 'unenroll')}>Remove</button>
                      </li>
                    ))}
                  </ul>
                ) : !courseBusy && !courseError && <p>No courses assigned.</p>}
                <form onSubmit={event => { event.preventDefault(); void updateEnrollment(courseId, 'enroll'); }}>
                  <label htmlFor="course-to-assign">Course to assign</label>
                  <select id="course-to-assign" value={courseId} disabled={courseBusy || !assignableCourses.length}
                    onChange={event => setCourseId(event.target.value)} required>
                    <option value="">{assignableCourses.length ? 'Select a course' : 'No courses available'}</option>
                    {assignableCourses.map(course => (
                      <option key={course._id} value={course._id}>{course.courseCode} · {course.courseName}</option>
                    ))}
                  </select>
                  <button type="submit" className="action-btn approve" disabled={courseBusy || !courseId}>
                    Assign course
                  </button>
                </form>
              </div>
            )}

            <div className="table-container">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="text-left">Student Details</th>
                      <th className="text-left">Academic Info</th>
                      <th className="text-left">Status</th>
                      <th className="text-left">Created Date</th>
                      <th className="text-left">Courses</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student, index) => (
                      <tr key={student._id} style={{ animationDelay: `${index * 0.05}s` }}>
                        <td>
                          <div className="student-info">
                            <div className={`student-avatar ${
                              student.status === 'approved' ? 'approved' :
                              student.status === 'rejected' ? 'rejected' :
                              'default'
                            }`}>
                              {studentName(student).charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="student-name">{studentName(student)}</div>
                              <div className="student-email">{student.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="academic-info">
                            <div className="student-id">{student.studentId || student.registration_id || '—'}</div>
                            <div className="student-department">{student.department || '—'}</div>
                            <div className="student-year">{student.year ? `Year ${student.year}` : 'Year unavailable'}</div>
                            {student.academicInfo && (
                              <>
                                <div className="student-gpa">GPA: {student.academicInfo.gpa?.toFixed(2) ?? '—'}</div>
                                <div className="student-credits">Credits: {student.academicInfo.totalCredits}</div>
                                <div className="student-major">Major: {student.academicInfo.major}</div>
                                {student.academicInfo.minor && (
                                  <div className="student-minor">Minor: {student.academicInfo.minor}</div>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className={`status-badge ${student.status?.toLowerCase() || 'default'}`}>
                            {student.status || 'Unknown'}
                          </span>
                        </td>
                        <td className="student-year">
                          {student.createdAt ? new Date(student.createdAt).toLocaleDateString() : 'N/A'}
                        </td>
                        <td>
                          <button type="button" className="action-btn approve" disabled={courseBusy}
                            onClick={() => openCourses(student)}>
                            Manage courses
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default StudentManagement;