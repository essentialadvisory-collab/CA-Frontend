import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { adminApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { canAccess, PATH_PERMISSION } from './adminAccess';
import '../../styles/Portal.css';
import './AdminLayout.css';

const NAV_GROUPS = [
  {
    heading: 'Operations',
    items: [
      { to: '/admin/dashboard', label: 'Overview', icon: 'grid' },
      { to: '/admin/kyc', label: 'KYC Verification', icon: 'shield', badge: 'kyc' },
      { to: '/admin/follow-ups', label: 'Follow-ups', icon: 'phone', badge: 'followUps' },
      { to: '/admin/users', label: 'User Management', icon: 'users' },
    ],
  },
  {
    heading: 'Marketplace',
    items: [
      { to: '/admin/categories', label: 'Service Categories', icon: 'layers' },
      { to: '/admin/requirements', label: 'Requirements', icon: 'file', badge: 'requirements' },
      { to: '/admin/profile-strength', label: 'Profile Strength', icon: 'shield' },
    ],
  },
  {
    heading: 'Revenue & Growth',
    items: [
      { to: '/admin/revenue', label: 'Revenue', icon: 'rupee' },
      { to: '/admin/promo-codes', label: 'Promo Codes', icon: 'tag' },
      { to: '/admin/broadcast', label: 'Broadcast Message', icon: 'megaphone' },
    ],
  },
  {
    heading: 'Support',
    items: [
      { to: '/admin/support', label: 'Support Tickets', icon: 'support', badge: 'support' },
      { to: '/admin/disputes', label: 'Disputes', icon: 'alert', badge: 'disputes' },
    ],
  },
  {
    heading: 'Admin',
    items: [
      { to: '/admin/team', label: 'Team & Roles', icon: 'users' },
      { to: '/admin/settings', label: 'Settings', icon: 'gear' },
      { to: '/admin/ai-analyst', label: 'AI Data Analyst', icon: 'grid' },
    ],
  },
];

const PAGE_LABELS = {
  '/admin/dashboard': 'Dashboard Overview',
  '/admin/kyc': 'KYC Verification Queue',
  '/admin/users': 'User Management',
  '/admin/categories': 'Service Categories',
  '/admin/requirements': 'Requirements Oversight',
  '/admin/follow-ups': 'Business Follow-ups',
  '/admin/disputes': 'Disputes',
  '/admin/revenue': 'Revenue',
  '/admin/promo-codes': 'Promo Codes',
  '/admin/broadcast': 'Broadcast Message',
  '/admin/team': 'Team & Roles',
  '/admin/settings': 'Platform Settings',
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
    case 'rupee':
      return (
        <svg className="adm-nav-icon" viewBox="0 0 20 20" fill="none">
          <path d="M6 4H14M6 7.5H14M6 4C9.5 4 11 5.6 11 7.5C11 9.4 9.5 11 6 11L12.5 16.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'tag':
      return (
        <svg className="adm-nav-icon" viewBox="0 0 20 20" fill="none">
          <path d="M3.5 10.2V4.5C3.5 3.95 3.95 3.5 4.5 3.5H10.2L16.5 9.8L9.8 16.5L3.5 10.2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="7.2" cy="7.2" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'megaphone':
      return (
        <svg className="adm-nav-icon" viewBox="0 0 20 20" fill="none">
          <path d="M3.5 8V12H6L12.5 15.5V4.5L6 8H3.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M15 8C15.8 8.6 15.8 11.4 15 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'alert':
      return (
        <svg className="adm-nav-icon" viewBox="0 0 20 20" fill="none">
          <path d="M10 3L17.5 16H2.5L10 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M10 8V11.5M10 13.8V14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'gear':
      return (
        <svg className="adm-nav-icon" viewBox="0 0 20 20" fill="none">
          <circle cx="10" cy="10" r="2.6" stroke="currentColor" strokeWidth="1.6" />
          <path d="M10 2.8V5M10 15V17.2M2.8 10H5M15 10H17.2M4.9 4.9L6.5 6.5M13.5 13.5L15.1 15.1M4.9 15.1L6.5 13.5M13.5 6.5L15.1 4.9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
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
  const [counts, setCounts] = useState({ pending_kyc: 0, open_requirements: 0, support: 0, disputes: 0 });
  const [followUps, setFollowUps] = useState(0);
  const [bannerHidden, setBannerHidden] = useState(false);
  const canFollowUps = canAccess(user, 'requirements');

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
            disputes: res.stats.open_disputes ?? 0,
          });
        }
      })
      .catch(() => {});
    if (canFollowUps) {
      adminApi
        .getEscalations()
        .then((res) => {
          if (active) setFollowUps(Number(res?.count) || 0);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [location.pathname, canFollowUps]);

  const badges = {
    kyc: counts.pending_kyc,
    followUps,
    requirements: counts.open_requirements,
    support: counts.support,
    disputes: counts.disputes,
  };
  // Keep the current page's link visible when the sidebar list is longer than the screen.
  useEffect(() => {
    document.querySelector('.adm-nav-link.is-active')?.scrollIntoView({ block: 'nearest' });
  }, [location.pathname]);

  const pagePermission = PATH_PERMISSION[location.pathname];
  const allowed = canAccess(user, pagePermission);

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

          {NAV_GROUPS.map((group) => {
            const items = group.items.filter((it) => canAccess(user, PATH_PERMISSION[it.to]));
            if (items.length === 0) return null;
            return (
              <div className="adm-nav-group" key={group.heading}>
                <p className="adm-nav-heading">{group.heading}</p>
                <nav className="adm-nav-list" aria-label={group.heading}>
                  {items.map((it) => {
                    const badge = it.badge ? badges[it.badge] : 0;
                    return (
                      <NavLink
                        key={it.to}
                        to={it.to}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}
                      >
                        <span className="adm-nav-left">
                          <SidebarIcon name={it.icon} />
                          <span>{it.label}</span>
                        </span>
                        {badge > 0 && <span className="adm-nav-badge">{badge}</span>}
                      </NavLink>
                    );
                  })}
                </nav>
              </div>
            );
          })}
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
          {canFollowUps && followUps > 0 && !bannerHidden && location.pathname !== '/admin/follow-ups' && (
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
          {allowed ? (
            children
          ) : (
            <div className="rp-card-box adm-no-access" role="alert">
              <h2>You don&apos;t have access to this area</h2>
              <p>Your admin role doesn&apos;t include it. Ask the super admin to add it in Team &amp; Roles.</p>
              <Link to="/admin/dashboard" className="rp-btn-navy">
                Back to overview
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
