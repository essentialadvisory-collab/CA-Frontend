import { useEffect, useRef, useState } from 'react';
import { ApiClientError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import './TwoFactorStep.css';

/**
 * Second sign-in step for accounts with two-step sign-in: the user types the 6-digit code
 * that was emailed to them. onDone(data) runs after the session is created.
 */
export default function TwoFactorStep({ challenge, emailHint, demoCode, onDone, onCancel, tone = 'light' }) {
  const { verifyTwoFactor } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const data = await verifyTwoFactor({ challenge, code });
      onDone(data);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Unable to reach the server. Please try again.';
      setError(msg);
      if (err instanceof ApiClientError && err.details?.code === 'challenge_expired') setExpired(true);
      setCode('');
      inputRef.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={`tfa tfa--${tone}`} onSubmit={submit} noValidate>
      <div className="tfa-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22">
          <rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M3.5 6.5 12 13l8.5-6.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      </div>
      <h2 className="tfa-title">Check your email</h2>
      <p className="tfa-text">
        We sent a 6-digit sign-in code to <strong>{emailHint || 'your email'}</strong>. It expires in 10 minutes.
      </p>
      {demoCode && <p className="tfa-demo">Dev code: {demoCode}</p>}
      {error && (
        <div className="tfa-error" role="alert">
          {error}
        </div>
      )}
      {!expired && (
        <>
          <label htmlFor="tfa-code" className="tfa-label">
            Sign-in code
          </label>
          <input
            ref={inputRef}
            id="tfa-code"
            className="tfa-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
          />
          <button type="submit" className="tfa-submit" disabled={busy || code.length !== 6}>
            {busy ? 'Checking…' : 'Verify & sign in'}
          </button>
        </>
      )}
      <button type="button" className="tfa-back" onClick={onCancel}>
        {expired ? 'Sign in again' : 'Back to sign in'}
      </button>
      {!expired && <p className="tfa-hint">Didn't get it? Check spam, or go back and sign in again for a new code.</p>}
    </form>
  );
}
