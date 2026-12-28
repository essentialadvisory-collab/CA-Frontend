import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { disputesApi } from '../../lib/api';

const STATUS = {
  open: ['Open', 'amber'],
  in_review: ['In review', 'blue'],
  resolved: ['Resolved', 'green'],
  dismissed: ['Closed', 'grey'],
};
const when = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

function Pill({ status }) {
  const [label, tone] = STATUS[status] || [status, 'grey'];
  return <span className={`bp-pill bp-pill-${tone}`}>{label}</span>;
}

/**
 * The user's disputes and their conversation with the RightPro team. Opens straight to a dispute
 * from the alert/email link (?dispute=<id>). `refreshKey` reloads the list after a new dispute.
 */
export default function MyDisputes({ refreshKey = 0 }) {
  const [params, setParams] = useSearchParams();
  const openId = params.get('dispute');
  const [list, setList] = useState(null);
  const [thread, setThread] = useState(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    disputesApi
      .my()
      .then((r) => active && setList(r.disputes || []))
      .catch(() => active && setList([]));
    return () => {
      active = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    if (!openId) return undefined;
    let active = true;
    disputesApi
      .get(openId)
      .then((r) => {
        if (!active) return;
        setThread(r);
        setError('');
      })
      .catch((err) => active && setError(err.message || 'Could not open this dispute.'));
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId]);

  function close() {
    setThread(null);
    setError('');
    const next = new URLSearchParams(params);
    next.delete('dispute');
    setParams(next, { replace: true });
  }
  const open = (id) => {
    setThread(null);
    setReply('');
    const next = new URLSearchParams(params);
    next.set('dispute', id);
    setParams(next);
  };

  const send = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !thread) return;
    setBusy(true);
    setError('');
    try {
      const r = await disputesApi.reply(thread.dispute.id, reply.trim());
      setThread((t) => ({ ...t, messages: [...t.messages, r.message] }));
      setReply('');
    } catch (err) {
      setError(err.message || 'Could not send your reply.');
    } finally {
      setBusy(false);
    }
  };

  if (!list || (list.length === 0 && !openId)) return null;
  const d = thread?.dispute;
  const closed = d && ['resolved', 'dismissed'].includes(d.status);

  return (
    <section className="bp-panel" aria-labelledby="my-disputes-title">
      <div className="bp-panel-head">
        <div>
          <h2 id="my-disputes-title">My disputes</h2>
          <p>Replies from the RightPro team appear here, in your alerts and by email.</p>
        </div>
      </div>
      <ul className="md-list">
        {list.map((x) => (
          <li key={x.id}>
            <button type="button" className="md-row" onClick={() => open(x.id)}>
              <span className="md-main">
                <strong>{x.subject}</strong>
                <small className="bp-muted">
                  {x.requirement_title ? `${x.requirement_title} · ` : ''}Raised {when(x.created_at)}
                  {x.admin_replies ? ` · ${x.admin_replies} repl${x.admin_replies === 1 ? 'y' : 'ies'} from RightPro` : ''}
                </small>
              </span>
              <Pill status={x.status} />
            </button>
          </li>
        ))}
      </ul>

      {openId && (
        <div className="bp-drawer-backdrop bp-center" role="presentation" onClick={(e) => e.target === e.currentTarget && close()}>
          <div className="bp-dialog md-dialog" role="dialog" aria-modal="true" aria-label="Dispute conversation">
            {!d ? (
              error ? (
                <>
                  <div className="rp-alert rp-alert-error">{error}</div>
                  <div className="bp-dialog-actions">
                    <button type="button" className="rp-btn-outline" onClick={close}>
                      Close
                    </button>
                  </div>
                </>
              ) : (
                <div className="bp-skeleton-block" />
              )
            ) : (
              <>
                <div className="md-head">
                  <div>
                    <h2>{d.subject}</h2>
                    <p className="bp-muted bp-small">
                      {d.requirement_title ? `${d.requirement_title} · ` : ''}Raised {when(d.created_at)}
                    </p>
                  </div>
                  <Pill status={d.status} />
                </div>
                <div className="md-thread">
                  <div className="md-msg is-me">
                    <span className="md-who">You · {when(d.created_at)}</span>
                    <p>{d.description}</p>
                  </div>
                  {thread.messages.map((m) => (
                    <div key={m.id} className={`md-msg ${m.is_admin ? 'is-team' : 'is-me'}`}>
                      <span className="md-who">
                        {m.is_admin ? 'RightPro team' : 'You'} · {when(m.created_at)}
                      </span>
                      <p>{m.body}</p>
                    </div>
                  ))}
                  {thread.messages.length === 0 && <p className="bp-muted bp-small">The RightPro team will reply here soon.</p>}
                </div>
                {error && <div className="rp-alert rp-alert-error">{error}</div>}
                {closed ? (
                  <p className="bp-muted bp-small">This dispute is closed. Raise a new one if you still need help.</p>
                ) : (
                  <form onSubmit={send} className="md-form">
                    <textarea
                      rows={3}
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      maxLength={3000}
                      placeholder="Reply to the RightPro team"
                      aria-label="Your reply"
                    />
                    <div className="bp-dialog-actions">
                      <button type="button" className="rp-btn-outline" onClick={close}>
                        Close
                      </button>
                      <button type="submit" className="rp-btn-gold" disabled={busy || !reply.trim()}>
                        {busy ? 'Sending…' : 'Send reply'}
                      </button>
                    </div>
                  </form>
                )}
                {closed && (
                  <div className="bp-dialog-actions">
                    <button type="button" className="rp-btn-outline" onClick={close}>
                      Close
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
