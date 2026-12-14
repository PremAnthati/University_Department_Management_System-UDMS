import React, { useState } from 'react';
import api from '../services/api';
import './Login.css';

interface LoginProps {
  onSignIn: () => void;
}

const Login: React.FC<LoginProps> = ({ onSignIn }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await api.post('/auth/login', { email, password });
      onSignIn();
    } catch (err: any) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Invalid credentials');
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
        <h1 id="sign-in-title">Administrator Portal</h1>
        <p className="portal-sign-in-description">Sign in with your university account.</p>

        <form onSubmit={handleSubmit}>
          <div className="portal-sign-in-field">
            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <div className="portal-sign-in-field">
            <label htmlFor="password">Password</label>
            <div className="portal-sign-in-password">
              <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
              <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
          {error && <p className="portal-sign-in-error" role="alert">{error}</p>}
          <button type="submit" className="portal-sign-in-submit" disabled={isLoading}>
            {isLoading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  );
};

export default Login;
