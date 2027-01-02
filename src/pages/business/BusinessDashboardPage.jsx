import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import BusinessLayout from './BusinessLayout';
import RequirementDetail from './RequirementDetail';
import { businessStrength, daysLeft, effectiveStatus, formatINR, timeAgo, useBusinessData } from './businessData';
import { NavIcon, StatusPill } from './portalUi';
import { BusinessStrengthPanel, BusinessStrengthPrompt } from './BusinessStrength';
import ProfileNudge from '../../Components/ProfileNudge';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/** What a business should do next, based on where it is in the hiring pipeline. */
function nextStep({ requirements, proposals, assignments }) {
  const newBids = proposals.filter((p) => p.status === 'submitted').length;
  if (requirements.length === 0)
    return {
      title: 'Post your first requirement',
      text: 'Describe what you need in your own words. RightPro AI writes the brief and matches experienced professionals.',
      to: '/post-requirement',
      cta: 'Post a requirement',
    };
  if (newBids > 0)
    return {
      title: `You have ${newBids} new proposal${newBids === 1 ? '' : 's'} to review`,
      text: 'Compare quotes, timelines, experience and ratings, then hire the right professional in one click.',
      to: '/business/proposals',
      cta: 'Review proposals',
    };
  const delivered = assignments.filter((a) => a.status === 'delivered').length;
  if (delivered > 0)
    return {
      title: `${delivered} engagement${delivered === 1 ? ' is' : 's are'} marked delivered`,
      text: 'Check the work, mark it complete and rate the professional.',
      to: '/business/engagements',
      cta: 'Review deliveries',
    };
  const expiring = requirements.filter((r) => {
    const d = daysLeft(r.expires_at);
    return effectiveStatus(r) === 'expired' || (r.status === 'open' && d !== null && d <= 5);
  }).length;
  if (expiring > 0)
    return {
      title: `${expiring} requirement${expiring === 1 ? ' is' : 's are'} expiring`,
      text: 'Renew in one click to keep receiving proposals for another 30 days.',
      to: '/business/requirements',
      cta: 'Renew now',
    };
  return {
    title: 'Professionals are reviewing your requirements',
    text: 'You will get an alert as soon as a new proposal arrives. Meanwhile, complete your company profile to attract better bids.',
    to: '/business/profile',
    cta: 'Complete profile',
  };
}

function profileChecklist(user) {
  return [
    { label: 'Company details', done: Boolean(user?.company_name && user?.industry), to: '/business/profile' },
    { label: 'Mobile number', done: Boolean(user?.phone), to: '/business/profile' },
    { label: 'Location (PIN code)', done: Boolean(user?.pin_code), to: '/business/profile' },
    { label: 'Email verified', done: Boolean(user?.email_verified), to: '/settings' },
    { label: 'PAN / GSTIN or GST exempt', done: Boolean(user?.gst_number || user?.gst_exempt), to: '/settings' },
    { label: 'Profile photo', done: Boolean(user?.profile_photo_path), to: '/business/profile' },
  ];
}

export default function BusinessDashboardPage() {
  const { user } = useAuth();
  const { requirements, proposals, assignments, loading, error, reload } = useBusinessData();
  const [openId, setOpenId] = useState(null);

  const active = requirements.filter((r) => effectiveStatus(r) === 'open');
  const newBids = proposals.filter((p) => p.status === 'submitted');
  const matched = requirements.reduce((sum, r) => sum + (r.matched_count || 0), 0);
  const hiredActive = assignments.filter((a) => ['active', 'delivered'].includes(a.status));
  const completed = assignments.filter((a) => a.status === 'completed');
  const committed = assignments
    .filter((a) => a.status !== 'cancelled')
    .reduce((sum, a) => sum + Number(a.agreed_amount || 0), 0);

  const step = nextStep({ requirements, proposals, assignments });
  const checklist = profileChecklist(user);
  const checklistDone = checklist.filter((c) => c.done).length;
  const checklistPct = Math.round((checklistDone / checklist.length) * 100);

  const stats = [
    { label: 'Active requirements', value: active.length, hint: `${requirements.length} posted in total`, icon: 'file', to: '/business/requirements' },
    { label: 'Proposals received', value: proposals.length, hint: newBids.length ? `${newBids.length} new to review` : 'All reviewed', icon: 'inbox', to: '/business/proposals', highlight: newBids.length > 0 },
    { label: 'Professionals matched', value: matched, hint: 'Across all requirements', icon: 'user', to: '/business/requirements' },
    { label: 'Hired professionals', value: hiredActive.length, hint: `${formatINR(committed)} committed`, icon: 'handshake', to: '/business/engagements' },
  ];

  const pipeline = [
    { label: 'Posted', value: requirements.length, text: 'Requirements you published' },
    { label: 'Matched', value: matched, text: 'Experienced professionals notified' },
    { label: 'Proposals', value: proposals.length, text: 'Quotes received to compare' },
    { label: 'Hired', value: assignments.length, text: 'Professionals engaged' },
    { label: 'Completed', value: completed.length, text: 'Work delivered and closed' },
  ];
  const currentStage = pipeline.findIndex((p) => p.value === 0);

  const recentReqs = requirements.slice(0, 5);
  const latestBids = proposals.slice(0, 5);

  return (
    <BusinessLayout>
      <section className="bp-hero">
        <div>
          <h1>
            {greeting()}, {user?.full_name?.split(' ')[0] || 'there'}
          </h1>
          <p>Here&apos;s an overview of your hiring on RightPro.</p>
        </div>
        <Link to="/post-requirement" className="rp-btn-gold">
          + Post a requirement
        </Link>
      </section>

      {user && <ProfileNudge name={user.full_name} percent={businessStrength(user)?.percent} to="/business/profile" />}

      {error && <div className="rp-alert rp-alert-error">{error}</div>}

      <section className="bp-stats" aria-label="Key numbers">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className={`bp-stat ${s.highlight ? 'is-highlight' : ''}`}>
            <span className="bp-stat-icon">
              <NavIcon name={s.icon} />
            </span>
            <span className="bp-stat-label">{s.label}</span>
            <strong className="bp-stat-value">{loading ? '–' : s.value}</strong>
            <span className="bp-stat-hint">{loading ? ' ' : s.hint}</span>
          </Link>
        ))}
      </section>

      <section className="bp-next">
        <div>
          <span className="bp-eyebrow">Next step</span>
          <h2>{loading ? 'Loading your workspace…' : step.title}</h2>
          {!loading && <p>{step.text}</p>}
        </div>
        {!loading && (
          <Link to={step.to} className="rp-btn-gold">
            {step.cta} →
          </Link>
        )}
      </section>

      <section className="bp-panel">
        <div className="bp-panel-head">
          <div>
            <h2>How hiring works on RightPro</h2>
            <p>One requirement, multiple experienced professional options.</p>
          </div>
        </div>
        <ol className="bp-pipeline">
          {pipeline.map((p, i) => (
            <li
              key={p.label}
              className={
                currentStage === -1 || i < currentStage ? 'is-done' : i === currentStage ? 'is-current' : ''
              }
            >
              <span className="bp-pipeline-num">{currentStage === -1 || i < currentStage ? '✓' : i + 1}</span>
              <strong>
                {p.label} <em>{loading ? '–' : p.value}</em>
              </strong>
              <span>{p.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="bp-grid-2">
        <section className="bp-panel">
          <div className="bp-panel-head">
            <h2>Recent requirements</h2>
            <Link to="/business/requirements" className="bp-link">
              View all →
            </Link>
          </div>
          {loading ? (
            <div className="bp-skeleton-block" />
          ) : recentReqs.length === 0 ? (
            <p className="bp-muted">
              Nothing posted yet. <Link to="/post-requirement">Post your first requirement</Link> — it&apos;s free.
            </p>
          ) : (
            <ul className="bp-list">
              {recentReqs.map((r) => {
                const st = effectiveStatus(r);
                const d = daysLeft(r.expires_at);
                return (
                  <li key={r.id}>
                    <button type="button" className="bp-list-row" onClick={() => setOpenId(r.id)}>
                      <span className="bp-list-main">
                        <strong>{r.title}</strong>
                        <span className="bp-muted">
                          {r.category_name || 'General'} · {r.proposals_count ?? 0} proposals · {r.matched_count ?? 0}{' '}
                          matched
                          {st === 'open' && d !== null ? ` · ${d}d left` : ''}
                        </span>
                      </span>
                      <StatusPill status={st} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="bp-panel">
          <div className="bp-panel-head">
            <h2>Latest proposals</h2>
            <Link to="/business/proposals" className="bp-link">
              Compare all →
            </Link>
          </div>
          {loading ? (
            <div className="bp-skeleton-block" />
          ) : latestBids.length === 0 ? (
            <p className="bp-muted">Proposals from matched professionals will appear here.</p>
          ) : (
            <ul className="bp-list">
              {latestBids.map((p) => (
                <li key={p.id}>
                  <Link to="/business/proposals" className="bp-list-row">
                    <span className="bp-list-main">
                      <strong>{p.professional_name}</strong>
                      <span className="bp-muted">
                        ★ {Number(p.rating_avg || 3).toFixed(1)} · {p.requirement_title} · {timeAgo(p.created_at)}
                      </span>
                    </span>
                    <span className="bp-list-side">
                      <strong>{formatINR(p.quoted_amount)}</strong>
                      <StatusPill status={p.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="bp-grid-2">
        <section className="bp-panel">
          <div className="bp-panel-head">
            <h2>Hired professionals</h2>
            <Link to="/business/engagements" className="bp-link">
              Manage →
            </Link>
          </div>
          {loading ? (
            <div className="bp-skeleton-block" />
          ) : assignments.length === 0 ? (
            <p className="bp-muted">When you accept a proposal, the engagement is tracked here until completion.</p>
          ) : (
            <ul className="bp-list">
              {assignments.slice(0, 4).map((a) => (
                <li key={a.id}>
                  <Link to="/business/engagements" className="bp-list-row">
                    <span className="bp-list-main">
                      <strong>{a.professional_name}</strong>
                      <span className="bp-muted">{a.requirement_title}</span>
                    </span>
                    <span className="bp-list-side">
                      <strong>{formatINR(a.agreed_amount)}</strong>
                      <StatusPill status={a.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {businessStrength(user) ? (
          <BusinessStrengthPanel user={user} title="Company profile" />
        ) : (
          <section className="bp-panel">
            <div className="bp-panel-head">
              <h2>Company profile</h2>
              <span className="bp-pct">{checklistPct}% complete</span>
            </div>
            <div className="bp-progress">
              <div style={{ width: `${checklistPct}%` }} />
            </div>
            <ul className="bp-checklist">
              {checklist.map((c) => (
                <li key={c.label} className={c.done ? 'is-done' : ''}>
                  <span className="bp-check" aria-hidden="true">
                    {c.done ? '✓' : ''}
                  </span>
                  {c.done ? <span>{c.label}</span> : <Link to={c.to}>{c.label}</Link>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {openId && <RequirementDetail requirementId={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
      {user && <BusinessStrengthPrompt user={user} />}
    </BusinessLayout>
  );
}
