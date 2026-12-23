import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ApiClientError,
  getSignedDocumentUrl,
  proposalsApi,
  requirementsApi,
} from '../../lib/api';
import ProfessionalLayout from './ProfessionalLayout';

function UrgencyBadge({ urgency }) {
  if (urgency === 'critical') return <span className="rp-badge badge-red">Immediate</span>;
  if (urgency === 'urgent') return <span className="rp-badge badge-amber">Urgent</span>;
  return <span className="rp-badge badge-navy">Normal</span>;
}

function formatBudget(min, max) {
  if (min == null && max == null) return 'Budget not specified';
  if (min != null && max != null) return `₹${Number(min).toLocaleString('en-IN')} – ₹${Number(max).toLocaleString('en-IN')}`;
  if (min != null) return `From ₹${Number(min).toLocaleString('en-IN')}`;
  return `Up to ₹${Number(max).toLocaleString('en-IN')}`;
}

export default function MatchedLeadsPage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [bidTarget, setBidTarget] = useState(null);
  const [bidForm, setBidForm] = useState({ quoted_amount: '', delivery_days: '7', cover_note: '' });
  const [bidding, setBidding] = useState(false);

  const loadMatches = async () => {
    setLoading(true);
    try {
      const res = await requirementsApi.getMatchedRequirementsForProfessional();
      setMatches(res.matches || []);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to load matched requirements.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, []);

  const submitBid = async (e) => {
    e.preventDefault();
    if (!bidTarget) return;
    setBidding(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await proposalsApi.create({
        requirement_id: bidTarget.id,
        quoted_amount: Number(bidForm.quoted_amount),
        delivery_days: Number(bidForm.delivery_days) || 7,
        cover_note: bidForm.cover_note.trim(),
      });
      setSuccessMsg(`Proposal submitted on "${bidTarget.title}"!`);
      setBidTarget(null);
      setBidForm({ quoted_amount: '', delivery_days: '7', cover_note: '' });
      await loadMatches();
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Failed to submit proposal.');
    } finally {
      setBidding(false);
    }
  };

  return (
    <ProfessionalLayout>
      <div className="rp-page-head">
        <div>
          <h1>Matched Client Requirements</h1>
          <p>Bid on active B2B opportunities tailored to your skills, location, and experience.</p>
        </div>
        <Link to="/professional/profile" className="rp-btn-outline">
          Update Profile
        </Link>
      </div>

      {errorMsg && <div className="rp-alert rp-alert-error"><span>{errorMsg}</span></div>}
      {successMsg && <div className="rp-alert rp-alert-success"><span>{successMsg}</span></div>}

      {loading ? (
        <div className="rp-cards-list">
          <div className="rp-skeleton" />
          <div className="rp-skeleton" />
        </div>
      ) : matches.length === 0 ? (
        <div className="rp-card-box" style={{ textAlign: 'center', color: '#64748b' }}>
          No active matched requirements right now. Complete your profile to improve visibility.
        </div>
      ) : (
        <div className="rp-cards-list">
          {matches.map((req) => (
            <article key={req.id} className="rp-lead-card">
              <div className="rp-lead-top">
                <span className="rp-badge badge-gold">{req.match_score}% Match</span>
                <UrgencyBadge urgency={req.urgency} />
              </div>

              <div>
                <h3>{req.title}</h3>
                <p className="rp-lead-meta">
                  {req.category_name || 'General'} • {req.city || 'Pan-India'} • Client:{' '}
                  <strong>{req.business_name}</strong> (★ {Number(req.business_rating || 3).toFixed(1)})
                </p>
              </div>

              <p style={{ margin: 0, fontSize: '0.88rem', color: '#334155', lineHeight: 1.5 }}>
                {req.description}
              </p>

              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: '12px',
                  borderTop: '1px solid #f1f5f9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <strong style={{ fontSize: '0.86rem', color: '#0f1e36' }}>
                  {formatBudget(req.budget_min, req.budget_max)}
                </strong>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {req.document_path && (
                    <button
                      type="button"
                      className="rp-btn-outline"
                      onClick={() => getSignedDocumentUrl(req.document_path)}
                    >
                      Doc
                    </button>
                  )}
                  <button
                    type="button"
                    className="rp-btn-gold"
                    style={{ padding: '7px 14px', fontSize: '0.82rem' }}
                    onClick={() => setBidTarget(req)}
                  >
                    {req.my_bid_status ? `Bid (${req.my_bid_status})` : 'Place Bid'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {bidTarget && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="rp-modal-card" style={{ maxWidth: '480px' }}>
            <h2 style={{ margin: '0 0 6px' }}>Submit Proposal / Bid</h2>
            <p style={{ margin: '0 0 14px', color: '#64748b', fontSize: '0.86rem' }}>
              {bidTarget.title}
            </p>
            <form onSubmit={submitBid} className="rp-form-field" style={{ gap: '12px' }}>
              <input
                type="number"
                required
                min="1"
                placeholder="Quoted Fee (₹)"
                value={bidForm.quoted_amount}
                onChange={(e) => setBidForm((p) => ({ ...p, quoted_amount: e.target.value }))}
              />
              <input
                type="number"
                min="1"
                placeholder="Delivery Time (days)"
                value={bidForm.delivery_days}
                onChange={(e) => setBidForm((p) => ({ ...p, delivery_days: e.target.value }))}
              />
              <textarea
                rows="4"
                required
                minLength={10}
                placeholder="Explain your approach, experience, and deliverables..."
                value={bidForm.cover_note}
                onChange={(e) => setBidForm((p) => ({ ...p, cover_note: e.target.value }))}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="rp-btn-outline" onClick={() => setBidTarget(null)}>Cancel</button>
                <button type="submit" className="rp-btn-gold" disabled={bidding}>
                  {bidding ? 'Submitting...' : 'Submit Proposal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ProfessionalLayout>
  );
}
