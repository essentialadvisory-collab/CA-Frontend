import { useEffect, useRef } from 'react';

/**
 * Post-login pop-up for accounts registered with email: "Verify your email". One click sends
 * an activation link to the user's inbox. `verify` comes from useEmailVerification().
 */
export default function VerifyEmailDialog({ open, onClose, verify }) {
  const mainBtn = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;
    mainBtn.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;
  const { email, state, message, demoUrl, send } = verify;
  const sent = state === 'sent';

  return (
    <div className="bp-drawer-backdrop bp-center" role="presentation" onClick={onClose}>
      <div
        className="bp-dialog gst-dialog ve-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ve-title"
        aria-describedby="ve-text"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="bp-close gst-dialog-close" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <span className={`ve-icon ${sent ? 'is-sent' : ''}`} aria-hidden="true">
          {sent ? '✓' : '✉'}
        </span>
        <h2 id="ve-title">{sent ? 'Check your inbox' : 'Verify your email'}</h2>
        {sent ? (
          <p id="ve-text" role="status">
            {message} Click the link in the email to activate your account. It expires in 24 hours.
            {demoUrl && (
              <>
                {' '}
                <a href={demoUrl}>Open verification link</a>
              </>
            )}
          </p>
        ) : (
          <p id="ve-text">
            We'll send a verification link to <strong>{email}</strong>. Verifying activates email alerts for proposals
            and messages, and adds +5 to your trust score.
          </p>
        )}
        {state === 'error' && (
          <p className="ve-error" role="alert">
            {message}
          </p>
        )}
        <div className="bp-dialog-actions gst-dialog-actions">
          {sent ? (
            <>
              <button type="button" className="rp-btn-outline" onClick={send}>
                Resend link
              </button>
              <button ref={mainBtn} type="button" className="rp-btn-gold" onClick={onClose}>
                Done
              </button>
            </>
          ) : (
            <>
              <button type="button" className="rp-btn-outline" onClick={onClose}>
                Later
              </button>
              <button ref={mainBtn} type="button" className="rp-btn-gold" onClick={send} disabled={state === 'sending'}>
                {state === 'sending' ? 'Sending…' : 'Send verification link'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
