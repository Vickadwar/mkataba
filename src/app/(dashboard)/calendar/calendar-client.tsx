"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Download,
  Copy,
  X,
  CalendarDays,
  List,
  ArrowUpRight,
  Share2,
  Search,
  Check,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  PageHeader,
  PillFilterBar,
  StatusPill,
  ActionDropdown,
  type StatusTone,
} from "@/components/ui/compact-primitives";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { ModernDatePicker } from "@/components/ui/modern-date-picker";
import { useAppFeedback } from "@/components/ui/app-feedback";
import { contractUrl } from "@/lib/clean-urls";
import { cn } from "@/lib/utils";

export interface CalendarMilestoneItem {
  id: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  isAllDay: boolean;
  eventType: string;
  status: string;
  urgency: string;
  agreementId: string;
  agreementTitle: string;
  contractNumber: string;
  counterparty: string;
  subsidiaryId: string;
  subsidiaryName: string;
  departmentName: string;
  value: number;
  currency: string;
  noticeWindowDays: number;
  location: string;
  ownerName: string;
}

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "10", label: "10 / page" },
  { value: "20", label: "20 / page" },
  { value: "50", label: "50 / page" },
];

function getEventPill(type: string): { label: string; tone: StatusTone } {
  switch (type) {
    case "renewal_deadline":
      return { label: "Renewal Cutoff", tone: "warning" };
    case "signature_expiry":
      return { label: "Signature", tone: "purple" };
    case "payment_due":
      return { label: "Payment", tone: "info" };
    case "compliance_audit":
      return { label: "Compliance", tone: "danger" };
    default:
      return { label: "Milestone", tone: "primary" };
  }
}

export function CalendarClient({
  initialData,
}: {
  initialData: {
    events: CalendarMilestoneItem[];
    agreements: { id: string; title: string; contractNumber: string; counterpartyName: string }[];
    subsidiaries: { id: string; name: string; currency: string }[];
    departments: { id: string; name: string }[];
  };
}) {
  const { notify, confirm } = useAppFeedback();
  const [events, setEvents] = React.useState<CalendarMilestoneItem[]>(initialData.events);
  const [viewMode, setViewMode] = React.useState<"month" | "agenda">("agenda");
  const [selectedType, setSelectedType] = React.useState("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const [currentMonth, setCurrentMonth] = React.useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [newModalOpen, setNewModalOpen] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");
  const [newDate, setNewDate] = React.useState(() => new Date().toISOString().split("T")[0]);
  const [newType, setNewType] = React.useState("renewal_deadline");
  const [newAgreementId, setNewAgreementId] = React.useState(initialData.agreements[0]?.id || "");
  const [newDesc, setNewDesc] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((e) => {
      const matchesType = selectedType === "ALL" || e.eventType === selectedType;
      const matchesSearch =
        !q ||
        e.title.toLowerCase().includes(q) ||
        e.counterparty.toLowerCase().includes(q) ||
        e.contractNumber.toLowerCase().includes(q) ||
        e.subsidiaryName.toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [events, selectedType, searchQuery]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedType, searchQuery]);

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginatedEvents = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const urgentCount = events.filter((e) => e.status === "urgent" || e.urgency === "critical").length;

  const handleExportICS = () => {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Mkataba CLM//Contract Calendar//EN",
      ...filtered.flatMap((e) => [
        "BEGIN:VEVENT",
        `UID:${e.id}@mkataba`,
        `DTSTART;VALUE=DATE:${e.date.replace(/-/g, "")}`,
        `SUMMARY:${e.title.replace(/,/g, "\\,")}`,
        `DESCRIPTION:${(e.description || "").replace(/,/g, "\\,")}`,
        "END:VEVENT",
      ]),
      "END:VCALENDAR",
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mkataba-milestones.ics";
    link.click();
    URL.revokeObjectURL(url);
    notify("Calendar exported (.ics).", "success");
  };

  const handleToggleStatus = async (evt: CalendarMilestoneItem) => {
    const nextStatus = evt.status === "completed" ? "pending" : "completed";
    setEvents((prev) =>
      prev.map((e) =>
        e.id === evt.id ? { ...e, status: nextStatus, urgency: "normal" } : e
      )
    );
    if (!evt.id.startsWith("cutoff-")) {
      await fetch(`/api/v1/calendar/${encodeURIComponent(evt.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      }).catch(() => {});
    }
    notify(
      nextStatus === "completed"
        ? "Milestone marked as completed."
        : "Milestone reopened as scheduled.",
      "success"
    );
  };

  const handleDeleteMilestone = async (evt: CalendarMilestoneItem) => {
    const ok = await confirm({
      title: `Remove "${evt.title}"?`,
      description:
        "This scheduled milestone will be removed from the obligations calendar.",
      confirmLabel: "Remove Milestone",
      variant: "danger",
    });
    if (!ok) return;
    if (!evt.id.startsWith("cutoff-")) {
      await fetch(`/api/v1/calendar/${encodeURIComponent(evt.id)}`, {
        method: "DELETE",
      }).catch(() => {});
    }
    setEvents((prev) => prev.filter((e) => e.id !== evt.id));
    notify("Milestone removed from calendar.", "info");
  };

  const handleCreateMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDate) return;
    setSaving(true);
    try {
      const res = await fetch("/api/v1/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          date: newDate,
          eventType: newType,
          agreementId: newAgreementId || undefined,
          description: newDesc.trim() || "Scheduled contractual milestone.",
        }),
      });
      if (res.ok) {
        const refreshed = await fetch("/api/v1/calendar", { cache: "no-store" }).then((r) => r.json());
        if (refreshed?.success && Array.isArray(refreshed.data)) {
          setEvents(refreshed.data);
        }
        setNewModalOpen(false);
        setNewTitle("");
        setNewDesc("");
        notify("Contract milestone scheduled.", "success");
      }
    } finally {
      setSaving(false);
    }
  };

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const monthLabel = currentMonth.toLocaleString("en-US", { month: "long", year: "numeric" });
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarCells = React.useMemo(() => {
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [firstDayOfWeek, daysInMonth]);

  const agreementOptions: SelectOption[] = [
    { value: "", label: "General / Unlinked" },
    ...initialData.agreements.map((a) => ({
      value: a.id,
      label: `${a.contractNumber} — ${a.title}`,
    })),
  ];

  const eventTypeOptions: SelectOption[] = [
    { value: "renewal_deadline", label: "Renewal Cutoff" },
    { value: "signature_expiry", label: "Signature Deadline" },
    { value: "payment_due", label: "Payment / Invoicing" },
    { value: "compliance_audit", label: "Compliance Review" },
    { value: "legal_review", label: "Legal Milestone" },
  ];

  return (
    <div className="w-full space-y-4 pb-8">
      <PageHeader
        title="Contract Calendar"
        count={`${urgentCount} urgent`}
        subtitle="Renewal notice cutoffs, signature deadlines, and contractual obligations."
        actions={
          <>
            <div className="inline-flex items-center rounded-lg border border-border bg-card p-0.5 h-8">
              <button
                type="button"
                onClick={() => setViewMode("agenda")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 h-7 text-[11.5px] font-medium transition-colors",
                  viewMode === "agenda" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <List className="size-3.5" />
                <span>Agenda</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("month")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 h-7 text-[11.5px] font-medium transition-colors",
                  viewMode === "month" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <CalendarDays className="size-3.5" />
                <span>Month</span>
              </button>
            </div>

            <ActionDropdown
              label="Sync & Export"
              icon={Share2}
              items={[
                {
                  label: "Export Calendar (.ICS)",
                  description: "Download for Outlook, Google, or Apple Calendar",
                  icon: Download,
                  onClick: handleExportICS,
                },
                {
                  label: "Copy Feed URL",
                  description: "Copy live calendar feed link",
                  icon: Copy,
                  onClick: () => {
                    navigator.clipboard.writeText(`${window.location.origin}/api/v1/calendar`);
                    notify("Calendar feed URL copied to clipboard.", "info");
                  },
                },
              ]}
            />

            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 shadow-2xs whitespace-nowrap"
            >
              <Plus className="size-3.5" />
              <span>Schedule Milestone</span>
            </button>
          </>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <PillFilterBar
          value={selectedType}
          onChange={setSelectedType}
          options={[
            { id: "ALL", label: "All Events", count: events.length },
            {
              id: "renewal_deadline",
              label: "Renewals",
              count: events.filter((e) => e.eventType === "renewal_deadline").length,
            },
            {
              id: "signature_expiry",
              label: "Signatures",
              count: events.filter((e) => e.eventType === "signature_expiry").length,
            },
            {
              id: "payment_due",
              label: "Payments",
              count: events.filter((e) => e.eventType === "payment_due").length,
            },
          ]}
        />

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search milestone, contract, entity..."
            className="w-full h-7 rounded-lg border border-border bg-card pl-8 pr-2.5 text-[12px] outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* ELEVATED PAGINATED AGENDA TABLE */}
      {viewMode === "agenda" ? (
        <div className="rounded-xl border border-border bg-card shadow-[0_1px_3px_rgba(16,24,40,0.04)] overflow-visible">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-[11px] font-medium text-muted-foreground">
                  <th className="px-4 py-2.5 w-28">Due Date</th>
                  <th className="px-3 py-2.5">Milestone &amp; Agreement</th>
                  <th className="px-3 py-2.5">Counterparty</th>
                  <th className="px-3 py-2.5">Entity</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/80">
                {paginatedEvents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-[12px] text-muted-foreground">
                      No scheduled contract milestones match your filter.
                    </td>
                  </tr>
                ) : (
                  paginatedEvents.map((evt) => {
                    const pill = getEventPill(evt.eventType);
                    const isDone = evt.status === "completed";
                    return (
                      <tr key={evt.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center rounded-md border border-border bg-background px-2 py-1 text-[11.5px] font-semibold text-foreground tabular-nums">
                            {evt.date}
                          </span>
                        </td>

                        <td className="px-3 py-2.5 max-w-[290px]">
                          <div className="text-[12.5px] font-medium text-foreground truncate">
                            {evt.title}
                          </div>
                          <div className="text-[11px] text-muted-foreground font-mono truncate">
                            {evt.contractNumber}
                          </div>
                        </td>

                        <td className="px-3 py-2.5 text-[12px] text-foreground max-w-[160px] truncate">
                          {evt.counterparty}
                        </td>

                        <td className="px-3 py-2.5 text-[11.5px] text-muted-foreground max-w-[160px] truncate">
                          {evt.subsidiaryName}
                        </td>

                        <td className="px-3 py-2.5">
                          <StatusPill label={pill.label} tone={pill.tone} dot={false} />
                        </td>

                        <td className="px-3 py-2.5">
                          {isDone ? (
                            <StatusPill label="Completed" tone="success" />
                          ) : evt.status === "urgent" ? (
                            <StatusPill label="Urgent" tone="danger" />
                          ) : (
                            <StatusPill label="Scheduled" tone="neutral" />
                          )}
                        </td>

                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <ActionDropdown
                            compact
                            label="Actions"
                            items={[
                              ...(evt.agreementId
                                ? [
                                    {
                                      label: "Open Agreement",
                                      description: evt.contractNumber || "View linked contract",
                                      icon: ArrowUpRight,
                                      href: contractUrl({ id: evt.agreementId, contractNumber: evt.contractNumber }),
                                    },
                                  ]
                                : []),
                              {
                                label: isDone ? "Reopen Milestone" : "Mark Completed",
                                description: isDone
                                  ? "Return milestone to scheduled queue"
                                  : "Confirm obligation has been fulfilled",
                                icon: isDone ? RotateCcw : Check,
                                onClick: () => handleToggleStatus(evt),
                              },
                              {
                                label: "Copy Milestone Details",
                                description: `${evt.date} · ${evt.contractNumber}`,
                                icon: Copy,
                                onClick: () => {
                                  navigator.clipboard.writeText(
                                    `${evt.date} — ${evt.title} (${evt.contractNumber || evt.counterparty})`
                                  );
                                  notify("Milestone details copied.", "info");
                                },
                              },
                              {
                                label: "Remove Milestone",
                                icon: Trash2,
                                danger: true,
                                onClick: () => handleDeleteMilestone(evt),
                              },
                            ]}
                          />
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
              {Math.min(currentPage * pageSize, totalItems)} of {totalItems} milestones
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
      ) : (
        /* COMPACT MONTH GRID */
        <div className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-border">
            <h2 className="text-[13.5px] font-semibold text-foreground">{monthLabel}</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
                className="rounded-md border border-border p-1 hover:bg-muted"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const n = new Date();
                  setCurrentMonth(new Date(n.getFullYear(), n.getMonth(), 1));
                }}
                className="rounded-md border border-border px-2.5 h-7 text-[11px] font-medium hover:bg-muted"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
                className="rounded-md border border-border p-1 hover:bg-muted"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-border bg-muted/30 text-center text-[11px] font-medium text-muted-foreground">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-border/70">
            {calendarCells.map((day, idx) => {
              const dateKey = day
                ? `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
                : "";
              const dayEvents = day ? filtered.filter((e) => e.date === dateKey) : [];
              return (
                <div key={idx} className="min-h-[86px] p-1.5 bg-card space-y-1">
                  {day && (
                    <>
                      <div className="text-[11px] font-medium text-muted-foreground tabular-nums">
                        {day}
                      </div>
                      {dayEvents.slice(0, 2).map((evt) => (
                        <Link
                          key={evt.id}
                          href={evt.agreementId ? contractUrl({ id: evt.agreementId, contractNumber: evt.contractNumber }) : "#"}
                          className="block rounded bg-indigo-50 text-indigo-700 px-1.5 py-0.5 text-[10.5px] font-medium truncate hover:bg-indigo-100"
                          title={evt.title}
                        >
                          {evt.title}
                        </Link>
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-[10px] text-muted-foreground pl-1">
                          +{dayEvents.length - 2} more
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Schedule Milestone Modal */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-foreground">Schedule Milestone</h3>
              <button type="button" onClick={() => setNewModalOpen(false)} className="p-1 text-muted-foreground">
                <X className="size-4" />
              </button>
            </div>
            <form onSubmit={handleCreateMilestone} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">Milestone Title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. 60-Day Renewal Notice Deadline"
                  className="w-full h-8 rounded-lg border border-border bg-background px-3 text-[12px] outline-none focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">Date *</label>
                  <ModernDatePicker
                    value={newDate}
                    onChange={setNewDate}
                    required
                    size="sm"
                    placeholder="Select milestone date"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">Category</label>
                  <ModernSelect value={newType} onChange={setNewType} options={eventTypeOptions} size="sm" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">Linked Contract</label>
                <ModernSelect value={newAgreementId} onChange={setNewAgreementId} options={agreementOptions} size="sm" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">Notes</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[12px]"
                />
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
                  disabled={saving}
                  className="h-8 rounded-lg bg-primary px-4 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Schedule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
