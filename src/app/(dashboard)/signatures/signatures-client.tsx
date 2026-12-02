"use client";

import * as React from "react";
import Link from "next/link";
import {
  FileSignature,
  Plus,
  Search,
  ArrowUpRight,
  X,
  Check,
  Send,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  UserCheck,
} from "lucide-react";
import {
  PageHeader,
  MetricStrip,
  UnderlineTabs,
  StatusPill,
  type StatusTone,
} from "@/components/ui/compact-primitives";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { useAppFeedback } from "@/components/ui/app-feedback";
import { contractUrl } from "@/lib/clean-urls";
import { cn } from "@/lib/utils";

export interface SignatureEnvelopeItem {
  id: string;
  agreementId: string;
  contractTitle: string;
  contractNumber: string;
  counterparty: string;
  documentName: string;
  signingMode: "sequential" | "parallel";
  status: string;
  createdAt: string;
  expiresAt: string;
  signers: {
    id: string;
    name: string;
    email: string;
    role: string;
    order: number;
    status: "pending" | "signed" | "declined";
    signedAt?: string;
  }[];
}

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "10", label: "10 / page" },
  { value: "20", label: "20 / page" },
  { value: "50", label: "50 / page" },
];

function getEnvelopeStatus(status: string): { label: string; tone: StatusTone } {
  if (status === "completed" || status === "signed") return { label: "Completed", tone: "success" };
  if (status === "declined" || status === "voided") return { label: "Declined", tone: "danger" };
  return { label: "Pending", tone: "warning" };
}

export function SignaturesClient({
  initialEnvelopes,
}: {
  initialEnvelopes: SignatureEnvelopeItem[];
}) {
  const { notify } = useAppFeedback();
  const [envelopes, setEnvelopes] = React.useState<SignatureEnvelopeItem[]>(initialEnvelopes);
  const [drawerEnvelopeId, setDrawerEnvelopeId] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const [newModalOpen, setNewModalOpen] = React.useState(false);
  const [signingId, setSigningId] = React.useState<string | null>(null);
  const [newTitle, setNewTitle] = React.useState("");
  const [newDocName, setNewDocName] = React.useState("Agreement-Execution-Copy.pdf");
  const [signingMode, setSigningMode] = React.useState<"sequential" | "parallel">("sequential");
  const [signersList, setSignersList] = React.useState([
    { name: "", email: "", role: "Internal Signatory", order: 1 },
    { name: "", email: "", role: "Counterparty Signatory", order: 2 },
  ]);

  const refreshEnvelopes = async () => {
    const res = await fetch("/api/v1/signatures", { cache: "no-store" });
    const json = await res.json();
    if (json?.success && Array.isArray(json.data)) {
      setEnvelopes(json.data);
    }
  };

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return envelopes.filter((e) => {
      const isDone = e.status === "completed" || e.status === "signed";
      const matchesTab =
        activeTab === "all" ? true : activeTab === "completed" ? isDone : !isDone;
      const matchesSearch =
        !q ||
        e.contractTitle.toLowerCase().includes(q) ||
        e.counterparty.toLowerCase().includes(q) ||
        e.contractNumber.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [envelopes, activeTab, searchQuery]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery]);

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginated = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const drawerEnvelope = React.useMemo(
    () => envelopes.find((e) => e.id === drawerEnvelopeId) || null,
    [envelopes, drawerEnvelopeId]
  );

  const pendingCount = envelopes.filter(
    (e) => e.status !== "completed" && e.status !== "signed"
  ).length;
  const completedCount = envelopes.length - pendingCount;
  const pendingSignersTotal = envelopes.reduce(
    (sum, e) => sum + e.signers.filter((s) => s.status !== "signed").length,
    0
  );

  const handleMarkSigned = async (envelopeId: string, signerId: string) => {
    setSigningId(signerId);
    try {
      await fetch(`/api/v1/signatures/${encodeURIComponent(envelopeId)}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signerId }),
      });
      await refreshEnvelopes();
      notify("Signature recorded and audit seal updated.", "success");
    } catch {
      notify("Unable to record signature.", "error");
    } finally {
      setSigningId(null);
    }
  };

  const handleCreateEnvelope = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await fetch("/api/v1/signatures", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle.trim(),
        documentName: newDocName.trim() || "Agreement.pdf",
        signingMode,
        signers: signersList.filter((s) => s.name.trim() && s.email.trim()),
      }),
    });
    await refreshEnvelopes();
    setNewModalOpen(false);
    setNewTitle("");
    notify("Signing envelope dispatched to signatories.", "success");
  };

  return (
    <div className="w-full space-y-4 pb-8">
      <PageHeader
        title="Signatures"
        count={`${envelopes.length} envelopes`}
        subtitle="Track multi-party execution packets, signer progress, and digital certificates."
        actions={
          <button
            type="button"
            onClick={() => setNewModalOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 shadow-2xs"
          >
            <Plus className="size-3.5" />
            <span>New Envelope</span>
          </button>
        }
      />

      <MetricStrip
        items={[
          { label: "Total Envelopes", value: envelopes.length, subtext: "Active execution packets" },
          { label: "Awaiting Signature", value: pendingCount, subtext: `${pendingSignersTotal} pending signer(s)`, tone: pendingCount > 0 ? "warning" : "default" },
          { label: "Completed & Sealed", value: completedCount, subtext: "Fully executed agreements", tone: "success" },
          { label: "Completion Rate", value: `${envelopes.length ? Math.round((completedCount / envelopes.length) * 100) : 0}%`, subtext: "Across current entity scope", tone: "primary" },
        ]}
      />

      <UnderlineTabs
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "all", label: "All Envelopes", count: envelopes.length },
          { id: "pending", label: "Awaiting Signature", count: pendingCount },
          { id: "completed", label: "Completed", count: completedCount },
        ]}
        rightSlot={
          <div className="relative w-56 sm:w-64">
            <Search className="absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search envelopes..."
              className="w-full h-7 rounded-lg border border-border bg-card pl-8 pr-2.5 text-[12px] outline-none focus:border-primary"
            />
          </div>
        }
      />

      {/* Brand-New Elevated Full-Width Executive Table */}
      <div className="rounded-xl border border-border bg-card shadow-[0_1px_3px_rgba(16,24,40,0.04)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-[11px] font-medium text-muted-foreground">
                <th className="px-4 py-2.5">Envelope &amp; Agreement</th>
                <th className="px-3 py-2.5">Counterparty</th>
                <th className="px-3 py-2.5">Signer Progress</th>
                <th className="px-3 py-2.5">Routing</th>
                <th className="px-3 py-2.5">Expires</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/80">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center space-y-1.5">
                    <FileSignature className="size-7 text-muted-foreground mx-auto" />
                    <div className="text-[13px] font-medium text-foreground">
                      No signing envelopes found
                    </div>
                    <p className="text-[12px] text-muted-foreground">
                      Create an envelope or advance a contract to the signature stage.
                    </p>
                  </td>
                </tr>
              ) : (
                paginated.map((env) => {
                  const st = getEnvelopeStatus(env.status);
                  const signedCount = env.signers.filter((s) => s.status === "signed").length;
                  const pct = env.signers.length
                    ? Math.round((signedCount / env.signers.length) * 100)
                    : 0;

                  return (
                    <tr
                      key={env.id}
                      onClick={() => setDrawerEnvelopeId(env.id)}
                      className="hover:bg-muted/30 cursor-pointer transition-colors group"
                    >
                      <td className="px-4 py-3 max-w-[280px]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                            <FileCheck2 className="size-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-medium text-foreground truncate group-hover:text-primary transition-colors">
                              {env.contractTitle}
                            </div>
                            <div className="text-[11px] text-muted-foreground font-mono truncate">
                              {env.contractNumber} • {env.documentName}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3 text-[12px] text-foreground max-w-[170px] truncate">
                        {env.counterparty}
                      </td>

                      <td className="px-3 py-3 min-w-[175px]">
                        <div className="flex items-center gap-3">
                          {/* Overlapping Initials Avatar Stack */}
                          <div className="flex items-center -space-x-2 shrink-0">
                            {env.signers.slice(0, 4).map((s, idx) => {
                              const initials = s.name
                                .trim()
                                .split(/\s+/)
                                .map((part) => part[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase();
                              const isSigned = s.status === "signed";
                              const avatarPalettes = [
                                "bg-indigo-100 text-indigo-700",
                                "bg-sky-100 text-sky-700",
                                "bg-violet-100 text-violet-700",
                                "bg-teal-100 text-teal-700",
                              ];
                              return (
                                <div
                                  key={s.id}
                                  title={`${s.name} (${s.role}) — ${isSigned ? "Signed" : "Pending"}`}
                                  className={cn(
                                    "relative flex size-7 items-center justify-center rounded-full text-[10px] font-semibold ring-2 ring-card transition-transform hover:z-10 hover:scale-110",
                                    isSigned
                                      ? "bg-emerald-100 text-emerald-800"
                                      : avatarPalettes[idx % avatarPalettes.length]
                                  )}
                                >
                                  <span>{initials || "?"}</span>
                                  <span
                                    className={cn(
                                      "absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-card",
                                      isSigned ? "bg-emerald-500" : "bg-amber-400"
                                    )}
                                  />
                                </div>
                              );
                            })}
                            {env.signers.length > 4 && (
                              <div
                                title={env.signers
                                  .slice(4)
                                  .map((s) => `${s.name} (${s.status})`)
                                  .join(", ")}
                                className="relative flex size-7 items-center justify-center rounded-full bg-muted text-foreground text-[10px] font-semibold ring-2 ring-card"
                              >
                                +{env.signers.length - 4}
                              </div>
                            )}
                          </div>

                          {/* Compact Ratio & Mini Progress Bar */}
                          <div className="min-w-[66px] space-y-1">
                            <div className="text-[11px] font-medium text-foreground tabular-nums leading-none">
                              {signedCount}/{env.signers.length}{" "}
                              <span className="text-[10px] text-muted-foreground font-normal">
                                signed
                              </span>
                            </div>
                            <div className="h-1 w-16 rounded-full bg-muted overflow-hidden">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-all",
                                  pct === 100 ? "bg-emerald-500" : "bg-primary"
                                )}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <StatusPill
                          label={env.signingMode === "parallel" ? "Parallel" : "Sequential"}
                          tone="info"
                          dot={false}
                        />
                      </td>

                      <td className="px-3 py-3 text-[11.5px] text-muted-foreground tabular-nums whitespace-nowrap">
                        {env.expiresAt}
                      </td>

                      <td className="px-3 py-3">
                        <StatusPill label={st.label} tone={st.tone} />
                      </td>

                      <td className="px-3 py-3 text-right">
                        <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary">
                          <span>Manage</span>
                          <ChevronRight className="size-3.5" />
                        </span>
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
            Showing {totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
            {Math.min(currentPage * pageSize, totalItems)} of {totalItems} envelopes
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-28">
              <ModernSelect
                value={String(pageSize)}
                onChange={(v) => {
                  setPageSize(Number(v));
                  setCurrentPage(1);
                }}
                options={PAGE_SIZE_OPTIONS}
                size="compact"
              />
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="rounded-md border border-border p-1 hover:bg-muted disabled:opacity-40"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <span className="px-2 font-medium text-foreground tabular-nums">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-md border border-border p-1 hover:bg-muted disabled:opacity-40"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Sleek Right Slide-Over Drawer for Envelope Inspection & Signing */}
      {drawerEnvelope && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setDrawerEnvelopeId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-card border-l border-border shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-medium text-primary">
                    {drawerEnvelope.contractNumber}
                  </span>
                  <StatusPill
                    label={getEnvelopeStatus(drawerEnvelope.status).label}
                    tone={getEnvelopeStatus(drawerEnvelope.status).tone}
                  />
                </div>
                <h2 className="text-[14.5px] font-semibold text-foreground leading-snug">
                  {drawerEnvelope.contractTitle}
                </h2>
                <p className="text-[11.5px] text-muted-foreground">
                  {drawerEnvelope.counterparty} • {drawerEnvelope.documentName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerEnvelopeId(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/40 border border-border/70 p-3 text-[12px]">
                <div>
                  <div className="text-[11px] text-muted-foreground">Signing Order</div>
                  <div className="font-medium text-foreground capitalize mt-0.5">
                    {drawerEnvelope.signingMode}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">Expires</div>
                  <div className="font-medium text-foreground tabular-nums mt-0.5">
                    {drawerEnvelope.expiresAt}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-[12px] font-semibold text-foreground flex items-center gap-1.5">
                  <UserCheck className="size-3.5 text-primary" />
                  <span>Signatories ({drawerEnvelope.signers.length})</span>
                </div>

                {drawerEnvelope.signers.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-6 text-center text-[12px] text-muted-foreground">
                    No signatories configured yet.
                  </div>
                ) : (
                  drawerEnvelope.signers.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-border bg-background/60 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-[11px] font-semibold">
                          {s.order}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-medium text-foreground truncate">
                            {s.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            {s.role} • {s.email}
                          </div>
                          {s.signedAt && (
                            <div className="text-[10.5px] text-emerald-600 mt-0.5">
                              Signed {s.signedAt}
                            </div>
                          )}
                        </div>
                      </div>

                      {s.status === "signed" ? (
                        <StatusPill label="Signed" tone="success" />
                      ) : (
                        <button
                          type="button"
                          disabled={signingId === s.id}
                          onClick={() => handleMarkSigned(drawerEnvelope.id, s.id)}
                          className="inline-flex items-center gap-1 h-7 rounded-lg bg-primary px-2.5 text-[11px] font-medium text-primary-foreground hover:bg-primary/90 shrink-0 disabled:opacity-50"
                        >
                          <Check className="size-3" />
                          <span>{signingId === s.id ? "..." : "Sign"}</span>
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-border flex items-center justify-between">
              <button
                type="button"
                onClick={() => setDrawerEnvelopeId(null)}
                className="h-8 rounded-lg border border-border px-3 text-[12px] font-medium hover:bg-muted"
              >
                Close
              </button>
              {drawerEnvelope.agreementId && (
                <Link
                  href={contractUrl({ id: drawerEnvelope.agreementId, contractNumber: drawerEnvelope.contractNumber })}
                  className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3.5 text-[12px] font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <span>Open Full Contract</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Envelope Modal */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-foreground">New Signing Envelope</h3>
              <button type="button" onClick={() => setNewModalOpen(false)} className="p-1 text-muted-foreground">
                <X className="size-4" />
              </button>
            </div>
            <form onSubmit={handleCreateEnvelope} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">Envelope Title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Master Services Agreement — Execution Copy"
                  className="w-full h-8 rounded-lg border border-border bg-background px-3 text-[12px] outline-none focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">Document Filename</label>
                  <input
                    type="text"
                    value={newDocName}
                    onChange={(e) => setNewDocName(e.target.value)}
                    className="w-full h-8 rounded-lg border border-border bg-background px-3 text-[12px] outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">Routing Order</label>
                  <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted/40 p-0.5 h-8">
                    {(["sequential", "parallel"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSigningMode(m)}
                        className={cn(
                          "rounded-md text-[11px] font-medium capitalize",
                          signingMode === m ? "bg-card text-primary shadow-2xs" : "text-muted-foreground"
                        )}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-medium text-muted-foreground">Signatories</label>
                  <button
                    type="button"
                    onClick={() =>
                      setSignersList((p) => [
                        ...p,
                        { name: "", email: "", role: "Authorized Signer", order: p.length + 1 },
                      ])
                    }
                    className="text-[11px] font-medium text-primary hover:underline"
                  >
                    + Add Signer
                  </button>
                </div>
                {signersList.map((s, idx) => (
                  <div key={idx} className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={s.name}
                      onChange={(e) =>
                        setSignersList((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                        )
                      }
                      className="h-8 rounded-lg border border-border bg-background px-2.5 text-[12px]"
                    />
                    <input
                      type="email"
                      placeholder="Email Address"
                      value={s.email}
                      onChange={(e) =>
                        setSignersList((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, email: e.target.value } : row))
                        )
                      }
                      className="h-8 rounded-lg border border-border bg-background px-2.5 text-[12px]"
                    />
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setNewModalOpen(false)}
                  className="h-8 rounded-lg border border-border px-3 text-[12px] font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-4 text-[12px] font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <Send className="size-3.5" />
                  <span>Send Envelope</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
