import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { authService, registrationService } from '../services/api';
import './Login.css';

export default function RequestAccess() {
  const [departments, setDepartments] = useState<string[]>([]);
  const [loadingDepartments, setLoadingDepartments] = useState(true);
  const [departmentError, setDepartmentError] = useState(false);
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  async function loadDepartments() {
    setLoadingDepartments(true);
    setDepartmentError(false);
    try {
      setDepartments(await registrationService.getDepartments());
    } catch {
      setDepartmentError(true);
    } finally {
      setLoadingDepartments(false);
    }
  }

  useEffect(() => { void loadDepartments(); }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    setSending(true);

    try {
      await authService.register({
        name: String(form.get('name')),
        email: String(form.get('email')),
        studentId: String(form.get('studentId')),
        department: String(form.get('department')),
        year: Number(form.get('year')),
        semester: String(form.get('semester')),
        password: String(form.get('password')),
      });
      setSubmitted(true);
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.errors?.[0]) {
        // Validation error: show field + message
        const { msg, path } = data.errors[0];
        setError(`${path}: ${msg}`);
      } else {
        setError(data?.error || 'Could not send your request. Try again.');
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="portal-sign-in" aria-labelledby="request-title">
      <div className="portal-sign-in-card portal-request-card">
        <h1 id="request-title">Request student access</h1>
        {submitted ? (
          <p role="status">Your request was sent. You can sign in once an administrator approves it.</p>
        ) : (
          <>
            <p className="portal-sign-in-description">Enter your university details for an administrator to review.</p>
            {departmentError && (
              <p role="alert">Could not load departments. <button type="button" onClick={loadDepartments}>Retry</button></p>
            )}
            <form onSubmit={handleSubmit}>
              <fieldset disabled={sending}>
                <div className="portal-sign-in-field">
                  <label htmlFor="request-name">Full name</label>
                  <input id="request-name" name="name" autoComplete="name" minLength={2} required />
                </div>
                <div className="portal-sign-in-field">
                  <label htmlFor="request-email">Email address</label>
                  <input id="request-email" name="email" type="email" autoComplete="email" required />
                </div>
                <div className="portal-sign-in-field">
                  <label htmlFor="request-id">Student ID</label>
                  <input id="request-id" name="studentId" required />
                </div>
                <div className="portal-sign-in-field">
                  <label htmlFor="request-department">Department</label>
                  <select id="request-department" name="department" defaultValue="" disabled={loadingDepartments} required>
                    <option value="">{loadingDepartments ? 'Loading departments…' : 'Select a department'}</option>
                    {departments.map(department => <option key={department} value={department}>{department}</option>)}
                  </select>
                </div>
                <div className="portal-request-grid">
                  <div className="portal-sign-in-field">
                    <label htmlFor="request-year">Year</label>
                    <select id="request-year" name="year" defaultValue="" required>
                      <option value="">Select year</option>
                      {[1, 2, 3, 4].map(year => <option key={year} value={year}>Year {year}</option>)}
                    </select>
                  </div>
                  <div className="portal-sign-in-field">
                    <label htmlFor="request-semester">Semester</label>
                    <input id="request-semester" name="semester" required />
                  </div>
                </div>
                <div className="portal-sign-in-field">
                  <label htmlFor="request-password">Password</label>
                  <input id="request-password" name="password" type="password" autoComplete="new-password"
                    minLength={10} maxLength={72} aria-describedby="request-password-help" required />
                  <small id="request-password-help">Use at least 10 characters.</small>
                </div>
                {error && <p className="portal-sign-in-error" role="alert">{error}</p>}
                <button className="portal-sign-in-submit" type="submit" disabled={sending || !departments.length}>
                  {sending ? 'Sending request…' : 'Send request'}
                </button>
              </fieldset>
            </form>
          </>
        )}
        <p className="portal-sign-in-alternate"><Link to="/login">Back to sign in</Link></p>
      </div>
    </main>
  );
}
