import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { notificationsApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar, NavIcon } from '../business/portalUi';
import '../../styles/Portal.css';
import '../business/BusinessPortal.css';
import VerifyEmailDialog from './VerifyEmailDialog';
import { markVerifyPromptSeen, shouldShowVerifyPrompt, useEmailVerification } from './emailVerification';
import './PortalShell.css';

const PIN_KEY = 'rightpro_sidebar_pinned';
const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

const readPinned = () => {
  try {
    return localStorage.getItem(PIN_KEY) === '1';
  } catch {
    return false;
  }
};

/** "Search workspace" box: jumps to any page of the portal. Ctrl/⌘ + K focuses it. */
function WorkspaceSearch({ items }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = term
      ? items.filter((i) => `${i.label} ${i.group || ''}`.toLowerCase().includes(term))
      : items;
    return list.slice(0, 8);
  }, [items, q]);

  const go = (item) => {
    if (!item) return;
    setQ('');
    setOpen(false);
    inputRef.current?.blur();
    navigate(item.to);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      go(results[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div className="ps-search">
      <NavIcon name="search" size={18} />
      <input
        ref={inputRef}
        type="search"
        value={q}
        placeholder="Search workspace"
        aria-label="Search workspace pages"
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls="ps-search-list"
        aria-activedescendant={open && results[active] ? `ps-search-${active}` : undefined}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
      />
      <kbd aria-hidden="true">{IS_MAC ? '⌘K' : 'Ctrl K'}</kbd>
      {open && (
        <ul className="ps-search-list" id="ps-search-list" role="listbox">
          {results.length === 0 ? (
            <li className="ps-search-empty">No page matches &ldquo;{q}&rdquo;</li>
          ) : (
            results.map((item, i) => (
              <li
                key={item.to}
                id={`ps-search-${i}`}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'is-active' : ''}
                onMouseDown={(e) => {
                  e.preventDefault();
                  go(item);
                }}
                onMouseEnter={() => setActive(i)}
              >
                <NavIcon name={item.icon || 'file'} size={17} />
                <span>{item.label}</span>
                {item.group && <small>{item.group}</small>}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

/** Avatar button with an account dropdown (profile, settings, billing, alerts, support, log out). */
function UserMenu({ user, subtitle, profilePath, switchTo, onSwitch, switching, onLogout }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Close after navigating.
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setOpen(false);
  }

  const onMenuKey = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = [...wrapRef.current.querySelectorAll('[role="menuitem"]')];
    const i = items.indexOf(document.activeElement);
    const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  const links = [
    { to: profilePath, label: 'My Profile', icon: 'user' },
    { to: '/settings', label: 'Account Settings', icon: 'gear' },
    { to: '/membership', label: 'Membership & Billing', icon: 'card' },
    { to: '/notifications', label: 'Alerts', icon: 'bell' },
    { to: '/support', label: 'Help & Support', icon: 'headset' },
  ];

  return (
    <div className="ps-user" ref={wrapRef}>
      <button
        ref={btnRef}
        type="button"
        className="ps-user-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault();
            setOpen(true);
            requestAnimationFrame(() => wrapRef.current?.querySelector('[role="menuitem"]')?.focus());
          }
        }}
      >
        <Avatar user={user} size={38} />
        <span className="ps-user-who">
          <strong>{user?.full_name || 'Account'}</strong>
          <small>{subtitle}</small>
        </span>
        <NavIcon name="chevron" size={18} />
      </button>
      {open && (
        <div className="ps-user-menu" role="menu" aria-label="Account" onKeyDown={onMenuKey}>
          <div className="ps-user-head">
            <strong>{user?.full_name}</strong>
            <span>{user?.email}</span>
          </div>
          {links.map((l) => (
            <Link key={l.to} to={l.to} role="menuitem" className="ps-user-item">
              <NavIcon name={l.icon} size={18} />
              {l.label}
            </Link>
          ))}
          <div className="ps-user-sep" />
          {switchTo && (
            <button type="button" role="menuitem" className="ps-user-item" onClick={onSwitch} disabled={switching}>
              <NavIcon name="swap" size={18} />
              {switching ? 'Switching…' : switchTo.label}
            </button>
          )}
          <button type="button" role="menuitem" className="ps-user-item is-danger" onClick={onLogout}>
            <NavIcon name="logout" size={18} />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Sidebar + topbar shell shared by the business (hiring) and professional (work)
 * portals. Each portal passes its own navigation, titles and extras.
 *
 * Desktop: the sidebar rests as an icon rail and expands on hover or keyboard focus;
 * "Pin sidebar" keeps it open (remembered per browser). Mobile: slide-in drawer.
 */
export default function PortalShell({
  ariaLabel,
  workspaceLabel,
  nav,
  titles,
  fallbackTitle,
  profilePath,
  meTitle,
  meSub,
  userSub,
  primaryAction,
  sidebarPromo,
  topbarExtra,
  topbarStats = [],
  badges = {},
  switchTo,
  loginPath,
  dense = false,
  children,
}) {
  const { user, logout, switchRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [switching, setSwitching] = useState(false);
  const verify = useEmailVerification();
  const [verifyPromptOpen, setVerifyPromptOpen] = useState(() => shouldShowVerifyPrompt(user));
  const [unread, setUnread] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pinned, setPinned] = useState(readPinned);

  // Refresh the unread alerts count whenever the page changes.
  useEffect(() => {
    let active = true;
    notificationsApi
      .list()
      .then((res) => {
        if (active) setUnread(res.unreadCount || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const allBadges = { unread, ...badges };
  const closeMenu = () => setMenuOpen(false);

  const togglePin = () => {
    const next = !pinned;
    setPinned(next);
    try {
      localStorage.setItem(PIN_KEY, next ? '1' : '0');
    } catch {
      /* private mode: keep it for this session only */
    }
  };

  const handleLogout = () => {
    logout();
    navigate(loginPath, { replace: true });
  };

  const handleSwitch = async () => {
    setSwitching(true);
    try {
      await switchRole(switchTo.mode);
      navigate(switchTo.path);
    } finally {
      setSwitching(false);
    }
  };

  // The verify-email pop-up shows once per session: remember it as soon as it's shown.
  const showVerifyPrompt = verifyPromptOpen && verify.needsVerify;
  useEffect(() => {
    if (showVerifyPrompt) markVerifyPromptSeen(user);
  }, [showVerifyPrompt, user]);

  const title = titles[location.pathname] || fallbackTitle;

  const searchItems = useMemo(() => {
    const seen = new Set();
    const list = [];
    const add = (item) => {
      if (!item?.to || seen.has(item.to)) return;
      seen.add(item.to);
      list.push(item);
    };
    if (primaryAction) add({ ...primaryAction, group: 'Action' });
    nav.forEach((g) => g.items.forEach((i) => add({ ...i, group: g.heading })));
    add({ to: '/notifications', label: 'Alerts', icon: 'bell', group: 'Account' });
    add({ to: '/support', label: 'Help & Support', icon: 'headset', group: 'Account' });
    return list;
  }, [nav, primaryAction]);

  const pageIcon = searchItems.find((i) => i.to === location.pathname)?.icon || 'grid';

  return (
    <div className={`bp-shell ps-shell ${pinned ? 'is-pinned' : ''}`}>
      <aside
        id="portal-sidebar"
        className={`bp-sidebar ps-sidebar ${menuOpen ? 'is-open' : ''} ${dense ? 'is-dense' : ''}`}
        aria-label={ariaLabel}
      >
        <Link to="/" className="bp-brand ps-brand" onClick={closeMenu} aria-label="RightPro home">
          <img className="ps-brand-mark" src="/brand/rightpro-mark-light.png" alt="" width="35" height="40" />
          <span className="bp-brand-text ps-label">
            <img className="ps-brand-word" src="/brand/rightpro-wordmark-light.png" alt="RightPro" width="122" height="18" />
            <small>{workspaceLabel}</small>
          </span>
        </Link>

        <div className="ps-scroll">
          <Link to={profilePath} className="bp-me" onClick={closeMenu} title={meTitle} aria-label={`${meTitle}: my profile`}>
            <Avatar user={user} size={40} />
            <span className="bp-me-text ps-label">
              <strong>{meTitle}</strong>
              <span>{meSub}</span>
            </span>
          </Link>

          {primaryAction && (
            <NavLink
              to={primaryAction.to}
              className="bp-post-btn"
              onClick={closeMenu}
              title={primaryAction.label}
              aria-label={primaryAction.label}
            >
              <NavIcon name={primaryAction.icon} />
              <span className="ps-label">{primaryAction.label}</span>
            </NavLink>
          )}

          <nav className="bp-nav">
            {nav.map((group) => (
              <div key={group.heading} className="bp-nav-group">
                <span className="bp-nav-heading">
                  <span className="ps-label">{group.heading}</span>
                </span>
                {group.items.map((item) => {
                  const count = item.badge ? allBadges[item.badge] : 0;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) => `bp-nav-link ${isActive ? 'is-active' : ''}`}
                      onClick={closeMenu}
                      title={item.label}
                      aria-label={count > 0 ? `${item.label}, ${count} new` : item.label}
                    >
                      <span className="ps-icon">
                        <NavIcon name={item.icon} />
                        {count > 0 && <span className="ps-icon-dot" aria-hidden="true" />}
                      </span>
                      <span className="ps-label">{item.label}</span>
                      {count > 0 && (
                        <span className="bp-nav-badge ps-label" aria-hidden="true">
                          {count > 99 ? '99+' : count}
                        </span>
                      )}
                      {item.tag && <span className="bp-nav-tag ps-label">{item.tag}</span>}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>

          {sidebarPromo && <div className="ps-promo">{sidebarPromo}</div>}
        </div>

        <div className="bp-sidebar-foot ps-foot">
          <button
            type="button"
            className="bp-switch"
            onClick={handleSwitch}
            disabled={switching}
            title={switchTo.label}
            aria-label={switchTo.label}
          >
            <NavIcon name="swap" />
            <span className="ps-label">
              {switching ? 'Switching…' : switchTo.label}
              <small>{switchTo.hint}</small>
            </span>
          </button>
          <button
            type="button"
            className="bp-nav-link ps-pin"
            onClick={togglePin}
            aria-pressed={pinned}
            aria-label="Pin sidebar"
            title={pinned ? 'Unpin sidebar' : 'Pin sidebar open'}
          >
            <span className="ps-icon">
              <NavIcon name={pinned ? 'lock' : 'unlock'} />
            </span>
            <span className="ps-label">{pinned ? 'Unpin sidebar' : 'Pin sidebar'}</span>
          </button>
          <button type="button" className="bp-nav-link bp-logout ps-logout" onClick={handleLogout} title="Log out" aria-label="Log out">
            <span className="ps-icon">
              <NavIcon name="logout" />
            </span>
            <span className="ps-label">Log out</span>
          </button>
        </div>
      </aside>

      {menuOpen && <button type="button" className="bp-overlay" aria-label="Close menu" onClick={closeMenu} />}

      <VerifyEmailDialog open={showVerifyPrompt} onClose={() => setVerifyPromptOpen(false)} verify={verify} />

      <div className="bp-main ps-main">
        <header className="bp-topbar ps-topbar">
          <button type="button" className="bp-menu-btn" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <NavIcon name="menu" />
          </button>
          <span className="ps-page-icon" aria-hidden="true">
            <NavIcon name={pageIcon} size={22} />
          </span>
          <div className="bp-topbar-title ps-title">
            <span>{meTitle || workspaceLabel}</span>
            <strong>{title}</strong>
          </div>

          <div className="bp-topbar-actions ps-actions">
            <WorkspaceSearch items={searchItems} />
            {topbarStats.map((s) => (
              <Link key={s.label} to={s.to} className="ps-stat" title={s.hint || s.label}>
                <span className="ps-stat-icon">
                  <NavIcon name={s.icon} size={18} />
                </span>
                <span className="ps-stat-text">
                  <small>{s.label}</small>
                  <strong>{s.value}</strong>
                </span>
              </Link>
            ))}
            {topbarExtra}
            <Link to="/support" className="bp-icon-btn ps-icon-btn" aria-label="Help & Support" title="Help & Support">
              <NavIcon name="headset" />
              {allBadges.support > 0 && <span className="bp-dot">{allBadges.support > 9 ? '9+' : allBadges.support}</span>}
            </Link>
            <Link
              to="/notifications"
              className="bp-icon-btn ps-icon-btn"
              aria-label={`Alerts${unread ? `, ${unread} unread` : ''}`}
              title="Alerts"
            >
              <NavIcon name="bell" />
              {unread > 0 && <span className="bp-dot">{unread > 9 ? '9+' : unread}</span>}
            </Link>
            <UserMenu
              user={user}
              subtitle={userSub || workspaceLabel}
              profilePath={profilePath}
              switchTo={switchTo}
              onSwitch={handleSwitch}
              switching={switching}
              onLogout={handleLogout}
            />
          </div>
        </header>

        <main className="bp-content ps-content">
          {verify.needsVerify && (
            <div className="bp-banner">
              <span>
                <strong>Verify your email</strong> ({user.email}) to get alerts and earn +5 trust points.
                {verify.message && <em role="status">{verify.message}</em>}
                {verify.demoUrl && (
                  <em>
                    <a href={verify.demoUrl}>Open verification link</a>
                  </em>
                )}
              </span>
              <button
                type="button"
                className="rp-btn-navy"
                onClick={verify.send}
                disabled={verify.state === 'sending'}
              >
                {verify.state === 'sending' ? 'Sending…' : verify.state === 'sent' ? 'Resend link' : 'Send verification email'}
              </button>
            </div>
          )}
          {user && !user.gst_number && !user.gst_exempt && location.pathname !== '/settings' && (
            <div className="bp-banner bp-banner-soft">
              <span>
                <strong>Tax info:</strong> add your PAN / GSTIN for invoices, or mark yourself GST exempt.
              </span>
              <Link to="/settings" className="rp-btn-outline">
                Update tax info
              </Link>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
