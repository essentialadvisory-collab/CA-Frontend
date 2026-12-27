import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import heroProfessionals from "../assets/hero-professionals.jpg";
import "./Hero.css";

const TRUST_ITEMS = [
  { icon: "shield", label: "Experienced Professionals" },
  { icon: "target", label: "Relevant B2B Matching" },
  { icon: "lock", label: "Secure Communication" },
  { icon: "clipboard", label: "Requirement Tracking" },
  { icon: "headset", label: "Ongoing Support" },
];

const PROVIDER_POINTS = [
  "Create Your Profile",
  "Get Matched with Relevant Requirements",
  "Grow Your Business",
];

const RECEIVER_POINTS = [
  "Describe Your Requirement",
  "Get Matched with Top Professionals",
  "Compare, Connect & Hire",
];

function ProviderIcon() {
  return (
    <svg viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="12" r="5.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M11 26C11 21.6 15 19 20 19C25 19 29 21.6 29 26" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      {[11, 20, 29].map((cx) => (
        <path
          key={cx}
          d={`M${cx} 29.2L${cx + 1.25} 31.7L${cx + 4} 32.1L${cx + 2} 34L${cx + 2.5} 36.7L${cx} 35.4L${cx - 2.5} 36.7L${cx - 2} 34L${cx - 4} 32.1L${cx - 1.25} 31.7Z`}
          stroke="#d4a24c"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

function ReceiverIcon() {
  return (
    <svg viewBox="0 0 40 40" fill="none">
      <circle cx="18" cy="18" r="11" stroke="currentColor" strokeWidth="1.9" />
      <path d="M26 26L33 33" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="18" cy="14.5" r="3" stroke="currentColor" strokeWidth="1.7" />
      <path d="M12.5 23C13.3 20.4 15.4 19 18 19C20.6 19 22.7 20.4 23.5 23" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="11.5" cy="16" r="2" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="24.5" cy="16" r="2" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="fp-role-check" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.6 10.2L8.9 12.4L13.4 7.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg className="fp-role-arrow" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 10H16M11 5L16 10L11 15" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TrustIcon({ name }) {
  switch (name) {
    case "shield":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M12 3L5 6V11.5C5 16 8 19.8 12 21C16 19.8 19 16 19 11.5V6L12 3Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M9.2 12L11.1 13.9L15 10"
            stroke="#C89B3C"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "target":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="12" cy="12" r="4" stroke="#C89B3C" strokeWidth="1.7" />
          <circle cx="12" cy="12" r="1.5" fill="#C89B3C" />
        </svg>
      );
    case "lock":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="5" y="10" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.7" />
          <path d="M8.5 10V7.5C8.5 5.57 10.07 4 12 4C13.93 4 15.5 5.57 15.5 7.5V10" stroke="#C89B3C" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "clipboard":
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="6" y="4.5" width="12" height="15.5" rx="2" stroke="currentColor" strokeWidth="1.7" />
          <path d="M9.5 4.5H14.5V6.5H9.5V4.5Z" stroke="#C89B3C" strokeWidth="1.6" />
          <path d="M9 11H15M9 14.5H13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M4.5 13V11C4.5 6.86 7.86 3.5 12 3.5C16.14 3.5 19.5 6.86 19.5 11V13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <rect x="4" y="12" width="3.5" height="5" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
          <rect x="16.5" y="12" width="3.5" height="5" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
          <path d="M16.5 17C16.5 18.9 14.5 20 12 20" stroke="#C89B3C" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
  }
}

function Hero() {
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const target = searchQuery.trim()
      ? `/post-requirement?q=${encodeURIComponent(searchQuery.trim())}`
      : "/post-requirement";
    navigate(target);
  };

  return (
    <section className="fp-hero-section" id="home">
      <div className="fp-hero-banner">
        <div className="fp-hero-bg-photo">
          <img src={heroProfessionals} alt="" aria-hidden="true" />
          <div className="fp-hero-bg-gradient" aria-hidden="true" />
        </div>

        <div className="fp-hero-container">
          <div className="fp-hero-copy">
            <h1 className="fp-hero-title">
              India&apos;s <span className="fp-gold">B2B</span> Marketplace for
              <br />
              Experienced Professionals
            </h1>
            <p className="fp-hero-lead">
              One Requirement. Multiple Experienced Professional Options.
            </p>
            <p className="fp-hero-desc">
              Connect with experienced B2B professionals, compare proposals and get the
              right expertise for your business requirements.
            </p>

            <form className="fp-search-bar" onSubmit={handleSearch}>
              <span className="fp-search-icon" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.7" />
                  <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="What service are you looking for?"
                aria-label="What service are you looking for?"
              />
              <button type="submit" className="fp-search-btn">
                <span>Post Your Requirement</span>
                <span aria-hidden="true">→</span>
              </button>
            </form>

            <p className="fp-search-examples">
              e.g. GST Notice, Company Registration, Audit, Legal Advisory, Funding
            </p>
          </div>

          <div className="fp-role-cards">
            <article className="fp-role-card fp-role-navy">
              <span className="fp-role-badge fp-badge-navy" aria-hidden="true">
                <ProviderIcon />
              </span>
              <h2 className="fp-role-title">
                <span>I am a</span>
                <strong>Service Provider</strong>
              </h2>
              <p className="fp-role-text">
                Join RightPro and grow your professional practice with quality opportunities.
              </p>
              <ul className="fp-role-points">
                {PROVIDER_POINTS.map((point) => (
                  <li key={point}>
                    <CheckIcon />
                    {point}
                  </li>
                ))}
              </ul>
              <Link to="/join-professional" className="fp-role-btn fp-btn-gold">
                <span>Join as Service Provider</span>
                <ArrowIcon />
              </Link>
            </article>

            <div className="fp-role-or" aria-hidden="true">
              OR
            </div>

            <article className="fp-role-card fp-role-white">
              <span className="fp-role-badge fp-badge-gold" aria-hidden="true">
                <ReceiverIcon />
              </span>
              <h2 className="fp-role-title">
                <span>I am looking for</span>
                <strong>A Service</strong>
              </h2>
              <p className="fp-role-text">
                Post your requirement and connect with the best-suited professionals.
              </p>
              <ul className="fp-role-points">
                {RECEIVER_POINTS.map((point) => (
                  <li key={point}>
                    <CheckIcon />
                    {point}
                  </li>
                ))}
              </ul>
              <Link to="/post-requirement" className="fp-role-btn fp-btn-navy">
                <span>Find a Professional</span>
                <ArrowIcon />
              </Link>
            </article>
          </div>
        </div>
      </div>

      {/* 5-Item Trust Strip */}
      <div className="fp-trust-strip" id="about-us">
        <div className="fp-trust-grid">
          {TRUST_ITEMS.map((item) => (
            <div key={item.label} className="fp-trust-item">
              <span className="fp-trust-icon" aria-hidden="true">
                <TrustIcon name={item.icon} />
              </span>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Hero;
