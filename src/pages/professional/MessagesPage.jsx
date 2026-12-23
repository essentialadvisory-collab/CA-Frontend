import { Link } from 'react-router-dom';
import { NavIcon } from '../business/portalUi';
import ProfessionalLayout from './ProfessionalLayout';

export default function MessagesPage() {
  return (
    <ProfessionalLayout>
      <section className="bp-hero">
        <div>
          <h1>Messages</h1>
          <p>Direct conversations with your clients.</p>
        </div>
      </section>

      <section className="bp-panel pp-coming">
        <span className="pp-coming-icon" aria-hidden="true">
          <NavIcon name="chat" size={30} />
        </span>
        <h2>Client chat is coming soon</h2>
        <p>
          You&apos;ll be able to message clients about their requirements right here. Until then, everything you need
          to win and deliver work is already in your workspace:
        </p>
        <ul className="pp-coming-list">
          <li>
            <strong>Bids</strong> — explain your approach in the note on every bid you send.
          </li>
          <li>
            <strong>Alerts</strong> — you&apos;re notified when a client hires you.
          </li>
          <li>
            <strong>Active Projects</strong> — mark work delivered and raise an issue if something goes wrong.
          </li>
        </ul>
        <div className="pp-coming-actions">
          <Link to="/professional/bids" className="rp-btn-gold">
            Go to my bids
          </Link>
          <Link to="/notifications" className="rp-btn-outline">
            View alerts
          </Link>
        </div>
      </section>
    </ProfessionalLayout>
  );
}
