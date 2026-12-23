import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { authApi, notificationsApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar, NavIcon } from '../business/portalUi';
import '../../styles/Portal.css';
import '../business/BusinessPortal.css';

/**
 * Sidebar + topbar shell shared by the business (hiring) and professional (work)
 * portals. Each portal passes its own navigation, titles and extras.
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
  const [verifyMsg, setVerifyMsg] = useState('');
  const [unread, setUnread] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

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

  const handleSendVerify = async () => {
    try {
      const res = await authApi.sendVerification();
      setVerifyMsg(res.demoVerifyUrl ? `${res.message} Link: ${res.demoVerifyUrl}` : res.message);
    } catch {
      setVerifyMsg('Could not send the verification email right now.');
    }
  };

  const title = titles[location.pathname] || fallbackTitle;

  return (
    <div className="bp-shell">
      <aside
        className={`bp-sidebar ${menuOpen ? 'is-open' : ''} ${dense ? 'is-dense' : ''}`}
        aria-label={ariaLabel}
      >
        <Link to="/" className="bp-brand" onClick={closeMenu}>
          <span className="bp-brand-mark">R</span>
          <span className="bp-brand-text">
            RIGHTPRO
            <small>{workspaceLabel}</small>
          </span>
        </Link>

        <Link to={profilePath} className="bp-me" onClick={closeMenu}>
          <Avatar user={user} size={42} />
          <span className="bp-me-text">
            <strong>{meTitle}</strong>
            <span>{meSub}</span>
          </span>
        </Link>

        {primaryAction && (
          <NavLink to={primaryAction.to} className="bp-post-btn" onClick={closeMenu}>
            <NavIcon name={primaryAction.icon} />
            {primaryAction.label}
          </NavLink>
        )}

        <nav className="bp-nav">
          {nav.map((group) => (
            <div key={group.heading} className="bp-nav-group">
              <span className="bp-nav-heading">{group.heading}</span>
              {group.items.map((item) => {
                const count = item.badge ? allBadges[item.badge] : 0;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => `bp-nav-link ${isActive ? 'is-active' : ''}`}
                    onClick={closeMenu}
                  >
                    <NavIcon name={item.icon} />
                    <span>{item.label}</span>
                    {count > 0 && <span className="bp-nav-badge">{count > 99 ? '99+' : count}</span>}
                    {item.tag && <span className="bp-nav-tag">{item.tag}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {sidebarPromo}

        <div className="bp-sidebar-foot">
          <button type="button" className="bp-switch" onClick={handleSwitch} disabled={switching}>
            <NavIcon name="swap" />
            <span>
              {switching ? 'Switching…' : switchTo.label}
              <small>{switchTo.hint}</small>
            </span>
          </button>
          <button type="button" className="bp-nav-link bp-logout" onClick={handleLogout}>
            <NavIcon name="logout" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {menuOpen && <button type="button" className="bp-overlay" aria-label="Close menu" onClick={closeMenu} />}

      <div className="bp-main">
        <header className="bp-topbar">
          <button type="button" className="bp-menu-btn" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <NavIcon name="menu" />
          </button>
          <div className="bp-topbar-title">
            <span>{workspaceLabel}</span>
            <strong>{title}</strong>
          </div>
          <div className="bp-topbar-actions">
            {topbarExtra}
            <Link to="/notifications" className="bp-icon-btn" aria-label={`Alerts${unread ? `, ${unread} unread` : ''}`}>
              <NavIcon name="bell" />
              {unread > 0 && <span className="bp-dot">{unread > 9 ? '9+' : unread}</span>}
            </Link>
            <Link to={profilePath} className="bp-topbar-user">
              <Avatar user={user} size={34} />
              <span className="bp-topbar-who">
                <strong>{user?.full_name?.split(' ')[0] || 'Account'}</strong>
                {userSub && <small>{userSub}</small>}
              </span>
            </Link>
          </div>
        </header>

        <main className="bp-content">
          {user && !user.email_verified && (
            <div className="bp-banner">
              <span>
                <strong>Verify your email</strong> ({user.email}) to get alerts and earn +5 trust points.
                {verifyMsg && <em>{verifyMsg}</em>}
              </span>
              <button type="button" className="rp-btn-navy" onClick={handleSendVerify}>
                Send verification email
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
