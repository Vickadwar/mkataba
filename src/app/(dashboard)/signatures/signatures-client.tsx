"use client";

import * as React from "react";
import Link from "next/link";
import {
  FileSignature,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  X,
  Check,
  Send,
} from "lucide-react";
import {
  PageHeader,
  UnderlineTabs,
  StatusPill,
  type StatusTone,
} from "@/components/ui/compact-primitives";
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
  const [envelopes, setEnvelopes] = React.useState<SignatureEnvelopeItem[]>(initialEnvelopes);
  const [selectedId, setSelectedId] = React.useState<string>(initialEnvelopes[0]?.id || "");
  const [activeTab, setActiveTab] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [newModalOpen, setNewModalOpen] = React.useState(false);
  const [signingId, setSigningId] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);

  // Create envelope form
  const [newTitle, setNewTitle] = React.useState("");
  const [newDocName, setNewDocName] = React.useState("Agreement-Execution-Copy.pdf");
  const [signingMode, setSigningMode] = React.useState<"sequential" | "parallel">("sequential");
  const [signersList, setSignersList] = React.useState([
    { name: "", email: "", role: "Internal Signatory", order: 1 },
    { name: "", email: "", role: "Counterparty Signatory", order: 2 },
  ]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const refreshEnvelopes = async () => {
    const res = await fetch("/api/v1/signatures", { cache: "no-store" });
    const json = await res.json();
    if (json?.success && Array.isArray(json.data)) {
      setEnvelopes(json.data);
      if (json.data.length > 0 && !json.data.some((e: SignatureEnvelopeItem) => e.id === selectedId)) {
        setSelectedId(json.data[0].id);
      }
    }
  };

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return envelopes.filter((e) => {
      const matchesTab =
        activeTab === "all"
          ? true
          : activeTab === "completed"
            ? e.status === "completed" || e.status === "signed"
            : e.status !== "completed" && e.status !== "signed";
      const matchesSearch =
        !q ||
        e.contractTitle.toLowerCase().includes(q) ||
        e.counterparty.toLowerCase().includes(q) ||
        e.contractNumber.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [envelopes, activeTab, searchQuery]);

  const activeEnvelope =
    filtered.find((e) => e.id === selectedId) || filtered[0] || null;

  const pendingCount = envelopes.filter(
    (e) => e.status !== "completed" && e.status !== "signed"
  ).length;
  const completedCount = envelopes.length - pendingCount;

  const handleMarkSigned = async (envelopeId: string, signerId: string) => {
    setSigningId(signerId);
    try {
      await fetch(`/api/v1/signatures/${encodeURIComponent(envelopeId)}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signerId }),
      });
      await refreshEnvelopes();
      showToast("Signature recorded.");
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
    showToast("Signing envelope dispatched.");
  };

  return (
    <div className="w-full space-y-4 pb-8">
      <PageHeader
        title="Signatures"
        count={`${envelopes.length} envelopes`}
        subtitle="Manage multi-party signing queues in sequential or parallel order."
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

      {toast && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] font-medium text-emerald-700">
          <CheckCircle2 className="size-3.5" />
          <span>{toast}</span>
        </div>
      )}

      <UnderlineTabs
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "all", label: "All Envelopes", count: envelopes.length },
          { id: "pending", label: "Awaiting Signature", count: pendingCount },
          { id: "completed", label: "Completed", count: completedCount },
        ]}
        rightSlot={
          <div className="relative w-56">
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

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center space-y-1.5">
          <FileSignature className="size-7 text-muted-foreground mx-auto" />
          <div className="text-[13.5px] font-semibold text-foreground">No signing envelopes</div>
          <p className="text-[12px] text-muted-foreground">
            Create a new envelope or advance a contract to the Signatures stage.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left 5 cols: Floating Envelope Cards */}
          <div className="lg:col-span-5 space-y-2">
            {filtered.map((env) => {
              const isSelected = activeEnvelope?.id === env.id;
              const st = getEnvelopeStatus(env.status);
              const signedCount = env.signers.filter((s) => s.status === "signed").length;

              return (
                <button
                  key={env.id}
                  type="button"
                  onClick={() => setSelectedId(env.id)}
                  className={cn(
                    "w-full text-left rounded-xl border p-3 transition-all space-y-1.5",
                    isSelected
                      ? "border-primary bg-card shadow-[0_2px_8px_rgba(79,99,245,0.10)] ring-1 ring-primary/20"
                      : "border-border bg-card hover:border-slate-300"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-primary">
                      {env.contractNumber}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <StatusPill
                        label={env.signingMode === "parallel" ? "Parallel" : "Sequential"}
                        tone="info"
                        dot={false}
                      />
                      <StatusPill label={st.label} tone={st.tone} />
                    </div>
                  </div>

                  <div className="text-[12.5px] font-medium text-foreground truncate">
                    {env.contractTitle}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="truncate">{env.counterparty}</span>
                    <span className="tabular-nums font-medium text-foreground">
                      {signedCount}/{env.signers.length} signed
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right 7 cols: Signer Progress Inspector */}
          {activeEnvelope && (
            <div className="lg:col-span-7 rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3.5">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-medium text-primary">
                      {activeEnvelope.contractNumber}
                    </span>
                    <StatusPill
                      label={getEnvelopeStatus(activeEnvelope.status).label}
                      tone={getEnvelopeStatus(activeEnvelope.status).tone}
                    />
                  </div>
                  <h2 className="text-[15px] font-semibold text-foreground leading-snug">
                    {activeEnvelope.contractTitle}
                  </h2>
                  <p className="text-[11.5px] text-muted-foreground">
                    Document: {activeEnvelope.documentName} • Expires {activeEnvelope.expiresAt}
                  </p>
                </div>

                {activeEnvelope.agreementId && (
                  <Link
                    href={`/contracts/${activeEnvelope.agreementId}`}
                    className="inline-flex items-center gap-1 h-8 rounded-lg border border-border bg-background px-2.5 text-[12px] font-medium text-foreground hover:bg-muted shrink-0"
                  >
                    <span>Contract</span>
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                )}
              </div>

              <div className="space-y-2">
                <div className="text-[11.5px] font-semibold text-foreground">
                  Signatory Routing ({activeEnvelope.signingMode === "parallel" ? "Parallel" : "Sequential"})
                </div>
                {activeEnvelope.signers.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border p-5 text-center text-[12px] text-muted-foreground">
                    No signatories attached to this envelope yet.
                  </div>
                ) : (
                  activeEnvelope.signers.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-background/40 px-3.5 py-2.5"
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
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {s.status === "signed" ? (
                          <StatusPill label="Signed" tone="success" />
                        ) : (
                          <>
                            <StatusPill label="Pending" tone="warning" />
                            <button
                              type="button"
                              disabled={signingId === s.id}
                              onClick={() => handleMarkSigned(activeEnvelope.id, s.id)}
                              className="inline-flex items-center gap-1 h-7 rounded-md bg-primary px-2.5 text-[11px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                            >
                              <Check className="size-3" />
                              <span>{signingId === s.id ? "..." : "Record Sign"}</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* New Envelope Modal */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-xl border border-border bg-card p-5 shadow-2xl space-y-4">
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
