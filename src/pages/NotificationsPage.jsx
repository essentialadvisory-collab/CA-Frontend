import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { notificationsApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import BusinessLayout from './business/BusinessLayout';
import ProfessionalLayout from './professional/ProfessionalLayout';

export default function NotificationsPage() {
  const { user, switchRole } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openingId, setOpeningId] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await notificationsApi.list();
      setItems(res.notifications || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markAll = async () => {
    await notificationsApi.markAllRead();
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const handleOpen = async (n) => {
    if (!n.link) return;
    setOpeningId(n.id);
    try {
      if (!n.is_read) {
        await notificationsApi.markRead(n.id).catch(() => {});
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      }
      // Automatically switch dual-role mode if the alert belongs to the other workspace
      const needsBusiness = n.link.startsWith('/business') || n.link.startsWith('/post-requirement');
      const needsPro = n.link.startsWith('/professional');
      if (needsBusiness && user?.role !== 'business') {
        await switchRole('business');
      } else if (needsPro && user?.role !== 'professional') {
        await switchRole('professional');
      }
      navigate(n.link);
    } finally {
      setOpeningId('');
    }
  };

  const Layout = user?.role === 'professional' ? ProfessionalLayout : BusinessLayout;

  return (
    <Layout>
      <div className="rp-page-head">
        <div>
          <h1>Notifications &amp; Reminders</h1>
          <p>Stay updated on bids, matched projects, profile strength boosts, and draft reminders.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link to="/settings#notifications" className="rp-btn-outline">
            Preferences
          </Link>
          <button type="button" className="rp-btn-outline" onClick={markAll}>
            Mark All Read
          </button>
        </div>
      </div>

      {loading ? (
        <div className="rp-skeleton" />
      ) : items.length === 0 ? (
        <div className="rp-card-box" style={{ textAlign: 'center', color: '#64748b' }}>
          No notifications yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {items.map((n) => (
            <div
              key={n.id}
              className="rp-card-box"
              style={{ borderLeft: n.is_read ? '4px solid #e2e8f0' : '4px solid #c89b3c' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                <strong>{n.title}</strong>
                <small style={{ color: '#64748b' }}>{new Date(n.created_at).toLocaleString('en-IN')}</small>
              </div>
              <p style={{ margin: '6px 0 8px', color: '#334155', fontSize: '0.88rem' }}>{n.message}</p>
              {n.link && (
                <button
                  type="button"
                  className="rp-btn-outline"
                  disabled={openingId === n.id}
                  onClick={() => handleOpen(n)}
                >
                  {openingId === n.id ? 'Opening…' : 'Open →'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
