// src/pages/ClustersPage.tsx — Cluster management UI/UX prototype (mock data)
import React, {
  useCallback,
  useEffect,
  useState,
} from "react";
import {
  FiServer,
  FiGlobe,
  FiShield,
  FiDatabase,
  FiWifi,
  FiActivity,
  FiPlus,
  FiTrash2,
  FiEye,
  FiLoader,
  FiClock,
  FiArrowLeft,
  FiX,
} from "react-icons/fi";
import { useToast } from "../shared";
import {
  clusterService,
  type Cluster,
  type ClusterResource,
  type ClusterHealth,
  type ClusterLog,
  clusterLabels,
  type CreateClusterInput,
} from "../mock/clusters";

type View = "list" | "detail";

const RESOURCE_TYPE_OPTIONS: {
  value: ClusterResource["type"];
  label: string;
  icon: typeof FiServer;
}[] = [
  { value: "server", label: "Server", icon: FiServer },
  { value: "domain", label: "Domain", icon: FiGlobe },
  { value: "ssl", label: "SSL Certificate", icon: FiShield },
  { value: "database", label: "Database", icon: FiDatabase },
  { value: "scanner", label: "Security Scanner", icon: FiWifi },
  { value: "relay", label: "SMTP Relay", icon: FiActivity },
];

const REGION_OPTIONS: { value: Cluster["region"]; label: string }[] = [
  { value: "lagos", label: "Lagos, Nigeria" },
  { value: "nairobi", label: "Nairobi, Kenya" },
  { value: "accra", label: "Accra, Ghana" },
  { value: "london", label: "London, UK" },
  { value: "new-york", label: "New York, US" },
  { value: "sao-paulo", label: "São Paulo, Brazil" },
  { value: "singapore", label: "Singapore" },
];

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

export default function ClustersPage() {
  const { addToast } = useToast();
  const [view, setView] = useState<View>("list");
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [selected, setSelected] = useState<Cluster | null>(null);
  const [health, setHealth] = useState<ClusterHealth | null>(null);
  const [logs, setLogs] = useState<ClusterLog[]>([]);
  const [resources, setResources] = useState<ClusterResource[]>([]);
  const [creating, setCreating] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createRegion, setCreateRegion] = useState<Cluster["region"]>("lagos");
  const [refreshInterval, setRefreshInterval] = useState<ReturnType<
    typeof setInterval
  > | null>(null);

  const loadClusters = useCallback(() => {
    setClusters(clusterService.getClusters());
  }, []);

  useEffect(() => {
    loadClusters();
  }, [loadClusters]);

  // Auto-refresh health & logs when viewing a cluster detail
  useEffect(() => {
    if (view === "detail" && selected) {
      setHealth(clusterService.getClusterHealth(selected.id));
      setResources(clusterService.getClusterResources(selected.id));
      setLogs(clusterService.getClusterLogs(selected.id));
      if (refreshInterval) clearInterval(refreshInterval);
      const id = setInterval(() => {
        setHealth(clusterService.getClusterHealth(selected!.id));
        setLogs(clusterService.getClusterLogs(selected!.id));
      }, 4000);
      setRefreshInterval(id);
      return () => clearInterval(id);
    }
    if (refreshInterval) clearInterval(refreshInterval);
  }, [view, selected, refreshInterval]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createName.trim()) return;
    setCreating(true);
    const input: CreateClusterInput = {
      name: createName.trim(),
      region: createRegion,
      tags: [],
    };
    const newCluster = clusterService.createCluster(input);
    setClusters(clusterService.getClusters());
    setCreateName("");
    setCreating(false);
    setSelected(newCluster);
    setView("detail");
    addToast("success", `Cluster "${newCluster.name}" created (provisioning…)`);
  };

  const handleDeleteCluster = (id: string) => {
    if (!window.confirm("Delete this cluster and all its resources?")) return;
    const ok = clusterService.deleteCluster(id);
    if (ok) {
      setClusters(clusterService.getClusters());
      if (selected?.id === id) {
        setSelected(null);
        setView("list");
      }
      addToast("success", "Cluster deleted");
    }
  };

  const handleAddResource = async () => {
    if (!selected) return;
    const type = window.prompt("Resource type (server, domain, ssl, database, scanner, relay):") as ClusterResource["type"];
    if (!type || !RESOURCE_TYPE_OPTIONS.some((t) => t.value === type)) {
      addToast("error", "Invalid resource type");
      return;
    }
    const name = window.prompt("Resource name (e.g. web-01.lagos):");
    if (!name?.trim()) return;
    const provider = window.prompt("Provider (e.g. AWS, Cloudflare):") || "Custom";
    const cost = parseFloat(window.prompt("Monthly cost in USD (e.g. 42.00):") || "0");
    const resource = clusterService.createClusterResource(selected.id, {
      type,
      name: name.trim(),
      provider,
      status: "active",
      region: selected.region,
      monthlyCostUSD: isNaN(cost) ? 0 : cost,
    });
    setResources(clusterService.getClusterResources(selected.id));
    setClusters(clusterService.getClusters());
    addToast("success", `Resource "${resource.name}" added`);
  };

  const handleDeleteResource = (resourceId: string) => {
    if (!selected) return;
    if (!window.confirm("Remove this resource from the cluster?")) return;
    const ok = clusterService.deleteClusterResource(resourceId);
    if (ok) {
      setResources(clusterService.getClusterResources(selected.id));
      setClusters(clusterService.getClusters());
      addToast("success", "Resource removed");
    }
  };

  const healthStatusColor = (status: ClusterHealth["status"]) => {
    switch (status) {
      case "healthy": return "#22c55e";
      case "degraded": return "#f59e0b";
      case "critical": return "#ef4444";
      case "pending": return "#94a3b8";
    }
  };

  // ---------------- List view ----------------
  const renderList = () => (
    <section className="pc-page">
      <div className="pc-section-head">
        <div>
          <h3>Clusters</h3>
          <p>Logical groupings of your infrastructure resources</p>
        </div>
        <button
          className="pc-button pc-button-primary"
          onClick={() => setCreating(true)}
        >
          <FiPlus /> Create Cluster
        </button>
      </div>

      {creating && (
        <div className="pc-modal-backdrop" onClick={(e) => {
          if (e.target === e.currentTarget) setCreating(false);
        }}>
          <div className="pc-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pc-modal-head">
              <h3>Create Cluster</h3>
              <button className="pc-modal-close" onClick={() => setCreating(false)}>
                <FiX />
              </button>
            </div>
            <form onSubmit={handleCreate} className="pc-modal-body">
              <div className="pc-modal-field">
                <label>Cluster name</label>
                <input
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="e.g. Production Web Cluster"
                  required
                  autoFocus
                />
              </div>
              <div className="pc-modal-field">
                <label>Region</label>
                <select
                  value={createRegion}
                  onChange={(e) => setCreateRegion(e.target.value as Cluster["region"])}
                >
                  {REGION_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pc-modal-actions">
                <button
                  type="button"
                  className="pc-button"
                  onClick={() => setCreating(false)}
                  disabled={creating}
                >
                  Cancel
                </button>
                <button type="submit" className="pc-button pc-button-primary" disabled={creating}>
                  {creating ? <FiLoader className="pc-auth-spinner" /> : null} Create Cluster
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="pc-clusters-grid">
        {clusters.length === 0 ? (
          <div className="pc-cluster-empty">
            <FiServer size={40} style={{ opacity: 0.3 }} />
            <h3 style={{ marginTop: 10, color: "var(--pc-subtle)" }}>No clusters yet</h3>
            <p style={{ color: "var(--pc-subtle)", fontSize: 12 }}>
              Create your first cluster to group servers, domains, scanners and relays.
            </p>
          </div>
        ) : (
          clusters.map((cluster) => (
            <article
              key={cluster.id}
              className="pc-cluster-card"
              onClick={() => {
                setSelected(cluster);
                setView("detail");
              }}
              style={{ cursor: "pointer" }}
            >
              <div className="pc-cluster-head">
                <span className="pc-cluster-name">{cluster.name}</span>
                <span className="pc-cluster-region">
                  {clusterLabels.region(cluster.region)}
                </span>
              </div>
              <div className="pc-cluster-meta">
                <span>
                  <FiActivity size={12} /> {clusterLabels.status(cluster.status)}
                </span>
                <span>
                  <FiActivity size={12} /> {cluster.resourceCount} resources
                </span>
                <span>
                  <FiClock size={12} />
                  {clusterLabels.formatMoneyUSD(Math.round(cluster.monthlyCostUSD * 100))}/mo
                </span>
              </div>
              <div className="pc-cluster-actions">
                <button
                  className="pc-btn-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelected(cluster);
                    setView("detail");
                  }}
                >
                  <FiEye size={14} /> View
                </button>
                <button
                  className="pc-btn-sm danger"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteCluster(cluster.id);
                  }}
                >
                  <FiTrash2 size={14} /> Delete
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );

  // ---------------- Detail view ----------------
  const renderDetail = () => {
    if (!selected) return renderList();
    return (
      <section className="pc-page">
        <div className="pc-section-head">
          <div>
            <button
              className="pc-button"
              onClick={() => { setSelected(null); setView("list"); }}
              style={{ padding: "0 10px", gap: 6 }}
            >
              <FiArrowLeft size={16} /> Back to clusters
            </button>
            <div style={{ marginLeft: 10 }}>
              <h3>{selected.name}</h3>
              <p style={{ margin: "2px 0 0" }}>
                {clusterLabels.region(selected.region)} ·
                {formatDate(selected.createdAt)} created
              </p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="pc-button pc-button-primary"
              onClick={handleAddResource}
              disabled={selected.status === "pending"}
            >
              <FiPlus /> Add Resource
            </button>
            <button
              className="pc-btn-sm danger"
              onClick={() => handleDeleteCluster(selected.id)}
            >
              <FiTrash2 size={16} /> Delete
            </button>
          </div>
        </div>

        {selected.status === "pending" && (
          <div style={{ padding: 16, background: "rgba(148, 163, 184, 0.08)", border: "1px solid var(--pc-border)", borderRadius: "var(--pc-radius-md)", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#94a3b8", fontSize: 12 }}>
              <FiLoader className="pc-auth-spinner" style={{ animation: "pc-spin 1s linear infinite" }} />
              Provisioning cluster… it will become healthy shortly.
            </div>
          </div>
        )}

        <div className="pc-health-grid">
          <article className="pc-health-card">
            <span className="pc-health-label">CPU</span>
            <span className="pc-health-value">{health?.cpu ?? 0}%</span>
            <div className="pc-health-bar">
              <div
                className={`pc-health-bar-fill ${health?.status ?? "healthy"}`}
                style={{ width: `${health?.cpu ?? 0}%` }}
              />
            </div>
            <span className="pc-health-sub">Last checked {formatTime(health?.lastChecked ?? new Date().toISOString())}</span>
          </article>
          <article className="pc-health-card">
            <span className="pc-health-label">Memory</span>
            <span className="pc-health-value">{health?.memory ?? 0}%</span>
            <div className="pc-health-bar">
              <div
                className={`pc-health-bar-fill ${health?.status ?? "healthy"}`}
                style={{ width: `${health?.memory ?? 0}%` }}
              />
            </div>
            <span className="pc-health-sub">Uptime {health?.uptime ?? 0}%</span>
          </article>
          <article className="pc-health-card">
            <span className="pc-health-label">Latency</span>
            <span className="pc-health-value">{health?.latencyMs ?? 0} ms</span>
            <div className="pc-health-bar">
              <div
                className={`pc-health-bar-fill ${health?.status ?? "healthy"}`}
                style={{ width: `${Math.min((health?.latencyMs ?? 0) * 3, 100)}%` }}
              />
            </div>
            <span className="pc-health-sub" style={{ color: healthStatusColor(health?.status ?? "healthy") }}>
              {clusterLabels.status(health?.status ?? "healthy")}
            </span>
          </article>
          <article className="pc-health-card">
            <span className="pc-health-label">Monthly Cost</span>
            <span className="pc-health-value">
              {clusterLabels.formatMoneyUSD(Math.round(selected.monthlyCostUSD * 100))}
            </span>
            <div className="pc-health-bar">
              <div className="pc-health-bar-fill healthy" style={{ width: "60%" }} />
            </div>
            <span className="pc-health-sub">{resources.length} resources</span>
          </article>
        </div>

        <div className="pc-cluster-detail">
          <section className="pc-panel">
            <div className="pc-panel-head">
              <div>
                <h3>Resources</h3>
                <p>Servers, domains, SSL, scanners and relays in this cluster</p>
              </div>
            </div>
            <div className="pc-resources-table-wrap">
              <table className="pc-resources-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Name</th>
                    <th>Provider</th>
                    <th>Region</th>
                    <th className="num">Cost/mo</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {resources.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: "center", color: "var(--pc-subtle)", padding: 20 }}>
                        No resources yet. Add a server, domain or scanner to get started.
                      </td>
                    </tr>
                  ) : (
                    resources.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <span className="pc-resource-type-badge">
                            {clusterLabels.type(r.type)}
                          </span>
                        </td>
                        <td>{r.name}</td>
                        <td style={{ color: "var(--pc-subtle)", fontSize: 11 }}>{r.provider}</td>
                        <td style={{ color: "var(--pc-subtle)", fontSize: 11 }}>{clusterLabels.region(r.region)}</td>
                        <td className="num pc-resource-cost">
                          {r.monthlyCostUSD === 0 ? "Free" : clusterLabels.formatMoneyUSD(Math.round(r.monthlyCostUSD * 100))}
                        </td>
                        <td>
                          <span className="pc-resource-status">{r.status}</span>
                        </td>
                        <td>
                          <button
                            className="pc-btn-sm danger"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteResource(r.id);
                            }}
                          >
                            <FiTrash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="pc-logs-panel">
            <div className="pc-logs-head">
              <h4>Live Logs</h4>
              <span style={{ fontSize: 10, color: "var(--pc-subtle)" }}>Simulated stream</span>
            </div>
            <div className="pc-logs-body">
              {logs.length === 0 ? (
                <div style={{ color: "var(--pc-subtle)", fontSize: 11 }}>No logs yet</div>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="pc-log-entry">
                    <span className="pc-log-time">{formatTime(log.timestamp)}</span>
                    <span className={`pc-log-level ${log.level}`}>{log.level}</span>
                    <span className="pc-log-source">{log.source}</span>
                    <span className="pc-log-message">{log.message}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </section>
    );
  };

  return view === "detail" ? renderDetail() : renderList();
}