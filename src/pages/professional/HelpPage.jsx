import { Link } from 'react-router-dom';
import ProfessionalLayout from './ProfessionalLayout';

const FAQS = [
  {
    q: 'How are requirements matched to me?',
    a: 'RightPro compares each new requirement with your main category, services, skills and location. The match score on every opportunity shows how closely it fits. Keeping My Services & Skills up to date gets you matched more often.',
  },
  {
    q: 'How do I place a good bid?',
    a: 'Open an opportunity, quote a clear fee and delivery time, and explain in the note how you will do the work and what the client will receive. You can edit a bid while it is still under review.',
  },
  {
    q: 'What happens when a client hires me?',
    a: 'You get an alert and the project moves to Active Projects. When the work is done, mark it as delivered. The client then confirms completion, and the fee is added to Earnings.',
  },
  {
    q: 'Can I save a requirement and bid later?',
    a: 'Yes. Tap the bookmark on any opportunity. It stays under Saved Requirements, and the card shows if the requirement closes before you bid.',
  },
  {
    q: 'How do ratings work?',
    a: 'Every member starts at 3.0 stars. After a project is completed, the client can rate you, and your average updates automatically. You can rate the client too.',
  },
  {
    q: 'What if something goes wrong on a project?',
    a: 'Use "Raise an issue" on the project in Active Projects. Our team reviews every issue raised.',
  },
  {
    q: 'Can I also hire professionals with the same account?',
    a: 'Yes. Use "Switch to Hire mode" at the bottom of the sidebar to post requirements as a business with the same login.',
  },
];

export default function HelpPage() {
  return (
    <ProfessionalLayout>
      <section className="bp-hero">
        <div>
          <h1>FAQs</h1>
          <p>Answers to common questions about working on RightPro.</p>
        </div>
        <Link to="/support?new=1" className="rp-btn-gold">
          Raise a support ticket
        </Link>
      </section>

      <div className="pp-grid-main">
        <section className="bp-panel">
          <div className="bp-panel-head">
            <h2>Frequently asked questions</h2>
          </div>
          <div className="pp-faq">
            {FAQS.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="bp-panel">
          <div className="bp-panel-head">
            <h2>Still need help?</h2>
          </div>
          <ul className="pp-help-list">
            <li>
              <strong>Raise a support ticket</strong>
              <span>
                Our team replies in <Link to="/support">Help &amp; Support</Link> and by email.
              </span>
            </li>
            <li>
              <strong>Ask RightPro AI</strong>
              <span>Tap &ldquo;Ask RightPro AI&rdquo; at the bottom right for instant answers, by typing or by voice.</span>
            </li>
            <li>
              <strong>Problem with a project</strong>
              <span>
                Raise an issue from <Link to="/professional/projects">Active Projects</Link> so our team can step in.
              </span>
            </li>
            <li>
              <strong>Account and security</strong>
              <span>
                Change your password, two-factor login and tax details in <Link to="/settings">Settings</Link>.
              </span>
            </li>
            <li>
              <strong>Contact us</strong>
              <span>
                Find our contact details on the <Link to="/#contact-us">RightPro home page</Link>.
              </span>
            </li>
          </ul>
        </section>
      </div>
    </ProfessionalLayout>
  );
}
