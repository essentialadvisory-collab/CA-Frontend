import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, getSignedDocumentUrl, profilesApi } from '../../lib/api';
import AdminLayout from './AdminLayout';

const FILTER_TABS = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' },
];

function KycStatusBadge({ status }) {
  if (status === 'approved') return <span className="rp-badge badge-green">Approved</span>;
  if (status === 'rejected') return <span className="rp-badge badge-red">Rejected</span>;
  return <span className="rp-badge badge-amber">Pending</span>;
}

export default function AdminKycPage() {
  const [filter, setFilter] = useState('pending');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [rejectModal, setRejectModal] = useState(null);
  const [rejectRemarks, setRejectRemarks] = useState('');

  const loadQueue = useCallback(async (statusFilter) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await profilesApi.getAdminKycRequests(statusFilter);
      setRequests(res.requests || res.professionals || []);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to load KYC verification queue.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue(filter);
  }, [filter, loadQueue]);

  const handleApprove = async (userId) => {
    setActionId(userId);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await profilesApi.verifyProfessionalKyc(userId, { status: 'approved' });
      setSuccessMsg('Professional KYC approved.');
      await loadQueue(filter);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Failed to approve KYC.');
    } finally {
      setActionId(null);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectModal) return;
    setActionId(rejectModal.user_id);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await profilesApi.verifyProfessionalKyc(rejectModal.user_id, {
        status: 'rejected',
        remarks: rejectRemarks.trim(),
      });
      setSuccessMsg('Professional KYC rejected with remarks.');
      setRejectModal(null);
      setRejectRemarks('');
      await loadQueue(filter);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Failed to reject KYC.');
    } finally {
      setActionId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="rp-page-head">
        <div>
          <h1>Professional KYC Verification Queue</h1>
          <p>Review submitted credentials and documents before professionals receive client leads.</p>
        </div>
      </div>

      <div className="rp-tabs" role="tablist" aria-label="Filter KYC requests">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`rp-tab-btn ${filter === tab.key ? 'is-active' : ''}`}
            onClick={() => setFilter(tab.key)}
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
      ) : requests.length === 0 ? (
        <div className="rp-card-box" style={{ textAlign: 'center', color: '#64748b' }}>
          No {filter === 'all' ? '' : filter} KYC requests found.
        </div>
      ) : (
        <div className="rp-card-box rp-table-wrap" style={{ padding: 0 }}>
          <table className="rp-table">
            <thead>
              <tr>
                <th>Professional</th>
                <th>Contact</th>
                <th>Category</th>
                <th>Qualification &amp; Exp</th>
                <th>City</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((pro) => (
                <tr key={pro.user_id}>
                  <td>
                    <strong>{pro.full_name}</strong>
                  </td>
                  <td>
                    <div>{pro.email}</div>
                    <div style={{ color: '#64748b', fontSize: '0.8rem' }}>{pro.phone || '—'}</div>
                  </td>
                  <td>{pro.category_name || '—'}</td>
                  <td>
                    <div>{pro.qualification || '—'}</div>
                    <div style={{ color: '#64748b', fontSize: '0.8rem' }}>
                      {pro.experience_years ?? 0} yrs
                    </div>
                  </td>
                  <td>{pro.city || '—'}</td>
                  <td>
                    <KycStatusBadge status={pro.kyc_status} />
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {pro.kyc_document_path && (
                        <button
                          type="button"
                          className="rp-btn-outline"
                          onClick={() => getSignedDocumentUrl(pro.kyc_document_path)}
                        >
                          View KYC Doc
                        </button>
                      )}
                      <button
                        type="button"
                        className="rp-btn-gold"
                        style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                        disabled={actionId === pro.user_id || pro.kyc_status === 'approved'}
                        onClick={() => handleApprove(pro.user_id)}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="rp-btn-outline"
                        style={{
                          padding: '6px 12px',
                          fontSize: '0.8rem',
                          color: '#b91c1c',
                          borderColor: '#fecaca',
                        }}
                        disabled={actionId === pro.user_id}
                        onClick={() => {
                          setRejectModal(pro);
                          setRejectRemarks(pro.kyc_remarks || '');
                        }}
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rejectModal && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Reject KYC">
          <div className="rp-modal-card" style={{ maxWidth: '460px' }}>
            <h2 style={{ margin: '0 0 8px', fontSize: '1.2rem' }}>
              Reject KYC for {rejectModal.full_name}
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: '0.88rem', color: '#64748b' }}>
              Provide clear remarks so the professional knows what to fix and re-upload. They see these remarks
              exactly as written: in a pop-up when they next open RightPro, as a notification and by email.
            </p>
            <form onSubmit={handleRejectSubmit}>
              <div className="rp-form-field">
                <label htmlFor="reject-remarks">Rejection Remarks</label>
                <textarea
                  id="reject-remarks"
                  rows="3"
                  required
                  value={rejectRemarks}
                  onChange={(e) => setRejectRemarks(e.target.value)}
                  placeholder="e.g. Certificate image is blurry; please upload a clear PDF."
                />
              </div>
              <div
                style={{
                  marginTop: '18px',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                }}
              >
                <button
                  type="button"
                  className="rp-btn-outline"
                  onClick={() => setRejectModal(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rp-btn-navy"
                  disabled={actionId === rejectModal.user_id || rejectRemarks.trim().length < 3}
                >
                  Confirm Reject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
