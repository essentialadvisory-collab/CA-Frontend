import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../business/portalUi';
import ProfessionalLayout from './ProfessionalLayout';
import { useProData, useSaveToggle } from './proData';
import { OpportunityCard, OpportunityDrawer } from './proUi';

const SORTS = {
  match: { label: 'Best match', fn: (a, b) => b.match_score - a.match_score },
  newest: { label: 'Newest first', fn: (a, b) => new Date(b.created_at) - new Date(a.created_at) },
  budget: {
    label: 'Highest budget',
    fn: (a, b) => Number(b.budget_max ?? b.budget_min ?? 0) - Number(a.budget_max ?? a.budget_min ?? 0),
  },
  fewest: { label: 'Fewest bids', fn: (a, b) => (a.proposals_count ?? 0) - (b.proposals_count ?? 0) },
};

/** Matched opportunities, or (saved) the professional's bookmarked requirements. */
export default function OpportunitiesPage({ saved = false }) {
  const source = saved ? 'saved' : 'matches';
  const data = useProData([source, 'proposals']);
  const items = saved ? data.saved : data.matches;
  const { proposals, loading, error, reload } = data;

  const [searchParams] = useSearchParams();
  const targetReqId = searchParams.get('requirement');
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [urgency, setUrgency] = useState('');
  const [sort, setSort] = useState(saved ? 'newest' : 'match');
  const [openOpp, setOpenOpp] = useState(null);

  useEffect(() => {
    if (!targetReqId || !items.length) return;
    const hit = items.find((m) => m.id === targetReqId);
    if (hit) setOpenOpp(hit);
  }, [targetReqId, items]);
  const [savingId, toggleSave] = useSaveToggle((id, isSaved) => {
    setOpenOpp((o) => (o && o.id === id ? { ...o, is_saved: isSaved } : o));
    reload();
  });

  const categories = useMemo(
    () => [...new Set(items.map((m) => m.category_name).filter(Boolean))].sort(),
    [items]
  );

  const counts = {
    all: items.length,
    new: items.filter((m) => !m.my_bid_status).length,
    bid: items.filter((m) => m.my_bid_status).length,
  };

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((m) => (tab === 'new' ? !m.my_bid_status : tab === 'bid' ? Boolean(m.my_bid_status) : true))
      .filter((m) => !category || m.category_name === category)
      .filter((m) => !urgency || (m.urgency || 'normal') === urgency)
      .filter(
        (m) =>
          !q ||
          [m.title, m.description, m.city, m.category_name, ...(m.suggested_skills || [])]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(q))
      )
      .sort(SORTS[sort].fn);
  }, [items, tab, category, urgency, search, sort]);

  const myBidFor = (id) => proposals.find((p) => p.requirement_id === id);

  return (
    <ProfessionalLayout>
      <section className="bp-hero">
        <div>
          <h1>{saved ? 'Saved requirements' : 'Opportunities'}</h1>
          <p>
            {saved
              ? 'Requirements you bookmarked to bid on later.'
              : 'Open requirements matched to your services, skills and location.'}
          </p>
        </div>
      </section>

      {error && <div className="rp-alert rp-alert-error">{error}</div>}

      <section className="bp-panel">
        <div className="bp-toolbar">
          <div className="bp-tabs" role="tablist">
            {[
              ['all', 'All'],
              ['new', 'Not bid yet'],
              ['bid', 'Bid placed'],
            ].map(([key, label]) => (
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
          <div className="bp-filters">
            <input
              type="search"
              className="bp-search"
              placeholder="Search title, skill or city"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search opportunities"
            />
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select value={urgency} onChange={(e) => setUrgency(e.target.value)} aria-label="Urgency">
              <option value="">Any urgency</option>
              <option value="critical">Immediate</option>
              <option value="urgent">Urgent</option>
              <option value="normal">Normal</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
              {Object.entries(SORTS).map(([k, s]) => (
                <option key={k} value={k}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="bp-skeleton-block" />
        ) : items.length === 0 ? (
          saved ? (
            <EmptyState
              title="No saved requirements"
              text="Tap the bookmark on any opportunity to keep it here until you are ready to bid."
              action={
                <Link to="/professional/opportunities" className="rp-btn-gold">
                  Browse opportunities
                </Link>
              }
            />
          ) : (
            <EmptyState
              title="No matching requirements right now"
              text="You'll get an alert as soon as a business posts work that matches you. Adding services and skills helps you get matched more often."
              action={
                <Link to="/professional/services" className="rp-btn-gold">
                  Update services &amp; skills
                </Link>
              }
            />
          )
        ) : list.length === 0 ? (
          <p className="bp-muted pp-pad">No opportunities match these filters.</p>
        ) : (
          <div className="pp-opp-list">
            {list.map((m) => (
              <OpportunityCard key={m.id} opp={m} onOpen={setOpenOpp} onToggleSave={toggleSave} saving={savingId === m.id} />
            ))}
          </div>
        )}
      </section>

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
