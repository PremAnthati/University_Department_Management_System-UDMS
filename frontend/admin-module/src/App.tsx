import React, { useEffect, useLayoutEffect, useState } from 'react';
import './App.css';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Login from './components/Login';
import Dashboard from './pages/Dashboard';
import StudentManagement from './pages/StudentManagement';
import CourseManagement from './pages/CourseManagement';
import FacultyManagement from './pages/FacultyManagement';
import ResourceManagement from './pages/ResourceManagement';
import InventoryManagement from './pages/InventoryManagement';
import Reports from './pages/Reports';
import GradeManagement from './pages/GradeManagement';
import AttendanceManagement from './pages/AttendanceManagement';
import UserManagement from './pages/UserManagement';
import NotificationManagement from './pages/NotificationManagement';
import api from './services/api';
import './Portal.css';

const AdminRoutes: React.FC = () => {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [sessionError, setSessionError] = useState('');
  useEffect(() => {
    localStorage.removeItem('token');
    api.get('/auth/profile').then(() => setSignedIn(true)).catch(() => setSignedIn(false));
  }, []);
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const handleSignOut = async () => {
    setSessionError('');
    try {
      await api.post('/auth/logout');
      setSignedIn(false);
    } catch {
      setSessionError('Sign-out failed. Please try again.');
    }
  };

  if (signedIn === null) return <p role="status">Checking session…</p>;

  return (
    <div className="admin-route" key={pathname}>
      {sessionError && <p role="alert">{sessionError}</p>}
      <Routes>
        <Route path="/" element={signedIn ? <Navigate to="/dashboard" replace /> : <Login onSignIn={() => setSignedIn(true)} />} />
        <Route path="/dashboard" element={signedIn ? <Dashboard onSignOut={handleSignOut} /> : <Navigate to="/" replace />} />
        <Route path="/students" element={signedIn ? <StudentManagement /> : <Navigate to="/" replace />} />
        <Route path="/courses" element={signedIn ? <CourseManagement /> : <Navigate to="/" replace />} />
        <Route path="/faculty" element={signedIn ? <FacultyManagement /> : <Navigate to="/" replace />} />
        <Route path="/resources" element={signedIn ? <ResourceManagement /> : <Navigate to="/" replace />} />
        <Route path="/inventory" element={signedIn ? <InventoryManagement /> : <Navigate to="/" replace />} />
        <Route path="/reports" element={signedIn ? <Reports /> : <Navigate to="/" replace />} />
        <Route path="/grades" element={signedIn ? <GradeManagement /> : <Navigate to="/" replace />} />
        <Route path="/attendance" element={signedIn ? <AttendanceManagement /> : <Navigate to="/" replace />} />
        <Route path="/users" element={signedIn ? <UserManagement /> : <Navigate to="/" replace />} />
        <Route path="/notifications" element={signedIn ? <NotificationManagement /> : <Navigate to="/" replace />} />
        <Route path="/student-portal" element={signedIn ? <a href="/student">Open the student portal</a> : <Navigate to="/" replace />} />
      </Routes>
    </div>
  );
};

const App: React.FC = () => (
  <Router basename={process.env.PUBLIC_URL || undefined}>
    <div className="App admin-app">
      <AdminRoutes />
    </div>
  </Router>
);

export default App;
