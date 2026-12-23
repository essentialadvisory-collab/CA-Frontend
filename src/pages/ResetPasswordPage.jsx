import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiClientError, authApi } from '../lib/api';
import '../Login.css';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    if (password.length < 8) return setErr('Password must be at least 8 characters.');
    if (password !== confirm) return setErr('Passwords do not match.');
    try {
      const res = await authApi.resetPassword({ token, new_password: password });
      setMsg(res.message);
      setDone(true);
    } catch (error) {
      setErr(error instanceof ApiClientError ? error.message : 'Unable to reset password.');
    }
  };

  return (
    <div className="auth-page portal-business">
      <div className="auth-shell">
        <div className="auth-card">
          <span className="auth-badge">PASSWORD RECOVERY</span>
          <h1>Set New Password</h1>
          {err && <div className="auth-alert">{err}</div>}
          {done ? (
            <>
              <div className="rp-alert rp-alert-success"><span>{msg}</span></div>
              <Link to="/login" className="auth-submit-btn" style={{ textDecoration: 'none' }}>
                Sign In Now
              </Link>
            </>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label htmlFor="npw">New Password (min 8 chars)</label>
                <input id="npw" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <div className="auth-field">
                <label htmlFor="cpw">Repeat Password</label>
                <input id="cpw" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </div>
              <button type="submit" className="auth-submit-btn">Reset &amp; Unlock Account</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
