import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { authService } from '../services/api';
import './Login.css';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await authService.login({ email, password });
      login(response);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="portal-sign-in" aria-labelledby="sign-in-title">
      <div className="portal-sign-in-card">
        <div className="portal-sign-in-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3 9 9-5 9 5H3ZM5 20h14M6 10.5v7m6-7v7m6-7v7M4 18h16" />
          </svg>
        </div>
        <h1 id="sign-in-title">Student Portal</h1>
        <p className="portal-sign-in-description">Sign in with your university account.</p>

        <form onSubmit={handleSubmit}>
          <div className="portal-sign-in-field">
            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" autoComplete="username" required disabled={isLoading} value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <div className="portal-sign-in-field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required disabled={isLoading} value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          {error && <p className="portal-sign-in-error" role="alert">{error}</p>}
          <button type="submit" className="portal-sign-in-submit" disabled={isLoading}>
            {isLoading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="portal-sign-in-alternate"><Link to="/request-access">Request student access</Link></p>
      </div>
    </main>
  );
};

export default Login;
