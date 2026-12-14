// ------------------------------------------------------------------
// mock/clusters.ts — Mock cluster data service (frontend prototype only)
// ------------------------------------------------------------------
// All data and operations here are simulated. Replace this service with a
// real API client later without touching the UI components.

export type ClusterRegion =
  | "lagos"
  | "nairobi"
  | "accra"
  | "london"
  | "new-york"
  | "sao-paulo"
  | "singapore";

export type ClusterStatus = "healthy" | "degraded" | "critical" | "pending";

export type ResourceType =
  | "server"
  | "domain"
  | "ssl"
  | "scanner"
  | "relay"
  | "database";

export type ResourceStatus = "active" | "pending" | "suspended" | "error";

export type LogLevel = "info" | "warn" | "error" | "success";

export interface Cluster {
  id: string;
  name: string;
  region: ClusterRegion;
  status: ClusterStatus;
  ownerId: string;
  resourceCount: number;
  monthlyCostUSD: number;
  createdAt: string;
  updatedAt: string;
  tags: string[];
}

export interface ClusterResource {
  id: string;
  clusterId: string;
  type: ResourceType;
  name: string;
  provider: string;
  status: ResourceStatus;
  region: ClusterRegion;
  monthlyCostUSD: number;
  createdAt: string;
}

export interface ClusterHealth {
  clusterId: string;
  cpu: number;
  memory: number;
  uptime: number;
  latencyMs: number;
  status: ClusterStatus;
  lastChecked: string;
}

export interface ClusterLog {
  id: string;
  clusterId: string;
  level: LogLevel;
  message: string;
  source: string;
  timestamp: string;
}

export interface CreateClusterInput {
  name: string;
  region: ClusterRegion;
  tags?: string[];
}

const seedClusters: Cluster[] = [
  {
    id: "cl-101",
    name: "Production Web Cluster",
    region: "lagos",
    status: "healthy",
    ownerId: "usr-1",
    resourceCount: 4,
    monthlyCostUSD: 142.5,
    createdAt: "2026-01-15T08:30:00Z",
    updatedAt: "2026-05-10T14:20:00Z",
    tags: ["production", "web"],
  },
  {
    id: "cl-102",
    name: "Staging API Cluster",
    region: "nairobi",
    status: "degraded",
    ownerId: "usr-1",
    resourceCount: 3,
    monthlyCostUSD: 68.0,
    createdAt: "2026-02-20T11:05:00Z",
    updatedAt: "2026-05-12T09:15:00Z",
    tags: ["staging", "api"],
  },
  {
    id: "cl-103",
    name: "Accra Dev Cluster",
    region: "accra",
    status: "healthy",
    ownerId: "usr-1",
    resourceCount: 2,
    monthlyCostUSD: 34.0,
    createdAt: "2026-03-05T16:40:00Z",
    updatedAt: "2026-05-13T10:00:00Z",
    tags: ["development"],
  },
];

const seedResources: ClusterResource[] = [
  {
    id: "r-1",
    clusterId: "cl-101",
    type: "server",
    name: "web-01.lagos",
    provider: "AWS",
    status: "active",
    region: "lagos",
    monthlyCostUSD: 58.0,
    createdAt: "2026-01-16T09:00:00Z",
  },
  {
    id: "r-2",
    clusterId: "cl-101",
    type: "domain",
    name: "myapp.com",
    provider: "Cloudflare",
    status: "active",
    region: "lagos",
    monthlyCostUSD: 12.0,
    createdAt: "2026-01-16T09:10:00Z",
  },
  {
    id: "r-3",
    clusterId: "cl-101",
    type: "ssl",
    name: "myapp.com TLS",
    provider: "Cloudflare",
    status: "active",
    region: "lagos",
    monthlyCostUSD: 0,
    createdAt: "2026-01-16T09:15:00Z",
  },
  {
    id: "r-4",
    clusterId: "cl-101",
    type: "scanner",
    name: "clamav-scanner",
    provider: "DigitalOcean",
    status: "active",
    region: "lagos",
    monthlyCostUSD: 72.5,
    createdAt: "2026-01-17T10:00:00Z",
  },
  {
    id: "r-5",
    clusterId: "cl-102",
    type: "server",
    name: "api-01.nairobi",
    provider: "DigitalOcean",
    status: "active",
    region: "nairobi",
    monthlyCostUSD: 42.0,
    createdAt: "2026-02-21T10:30:00Z",
  },
  {
    id: "r-6",
    clusterId: "cl-102",
    type: "domain",
    name: "api.myapp.com",
    provider: "Cloudflare",
    status: "active",
    region: "nairobi",
    monthlyCostUSD: 12.0,
    createdAt: "2026-02-21T10:40:00Z",
  },
  {
    id: "r-7",
    clusterId: "cl-102",
    type: "database",
    name: "api-db",
    provider: "AWS",
    status: "suspended",
    region: "nairobi",
    monthlyCostUSD: 14.0,
    createdAt: "2026-02-22T08:00:00Z",
  },
  {
    id: "r-8",
    clusterId: "cl-103",
    type: "server",
    name: "dev-01.accra",
    provider: "Linode",
    status: "active",
    region: "accra",
    monthlyCostUSD: 24.0,
    createdAt: "2026-03-06T07:20:00Z",
  },
  {
    id: "r-9",
    clusterId: "cl-103",
    type: "relay",
    name: "smtp-relay",
    provider: "Mailgun",
    status: "active",
    region: "accra",
    monthlyCostUSD: 10.0,
    createdAt: "2026-03-06T07:30:00Z",
  },
];

const logTemplates: Array<{
  level: LogLevel;
  message: string;
  source: string;
}> = [
  {
    level: "info",
    message: "Cluster health check completed successfully",
    source: "health-monitor",
  },
  {
    level: "info",
    message: "Resource scaled: web-01.lagos CPU 45% → 52%",
    source: "autoscaler",
  },
  {
    level: "warn",
    message: "Memory usage above 80% on api-01.nairobi",
    source: "health-monitor",
  },
  {
    level: "error",
    message: "Database connection pool exhausted on api-db",
    source: "api-db",
  },
  {
    level: "success",
    message: "SSL certificate renewed for myapp.com",
    source: "cert-manager",
  },
  {
    level: "info",
    message: "New deployment rolled out to production web cluster",
    source: "ci-cd",
  },
  {
    level: "warn",
    message: "Latency spike detected: 320ms average",
    source: "health-monitor",
  },
];

const STORAGE_KEY = "PKLUSTERs-mock-clusters";
const RESOURCE_STORAGE_KEY = "PKLUSTERs-mock-cluster-resources";
const LOG_STORAGE_KEY = "PKLUSTERs-mock-cluster-logs";

function loadFromStorage<T>(key: string, fallback: T[]): T[] {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, data: T[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // storage disabled or quota exceeded — ignore silently
  }
}

let clustersCache = loadFromStorage<Cluster>(STORAGE_KEY, seedClusters);
let resourcesCache = loadFromStorage<ClusterResource>(
  RESOURCE_STORAGE_KEY,
  seedResources,
);

function persist() {
  saveToStorage(STORAGE_KEY, clustersCache);
  saveToStorage(RESOURCE_STORAGE_KEY, resourcesCache);
}


export const clusterService = {
  getClusters: (): Cluster[] =>
    [...clustersCache].sort((a, b) => {
      const rank: Record<ClusterStatus, number> = {
        critical: 0,
        degraded: 1,
        pending: 2,
        healthy: 3,
      };
      return (
        (rank[b.status] ?? 0) - (rank[a.status] ?? 0) ||
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    }),

  getCluster: (id: string): Cluster | undefined =>
    clustersCache.find((c) => c.id === id),

  createCluster: (input: CreateClusterInput): Cluster => {
    const now = new Date().toISOString();
    const cluster: Cluster = {
      id: `cl-${Math.floor(100 + Math.random() * 900)}`,
      name: input.name.trim(),
      region: input.region,
      status: "pending",
      ownerId: "usr-1",
      resourceCount: 0,
      monthlyCostUSD: 0,
      createdAt: now,
      updatedAt: now,
      tags: input.tags ?? [],
    };
    clustersCache.push(cluster);
    persist();
    setTimeout(() => {
      const idx = clustersCache.findIndex((c) => c.id === cluster.id);
      if (idx !== -1) {
        clustersCache[idx].status = "healthy";
        clustersCache[idx].updatedAt = new Date().toISOString();
        persist();
      }
    }, 2500);
    return cluster;
  },

  updateCluster: (
    id: string,
    patch: Partial<Cluster>,
  ): Cluster | undefined => {
    const idx = clustersCache.findIndex((c) => c.id === id);
    if (idx === -1) return undefined;
    clustersCache[idx] = {
      ...clustersCache[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    persist();
    return clustersCache[idx];
  },

  deleteCluster: (id: string): boolean => {
    const idx = clustersCache.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    clustersCache.splice(idx, 1);
    resourcesCache = resourcesCache.filter((r) => r.clusterId !== id);
    persist();
    return true;
  },

  getClusterResources: (clusterId: string): ClusterResource[] =>
    resourcesCache
      .filter((r) => r.clusterId === clusterId)
      .sort((a, b) => {
        const tRank: Record<ResourceType, number> = {
          server: 0,
          database: 1,
          domain: 2,
          ssl: 3,
          scanner: 4,
          relay: 5,
        };
        return (tRank[a.type] ?? 99) - (tRank[b.type] ?? 99);
      }),

  createClusterResource: (
    clusterId: string,
    input: Omit<ClusterResource, "id" | "clusterId" | "createdAt">,
  ): ClusterResource => {
    const now = new Date().toISOString();
    const resource: ClusterResource = {
      id: `r-${Math.floor(1000 + Math.random() * 9000)}`,
      clusterId,
      ...input,
      createdAt: now,
    };
    resourcesCache.push(resource);
    const cluster = clustersCache.find((c) => c.id === clusterId);
    if (cluster) {
      cluster.resourceCount += 1;
      cluster.monthlyCostUSD += input.monthlyCostUSD;
      cluster.updatedAt = now;
    }
    persist();
    return resource;
  },

  deleteClusterResource: (resourceId: string): boolean => {
    const idx = resourcesCache.findIndex((r) => r.id === resourceId);
    if (idx === -1) return false;
    const resource = resourcesCache[idx];
    const cluster = clustersCache.find((c) => c.id === resource.clusterId);
    if (cluster) {
      cluster.resourceCount = Math.max(0, cluster.resourceCount - 1);
      cluster.monthlyCostUSD = Math.max(
        0,
        cluster.monthlyCostUSD - resource.monthlyCostUSD,
      );
      cluster.updatedAt = new Date().toISOString();
    }
    resourcesCache.splice(idx, 1);
    persist();
    return true;
  },

  getClusterHealth: (clusterId: string): ClusterHealth => {
    const cpu = 30 + Math.floor(Math.random() * 40);
    const memory = 40 + Math.floor(Math.random() * 45);
    const uptime = 97 + Math.random() * 3;
    const latencyMs = 12 + Math.floor(Math.random() * 40);
    let status: ClusterStatus = "healthy";
    if (cpu > 85 || memory > 90) status = "critical";
    else if (cpu > 70 || memory > 80) status = "degraded";
    return {
      clusterId,
      cpu,
      memory,
      uptime: Number(uptime.toFixed(1)),
      latencyMs,
      status,
      lastChecked: new Date().toISOString(),
    };
  },

  getClusterLogs: (clusterId: string, limit = 50): ClusterLog[] => {
    const stored = loadFromStorage<ClusterLog>(LOG_STORAGE_KEY, []);
    const clusterLogs = stored.filter((l) => l.clusterId === clusterId);
    if (Math.random() < 0.3) {
      const template =
        logTemplates[Math.floor(Math.random() * logTemplates.length)];
      const newLog: ClusterLog = {
        id: `log-${Date.now()}`,
        clusterId,
        level: template.level,
        message: template.message,
        source: template.source,
        timestamp: new Date().toISOString(),
      };
      const updated = [newLog, ...clusterLogs].slice(0, limit);
      saveToStorage(LOG_STORAGE_KEY, updated);
      return updated;
    }
    return clusterLogs.slice(0, limit);
  },
};


export const clusterLabels = {
  region: (region: ClusterRegion): string => {
    const labels: Record<ClusterRegion, string> = {
      lagos: "Lagos, Nigeria",
      nairobi: "Nairobi, Kenya",
      accra: "Accra, Ghana",
      london: "London, UK",
      "new-york": "New York, US",
      "sao-paulo": "São Paulo, Brazil",
      singapore: "Singapore",
    };
    return labels[region] ?? region;
  },
  status: (status: ClusterStatus): string => {
    const labels: Record<ClusterStatus, string> = {
      healthy: "Healthy",
      degraded: "Degraded",
      critical: "Critical",
      pending: "Pending",
    };
    return labels[status] ?? status;
  },
  type: (type: ResourceType): string => {
    const labels: Record<ResourceType, string> = {
      server: "Server",
      domain: "Domain",
      ssl: "SSL Certificate",
      scanner: "Security Scanner",
      relay: "SMTP Relay",
      database: "Database",
    };
    return labels[type] ?? type;
  },
  formatMoneyUSD: (amount: number): string =>
    `$${amount.toLocaleString(undefined, {
      minimumFractionDigits: 2,
    })}`,
};

// (types are exported at their definitions above)

