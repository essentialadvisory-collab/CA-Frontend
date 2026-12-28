import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const SEEN_KEY = 'rightpro_kyc_rejected_seen';

function alreadySeen(userId, remarks) {
  try {
    return sessionStorage.getItem(`${SEEN_KEY}:${userId}`) === remarks;
  } catch {
    return false;
  }
}

/**
 * Pop-up shown to a service provider whose KYC was rejected, with the admin's remarks word for word.
 * It appears once per browser session until they re-upload (re-upload sets KYC back to pending).
 */
export default function KycRejectedPrompt({ userId, status, remarks }) {
  const text = String(remarks || '').trim();
  const due = Boolean(userId) && status === 'rejected' && text.length > 0;
  const [dismissed, setDismissed] = useState(false);
  const navigate = useNavigate();
  const open = due && !dismissed && !alreadySeen(userId, text);

  const close = () => {
    try {
      sessionStorage.setItem(`${SEEN_KEY}:${userId}`, text);
    } catch {
      /* storage blocked: the pop-up simply closes */
    }
    setDismissed(true);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!open) return null;
  return (
    <div className="bp-drawer-backdrop bp-center" role="presentation" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="bp-dialog kyc-reject-dialog" role="alertdialog" aria-modal="true" aria-labelledby="kyc-reject-title">
        <span className="kyc-reject-icon" aria-hidden="true">!</span>
        <h2 id="kyc-reject-title">Your KYC was not approved</h2>
        <p className="bp-muted">The RightPro verification team left these remarks:</p>
        <blockquote className="kyc-reject-remarks">{text}</blockquote>
        <p className="bp-muted bp-small">Fix this and re-upload your documents. We review re-uploads quickly.</p>
        <div className="bp-dialog-actions">
          <button type="button" className="rp-btn-outline" onClick={close}>
            Later
          </button>
          <button
            type="button"
            className="rp-btn-gold"
            onClick={() => {
              close();
              navigate('/professional/profile#kyc');
            }}
          >
            Fix &amp; re-upload
          </button>
        </div>
      </div>
    </div>
  );
}
