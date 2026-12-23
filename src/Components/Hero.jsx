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
      ? `/login/business?service=${encodeURIComponent(searchQuery.trim())}`
      : "/login/business";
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
              <div className="fp-role-head">
                <span className="fp-role-icon fp-icon-gold" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect x="3.5" y="7" width="17" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M8.5 7V5.2C8.5 4.5 9.1 4 9.8 4H14.2C14.9 4 15.5 4.5 15.5 5.2V7" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M3.5 12H20.5" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                </span>
                <div>
                  <h2>I am a Professional</h2>
                  <span>(Service Provider)</span>
                </div>
              </div>
              <p>
                Showcase your expertise, get relevant B2B opportunities and
                grow your practice.
              </p>
              <Link to="/login/professional?mode=register" className="fp-role-btn fp-btn-gold">
                <span>Join as Professional</span>
                <span aria-hidden="true">→</span>
              </Link>
            </article>

            <div className="fp-role-or" aria-hidden="true">
              OR
            </div>

            <article className="fp-role-card fp-role-white">
              <div className="fp-role-head">
                <span className="fp-role-icon fp-icon-navy" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect x="4" y="4" width="10" height="16" rx="1.2" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M14 9H19C19.55 9 20 9.45 20 10V20H14" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M7.5 8H10.5M7.5 11.5H10.5M7.5 15H10.5" stroke="#C89B3C" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </span>
                <div>
                  <h2>I Need a Service</h2>
                  <span>(Service Receiver)</span>
                </div>
              </div>
              <p>
                Post your requirement, receive proposals from experienced
                professionals and choose the right one.
              </p>
              <Link to="/login/business" className="fp-role-btn fp-btn-outline">
                <span>Post Your Requirement</span>
                <span aria-hidden="true">→</span>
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
