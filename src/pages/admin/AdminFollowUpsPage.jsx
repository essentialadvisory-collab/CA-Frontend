import { useCallback, useEffect, useState } from 'react';
import { adminApi, ApiClientError } from '../../lib/api';
import AdminLayout from './AdminLayout';

function fmtDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * Businesses that went quiet: a draft never posted, a live requirement with no bids, or bids with no
 * response. Staff call the business, then mark it as called with a short note.
 */
export default function AdminFollowUpsPage() {
  const [rows, setRows] = useState([]);
  const [hours, setHours] = useState(48);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [notes, setNotes] = useState({});
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getEscalations();
      setRows(res.escalations || []);
      setHours(res.follow_up_hours || 48);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to load the follow-up list.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminApi
      .getEscalations()
      .then((res) => {
        if (!active) return;
        setRows(res.escalations || []);
        setHours(res.follow_up_hours || 48);
      })
      .catch((err) => {
        if (active) setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to load the follow-up list.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const rowKey = (r) => `${r.id}:${r.reason}`;

  const markCalled = async (r) => {
    setBusyId(rowKey(r));
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await adminApi.resolveEscalation(r.id, r.reason, notes[rowKey(r)] || '');
      setRows((prev) => prev.filter((x) => rowKey(x) !== rowKey(r)));
      setSuccessMsg(`Marked "${r.title}" as called.`);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Could not update this follow-up.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <AdminLayout>
      <div className="rp-page-head">
        <div>
          <h1>Business Follow-ups</h1>
          <p>
            Businesses with no activity for {hours} hours: a draft not posted, a live requirement with no bids, or bids
            with no response. Call them, then mark as called.
          </p>
        </div>
        <span className="rp-badge badge-gold">{rows.length} to call</span>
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
      ) : rows.length === 0 ? (
        <div className="rp-card-box">
          <p style={{ margin: 0 }}>Nothing to follow up right now. New cases appear here automatically every day.</p>
          <button type="button" className="rp-btn-outline" style={{ marginTop: 12 }} onClick={load}>
            Refresh
          </button>
        </div>
      ) : (
        <div className="rp-card-box rp-table-wrap" style={{ padding: 0 }}>
          <table className="rp-table adm-followups">
            <thead>
              <tr>
                <th>Business</th>
                <th>Requirement</th>
                <th>Why</th>
                <th>Call note</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const k = rowKey(r);
                return (
                  <tr key={k}>
                    <td>
                      <strong>{r.company_name || r.business_name || 'Business'}</strong>
                      {r.company_name && r.business_name && <div className="adm-fu-sub">{r.business_name}</div>}
                      {r.business_phone ? (
                        <div>
                          <a href={`tel:${r.business_phone}`}>{r.business_phone}</a>
                        </div>
                      ) : (
                        <div className="adm-fu-sub">No phone saved</div>
                      )}
                      {r.business_email && (
                        <div>
                          <a href={`mailto:${r.business_email}`}>{r.business_email}</a>
                        </div>
                      )}
                    </td>
                    <td>
                      <strong>{r.title}</strong>
                      <div className="adm-fu-sub">
                        {r.status}
                        {r.city ? ` · ${r.city}` : ''} · {r.bids ?? 0} bid{Number(r.bids) === 1 ? '' : 's'}
                      </div>
                      <div className="adm-fu-sub">
                        Created {fmtDate(r.created_at)}
                        {r.expires_at ? ` · expires ${fmtDate(r.expires_at)}` : ''}
                      </div>
                    </td>
                    <td>
                      <span className={`adm-fu-reason is-${r.reason}`}>{r.reason_label}</span>
                      {r.last_note && <div className="adm-fu-sub">Last note: {r.last_note}</div>}
                    </td>
                    <td>
                      <textarea
                        rows={2}
                        maxLength={1000}
                        placeholder="What did the business say?"
                        aria-label={`Call note for ${r.title}`}
                        value={notes[k] || ''}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [k]: e.target.value }))}
                        className="adm-fu-note"
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="rp-btn-gold"
                        disabled={busyId === k}
                        onClick={() => markCalled(r)}
                      >
                        {busyId === k ? 'Saving…' : 'Mark as called'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
