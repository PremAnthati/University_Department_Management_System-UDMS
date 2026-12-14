import React, { useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Layout.css';

const navigationItems = [
  { path: '/dashboard', label: 'Dashboard', icon: 'fa-house' },
  { path: '/courses', label: 'Courses', icon: 'fa-book-open' },
  { path: '/grades', label: 'Grades', icon: 'fa-chart-column' },
  { path: '/attendance', label: 'Attendance', icon: 'fa-calendar-check' },
  { path: '/fees', label: 'Fees', icon: 'fa-receipt' },
  { path: '/results', label: 'Results', icon: 'fa-graduation-cap' },
  { path: '/notifications', label: 'Notifications', icon: 'fa-bell' },
  { path: '/profile', label: 'Profile', icon: 'fa-user' },
];

const Layout: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const menuButton = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLElement>(null);
  const { student, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const studentName = student?.name || student?.full_name || 'Student';

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const handleLogout = async () => {
    setLogoutError('');
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError('Sign-out failed. Please try again.');
    }
  };

  return (
    <div className="student-shell" onKeyDown={(event) => {
      if (event.key === 'Escape' && isMenuOpen) {
        setIsMenuOpen(false);
        menuButton.current?.focus();
      }
    }}>
      <header className="student-topbar">
        <div className="student-topbar-inner">
          <Link className="student-brand" to="/dashboard" onClick={() => setIsMenuOpen(false)}>
            <span className="student-brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
                <path d="m3 9 9-5 9 5H3ZM5 20h14M6 10.5v7m6-7v7m6-7v7M4 18h16" />
              </svg>
            </span>
            Student Portal
          </Link>
          <div className="student-account">
            <span className="student-name"><span aria-hidden="true">{studentName.charAt(0).toUpperCase()}</span>{studentName}</span>
            <button type="button" className="student-header-button" onClick={handleLogout}>Sign out</button>
            <button
              type="button"
              className="student-header-button student-menu-toggle"
              ref={menuButton}
              aria-controls="student-navigation"
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen((open) => !open)}
            >
              Menu
            </button>
          </div>
        </div>
      </header>

      {logoutError && <p role="alert">{logoutError}</p>}
      <div className="student-workspace">
        <aside className={`student-sidebar${isMenuOpen ? ' student-sidebar-open' : ''}`}>
          <nav className="student-navigation" id="student-navigation" aria-label="Student portal">
            {navigationItems.map(({ path, label, icon }) => (
              <NavLink
                key={path}
                to={path}
                className="student-nav-link"
                onClick={() => {
                  setIsMenuOpen(false);
                  content.current?.focus({ preventScroll: true });
                }}
              >
                <i className={`fas ${icon}`} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="student-content" id="student-content" ref={content} tabIndex={-1}>
          <div className="student-page" key={pathname}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
