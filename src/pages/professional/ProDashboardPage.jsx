import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { NavIcon } from '../business/portalUi';
import ProfessionalLayout from './ProfessionalLayout';
import {
  ACTIVE_PROJECT,
  BID_STATUS_COLORS,
  bidsPerDay,
  formatINR,
  isNewOpportunity,
  isPremium,
  monthKey,
  pctChange,
  profileChecklist,
  skillsInDemand,
  strengthLabel,
  timeAgo,
  useProData,
  useSaveToggle,
} from './proData';
import { DonutChart, LineChart, OpportunityCard, OpportunityDrawer, StrengthRing } from './proUi';
import ProfilePhotoCard from './ProfilePhotoCard';
import ProfileNudge from '../../Components/ProfileNudge';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function Trend({ value }) {
  if (value === null) return <span className="pp-trend is-flat">new</span>;
  const up = value >= 0;
  return (
    <span className={`pp-trend ${up ? 'is-up' : 'is-down'}`}>
      {up ? '↑' : '↓'} {Math.abs(value)}%
    </span>
  );
}

const ACTIVITY_ICONS = {
  matched_requirement: 'briefcase',
  proposal_accepted: 'check',
  new_bid: 'gavel',
  welcome: 'star',
};

export default function ProDashboardPage() {
  const { user } = useAuth();
  const { matches, proposals, assignments, profile, billing, notifications, saved, loading, error, reload } = useProData([
    'matches',
    'proposals',
    'assignments',
    'profile',
    'billing',
    'notifications',
    'saved',
  ]);
  const [openOpp, setOpenOpp] = useState(null);
  const [savingId, toggleSave] = useSaveToggle((id, saved) => {
    setOpenOpp((o) => (o && o.id === id ? { ...o, is_saved: saved } : o));
    reload();
  });

  const bids = proposals.filter((p) => p.status !== 'withdrawn');
  const fresh = matches.filter(isNewOpportunity);
  const shortlisted = bids.filter((p) => p.status === 'shortlisted');
  const active = assignments.filter((a) => ACTIVE_PROJECT.includes(a.status));
  const completed = assignments.filter((a) => a.status === 'completed');
  const earned = completed.reduce((s, a) => s + Number(a.agreed_amount || 0), 0);
  const premium = isPremium(billing);

  const stats = [
    { label: 'New opportunities', value: fresh.length, icon: 'briefcase', to: '/professional/opportunities', cta: 'View all', tone: 'blue' },
    { label: 'Bids submitted', value: bids.length, icon: 'gavel', to: '/professional/bids', cta: 'View all', tone: 'teal' },
    { label: 'Shortlisted', value: shortlisted.length, icon: 'star', to: '/professional/bids', cta: 'View all', tone: 'violet' },
    { label: 'Active projects', value: active.length, icon: 'folder', to: '/professional/projects', cta: 'View all', tone: 'amber' },
    { label: 'Completed projects', value: completed.length, icon: 'check', to: '/professional/projects', cta: 'View all', tone: 'green' },
    { label: 'Total earnings', value: formatINR(earned), icon: 'rupee', to: '/professional/earnings', cta: 'View earnings', tone: 'green' },
  ];

  const serverCompletion = user?.profile_completion;
  const fallbackChecklist = profileChecklist(profile, user);
  const checklist = Array.isArray(serverCompletion?.items) && serverCompletion.items.length > 0
    ? serverCompletion.items
    : fallbackChecklist;
  const pct =
    typeof serverCompletion?.percent === 'number'
      ? serverCompletion.percent
      : Math.round((fallbackChecklist.filter((c) => c.done).length / fallbackChecklist.length) * 100);

  const count = (s) => bids.filter((p) => p.status === s).length;
  const segments = [
    { key: 'submitted', label: 'Under review', value: count('submitted'), color: BID_STATUS_COLORS.submitted },
    { key: 'shortlisted', label: 'Shortlisted', value: count('shortlisted'), color: BID_STATUS_COLORS.shortlisted },
    { key: 'accepted', label: 'Hired', value: count('accepted'), color: BID_STATUS_COLORS.accepted },
    { key: 'rejected', label: 'Not selected', value: count('rejected'), color: BID_STATUS_COLORS.rejected },
  ];

  const now = new Date();
  const thisMonth = monthKey(now);
  const lastMonth = monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const inMonth = (list, key, field = 'created_at') => list.filter((p) => p[field] && monthKey(p[field]) === key);
  const monthBids = inMonth(bids, thisMonth);
  const prevBids = inMonth(bids, lastMonth);
  const monthShort = monthBids.filter((p) => ['shortlisted', 'accepted'].includes(p.status)).length;
  const prevShort = prevBids.filter((p) => ['shortlisted', 'accepted'].includes(p.status)).length;
  const monthWon = inMonth(assignments, thisMonth, 'started_at').length;
  const prevWon = inMonth(assignments, lastMonth, 'started_at').length;
  const winRate = monthBids.length ? Math.round((monthWon / monthBids.length) * 1000) / 10 : 0;
  const prevWinRate = prevBids.length ? Math.round((prevWon / prevBids.length) * 1000) / 10 : 0;
  const analytics = [
    { label: 'Bids submitted', value: monthBids.length, change: pctChange(monthBids.length, prevBids.length) },
    { label: 'Shortlisted', value: monthShort, change: pctChange(monthShort, prevShort) },
    { label: 'Projects won', value: monthWon, change: pctChange(monthWon, prevWon) },
    { label: 'Win rate', value: `${winRate}%`, change: pctChange(winRate, prevWinRate) },
  ];
  const daily = bidsPerDay(bids, 30);

  const demand = skillsInDemand(matches, 8);
  const mySkills = new Set((profile?.services_skills || []).map((s) => String(s).toLowerCase()));
  const myBidFor = (id) => proposals.find((p) => p.requirement_id === id);

  return (
    <ProfessionalLayout>
      <section className="bp-hero">
        <div>
          <h1>
            {greeting()}, {user?.full_name?.split(' ')[0] || 'there'}
          </h1>
          <p>Here&apos;s what&apos;s happening with your practice today.</p>
        </div>
        <Link to="/professional/opportunities" className="rp-btn-gold">
          Find opportunities →
        </Link>
      </section>

      <ProfileNudge name={user?.full_name} percent={serverCompletion?.percent ?? (loading ? undefined : pct)} to="/professional/profile" />

      {error && <div className="rp-alert rp-alert-error">{error}</div>}

      <section className="pp-stats" aria-label="Key numbers">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className="pp-stat">
            <span className="pp-stat-top">
              <span className="bp-stat-label">{s.label}</span>
              <span className={`pp-stat-icon tone-${s.tone}`}>
                <NavIcon name={s.icon} />
              </span>
            </span>
            <strong className="bp-stat-value">{loading ? '–' : s.value}</strong>
            <span className="pp-stat-cta">{s.cta} →</span>
          </Link>
        ))}
      </section>

      <div className="pp-grid-main">
        <section className="bp-panel">
          <div className="bp-panel-head">
            <h2>Recent opportunities matching your profile</h2>
            <Link to="/professional/opportunities" className="bp-link">
              View all →
            </Link>
          </div>
          {loading ? (
            <div className="bp-skeleton-block" />
          ) : matches.length === 0 ? (
            <p className="bp-muted">
              No matching requirements yet. A complete profile with your services and skills gets matched more often.{' '}
              <Link to="/professional/services">Update services &amp; skills</Link>
            </p>
          ) : (
            <div className="pp-opp-list">
              {matches.slice(0, 4).map((m) => (
                <OpportunityCard key={m.id} opp={m} onOpen={setOpenOpp} onToggleSave={toggleSave} saving={savingId === m.id} />
              ))}
            </div>
          )}

          {saved.length > 0 && (
            <div style={{ marginTop: '22px', paddingTop: '18px', borderTop: '1px solid #e5e9f0' }}>
              <div className="bp-panel-head">
                <h2>
                  Saved for later <span className="bp-count">{saved.length}</span>
                </h2>
                <Link to="/professional/saved" className="bp-link">
                  View all →
                </Link>
              </div>
              <div className="pp-opp-list">
                {saved.slice(0, 3).map((s) => (
                  <OpportunityCard key={s.id} opp={s} onOpen={setOpenOpp} onToggleSave={toggleSave} saving={savingId === s.id} />
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="bp-panel">
          <div className="bp-panel-head">
            <h2>Profile strength</h2>
            <Link to="/professional/profile" className="bp-link">
              Edit →
            </Link>
          </div>
          <div className="pp-strength">
            <StrengthRing pct={pct} caption={strengthLabel(pct)} />
            <div>
              <p className="bp-muted">Complete your profile to get matched more often and win more bids.</p>
              <ul className="pp-strength-list">
                {checklist.map((c) => {
                  const statusText = c.done
                    ? 'Complete'
                    : c.status === 'pending_approval' || c.status === 'pending'
                    ? 'Awaiting approval'
                    : c.status === 'rejected'
                    ? 'Action needed'
                    : 'Pending';
                  return (
                    <li key={c.key || c.label} className={c.done ? 'is-done' : ''}>
                      <span className="bp-check" aria-hidden="true">
                        {c.done ? '✓' : ''}
                      </span>
                      <Link to={c.to}>
                        {c.label}
                        {c.points ? <small className="bp-muted"> ({c.points} pts)</small> : null}
                      </Link>
                      <em>{statusText}</em>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
          <ProfilePhotoCard compact />
          {!premium && (
            <div className="pp-premium-card">
              <NavIcon name="crown" size={26} />
              <div>
                <strong>Upgrade to Premium</strong>
                <p>Priority matching boost, unlimited bids, top bidder alerts and a verified Premium badge.</p>
              </div>
              <Link to="/membership" className="rp-btn-navy">
                Upgrade now
              </Link>
            </div>
          )}
        </section>
      </div>

      <div className="pp-grid-3">
        <section className="bp-panel">
          <div className="bp-panel-head">
            <h2>My bids summary</h2>
            <Link to="/professional/bids" className="bp-link">
              View all →
            </Link>
          </div>
          <DonutChart segments={segments} total={loading ? '–' : bids.length} label="Total bids" />
        </section>

        <section className="bp-panel">
          <div className="bp-panel-head">
            <h2>
              Bid analytics <small className="bp-muted">this month</small>
            </h2>
            <Link to="/professional/reports" className="bp-link">
              View report →
            </Link>
          </div>
          <div className="pp-kpis">
            {analytics.map((a) => (
              <div key={a.label}>
                <span>{a.label}</span>
                <strong>
                  {a.value} <Trend value={a.change} />
                </strong>
              </div>
            ))}
          </div>
          <LineChart points={daily} valueLabel="Bids" />
          <p className="pp-chart-note">Bids submitted per day, last 30 days. Changes are compared with last month.</p>
        </section>

        <section className="bp-panel">
          <div className="bp-panel-head">
            <h2>Recent activity</h2>
            <Link to="/notifications" className="bp-link">
              View all →
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p className="bp-muted">Alerts about new matches, bids and hires will appear here.</p>
          ) : (
            <ul className="pp-activity">
              {notifications.slice(0, 5).map((n) => (
                <li key={n.id}>
                  <span className="pp-activity-icon" aria-hidden="true">
                    <NavIcon name={ACTIVITY_ICONS[n.type] || 'bell'} size={16} />
                  </span>
                  <span className="pp-activity-text">
                    {n.link ? <Link to={n.link}>{n.title}</Link> : <strong>{n.title}</strong>}
                    {n.message && <span>{n.message}</span>}
                  </span>
                  <time>{timeAgo(n.created_at)}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="pp-grid-main">
        <section className="bp-panel">
          <div className="bp-panel-head">
            <h2>Top skills in demand</h2>
            <Link to="/professional/services" className="bp-link">
              My skills →
            </Link>
          </div>
          {demand.length === 0 ? (
            <p className="bp-muted">Skills requested in your matched requirements will show here.</p>
          ) : (
            <>
              <div className="pp-chips">
                {demand.map((d) => (
                  <span key={d.name} className={mySkills.has(d.name.toLowerCase()) ? 'is-mine' : ''}>
                    {mySkills.has(d.name.toLowerCase()) && '✓ '}
                    {d.name}
                    <em>{d.count}</em>
                  </span>
                ))}
              </div>
              <p className="pp-chart-note">Number = matched requirements asking for the skill. ✓ = already on your profile.</p>
            </>
          )}
        </section>

        <section className="bp-panel">
          <div className="bp-panel-head">
            <h2>Platform updates</h2>
          </div>
          <ul className="pp-updates">
            <li>
              <span className="pp-new">NEW</span>
              <span>
                <strong>Save requirements for later</strong>
                Bookmark any opportunity and find it under Saved Requirements when you are ready to bid.
              </span>
            </li>
            <li>
              <span className="pp-new">NEW</span>
              <span>
                <strong>Ask RightPro AI by voice</strong>
                Tap the mic in the chat assistant and speak your question.
              </span>
            </li>
          </ul>
        </section>
      </div>

      {openOpp && (
        <OpportunityDrawer
          key={openOpp.id}
          opp={openOpp}
          myBid={myBidFor(openOpp.id)}
          onClose={() => setOpenOpp(null)}
          onChanged={reload}
          onToggleSave={toggleSave}
          saving={savingId === openOpp.id}
        />
      )}
    </ProfessionalLayout>
  );
}
