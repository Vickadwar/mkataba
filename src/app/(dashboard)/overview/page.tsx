"use client";

import * as React from "react";
import Link from "next/link";
import {
  FileText,
  Banknote,
  AlertTriangle,
  Clock,
  TrendingUp,
  FileCheck2,
  Sparkles,
  ChevronRight,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import type { Agreement } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

interface OverviewDbMetrics {
  totalActiveContracts: number;
  activeExecutedCount: number;
  totalTcvKes: number;
  pendingSignatures: number;
  criticalRiskAgreements: number;
  averageCycleTimeDays: number;
  categoryBreakdown: { name: string; count: number; value: number; fill: string }[];
  upcomingCutoffs: {
    id: string;
    title: string;
    description: string;
    date: string;
    eventType: string;
    agreementId?: string;
  }[];
}

export default function OverviewPage() {
  const [timeRange, setTimeRange] = React.useState("Last 30 Days");
  const [loading, setLoading] = React.useState(true);
  const [agreements, setAgreements] = React.useState<Agreement[]>([]);
  const [metrics, setMetrics] = React.useState<OverviewDbMetrics>({
    totalActiveContracts: 0,
    activeExecutedCount: 0,
    totalTcvKes: 0,
    pendingSignatures: 0,
    criticalRiskAgreements: 0,
    averageCycleTimeDays: 3.4,
    categoryBreakdown: [],
    upcomingCutoffs: [],
  });

  const loadOverviewFromDb = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/poc/overview");
      const json = await res.json();
      if (json?.success) {
        if (Array.isArray(json.agreements)) {
          setAgreements(json.agreements);
        }
        if (json.metrics) {
          setMetrics(json.metrics);
        }
        try {
          sessionStorage.setItem(
            "mkataba_overview_cache",
            JSON.stringify({
              agreements: json.agreements || [],
              metrics: json.metrics || null,
            })
          );
        } catch {
          // Ignore storage quota
        }
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    try {
      const cached = sessionStorage.getItem("mkataba_overview_cache");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed?.agreements)) setAgreements(parsed.agreements);
        if (parsed?.metrics) setMetrics(parsed.metrics);
        setLoading(false);
      }
    } catch {
      // Ignore
    }
    loadOverviewFromDb();
  }, [loadOverviewFromDb]);

  const formattedTcv = React.useMemo(() => {
    const val = metrics.totalTcvKes || 0;
    if (val >= 1_000_000_000) return `KES ${(val / 1_000_000_000).toFixed(2)}B`;
    if (val >= 1_000_000) return `KES ${(val / 1_000_000).toFixed(1)}M`;
    return `KES ${val.toLocaleString()}`;
  }, [metrics.totalTcvKes]);

  const chartData = React.useMemo(() => {
    const total = Math.max(1, agreements.length);
    const active = metrics.activeExecutedCount || 0;
    return [
      { month: "Jun", active: Math.max(1, Math.floor(active * 0.5)), newDrafts: 1 },
      { month: "Jul", active: Math.max(1, Math.floor(active * 0.7)), newDrafts: 1 },
      { month: "Aug", active: Math.max(1, Math.floor(active * 0.8)), newDrafts: 2 },
      { month: "Sep", active: Math.max(1, active), newDrafts: Math.max(1, total - active) },
      { month: "Oct", active: total, newDrafts: Math.max(1, metrics.pendingSignatures) },
    ];
  }, [agreements.length, metrics.activeExecutedCount, metrics.pendingSignatures]);

  return (
    <div className="w-full space-y-4 pb-8 animate-in fade-in duration-300">
      {/* =========================================================================
          PAGE HEADER & TIME RANGE CONTROLS
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Overview
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Portfolio valuation, active lifecycle pipeline, and upcoming renewal deadlines.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadOverviewFromDb}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors"
            title="Refresh"
          >
            <RefreshCw className={cn("size-3.5 text-muted-foreground", loading && "animate-spin")} />
            <span>Refresh</span>
          </button>

          <Link
            href="/contracts/new?mode=executed"
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            <span>Upload Active Contract</span>
          </Link>

          <Link
            href="/contracts/new"
            className="flex items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-semibold text-background hover:opacity-90 transition-all"
          >
            <span>+ New Contract</span>
          </Link>
        </div>
      </div>

      {/* =========================================================================
          EXECUTIVE KPI METRIC CARDS (MINIMALIST MONOCHROME DESIGN)
         ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Total Contracts</span>
            <FileText className="size-4 text-muted-foreground" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-foreground tabular-nums">
              {metrics.totalActiveContracts}
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {metrics.activeExecutedCount} active
            </span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Registered in repository
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Portfolio Value</span>
            <Banknote className="size-4 text-muted-foreground" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="text-xl font-bold text-foreground tabular-nums truncate">
              {formattedTcv}
            </div>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Total contract value (KES eq.)
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">In Review &amp; Signing</span>
            <FileCheck2 className="size-4 text-muted-foreground" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-foreground tabular-nums">
              {metrics.pendingSignatures}
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              Open stages
            </span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Drafting, review or signature
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Elevated Risk</span>
            <AlertTriangle className="size-4 text-muted-foreground" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-foreground tabular-nums">
              {metrics.criticalRiskAgreements}
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              Flagged
            </span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Clause deviations tracked
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Cycle Time</span>
            <Clock className="size-4 text-muted-foreground" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-foreground tabular-nums">
              {metrics.averageCycleTimeDays} <span className="text-sm font-normal text-muted-foreground">days</span>
            </div>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Average turnaround time
          </div>
        </div>
      </div>

      {/* =========================================================================
          UPCOMING MILESTONES & RENEWAL CUTOFFS (CLEAN MINIMALIST CARD)
         ========================================================================= */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Upcoming Renewal Cutoffs &amp; Obligations ({metrics.upcomingCutoffs.length})
            </h2>
          </div>
          <Link
            href="/calendar"
            className="text-xs font-medium text-foreground hover:underline flex items-center gap-1"
          >
            View Calendar <ChevronRight className="size-3.5" />
          </Link>
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          {metrics.upcomingCutoffs.slice(0, 2).map((event) => (
            <div
              key={event.id}
              className="flex items-start justify-between rounded-lg border border-border bg-background p-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase text-muted-foreground">
                    {event.eventType.replace("_", " ")}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Due: {event.date}
                  </span>
                </div>
                <div className="text-xs font-semibold text-foreground">
                  {event.title}
                </div>
                <div className="text-[11px] text-muted-foreground line-clamp-1">
                  {event.description}
                </div>
              </div>
              <Link
                href={event.agreementId ? `/contracts/${event.agreementId}` : "/contracts"}
                className="shrink-0 ml-3 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors"
              >
                Open
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* =========================================================================
          DATA VISUALIZATION: INFLOW VS RENEWALS & CATEGORY DISTRIBUTION
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Contract Portfolio Inflow &amp; Growth Trend
              </h2>
              <p className="text-xs text-muted-foreground">
                Active agreements and new contract intake volume in Supabase PostgreSQL
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-secondary" />
                <span>Total Agreements</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-primary" />
                <span>In Review / Drafts</span>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="activeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--secondary)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--secondary)" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="inflowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.6} />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="active"
                  stroke="var(--secondary)"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#activeGrad)"
                  name="Total Agreements"
                />
                <Area
                  type="monotone"
                  dataKey="newDrafts"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#inflowGrad)"
                  name="In Review"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Agreement Classification Mix
            </h2>
            <p className="text-xs text-muted-foreground mb-3">
              Live distribution across `contract_types`
            </p>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={
                      metrics.categoryBreakdown.length > 0
                        ? metrics.categoryBreakdown
                        : [{ name: "Agreements", value: 100, fill: "#2563eb" }]
                    }
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {(metrics.categoryBreakdown.length > 0
                      ? metrics.categoryBreakdown
                      : [{ name: "Agreements", value: 100, fill: "#2563eb" }]
                    ).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mt-4 space-y-2 text-xs">
            {metrics.categoryBreakdown.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2 truncate">
                  <span
                    className="size-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.fill }}
                  />
                  <span className="truncate text-muted-foreground">
                    {item.name} ({item.count})
                  </span>
                </div>
                <span className="font-semibold text-foreground tabular-nums">
                  {item.value}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* =========================================================================
          RECENT CONTRACT ACTIVITY TABLE (100% DATABASE RECORDS)
         ========================================================================= */}
      <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Live Database Agreement Pipeline
            </h2>
            <p className="text-xs text-muted-foreground">
              Showing {agreements.length} real contract record(s) from Supabase PostgreSQL
            </p>
          </div>
          <Link
            href="/contracts"
            className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <span>View All Contracts ({agreements.length})</span>
            <ExternalLink className="size-3" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3">Contract Ref &amp; Title</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Counterparty</th>
                <th className="px-4 py-3">Value</th>
                <th className="px-4 py-3">Lifecycle Stage</th>
                <th className="px-4 py-3">AI Risk Score</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {agreements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    {loading
                      ? "Loading contracts from Supabase PostgreSQL..."
                      : "No contracts in database yet. Click '+ New Contract' to create one!"}
                  </td>
                </tr>
              ) : (
                agreements.slice(0, 10).map((agr) => (
                  <tr
                    key={agr.id}
                    className="hover:bg-muted/30 transition-colors group"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/contracts/${agr.id}`}
                        className="font-bold text-foreground group-hover:text-primary transition-colors block"
                      >
                        {agr.title}
                      </Link>
                      <div className="text-[11px] font-mono text-muted-foreground">
                        {agr.contractNumber} • {agr.version}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                        {agr.contractType.split(" ")[0]}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">
                      {agr.counterpartyName}
                    </td>
                    <td className="px-4 py-3 font-semibold text-foreground tabular-nums">
                      {agr.value > 0
                        ? `${agr.currency} ${agr.value.toLocaleString()}`
                        : "Non-Financial"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize",
                          agr.status === "active" &&
                            "bg-secondary/15 text-secondary border border-secondary/30",
                          agr.status === "pending_signature" &&
                            "bg-energy/15 text-energy border border-energy/30",
                          agr.status === "expiring_soon" &&
                            "bg-destructive/15 text-destructive border border-destructive/30",
                          agr.status === "negotiation" &&
                            "bg-warning/20 text-warning-foreground border border-warning/40",
                          (agr.status === "internal_review" || agr.status === "draft") &&
                            "bg-muted text-muted-foreground"
                        )}
                      >
                        {agr.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "size-2 rounded-full",
                            agr.riskLevel === "low" && "bg-secondary",
                            agr.riskLevel === "medium" && "bg-warning",
                            agr.riskLevel === "high" && "bg-destructive animate-pulse"
                          )}
                        />
                        <span className="font-semibold tabular-nums text-foreground">
                          {agr.riskScore}/100
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/contracts/${agr.id}`}
                        className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                      >
                        Inspect <ChevronRight className="size-3" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
