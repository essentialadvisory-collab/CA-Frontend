import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { adminApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import '../../styles/Portal.css';
import './AdminLayout.css';

const PAGE_LABELS = {
  '/admin/dashboard': 'Dashboard Overview',
  '/admin/kyc': 'KYC Verification Queue',
  '/admin/users': 'User Management',
  '/admin/categories': 'Service Categories',
  '/admin/requirements': 'Requirements Oversight',
  '/admin/follow-ups': 'Business Follow-ups',
  '/admin/profile-strength': 'Profile Strength Control',
  '/admin/ai-analyst': 'AI Data Analyst & Operations',
  '/admin/support': 'Support Tickets',
};

function SidebarIcon({ name }) {
  switch (name) {
    case 'grid':
      return (
        <svg className="adm-nav-icon" viewBox="0 0 20 20" fill="none">
          <rect x="3" y="3" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
          <rect x="11" y="3" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
          <rect x="3" y="11" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
          <rect x="11" y="11" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    case 'shield':
      return (
        <svg className="adm-nav-icon" viewBox="0 0 20 20" fill="none">
          <path
            d="M10 2.5L4 5V9.5C4 13.3 6.55 16.75 10 17.75C13.45 16.75 16 13.3 16 9.5V5L10 2.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M7.5 10L9.2 11.7L12.7 8.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'users':
      return (
        <svg className="adm-nav-icon" viewBox="0 0 20 20" fill="none">
          <circle cx="8" cy="7" r="2.8" stroke="currentColor" strokeWidth="1.6" />
          <path d="M3.5 16C4 13.6 5.8 12.2 8 12.2C10.2 12.2 12 13.6 12.5 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="14" cy="8" r="2" stroke="currentColor" strokeWidth="1.5" />
          <path d="M13.5 12.5C15.2 12.8 16.4 13.9 16.8 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'layers':
      return (
        <svg className="adm-nav-icon" viewBox="0 0 20 20" fill="none">
          <path d="M10 3L17 6.5L10 10L3 6.5L10 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M3 10L10 13.5L17 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M3 13.5L10 17L17 13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'phone':
      return (
        <svg className="adm-nav-icon" viewBox="0 0 20 20" fill="none">
          <path
            d="M6.2 3.5H4.5C3.9 3.5 3.5 4 3.5 4.6C3.8 11 9 16.2 15.4 16.5C16 16.5 16.5 16.1 16.5 15.5V13.8L13.4 12.6L11.8 14.2C9.6 13.2 6.8 10.4 5.8 8.2L7.4 6.6L6.2 3.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'support':
      return (
        <svg className="adm-nav-icon" viewBox="0 0 20 20" fill="none">
          <path d="M4 9.5V9C4 5.7 6.7 3 10 3C13.3 3 16 5.7 16 9V9.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="3" y="9" width="3" height="5" rx="1.3" stroke="currentColor" strokeWidth="1.6" />
          <rect x="14" y="9" width="3" height="5" rx="1.3" stroke="currentColor" strokeWidth="1.6" />
          <path d="M15.5 14C15.5 15.8 13.6 17 11 17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg className="adm-nav-icon" viewBox="0 0 20 20" fill="none">
          <path d="M5.5 3.5H12L15.5 7V16.5H5.5V3.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M8 10.5H13M8 13.5H11.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export default function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [counts, setCounts] = useState({ pending_kyc: 0, open_requirements: 0, support: 0 });
  const [followUps, setFollowUps] = useState(0);
  const [bannerHidden, setBannerHidden] = useState(false);

  useEffect(() => {
    let active = true;
    adminApi
      .getStats()
      .then((res) => {
        if (active && res?.stats) {
          setCounts({
            pending_kyc: res.stats.pending_kyc ?? 0,
            open_requirements: res.stats.open_requirements ?? 0,
            support: res.stats.unread_support_tickets ?? 0,
          });
        }
      })
      .catch(() => {});
    adminApi
      .getEscalations()
      .then((res) => {
        if (active) setFollowUps(Number(res?.count) || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login/admin', { replace: true });
  };

  const displayName = user?.full_name || 'Admin';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'AD';

  const currentPageLabel = PAGE_LABELS[location.pathname] || 'Admin Control Panel';

  return (
    <div className="adm-shell">
      {sidebarOpen && (
        <div
          className="adm-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`adm-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="adm-sidebar-top">
          <Link to="/admin/dashboard" className="adm-brand" onClick={() => setSidebarOpen(false)}>
            <img className="adm-brand-logo" src="/brand/rightpro-mark-light.png" alt="" width="35" height="40" />
            <div>
              <img className="adm-brand-word" src="/brand/rightpro-wordmark-light.png" alt="RightPro" width="122" height="18" />
              <span className="adm-brand-sub">ADMIN CONSOLE</span>
            </div>
          </Link>

          <div className="adm-nav-group">
            <p className="adm-nav-heading">Operations</p>
            <nav className="adm-nav-list" aria-label="Admin operations">
              <NavLink
                to="/admin/dashboard"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}
              >
                <span className="adm-nav-left">
                  <SidebarIcon name="grid" />
                  <span>Overview</span>
                </span>
              </NavLink>

              <NavLink
                to="/admin/kyc"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}
              >
                <span className="adm-nav-left">
                  <SidebarIcon name="shield" />
                  <span>KYC Verification</span>
                </span>
                {counts.pending_kyc > 0 && (
                  <span className="adm-nav-badge">{counts.pending_kyc}</span>
                )}
              </NavLink>

              <NavLink
                to="/admin/follow-ups"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}
              >
                <span className="adm-nav-left">
                  <SidebarIcon name="phone" />
                  <span>Follow-ups</span>
                </span>
                {followUps > 0 && <span className="adm-nav-badge">{followUps}</span>}
              </NavLink>

              <NavLink
                to="/admin/users"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}
              >
                <span className="adm-nav-left">
                  <SidebarIcon name="users" />
                  <span>User Management</span>
                </span>
              </NavLink>
            </nav>
          </div>

          <div className="adm-nav-group">
            <p className="adm-nav-heading">Marketplace</p>
            <nav className="adm-nav-list" aria-label="Marketplace management">
              <NavLink
                to="/admin/categories"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}
              >
                <span className="adm-nav-left">
                  <SidebarIcon name="layers" />
                  <span>Service Categories</span>
                </span>
              </NavLink>

              <NavLink
                to="/admin/requirements"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}
              >
                <span className="adm-nav-left">
                  <SidebarIcon name="file" />
                  <span>Requirements</span>
                </span>
                {counts.open_requirements > 0 && (
                  <span className="adm-nav-badge">{counts.open_requirements}</span>
                )}
              </NavLink>

              <NavLink
                to="/admin/profile-strength"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}
              >
                <span className="adm-nav-left">
                  <SidebarIcon name="shield" />
                  <span>Profile Strength</span>
                </span>
              </NavLink>
            </nav>
          </div>

          <div className="adm-nav-group">
            <p className="adm-nav-heading">Support</p>
            <nav className="adm-nav-list" aria-label="Support">
              <NavLink
                to="/admin/support"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}
              >
                <span className="adm-nav-left">
                  <SidebarIcon name="support" />
                  <span>Support Tickets</span>
                </span>
                {counts.support > 0 && (
                  <span className="adm-nav-badge" aria-label={`${counts.support} tickets need a reply`}>
                    {counts.support}
                  </span>
                )}
              </NavLink>
            </nav>
          </div>

          <div className="adm-nav-group">
            <p className="adm-nav-heading">Intelligence</p>
            <nav className="adm-nav-list" aria-label="AI operations">
              <NavLink
                to="/admin/ai-analyst"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}
              >
                <span className="adm-nav-left">
                  <SidebarIcon name="grid" />
                  <span>AI Data Analyst</span>
                </span>
              </NavLink>
            </nav>
          </div>
        </div>

        <div className="adm-sidebar-bottom">
          <div className="adm-user-card">
            <div className="adm-avatar">{initials}</div>
            <div className="adm-user-meta">
              <strong>{displayName}</strong>
              <span>{user?.email || 'Administrator'}</span>
            </div>
          </div>
          <button type="button" className="adm-logout-btn" onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </aside>

      <div className="adm-workspace">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-menu-btn"
              onClick={() => setSidebarOpen((p) => !p)}
              aria-label="Toggle admin sidebar"
            >
              <span />
              <span />
              <span />
            </button>
            <div className="adm-topbar-crumbs">
              Admin Console / <strong>{currentPageLabel}</strong>
            </div>
          </div>
          <span className="rp-badge badge-gold">Admin Session</span>
        </header>

        <main className="adm-content">
          {followUps > 0 && !bannerHidden && location.pathname !== '/admin/follow-ups' && (
            <div className="adm-followup-banner" role="alert">
              <span>
                <strong>{followUps}</strong> business{followUps === 1 ? '' : 'es'} need a follow-up call.
              </span>
              <span className="adm-followup-actions">
                <Link to="/admin/follow-ups" className="rp-btn-gold">
                  View list
                </Link>
                <button type="button" className="rp-btn-outline" onClick={() => setBannerHidden(true)}>
                  Later
                </button>
              </span>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
