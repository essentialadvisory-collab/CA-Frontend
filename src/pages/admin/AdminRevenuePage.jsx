import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, ApiClientError } from '../../lib/api';
import AdminLayout from './AdminLayout';

const inr = (v) => `₹${Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const monthLabel = (ym) => {
  const [y, m] = String(ym).split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
};
const TX_LABEL = { subscription: 'Membership', platform_fee: 'Platform fee' };

export default function AdminRevenuePage() {
  const [data, setData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [type, setType] = useState('all');

  useEffect(() => {
    let active = true;
    adminApi
      .getRevenue()
      .then((res) => active && setData(res))
      .catch((err) => active && setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to load revenue.'));
    return () => {
      active = false;
    };
  }, []);

  const monthly = data?.monthly || [];
  const peak = Math.max(1, ...monthly.map((m) => Number(m.total)));
  const txs = useMemo(
    () => (data?.transactions || []).filter((t) => type === 'all' || t.tx_type === type),
    [data, type]
  );
  const s = data?.summary;

  return (
    <AdminLayout>
      <div className="rp-page-head">
        <div>
          <h1>Revenue</h1>
          <p>Paid memberships and platform fees collected on RightPro.</p>
        </div>
        <Link to="/admin/promo-codes" className="rp-btn-outline">
          Manage promo codes
        </Link>
      </div>

      {errorMsg && (
        <div className="rp-alert rp-alert-error" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}

      {!data && !errorMsg ? (
        <div className="rp-skeleton" />
      ) : (
        s && (
          <>
            <div className="rp-kpi-grid" style={{ marginBottom: 20 }}>
              <div className="rp-card-box">
                <span className="rp-badge badge-gold">Total revenue</span>
                <h2 className="adm-kpi">{inr(s.total_revenue)}</h2>
                <p className="adm-kpi-sub">{s.transaction_count} transactions</p>
              </div>
              <div className="rp-card-box">
                <span className="rp-badge badge-navy">Memberships</span>
                <h2 className="adm-kpi">{inr(s.subscription_revenue)}</h2>
                <p className="adm-kpi-sub">Paid plans</p>
              </div>
              <div className="rp-card-box">
                <span className="rp-badge badge-green">Platform fees</span>
                <h2 className="adm-kpi">{inr(s.platform_fee_revenue)}</h2>
                <p className="adm-kpi-sub">From hired projects</p>
              </div>
            </div>

            <div className="rp-card-box" style={{ marginBottom: 20 }}>
              <h3 style={{ marginTop: 0 }}>Last 12 months</h3>
              {monthly.length === 0 ? (
                <p className="adm-kpi-sub">No paid transactions in the last 12 months yet.</p>
              ) : (
                <ul className="adm-bars" aria-label="Revenue by month">
                  {monthly.map((m) => (
                    <li key={m.month}>
                      <span className="adm-bar-label">{monthLabel(m.month)}</span>
                      <span className="adm-bar-track">
                        <span className="adm-bar-fill" style={{ width: `${(Number(m.total) / peak) * 100}%` }} />
                      </span>
                      <span className="adm-bar-value">
                        {inr(m.total)}
                        <small>
                          {' '}
                          · plans {inr(m.subscription)} · fees {inr(m.platform_fee)}
                        </small>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rp-card-box rp-table-wrap" style={{ padding: 0 }}>
              <div className="adm-table-head">
                <h3>Recent transactions</h3>
                <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by type">
                  <option value="all">All types</option>
                  <option value="subscription">Memberships</option>
                  <option value="platform_fee">Platform fees</option>
                </select>
              </div>
              {txs.length === 0 ? (
                <p className="adm-kpi-sub" style={{ padding: '0 18px 18px' }}>
                  No transactions yet.
                </p>
              ) : (
                <table className="rp-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>User</th>
                      <th>Type</th>
                      <th>Promo</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {txs.map((t) => (
                      <tr key={t.id}>
                        <td>{new Date(t.created_at).toLocaleDateString('en-IN')}</td>
                        <td>
                          <strong>{t.full_name}</strong>
                          <div className="adm-fu-sub">{t.email}</div>
                        </td>
                        <td>{TX_LABEL[t.tx_type] || t.tx_type}</td>
                        <td>{t.promo_code || '—'}</td>
                        <td>
                          <strong>{inr(t.final_amount)}</strong>
                        </td>
                        <td>
                          <span className={`rp-badge ${t.status === 'paid' ? 'badge-green' : 'badge-amber'}`}>{t.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )
      )}
    </AdminLayout>
  );
}
