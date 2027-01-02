import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import heroTeam from "../assets/hero-team.webp";
import heroTeamSmall from "../assets/hero-team-480.webp";
import "./Hero.css";

const TRUST_ITEMS = [
  { icon: "shield", line1: "Verified", line2: "Professionals" },
  { icon: "layers", line1: "Wide Range", line2: "of Services" },
  { icon: "bolt", line1: "Quick &", line2: "Relevant Matching" },
  { icon: "handshake", line1: "Compare", line2: "Proposals" },
  { icon: "sprout", line1: "Grow", line2: "Your Business" },
];

const stroke = { stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" };

function ProviderIcon() {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="20" r="8" {...stroke} strokeWidth="2.6" />
      <circle cx="15" cy="25" r="6" {...stroke} strokeWidth="2.6" />
      <circle cx="49" cy="25" r="6" {...stroke} strokeWidth="2.6" />
      <path d="M18 50V45C18 37.8 24.3 32 32 32C39.7 32 46 37.8 46 45V50H18Z" {...stroke} strokeWidth="2.6" />
      <path d="M13.5 50H4V45.5C4 39.7 8.4 35.5 14 35.5C15.5 35.5 16.9 35.8 18.2 36.3" {...stroke} strokeWidth="2.6" />
      <path d="M50.5 50H60V45.5C60 39.7 55.6 35.5 50 35.5C48.5 35.5 47.1 35.8 45.8 36.3" {...stroke} strokeWidth="2.6" />
    </svg>
  );
}

function ReceiverIcon() {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect x="18" y="8" width="28" height="48" rx="2" {...stroke} strokeWidth="2.6" />
      <path d="M8 56V28H18M56 56V28H46M4 56H60" {...stroke} strokeWidth="2.6" />
      <path d="M26 17H29M35 17H38M26 26H29M35 26H38M26 35H29M35 35H38M12 36H13M12 45H13M51 36H52M51 45H52" {...stroke} strokeWidth="3" />
      <path d="M28 56V45H36V56" {...stroke} strokeWidth="2.6" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg className="fp-role-arrow" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 10H16M11 5L16 10L11 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TrustIcon({ name }) {
  switch (name) {
    case "shield":
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M16 3.5L6 7.5V15C6 21.2 10.2 26.6 16 28.5C21.8 26.6 26 21.2 26 15V7.5L16 3.5Z" {...stroke} />
          <path d="M11.5 16L14.6 19L20.8 12.6" {...stroke} strokeWidth="2.2" />
        </svg>
      );
    case "layers":
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M16 4L29 11L16 18L3 11L16 4Z" {...stroke} />
          <path d="M3 16L16 23L29 16" {...stroke} />
          <path d="M3 21L16 28L29 21" {...stroke} />
        </svg>
      );
    case "bolt":
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M18.5 3L6.5 18H15L13 29L25.5 13.5H17L18.5 3Z" {...stroke} />
        </svg>
      );
    case "handshake":
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M2 11L7 8L11 10" {...stroke} />
          <path d="M30 11L25 8L19.5 9.5L13.5 13.5C12.5 14.2 12.6 15.7 13.7 16.2C14.5 16.6 15.5 16.4 16.1 15.8L18.5 13.5L25.5 19.5" {...stroke} />
          <path d="M2 11L6 21L8.5 23.5" {...stroke} />
          <path d="M30 11L26.5 20L25.5 19.5" {...stroke} />
          <path d="M8.5 23.5C9.3 24.3 10.6 24.3 11.4 23.5C12.2 22.7 12.2 21.4 11.4 20.6M11.4 23.5L13 25.1C13.8 25.9 15.1 25.9 15.9 25.1C16.7 24.3 16.7 23 15.9 22.2M15.9 25.1L17 26.2C17.8 27 19.1 27 19.9 26.2C20.7 25.4 20.7 24.1 19.9 23.3M19.9 26.2C20.7 27 22 27 22.8 26.2C23.6 25.4 23.6 24.1 22.8 23.3L19.5 20" {...stroke} />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M16 29V15" {...stroke} />
          <path d="M16 18C16 11.5 20.5 7 28 7C28 14 23.5 18 16 18Z" {...stroke} />
          <path d="M16 21C16 16 12.5 12.5 5 12.5C5 18 9 21.5 16 21Z" {...stroke} />
          <path d="M9 29H23" {...stroke} />
        </svg>
      );
  }
}

/* Soft gold and blue arcs behind the hero, like the brand artwork. Decorative only. */
function HeroSwooshes() {
  return (
    <svg className="fp-hero-swoosh" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 640C160 600 260 690 420 760C520 805 560 850 560 900H0Z" fill="#cfe6f8" opacity="0.7" />
      <path d="M0 652C90 628 170 636 250 668" stroke="#e7b34b" strokeWidth="14" fill="none" strokeLinecap="round" opacity="0.9" />
      <path d="M0 700C80 684 160 690 240 716" stroke="#f3d48d" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.8" />
      <path d="M1600 470C1500 520 1440 560 1400 640" stroke="#e7b34b" strokeWidth="12" fill="none" strokeLinecap="round" opacity="0.85" />
      <path d="M1600 780C1480 800 1380 850 1330 900H1600Z" fill="#cfe6f8" opacity="0.75" />
      <path d="M1600 820C1500 835 1430 865 1395 900" stroke="#e7b34b" strokeWidth="10" fill="none" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

function Hero() {
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/post-requirement?q=${encodeURIComponent(q)}` : "/post-requirement");
  };

  return (
    <section className="fp-hero-section" id="home">
      <HeroSwooshes />

      <div className="fp-hero-photo">
        <img
          src={heroTeam}
          srcSet={`${heroTeamSmall} 480w, ${heroTeam} 760w`}
          sizes="(max-width: 960px) 100vw, 50vw"
          width="760"
          height="444"
          alt="Two professionals reviewing a business requirement on a laptop"
          fetchPriority="high"
          decoding="async"
        />
      </div>

      <div className="fp-hero-container">
        <div className="fp-hero-copy">
          <h1 className="fp-hero-title">
            India&rsquo;s Marketplace for
            <br />
            <span className="fp-gold">Professional Expertise</span>
          </h1>
          <p className="fp-hero-lead">Connect with Expertise. Compete with Confidence.</p>
          <p className="fp-hero-desc">
            Connect with businesses and professionals across India. Post requirements, compare proposals and
            find the right expertise for your business.
          </p>

          <form className="fp-search-bar" onSubmit={handleSearch} role="search">
            <span className="fp-search-icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none">
                <circle cx="9" cy="9" r="6.2" stroke="currentColor" strokeWidth="1.8" />
                <path d="M13.6 13.6L17.2 17.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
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
              <ArrowIcon />
            </button>
          </form>

          <p className="fp-search-examples">e.g. ITR Filing, Payroll, Legal, IT Services, Funding Requirement etc.</p>
        </div>

        <div className="fp-role-cards">
          <article className="fp-role-card fp-role-provider">
            <span className="fp-role-icon" aria-hidden="true">
              <ProviderIcon />
            </span>
            <div className="fp-role-body">
              <h2 className="fp-role-title">
                <span>I am a</span>
                <strong>Service Provider</strong>
              </h2>
              <p className="fp-role-text">Join RightPro and grow your professional practice with quality opportunities.</p>
              <Link to="/login/professional?mode=register" className="fp-role-btn">
                <span>Create Your Profile</span>
                <ArrowIcon />
              </Link>
            </div>
          </article>

          <div className="fp-role-or" aria-hidden="true">
            OR
          </div>

          <article className="fp-role-card fp-role-receiver">
            <span className="fp-role-icon" aria-hidden="true">
              <ReceiverIcon />
            </span>
            <div className="fp-role-body">
              <h2 className="fp-role-title">
                <span>I am looking for</span>
                <strong>A Service</strong>
              </h2>
              <p className="fp-role-text">Post your requirement and connect with the best-suited professionals.</p>
              <Link to="/post-requirement" className="fp-role-btn">
                <span>Post a Requirement</span>
                <ArrowIcon />
              </Link>
            </div>
          </article>
        </div>

        <ul className="fp-trust-grid" id="about-us" aria-label="Why businesses use RightPro">
          {TRUST_ITEMS.map((item) => (
            <li key={item.icon} className="fp-trust-item">
              <span className="fp-trust-icon">
                <TrustIcon name={item.icon} />
              </span>
              <span className="fp-trust-label">
                {item.line1}
                <br />
                {item.line2}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default Hero;
