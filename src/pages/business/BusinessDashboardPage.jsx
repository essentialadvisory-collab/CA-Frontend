import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ApiClientError,
  getSignedDocumentUrl,
  proposalsApi,
  requirementsApi,
} from '../../lib/api';
import BusinessLayout from './BusinessLayout';

function StatusBadge({ status }) {
  if (status === 'completed') return <span className="rp-badge badge-green">Completed</span>;
  if (status === 'in_progress') return <span className="rp-badge badge-gold">In Progress</span>;
  if (status === 'cancelled') return <span className="rp-badge badge-red">Cancelled</span>;
  return <span className="rp-badge badge-navy">Open</span>;
}

export default function BusinessDashboardPage() {
  const [requirements, setRequirements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const loadRequirements = async () => {
    setLoading(true);
    try {
      const res = await requirementsApi.getMyBusinessRequirements();
      setRequirements(res.requirements || []);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to load your requirements.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequirements();
  }, []);

  const openDetail = async (id) => {
    setDetailLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const [res, propRes] = await Promise.all([
        requirementsApi.getRequirementById(id),
        proposalsApi.forRequirement(id).catch(() => ({ proposals: [] })),
      ]);
      setSelectedDetail({ requirement: res.requirement, matches: res.matches || [] });
      setProposals(propRes.proposals || []);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to load requirement details.'
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleRenew = async (id) => {
    setErrorMsg('');
    try {
      const res = await requirementsApi.renewRequirement(id);
      setSuccessMsg(res.message);
      await loadRequirements();
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to renew requirement.');
    }
  };

  const handleAcceptProposal = async (proposalId) => {
    setErrorMsg('');
    try {
      const res = await proposalsApi.accept(proposalId);
      setSuccessMsg(res.message);
      await loadRequirements();
      setSelectedDetail(null);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to accept proposal.');
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (!selectedDetail?.requirement) return;
    setStatusUpdating(true);
    try {
      const res = await requirementsApi.updateRequirementStatus(
        selectedDetail.requirement.id,
        newStatus
      );
      setSelectedDetail((prev) => ({ ...prev, requirement: res.requirement }));
      setRequirements((prev) =>
        prev.map((r) => (r.id === res.requirement.id ? { ...r, status: res.requirement.status } : r))
      );
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to update requirement status.'
      );
    } finally {
      setStatusUpdating(false);
    }
  };

  return (
    <BusinessLayout>
      <div className="rp-page-head">
        <div>
          <h1>My Requirements</h1>
          <p>Track posted requirements, view matched professionals, and manage engagement status.</p>
        </div>
        <Link to="/business/requirements/new" className="rp-btn-gold">
          + Post New Requirement
        </Link>
      </div>

      {errorMsg && (
        <div className="rp-alert rp-alert-error" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="rp-alert rp-alert-success" role="status">
          <span>{successMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="rp-cards-list">
          <div className="rp-skeleton" />
          <div className="rp-skeleton" />
        </div>
      ) : requirements.length === 0 ? (
        <div className="rp-card-box" style={{ textAlign: 'center', padding: '42px 24px' }}>
          <h3 style={{ margin: '0 0 8px' }}>No requirements posted yet</h3>
          <p style={{ margin: '0 0 18px', color: '#64748b' }}>
            Post your first requirement to get matched with verified CAs and legal professionals.
          </p>
          <Link to="/business/requirements/new" className="rp-btn-gold">
            Post a Requirement
          </Link>
        </div>
      ) : (
        <div className="rp-cards-list">
          {requirements.map((req) => (
            <article key={req.id} className="rp-lead-card">
              <div className="rp-lead-top">
                <StatusBadge status={req.status} />
                <span className="rp-badge badge-gold">{req.matched_count ?? 0} Matched</span>
              </div>

              <div>
                <h3>{req.title}</h3>
                <p className="rp-lead-meta">
                  {req.category_name || 'Category'} • {req.city || 'Pan-India'} •{' '}
                  {req.proposals_count ?? 0} Proposal(s)
                </p>
              </div>

              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: '12px',
                  borderTop: '1px solid #f1f5f9',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: '0.8rem', color: '#64748b', textTransform: 'capitalize' }}>
                  Urgency: {req.urgency}
                </span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className="rp-btn-outline"
                    onClick={() => handleRenew(req.id)}
                    title="Extend expiry by 30 days"
                  >
                    +30d
                  </button>
                  <button
                    type="button"
                    className="rp-btn-outline"
                    onClick={() => openDetail(req.id)}
                    disabled={detailLoading}
                  >
                    View Details
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedDetail && (
        <div
          className="rp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Requirement details"
        >
          <div className="rp-modal-card">
            <div className="rp-lead-top" style={{ marginBottom: '12px' }}>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '1.3rem' }}>
                  {selectedDetail.requirement.title}
                </h2>
                <p className="rp-lead-meta">
                  {selectedDetail.requirement.category_name || 'General'} •{' '}
                  {selectedDetail.requirement.city || 'Pan-India'}
                </p>
              </div>
              <button
                type="button"
                className="rp-btn-outline"
                onClick={() => setSelectedDetail(null)}
              >
                Close
              </button>
            </div>

            <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.55 }}>
              {selectedDetail.requirement.description}
            </p>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
                margin: '16px 0',
                padding: '12px',
                background: '#f8fafc',
                borderRadius: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <label htmlFor="req-status-select" style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                  Status:
                </label>
                <select
                  id="req-status-select"
                  value={selectedDetail.requirement.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  disabled={statusUpdating}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                  }}
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {selectedDetail.requirement.document_path && (
                <button
                  type="button"
                  className="rp-btn-outline"
                  onClick={() => getSignedDocumentUrl(selectedDetail.requirement.document_path)}
                >
                  View Attached Document
                </button>
              )}
            </div>

            <h3 style={{ margin: '18px 0 10px', fontSize: '1rem' }}>
              Submitted Proposals / Bids ({proposals.length})
            </h3>
            {proposals.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: '0.88rem' }}>No bids received yet.</p>
            ) : (
              <div className="rp-table-wrap" style={{ marginBottom: '18px' }}>
                <table className="rp-table">
                  <thead>
                    <tr>
                      <th>Professional</th>
                      <th>Quote</th>
                      <th>Days</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proposals.map((pr) => (
                      <tr key={pr.id}>
                        <td>
                          <strong>{pr.professional_name}</strong>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                            ★ {Number(pr.rating_avg || 3).toFixed(1)} • {pr.cover_note}
                          </div>
                        </td>
                        <td>₹{Number(pr.quoted_amount).toLocaleString('en-IN')}</td>
                        <td>{pr.delivery_days || '—'}</td>
                        <td><span className="rp-badge badge-gold">{pr.status}</span></td>
                        <td>
                          {pr.status === 'submitted' && (
                            <button
                              type="button"
                              className="rp-btn-gold"
                              style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                              onClick={() => handleAcceptProposal(pr.id)}
                            >
                              Accept &amp; Assign
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h3 style={{ margin: '18px 0 10px', fontSize: '1rem' }}>
              Matched Professionals ({selectedDetail.matches.length})
            </h3>

            {selectedDetail.matches.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: '0.88rem' }}>
                No professionals matched yet.
              </p>
            ) : (
              <div className="rp-table-wrap">
                <table className="rp-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Qualification</th>
                      <th>Experience</th>
                      <th>City</th>
                      <th>Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedDetail.matches.map((m) => (
                      <tr key={m.match_id}>
                        <td>
                          <strong>{m.full_name}</strong>
                        </td>
                        <td>{m.qualification || '—'}</td>
                        <td>{m.experience_years ?? 0} yrs</td>
                        <td>{m.city || '—'}</td>
                        <td>
                          <span className="rp-badge badge-gold">{m.match_score}%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </BusinessLayout>
  );
}
