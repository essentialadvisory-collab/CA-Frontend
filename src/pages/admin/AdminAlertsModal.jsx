import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, ApiClientError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { canAccess } from './adminAccess';

/** Everything that needs an admin's attention, opened from the dashboard "Alerts" box. */
export default function AdminAlertsModal({ stats, onClose }) {
  const { user } = useAuth();
  const canReq = canAccess(user, 'requirements');
  const canDisputes = canAccess(user, 'disputes');
  const canPhotos = canAccess(user, 'kyc');
  const [followUps, setFollowUps] = useState(null);
  const [photos, setPhotos] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (canReq) adminApi.getEscalations().then((r) => active && setFollowUps(r.count ?? 0)).catch(() => active && setFollowUps(0));
    if (canPhotos) adminApi.getProfilePhotos('pending').then((r) => active && setPhotos(r.photos || [])).catch(() => active && setPhotos([]));
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKey);
    };
  }, [canReq, canPhotos, onClose]);

  const moderate = async (p, status) => {
    let remarks = '';
    if (status === 'rejected') {
      remarks = window.prompt('Reason shown to the user (e.g. "Visiting card, not a photo")', 'Please upload a clear photo of yourself.') || '';
      if (!remarks.trim()) return;
    }
    setBusy(p.id);
    setError('');
    try {
      await adminApi.moderateProfilePhoto(p.id, { status, remarks: remarks.trim() });
      setPhotos((list) => list.filter((x) => x.id !== p.id));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not update this photo.');
    } finally {
      setBusy('');
    }
  };

  const rows = [
    canReq && {
      key: 'follow',
      title: 'Business follow-ups',
      hint: 'Drafts not posted, no bids, or bids with no response',
      count: followUps,
      to: '/admin/follow-ups',
      action: 'Call list',
    },
    canDisputes && {
      key: 'disputes',
      title: 'Open disputes',
      hint: 'Waiting for a reply or decision',
      count: stats?.open_disputes ?? 0,
      to: '/admin/disputes',
      action: 'Open disputes',
    },
    canAccess(user, 'support') && {
      key: 'support',
      title: 'Support tickets needing a reply',
      hint: 'Unread messages from users',
      count: stats?.unread_support_tickets ?? 0,
      to: '/admin/support',
      action: 'Open tickets',
    },
    canAccess(user, 'kyc') && {
      key: 'kyc',
      title: 'KYC waiting for review',
      hint: 'Professionals who uploaded documents',
      count: stats?.pending_kyc ?? 0,
      to: '/admin/kyc',
      action: 'Review KYC',
    },
  ].filter(Boolean);

  return (
    <div className="rp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Alerts" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="rp-modal-card adm-alerts-card">
        <div className="adm-alerts-head">
          <h2>Alerts</h2>
          <button type="button" className="rp-btn-outline" onClick={onClose} aria-label="Close alerts">
            Close
          </button>
        </div>
        <ul className="adm-alert-list">
          {rows.map((r) => (
            <li key={r.key}>
              <span className={`adm-alert-count ${r.count ? 'is-hot' : ''}`}>{r.count ?? '…'}</span>
              <span className="adm-alert-text">
                <strong>{r.title}</strong>
                <small>{r.hint}</small>
              </span>
              <Link to={r.to} className="rp-btn-navy" onClick={onClose}>
                {r.action}
              </Link>
            </li>
          ))}
        </ul>

        {canPhotos && (
          <section className="adm-photo-review">
            <h3>Profile photos to review {photos ? `(${photos.length})` : ''}</h3>
            {error && (
              <div className="rp-alert rp-alert-error" role="alert">
                <span>{error}</span>
              </div>
            )}
            {photos === null ? (
              <div className="rp-skeleton" />
            ) : photos.length === 0 ? (
              <p className="adm-fu-sub">No photos waiting for review.</p>
            ) : (
              <ul className="adm-photo-grid">
                {photos.map((p) => (
                  <li key={p.id}>
                    {p.photo_url ? <img src={p.photo_url} alt={`Profile photo of ${p.full_name}`} /> : <span className="adm-photo-missing">No preview</span>}
                    <strong>{p.full_name}</strong>
                    <small>{p.role}</small>
                    <span className="adm-row-actions">
                      <button type="button" className="rp-btn-navy" disabled={busy === p.id} onClick={() => moderate(p, 'approved')}>
                        Approve
                      </button>
                      <button type="button" className="rp-btn-outline adm-danger" disabled={busy === p.id} onClick={() => moderate(p, 'rejected')}>
                        Reject
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
