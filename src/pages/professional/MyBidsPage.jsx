import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState, StatusPill } from '../business/portalUi';
import ProposalChatModal from '../portal/ProposalChatModal';
import ProfessionalLayout from './ProfessionalLayout';
import { formatBudget, formatDate, formatINR, timeAgo, useProData, useSaveToggle } from './proData';
import { OpportunityDrawer } from './proUi';

const TABS = [
  ['all', 'All'],
  ['submitted', 'Under review'],
  ['shortlisted', 'Shortlisted'],
  ['accepted', 'Hired'],
  ['rejected', 'Not selected'],
];

export default function MyBidsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { proposals, matches, loading, error, reload } = useProData(['proposals', 'matches']);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [openOpp, setOpenOpp] = useState(null);
  const [chatProposal, setChatProposal] = useState(null);
  const [chatCounts, setChatCounts] = useState({});
  const [savingId, toggleSave] = useSaveToggle((id, saved) => {
    setOpenOpp((o) => (o && o.id === id ? { ...o, is_saved: saved } : o));
    reload();
  });

  const bids = useMemo(() => proposals.filter((p) => p.status !== 'withdrawn'), [proposals]);

  useEffect(() => {
    const chatId = searchParams.get('chat');
    if (!chatId || loading || bids.length === 0) return;
    const target = bids.find((p) => p.id === chatId);
    if (target) {
      setChatProposal(target);
      const next = new URLSearchParams(searchParams);
      next.delete('chat');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, loading, bids]);

  const handleChatUpdate = (proposalId, stats) => {
    setChatCounts((prev) => ({ ...prev, [proposalId]: stats }));
  };
  const counts = Object.fromEntries(TABS.map(([k]) => [k, k === 'all' ? bids.length : bids.filter((p) => p.status === k).length]));
  const decided = counts.accepted + counts.rejected;
  const winRate = decided ? Math.round((counts.accepted / decided) * 100) : null;
  const avgQuote = bids.length ? bids.reduce((s, p) => s + Number(p.quoted_amount || 0), 0) / bids.length : null;

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bids
      .filter((p) => tab === 'all' || p.status === tab)
      .filter(
        (p) =>
          !q ||
          [p.requirement_title, p.business_name, p.business_company, p.category_name, p.city]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(q))
      );
  }, [bids, tab, search]);

  // The drawer needs the full requirement; matched requirements carry it while still open.
  const openFor = (p) => {
    const m = matches.find((x) => x.id === p.requirement_id);
    setOpenOpp(
      m || {
        id: p.requirement_id,
        title: p.requirement_title,
        status: p.requirement_status,
        category_name: p.category_name,
        city: p.city,
        budget_min: p.budget_min,
        budget_max: p.budget_max,
        urgency: p.urgency,
        work_mode: p.work_mode,
        business_name: p.business_company || p.business_name,
        business_company: p.business_company,
        business_industry: p.business_industry,
        business_size: p.business_size,
        business_activities: p.business_activities,
        proposals_count: p.total_bids,
        match_score: null,
        description: 'This requirement is no longer listed in your open opportunities.',
        my_bid_status: p.status,
        created_at: p.created_at,
      }
    );
  };

  return (
    <ProfessionalLayout>
      <section className="bp-hero">
        <div>
          <h1>My bids</h1>
          <p>Every proposal you have sent, and where each one stands.</p>
        </div>
        <Link to="/professional/opportunities" className="rp-btn-gold">
          Find more work →
        </Link>
      </section>

      {error && <div className="rp-alert rp-alert-error">{error}</div>}

      <section className="bp-stats" aria-label="Bid totals">
        <div className="bp-stat">
          <span className="bp-stat-label">Bids sent</span>
          <strong className="bp-stat-value">{loading ? '–' : bids.length}</strong>
          <span className="bp-stat-hint">{counts.submitted} under review</span>
        </div>
        <div className="bp-stat">
          <span className="bp-stat-label">Shortlisted</span>
          <strong className="bp-stat-value">{loading ? '–' : counts.shortlisted}</strong>
          <span className="bp-stat-hint">Clients considering you</span>
        </div>
        <div className="bp-stat">
          <span className="bp-stat-label">Win rate</span>
          <strong className="bp-stat-value">{loading ? '–' : winRate === null ? '—' : `${winRate}%`}</strong>
          <span className="bp-stat-hint">Hired ÷ decided bids</span>
        </div>
        <div className="bp-stat">
          <span className="bp-stat-label">Average quote</span>
          <strong className="bp-stat-value">{loading ? '–' : avgQuote === null ? '—' : formatINR(avgQuote)}</strong>
          <span className="bp-stat-hint">Across all bids</span>
        </div>
      </section>

      <section className="bp-panel">
        <div className="bp-toolbar">
          <div className="bp-tabs" role="tablist">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={tab === key ? 'is-active' : ''}
                onClick={() => setTab(key)}
              >
                {label} <span className="bp-count">{counts[key]}</span>
              </button>
            ))}
          </div>
          <input
            type="search"
            className="bp-search"
            placeholder="Search requirement or client"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search bids"
          />
        </div>

        {loading ? (
          <div className="bp-skeleton-block" />
        ) : bids.length === 0 ? (
          <EmptyState
            title="No bids yet"
            text="Open a matching opportunity, quote your fee and send a short note on how you will do the work."
            action={
              <Link to="/professional/opportunities" className="rp-btn-gold">
                Browse opportunities
              </Link>
            }
          />
        ) : list.length === 0 ? (
          <p className="bp-muted pp-pad">No bids in this view.</p>
        ) : (
          <div className="rp-table-wrap">
            <table className="rp-table bp-table">
              <thead>
                <tr>
                  <th>Requirement</th>
                  <th>Client budget</th>
                  <th>Your quote</th>
                  <th>Competition</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong className="bp-row-title">{p.requirement_title}</strong>
                      <span className="bp-muted bp-small bp-block">
                        {p.business_company || p.business_name} · {p.category_name || 'General'} · {p.city || 'Pan-India'} ·
                        Sent {timeAgo(p.created_at)}
                      </span>
                    </td>
                    <td className="bp-nowrap">{formatBudget(p)}</td>
                    <td className="bp-nowrap">
                      <strong>{formatINR(p.quoted_amount)}</strong>
                      <span className="bp-muted bp-small bp-block">{p.delivery_days ? `${p.delivery_days} days` : '—'}</span>
                    </td>
                    <td className="bp-nowrap">
                      {p.total_bids ?? 1} bid{p.total_bids === 1 ? '' : 's'}
                      {p.is_top_bidder && <span className="bp-pill bp-pill-gold pp-ml">Top bidder</span>}
                    </td>
                    <td>
                      <StatusPill status={p.status} />
                      {p.updated_at && p.updated_at !== p.created_at && (
                        <span className="bp-muted bp-small bp-block">Updated {formatDate(p.updated_at)}</span>
                      )}
                    </td>
                    <td className="bp-actions-cell">
                      <div className="bp-action-group">
                        {(() => {
                          const counts = chatCounts[p.id];
                          const unread = counts ? counts.unread_messages : Number(p.unread_messages || 0);
                          const total = counts ? counts.message_count : Number(p.message_count || 0);
                          return (
                            <button
                              type="button"
                              className="rp-btn-outline bp-btn-sm bp-chat-btn"
                              onClick={() => setChatProposal(p)}
                            >
                              Chat
                              {unread > 0 ? (
                                <span className="bp-chat-badge is-unread">{unread}</span>
                              ) : total > 0 ? (
                                <span className="bp-chat-badge">{total}</span>
                              ) : null}
                            </button>
                          );
                        })()}
                        <button type="button" className="rp-btn-outline bp-btn-sm" onClick={() => openFor(p)}>
                          {p.status === 'submitted' && p.requirement_status === 'open' ? 'Edit bid' : 'View'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {openOpp && (
        <OpportunityDrawer
          key={openOpp.id}
          opp={openOpp}
          myBid={proposals.find((p) => p.requirement_id === openOpp.id)}
          onClose={() => setOpenOpp(null)}
          onChanged={reload}
          onToggleSave={toggleSave}
          saving={savingId === openOpp.id}
        />
      )}

      {chatProposal && (
        <ProposalChatModal
          proposal={chatProposal}
          onClose={() => setChatProposal(null)}
          onMessagesUpdated={handleChatUpdate}
        />
      )}
    </ProfessionalLayout>
  );
}
