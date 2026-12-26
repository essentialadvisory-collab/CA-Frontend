import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { GST_LINKS } from './gstPrompt';

/**
 * "Do you want to update your GST No. or exempt it for now?" — shown after a
 * profile is saved while the account has no GSTIN and no exemption.
 * onClose(choice) gets 'update' or 'exempt' when an option was picked, nothing when dismissed.
 */
export default function GstPromptDialog({ open, onClose }) {
  const navigate = useNavigate();
  const firstBtn = useRef(null);

  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  // Focus the main action when the pop-up opens; Escape dismisses it.
  useEffect(() => {
    if (!open) return undefined;
    firstBtn.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const go = (choice) => {
    onClose(choice);
    navigate(GST_LINKS[choice]);
  };

  return (
    <div className="bp-drawer-backdrop bp-center" role="presentation" onClick={() => onClose()}>
      <div
        className="bp-dialog gst-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gst-dialog-title"
        aria-describedby="gst-dialog-text"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="bp-close gst-dialog-close" onClick={() => onClose()} aria-label="Close">
          ✕
        </button>
        <h2 id="gst-dialog-title">Your profile is saved</h2>
        <p id="gst-dialog-text">
          Do you want to update your <strong>GST No.</strong> or wish to <strong>exempt it</strong> for now?
        </p>
        <div className="bp-dialog-actions gst-dialog-actions">
          <button type="button" className="rp-btn-outline" onClick={() => go('exempt')}>
            Exempt from GSTIN as of now
          </button>
          <button ref={firstBtn} type="button" className="rp-btn-gold" onClick={() => go('update')}>
            Update
          </button>
        </div>
      </div>
    </div>
  );
}
