import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './StudentPortal.css';

interface Course {
  _id: string;
  courseCode: string;
  courseName: string;
  department: string;
  credits: number;
  faculty: {
    name: string;
    email: string;
  };
  semester: string;
  enrolledStudents: any[];
  maxStudents: number;
  status: string;
}

interface Grade {
  course: {
    courseCode: string;
    courseName: string;
    credits: number;
  };
  assessmentType: string;
  assessmentName: string;
  score: number;
  maxScore: number;
  grade: string;
  gradePoints: number;
  gradedDate: string;
}

interface AttendanceSummary {
  totalClasses: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendancePercentage: number;
}

interface Fee {
  _id: string;
  student: string;
  semester: string;
  year: number;
  tuition_fee: number;
  lab_fee: number;
  library_fee: number;
  other_fees: number;
  total_amount: number;
  pending_amount: number;
}

interface Notification {
  _id: string;
  title: string;
  message: string;
  category: string;
  createdAt: string;
}

interface Result {
  _id: string;
  student: string;
  course: {
    courseCode: string;
    courseName: string;
  };
  subject: string;
  grade: string;
  credits: number;
  semester: string;
}

interface StudentInfo {
  _id: string;
  name: string;
  email: string;
  studentId: string;
  department: string;
  year: number;
  semester: string;
  dateOfBirth: string;
  phone: string;
  address: any;
  emergencyContact: any;
  academicInfo: {
    gpa: number;
    totalCredits: number;
    major: string;
    minor?: string;
  };
  status: string;
}

const StudentPortal: React.FC = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [attendance, setAttendance] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [studentInfo, setStudentInfo] = useState<StudentInfo | null>(null);
  const [fees, setFees] = useState<Fee[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [results, setResults] = useState<Result[]>([]);

  useEffect(() => {
    fetchStudentData();
  }, []);

  const fetchStudentData = async () => {
    try {
      // Get student info from token (assuming student ID is stored)
      const token = localStorage.getItem('token');
      if (!token) return;

      // For demo purposes, using a hardcoded student ID
      // In real implementation, decode JWT to get student ID
      const studentId = '507f1f77bcf86cd799439011'; // Replace with actual student ID from token

      const [
        coursesRes,
        gradesRes,
        attendanceRes,
        feesRes,
        notificationsRes,
        resultsRes,
        studentRes
      ] = await Promise.all([
        api.get('/courses'),
        api.get(`/students/${studentId}/grades`),
        api.get(`/students/${studentId}/attendance`),
        api.get(`/students/${studentId}/fees`),
        api.get(`/students/${studentId}/notifications`),
        api.get(`/students/${studentId}/results`),
        api.get(`/students/${studentId}`)
      ]);

      setAvailableCourses(coursesRes.data as Course[]);
      setGrades((gradesRes.data as any).grades || []);
      setAttendance((attendanceRes.data as any).summary);
      setFees((feesRes.data as any).fees || []);
      setNotifications((notificationsRes.data as any).notifications || []);
      setResults((resultsRes.data as any).results || []);
      setStudentInfo(studentRes.data as StudentInfo);
    } catch (error) {
      console.error('Error fetching student data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async (courseId: string) => {
    try {
      const studentId = '507f1f77bcf86cd799439011'; // Replace with actual student ID
      await api.post(`/students/${studentId}/enroll/${courseId}`);
      fetchStudentData();
    } catch (error) {
      console.error('Error enrolling in course:', error);
    }
  };

  const handleUnenroll = async (courseId: string) => {
    if (window.confirm('Are you sure you want to unenroll from this course?')) {
      try {
        const studentId = '507f1f77bcf86cd799439011'; // Replace with actual student ID
        await api.post(`/students/${studentId}/unenroll/${courseId}`);
        fetchStudentData();
      } catch (error) {
        console.error('Error unenrolling from course:', error);
      }
    }
  };

  const calculateGPA = () => {
    if (grades.length === 0) return 0;
    const totalCredits = grades.reduce((sum, grade) => sum + grade.course.credits, 0);
    const weightedPoints = grades.reduce((sum, grade) => sum + (grade.gradePoints * grade.course.credits), 0);
    return totalCredits > 0 ? (weightedPoints / totalCredits).toFixed(2) : 0;
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
      </div>
    );
  }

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
                    Student Portal
                  </h1>
                  <p className="nav-subtitle">Access your academic information</p>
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

          {/* Stats Overview Cards */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon pending">
                <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <h3 className="stat-number">{enrolledCourses.length}</h3>
              <p className="stat-label">Enrolled Courses</p>
              <div className="stat-sublabel">Current semester</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon approved">
                <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="stat-number">{calculateGPA()}</h3>
              <p className="stat-label">Current GPA</p>
              <div className="stat-sublabel">Grade point average</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon total">
                <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="stat-number">{attendance?.attendancePercentage || 0}%</h3>
              <p className="stat-label">Attendance Rate</p>
              <div className="stat-sublabel">Overall attendance</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon rejected">
                <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
              </div>
              <h3 className="stat-number">₹{fees.reduce((sum, fee) => sum + fee.pending_amount, 0)}</h3>
              <p className="stat-label">Pending Fees</p>
              <div className="stat-sublabel">Outstanding payments</div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="tab-navigation">
            <nav className="tab-nav">
              {[
                { id: 'profile', label: 'Profile' },
                { id: 'courses', label: 'My Courses' },
                { id: 'enrollment', label: 'Course Enrollment' },
                { id: 'grades', label: 'Grades' },
                { id: 'attendance', label: 'Attendance' },
                { id: 'fees', label: 'Fees' },
                { id: 'notifications', label: 'Notifications' },
                { id: 'results', label: 'Results' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          {activeTab === 'profile' && studentInfo && (
            <div className="section">
              <div className="section-header">
                <div className="section-title-container">
                  <div className="section-icon approved">
                    <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="section-title approved">
                      Student Profile
                    </h2>
                    <p className="section-subtitle">Your personal and academic information</p>
                  </div>
                </div>
                <div className="section-badge">
                  {studentInfo.status}
                </div>
              </div>

              <div className="profile-grid">
                <div className="profile-card">
                  <h3 className="profile-card-title">Personal Information</h3>
                  <div className="profile-info">
                    <div className="info-row">
                      <span className="info-label">Full Name:</span>
                      <span className="info-value">{studentInfo.name}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Student ID:</span>
                      <span className="info-value">{studentInfo.studentId}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Email:</span>
                      <span className="info-value">{studentInfo.email}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Phone:</span>
                      <span className="info-value">{studentInfo.phone || 'Not provided'}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Date of Birth:</span>
                      <span className="info-value">{studentInfo.dateOfBirth ? new Date(studentInfo.dateOfBirth).toLocaleDateString() : 'Not provided'}</span>
                    </div>
                  </div>
                </div>

                <div className="profile-card">
                  <h3 className="profile-card-title">Academic Information</h3>
                  <div className="profile-info">
                    <div className="info-row">
                      <span className="info-label">Department:</span>
                      <span className="info-value">{studentInfo.department}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Year:</span>
                      <span className="info-value">{studentInfo.year}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Semester:</span>
                      <span className="info-value">{studentInfo.semester}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">GPA:</span>
                      <span className="info-value">{studentInfo.academicInfo?.gpa || 'N/A'}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Total Credits:</span>
                      <span className="info-value">{studentInfo.academicInfo?.totalCredits || 0}</span>
                    </div>
                  </div>
                </div>

                <div className="profile-card">
                  <h3 className="profile-card-title">Address Information</h3>
                  <div className="profile-info">
                    <div className="info-row">
                      <span className="info-label">Street:</span>
                      <span className="info-value">{studentInfo.address?.street || 'Not provided'}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">City:</span>
                      <span className="info-value">{studentInfo.address?.city || 'Not provided'}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">State:</span>
                      <span className="info-value">{studentInfo.address?.state || 'Not provided'}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">ZIP Code:</span>
                      <span className="info-value">{studentInfo.address?.zipCode || 'Not provided'}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Country:</span>
                      <span className="info-value">{studentInfo.address?.country || 'Not provided'}</span>
                    </div>
                  </div>
                </div>

                <div className="profile-card">
                  <h3 className="profile-card-title">Emergency Contact</h3>
                  <div className="profile-info">
                    <div className="info-row">
                      <span className="info-label">Name:</span>
                      <span className="info-value">{studentInfo.emergencyContact?.name || 'Not provided'}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Relationship:</span>
                      <span className="info-value">{studentInfo.emergencyContact?.relationship || 'Not provided'}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Phone:</span>
                      <span className="info-value">{studentInfo.emergencyContact?.phone || 'Not provided'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'courses' && (
            <div className="section">
              <div className="section-header">
                <div className="section-title-container">
                  <div className="section-icon pending">
                    <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="section-title">
                      My Enrolled Courses
                    </h2>
                    <p className="section-subtitle">Courses you're currently enrolled in</p>
                  </div>
                </div>
                <div className="section-badge">
                  {enrolledCourses.length} enrolled
                </div>
              </div>

              <div className="table-container">
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th className="text-left">Course Details</th>
                        <th className="text-left">Academic Info</th>
                        <th className="text-left">Faculty & Enrollment</th>
                        <th className="text-left">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {enrolledCourses.map((course, index) => (
                        <tr key={course._id} style={{ animationDelay: `${index * 0.1}s` }}>
                          <td>
                            <div className="student-info">
                              <div className="student-avatar pending">
                                {course.courseCode.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="student-name">{course.courseName}</div>
                                <div className="student-email">{course.courseCode}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="academic-info">
                              <div className="student-id">{course.department}</div>
                              <div className="student-department">{course.credits} credits</div>
                              <div className="student-year">{course.semester}</div>
                            </div>
                          </td>
                          <td>
                            <div className="academic-info">
                              <div className="student-id">{course.faculty?.name || 'TBA'}</div>
                              <div className="student-department">{course.enrolledStudents.length}/{course.maxStudents} enrolled</div>
                            </div>
                          </td>
                          <td>
                            <div className="action-buttons">
                              <button
                                onClick={() => handleUnenroll(course._id)}
                                className="action-btn reject"
                              >
                                🚪 Unenroll
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {enrolledCourses.length === 0 && (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <svg className="h-10 w-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                  </div>
                  <h3 className="empty-state-title">No Enrolled Courses</h3>
                  <p className="empty-state-description">You haven't enrolled in any courses yet. Visit the Course Enrollment tab to get started.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'fees' && (
            <div className="section">
              <div className="section-header">
                <div className="section-title-container">
                  <div className="section-icon total">
                    <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="section-title total">
                      Fee Information
                    </h2>
                    <p className="section-subtitle">Your fee structure and payment status</p>
                  </div>
                </div>
                <div className="section-badge">
                  {fees.length} records
                </div>
              </div>

              <div className="table-container">
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th className="text-left">Semester & Year</th>
                        <th className="text-left">Fee Breakdown</th>
                        <th className="text-left">Total Amount</th>
                        <th className="text-left">Pending Amount</th>
                        <th className="text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fees.map((fee, index) => (
                        <tr key={fee._id} style={{ animationDelay: `${index * 0.1}s` }}>
                          <td>
                            <div className="student-info">
                              <div className="student-avatar total">
                                {fee.semester.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="student-name">{fee.semester} {fee.year}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="fee-breakdown">
                              <div className="fee-item">Tuition: ₹{fee.tuition_fee}</div>
                              <div className="fee-item">Lab: ₹{fee.lab_fee}</div>
                              <div className="fee-item">Library: ₹{fee.library_fee}</div>
                              <div className="fee-item">Other: ₹{fee.other_fees}</div>
                            </div>
                          </td>
                          <td>
                            <div className="student-name">₹{fee.total_amount}</div>
                          </td>
                          <td>
                            <div className="student-name">₹{fee.pending_amount}</div>
                          </td>
                          <td>
                            <span className={`status-badge ${fee.pending_amount === 0 ? 'approved' : 'rejected'}`}>
                              {fee.pending_amount === 0 ? 'Paid' : 'Pending'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {fees.length === 0 && (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <svg className="h-10 w-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                    </svg>
                  </div>
                  <h3 className="empty-state-title">No Fee Records</h3>
                  <p className="empty-state-description">Your fee information will appear here once available.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="section">
              <div className="section-header">
                <div className="section-title-container">
                  <div className="section-icon pending">
                    <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM4.868 12.683A17.925 17.925 0 012 21h13.78a3 3 0 002.442-1.79l.160-.733a3 3 0 00-2.442-3.61H8.442a3 3 0 00-2.442 1.79l-.16.733z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="section-title">
                      Notifications
                    </h2>
                    <p className="section-subtitle">Important announcements and updates</p>
                  </div>
                </div>
                <div className="section-badge">
                  {notifications.length} notifications
                </div>
              </div>

              <div className="notifications-list">
                {notifications.map((notification, index) => (
                  <div key={notification._id} className="notification-card" style={{ animationDelay: `${index * 0.1}s` }}>
                    <div className="notification-header">
                      <h4 className="notification-title">{notification.title}</h4>
                      <span className={`notification-category ${notification.category.toLowerCase()}`}>
                        {notification.category}
                      </span>
                    </div>
                    <p className="notification-message">{notification.message}</p>
                    <div className="notification-date">
                      {new Date(notification.createdAt).toLocaleDateString()} at {new Date(notification.createdAt).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>

              {notifications.length === 0 && (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <svg className="h-10 w-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM4.868 12.683A17.925 17.925 0 012 21h13.78a3 3 0 002.442-1.79l.160-.733a3 3 0 00-2.442-3.61H8.442a3 3 0 00-2.442 1.79l-.16.733z" />
                    </svg>
                  </div>
                  <h3 className="empty-state-title">No Notifications</h3>
                  <p className="empty-state-description">You don't have any notifications at the moment.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'results' && (
            <div className="section">
              <div className="section-header">
                <div className="section-title-container">
                  <div className="section-icon approved">
                    <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="section-title approved">
                      Academic Results
                    </h2>
                    <p className="section-subtitle">Your semester-wise academic performance</p>
                  </div>
                </div>
                <div className="section-badge">
                  {results.length} results
                </div>
              </div>

              <div className="table-container">
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th className="text-left">Course Details</th>
                        <th className="text-left">Subject & Semester</th>
                        <th className="text-left">Grade & Credits</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((result, index) => (
                        <tr key={result._id} style={{ animationDelay: `${index * 0.1}s` }}>
                          <td>
                            <div className="student-info">
                              <div className="student-avatar approved">
                                {result.course.courseCode.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="student-name">{result.course.courseName}</div>
                                <div className="student-email">{result.course.courseCode}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="academic-info">
                              <div className="student-id">{result.subject}</div>
                              <div className="student-department">Semester {result.semester}</div>
                            </div>
                          </td>
                          <td>
                            <div className="academic-info">
                              <span className={`status-badge ${result.grade.startsWith('A') ? 'approved' : result.grade.startsWith('B') ? 'pending' : 'rejected'}`}>
                                {result.grade}
                              </span>
                              <div className="student-department">{result.credits} credits</div>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {results.length === 0 && (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <svg className="h-10 w-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                    </svg>
                  </div>
                  <h3 className="empty-state-title">No Results Available</h3>
                  <p className="empty-state-description">Your academic results will appear here once available.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'enrollment' && (
            <div className="section">
              <div className="section-header">
                <div className="section-title-container">
                  <div className="section-icon approved">
                    <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="section-title approved">
                      Available Courses
                    </h2>
                    <p className="section-subtitle">Browse and enroll in available courses</p>
                  </div>
                </div>
                <div className="section-badge">
                  {availableCourses.filter(c => c.status === 'active').length} available
                </div>
              </div>

              <div className="table-container">
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th className="text-left">Course Details</th>
                        <th className="text-left">Academic Info</th>
                        <th className="text-left">Faculty & Capacity</th>
                        <th className="text-left">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {availableCourses
                        .filter(course => course.status === 'active')
                        .map((course, index) => {
                          const isEnrolled = enrolledCourses.some(ec => ec._id === course._id);
                          const isFull = course.enrolledStudents.length >= course.maxStudents;

                          return (
                            <tr key={course._id} style={{ animationDelay: `${index * 0.1}s` }}>
                              <td>
                                <div className="student-info">
                                  <div className="student-avatar approved">
                                    {course.courseCode.charAt(0).toUpperCase()}
                                  </div>
                                  <div>
                                    <div className="student-name">{course.courseName}</div>
                                    <div className="student-email">{course.courseCode}</div>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <div className="academic-info">
                                  <div className="student-id">{course.department}</div>
                                  <div className="student-department">{course.credits} credits</div>
                                  <div className="student-year">{course.semester}</div>
                                </div>
                              </td>
                              <td>
                                <div className="academic-info">
                                  <div className="student-id">{course.faculty?.name || 'TBA'}</div>
                                  <div className="student-department">{course.enrolledStudents.length}/{course.maxStudents} enrolled</div>
                                  <span className={`status-badge ${isFull ? 'rejected' : 'approved'}`}>
                                    {isFull ? 'Full' : 'Available'}
                                  </span>
                                </div>
                              </td>
                              <td>
                                <div className="action-buttons">
                                  {isEnrolled ? (
                                    <button
                                      onClick={() => handleUnenroll(course._id)}
                                      className="action-btn reject"
                                    >
                                      🚪 Unenroll
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => handleEnroll(course._id)}
                                      disabled={isFull}
                                      className={`action-btn ${isFull ? 'reject' : 'approve'}`}
                                    >
                                      {isFull ? '❌ Full' : '✅ Enroll'}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'grades' && (
            <div className="section">
              <div className="section-header">
                <div className="section-title-container">
                  <div className="section-icon total">
                    <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="section-title total">
                      Grade Summary
                    </h2>
                    <p className="section-subtitle">Your academic performance overview</p>
                  </div>
                </div>
                <div className="section-badge">
                  GPA: {calculateGPA()}
                </div>
              </div>

              <div className="table-container">
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th className="text-left">Course Details</th>
                        <th className="text-left">Assessment Info</th>
                        <th className="text-left">Score & Grade</th>
                        <th className="text-left">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grades.map((grade, index) => (
                        <tr key={index} style={{ animationDelay: `${index * 0.1}s` }}>
                          <td>
                            <div className="student-info">
                              <div className="student-avatar total">
                                {grade.course.courseCode.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="student-name">{grade.course.courseName}</div>
                                <div className="student-email">{grade.course.courseCode}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="academic-info">
                              <div className="student-id">{grade.assessmentName}</div>
                              <div className="student-department">{grade.assessmentType.charAt(0).toUpperCase() + grade.assessmentType.slice(1)}</div>
                            </div>
                          </td>
                          <td>
                            <div className="academic-info">
                              <div className="student-id">{grade.score}/{grade.maxScore}</div>
                              <span className={`status-badge ${grade.grade.startsWith('A') ? 'approved' : grade.grade.startsWith('B') ? 'pending' : 'rejected'}`}>
                                {grade.grade}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div className="student-name">{new Date(grade.gradedDate).toLocaleDateString()}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {grades.length === 0 && (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <svg className="h-10 w-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="empty-state-title">No Grades Available</h3>
                  <p className="empty-state-description">Your grades will appear here once assessments are graded by your instructors.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'attendance' && attendance && (
            <div className="section">
              <div className="section-header">
                <div className="section-title-container">
                  <div className="section-icon pending">
                    <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="section-title">
                      Attendance Overview
                    </h2>
                    <p className="section-subtitle">Your class attendance statistics</p>
                  </div>
                </div>
                <div className="section-badge">
                  {attendance.attendancePercentage}% rate
                </div>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon approved">
                    <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="stat-number">{attendance.present}</h3>
                  <p className="stat-label">Present</p>
                  <div className="stat-sublabel">Classes attended</div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon rejected">
                    <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                  <h3 className="stat-number">{attendance.absent}</h3>
                  <p className="stat-label">Absent</p>
                  <div className="stat-sublabel">Classes missed</div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon pending">
                    <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="stat-number">{attendance.late}</h3>
                  <p className="stat-label">Late</p>
                  <div className="stat-sublabel">Arrived late</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default StudentPortal;