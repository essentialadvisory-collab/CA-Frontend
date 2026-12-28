import { Link } from "react-router-dom";
import "./LandingSections.css";
import { COMPANY, FAQS, SOCIAL_LINKS } from "../seo/routeMeta";
import { SERVICE_SLUG_BY_ID } from "../content/services";

const SERVICES = [
  { id: "tax", title: "Tax & GST Consulting", icon: "tax" },
  { id: "legal", title: "Legal Services", icon: "legal" },
  { id: "company", title: "Company Registration", icon: "company" },
  { id: "funding", title: "Funding & Finance", icon: "funding" },
  { id: "hr", title: "HR & Recruitment", icon: "hr" },
  { id: "it", title: "IT & Technology", icon: "it" },
  { id: "consulting", title: "Business Consulting", icon: "consulting" },
  { id: "marketing", title: "Marketing & Branding", icon: "marketing" },
];

const STEPS = [
  {
    icon: "post",
    title: "Post Your Requirement",
    desc: "Share your business need with key details.",
  },
  {
    icon: "match",
    title: "Get Matched",
    desc: "We identify suitable professionals for you.",
  },
  {
    icon: "compare",
    title: "Compare Proposals",
    desc: "Review profiles, experience and fee proposals.",
  },
  {
    icon: "connect",
    title: "Connect & Select",
    desc: "Discuss, clarify and choose the right professional.",
  },
  {
    icon: "track",
    title: "Track & Complete",
    desc: "Monitor progress, receive deliverables and give feedback.",
  },
];

const WHY_ITEMS = [
  {
    icon: "verified",
    title: "Experienced Professionals",
    desc: "Seasoned B2B experts across domains.",
  },
  {
    icon: "fit",
    title: "Right Expertise, Right Fit",
    desc: "Match based on your specific requirement.",
  },
  {
    icon: "secure",
    title: "Structured & Secure Process",
    desc: "From discussion to assignment completion.",
  },
  {
    icon: "growth",
    title: "B2B Growth Platform",
    desc: "For both businesses and professionals.",
  },
];

function ServiceIcon({ name }) {
  switch (name) {
    case "tax":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="5" y="3.5" width="14" height="17" rx="2" stroke="currentColor" strokeWidth="1.7" />
          <path d="M8.5 8H15.5M8.5 12H15.5M8.5 16H12.5" stroke="#C89B3C" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "legal":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M12 4V19M7 19H17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M5 8H19" stroke="#C89B3C" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M6.5 8L4.5 13H8.5L6.5 8ZM17.5 8L15.5 13H19.5L17.5 8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case "company":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="4" y="4.5" width="10" height="15.5" rx="1.2" stroke="currentColor" strokeWidth="1.7" />
          <path d="M14 9.5H19C19.55 9.5 20 9.95 20 10.5V20H14" stroke="#C89B3C" strokeWidth="1.7" />
          <path d="M7.5 8.5H10.5M7.5 12H10.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "funding":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.7" />
          <path d="M9 9H15M9 12H14M10 12L14 17" stroke="#C89B3C" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "hr":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="9.5" cy="8.5" r="3" stroke="currentColor" strokeWidth="1.7" />
          <path d="M4 18.5C4.5 15.5 6.8 14 9.5 14C12.2 14 14.5 15.5 15 18.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="16.5" cy="9.5" r="2.2" stroke="#C89B3C" strokeWidth="1.7" />
          <path d="M16 14.5C18 14.8 19.6 16.2 20 18.5" stroke="#C89B3C" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "it":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="3.5" y="5" width="17" height="11" rx="1.8" stroke="currentColor" strokeWidth="1.7" />
          <path d="M8.5 19.5H15.5M12 16V19.5" stroke="#C89B3C" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "consulting":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.7" />
          <path d="M12 7.5V12L15 14" stroke="#C89B3C" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M4 16L9.5 10.5L13.5 14L20 7.5" stroke="#C89B3C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15.5 7.5H20V12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

function StepIcon({ name }) {
  switch (name) {
    case "post":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="5" y="4" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.7" />
          <path d="M8.5 9H15.5M8.5 13H13.5" stroke="#C89B3C" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "match":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="10" cy="9" r="3.2" stroke="currentColor" strokeWidth="1.7" />
          <path d="M4.5 18.5C5 15.8 7.2 14 10 14C12.8 14 15 15.8 15.5 18.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M16.5 10.5L18 12L21 9" stroke="#C89B3C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "compare":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="4" y="5" width="7" height="14" rx="1.4" stroke="currentColor" strokeWidth="1.7" />
          <rect x="13" y="5" width="7" height="14" rx="1.4" stroke="#C89B3C" strokeWidth="1.7" />
        </svg>
      );
    case "connect":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M5 7H19V15H9L5 18.5V7Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M9 11H15" stroke="#C89B3C" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.7" />
          <path d="M8.5 12.2L10.8 14.5L15.5 9.8" stroke="#C89B3C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

function WhyIcon({ name }) {
  switch (name) {
    case "verified":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M12 3L5 6V11.5C5 16 8 19.8 12 21C16 19.8 19 16 19 11.5V6L12 3Z" stroke="#D4A24C" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 12L11 14L15 10" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "fit":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="8" stroke="#D4A24C" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="4" stroke="#ffffff" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="1.4" fill="#D4A24C" />
        </svg>
      );
    case "secure":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="4.5" y="4.5" width="15" height="15" rx="3" stroke="#D4A24C" strokeWidth="1.8" />
          <path d="M8.5 12H15.5M12 8.5V15.5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M4 17L9.5 11.5L13.5 15L20 8" stroke="#D4A24C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15.5 8H20V12.5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

function SocialIcon({ name }) {
  const paths = {
    linkedin:
      "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4v11.25H3V9.75zm6.5 0h3.83v1.54h.06c.53-1 1.84-2.06 3.79-2.06 4.05 0 4.8 2.67 4.8 6.13V21h-4v-5.03c0-1.2-.02-2.74-1.67-2.74-1.67 0-1.93 1.3-1.93 2.65V21h-4V9.75z",
    facebook:
      "M13.5 21v-7.5h2.53l.38-2.94H13.5V8.69c0-.85.24-1.43 1.46-1.43h1.56V4.63A20.8 20.8 0 0 0 14.25 4.5c-2.25 0-3.79 1.37-3.79 3.9v2.16H7.92v2.94h2.54V21h3.04z",
    youtube:
      "M21.58 7.19a2.51 2.51 0 0 0-1.77-1.78C18.25 5 12 5 12 5s-6.25 0-7.81.41a2.51 2.51 0 0 0-1.77 1.78C2 8.75 2 12 2 12s0 3.25.42 4.81a2.51 2.51 0 0 0 1.77 1.78C5.75 19 12 19 12 19s6.25 0 7.81-.41a2.51 2.51 0 0 0 1.77-1.78C22 15.25 22 12 22 12s0-3.25-.42-4.81zM10 15V9l5.2 3-5.2 3z",
    google:
      "M21.35 11.1H12v2.9h5.35c-.5 2.38-2.56 3.75-5.35 3.75a5.75 5.75 0 1 1 3.74-10.11l2.1-2.1A8.75 8.75 0 1 0 12 20.75c4.37 0 8.35-3.17 8.35-8.75 0-.3-.03-.6-.1-.9z",
  };
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  );
}

function LandingSections() {
  return (
    <>
      {/* Explore Key Professional Services */}
      <section className="fp-section fp-services-section" id="explore-services">
        <div className="fp-container">
          <div className="fp-section-head-row">
            <h2 className="fp-section-title">
              Explore Key <span className="fp-gold">Professional Services</span>
            </h2>
            <Link to="/services" className="fp-view-all-link">
              View all services →
            </Link>
          </div>

          <div className="fp-services-grid">
            {SERVICES.map((service) => (
              <Link
                key={service.id}
                to={`/services/${SERVICE_SLUG_BY_ID[service.id]}`}
                className="fp-service-card"
              >
                <span className="fp-service-icon" aria-hidden="true">
                  <ServiceIcon name={service.icon} />
                </span>
                <span className="fp-service-title">{service.title}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How RIGHTPRO Works */}
      <section className="fp-section fp-how-section" id="how-it-works">
        <div className="fp-container">
          <div className="fp-section-head-center">
            <h2 className="fp-section-title">
              How <span className="fp-gold">RIGHTPRO</span> Works
            </h2>
            <p className="fp-section-subtitle">
              A simple and transparent process to get your work done.
            </p>
          </div>

          <div className="fp-steps-grid">
            {STEPS.map((step, index) => (
              <div key={step.title} className="fp-step-card">
                <div className="fp-step-icon-wrap">
                  <span className="fp-step-icon" aria-hidden="true">
                    <StepIcon name={step.icon} />
                  </span>
                  {index < STEPS.length - 1 && (
                    <span className="fp-step-arrow" aria-hidden="true">
                      →
                    </span>
                  )}
                </div>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose RIGHTPRO? */}
      <section className="fp-why-section" id="why-rightpro">
        <div className="fp-container">
          <div className="fp-section-head-center">
            <h2 className="fp-section-title fp-title-light">
              Why Choose <span className="fp-gold">RIGHTPRO</span>?
            </h2>
          </div>

          <div className="fp-why-grid">
            {WHY_ITEMS.map((item) => (
              <div key={item.title} className="fp-why-card">
                <span className="fp-why-icon" aria-hidden="true">
                  <WhyIcon name={item.icon} />
                </span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials (Coming Soon) */}
      <section className="fp-section fp-testimonials-section" id="testimonials">
        <div className="fp-container">
          <div className="fp-section-head-center">
            <h2 className="fp-section-title">
              What Our <span className="fp-gold">Users Say</span>
            </h2>
            <p className="fp-section-subtitle">
              Real feedback from B2B businesses and experienced professionals using RIGHTPRO.
            </p>
          </div>

          <div className="fp-testimonial-coming-soon">
            <span className="fp-coming-soon-badge">COMING SOON</span>
            <h3>Client &amp; Professional Testimonials Coming Soon</h3>
            <p>
              Verified stories from our growing B2B community will be published here shortly.
            </p>
          </div>
        </div>
      </section>

      {/* Frequently asked questions (also published as FAQPage structured data) */}
      <section className="fp-section fp-faq-section" id="faqs" aria-labelledby="fp-faq-title">
        <div className="fp-container">
          <div className="fp-section-head-center">
            <h2 className="fp-section-title" id="fp-faq-title">
              Frequently Asked <span className="fp-gold">Questions</span>
            </h2>
            <p className="fp-section-subtitle">
              Quick answers about hiring and working through RIGHTPRO.
            </p>
          </div>

          <div className="fp-faq-list">
            {FAQS.map((item, index) => (
              <details key={item.q} className="fp-faq-item" open={index === 0}>
                <summary>
                  <h3>{item.q}</h3>
                  <span className="fp-faq-toggle" aria-hidden="true" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="fp-cta-section">
        <div className="fp-container">
          <div className="fp-cta-banner">
            <h2>
              <span className="fp-gold">Your Requirement</span> Deserves the Right
              Expertise.
            </h2>
            <p>Get connected with the right professional through RIGHTPRO.</p>
            <Link to="/post-requirement" className="fp-cta-btn">
              <span>Post Your Requirement Today</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="fp-footer" id="contact-us">
        <div className="fp-container">
          <div className="fp-footer-grid">
            <div className="fp-footer-brand">
              <div className="fp-footer-logo">
                <div>
                  <img src="/brand/rightpro-logo-light.png" alt="RightPro" width="150" height="30" />
                  <span>A Platform for Every Professional</span>
                </div>
              </div>
              <p className="fp-footer-tagline">
                Right Professional. Right Requirement. Right Connection.
              </p>
            </div>

            <div className="fp-footer-col">
              <h4>Quick Links</h4>
              <ul>
                <li><a href="#about-us">About Us</a></li>
                <li><a href="#how-it-works">How It Works</a></li>
                <li><Link to="/services">Services</Link></li>
                <li><Link to="/guides">Business Guides</Link></li>
                <li><a href="#why-rightpro">Why RIGHTPRO</a></li>
              </ul>
            </div>

            <div className="fp-footer-col">
              <h4>Support</h4>
              <ul>
                <li><a href="#faqs">FAQs</a></li>
                <li><a href="#contact-us">Contact Us</a></li>
                <li><a href="#contact-us">Grievance Redressal</a></li>
              </ul>
            </div>

            <div className="fp-footer-col">
              <h4>Legal</h4>
              <ul>
                <li><Link to="/terms-and-conditions">Terms &amp; Conditions</Link></li>
                <li><Link to="/privacy-policy">Privacy Policy</Link></li>
                <li><a href="#contact-us">Refund Policy</a></li>
                <li><Link to="/user-agreement">User Agreement</Link></li>
              </ul>
            </div>

            <div className="fp-footer-col">
              <h4>Connect With Us</h4>
              <div className="fp-social-row">
                {SOCIAL_LINKS.map((link) => (
                  <a
                    key={link.id}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer me"
                    aria-label={link.label}
                    title={link.label}
                  >
                    <SocialIcon name={link.id} />
                  </a>
                ))}
              </div>
              <p className="fp-footer-copy">
                © 2026 RIGHTPRO | A platform of Business Advisory Solutions Private Limited.
              </p>
              <address className="fp-footer-address">
                Registered office: {COMPANY.address.streetAddress}, {COMPANY.address.addressLocality} –{" "}
                {COMPANY.address.postalCode}, {COMPANY.address.addressRegion}, India
                <br />
                CIN: {COMPANY.cin}
              </address>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}

export default LandingSections;
