import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getDashboardPathForRole, useAuth } from "../context/AuthContext";
import "./Navbar.css";
function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/login");
  };
  return (
    <header className="navbar-wrapper">
      <nav className="navbar" aria-label="Main navigation">
        <Link to="/" className="navbar-brand" onClick={() => setMenuOpen(false)}>
          <svg
            className="navbar-logo-icon"
            viewBox="0 0 40 40"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M8 6H23C29.075 6 33 9.7 33 15.2C33 19.6 30.2 22.8 25.8 23.9L33.5 34H26.2L19.4 24.4H14.5V34H8V6ZM14.5 11.4V19.2H22.4C25.2 19.2 26.8 17.7 26.8 15.3C26.8 12.9 25.2 11.4 22.4 11.4H14.5Z"
              fill="#0B1D3A"
            />
            <path
              d="M8 6H14.5V34H8V6Z"
              fill="#C89B3C"
            />
          </svg>
          <div className="navbar-brand-text">
            <span className="navbar-brand-name">RIGHTPRO</span>
            <span className="navbar-brand-tagline">
              Right Professional. Right Requirement. Right Connection.
            </span>
          </div>
        </Link>

        <button
          type="button"
          className="navbar-toggle"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className="navbar-toggle-bar" />
          <span className="navbar-toggle-bar" />
          <span className="navbar-toggle-bar" />
        </button>

        <div className={`navbar-right ${menuOpen ? "is-open" : ""}`}>
          <ul className="navbar-links">
            <li>
              <a href="/#home" onClick={() => setMenuOpen(false)}>
                Home
              </a>
            </li>
            <li>
              <a href="/#about-us" onClick={() => setMenuOpen(false)}>
                About Us
              </a>
            </li>
            <li>
              <a href="/#how-it-works" onClick={() => setMenuOpen(false)}>
                How It Works
              </a>
            </li>
            <li>
              <a href="/#explore-services" onClick={() => setMenuOpen(false)}>
                Explore Services
              </a>
            </li>
            <li>
              <a href="/#why-rightpro" onClick={() => setMenuOpen(false)}>
                Why RIGHTPRO
              </a>
            </li>
            <li>
              <a href="/#testimonials" onClick={() => setMenuOpen(false)}>
                Testimonials
              </a>
            </li>
            <li>
              <a href="/#contact-us" onClick={() => setMenuOpen(false)}>
                Contact Us
              </a>
            </li>
          </ul>

          <div className="navbar-actions">
            {isAuthenticated && user ? (
              <>
                <Link
                  to={getDashboardPathForRole(user.role, user)}
                  className="btn-login"
                  onClick={() => setMenuOpen(false)}
                >
                  <span>Dashboard</span>
                </Link>
                <button type="button" className="btn-register" onClick={handleLogout}>
                  <span>Log Out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn-login"
                  onClick={() => setMenuOpen(false)}
                >
                  <svg
                    className="btn-login-icon"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      d="M10 10C12.2091 10 14 8.20914 14 6C14 3.79086 12.2091 2 10 2C7.79086 2 6 3.79086 6 6C6 8.20914 7.79086 10 10 10Z"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M3.5 17.5C3.5 14.4624 6.41015 12 10 12C13.5899 12 16.5 14.4624 16.5 17.5"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>Login</span>
                </Link>

                <Link
                  to="/login/business?mode=register"
                  className="btn-register"
                  onClick={() => setMenuOpen(false)}
                >
                  <span>Register</span>
                  <span className="btn-register-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
