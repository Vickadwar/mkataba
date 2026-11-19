"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Network,
  Building2,
  Plus,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Lock,
  Key,
  Webhook,
  Database,
  Layers,
  ArrowRight,
  Copy,
  Check,
  Power,
  ShieldCheck,
  SlidersHorizontal,
  Search,
  Clock,
  Sparkles,
  Zap,
  Globe,
  Radio,
  FileText,
  AlertCircle,
  ChevronRight,
  Send,
  X,
  Code2,
  Shield,
  Activity,
  Coins,
} from "lucide-react";
import {
  MOCK_CONNECTORS,
  IntegrationConnector,
  MOCK_WEBHOOKS,
  WebhookSubscription,
  MOCK_API_KEYS,
  ApiKeyRecord,
} from "@/lib/mock-integrations";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

const STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Connection Statuses" },
  { value: "connected", label: "Connected & Operational" },
  { value: "syncing", label: "Currently Synchronizing" },
  { value: "disconnected", label: "Disconnected / Inactive" },
];

export default function IntegrationsCommandCenterPage() {
  const router = useRouter();

  const [connectors, setConnectors] = React.useState<IntegrationConnector[]>(MOCK_CONNECTORS);
  const [webhooks, setWebhooks] = React.useState<WebhookSubscription[]>(MOCK_WEBHOOKS);
  const [apiKeys, setApiKeys] = React.useState<ApiKeyRecord[]>(MOCK_API_KEYS);

  // Active Main Tab
  const [activeTab, setActiveTab] = React.useState<"connectors" | "webhooks" | "apikeys">("connectors");

  // Category Filter for Connectors
  const [selectedCategory, setSelectedCategory] = React.useState<string>("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");

  // Syncing state per card
  const [syncingMap, setSyncingMap] = React.useState<Record<string, boolean>>({});
  const [universalSyncing, setUniversalSyncing] = React.useState(false);
  const [feedbackToast, setFeedbackToast] = React.useState<string | null>(null);

  // New Webhook Modal State
  const [showWebhookModal, setShowWebhookModal] = React.useState(false);
  const [newWebhookName, setNewWebhookName] = React.useState("");
  const [newWebhookUrl, setNewWebhookUrl] = React.useState("");
  const [newWebhookEvent, setNewWebhookEvent] = React.useState("agreement.executed");

  // New API Key Modal State
  const [showKeyModal, setShowKeyModal] = React.useState(false);
  const [newKeyName, setNewKeyName] = React.useState("");
  const [newKeyRole, setNewKeyRole] = React.useState("Integration Specialist");
  const [generatedKey, setGeneratedKey] = React.useState<string | null>(null);
  const [copiedKey, setCopiedKey] = React.useState(false);

  // Filtered Connectors
  const filteredConnectors = React.useMemo(() => {
    return connectors.filter((c) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        c.name.toLowerCase().includes(q) ||
        c.vendor.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.badge.toLowerCase().includes(q);

      const matchesCategory =
        selectedCategory === "ALL" ||
        (selectedCategory === "productivity" && c.category === "productivity") ||
        (selectedCategory === "erp" && c.category === "erp") ||
        (selectedCategory === "esign" && c.category === "esign") ||
        (selectedCategory === "crm" && c.category === "crm") ||
        (selectedCategory === "finance" && (c.category === "finance" || c.category === "storage"));

      const matchesStatus =
        statusFilter === "ALL" || c.status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [connectors, searchQuery, selectedCategory, statusFilter]);

  const handleSyncConnector = async (id: string, name: string) => {
    setSyncingMap((prev) => ({ ...prev, [id]: true }));
    await new Promise((resolve) => setTimeout(resolve, 800));

    setSyncingMap((prev) => ({ ...prev, [id]: false }));
    setFeedbackToast(`Successfully synchronized latest records with ${name}!`);
    setTimeout(() => setFeedbackToast(null), 3500);
  };

  const handleUniversalSync = async () => {
    setUniversalSyncing(true);
    await new Promise((resolve) => setTimeout(resolve, 1200));
    setUniversalSyncing(false);
    setFeedbackToast("Universal sync executed across all 13 connected enterprise systems!");
    setTimeout(() => setFeedbackToast(null), 4000);
  };

  const handleCreateWebhook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWebhookName.trim() || !newWebhookUrl.trim()) return;

    const newSub: WebhookSubscription = {
      id: `wh-${Date.now()}`,
      name: newWebhookName.trim(),
      targetUrl: newWebhookUrl.trim(),
      events: [newWebhookEvent],
      status: "active",
      secretPreview: `whsec_${Date.now().toString(16)}...`,
      successRate: 100.0,
      totalDeliveries: 1,
      lastDelivery: "Just registered",
      lastStatusCode: 200,
    };

    setWebhooks([newSub, ...webhooks]);
    setShowWebhookModal(false);
    setNewWebhookName("");
    setNewWebhookUrl("");
    setFeedbackToast(`Webhook endpoint registered for ${newWebhookEvent}!`);
    setTimeout(() => setFeedbackToast(null), 3500);
  };

  const handleGenerateApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;

    const rawKey = `mkt_live_${Math.random().toString(36).substring(2, 15)}_${Math.random().toString(36).substring(2, 15)}`;
    const newRecord: ApiKeyRecord = {
      id: `key-${Date.now()}`,
      name: newKeyName.trim(),
      keyPrefix: rawKey.substring(0, 16) + "...",
      role: newKeyRole,
      scopes: ["agreements:read", "agreements:write", "signatures:execute"],
      status: "active",
      createdAt: new Date().toISOString().split("T")[0],
      lastUsedAt: "Just created",
      expiresAt: "2027-10-28",
    };

    setApiKeys([newRecord, ...apiKeys]);
    setGeneratedKey(rawKey);
  };

  return (
    <div className="w-full space-y-5 pb-16 animate-in fade-in duration-300">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
        <Link href="/departments" className="hover:text-foreground transition-colors flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-primary" />
          <span>System Administration</span>
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold">Connected Integrations & APIs</span>
      </nav>

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
              <Network className="size-6 text-primary" />
              <span>Connected Integrations & APIs</span>
            </h1>
            <span className="rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-bold tabular-nums">
              {connectors.filter((c) => c.status === "connected").length} / {connectors.length} Operational
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1 font-medium">
            Bi-directional synchronization across Google Workspace, Microsoft 365, SAP (S/4HANA, Ariba, SuccessFactors, Concur, ECC), DocuSign, Adobe Sign, and Salesforce.
          </p>
        </div>

        {/* Global Action CTAs */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setShowWebhookModal(true)}
            className="flex items-center gap-1.5 rounded-xl border border-border/80 bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-2xs hover:bg-muted/80 transition-all active:scale-[0.98]"
          >
            <Webhook className="size-3.5 text-primary" />
            <span>+ Webhook</span>
          </button>

          <button
            onClick={() => {
              setShowKeyModal(true);
              setGeneratedKey(null);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-border/80 bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-2xs hover:bg-muted/80 transition-all active:scale-[0.98]"
          >
            <Key className="size-3.5 text-primary" />
            <span>+ API Key</span>
          </button>

          <button
            onClick={handleUniversalSync}
            disabled={universalSyncing}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/90 transition-all active:scale-[0.98] disabled:opacity-60"
          >
            <RefreshCw className={cn("size-3.5", universalSyncing && "animate-spin")} />
            <span>{universalSyncing ? "Syncing All Systems..." : "Sync All Systems"}</span>
          </button>
        </div>
      </div>

      {/* Live Feedback Toast */}
      {feedbackToast && (
        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-semibold flex items-center gap-3 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-500" />
          <span>{feedbackToast}</span>
        </div>
      )}

      {/* Top Level Section Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-border/80">
        <button
          onClick={() => setActiveTab("connectors")}
          className={cn(
            "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2",
            activeTab === "connectors"
              ? "border-primary text-primary bg-primary/5 rounded-t-lg"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Layers className="w-4 h-4" />
          <span>Enterprise Connectors Hub ({connectors.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("webhooks")}
          className={cn(
            "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2",
            activeTab === "webhooks"
              ? "border-primary text-primary bg-primary/5 rounded-t-lg"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Webhook className="w-4 h-4" />
          <span>Outgoing Webhooks ({webhooks.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("apikeys")}
          className={cn(
            "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2",
            activeTab === "apikeys"
              ? "border-primary text-primary bg-primary/5 rounded-t-lg"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Key className="w-4 h-4" />
          <span>Programmatic API Keys ({apiKeys.length})</span>
        </button>
      </div>

      {/* Executive Throughput & Health Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Operational Connectors</span>
            <Activity className="size-3.5 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-foreground tabular-nums">
            {connectors.filter((c) => c.status === "connected").length} / {connectors.length}
          </div>
          <p className="text-[11px] text-muted-foreground">Active enterprise pipelines</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>24h API Call Volume</span>
            <Zap className="size-3.5 text-primary" />
          </div>
          <div className="text-2xl font-black text-foreground font-mono tabular-nums">
            84,210
          </div>
          <p className="text-[11px] text-muted-foreground">Avg latency: 42ms</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Entities Synced Today</span>
            <Database className="size-3.5 text-primary" />
          </div>
          <div className="text-2xl font-black text-foreground font-mono tabular-nums">
            3,842
          </div>
          <p className="text-[11px] text-muted-foreground">Contracts, POs & Milestones</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Webhook Delivery SLA</span>
            <ShieldCheck className="size-3.5 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            99.8%
          </div>
          <p className="text-[11px] text-muted-foreground">0 dropped events in 30 days</p>
        </div>
      </div>

      {/* =========================================================================
          TAB 1: CONNECTORS CATALOG
         ========================================================================= */}
      {activeTab === "connectors" && (
        <div className="space-y-4">
          {/* SEARCH & CATEGORY FILTER BAR */}
          <div className="rounded-2xl border border-border bg-card p-3 shadow-2xs space-y-3">
            <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search connectors by system (e.g. SAP S/4HANA, Google Drive, DocuSign, Ariba, Salesforce)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-4 text-xs font-medium placeholder:text-muted-foreground focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary transition-all"
                />
              </div>

              <div className="w-full md:w-56">
                <ModernSelect
                  options={STATUS_FILTER_OPTIONS}
                  value={statusFilter}
                  onChange={(val) => setStatusFilter(val)}
                  placeholder="Filter by Status..."
                />
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5">
              {[
                { id: "ALL", label: "All Integrations", count: connectors.length },
                { id: "productivity", label: "Google & Microsoft Suite", count: connectors.filter((c) => c.category === "productivity").length },
                { id: "erp", label: "SAP & Enterprise ERP", count: connectors.filter((c) => c.category === "erp").length },
                { id: "esign", label: "E-Signature Envelopes", count: connectors.filter((c) => c.category === "esign").length },
                { id: "crm", label: "CRM & Sales Deal Desks", count: connectors.filter((c) => c.category === "crm").length },
                { id: "finance", label: "Finance & Accounting", count: connectors.filter((c) => c.category === "finance").length },
              ].map((pill) => (
                <button
                  key={pill.id}
                  onClick={() => setSelectedCategory(pill.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all",
                    selectedCategory === pill.id
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span>{pill.label}</span>
                  <span className="ml-1.5 text-[10px] opacity-80">({pill.count})</span>
                </button>
              ))}
            </div>
          </div>

          {/* GRID OF ENTERPRISE CONNECTORS */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredConnectors.map((connector) => {
              const isSyncing = syncingMap[connector.id];
              return (
                <div
                  key={connector.id}
                  className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4 hover:border-primary/50 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Header Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "w-10 h-10 rounded-xl text-white font-bold text-xs flex items-center justify-center flex-shrink-0 shadow-xs",
                            connector.iconBg
                          )}
                        >
                          {connector.iconText}
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-foreground leading-tight">
                            {connector.name}
                          </h3>
                          <span className="text-[11px] text-muted-foreground">{connector.vendor}</span>
                        </div>
                      </div>

                      <span
                        className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                          connector.status === "connected"
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                            : "bg-muted text-muted-foreground border-border"
                        )}
                      >
                        {connector.status === "connected" ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                      {connector.description}
                    </p>

                    {/* Operational Metrics Block */}
                    <div className="p-3 rounded-xl border border-border/60 bg-muted/20 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-[11px]">Synced Volume:</span>
                        <span className="font-semibold text-foreground truncate max-w-[150px]">
                          {connector.recordsSynced}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-[11px]">Cadence:</span>
                        <span className="font-medium text-foreground truncate max-w-[150px]">
                          {connector.syncFrequency}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-[11px]">Handshake SLA:</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {connector.healthRate}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                    <button
                      onClick={() => handleSyncConnector(connector.id, connector.name)}
                      disabled={isSyncing}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/80 text-xs font-semibold hover:bg-muted transition-colors disabled:opacity-50"
                      title="Trigger sync now"
                    >
                      <RefreshCw className={cn("w-3 h-3 text-primary", isSyncing && "animate-spin")} />
                      <span>{isSyncing ? "Syncing..." : "Sync Now"}</span>
                    </button>

                    <Link
                      href={`/integrations/${connector.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      <span>Configure Connector</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: OUTGOING WEBHOOKS WORKSPACE
         ========================================================================= */}
      {activeTab === "webhooks" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-border/80 bg-card">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Webhook className="w-4 h-4 text-primary" />
                Real-Time Outgoing Event Subscriptions
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Dispatch cryptographically signed HMAC-SHA256 HTTP payloads to your external data lakes, SIEM collectors, and microservices.
              </p>
            </div>

            <button
              onClick={() => setShowWebhookModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register Webhook</span>
            </button>
          </div>

          <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border/80 bg-muted/40 font-semibold text-muted-foreground">
                    <th className="py-3 px-4">Webhook Name & Endpoint</th>
                    <th className="py-3 px-4">Subscribed Event Topics</th>
                    <th className="py-3 px-4 font-mono">HMAC Secret</th>
                    <th className="py-3 px-4 text-center">Deliveries</th>
                    <th className="py-3 px-4 text-center">SLA Rate</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {webhooks.map((wh) => (
                    <tr key={wh.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-foreground">{wh.name}</div>
                        <span className="font-mono text-[10px] text-muted-foreground truncate block max-w-sm">
                          {wh.targetUrl}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {wh.events.map((ev, i) => (
                            <span key={i} className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-muted text-foreground border">
                              {ev}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-muted-foreground text-[10px]">
                        {wh.secretPreview}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-semibold text-foreground">
                        {wh.totalDeliveries.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {wh.successRate}%
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                          HTTP {wh.lastStatusCode}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setFeedbackToast(`Dispatched test event to ${wh.targetUrl} (HTTP 200 OK)`);
                            setTimeout(() => setFeedbackToast(null), 3000);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border/80 hover:bg-muted text-xs font-medium transition-colors"
                        >
                          <Send className="w-3 h-3 text-primary" />
                          <span>Test</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: DEVELOPER API KEYS WORKSPACE
         ========================================================================= */}
      {activeTab === "apikeys" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-border/80 bg-card">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Key className="w-4 h-4 text-primary" />
                Programmatic API Tokens & Developer Access
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Issue scoped bearer credentials for background daemons, ERP middleware, and external automated intake pipelines.
              </p>
            </div>

            <button
              onClick={() => {
                setShowKeyModal(true);
                setGeneratedKey(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Generate API Key</span>
            </button>
          </div>

          <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border/80 bg-muted/40 font-semibold text-muted-foreground">
                    <th className="py-3 px-4">Key Label & Prefix</th>
                    <th className="py-3 px-4">Assigned Role Profile</th>
                    <th className="py-3 px-4">Authorized Scopes</th>
                    <th className="py-3 px-4">Created Date</th>
                    <th className="py-3 px-4">Last Active</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {apiKeys.map((k) => (
                    <tr key={k.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-foreground">{k.name}</div>
                        <span className="font-mono text-[10px] text-primary font-bold">{k.keyPrefix}</span>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">{k.role}</td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {k.scopes.map((sc, i) => (
                            <span key={i} className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-muted text-foreground border">
                              {sc}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">{k.createdAt}</td>
                      <td className="py-3 px-4 text-foreground font-medium">{k.lastUsedAt}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setApiKeys(apiKeys.filter((item) => item.id !== k.id));
                            setFeedbackToast(`API Key "${k.name}" revoked.`);
                            setTimeout(() => setFeedbackToast(null), 3000);
                          }}
                          className="px-2 py-1 rounded text-destructive hover:bg-destructive/10 text-xs font-semibold transition-colors"
                        >
                          Revoke
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Register Webhook */}
      {showWebhookModal && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Webhook className="w-4 h-4 text-primary" />
                <h3 className="text-base font-bold text-foreground">Register Outgoing Webhook</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowWebhookModal(false)}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateWebhook} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Endpoint Description Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ERP Sourcing Bridge or Slack Hook"
                  value={newWebhookName}
                  onChange={(e) => setNewWebhookName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">HTTPS Delivery Target URL *</label>
                <input
                  type="url"
                  required
                  placeholder="https://api.yourcompany.com/webhooks/contracts"
                  value={newWebhookUrl}
                  onChange={(e) => setNewWebhookUrl(e.target.value)}
                  className="w-full px-3 py-2 font-mono text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Primary Trigger Event</label>
                <select
                  value={newWebhookEvent}
                  onChange={(e) => setNewWebhookEvent(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="agreement.executed">agreement.executed (Final Signature Complete)</option>
                  <option value="agreement.created">agreement.created (New Draft Registered)</option>
                  <option value="approval.requested">approval.requested (Workflow Escalation)</option>
                  <option value="milestone.upcoming">milestone.upcoming (Renewal Deadline)</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => setShowWebhookModal(false)}
                  className="px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newWebhookName.trim() || !newWebhookUrl.trim()}
                  className="px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
                >
                  Register Endpoint
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Generate API Key */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-primary" />
                <h3 className="text-base font-bold text-foreground">Generate Scoped API Key</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowKeyModal(false);
                  setGeneratedKey(null);
                }}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {generatedKey ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>API Key Generated Successfully</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Copy this key immediately. For security reasons, it will never be displayed in full again.
                  </p>
                </div>

                <div className="p-3 rounded-lg border border-border bg-muted/40 font-mono text-xs flex items-center justify-between gap-2">
                  <span className="truncate select-all">{generatedKey}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(generatedKey);
                      setCopiedKey(true);
                      setTimeout(() => setCopiedKey(false), 2000);
                    }}
                    className="p-1.5 rounded hover:bg-muted text-primary transition-colors flex-shrink-0"
                    title="Copy Key"
                  >
                    {copiedKey ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setShowKeyModal(false);
                      setGeneratedKey(null);
                    }}
                    className="px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleGenerateApiKey} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Key Description / Client Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ERP S/4HANA Middleware Daemon"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Assigned Role Profile</label>
                  <input
                    type="text"
                    value={newKeyRole}
                    onChange={(e) => setNewKeyRole(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="space-y-2 pt-1">
                  <label className="text-xs font-semibold text-foreground">Default Permissions</label>
                  <div className="p-3 rounded-lg border border-border/60 bg-muted/20 text-[11px] text-muted-foreground space-y-1">
                    <div>• agreements:read & agreements:write</div>
                    <div>• signatures:execute</div>
                    <div>• parties:read</div>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-border/60">
                  <button
                    type="button"
                    onClick={() => setShowKeyModal(false)}
                    className="px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!newKeyName.trim()}
                    className="px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
                  >
                    Generate Key
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
