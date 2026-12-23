import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { authApi, notificationsApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar, NavIcon } from './portalUi';
import '../../styles/Portal.css';
import './BusinessPortal.css';

const NAV = [
  {
    heading: 'Hiring',
    items: [
      { to: '/business/dashboard', label: 'Overview', icon: 'grid' },
      { to: '/business/requirements', label: 'My Requirements', icon: 'file' },
      { to: '/business/proposals', label: 'Proposals & Bids', icon: 'inbox' },
      { to: '/business/engagements', label: 'Hired Professionals', icon: 'handshake' },
    ],
  },
  {
    heading: 'Account',
    items: [
      { to: '/notifications', label: 'Alerts', icon: 'bell', badge: 'unread' },
      { to: '/membership', label: 'Membership & Billing', icon: 'card' },
      { to: '/business/profile', label: 'My Profile', icon: 'user' },
      { to: '/settings', label: 'Settings', icon: 'gear' },
    ],
  },
];

const TITLES = {
  '/business/dashboard': 'Overview',
  '/business/requirements': 'My Requirements',
  '/business/proposals': 'Proposals & Bids',
  '/business/engagements': 'Hired Professionals',
  '/business/profile': 'My Profile',
  '/post-requirement': 'Post a Requirement',
  '/notifications': 'Alerts',
  '/membership': 'Membership & Billing',
  '/settings': 'Settings',
};

export default function BusinessLayout({ children }) {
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

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    logout();
    navigate('/login/business', { replace: true });
  };

  const handleSwitch = async () => {
    setSwitching(true);
    try {
      await switchRole('professional');
      navigate('/professional/dashboard');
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

  const title = TITLES[location.pathname] || 'Business Portal';
  const rating = Number(user?.rating_avg ?? 3).toFixed(1);

  return (
    <div className="bp-shell">
      <aside className={`bp-sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="Business portal navigation">
        <Link to="/" className="bp-brand" onClick={closeMenu}>
          <span className="bp-brand-mark">R</span>
          <span className="bp-brand-text">
            RIGHTPRO
            <small>Hiring workspace</small>
          </span>
        </Link>

        <Link to="/business/profile" className="bp-me" onClick={closeMenu}>
          <Avatar user={user} size={42} />
          <span className="bp-me-text">
            <strong>{user?.company_name || user?.full_name || 'My Business'}</strong>
            <span>
              ★ {rating} · @{user?.username || 'user'}
            </span>
          </span>
        </Link>

        <NavLink to="/post-requirement" className="bp-post-btn" onClick={closeMenu}>
          <NavIcon name="plus" />
          Post a Requirement
        </NavLink>

        <nav className="bp-nav">
          {NAV.map((group) => (
            <div key={group.heading} className="bp-nav-group">
              <span className="bp-nav-heading">{group.heading}</span>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `bp-nav-link ${isActive ? 'is-active' : ''}`}
                  onClick={closeMenu}
                >
                  <NavIcon name={item.icon} />
                  <span>{item.label}</span>
                  {item.badge === 'unread' && unread > 0 && <span className="bp-nav-badge">{unread}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="bp-sidebar-foot">
          <button type="button" className="bp-switch" onClick={handleSwitch} disabled={switching}>
            <NavIcon name="swap" />
            <span>
              {switching ? 'Switching…' : 'Switch to Work mode'}
              <small>Find work as a professional</small>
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
            <span>Hiring workspace</span>
            <strong>{title}</strong>
          </div>
          <div className="bp-topbar-actions">
            <Link to="/notifications" className="bp-icon-btn" aria-label={`Alerts${unread ? `, ${unread} unread` : ''}`}>
              <NavIcon name="bell" />
              {unread > 0 && <span className="bp-dot">{unread > 9 ? '9+' : unread}</span>}
            </Link>
            <Link to="/business/profile" className="bp-topbar-user">
              <Avatar user={user} size={34} />
              <span>{user?.full_name?.split(' ')[0] || 'Account'}</span>
            </Link>
          </div>
        </header>

        <main className="bp-content">
          {user && !user.email_verified && (
            <div className="bp-banner">
              <span>
                <strong>Verify your email</strong> ({user.email}) to get proposal alerts and earn +5 trust points.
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
