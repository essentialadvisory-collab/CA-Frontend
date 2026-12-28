import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiClientError, authApi } from '../../lib/api';
import AccountLockedNotice from '../../Components/AccountLockedNotice';
import TwoFactorStep from '../../Components/TwoFactorStep';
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
  // { email, message } once the API reports the account is locked after 3 wrong passwords
  const [lock, setLock] = useState(null);
  const [forgot, setForgot] = useState({ state: 'idle', text: '' });
  const [twoFactor, setTwoFactor] = useState(null);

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
      const res = await login({
        email: email.trim(),
        password,
        expected_role: 'admin',
      });
      if (res.requires_2fa) {
        setTwoFactor({ challenge: res.challenge, emailHint: res.email_hint, demoCode: res.demo_code });
        return;
      }
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 423) {
        setLock({ email: email.trim(), message: err.message });
      } else if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Unable to reach authentication server. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async () => {
    const target = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(target)) {
      setForgot({ state: 'error', text: 'Enter your admin email above, then click "Forgot password?" again.' });
      return;
    }
    setForgot({ state: 'sending', text: '' });
    try {
      const res = await authApi.forgotPassword(target);
      setForgot({ state: 'sent', text: res.demoResetUrl ? `${res.message} Dev link: ${res.demoResetUrl}` : res.message });
    } catch (err) {
      setForgot({ state: 'error', text: err instanceof ApiClientError ? err.message : 'Could not send the link. Please try again.' });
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

        {lock && lock.email === email.trim() ? (
          <AccountLockedNotice key={lock.email} email={lock.email} message={lock.message} tone="dark" />
        ) : (
          errorMsg && (
            <div className="admin-login-alert" role="alert">
              {errorMsg}
            </div>
          )
        )}

        {twoFactor ? (
          <TwoFactorStep
            tone="dark"
            challenge={twoFactor.challenge}
            emailHint={twoFactor.emailHint}
            demoCode={twoFactor.demoCode}
            onDone={() => navigate('/admin/dashboard', { replace: true })}
            onCancel={() => {
              setTwoFactor(null);
              setPassword('');
            }}
          />
        ) : (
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

          <div className="admin-forgot">
            <button type="button" className="admin-forgot-btn" onClick={handleForgot} disabled={forgot.state === 'sending'}>
              {forgot.state === 'sending' ? 'Sending reset link…' : 'Forgot password?'}
            </button>
            {forgot.text && (
              <p className={`admin-forgot-msg ${forgot.state === 'error' ? 'is-error' : ''}`} role="status">
                {forgot.text}
              </p>
            )}
          </div>

          <button type="submit" className="admin-login-submit" disabled={submitting}>
            {submitting ? 'Authenticating...' : 'Access Admin Control Panel →'}
          </button>
        </form>
        )}

        <p className="admin-login-footer">
          All admin sessions are JWT-verified and role-enforced. Public registration is disabled.
        </p>
      </section>
    </div>
  );
}
