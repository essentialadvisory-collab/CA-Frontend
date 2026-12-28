import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ApiClientError, supportApi } from '../../lib/api';
import BusinessLayout from '../business/BusinessLayout';
import ProfessionalLayout from '../professional/ProfessionalLayout';
import {
  ACTIVE_STATUSES,
  CATEGORIES,
  CATEGORY_LABEL,
  PRIORITY,
  STATUS,
  formatDateTime,
  loadMyTickets,
  setSupportUnread,
  ticketRef,
  timeAgo,
} from './supportMeta';
import './Support.css';

const FILTERS = [
  { key: 'active', label: 'Active' },
  { key: 'done', label: 'Resolved' },
  { key: 'all', label: 'All' },
];

const EMPTY_FORM = { category: '', subject: '', priority: 'normal', message: '' };
const errorText = (err, fallback) => (err instanceof ApiClientError ? err.message : fallback);

export function Pill({ meta }) {
  if (!meta) return null;
  return <span className={`sp-pill sp-pill-${meta.tone}`}>{meta.label}</span>;
}

export function Thread({ messages, viewer }) {
  const endRef = useRef(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length]);

  return (
    <ol className="sp-thread" aria-label="Conversation">
      {messages.map((m) => {
        const mine = m.sender_role === viewer;
        return (
          <li key={m.id} className={`sp-msg ${mine ? 'is-mine' : 'is-theirs'} sp-msg-${m.sender_role}`}>
            <div className="sp-msg-meta">
              <strong>{m.sender_role === 'admin' ? 'RightPro Support' : m.sender_name || (viewer === 'user' ? 'You' : 'User')}</strong>
              <time dateTime={m.created_at}>{formatDateTime(m.created_at)}</time>
            </div>
            <p>{m.body}</p>
          </li>
        );
      })}
      <li ref={endRef} aria-hidden="true" className="sp-thread-end" />
    </ol>
  );
}

function NewTicketForm({ onCreated, onCancel, raisedAs, initial }) {
  // The AI assistant can open this form pre-filled (?subject=…&message=…&category=…).
  const [form, setForm] = useState(() => ({ ...EMPTY_FORM, ...initial }));
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (!form.category) local.category = ['Please choose a topic'];
    if (form.subject.trim().length < 5) local.subject = ['Subject must be at least 5 characters'];
    if (form.message.trim().length < 10) local.message = ['Please describe the issue in at least 10 characters'];
    setErrors(local);
    setError('');
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      const res = await supportApi.create({ ...form, raised_as: raisedAs });
      onCreated(res.ticket, res.message);
    } catch (err) {
      setError(errorText(err, 'Could not raise the ticket. Please try again.'));
      if (err.details) setErrors(err.details);
    } finally {
      setBusy(false);
    }
  };

  const fieldError = (k) => errors[k] && <span className="bp-field-error">{errors[k][0]}</span>;

  return (
    <form className="sp-form" onSubmit={submit} noValidate>
      <div className="sp-detail-head">
        <div>
          <p className="sp-eyebrow">New ticket</p>
          <h2>Raise a support ticket</h2>
          <p className="sp-muted">Tell us what&apos;s wrong. Our team replies here and by email, usually within one working day.</p>
        </div>
      </div>
      {error && <div className="rp-alert rp-alert-error">{error}</div>}
      <div className="sp-form-row">
        <label className="bp-field">
          <span>Topic *</span>
          <select value={form.category} onChange={set('category')} aria-invalid={!!errors.category}>
            <option value="">Choose a topic</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          {fieldError('category')}
        </label>
        <label className="bp-field">
          <span>Priority</span>
          <select value={form.priority} onChange={set('priority')}>
            <option value="low">Low – a question</option>
            <option value="normal">Normal</option>
            <option value="high">High – blocking my work</option>
          </select>
        </label>
      </div>
      <label className="bp-field">
        <span>Subject *</span>
        <input
          value={form.subject}
          onChange={set('subject')}
          maxLength={160}
          placeholder="e.g. Payment deducted but plan not upgraded"
          aria-invalid={!!errors.subject}
        />
        {fieldError('subject')}
      </label>
      <label className="bp-field">
        <span>Describe the issue *</span>
        <textarea
          rows={6}
          value={form.message}
          onChange={set('message')}
          maxLength={5000}
          placeholder="What happened, what you expected, and any requirement or project it relates to."
          aria-invalid={!!errors.message}
        />
        <small>{form.message.length}/5000</small>
        {fieldError('message')}
      </label>
      <p className="sp-muted sp-small">Please don&apos;t share passwords, OTPs or full card or bank details.</p>
      <div className="sp-actions">
        <button type="button" className="rp-btn-outline" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="rp-btn-gold" disabled={busy}>
          {busy ? 'Submitting…' : 'Submit ticket'}
        </button>
      </div>
    </form>
  );
}

function TicketDetail({ id, onChanged, onBack }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    let active = true;
    supportApi
      .get(id)
      .then((res) => {
        if (!active) return;
        setData(res);
        setError('');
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
      const res = await supportApi.reply(id, reply.trim());
      setData((d) => ({ ticket: { ...d.ticket, ...res.ticket }, messages: [...d.messages, res.message] }));
      setReply('');
      onChanged(res.ticket);
    } catch (err) {
      setError(errorText(err, 'Could not send your reply.'));
    } finally {
      setBusy('');
    }
  };

  const close = async () => {
    setBusy('close');
    setError('');
    try {
      const res = await supportApi.close(id);
      setData((d) => ({ ...d, ticket: { ...d.ticket, ...res.ticket } }));
      onChanged(res.ticket);
    } catch (err) {
      setError(errorText(err, 'Could not close the ticket.'));
    } finally {
      setBusy('');
    }
  };

  if (!data) {
    return error ? <div className="rp-alert rp-alert-error">{error}</div> : <p className="sp-muted sp-pad">Loading ticket…</p>;
  }

  const { ticket, messages } = data;
  const closed = ticket.status === 'closed';

  return (
    <div className="sp-detail-inner">
      <div className="sp-detail-head">
        <div>
          <button type="button" className="sp-back" onClick={onBack}>
            ← All tickets
          </button>
          <p className="sp-eyebrow">
            {ticketRef(ticket)} · {CATEGORY_LABEL[ticket.category]}
          </p>
          <h2>{ticket.subject}</h2>
          <div className="sp-tags">
            <Pill meta={STATUS[ticket.status]} />
            <Pill meta={PRIORITY[ticket.priority]} />
            <span className="sp-muted sp-small">Raised {formatDateTime(ticket.created_at)}</span>
          </div>
        </div>
        {!closed && (
          <button type="button" className="rp-btn-outline bp-btn-sm" onClick={close} disabled={busy === 'close'}>
            {busy === 'close' ? 'Closing…' : 'Close ticket'}
          </button>
        )}
      </div>

      {error && <div className="rp-alert rp-alert-error">{error}</div>}
      {ticket.status === 'awaiting_user' && (
        <div className="rp-alert rp-alert-warn">Our team is waiting for your reply.</div>
      )}
      {ticket.status === 'resolved' && (
        <div className="rp-alert rp-alert-success">
          Marked as resolved. If you still need help, just reply and the ticket reopens.
        </div>
      )}

      <Thread messages={messages} viewer="user" />

      {closed ? (
        <p className="sp-closed-note">
          This ticket is closed. Still need help? <Link to="/support?new=1">Raise a new ticket</Link>.
        </p>
      ) : (
        <form className="sp-reply" onSubmit={send}>
          <label className="sp-sr" htmlFor="sp-reply-box">
            Your reply
          </label>
          <textarea
            id="sp-reply-box"
            rows={3}
            value={reply}
            maxLength={5000}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Write a reply…"
          />
          <button type="submit" className="rp-btn-gold" disabled={busy === 'reply' || !reply.trim()}>
            {busy === 'reply' ? 'Sending…' : 'Send reply'}
          </button>
        </form>
      )}
    </div>
  );
}

export default function SupportPage() {
  const { user } = useAuth();
  const Layout = user?.role === 'professional' ? ProfessionalLayout : BusinessLayout;
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('ticket');
  const creating = params.get('new') === '1';
  const prefill = {
    ...(params.get('subject') && { subject: params.get('subject').slice(0, 150) }),
    ...(params.get('message') && { message: params.get('message').slice(0, 4000) }),
    ...(CATEGORIES.some((c) => c.value === params.get('category')) && { category: params.get('category') }),
  };
  const [tickets, setTickets] = useState(null);
  const [filter, setFilter] = useState('active');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    loadMyTickets()
      .then((res) => {
        if (!active) return;
        setTickets(res.tickets || []);
      })
      .catch((err) => active && setError(errorText(err, 'Could not load your tickets.')));
    return () => {
      active = false;
    };
  }, []);

  // Keep the list in step with whatever the detail view changed (read flag, status, last reply).
  const handleChanged = useCallback((ticket) => {
    setTickets((list) => {
      if (!list) return list;
      return list.some((t) => t.id === ticket.id)
        ? list.map((t) => (t.id === ticket.id ? { ...t, ...ticket } : t))
        : [ticket, ...list];
    });
  }, []);

  // Sidebar badge follows the list.
  useEffect(() => {
    if (tickets) setSupportUnread(tickets.filter((t) => t.user_unread).length);
  }, [tickets]);

  const visible = useMemo(() => {
    if (!tickets) return [];
    if (filter === 'active') return tickets.filter((t) => ACTIVE_STATUSES.includes(t.status));
    if (filter === 'done') return tickets.filter((t) => !ACTIVE_STATUSES.includes(t.status));
    return tickets;
  }, [tickets, filter]);

  const counts = useMemo(() => {
    const list = tickets || [];
    const active = list.filter((t) => ACTIVE_STATUSES.includes(t.status)).length;
    return { active, done: list.length - active, all: list.length };
  }, [tickets]);

  const open = (id) => {
    setNotice('');
    setParams({ ticket: id });
  };
  const startNew = () => {
    setNotice('');
    setParams({ new: '1' });
  };
  const backToList = () => setParams({});

  const raisedAs = user?.role === 'professional' ? 'professional' : 'business';
  const showingDetail = Boolean(selectedId || creating);

  return (
    <Layout>
      <section className="bp-hero">
        <div>
          <h1>Help &amp; Support</h1>
          <p>Raise a ticket and track replies from the RightPro team in one place.</p>
        </div>
        <button type="button" className="rp-btn-gold" onClick={startNew}>
          + Raise a ticket
        </button>
      </section>

      {error && <div className="rp-alert rp-alert-error">{error}</div>}
      {notice && <div className="rp-alert rp-alert-success">{notice}</div>}

      <div className={`sp-layout ${showingDetail ? 'has-detail' : ''}`}>
        <section className="bp-panel sp-list-panel" aria-label="My tickets">
          <div className="bp-tabs sp-filter" role="tablist">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                className={filter === f.key ? 'is-active' : ''}
                onClick={() => setFilter(f.key)}
              >
                {f.label} <span>{counts[f.key]}</span>
              </button>
            ))}
          </div>

          {tickets === null ? (
            <p className="sp-muted sp-pad">Loading tickets…</p>
          ) : visible.length === 0 ? (
            <div className="sp-empty">
              <strong>{tickets.length ? 'No tickets here' : 'No tickets yet'}</strong>
              <p>
                {tickets.length
                  ? 'Try another filter.'
                  : 'Have a question or a problem? Raise a ticket and our team will reply.'}
              </p>
              {!tickets.length && (
                <button type="button" className="rp-btn-outline bp-btn-sm" onClick={startNew}>
                  Raise a ticket
                </button>
              )}
            </div>
          ) : (
            <ul className="sp-list">
              {visible.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    className={`sp-item ${t.id === selectedId ? 'is-selected' : ''} ${t.user_unread ? 'is-unread' : ''}`}
                    onClick={() => open(t.id)}
                    aria-current={t.id === selectedId ? 'true' : undefined}
                  >
                    <span className="sp-item-top">
                      <span className="sp-ref">{ticketRef(t)}</span>
                      <span className="sp-time">{timeAgo(t.last_message_at)}</span>
                    </span>
                    <span className="sp-item-subject">
                      {t.user_unread && <span className="sp-dot" aria-label="New reply" />}
                      {t.subject}
                    </span>
                    <span className="sp-item-meta">
                      <Pill meta={STATUS[t.status]} />
                      <span>{CATEGORY_LABEL[t.category]}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bp-panel sp-detail" aria-live="polite">
          {creating ? (
            <NewTicketForm
              raisedAs={raisedAs}
              initial={prefill}
              onCancel={backToList}
              onCreated={(ticket, message) => {
                handleChanged(ticket);
                setFilter('active');
                setNotice(message);
                setParams({ ticket: ticket.id });
              }}
            />
          ) : selectedId ? (
            <TicketDetail key={selectedId} id={selectedId} onChanged={handleChanged} onBack={backToList} />
          ) : (
            <div className="sp-placeholder">
              <h2>How can we help?</h2>
              <p>Pick a ticket on the left to see the conversation, or raise a new one.</p>
              <ul>
                <li>
                  <strong>Instant answers:</strong> tap &ldquo;Ask RightPro AI&rdquo; at the bottom right.
                </li>
                {raisedAs === 'professional' && (
                  <li>
                    <strong>Common questions:</strong> see the <Link to="/professional/help">FAQs</Link>.
                  </li>
                )}
                <li>
                  <strong>Problem with a project:</strong> raise a ticket with the topic &ldquo;Projects &amp; assignments&rdquo;.
                </li>
              </ul>
              <button type="button" className="rp-btn-gold" onClick={startNew}>
                Raise a ticket
              </button>
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
