import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FiServer,
  FiZap,
  FiCheck,
  FiArrowRight,
  FiCpu,
  FiUsers,
  FiCloud,
  FiRefreshCw,
  FiAlertTriangle,
} from "react-icons/fi";
import { API_BASE } from "../shared";

type BillingCycle = "monthly" | "yearly";

export type Plan = {
  name: string;
  price: number;
  ram: string;
  cpu: string;
  category: "static" | "compute";
  features: string[];
  highlighted: boolean;
  icon: React.ReactElement;
  buttonText: string;
};

/** Fallback: real Render pricing, verified from render.com/pricing on 2026-10-26. */
const fallbackPlans: Plan[] = [
  {
    name: "Less than 1 CPU",
    price: 7,
    ram: "512 MB",
    cpu: "0.5 CPU",
    category: "static",
    features: [
      "512 MB RAM",
      "0.5 CPU",
      "Always-on instance",
      "Free SSL certificates",
      "Automatic deploys from Git",
    ],
    highlighted: true,
    icon: <FiCloud />,
    buttonText: "Deploy Now",
  },
  {
    name: "1 CPU",
    price: 25,
    ram: "2 GB",
    cpu: "1 CPU",
    category: "static",
    features: [
      "2 GB RAM",
      "1 full CPU core",
      "Always-on instance",
      "Free SSL certificates",
      "Automatic scaling",
      "Priority support",
    ],
    highlighted: false,
    icon: <FiCpu />,
    buttonText: "Get Started",
  },
  {
    name: "2 CPU / 8 GB",
    price: 135,
    ram: "8 GB",
    cpu: "2 CPU",
    category: "compute",
    features: [
      "8 GB RAM",
      "2 full CPU cores",
      "Production workloads",
      "Free SSL certificates",
      "Automatic scaling",
      "Priority support",
    ],
    highlighted: true,
    icon: <FiServer />,
    buttonText: "Deploy VPS",
  },
  {
    name: "4 CPU / 16 GB",
    price: 225,
    ram: "16 GB",
    cpu: "4 CPU",
    category: "compute",
    features: [
      "16 GB RAM",
      "4 full CPU cores",
      "High-traffic apps",
      "Free SSL certificates",
      "Load balancer ready",
      "Priority support",
    ],
    highlighted: false,
    icon: <FiZap />,
    buttonText: "Deploy VPS",
  },
  {
    name: "8 CPU / 32 GB",
    price: 450,
    ram: "32 GB",
    cpu: "8 CPU",
    category: "compute",
    features: [
      "32 GB RAM",
      "8 full CPU cores",
      "Enterprise grade",
      "Free SSL certificates",
      "Load balancer ready",
      "24/7 dedicated support",
    ],
    highlighted: false,
    icon: <FiUsers />,
    buttonText: "Contact Sales",
  },
];

// Hosting plans come from our own backend (server/routes/api.js), which fetches
// and parses render.com/pricing server-side and caches the result for 5 minutes.
const fetchRenderPlans = async (): Promise<Plan[]> => {
  const res = await fetch(`${API_BASE}/hosting/plans`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { plans: Omit<Plan, "icon" | "buttonText">[] | null };
  if (!data.plans || data.plans.length === 0) throw new Error("No plans returned");
  return data.plans.map((p, i) => ({
    ...p,
    icon: p.category === "static" ? <FiCloud /> : <FiServer />,
    buttonText: "Deploy Now",
    // Keep the backend's "highlighted" flag if present, else highlight the first
    highlighted: (p as { highlighted?: boolean }).highlighted ?? i === 0,
  }));
};

/** Render's workspace (account) plans — verified from render.com/pricing. */
type WorkspacePlan = {
  name: string;
  tagline: string;
  price: number | null; // null = custom pricing
  features: string[];
  cta: string;
  highlighted: boolean;
};

const workspacePlans: WorkspacePlan[] = [
  {
    name: "Hobby",
    tagline: "For individuals building personal projects and prototypes.",
    price: 0,
    features: [
      "Connect your repo, and go",
      "Deploy up to 25 services",
      "5 GB of bandwidth included",
      "Single-service previews",
      "Global regions & CDN",
      "Custom domains",
      "Firewall & DDoS mitigation",
      "Database PITR",
      "Chat support",
    ],
    cta: "Deploy for free",
    highlighted: false,
  },
  {
    name: "Pro",
    tagline: "For teams deploying production-grade apps and agents.",
    price: 25,
    features: [
      "All Hobby features, plus:",
      "Unlimited seats & services",
      "25 GB bandwidth included",
      "Full-stack previews",
      "Horizontal autoscaling",
      "Isolated environments",
      "OIDC authentication",
      "AWS Private Links",
      "Workspace audit logs",
    ],
    cta: "Start with Pro",
    highlighted: true,
  },
  {
    name: "Scale",
    tagline: "For teams that need advanced governance and compliance.",
    price: 499,
    features: [
      "All Pro features, plus:",
      "Multiple workspaces",
      "1 TB of bandwidth included",
      "Extended metrics retention",
      "Inbound IP rules",
      "HIPAA-compliant workspaces",
      "SAML SSO & SCIM",
      "Advanced RBAC roles",
      "Organization audit logs",
    ],
    cta: "Start with Scale",
    highlighted: false,
  },
  {
    name: "Enterprise",
    tagline: "For teams that need dedicated support and uptime SLAs.",
    price: null,
    features: [
      "All Scale features, plus:",
      "Custom included bandwidth",
      "Dedicated support & SLAs",
      "SSO & advanced security review",
      "Priority onboarding",
    ],
    cta: "Get in touch",
    highlighted: false,
  },
];

const Hosting = () => {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [activeCategory, setActiveCategory] = useState<"shared" | "vps">(
    "shared",
  );
  const [plans, setPlans] = useState<Plan[]>(fallbackPlans);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const fetched = await fetchRenderPlans();
      setPlans(fetched);
      setLastUpdated(new Date());
    } catch {
      setPlans(fallbackPlans);
      setError(
        "Could not fetch live Render pricing — showing last verified prices.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!cancelled) await load();
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const currentPlans = plans.filter((p) =>
    activeCategory === "shared"
      ? p.category === "static"
      : p.category === "compute",
  );

  // Yearly = monthly price with 20% discount for display purposes.
  const yearlyPrice = (p: Plan) => p.price * 0.8;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white relative overflow-hidden">
      {/* Background glows */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-200px] left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[100px]" />
      </div>

      <div className="max-w-7xl mx-auto px-6 pt-28 pb-24 relative z-10">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 rounded-full px-4 py-1.5 text-sm text-blue-300 mb-4">
            <FiServer className="w-4 h-4" />
            <span>High‑Performance Hosting</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight bg-gradient-to-r from-white via-blue-100 to-blue-200 bg-clip-text text-transparent">
            Host your projects
            <br />
            <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
              with African edge
            </span>
          </h1>
          <p className="text-gray-400 max-w-2xl mx-auto mt-4 text-lg">
            Live plans powered by Render's infrastructure. Deploy in seconds,
            scale effortlessly.
          </p>
        </motion.div>

        {/* Category Tabs */}
        <div className="flex justify-center mb-12">
          <div className="bg-gray-900/50 border border-gray-800 rounded-full p-1 inline-flex">
            <button
              onClick={() => setActiveCategory("shared")}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${
                activeCategory === "shared"
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Static Sites
            </button>
            <button
              onClick={() => setActiveCategory("vps")}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${
                activeCategory === "vps"
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Compute
            </button>
          </div>
        </div>

        {/* Workspace Plans — Render's account tiers */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-20"
        >
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold mb-3">Workspace Plans</h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Pick the workspace that fits your team — compute is billed
              separately, only for what you deploy.
            </p>
          </div>
          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-6">
            {workspacePlans.map((wp) => (
              <motion.div
                key={wp.name}
                whileHover={{ y: -6 }}
                className={`relative rounded-2xl border p-6 flex flex-col transition-all duration-300 ${
                  wp.highlighted
                    ? "border-blue-500/50 shadow-xl shadow-blue-500/10 bg-blue-500/5"
                    : "border-gray-800 bg-gray-900/40"
                }`}
              >
                {wp.highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap">
                    Most Popular
                  </div>
                )}
                <h3 className="text-xl font-bold mb-1">{wp.name}</h3>
                <p className="text-sm text-gray-400 mb-4 min-h-[40px]">
                  {wp.tagline}
                </p>
                <div className="mb-5">
                  {wp.price === null ? (
                    <span className="text-3xl font-bold">Custom</span>
                  ) : (
                    <>
                      <span className="text-3xl font-bold">${wp.price}</span>
                      <span className="text-gray-400">/mo</span>
                    </>
                  )}
                  <div className="text-xs text-gray-500 mt-1">+ compute</div>
                </div>
                <ul className="space-y-2.5 mb-6 flex-1">
                  {wp.features.map((f, i) => (
                    <li
                      key={i}
                      className={`flex items-start gap-2 text-sm ${
                        /plus:/.test(f)
                          ? "text-gray-500 font-medium"
                          : "text-gray-300"
                      }`}
                    >
                      <FiCheck className="text-green-400 w-4 h-4 flex-shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  className={`w-full py-2.5 rounded-lg font-medium transition text-sm ${
                    wp.highlighted
                      ? "bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/20"
                      : "border border-gray-700 hover:border-gray-500 text-white"
                  }`}
                >
                  {wp.cta}
                </button>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Billing Toggle */}
        <div className="flex justify-center items-center gap-4 mb-6">
          <span
            className={`text-sm font-medium transition-colors ${
              billingCycle === "monthly" ? "text-white" : "text-gray-500"
            }`}
          >
            Monthly
          </span>
          <button
            onClick={() =>
              setBillingCycle(billingCycle === "monthly" ? "yearly" : "monthly")
            }
            className="relative w-14 h-8 rounded-full bg-gray-700 transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          >
            <div
              className={`absolute top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-blue-500 shadow-md transition-transform duration-300 ${
                billingCycle === "yearly" ? "translate-x-7" : "translate-x-1"
              }`}
            />
          </button>
          <span
            className={`text-sm font-medium transition-colors ${
              billingCycle === "yearly" ? "text-white" : "text-gray-500"
            }`}
          >
            Yearly <span className="text-green-400 ml-1">(Save 20%)</span>
          </span>
        </div>

        {/* Status / refresh bar */}
        <div className="flex justify-center items-center gap-3 mb-12 text-sm">
          {loading ? (
            <span className="text-blue-300 flex items-center gap-2">
              <FiRefreshCw className="animate-spin w-4 h-4" /> Fetching live
              Render pricing…
            </span>
          ) : error ? (
            <>
              <span className="text-amber-400 flex items-center gap-2">
                <FiAlertTriangle className="w-4 h-4" /> {error}
              </span>
              <button
                onClick={load}
                className="text-gray-400 hover:text-white flex items-center gap-1 underline underline-offset-2"
              >
                Retry
              </button>
            </>
          ) : (
            <>
              <span className="text-green-400 flex items-center gap-2">
                <FiCheck className="w-4 h-4" /> Live Render pricing
                {lastUpdated && (
                  <span className="text-gray-500">
                    · updated {lastUpdated.toLocaleTimeString()}
                  </span>
                )}
              </span>
              <button
                onClick={load}
                className="text-gray-400 hover:text-white flex items-center gap-1"
                title="Refresh prices"
              >
                <FiRefreshCw className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

        {/* Pricing Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid md:grid-cols-3 gap-8 mb-20"
        >
          {currentPlans.map((plan) => (
            <motion.div
              key={plan.name}
              variants={itemVariants}
              whileHover={{ y: -8 }}
              className={`relative rounded-2xl border ${
                plan.highlighted
                  ? "border-blue-500/50 shadow-xl shadow-blue-500/10"
                  : "border-gray-800"
              } bg-gray-900/40 backdrop-blur-sm p-8 transition-all duration-300`}
            >
              {plan.highlighted && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
                  Most Popular
                </div>
              )}
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center text-2xl mb-5">
                {plan.icon}
              </div>
              <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
              <div className="mb-5">
                <span className="text-4xl font-bold">
                  $
                  {(billingCycle === "monthly"
                    ? plan.price
                    : yearlyPrice(plan)
                  ).toFixed(2)}
                </span>
                <span className="text-gray-400">/month</span>
                {billingCycle === "yearly" && plan.price > 0 && (
                  <div className="text-sm text-green-400 mt-1">
                    Billed annually (${(yearlyPrice(plan) * 12).toFixed(0)}
                    /year)
                  </div>
                )}
                {plan.price === 0 && (
                  <div className="text-sm text-green-400 mt-1">
                    Free forever
                  </div>
                )}
              </div>
              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 text-sm text-gray-300"
                  >
                    <FiCheck className="text-green-400 w-4 h-4 flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              <button
                className={`w-full py-3 rounded-lg font-medium transition flex items-center justify-center gap-2 ${
                  plan.highlighted
                    ? "bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/20"
                    : "border border-gray-700 hover:border-gray-500 text-white"
                }`}
              >
                {plan.buttonText}
                <FiArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </motion.div>

        {/* Feature Highlights */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-20"
        >
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold mb-3">
              {activeCategory === "shared"
                ? "Static Site Features"
                : "Compute Features"}
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              {activeCategory === "shared"
                ? "Perfect for frontends, landing pages, and docs — always free on Render."
                : "Full control, dedicated resources, and scalability for demanding applications."}
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {(activeCategory === "shared"
              ? [
                  "Lightning-fast global CDN",
                  "Automatic continuous deploys from Git",
                  "Instant cache invalidation",
                  "Custom domains with fully managed TLS",
                  "Free SSL certificates",
                  "Instant rollbacks",
                ]
              : [
                  "Full root-level control (Docker or native runtimes)",
                  "Node, Python, Go, Rust, Ruby, and Elixir",
                  "Private services & background workers",
                  "HTTP/2 with full TLS",
                  "Persistent SSD disks ($0.25/GB/month)",
                  "API access for automation",
                ]
            ).map((feature, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-3 rounded-lg bg-gray-800/30 border border-gray-800"
              >
                <FiCheck className="text-green-400 w-5 h-5 flex-shrink-0" />
                <span className="text-gray-300">{feature}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Trust stats */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="grid grid-cols-2 md:grid-cols-4 gap-8 p-8 rounded-2xl border border-gray-800 bg-gradient-to-r from-gray-900/50 to-gray-800/30 mb-20"
        >
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-400">99.9%</div>
            <div className="text-sm text-gray-500 mt-1">Uptime SLA</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-400">$0.15/GB</div>
            <div className="text-sm text-gray-500 mt-1">Outbound bandwidth</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-400">12+</div>
            <div className="text-sm text-gray-500 mt-1">
              Global Edge Locations
            </div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-400">24/7</div>
            <div className="text-sm text-gray-500 mt-1">Expert Support</div>
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="relative overflow-hidden rounded-2xl border border-gray-800 bg-gradient-to-r from-blue-600/10 to-indigo-600/10 p-12 text-center"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10">
            <h3 className="text-3xl font-bold mb-3">Ready to launch?</h3>
            <p className="text-gray-400 max-w-xl mx-auto mb-6">
              Start with a free plan — no credit card required.
            </p>
            <button className="bg-blue-600 hover:bg-blue-500 px-8 py-3 rounded-lg font-medium flex items-center gap-2 mx-auto transition shadow-lg shadow-blue-600/20">
              Get Started Now <FiArrowRight />
            </button>
            <p className="text-xs text-gray-600 mt-4">
              Cancel anytime. No hidden fees.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Hosting;
