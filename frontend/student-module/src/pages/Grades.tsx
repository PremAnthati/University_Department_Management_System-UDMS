import React, { useEffect, useState } from 'react';
import { dashboardService } from '../services/api';
import { Grade } from '../types';
import './Grades.css';

const Grades: React.FC = () => {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchGrades = async () => {
      try {
        const data = await dashboardService.getGrades();
        setGrades(data);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load grades');
      } finally {
        setLoading(false);
      }
    };

    fetchGrades();
  }, []);

  const calculateGPA = () => {
    if (grades.length === 0) return 0;

    const totalCredits = grades.reduce((sum, grade) => sum + grade.course.credits, 0);
    const weightedPoints = grades.reduce((sum, grade) => sum + (grade.gradePoints * grade.course.credits), 0);

    return totalCredits > 0 ? (weightedPoints / totalCredits).toFixed(2) : 0;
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
    <div className="container">
      <div className="mb-4">
        <h1>Academic Grades</h1>
        <p className="text-muted">View your course grades and GPA</p>
      </div>

      {grades.length === 0 ? (
        <div className="alert alert-info">
          <i className="fas fa-info-circle me-2"></i>
          No grades available yet.
        </div>
      ) : (
        <>
          {/* GPA Summary */}
          <div className="card mb-4">
            <div className="card-body text-center">
              <h2 className="text-primary mb-2">{calculateGPA()}</h2>
              <h5 className="text-muted">Overall GPA</h5>
              <p className="mb-0">
                Based on {grades.length} completed course{grades.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {/* Grades Table */}
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">Course Grades</h5>
            </div>
            <div className="card-body">
              <div className="table-responsive">
                <table className="table table-hover">
                  <thead>
                    <tr>
                      <th>Course Code</th>
                      <th>Course Name</th>
                      <th>Assessment</th>
                      <th>Score</th>
                      <th>Grade</th>
                      <th>Grade Points</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grades.map((grade, index) => (
                      <tr key={index}>
                        <td>
                          <strong>{grade.course.courseCode}</strong>
                        </td>
                        <td>{grade.course.courseName}</td>
                        <td>
                          <small>{grade.assessmentType}: {grade.assessmentName}</small>
                        </td>
                        <td>{grade.score}/{grade.maxScore}</td>
                        <td>
                          <span className={`badge ${
                            grade.gradePoints >= 3.0 ? 'bg-success' :
                            grade.gradePoints >= 2.0 ? 'bg-warning' :
                            'bg-danger'
                          }`}>
                            {grade.grade}
                          </span>
                        </td>
                        <td>{grade.gradePoints}</td>
                        <td>{new Date(grade.gradedDate).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Grades;