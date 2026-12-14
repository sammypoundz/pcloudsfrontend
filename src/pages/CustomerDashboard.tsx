import { useCallback, useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useSearchParams,
} from "react-router-dom";
import {
  FiActivity,
  FiBell,
  FiChevronDown,
  FiCheckCircle,
  FiClock,
  FiCreditCard,
  FiGlobe,
  FiHelpCircle,
  FiHome,
  FiLayers,
  FiMenu,
  FiMessageSquare,
  FiMoon,
  FiFileText,
  FiPlus,
  FiSearch,
  FiDownload,
  FiServer,
  FiSettings,
  FiShield,
  FiSun,
  FiUser,
  FiX,
} from "react-icons/fi";
import { useAuth, apiRequest, useToast, API_BASE } from "../shared";
import ProfilePage from "./ProfilePage";
import SecurityPage from "./SecurityPage";
import SettingsPage from "./SettingsPage";
import ClustersPage from "./ClustersPage";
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
      { to: "/dashboard/clusters", label: "Clusters", icon: FiLayers },
    ],
  },
  {
    label: "Billing",
    items: [
      { to: "/dashboard/invoices", label: "Invoices", icon: FiFileText },
      {
        to: "/dashboard/transactions",
        label: "Transactions",
        icon: FiActivity,
      },
      {
        to: "/dashboard/payment-methods",
        label: "Payment Methods",
        icon: FiCreditCard,
      },
    ],
  },
  {
    label: "Support",
    items: [
      {
        to: "/dashboard/support",
        label: "Support Tickets",
        icon: FiHelpCircle,
      },
    ],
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
  "/dashboard/clusters": "Clusters",
  "/dashboard/invoices": "Invoices",
  "/dashboard/transactions": "Transactions",
  "/dashboard/payment-methods": "Payment Methods",
  "/dashboard/support": "Support Tickets",
  "/dashboard/profile": "Profile",
  "/dashboard/security": "Security",
  "/dashboard/settings": "Settings",
};

// -------------------- Shared data types & helpers --------------------

interface ServicePrice {
  amount: number;
  currency: "USD" | "NGN";
  billingCycle?: "monthly" | "annual" | "one-time";
  equivalentAmount?: number;
  equivalentCurrency?: "USD" | "NGN";
}

interface Service {
  _id: string;
  type: "domain" | "hosting" | "ssl";
  name: string;
  status: "active" | "pending" | "suspended" | "expired";
  price?: ServicePrice;
  details?: Record<string, unknown>;
}

interface InvoiceItem {
  description: string;
  amount: number;
  currency?: "USD" | "NGN";
}

interface Invoice {
  _id: string;
  number: string;
  status: "unpaid" | "paid" | "cancelled";
  currency: "USD" | "NGN";
  subTotal: number;
  vatRate: number;
  vat: number;
  total: number;
  equivalentAmount?: number;
  equivalentCurrency?: "USD" | "NGN";
  exchangeRate?: number;
  invoiceDate: string;
  dueDate: string;
  items: InvoiceItem[];
}

const formatMoney = (n: number, currency: "USD" | "NGN") =>
  currency === "USD"
    ? `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : `₦${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const typeLabels: Record<string, string> = {
  domain: "Domain",
  hosting: "Hosting",
  ssl: "SSL",
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function useServices() {
  const [services, setServices] = useState<Service[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiRequest("/services")
      .then((data) => {
        if (!cancelled) setServices(data.services || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load services");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { services, error };
}

interface Transaction {
  _id: string;
  reference: string;
  status: "pending" | "success" | "failed" | "abandoned";
  amount: number;
  currency: "USD" | "NGN";
  invoiceNumber?: string;
  gateway: string;
  createdAt: string;
  paidAt?: string;
}

function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiRequest("/payments/transactions")
      .then((data) => {
        if (!cancelled) setTransactions(data.transactions || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load transactions");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { transactions, error };
}

export type BillingPlan = "monthly" | "quarterly" | "biannual" | "annual";

const BILLING_PLAN_OPTIONS: { value: BillingPlan; label: string; months: number }[] = [
  { value: "monthly", label: "Monthly", months: 1 },
  { value: "quarterly", label: "Quarterly (3 months)", months: 3 },
  { value: "biannual", label: "Twice Yearly (6 months)", months: 6 },
  { value: "annual", label: "Yearly (12 months)", months: 12 },
];

async function payInvoice(
  invoiceId: string,
  billingPlan: BillingPlan,
): Promise<{ authorizationUrl: string; reference: string }> {
  const data = await apiRequest("/payments/initialize", {
    method: "POST",
    body: JSON.stringify({ invoiceId, billingPlan }),
  });
  return data;
}

function useInvoices() {
  const [invoices, setInvoices] = useState<Invoice[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    let cancelled = false;
    apiRequest("/invoices")
      .then((data) => {
        if (!cancelled) setInvoices(data.invoices || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load invoices");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => load(), [load]);

  return { invoices, error, reload: load };
}

// -------------------- Reusable UI pieces --------------------

function EmptySection({
  title,
  description,
  action,
  to,
}: {
  title: string;
  description: string;
  action?: string;
  to?: string;
}) {
  return (
    <div className="pc-empty">
      <div className="pc-empty-icon">
        <FiActivity />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && to ? (
        <Link className="pc-button pc-button-primary" to={to}>
          {action}
        </Link>
      ) : null}
    </div>
  );
}

function SkeletonBlock({ className = "" }: { className?: string }) {
  return <span className={`pc-skeleton ${className}`} aria-hidden="true" />;
}

function ServiceGridSkeleton() {
  return (
    <div className="pc-stat-grid pc-skeleton-services" role="status" aria-label="Loading services" aria-busy="true">
      {Array.from({ length: 3 }, (_, index) => (
        <article className="pc-stat-card" key={index}>
          <div className="pc-skeleton-service-head">
            <SkeletonBlock className="pc-skeleton-short" />
            <SkeletonBlock className="pc-skeleton-badge" />
          </div>
          <SkeletonBlock className="pc-skeleton-title" />
          <SkeletonBlock className="pc-skeleton-price" />
        </article>
      ))}
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div className="pc-stat-grid" role="status" aria-label="Loading account summary" aria-busy="true">
      {Array.from({ length: 4 }, (_, index) => (
        <article className="pc-stat-card" key={index}>
          <SkeletonBlock className="pc-skeleton-label" />
          <SkeletonBlock className="pc-skeleton-stat" />
          <SkeletonBlock className="pc-skeleton-detail" />
        </article>
      ))}
    </div>
  );
}

function RowSkeleton({
  count = 4,
  label = "Loading account activity",
}: {
  count?: number;
  label?: string;
}) {
  return (
    <div className="pc-skeleton-list" role="status" aria-label={label} aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div className="pc-skeleton-row" key={index}>
          <SkeletonBlock className="pc-skeleton-row-main" />
          <SkeletonBlock className="pc-skeleton-row-side" />
        </div>
      ))}
    </div>
  );
}

function InvoiceSkeleton() {
  return (
    <div className="pc-skeleton-invoices" role="status" aria-label="Loading invoices" aria-busy="true">
      {Array.from({ length: 2 }, (_, index) => (
        <div className="pc-skeleton-invoice" key={index}>
          <SkeletonBlock className="pc-skeleton-title" />
          <SkeletonBlock className="pc-skeleton-detail" />
          <SkeletonBlock className="pc-skeleton-price" />
        </div>
      ))}
    </div>
  );
}

function TransactionSkeleton() {
  return (
    <div className="pc-skeleton-table-wrap" role="status" aria-label="Loading transactions" aria-busy="true">
      <div className="pc-skeleton-table">
        {Array.from({ length: 5 }, (_, row) => (
          <div className="pc-skeleton-table-row" key={row}>
            {Array.from({ length: 5 }, (_, column) => (
              <SkeletonBlock className="pc-skeleton-table-cell" key={column} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function ServiceCard({ service }: { service: Service }) {
  const price = service.price;
  const typeIcon =
    service.type === "domain" ? FiGlobe : service.type === "hosting" ? FiServer : FiShield;
  const Icon = typeIcon;
  return (
    <article className="pc-service-card">
      <div className="pc-service-top">
        <span className="pc-service-icon">
          <Icon />
        </span>
        <span className="pc-status-badge" data-status={service.status}>
          {service.status}
        </span>
      </div>
      <strong className="pc-service-name">{service.name}</strong>
      <span className="pc-service-type">{typeLabels[service.type] || service.type}</span>
      <p className="pc-service-price">
        {price
          ? `${formatMoney(price.amount, price.currency)}${
              price.billingCycle
                ? ` / ${
                    price.billingCycle === "annual"
                      ? "year"
                      : price.billingCycle === "monthly"
                        ? "month"
                        : "once"
                  }`
                : ""
            }${
              price.equivalentAmount !== undefined && price.equivalentCurrency
                ? ` ≈ ${formatMoney(price.equivalentAmount, price.equivalentCurrency)}`
                : ""
            }`
          : "Contact billing for pricing"}
      </p>
    </article>
  );
}

function ServiceGrid({
  services,
  error,
  emptyTitle,
  emptyDescription,
  action,
  to,
}: {
  services: Service[] | null;
  error: string | null;
  emptyTitle: string;
  emptyDescription: string;
  action?: string;
  to?: string;
}) {
  if (error)
    return <EmptySection title="Couldn't load services" description={error} />;
  if (services === null) return <ServiceGridSkeleton />;
  if (services.length === 0)
    return (
      <EmptySection
        title={emptyTitle}
        description={emptyDescription}
        action={action}
        to={to}
      />
    );
  return (
    <div className="pc-service-grid" style={{ padding: 12 }}>
      {services.map((service) => (
        <ServiceCard key={service._id} service={service} />
      ))}
    </div>
  );
}

// -------------------- Pages --------------------

function Overview() {
  const { user } = useAuth();
  const name = user?.name || "there";
  const { services, error } = useServices();
  const { invoices, error: invoiceError } = useInvoices();

  const domains = services?.filter((s) => s.type === "domain") ?? [];
  const hosting = services?.filter((s) => s.type === "hosting") ?? [];
  const ssl = services?.filter((s) => s.type === "ssl") ?? [];
  const unpaid = invoices?.filter((i) => i.status === "unpaid") ?? [];
  const outstandingUSD = unpaid.reduce(
    (sum, i) =>
      sum + (i.currency === "USD" ? i.total : (i.equivalentAmount ?? 0)),
    0,
  );
  const summaryLoading =
    (services === null && !error) || (invoices === null && !invoiceError);

  const stats = [
    {
      label: "Total Domains",
      value: String(domains.length),
      detail: domains.length
        ? domains.map((s) => s.name).join(", ")
        : "No domains registered",
      icon: FiGlobe,
    },
    {
      label: "Active Hosting",
      value: String(hosting.length),
      detail: hosting.length
        ? hosting.map((s) => s.name).join(", ")
        : "No hosting services",
      icon: FiServer,
    },
    {
      label: "Active SSL",
      value: String(ssl.length),
      detail: ssl.length
        ? ssl.map((s) => s.name).join(", ")
        : "No certificates",
      icon: FiShield,
    },
    {
      label: "Outstanding",
      value: formatMoney(outstandingUSD, "USD"),
      detail: unpaid.length
        ? `${unpaid.length} unpaid invoice${unpaid.length > 1 ? "s" : ""}`
        : invoiceError
          ? "Couldn't load invoices"
          : "No invoices due",
      icon: FiFileText,
    },
  ];

  return (
    <div className="pc-page">
      <section className="pc-welcome">
        <div>
          <p className="pc-eyebrow">Customer dashboard</p>
          <h2>Welcome back, {name}</h2>
          <p>Manage your PKLUSTERs services and account.</p>
        </div>
        <div className="pc-quick-actions">
          <Link className="pc-button pc-button-primary" to="/dashboard/domains">
            <FiGlobe /> Register Domain
          </Link>
          <Link className="pc-button" to="/dashboard/hosting">
            <FiServer /> Purchase Hosting
          </Link>
          <Link className="pc-button" to="/dashboard/ssl">
            <FiShield /> Get SSL
          </Link>
          <Link className="pc-button" to="/dashboard/invoices">
            <FiFileText /> View Invoices
          </Link>
        </div>
      </section>

      {summaryLoading ? (
        <SummarySkeleton />
      ) : (
        <section className="pc-stat-grid" aria-label="Account summary">
          {stats.map(({ label, value, detail, icon: Icon }) => (
            <article className="pc-stat-card" key={label}>
              <div className="pc-stat-head">
                <span>{label}</span>
                <Icon />
              </div>
              <strong>{value}</strong>
              <p>{detail}</p>
            </article>
          ))}
        </section>
      )}

      <div className="pc-dashboard-grid">
        <section className="pc-panel pc-services">
          <div className="pc-panel-head">
            <div>
              <h3>My Services</h3>
              <p>Active subscriptions and resources</p>
            </div>
          </div>
          <ServiceGrid
            services={services}
            error={error}
            emptyTitle="No services yet"
            emptyDescription="Domain, hosting, and SSL services available to this account will appear here."
            action="Browse domains"
            to="/dashboard/domains"
          />
        </section>

        <section className="pc-panel">
          <div className="pc-panel-head">
            <div>
              <h3>Upcoming Renewals</h3>
              <p>Services due for renewal</p>
            </div>
          </div>
          {error ? (
            <EmptySection title="Couldn't load renewals" description={error} />
          ) : services === null ? (
            <RowSkeleton count={4} label="Loading renewals" />
          ) : services.length === 0 ? (
            <EmptySection
              title="Nothing due"
              description="Upcoming service renewals will be listed here."
            />
          ) : (
            <div style={{ padding: 12 }}>
              {services.map((service) => (
                <div
                  key={service._id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "8px 4px",
                    borderBottom: "1px solid var(--pc-border)",
                    fontSize: 12,
                  }}
                >
                  <span>{service.name}</span>
                  <span style={{ color: "var(--pc-subtle)" }}>
                    {service.price?.billingCycle === "monthly"
                      ? "Monthly"
                      : service.price?.billingCycle === "annual"
                        ? "Annual"
                        : "One-time"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="pc-panel">
        <div className="pc-panel-head">
          <div>
            <h3>Recent Activity</h3>
            <p>Your latest account events</p>
          </div>
        </div>
        {invoiceError ? (
          <EmptySection title="Couldn't load recent activity" description={invoiceError} />
        ) : invoices === null ? (
          <RowSkeleton count={4} label="Loading recent activity" />
        ) : invoices.length === 0 ? (
          <EmptySection
            title="No recent activity"
            description="Account activity will appear after you register or purchase a service."
          />
        ) : (
          <div style={{ padding: 12 }}>
            {invoices.slice(0, 5).map((invoice) => (
              <div
                key={invoice._id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "8px 4px",
                  borderBottom: "1px solid var(--pc-border)",
                  fontSize: 12,
                }}
              >
                <span>
                  Invoice #{invoice.number} — {formatDate(invoice.invoiceDate)}
                </span>
                <span style={{ color: "var(--pc-subtle)" }}>
                  {formatMoney(invoice.total, invoice.currency)} ·{" "}
                  {invoice.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function ServicePage({
  title,
  description,
  type,
}: {
  title: string;
  description: string;
  type: "domain" | "hosting" | "ssl";
}) {
  const { services, error } = useServices();
  const filtered = services?.filter((s) => s.type === type) ?? null;

  return (
    <div className="pc-page">
      <section className="pc-panel">
        <div className="pc-panel-head">
          <div>
            <h3>{title}</h3>
            <p>{description}</p>
          </div>
        </div>
        <ServiceGrid
          services={filtered}
          error={error}
          emptyTitle={`No ${title.toLowerCase()} found`}
          emptyDescription="This section shows services attached to your account."
        />
      </section>
    </div>
  );
}

function InvoicesPage() {
  const { invoices, error, reload } = useInvoices();
  const { addToast } = useToast();
  const [plans, setPlans] = useState<Record<string, BillingPlan>>({});
  const [payingId, setPayingId] = useState<string | null>(null);
  const [verifying, setVerifying] = useState<string | null>(null);
  // Success banner: stays visible until the user opens another invoice action
  const [paidNotice, setPaidNotice] = useState<{
    reference: string;
    invoiceNumber?: string;
    amount?: number;
    currency?: string;
    nextInvoiceNumber?: string;
  } | null>(null);

  // After returning from Paystack (?reference=…), verify the payment
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const reference = searchParams.get("reference");
    if (!reference) return;
    setVerifying(reference);
    setSearchParams({}, { replace: true });
    apiRequest(`/payments/verify/${encodeURIComponent(reference)}`)
      .then((data) => {
        if (data.status === "success") {
          addToast("success", `Payment successful – ${reference}`);
          setPaidNotice({
            reference,
            invoiceNumber: data.transaction?.invoiceNumber,
            amount: data.transaction?.amount,
            currency: data.transaction?.currency,
            nextInvoiceNumber: data.nextInvoiceNumber,
          });
        } else {
          addToast("error", `Payment ${data.status}`);
        }
        setVerifying(null);
        reload(); // refresh the invoice list (paid invoice + any new unpaid one)
      })
      .catch((err: unknown) => {
        addToast(
          "error",
          (err instanceof Error ? err.message : "") ||
            "Could not verify payment",
        );
        setVerifying(null);
      });
  }, [searchParams, setSearchParams, addToast, reload]);

  const handlePay = async (invoiceId: string) => {
    setPayingId(invoiceId);
    try {
      const { authorizationUrl } = await payInvoice(
        invoiceId,
        plans[invoiceId] || "monthly",
      );
      window.location.href = authorizationUrl; // Paystack hosted checkout
    } catch (err: unknown) {
      addToast(
        "error",
        (err instanceof Error ? err.message : "") ||
          "Could not start payment",
      );
      setPayingId(null);
    }
  };

  // Authenticated PDF download — fetch with the auth token and save as a file
  const handleDownloadPdf = async (
    event: React.MouseEvent<HTMLAnchorElement>,
    invoiceId: string,
    invoiceNumber: string,
  ) => {
    event.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE}/invoices/${invoiceId}/pdf`,
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
      );
      if (!response.ok) {
        let message = `Request failed (${response.status})`;
        try {
          const data = await response.json();
          if (data?.error) message = data.error;
        } catch {
          // non-JSON error body
        }
        throw new Error(message);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `invoice-${invoiceNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      addToast(
        "error",
        (err instanceof Error ? err.message : "") ||
          "Could not download the invoice PDF",
      );
    }
  };

  return (
    <div className="pc-page">
      {paidNotice && (
        <div
          role="status"
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 10,
            border: "1px solid rgba(34, 197, 94, .35)",
            borderRadius: "var(--pc-radius-md)",
            background: "rgba(34, 197, 94, .08)",
            color: "#15803d",
            padding: "13px 16px",
            marginBottom: 12,
            fontSize: 13,
            lineHeight: 1.5,
          }}
        >
          <FiCheckCircle style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ minWidth: 0 }}>
            <strong>Payment successful.</strong>{" "}
            {paidNotice.invoiceNumber && (
              <>
                Invoice #{paidNotice.invoiceNumber} has been marked as paid{" "}
                {typeof paidNotice.amount === "number" && paidNotice.currency
                  ? `(${formatMoney(paidNotice.amount, paidNotice.currency as "USD" | "NGN")}). `
                  : ". "}
              </>
            )}
            {paidNotice.nextInvoiceNumber ? (
              <span>
                A new invoice #{paidNotice.nextInvoiceNumber} has been created
                for your next billing period.
              </span>
            ) : (
              <span>No new invoice is due right now.</span>
            )}
            {" "}
            <span style={{ color: "var(--pc-subtle)", fontSize: 11 }}>
              Ref {paidNotice.reference}
            </span>
          </div>
          <button
            className="pc-icon-button"
            onClick={() => setPaidNotice(null)}
            aria-label="Dismiss"
            style={{ marginLeft: "auto" }}
          >
            <FiX />
          </button>
        </div>
      )}
      <section className="pc-panel">
        <div className="pc-panel-head">
          <div>
            <h3>Invoices</h3>
            <p>Billing documents and outstanding balances</p>
          </div>
        </div>
        {error ? (
          <EmptySection title="Couldn't load invoices" description={error} />
        ) : invoices === null ? (
          <InvoiceSkeleton />
        ) : invoices.length === 0 ? (
          <EmptySection
            title="No invoices yet"
            description="Invoices for your services will appear here."
          />
        ) : (
          invoices.map((invoice) => (
            <div
              key={invoice._id}
              style={{
                padding: "16px",
                borderBottom: "1px solid var(--pc-border)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <div>
                  <strong style={{ fontSize: 14 }}>
                    Invoice #{invoice.number}
                  </strong>
                  <span
                    className="pc-status-badge"
                    data-status={invoice.status}
                    style={{ marginLeft: 10 }}
                  >
                    {invoice.status}
                  </span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <strong style={{ fontSize: 16 }}>
                    {formatMoney(invoice.total, invoice.currency)}
                  </strong>
                  {invoice.equivalentAmount !== undefined &&
                    invoice.equivalentCurrency && (
                      <div style={{ color: "var(--pc-subtle)", fontSize: 11 }}>
                        ≈{" "}
                        {formatMoney(
                          invoice.equivalentAmount,
                          invoice.equivalentCurrency,
                        )}
                      </div>
                    )}
                </div>
              </div>
              <p
                style={{
                  margin: "6px 0 0",
                  color: "var(--pc-subtle)",
                  fontSize: 11,
                }}
              >
                Invoice date {formatDate(invoice.invoiceDate)} · Due{" "}
                {formatDate(invoice.dueDate)}
              </p>
              <table className="pc-invoice-table" style={{ marginTop: 10 }}>
                <thead>
                  <tr>
                    <th>Description</th>
                    <th className="num">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item, idx) => (
                    <tr key={idx}>
                      <td>{item.description}</td>
                      <td className="num">
                        {formatMoney(
                          item.amount,
                          item.currency || invoice.currency,
                        )}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td>Sub Total</td>
                    <td className="num">
                      {formatMoney(invoice.subTotal, invoice.currency)}
                    </td>
                  </tr>
                  <tr>
                    <td>{invoice.vatRate}% VAT</td>
                    <td className="num">
                      {formatMoney(invoice.vat, invoice.currency)}
                    </td>
                  </tr>
                  <tr className="pc-invoice-total">
                    <td>Total</td>
                    <td className="num">
                      {formatMoney(invoice.total, invoice.currency)}
                    </td>
                  </tr>
                </tbody>
              </table>
              <div
                style={{
                  marginTop: 12,
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <a
                  className="pc-button"
                  href={`${API_BASE}/invoices/${invoice._id}/pdf`}
                  onClick={(e) =>
                    handleDownloadPdf(e, invoice._id, invoice.number)
                  }
                >
                  <FiDownload /> Download PDF
                </a>
              </div>
              {invoice.status === "unpaid" && (
                <div style={{ marginTop: 12 }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: 11,
                      color: "var(--pc-subtle)",
                      marginBottom: 6,
                    }}
                  >
                    Billing plan (charged in Naira on Paystack)
                  </label>
                  <select
                    className="pc-select"
                    value={plans[invoice._id] || "monthly"}
                    onChange={(e) =>
                      setPlans((prev) => ({
                        ...prev,
                        [invoice._id]: e.target.value as BillingPlan,
                      }))
                    }
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid var(--pc-border)",
                      background: "transparent",
                      color: "inherit",
                      marginBottom: 10,
                    }}
                  >
                    {BILLING_PLAN_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} —{" "}
                        {formatMoney(
                          invoice.total * opt.months,
                          invoice.currency,
                        )}
                      </option>
                    ))}
                  </select>
                  <button
                    className="pc-button pc-button-primary"
                    style={{ width: "100%" }}
                    onClick={() => handlePay(invoice._id)}
                    disabled={payingId === invoice._id || verifying !== null}
                  >
                    {payingId === invoice._id
                      ? "Opening Paystack checkout…"
                      : `Pay ${formatMoney(
                          invoice.total *
                            (BILLING_PLAN_OPTIONS.find(
                              (o) =>
                                o.value === (plans[invoice._id] || "monthly"),
                            )?.months || 1),
                          invoice.currency,
                        )}`}
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
}

function TransactionsPage() {
  const { transactions, error } = useTransactions();

  return (
    <div className="pc-page">
      <section className="pc-panel">
        <div className="pc-panel-head">
          <div>
            <h3>Transactions</h3>
            <p>Verified payment history</p>
          </div>
        </div>
        {error ? (
          <EmptySection
            title="Couldn't load transactions"
            description={error}
          />
        ) : transactions === null ? (
          <TransactionSkeleton />
        ) : transactions.length === 0 ? (
          <EmptySection
            title="No transactions yet"
            description="Payments you make will appear here once processed."
          />
        ) : (
          <table className="pc-invoice-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Invoice</th>
                <th>Date</th>
                <th className="num">Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((txn) => (
                <tr key={txn._id}>
                  <td style={{ fontFamily: "monospace", fontSize: 11 }}>
                    {txn.reference}
                  </td>
                  <td>
                    {txn.invoiceNumber ? `#${txn.invoiceNumber}` : "—"}
                  </td>
                  <td>{formatDate(txn.paidAt || txn.createdAt)}</td>
                  <td className="num">
                    {formatMoney(txn.amount, txn.currency)}
                  </td>
                  <td>
                    <span
                      className="pc-status-badge"
                      data-status={txn.status === "success" ? "paid" : txn.status}
                    >
                      {txn.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

const TICKET_STATUSES = ["open", "pending", "closed"] as const;
type TicketStatus = (typeof TICKET_STATUSES)[number];

interface SupportTicket {
  _id: string;
  subject: string;
  message: string;
  status: TicketStatus;
  replies?: { message: string; by: "user" | "support"; at: string }[];
  createdAt: string;
  updatedAt: string;
}

const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open",
  pending: "Pending",
  closed: "Closed",
};

function SupportTicketsPage() {
  const { addToast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [openTicketId, setOpenTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const loadTickets = () => {
    apiRequest("/support/tickets")
      .then((data) => setTickets(data.tickets || []))
      .catch((err) => setError(err.message || "Failed to load tickets"));
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSubmitting(true);
    try {
      await apiRequest("/support/tickets", {
        method: "POST",
        body: JSON.stringify({ subject: subject.trim(), message: message.trim() }),
      });
      addToast("success", "Support ticket created");
      setSubject("");
      setMessage("");
      setShowForm(false);
      loadTickets();
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Could not create ticket");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (ticketId: string) => {
    if (!replyText.trim()) return;
    try {
      await apiRequest(`/support/tickets/${ticketId}/reply`, {
        method: "POST",
        body: JSON.stringify({ message: replyText.trim() }),
      });
      addToast("success", "Reply sent");
      setReplyText("");
      setOpenTicketId(null);
      loadTickets();
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Could not send reply");
    }
  };

  const statusBadge = (status: TicketStatus) => (
    <span className="pc-status-badge" data-status={status === "open" ? "pending" : status === "closed" ? "paid" : "pending"}>
      {TICKET_STATUS_LABELS[status]}
    </span>
  );

  return (
    <div className="pc-page">
      <section className="pc-panel">
        <div className="pc-panel-head">
          <div>
            <h3>Support Tickets</h3>
            <p>Create and track customer support requests</p>
          </div>
          <button
            className="pc-button pc-button-primary"
            onClick={() => setShowForm((v) => !v)}
          >
            <FiPlus /> {showForm ? "Close form" : "New ticket"}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            style={{
              display: "grid",
              gap: 10,
              padding: 16,
              borderBottom: "1px solid var(--pc-border)",
            }}
          >
            <input
              type="text"
              placeholder="Subject — e.g. Domain not resolving"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              maxLength={120}
              style={{
                padding: "9px 11px",
                borderRadius: 8,
                border: "1px solid var(--pc-border)",
                background: "transparent",
                color: "inherit",
                font: "inherit",
              }}
            />
            <textarea
              placeholder="Describe the issue in detail..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              rows={4}
              maxLength={4000}
              style={{
                padding: "9px 11px",
                borderRadius: 8,
                border: "1px solid var(--pc-border)",
                background: "transparent",
                color: "inherit",
                font: "inherit",
                resize: "vertical",
              }}
            />
            <button
              type="submit"
              className="pc-button pc-button-primary"
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit ticket"}
            </button>
          </form>
        )}

        {error ? (
          <EmptySection title="Couldn't load tickets" description={error} />
        ) : tickets === null ? (
          <div style={{ padding: 16, color: "var(--pc-subtle)", fontSize: 13 }}>
            Loading tickets...
          </div>
        ) : tickets.length === 0 ? (
          <EmptySection
            title="No support tickets yet"
            description="Open a ticket and our team will respond by email and here."
          />
        ) : (
          tickets.map((ticket) => (
            <div
              key={ticket._id}
              style={{
                padding: 16,
                borderBottom: "1px solid var(--pc-border)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <FiMessageSquare />
                  <strong style={{ fontSize: 14 }}>{ticket.subject}</strong>
                  {statusBadge(ticket.status)}
                </div>
                <span style={{ color: "var(--pc-subtle)", fontSize: 11 }}>
                  {formatDate(ticket.createdAt)}
                </span>
              </div>
              <p
                style={{
                  margin: "8px 0 0",
                  color: "var(--pc-subtle)",
                  fontSize: 12,
                  whiteSpace: "pre-wrap",
                }}
              >
                {ticket.message}
              </p>
              {(ticket.replies?.length ?? 0) > 0 &&
                openTicketId === ticket._id && (
                  <div
                    style={{
                      marginTop: 10,
                      display: "grid",
                      gap: 8,
                    }}
                  >
                    {ticket.replies!.map((r, i) => (
                      <div
                        key={i}
                        style={{
                          padding: "8px 10px",
                          borderRadius: 8,
                          border: "1px solid var(--pc-border)",
                          fontSize: 12,
                        }}
                      >
                        <strong>
                          {r.by === "support" ? "Support" : "You"}
                        </strong>{" "}
                        <span style={{ color: "var(--pc-subtle)", fontSize: 11 }}>
                          {formatDate(r.at)}
                        </span>
                        <p style={{ margin: "4px 0 0", whiteSpace: "pre-wrap" }}>
                          {r.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              {ticket.status !== "closed" && (
                <div style={{ marginTop: 10 }}>
                  {openTicketId === ticket._id ? (
                    <div style={{ display: "grid", gap: 8 }}>
                      <textarea
                        placeholder="Write a reply..."
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        rows={3}
                        style={{
                          padding: "9px 11px",
                          borderRadius: 8,
                          border: "1px solid var(--pc-border)",
                          background: "transparent",
                          color: "inherit",
                          font: "inherit",
                          resize: "vertical",
                        }}
                      />
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          className="pc-button pc-button-primary"
                          onClick={() => handleReply(ticket._id)}
                        >
                          Send reply
                        </button>
                        <button
                          className="pc-button"
                          onClick={() => {
                            setOpenTicketId(null);
                            setReplyText("");
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      className="pc-button"
                      onClick={() => {
                        setOpenTicketId(ticket._id);
                        setReplyText("");
                      }}
                    >
                      <FiMessageSquare /> Reply
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
}

// -------------------- Payment Methods --------------------

type PaymentGateway = "paystack" | "bank_transfer" | "card_on_file";

const PAYMENT_METHODS: {
  id: PaymentGateway;
  name: string;
  description: string;
  icon: typeof FiCreditCard;
}[] = [
  {
    id: "paystack",
    name: "Paystack Checkout",
    description:
      "Pay instantly with card, bank transfer, USSD or mobile money via Paystack's secure hosted checkout. Recommended and set as your default.",
    icon: FiCreditCard,
  },
  {
    id: "card_on_file",
    name: "Saved Card",
    description:
      "Your card linked at checkout is charged automatically when an invoice becomes due.",
    icon: FiCheckCircle,
  },
  {
    id: "bank_transfer",
    name: "Bank Transfer",
    description:
      "Manual transfer to our account — email billing@pklusters.online with your invoice number.",
    icon: FiClock,
  },
];

function PaymentMethodsPage() {
  const [defaultMethod, setDefaultMethod] = useState<PaymentGateway>(() => {
    const saved = localStorage.getItem("PKLUSTERs-payment-method");
    return (PAYMENT_METHODS.some((m) => m.id === saved) ? saved : "paystack") as PaymentGateway;
  });

  const select = (id: PaymentGateway) => {
    setDefaultMethod(id);
    localStorage.setItem("PKLUSTERs-payment-method", id);
  };

  return (
    <div className="pc-page">
      <section className="pc-panel">
        <div className="pc-panel-head">
          <div>
            <h3>Payment Methods</h3>
            <p>Saved methods and gateway payment options</p>
          </div>
        </div>
        <div style={{ display: "grid", gap: 10, padding: 16 }}>
          <p style={{ margin: 0, color: "var(--pc-subtle)", fontSize: 12 }}>
            Paystack Checkout is the default way to pay invoices on PKLUSTERs.
            All plan payments — monthly, quarterly, twice-yearly and yearly —
            are charged in Naira through Paystack's hosted checkout.
          </p>
          {PAYMENT_METHODS.map(({ id, name, description, icon: Icon }) => {
            const isDefault = defaultMethod === id;
            return (
              <label
                key={id}
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "flex-start",
                  padding: "14px",
                  borderRadius: 10,
                  border: `1px solid ${
                    isDefault ? "var(--pc-accent, #3b82f6)" : "var(--pc-border)"
                  }`,
                  cursor: "pointer",
                  background: isDefault
                    ? "color-mix(in srgb, var(--pc-accent, #3b82f6) 8%, transparent)"
                    : "transparent",
                }}
              >
                <input
                  type="radio"
                  name="payment-method"
                  checked={isDefault}
                  onChange={() => select(id)}
                  style={{ marginTop: 4 }}
                />
                <Icon style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong style={{ fontSize: 13, display: "flex", gap: 8, alignItems: "center" }}>
                    {name}
                    {isDefault && (
                      <span
                        className="pc-status-badge"
                        data-status="paid"
                      >
                        Default
                      </span>
                    )}
                  </strong>
                  <p
                    style={{
                      margin: "4px 0 0",
                      color: "var(--pc-subtle)",
                      fontSize: 12,
                      lineHeight: 1.5,
                    }}
                  >
                    {description}
                  </p>
                </div>
              </label>
            );
          })}
        </div>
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

  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("PKLUSTERs-theme");
    return saved === "light" ? "light" : "dark";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("PKLUSTERs-theme", theme);
  }, [theme]);

  useEffect(() => {
    setSidebarOpen(false);
    setProfileOpen(false);
    setNotificationsOpen(false);
  }, [location.pathname]);

  const title = pageTitles[location.pathname] || "Dashboard";
  const initials = (user?.name || user?.email || "C")
    .trim()
    .charAt(0)
    .toUpperCase();

  const sidebar = (
    <>
      <div className="pc-brand">
        <Link
          to="/dashboard"
          className="pc-brand-link"
          aria-label="PKLUSTERs dashboard"
        >
          <span className="pc-logo">P</span>
          <span>PKLUSTERs</span>
        </Link>
        <button
          className="pc-icon-button pc-sidebar-close"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        >
          <FiX />
        </button>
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
                className={({ isActive }) =>
                  `pc-nav-link${isActive ? " active" : ""}`
                }
              >
                <Icon />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="pc-sidebar-footer">
        <button
          className="pc-theme-toggle"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? <FiSun /> : <FiMoon />}
          <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
        </button>
        <div className="pc-account">
          <div className="pc-avatar">{initials}</div>
          <div className="pc-account-text">
            <strong>{user?.name || "Customer"}</strong>
            <span>{user?.email || ""}</span>
          </div>
          <button
            className="pc-icon-button"
            onClick={() => setProfileOpen(!profileOpen)}
            aria-label="Account menu"
          >
            <FiChevronDown />
          </button>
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
        <div
          className="pc-mobile-overlay"
          onMouseDown={() => setSidebarOpen(false)}
        >
          <aside
            className="pc-mobile-drawer"
            onMouseDown={(event) => event.stopPropagation()}
          >
            {sidebar}
          </aside>
        </div>
      )}

      <main className="pc-main">
        <header className="pc-topbar">
          <div className="pc-topbar-left">
            <button
              className="pc-icon-button pc-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <FiMenu />
            </button>
            <div className="pc-breadcrumb">
              <Link to="/dashboard">Dashboard</Link>
              {location.pathname !== "/dashboard" && (
                <>
                  <span>/</span>
                  <strong>{title}</strong>
                </>
              )}
            </div>
            <span className="pc-dashboard-type">Customer</span>
          </div>
          <div className="pc-topbar-actions">
            <button className="pc-search" type="button" aria-label="Search">
              <FiSearch />
              <span>Search</span>
              <kbd>Ctrl K</kbd>
            </button>
            <div className="pc-notification-wrap">
              <button
                className="pc-icon-button"
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                aria-label="Notifications"
              >
                <FiBell />
              </button>
              {notificationsOpen && (
                <div className="pc-notifications">
                  <div>
                    <strong>Notifications</strong>
                    <button>Mark all read</button>
                  </div>
                  <p>No new notifications</p>
                </div>
              )}
            </div>
            <Link
              className="pc-icon-button"
              to="/dashboard/support"
              aria-label="Help"
            >
              <FiHelpCircle />
            </Link>
          </div>
        </header>

        <Routes>
          <Route index element={<Overview />} />
          <Route
            path="domains"
            element={
              <ServicePage
                title="Domains"
                description="Domain registrations and DNS services"
                type="domain"
              />
            }
          />
          <Route
            path="hosting"
            element={
              <ServicePage
                title="Web Hosting"
                description="Hosting packages and resource usage"
                type="hosting"
              />
            }
          />
          <Route path="ssl" element={<ServicePage title="SSL Certificates" description="Certificate status and installation history" type="ssl" />} />
          <Route path="clusters" element={<ClustersPage />} />
          <Route path="invoices" element={<InvoicesPage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="payment-methods" element={<PaymentMethodsPage />} />
          <Route path="support" element={<SupportTicketsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="security" element={<SecurityPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}
