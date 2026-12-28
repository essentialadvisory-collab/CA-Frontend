import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { requirementsApi } from '../../lib/api';
import BusinessLayout from './BusinessLayout';
import RequirementDetail from './RequirementDetail';
import { daysLeft, effectiveStatus, errorText, formatBudget, formatDate, formatINR, useBusinessData } from './businessData';
import { EmptyState, StatusPill } from './portalUi';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'open', label: 'Active' },
  { id: 'draft', label: 'Drafts' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'completed', label: 'Completed' },
  { id: 'expired', label: 'Expired' },
  { id: 'cancelled', label: 'Cancelled' },
];

/** Lowest – highest quote received, or a dash when there are no bids yet. */
function quoteRange(r) {
  if (!r.proposals_count || r.min_quote == null) return '—';
  const min = Number(r.min_quote);
  const max = Number(r.max_quote);
  return min === max ? formatINR(min) : `${formatINR(min)} – ${formatINR(max)}`;
}

export default function MyRequirementsPage() {
  const [searchParams] = useSearchParams();
  const { requirements, loading, error, reload } = useBusinessData({ proposals: false, assignments: false });
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState(() => searchParams.get('requirement') || null);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [renewing, setRenewing] = useState('');
  const [posting, setPosting] = useState('');

  const counts = useMemo(() => {
    const c = { all: requirements.length };
    for (const r of requirements) {
      const s = effectiveStatus(r);
      c[s] = (c[s] || 0) + 1;
    }
    return c;
  }, [requirements]);

  const rows = requirements.filter((r) => {
    if (tab !== 'all' && effectiveStatus(r) !== tab) return false;
    const q = search.trim().toLowerCase();
    return !q || `${r.title} ${r.category_name || ''} ${r.city || ''}`.toLowerCase().includes(q);
  });

  const renew = async (id) => {
    setRenewing(id);
    setActionError('');
    setNotice('');
    try {
      const res = await requirementsApi.renewRequirement(id);
      setNotice(res.message || 'Requirement renewed for another 30 days.');
      await reload();
    } catch (err) {
      setActionError(errorText(err, 'Unable to renew this requirement.'));
    } finally {
      setRenewing('');
    }
  };

  const postDraft = async (id) => {
    setPosting(id);
    setActionError('');
    setNotice('');
    try {
      const res = await requirementsApi.publishRequirement(id);
      setNotice(res.message || 'Requirement posted.');
      await reload();
    } catch (err) {
      setActionError(errorText(err, 'Unable to post this requirement.'));
    } finally {
      setPosting('');
    }
  };

  return (
    <BusinessLayout>
      <section className="bp-hero">
        <div>
          <h1>My Requirements</h1>
          <p>Track every requirement, its bids and quotes. Requirements stay live for 30 days and can be renewed once for 30 more days.</p>
        </div>
        <Link to="/post-requirement" className="rp-btn-gold">
          + Post a requirement
        </Link>
      </section>

      {(error || actionError) && <div className="rp-alert rp-alert-error">{error || actionError}</div>}
      {notice && <div className="rp-alert rp-alert-success">{notice}</div>}

      <section className="bp-panel">
        <div className="bp-toolbar">
          <div className="bp-tabs" role="tablist" aria-label="Filter by status">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={tab === t.id ? 'is-active' : ''}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                <span>{counts[t.id] || 0}</span>
              </button>
            ))}
          </div>
          <input
            className="bp-search"
            type="search"
            placeholder="Search requirements"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search requirements"
          />
        </div>

        {loading ? (
          <div className="bp-skeleton-block" />
        ) : requirements.length === 0 ? (
          <EmptyState
            title="No requirements posted yet"
            text="Describe what you need in your own words. RightPro AI asks 3 quick questions, writes the brief and matches experienced professionals."
            action={
              <Link to="/post-requirement" className="rp-btn-gold">
                Post your first requirement
              </Link>
            }
          />
        ) : rows.length === 0 ? (
          <p className="bp-muted bp-pad">No requirements match this filter.</p>
        ) : (
          <div className="rp-table-wrap">
            <table className="rp-table bp-table">
              <thead>
                <tr>
                  <th>Requirement</th>
                  <th>Status</th>
                  <th>Matched</th>
                  <th>Bids received</th>
                  <th>Quotes (min – max)</th>
                  <th>Budget</th>
                  <th>Expires</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const st = effectiveStatus(r);
                  const d = daysLeft(r.expires_at);
                  const nearEnd = st === 'expired' || (st === 'open' && d !== null && d <= 7);
                  const canRenew = nearEnd && r.can_renew_once !== false;
                  const renewedOnce = nearEnd && r.can_renew_once === false;
                  return (
                    <tr key={r.id}>
                      <td>
                        <button type="button" className="bp-row-title" onClick={() => setOpenId(r.id)}>
                          {r.title}
                        </button>
                        <span className="bp-muted bp-block">
                          {r.category_name || 'General'} · {r.city || 'Pan-India'} · Posted {formatDate(r.created_at)}
                        </span>
                      </td>
                      <td>
                        <StatusPill status={st} />
                      </td>
                      <td>{r.matched_count ?? 0}</td>
                      <td>
                        <strong>{r.proposals_count ?? 0}</strong>
                      </td>
                      <td className="bp-nowrap">{quoteRange(r)}</td>
                      <td className="bp-nowrap">{formatBudget(r)}</td>
                      <td className="bp-nowrap">
                        {st === 'expired' ? (
                          <span className="bp-warn">Expired</span>
                        ) : st === 'open' && d !== null ? (
                          <span className={d <= 5 ? 'bp-warn' : ''}>{d} days</span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="bp-actions-cell">
                        {st === 'draft' && (
                          <button
                            type="button"
                            className="rp-btn-gold bp-btn-sm"
                            onClick={() => postDraft(r.id)}
                            disabled={posting === r.id}
                            title="Post this draft so matching professionals can send quotes"
                          >
                            {posting === r.id ? 'Posting…' : 'Post now'}
                          </button>
                        )}
                        {renewedOnce && (
                          <span className="bp-muted bp-renewed" title="Each requirement can be renewed once">
                            Renewed once
                          </span>
                        )}
                        {canRenew && (
                          <button
                            type="button"
                            className="rp-btn-outline bp-btn-sm"
                            onClick={() => renew(r.id)}
                            disabled={renewing === r.id}
                            title="One-time renewal: keeps this requirement live for another 30 days"
                          >
                            {renewing === r.id ? 'Renewing…' : 'Renew +30 days'}
                          </button>
                        )}
                        <button type="button" className="rp-btn-navy bp-btn-sm" onClick={() => setOpenId(r.id)}>
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {openId && <RequirementDetail requirementId={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </BusinessLayout>
  );
}
