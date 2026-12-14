import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './Dashboard.css';

interface Student {
  _id: string;
  name: string;
  email: string;
  status: string;
  department: string;
  studentId: string;
  year: number;
}

interface DashboardProps {
  onSignOut: () => void;
}

const workspaces = [
  { path: '/students', label: 'Students' },
  { path: '/courses', label: 'Courses' },
  { path: '/faculty', label: 'Faculty' },
  { path: '/attendance', label: 'Attendance' },
  { path: '/grades', label: 'Grades' },
  { path: '/notifications', label: 'Notifications' },
  { path: '/resources', label: 'Resources' },
  { path: '/inventory', label: 'Inventory' },
  { path: '/reports', label: 'Reports' },
  { path: '/users', label: 'Users' },
];

const Dashboard: React.FC<DashboardProps> = ({ onSignOut }) => {
  const [pendingStudents, setPendingStudents] = useState<Student[]>([]);
  const [approvedStudents, setApprovedStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      setIsLoading(true);
      const [pendingResponse, approvedResponse] = await Promise.all([
        api.get('/students?status=pending'),
        api.get('/students?status=approved')
      ]);

      setPendingStudents(pendingResponse.data as Student[]);
      setApprovedStudents(approvedResponse.data as Student[]);
    } catch (error) {
      console.error('Error fetching students:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      setActionLoading(id);
      await api.patch(`/students/${id}/approve`);
      await fetchStudents();
    } catch (error) {
      console.error('Error approving student:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: string) => {
    try {
      setActionLoading(id);
      await api.patch(`/students/${id}/reject`);
      await fetchStudents();
    } catch (error) {
      console.error('Error rejecting student:', error);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="student-management-container admin-dashboard">
      <header className="glass-nav">
        <div className="nav-container">
          <div className="nav-content">
            <Link className="admin-brand" to="/dashboard">
              <span className="admin-brand-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m3 9 9-5 9 5H3ZM5 20h14M6 10.5v7m6-7v7m6-7v7M4 18h16" />
                </svg>
              </span>
              Administrator Portal
            </Link>
            <button type="button" className="back-button" onClick={onSignOut}>Sign out</button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="content-wrapper">
          <section className="admin-overview" aria-labelledby="admin-overview-title">
            <div>
              <h1 id="admin-overview-title">Department overview</h1>
              <p>Manage academic operations and review student registrations.</p>
            </div>
            <dl className="admin-overview-metrics">
              <div>
                <dt>Pending approvals</dt>
                <dd>{isLoading ? '—' : pendingStudents.length}</dd>
              </div>
              <div>
                <dt>Approved students</dt>
                <dd>{isLoading ? '—' : approvedStudents.length}</dd>
              </div>
            </dl>
          </section>

          <section className="admin-tools" aria-labelledby="admin-tools-title">
            <h2 id="admin-tools-title">Management tools</h2>
            <nav className="admin-tools-grid" aria-label="Management tools">
              {workspaces.map(({ path, label }) => (
                <Link className="admin-tool" key={path} to={path}>
                  {label}<span aria-hidden="true">→</span>
                </Link>
              ))}
            </nav>
          </section>

          {/* Pending Students Section */}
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
                    Pending Student Approvals
                  </h2>
                  </div>
              </div>
              <div className="section-badge">
                {pendingStudents.length} pending {pendingStudents.length === 1 ? 'request' : 'requests'}
              </div>
            </div>

            <div className="table-container">
              {isLoading ? (
                <div className="loading-skeleton">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="skeleton-row">
                      <div className="skeleton-avatar"></div>
                      <div className="skeleton-content">
                        <div className="skeleton-line"></div>
                        <div className="skeleton-line short"></div>
                      </div>
                      <div className="skeleton-actions">
                        <div className="skeleton-button"></div>
                        <div className="skeleton-button"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : pendingStudents.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <svg className="h-10 w-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="empty-state-title">All Caught Up!</h3>
                  <p className="empty-state-description">There are no pending registration requests.</p>
                </div>
              ) : (
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th className="text-left">Student Details</th>
                        <th className="text-left">Contact Info</th>
                        <th className="text-left">Academic Info</th>
                        <th className="text-left">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingStudents.map((student) => (
                        <tr key={student._id}>
                          <td>
                            <div className="student-info">
                              <div className="student-avatar pending">
                                {student.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="student-name">{student.name}</div>
                                <div className="student-email">ID: {student.studentId}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="academic-info">
                              <div className="student-id">{student.email}</div>
                              <div className="student-department">Contact Information</div>
                            </div>
                          </td>
                          <td>
                            <div className="academic-info">
                              <div className="student-id">{student.department}</div>
                              <div className="student-year">Year {student.year}</div>
                            </div>
                          </td>
                          <td>
                            <div className="action-buttons">
                              <button
                                onClick={() => handleApprove(student._id)}
                                disabled={actionLoading === student._id}
                                className="action-btn approve"
                              >
                                {actionLoading === student._id ? (
                                  <div className="btn-loading"></div>
                                ) : (
                                  '✓ Approve'
                                )}
                              </button>
                              <button
                                onClick={() => handleReject(student._id)}
                                disabled={actionLoading === student._id}
                                className="action-btn reject"
                              >
                                {actionLoading === student._id ? (
                                  <div className="btn-loading"></div>
                                ) : (
                                  '✗ Reject'
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;