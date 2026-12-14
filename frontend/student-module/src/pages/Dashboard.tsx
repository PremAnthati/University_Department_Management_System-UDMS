import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardService } from '../services/api';
import { DashboardData } from '../types';

const Dashboard: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const data = await dashboardService.getDashboard();
        setDashboardData(data);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-50">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="alert alert-danger">
          {error}
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="container">
        <div className="alert alert-warning">
          No dashboard data available
        </div>
      </div>
    );
  }

  const {
    personalInfo,
    academicInfo,
    enrollmentStatus,
    courseRegistrations,
    grades,
    attendance,
    fees,
    accountSettings,
    documents,
    stats,
    notifications
  } = dashboardData;

  return (
    <div className="dashboard-container">
      <div className="main-content">
        <div className="container">
          <div className="welcome-section">
            <div className="welcome-content">
              <h1 className="welcome-title">Welcome, {personalInfo.name}!</h1>
              <p className="welcome-description">
                Student ID: {personalInfo.studentId} | Department: {academicInfo.department} | Year: {academicInfo.year} | Semester: {academicInfo.semester}
              </p>
            </div>
          </div>

      {/* Stats Cards */}
      <div className="row mb-4">
        <div className="col-md-3">
          <div className="card text-center h-100">
            <div className="card-body">
              <i className="fas fa-book fa-2x text-primary mb-2"></i>
              <h3 className="mb-1">{stats.enrolledCourses}</h3>
              <p className="text-muted mb-0">Enrolled Courses</p>
            </div>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card text-center h-100">
            <div className="card-body">
              <i className="fas fa-graduation-cap fa-2x text-success mb-2"></i>
              <h3 className="mb-1">{stats.completedCourses}</h3>
              <p className="text-muted mb-0">Completed Courses</p>
            </div>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card text-center h-100">
            <div className="card-body">
              <i className="fas fa-chart-line fa-2x text-info mb-2"></i>
              <h3 className="mb-1">{academicInfo.gpa}</h3>
              <p className="text-muted mb-0">GPA</p>
            </div>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card text-center h-100">
            <div className="card-body">
              <i className="fas fa-bell fa-2x text-warning mb-2"></i>
              <h3 className="mb-1">{stats.notifications}</h3>
              <p className="text-muted mb-0">Notifications</p>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Stats Row */}
      <div className="row mb-4">
        <div className="col-md-4">
          <div className="card text-center h-100">
            <div className="card-body">
              <i className="fas fa-calendar-check fa-2x text-info mb-2"></i>
              <h3 className="mb-1">{attendance.attendancePercentage}%</h3>
              <p className="text-muted mb-0">Attendance Rate</p>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card text-center h-100">
            <div className="card-body">
              <i className="fas fa-rupee-sign fa-2x text-success mb-2"></i>
              <h3 className="mb-1">₹{fees ? fees.pendingAmount : 0}</h3>
              <p className="text-muted mb-0">Pending Fees</p>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card text-center h-100">
            <div className="card-body">
              <i className="fas fa-graduation-cap fa-2x text-primary mb-2"></i>
              <h3 className="mb-1">{academicInfo.gpa}</h3>
              <p className="text-muted mb-0">CGPA</p>
            </div>
          </div>
        </div>
      </div>

      {/* Student Details and Recent Activity */}
      <div className="row">
        <div className="col-md-6">
          <div className="card mb-4">
            <div className="card-header">
              <h5 className="mb-0">
                <i className="fas fa-user me-2"></i>
                Personal Information
              </h5>
            </div>
            <div className="card-body">
              <div className="row">
                <div className="col-sm-6">
                  <p><strong>Email:</strong> {personalInfo.email}</p>
                  <p><strong>Phone:</strong> {personalInfo.phone || 'Not provided'}</p>
                  <p><strong>Date of Birth:</strong> {personalInfo.dateOfBirth ? new Date(personalInfo.dateOfBirth).toLocaleDateString() : 'Not provided'}</p>
                </div>
                <div className="col-sm-6">
                  <p><strong>Major:</strong> {academicInfo.major || 'Not specified'}</p>
                  <p><strong>Minor:</strong> {academicInfo.minor || 'Not specified'}</p>
                  <p><strong>Total Credits:</strong> {academicInfo.totalCredits}</p>
                </div>
              </div>
              {personalInfo.address && (
                <div className="mt-3">
                  <strong>Address:</strong>
                  <p className="mb-0">
                    {personalInfo.address.street && `${personalInfo.address.street}, `}
                    {personalInfo.address.city && `${personalInfo.address.city}, `}
                    {personalInfo.address.state && `${personalInfo.address.state} `}
                    {personalInfo.address.zipCode && personalInfo.address.zipCode}
                  </p>
                </div>
              )}
              {personalInfo.emergencyContact && (
                <div className="mt-3">
                  <strong>Emergency Contact:</strong>
                  <p className="mb-0">
                    {personalInfo.emergencyContact.name} ({personalInfo.emergencyContact.relationship}) - {personalInfo.emergencyContact.phone}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="card mb-4">
            <div className="card-header">
              <h5 className="mb-0">
                <i className="fas fa-graduation-cap me-2"></i>
                Enrollment Status
              </h5>
            </div>
            <div className="card-body">
              <div className="row">
                <div className="col-sm-6">
                  <p><strong>Status:</strong>
                    <span className={`badge ms-2 ${enrollmentStatus.status === 'approved' ? 'bg-success' : enrollmentStatus.status === 'pending' ? 'bg-warning' : 'bg-danger'}`}>
                      {enrollmentStatus.status}
                    </span>
                  </p>
                  <p><strong>Registration Date:</strong> {new Date(enrollmentStatus.registrationDate).toLocaleDateString()}</p>
                </div>
                <div className="col-sm-6">
                  <p><strong>Account Active:</strong>
                    <span className={`badge ms-2 ${enrollmentStatus.isActive ? 'bg-success' : 'bg-danger'}`}>
                      {enrollmentStatus.isActive ? 'Yes' : 'No'}
                    </span>
                  </p>
                  <p><strong>Last Login:</strong> {enrollmentStatus.lastLogin ? new Date(enrollmentStatus.lastLogin).toLocaleDateString() : 'Never'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card mb-4">
            <div className="card-header">
              <h5 className="mb-0">
                <i className="fas fa-book me-2"></i>
                Course Registrations
              </h5>
            </div>
            <div className="card-body">
              <div className="mb-3">
                <h6>Currently Enrolled ({courseRegistrations.enrolledCourses.length})</h6>
                {courseRegistrations.enrolledCourses.length > 0 ? (
                  <div className="list-group list-group-flush">
                    {courseRegistrations.enrolledCourses.slice(0, 3).map((course, index) => (
                      <div key={index} className="list-group-item px-0 py-2">
                        <div className="d-flex justify-content-between">
                          <span>{course.code} - {course.name}</span>
                          <small className="text-muted">{course.credits} credits</small>
                        </div>
                      </div>
                    ))}
                    {courseRegistrations.enrolledCourses.length > 3 && (
                      <div className="text-center mt-2">
                        <small className="text-muted">+{courseRegistrations.enrolledCourses.length - 3} more courses</small>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-muted mb-0">No courses enrolled</p>
                )}
              </div>

              <div>
                <h6>Completed Courses ({courseRegistrations.completedCourses.length})</h6>
                {courseRegistrations.completedCourses.length > 0 ? (
                  <div className="list-group list-group-flush">
                    {courseRegistrations.completedCourses.slice(0, 3).map((course, index) => (
                      <div key={index} className="list-group-item px-0 py-2">
                        <div className="d-flex justify-content-between">
                          <span>{course.course} - {course.grade}</span>
                          <small className="text-muted">{course.gradePoints} GPA</small>
                        </div>
                      </div>
                    ))}
                    {courseRegistrations.completedCourses.length > 3 && (
                      <div className="text-center mt-2">
                        <small className="text-muted">+{courseRegistrations.completedCourses.length - 3} more courses</small>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-muted mb-0">No completed courses</p>
                )}
              </div>
            </div>
          </div>

          <div className="card mb-4">
            <div className="card-header">
              <h5 className="mb-0">
                <i className="fas fa-chart-line me-2"></i>
                Recent Grades
              </h5>
            </div>
            <div className="card-body">
              {grades.length > 0 ? (
                <div className="list-group list-group-flush">
                  {grades.slice(0, 3).map((grade, index) => (
                    <div key={index} className="list-group-item px-0 py-2">
                      <div className="d-flex justify-content-between">
                        <div>
                          <strong>{grade.course.code}</strong> - {grade.assessmentName}
                          <br />
                          <small className="text-muted">{grade.faculty}</small>
                        </div>
                        <div className="text-end">
                          <span className="badge bg-primary">{grade.grade}</span>
                          <br />
                          <small className="text-muted">{grade.score}/{grade.maxScore}</small>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted mb-0">No recent grades</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Notifications */}
      <div className="row">
        <div className="col-md-12">
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">
                <i className="fas fa-bell me-2"></i>
                Recent Notifications
              </h5>
            </div>
            <div className="card-body">
              {notifications.length > 0 ? (
                <div className="list-group list-group-flush">
                  {notifications.slice(0, 5).map((notification, index) => (
                    <div key={index} className="list-group-item px-0">
                      <div className="d-flex w-100 justify-content-between">
                        <h6 className="mb-1">{notification.title}</h6>
                        <small className="text-muted">
                          {new Date(notification.date).toLocaleDateString()}
                        </small>
                      </div>
                      <p className="mb-1 text-muted">{notification.message}</p>
                      {!notification.read && (
                        <span className="badge bg-primary">New</span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted mb-0">No recent notifications</p>
              )}
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">
                <i className="fas fa-info-circle me-2"></i>
                Quick Actions
              </h5>
            </div>
            <div className="card-body">
              <div className="d-grid gap-2">
                <Link to="/courses" className="btn btn-outline-primary">
                  <i className="fas fa-book me-2"></i>
                  View Courses
                </Link>
                <Link to="/grades" className="btn btn-outline-success">
                  <i className="fas fa-chart-line me-2"></i>
                  View Grades
                </Link>
                <Link to="/attendance" className="btn btn-outline-info">
                  <i className="fas fa-calendar-check me-2"></i>
                  View Attendance
                </Link>
                <Link to="/fees" className="btn btn-outline-warning">
                  <i className="fas fa-rupee-sign me-2"></i>
                  View Fees
                </Link>
                <Link to="/results" className="btn btn-outline-secondary">
                  <i className="fas fa-graduation-cap me-2"></i>
                  View Results
                </Link>
                <Link to="/profile" className="btn btn-outline-dark">
                  <i className="fas fa-user-edit me-2"></i>
                  Update Profile
                </Link>
                <Link to="/notifications" className="btn btn-outline-primary">
                  <i className="fas fa-bell me-2"></i>
                  View All Notifications
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;