import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import {
  FiActivity, FiBell, FiChevronDown, FiCreditCard, FiGlobe,
  FiHelpCircle, FiHome, FiMenu, FiMoon, FiFileText, FiSearch, FiServer,
  FiSettings, FiShield, FiSun, FiUser, FiX,
} from "react-icons/fi";
import { useAuth } from "../shared";
import "../styles/customer-dashboard.css";

type Theme = "light" | "dark";

const navGroups = [
  {
    label: "Overview",
    items: [{ to: "/dashboard", label: "Dashboard", icon: FiHome, end: true }],
  },
  {
    label: "My Services",
    items: [
      { to: "/dashboard/domains", label: "Domains", icon: FiGlobe },
      { to: "/dashboard/hosting", label: "Web Hosting", icon: FiServer },
      { to: "/dashboard/ssl", label: "SSL Certificates", icon: FiShield },
    ],
  },
  {
    label: "Billing",
    items: [
      { to: "/dashboard/invoices", label: "Invoices", icon: FiFileText },
      { to: "/dashboard/transactions", label: "Transactions", icon: FiActivity },
      { to: "/dashboard/payment-methods", label: "Payment Methods", icon: FiCreditCard },
    ],
  },
  {
    label: "Support",
    items: [{ to: "/dashboard/support", label: "Support Tickets", icon: FiHelpCircle }],
  },
  {
    label: "Account",
    items: [
      { to: "/dashboard/profile", label: "Profile", icon: FiUser },
      { to: "/dashboard/security", label: "Security", icon: FiShield },
      { to: "/dashboard/settings", label: "Settings", icon: FiSettings },
    ],
  },
];

const pageTitles: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/domains": "Domains",
  "/dashboard/hosting": "Web Hosting",
  "/dashboard/ssl": "SSL Certificates",
  "/dashboard/invoices": "Invoices",
  "/dashboard/transactions": "Transactions",
  "/dashboard/payment-methods": "Payment Methods",
  "/dashboard/support": "Support Tickets",
  "/dashboard/profile": "Profile",
  "/dashboard/security": "Security",
  "/dashboard/settings": "Settings",
};

function EmptySection({ title, description, action, to }: { title: string; description: string; action?: string; to?: string }) {
  return (
    <div className="pc-empty">
      <div className="pc-empty-icon"><FiActivity /></div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && to ? <Link className="pc-button pc-button-primary" to={to}>{action}</Link> : null}
    </div>
  );
}

function Overview() {
  const { user } = useAuth();
  const name = user?.name || "there";
  const stats = [
    { label: "Total Domains", value: "0", detail: "No domains registered", icon: FiGlobe },
    { label: "Active Hosting", value: "0", detail: "No hosting services", icon: FiServer },
    { label: "Active SSL", value: "0", detail: "No certificates", icon: FiShield },
    { label: "Outstanding", value: "$0.00", detail: "No invoices due", icon: FiFileText },
  ];

  return (
    <div className="pc-page">
      <section className="pc-welcome">
        <div>
          <p className="pc-eyebrow">Customer dashboard</p>
          <h2>Welcome back, {name}</h2>
          <p>Manage your PClouds services and account.</p>
        </div>
        <div className="pc-quick-actions">
          <Link className="pc-button pc-button-primary" to="/dashboard/domains"><FiGlobe /> Register Domain</Link>
          <Link className="pc-button" to="/dashboard/hosting"><FiServer /> Purchase Hosting</Link>
          <Link className="pc-button" to="/dashboard/ssl"><FiShield /> Get SSL</Link>
          <Link className="pc-button" to="/dashboard/invoices"><FiFileText /> View Invoices</Link>
        </div>
      </section>

      <section className="pc-stat-grid" aria-label="Account summary">
        {stats.map(({ label, value, detail, icon: Icon }) => (
          <article className="pc-stat-card" key={label}>
            <div className="pc-stat-head"><span>{label}</span><Icon /></div>
            <strong>{value}</strong>
            <p>{detail}</p>
          </article>
        ))}
      </section>

      <div className="pc-dashboard-grid">
        <section className="pc-panel pc-services">
          <div className="pc-panel-head"><div><h3>My Services</h3><p>Active subscriptions and resources</p></div></div>
          <EmptySection
            title="No services yet"
            description="Domain, hosting, and SSL services available to this account will appear here."
            action="Browse domains"
            to="/dashboard/domains"
          />
        </section>

        <section className="pc-panel">
          <div className="pc-panel-head"><div><h3>Upcoming Renewals</h3><p>No renewals scheduled</p></div></div>
          <EmptySection title="Nothing due" description="Upcoming service renewals will be listed here." />
        </section>
      </div>

      <section className="pc-panel">
        <div className="pc-panel-head"><div><h3>Recent Activity</h3><p>Your latest account events</p></div></div>
        <EmptySection title="No recent activity" description="Account activity will appear after you register or purchase a service." />
      </section>
    </div>
  );
}

function ServicePage({ title, description }: { title: string; description: string }) {
  return (
    <div className="pc-page">
      <section className="pc-panel">
        <div className="pc-panel-head"><div><h3>{title}</h3><p>{description}</p></div></div>
        <EmptySection
          title={`No ${title.toLowerCase()} found`}
          description="This section is ready for verified account data from PClouds' connected backend."
        />
      </section>
    </div>
  );
}

export default function CustomerDashboard() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [showMigrationNotice, setShowMigrationNotice] = useState(true);
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("pclouds-theme");
    return saved === "light" ? "light" : "dark";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("pclouds-theme", theme);
  }, [theme]);

  useEffect(() => {
    setSidebarOpen(false);
    setProfileOpen(false);
    setNotificationsOpen(false);
  }, [location.pathname]);

  const title = pageTitles[location.pathname] || "Dashboard";
  const initials = (user?.name || user?.email || "C").trim().charAt(0).toUpperCase();

  const sidebar = (
    <>
      <div className="pc-brand">
        <Link to="/dashboard" className="pc-brand-link" aria-label="PClouds dashboard">
          <span className="pc-logo">P</span>
          <span>PClouds</span>
        </Link>
        <button className="pc-icon-button pc-sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"><FiX /></button>
      </div>
      <nav className="pc-nav" aria-label="Dashboard navigation">
        {navGroups.map((group) => (
          <div className="pc-nav-group" key={group.label}>
            <p>{group.label}</p>
            {group.items.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/dashboard"}
                className={({ isActive }) => `pc-nav-link${isActive ? " active" : ""}`}
              >
                <Icon /><span>{label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="pc-sidebar-footer">
        <button className="pc-theme-toggle" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme">
          {theme === "dark" ? <FiSun /> : <FiMoon />}
          <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
        </button>
        <div className="pc-account">
          <div className="pc-avatar">{initials}</div>
          <div className="pc-account-text">
            <strong>{user?.name || "Customer"}</strong>
            <span>{user?.email || ""}</span>
          </div>
          <button className="pc-icon-button" onClick={() => setProfileOpen(!profileOpen)} aria-label="Account menu"><FiChevronDown /></button>
          {profileOpen && (
            <div className="pc-account-menu">
              <Link to="/dashboard/profile">Profile</Link>
              <Link to="/dashboard/settings">Settings</Link>
              <button onClick={logout}>Sign out</button>
            </div>
          )}
        </div>
      </div>
    </>
  );

  return (
    <div className="pc-dashboard">
      <aside className="pc-sidebar">{sidebar}</aside>
      {sidebarOpen && (
        <div className="pc-mobile-overlay" onMouseDown={() => setSidebarOpen(false)}>
          <aside className="pc-mobile-drawer" onMouseDown={(event) => event.stopPropagation()}>{sidebar}</aside>
        </div>
      )}

      <main className="pc-main">
        <header className="pc-topbar">
          <div className="pc-topbar-left">
            <button className="pc-icon-button pc-menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><FiMenu /></button>
            <div className="pc-breadcrumb"><Link to="/dashboard">Dashboard</Link>{location.pathname !== "/dashboard" && <><span>/</span><strong>{title}</strong></>}</div>
            <span className="pc-dashboard-type">Customer</span>
          </div>
          <div className="pc-topbar-actions">
            <button className="pc-search" type="button" aria-label="Search"><FiSearch /><span>Search</span><kbd>Ctrl K</kbd></button>
            <div className="pc-notification-wrap">
              <button className="pc-icon-button" onClick={() => setNotificationsOpen(!notificationsOpen)} aria-label="Notifications"><FiBell /></button>
              {notificationsOpen && (
                <div className="pc-notifications">
                  <div><strong>Notifications</strong><button>Mark all read</button></div>
                  <p>No new notifications</p>
                </div>
              )}
            </div>
            <Link className="pc-icon-button" to="/dashboard/support" aria-label="Help"><FiHelpCircle /></Link>
          </div>
        </header>

        <Routes>
          <Route index element={<Overview />} />
          <Route path="domains" element={<ServicePage title="Domains" description="Domain registrations and DNS services" />} />
          <Route path="hosting" element={<ServicePage title="Web Hosting" description="Hosting packages and resource usage" />} />
          <Route path="ssl" element={<ServicePage title="SSL Certificates" description="Certificate status and installation history" />} />
          <Route path="invoices" element={<ServicePage title="Invoices" description="Billing documents and outstanding balances" />} />
          <Route path="transactions" element={<ServicePage title="Transactions" description="Verified payment history" />} />
          <Route path="payment-methods" element={<ServicePage title="Payment Methods" description="Saved methods and gateway payment options" />} />
          <Route path="support" element={<ServicePage title="Support Tickets" description="Create and track customer support requests" />} />
          <Route path="profile" element={<ServicePage title="Profile" description="Personal and company account information" />} />
          <Route path="security" element={<ServicePage title="Security" description="Password, sessions, and account security" />} />
          <Route path="settings" element={<ServicePage title="Settings" description="Theme, notifications, and account preferences" />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
      {showMigrationNotice && (
        <div className="pc-modal-backdrop">
          <section
            className="pc-migration-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pc-migration-title"
          >
            <button
              className="pc-icon-button pc-migration-close"
              onClick={() => setShowMigrationNotice(false)}
              aria-label="Close migration notice"
            >
              <FiX />
            </button>
            <p className="pc-migration-eyebrow">Service update</p>
            <h2 id="pc-migration-title">Your service is still under migration</h2>
            <p>
              We’ll contact you at{" "}
              <a href="mailto:aminuadamumaje@gmail.com">aminuadamumaje@gmail.com</a>{" "}
              when the migration is complete.
            </p>
            <button
              className="pc-button pc-button-primary"
              onClick={() => setShowMigrationNotice(false)}
            >
              Got it
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
