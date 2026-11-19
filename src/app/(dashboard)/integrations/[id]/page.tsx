"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Network,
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
  Clock,
  Sparkles,
  GitFork,
  Trash2,
  Plus,
  Eye,
  EyeOff,
  Server,
  Zap,
  Globe,
  Radio,
  FileText,
  AlertCircle,
} from "lucide-react";
import {
  MOCK_CONNECTORS,
  IntegrationConnector,
  FieldMapping,
  SyncJobHistory,
} from "@/lib/mock-integrations";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

const CONFLICT_RESOLUTION_OPTIONS: SelectOption[] = [
  {
    value: "mkataba_wins",
    label: "Mkataba CLM Master (Overwrites External)",
    description: "Mkataba is the statutory source of truth for contract values, parties, and dates.",
  },
  {
    value: "external_wins",
    label: "External ERP / CRM Master (Overwrites Mkataba)",
    description: "External system changes automatically overwrite Mkataba drafts.",
  },
  {
    value: "manual_flag",
    label: "Flag Discrepancy for Manual Legal Review",
    description: "Locks the record and generates a high-priority task in the inbox.",
  },
];

const DIRECTION_OPTIONS: SelectOption[] = [
  { value: "bidirectional", label: "Bi-directional (Sync Both Ways)" },
  { value: "outbound", label: "Outbound Only (Mkataba → External)" },
  { value: "inbound", label: "Inbound Only (External → Mkataba)" },
];

export default function IntegrationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const connectorId = params?.id as string;

  // Resolve connector by id or slug
  const initialConnector = React.useMemo(() => {
    const found = MOCK_CONNECTORS.find(
      (c) => c.id === connectorId || c.slug === connectorId
    );
    return found || MOCK_CONNECTORS[0];
  }, [connectorId]);

  const [connector, setConnector] = React.useState<IntegrationConnector>(initialConnector);
  const [activeTab, setActiveTab] = React.useState<
    "connection" | "mapping" | "rules" | "history"
  >("connection");

  // Ping Test State
  const [isPinging, setIsPinging] = React.useState(false);
  const [pingResult, setPingResult] = React.useState<{
    success: boolean;
    latency: number;
    message: string;
  } | null>(null);

  // Manual Sync State
  const [isSyncing, setIsSyncing] = React.useState(false);
  const [syncFeedback, setSyncFeedback] = React.useState<string | null>(null);

  // Connection Form State
  const [baseUrl, setBaseUrl] = React.useState(connector.baseUrl);
  const [clientId, setClientId] = React.useState(connector.clientId || "");
  const [clientSecret, setClientSecret] = React.useState("••••••••••••••••••••••••");
  const [showSecret, setShowSecret] = React.useState(false);
  const [environment, setEnvironment] = React.useState<"production" | "sandbox">(
    connector.environment
  );
  const [saveSuccess, setSaveSuccess] = React.useState(false);

  // Field Mappings State
  const [mappings, setMappings] = React.useState<FieldMapping[]>(connector.fieldMappings);
  const [showAddMappingModal, setShowAddMappingModal] = React.useState(false);
  const [newMkatabaField, setNewMkatabaField] = React.useState("");
  const [newMkatabaType, setNewMkatabaType] = React.useState("String");
  const [newExternalField, setNewExternalField] = React.useState("");
  const [newDirection, setNewDirection] = React.useState<"bidirectional" | "outbound" | "inbound">("bidirectional");

  // Sync Rules State
  const [conflictPolicy, setConflictPolicy] = React.useState("mkataba_wins");
  const [autoSyncOnSignature, setAutoSyncOnSignature] = React.useState(true);
  const [autoSyncOnApproval, setAutoSyncOnApproval] = React.useState(true);
  const [nightlyBatchReconciliation, setNightlyBatchReconciliation] = React.useState(true);
  const [autoRetryOnFailure, setAutoRetryOnFailure] = React.useState(true);

  // Sync History State
  const [history, setHistory] = React.useState<SyncJobHistory[]>(connector.syncHistory);

  const handleTestPing = async () => {
    setIsPinging(true);
    setPingResult(null);

    await new Promise((resolve) => setTimeout(resolve, 600));

    const simulatedLatency = Math.floor(Math.random() * 40) + 25;
    setIsPinging(false);
    setPingResult({
      success: true,
      latency: simulatedLatency,
      message: `200 OK • Handshake with ${connector.vendor} Gateway verified successfully (${simulatedLatency}ms)`,
    });

    setTimeout(() => {
      setPingResult(null);
    }, 5000);
  };

  const handleTriggerSync = async () => {
    setIsSyncing(true);
    setSyncFeedback(null);

    await new Promise((resolve) => setTimeout(resolve, 900));

    const newRecordCount = Math.floor(Math.random() * 10) + 4;
    const duration = Math.floor(Math.random() * 300) + 200;

    const newSyncEntry: SyncJobHistory = {
      id: `sync-manual-${Date.now()}`,
      timestamp: "Just now",
      entityType: "On-Demand Full ETL Sync",
      direction: "bidirectional",
      status: "success",
      recordsProcessed: newRecordCount,
      durationMs: duration,
      details: `Successfully synchronized ${newRecordCount} records with ${connector.name}`,
    };

    setHistory([newSyncEntry, ...history]);
    setIsSyncing(false);
    setSyncFeedback(`Full sync completed! ${newRecordCount} records verified across endpoints.`);

    setTimeout(() => {
      setSyncFeedback(null);
    }, 4000);
  };

  const handleToggleConnection = () => {
    const newStatus = connector.status === "connected" ? "disconnected" : "connected";
    setConnector((prev) => ({ ...prev, status: newStatus }));
  };

  const handleSaveConnection = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccess(true);
    setConnector((prev) => ({
      ...prev,
      baseUrl,
      clientId,
      environment,
    }));
    setTimeout(() => {
      setSaveSuccess(false);
    }, 3000);
  };

  const handleAddMapping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMkatabaField.trim() || !newExternalField.trim()) return;

    const newMapping: FieldMapping = {
      id: `fm-${Date.now()}`,
      mkatabaField: newMkatabaField.trim(),
      mkatabaType: newMkatabaType,
      externalField: newExternalField.trim(),
      externalType: "string",
      direction: newDirection,
      required: false,
    };

    setMappings([...mappings, newMapping]);
    setShowAddMappingModal(false);
    setNewMkatabaField("");
    setNewExternalField("");
  };

  const handleDeleteMapping = (id: string) => {
    setMappings(mappings.filter((m) => m.id !== id));
  };

  return (
    <div className="w-full space-y-5 pb-16 animate-in fade-in duration-300">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
        <Link href="/integrations" className="hover:text-foreground transition-colors flex items-center gap-1.5">
          <Network className="w-3.5 h-3.5 text-primary" />
          <span>Connected Integrations & APIs</span>
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold">{connector.name}</span>
      </nav>

      {/* Top Dossier Header Card */}
      <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-border/60">
          <div className="flex items-start gap-4">
            <Link
              href="/integrations"
              className="mt-1 p-2 rounded-lg border border-border/80 hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors"
              title="Return to Integrations Hub"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <div
              className={cn(
                "w-14 h-14 rounded-2xl text-white font-bold text-lg flex items-center justify-center flex-shrink-0 shadow-sm",
                connector.iconBg
              )}
            >
              {connector.iconText}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">{connector.name}</h1>
                <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-muted text-foreground border border-border/80 font-bold uppercase">
                  {connector.badge}
                </span>

                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border",
                    connector.status === "connected"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                      : "bg-muted text-muted-foreground border-border"
                  )}
                >
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full",
                      connector.status === "connected" ? "bg-emerald-500" : "bg-muted-foreground"
                    )}
                  />
                  {connector.status === "connected" ? "Connected & Active" : "Disconnected"}
                </span>

                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-primary/10 text-primary border border-primary/20 capitalize">
                  <Radio className="w-3 h-3" />
                  {connector.environment}
                </span>
              </div>

              <p className="text-sm text-muted-foreground max-w-3xl leading-relaxed">{connector.description}</p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
                <span className="flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-primary" />
                  <span>Vendor: <strong className="text-foreground">{connector.vendor}</strong></span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary" />
                  <span>Last Sync: {connector.lastSync}</span>
                </span>
                <span className="flex items-center gap-1.5 font-mono">
                  <span>Endpoint:</span>
                  <strong className="text-foreground truncate max-w-xs">{connector.baseUrl}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2 self-end md:self-auto flex-shrink-0">
            <button
              onClick={handleTestPing}
              disabled={isPinging}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-border/80 text-xs font-semibold hover:bg-muted/80 transition-colors disabled:opacity-60"
            >
              <Zap className={cn("w-3.5 h-3.5 text-primary", isPinging && "animate-pulse")} />
              <span>{isPinging ? "Testing Ping..." : "Test Ping"}</span>
            </button>

            <button
              onClick={handleTriggerSync}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-sm disabled:opacity-60"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isSyncing && "animate-spin")} />
              <span>{isSyncing ? "Syncing..." : "Sync Now"}</span>
            </button>

            <button
              onClick={handleToggleConnection}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors",
                connector.status === "connected"
                  ? "border-destructive/40 text-destructive hover:bg-destructive/10"
                  : "border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
              )}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{connector.status === "connected" ? "Disconnect" : "Reconnect"}</span>
            </button>
          </div>
        </div>

        {/* Live Ping Notification Banner */}
        {pingResult && (
          <div
            className={cn(
              "p-3.5 rounded-xl border text-xs flex items-center gap-3 animate-in fade-in duration-200",
              pingResult.success
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold"
                : "border-destructive/30 bg-destructive/10 text-destructive font-semibold"
            )}
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
            <span>{pingResult.message}</span>
          </div>
        )}

        {/* Sync Feedback Notification Banner */}
        {syncFeedback && (
          <div className="p-3.5 rounded-xl border border-primary/30 bg-primary/10 text-primary text-xs font-semibold flex items-center gap-3 animate-in fade-in duration-200">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{syncFeedback}</span>
          </div>
        )}

        {/* 4 Stat Highlights */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-primary" />
              Synchronized Entities
            </span>
            <div className="text-base font-bold text-foreground truncate">
              {connector.recordsSynced}
            </div>
            <p className="text-[10px] text-muted-foreground">Processed without data loss</p>
          </div>

          <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-primary" />
              Sync Cadence
            </span>
            <div className="text-sm font-bold text-foreground truncate">
              {connector.syncFrequency}
            </div>
            <p className="text-[10px] text-muted-foreground">Automated trigger interval</p>
          </div>

          <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
              Delivery Health SLA
            </span>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono">
              {connector.healthRate}%
            </div>
            <p className="text-[10px] text-muted-foreground">30-day uptime SLA</p>
          </div>

          <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-primary" />
              Authorization Mode
            </span>
            <div className="text-sm font-bold text-foreground uppercase font-mono">
              {connector.authType.replace("_", " ")}
            </div>
            <p className="text-[10px] text-muted-foreground">{connector.scopes.length} authorized scopes</p>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Active Capabilities & Workflows
          </span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            {connector.features.map((feat, idx) => (
              <div key={idx} className="flex items-start gap-2 text-foreground">
                <Check className="w-3.5 h-3.5 text-primary mt-0.5 flex-shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Tabs Header */}
      <div className="border-b border-border/80">
        <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-px">
          <button
            onClick={() => setActiveTab("connection")}
            className={cn(
              "px-4 py-2.5 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "connection"
                ? "border-primary text-primary bg-primary/5 rounded-t-lg"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Connection & Auth</span>
          </button>

          <button
            onClick={() => setActiveTab("mapping")}
            className={cn(
              "px-4 py-2.5 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "mapping"
                ? "border-primary text-primary bg-primary/5 rounded-t-lg"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Field Mapping Engine ({mappings.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("rules")}
            className={cn(
              "px-4 py-2.5 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "rules"
                ? "border-primary text-primary bg-primary/5 rounded-t-lg"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Automated Triggers & Conflict Rules</span>
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={cn(
              "px-4 py-2.5 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "history"
                ? "border-primary text-primary bg-primary/5 rounded-t-lg"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Sync Audit Log ({history.length})</span>
          </button>
        </div>
      </div>

      {/* TAB 1: CONNECTION & AUTHENTICATION */}
      {activeTab === "connection" && (
        <div className="space-y-6">
          {saveSuccess && (
            <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-3 animate-in fade-in duration-200">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-500" />
              <span className="font-semibold">
                Connection credentials and environment configuration verified and saved!
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-6">
              <form onSubmit={handleSaveConnection} className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
                <div>
                  <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                    <Lock className="w-4 h-4 text-primary" />
                    Endpoint Credentials & API Environment
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Secure cryptographic handshake parameters with {connector.vendor} servers.
                  </p>
                </div>

                {/* Environment Mode Switch */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-foreground">Target API Environment</label>
                  <div className="grid grid-cols-2 gap-3">
                    <div
                      onClick={() => setEnvironment("production")}
                      className={cn(
                        "p-3.5 rounded-xl border cursor-pointer transition-all flex items-center gap-3",
                        environment === "production"
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border/80 hover:bg-muted/30"
                      )}
                    >
                      <Radio className={cn("w-4 h-4", environment === "production" ? "text-primary" : "text-muted-foreground")} />
                      <div>
                        <h4 className="text-xs font-bold text-foreground">Production Environment</h4>
                        <p className="text-[10px] text-muted-foreground">Live corporate data exchange</p>
                      </div>
                    </div>

                    <div
                      onClick={() => setEnvironment("sandbox")}
                      className={cn(
                        "p-3.5 rounded-xl border cursor-pointer transition-all flex items-center gap-3",
                        environment === "sandbox"
                          ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500"
                          : "border-border/80 hover:bg-muted/30"
                      )}
                    >
                      <Radio className={cn("w-4 h-4", environment === "sandbox" ? "text-amber-500" : "text-muted-foreground")} />
                      <div>
                        <h4 className="text-xs font-bold text-amber-700 dark:text-amber-400">Sandbox / Staging</h4>
                        <p className="text-[10px] text-muted-foreground">Pre-production test sandbox</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Base Gateway API Endpoint URL *</label>
                  <input
                    type="text"
                    required
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    className="w-full px-3.5 py-2 font-mono text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Client ID / Integrator Key</label>
                    <input
                      type="text"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      placeholder="e.g. 98412-mkataba-client-app"
                      className="w-full px-3.5 py-2 font-mono text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>Client Secret / Private Key</span>
                      <button
                        type="button"
                        onClick={() => setShowSecret(!showSecret)}
                        className="text-[10px] text-primary hover:underline flex items-center gap-1"
                      >
                        {showSecret ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        <span>{showSecret ? "Hide" : "Show"}</span>
                      </button>
                    </label>
                    <input
                      type={showSecret ? "text" : "password"}
                      value={clientSecret}
                      onChange={(e) => setClientSecret(e.target.value)}
                      className="w-full px-3.5 py-2 font-mono text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-sm"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Credentials & Verify Handshake</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Right: Active Scopes */}
            <div className="lg:col-span-4 space-y-6">
              <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                  Authorized OAuth Scopes
                </h3>
                <p className="text-xs text-muted-foreground">
                  Permissions delegated to Mkataba CLM by the {connector.vendor} tenant administrator.
                </p>

                <div className="space-y-2">
                  {connector.scopes.map((sc, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-lg border border-border/60 bg-muted/20 font-mono text-[11px] text-foreground flex items-center gap-2"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                      <span className="truncate">{sc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FIELD MAPPING ENGINE */}
      {activeTab === "mapping" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-border/80 bg-card">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-primary" />
                Bi-Directional Schema Field Mapper
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Map Mkataba contract attributes directly to {connector.vendor} data dictionary fields without writing custom code.
              </p>
            </div>

            <button
              onClick={() => setShowAddMappingModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-sm self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Field Mapping</span>
            </button>
          </div>

          <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border/80 bg-muted/40 font-semibold text-muted-foreground">
                    <th className="py-3 px-4">Mkataba CLM Field</th>
                    <th className="py-3 px-4">Data Type</th>
                    <th className="py-3 px-4 text-center">Sync Flow</th>
                    <th className="py-3 px-4">{connector.name} Field</th>
                    <th className="py-3 px-4 text-center">Constraint</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {mappings.map((m) => (
                    <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-foreground">
                        {m.mkatabaField}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground border">
                          {m.mkatabaType}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold",
                            m.direction === "bidirectional"
                              ? "bg-primary/10 text-primary border border-primary/20"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          <GitFork className="w-3 h-3" />
                          <span className="capitalize">{m.direction}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-primary font-semibold">
                        {m.externalField}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {m.required ? (
                          <span className="text-[10px] font-bold text-destructive">Required</span>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">Optional</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleDeleteMapping(m.id)}
                          className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title="Remove field mapping"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add Mapping Modal */}
          {showAddMappingModal && (
            <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <h3 className="text-base font-bold text-foreground">Add Custom Field Mapping</h3>
                  <button
                    onClick={() => setShowAddMappingModal(false)}
                    className="p-1 rounded text-muted-foreground hover:text-foreground"
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleAddMapping} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Mkataba Contract Field *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. governingLaw or tags"
                      value={newMkatabaField}
                      onChange={(e) => setNewMkatabaField(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">{connector.name} Attribute *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. EKKO.ZJURISDICTION or Opportunity.Region"
                      value={newExternalField}
                      onChange={(e) => setNewExternalField(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary font-mono text-primary font-semibold"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Synchronization Direction</label>
                    <ModernSelect
                      options={DIRECTION_OPTIONS}
                      value={newDirection}
                      onChange={(val) => setNewDirection(val as any)}
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-2 border-t border-border/60">
                    <button
                      type="button"
                      onClick={() => setShowAddMappingModal(false)}
                      className="px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-muted"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!newMkatabaField.trim() || !newExternalField.trim()}
                      className="px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
                    >
                      Add Mapping
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AUTOMATED TRIGGERS & CONFLICT RULES */}
      {activeTab === "rules" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-6">
            <div>
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" />
                Automated Trigger Rules & Reconciliation Policies
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Define when data transfers fire and how conflicts between Mkataba CLM and {connector.name} are resolved.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Conflict Resolution Strategy</label>
              <ModernSelect
                options={CONFLICT_RESOLUTION_OPTIONS}
                value={conflictPolicy}
                onChange={(val) => setConflictPolicy(val)}
              />
            </div>

            <div className="space-y-3 pt-3 border-t border-border/60">
              <h4 className="text-xs font-bold text-foreground">Active Automation Triggers</h4>

              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/30 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={autoSyncOnSignature}
                  onChange={(e) => setAutoSyncOnSignature(e.target.checked)}
                  className="mt-0.5 rounded border-border text-primary focus:ring-primary w-4 h-4"
                />
                <div>
                  <span className="text-xs font-semibold text-foreground block">
                    Immediate Sync on E-Signature Execution
                  </span>
                  <p className="text-[11px] text-muted-foreground">
                    Instantly dispatch executed PDF, update Purchase Orders, and trigger external milestones upon completion of the final signature.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/30 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={autoSyncOnApproval}
                  onChange={(e) => setAutoSyncOnApproval(e.target.checked)}
                  className="mt-0.5 rounded border-border text-primary focus:ring-primary w-4 h-4"
                />
                <div>
                  <span className="text-xs font-semibold text-foreground block">
                    Post Budget Reservation on Legal & CFO Approval
                  </span>
                  <p className="text-[11px] text-muted-foreground">
                    Reserve General Ledger commitment budget in ERP before sending the document for counterparty signature.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/30 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={nightlyBatchReconciliation}
                  onChange={(e) => setNightlyBatchReconciliation(e.target.checked)}
                  className="mt-0.5 rounded border-border text-primary focus:ring-primary w-4 h-4"
                />
                <div>
                  <span className="text-xs font-semibold text-foreground block">
                    Nightly Master Data Reconciliation Batch (00:00 UTC)
                  </span>
                  <p className="text-[11px] text-muted-foreground">
                    Verify parity across all vendor numbers, GL codes, and payment statuses to detect manual external modifications.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/30 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={autoRetryOnFailure}
                  onChange={(e) => setAutoRetryOnFailure(e.target.checked)}
                  className="mt-0.5 rounded border-border text-primary focus:ring-primary w-4 h-4"
                />
                <div>
                  <span className="text-xs font-semibold text-foreground block">
                    Exponential Backoff Automated Retries
                  </span>
                  <p className="text-[11px] text-muted-foreground">
                    Automatically retry transient HTTP 5xx or rate-limit timeouts up to 5 times before generating a critical failure ticket.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SYNC AUDIT LOG */}
      {activeTab === "history" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-border/80 bg-card">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                ETL Synchronization Audit Log
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Timestamped execution history of inbound and outbound synchronizations with payload metrics.
              </p>
            </div>

            <button
              onClick={handleTriggerSync}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-sm"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isSyncing && "animate-spin")} />
              <span>Trigger Manual Sync</span>
            </button>
          </div>

          <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border/80 bg-muted/40 font-semibold text-muted-foreground">
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Entity Type</th>
                    <th className="py-3 px-4">Direction</th>
                    <th className="py-3 px-4">Records Processed</th>
                    <th className="py-3 px-4">Latency</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Execution Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {history.map((h) => (
                    <tr key={h.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 text-foreground font-medium">{h.timestamp}</td>
                      <td className="py-3 px-4 font-semibold text-foreground">{h.entityType}</td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-mono capitalize px-2 py-0.5 rounded bg-muted text-muted-foreground border">
                          {h.direction}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-foreground">
                        {h.recordsProcessed} records
                      </td>
                      <td className="py-3 px-4 font-mono text-muted-foreground">
                        {h.durationMs}ms
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                          Success
                        </span>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground text-[11px] truncate max-w-xs">
                        {h.details}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
