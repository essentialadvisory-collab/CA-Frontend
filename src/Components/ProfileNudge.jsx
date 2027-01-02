import { Link } from 'react-router-dom';
import './ProfileNudge.css';

/**
 * Shown on a dashboard while profile strength is below `threshold` percent:
 * greets the user by name and links straight to the profile form.
 */
export default function ProfileNudge({ name, percent, to, threshold = 50 }) {
  if (typeof percent !== 'number' || percent >= threshold) return null;
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  return (
    <div className="pn-card" role="status">
      <span className="pn-ring" style={{ '--pn-pct': `${Math.max(0, Math.min(100, percent))}%` }} aria-hidden="true">
        <span>{percent}%</span>
      </span>
      <div className="pn-text">
        <strong>
          {first}, your profile is only {percent}% complete.
        </strong>
        <p>Complete profiles above {threshold}% are matched more often and earn more trust. It only takes a few minutes.</p>
      </div>
      <Link to={to} className="pn-btn">
        Update {first}&apos;s profile →
      </Link>
    </div>
  );
}
