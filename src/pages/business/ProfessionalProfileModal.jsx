import { useEffect, useState } from 'react';
import { proposalsApi } from '../../lib/api';
import { errorText, formatDate, formatINR } from './businessData';
import { Avatar, StatusPill } from './portalUi';

/**
 * A bidding professional's profile, for the business that received the bid. The name and firm
 * stay masked until the professional is hired; contact details, PAN/GSTIN and LinkedIn are
 * never shown. "Chat" hands over to the proposal chat.
 */
export default function ProfessionalProfileModal({ proposalId, onClose, onChat }) {
  const [state, setState] = useState({ loading: true, error: '', data: null });

  useEffect(() => {
    let active = true;
    proposalsApi
      .professionalProfile(proposalId)
      .then((data) => active && setState({ loading: false, error: '', data }))
      .catch((err) => active && setState({ loading: false, error: errorText(err, 'Could not load this profile.'), data: null }));
    return () => {
      active = false;
    };
  }, [proposalId]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const p = state.data?.professional;
  const bid = state.data?.bid;
  const availability = p
    ? [p.availability_type, p.preferred_work_mode, p.willing_to_travel, p.remote_willing ? 'Works with clients in other cities' : '']
        .filter(Boolean)
        .join(' · ')
    : '';
  const rating = p?.rating_count > 0 ? `★ ${Number(p.rating_avg).toFixed(1)} (${p.rating_count})` : 'No ratings yet';

  return (
    <div
      className="bp-drawer-backdrop bp-center"
      role="presentation"
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div className="bp-dialog bp-pro-dialog" role="dialog" aria-modal="true" aria-label="Professional profile">
        <header className="bp-pro-head">
          {p ? <Avatar user={{ full_name: p.name }} photoUrl={p.photo_url} size={64} /> : <span className="bp-avatar" style={{ width: 64, height: 64 }} />}
          <div className="bp-pro-head-text">
            <span className="bp-eyebrow">Service provider</span>
            <h2>{p?.name || (state.loading ? 'Loading…' : 'Profile')}</h2>
            {p && (
              <p>
                {[p.qualification, p.category_name, p.experience_years ? `${p.experience_years} yrs experience` : '', [p.city, p.state].filter(Boolean).join(', ')]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>
          <button type="button" className="bp-close" onClick={onClose} aria-label="Close profile">
            ✕
          </button>
        </header>

        {state.error && <div className="rp-alert rp-alert-error">{state.error}</div>}
        {state.loading && <div className="bp-skeleton-block" />}

        {p && (
          <div className="bp-pro-body">
            <div className="bp-pro-badges">
              {p.kyc_verified && <span className="bp-pill bp-pill-green">✓ KYC verified by RightPro</span>}
              {p.email_verified && <span className="bp-pill bp-pill-blue">✓ Email verified</span>}
              <span className="bp-pill bp-pill-grey">{rating}</span>
              <span className="bp-pill bp-pill-grey">{p.completed_projects} completed on RightPro</span>
              {p.member_since && <span className="bp-pill bp-pill-grey">Member since {formatDate(p.member_since)}</span>}
            </div>

            {!state.data.hired && (
              <p className="bp-muted bp-small bp-pro-privacy">
                Full name, firm and contact details are shared once you hire this professional.
              </p>
            )}
            {state.data.hired && p.firm_name && <p className="bp-pro-firm">Firm: <strong>{p.firm_name}</strong></p>}

            {bid && (
              <section className="bp-pro-section bp-pro-bid">
                <div className="bp-pro-bid-main">
                  <span className="bp-muted bp-small">
                    {bid.requirement_title ? `Quote for “${bid.requirement_title}”` : 'Their quote'}
                  </span>
                  <strong>{formatINR(bid.quoted_amount)}</strong>
                  <span className="bp-muted bp-small">
                    {bid.delivery_days ? `Delivery in ${bid.delivery_days} days` : 'Timeline not given'}
                  </span>
                </div>
                <StatusPill status={bid.status} />
              </section>
            )}

            {p.summary && (
              <section className="bp-pro-section">
                <h3>About</h3>
                <p className="bp-pro-text">{p.summary}</p>
              </section>
            )}
            {p.skills.length > 0 && (
              <section className="bp-pro-section">
                <h3>Services &amp; skills</h3>
                <div className="bp-tags">
                  {p.skills.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
              </section>
            )}
            {(p.experience_overview || p.work_experience.length > 0) && (
              <section className="bp-pro-section">
                <h3>Experience</h3>
                {p.experience_overview && <p className="bp-pro-text">{p.experience_overview}</p>}
                {p.work_experience.length > 0 && (
                  <ul className="bp-pro-list">
                    {p.work_experience.map((w, i) => (
                      <li key={i}>
                        <strong>{w.designation}</strong>, {w.organisation}
                        {w.from_year || w.to_year ? ` (${w.from_year || '—'} – ${w.to_year || '—'})` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
            {(p.certifications || p.achievements) && (
              <section className="bp-pro-section">
                <h3>Certifications &amp; achievements</h3>
                {p.certifications && <p className="bp-pro-text">{p.certifications}</p>}
                {p.achievements && <p className="bp-pro-text">{p.achievements}</p>}
              </section>
            )}
            {availability && (
              <section className="bp-pro-section">
                <h3>Availability</h3>
                <p className="bp-pro-text">{availability}</p>
              </section>
            )}
            {bid?.cover_note && (
              <section className="bp-pro-section">
                <h3>Their proposal</h3>
                <p className="bp-pro-text">{bid.cover_note}</p>
              </section>
            )}
          </div>
        )}

        <div className="bp-dialog-actions">
          <button type="button" className="rp-btn-outline" onClick={onClose}>
            Close
          </button>
          {onChat && p && (
            <button type="button" className="rp-btn-navy" onClick={onChat}>
              Chat with {p.name.split(' ')[0]}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
