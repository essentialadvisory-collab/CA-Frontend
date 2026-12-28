import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { proposalsApi } from '../../lib/api';
import ProposalChatModal from '../portal/ProposalChatModal';
import ProfessionalProfileModal from './ProfessionalProfileModal';
import BusinessLayout from './BusinessLayout';
import { errorText, formatINR, timeAgo, useBusinessData } from './businessData';
import { Avatar, EmptyState, StatusPill } from './portalUi';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'accepted', label: 'Hired' },
  { id: 'rejected', label: 'Declined' },
];

const SORTS = {
  newest: { label: 'Newest first', fn: (a, b) => new Date(b.created_at) - new Date(a.created_at) },
  price: { label: 'Lowest quote', fn: (a, b) => Number(a.quoted_amount ?? Infinity) - Number(b.quoted_amount ?? Infinity) },
  rating: { label: 'Highest rated', fn: (a, b) => Number(b.rating_avg || 0) - Number(a.rating_avg || 0) },
  experience: { label: 'Most experienced', fn: (a, b) => Number(b.experience_years || 0) - Number(a.experience_years || 0) },
  fastest: { label: 'Fastest delivery', fn: (a, b) => Number(a.delivery_days ?? Infinity) - Number(b.delivery_days ?? Infinity) },
};

export default function ProposalsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { proposals, requirements, loading, error, reload } = useBusinessData({ assignments: false });
  const [tab, setTab] = useState('all');
  const [reqFilter, setReqFilter] = useState(() => searchParams.get('requirement') || 'all');
  const [sort, setSort] = useState('newest');
  const [hiring, setHiring] = useState('');
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [chatProposal, setChatProposal] = useState(null);
  const [profileProposal, setProfileProposal] = useState(null);
  const [chatCounts, setChatCounts] = useState({});

  useEffect(() => {
    const chatId = searchParams.get('chat');
    if (!chatId || loading || proposals.length === 0) return;
    const target = proposals.find((p) => p.id === chatId);
    if (target) {
      setChatProposal(target);
      const next = new URLSearchParams(searchParams);
      next.delete('chat');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, loading, proposals]);

  const handleChatUpdate = (proposalId, stats) => {
    setChatCounts((prev) => ({ ...prev, [proposalId]: stats }));
  };

  const rows = useMemo(() => {
    const matchesTab = (p) =>
      tab === 'all' || (tab === 'new' && ['submitted', 'shortlisted'].includes(p.status)) || p.status === tab;
    return proposals
      .filter((p) => reqFilter === 'all' || p.requirement_id === reqFilter)
      .filter(matchesTab)
      .sort(SORTS[sort].fn);
  }, [proposals, reqFilter, tab, sort]);

  // Lowest quote per requirement, to flag the best price.
  const lowestByReq = useMemo(() => {
    const map = {};
    for (const p of proposals) {
      if (p.quoted_amount == null) continue;
      const v = Number(p.quoted_amount);
      if (map[p.requirement_id] === undefined || v < map[p.requirement_id]) map[p.requirement_id] = v;
    }
    return map;
  }, [proposals]);

  const count = (id) => proposals.filter((p) => (id === 'all' ? true : id === 'new' ? ['submitted', 'shortlisted'].includes(p.status) : p.status === id)).length;

  const hire = async (p) => {
    setHiring(p.id);
    setActionError('');
    setNotice('');
    try {
      await proposalsApi.accept(p.id);
      setNotice(`${p.professional_name} is hired for “${p.requirement_title}”. Track the work under Hired Professionals.`);
      await reload();
    } catch (err) {
      setActionError(errorText(err, 'Unable to accept this proposal.'));
    } finally {
      setHiring('');
    }
  };

  const reqsWithBids = requirements.filter((r) => proposals.some((p) => p.requirement_id === r.id));

  return (
    <BusinessLayout>
      <section className="bp-hero">
        <div>
          <h1>Proposals &amp; Bids</h1>
          <p>Compare quotes from experienced professionals side by side and hire the right one in a click.</p>
        </div>
      </section>

      {(error || actionError) && <div className="rp-alert rp-alert-error">{error || actionError}</div>}
      {notice && (
        <div className="rp-alert rp-alert-success">
          <span>{notice}</span>
          <Link to="/business/engagements" className="rp-btn-outline">
            View engagement
          </Link>
        </div>
      )}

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
                <span>{count(t.id)}</span>
              </button>
            ))}
          </div>
          <div className="bp-filters">
            <select value={reqFilter} onChange={(e) => setReqFilter(e.target.value)} aria-label="Requirement">
              <option value="all">All requirements</option>
              {reqsWithBids.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title.length > 48 ? `${r.title.slice(0, 48)}…` : r.title}
                </option>
              ))}
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by">
              {Object.entries(SORTS).map(([id, s]) => (
                <option key={id} value={id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="bp-skeleton-block" />
        ) : proposals.length === 0 ? (
          <EmptyState
            title="No proposals yet"
            text="Matched professionals are notified as soon as you post. Their quotes, timelines and profiles will appear here for you to compare."
            action={
              <Link to="/post-requirement" className="rp-btn-gold">
                Post a requirement
              </Link>
            }
          />
        ) : rows.length === 0 ? (
          <p className="bp-muted bp-pad">No proposals match this filter.</p>
        ) : (
          <div className="bp-proposals">
            {rows.map((p) => {
              const isLowest = p.quoted_amount != null && Number(p.quoted_amount) === lowestByReq[p.requirement_id];
              const canHire = ['submitted', 'shortlisted'].includes(p.status) && p.requirement_status === 'open';
              return (
                <article key={p.id} className="bp-proposal">
                  <div className="bp-proposal-who">
                    <Avatar user={{ full_name: p.professional_name }} photoUrl={p.professional_photo_url} size={44} />
                    <div>
                      <button type="button" className="bp-row-title" onClick={() => setProfileProposal(p)}>
                        {p.professional_name}
                      </button>
                      <span className="bp-muted">
                        ★ {Number(p.rating_avg || 3).toFixed(1)}
                        {p.rating_count ? ` (${p.rating_count})` : ''} · {p.experience_years ?? 0} yrs experience
                      </span>
                      <span className="bp-muted">
                        {p.qualification || 'Professional'}
                        {p.city ? ` · ${p.city}` : ''}
                      </span>
                    </div>
                  </div>
                  <div className="bp-proposal-body">
                    <span className="bp-eyebrow">For: {p.requirement_title}</span>
                    {p.cover_note ? <p>{p.cover_note}</p> : <p className="bp-muted">No cover note.</p>}
                    <span className="bp-muted">Received {timeAgo(p.created_at)}</span>
                  </div>
                  <div className="bp-proposal-side">
                    <strong className="bp-quote">{formatINR(p.quoted_amount)}</strong>
                    <span className="bp-muted">{p.delivery_days ? `Delivery in ${p.delivery_days} days` : 'Timeline on discussion'}</span>
                    <div className="bp-proposal-tags">
                      {isLowest && <span className="bp-pill bp-pill-green">Best price</span>}
                      {p.is_top_bidder && <span className="bp-pill bp-pill-gold">Top bidder</span>}
                      <StatusPill status={p.status} />
                    </div>
                    <div className="bp-action-group">
                      <button type="button" className="rp-btn-outline bp-btn-sm" onClick={() => setProfileProposal(p)}>
                        View profile
                      </button>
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
                      {canHire && (
                        <button type="button" className="rp-btn-gold" onClick={() => hire(p)} disabled={hiring === p.id}>
                          {hiring === p.id ? 'Hiring…' : 'Accept & hire'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {profileProposal && (
        <ProfessionalProfileModal
          proposalId={profileProposal.id}
          onClose={() => setProfileProposal(null)}
          onChat={() => {
            setChatProposal(profileProposal);
            setProfileProposal(null);
          }}
        />
      )}

      {chatProposal && (
        <ProposalChatModal
          proposal={chatProposal}
          onClose={() => setChatProposal(null)}
          onMessagesUpdated={handleChatUpdate}
        />
      )}
    </BusinessLayout>
  );
}
