// Dark Technical icon system — 163 outline icons on a 24×24 grid.
// Each icon is a fragment with one restrained lime accent detail.
import { attrs, compact, escapeXml } from "./utils.js";

export const iconCategories = [
  { id: "navigation", label: "Navigation", description: "Direction, movement and links between views." },
  { id: "actions", label: "Actions", description: "Common interface and editing actions." },
  { id: "files", label: "Files", description: "Documents, folders, archives and records." },
  { id: "data", label: "Data", description: "Databases, tables, queues and quantitative charts." },
  { id: "infrastructure", label: "Infrastructure", description: "Compute, servers, containers and clusters." },
  { id: "networking", label: "Networking", description: "Routers, switches, gateways, APIs and delivery networks." },
  { id: "connectivity", label: "Security & connectivity", description: "Cloud, identity, protection and observability." },
  { id: "development", label: "Development", description: "Code, version control and delivery." },
  { id: "ai", label: "AI & models", description: "Models, agents, prompts, vectors and signals." },
  { id: "people", label: "People & organization", description: "People, teams, roles and org structures." },
  { id: "flow", label: "Flow", description: "Processes, decisions, branches and milestones." },
  { id: "status", label: "Status", description: "States, alerts, time and targets." },
  { id: "devices", label: "Devices", description: "Browsers, mobile devices, desktops and sensors." },
];

const defineIcon = (category, label, keywords, body) => ({ category, label, keywords, body });

export const iconRegistry = {
  // ---------------------------------------------------------------- navigation
  "arrow-right": defineIcon("navigation", "Arrow right", ["next", "forward", "east"], `
    <path d="M4 12h16"/><path class="a" d="m14 6 6 6-6 6"/>`),
  "arrow-up-right": defineIcon("navigation", "Arrow up right", ["diagonal", "open", "external"], `
    <path d="M5 19 19 5"/><path class="a" d="M9 5h10v10"/>`),
  "arrow-down": defineIcon("navigation", "Arrow down", ["south", "next", "descend"], `
    <path d="M12 4v16"/><path class="a" d="m6 14 6 6 6-6"/>`),
  "chevron-right": defineIcon("navigation", "Chevron right", ["next", "expand"], `
    <path class="a" d="m9 5 7 7-7 7"/>`),
  "corner-down-right": defineIcon("navigation", "Corner down right", ["return", "branch"], `
    <path d="M5 4v9a3 3 0 0 0 3 3h12"/><path class="a" d="m16 12 4 4-4 4"/>`),
  "external-link": defineIcon("navigation", "External link", ["open", "new", "outbound"], `
    <path d="M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6"/>
    <path class="a" d="M14 3h7v7"/><path class="a" d="M21 3 11 13"/>`),
  "expand": defineIcon("navigation", "Expand", ["fullscreen", "maximize"], `
    <path d="M9 4H4v5M15 4h5v5M20 15v5h-5"/><path class="a" d="M4 15v5h5"/>`),
  "refresh": defineIcon("navigation", "Refresh", ["reload", "sync", "retry"], `
    <path d="M20 11a8 8 0 1 1-2.3-6.2"/><path class="a" d="M20 3v6h-6"/>`),

  // ------------------------------------------------------------------- actions
  "plus": defineIcon("actions", "Plus", ["add", "create", "new"], `
    <path d="M5 12h14"/><path class="a" d="M12 5v14"/>`),
  "minus": defineIcon("actions", "Minus", ["remove", "subtract", "collapse"], `
    <path d="M5 12h14"/>`),
  "check": defineIcon("actions", "Check", ["done", "success", "approve"], `
    <path class="a" d="m4 12.5 5 5L20 6.5"/>`),
  "x": defineIcon("actions", "Close", ["cancel", "dismiss", "error"], `
    <path class="a" d="M6 6l12 12M18 6 6 18"/>`),
  "search": defineIcon("actions", "Search", ["find", "lookup", "query"], `
    <circle cx="10.5" cy="10.5" r="7.5"/><path class="a" d="m16 16 4.5 4.5"/>`),
  "filter": defineIcon("actions", "Filter", ["funnel", "segment", "refine"], `
    <path d="M3.5 5h17l-6.75 8v6l-3.5-1.75V13L3.5 5Z"/><path class="a" d="M8 9h8"/>`),
  "settings": defineIcon("actions", "Settings", ["gear", "configuration", "preferences"], `
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>
    <circle class="a" cx="12" cy="12" r="3"/>`),
  "sliders": defineIcon("actions", "Sliders", ["controls", "tune", "adjust"], `
    <path d="M4 7h16M4 12h16M4 17h16"/>
    <circle class="af" cx="9" cy="7" r="2.2"/><circle class="a" cx="15" cy="12" r="2.2"/><circle class="af" cx="7" cy="17" r="2.2"/>`),
  "copy": defineIcon("actions", "Copy", ["duplicate", "clone"], `
    <path d="M9 9V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-4"/>
    <rect x="3" y="9" width="12" height="12" rx="2"/><path class="a" d="M3 13h12"/>`),
  "trash": defineIcon("actions", "Trash", ["delete", "remove", "discard"], `
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/><path class="a" d="M10 11v5M14 11v5"/>`),
  "download": defineIcon("actions", "Download", ["save", "import", "export"], `
    <path d="M12 4v11"/><path class="a" d="m7 10 5 5 5-5"/><path d="M4 20h16"/>`),
  "upload": defineIcon("actions", "Upload", ["publish", "export", "share"], `
    <path d="M12 20V9"/><path class="a" d="m7 14 5-5 5 5"/><path d="M4 4h16"/>`),

  // --------------------------------------------------------------------- files
  "file": defineIcon("files", "File", ["document", "page"], `
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/>
    <path class="a" d="M14 3v5h5"/>`),
  "files": defineIcon("files", "Files", ["documents", "pages", "stack"], `
    <path d="M8 3h7l4 4v8"/><path d="M5 7h7l4 4v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/>
    <path class="a" d="M12 7v4h4"/>`),
  "file-text": defineIcon("files", "Text file", ["document", "content", "report"], `
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/>
    <path d="M14 3v5h5"/><path class="a" d="M8 13h8M8 17h5"/>`),
  "file-check": defineIcon("files", "Validated file", ["document", "approved", "success"], `
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/>
    <path d="M14 3v5h5"/><path class="a" d="m8 14 2.5 2.5L16 11"/>`),
  "file-x": defineIcon("files", "Rejected file", ["document", "invalid", "error"], `
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/>
    <path d="M14 3v5h5"/><path class="a" d="m9 13 5 5M14 13l-5 5"/>`),
  "folder": defineIcon("files", "Folder", ["directory", "group"], `
    <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>
    <path class="a" d="M3 9h6"/>`),
  "folder-open": defineIcon("files", "Open folder", ["directory", "expanded"], `
    <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v1"/>
    <path d="M3 9h18l-2 9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z"/><path class="a" d="M3 9h18"/>`),
  "clipboard": defineIcon("files", "Clipboard", ["tasks", "checklist", "plan"], `
    <rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/>
    <path class="a" d="m8 13 2.5 2.5L16 10"/>`),
  "book": defineIcon("files", "Book", ["reference", "documentation", "guide"], `
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v18H6.5A2.5 2.5 0 0 0 4 23"/>
    <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v18h4.5A2.5 2.5 0 0 1 20 23"/><path class="a" d="M12 3v18"/>`),
  "image": defineIcon("files", "Image", ["picture", "photo", "logo", "upload"], `
    <rect x="3" y="4" width="18" height="16" rx="2"/>
    <path d="m3 17 5-5 4 4 3-3 6 6"/><circle class="a" cx="16" cy="9" r="1.6"/>`),
  "archive": defineIcon("files", "Archive", ["box", "storage", "backup"], `
    <rect x="3" y="4" width="18" height="4" rx="1"/>
    <path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path class="a" d="M10 12h4"/>`),

  // ---------------------------------------------------------------------- data
  "database": defineIcon("data", "Database", ["storage", "records", "sql"], `
    <ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/>
    <path class="a" d="M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>`),
  "database-replica": defineIcon("data", "Replicated database", ["replica", "read replica", "sync", "failover"], `
    <ellipse cx="9" cy="5" rx="5" ry="2"/><path d="M4 5v7c0 1.1 2.2 2 5 2 .9 0 1.8-.1 2.5-.3"/>
    <path d="M4 8.5c0 1.1 2.2 2 5 2 .9 0 1.8-.1 2.5-.3"/>
    <ellipse class="a" cx="16" cy="12" rx="5" ry="2"/><path class="a" d="M11 12v6c0 1.1 2.2 2 5 2s5-.9 5-2v-6"/>
    <path class="a" d="M11 15c0 1.1 2.2 2 5 2s5-.9 5-2"/>`),
  "bucket": defineIcon("data", "Bucket", ["object storage", "s3", "files", "cloud storage"], `
    <path d="M4 7h16l-1.5 13H5.5L4 7Z"/><path d="M7 7a5 5 0 0 1 10 0"/>
    <path class="a" d="M9 11h6M9 15h4"/>`),
  "cache": defineIcon("data", "Cache", ["memory cache", "redis", "temporary", "fast"], `
    <rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/>
    <path d="M7 7.5h5M7 16.5h5"/>
    <path class="a" d="M17 5 14 11h3l-1 4 4-6h-3l1-4Z"/>`),
  "queue": defineIcon("data", "Message queue", ["messages", "events", "stream", "broker"], `
    <rect x="3" y="5" width="7" height="5" rx="1"/><rect x="3" y="14" width="7" height="5" rx="1"/>
    <path d="M10 7.5h5M10 16.5h5"/>
    <path class="a" d="m15 4 4 3.5-4 3.5M15 13l4 3.5-4 3.5"/>`),
  "table": defineIcon("data", "Table", ["grid", "dataset", "rows"], `
    <rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/><path class="a" d="M9 5v14"/>`),
  "chart-bar": defineIcon("data", "Bar chart", ["bars", "compare", "category"], `
    <path d="M4 4v16h16"/><path d="M8 20v-5M12 20v-9"/><path class="a" d="M16 20V8"/>`),
  "chart-line": defineIcon("data", "Line chart", ["trend", "series", "time"], `
    <path d="M4 4v16h16"/><path class="a" d="m5 16 4-5 3 3 6-8"/><circle class="af" cx="18" cy="6" r="1.5"/>`),
  "chart-pie": defineIcon("data", "Pie chart", ["share", "proportion", "distribution"], `
    <circle cx="12" cy="12" r="9"/><path class="a" d="M12 3v9h9"/>`),
  "chart-scatter": defineIcon("data", "Scatter plot", ["correlation", "points", "outliers"], `
    <path d="M4 4v16h16"/><circle cx="8" cy="15" r="1.3"/><circle cx="12" cy="11" r="1.3"/>
    <circle cx="16" cy="13" r="1.3"/><circle class="af" cx="10" cy="7" r="1.3"/><circle class="af" cx="17" cy="6" r="1.3"/>`),
  "histogram": defineIcon("data", "Histogram", ["distribution", "frequency", "bins"], `
    <path d="M4 4v16h16"/><path d="M7 20v-3M10 20v-6M13 20v-9M16 20v-4"/><path class="a" d="M19 20v-2"/>`),
  "sigma": defineIcon("data", "Sigma", ["statistics", "sum", "variance"], `
    <path d="M18 5H6l6.5 7L6 19h12"/>`),
  "gauge": defineIcon("data", "Gauge", ["performance", "speed", "threshold"], `
    <path d="M4 17a8 8 0 1 1 16 0"/><path class="a" d="m12 17 4.5-5.5"/><circle class="af" cx="12" cy="17" r="1.6"/>`),
  "layers": defineIcon("data", "Layers", ["stack", "levels", "groups"], `
    <path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path class="a" d="m3 16 9 5 9-5"/>`),
  "activity": defineIcon("data", "Activity", ["pulse", "health", "signal"], `
    <path d="M3 12h4l2-5 4 10 2-5h6"/>`),
  "trend-up": defineIcon("data", "Trend up", ["growth", "increase", "positive"], `
    <path d="M4 18h16"/><path d="m5 15 4-4 3 3 7-7"/><path class="a" d="M15 7h4v4"/>`),
  "trend-down": defineIcon("data", "Trend down", ["decline", "decrease", "negative"], `
    <path d="M4 6h16"/><path d="m5 9 4 4 3-3 7 7"/><path class="a" d="M15 17h4v-4"/>`),

  // ------------------------------------------------------------ infrastructure
  "cpu": defineIcon("infrastructure", "CPU", ["processor", "compute", "chip"], `
    <rect x="7" y="7" width="10" height="10" rx="1.5"/>
    <rect class="a" x="10" y="10" width="4" height="4" rx=".5"/>
    <path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>`),
  "gpu": defineIcon("infrastructure", "GPU", ["graphics", "accelerator", "fan"], `
    <rect x="3" y="7" width="18" height="10" rx="2"/><circle class="a" cx="13" cy="12" r="3"/>
    <path d="M3 10h3M3 14h3"/>`),
  "memory": defineIcon("infrastructure", "Memory", ["ram", "ddr", "modules"], `
    <rect x="4" y="7" width="16" height="10" rx="1"/><path d="M8 7v10M12 7v10M16 7v10M8 17v3M12 17v3M16 17v3"/>
    <path class="a" d="M4 7h16"/>`),
  "server": defineIcon("infrastructure", "Server", ["host", "runtime", "rack"], `
    <rect x="4" y="4" width="16" height="6" rx="1.5"/><rect x="4" y="14" width="16" height="6" rx="1.5"/>
    <circle class="af" cx="8" cy="7" r="1"/><circle class="af" cx="8" cy="17" r="1"/>`),
  "server-rack": defineIcon("infrastructure", "Server rack", ["cabinet", "rack", "host", "led"], `
    <rect x="5" y="2" width="14" height="20" rx="2"/>
    <path d="M8 7h8M8 12h8M8 17h8"/>
    <circle class="af" cx="16.5" cy="4.5" r="1"/>
    <circle cx="16.5" cy="9.5" r="1"/>
    <circle cx="16.5" cy="14.5" r="1"/>
    <circle cx="16.5" cy="19.5" r="1"/>`),
  "server-tower": defineIcon("infrastructure", "Server tower", ["tower", "host", "workstation"], `
    <rect x="7" y="2" width="10" height="20" rx="2"/>
    <path d="M10 4h4M10 6h4M10 9h4M10 12h4"/>
    <circle class="af" cx="12" cy="18" r="1.4"/>`),
  "container": defineIcon("infrastructure", "Container", ["docker", "box", "virtual", "service"], `
    <path d="M12 3 21 7.5v9L12 21 3 16.5v-9L12 3Z" stroke-dasharray="2 2"/>
    <path d="M3 7.5 12 12l9-4.5M12 12v9" stroke-dasharray="2 2"/>
    <path class="a" d="M12 8.5 17 11v4l-5 2.5L7 15v-4l5-2.5Z"/>
    <path class="a" d="M7 11l5 2.5 5-2.5M12 13.5v4"/>`),
  "cluster": defineIcon("infrastructure", "Cluster", ["servers", "high availability", "nodes"], `
    <rect x="3" y="5" width="6" height="15" rx="1.5"/>
    <rect x="9" y="3" width="6" height="17" rx="1.5"/>
    <rect x="15" y="5" width="6" height="15" rx="1.5"/>
    <path d="M4.5 9h3M4.5 12h3M10.5 7h3M10.5 10h3M16.5 9h3M16.5 12h3"/>
    <circle class="af" cx="12" cy="17" r="1"/>`),
  "hard-drive": defineIcon("infrastructure", "Hard drive", ["disk", "storage", "local"], `
    <path d="M4 13h16v6H4z"/><path d="M6 13 8 5h8l2 8"/><circle class="af" cx="17" cy="16" r="1"/><path class="a" d="M7 16h5"/>`),
  "network": defineIcon("infrastructure", "Network", ["nodes", "topology", "mesh"], `
    <circle cx="12" cy="12" r="2"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/>
    <circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/>
    <path d="M6.4 6.4 10.6 10.6M17.6 6.4 13.4 10.6M6.4 17.6 10.6 13.4M17.6 17.6 13.4 13.4"/>
    <circle class="af" cx="12" cy="12" r="1"/>`),
  "cloud": defineIcon("infrastructure", "Cloud", ["hosted", "internet", "service"], `
    <path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9H7Z"/><path class="a" d="M9 18h9"/>`),

  // --------------------------------------------------------------- networking
  "load-balancer": defineIcon("networking", "Load balancer", ["traffic", "split", "proxy"], `
    <circle cx="4" cy="12" r="2"/><path d="M6 12h6M12 6v12"/>
    <path d="M12 6h6M12 12h6M12 18h6"/>
    <path class="a" d="m18 4 3 2-3 2M18 10l3 2-3 2M18 16l3 2-3 2"/>`),
  "router": defineIcon("networking", "Router", ["routing", "gateway", "network"], `
    <ellipse cx="12" cy="12" rx="6.5" ry="3.2"/>
    <path class="a" d="M12 6V2M10 4l2-2 2 2M12 18v4M10 20l2 2 2-2M6 12H2M4 10l-2 2 2 2M18 12h4M20 10l2 2-2 2"/>`),
  "switch": defineIcon("networking", "Switch", ["conmutador", "ports", "lan"], `
    <rect x="3" y="7" width="18" height="10" rx="2"/>
    <path d="M7 10h10M7 14h10"/>
    <path class="a" d="M9 8 7 10l2 2M15 12l2 2-2 2"/>`),
  "api": defineIcon("networking", "API", ["microservice", "hexagon", "interface"], `
    <path d="M12 3 20 7.5v9L12 21 4 16.5v-9L12 3Z"/>
    <path class="a" d="m9 8-3 4 3 4M15 8l3 4-3 4M13 7l-2 10"/>`),
  "gateway": defineIcon("networking", "Gateway", ["door", "entry", "proxy"], `
    <path d="M4 21V11a8 8 0 0 1 16 0v10"/><path d="M2 21h20"/>
    <path class="a" d="M7 14h10M14 11l3 3-3 3"/>`),
  "cdn": defineIcon("networking", "CDN", ["edge", "globe", "distribution"], `
    <circle cx="12" cy="12" r="6"/>
    <path d="M6 9h12M6 15h12M12 6a10 10 0 0 0 0 12 10 10 0 0 0 0-12Z"/>
    <circle cx="3" cy="3" r="1.5"/><circle cx="21" cy="3" r="1.5"/>
    <circle cx="3" cy="21" r="1.5"/><circle cx="21" cy="21" r="1.5"/>
    <path class="a" d="M4.5 4.5 8 8M19.5 4.5 16 8M4.5 19.5 8 16M19.5 19.5 16 16"/>`),

  // ------------------------------------------------------- connectivity/security
  "globe": defineIcon("connectivity", "Globe", ["web", "world", "network"], `
    <circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M3.5 15h17"/>
    <path class="a" d="M12 3a14 14 0 0 0 0 18 14 14 0 0 0 0-18Z"/>`),
  "shield": defineIcon("connectivity", "Shield", ["security", "protection", "trust"], `
    <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"/>
    <path class="a" d="m9 11.5 2 2 4-4"/>`),
  "lock": defineIcon("connectivity", "Lock", ["secure", "private", "access"], `
    <rect x="5" y="10" width="14" height="10" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>
    <path class="a" d="M12 14v2"/>`),
  "key": defineIcon("connectivity", "Key", ["access", "credential", "token"], `
    <circle cx="8" cy="16" r="4"/><path d="m11 13 8-8"/><path class="a" d="M15 5h4v4M17 7l-2 2"/>`),
  "wifi": defineIcon("connectivity", "Wi-Fi", ["wireless", "signal", "connection"], `
    <path d="M4 9a11 11 0 0 1 16 0M7.5 12.5a6 6 0 0 1 9 0"/><circle class="af" cx="12" cy="17" r="1.6"/>`),
  "cloud-upload": defineIcon("connectivity", "Cloud upload", ["deploy", "sync", "publish"], `
    <path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9H7Z"/>
    <path d="M12 20v-6"/><path class="a" d="m9 16 3-3 3 3"/>`),
  "link": defineIcon("connectivity", "Link", ["connect", "relationship", "url"], `
    <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.7 1.7"/>
    <path class="a" d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.7-1.7"/>`),
  "unlink": defineIcon("connectivity", "Unlink", ["disconnect", "broken", "detach"], `
    <path d="M9 15.5 6.5 18a3.5 3.5 0 0 1-5-5L4 10.5"/>
    <path d="M15 8.5 17.5 6a3.5 3.5 0 0 1 5 5L20 13.5"/>
    <path class="a" d="M8.5 8.5 15.5 15.5"/>`),
  "firewall": defineIcon("connectivity", "Firewall", ["wall", "bricks", "flame", "security"], `
    <path d="M4 8h16v12H4z"/><path d="M4 12h16M4 16h16"/>
    <path d="M9 8v4M15 8v4M6 12v4M12 12v4M18 12v4M9 16v4M15 16v4"/>
    <path class="a" d="M12 2c1.2 1.5 2 2.7 2 3.8a2 2 0 0 1-4 0c0-.8.4-1.6 1.2-2.4.1.8.5 1.2.8 1.6.1-1 .1-2 0-3Z"/>`),
  "logs": defineIcon("connectivity", "Logs", ["records", "observability", "pulse"], `
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/>
    <path d="M14 3v5h5"/><path d="M8 10h5M8 12h3"/>
    <path class="a" d="M8 16h2l1.5-3 2 5 1.5-2h2"/>`),
  "monitoring": defineIcon("connectivity", "Monitoring", ["observability", "pulse", "search"], `
    <circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 4.5 4.5"/>
    <path class="a" d="M6 11h2l1.2-2.5 1.8 5 1.2-2.5H14"/>`),

  // -------------------------------------------------------------------- devices
  "monitor": defineIcon("devices", "Monitor", ["display", "screen", "desktop"], `
    <rect x="4" y="4" width="16" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/><path class="a" d="M8 8h4"/>`),
  "laptop": defineIcon("devices", "Laptop", ["computer", "device", "workstation"], `
    <rect x="6" y="5" width="12" height="10" rx="1"/><path d="M3 19h18l-2-4H5l-2 4Z"/><path class="a" d="M8 8h5"/>`),
  "smartphone": defineIcon("devices", "Smartphone", ["mobile", "device", "app"], `
    <rect x="7" y="3" width="10" height="18" rx="2"/><path class="a" d="M10 18h4"/><path d="M10 5h4"/>`),
  "browser": defineIcon("devices", "Browser", ["web", "client", "address bar"], `
    <rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18"/>
    <circle class="af" cx="6" cy="6" r="1"/><circle cx="9" cy="6" r="1"/><circle cx="12" cy="6" r="1"/>
    <rect class="a" x="14" y="5" width="5" height="2" rx="1"/>`),
  "tablet": defineIcon("devices", "Tablet", ["mobile", "device", "screen"], `
    <rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="5.5" r=".6"/>
    <path class="a" d="M8 9h8"/><path d="M10 18h4"/>`),
  "sensor": defineIcon("devices", "Sensor", ["iot", "wireless", "telemetry"], `
    <rect x="8" y="14" width="8" height="6" rx="1.5"/><path d="M12 14v-4"/>
    <circle class="af" cx="12" cy="9" r="1.2"/>
    <path class="a" d="M7 8a5 5 0 0 1 10 0M4.5 6a8.5 8.5 0 0 1 15 0"/>`),

  // ---------------------------------------------------------------- development
  "code": defineIcon("development", "Code", ["source", "development", "brackets"], `
    <path d="m8 7-5 5 5 5"/><path d="m16 7 5 5-5 5"/><path class="a" d="m14 4-4 16"/>`),
  "terminal": defineIcon("development", "Terminal", ["console", "shell", "command"], `
    <rect x="3" y="4" width="18" height="16" rx="2"/><path class="a" d="m7 9 3 3-3 3"/><path d="M13 16h4"/>`),
  "git-branch": defineIcon("development", "Git branch", ["version", "branch", "repository"], `
    <circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle class="a" cx="18" cy="8" r="2"/>
    <path d="M6 7v10"/><path d="M18 10c0 3.5-12 2.5-12 7"/>`),
  "git-merge": defineIcon("development", "Git merge", ["merge", "version", "integrate"], `
    <circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle class="a" cx="18" cy="19" r="2"/>
    <path d="M6 7v10"/><path d="M6 7c0 7 12 4 12 10"/>`),
  "git-commit": defineIcon("development", "Git commit", ["commit", "version", "checkpoint"], `
    <path d="M4 12h5M15 12h5"/><circle class="a" cx="12" cy="12" r="3"/>`),
  "bug": defineIcon("development", "Bug", ["defect", "issue", "error"], `
    <rect x="8" y="9" width="8" height="7" rx="4"/><path d="M9 7 8 4M15 7l1-3M4 12h4M16 12h4M5 18l3-2M19 18l-3-2M5 6l3 3M19 6l-3 3"/>
    <path class="a" d="M9 12h6"/>`),
  "package": defineIcon("development", "Package", ["module", "dependency", "library"], `
    <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5M12 13v8"/><path class="a" d="m7 5.5 9 5"/>`),
  "rocket": defineIcon("development", "Rocket", ["deploy", "launch", "release"], `
    <path d="M12 3c3 2 5 6 5 10l-5 4-5-4c0-4 2-8 5-10Z"/><path d="M7 14l-2 5 5-2M17 14l2 5-5-2"/>
    <circle class="a" cx="12" cy="9" r="1.5"/>`),
  "box": defineIcon("development", "Box", ["container", "artifact", "build"], `
    <path d="M4 8 12 4l8 4v8l-8 4-8-4V8Z"/><path class="a" d="m4 8 8 4 8-4"/><path d="M12 12v8"/>`),

  // ------------------------------------------------------------------------ ai
  "sparkles": defineIcon("ai", "Sparkles", ["ai", "magic", "generate"], `
    <path d="M12 4l1.7 4.3L18 10l-4.3 1.7L12 16l-1.7-4.3L6 10l4.3-1.7L12 4Z"/>
    <path class="a" d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z"/>`),
  "brain": defineIcon("ai", "Brain", ["intelligence", "reasoning", "model"], `
    <path d="M9 4a3 3 0 0 0-5 3 3 3 0 0 0-1 5 3 3 0 0 0 2 5 3 3 0 0 0 4 3V4Z"/>
    <path d="M15 4a3 3 0 0 1 5 3 3 3 0 0 1 1 5 3 3 0 0 1-2 5 3 3 0 0 1-4 3V4Z"/>
    <path d="M9 8h2M13 8h2M9 13h2M13 13h2"/><path class="a" d="M12 4v16"/>`),
  "neural": defineIcon("ai", "Neural network", ["model", "nodes", "inference"], `
    <circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/>
    <circle cx="19" cy="18" r="2"/><path d="M7 6h5M7 18h5M12 10V7M12 14v4M14 10l3-3M14 14l3 3"/>
    <circle class="af" cx="12" cy="12" r="2"/>`),
  "robot": defineIcon("ai", "Robot", ["agent", "automation", "assistant"], `
    <rect x="5" y="8" width="14" height="11" rx="2"/><path d="M12 8V4M9 4h6M3 12v3M21 12v3"/>
    <circle class="af" cx="9" cy="13" r="1.3"/><circle class="af" cx="15" cy="13" r="1.3"/><path d="M9 16h6"/>`),
  "prompt": defineIcon("ai", "Prompt", ["chat", "input", "message"], `
    <path d="M4 5h16v11H9l-5 4V5Z"/><path class="a" d="m9 8 6 2.5-2.5.8L11.7 14 9 8Z"/>`),
  "vector": defineIcon("ai", "Vector", ["embedding", "path", "geometry"], `
    <path d="M4 19C4 9 10 5 20 5"/><rect x="2.5" y="17.5" width="3" height="3" rx=".5"/>
    <rect class="a" x="18.5" y="3.5" width="3" height="3" rx=".5"/><path d="M4 19 9 15M20 5l-5 2"/>`),
  "scan": defineIcon("ai", "Scan", ["vision", "barcode", "capture"], `
    <path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/>
    <path class="a" d="M8 10v4M11 9v6M14 10v4M17 9v6"/>`),
  "waveform": defineIcon("ai", "Waveform", ["audio", "signal", "speech"], `
    <path d="M3 12h2l2-6 3 12 2-9 2 6 2-3h5"/><circle class="af" cx="21" cy="12" r="1.3"/>`),
  "model": defineIcon("ai", "Model", ["cube", "weights", "system"], `
    <path d="M12 3 4 8v8l8 5 8-5V8l-8-5Z"/><path d="M4 8l8 5 8-5M12 13v8"/>
    <circle class="af" cx="12" cy="12" r="1.5"/>`),

  // -------------------------------------------------------------------- people
  "user": defineIcon("people", "User", ["person", "profile", "account"], `
    <circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/><path class="a" d="M8 21h8"/>`),
  "users": defineIcon("people", "Users", ["people", "group", "audience"], `
    <circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.5a3.5 3.5 0 0 1 0 6.5"/>
    <path d="M17 14a6.5 6.5 0 0 1 4.5 6"/><path class="a" d="M5.5 20h7"/>`),
  "user-check": defineIcon("people", "User check", ["person", "approved", "verified"], `
    <circle cx="10" cy="8" r="4"/><path d="M2 21a8 8 0 0 1 14-5"/><path class="a" d="m15 18 2 2 4-4"/>`),
  "team": defineIcon("people", "Team", ["group", "squad", "organization"], `
    <circle cx="12" cy="7" r="3"/><circle cx="5" cy="9" r="2.5"/><circle cx="19" cy="9" r="2.5"/>
    <path d="M7 20a5 5 0 0 1 10 0M1.5 18a4 4 0 0 1 5.5-3M22.5 18a4 4 0 0 0-5.5-3"/><path class="a" d="M9 20h6"/>`),
  "briefcase": defineIcon("people", "Briefcase", ["role", "work", "department"], `
    <rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3"/><path class="a" d="M3 13h18"/>`),
  "building": defineIcon("people", "Building", ["company", "office", "organization"], `
    <path d="M4 21V5h9v16M13 10h7v11M2 21h20"/><path class="a" d="M7 8h3M7 12h3M7 16h3M16 13h1M16 17h1"/>`),
  "org-chart": defineIcon("people", "Org chart", ["hierarchy", "structure", "reporting"], `
    <rect x="8" y="3" width="8" height="5" rx="1"/><rect x="2" y="16" width="7" height="5" rx="1"/>
    <rect x="15" y="16" width="7" height="5" rx="1"/><path d="M12 8v4M5.5 16v-4h13v4"/><path class="a" d="M8 3h8"/>`),
  "id-badge": defineIcon("people", "ID badge", ["identity", "employee", "access"], `
    <rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="9" r="3"/>
    <path d="M7.5 17a4.5 4.5 0 0 1 9 0"/><path class="a" d="M4 6h16"/>`),

  // ---------------------------------------------------------------------- flow
  "workflow": defineIcon("flow", "Workflow", ["process", "automation", "steps"], `
    <rect x="3" y="4" width="7" height="5" rx="1"/><rect x="14" y="15" width="7" height="5" rx="1"/>
    <path d="M10 6.5h4a3 3 0 0 1 3 3V15"/><path class="a" d="m14 12 3 3 3-3"/>`),
  "decision": defineIcon("flow", "Decision", ["branch", "condition", "choice"], `
    <path d="M12 3l9 9-9 9-9-9 9-9Z"/><path class="a" d="m12 8 4 4-4 4-4-4 4-4Z"/>`),
  "start": defineIcon("flow", "Start", ["begin", "play", "event"], `
    <circle cx="12" cy="12" r="9"/><path class="a" d="m10 8 6 4-6 4V8Z"/>`),
  "split": defineIcon("flow", "Split", ["branch", "parallel", "diverge"], `
    <circle cx="12" cy="4" r="2"/><circle cx="5" cy="20" r="2"/><circle cx="19" cy="20" r="2"/>
    <path d="M12 6v4M5 18v-3h14v3M12 10v8"/><path class="a" d="M12 10v4"/>`),
  "merge": defineIcon("flow", "Merge", ["join", "converge", "combine"], `
    <circle cx="5" cy="4" r="2"/><circle cx="19" cy="4" r="2"/><circle cx="12" cy="20" r="2"/>
    <path d="M5 6v3h14V6M12 9v9"/><path class="a" d="M12 9v4"/>`),
  "loop": defineIcon("flow", "Loop", ["repeat", "iterate", "cycle"], `
    <rect x="4" y="4" width="16" height="16" rx="6"/><path d="M8 12h8"/><path class="a" d="m13 9 3 3-3 3"/>`),
  "flag": defineIcon("flow", "Flag", ["milestone", "marker", "goal"], `
    <path d="M5 21V3"/><path d="M5 4h12l-3 4 3 4H5"/><path class="a" d="M5 12h7"/>`),
  "milestone": defineIcon("flow", "Milestone", ["checkpoint", "phase", "delivery"], `
    <path d="M3 12h5M16 12h5"/><path d="M12 6l6 6-6 6-6-6 6-6Z"/><path class="a" d="M12 9v6"/>`),

  // -------------------------------------------------------------------- status
  "alert-triangle": defineIcon("status", "Alert", ["warning", "risk", "attention"], `
    <path d="M12 3 2 21h20L12 3Z"/><path class="a" d="M12 9v5M12 17h.01"/>`),
  "info": defineIcon("status", "Info", ["information", "help", "note"], `
    <circle cx="12" cy="12" r="9"/><path class="a" d="M12 11v5M12 8h.01"/>`),
  "clock": defineIcon("status", "Clock", ["time", "latency", "duration"], `
    <circle cx="12" cy="12" r="9"/><path class="a" d="M12 7v5l3 2"/>`),
  "calendar": defineIcon("status", "Calendar", ["date", "schedule", "planning"], `
    <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>
    <path class="a" d="M8 14h2M14 14h2M8 17h2"/>`),
  "eye": defineIcon("status", "Eye", ["view", "observe", "visible"], `
    <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle class="a" cx="12" cy="12" r="2.5"/>`),
  "target": defineIcon("status", "Target", ["goal", "objective", "focus"], `
    <circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle class="af" cx="12" cy="12" r="1.5"/>`),
  "lightning": defineIcon("status", "Lightning", ["fast", "power", "event"], `
    <path class="a" d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/>`),

  // ------------------------------------------------------ extended: navigation
  "arrow-left": defineIcon("navigation", "Arrow left", ["back","previous","west"], `
    <path d="M20 12H4"/><path class="a" d="m10 6-6 6 6 6"/>`),
  "arrow-up": defineIcon("navigation", "Arrow up", ["north","ascend","escalate"], `
    <path d="M12 20V4"/><path class="a" d="m6 10 6-6 6 6"/>`),
  "arrows-horizontal": defineIcon("navigation", "Arrows horizontal", ["bidirectional","exchange","both"], `
    <path d="M4 12h16"/><path class="a" d="m8 8-4 4 4 4"/><path class="a" d="m16 8 4 4-4 4"/>`),
  "chevrons-right": defineIcon("navigation", "Chevrons right", ["fast","skip","forward"], `
    <path d="m6 6 6 6-6 6"/><path class="a" d="m13 6 6 6-6 6"/>`),
  "move": defineIcon("navigation", "Move", ["drag","pan","reposition"], `
    <path d="M12 3v18M3 12h18"/><path class="a" d="m9 6 3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>`),

  // ------------------------------------------------------------ extended: flow
  "process": defineIcon("flow", "Process", ["step","task","activity"], `
    <rect x="3" y="6" width="18" height="12" rx="2"/><path class="a" d="M7 12h10"/>`),
  "subprocess": defineIcon("flow", "Subprocess", ["predefined","routine","nested"], `
    <rect x="3" y="6" width="18" height="12" rx="1"/><path d="M7 6v12M17 6v12"/><path class="a" d="M10 12h4"/>`),
  "input-output": defineIcon("flow", "Input / output", ["data","parallelogram","io"], `
    <path d="M7 6h14l-4 12H3L7 6Z"/><path class="a" d="M9 12h6"/>`),
  "connector": defineIcon("flow", "Connector", ["link","edge","relationship"], `
    <circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="12" r="2.5"/><path class="a" d="M7.5 12h9"/>`),
  "parallel": defineIcon("flow", "Parallel", ["fork","join","concurrent"], `
    <path d="M3 12h6M9 8h12M9 16h12"/><path class="a" d="M9 4v16"/>`),
  "timer": defineIcon("flow", "Timer", ["hourglass","wait","delay"], `
    <path d="M6 3h12M6 21h12M7 3v4l5 5-5 5v4M17 3v4l-5 5 5 5v4"/><path class="a" d="M10 18h4"/>`),
  "stop": defineIcon("flow", "Stop", ["octagon","halt","gate"], `
    <path d="M8 3h8l5 5v8l-5 5H8l-5-5V8l5-5Z"/><path class="a" d="M8 12h8"/>`),
  "swimlanes": defineIcon("flow", "Swimlanes", ["lanes","roles","responsibility"], `
    <rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 12h18M8 4v16"/><path class="a" d="M12 8h5M12 16h3"/>`),
  "end-event": defineIcon("flow", "End event", ["finish","terminate","done"], `
    <circle cx="12" cy="12" r="9"/><circle class="af" cx="12" cy="12" r="4.5"/>`),

  // ---------------------------------------------------------- extended: people
  "user-plus": defineIcon("people", "Add person", ["hire","invite","onboard"], `
    <circle cx="10" cy="8" r="4"/><path d="M2 21a8 8 0 0 1 13-6.2"/><path class="a" d="M19 14v6M16 17h6"/>`),
  "user-x": defineIcon("people", "Remove person", ["offboard","leave","revoke"], `
    <circle cx="10" cy="8" r="4"/><path d="M2 21a8 8 0 0 1 13-6.2"/><path class="a" d="m16.5 15 5 5M21.5 15l-5 5"/>`),
  "user-cog": defineIcon("people", "Administrator", ["admin","operator","manage"], `
    <circle cx="10" cy="8" r="4"/><path d="M2 21a8 8 0 0 1 11-7.4"/><circle class="a" cx="18" cy="17" r="2"/><path class="a" d="M18 13v1.5M18 19.5V21M14.5 17H16M20 17h1.5"/>`),
  "crown": defineIcon("people", "Leadership", ["executive","director","head"], `
    <path d="M3 8l4 5 5-8 5 8 4-5-2 11H5L3 8Z"/><path class="a" d="M7 16h10"/>`),
  "headset": defineIcon("people", "Help desk", ["support","service","agent"], `
    <path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="13" width="4" height="6" rx="1.5"/><rect x="17.5" y="13" width="4" height="6" rx="1.5"/><path class="a" d="M19.5 19v.5a2.5 2.5 0 0 1-2.5 2.5h-3"/>`),
  "award": defineIcon("people", "Award", ["recognition","seniority","certified"], `
    <circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/><circle class="af" cx="12" cy="9" r="2"/>`),
  "vacancy": defineIcon("people", "Vacancy", ["open","position","hiring"], `
    <circle cx="12" cy="8" r="4" stroke-dasharray="2.5 2.5"/><path d="M4 21a8 8 0 0 1 16 0" stroke-dasharray="2.5 2.5"/><path class="a" d="M12 6v4M10 8h4"/>`),
  "mail": defineIcon("people", "Mail", ["email","message","contact"], `
    <rect x="3" y="5" width="18" height="14" rx="2"/><path class="a" d="m3.5 7 8.5 6 8.5-6"/>`),
  "phone": defineIcon("people", "Phone", ["call","extension","contact"], `
    <path d="M6.5 3h3l1.5 4.5-2 1.5a12 12 0 0 0 6 6l1.5-2 4.5 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5a2 2 0 0 1 2-2Z"/><path class="a" d="M15 3.5a5.5 5.5 0 0 1 5.5 5.5"/>`),
  "chat": defineIcon("people", "Chat", ["comment","discussion","message"], `
    <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/><path class="a" d="M8 11h8"/>`),
  "location": defineIcon("people", "Location", ["site","office","pin"], `
    <path d="M12 21s7-6.1 7-11a7 7 0 0 0-14 0c0 4.9 7 11 7 11Z"/><circle class="a" cx="12" cy="10" r="2.5"/>`),

  // ------------------------------------------------------------ extended: data
  "table-rows": defineIcon("data", "Table rows", ["records","list","rows"], `
    <rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.5h18M3 14.5h18"/><path class="a" d="M6.5 6.8h4"/>`),
  "table-columns": defineIcon("data", "Table columns", ["fields","attributes","columns"], `
    <rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/><path class="a" d="M3 9h18"/>`),
  "grid": defineIcon("data", "Matrix", ["grid","raci","comparison"], `
    <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/><rect class="af" x="10.5" y="10.5" width="3" height="3" rx="0.5"/>`),
  "list": defineIcon("data", "List", ["items","bullets","index"], `
    <path d="M9 6h11M9 12h11M9 18h11"/><circle class="af" cx="4.5" cy="6" r="1.4"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>`),
  "checklist": defineIcon("data", "Checklist", ["tasks","todo","audit"], `
    <path d="M11 6h9M11 12h9M11 18h9"/><path class="a" d="m3.5 6 1.5 1.5 2.5-3"/><path d="m3.5 12 1.5 1.5 2.5-3M3.5 18l1.5 1.5 2.5-3"/>`),

  // --------------------------------------------------------- extended: devices
  "window": defineIcon("devices", "Window", ["application","dialog","frame"], `
    <rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M15 6.5h.01M18 6.5h.01"/><path class="a" d="M6 6.5h4"/>`),
  "window-stack": defineIcon("devices", "Windows", ["multiple","desktop","apps"], `
    <rect x="7" y="3" width="14" height="12" rx="2"/><path d="M3 9v10a2 2 0 0 0 2 2h12"/><path class="a" d="M7 7h14"/>`),
  "keyboard": defineIcon("devices", "Keyboard", ["type","input","keys"], `
    <rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M18 14h.01"/><path class="a" d="M9.5 14h5"/>`),
  "printer": defineIcon("devices", "Printer", ["print","paper","output"], `
    <path d="M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M7 9V3h10v6"/><rect x="7" y="14" width="10" height="7" rx="1"/><path class="a" d="M17 12h.01"/>`),

  // ---------------------------------------------------------- extended: status
  "check-circle": defineIcon("status", "Approved", ["success","done","passed"], `
    <circle cx="12" cy="12" r="9"/><path class="a" d="m8 12.5 3 3 5-6"/>`),
  "x-circle": defineIcon("status", "Rejected", ["failed","denied","error"], `
    <circle cx="12" cy="12" r="9"/><path class="a" d="m9 9 6 6M15 9l-6 6"/>`),
  "help-circle": defineIcon("status", "Help", ["question","unknown","support"], `
    <circle cx="12" cy="12" r="9"/><path class="a" d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>`),
  "bell": defineIcon("status", "Notification", ["alert","reminder","notice"], `
    <path d="M6 17v-6a6 6 0 0 1 12 0v6l2 2H4l2-2Z"/><path class="a" d="M10 21.5h4"/>`),
  "star": defineIcon("status", "Star", ["favorite","priority","featured"], `
    <path class="a" d="m12 3 2.7 5.6 6.3.9-4.5 4.4 1 6.1-5.5-3-5.5 3 1-6.1L3 9.5l6.3-.9L12 3Z"/>`),
  "ban": defineIcon("status", "Blocked", ["forbidden","disabled","not allowed"], `
    <circle cx="12" cy="12" r="9"/><path class="a" d="M5.6 5.6 18.4 18.4"/>`),
};

export const iconNames = Object.keys(iconRegistry);
export const iconCount = iconNames.length;

export function getIcon(name) {
  return iconRegistry[name] || null;
}

export function findIcons(query = "", category = "all") {
  const term = String(query).toLowerCase().trim();
  return iconNames
    .filter((name) => category === "all" || iconRegistry[name].category === category)
    .filter((name) => {
      if (!term) return true;
      const meta = iconRegistry[name];
      return name.includes(term)
        || meta.label.toLowerCase().includes(term)
        || meta.keywords.some((keyword) => keyword.includes(term));
    });
}

export function iconBody(name, { color = "#F3F5F5", accent = "#B9F21D", tone = "accent" } = {}) {
  const meta = getIcon(name);
  if (!meta) return "";
  const accentColor = tone === "mono" ? color : accent;
  return compact(meta.body)
    .replaceAll('class="a"', `stroke="${escapeXml(accentColor)}"`)
    .replaceAll('class="af"', `fill="${escapeXml(accentColor)}" stroke="none"`);
}

/**
 * Render an inline icon fragment. Coordinates are the top-left corner.
 */
export function icon(name, {
  x = 0,
  y = 0,
  size = 24,
  color = "var(--dt-text)",
  accent = "var(--dt-accent)",
  stroke = 1.6,
  tone = "accent",
  title = null,
  className = "",
} = {}) {
  const meta = getIcon(name);
  if (!meta) return "";
  const scale = Number(size) / 24;
  const accessible = title
    ? `role="img" aria-label="${escapeXml(title)}"`
    : 'aria-hidden="true"';
  return `<g ${attrs({ class: `dt-icon ${className}`.trim(), color, transform: `translate(${x} ${y}) scale(${scale})`, fill: "none", stroke: "currentColor", "stroke-width": stroke, "stroke-linecap": "round", "stroke-linejoin": "round" })} ${accessible}>${iconBody(name, { color, accent, tone })}</g>`;
}

/**
 * Render a self-contained inline SVG icon for HTML pages.
 * Use `icon()` inside composed SVG; use this for DOM injection.
 */
export function iconInline(name, {
  size = 24,
  color = "currentColor",
  accent = "var(--dt-accent, #B9F21D)",
  stroke = 1.6,
  tone = "accent",
  title = null,
  className = "",
} = {}) {
  const meta = getIcon(name);
  if (!meta) return "";
  const accessible = title
    ? `role="img" aria-label="${escapeXml(title)}"`
    : 'aria-hidden="true"';
  return `<svg ${attrs({ xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", width: size, height: size, class: `dt-icon-svg ${className}`.trim(), color, fill: "none", stroke: "currentColor", "stroke-width": stroke, "stroke-linecap": "round", "stroke-linejoin": "round" })} ${accessible}>${iconBody(name, { color, accent, tone })}</svg>`;
}

/** Rounded icon tile used inside cards and node headers. */
export function iconTile(x, y, {
  name,
  size = 32,
  iconSize = Math.round(size * 0.58),
  accent = false,
  fill = "var(--dt-surface-raised)",
  stroke = accent ? "var(--dt-accent)" : "var(--dt-line)",
  radius = 8,
  tone = "accent",
} = {}) {
  if (!getIcon(name)) return "";
  const offset = (size - iconSize) / 2;
  return `<g><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>${icon(name, { x: x + offset, y: y + offset, size: iconSize, tone })}</g>`;
}

/** Circular icon badge, useful for AI/agent nodes. */
export function iconBadge(cx, cy, radius, {
  name,
  iconSize = Math.round(radius * 1.05),
  fill = "var(--dt-surface)",
  stroke = "var(--dt-accent)",
  color = "var(--dt-text)",
} = {}) {
  if (!getIcon(name)) return "";
  return `<g><circle cx="${cx}" cy="${cy}" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>${icon(name, { x: cx - iconSize / 2, y: cy - iconSize / 2, size: iconSize, color })}</g>`;
}

/** Standalone SVG document for icon assets and downloads. */
export function iconSvg(name, {
  size = 24,
  color = "#F3F5F5",
  accent = "#B9F21D",
  stroke = 1.6,
  background = null,
  title = null,
  description = null,
} = {}) {
  const meta = getIcon(name);
  if (!meta) return "";
  const label = title || meta.label;
  const desc = description || `Dark Technical icon: ${meta.label}`;
  const backgroundMarkup = background
    ? `<rect width="24" height="24" rx="4" fill="${escapeXml(background)}"/>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" role="img" aria-labelledby="icon-title icon-desc"><title id="icon-title">${escapeXml(label)}</title><desc id="icon-desc">${escapeXml(desc)}</desc>${backgroundMarkup}<g fill="none" stroke="${escapeXml(color)}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${iconBody(name, { color, accent, tone: "accent" })}</g></svg>`;
}

/** Standalone SVG sprite with one symbol per icon. */
export function iconSpriteSvg({ color = "#F3F5F5", accent = "#B9F21D", stroke = 1.6 } = {}) {
  const symbols = iconNames.map((name) => `<symbol id="dt-${name}" viewBox="0 0 24 24" fill="none" stroke="${escapeXml(color)}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${iconBody(name, { color, accent })}</symbol>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg"><defs>${symbols}</defs></svg>`;
}
