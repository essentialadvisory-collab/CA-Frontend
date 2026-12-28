import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi, ApiClientError } from '../../lib/api';
import AdminLayout from './AdminLayout';

const STATUS = {
  open: ['Open', 'badge-amber'],
  in_review: ['In review', 'badge-navy'],
  resolved: ['Resolved', 'badge-green'],
  dismissed: ['Closed', 'badge-navy'],
};
const FILTERS = [
  ['active', 'Needs action'],
  ['resolved', 'Resolved'],
  ['all', 'All'],
];
const when = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const errText = (err, fb) => (err instanceof ApiClientError ? err.message : fb);

function StatusBadge({ status }) {
  const [label, badge] = STATUS[status] || [status, 'badge-navy'];
  return <span className={`rp-badge ${badge}`}>{label}</span>;
}

export default function AdminDisputesPage() {
  const [params, setParams] = useSearchParams();
  const openId = params.get('dispute');
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState('active');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [detail, setDetail] = useState(null);
  const [reply, setReply] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [detailError, setDetailError] = useState('');

  useEffect(() => {
    let active = true;
    adminApi
      .getDisputes()
      .then((res) => active && setRows(res.disputes || []))
      .catch((err) => active && setErrorMsg(errText(err, 'Unable to load disputes.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!openId) return undefined;
    let active = true;
    adminApi
      .getDispute(openId)
      .then((res) => {
        if (!active) return;
        setDetail(res);
        setStatus(res.dispute.status);
        setDetailError('');
      })
      .catch((err) => active && setDetailError(errText(err, 'Unable to open this dispute.')));
    return () => {
      active = false;
    };
  }, [openId]);

  const shown = useMemo(
    () =>
      rows.filter((d) =>
        filter === 'all' ? true : filter === 'resolved' ? ['resolved', 'dismissed'].includes(d.status) : ['open', 'in_review'].includes(d.status)
      ),
    [rows, filter]
  );

  const open = (id) => {
    setReply('');
    setDetail(null);
    setDetailError('');
    setParams({ dispute: id });
  };
  const close = () => {
    setDetail(null);
    setParams({});
  };

  const send = async (e) => {
    e.preventDefault();
    if (!detail) return;
    setBusy(true);
    setDetailError('');
    try {
      const d = detail.dispute;
      const res = reply.trim()
        ? await adminApi.replyDispute(d.id, reply.trim(), status !== d.status ? status : undefined)
        : await adminApi.updateDispute(d.id, { status });
      const updated = { ...d, ...res.dispute };
      setDetail((cur) => ({ ...cur, dispute: updated, messages: res.message ? [...cur.messages, res.message] : cur.messages }));
      setRows((list) =>
        list.map((x) =>
          x.id === d.id ? { ...x, status: updated.status, message_count: (x.message_count || 0) + (res.message ? 1 : 0), last_from_admin: Boolean(res.message) || x.last_from_admin } : x
        )
      );
      setStatus(updated.status);
      setReply('');
    } catch (err) {
      setDetailError(errText(err, 'Could not send the reply.'));
    } finally {
      setBusy(false);
    }
  };

  const d = detail?.dispute;

  return (
    <AdminLayout>
      <div className="rp-page-head">
        <div>
          <h1>Disputes</h1>
          <p>Reply to users directly. Every reply reaches them as an in-app alert and an email; they can reply back here.</p>
        </div>
      </div>

      {errorMsg && (
        <div className="rp-alert rp-alert-error" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="rp-strength-tabs" role="tablist" aria-label="Filter disputes">
        {FILTERS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={filter === id} className={filter === id ? 'rp-btn-navy' : 'rp-btn-outline'} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rp-skeleton" />
      ) : shown.length === 0 ? (
        <div className="rp-card-box">No disputes here.</div>
      ) : (
        <div className="rp-card-box rp-table-wrap" style={{ padding: 0 }}>
          <table className="rp-table">
            <thead>
              <tr>
                <th>Raised</th>
                <th>Subject</th>
                <th>Raised by</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {shown.map((x) => (
                <tr key={x.id}>
                  <td>{when(x.created_at)}</td>
                  <td>
                    <strong>{x.subject}</strong>
                    {x.requirement_title && <div className="adm-fu-sub">{x.requirement_title}</div>}
                    {x.message_count > 0 && (
                      <div className="adm-fu-sub">
                        {x.message_count} message{x.message_count === 1 ? '' : 's'}
                        {x.last_from_admin === false ? ' · user replied, waiting for you' : ''}
                      </div>
                    )}
                  </td>
                  <td>
                    {x.raised_by_name}
                    <div className="adm-fu-sub">{x.raised_by_email}</div>
                  </td>
                  <td>
                    <StatusBadge status={x.status} />
                  </td>
                  <td>
                    <button type="button" className="rp-btn-navy" onClick={() => open(x.id)}>
                      Open & reply
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {openId && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Dispute">
          <div className="rp-modal-card adm-dispute-card">
            {!d ? (
              detailError ? (
                <>
                  <div className="rp-alert rp-alert-error" role="alert">
                    <span>{detailError}</span>
                  </div>
                  <div className="adm-modal-actions">
                    <button type="button" className="rp-btn-outline" onClick={close}>
                      Close
                    </button>
                  </div>
                </>
              ) : (
                <div className="rp-skeleton" />
              )
            ) : (
              <>
                <div className="adm-dispute-head">
                  <div>
                    <h2>{d.subject}</h2>
                    <p className="adm-fu-sub">
                      Raised by <strong>{d.raised_by_name}</strong> ({d.raised_by_email}
                      {d.raised_by_phone ? ` · ${d.raised_by_phone}` : ''}) on {when(d.created_at)}
                    </p>
                    {d.requirement_title && (
                      <p className="adm-fu-sub">
                        Project: {d.requirement_title}
                        {d.business_name ? ` · Business: ${d.business_name}` : ''}
                        {d.professional_name ? ` · Professional: ${d.professional_name}` : ''}
                        {d.agreed_amount ? ` · ₹${Number(d.agreed_amount).toLocaleString('en-IN')}` : ''}
                      </p>
                    )}
                  </div>
                  <StatusBadge status={d.status} />
                </div>
                <div className="adm-thread">
                  <div className="adm-msg is-user">
                    <span className="adm-msg-who">{d.raised_by_name} · {when(d.created_at)}</span>
                    <p>{d.description}</p>
                  </div>
                  {detail.messages.map((m) => (
                    <div key={m.id} className={`adm-msg ${m.is_admin ? 'is-admin' : 'is-user'}`}>
                      <span className="adm-msg-who">
                        {m.is_admin ? 'RightPro team' : m.sender_name} · {when(m.created_at)}
                      </span>
                      <p>{m.body}</p>
                    </div>
                  ))}
                </div>
                {detailError && (
                  <div className="rp-alert rp-alert-error" role="alert">
                    <span>{detailError}</span>
                  </div>
                )}
                <form onSubmit={send} className="adm-form">
                  <label>
                    Reply to {d.raised_by_name}
                    <textarea rows={3} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={3000} placeholder="Your reply is sent as an alert and an email." />
                  </label>
                  <div className="adm-modal-actions adm-reply-row">
                    <label className="adm-inline">
                      Status
                      <select value={status} onChange={(e) => setStatus(e.target.value)}>
                        {Object.entries(STATUS).map(([k, [label]]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button type="button" className="rp-btn-outline" onClick={close}>
                      Close
                    </button>
                    <button type="submit" className="rp-btn-gold" disabled={busy || (!reply.trim() && status === d.status)}>
                      {busy ? 'Sending…' : reply.trim() ? 'Send reply' : 'Update status'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
