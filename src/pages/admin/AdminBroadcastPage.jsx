import { useEffect, useState } from 'react';
import { adminApi, ApiClientError } from '../../lib/api';
import AdminLayout from './AdminLayout';

const AUDIENCES = [
  { id: 'professionals', label: 'All service providers', countKey: 'professionals' },
  { id: 'businesses', label: 'All business houses', countKey: 'businesses' },
  { id: 'all', label: 'Everyone (both)', countKey: null },
];
const AUDIENCE_LABEL = Object.fromEntries(AUDIENCES.map((a) => [a.id, a.label]));
const EMPTY = { audience: 'professionals', kind: 'information', title: '', message: '', link: '', send_email: true };

function errText(err, fallback) {
  const d = err?.details;
  const first = d && typeof d === 'object' ? Object.values(d).find((v) => Array.isArray(v) && v.length) : null;
  return first ? first[0] : err instanceof ApiClientError ? err.message : fallback;
}

export default function AdminBroadcastPage() {
  const [form, setForm] = useState(EMPTY);
  const [history, setHistory] = useState([]);
  const [counts, setCounts] = useState({ professionals: 0, businesses: 0 });
  const [emailCap, setEmailCap] = useState(1000);
  const [confirm, setConfirm] = useState(null); // dry-run result awaiting confirmation
  const [busy, setBusy] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    adminApi
      .getBroadcasts()
      .then((res) => {
        if (!active) return;
        setHistory(res.broadcasts || []);
        setCounts(res.audience_counts || { professionals: 0, businesses: 0 });
        setEmailCap(res.email_cap || 1000);
      })
      .catch((err) => active && setErrorMsg(errText(err, 'Unable to load broadcasts.')));
    return () => {
      active = false;
    };
  }, []);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setSuccessMsg('');
  };
  const payload = () => ({
    audience: form.audience,
    kind: form.kind,
    title: form.title.trim(),
    message: form.message.trim(),
    link: form.link.trim(),
    send_email: form.send_email,
  });

  const preview = async (e) => {
    e.preventDefault();
    setBusy('preview');
    setErrorMsg('');
    try {
      const res = await adminApi.sendBroadcast({ ...payload(), dry_run: true });
      setConfirm(res);
    } catch (err) {
      setErrorMsg(errText(err, 'Please check the message.'));
    } finally {
      setBusy('');
    }
  };

  const send = async () => {
    setBusy('send');
    setErrorMsg('');
    try {
      const res = await adminApi.sendBroadcast(payload());
      setHistory((h) => [{ ...res.broadcast, sent_by: 'You' }, ...h]);
      setSuccessMsg(res.message || 'Broadcast sent.');
      setForm(EMPTY);
      setConfirm(null);
    } catch (err) {
      setErrorMsg(errText(err, 'Could not send the broadcast.'));
      setConfirm(null);
    } finally {
      setBusy('');
    }
  };

  const audienceCount = (id) => (id === 'all' ? counts.professionals + counts.businesses : counts[id] || 0);

  return (
    <AdminLayout>
      <div className="rp-page-head">
        <div>
          <h1>Broadcast Message</h1>
          <p>Send marketing, promotion or important information to all service providers and/or all business houses in one click.</p>
        </div>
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

      <form className="rp-card-box adm-form" onSubmit={preview} style={{ marginBottom: 20 }}>
        <fieldset className="adm-choice-row">
          <legend>Send to</legend>
          {AUDIENCES.map((a) => (
            <label key={a.id} className={`adm-choice ${form.audience === a.id ? 'is-on' : ''}`}>
              <input type="radio" name="audience" value={a.id} checked={form.audience === a.id} onChange={() => set('audience', a.id)} />
              <span>
                <strong>{a.label}</strong>
                <small>{audienceCount(a.id)} active users</small>
              </span>
            </label>
          ))}
        </fieldset>
        <fieldset className="adm-choice-row">
          <legend>Type</legend>
          {[
            ['information', 'Information / update', 'Emailed to everyone in the audience'],
            ['marketing', 'Marketing / promotion', 'Email skips people who turned off marketing emails'],
          ].map(([id, label, hint]) => (
            <label key={id} className={`adm-choice ${form.kind === id ? 'is-on' : ''}`}>
              <input type="radio" name="kind" value={id} checked={form.kind === id} onChange={() => set('kind', id)} />
              <span>
                <strong>{label}</strong>
                <small>{hint}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="adm-form-grid">
          <label className="adm-span-2">
            Title
            <input value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={150} required placeholder="e.g. Diwali offer: 20% off Premium" />
          </label>
          <label className="adm-span-2">
            Message
            <textarea rows={5} value={form.message} onChange={(e) => set('message', e.target.value)} maxLength={2000} required placeholder="Write the message users will see in their alerts and email." />
            <small className="adm-fu-sub">{form.message.length}/2000</small>
          </label>
          <label className="adm-span-2">
            Button link (optional)
            <input value={form.link} onChange={(e) => set('link', e.target.value)} maxLength={300} placeholder="/membership or https://…" />
          </label>
          <label className="adm-check adm-span-2">
            <input type="checkbox" checked={form.send_email} onChange={(e) => set('send_email', e.target.checked)} />
            Also send by email (in-app alert is always sent)
          </label>
        </div>
        <div className="adm-modal-actions">
          <button type="submit" className="rp-btn-gold" disabled={busy === 'preview'}>
            {busy === 'preview' ? 'Checking…' : 'Review & send'}
          </button>
        </div>
      </form>

      <div className="rp-card-box rp-table-wrap" style={{ padding: 0 }}>
        <div className="adm-table-head">
          <h3>Sent broadcasts</h3>
        </div>
        {history.length === 0 ? (
          <p className="adm-kpi-sub" style={{ padding: '0 18px 18px' }}>
            Nothing sent yet.
          </p>
        ) : (
          <table className="rp-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Message</th>
                <th>Audience</th>
                <th>Reached</th>
              </tr>
            </thead>
            <tbody>
              {history.map((b) => (
                <tr key={b.id}>
                  <td>{new Date(b.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td>
                    <strong>{b.title}</strong>
                    <div className="adm-fu-sub">{b.message.length > 120 ? `${b.message.slice(0, 120)}…` : b.message}</div>
                    <div className="adm-fu-sub">
                      {b.kind === 'marketing' ? 'Marketing' : 'Information'} · by {b.sent_by || 'Admin'}
                    </div>
                  </td>
                  <td>{AUDIENCE_LABEL[b.audience] || b.audience}</td>
                  <td>
                    {b.recipients} alerts
                    {b.send_email ? <div className="adm-fu-sub">{b.emailed} emails</div> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {confirm && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm broadcast">
          <div className="rp-modal-card" style={{ maxWidth: 480 }}>
            <h2 style={{ marginTop: 0 }}>Send this broadcast?</h2>
            <p>
              <strong>{form.title}</strong> goes to <strong>{confirm.recipients}</strong> {AUDIENCE_LABEL[form.audience].toLowerCase()} as an in-app alert
              {form.send_email ? (
                <>
                  {' '}
                  and <strong>{confirm.emailable}</strong> by email
                </>
              ) : null}
              . This cannot be undone.
            </p>
            {form.send_email && confirm.emailable >= emailCap && (
              <p className="adm-fu-sub">Emails are limited to {emailCap} per broadcast; everyone still gets the in-app alert.</p>
            )}
            <div className="adm-modal-actions">
              <button type="button" className="rp-btn-outline" onClick={() => setConfirm(null)} disabled={busy === 'send'}>
                Cancel
              </button>
              <button type="button" className="rp-btn-gold" onClick={send} disabled={busy === 'send' || confirm.recipients === 0}>
                {busy === 'send' ? 'Sending…' : `Send to ${confirm.recipients}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
