import React, { useEffect, useState } from 'react';
import { dashboardService } from '../services/api';
import { Course } from '../types';
import './Courses.css';

const Courses: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const data = await dashboardService.getCourses();
        setCourses(data);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load courses');
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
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

  return (
    <div className="container">
      <div className="mb-4">
        <h1>My Courses</h1>
        <p className="text-muted">View your enrolled courses and course details</p>
      </div>

      {courses.length === 0 ? (
        <div className="alert alert-info">
          <i className="fas fa-info-circle me-2"></i>
          You are not enrolled in any courses yet.
        </div>
      ) : (
        <div className="row">
          {courses.map((course) => (
            <div className="col-md-6 col-lg-4 mb-4" key={course._id}>
              <div className="card h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h5 className="card-title mb-0">{course.courseName}</h5>
                    <span className={`badge bg-${course.status === 'active' ? 'success' : 'secondary'}`}>
                      {course.status}
                    </span>
                  </div>

                  <p className="text-muted mb-2">
                    <strong>Code:</strong> {course.courseCode}
                  </p>

                  <div className="mb-2">
                    <small className="text-muted">
                      <i className="fas fa-building me-1"></i>
                      {course.department}
                    </small>
                  </div>

                  <div className="mb-2">
                    <small className="text-muted">
                      <i className="fas fa-clock me-1"></i>
                      {course.credits} Credits
                    </small>
                  </div>

                  <div className="mb-2">
                    <small className="text-muted">
                      <i className="fas fa-users me-1"></i>
                      Max Students: {course.maxStudents}
                    </small>
                  </div>

                  <div className="mb-2">
                    <small className="text-muted">
                      <i className="fas fa-calendar me-1"></i>
                      {course.semester} {course.year}
                    </small>
                  </div>

                  <hr />

                  <div className="text-center">
                    <small className="text-muted">
                      <i className="fas fa-chalkboard-teacher me-1"></i>
                      {course.faculty?.name ? `Instructor: ${course.faculty.name}` : 'Instructor information not available'}
                    </small>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Courses;