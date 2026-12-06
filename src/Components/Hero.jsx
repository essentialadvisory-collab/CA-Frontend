import { Link } from "react-router-dom";
import heroProfessionals from "../assets/hero-professionals.jpg";
import "./Hero.css";

function Hero() {
  return (
    <section className="hero-section" id="home">
      <div className="hero-banner">
        <div className="hero-bg-arc" aria-hidden="true" />
        <div className="hero-container">
          <div className="hero-content">
            <h1 className="hero-title">
              Find the Right
              <br />
              Professional for
              <br />
              <span className="hero-title-accent">Your Requirement</span>
            </h1>

            <p className="hero-subtitle">
              RightPro connects businesses with verified professionals
              <br />
              to solve problems, save time and grow together.
            </p>

            <div className="hero-badges">
              <div className="hero-badge">
                <span className="hero-badge-icon badge-green" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <path
                      d="M10 2.5L4 5V9.5C4 13.3 6.55 16.75 10 17.75C13.45 16.75 16 13.3 16 9.5V5L10 2.5Z"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M7.5 10L9.2 11.7L12.7 8.2"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="hero-badge-text">
                  Verified
                  <br />
                  Professionals
                </span>
              </div>

              <div className="hero-badge">
                <span className="hero-badge-icon badge-blue" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <circle
                      cx="10"
                      cy="10"
                      r="7"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <circle
                      cx="10"
                      cy="10"
                      r="3.2"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <circle cx="10" cy="10" r="1" fill="currentColor" />
                  </svg>
                </span>
                <span className="hero-badge-text">
                  Smart
                  <br />
                  Matching
                </span>
              </div>

              <div className="hero-badge">
                <span className="hero-badge-icon badge-amber" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <rect
                      x="4.5"
                      y="8.5"
                      width="11"
                      height="8.5"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M7 8.5V6.5C7 4.84 8.34 3.5 10 3.5C11.66 3.5 13 4.84 13 6.5V8.5"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <span className="hero-badge-text">
                  Secure &amp;
                  <br />
                  Reliable
                </span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-image-frame">
              <img
                src={heroProfessionals}
                alt="Two verified professionals collaborating at a laptop"
                className="hero-image"
              />
            </div>

            <div className="hero-trust-card">
              <span className="hero-trust-icon" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.7" />
                  <path
                    d="M6.8 10.2L8.9 12.3L13.3 7.9"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="hero-trust-label">Trusted by</span>
             
              <span className="hero-trust-sub">
                Businesses
                <br />
                across India
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="hero-cards-wrapper">
        <div className="hero-cards">
          <div className="role-card role-card-provider">
            <div className="role-card-header">
              <span className="role-card-icon role-icon-green" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.7" />
                  <path
                    d="M5 19.5C5.5 16.2 8.4 14 12 14C15.6 14 18.5 16.2 19 19.5"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <div className="role-card-titles">
                <span className="role-card-eyebrow">I AM A</span>
                <h2 className="role-card-heading heading-green">
                  SERVICE PROVIDER
                </h2>
              </div>
            </div>
            <p className="role-card-desc">
              Join RightPro and showcase your expertise. Get relevant
              opportunities and grow your professional business.
            </p>
            <Link to="/login/professional?mode=register" className="role-card-btn btn-provider">
              <span>Join as Service Provider</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="role-cards-divider" aria-hidden="true">
            <span>OR</span>
          </div>

          <div className="role-card role-card-client">
            <div className="role-card-header">
              <span className="role-card-icon role-icon-blue" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1.7" />
                  <path
                    d="M15.5 15.5L20 20"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <div className="role-card-titles">
                <span className="role-card-eyebrow">I AM LOOKING</span>
                <h2 className="role-card-heading heading-blue">FOR A SERVICE</h2>
              </div>
            </div>
            <p className="role-card-desc">
              Describe your requirement in your own words. We will match you
              with the best-suited professionals.
            </p>
            <Link to="/login/business" className="role-card-btn btn-client">
              <span>Find a Professional</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        <div className="hero-stats">
          <div className="hero-stat-item">
            <span className="hero-stat-icon stat-teal" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.7" />
                <path
                  d="M3.5 18C4 15.2 6.3 13.5 9 13.5C11.7 13.5 14 15.2 14.5 18"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
                <circle cx="16.5" cy="9.5" r="2.2" stroke="currentColor" strokeWidth="1.7" />
                <path
                  d="M16 14C18 14.2 19.8 15.6 20.2 18"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <div>
              <strong className="hero-stat-value">10,000+</strong>
              <span className="hero-stat-label">Verified Professionals</span>
            </div>
          </div>

          <div className="hero-stat-item">
            <span className="hero-stat-icon stat-blue" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <rect
                  x="4"
                  y="4"
                  width="10"
                  height="16"
                  rx="1"
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
                <path
                  d="M14 9H19C19.55 9 20 9.45 20 10V20H14"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
                <path d="M7.5 8H10.5M7.5 12H10.5M7.5 16H10.5" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            </span>
            <div>
              <strong className="hero-stat-value">5,000+</strong>
              <span className="hero-stat-label">Businesses Served</span>
            </div>
          </div>

          <div className="hero-stat-item">
            <span className="hero-stat-icon stat-purple" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <rect
                  x="5"
                  y="4"
                  width="14"
                  height="16"
                  rx="2"
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
                <path
                  d="M8.5 9H15.5M8.5 13H15.5M8.5 16.5H12.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <div>
              <strong className="hero-stat-value">25,000+</strong>
              <span className="hero-stat-label">Requirements Posted</span>
            </div>
          </div>

          <div className="hero-stat-item">
            <span className="hero-stat-icon stat-amber" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3.5L14.6 8.8L20.5 9.6L16.2 13.8L17.2 19.6L12 16.9L6.8 19.6L7.8 13.8L3.5 9.6L9.4 8.8L12 3.5Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div>
              <strong className="hero-stat-value">98%</strong>
              <span className="hero-stat-label">Client Satisfaction</span>
            </div>
          </div>

          <div className="hero-stat-item">
            <span className="hero-stat-icon stat-emerald" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3L5 6V11.5C5 16 8 19.8 12 21C16 19.8 19 16 19 11.5V6L12 3Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 12L11 14L15.5 9.5"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div>
              <strong className="hero-stat-value">100%</strong>
              <span className="hero-stat-label">Secure &amp; Reliable</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
