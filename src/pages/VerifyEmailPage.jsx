import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiClientError, authApi } from '../lib/api';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';
import '../Login.css';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const { user, isAuthenticated, refreshUser } = useAuth();
  const [result, setResult] = useState(null); // { ok, message }
  const started = useRef(false);

  const refreshRef = useRef(null);
  useEffect(() => {
    refreshRef.current = isAuthenticated ? refreshUser : null;
  });

  // Verify once: a link's token is single-use, so a second request would report it as invalid.
  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    authApi
      .verifyEmailToken(token)
      .then((res) => {
        setResult({ ok: true, message: res.message });
        // Signed in on this browser: refresh the session so the verify prompt and banner go away.
        refreshRef.current?.();
      })
      .catch((err) => {
        setResult({ ok: false, message: err instanceof ApiClientError ? err.message : 'Verification failed.' });
      });
  }, [token]);

  const status = !token ? 'error' : result ? (result.ok ? 'success' : 'error') : 'verifying';
  const message = !token ? 'Missing verification token.' : result?.message || 'Verifying your email address...';

  return (
    <div className="auth-page portal-business">
      <div className="auth-shell">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <span className="auth-badge">EMAIL VERIFICATION</span>
          <h1>{status === 'success' ? 'Email Verified!' : status === 'error' ? 'Verification Failed' : 'Verifying...'}</h1>
          <p style={{ color: '#64748b' }} role="status">
            {message}
          </p>
          {status === 'error' && isAuthenticated && (
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
              You can request a new link from the banner at the top of your dashboard.
            </p>
          )}
          <Link
            to={isAuthenticated ? getDashboardPathForRole(user?.role) : '/login'}
            className="auth-submit-btn"
            style={{ textDecoration: 'none' }}
          >
            {isAuthenticated ? 'Go to Dashboard' : 'Log in to continue'}
          </Link>
        </div>
      </div>
    </div>
  );
}
