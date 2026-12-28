import { useState } from 'react';
import { ApiClientError, authApi } from '../lib/api';
import './AccountLockedNotice.css';

/**
 * Shown after the API answers 423 (3 wrong passwords). The account stays locked until
 * the password is reset, so the only way forward is a reset link sent to the email.
 * Remount with a new `key` when the email changes to reset its state.
 */
export default function AccountLockedNotice({ email, message, tone = 'light' }) {
  const [state, setState] = useState('idle'); // idle | sending | sent | error
  const [note, setNote] = useState('');

  const sendLink = async () => {
    setState('sending');
    setNote('');
    try {
      const res = await authApi.forgotPassword(email.trim());
      setState('sent');
      if (res.demoResetUrl) setNote(`Dev link: ${res.demoResetUrl}`);
    } catch (err) {
      setState('error');
      setNote(err instanceof ApiClientError ? err.message : 'Could not send the link. Please try again.');
    }
  };

  return (
    <div className={`acct-locked acct-locked--${tone}`} role="alert">
      <div className="acct-locked-title">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <rect x="4.5" y="10.5" width="15" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        Account locked
      </div>
      <p className="acct-locked-text">{message}</p>
      {state === 'sent' ? (
        <p className="acct-locked-sent">
          A reset link is on its way to <strong>{email}</strong>. Open it and set a new password to unlock your account.
          If you get more than one email, use the newest link.
        </p>
      ) : (
        <button type="button" className="acct-locked-btn" onClick={sendLink} disabled={state === 'sending' || !email}>
          {state === 'sending' ? 'Sending…' : 'Email me a reset link'}
        </button>
      )}
      {note && <p className={state === 'error' ? 'acct-locked-error' : 'acct-locked-dev'}>{note}</p>}
    </div>
  );
}
