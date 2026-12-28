import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSignedDocumentUrl, proposalsApi, requirementsApi } from '../../lib/api';
import { NavIcon, StatusPill } from '../business/portalUi';
import {
  errorText,
  formatBudget,
  formatDate,
  formatINR,
  invalidate,
  postedWithinDays,
  timeAgo,
  urgencyLabel,
} from './proData';

/* ---------- Charts ---------- */

/**
 * Donut of parts of a whole. Every segment also appears in the legend with its
 * count, so colour never carries meaning alone.
 */
export function DonutChart({ segments, total, label }) {
  const size = 132;
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const sum = segments.reduce((s, x) => s + x.value, 0);
  const gap = sum > 0 && segments.filter((s) => s.value > 0).length > 1 ? 2 : 0;
  let offset = 0;
  const [hover, setHover] = useState(null);

  return (
    <div className="pp-donut">
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={`${label}: ${total}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef2f7" strokeWidth={stroke} />
        {sum > 0 &&
          segments.map((s) => {
            if (!s.value) return null;
            const len = (s.value / sum) * c;
            const dash = Math.max(len - gap, 0.5);
            const el = (
              <circle
                key={s.key}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={hover === s.key ? stroke + 4 : stroke}
                strokeDasharray={`${dash} ${c - dash}`}
                strokeDashoffset={-offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                onMouseEnter={() => setHover(s.key)}
                onMouseLeave={() => setHover(null)}
              >
                <title>{`${s.label}: ${s.value}`}</title>
              </circle>
            );
            offset += len;
            return el;
          })}
        <text x="50%" y="47%" textAnchor="middle" className="pp-donut-total">
          {total}
        </text>
        <text x="50%" y="62%" textAnchor="middle" className="pp-donut-label">
          {label}
        </text>
      </svg>
      <ul className="pp-legend">
        {segments.map((s) => (
          <li
            key={s.key}
            className={hover === s.key ? 'is-hover' : ''}
            onMouseEnter={() => setHover(s.key)}
            onMouseLeave={() => setHover(null)}
          >
            <span className="pp-swatch" style={{ background: s.color }} aria-hidden="true" />
            <span>{s.label}</span>
            <strong>{s.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Single-series daily line with a hover crosshair and tooltip. */
export function LineChart({ points, valueLabel = 'Bids' }) {
  const [hover, setHover] = useState(null);
  const W = 560;
  const H = 180;
  const pad = { l: 30, r: 12, t: 12, b: 26 };
  const max = Math.max(4, ...points.map((p) => p.count));
  const niceMax = Math.ceil(max / 4) * 4;
  const x = (i) => pad.l + (i * (W - pad.l - pad.r)) / Math.max(points.length - 1, 1);
  const y = (v) => H - pad.b - (v / niceMax) * (H - pad.t - pad.b);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.count).toFixed(1)}`).join(' ');
  const ticks = [0, niceMax / 4, niceMax / 2, (3 * niceMax) / 4, niceMax];
  const fmt = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  // Label every 7th day, plus the last day unless it would crowd the previous label.
  const labelIdx = points
    .map((_, i) => i)
    .filter((i) => i % 7 === 0 || (i === points.length - 1 && i % 7 >= 4));

  const onMove = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const step = (W - pad.l - pad.r) / Math.max(points.length - 1, 1);
    const i = Math.round((px - pad.l) / step);
    setHover(Math.min(points.length - 1, Math.max(0, i)));
  };

  const h = hover != null ? points[hover] : null;

  return (
    <div className="pp-line">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`${valueLabel} per day, last ${points.length} days`}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="pp-grid" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="pp-axis">
              {t}
            </text>
          </g>
        ))}
        {labelIdx.map((i) => (
          <text key={i} x={x(i)} y={H - 6} textAnchor="middle" className="pp-axis">
            {fmt(points[i].date)}
          </text>
        ))}
        <path d={path} className="pp-line-path" />
        {h && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} className="pp-cross" />
            <circle cx={x(hover)} cy={y(h.count)} r="4.5" className="pp-line-dot" />
          </>
        )}
        <rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} fill="transparent" />
      </svg>
      {h && (
        <div className="pp-tip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <span>{fmt(h.date)}</span>
          <strong>
            {h.count} {h.count === 1 ? valueLabel.replace(/s$/, '').toLowerCase() : valueLabel.toLowerCase()}
          </strong>
        </div>
      )}
    </div>
  );
}

/** Circular progress for profile strength. */
export function StrengthRing({ pct, caption }) {
  const size = 128;
  const stroke = 11;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="pp-ring">
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={`Profile strength ${pct}%`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef2f7" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#16a34a"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * c} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="pp-ring-text">
        <strong>
          {pct}
          <small>%</small>
        </strong>
        <span>{caption}</span>
      </div>
    </div>
  );
}

/* ---------- Opportunities ---------- */

const CATEGORY_ICONS = ['file', 'briefcase', 'layers', 'folder'];

export function OpportunityCard({ opp, onOpen, onToggleSave, saving }) {
  const isNew = !opp.my_bid_status && postedWithinDays(opp.created_at, 2);
  const iconName = CATEGORY_ICONS[(opp.category_id || 0) % CATEGORY_ICONS.length];
  return (
    <article className="pp-opp">
      <span className={`pp-opp-icon ${isNew ? 'is-new' : ''}`} aria-hidden="true">
        {isNew ? 'NEW' : <NavIcon name={iconName} size={20} />}
      </span>
      <div className="pp-opp-main">
        <button type="button" className="pp-opp-title" onClick={() => onOpen(opp)}>
          {opp.title}
        </button>
        <p className="pp-opp-meta">
          <span>{opp.category_name || 'General'}</span>
          <span>{[opp.city, opp.state].filter(Boolean).join(', ') || 'Pan-India'}</span>
          <span>{opp.work_mode || 'Online'}</span>
        </p>
        <p className="pp-opp-meta">
          <span>
            Budget: <strong>{formatBudget(opp)}</strong>
          </span>
          <span>
            Required: <strong>{urgencyLabel(opp.urgency)}</strong>
          </span>
          <span>
            {opp.proposals_count ?? 0} {opp.proposals_count === 1 ? 'bid' : 'bids'} so far
          </span>
        </p>
      </div>
      <div className="pp-opp-side">
        <span className="pp-opp-time">Posted {timeAgo(opp.created_at)}</span>
        <span className="pp-match">{opp.match_score}% match</span>
        {opp.my_bid_status && <StatusPill status={opp.my_bid_status} />}
        {opp.status && opp.status !== 'open' && <StatusPill status={opp.status} />}
        <div className="pp-opp-actions">
          {onToggleSave && (
            <button
              type="button"
              className={`pp-save ${opp.is_saved ? 'is-saved' : ''}`}
              onClick={() => onToggleSave(opp)}
              disabled={saving}
              aria-pressed={Boolean(opp.is_saved)}
              aria-label={opp.is_saved ? 'Remove from saved' : 'Save for later'}
              title={opp.is_saved ? 'Saved' : 'Save for later'}
            >
              <NavIcon name="bookmark" size={18} />
            </button>
          )}
          <button type="button" className="rp-btn-outline bp-btn-sm" onClick={() => onOpen(opp)}>
            View details
          </button>
        </div>
      </div>
    </article>
  );
}

/** Side drawer with the full requirement and the bid form. */
export function OpportunityDrawer({ opp, myBid, onClose, onChanged, onToggleSave, saving }) {
  const status = myBid?.status || opp.my_bid_status || null;
  const closed = opp.status && opp.status !== 'open';
  const canBid = !closed && (!status || status === 'submitted');
  const [form, setForm] = useState(() => ({
    quoted_amount: myBid?.quoted_amount ? String(Math.round(myBid.quoted_amount)) : '',
    delivery_days: myBid?.delivery_days ? String(myBid.delivery_days) : '7',
    cover_note: myBid?.cover_note || '',
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [questions, setQuestions] = useState([]);
  const [newQuestion, setNewQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [qMsg, setQMsg] = useState({ ok: true, text: '' });

  useEffect(() => {
    let active = true;
    requirementsApi
      .getQuestions(opp.id)
      .then((res) => {
        if (active) setQuestions(res.questions || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [opp.id]);

  const submitQuestion = async (e) => {
    e.preventDefault();
    const q = newQuestion.trim();
    if (q.length < 5) {
      setQMsg({ ok: false, text: 'Enter at least 5 characters for your question.' });
      return;
    }
    setAsking(true);
    setQMsg({ ok: true, text: '' });
    try {
      const res = await requirementsApi.askQuestion(opp.id, q);
      if (res.question) setQuestions((prev) => [...prev, res.question]);
      setNewQuestion('');
      setQMsg({ ok: true, text: res.message || 'Question posted publicly for the client and all bidders.' });
    } catch (err) {
      setQMsg({ ok: false, text: errorText(err, 'Could not post your question.') });
    } finally {
      setAsking(false);
    }
  };

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const skills = useMemo(() => (Array.isArray(opp.suggested_skills) ? opp.suggested_skills : []), [opp]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const amount = Number(form.quoted_amount);
    if (!amount || amount <= 0) return setError('Enter your fee in rupees.');
    if (form.cover_note.trim().length < 100) {
      return setError(`Please write at least 100 characters explaining how you will do the work (${form.cover_note.trim().length}/100).`);
    }
    setBusy(true);
    try {
      await proposalsApi.create({
        requirement_id: opp.id,
        quoted_amount: amount,
        delivery_days: Number(form.delivery_days) || 7,
        cover_note: form.cover_note.trim(),
      });
      invalidate('matches', 'proposals', 'saved');
      setNotice(status ? 'Your bid has been updated.' : 'Bid submitted. The client has been notified.');
      onChanged?.();
    } catch (err) {
      setError(errorText(err, 'Could not submit your bid. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bp-drawer-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="bp-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Opportunity details"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bp-drawer-head">
          <div>
            {opp.match_score != null && <span className="pp-match">{opp.match_score}% match</span>}
            <h2>{opp.title}</h2>
            <p>
              {opp.category_name || 'General'} · {[opp.city, opp.state].filter(Boolean).join(', ') || 'Pan-India'} ·
              Posted {formatDate(opp.created_at)}
            </p>
          </div>
          <button type="button" className="bp-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="bp-drawer-body">
          <div className="bp-facts">
            <div>
              <span>Budget</span>
              <strong>{formatBudget(opp)}</strong>
            </div>
            <div>
              <span>Required</span>
              <strong>{urgencyLabel(opp.urgency)}</strong>
            </div>
            <div>
              <span>Work mode</span>
              <strong>{opp.work_mode || 'Online'}</strong>
            </div>
            <div>
              <span>Engagement</span>
              <strong>{opp.project_type || 'One-time Project'}</strong>
            </div>
            <div>
              <span>Bids so far</span>
              <strong>{opp.proposals_count ?? 0}</strong>
            </div>
          </div>

          <p className="bp-muted">
            Client: <strong>{opp.business_company || opp.business_name}</strong> · ★ {Number(opp.business_rating || 3).toFixed(1)}
          </p>

          {(opp.business_activities || opp.business_industry || opp.business_size) && (
            <div className="bp-client-card">
              <strong>About the company</strong>
              <div className="bp-client-meta">
                {opp.business_company && <span>{opp.business_company}</span>}
                {opp.business_industry && <span>{opp.business_industry}</span>}
                {opp.business_size && <span>{opp.business_size}</span>}
              </div>
              {opp.business_activities && <p>{opp.business_activities}</p>}
            </div>
          )}

          <h3 className="bp-section-title">Description</h3>
          <p className="bp-pre">{opp.description}</p>

          {opp.scope_of_work && (
            <>
              <h3 className="bp-section-title">Scope of work</h3>
              <p className="bp-pre">{opp.scope_of_work}</p>
            </>
          )}
          {opp.additional_info &&
            !/^original request:/i.test(opp.additional_info.trim()) &&
            opp.additional_info.trim() !== String(opp.description || '').trim() && (
              <>
                <h3 className="bp-section-title">Additional information</h3>
                <p className="bp-pre">{opp.additional_info}</p>
              </>
            )}

          {skills.length > 0 && (
            <div className="bp-tags">
              {skills.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
          )}

          <div className="pp-drawer-tools">
            {opp.document_path && (
              <button type="button" className="rp-btn-outline bp-btn-sm" onClick={() => getSignedDocumentUrl(opp.document_path)}>
                Open attached document
              </button>
            )}
            {onToggleSave && (
              <>
                <button type="button" className="rp-btn-outline bp-btn-sm" onClick={() => onToggleSave(opp)} disabled={saving}>
                  {opp.is_saved ? '★ Saved' : '☆ Save for later'}
                </button>
                {opp.is_saved && (
                  <Link to="/professional/saved" className="bp-link" onClick={onClose} style={{ fontSize: '0.82rem' }}>
                    View Saved Requirements →
                  </Link>
                )}
              </>
            )}
          </div>

          <div className="bp-qa-box">
            <h3 className="bp-section-title" style={{ marginTop: 0 }}>
              Questions &amp; Additional Info <span className="bp-count">{questions.length}</span>
            </h3>
            <p className="bp-muted bp-small" style={{ margin: '2px 0 10px' }}>
              Ask the client for clarification. Questions and replies become part of this post and are visible to all
              bidding service providers.
            </p>
            {questions.length === 0 ? (
              <p className="bp-muted bp-small" style={{ margin: '0 0 10px' }}>
                No questions yet. Ask the first clarifying question below.
              </p>
            ) : (
              <div className="bp-qa-list">
                {questions.map((item) => (
                  <div key={item.id} className="bp-qa-item">
                    <div className="bp-qa-q">
                      <strong>Q:</strong> {item.question}
                      <span className="bp-qa-meta">
                        @{item.asked_by_username || 'professional'} · {timeAgo(item.created_at)}
                      </span>
                    </div>
                    {item.answer ? (
                      <div className="bp-qa-a">
                        <strong>Client reply:</strong> {item.answer}
                      </div>
                    ) : (
                      <div className="bp-qa-pending">Awaiting reply from business</div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {!closed && (
              <form className="bp-qa-form" onSubmit={submitQuestion}>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="Ask about scope, turnover, documents, or deadlines..."
                />
                <div className="bp-qa-foot">
                  <span className={qMsg.ok ? 'bp-muted bp-small' : 'bp-field-error'}>{qMsg.text}</span>
                  <button type="submit" className="rp-btn-navy bp-btn-sm" disabled={asking}>
                    {asking ? 'Posting…' : 'Ask Question'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <h3 className="bp-section-title">{status ? 'Your bid' : 'Place your bid'}</h3>
          {status && (
            <p className="bp-muted">
              Status: <StatusPill status={status} />
              {myBid?.quoted_amount ? ` · ${formatINR(myBid.quoted_amount)} in ${myBid.delivery_days || '—'} days` : ''}
            </p>
          )}

          {error && <div className="rp-alert rp-alert-error">{error}</div>}
          {notice && <div className="rp-alert rp-alert-success">{notice}</div>}

          {canBid ? (
            <form className="pp-bid-form" onSubmit={submit}>
              <div className="bp-form-grid">
                <label className="bp-field">
                  <span>Your fee (₹)</span>
                  <input
                    type="number"
                    min="1"
                    inputMode="numeric"
                    value={form.quoted_amount}
                    onChange={(e) => setForm((f) => ({ ...f, quoted_amount: e.target.value }))}
                    placeholder="e.g. 25000"
                    required
                  />
                </label>
                <label className="bp-field">
                  <span>Delivery time (days)</span>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={form.delivery_days}
                    onChange={(e) => setForm((f) => ({ ...f, delivery_days: e.target.value }))}
                  />
                </label>
              </div>
              <label className="bp-field">
                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span>How you will do the work *</span>
                  <small style={{ fontWeight: 700, color: form.cover_note.trim().length >= 100 ? '#16a34a' : '#b45309' }}>
                    {form.cover_note.trim().length}/100 min characters{form.cover_note.trim().length >= 100 ? ' ✓' : ''}
                  </small>
                </span>
                <textarea
                  rows={5}
                  minLength={100}
                  maxLength={2000}
                  value={form.cover_note}
                  onChange={(e) => setForm((f) => ({ ...f, cover_note: e.target.value }))}
                  placeholder="Write at least 100 characters: your approach, relevant experience, and what the client will receive."
                  required
                />
              </label>
              <div className="bp-dialog-actions">
                <button type="button" className="rp-btn-outline" onClick={onClose}>
                  Close
                </button>
                <button type="submit" className="rp-btn-gold" disabled={busy}>
                  {busy ? 'Submitting…' : status ? 'Update bid' : 'Submit bid'}
                </button>
              </div>
            </form>
          ) : (
            <p className="bp-muted">
              {closed && !status
                ? 'This requirement is no longer accepting bids.'
                : status === 'shortlisted'
                ? 'The client has shortlisted you. Your bid is locked while they decide.'
                : status === 'accepted'
                ? 'You were hired for this requirement. Track it under Active Projects.'
                : 'This bid is closed.'}
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}

/* ---------- Projects ---------- */

const STAGES = [
  { key: 'active', label: 'Hired' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'completed', label: 'Completed' },
];

export function ProjectStages({ status }) {
  const idx = STAGES.findIndex((s) => s.key === status);
  return (
    <ol className="bp-stage">
      {STAGES.map((s, i) => (
        <li key={s.key} className={idx >= i ? 'is-done' : ''}>
          <span />
          {s.label}
        </li>
      ))}
    </ol>
  );
}
