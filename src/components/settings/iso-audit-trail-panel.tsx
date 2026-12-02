"use client";

import * as React from "react";
import {
  ShieldCheck,
  Search,
  Download,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
  Copy,
  Fingerprint,
  Laptop,
  Globe,
  Clock,
  FileJson,
  Eye,
} from "lucide-react";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { MetricStrip, StatusPill, type StatusTone } from "@/components/ui/compact-primitives";
import { useAppFeedback } from "@/components/ui/app-feedback";

interface IsoAuditRow {
  id: string;
  timestamp: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  category: string;
  severity: string;
  outcome: string;
  controlRef: string;
  isoStandard: string;
  entityType: string;
  entityId: string;
  resourceLabel: string;
  summary: string;
  ipAddress: string;
  deviceLabel: string;
  userAgent: string;
  httpMethod: string | null;
  httpPath: string | null;
  httpStatus: number | null;
  integrityHash: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  details: Record<string, unknown>;
}

const CATEGORY_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Domains" },
  { value: "AUTHENTICATION", label: "Authentication & 2FA" },
  { value: "IAM_RBAC", label: "IAM, Users & Roles" },
  { value: "CONTRACTS", label: "Contracts & Documents" },
  { value: "SIGNATURES", label: "E-Signatures" },
  { value: "WORKFLOWS", label: "Approval Workflows" },
  { value: "OBLIGATIONS", label: "Obligations & Calendar" },
  { value: "COUNTERPARTIES", label: "Counterparties" },
  { value: "ENTITIES", label: "Operating Entities" },
  { value: "FINANCIAL_CONFIG", label: "Currencies & Rates" },
  { value: "GOVERNANCE", label: "Governance & Settings" },
];

const OUTCOME_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Outcomes" },
  { value: "SUCCESS", label: "Success" },
  { value: "DENIED", label: "Access Denied" },
  { value: "FAILURE", label: "Failure" },
];

const SEVERITY_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Severities" },
  { value: "CRITICAL", label: "Critical" },
  { value: "HIGH", label: "High" },
  { value: "MEDIUM", label: "Medium" },
  { value: "LOW", label: "Low" },
  { value: "INFO", label: "Info" },
];

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "10", label: "10 / page" },
  { value: "15", label: "15 / page" },
  { value: "25", label: "25 / page" },
  { value: "50", label: "50 / page" },
];

function getOutcomeTone(outcome: string): StatusTone {
  if (outcome === "SUCCESS") return "success";
  if (outcome === "DENIED") return "warning";
  return "danger";
}

function getSeverityTone(severity: string): StatusTone {
  if (severity === "CRITICAL" || severity === "HIGH") return "danger";
  if (severity === "MEDIUM") return "warning";
  if (severity === "LOW") return "primary";
  return "neutral";
}

function formatUtcTimestamp(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: iso, time: "" };
  const date = d.toISOString().slice(0, 10);
  const time = `${d.toISOString().slice(11, 19)} UTC`;
  return { date, time };
}

export function IsoAuditTrailPanel() {
  const { notify } = useAppFeedback();
  const [logs, setLogs] = React.useState<IsoAuditRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("ALL");
  const [outcome, setOutcome] = React.useState("ALL");
  const [severity, setSeverity] = React.useState("ALL");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(15);
  const [meta, setMeta] = React.useState({ total: 0, totalPages: 1 });
  const [stats, setStats] = React.useState({
    total: 0,
    successCount: 0,
    deniedOrFailedCount: 0,
    highSeverityCount: 0,
    uniqueActors: 0,
  });
  const [selectedLog, setSelectedLog] = React.useState<IsoAuditRow | null>(null);

  const fetchLogs = React.useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        q: search.trim(),
        category,
        outcome,
        severity,
        page: String(page),
        pageSize: String(pageSize),
      });
      const res = await fetch(`/api/v1/settings/audit-logs?${qs.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json?.success) {
        setLogs(json.data || []);
        setMeta({
          total: json.meta?.total || 0,
          totalPages: json.meta?.totalPages || 1,
        });
        if (json.stats) setStats(json.stats);
      }
    } catch {
      notify("Unable to load ISO audit trail.", "error");
    } finally {
      setLoading(false);
    }
  }, [search, category, outcome, severity, page, pageSize, notify]);

  React.useEffect(() => {
    const t = setTimeout(fetchLogs, 150);
    return () => clearTimeout(t);
  }, [fetchLogs]);

  React.useEffect(() => {
    setPage(1);
  }, [search, category, outcome, severity, pageSize]);

  const handleExportCsv = () => {
    if (logs.length === 0) {
      notify("No audit records to export for the active filter.", "info");
      return;
    }
    const headers = [
      "Event ID",
      "UTC Timestamp",
      "ISO Standard",
      "Control Ref",
      "Actor Name",
      "Actor Email",
      "Actor Role",
      "Category",
      "Action",
      "Outcome",
      "Severity",
      "Resource Type",
      "Resource ID",
      "Resource Label",
      "Source IP",
      "Device",
      "SHA-256 Hash",
    ];
    const escape = (val: unknown) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = logs.map((r) =>
      [
        r.id,
        r.timestamp,
        r.isoStandard,
        r.controlRef,
        r.actorName,
        r.actorEmail,
        r.actorRole,
        r.category,
        r.action,
        r.outcome,
        r.severity,
        r.entityType,
        r.entityId,
        r.resourceLabel,
        r.ipAddress,
        r.deviceLabel,
        r.integrityHash,
      ]
        .map(escape)
        .join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mkataba-iso27001-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${logs.length} ISO-27001 audit entries (CSV).`, "success");
  };

  const handleExportJson = () => {
    if (logs.length === 0) {
      notify("No audit records to export.", "info");
      return;
    }
    const payload = {
      exportedAt: new Date().toISOString(),
      standard: "ISO/IEC 27001:2022 Annex A.8.15 & SOC-2 CC7.2",
      recordCount: logs.length,
      events: logs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mkataba-iso27001-ledger-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${logs.length} cryptographic audit records (JSON).`, "success");
  };

  return (
    <div className="space-y-4">
      {/* Executive Compliance Telemetry Strip */}
      <MetricStrip
        items={[
          {
            label: "Captured Events",
            value: stats.total.toLocaleString(),
            subtext: "ISO/IEC 27001:2022 A.8.15",
            tone: "primary",
          },
          {
            label: "Verified Outcomes",
            value:
              stats.total > 0
                ? `${Math.round((stats.successCount / stats.total) * 100)}%`
                : "100%",
            subtext: `${stats.successCount} succeeded`,
            tone: "success",
          },
          {
            label: "Denied / Alerts",
            value: stats.deniedOrFailedCount + stats.highSeverityCount,
            subtext: `${stats.deniedOrFailedCount} denied · ${stats.highSeverityCount} high sev`,
            tone: stats.deniedOrFailedCount > 0 ? "danger" : "default",
          },
          {
            label: "Audited Identities",
            value: stats.uniqueActors,
            subtext: "SHA-256 tamper-evident",
          },
        ]}
      />

      {/* Main Forensic Ledger Card */}
      <div className="rounded-xl border border-border bg-card shadow-[0_1px_3px_rgba(16,24,40,0.04)] overflow-hidden">
        {/* Toolbar */}
        <div className="px-4 py-3 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search actor, action, IP, SHA-256..."
                className="w-full h-8 rounded-lg border border-input bg-background pl-8 pr-2.5 text-[12px] outline-none focus:border-primary"
              />
            </div>

            <div className="w-44">
              <ModernSelect
                value={category}
                onChange={setCategory}
                options={CATEGORY_OPTIONS}
                size="compact"
              />
            </div>
            <div className="w-36">
              <ModernSelect
                value={outcome}
                onChange={setOutcome}
                options={OUTCOME_OPTIONS}
                size="compact"
              />
            </div>
            <div className="w-36">
              <ModernSelect
                value={severity}
                onChange={setSeverity}
                options={SEVERITY_OPTIONS}
                size="compact"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={fetchLogs}
              className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Refresh live audit trail"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-[11.5px] font-medium rounded-lg border border-border bg-card hover:bg-muted text-foreground"
            >
              <Download className="size-3.5 text-muted-foreground" />
              <span>ISO CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-[11.5px] font-medium rounded-lg border border-border bg-card hover:bg-muted text-foreground"
            >
              <FileJson className="size-3.5 text-primary" />
              <span>JSON Ledger</span>
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-[12px] text-left border-collapse">
            <thead className="bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-2.5">UTC Timestamp</th>
                <th className="px-3 py-2.5">Identity / Actor</th>
                <th className="px-3 py-2.5">Event &amp; ISO Control</th>
                <th className="px-3 py-2.5">Target Resource</th>
                <th className="px-3 py-2.5">Origin (IP / Device)</th>
                <th className="px-3 py-2.5">Outcome</th>
                <th className="px-3 py-2.5 text-right">Integrity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {loading && logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                    Loading live cryptographic audit trail...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center space-y-1">
                    <div className="text-[12.5px] font-medium text-foreground">
                      No audit records match your filters
                    </div>
                    <p className="text-[11.5px] text-muted-foreground">
                      Every sign-in, contract change, approval, currency edit, and entity configuration is logged automatically.
                    </p>
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const ts = formatUtcTimestamp(log.timestamp);
                  const initials = log.actorName
                    .split(/\s+/)
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className="hover:bg-muted/25 cursor-pointer transition-colors group"
                    >
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <div className="font-mono text-[11.5px] font-medium text-foreground tabular-nums">
                          {ts.date}
                        </div>
                        <div className="font-mono text-[10px] text-muted-foreground tabular-nums">
                          {ts.time}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 max-w-[180px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="flex size-6.5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-semibold">
                            {initials || "SY"}
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-foreground truncate">
                              {log.actorName}
                            </div>
                            <div className="text-[10.5px] text-muted-foreground truncate">
                              {log.actorRole}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-2.5 max-w-[230px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[11px] font-semibold text-foreground">
                            {log.action}
                          </span>
                          <StatusPill
                            tone={getSeverityTone(log.severity)}
                            label={log.severity}
                            dot={false}
                          />
                        </div>
                        <div className="text-[10.5px] text-primary font-medium mt-0.5 truncate">
                          {log.controlRef} · {log.category}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 max-w-[210px]">
                        <div className="font-medium text-foreground truncate">
                          {log.resourceLabel}
                        </div>
                        <div className="text-[10.5px] text-muted-foreground truncate">
                          {log.entityType}
                          {log.httpMethod ? ` · ${log.httpMethod}` : ""}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 max-w-[175px]">
                        <div className="font-mono text-[11px] text-foreground truncate">
                          {log.ipAddress}
                        </div>
                        <div className="text-[10.5px] text-muted-foreground truncate">
                          {log.deviceLabel}
                        </div>
                      </td>

                      <td className="px-3 py-2.5">
                        <StatusPill tone={getOutcomeTone(log.outcome)} label={log.outcome} />
                      </td>

                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded">
                            <ShieldCheck className="size-3 text-emerald-600" />
                            <span>{log.integrityHash.slice(0, 8)}</span>
                          </span>
                          <Eye className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 border-t border-border text-[11.5px] text-muted-foreground">
          <div>
            Showing {meta.total === 0 ? 0 : (page - 1) * pageSize + 1}–
            {Math.min(page * pageSize, meta.total)} of {meta.total} verified records
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-28">
              <ModernSelect
                value={String(pageSize)}
                onChange={(v) => setPageSize(Number(v))}
                options={PAGE_SIZE_OPTIONS}
                size="compact"
              />
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-md border border-border p-1 hover:bg-muted disabled:opacity-40"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <span className="px-2 font-medium text-foreground tabular-nums">
                {page} / {meta.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                className="rounded-md border border-border p-1 hover:bg-muted disabled:opacity-40"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* FORENSIC ISO-27001 SLIDE-OVER INSPECTOR DRAWER */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-150"
          onClick={() => setSelectedLog(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-card border-l border-border h-full overflow-y-auto p-5 shadow-2xl space-y-5 animate-in slide-in-from-right duration-200"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-border">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <StatusPill tone={getOutcomeTone(selectedLog.outcome)} label={selectedLog.outcome} />
                  <StatusPill tone={getSeverityTone(selectedLog.severity)} label={selectedLog.severity} dot={false} />
                  <span className="text-[10.5px] font-mono text-primary font-semibold">
                    {selectedLog.controlRef}
                  </span>
                </div>
                <h3 className="text-[15px] font-semibold text-foreground break-words">
                  {selectedLog.action}
                </h3>
                <p className="text-[11.5px] text-muted-foreground">{selectedLog.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted shrink-0"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Cryptographic Seal Box */}
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.04] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-emerald-700">
                  <Fingerprint className="size-3.5" />
                  <span>SHA-256 Tamper-Evident Digest</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(selectedLog.integrityHash);
                    notify("SHA-256 digest copied.", "info");
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                >
                  <Copy className="size-3" />
                  <span>Copy</span>
                </button>
              </div>
              <code className="block font-mono text-[10.5px] text-foreground break-all bg-card/80 rounded-lg px-2.5 py-1.5 border border-border/60">
                {selectedLog.integrityHash}
              </code>
            </div>

            {/* Structured ISO Fields */}
            <dl className="grid grid-cols-2 gap-3 text-[12px]">
              <div className="rounded-lg border border-border bg-muted/15 p-2.5">
                <dt className="text-[10.5px] text-muted-foreground flex items-center gap-1">
                  <Clock className="size-3" /> UTC Timestamp
                </dt>
                <dd className="font-mono text-[11px] font-medium text-foreground mt-0.5">
                  {selectedLog.timestamp}
                </dd>
              </div>
              <div className="rounded-lg border border-border bg-muted/15 p-2.5">
                <dt className="text-[10.5px] text-muted-foreground">Compliance Standard</dt>
                <dd className="font-medium text-[11.5px] text-foreground mt-0.5">
                  {selectedLog.isoStandard}
                </dd>
              </div>
              <div className="rounded-lg border border-border bg-muted/15 p-2.5">
                <dt className="text-[10.5px] text-muted-foreground">Actor Identity</dt>
                <dd className="font-medium text-foreground mt-0.5 truncate">{selectedLog.actorName}</dd>
                <dd className="text-[10.5px] text-muted-foreground truncate">{selectedLog.actorEmail}</dd>
              </div>
              <div className="rounded-lg border border-border bg-muted/15 p-2.5">
                <dt className="text-[10.5px] text-muted-foreground flex items-center gap-1">
                  <Globe className="size-3" /> Source IP &amp; Device
                </dt>
                <dd className="font-mono text-[11px] font-medium text-foreground mt-0.5">
                  {selectedLog.ipAddress}
                </dd>
                <dd className="text-[10.5px] text-muted-foreground flex items-center gap-1 truncate">
                  <Laptop className="size-2.5 shrink-0" />
                  <span className="truncate">{selectedLog.deviceLabel}</span>
                </dd>
              </div>
              <div className="col-span-2 rounded-lg border border-border bg-muted/15 p-2.5">
                <dt className="text-[10.5px] text-muted-foreground">Target Resource</dt>
                <dd className="font-medium text-foreground mt-0.5 break-words">
                  {selectedLog.resourceLabel}
                </dd>
                <dd className="font-mono text-[10.5px] text-muted-foreground mt-0.5">
                  Type: {selectedLog.entityType} · ID: {selectedLog.entityId}
                  {selectedLog.httpMethod && selectedLog.httpPath
                    ? ` · ${selectedLog.httpMethod} ${selectedLog.httpPath} (${selectedLog.httpStatus})`
                    : ""}
                </dd>
              </div>
            </dl>

            {/* Before / After State Diff */}
            {(selectedLog.before || selectedLog.after) && (
              <div className="space-y-2">
                <h4 className="text-[12px] font-semibold text-foreground">
                  State Transition Diff (Before → After)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedLog.before && (
                    <div className="rounded-lg border border-rose-200/70 bg-rose-50/40 p-2.5">
                      <div className="text-[10px] font-semibold uppercase text-rose-700 mb-1">
                        Before
                      </div>
                      <pre className="text-[10.5px] font-mono text-foreground whitespace-pre-wrap break-all">
                        {JSON.stringify(selectedLog.before, null, 2)}
                      </pre>
                    </div>
                  )}
                  {selectedLog.after && (
                    <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/40 p-2.5">
                      <div className="text-[10px] font-semibold uppercase text-emerald-700 mb-1">
                        After
                      </div>
                      <pre className="text-[10.5px] font-mono text-foreground whitespace-pre-wrap break-all">
                        {JSON.stringify(selectedLog.after, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Sanitized Metadata Payload */}
            {selectedLog.details && Object.keys(selectedLog.details).length > 0 && (
              <div className="space-y-1.5">
                <h4 className="text-[12px] font-semibold text-foreground">
                  Sanitized Event Payload
                </h4>
                <pre className="rounded-lg border border-border bg-muted/30 p-3 text-[10.5px] font-mono text-foreground whitespace-pre-wrap break-all max-h-56 overflow-y-auto">
                  {JSON.stringify(selectedLog.details, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
