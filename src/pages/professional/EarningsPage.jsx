import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, StatusPill } from '../business/portalUi';
import ProfessionalLayout from './ProfessionalLayout';
import { ACTIVE_PROJECT, formatDate, formatINR, useProData } from './proData';

const TX_LABEL = { subscription: 'Membership', platform_fee: 'Platform fee', refund: 'Refund' };

export default function EarningsPage() {
  const { assignments, billing, loading, error } = useProData(['assignments', 'billing']);
  const [year, setYear] = useState('all');

  const projects = assignments.filter((a) => a.status !== 'cancelled');
  const completed = projects.filter((a) => a.status === 'completed');
  const inProgress = projects.filter((a) => ACTIVE_PROJECT.includes(a.status));
  const sum = (list) => list.reduce((s, a) => s + Number(a.agreed_amount || 0), 0);

  const years = [...new Set(completed.map((a) => new Date(a.completed_at || a.updated_at).getFullYear()))].sort(
    (a, b) => b - a
  );
  const earnedList = completed
    .filter((a) => year === 'all' || new Date(a.completed_at || a.updated_at).getFullYear() === Number(year))
    .sort((a, b) => new Date(b.completed_at || b.updated_at) - new Date(a.completed_at || a.updated_at));

  const thisMonth = completed.filter((a) => {
    const d = new Date(a.completed_at || a.updated_at);
    const n = new Date();
    return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
  });

  const transactions = billing?.transactions || [];

  return (
    <ProfessionalLayout>
      <section className="bp-hero">
        <div>
          <h1>Earnings &amp; invoices</h1>
          <p>Fees from projects you completed, and your RightPro membership invoices.</p>
        </div>
      </section>

      {error && <div className="rp-alert rp-alert-error">{error}</div>}

      <section className="bp-stats" aria-label="Earnings totals">
        <div className="bp-stat">
          <span className="bp-stat-label">Total earned</span>
          <strong className="bp-stat-value">{loading ? '–' : formatINR(sum(completed))}</strong>
          <span className="bp-stat-hint">{completed.length} completed projects</span>
        </div>
        <div className="bp-stat">
          <span className="bp-stat-label">This month</span>
          <strong className="bp-stat-value">{loading ? '–' : formatINR(sum(thisMonth))}</strong>
          <span className="bp-stat-hint">{thisMonth.length} completed this month</span>
        </div>
        <div className="bp-stat">
          <span className="bp-stat-label">In progress</span>
          <strong className="bp-stat-value">{loading ? '–' : formatINR(sum(inProgress))}</strong>
          <span className="bp-stat-hint">Agreed on {inProgress.length} active projects</span>
        </div>
        <div className="bp-stat">
          <span className="bp-stat-label">Average project</span>
          <strong className="bp-stat-value">
            {loading ? '–' : completed.length ? formatINR(sum(completed) / completed.length) : '—'}
          </strong>
          <span className="bp-stat-hint">Per completed project</span>
        </div>
      </section>

      <section className="bp-panel">
        <div className="bp-panel-head">
          <div>
            <h2>Project earnings</h2>
            <p>Agreed fees on projects your clients signed off.</p>
          </div>
          {years.length > 0 && (
            <select className="pp-select" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Year">
              <option value="all">All years</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          )}
        </div>
        {loading ? (
          <div className="bp-skeleton-block" />
        ) : completed.length === 0 ? (
          <EmptyState
            title="No earnings yet"
            text="Fees appear here once a client marks your project as completed."
            action={
              <Link to="/professional/projects" className="rp-btn-outline">
                View active projects
              </Link>
            }
          />
        ) : (
          <div className="rp-table-wrap">
            <table className="rp-table bp-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Client</th>
                  <th>Completed</th>
                  <th>Agreed fee</th>
                </tr>
              </thead>
              <tbody>
                {earnedList.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong className="bp-row-title">{a.requirement_title}</strong>
                      <span className="bp-muted bp-small bp-block">{a.category_name || 'General'}</span>
                    </td>
                    <td>{a.business_company || a.business_name}</td>
                    <td className="bp-nowrap">{formatDate(a.completed_at || a.updated_at)}</td>
                    <td className="bp-nowrap">
                      <strong>{formatINR(a.agreed_amount)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="bp-panel">
        <div className="bp-panel-head">
          <div>
            <h2>Invoices</h2>
            <p>Your RightPro membership payments.</p>
          </div>
          <Link to="/membership" className="bp-link">
            Membership &amp; billing →
          </Link>
        </div>
        {loading ? (
          <div className="bp-skeleton-block" />
        ) : transactions.length === 0 ? (
          <p className="bp-muted">No invoices yet. Membership payments will be listed here.</p>
        ) : (
          <div className="rp-table-wrap">
            <table className="rp-table bp-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="bp-nowrap">{formatDate(t.created_at)}</td>
                    <td>{t.description || '—'}</td>
                    <td>{TX_LABEL[t.tx_type] || t.tx_type}</td>
                    <td className="bp-nowrap">
                      <strong>{formatINR(t.final_amount ?? t.amount)}</strong>
                      {Number(t.discount_amount) > 0 && (
                        <span className="bp-muted bp-small bp-block">
                          {formatINR(t.discount_amount)} off{t.promo_code ? ` (${t.promo_code})` : ''}
                        </span>
                      )}
                    </td>
                    <td>
                      {t.status === 'paid' ? (
                        <span className="bp-pill bp-pill-green">Paid</span>
                      ) : (
                        <StatusPill status={t.status} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </ProfessionalLayout>
  );
}
