import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../business/portalUi';
import ProfessionalLayout from './ProfessionalLayout';
import { formatDate, useProData } from './proData';

function Stars({ value }) {
  const full = Math.round(value);
  return (
    <span className="pp-stars" aria-label={`${value} out of 5`}>
      {'★'.repeat(full)}
      <span className="pp-stars-off">{'★'.repeat(5 - full)}</span>
    </span>
  );
}

export default function ReviewsPage() {
  const { user } = useAuth();
  const { reviews, loading, error } = useProData(['reviews']);

  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : Number(user?.rating_avg ?? 3);
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, count: reviews.filter((r) => r.rating === n).length }));
  const maxCount = Math.max(1, ...dist.map((d) => d.count));

  return (
    <ProfessionalLayout>
      <section className="bp-hero">
        <div>
          <h1>Reviews &amp; ratings</h1>
          <p>What clients say about working with you.</p>
        </div>
      </section>

      {error && <div className="rp-alert rp-alert-error">{error}</div>}

      <div className="pp-grid-main pp-grid-rev">
        <section className="bp-panel pp-rating-summary">
          <strong className="pp-rating-big">{avg.toFixed(1)}</strong>
          <Stars value={avg} />
          <p className="bp-muted">
            {reviews.length
              ? `Based on ${reviews.length} review${reviews.length === 1 ? '' : 's'}`
              : 'Every new member starts at 3.0 until the first review arrives.'}
          </p>
          <ul className="pp-dist" aria-label="Ratings breakdown">
            {dist.map((d) => (
              <li key={d.n}>
                <span>{d.n} ★</span>
                <span className="pp-dist-bar">
                  <span style={{ width: `${(d.count / maxCount) * 100}%` }} />
                </span>
                <strong>{d.count}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className="bp-panel">
          <div className="bp-panel-head">
            <h2>Client reviews</h2>
          </div>
          {loading ? (
            <div className="bp-skeleton-block" />
          ) : reviews.length === 0 ? (
            <EmptyState
              title="No reviews yet"
              text="Clients can rate you after they mark a project as completed. Great work and clear updates lead to great reviews."
              action={
                <Link to="/professional/projects" className="rp-btn-outline">
                  View my projects
                </Link>
              }
            />
          ) : (
            <ul className="pp-reviews">
              {reviews.map((r) => (
                <li key={r.id}>
                  <div className="pp-review-head">
                    <div>
                      <strong>{r.reviewer_company || r.reviewer_name}</strong>
                      {r.requirement_title && <span className="bp-muted bp-small">{r.requirement_title}</span>}
                    </div>
                    <div className="pp-review-meta">
                      <Stars value={r.rating} />
                      <time>{formatDate(r.created_at)}</time>
                    </div>
                  </div>
                  {r.comment ? <p>{r.comment}</p> : <p className="bp-muted">No written comment.</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </ProfessionalLayout>
  );
}
