import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Dashboard.css";

const MENU_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "grid" },
  { id: "opportunities", label: "Opportunities", icon: "heart", badge: "12" },
  { id: "bids", label: "My Bids", icon: "file" },
  { id: "projects", label: "Active Projects", icon: "briefcase", badge: "2" },
  { id: "messages", label: "Messages", icon: "chat", badge: "2" },
  { id: "profile", label: "My Profile", icon: "user" },
  { id: "services", label: "My Services & Skills", icon: "tools" },
  { id: "earnings", label: "Earnings & Invoices", icon: "wallet" },
  { id: "reviews", label: "Reviews & Ratings", icon: "star" },
  { id: "saved", label: "Saved Requirements", icon: "bookmark" },
  { id: "reports", label: "Reports & Insights", icon: "chart" },
];

const KPI_CARDS = [
  { label: "New Opportunities", value: "12", link: "View All", tone: "blue" },
  { label: "Bids Submitted", value: "18", link: "View All", tone: "teal" },
  { label: "Shortlisted", value: "4", link: "View All", tone: "purple" },
  { label: "Active Projects", value: "3", link: "View All", tone: "amber" },
  { label: "Completed Projects", value: "27", link: "View All", tone: "green" },
  { label: "Total Earnings", value: "₹4,85,000", link: "View Earnings", tone: "emerald" },
];

const OPPORTUNITIES = [
  {
    id: 1,
    badge: "NEW",
    badgeTone: "green",
    title: "GST Notice - Representation",
    meta: "Tax & GST • Mumbai, Maharashtra • Online / Offline",
    budget: "Budget: ₹25,000 – ₹50,000",
    urgency: "Required: Immediately",
    posted: "Posted 2 hours ago",
  },
  {
    id: 2,
    badge: "TA",
    badgeTone: "blue",
    title: "Tax Audit & Compliance for FY 2024–25",
    meta: "Audit • Delhi, India • Offline",
    budget: "Budget: ₹15,000 – ₹30,000",
    urgency: "Required: Within 7 days",
    posted: "Posted 5 hours ago",
  },
  {
    id: 3,
    badge: "IT",
    badgeTone: "amber",
    title: "Income Tax Notice – Assessment Proceedings",
    meta: "Tax & Income Tax • Pune, Maharashtra • Online",
    budget: "Budget: ₹35,000 – ₹60,000",
    urgency: "Required: Immediately",
    posted: "Posted 1 day ago",
  },
  {
    id: 4,
    badge: "CR",
    badgeTone: "teal",
    title: "Company Registration & ROC Compliance",
    meta: "Legal & Compliance • Bangalore, Karnataka • Online",
    budget: "Budget: ₹10,000 – ₹20,000",
    urgency: "Required: Within 10 days",
    posted: "Posted 1 day ago",
  },
];

const PROFILE_CHECKS = [
  { label: "Basic Information", done: true },
  { label: "Services & Skills", done: true },
  { label: "Experience", done: true },
  { label: "Documents", done: true },
  { label: "Profile Photo", done: false },
];

const BID_STATUS = [
  { label: "Under Review", count: 8, color: "#3b82f6" },
  { label: "Shortlisted", count: 4, color: "#10b981" },
  { label: "In Discussion", count: 2, color: "#f59e0b" },
  { label: "Not Selected", count: 4, color: "#94a3b8" },
];

const ACTIVITIES = [
  {
    text: "Your bid of ₹30,000 on GST Notice – Representation has been shortlisted",
    time: "15 minutes ago",
    tone: "green",
  },
  {
    text: "New message from Apex Enterprises",
    time: "1 hour ago",
    tone: "amber",
  },
  {
    text: "Your bid on Tax Audit & Compliance is under review",
    time: "3 hours ago",
    tone: "blue",
  },
];

const TOP_SKILLS = [
  "GST Compliance",
  "GST Litigation",
  "Income Tax",
  "Audit",
  "ROC Compliance",
];

function MenuIcon({ name }) {
  switch (name) {
    case "grid":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <rect x="3" y="3" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
          <rect x="11" y="3" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
          <rect x="3" y="11" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
          <rect x="11" y="11" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    case "heart":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <path
            d="M10 16.5C10 16.5 3.5 12.2 3.5 7.5C3.5 5.3 5.2 3.7 7.2 3.7C8.4 3.7 9.4 4.3 10 5.3C10.6 4.3 11.6 3.7 12.8 3.7C14.8 3.7 16.5 5.3 16.5 7.5C16.5 12.2 10 16.5 10 16.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "file":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <path
            d="M6 3.5H11.5L15 7V16.5H6C5.17 16.5 4.5 15.83 4.5 15V5C4.5 4.17 5.17 3.5 6 3.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M7.5 10.5H12.5M7.5 13.5H11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "briefcase":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <rect x="3" y="6.5" width="14" height="10" rx="1.8" stroke="currentColor" strokeWidth="1.6" />
          <path d="M7.5 6.5V4.8C7.5 4.1 8.1 3.5 8.8 3.5H11.2C11.9 3.5 12.5 4.1 12.5 4.8V6.5" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    case "chat":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <path
            d="M4 4.5H16C16.8 4.5 17.5 5.2 17.5 6V13C17.5 13.8 16.8 14.5 16 14.5H8L4.5 17V14.5H4C3.2 14.5 2.5 13.8 2.5 13V6C2.5 5.2 3.2 4.5 4 4.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "user":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <circle cx="10" cy="6.8" r="3" stroke="currentColor" strokeWidth="1.6" />
          <path d="M4 16.5C4.6 13.8 7 12 10 12C13 12 15.4 13.8 16 16.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "wallet":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <rect x="3" y="5" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M13 10.5H17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <path
            d="M10 3L12.1 7.3L16.8 8L13.4 11.3L14.2 16L10 13.8L5.8 16L6.6 11.3L3.2 8L7.9 7.3L10 3Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "bookmark":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <path
            d="M5.5 3.5H14.5V16.8L10 13.8L5.5 16.8V3.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "chart":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <path d="M4 15.5H16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M6.5 13V9.5M10 13V6.5M13.5 13V8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <circle cx="10" cy="10" r="6.5" stroke="currentColor" strokeWidth="1.6" />
          <path d="M10 7V10.5L12.5 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}

function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("dashboard");
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const displayName = user?.full_name || "Professional";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "PR";
  const qualification = user?.profile?.qualification || "Verified Professional";

  const handleLogout = () => {
    logout();
    navigate("/login/professional", { replace: true });
  };

  return (
    <div className="sp-layout">
      {sidebarOpen && (
        <div
          className="sp-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside className={`sp-sidebar ${sidebarOpen ? "is-open" : ""}`}>
        <div className="sp-sidebar-top">
          <Link to="/" className="sp-brand">
            <svg viewBox="0 0 40 40" fill="none" className="sp-brand-icon" aria-hidden="true">
              <path
                d="M8 6H23C29.075 6 33 9.7 33 15.2C33 19.6 30.2 22.8 25.8 23.9L33.5 34H26.2L19.4 24.4H14.5V34H8V6ZM14.5 11.4V19.2H22.4C25.2 19.2 26.8 17.7 26.8 15.3C26.8 12.9 25.2 11.4 22.4 11.4H14.5Z"
                fill="#14B8A6"
              />
              <path d="M8 6H14.5V34H8V6Z" fill="#E2E8F0" />
            </svg>
            <div>
              <span className="sp-brand-name">RIGHTPRO</span>
              <span className="sp-brand-sub">Right Professional. Right Solution.</span>
            </div>
          </Link>

          <p className="sp-nav-heading">SERVICE PROVIDER</p>

          <nav className="sp-nav" aria-label="Service provider navigation">
            {MENU_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`sp-nav-item ${activeNav === item.id ? "is-active" : ""}`}
                onClick={() => {
                  setActiveNav(item.id);
                  setSidebarOpen(false);
                }}
              >
                <span className="sp-nav-icon" aria-hidden="true">
                  <MenuIcon name={item.icon} />
                </span>
                <span className="sp-nav-label">{item.label}</span>
                {item.badge && <span className="sp-nav-badge">{item.badge}</span>}
              </button>
            ))}
          </nav>
        </div>

        <div className="sp-sidebar-bottom">
          <div className="sp-promo-card">
            <div className="sp-promo-title">
              <span aria-hidden="true">👑</span> Go Premium
            </div>
            <p className="sp-promo-text">
              Unlock more opportunities, start chats and grow your business.
            </p>
            <button type="button" className="sp-promo-btn">
              Upgrade Now
            </button>
          </div>

          <button type="button" className="sp-help-link">
            <span>Help &amp; Support</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="sp-main">
        <header className="sp-topbar">
          <button
            type="button"
            className="sp-menu-toggle"
            aria-label="Toggle sidebar"
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            <span />
            <span />
            <span />
          </button>

          <div className="sp-topbar-right">
            <button type="button" className="sp-upgrade-pill">
              <span aria-hidden="true">👑</span> Upgrade to Premium
            </button>

            <button type="button" className="sp-icon-btn" aria-label="Notifications">
              <svg viewBox="0 0 20 20" fill="none">
                <path
                  d="M10 3.5C7.5 3.5 5.5 5.5 5.5 8V11.5L4 13.5H16L14.5 11.5V8C14.5 5.5 12.5 3.5 10 3.5Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path d="M8.5 15.5C8.8 16.3 9.35 16.7 10 16.7C10.65 16.7 11.2 16.3 11.5 15.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <span className="sp-dot-badge">3</span>
            </button>

            <button type="button" className="sp-icon-btn" aria-label="Messages">
              <svg viewBox="0 0 20 20" fill="none">
                <rect x="3" y="4.5" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
                <path d="M4 6L10 10.5L16 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <span className="sp-dot-badge">2</span>
            </button>

            <div className="sp-user-pill">
              <div className="sp-avatar">{initials}</div>
              <div className="sp-user-info">
                <strong>{displayName}</strong>
                <span>{qualification}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  marginLeft: "8px",
                  padding: "6px 10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#0f172a",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Log Out
              </button>
            </div>
          </div>
        </header>

        <main className="sp-content">
          <div className="sp-greeting">
            <h1>Welcome back, {displayName} 👋</h1>
            <p>Here&apos;s what&apos;s happening with your business today</p>
          </div>

          {/* 6 KPI Cards */}
          <section className="sp-kpi-grid" aria-label="Key metrics">
            {KPI_CARDS.map((kpi) => (
              <div key={kpi.label} className="sp-kpi-card">
                <div className="sp-kpi-top">
                  <span className="sp-kpi-label">{kpi.label}</span>
                  <span className={`sp-kpi-icon tone-${kpi.tone}`} aria-hidden="true">
                    ●
                  </span>
                </div>
                <strong className="sp-kpi-value">{kpi.value}</strong>
                <button type="button" className="sp-kpi-link">
                  {kpi.link} →
                </button>
              </div>
            ))}
          </section>

          {/* Middle 2-Column Row */}
          <section className="sp-middle-grid">
            <div className="sp-card">
              <div className="sp-card-header">
                <h2>Recent Opportunities (Matching Your Profile)</h2>
                <button type="button" className="sp-link-btn">
                  View All
                </button>
              </div>

              <div className="sp-opp-list">
                {OPPORTUNITIES.map((opp) => (
                  <div key={opp.id} className="sp-opp-item">
                    <div className={`sp-opp-badge tone-${opp.badgeTone}`}>
                      {opp.badge}
                    </div>
                    <div className="sp-opp-body">
                      <h3>{opp.title}</h3>
                      <p className="sp-opp-meta">{opp.meta}</p>
                      <p className="sp-opp-budget">
                        {opp.budget} &nbsp;•&nbsp;{" "}
                        <span className="sp-opp-urgent">{opp.urgency}</span>
                      </p>
                    </div>
                    <div className="sp-opp-actions">
                      <span className="sp-opp-time">{opp.posted}</span>
                      <button type="button" className="sp-outline-btn">
                        View Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="sp-card-footer">
                <button type="button" className="sp-link-btn">
                  View All Opportunities →
                </button>
              </div>
            </div>

            <div className="sp-right-stack">
              <div className="sp-card">
                <div className="sp-card-header">
                  <h2>Profile Strength</h2>
                </div>
                <div className="sp-profile-body">
                  <div className="sp-ring-wrap">
                    <svg viewBox="0 0 100 100" className="sp-ring-svg">
                      <circle cx="50" cy="50" r="40" className="sp-ring-bg" />
                      <circle cx="50" cy="50" r="40" className="sp-ring-fill" />
                    </svg>
                    <div className="sp-ring-text">
                      <strong>85%</strong>
                      <span>Very Good</span>
                    </div>
                  </div>

                  <div className="sp-profile-checks">
                    <p className="sp-profile-hint">
                      Complete your profile to get more visibility and better
                      opportunities.
                    </p>
                    {PROFILE_CHECKS.map((item) => (
                      <div key={item.label} className="sp-check-row">
                        <span className={item.done ? "check-ok" : "check-pending"}>
                          {item.done ? "✓" : "○"} {item.label}
                        </span>
                        <span className={item.done ? "status-ok" : "status-pending"}>
                          {item.done ? "Complete" : "Pending"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="sp-upgrade-card">
                <div className="sp-upgrade-info">
                  <span className="sp-upgrade-crown" aria-hidden="true">👑</span>
                  <div>
                    <h3>Upgrade to Premium</h3>
                    <p>
                      Start chats, see client contact details and get priority
                      visibility.
                    </p>
                  </div>
                </div>
                <button type="button" className="sp-upgrade-btn">
                  Upgrade Now
                </button>
              </div>
            </div>
          </section>

          {/* Lower 3-Column Row */}
          <section className="sp-lower-grid">
            <div className="sp-card">
              <div className="sp-card-header">
                <h2>My Bids Summary</h2>
                <button type="button" className="sp-link-btn">
                  View All
                </button>
              </div>
              <div className="sp-bids-body">
                <div className="sp-donut-wrap">
                  <svg viewBox="0 0 100 100" className="sp-donut-svg">
                    <circle cx="50" cy="50" r="38" stroke="#3b82f6" strokeWidth="10" fill="none" strokeDasharray="106 239" strokeDashoffset="0" />
                    <circle cx="50" cy="50" r="38" stroke="#10b981" strokeWidth="10" fill="none" strokeDasharray="53 239" strokeDashoffset="-106" />
                    <circle cx="50" cy="50" r="38" stroke="#f59e0b" strokeWidth="10" fill="none" strokeDasharray="27 239" strokeDashoffset="-159" />
                    <circle cx="50" cy="50" r="38" stroke="#94a3b8" strokeWidth="10" fill="none" strokeDasharray="53 239" strokeDashoffset="-186" />
                  </svg>
                  <div className="sp-donut-center">
                    <strong>18</strong>
                    <span>Total Bids</span>
                  </div>
                </div>

                <div className="sp-bids-legend">
                  {BID_STATUS.map((s) => (
                    <div key={s.label} className="sp-legend-row">
                      <span>
                        <i style={{ backgroundColor: s.color }} />
                        {s.label}
                      </span>
                      <strong>{s.count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="sp-card">
              <div className="sp-card-header">
                <h2>Bid Analytics (This Month)</h2>
                <button type="button" className="sp-link-btn">
                  View Report
                </button>
              </div>

              <div className="sp-analytics-metrics">
                <div>
                  <span>Bids Submitted</span>
                  <strong>14 <em className="up">↑ 27%</em></strong>
                </div>
                <div>
                  <span>Shortlisted</span>
                  <strong>3 <em className="up">↑ 50%</em></strong>
                </div>
                <div>
                  <span>Projects Won</span>
                  <strong>2 <em className="up">↑ 100%</em></strong>
                </div>
                <div>
                  <span>Win Rate</span>
                  <strong>14.3% <em className="up">↑ 8%</em></strong>
                </div>
              </div>

              <svg viewBox="0 0 320 90" className="sp-line-chart" aria-label="Monthly bid trend">
                <line x1="10" y1="75" x2="310" y2="75" stroke="#e2e8f0" strokeWidth="1" />
                <line x1="10" y1="45" x2="310" y2="45" stroke="#f1f5f9" strokeWidth="1" />
                <polyline
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="2.5"
                  points="15,65 65,55 115,60 165,38 215,52 265,24 305,36"
                />
                {[
                  [15, 65],
                  [65, 55],
                  [115, 60],
                  [165, 38],
                  [215, 52],
                  [265, 24],
                  [305, 36],
                ].map(([cx, cy], idx) => (
                  <circle key={idx} cx={cx} cy={cy} r="3.5" fill="#2563eb" />
                ))}
              </svg>
            </div>

            <div className="sp-card">
              <div className="sp-card-header">
                <h2>Recent Activity</h2>
                <button type="button" className="sp-link-btn">
                  View All
                </button>
              </div>

              <div className="sp-activity-list">
                {ACTIVITIES.map((act, idx) => (
                  <div key={idx} className="sp-activity-item">
                    <span className={`sp-activity-dot tone-${act.tone}`} />
                    <div>
                      <p>{act.text}</p>
                      <span>{act.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Bottom 2-Column Row */}
          <section className="sp-bottom-grid">
            <div className="sp-card">
              <div className="sp-card-header">
                <h2>Top Skills in Demand</h2>
                <button type="button" className="sp-link-btn">
                  View All Skills
                </button>
              </div>
              <div className="sp-skills-list">
                {TOP_SKILLS.map((skill) => (
                  <span key={skill} className="sp-skill-pill">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="sp-card">
              <div className="sp-card-header">
                <h2>Platform Updates</h2>
                <button type="button" className="sp-link-btn">
                  View All
                </button>
              </div>
              <div className="sp-update-box">
                <span className="sp-new-pill">NEW</span>
                <div>
                  <strong>Start chats with clients and grow your business faster.</strong>
                  <p>Upgrade to Premium to unlock chat and more features.</p>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
