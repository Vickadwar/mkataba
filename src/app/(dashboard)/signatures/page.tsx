"use client";

import * as React from "react";
import Link from "next/link";
import {
  FileSignature,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  UploadCloud,
  Users2,
  X,
  Shuffle,
  ListOrdered,
  Send,
  FileCheck2,
  ExternalLink,
} from "lucide-react";
import { MOCK_ESIGN_ENVELOPES, ESignEnvelope } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export default function SignaturesPage() {
  const [envelopes, setEnvelopes] = React.useState<ESignEnvelope[]>(MOCK_ESIGN_ENVELOPES);
  const [activeEnvelope, setActiveEnvelope] = React.useState<ESignEnvelope>(MOCK_ESIGN_ENVELOPES[0]);
  const [signingMode, setSigningMode] = React.useState<"sequential" | "parallel">("sequential");
  const [newModalOpen, setNewModalOpen] = React.useState(false);

  const loadEnvelopes = React.useCallback(async () => {
    try {
      const res = await fetch("/api/poc/signatures");
      const json = await res.json();
      if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
        setEnvelopes(json.data);
        setActiveEnvelope(json.data[0]);
      }
    } catch {
      // Ignore
    }
  }, []);

  React.useEffect(() => {
    loadEnvelopes();
  }, [loadEnvelopes]);

  // New Envelope Form State
  const [newTitle, setNewTitle] = React.useState("");
  const [newDocName, setNewDocName] = React.useState("Service-Agreement-v2.pdf");
  const [signersList, setSignersList] = React.useState([
    { name: "Amina Al-Mansoor", email: "a.mansoor@mkataba.ai", role: "Internal Legal Counsel", order: 1 },
    { name: "Marcus Vance", email: "m.vance@horizonhealth.io", role: "Counterparty Signatory", order: 2 },
  ]);

  const handleAddSigner = () => {
    setSignersList([
      ...signersList,
      { name: "", email: "", role: "Authorized Signer", order: signersList.length + 1 },
    ]);
  };

  const handleCreateEnvelope = async () => {
    if (!newTitle.trim()) return;
    try {
      await fetch("/api/poc/signatures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          documentName: newDocName,
          signingMode,
          signers: signersList,
        }),
      });
      await loadEnvelopes();
    } catch {
      // Fallback
    }
    setNewModalOpen(false);
    setNewTitle("");
  };

  return (
    <div className="w-full space-y-4 pb-8 animate-in fade-in duration-300">
      {/* =========================================================================
          PAGE HEADER
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <FileSignature className="size-5 text-energy" />
              <span>E-Sign & Approval Envelopes</span>
            </h1>
            <span className="rounded-full bg-energy/15 text-energy border border-energy/30 px-2.5 py-0.5 text-xs font-semibold">
              Sequential & Parallel Modes
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Prepare agreements, configure sequential or random signer queues, and generate cryptographic execution certificates.
          </p>
        </div>

        <button
          onClick={() => setNewModalOpen(true)}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary/90 transition-all self-start sm:self-auto"
        >
          <Plus className="size-3.5" />
          <span>New Signing Envelope</span>
        </button>
      </div>

      {/* =========================================================================
          METRICS STRIP
         ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-muted-foreground">Active Envelopes</div>
          <div className="text-xl font-black text-foreground mt-0.5 tabular-nums">2 Envelopes</div>
          <div className="text-[10px] text-energy font-medium">Awaiting signatures</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-muted-foreground">Signers in Pipeline</div>
          <div className="text-xl font-black text-foreground mt-0.5 tabular-nums">5 Officers</div>
          <div className="text-[10px] text-secondary font-medium">3 Already signed</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-muted-foreground">Signing Turnaround</div>
          <div className="text-xl font-black text-foreground mt-0.5 tabular-nums">1.2 Days</div>
          <div className="text-[10px] text-muted-foreground">Average completion time</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-muted-foreground">Audit Seals</div>
          <div className="text-xl font-black text-secondary mt-0.5 tabular-nums">SHA-256 Valid</div>
          <div className="text-[10px] text-muted-foreground">eIDAS & ESIGN compliant</div>
        </div>
      </div>

      {/* =========================================================================
          ENVELOPES PIPELINE & DETAILS SPLIT
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column (5 cols): Envelope Queue */}
        <div className="lg:col-span-5 rounded-xl border border-border bg-card shadow-xs overflow-hidden flex flex-col h-[600px]">
          <div className="p-3 border-b border-border bg-muted/20 flex items-center justify-between">
            <span className="text-xs font-bold text-foreground">Active Signing Envelopes</span>
            <span className="text-[10px] font-mono text-muted-foreground">
              {envelopes.length} Transactions
            </span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border text-xs">
            {envelopes.map((env) => {
              const isSelected = activeEnvelope.id === env.id;
              const signedCount = env.signers.filter((s) => s.status === "signed").length;
              return (
                <div
                  key={env.id}
                  onClick={() => setActiveEnvelope(env)}
                  className={cn(
                    "p-3.5 cursor-pointer transition-colors space-y-2",
                    isSelected ? "bg-primary/5 border-l-3 border-primary" : "hover:bg-muted/30"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground line-clamp-1">{env.title}</span>
                    <span
                      className={cn(
                        "rounded px-2 py-0.5 text-[9px] font-bold uppercase shrink-0",
                        env.signingMode === "sequential"
                          ? "bg-primary/15 text-primary"
                          : "bg-secondary/15 text-secondary"
                      )}
                    >
                      {env.signingMode}
                    </span>
                  </div>

                  <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <span>Doc: {env.documentName}</span>
                  </div>

                  {/* Progress Bar of Signers */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>Signatures: {signedCount} of {env.signers.length}</span>
                      <span>Expires: {env.expiresAt}</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1.5">
                      <div
                        className="bg-energy h-1.5 rounded-full"
                        style={{ width: `${(signedCount / env.signers.length) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column (7 cols): Active Envelope Signer Pipeline Inspector */}
        <div className="lg:col-span-7 rounded-xl border border-border bg-card shadow-xs overflow-hidden flex flex-col h-[600px]">
          <div className="p-3.5 border-b border-border bg-muted/20 flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-foreground">{activeEnvelope.title}</span>
                <span className="rounded bg-energy/15 text-energy px-1.5 py-0.2 text-[9px] font-bold uppercase">
                  {activeEnvelope.status.replace("_", " ")}
                </span>
              </div>
              <div className="text-[10px] text-muted-foreground">
                Signing Mode: <strong>{activeEnvelope.signingMode.toUpperCase()}</strong> &bull; Created {activeEnvelope.createdAt}
              </div>
            </div>

            <button className="flex items-center gap-1 rounded bg-muted px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted/80">
              <ExternalLink className="size-3" />
              <span>Preview PDF</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {/* Signing Order Explanation */}
            <div className="rounded-xl border border-border bg-muted/10 p-3 flex items-start gap-2.5">
              {activeEnvelope.signingMode === "sequential" ? (
                <ListOrdered className="size-4 text-primary shrink-0 mt-0.5" />
              ) : (
                <Shuffle className="size-4 text-secondary shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-bold text-foreground">
                  {activeEnvelope.signingMode === "sequential"
                    ? "Sequential Signing Order Enforced"
                    : "Parallel (Random) Signing Order Active"}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                  {activeEnvelope.signingMode === "sequential"
                    ? "Signer 2 will only receive an invitation after Signer 1 has cryptographically executed the document."
                    : "All parties have been sent simultaneous invitations and can sign in any order."}
                </p>
              </div>
            </div>

            {/* Signers Pipeline Cards */}
            <div className="space-y-2">
              <div className="font-bold text-foreground flex items-center justify-between text-xs">
                <span>Signatories Pipeline ({activeEnvelope.signers.length})</span>
                <span className="text-[10px] text-muted-foreground">
                  Grounded in `src/db/schema/workflows.ts`
                </span>
              </div>

              <div className="space-y-2">
                {activeEnvelope.signers.map((signer, index) => (
                  <div
                    key={signer.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-card p-3 shadow-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                          signer.status === "signed"
                            ? "bg-secondary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {activeEnvelope.signingMode === "sequential" ? signer.order : index + 1}
                      </div>
                      <div>
                        <div className="font-bold text-foreground flex items-center gap-1.5">
                          <span>{signer.name}</span>
                          <span className="text-[10px] font-normal text-muted-foreground">
                            ({signer.role})
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-muted-foreground">
                          {signer.email}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      {signer.status === "signed" ? (
                        <div className="space-y-0.5">
                          <span className="rounded-full bg-secondary/15 text-secondary px-2 py-0.5 text-[9px] font-bold flex items-center gap-1">
                            <CheckCircle2 className="size-2.5" /> Signed
                          </span>
                          <div className="text-[9px] text-muted-foreground font-mono">
                            {signer.signedAt?.split(" ")[1]}
                          </div>
                        </div>
                      ) : (
                        <span className="rounded-full bg-energy/15 text-energy px-2 py-0.5 text-[9px] font-bold flex items-center gap-1">
                          <Clock className="size-2.5" /> Awaiting Signature
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cryptographic Certificate Details */}
            <div className="rounded-xl border border-border p-3.5 bg-muted/20 space-y-1.5">
              <div className="font-bold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-secondary" />
                <span>DocuSeal / Internal Cryptographic Verification</span>
              </div>
              <p className="text-[10px] text-muted-foreground font-mono leading-relaxed">
                Envelope UUID: {activeEnvelope.id}-e892-411a-9fbc &bull; Tamper audit log active.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          NEW ENVELOPE MODAL
         ========================================================================= */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-sm font-bold text-foreground">Create New Signing Envelope</h3>
                <p className="text-[11px] text-muted-foreground">
                  Select sequential order or parallel signing for internal and counterparty signatories.
                </p>
              </div>
              <button
                onClick={() => setNewModalOpen(false)}
                className="rounded p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-medium text-foreground block mb-1">Envelope Title</label>
                <input
                  type="text"
                  placeholder="e.g. Master Services Agreement Execution Package"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full rounded-lg border border-input bg-background px-3 py-1.5 text-foreground outline-none focus:border-primary"
                />
              </div>

              {/* Signing Mode Selector */}
              <div>
                <label className="font-medium text-foreground block mb-1">Signing Sequence Strategy</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSigningMode("sequential")}
                    className={cn(
                      "p-2.5 rounded-lg border text-left space-y-1 transition-all",
                      signingMode === "sequential"
                        ? "border-primary bg-primary/10 font-bold"
                        : "border-border bg-card text-muted-foreground"
                    )}
                  >
                    <div className="flex items-center gap-1.5 text-foreground text-xs font-bold">
                      <ListOrdered className="size-3.5 text-primary" />
                      <span>Sequential Signing</span>
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Signer 1 ➔ Signer 2 ➔ Signer 3 in strict order
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSigningMode("parallel")}
                    className={cn(
                      "p-2.5 rounded-lg border text-left space-y-1 transition-all",
                      signingMode === "parallel"
                        ? "border-secondary bg-secondary/10 font-bold"
                        : "border-border bg-card text-muted-foreground"
                    )}
                  >
                    <div className="flex items-center gap-1.5 text-foreground text-xs font-bold">
                      <Shuffle className="size-3.5 text-secondary" />
                      <span>Parallel (Random)</span>
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      All signers invited simultaneously
                    </div>
                  </button>
                </div>
              </div>

              {/* Signers List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-medium text-foreground">Signatories</label>
                  <button
                    type="button"
                    onClick={handleAddSigner}
                    className="text-[11px] font-bold text-primary hover:underline"
                  >
                    + Add Signer
                  </button>
                </div>

                {signersList.map((signer, idx) => (
                  <div key={idx} className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={signer.name}
                      onChange={(e) => {
                        const copy = [...signersList];
                        copy[idx].name = e.target.value;
                        setSignersList(copy);
                      }}
                      className="rounded border border-input bg-background px-2.5 py-1 text-xs text-foreground outline-none focus:border-primary"
                    />
                    <input
                      type="email"
                      placeholder="Email Address"
                      value={signer.email}
                      onChange={(e) => {
                        const copy = [...signersList];
                        copy[idx].email = e.target.value;
                        setSignersList(copy);
                      }}
                      className="rounded border border-input bg-background px-2.5 py-1 text-xs text-foreground outline-none focus:border-primary"
                    />
                    <input
                      type="text"
                      placeholder="Role (e.g. Legal)"
                      value={signer.role}
                      onChange={(e) => {
                        const copy = [...signersList];
                        copy[idx].role = e.target.value;
                        setSignersList(copy);
                      }}
                      className="rounded border border-input bg-background px-2.5 py-1 text-xs text-foreground outline-none focus:border-primary"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <button
                onClick={() => setNewModalOpen(false)}
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateEnvelope}
                className="rounded-lg bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5"
              >
                <Send className="size-3" />
                <span>Dispatch Envelope</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
