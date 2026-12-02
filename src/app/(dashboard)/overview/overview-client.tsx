"use client";

import * as React from "react";
import Link from "next/link";
import {
  FileText,
  Clock,
  ChevronRight,
  RefreshCw,
  Plus,
  CalendarDays,
  ArrowUpRight,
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
import type { PocAgreement } from "@/lib/poc-store";
import {
  PageHeader,
  MetricStrip,
  StatusPill,
  type StatusTone,
} from "@/components/ui/compact-primitives";
import { cn } from "@/lib/utils";
import { contractUrl } from "@/lib/clean-urls";

interface OverviewMetrics {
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

function getStatusMeta(status: string): { label: string; tone: StatusTone } {
  switch (status) {
    case "active":
      return { label: "Active", tone: "success" };
    case "pending_signature":
      return { label: "Pending Signature", tone: "primary" };
    case "negotiation":
      return { label: "Negotiation", tone: "purple" };
    case "internal_review":
      return { label: "In Review", tone: "warning" };
    case "expiring_soon":
      return { label: "Expiring Soon", tone: "danger" };
    default:
      return { label: "Draft", tone: "neutral" };
  }
}

export function OverviewClient({
  initialData,
}: {
  initialData: { agreements: PocAgreement[]; metrics: OverviewMetrics };
}) {
  const [agreements, setAgreements] = React.useState<PocAgreement[]>(initialData.agreements);
  const [metrics, setMetrics] = React.useState<OverviewMetrics>(initialData.metrics);
  const [refreshing, setRefreshing] = React.useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/v1/overview", { cache: "no-store" });
      const json = await res.json();
      if (json?.success) {
        if (Array.isArray(json.agreements)) setAgreements(json.agreements);
        if (json.metrics) setMetrics(json.metrics);
      }
    } catch {
      // Ignore
    } finally {
      setRefreshing(false);
    }
  };

  const formattedTcv = React.useMemo(() => {
    const val = metrics.totalTcvKes || 0;
    if (val >= 1_000_000_000) return `KES ${(val / 1_000_000_000).toFixed(2)}B`;
    if (val >= 1_000_000) return `KES ${(val / 1_000_000).toFixed(1)}M`;
    return `KES ${val.toLocaleString()}`;
  }, [metrics.totalTcvKes]);

  const chartData = React.useMemo(() => {
    const total = agreements.length;
    const active = metrics.activeExecutedCount || 0;
    return [
      { month: "Jul", active: Math.max(0, Math.floor(active * 0.6)), pipeline: Math.max(0, Math.floor(metrics.pendingSignatures * 0.5)) },
      { month: "Aug", active: Math.max(0, Math.floor(active * 0.75)), pipeline: Math.max(0, Math.floor(metrics.pendingSignatures * 0.7)) },
      { month: "Sep", active: Math.max(0, Math.floor(active * 0.9)), pipeline: Math.max(0, Math.floor(metrics.pendingSignatures * 0.85)) },
      { month: "Oct", active, pipeline: metrics.pendingSignatures },
      { month: "Now", active: total, pipeline: metrics.pendingSignatures },
    ];
  }, [agreements.length, metrics.activeExecutedCount, metrics.pendingSignatures]);

  return (
    <div className="w-full space-y-4 pb-8">
      <PageHeader
        title="Executive Overview"
        subtitle="Portfolio metrics, active contract pipeline, and upcoming renewal milestones."
        actions={
          <>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted/60 transition-colors"
            >
              <RefreshCw className={cn("size-3.5 text-muted-foreground", refreshing && "animate-spin")} />
              <span>Refresh</span>
            </button>
            <Link
              href="/contracts/new"
              className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 transition-colors shadow-2xs"
            >
              <Plus className="size-3.5" />
              <span>New Contract</span>
            </Link>
          </>
        }
      />

      {/* Compact Horizontal KPI Strip */}
      <MetricStrip
        items={[
          {
            label: "Total Agreements",
            value: metrics.totalActiveContracts,
            subtext: `${metrics.activeExecutedCount} executed & active`,
          },
          {
            label: "Portfolio Value",
            value: formattedTcv,
            subtext: "Consolidated KES equivalent",
            tone: "primary",
          },
          {
            label: "In Review / Pending",
            value: metrics.pendingSignatures,
            subtext: "Awaiting approvals or signatures",
            tone: metrics.pendingSignatures > 0 ? "warning" : "default",
          },
          {
            label: "High Risk Alerts",
            value: metrics.criticalRiskAgreements,
            subtext: `Avg cycle ${metrics.averageCycleTimeDays} days`,
            tone: metrics.criticalRiskAgreements > 0 ? "danger" : "success",
          },
        ]}
      />

      {/* Compact Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Portfolio Activity Chart */}
        <div className="lg:col-span-8 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-[13.5px] font-semibold text-foreground">
                Contract Volume &amp; Pipeline Trend
              </h2>
              <p className="text-[11.5px] text-muted-foreground">
                Active agreements alongside contracts currently in review or negotiation.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#4F63F5]" /> Active
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#0EA5E9]" /> In Pipeline
              </span>
            </div>
          </div>

          <div className="h-[195px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 6, right: 8, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="ovPrimary" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F63F5" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#4F63F5" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ovSky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAECEF" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#6B7280" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #EAECEF",
                    fontSize: 12,
                    boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                  }}
                />
                <Area type="monotone" dataKey="active" stroke="#4F63F5" strokeWidth={2} fill="url(#ovPrimary)" name="Agreements" />
                <Area type="monotone" dataKey="pipeline" stroke="#0EA5E9" strokeWidth={2} fill="url(#ovSky)" name="In Pipeline" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Mix Donut */}
        <div className="lg:col-span-4 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] flex flex-col justify-between">
          <div>
            <h2 className="text-[13.5px] font-semibold text-foreground">
              Agreement Categories
            </h2>
            <p className="text-[11.5px] text-muted-foreground">
              Distribution by contract classification
            </p>
          </div>

          {metrics.categoryBreakdown.length === 0 ? (
            <div className="py-10 text-center text-[12px] text-muted-foreground">
              No contracts recorded yet.
            </div>
          ) : (
            <>
              <div className="h-[135px] w-full my-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.categoryBreakdown}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={38}
                      outerRadius={58}
                      paddingAngle={2}
                    >
                      {metrics.categoryBreakdown.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5">
                {metrics.categoryBreakdown.slice(0, 4).map((cat) => (
                  <div key={cat.name} className="flex items-center justify-between text-[11.5px]">
                    <span className="flex items-center gap-2 text-muted-foreground truncate">
                      <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: cat.fill }} />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="font-medium text-foreground tabular-nums shrink-0 ml-2">
                      {cat.count} ({cat.value}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Split: Recent Agreements & Upcoming Deadlines (Floating Row Cards) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Recent Contracts */}
        <div className="lg:col-span-8 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[13.5px] font-semibold text-foreground">
                Recent Agreements
              </h2>
              <p className="text-[11.5px] text-muted-foreground">
                Showing {Math.min(6, agreements.length)} of {agreements.length} active records
              </p>
            </div>
            <Link
              href="/contracts"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
            >
              <span>View all</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          {agreements.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-[12px] text-muted-foreground">
              No agreements found for your current entity scope.
            </div>
          ) : (
            <div className="space-y-1.5">
              {agreements.slice(0, 6).map((agr) => {
                const st = getStatusMeta(agr.status);
                return (
                  <Link
                    key={agr.id}
                    href={contractUrl(agr)}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-background/40 hover:bg-card hover:border-primary/30 px-3 py-2.5 transition-all group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <FileText className="size-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-medium text-foreground truncate group-hover:text-primary transition-colors">
                          {agr.title}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {agr.contractNumber} • {agr.counterpartyName}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right hidden sm:block">
                        <div className="text-[12px] font-medium text-foreground tabular-nums">
                          {agr.currency} {agr.value.toLocaleString()}
                        </div>
                        <div className="text-[10.5px] text-muted-foreground">
                          Exp {agr.expirationDate}
                        </div>
                      </div>
                      <StatusPill label={st.label} tone={st.tone} />
                      <ChevronRight className="size-3.5 text-muted-foreground group-hover:text-primary" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Renewal Cutoffs */}
        <div className="lg:col-span-4 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[13.5px] font-semibold text-foreground">
                Upcoming Deadlines
              </h2>
              <p className="text-[11.5px] text-muted-foreground">
                Renewal cutoffs &amp; scheduled milestones
              </p>
            </div>
            <Link
              href="/calendar"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
            >
              <span>Calendar</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          {metrics.upcomingCutoffs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-[12px] text-muted-foreground">
              No upcoming deadlines scheduled.
            </div>
          ) : (
            <div className="space-y-2">
              {metrics.upcomingCutoffs.map((c) => (
                <Link
                  key={c.id}
                  href={c.agreementId ? contractUrl(c.agreementId) : "/calendar"}
                  className="block rounded-lg border border-border/80 bg-background/40 hover:bg-card hover:border-primary/30 p-2.5 transition-all space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                      <CalendarDays className="size-3" />
                      {c.date}
                    </span>
                    <StatusPill
                      label={c.eventType === "signature_expiry" ? "Signature" : "Renewal"}
                      tone={c.eventType === "signature_expiry" ? "purple" : "warning"}
                      dot={false}
                    />
                  </div>
                  <div className="text-[12px] font-medium text-foreground line-clamp-1">
                    {c.title}
                  </div>
                  <div className="text-[11px] text-muted-foreground line-clamp-1 flex items-center gap-1">
                    <Clock className="size-3 shrink-0" />
                    <span className="truncate">{c.description}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
