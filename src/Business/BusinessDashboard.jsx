import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../Components/RoleDashboard.css';

export default function BusinessDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login/business', { replace: true });
  };

  return (
    <div className="role-dash-page">
      <header className="role-dash-header">
        <Link to="/" className="role-dash-brand">
          <span>RIGHTPRO</span>
          <span className="role-dash-pill pill-business">Business</span>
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
          <h1>Welcome, {user?.full_name || 'Business Partner'}</h1>
          <p>
            Signed in as <strong>{user?.email}</strong> ({user?.role}). Manage your service
            requirements, review incoming bids, and collaborate with verified professionals.
          </p>
        </section>

        <section className="role-dash-grid">
          <div className="role-dash-card">
            <h3>Post a Requirement</h3>
            <p>Describe your GST, Tax Audit, ROC, or Legal requirement to receive matched bids.</p>
          </div>
          <div className="role-dash-card">
            <h3>Active Proposals</h3>
            <p>Compare quotes, qualifications, and turnaround times from verified CAs and experts.</p>
          </div>
          <div className="role-dash-card">
            <h3>Ongoing Engagements</h3>
            <p>Track milestones, exchange documents securely, and manage invoices in one place.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
