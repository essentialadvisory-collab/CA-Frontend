import { useEffect, useState } from 'react';
import { adminApi, ApiClientError, profilesApi, requirementsApi } from '../../lib/api';
import AdminLayout from './AdminLayout';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function AdminRequirementsPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [requirements, setRequirements] = useState([]);
  const [approvedPros, setApprovedPros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [matchModal, setMatchModal] = useState(null);
  const [selectedProId, setSelectedProId] = useState('');
  const [matching, setMatching] = useState(false);

  const loadRequirements = async (status) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await adminApi.getRequirements(status);
      setRequirements(res.requirements || []);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to load requirements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequirements(statusFilter);
  }, [statusFilter]);

  useEffect(() => {
    profilesApi
      .getAdminKycRequests('approved')
      .then((res) => setApprovedPros(res.professionals || res.requests || []))
      .catch(() => {});
  }, []);

  const handleManualMatch = async (e) => {
    e.preventDefault();
    if (!matchModal || !selectedProId) return;
    setMatching(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await requirementsApi.adminManualMatch(matchModal.id, selectedProId);
      setSuccessMsg(res.message || 'Professional manually matched.');
      setMatchModal(null);
      setSelectedProId('');
      await loadRequirements(statusFilter);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Manual match failed.');
    } finally {
      setMatching(false);
    }
  };

  return (
    <AdminLayout>
      <div className="rp-page-head">
        <div>
          <h1>Requirements Oversight</h1>
          <p>Monitor all posted client requirements and manually assign approved professionals.</p>
        </div>
      </div>

      <div className="rp-tabs">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`rp-tab-btn ${statusFilter === tab.key ? 'is-active' : ''}`}
            onClick={() => setStatusFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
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
        <div className="rp-skeleton" />
      ) : requirements.length === 0 ? (
        <div className="rp-card-box" style={{ textAlign: 'center', color: '#64748b' }}>
          No requirements found.
        </div>
      ) : (
        <div className="rp-card-box rp-table-wrap" style={{ padding: 0 }}>
          <table className="rp-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Business</th>
                <th>Category</th>
                <th>Urgency</th>
                <th>Status</th>
                <th>Matched</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {requirements.map((req) => (
                <tr key={req.id}>
                  <td>
                    <strong>{req.title}</strong>
                  </td>
                  <td>
                    <div>{req.business_name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{req.business_email}</div>
                  </td>
                  <td>{req.category_name || '—'}</td>
                  <td style={{ textTransform: 'capitalize' }}>{req.urgency}</td>
                  <td>
                    <span className="rp-badge badge-navy">{req.status}</span>
                  </td>
                  <td>
                    <span className="rp-badge badge-gold">{req.matched_count ?? 0}</span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="rp-btn-outline"
                      onClick={() => {
                        setMatchModal(req);
                        setSelectedProId(approvedPros[0]?.user_id || '');
                      }}
                    >
                      Manual Match
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {matchModal && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Manual Match">
          <div className="rp-modal-card" style={{ maxWidth: '460px' }}>
            <h2 style={{ margin: '0 0 8px', fontSize: '1.2rem' }}>Manual Match Professional</h2>
            <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: '#64748b' }}>
              Requirement: <strong>{matchModal.title}</strong>
            </p>
            {approvedPros.length === 0 ? (
              <p style={{ color: '#b91c1c', fontSize: '0.88rem' }}>
                No KYC-approved professionals available yet. Approve a professional in KYC Queue first.
              </p>
            ) : (
              <form onSubmit={handleManualMatch}>
                <div className="rp-form-field">
                  <label htmlFor="manual-pro-select">Select Approved Professional</label>
                  <select
                    id="manual-pro-select"
                    value={selectedProId}
                    onChange={(e) => setSelectedProId(e.target.value)}
                    required
                  >
                    {approvedPros.map((p) => (
                      <option key={p.user_id} value={p.user_id}>
                        {p.full_name} ({p.category_name || 'General'} • {p.city || 'India'})
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ marginTop: '18px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button
                    type="button"
                    className="rp-btn-outline"
                    onClick={() => setMatchModal(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="rp-btn-gold" disabled={matching}>
                    {matching ? 'Matching...' : 'Confirm Match'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
