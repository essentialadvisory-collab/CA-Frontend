import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiClientError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import './AdminLoginPage.css';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { login, logout, isAuthenticated, user } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isAuthenticated && user?.role?.toLowerCase() === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    try {
      await login({
        email: email.trim(),
        password,
        expected_role: 'admin',
      });
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Unable to reach authentication server. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-topbar">
        <Link to="/" className="admin-login-brand">
          <img src="/brand/rightpro-logo-light.png" alt="RightPro" width="150" height="30" />
        </Link>
        <Link to="/" className="admin-login-back">
          ← Back to Site
        </Link>
      </div>

      <section className="admin-login-card" aria-label="Admin Console Login">
        <div className="admin-login-shield" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 3L5 6V11.5C5 16 8 19.8 12 21C16 19.8 19 16 19 11.5V6L12 3Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <path
              d="M9.5 12L11.2 13.7L14.8 10.1"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <span className="admin-login-badge">RESTRICTED ADMIN CONSOLE</span>
        <h1>Administrator Sign In</h1>
        <p className="admin-login-sub">
          Authorized RightPro operations &amp; compliance personnel only.
        </p>

        {isAuthenticated && user?.role?.toLowerCase() !== 'admin' && (
          <div className="admin-login-info">
            <span>
              Signed in as <strong>{user.email}</strong> ({user.role}).
            </span>
            <button
              type="button"
              onClick={logout}
              style={{
                background: 'transparent',
                border: '1px solid rgba(253,230,138,0.5)',
                color: '#fde68a',
                borderRadius: '6px',
                padding: '4px 8px',
                fontSize: '0.75rem',
                cursor: 'pointer',
              }}
            >
              Sign Out
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="admin-login-alert" role="alert">
            {errorMsg}
          </div>
        )}

        <form className="admin-login-form" onSubmit={handleSubmit}>
          <div className="admin-login-field">
            <label htmlFor="admin-email">Admin Email</label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="admin-rahul@rightpro.co"
              required
            />
          </div>

          <div className="admin-login-field">
            <label htmlFor="admin-password">Password</label>
            <div className="admin-pw-wrap">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Enter administrator password"
                required
              />
              <button
                type="button"
                className="admin-pw-toggle"
                onClick={() => setShowPassword((p) => !p)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button type="submit" className="admin-login-submit" disabled={submitting}>
            {submitting ? 'Authenticating...' : 'Access Admin Control Panel →'}
          </button>
        </form>

        <p className="admin-login-footer">
          All admin sessions are JWT-verified and role-enforced. Public registration is disabled.
        </p>
      </section>
    </div>
  );
}
