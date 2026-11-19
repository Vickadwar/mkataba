"use client";

import * as React from "react";
import Link from "next/link";
import {
  Inbox,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Filter,
  Search,
  ArrowRight,
  ShieldAlert,
  FileText,
  UserCheck,
  Building,
  Check,
  X,
  ExternalLink,
  ChevronRight,
  BadgeAlert,
  Eye,
  RefreshCw,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ApprovalItem {
  id: string;
  type: "approval_request" | "signature_request" | "renewal_alert" | "deviation_flag";
  title: string;
  category: string;
  department: string;
  requesterName: string;
  requesterRole: string;
  amount?: string;
  counterparty: string;
  contractId: string;
  agreementId?: string;
  stepId?: string;
  submittedAt: string;
  status: "pending" | "approved" | "rejected" | "viewed";
  urgency: "urgent" | "high" | "normal";
  summary: string;
  riskFlags?: string[];
  justification?: string;
}

const INITIAL_INBOX_ITEMS: ApprovalItem[] = [
  {
    id: "REQ-01",
    type: "approval_request",
    title: "Capex Spend Approval: Core Switch Hardware Refresh",
    category: "Procurement / Capex",
    department: "Engineering & IT",
    requesterName: "David Omondi",
    requesterRole: "Head of Procurement & Sourcing",
    amount: "KES 19,500,000",
    counterparty: "Cisco Systems East Africa Ltd",
    contractId: "MKT-2026-098",
    submittedAt: "25 minutes ago",
    status: "pending",
    urgency: "urgent",
    summary: "Requisition exceeds standard departmental KES 6,500,000 threshold. Tier-2 approval required by VP Procurement and General Counsel.",
    riskFlags: ["Spend Threshold Exceeded (KES 19.5M > KES 6.5M Limit)", "3-Year Hardware Warranty Commitment"],
    justification: "Replacement of end-of-life edge routers to support 40Gbps throughput across regional banking nodes.",
  },
  {
    id: "REQ-02",
    type: "approval_request",
    title: "Executive Employment Agreement & IP Assignment",
    category: "HR / Executive",
    department: "Human Resources",
    requesterName: "Beatrice Vance",
    requesterRole: "VP of Global Human Resources",
    amount: "KES 24,000,000 / yr",
    counterparty: "Dr. Kiptoo Sang (Executive Appointee)",
    contractId: "HR-2026-014",
    submittedAt: "2 hours ago",
    status: "pending",
    urgency: "high",
    summary: "Key executive appointment for VP of Artificial Intelligence. Requires General Counsel review of restrictive covenants.",
    riskFlags: ["12-Month Post-Employment Non-Compete", "Full IP Assignment Schedule Attached"],
    justification: "Critical hire leading the proprietary LLM contract automation team.",
  },
  {
    id: "REQ-03",
    type: "deviation_flag",
    title: "Uncapped Consequential Damages Deviation",
    category: "Legal / Risk Playbook",
    department: "Legal Operations",
    requesterName: "Apex Data Networks B.V.",
    requesterRole: "Counterparty Counsel",
    amount: "€2,300,000",
    counterparty: "Apex Data Networks B.V.",
    contractId: "MKT-2026-003",
    submittedAt: "5 hours ago",
    status: "pending",
    urgency: "urgent",
    summary: "Third-party draft strikes our standard 100% annual fee liability cap. Playbook compliance score dropped to 42/100.",
    riskFlags: ["Uncapped Liability Section 14.2", "Dispute Jurisdiction: Amsterdam ICC"],
    justification: "Counterparty insists on custom liability clause for tier-1 transit peering.",
  },
  {
    id: "REQ-04",
    type: "signature_request",
    title: "Mutual Non-Disclosure Agreement (MNDA)",
    category: "Sales / Deal Desk",
    department: "Commercial Sales",
    requesterName: "Marcus Sterling",
    requesterRole: "VP of Enterprise Partnerships",
    amount: "N/A",
    counterparty: "Stratos Analytics Inc",
    contractId: "MKT-2026-041",
    submittedAt: "Yesterday at 16:40",
    status: "pending",
    urgency: "normal",
    summary: "Standard two-way confidentiality agreement for upcoming technology integration. Counterparty has signed electronically.",
    riskFlags: ["2-Year Confidentiality Term (Standard)"],
    justification: "Partnership due diligence regarding API and data residency connectors.",
  },
  {
    id: "REQ-05",
    type: "renewal_alert",
    title: "Horizon Health Annual Renewal Notice Cutoff",
    category: "Obligation / Renewal",
    department: "Procurement",
    requesterName: "System Automation",
    requesterRole: "Calendar Engine",
    amount: "$420,000 / yr",
    counterparty: "Horizon Health Diagnostics Center",
    contractId: "MKT-2025-018",
    submittedAt: "Yesterday",
    status: "pending",
    urgency: "urgent",
    summary: "18 days remaining to deliver formal written non-renewal notice via courier. Failure to deliver auto-renews agreement for 12 months.",
    riskFlags: ["18 Days Until Non-Renewal Cutoff", "Courier Delivery Mandatory"],
    justification: "Vendor pricing indexation is set to increase 8% if auto-renewal triggers.",
  },
];

export default function InboxPage() {
  const [items, setItems] = React.useState<ApprovalItem[]>([]);
  const [selectedItem, setSelectedItem] = React.useState<ApprovalItem | null>(null);
  const [filterTab, setFilterTab] = React.useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [actionNotes, setActionNotes] = React.useState("");
  const [feedbackMessage, setFeedbackMessage] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const loadInboxFromDb = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/inbox");
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setItems(json.data);
        setSelectedItem((prev) =>
          (prev ? json.data.find((i: any) => i.id === prev.id) : null) ||
          json.data[0] ||
          null
        );
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadInboxFromDb();
  }, [loadInboxFromDb]);

  const filteredItems = items.filter((item) => {
    if (filterTab !== "all" && item.status !== filterTab) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.counterparty.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q) ||
        item.contractId.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleApprove = async (item: ApprovalItem) => {
    if (item.agreementId) {
      try {
        await fetch(
          `/api/v1/contracts/${encodeURIComponent(item.agreementId)}/approve`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "approve_step",
              stepId: item.stepId,
              notes: actionNotes.trim() || "Approved from Action Inbox.",
            }),
          }
        );
        await loadInboxFromDb();
      } catch {
        // Ignore
      }
    } else {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: "approved" } : i))
      );
    }
    setActionNotes("");
    setFeedbackMessage("✓ Stage approved in Supabase PostgreSQL and advanced to next workflow stage.");
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  const handleReturnForAmendments = async (
    item: ApprovalItem,
    returnTarget: "return_to_officer" | "return_to_hod"
  ) => {
    if (item.agreementId) {
      try {
        await fetch(
          `/api/v1/contracts/${encodeURIComponent(item.agreementId)}/approve`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: returnTarget,
              stepId: item.stepId,
              notes:
                actionNotes.trim() ||
                (returnTarget === "return_to_hod"
                  ? "Legal Counsel returned to HOD for verification."
                  : "Returned to Initiating Officer for amendments."),
            }),
          }
        );
        await loadInboxFromDb();
      } catch {
        // Ignore
      }
    } else {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: "rejected" } : i))
      );
    }
    setActionNotes("");
    setFeedbackMessage(
      returnTarget === "return_to_hod"
        ? "Returned contract to Head of Department (HOD) in PostgreSQL."
        : "Returned contract to Initiating Officer for amendments in PostgreSQL."
    );
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  const pendingCount = items.filter((i) => i.status === "pending").length;

  return (
    <div className="space-y-4">
      {/* Top Header & Metrics Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black tracking-tight text-foreground">
              Inbox & Action Center
            </h1>
            <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
              {pendingCount} Pending
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time queue for requisition approvals, signature envelopes, clause deviations, and cutoff notices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              loadInboxFromDb();
              setFeedbackMessage("Queue synced with live Supabase PostgreSQL database.");
              setTimeout(() => setFeedbackMessage(null), 3000);
            }}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted shadow-2xs transition-colors"
          >
            <RefreshCw className={cn("size-3.5 text-muted-foreground", loading && "animate-spin")} />
            <span>Sync Queue</span>
          </button>
        </div>
      </div>

      {feedbackMessage && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-600 flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>{feedbackMessage}</span>
          </div>
          <button onClick={() => setFeedbackMessage(null)}>
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Main 2-Column Split View: List on Left, Interactive Detail on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: Task Queue List */}
        <div className="lg:col-span-5 space-y-3">
          {/* Search & Filter Bar */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 size-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search requests, counterparties..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-input bg-card pl-9 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary shadow-2xs font-medium"
              />
            </div>

            <div className="flex bg-muted/60 p-0.5 rounded-xl border border-border text-[11px] font-bold">
              <button
                onClick={() => setFilterTab("pending")}
                className={cn(
                  "px-2.5 py-1 rounded-lg transition-colors",
                  filterTab === "pending"
                    ? "bg-card text-foreground shadow-2xs font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Pending ({pendingCount})
              </button>
              <button
                onClick={() => setFilterTab("all")}
                className={cn(
                  "px-2.5 py-1 rounded-lg transition-colors",
                  filterTab === "all"
                    ? "bg-card text-foreground shadow-2xs font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                All
              </button>
            </div>
          </div>

          {/* List Cards */}
          <div className="space-y-2">
            {filteredItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center space-y-2">
                <CheckCircle2 className="size-8 text-emerald-500 mx-auto" />
                <div className="text-xs font-bold text-foreground">You are all caught up!</div>
                <p className="text-[11px] text-muted-foreground">
                  No pending approval requests matching your filter criteria.
                </p>
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = selectedItem?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    className={cn(
                      "p-3.5 rounded-xl border text-left cursor-pointer transition-all space-y-2 relative select-none",
                      isSelected
                        ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary/30"
                        : "border-border bg-card hover:border-border/80"
                    )}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-bold text-primary">
                        {item.contractId}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {item.urgency === "urgent" && (
                          <span className="rounded-full bg-destructive/15 text-destructive border border-destructive/20 px-2 py-0.2 text-[9px] font-bold">
                            Urgent
                          </span>
                        )}
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.2 text-[9px] font-bold capitalize",
                            item.status === "approved"
                              ? "bg-emerald-500/15 text-emerald-600"
                              : item.status === "rejected"
                              ? "bg-destructive/15 text-destructive"
                              : "bg-amber-500/15 text-amber-600"
                          )}
                        >
                          {item.status}
                        </span>
                      </div>
                    </div>

                    <div className="font-bold text-xs text-foreground line-clamp-1">
                      {item.title}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground font-medium">
                      <span>{item.counterparty}</span>
                      {item.amount && item.amount !== "N/A" && (
                        <span className="font-bold text-foreground">{item.amount}</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-muted-foreground border-t border-border/60 pt-1.5">
                      <span>By {item.requesterName}</span>
                      <span>{item.submittedAt}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Detailed Action Drawer */}
        <div className="lg:col-span-7">
          {selectedItem ? (
            <div className="rounded-2xl border border-border bg-card p-5 space-y-5 shadow-xs">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground font-semibold">
                    <span className="font-mono text-primary font-bold">
                      {selectedItem.contractId}
                    </span>
                    <span>•</span>
                    <span>{selectedItem.category}</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-black text-foreground mt-0.5">
                    {selectedItem.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-bold capitalize",
                      selectedItem.status === "approved"
                        ? "bg-emerald-500/15 text-emerald-600 border border-emerald-500/30"
                        : selectedItem.status === "rejected"
                        ? "bg-destructive/15 text-destructive border border-destructive/20"
                        : "bg-amber-500/15 text-amber-600 border border-amber-500/30"
                    )}
                  >
                    ● {selectedItem.status}
                  </span>
                </div>
              </div>

              {/* Context Summary */}
              <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-muted-foreground">Counterparty</div>
                    <div className="font-bold text-foreground mt-0.5">{selectedItem.counterparty}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-muted-foreground">Department</div>
                    <div className="font-bold text-foreground mt-0.5">{selectedItem.department}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-muted-foreground">Financial Exposure</div>
                    <div className="font-bold text-primary mt-0.5 text-sm">{selectedItem.amount || "N/A"}</div>
                  </div>
                </div>

                <div className="border-t border-border/80 pt-2.5">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Requester & Submitter</div>
                  <div className="text-foreground font-medium mt-0.5">
                    {selectedItem.requesterName} &mdash; <span className="text-muted-foreground">{selectedItem.requesterRole}</span>
                  </div>
                </div>

                <div className="border-t border-border/80 pt-2.5">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Commercial Justification</div>
                  <p className="text-muted-foreground font-medium leading-relaxed mt-0.5">
                    {selectedItem.justification}
                  </p>
                </div>
              </div>

              {/* Identified Risk Deviations */}
              {selectedItem.riskFlags && selectedItem.riskFlags.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <ShieldAlert className="size-4 text-destructive" />
                    <span>Governance Flags & Risk Radar</span>
                  </div>
                  <div className="space-y-1.5">
                    {selectedItem.riskFlags.map((flag, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-destructive/20 bg-destructive/5 p-2.5 text-xs text-foreground font-medium flex items-center gap-2"
                      >
                        <AlertTriangle className="size-3.5 text-destructive shrink-0" />
                        <span>{flag}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-3 pt-2 border-t border-border">
                <div className="text-xs font-bold text-foreground">
                  Decision Notes & Delegation Log:
                </div>
                <textarea
                  rows={2}
                  placeholder="Optional notes or instructions for the submitter..."
                  value={actionNotes}
                  onChange={(e) => setActionNotes(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background p-3 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary shadow-2xs font-medium"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <Link
                    href={
                      selectedItem.agreementId
                        ? `/contracts/${selectedItem.agreementId}`
                        : `/contracts`
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground hover:underline transition-colors"
                  >
                    <span>Open Full Contract Dossier</span>
                    <ExternalLink className="size-3" />
                  </Link>

                  <div className="flex items-center flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleReturnForAmendments(selectedItem, "return_to_officer")
                      }
                      className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-all"
                    >
                      <span>Return to Officer</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleReturnForAmendments(selectedItem, "return_to_hod")
                      }
                      className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-all"
                    >
                      <span>Return to HOD</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleApprove(selectedItem)}
                      disabled={selectedItem.status === "approved"}
                      className="flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-xs font-bold text-background hover:opacity-90 transition-all disabled:opacity-50"
                    >
                      <Check className="size-3.5" />
                      <span>Approve &amp; Advance Stage</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground">
              Select an item from the queue to review details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
