import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../Components/RoleDashboard.css';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login/admin', { replace: true });
  };

  return (
    <div className="role-dash-page">
      <header className="role-dash-header">
        <Link to="/" className="role-dash-brand">
          <span>RIGHTPRO</span>
          <span className="role-dash-pill pill-admin">Admin</span>
        </Link>
        <div className="role-dash-actions">
          <span className="role-dash-user">{user?.full_name || user?.email}</span>
          <button type="button" className="role-dash-logout" onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </header>

      <main className="role-dash-main">
        <section className="role-dash-hero">
          <h1>Admin Control Center</h1>
          <p>
            Authenticated as <strong>{user?.email}</strong> ({user?.role}). Review professional
            KYC submissions, moderate requirements, and monitor platform health.
          </p>
        </section>

        <section className="role-dash-grid">
          <div className="role-dash-card">
            <h3>KYC Verification Queue</h3>
            <p>Inspect credentials and approve Chartered Accountants &amp; legal professionals.</p>
          </div>
          <div className="role-dash-card">
            <h3>User &amp; Role Management</h3>
            <p>Audit business and professional accounts, and manage suspension or activation states.</p>
          </div>
          <div className="role-dash-card">
            <h3>Platform Activity</h3>
            <p>Monitor live requirements, bid volume, and API health across RightPro services.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
