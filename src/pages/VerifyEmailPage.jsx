import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiClientError, authApi } from '../lib/api';
import '../Login.css';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token.');
      return;
    }
    authApi
      .verifyEmailToken(token)
      .then((res) => {
        setStatus('success');
        setMessage(res.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err instanceof ApiClientError ? err.message : 'Verification failed.');
      });
  }, [searchParams]);

  return (
    <div className="auth-page portal-business">
      <div className="auth-shell">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <span className="auth-badge">EMAIL VERIFICATION</span>
          <h1>{status === 'success' ? 'Email Verified!' : status === 'error' ? 'Verification Failed' : 'Verifying...'}</h1>
          <p style={{ color: '#64748b' }}>{message}</p>
          <Link to="/login" className="auth-submit-btn" style={{ textDecoration: 'none' }}>
            Go to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
