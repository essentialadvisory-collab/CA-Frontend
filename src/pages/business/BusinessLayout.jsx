import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { authApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import '../../styles/Portal.css';

export default function BusinessLayout({ children }) {
  const { user, logout, switchRole } = useAuth();
  const navigate = useNavigate();
  const [switching, setSwitching] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState('');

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
      setVerifyMsg('Could not send verification email right now.');
    }
  };

  return (
    <div className="rp-portal-shell">
      <header className="rp-portal-header">
        <div className="rp-portal-brand-wrap">
          <Link to="/" className="rp-portal-brand">
            <span>RIGHTPRO</span>
            <span className="rp-portal-pill">Hiring</span>
          </Link>

          <nav className="rp-portal-nav" aria-label="Business portal navigation">
            <NavLink to="/business/dashboard" className={({ isActive }) => `rp-portal-nav-link ${isActive ? 'is-active' : ''}`}>
              My Requirements
            </NavLink>
            <NavLink to="/business/requirements/new" className={({ isActive }) => `rp-portal-nav-link ${isActive ? 'is-active' : ''}`}>
              Post Requirement
            </NavLink>
            <NavLink to="/notifications" className={({ isActive }) => `rp-portal-nav-link ${isActive ? 'is-active' : ''}`}>
              Alerts
            </NavLink>
            <NavLink to="/membership" className={({ isActive }) => `rp-portal-nav-link ${isActive ? 'is-active' : ''}`}>
              Membership
            </NavLink>
            <NavLink to="/settings" className={({ isActive }) => `rp-portal-nav-link ${isActive ? 'is-active' : ''}`}>
              Settings
            </NavLink>
          </nav>
        </div>

        <div className="rp-portal-actions">
          <button type="button" className="rp-btn-gold" style={{ padding: '7px 12px', fontSize: '0.8rem' }} onClick={handleSwitch} disabled={switching}>
            {switching ? 'Switching...' : 'Switch to Work ⇄'}
          </button>
          <span className="rp-portal-user">@{user?.username || user?.full_name}</span>
          <button type="button" className="rp-btn-logout" onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </header>

      <main className="rp-portal-main">
        {user && !user.email_verified && (
          <div className="rp-alert rp-alert-warn">
            <span>
              <strong>Verify your email</strong> ({user.email}) to activate full notifications and earn +5 Trust points.
              {verifyMsg && <div style={{ marginTop: '4px', fontSize: '0.82rem', wordBreak: 'break-all' }}>{verifyMsg}</div>}
            </span>
            <button type="button" className="rp-btn-navy" onClick={handleSendVerify}>
              Send Verification Email
            </button>
          </div>
        )}
        {user && !user.gst_number && !user.gst_exempt && (
          <div className="rp-alert rp-alert-warn">
            <span>
              <strong>Tax Info Reminder:</strong> Update your PAN / GSTIN (or mark GST Exempt).
            </span>
            <Link to="/settings" className="rp-btn-outline">Update Tax Info</Link>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
