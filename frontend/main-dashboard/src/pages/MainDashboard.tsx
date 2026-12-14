import React from 'react';
import './MainDashboard.css';

const MainDashboard: React.FC = () => (
  <div className="campus-home">
    <header className="campus-header">
      <a className="campus-brand" href="/" aria-label="UDMS home">
        <span className="campus-brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3 9 9-5 9 5H3ZM5 20h14M6 10.5v7m6-7v7m6-7v7M4 18h16" />
          </svg>
        </span>
        <span>UDMS</span>
      </a>
      <a className="campus-header-link" href="#portals">Choose a portal <span aria-hidden="true">↓</span></a>
    </header>

    <main className="campus-main">
      <div className="campus-content">
        <h1>University<br className="campus-title-break" /> Department<br className="campus-title-break" /> Management System</h1>

        <nav className="campus-portals" id="portals" aria-label="University portals">
          <a className="campus-portal" href="/admin">
            <span className="campus-portal-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="7" width="16" height="13" rx="2" />
                <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 12a17 17 0 0 0 16 0M12 13v2" />
              </svg>
            </span>
            <span className="campus-portal-copy">
              <strong>Administrator Portal</strong>
              <span>Manage students, faculty, and courses.</span>
            </span>
            <span className="campus-portal-arrow" aria-hidden="true">↗</span>
          </a>
          <a className="campus-portal" href="/student">
            <span className="campus-portal-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                <path d="m2 9 10-5 10 5-10 5-10-5Zm4 2v5c4 3 8 3 12 0v-5m4-2v6" />
              </svg>
            </span>
            <span className="campus-portal-copy">
              <strong>Student Portal</strong>
              <span>View courses, attendance, and grades.</span>
            </span>
            <span className="campus-portal-arrow" aria-hidden="true">↗</span>
          </a>
        </nav>
      </div>

      <div className="campus-photo">
        <img src={`${process.env.PUBLIC_URL}/campus.webp`} alt="" />
      </div>
    </main>
  </div>
);

export default MainDashboard;
