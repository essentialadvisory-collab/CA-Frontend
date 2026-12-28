import { useEffect, useState } from 'react';
import { adminApi, ApiClientError } from '../../lib/api';
import AdminLayout from './AdminLayout';

function errText(err, fallback) {
  const d = err?.details;
  const first = d && typeof d === 'object' ? Object.values(d).find((v) => Array.isArray(v) && v.length) : null;
  return first ? first[0] : err instanceof ApiClientError ? err.message : fallback;
}

function PermissionChecks({ labels, value, onChange }) {
  return (
    <div className="adm-perm-grid">
      {Object.entries(labels).map(([key, label]) => (
        <label key={key} className="adm-check">
          <input
            type="checkbox"
            checked={value.includes(key)}
            onChange={(e) => onChange(e.target.checked ? [...value, key] : value.filter((k) => k !== key))}
          />
          {label}
        </label>
      ))}
    </div>
  );
}

export default function AdminTeamPage() {
  const [team, setTeam] = useState([]);
  const [labels, setLabels] = useState({});
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [invite, setInvite] = useState(null); // { full_name, email, permissions }
  const [edit, setEdit] = useState(null); // { id, full_name, permissions }
  const [busy, setBusy] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let active = true;
    adminApi
      .getTeam()
      .then((res) => {
        if (!active) return;
        setTeam(res.team || []);
        setLabels(res.permissions || {});
      })
      .catch((err) => active && setErrorMsg(errText(err, 'Unable to load the admin team.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const flash = (msg) => {
    setErrorMsg('');
    setSuccessMsg(msg);
  };

  const sendInvite = async (e) => {
    e.preventDefault();
    setBusy('invite');
    setFormError('');
    try {
      const res = await adminApi.inviteTeamMember({ full_name: invite.full_name.trim(), email: invite.email.trim(), permissions: invite.permissions });
      setTeam((t) => [...t, { ...res.member, is_super_admin: false }]);
      setInvite(null);
      flash(`${res.member.full_name} added. ${res.emailed ? 'They have been emailed a link to set their password.' : 'The invite email could not be sent; ask them to use "Forgot password" on the admin sign-in page.'}`);
    } catch (err) {
      setFormError(errText(err, 'Could not add this member.'));
    } finally {
      setBusy('');
    }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setBusy('edit');
    setFormError('');
    try {
      const res = await adminApi.updateTeamMember(edit.id, { permissions: edit.permissions });
      setTeam((t) => t.map((m) => (m.id === edit.id ? { ...m, ...res.member } : m)));
      setEdit(null);
      flash('Access updated. It applies straight away.');
    } catch (err) {
      setFormError(errText(err, 'Could not update access.'));
    } finally {
      setBusy('');
    }
  };

  const toggleActive = async (m) => {
    setBusy(m.id);
    try {
      const res = await adminApi.updateTeamMember(m.id, { is_active: !m.is_active });
      setTeam((t) => t.map((x) => (x.id === m.id ? { ...x, ...res.member } : x)));
      flash(`${m.full_name} ${m.is_active ? 'deactivated and signed out' : 'reactivated'}.`);
    } catch (err) {
      setErrorMsg(errText(err, 'Could not change this member.'));
    } finally {
      setBusy('');
    }
  };

  const remove = async (m) => {
    if (!window.confirm(`Remove ${m.full_name} (${m.email}) from the admin team? Their admin login stops working at once.`)) return;
    setBusy(m.id);
    try {
      await adminApi.removeTeamMember(m.id);
      setTeam((t) => t.filter((x) => x.id !== m.id));
      flash(`${m.full_name} removed from the admin team.`);
    } catch (err) {
      setErrorMsg(errText(err, 'Could not remove this member.'));
    } finally {
      setBusy('');
    }
  };

  return (
    <AdminLayout>
      <div className="rp-page-head">
        <div>
          <h1>Team &amp; Roles</h1>
          <p>Give staff their own admin login with access only to the areas they handle. Only the super admin can manage the team.</p>
        </div>
        <button
          type="button"
          className="rp-btn-gold"
          onClick={() => {
            setFormError('');
            setInvite({ full_name: '', email: '', permissions: [] });
          }}
        >
          + Add staff member
        </button>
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
      ) : (
        <div className="rp-card-box rp-table-wrap" style={{ padding: 0 }}>
          <table className="rp-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Role</th>
                <th>Access</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {team.map((m) => (
                <tr key={m.id}>
                  <td>
                    <strong>{m.full_name}</strong>
                    {m.is_you && <span className="adm-fu-sub"> (you)</span>}
                    <div className="adm-fu-sub">{m.email}</div>
                  </td>
                  <td>
                    <span className={`rp-badge ${m.is_super_admin ? 'badge-gold' : 'badge-navy'}`}>{m.is_super_admin ? 'Super admin' : 'Staff'}</span>
                  </td>
                  <td>
                    {m.is_super_admin ? (
                      'Everything'
                    ) : (
                      <div className="adm-perm-tags">
                        {(m.admin_permissions || []).map((k) => (
                          <span key={k}>{labels[k] || k}</span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td>
                    {m.invite_pending ? (
                      <span className="rp-badge badge-amber">Invite sent</span>
                    ) : (
                      <span className={`rp-badge ${m.is_active ? 'badge-green' : 'badge-amber'}`}>{m.is_active ? 'Active' : 'Deactivated'}</span>
                    )}
                  </td>
                  <td>
                      <div className="adm-row-actions">
                    {!m.is_super_admin && (
                      <>
                        <button
                          type="button"
                          className="rp-btn-outline"
                          onClick={() => {
                            setFormError('');
                            setEdit({ id: m.id, full_name: m.full_name, permissions: m.admin_permissions || [] });
                          }}
                        >
                          Edit access
                        </button>
                        <button type="button" className="rp-btn-outline" disabled={busy === m.id} onClick={() => toggleActive(m)}>
                          {m.is_active ? 'Deactivate' : 'Reactivate'}
                        </button>
                        <button type="button" className="rp-btn-outline adm-danger" disabled={busy === m.id} onClick={() => remove(m)}>
                          Remove
                        </button>
                      </>
                    )}
                    </div>
                    </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {invite && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Add staff member">
          <form className="rp-modal-card adm-form" style={{ maxWidth: 560 }} onSubmit={sendInvite}>
            <h2>Add staff member</h2>
            {formError && (
              <div className="rp-alert rp-alert-error" role="alert">
                <span>{formError}</span>
              </div>
            )}
            <div className="adm-form-grid">
              <label>
                Full name
                <input value={invite.full_name} onChange={(e) => setInvite({ ...invite, full_name: e.target.value })} required maxLength={120} />
              </label>
              <label>
                Work email
                <input type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} required maxLength={255} />
              </label>
            </div>
            <p className="adm-perm-title">Can access</p>
            <PermissionChecks labels={labels} value={invite.permissions} onChange={(permissions) => setInvite({ ...invite, permissions })} />
            <p className="adm-fu-sub">They get an email with a link to set their password (valid 72 hours), then sign in at the admin login.</p>
            <div className="adm-modal-actions">
              <button type="button" className="rp-btn-outline" onClick={() => setInvite(null)}>
                Cancel
              </button>
              <button type="submit" className="rp-btn-gold" disabled={busy === 'invite' || invite.permissions.length === 0}>
                {busy === 'invite' ? 'Adding…' : 'Add & send invite'}
              </button>
            </div>
          </form>
        </div>
      )}

      {edit && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Edit access">
          <form className="rp-modal-card adm-form" style={{ maxWidth: 560 }} onSubmit={saveEdit}>
            <h2>Access for {edit.full_name}</h2>
            {formError && (
              <div className="rp-alert rp-alert-error" role="alert">
                <span>{formError}</span>
              </div>
            )}
            <PermissionChecks labels={labels} value={edit.permissions} onChange={(permissions) => setEdit({ ...edit, permissions })} />
            <div className="adm-modal-actions">
              <button type="button" className="rp-btn-outline" onClick={() => setEdit(null)}>
                Cancel
              </button>
              <button type="submit" className="rp-btn-gold" disabled={busy === 'edit' || edit.permissions.length === 0}>
                {busy === 'edit' ? 'Saving…' : 'Save access'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
