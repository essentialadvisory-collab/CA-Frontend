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
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" {...STROKE} />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18" {...STROKE} />
    </>
  ),
  gavel: (
    <>
      <path d="M14.5 4.5l5 5M12 7l5 5M13.2 5.8l5 5-2.4 2.4-5-5z" {...STROKE} />
      <path d="M11.5 10.5L4 18a1.4 1.4 0 0 0 2 2l7.5-7.5M4 21h9" {...STROKE} />
    </>
  ),
  folder: (
    <>
      <path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" {...STROKE} />
      <path d="M9 13.5l2 2 4-4" {...STROKE} />
    </>
  ),
  chat: (
    <>
      <path d="M4 5.5h16v10.5H9.5L5 20v-4H4z" {...STROKE} />
      <path d="M8 9.5h8M8 12.5h5" {...STROKE} />
    </>
  ),
  layers: (
    <>
      <path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8z" {...STROKE} />
      <path d="M3.5 12l8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5" {...STROKE} />
    </>
  ),
  wallet: (
    <>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3" {...STROKE} />
      <rect x="4" y="8" width="16.5" height="11.5" rx="2" {...STROKE} />
      <path d="M16 13.8h1.5" {...STROKE} />
    </>
  ),
  bookmark: <path d="M6.5 4h11v16.5l-5.5-4-5.5 4z" {...STROKE} />,
  chart: (
    <>
      <path d="M4 4v16h16" {...STROKE} />
      <path d="M8 15l3.5-4 3 2.5L20 7" {...STROKE} />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="8.5" {...STROKE} />
      <path d="M9.6 9.5a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6M12 16.8v.2" {...STROKE} />
    </>
  ),
  crown: <path d="M4 8l4 4 4-6 4 6 4-4-1.5 10h-13zM5.5 20h13" {...STROKE} />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" {...STROKE} />
      <path d="M16 16l4 4" {...STROKE} />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z" {...STROKE} />
      <circle cx="12" cy="10" r="2.3" {...STROKE} />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" {...STROKE} />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" {...STROKE} />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" {...STROKE} />
      <path d="M8 10.5V8a4 4 0 0 1 7.7-1.5" {...STROKE} />
    </>
  ),
  chevron: <path d="M7 10l5 5 5-5" {...STROKE} />,
  sparkle: (
    <>
      <path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z" {...STROKE} />
      <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" {...STROKE} />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.5l7 2.8v5.2c0 4.3-3 8-7 9-4-1-7-4.7-7-9V6.3z" {...STROKE} />
      <path d="M9 12.2l2.1 2.1 3.9-4.1" {...STROKE} />
    </>
  ),
  headset: (
    <>
      <path d="M4.5 13v-1.5a7.5 7.5 0 0 1 15 0V13" {...STROKE} />
      <rect x="3.5" y="12.5" width="4" height="6" rx="1.6" {...STROKE} />
      <rect x="16.5" y="12.5" width="4" height="6" rx="1.6" {...STROKE} />
      <path d="M18.5 18.5c0 1.4-1.8 2.3-4.5 2.3" {...STROKE} />
    </>
  ),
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

/**
 * Approved profile photo if there is one, otherwise the user's initials.
 * Uses a ready link when the server sent one (user.profile_photo_url or photoUrl), else asks
 * for a signed link (cached in lib/api). A link that fails to load falls back to initials.
 */
export function Avatar({ user, size = 40, photoUrl }) {
  const [fetched, setFetched] = useState({ path: '', url: '' });
  const [broken, setBroken] = useState('');
  const direct = photoUrl ?? user?.profile_photo_url ?? '';
  const photoPath = !direct && user?.profile_photo_status !== 'rejected' ? user?.profile_photo_path || '' : '';

  useEffect(() => {
    if (!photoPath) return undefined;
    let active = true;
    getSignedUrl(photoPath)
      .then((u) => {
        if (active) setFetched({ path: photoPath, url: u || '' });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [photoPath]);

  const src = direct || (fetched.path === photoPath ? fetched.url : '');
  return (
    <span className="bp-avatar" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">
      {src && broken !== src ? <img src={src} alt="" onError={() => setBroken(src)} /> : initialsOf(user?.full_name)}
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
