import { useState } from 'react';
import { Link } from 'react-router-dom';
import { businessStrength } from './businessData';

/*
 * Business profile strength (weights set by RightPro admin). Everything is optional: the panel
 * and the occasional pop-up only explain why a fuller profile gets better quotes.
 */

export function BusinessStrengthPanel({ user, title = 'Profile strength' }) {
  const s = businessStrength(user);
  if (!s) return null;
  return (
    <section className="bp-panel bp-strength">
      <div className="bp-panel-head">
        <h2>{title}</h2>
        <span className="bp-pct">{s.percent}% complete</span>
      </div>
      <div
        className="bp-progress"
        role="progressbar"
        aria-label="Profile strength"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={s.percent}
      >
        <div style={{ width: `${s.percent}%` }} />
      </div>
      <p className="bp-muted">
        All optional. A fuller profile helps service providers understand your business before they quote.
      </p>
      <ul className="bp-checklist">
        {s.items.map((item) => (
          <li key={item.key} className={item.done ? 'is-done' : ''}>
            <span className="bp-check" aria-hidden="true">
              {item.done ? '✓' : ''}
            </span>
            <span className="bp-strength-text">
              {item.done ? <span>{item.label}</span> : <Link to={item.to}>{item.label}</Link>}
              {!item.done && item.hint && <small className="bp-muted bp-block">{item.hint}</small>}
            </span>
            <span className="bp-strength-pts">{item.points}%</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const PROMPT_KEY = 'rightpro_biz_strength_prompt';
const PROMPT_EVERY_MS = 3 * 24 * 3600e3; // at most once every 3 days

function promptDue(user) {
  const s = businessStrength(user);
  if (!s || s.percent >= 80) return false;
  try {
    const last = Number(localStorage.getItem(`${PROMPT_KEY}:${user.id}`) || 0);
    return Date.now() - last > PROMPT_EVERY_MS;
  } catch {
    return false;
  }
}

/** Gentle, dismissible nudge for businesses whose profile is under 80%. */
export function BusinessStrengthPrompt({ user }) {
  const [open, setOpen] = useState(() => promptDue(user));
  if (!open) return null;
  const s = businessStrength(user);
  const missing = s.items.filter((i) => !i.done).slice(0, 4);
  const dismiss = () => {
    try {
      localStorage.setItem(`${PROMPT_KEY}:${user.id}`, String(Date.now()));
    } catch {
      // private mode: the prompt simply shows again next visit
    }
    setOpen(false);
  };
  return (
    <div className="bp-drawer-backdrop bp-center" role="presentation" onClick={(e) => e.target === e.currentTarget && dismiss()}>
      <div className="bp-dialog" role="dialog" aria-modal="true" aria-labelledby="bp-strength-title">
        <h2 id="bp-strength-title">Help providers understand your business</h2>
        <p className="bp-muted">
          Your profile is {s.percent}% complete. Professionals read it before they quote, so a few more details
          usually mean sharper, better-priced proposals. It&apos;s optional.
        </p>
        <ul className="bp-checklist">
          {missing.map((item) => (
            <li key={item.key}>
              <span className="bp-check" aria-hidden="true" />
              <span>
                {item.label} <small className="bp-muted">(+{item.points}%)</small>
              </span>
            </li>
          ))}
        </ul>
        <div className="bp-dialog-actions">
          <button type="button" className="rp-btn-outline" onClick={dismiss}>
            Maybe later
          </button>
          <Link to="/business/profile" className="rp-btn-gold" onClick={dismiss}>
            Update profile
          </Link>
        </div>
      </div>
    </div>
  );
}
