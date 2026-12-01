"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Search,
  RefreshCw,
  Check,
  X,
  ArrowUpRight,
  RotateCcw,
  Building2,
  UserCheck,
  CalendarDays,
  AlertCircle,
} from "lucide-react";
import {
  PageHeader,
  UnderlineTabs,
  StatusPill,
  type StatusTone,
} from "@/components/ui/compact-primitives";
import { cn } from "@/lib/utils";

export interface InboxApprovalItem {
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

function getStatusPillProps(status: string): { label: string; tone: StatusTone } {
  if (status === "approved") return { label: "Approved", tone: "success" };
  if (status === "rejected") return { label: "Returned", tone: "danger" };
  return { label: "Pending", tone: "warning" };
}

function getTypePillProps(type: InboxApprovalItem["type"]): { label: string; tone: StatusTone } {
  switch (type) {
    case "signature_request":
      return { label: "Signature", tone: "purple" };
    case "renewal_alert":
      return { label: "Renewal Cutoff", tone: "info" };
    case "deviation_flag":
      return { label: "Amendment", tone: "danger" };
    default:
      return { label: "Approval", tone: "primary" };
  }
}

export function InboxClient({ initialItems }: { initialItems: InboxApprovalItem[] }) {
  const [items, setItems] = React.useState<InboxApprovalItem[]>(initialItems);
  const [selectedId, setSelectedId] = React.useState<string>(initialItems[0]?.id || "");
  const [activeTab, setActiveTab] = React.useState<string>("pending");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [actionNotes, setActionNotes] = React.useState("");
  const [syncing, setSyncing] = React.useState(false);
  const [processingAction, setProcessingAction] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/v1/inbox", { cache: "no-store" });
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setItems(json.data);
        if (json.data.length > 0 && !json.data.some((i: InboxApprovalItem) => i.id === selectedId)) {
          setSelectedId(json.data[0].id);
        }
        showToast("success", "Action queue refreshed.");
      }
    } catch {
      showToast("error", "Unable to refresh inbox.");
    } finally {
      setSyncing(false);
    }
  };

  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesTab =
        activeTab === "all"
          ? true
          : activeTab === "pending"
            ? item.status === "pending"
            : item.type === activeTab;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.counterparty.toLowerCase().includes(q) ||
        item.contractId.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [items, activeTab, searchQuery]);

  const selectedItem =
    filteredItems.find((i) => i.id === selectedId) || filteredItems[0] || null;

  const pendingCount = items.filter((i) => i.status === "pending").length;
  const approvalsCount = items.filter((i) => i.type === "approval_request").length;
  const signaturesCount = items.filter((i) => i.type === "signature_request").length;
  const renewalsCount = items.filter((i) => i.type === "renewal_alert").length;

  const handleApprove = async (item: InboxApprovalItem) => {
    setProcessingAction(true);
    try {
      if (item.agreementId && item.type !== "renewal_alert") {
        await fetch(`/api/v1/contracts/${encodeURIComponent(item.agreementId)}/approve`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stepId: item.stepId,
            action: "approve",
            notes: actionNotes || "Approved via Action Inbox.",
          }),
        });
      }
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: "approved" } : i))
      );
      setActionNotes("");
      showToast("success", "Stage approved and advanced to the next step.");
    } catch {
      showToast("error", "Failed to approve request.");
    } finally {
      setProcessingAction(false);
    }
  };

  const handleReturn = async (item: InboxApprovalItem) => {
    setProcessingAction(true);
    try {
      if (item.agreementId && item.type !== "renewal_alert") {
        await fetch(`/api/v1/contracts/${encodeURIComponent(item.agreementId)}/approve`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stepId: item.stepId,
            action: "return_to_officer",
            notes: actionNotes || "Returned for revisions via Action Inbox.",
          }),
        });
      }
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: "rejected" } : i))
      );
      setActionNotes("");
      showToast("success", "Returned to initiating officer for revisions.");
    } catch {
      showToast("error", "Failed to return request.");
    } finally {
      setProcessingAction(false);
    }
  };

  return (
    <div className="w-full space-y-4 pb-8">
      <PageHeader
        title="Action Inbox"
        count={`${pendingCount} pending`}
        subtitle="Pending contract approvals, signature requests, and renewal cutoff notices."
        actions={
          <button
            type="button"
            onClick={handleSync}
            className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted/60 transition-colors"
          >
            <RefreshCw className={cn("size-3.5 text-muted-foreground", syncing && "animate-spin")} />
            <span>Refresh</span>
          </button>
        }
      />

      {feedback && (
        <div
          className={cn(
            "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[12px] font-medium",
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-rose-200 bg-rose-50 text-rose-700"
          )}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="size-3.5" />
            ) : (
              <AlertCircle className="size-3.5" />
            )}
            {feedback.text}
          </span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Clean Noviq Underline Tabs + Compact Search */}
      <UnderlineTabs
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "pending", label: "Pending", count: pendingCount },
          { id: "approval_request", label: "Approvals", count: approvalsCount },
          { id: "signature_request", label: "Signatures", count: signaturesCount },
          { id: "renewal_alert", label: "Renewals", count: renewalsCount },
          { id: "all", label: "All", count: items.length },
        ]}
        rightSlot={
          <div className="relative w-56 sm:w-64">
            <Search className="absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search inbox..."
              className="w-full h-7 rounded-lg border border-border bg-card pl-8 pr-2.5 text-[12px] text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
            />
          </div>
        }
      />

      {/* Clean 2-Column Split: Compact Floating Queue List + Uncluttered Detail Inspector */}
      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center space-y-1.5">
          <CheckCircle2 className="size-7 text-emerald-500 mx-auto" />
          <div className="text-[13.5px] font-semibold text-foreground">All caught up</div>
          <p className="text-[12px] text-muted-foreground">
            There are no items matching this filter right now.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left 5 cols: Compact Floating Row-Cards */}
          <div className="lg:col-span-5 space-y-2 max-h-[calc(100vh-220px)] overflow-y-auto pr-0.5">
            {filteredItems.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              const statusPill = getStatusPillProps(item.status);
              const typePill = getTypePillProps(item.type);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={cn(
                    "w-full text-left rounded-xl border p-3 transition-all space-y-1.5",
                    isSelected
                      ? "border-primary bg-card shadow-[0_2px_8px_rgba(79,99,245,0.10)] ring-1 ring-primary/20"
                      : "border-border bg-card hover:border-slate-300"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-[11px] font-medium text-primary truncate">
                        {item.contractId}
                      </span>
                      <StatusPill label={typePill.label} tone={typePill.tone} dot={false} />
                    </div>
                    <StatusPill label={statusPill.label} tone={statusPill.tone} />
                  </div>

                  <div className="text-[12.5px] font-medium text-foreground line-clamp-1 leading-snug">
                    {item.title}
                  </div>

                  <div className="flex items-center justify-between text-[11.5px] text-muted-foreground">
                    <span className="truncate">{item.counterparty}</span>
                    {item.amount && (
                      <span className="font-medium text-foreground tabular-nums shrink-0 ml-2">
                        {item.amount}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right 7 cols: Clean Uniform Detail Inspector */}
          {selectedItem && (
            <div className="lg:col-span-7 rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-4">
              {/* Top Meta & Title */}
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3.5">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-medium text-primary">
                      {selectedItem.contractId}
                    </span>
                    <span className="text-muted-foreground text-[11px]">•</span>
                    <span className="text-[11.5px] text-muted-foreground">
                      {selectedItem.category}
                    </span>
                    <StatusPill
                      label={getStatusPillProps(selectedItem.status).label}
                      tone={getStatusPillProps(selectedItem.status).tone}
                    />
                  </div>
                  <h2 className="text-[15px] font-semibold text-foreground leading-snug">
                    {selectedItem.title}
                  </h2>
                </div>

                {selectedItem.agreementId && (
                  <Link
                    href={`/contracts/${selectedItem.agreementId}`}
                    className="inline-flex items-center gap-1 h-8 rounded-lg border border-border bg-background px-2.5 text-[12px] font-medium text-foreground hover:bg-muted shrink-0"
                  >
                    <span>Open Contract</span>
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                )}
              </div>

              {/* Clean Compact Metadata Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg bg-muted/40 border border-border/70 p-3">
                <div>
                  <div className="text-[11px] font-medium text-muted-foreground">Counterparty</div>
                  <div className="text-[12px] font-medium text-foreground mt-0.5 truncate flex items-center gap-1">
                    <Building2 className="size-3 text-muted-foreground shrink-0" />
                    <span className="truncate">{selectedItem.counterparty}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-muted-foreground">Value</div>
                  <div className="text-[12px] font-medium text-foreground mt-0.5 tabular-nums">
                    {selectedItem.amount || "—"}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-muted-foreground">Action Owner</div>
                  <div className="text-[12px] font-medium text-foreground mt-0.5 truncate flex items-center gap-1">
                    <UserCheck className="size-3 text-muted-foreground shrink-0" />
                    <span className="truncate">{selectedItem.requesterRole}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-muted-foreground">Schedule</div>
                  <div className="text-[12px] font-medium text-foreground mt-0.5 truncate flex items-center gap-1">
                    <CalendarDays className="size-3 text-muted-foreground shrink-0" />
                    <span className="truncate">{selectedItem.submittedAt}</span>
                  </div>
                </div>
              </div>

              {/* Uniform 12px Body Sections */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <h3 className="text-[11.5px] font-semibold text-foreground">Summary</h3>
                  <p className="text-[12px] font-normal text-muted-foreground leading-relaxed">
                    {selectedItem.summary}
                  </p>
                </div>

                {selectedItem.justification && (
                  <div className="space-y-1">
                    <h3 className="text-[11.5px] font-semibold text-foreground">
                      Commercial Justification
                    </h3>
                    <p className="text-[12px] font-normal text-muted-foreground leading-relaxed">
                      {selectedItem.justification}
                    </p>
                  </div>
                )}

                {selectedItem.riskFlags && selectedItem.riskFlags.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-[11.5px] font-semibold text-foreground">Key Details</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedItem.riskFlags.map((flag) => (
                        <span
                          key={flag}
                          className="rounded-md border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-normal text-muted-foreground"
                        >
                          {flag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Decision Controls */}
              {selectedItem.status === "pending" && (
                <div className="pt-3 border-t border-border space-y-3">
                  <textarea
                    rows={2}
                    value={actionNotes}
                    onChange={(e) => setActionNotes(e.target.value)}
                    placeholder="Add optional approval or review notes..."
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[12px] text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={processingAction}
                      onClick={() => handleReturn(selectedItem)}
                      className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted disabled:opacity-50"
                    >
                      <RotateCcw className="size-3.5 text-muted-foreground" />
                      <span>Return for Revision</span>
                    </button>
                    <button
                      type="button"
                      disabled={processingAction}
                      onClick={() => handleApprove(selectedItem)}
                      className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3.5 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                      <Check className="size-3.5" />
                      <span>
                        {selectedItem.type === "renewal_alert"
                          ? "Acknowledge Cutoff"
                          : "Approve & Advance"}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
