import { useMemo } from 'react';
import ProfessionalLayout from './ProfessionalLayout';
import { formatINR, useProData } from './proData';

const WON = ['accepted'];
const SHORTLISTED_OR_WON = ['shortlisted', 'accepted'];

function rate(part, whole) {
  return whole ? `${Math.round((part / whole) * 100)}%` : '—';
}

export default function ReportsPage() {
  const { matches, proposals, assignments, loading, error } = useProData(['matches', 'proposals', 'assignments']);
  const bids = useMemo(() => proposals.filter((p) => p.status !== 'withdrawn'), [proposals]);

  // Opportunities ever seen = currently open matches + requirements already bid on.
  const seen = new Set([...matches.map((m) => m.id), ...bids.map((p) => p.requirement_id)]).size;
  const shortlisted = bids.filter((p) => SHORTLISTED_OR_WON.includes(p.status)).length;
  const won = bids.filter((p) => WON.includes(p.status)).length;
  const funnel = [
    { label: 'Opportunities matched', value: seen },
    { label: 'Bids sent', value: bids.length },
    { label: 'Shortlisted or hired', value: shortlisted },
    { label: 'Projects won', value: won },
  ];
  const funnelMax = Math.max(1, ...funnel.map((f) => f.value));

  const months = useMemo(() => {
    const out = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const inMonth = (v) => {
        const t = new Date(v);
        return t.getFullYear() === d.getFullYear() && t.getMonth() === d.getMonth();
      };
      const mb = bids.filter((p) => inMonth(p.created_at));
      const mw = assignments.filter((a) => a.started_at && inMonth(a.started_at));
      out.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        bids: mb.length,
        shortlisted: mb.filter((p) => SHORTLISTED_OR_WON.includes(p.status)).length,
        won: mw.length,
        avgQuote: mb.length ? mb.reduce((s, p) => s + Number(p.quoted_amount || 0), 0) / mb.length : null,
      });
    }
    return out;
  }, [bids, assignments]);
  const monthMax = Math.max(1, ...months.map((m) => m.bids));

  const byCategory = useMemo(() => {
    const map = new Map();
    bids.forEach((p) => {
      const k = p.category_name || 'General';
      const cur = map.get(k) || { name: k, bids: 0, won: 0, quotes: 0 };
      cur.bids += 1;
      cur.quotes += Number(p.quoted_amount || 0);
      if (WON.includes(p.status)) cur.won += 1;
      map.set(k, cur);
    });
    return [...map.values()].sort((a, b) => b.bids - a.bids);
  }, [bids]);

  return (
    <ProfessionalLayout>
      <section className="bp-hero">
        <div>
          <h1>Reports &amp; insights</h1>
          <p>How your bids convert, month by month and by practice area.</p>
        </div>
      </section>

      {error && <div className="rp-alert rp-alert-error">{error}</div>}

      <div className="pp-grid-main pp-grid-even">
        <section className="bp-panel">
          <div className="bp-panel-head">
            <div>
              <h2>Bid funnel</h2>
              <p>From matched opportunity to won project.</p>
            </div>
          </div>
          {loading ? (
            <div className="bp-skeleton-block" />
          ) : (
            <ul className="pp-funnel">
              {funnel.map((f, i) => (
                <li key={f.label}>
                  <span className="pp-funnel-label">{f.label}</span>
                  <span className="pp-funnel-bar">
                    <span style={{ width: `${Math.max((f.value / funnelMax) * 100, f.value ? 3 : 0)}%` }} />
                  </span>
                  <strong>{f.value}</strong>
                  <em>{i === 0 ? '' : rate(f.value, funnel[i - 1].value)}</em>
                </li>
              ))}
            </ul>
          )}
          <p className="pp-chart-note">Percentages compare each step with the one above it.</p>
        </section>

        <section className="bp-panel">
          <div className="bp-panel-head">
            <div>
              <h2>Bids per month</h2>
              <p>Last 6 months.</p>
            </div>
          </div>
          {loading ? (
            <div className="bp-skeleton-block" />
          ) : (
            <div className="pp-columns" role="img" aria-label="Bids per month, last 6 months">
              {months.map((m) => (
                <div key={m.key} className="pp-col" title={`${m.label}: ${m.bids} bids`}>
                  <strong>{m.bids}</strong>
                  <span className="pp-col-track">
                    <span style={{ height: `${(m.bids / monthMax) * 100}%` }} />
                  </span>
                  <span className="pp-col-label">{m.label}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="bp-panel">
        <div className="bp-panel-head">
          <h2>Monthly breakdown</h2>
        </div>
        <div className="rp-table-wrap">
          <table className="rp-table bp-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Bids</th>
                <th>Shortlisted or hired</th>
                <th>Projects won</th>
                <th>Win rate</th>
                <th>Average quote</th>
              </tr>
            </thead>
            <tbody>
              {[...months].reverse().map((m) => (
                <tr key={m.key}>
                  <td>{m.label}</td>
                  <td>{m.bids}</td>
                  <td>{m.shortlisted}</td>
                  <td>{m.won}</td>
                  <td>{rate(m.won, m.bids)}</td>
                  <td>{m.avgQuote === null ? '—' : formatINR(m.avgQuote)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bp-panel">
        <div className="bp-panel-head">
          <div>
            <h2>By practice area</h2>
            <p>Where your bids go and where they win.</p>
          </div>
        </div>
        {byCategory.length === 0 ? (
          <p className="bp-muted">Send a few bids to see which areas win most often.</p>
        ) : (
          <div className="rp-table-wrap">
            <table className="rp-table bp-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Bids</th>
                  <th>Won</th>
                  <th>Win rate</th>
                  <th>Average quote</th>
                </tr>
              </thead>
              <tbody>
                {byCategory.map((c) => (
                  <tr key={c.name}>
                    <td>{c.name}</td>
                    <td>{c.bids}</td>
                    <td>{c.won}</td>
                    <td>{rate(c.won, c.bids)}</td>
                    <td>{formatINR(c.quotes / c.bids)}</td>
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
