import { useCallback, useEffect, useState } from 'react';
import { adminApi, ApiClientError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import AdminLayout from './AdminLayout';

const ROLE_TABS = [
  { key: 'all', label: 'All' },
  { key: 'business', label: 'Business' },
  { key: 'professional', label: 'Professional' },
  { key: 'admin', label: 'Admin' },
];

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [deleting, setDeleting] = useState(null); // user being deleted
  const [confirmEmail, setConfirmEmail] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const loadUsers = useCallback(async (role, q) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await adminApi.getUsers({ role, search: q.trim() || undefined });
      setUsers(res.users || []);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers(roleFilter, search);
    }, 250);
    return () => clearTimeout(timer);
  }, [roleFilter, search, loadUsers]);

  const toggleStatus = async (targetUser) => {
    setUpdatingId(targetUser.id);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await adminApi.updateUserStatus(targetUser.id, !targetUser.is_active);
      setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? res.user : u)));
      setSuccessMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Failed to update user status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmDelete = async (e) => {
    e.preventDefault();
    if (!deleting) return;
    setUpdatingId(deleting.id);
    setDeleteError('');
    try {
      const res = await adminApi.deleteUser(deleting.id, confirmEmail.trim());
      setUsers((prev) => prev.filter((u) => u.id !== deleting.id));
      setSuccessMsg(res.message);
      setErrorMsg('');
      setDeleting(null);
    } catch (err) {
      setDeleteError(err instanceof ApiClientError ? err.message : 'Could not delete this account.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="rp-page-head">
        <div>
          <h1>User Management</h1>
          <p>Search registered accounts, suspend access, or delete an account so the person can sign up again.</p>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          style={{
            padding: '9px 14px',
            borderRadius: '10px',
            border: '1px solid #cbd5e1',
            minWidth: '260px',
          }}
        />
      </div>

      <div className="rp-tabs">
        {ROLE_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`rp-tab-btn ${roleFilter === tab.key ? 'is-active' : ''}`}
            onClick={() => setRoleFilter(tab.key)}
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
      ) : users.length === 0 ? (
        <div className="rp-card-box" style={{ textAlign: 'center', color: '#64748b' }}>
          No users match the current filters.
        </div>
      ) : (
        <div className="rp-card-box rp-table-wrap" style={{ padding: 0 }}>
          <table className="rp-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.full_name}</strong>
                    </td>
                    <td>{u.email}</td>
                    <td>{u.phone || '—'}</td>
                    <td>
                      <span
                        className={`rp-badge ${
                          u.role === 'admin'
                            ? 'badge-amber'
                            : u.role === 'professional'
                            ? 'badge-gold'
                            : 'badge-navy'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td>
                      <span className={`rp-badge ${u.is_active ? 'badge-green' : 'badge-red'}`}>
                        {u.is_active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td>{new Date(u.created_at).toLocaleDateString('en-IN')}</td>
                    <td>
                      <button
                        type="button"
                        className="rp-btn-outline"
                        disabled={isSelf || updatingId === u.id}
                        onClick={() => toggleStatus(u)}
                        title={isSelf ? 'You cannot suspend your own account' : ''}
                      >
                        {isSelf ? 'Current Admin' : u.is_active ? 'Suspend' : 'Activate'}
                      </button>
                      {!isSelf && u.role !== 'admin' && (
                        <button
                          type="button"
                          className="rp-btn-outline adm-danger"
                          style={{ marginLeft: 6 }}
                          disabled={updatingId === u.id}
                          onClick={() => {
                            setDeleteError('');
                            setConfirmEmail('');
                            setDeleting(u);
                          }}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {deleting && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Delete account">
          <form className="rp-modal-card adm-form" style={{ maxWidth: 480 }} onSubmit={confirmDelete}>
            <h2 style={{ marginTop: 0 }}>Delete {deleting.full_name}&apos;s account?</h2>
            <p>
              This permanently removes their login and personal details. They can sign up again with the same email and mobile
              number. If they have past projects or payments, those stay on record for the other party without their personal
              details.
            </p>
            {deleteError && (
              <div className="rp-alert rp-alert-error" role="alert">
                <span>{deleteError}</span>
              </div>
            )}
            <label>
              Type <strong>{deleting.email}</strong> to confirm
              <input value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} autoComplete="off" aria-label="Confirm email" />
            </label>
            <div className="adm-modal-actions">
              <button type="button" className="rp-btn-outline" onClick={() => setDeleting(null)}>
                Cancel
              </button>
              <button
                type="submit"
                className="rp-btn-navy adm-danger-solid"
                disabled={updatingId === deleting.id || confirmEmail.trim().toLowerCase() !== String(deleting.email).toLowerCase()}
              >
                {updatingId === deleting.id ? 'Deleting…' : 'Delete permanently'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
