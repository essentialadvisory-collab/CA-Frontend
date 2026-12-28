import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, ApiClientError } from '../../lib/api';
import AdminLayout from './AdminLayout';
import AdminAlertsModal from './AdminAlertsModal';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [catBreakdown, setCatBreakdown] = useState([]);
  const [activities, setActivities] = useState([]);
  const [showCatModal, setShowCatModal] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const closeAlerts = useCallback(() => setShowAlerts(false), []);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    adminApi
      .getStats()
      .then((res) => {
        if (!active) return;
        setStats(res.stats);
        setCatBreakdown(res.categoryBreakdown || []);
        setActivities(res.recentActivities || []);
      })
      .catch((err) => {
        if (active) setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to load stats.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AdminLayout>
      <div className="rp-page-head">
        <div>
          <h1>Admin Control Panel</h1>
          <p>Live overview of users, active requirements, revenue, and platform activity.</p>
        </div>
        <Link to="/admin/ai-analyst" className="rp-btn-gold">
          Open AI Data Analyst →
        </Link>
      </div>

      {errorMsg && <div className="rp-alert rp-alert-error"><span>{errorMsg}</span></div>}

      {loading ? (
        <div className="rp-cards-list">
          <div className="rp-skeleton" />
          <div className="rp-skeleton" />
        </div>
      ) : (
        stats && (
          <>
            <div className="rp-kpi-grid" style={{ marginBottom: '24px' }}>
              <div className="rp-card-box">
                <span className="rp-badge badge-navy">Total Users</span>
                <h2 style={{ fontSize: '2rem', margin: '10px 0 4px' }}>{stats.total_users ?? stats.active_users}</h2>
                <p style={{ margin: 0, color: '#64748b', fontSize: '0.86rem' }}>
                  <strong>{stats.total_businesses}</strong> Businesses •{' '}
                  <strong>{stats.total_professionals}</strong> Professionals
                </p>
              </div>

              <button
                type="button"
                className="rp-card-box rp-card-btn"
                onClick={() => setShowCatModal(true)}
              >
                <span className="rp-badge badge-green">Active Requirements</span>
                <h2 style={{ fontSize: '2rem', margin: '10px 0 4px' }}>{stats.active_requirements ?? stats.open_requirements}</h2>
                <p style={{ margin: 0, color: '#64748b', fontSize: '0.86rem' }}>
                  Click to view category-wise breakdown →
                </p>
              </button>

              <Link to="/admin/revenue" className="rp-card-box rp-card-btn">
                <span className="rp-badge badge-gold">Total Revenue</span>
                <h2 style={{ fontSize: '2rem', margin: '10px 0 4px' }}>
                  ₹{Number(stats.total_revenue || 0).toLocaleString('en-IN')}
                </h2>
                <p style={{ margin: 0, color: '#64748b', fontSize: '0.86rem' }}>
                  Subscriptions &amp; platform fees · Click for details →
                </p>
              </Link>

              <button type="button" className="rp-card-box rp-card-btn" onClick={() => setShowAlerts(true)}>
                <span className="rp-badge badge-amber">Alerts</span>
                <h2 style={{ fontSize: '2rem', margin: '10px 0 4px' }}>
                  {(stats.no_response_alerts || 0) + (stats.open_disputes || 0) + (stats.pending_photos || 0)}
                </h2>
                <p style={{ margin: 0, color: '#64748b', fontSize: '0.86rem' }}>
                  {stats.no_response_alerts || 0} No-Response • {stats.pending_photos || 0} Photos •{' '}
                  {stats.open_disputes || 0} Disputes · Click to review →
                </p>
              </button>
            </div>

            <div className="rp-card-box">
              <h3 style={{ marginTop: 0 }}>Recent Platform Activities</h3>
              {activities.length === 0 ? (
                <p style={{ color: '#64748b', fontSize: '0.88rem' }}>No recent activity recorded yet.</p>
              ) : (
                <div className="rp-table-wrap">
                  <table className="rp-table">
                    <thead>
                      <tr>
                        <th>Action</th>
                        <th>Actor</th>
                        <th>Entity</th>
                        <th>When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activities.map((act) => (
                        <tr key={act.id}>
                          <td><strong>{act.action.replace(/_/g, ' ')}</strong></td>
                          <td>{act.actor_name || 'System'}</td>
                          <td>{act.entity_type || '—'}</td>
                          <td>{new Date(act.created_at).toLocaleString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )
      )}

      {showAlerts && <AdminAlertsModal stats={stats} onClose={closeAlerts} />}

      {showCatModal && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="rp-modal-card" style={{ maxWidth: '540px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h2 style={{ margin: 0 }}>Category-Wise Active Requirements</h2>
              <button type="button" className="rp-btn-outline" onClick={() => setShowCatModal(false)}>Close</button>
            </div>
            <table className="rp-table">
              <thead>
                <tr><th>Category</th><th>Active Requirements</th></tr>
              </thead>
              <tbody>
                {catBreakdown.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td><span className="rp-badge badge-navy">{c.active_count}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
