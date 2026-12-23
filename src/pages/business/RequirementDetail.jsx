import { useEffect, useState } from 'react';
import { getSignedDocumentUrl, proposalsApi, requirementsApi } from '../../lib/api';
import { daysLeft, effectiveStatus, errorText, formatBudget, formatDate, formatINR } from './businessData';
import { StatusPill } from './portalUi';

/** Slide-over panel with a requirement's details, bids and matched professionals. */
export default function RequirementDetail({ requirementId, onClose, onChanged }) {
  const [detail, setDetail] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      requirementsApi.getRequirementById(requirementId),
      proposalsApi.forRequirement(requirementId).catch(() => ({ proposals: [] })),
    ])
      .then(([res, prop]) => {
        if (!active) return;
        setDetail({ requirement: res.requirement, matches: res.matches || [] });
        setProposals(prop.proposals || []);
      })
      .catch((err) => {
        if (active) setError(errorText(err, 'Unable to load this requirement.'));
      });
    return () => {
      active = false;
    };
  }, [requirementId]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const req = detail?.requirement;

  const changeStatus = async (status) => {
    setBusy('status');
    setError('');
    try {
      const res = await requirementsApi.updateRequirementStatus(req.id, status);
      setDetail((d) => ({ ...d, requirement: { ...d.requirement, ...res.requirement } }));
      onChanged?.();
    } catch (err) {
      setError(errorText(err, 'Unable to update the status.'));
    } finally {
      setBusy('');
    }
  };

  const renew = async () => {
    setBusy('renew');
    setError('');
    try {
      const res = await requirementsApi.renewRequirement(req.id);
      setNotice(res.message || 'Requirement renewed for 30 days.');
      if (res.requirement) setDetail((d) => ({ ...d, requirement: { ...d.requirement, ...res.requirement } }));
      onChanged?.();
    } catch (err) {
      setError(errorText(err, 'Unable to renew this requirement.'));
    } finally {
      setBusy('');
    }
  };

  const accept = async (proposalId) => {
    setBusy(proposalId);
    setError('');
    try {
      const res = await proposalsApi.accept(proposalId);
      setNotice(res.message || 'Professional hired.');
      // The backend hires this professional and declines the other bids.
      setProposals((list) => list.map((p) => ({ ...p, status: p.id === proposalId ? 'accepted' : 'rejected' })));
      setDetail((d) => ({ ...d, requirement: { ...d.requirement, status: 'in_progress' } }));
      onChanged?.();
    } catch (err) {
      setError(errorText(err, 'Unable to accept this proposal.'));
    } finally {
      setBusy('');
    }
  };

  const status = req ? effectiveStatus(req) : '';
  const left = req ? daysLeft(req.expires_at) : null;

  return (
    <div className="bp-drawer-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="bp-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Requirement details"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bp-drawer-head">
          <div>
            {req && <StatusPill status={status} />}
            <h2>{req?.title || 'Loading…'}</h2>
            {req && (
              <p>
                {req.category_name || 'General'} · {req.city || 'Pan-India'} · Posted {formatDate(req.created_at)}
              </p>
            )}
          </div>
          <button type="button" className="bp-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {error && <div className="rp-alert rp-alert-error">{error}</div>}
        {notice && <div className="rp-alert rp-alert-success">{notice}</div>}

        {!detail && !error && <div className="bp-skeleton-block" />}

        {req && (
          <div className="bp-drawer-body">
            <div className="bp-facts">
              <div>
                <span>Budget</span>
                <strong>{formatBudget(req)}</strong>
              </div>
              <div>
                <span>Engagement</span>
                <strong>{req.project_type || 'One-time Project'}</strong>
              </div>
              <div>
                <span>Urgency</span>
                <strong className="bp-cap">{req.urgency || 'normal'}</strong>
              </div>
              <div>
                <span>Work mode</span>
                <strong>{req.work_mode || 'Online'}</strong>
              </div>
              <div>
                <span>Expires</span>
                <strong>
                  {req.expires_at ? (left > 0 ? `in ${left} day${left === 1 ? '' : 's'}` : 'Expired') : '—'}
                </strong>
              </div>
            </div>

            <h3 className="bp-section-title">Description</h3>
            <p className="bp-pre">{req.description}</p>

            {Array.isArray(req.suggested_skills) && req.suggested_skills.length > 0 && (
              <div className="bp-tags">
                {req.suggested_skills.map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </div>
            )}

            <div className="bp-drawer-actions">
              <label>
                Status
                <select value={req.status} onChange={(e) => changeStatus(e.target.value)} disabled={busy === 'status'}>
                  <option value="open">Open</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </label>
              {(status === 'expired' || (left !== null && left <= 7)) && (
                <button type="button" className="rp-btn-gold" onClick={renew} disabled={busy === 'renew'}>
                  {busy === 'renew' ? 'Renewing…' : 'Renew for 30 days'}
                </button>
              )}
              {req.document_path && (
                <button type="button" className="rp-btn-outline" onClick={() => getSignedDocumentUrl(req.document_path)}>
                  View attached document
                </button>
              )}
            </div>

            <h3 className="bp-section-title">
              Proposals <span className="bp-count">{proposals.length}</span>
            </h3>
            {proposals.length === 0 ? (
              <p className="bp-muted">No bids yet. Matched professionals have been notified.</p>
            ) : (
              <div className="bp-bid-list">
                {proposals.map((p) => (
                  <div key={p.id} className="bp-bid">
                    <div className="bp-bid-main">
                      <strong>{p.professional_name}</strong>
                      <span className="bp-muted">
                        ★ {Number(p.rating_avg || 3).toFixed(1)} · {p.experience_years ?? 0} yrs ·{' '}
                        {p.qualification || 'Professional'}
                        {p.city ? ` · ${p.city}` : ''}
                      </span>
                      {p.cover_note && <p>{p.cover_note}</p>}
                    </div>
                    <div className="bp-bid-side">
                      <strong>{formatINR(p.quoted_amount)}</strong>
                      <span className="bp-muted">{p.delivery_days ? `${p.delivery_days} days` : '—'}</span>
                      <StatusPill status={p.status} />
                      {['submitted', 'shortlisted'].includes(p.status) && req.status === 'open' && (
                        <button
                          type="button"
                          className="rp-btn-gold bp-btn-sm"
                          onClick={() => accept(p.id)}
                          disabled={busy === p.id}
                        >
                          {busy === p.id ? 'Hiring…' : 'Accept & hire'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <h3 className="bp-section-title">
              Matched professionals <span className="bp-count">{detail.matches.length}</span>
            </h3>
            {detail.matches.length === 0 ? (
              <p className="bp-muted">No professionals matched yet.</p>
            ) : (
              <div className="rp-table-wrap">
                <table className="rp-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Qualification</th>
                      <th>Experience</th>
                      <th>City</th>
                      <th>Match</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.matches.map((m) => (
                      <tr key={m.match_id}>
                        <td>
                          <strong>{m.full_name}</strong>
                        </td>
                        <td>{m.qualification || '—'}</td>
                        <td>{m.experience_years ?? 0} yrs</td>
                        <td>{m.city || '—'}</td>
                        <td>
                          <span className="bp-pill bp-pill-gold">{m.match_score}%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
