import { useEffect, useState } from 'react';
import { getSignedUrl } from '../../lib/api';

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

const ICONS = {
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" {...STROKE} />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" {...STROKE} />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" {...STROKE} />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" {...STROKE} />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" {...STROKE} />,
  file: (
    <>
      <path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z" {...STROKE} />
      <path d="M14 3.5v5h5M8.5 13h7M8.5 16.5h5" {...STROKE} />
    </>
  ),
  inbox: (
    <>
      <path d="M4 13.5l2.2-7.2A2 2 0 0 1 8.1 5h7.8a2 2 0 0 1 1.9 1.3L20 13.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" {...STROKE} />
      <path d="M4 13.5h4.5l1.5 2.5h4l1.5-2.5H20" {...STROKE} />
    </>
  ),
  handshake: (
    <>
      <circle cx="9" cy="8" r="3" {...STROKE} />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" {...STROKE} />
      <path d="M16 11l2 2 3.5-4" {...STROKE} />
    </>
  ),
  bell: (
    <>
      <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" {...STROKE} />
      <path d="M10 20a2 2 0 0 0 4 0" {...STROKE} />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" {...STROKE} />
      <path d="M3 10h18M7 15h3" {...STROKE} />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.5" {...STROKE} />
      <path d="M5 20a7 7 0 0 1 14 0" {...STROKE} />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" {...STROKE} />
      <path d="M12 2.5v2.5M12 19v2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M2.5 12H5M19 12h2.5M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8" {...STROKE} />
    </>
  ),
  swap: <path d="M7 7h12l-3-3M17 17H5l3 3" {...STROKE} />,
  logout: (
    <>
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" {...STROKE} />
      <path d="M10 17l5-5-5-5M15 12H4" {...STROKE} />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" {...STROKE} />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" {...STROKE} />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" {...STROKE} />
      <path d="M12 7.5V12l3 2" {...STROKE} />
    </>
  ),
  star: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z" {...STROKE} />,
  rupee: <path d="M7 5h10M7 9h10M7 5c5 0 7 1.5 7 4s-2 4-7 4l7 6" {...STROKE} />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" {...STROKE} />,
};

export function NavIcon({ name, size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

function initialsOf(name = '') {
  return (
    String(name)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'R'
  );
}

/** Approved profile photo if there is one, otherwise the user's initials. */
export function Avatar({ user, size = 40 }) {
  const [url, setUrl] = useState('');
  const approvedPath = user?.profile_photo_status === 'approved' ? user.profile_photo_path : '';

  useEffect(() => {
    if (!approvedPath) return undefined;
    let active = true;
    getSignedUrl(approvedPath)
      .then((u) => {
        if (active) setUrl(u);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [approvedPath]);

  return (
    <span className="bp-avatar" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">
      {approvedPath && url ? <img src={url} alt="" /> : initialsOf(user?.full_name)}
    </span>
  );
}

/** Coloured status pill for requirements, proposals and engagements. */
export function StatusPill({ status }) {
  const map = {
    open: ['Open', 'blue'],
    in_progress: ['In progress', 'gold'],
    completed: ['Completed', 'green'],
    cancelled: ['Cancelled', 'grey'],
    expired: ['Expired', 'grey'],
    draft: ['Draft', 'grey'],
    submitted: ['New bid', 'blue'],
    shortlisted: ['Shortlisted', 'gold'],
    accepted: ['Hired', 'green'],
    rejected: ['Declined', 'grey'],
    active: ['Active', 'blue'],
    delivered: ['Delivered', 'gold'],
    disputed: ['Disputed', 'red'],
  };
  const [label, tone] = map[status] || [status || '—', 'grey'];
  return <span className={`bp-pill bp-pill-${tone}`}>{label}</span>;
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="bp-empty">
      <span className="bp-empty-icon" aria-hidden="true">
        <NavIcon name="file" size={26} />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}
