import { Link } from 'react-router-dom';
import { Breadcrumbs } from './ContentPages';
import { useScrollTop } from './useScrollTop';
import './ContentPages.css';
import './AboutContact.css';

const FOR_BUSINESSES = [
  'Post business requirements and project details.',
  'Discover professionals relevant to their needs.',
  'Receive and compare professional proposals.',
  'Evaluate expertise, experience, scope and fees.',
  'Connect with and select the suitable professional.',
];

const FOR_PROFESSIONALS = [
  'Create a professional profile and showcase expertise.',
  'List services and areas of specialization.',
  'Discover relevant business opportunities.',
  'Submit proposals against suitable requirements.',
  'Connect with potential clients and grow their practice.',
];

const NETWORK = [
  'Taxation, GST and Regulatory Compliance',
  'Audit, Accounting and Financial Services',
  'Chartered Accountants, Company Secretaries and Cost Accountants',
  'Legal Advisory and Intellectual Property',
  'Corporate and Secretarial Services',
  'Business and Management Consulting',
  'Finance, Banking and Business Valuation',
  'Startup, MSME and Government Advisory',
  'HR, Payroll and Recruitment',
  'IT, Software and Technology Solutions',
  'Digital Marketing, Branding and SEO',
  'Import–Export and International Trade',
  'Quality Certification and Testing',
  'Logistics and Supply Chain',
  'Architecture, Engineering and Technical Consultancy',
];

const DIFFERENT = [
  ['Requirement-Based Connections', 'Businesses begin with their actual requirements, helping identify professionals with relevant expertise.'],
  ['Multiple Professional Options', 'Businesses can receive proposals from different professionals and evaluate suitable alternatives.'],
  ['Professional Visibility', 'Service providers can showcase their qualifications, experience, services and areas of specialization.'],
  ['Better Informed Decisions', 'Businesses can compare proposals, scope, timelines and professional offerings before making a selection.'],
  ['Technology-Enabled Platform', 'RIGHTPRO uses technology to simplify requirement posting, professional discovery, matching and communication.'],
];

export default function AboutPage() {
  useScrollTop('about');

  return (
    <main className="cp-page ab-page">
      <header className="cp-hero">
        <div className="cp-wrap">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'About RIGHTPRO' }]} />
          <p className="ab-eyebrow">About RIGHTPRO</p>
          <h1>Connecting Businesses with the Right Professional Expertise</h1>
          <p className="cp-lead ab-lead-strong">
            RIGHTPRO is India&apos;s B2B marketplace connecting businesses with qualified professionals, consultants and
            service providers across diverse industries and professional domains.
          </p>
          <p className="cp-lead">
            Every business has different requirements. Whether it is taxation, audit, legal compliance, company
            registration, financial advisory, technology, human resources or business consulting, finding the right
            professional can make a meaningful difference.
          </p>
          <p className="cp-lead">
            RIGHTPRO aims to simplify this process by bringing businesses and professionals together on one platform,
            making it easier to discover expertise, exchange proposals and establish professional connections.
          </p>
        </div>
      </header>

      <div className="cp-wrap cp-body">
        <section className="cp-section" aria-labelledby="ab-purpose">
          <h2 id="ab-purpose">Our Purpose</h2>
          <p className="ab-text">
            We believe that finding the right professional should be simpler, more transparent and more accessible.
          </p>
          <p className="ab-text">
            RIGHTPRO provides a platform where businesses can describe their requirements, discover relevant
            professionals, receive proposals, compare their expertise and offerings, and make informed decisions.
          </p>
          <p className="ab-text">
            At the same time, professionals get an opportunity to showcase their qualifications, experience and services,
            discover relevant business requirements and expand their professional reach.
          </p>
        </section>

        <section className="cp-section" aria-labelledby="ab-how">
          <h2 id="ab-how">How RIGHTPRO Works</h2>
          <div className="ab-two">
            <article className="ab-panel">
              <h3>For Businesses</h3>
              <ul className="cp-checks">
                {FOR_BUSINESSES.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <Link to="/post-requirement" className="ab-panel-link">
                Post a Requirement <span aria-hidden="true">→</span>
              </Link>
            </article>
            <article className="ab-panel ab-panel-gold">
              <h3>For Professionals</h3>
              <ul className="cp-checks">
                {FOR_PROFESSIONALS.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <Link to="/join-professional" className="ab-panel-link">
                Create Your Profile <span aria-hidden="true">→</span>
              </Link>
            </article>
          </div>
        </section>

        <section className="cp-section" aria-labelledby="ab-network">
          <h2 id="ab-network">Our Professional Network</h2>
          <p className="ab-text">
            RIGHTPRO aims to bring together professionals and service providers from a wide range of domains, including:
          </p>
          <ul className="ab-network">
            {NETWORK.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="cp-section" aria-labelledby="ab-different">
          <h2 id="ab-different">What Makes RIGHTPRO Different?</h2>
          <ul className="cp-feature-grid ab-diff">
            {DIFFERENT.map(([title, text]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="cp-section" aria-labelledby="ab-vision">
          <h2 id="ab-vision" className="ab-visually-hidden">
            Our Vision and Mission
          </h2>
          <div className="ab-two">
            <article className="ab-panel ab-statement">
              <h3>Our Vision</h3>
              <p>
                To build a trusted and accessible professional services marketplace where businesses can find the right
                expertise and professionals can discover meaningful opportunities, irrespective of their location.
              </p>
            </article>
            <article className="ab-panel ab-statement ab-panel-gold">
              <h3>Our Mission</h3>
              <p>
                To make professional services more accessible by creating meaningful connections between businesses and
                professionals through a simple, structured and technology-enabled platform.
              </p>
            </article>
          </div>
        </section>

        <section className="cp-section" aria-labelledby="ab-commitment">
          <h2 id="ab-commitment">Our Commitment</h2>
          <p className="ab-text">
            RIGHTPRO is committed to creating an environment that encourages professional connections, informed choices,
            transparency and business growth.
          </p>
          <p className="ab-text">We aim to make every business requirement an opportunity to find the right expertise.</p>
        </section>

        <aside className="cp-cta ab-cta">
          <h2>RIGHTPRO – Right Professional. Right Requirement. Right Connection.</h2>
          <div className="ab-cta-actions">
            <Link to="/post-requirement" className="cp-cta-btn">
              Post Your Requirement <span aria-hidden="true">→</span>
            </Link>
            <Link to="/join-professional" className="ab-cta-secondary">
              Join as a Professional
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
