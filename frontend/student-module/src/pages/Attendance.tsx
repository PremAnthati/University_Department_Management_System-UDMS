import React, { useEffect, useState } from 'react';
import { dashboardService } from '../services/api';
import { AttendanceRecord, AttendanceSummary } from '../types';
import './Attendance.css';

const Attendance: React.FC = () => {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        const data = await dashboardService.getAttendance();
        setAttendance(data.attendance);
        setSummary(data.summary);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load attendance data');
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'present':
        return <span className="badge bg-success">Present</span>;
      case 'absent':
        return <span className="badge bg-danger">Absent</span>;
      case 'late':
        return <span className="badge bg-warning">Late</span>;
      case 'excused':
        return <span className="badge bg-info">Excused</span>;
      default:
        return <span className="badge bg-secondary">{status}</span>;
    }
  };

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

  return (
    <div className="attendance-container">
      <div className="main-content">
        <div className="container">
          <div className="page-header">
            <h1 className="page-title">Attendance Records</h1>
            <p className="page-description">Track your class attendance and performance with detailed insights</p>
          </div>

          {/* Attendance Summary Cards */}
          {summary && (
            <div className="attendance-stats">
              <div className="stat-card">
                <div className="stat-content">
                  <div className="stat-icon">
                    <i className="fas fa-calendar-check"></i>
                  </div>
                  <div className="stat-info">
                    <div className="stat-label">Total Classes</div>
                    <div className="stat-value">{summary.totalClasses}</div>
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-content">
                  <div className="stat-icon">
                    <i className="fas fa-check-circle"></i>
                  </div>
                  <div className="stat-info">
                    <div className="stat-label">Present</div>
                    <div className="stat-value">{summary.present}</div>
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-content">
                  <div className="stat-icon">
                    <i className="fas fa-times-circle"></i>
                  </div>
                  <div className="stat-info">
                    <div className="stat-label">Absent</div>
                    <div className="stat-value">{summary.absent}</div>
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-content">
                  <div className="stat-icon">
                    <i className="fas fa-percentage"></i>
                  </div>
                  <div className="stat-info">
                    <div className="stat-label">Attendance Rate</div>
                    <div className="stat-value">{summary.attendancePercentage}%</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Attendance Records Table */}
          <div className="attendance-details">
            <div className="details-header">
              <h2 className="details-title">Detailed Attendance Records</h2>
            </div>
            <div className="details-content">
              {attendance.length > 0 ? (
                <div className="table-container">
                  <table className="attendance-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Course</th>
                        <th>Class Type</th>
                        <th>Status</th>
                        <th>Faculty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendance.map((record, index) => (
                        <tr key={record._id || index}>
                          <td>{new Date(record.date).toLocaleDateString()}</td>
                          <td>
                            <div className="course-info">
                              <div className="course-name">{record.course.courseCode}</div>
                              <div className="course-code">{record.course.courseName}</div>
                            </div>
                          </td>
                          <td className="text-capitalize">{record.classType}</td>
                          <td>
                            <span className={`status-badge status-${record.status.toLowerCase()}`}>
                              {record.status}
                            </span>
                          </td>
                          <td>
                            <div className="faculty-info">
                              <div className="faculty-avatar">
                                {record.faculty?.name?.charAt(0) || 'F'}
                              </div>
                              <span>{record.faculty?.name || 'N/A'}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">
                    <i className="fas fa-calendar-times" style={{ fontSize: '2rem', color: 'white' }}></i>
                    <div className="empty-badge">
                      <i className="fas fa-exclamation" style={{ fontSize: '0.75rem', color: 'white' }}></i>
                    </div>
                  </div>
                  <h3 className="empty-title">No Attendance Records</h3>
                  <p className="empty-message">
                    Your attendance records will appear here once classes begin. Stay tuned for updates!
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Attendance;