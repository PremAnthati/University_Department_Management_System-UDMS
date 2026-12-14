import React, { useEffect, useState } from 'react';
import { dashboardService } from '../services/api';
import { Result } from '../types';
import './Results.css';

const Results: React.FC = () => {
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const data = await dashboardService.getResults();
        setResults(data);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load results data');
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, []);

  const getGradeBadge = (grade: string) => {
    const gradeColors: { [key: string]: string } = {
      'A+': 'success',
      'A': 'success',
      'A-': 'success',
      'B+': 'primary',
      'B': 'primary',
      'B-': 'primary',
      'C+': 'info',
      'C': 'info',
      'C-': 'info',
      'D+': 'warning',
      'D': 'warning',
      'D-': 'warning',
      'F': 'danger',
      'I': 'secondary',
      'W': 'secondary'
    };

    return <span className={`badge bg-${gradeColors[grade] || 'secondary'}`}>{grade}</span>;
  };

  const totalCredits = results.reduce((sum, result) => sum + result.credits, 0);
  const gpa = results.length > 0
    ? (results.reduce((sum, result) => sum + (result.gradePoints * result.credits), 0) / totalCredits).toFixed(2)
    : '0.00';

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
    <div className="results-container">
      <div className="main-content">
        <div className="container">
          <div className="page-header">
            <h1 className="page-title">Academic Results</h1>
            <p className="page-description">View your semester-wise academic performance and track your progress</p>
          </div>

          {/* Results Summary Cards */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-content">
                <div className="stat-icon">
                  <i className="fas fa-graduation-cap"></i>
                </div>
                <div className="stat-info">
                  <div className="stat-label">Total Results</div>
                  <div className="stat-value">{results.length}</div>
                </div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-content">
                <div className="stat-icon">
                  <i className="fas fa-book"></i>
                </div>
                <div className="stat-info">
                  <div className="stat-label">Total Credits</div>
                  <div className="stat-value">{totalCredits}</div>
                </div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-content">
                <div className="stat-icon">
                  <i className="fas fa-chart-line"></i>
                </div>
                <div className="stat-info">
                  <div className="stat-label">CGPA</div>
                  <div className="stat-value">{gpa}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Results Table */}
          <div className="grade-details">
            <div className="details-header">
              <h2 className="details-title">Detailed Results</h2>
            </div>
            <div className="details-content">
              {results.length > 0 ? (
                <div className="table-container">
                  <table className="grade-table">
                    <thead>
                      <tr>
                        <th>Course</th>
                        <th>Subject</th>
                        <th>Semester & Year</th>
                        <th>Grade</th>
                        <th>Grade Points</th>
                        <th>Credits</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((result, index) => (
                        <tr key={result._id || index}>
                          <td>
                            <div className="course-info">
                              <div className="course-name">{result.course.courseCode}</div>
                              <div className="course-code">{result.course.courseName}</div>
                            </div>
                          </td>
                          <td>{result.subject}</td>
                          <td>
                            <div className="academic-info">
                              <div className="department-badge">{result.semester}</div>
                              <div className="academic-year">{result.year}</div>
                            </div>
                          </td>
                          <td>
                            <span className={`status-badge status-${result.grade.toLowerCase().replace('+', 'plus').replace('-', 'minus')}`}>
                              {result.grade}
                            </span>
                          </td>
                          <td>
                            <strong>{result.gradePoints}</strong>
                          </td>
                          <td>
                            <strong>{result.credits}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">
                    <i className="fas fa-graduation-cap" style={{ fontSize: '2rem', color: 'white' }}></i>
                    <div className="empty-badge">
                      <i className="fas fa-clock" style={{ fontSize: '0.75rem', color: 'white' }}></i>
                    </div>
                  </div>
                  <h3 className="empty-title">No Results Yet</h3>
                  <p className="empty-message">
                    Your academic results will appear here once they are published. Keep up the good work!
                  </p>
                </div>
              )}
            </div>
          </div>

          {results.length > 0 && (
            <div className="grade-summary">
              <div className="details-content">
                <div className="grade-stats">
                  <div className="stat-item">
                    <div className="stat-number">{results.length}</div>
                    <div className="stat-label">Courses Completed</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-number">{totalCredits}</div>
                    <div className="stat-label">Total Credits</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-number">{gpa}</div>
                    <div className="stat-label">Current CGPA</div>
                  </div>
                </div>
                <p style={{ margin: '1.5rem 0 0 0', color: '#6b7280', lineHeight: '1.6', textAlign: 'center' }}>
                  You have completed <strong style={{ color: '#3b82f6' }}>{results.length} courses</strong> with a total of <strong style={{ color: '#10b981' }}>{totalCredits} credits</strong>.
                  Your current CGPA is <strong style={{ color: '#f59e0b' }}>{gpa}</strong>. Keep up the excellent work!
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Results;