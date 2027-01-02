import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiClientError, supportApi } from '../../lib/api';
import { Pill, Thread } from '../support/SupportPage';
import { CATEGORIES, CATEGORY_LABEL, PRIORITY, SOURCE_LABEL, STATUS, formatDateTime, ticketRef, timeAgo } from '../support/supportMeta';
import AdminLayout from './AdminLayout';
import '../business/BusinessPortal.css';
import '../support/Support.css';

const STATUS_TABS = [
  { key: 'active', label: 'Active' },
  { key: 'open', label: 'Open' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'awaiting_user', label: 'Awaiting user' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'closed', label: 'Closed' },
  { key: 'all', label: 'All' },
];

const REPLY_STATUSES = [
  { value: 'awaiting_user', label: 'Awaiting user' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

const errorText = (err, fallback) => (err instanceof ApiClientError ? err.message : fallback);

function AdminTicketDetail({ id, onChanged, onBack }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  const [replyStatus, setReplyStatus] = useState('awaiting_user');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    let active = true;
    supportApi
      .adminGet(id)
      .then((res) => {
        if (!active) return;
        setData(res);
        onChanged(res.ticket);
      })
      .catch((err) => active && setError(errorText(err, 'Could not load this ticket.')));
    return () => {
      active = false;
    };
  }, [id, onChanged]);

  const send = async (e) => {
    e.preventDefault();
    if (!reply.trim()) return;
    setBusy('reply');
    setError('');
    try {
      const res = await supportApi.adminReply(id, reply.trim(), replyStatus);
      setData((d) => ({ ...d, ticket: { ...d.ticket, ...res.ticket }, messages: [...d.messages, res.message] }));
      setReply('');
      onChanged(res.ticket);
    } catch (err) {
      setError(errorText(err, 'Could not send the reply.'));
    } finally {
      setBusy('');
    }
  };

  const update = async (changes) => {
    setBusy('update');
    setError('');
    try {
      const res = await supportApi.adminUpdate(id, changes);
      setData((d) => ({ ...d, ticket: { ...d.ticket, ...res.ticket } }));
      onChanged(res.ticket);
    } catch (err) {
      setError(errorText(err, 'Could not update the ticket.'));
    } finally {
      setBusy('');
    }
  };

  if (!data) {
    return error ? <div className="rp-alert rp-alert-error">{error}</div> : <p className="sp-muted sp-pad">Loading ticket…</p>;
  }
  const { ticket, messages, other_tickets: others = [] } = data;

  return (
    <div className="sp-detail-inner">
      <div className="sp-detail-head">
        <div>
          <button type="button" className="sp-back" onClick={onBack}>
            ← All tickets
          </button>
          <p className="sp-eyebrow">
            {ticketRef(ticket)} · {CATEGORY_LABEL[ticket.category]} · {SOURCE_LABEL[ticket.raised_as] || ticket.raised_as}
          </p>
          <h2>{ticket.subject}</h2>
          <div className="sp-tags">
            <Pill meta={STATUS[ticket.status]} />
            <Pill meta={PRIORITY[ticket.priority]} />
            <span className="sp-muted sp-small">Raised {formatDateTime(ticket.created_at)}</span>
          </div>
        </div>
        <div className="adm-sp-controls">
          <label>
            <span>Status</span>
            <select value={ticket.status} disabled={busy === 'update'} onChange={(e) => update({ status: e.target.value })}>
              {Object.entries(STATUS).map(([value, meta]) => (
                <option key={value} value={value}>
                  {meta.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Priority</span>
            <select value={ticket.priority} disabled={busy === 'update'} onChange={(e) => update({ priority: e.target.value })}>
              {Object.entries(PRIORITY).map(([value, meta]) => (
                <option key={value} value={value}>
                  {meta.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <dl className="adm-sp-user">
        <div>
          <dt>Raised by</dt>
          <dd>
            {ticket.user_name}
            {ticket.user_company ? ` · ${ticket.user_company}` : ''}
          </dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>
            <a href={`mailto:${ticket.user_email}`}>{ticket.user_email}</a>
          </dd>
        </div>
        {ticket.user_phone && (
          <div>
            <dt>Phone</dt>
            <dd>{ticket.user_phone}</dd>
          </div>
        )}
        <div>
          <dt>Account</dt>
          <dd>
            {ticket.user_role === 'guest' ? (
              'Website visitor · no account (replies go by email)'
            ) : (
              <>
                {ticket.user_role} · member since{' '}
                {new Date(ticket.user_since).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
              </>
            )}
          </dd>
        </div>
        {ticket.requirement_title && (
          <div>
            <dt>Requirement</dt>
            <dd>{ticket.requirement_title}</dd>
          </div>
        )}
        {others.length > 0 && (
          <div>
            <dt>Other tickets</dt>
            <dd>{others.map((o) => `${ticketRef(o)} (${STATUS[o.status]?.label})`).join(', ')}</dd>
          </div>
        )}
      </dl>

      {error && <div className="rp-alert rp-alert-error">{error}</div>}

      <Thread messages={messages} viewer="admin" />

      <form className="sp-reply" onSubmit={send}>
        <label className="sp-sr" htmlFor="adm-reply-box">
          Reply to user
        </label>
        <textarea
          id="adm-reply-box"
          rows={4}
          value={reply}
          maxLength={5000}
          onChange={(e) => setReply(e.target.value)}
          placeholder={
            ticket.user_role === 'guest'
              ? `Reply to ${ticket.user_name}. Your reply is emailed to ${ticket.user_email}.`
              : `Reply to ${ticket.user_name}. They are notified in the app and by email.`
          }
        />
        <div className="sp-reply-bar">
          <label>
            Mark as
            <select value={replyStatus} onChange={(e) => setReplyStatus(e.target.value)}>
              {REPLY_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="rp-btn-gold" disabled={busy === 'reply' || !reply.trim()}>
            {busy === 'reply' ? 'Sending…' : 'Send reply'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function AdminSupportPage() {
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('ticket');
  const [filters, setFilters] = useState({ status: 'active', category: '', raised_as: '', q: '', page: 1 });
  const [search, setSearch] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    supportApi
      .adminList({ ...filters, limit: 25 })
      .then((res) => {
        if (!active) return;
        setResult(res);
        setError('');
      })
      .catch((err) => active && setError(errorText(err, 'Could not load tickets.')));
    return () => {
      active = false;
    };
  }, [filters]);

  // Debounce the search box so typing doesn't fire a request per key.
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.q === search.trim() ? f : { ...f, q: search.trim(), page: 1 }));
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const handleChanged = useCallback((ticket) => {
    setResult((r) => {
      if (!r) return r;
      const before = r.tickets.find((t) => t.id === ticket.id);
      const unreadDrop = before?.admin_unread && !ticket.admin_unread ? 1 : 0;
      return {
        ...r,
        tickets: r.tickets.map((t) => (t.id === ticket.id ? { ...t, ...ticket } : t)),
        counts: { ...r.counts, unread: Math.max(0, (r.counts?.unread || 0) - unreadDrop) },
      };
    });
  }, []);

  const setFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v, page: 1 }));
  const counts = result?.counts || {};
  const tickets = result?.tickets || [];
  const pages = result?.pagination?.pages || 1;

  return (
    <AdminLayout>
      <div className="adm-sp">
        <div className="adm-sp-head">
          <div>
            <h1>Support tickets</h1>
            <p className="sp-muted">
              {counts.active ?? 0} active
              {counts.unread ? ` · ${counts.unread} waiting for a reply from the team` : ''}
            </p>
          </div>
        </div>

        <div className="bp-tabs adm-sp-tabs" role="tablist">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={filters.status === t.key}
              className={filters.status === t.key ? 'is-active' : ''}
              onClick={() => setFilter('status', t.key)}
            >
              {t.label}
              {t.key !== 'all' && <span>{counts[t.key] ?? 0}</span>}
            </button>
          ))}
        </div>

        <div className="adm-sp-filters">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search RP-1001, subject, name or email"
            aria-label="Search tickets"
          />
          <select value={filters.category} onChange={(e) => setFilter('category', e.target.value)} aria-label="Topic">
            <option value="">All topics</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
            <option value="general">General enquiry</option>
          </select>
          <select value={filters.raised_as} onChange={(e) => setFilter('raised_as', e.target.value)} aria-label="Portal">
            <option value="">All sources</option>
            <option value="business">Business</option>
            <option value="professional">Professional</option>
            <option value="guest">Website visitors</option>
          </select>
        </div>

        {error && <div className="rp-alert rp-alert-error">{error}</div>}

        <div className={`sp-layout ${selectedId ? 'has-detail' : ''}`}>
          <section className="bp-panel sp-list-panel" aria-label="Tickets">
            {result === null ? (
              <p className="sp-muted sp-pad">Loading tickets…</p>
            ) : tickets.length === 0 ? (
              <div className="sp-empty">
                <strong>No tickets</strong>
                <p>Nothing matches these filters.</p>
              </div>
            ) : (
              <ul className="sp-list">
                {tickets.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      className={`sp-item ${t.id === selectedId ? 'is-selected' : ''} ${t.admin_unread ? 'is-unread' : ''}`}
                      onClick={() => setParams({ ticket: t.id })}
                      aria-current={t.id === selectedId ? 'true' : undefined}
                    >
                      <span className="sp-item-top">
                        <span className="sp-ref">{ticketRef(t)}</span>
                        <span className="sp-time">{timeAgo(t.last_message_at)}</span>
                      </span>
                      <span className="sp-item-subject">
                        {t.admin_unread && <span className="sp-dot" aria-label="Needs reply" />}
                        {t.subject}
                      </span>
                      <span className="sp-item-sub">
                        {t.user_name} · {t.raised_as === 'guest' ? 'website' : t.raised_as}
                      </span>
                      <span className="sp-item-meta">
                        <Pill meta={STATUS[t.status]} />
                        {t.priority !== 'normal' && <Pill meta={PRIORITY[t.priority]} />}
                        <span>{CATEGORY_LABEL[t.category]}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {pages > 1 && (
              <div className="adm-sp-pager">
                <button
                  type="button"
                  className="rp-btn-outline bp-btn-sm"
                  disabled={filters.page <= 1}
                  onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                >
                  Previous
                </button>
                <span>
                  Page {filters.page} of {pages}
                </span>
                <button
                  type="button"
                  className="rp-btn-outline bp-btn-sm"
                  disabled={filters.page >= pages}
                  onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                >
                  Next
                </button>
              </div>
            )}
          </section>

          <section className="bp-panel sp-detail" aria-live="polite">
            {selectedId ? (
              <AdminTicketDetail key={selectedId} id={selectedId} onChanged={handleChanged} onBack={() => setParams({})} />
            ) : (
              <div className="sp-placeholder">
                <h2>Select a ticket</h2>
                <p>Tickets that need a reply are listed first, then by priority and latest activity.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}
