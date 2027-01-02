import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getDashboardPathForRole, useAuth } from "../context/AuthContext";
import { SERVICES } from "../content/services";
import "./Navbar.css";

const NAV_LINKS = [
  { label: "Home", href: "/#home", hash: "#home" },
  { label: "About Us", href: "/#about-us", hash: "#about-us" },
  { label: "How It Works", href: "/#how-it-works", hash: "#how-it-works" },
  { label: "Services", to: "/services", services: true },
  { label: "Why RIGHTPRO", href: "/#why-rightpro", hash: "#why-rightpro" },
  { label: "Guides", to: "/guides" },
  { label: "Contact Us", href: "/#contact-us", hash: "#contact-us" },
];

function isActive(link, { pathname, hash }) {
  if (link.to) return pathname === link.to || pathname.startsWith(`${link.to}/`);
  if (pathname !== "/") return false;
  return link.hash === "#home" ? !hash || hash === "#home" : hash === link.hash;
}

function Chevron() {
  return (
    <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const closeAll = () => {
    setMenuOpen(false);
    setServicesOpen(false);
  };

  const handleLogout = () => {
    logout();
    closeAll();
    navigate("/login");
  };
  return (
    <header className="navbar-wrapper">
      <nav className="navbar" aria-label="Main navigation">
        <Link to="/" className="navbar-brand" onClick={closeAll}>
          <div className="navbar-brand-text">
            <img className="navbar-logo" src="/brand/rightpro-logo.png" alt="RightPro" width="189" height="38" />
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
            {NAV_LINKS.map((link) => {
              const active = isActive(link, location);
              const cls = active ? "is-active" : undefined;
              const current = active ? "page" : undefined;
              if (link.services) {
                return (
                  <li
                    key={link.label}
                    className={`navbar-dropdown ${servicesOpen ? "is-open" : ""}`}
                    onMouseLeave={() => setServicesOpen(false)}
                    onKeyDown={(e) => e.key === "Escape" && setServicesOpen(false)}
                  >
                    <Link to={link.to} className={cls} aria-current={current} onClick={closeAll}>
                      {link.label}
                    </Link>
                    <button
                      type="button"
                      className="navbar-dropdown-toggle"
                      aria-label="Show services"
                      aria-expanded={servicesOpen}
                      aria-controls="navbar-services-menu"
                      onClick={() => setServicesOpen((v) => !v)}
                    >
                      <Chevron />
                    </button>
                    <ul className="navbar-dropdown-menu" id="navbar-services-menu">
                      {SERVICES.map((service) => (
                        <li key={service.slug}>
                          <Link to={`/services/${service.slug}`} onClick={closeAll}>
                            {service.name}
                          </Link>
                        </li>
                      ))}
                      <li className="navbar-dropdown-all">
                        <Link to="/services" onClick={closeAll}>
                          View all services →
                        </Link>
                      </li>
                    </ul>
                  </li>
                );
              }
              return (
                <li key={link.label}>
                  {link.to ? (
                    <Link to={link.to} className={cls} aria-current={current} onClick={closeAll}>
                      {link.label}
                    </Link>
                  ) : (
                    <a href={link.href} className={cls} aria-current={current} onClick={closeAll}>
                      {link.label}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="navbar-actions">
            {isAuthenticated && user ? (
              <>
                <Link
                  to={getDashboardPathForRole(user.role, user)}
                  className="btn-login"
                  onClick={closeAll}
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
                  onClick={closeAll}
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
                  onClick={closeAll}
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
