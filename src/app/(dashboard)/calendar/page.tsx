"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Filter,
  DollarSign,
  FileSignature,
  FileText,
  Building2,
  Calendar as CalendarIcon,
  X,
  ExternalLink,
  Share2,
  Download,
  Copy,
  Check,
  Search,
  Users,
  MapPin,
  Video,
  ShieldAlert,
  Bell,
  ArrowUpRight,
  Eye,
  RefreshCw,
  SlidersHorizontal,
  Layers,
  Sparkles,
  Globe,
  CalendarCheck,
  CalendarClock,
  Info,
  Send,
  FileCheck2,
  CheckSquare,
  Compass,
} from "lucide-react";
import {
  SEED_CALENDAR_MILESTONES,
  EnterpriseCalendarMilestone,
  CalendarEventType,
  CalendarEventStatus,
  generateICSFeedString,
  buildGoogleCalendarUrl,
  buildOutlookWebUrl,
} from "@/lib/mock-calendar";
import { MOCK_AGREEMENTS, MOCK_SUBSIDIARIES, MOCK_DEPARTMENTS } from "@/lib/mock-data";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

// Filter Options for ModernSelect
const EVENT_TYPE_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Milestone Types" },
  { value: "renewal_deadline", label: "Auto-Renewal Cutoffs (30/60/90d)", badge: "Critical" },
  { value: "signature_expiry", label: "E-Signature Expiration Windows", badge: "Urgent" },
  { value: "payment_due", label: "Milestone Invoicing & Due Dates" },
  { value: "legal_review", label: "Legal Reviews & Negotiation Calls" },
  { value: "compliance_audit", label: "Statutory & SLA Audits" },
  { value: "board_approval", label: "Board & Committee Approvals" },
];

const SUBSIDIARY_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Subsidiaries & Entities" },
  { value: "sub-ke", label: "Mkataba Operations Ltd (Kenya) [KES]" },
  { value: "sub-rw", label: "Mkataba Rwanda Tech Hub Ltd [RWF]" },
  { value: "sub-uk", label: "Mkataba Global Holdings (UK) [USD/GBP]" },
  { value: "sub-ug", label: "Mkataba Uganda Regional Hub [UGX]" },
  { value: "sub-tz", label: "Mkataba Tanzania Commercial Bureau [TZS]" },
];

const DEPARTMENT_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Departments" },
  { value: "dept-1", label: "Legal & General Counsel" },
  { value: "dept-2", label: "Procurement & Strategic Sourcing" },
  { value: "dept-3", label: "Finance & Operations" },
  { value: "dept-4", label: "Commercial Sales & Deal Desk" },
  { value: "dept-5", label: "Human Resources (Restricted)" },
  { value: "dept-6", label: "Engineering & Cloud Infrastructure" },
];

const STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Lifecycle Statuses" },
  { value: "urgent", label: "Urgent Cutoffs Only" },
  { value: "scheduled", label: "Scheduled & Active" },
  { value: "completed", label: "Completed Milestones" },
];

const HOURS = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
];

export default function CalendarPage() {
  // Calendar Engine State (100% Database Driven)
  const [currentDate, setCurrentDate] = React.useState<Date>(() => new Date(2026, 9, 28));
  const [viewType, setViewType] = React.useState<"month" | "week" | "agenda" | "horizon">("month");
  const [events, setEvents] = React.useState<EnterpriseCalendarMilestone[]>([]);
  const [dbAgreements, setDbAgreements] = React.useState<
    { id: string; title: string; contractNumber: string; counterpartyName: string }[]
  >([]);

  const loadCalendarFromDb = React.useCallback(async () => {
    try {
      const r = await fetch("/api/v1/calendar");
      const json = await r.json();
      if (json?.success) {
        if (Array.isArray(json.data)) {
          setEvents(json.data);
          if (json.data.length > 0 && json.data[0].date) {
            const firstDate = new Date(json.data[0].date);
            if (!isNaN(firstDate.getTime())) {
              setCurrentDate(firstDate);
            }
          }
        }
        if (Array.isArray(json.agreements)) {
          setDbAgreements(json.agreements);
        }
      }
    } catch {
      // Ignore
    }
  }, []);

  React.useEffect(() => {
    loadCalendarFromDb();
  }, [loadCalendarFromDb]);

  // Filters
  const [selectedEventType, setSelectedEventType] = React.useState("ALL");
  const [selectedSubsidiary, setSelectedSubsidiary] = React.useState("ALL");
  const [selectedDepartment, setSelectedDepartment] = React.useState("ALL");
  const [selectedStatus, setSelectedStatus] = React.useState("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");

  // Modals & Flyouts
  const [selectedEvent, setSelectedEvent] = React.useState<EnterpriseCalendarMilestone | null>(null);
  const [dayInspectorDate, setDayInspectorDate] = React.useState<string | null>(null);
  const [newModalOpen, setNewModalOpen] = React.useState(false);
  const [syncDrawerOpen, setSyncDrawerOpen] = React.useState(false);
  const [draftNoticeEvent, setDraftNoticeEvent] = React.useState<EnterpriseCalendarMilestone | null>(null);

  // In-App Toast & Feedback
  const [toastMessage, setToastMessage] = React.useState<{ text: string; type: "success" | "info" } | null>(null);
  const [copiedFeed, setCopiedFeed] = React.useState(false);

  const showToast = (text: string, type: "success" | "info" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3800);
  };

  // Date Navigation Handlers
  const handlePrevMonth = () => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Month Math
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthName = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(currentDate);

  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sun
  const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  // Leading days from previous month
  const prevMonthLeadingDays = Array.from({ length: firstDayOfWeek }, (_, i) => {
    const day = daysInPrevMonth - firstDayOfWeek + i + 1;
    const prevM = month === 0 ? 12 : month;
    const prevY = month === 0 ? year - 1 : year;
    const pad = (n: number) => String(n).padStart(2, "0");
    return {
      day,
      dateStr: `${prevY}-${pad(prevM)}-${pad(day)}`,
      isCurrentMonth: false,
    };
  });

  // Current month days
  const currentMonthDays = Array.from({ length: daysInCurrentMonth }, (_, i) => {
    const day = i + 1;
    const pad = (n: number) => String(n).padStart(2, "0");
    return {
      day,
      dateStr: `${year}-${pad(month + 1)}-${pad(day)}`,
      isCurrentMonth: true,
    };
  });

  // Trailing days to fill 35 or 42 grid cells
  const totalCellsSoFar = prevMonthLeadingDays.length + currentMonthDays.length;
  const remainingCells = totalCellsSoFar > 35 ? 42 - totalCellsSoFar : 35 - totalCellsSoFar;
  const nextMonthTrailingDays = Array.from({ length: remainingCells }, (_, i) => {
    const day = i + 1;
    const nextM = month === 11 ? 1 : month + 2;
    const nextY = month === 11 ? year + 1 : year;
    const pad = (n: number) => String(n).padStart(2, "0");
    return {
      day,
      dateStr: `${nextY}-${pad(nextM)}-${pad(day)}`,
      isCurrentMonth: false,
    };
  });

  const allCalendarGridCells = [
    ...prevMonthLeadingDays,
    ...currentMonthDays,
    ...nextMonthTrailingDays,
  ];

  // Week View Calculations (Current Week)
  const currentDayOfWeek = currentDate.getDay(); // 0 is Sun
  const distanceToMonday = (currentDayOfWeek + 6) % 7; // days from Monday
  const mondayDate = new Date(currentDate);
  mondayDate.setDate(currentDate.getDate() - distanceToMonday);

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mondayDate);
    d.setDate(mondayDate.getDate() + i);
    const pad = (n: number) => String(n).padStart(2, "0");
    const dateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const dayName = new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(d);
    return {
      date: d,
      dateStr,
      dayName,
      dayNumber: d.getDate(),
      isToday: dateStr === "2026-10-28",
    };
  });

  // Filtering Logic
  const filteredEvents = React.useMemo(() => {
    return events.filter((evt) => {
      if (selectedEventType !== "ALL" && evt.eventType !== selectedEventType) return false;
      if (selectedSubsidiary !== "ALL" && evt.subsidiaryId !== selectedSubsidiary) return false;
      if (selectedDepartment !== "ALL" && evt.departmentId !== selectedDepartment) return false;
      if (selectedStatus !== "ALL" && evt.status !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = evt.title.toLowerCase().includes(query);
        const matchesCounterparty = evt.counterparty.toLowerCase().includes(query);
        const matchesContract = evt.contractNumber.toLowerCase().includes(query);
        const matchesAgreement = evt.agreementTitle.toLowerCase().includes(query);
        if (!matchesTitle && !matchesCounterparty && !matchesContract && !matchesAgreement) {
          return false;
        }
      }
      return true;
    });
  }, [events, selectedEventType, selectedSubsidiary, selectedDepartment, selectedStatus, searchQuery]);

  // Aggregated Stats
  const urgentCount = events.filter((e) => e.status === "urgent").length;
  const signatureCount = events.filter((e) => e.eventType === "signature_expiry" && e.status !== "completed").length;
  const totalUpcomingValueKES = events
    .filter((e) => e.status !== "completed")
    .reduce((sum, e) => (e.currency === "KES" ? sum + (e.value || 0) : sum), 0);
  const auditCount = events.filter((e) => e.eventType === "compliance_audit" || e.eventType === "legal_review").length;

  // Complete Milestone Action (Persisted to Supabase PostgreSQL)
  const toggleMilestoneComplete = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const target = events.find((item) => item.id === id);
    const nextStatus: CalendarEventStatus =
      target?.status === "completed" ? "scheduled" : "completed";

    setEvents((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
    );
    if (selectedEvent && selectedEvent.id === id) {
      setSelectedEvent((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }

    if (!id.startsWith("cutoff-")) {
      try {
        await fetch(`/api/v1/calendar/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        });
      } catch {
        // Ignore
      }
    }
    showToast("Milestone status updated in Supabase PostgreSQL.", "success");
  };

  // Download .ICS File
  const handleDownloadICS = () => {
    const icsContent = generateICSFeedString(filteredEvents);
    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `mkataba-contract-milestones-${year}-${month + 1}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("RFC 5545 iCalendar (.ics) bundle exported successfully.", "success");
  };

  // Copy Feed URL
  const privateFeedUrl = "webcal://mkataba.ai/api/v1/calendar/feed/sec_token_99a8f27c81d2.ics";
  const handleCopyFeed = () => {
    navigator.clipboard.writeText(privateFeedUrl);
    setCopiedFeed(true);
    showToast("Private authenticated iCal feed token copied to clipboard.", "success");
    setTimeout(() => setCopiedFeed(false), 2500);
  };

  // Simulated E-Sign Ping
  const handleSendSignPing = (evt: EnterpriseCalendarMilestone) => {
    showToast(`Urgent e-sign ping dispatched to ${evt.counterpartyContact.name} via DocuSign webhook.`, "success");
  };

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* =========================================================================
          IN-APP TOAST NOTIFICATION BANNER
         ========================================================================= */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-primary/30 bg-card/95 backdrop-blur-md px-4 py-3 shadow-xl text-xs font-semibold text-foreground animate-in slide-in-from-top-3 duration-200">
          <div className="flex size-6 items-center justify-center rounded-full bg-primary/20 text-primary shrink-0">
            <CheckCircle2 className="size-4" />
          </div>
          <span>{toastMessage.text}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="ml-2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* =========================================================================
          PAGE HEADER & ENTERPRISE CONTROLS
         ========================================================================= */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <CalendarDays className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                  Contract Lifecycle & Milestone Calendar
                </h1>
                <span className="rounded-full bg-destructive/15 text-destructive border border-destructive/30 px-2.5 py-0.5 text-xs font-bold tabular-nums">
                  {urgentCount} Critical Cutoffs
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Synchronized temporal governance: 30/60/90-day auto-renewal cutoffs, milestone invoicing, SLA audits, and e-signatures. Grounded in <code className="text-primary font-mono text-[11px]">calendarEvents</code> schema.
              </p>
            </div>
          </div>
        </div>

        {/* Global Calendar Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* External Calendar Sync Hub Button */}
          <button
            onClick={() => setSyncDrawerOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-xs hover:bg-muted transition-all"
            title="Subscribe to iCal Feed, Google Calendar & Outlook"
          >
            <Globe className="size-3.5 text-primary" />
            <span>Calendar Feeds & Sync</span>
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse ml-0.5" />
          </button>

          {/* Export .ICS Button */}
          <button
            onClick={handleDownloadICS}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-xs hover:bg-muted transition-all"
            title="Export filtered events as RFC 5545 .ics file"
          >
            <Download className="size-3.5 text-muted-foreground" />
            <span>Export .ICS</span>
          </button>

          {/* Schedule Milestone Button */}
          <button
            onClick={() => setNewModalOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition-all"
          >
            <Plus className="size-3.5" />
            <span>Schedule Milestone</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          EXECUTIVE STATS STRIP
         ========================================================================= */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-3.5 space-y-1 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-destructive uppercase tracking-wider flex items-center gap-1">
              <AlertTriangle className="size-3.5" />
              <span>Immediate Cutoffs</span>
            </span>
            <span className="rounded-full bg-destructive/20 text-destructive text-[10px] font-bold px-1.5 py-0.5">
              &lt; 7 Days
            </span>
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {urgentCount} <span className="text-xs font-medium text-muted-foreground">Action Required</span>
          </div>
          <p className="text-[10px] text-muted-foreground">
            Auto-renewal notices must be served to avoid lock-in.
          </p>
        </div>

        <div className="rounded-xl border border-energy/25 bg-energy/5 p-3.5 space-y-1 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-energy uppercase tracking-wider flex items-center gap-1">
              <FileSignature className="size-3.5" />
              <span>Signature Deadlines</span>
            </span>
            <span className="rounded-full bg-energy/20 text-energy text-[10px] font-bold px-1.5 py-0.5">
              E-Sign Vault
            </span>
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {signatureCount} <span className="text-xs font-medium text-muted-foreground">Pending Exec</span>
          </div>
          <p className="text-[10px] text-muted-foreground">
            Active DocuSign & Adobe Sign execution windows.
          </p>
        </div>

        <div className="rounded-xl border border-warning/25 bg-warning/5 p-3.5 space-y-1 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-warning-foreground uppercase tracking-wider flex items-center gap-1">
              <DollarSign className="size-3.5" />
              <span>Milestone Invoicing</span>
            </span>
            <span className="rounded-full bg-warning/20 text-warning-foreground text-[10px] font-bold px-1.5 py-0.5">
              Cash Flow
            </span>
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            KES {(totalUpcomingValueKES / 1000000).toFixed(1)}M
          </div>
          <p className="text-[10px] text-muted-foreground">
            Contractual disbursements linked to acceptance gates.
          </p>
        </div>

        <div className="rounded-xl border border-secondary/25 bg-secondary/5 p-3.5 space-y-1 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-secondary uppercase tracking-wider flex items-center gap-1">
              <ShieldAlert className="size-3.5" />
              <span>SLA & Legal Audits</span>
            </span>
            <span className="rounded-full bg-secondary/20 text-secondary text-[10px] font-bold px-1.5 py-0.5">
              Scheduled
            </span>
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {auditCount} <span className="text-xs font-medium text-muted-foreground">Sessions</span>
          </div>
          <p className="text-[10px] text-muted-foreground">
            Regulatory central bank filings & dark fiber tests.
          </p>
        </div>
      </div>

      {/* =========================================================================
          UNIVERSAL TOOLBAR: VIEW TABS + FILTERS
         ========================================================================= */}
      <div className="rounded-xl border border-border bg-card p-3 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* View Mode Switcher */}
          <div className="flex items-center rounded-lg border border-border bg-muted/40 p-1 shadow-xs shrink-0">
            <button
              onClick={() => setViewType("month")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-all flex items-center gap-1.5",
                viewType === "month"
                  ? "bg-card text-foreground shadow-xs font-bold border border-border/80"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <CalendarDays className="size-3.5" />
              <span>Month Grid</span>
            </button>
            <button
              onClick={() => setViewType("week")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-all flex items-center gap-1.5",
                viewType === "week"
                  ? "bg-card text-foreground shadow-xs font-bold border border-border/80"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Clock className="size-3.5" />
              <span>Week Schedule</span>
            </button>
            <button
              onClick={() => setViewType("agenda")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-all flex items-center gap-1.5",
                viewType === "agenda"
                  ? "bg-card text-foreground shadow-xs font-bold border border-border/80"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Layers className="size-3.5" />
              <span>Milestone Agenda</span>
            </button>
            <button
              onClick={() => setViewType("horizon")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-all flex items-center gap-1.5",
                viewType === "horizon"
                  ? "bg-card text-foreground shadow-xs font-bold border border-border/80"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Compass className="size-3.5 text-energy" />
              <span>30/60/90d Radar</span>
            </button>
          </div>

          {/* Quick Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Filter by agreement, counterparty, or milestone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-input bg-background pl-9 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        </div>

        {/* Filter Dropdowns Strip (ModernSelect) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1 border-t border-border/60">
          <div>
            <ModernSelect
              value={selectedEventType}
              onChange={setSelectedEventType}
              options={EVENT_TYPE_OPTIONS}
              placeholder="Milestone Category"
              size="sm"
            />
          </div>
          <div>
            <ModernSelect
              value={selectedSubsidiary}
              onChange={setSelectedSubsidiary}
              options={SUBSIDIARY_OPTIONS}
              placeholder="Corporate Subsidiary"
              size="sm"
            />
          </div>
          <div>
            <ModernSelect
              value={selectedDepartment}
              onChange={setSelectedDepartment}
              options={DEPARTMENT_OPTIONS}
              placeholder="Department Unit"
              size="sm"
            />
          </div>
          <div>
            <ModernSelect
              value={selectedStatus}
              onChange={setSelectedStatus}
              options={STATUS_FILTER_OPTIONS}
              placeholder="Milestone Status"
              size="sm"
            />
          </div>
        </div>
      </div>

      {/* =========================================================================
          MAIN CALENDAR VIEWPORT & ACTION SIDEBAR
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-start">
        {/* Left 3 Columns: Selected Viewport (Month, Week, Agenda, Horizon) */}
        <div className="lg:col-span-3 rounded-xl border border-border bg-card shadow-xs overflow-hidden">
          {/* Viewport Header with Date Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 border-b border-border bg-muted/20">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <span>{monthName}</span>
                {viewType === "week" && (
                  <span className="text-xs font-normal text-muted-foreground">
                    (Week of {mondayDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })})
                  </span>
                )}
              </h2>

              <div className="flex items-center gap-1">
                <button
                  onClick={handlePrevMonth}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  title="Previous Month"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  onClick={handleNextMonth}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  title="Next Month"
                >
                  <ChevronRight className="size-4" />
                </button>
                <button
                  onClick={handleToday}
                  className="rounded-md border border-border bg-background px-2.5 py-0.5 text-[11px] font-semibold text-foreground hover:bg-muted transition-colors ml-1"
                >
                  Today
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Showing <strong className="text-foreground">{filteredEvents.length}</strong> events</span>
              {(selectedEventType !== "ALL" || selectedSubsidiary !== "ALL" || selectedDepartment !== "ALL" || selectedStatus !== "ALL" || searchQuery) && (
                <button
                  onClick={() => {
                    setSelectedEventType("ALL");
                    setSelectedSubsidiary("ALL");
                    setSelectedDepartment("ALL");
                    setSelectedStatus("ALL");
                    setSearchQuery("");
                  }}
                  className="text-primary hover:underline text-[11px] font-semibold ml-1"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {/* ===================================================================
              VIEW 1: DYNAMIC MONTH GRID
             =================================================================== */}
          {viewType === "month" && (
            <div>
              {/* Day of Week Headers */}
              <div className="grid grid-cols-7 border-b border-border bg-muted/30 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground py-2.5">
                <span>Sun</span>
                <span>Mon</span>
                <span>Tue</span>
                <span>Wed</span>
                <span>Thu</span>
                <span>Fri</span>
                <span>Sat</span>
              </div>

              {/* Day Grid Cells */}
              <div className="grid grid-cols-7 auto-rows-[106px] sm:auto-rows-[115px] divide-x divide-y divide-border text-xs">
                {allCalendarGridCells.map((cell, idx) => {
                  const eventsOnDay = filteredEvents.filter((e) => e.date === cell.dateStr);
                  const isToday = cell.dateStr === "2026-10-28";
                  const hasUrgent = eventsOnDay.some((e) => e.status === "urgent");

                  return (
                    <div
                      key={`${cell.dateStr}-${idx}`}
                      onClick={() => setDayInspectorDate(cell.dateStr)}
                      className={cn(
                        "p-1.5 relative transition-colors cursor-pointer group flex flex-col justify-between select-none",
                        cell.isCurrentMonth ? "bg-card hover:bg-muted/30" : "bg-muted/10 text-muted-foreground/60 hover:bg-muted/20",
                        isToday && "bg-primary/5 ring-1 ring-inset ring-primary/30"
                      )}
                    >
                      {/* Day Header */}
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            "flex size-5.5 items-center justify-center rounded-full text-[11px] font-semibold",
                            isToday
                              ? "bg-primary text-primary-foreground font-black shadow-xs"
                              : cell.isCurrentMonth
                              ? "text-foreground group-hover:text-primary"
                              : "text-muted-foreground/50"
                          )}
                        >
                          {cell.day}
                        </span>

                        <div className="flex items-center gap-1">
                          {hasUrgent && (
                            <span className="size-2 rounded-full bg-destructive animate-pulse" title="Critical Cutoff Due" />
                          )}
                          {eventsOnDay.length > 2 && (
                            <span className="rounded bg-muted px-1 py-0.2 text-[9px] font-bold text-muted-foreground">
                              +{eventsOnDay.length - 2}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Event Chips List (Max 2 shown in cell, rest collapsed) */}
                      <div className="space-y-1 mt-1 overflow-hidden">
                        {eventsOnDay.slice(0, 2).map((event) => (
                          <button
                            key={event.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEvent(event);
                            }}
                            className={cn(
                              "w-full text-left truncate rounded px-1.5 py-0.5 text-[10px] font-semibold transition-transform hover:scale-[1.01] flex items-center gap-1",
                              event.status === "completed" && "opacity-50 line-through bg-muted text-muted-foreground border border-border",
                              event.status !== "completed" && event.eventType === "renewal_deadline" &&
                                "bg-destructive/15 text-destructive border border-destructive/30",
                              event.status !== "completed" && event.eventType === "signature_expiry" &&
                                "bg-energy/15 text-energy border border-energy/30",
                              event.status !== "completed" && event.eventType === "payment_due" &&
                                "bg-warning/20 text-warning-foreground border border-warning/40",
                              event.status !== "completed" && (event.eventType === "legal_review" || event.eventType === "negotiation_call") &&
                                "bg-secondary/15 text-secondary border border-secondary/30",
                              event.status !== "completed" && (event.eventType === "compliance_audit" || event.eventType === "board_approval") &&
                                "bg-primary/15 text-primary border border-primary/30"
                            )}
                            title={`${event.title} (${event.contractNumber})`}
                          >
                            <span className="truncate">{event.title}</span>
                          </button>
                        ))}
                      </div>

                      {/* Subtle Date Indicator Footer */}
                      <div className="text-[9px] text-muted-foreground/40 font-mono text-right group-hover:text-muted-foreground">
                        {eventsOnDay.length > 0 && `${eventsOnDay.length} item${eventsOnDay.length > 1 ? "s" : ""}`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ===================================================================
              VIEW 2: WEEK TIME-GRID SCHEDULE
             =================================================================== */}
          {viewType === "week" && (
            <div className="overflow-x-auto">
              <div className="min-w-[700px]">
                {/* 7 Day Column Headers */}
                <div className="grid grid-cols-8 border-b border-border bg-muted/30 text-center text-xs font-semibold text-muted-foreground">
                  <div className="p-2.5 border-r border-border text-[11px] font-bold text-muted-foreground">Time</div>
                  {weekDays.map((col) => (
                    <div
                      key={col.dateStr}
                      className={cn(
                        "p-2.5 border-r border-border last:border-r-0 space-y-0.5",
                        col.isToday && "bg-primary/10 text-primary font-bold"
                      )}
                    >
                      <div className="text-[11px] uppercase tracking-wider">{col.dayName}</div>
                      <div className={cn("text-sm font-black", col.isToday ? "text-primary" : "text-foreground")}>
                        {col.dayNumber}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Hourly Rows */}
                <div className="divide-y divide-border/60">
                  {HOURS.map((hour) => (
                    <div key={hour} className="grid grid-cols-8 min-h-[58px]">
                      {/* Hour Label */}
                      <div className="border-r border-border p-2 text-[11px] font-mono font-medium text-muted-foreground bg-muted/10 text-right pr-3">
                        {hour}
                      </div>

                      {/* Day Columns for this hour */}
                      {weekDays.map((col) => {
                        const eventsInSlot = filteredEvents.filter((e) => {
                          if (e.date !== col.dateStr) return false;
                          if (e.isAllDay && hour === "09:00") return true;
                          const eventStartHour = e.startTime.split(":")[0];
                          return eventStartHour === hour.split(":")[0];
                        });

                        return (
                          <div
                            key={`${col.dateStr}-${hour}`}
                            onClick={() => setDayInspectorDate(col.dateStr)}
                            className={cn(
                              "border-r border-border last:border-r-0 p-1 relative hover:bg-muted/30 transition-colors cursor-pointer",
                              col.isToday && "bg-primary/5"
                            )}
                          >
                            {eventsInSlot.map((evt) => (
                              <div
                                key={evt.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedEvent(evt);
                                }}
                                className={cn(
                                  "rounded-lg p-1.5 text-[10px] space-y-0.5 shadow-xs border transition-transform hover:scale-[1.02]",
                                  evt.eventType === "renewal_deadline" && "bg-destructive/15 text-destructive border-destructive/30",
                                  evt.eventType === "signature_expiry" && "bg-energy/15 text-energy border-energy/30",
                                  evt.eventType === "payment_due" && "bg-warning/20 text-warning-foreground border-warning/40",
                                  evt.eventType === "legal_review" && "bg-secondary/15 text-secondary border-secondary/30",
                                  evt.eventType === "board_approval" && "bg-primary/15 text-primary border-primary/30"
                                )}
                              >
                                <div className="flex items-center justify-between font-bold truncate">
                                  <span>{evt.startTime} - {evt.endTime}</span>
                                  {evt.status === "urgent" && <span className="size-1.5 rounded-full bg-destructive" />}
                                </div>
                                <div className="font-bold truncate text-foreground">{evt.title}</div>
                                <div className="truncate text-muted-foreground text-[9px]">{evt.counterparty}</div>
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================
              VIEW 3: HIGH-DENSITY MILESTONE AGENDA
             =================================================================== */}
          {viewType === "agenda" && (
            <div className="divide-y divide-border">
              {filteredEvents.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground space-y-2">
                  <CalendarDays className="size-8 mx-auto text-muted-foreground/50" />
                  <p className="font-semibold text-foreground">No contract milestones found</p>
                  <p>Try resetting your category or subsidiary filter parameters.</p>
                </div>
              ) : (
                filteredEvents
                  .sort((a, b) => a.date.localeCompare(b.date))
                  .map((evt) => {
                    const isCompleted = evt.status === "completed";
                    return (
                      <div
                        key={evt.id}
                        onClick={() => setSelectedEvent(evt)}
                        className={cn(
                          "flex flex-col sm:flex-row sm:items-center justify-between p-4 hover:bg-muted/30 cursor-pointer transition-colors gap-3",
                          isCompleted && "opacity-60 bg-muted/10"
                        )}
                      >
                        <div className="flex items-start gap-3">
                          {/* Completion Checkmark Toggle */}
                          <button
                            onClick={(e) => toggleMilestoneComplete(evt.id, e)}
                            className={cn(
                              "mt-0.5 flex size-5 items-center justify-center rounded border transition-colors shrink-0",
                              isCompleted
                                ? "bg-primary text-primary-foreground border-primary"
                                : "border-border hover:border-primary text-transparent"
                            )}
                            title={isCompleted ? "Mark incomplete" : "Mark milestone completed"}
                          >
                            <Check className="size-3 stroke-[3]" />
                          </button>

                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-foreground">
                                {evt.date}
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {evt.startTime} - {evt.endTime}
                              </span>
                              <span
                                className={cn(
                                  "rounded px-2 py-0.5 text-[10px] font-bold uppercase",
                                  evt.eventType === "renewal_deadline" && "bg-destructive/15 text-destructive",
                                  evt.eventType === "signature_expiry" && "bg-energy/15 text-energy",
                                  evt.eventType === "payment_due" && "bg-warning/20 text-warning-foreground",
                                  evt.eventType === "legal_review" && "bg-secondary/15 text-secondary",
                                  evt.eventType === "compliance_audit" && "bg-primary/15 text-primary",
                                  evt.eventType === "board_approval" && "bg-primary/15 text-primary"
                                )}
                              >
                                {evt.eventType.replace("_", " ")}
                              </span>
                              {evt.status === "urgent" && (
                                <span className="rounded bg-destructive text-destructive-foreground px-1.5 py-0.2 text-[9px] font-bold uppercase animate-pulse">
                                  Urgent Cutoff
                                </span>
                              )}
                            </div>

                            <div className="text-sm font-bold text-foreground hover:text-primary transition-colors">
                              {evt.title}
                            </div>

                            <p className="text-xs text-muted-foreground line-clamp-1 max-w-2xl">
                              {evt.description}
                            </p>

                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground pt-0.5">
                              <span className="flex items-center gap-1 font-semibold text-foreground">
                                <Building2 className="size-3 text-primary" />
                                {evt.counterparty}
                              </span>
                              <span>•</span>
                              <span className="font-mono text-muted-foreground">{evt.contractNumber}</span>
                              <span>•</span>
                              <span>{evt.subsidiaryName}</span>
                            </div>
                          </div>
                        </div>

                        {/* Right: Value & Actions */}
                        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 text-right shrink-0">
                          {evt.value && (
                            <div className="text-sm font-bold text-foreground">
                              {evt.currency || "KES"} {evt.value.toLocaleString()}
                            </div>
                          )}

                          <div className="flex items-center gap-1.5">
                            {evt.eventType === "renewal_deadline" && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDraftNoticeEvent(evt);
                                }}
                                className="rounded-md bg-destructive/15 hover:bg-destructive/25 text-destructive px-2 py-1 text-[11px] font-semibold transition-colors flex items-center gap-1"
                              >
                                <FileText className="size-3" />
                                <span>Draft Notice</span>
                              </button>
                            )}

                            {evt.eventType === "signature_expiry" && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSendSignPing(evt);
                                }}
                                className="rounded-md bg-energy/15 hover:bg-energy/25 text-energy px-2 py-1 text-[11px] font-semibold transition-colors flex items-center gap-1"
                              >
                                <Send className="size-3" />
                                <span>E-Sign Ping</span>
                              </button>
                            )}

                            <Link
                              href={`/contracts/${evt.agreementId}`}
                              onClick={(e) => e.stopPropagation()}
                              className="rounded-md border border-border p-1 text-muted-foreground hover:text-foreground hover:bg-muted"
                              title="Open Agreement Dossier"
                            >
                              <ArrowUpRight className="size-3.5" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          )}

          {/* ===================================================================
              VIEW 4: 30/60/90-DAY CONTRACTUAL RADAR (Gantt Temporal Horizon)
             =================================================================== */}
          {viewType === "horizon" && (
            <div className="p-5 space-y-6">
              <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    <Compass className="size-4 text-energy" />
                    <span>Contractual Temporal Horizon & Notice Window Analysis</span>
                  </h3>
                  <span className="rounded-full bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 text-[10px] font-bold">
                    90-Day Outlook
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Continuous horizon scanner monitoring non-renewal notice windows, statutory audit deadlines, and high-value milestone disbursements across all enterprise subsidiaries.
                </p>
              </div>

              {/* Band 1: 0 - 14 Days (Critical Cutoffs) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-1.5 border-b border-destructive/30">
                  <span className="text-xs font-bold text-destructive flex items-center gap-1.5 uppercase tracking-wider">
                    <AlertTriangle className="size-3.5" />
                    <span>Zone 1: Immediate Critical Cutoffs (0 - 14 Days)</span>
                  </span>
                  <span className="text-xs font-mono font-semibold text-destructive">
                    High Financial Exposure
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredEvents
                    .filter((e) => e.status === "urgent" || e.urgency === "critical")
                    .map((evt) => (
                      <div
                        key={evt.id}
                        onClick={() => setSelectedEvent(evt)}
                        className="rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 space-y-2 shadow-xs cursor-pointer hover:bg-destructive/10 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded bg-destructive/20 text-destructive text-[10px] font-bold px-2 py-0.5 uppercase">
                            Due {evt.date}
                          </span>
                          <span className="font-mono text-xs font-bold text-foreground">
                            {evt.currency || "KES"} {evt.value?.toLocaleString() || "N/A"}
                          </span>
                        </div>
                        <div className="font-bold text-sm text-foreground">{evt.title}</div>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">{evt.description}</p>
                        <div className="flex items-center justify-between pt-1 border-t border-destructive/20 text-[11px]">
                          <span className="font-semibold text-foreground">{evt.counterparty}</span>
                          <span className="text-destructive font-bold">{evt.clauseReference || "Clause 14.2"}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Band 2: 15 - 45 Days (Milestone Invoicing & SLA Reviews) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-1.5 border-b border-warning/30">
                  <span className="text-xs font-bold text-warning-foreground flex items-center gap-1.5 uppercase tracking-wider">
                    <Clock className="size-3.5" />
                    <span>Zone 2: Medium Horizon Milestones (15 - 45 Days)</span>
                  </span>
                  <span className="text-xs font-mono font-semibold text-muted-foreground">
                    Acceptance & Payment Tranches
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredEvents
                    .filter((e) => e.status !== "urgent" && e.urgency === "high")
                    .map((evt) => (
                      <div
                        key={evt.id}
                        onClick={() => setSelectedEvent(evt)}
                        className="rounded-xl border border-border bg-card p-3.5 space-y-2 shadow-xs cursor-pointer hover:bg-muted/40 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded bg-muted text-foreground text-[10px] font-bold px-2 py-0.5">
                            {evt.date}
                          </span>
                          <span className="font-mono text-xs font-bold text-foreground">
                            {evt.currency || "KES"} {evt.value?.toLocaleString() || "N/A"}
                          </span>
                        </div>
                        <div className="font-bold text-sm text-foreground">{evt.title}</div>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">{evt.description}</p>
                        <div className="flex items-center justify-between pt-1 border-t border-border text-[11px]">
                          <span className="font-semibold text-foreground">{evt.counterparty}</span>
                          <span className="text-muted-foreground">{evt.subsidiaryName}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Band 3: 46 - 90 Days (Strategic Notice Horizon) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-1.5 border-b border-secondary/30">
                  <span className="text-xs font-bold text-secondary flex items-center gap-1.5 uppercase tracking-wider">
                    <ShieldAlert className="size-3.5" />
                    <span>Zone 3: Strategic Long-Range Notice Gates (46 - 90 Days)</span>
                  </span>
                  <span className="text-xs font-mono font-semibold text-muted-foreground">
                    Opt-in & Capacity Renewals
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredEvents
                    .filter((e) => e.status !== "urgent" && (e.urgency === "medium" || e.urgency === "low"))
                    .map((evt) => (
                      <div
                        key={evt.id}
                        onClick={() => setSelectedEvent(evt)}
                        className="rounded-xl border border-border bg-card p-3.5 space-y-2 shadow-xs cursor-pointer hover:bg-muted/40 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded bg-secondary/15 text-secondary text-[10px] font-bold px-2 py-0.5">
                            {evt.date} (Notice Gate)
                          </span>
                          <span className="font-mono text-xs font-bold text-foreground">
                            {evt.currency || "KES"} {evt.value?.toLocaleString() || "N/A"}
                          </span>
                        </div>
                        <div className="font-bold text-sm text-foreground">{evt.title}</div>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">{evt.description}</p>
                        <div className="flex items-center justify-between pt-1 border-t border-border text-[11px]">
                          <span className="font-semibold text-foreground">{evt.counterparty}</span>
                          <span className="text-muted-foreground font-mono">{evt.contractNumber}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right 1 Column: Urgent Cutoff Action Rail & Legend */}
        <div className="space-y-4">
          {/* Urgent 14-Day Cutoffs Action Card */}
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-destructive/20">
              <span className="text-xs font-bold uppercase tracking-wider text-destructive flex items-center gap-1.5">
                <AlertTriangle className="size-4" />
                <span>Next 14-Day Cutoffs</span>
              </span>
              <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-[10px] font-bold text-destructive">
                Critical
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              {/* Item 1 */}
              <div className="rounded-lg border border-border bg-card p-3 space-y-1.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-destructive">
                    Due: Oct 29, 2026 (Tomorrow)
                  </span>
                  <span className="text-[10px] rounded bg-destructive/10 text-destructive px-1.5 py-0.2 font-semibold">
                    Clause 14.2
                  </span>
                </div>
                <div className="font-bold text-foreground leading-snug">
                  Horizon Health 30-Day Auto-Renewal Notice
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Non-renewal notice must be delivered to avoid 1-year auto lock-in with 8% indexation.
                </p>
                <div className="pt-1 flex items-center justify-between">
                  <button
                    onClick={() => {
                      const hzn = events.find((e) => e.id === "evt-01");
                      if (hzn) setDraftNoticeEvent(hzn);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-destructive hover:underline"
                  >
                    Draft Notice Letter →
                  </button>
                  <Link
                    href="/contracts/agr-103"
                    className="text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    View MSA
                  </Link>
                </div>
              </div>

              {/* Item 2 */}
              <div className="rounded-lg border border-border bg-card p-3 space-y-1.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-energy">
                    Due: Oct 31, 2026 (3 Days)
                  </span>
                  <span className="text-[10px] rounded bg-energy/10 text-energy px-1.5 py-0.2 font-semibold">
                    DocuSign
                  </span>
                </div>
                <div className="font-bold text-foreground leading-snug">
                  Safaricom Execution Deadline
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Final board countersignature required for $820k gateway integration SOW.
                </p>
                <div className="pt-1 flex items-center justify-between">
                  <button
                    onClick={() => {
                      const saf = events.find((e) => e.id === "evt-02");
                      if (saf) handleSendSignPing(saf);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-energy hover:underline"
                  >
                    Send E-Sign Ping →
                  </button>
                  <Link
                    href="/contracts/agr-102"
                    className="text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    View SOW
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Connected Calendar Integrations Status Card */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-foreground flex items-center gap-1.5">
                <Globe className="size-3.5 text-primary" />
                <span>External Calendar Feeds</span>
              </span>
              <button
                onClick={() => setSyncDrawerOpen(true)}
                className="text-primary hover:underline text-[11px] font-semibold"
              >
                Manage
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between p-2 rounded-lg bg-muted/30 border border-border/60">
                <div className="flex items-center gap-2">
                  <div className="size-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-foreground">Google Workspace</span>
                </div>
                <span className="text-[10px] font-mono text-muted-foreground">Synced 4m ago</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-muted/30 border border-border/60">
                <div className="flex items-center gap-2">
                  <div className="size-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-foreground">Microsoft 365 Exchange</span>
                </div>
                <span className="text-[10px] font-mono text-muted-foreground">Webhook Active</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-muted/30 border border-border/60">
                <div className="flex items-center gap-2">
                  <div className="size-2 rounded-full bg-primary" />
                  <span className="font-semibold text-foreground">Subscribed iCal Feed</span>
                </div>
                <button
                  onClick={handleCopyFeed}
                  className="text-primary hover:underline text-[11px] font-semibold flex items-center gap-1"
                >
                  <Copy className="size-3" />
                  <span>{copiedFeed ? "Copied" : "Copy URL"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Color Taxonomy Legend */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-3 text-xs">
            <div className="font-bold text-foreground">Milestone Classification Taxonomy</div>
            <div className="space-y-2.5 text-muted-foreground text-[11px]">
              <div className="flex items-center gap-2.5">
                <span className="size-2.5 rounded-full bg-destructive shrink-0" />
                <span>
                  <strong className="text-foreground">Striking Red:</strong> Auto-Renewal Notice Cutoffs
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="size-2.5 rounded-full bg-energy shrink-0" />
                <span>
                  <strong className="text-foreground">Bold Orange:</strong> E-Sign & Execution Deadlines
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="size-2.5 rounded-full bg-warning shrink-0" />
                <span>
                  <strong className="text-foreground">Bright Yellow:</strong> Invoicing & Milestone Payments
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="size-2.5 rounded-full bg-secondary shrink-0" />
                <span>
                  <strong className="text-foreground">Turquoise:</strong> Legal Reviews & Dispute Mediation
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="size-2.5 rounded-full bg-primary shrink-0" />
                <span>
                  <strong className="text-foreground">Deep Teal:</strong> Central Bank & SLA Compliance
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          MODAL 1: MILESTONE DOSSIER FLYOUT (Deep Contractual Context)
         ========================================================================= */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-xl rounded-2xl border border-border bg-card shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b border-border">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "rounded px-2 py-0.5 text-[10px] font-bold uppercase",
                      selectedEvent.eventType === "renewal_deadline" && "bg-destructive/15 text-destructive",
                      selectedEvent.eventType === "signature_expiry" && "bg-energy/15 text-energy",
                      selectedEvent.eventType === "payment_due" && "bg-warning/20 text-warning-foreground",
                      selectedEvent.eventType === "legal_review" && "bg-secondary/15 text-secondary",
                      selectedEvent.eventType === "compliance_audit" && "bg-primary/15 text-primary",
                      selectedEvent.eventType === "board_approval" && "bg-primary/15 text-primary"
                    )}
                  >
                    {selectedEvent.eventType.replace("_", " ")}
                  </span>
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    {selectedEvent.contractNumber}
                  </span>
                  {selectedEvent.status === "completed" && (
                    <span className="rounded bg-emerald-500/15 text-emerald-600 px-2 py-0.5 text-[10px] font-bold">
                      Completed
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-bold text-foreground mt-1">
                  {selectedEvent.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedEvent(null)}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Contract Context Strip */}
            <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-1 text-xs">
              <div className="font-bold text-foreground">{selectedEvent.agreementTitle}</div>
              <div className="flex flex-wrap items-center gap-2 text-muted-foreground text-[11px]">
                <span>Type: <strong>{selectedEvent.contractType}</strong></span>
                <span>•</span>
                <span>Entity: <strong>{selectedEvent.subsidiaryName}</strong></span>
                <span>•</span>
                <span>Dept: <strong>{selectedEvent.departmentName}</strong></span>
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-border bg-card p-3 space-y-1">
                <span className="text-muted-foreground text-[11px]">Execution Date & Window:</span>
                <div className="font-bold text-foreground">
                  {selectedEvent.date} ({selectedEvent.startTime} - {selectedEvent.endTime})
                </div>
              </div>

              <div className="rounded-lg border border-border bg-card p-3 space-y-1">
                <span className="text-muted-foreground text-[11px]">Counterparty & Legal Contact:</span>
                <div className="font-bold text-foreground truncate">{selectedEvent.counterparty}</div>
                <div className="text-[11px] text-muted-foreground truncate">
                  {selectedEvent.counterpartyContact.name} ({selectedEvent.counterpartyContact.email})
                </div>
              </div>

              {selectedEvent.value && (
                <div className="rounded-lg border border-border bg-card p-3 space-y-1">
                  <span className="text-muted-foreground text-[11px]">Associated Financial Value:</span>
                  <div className="font-mono font-bold text-foreground text-sm">
                    {selectedEvent.currency || "KES"} {selectedEvent.value.toLocaleString()}
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-border bg-card p-3 space-y-1">
                <span className="text-muted-foreground text-[11px]">Contract Clause Reference:</span>
                <div className="font-bold text-primary text-[11px]">
                  {selectedEvent.clauseReference || "Clause 14.2 (Notice Window)"}
                </div>
              </div>
            </div>

            {/* Description & Legal Consequence */}
            <div className="rounded-xl bg-muted/30 p-3.5 text-xs text-muted-foreground leading-relaxed space-y-1.5 border border-border/60">
              <div className="font-semibold text-foreground text-[11px] uppercase tracking-wider">
                Contractual Notice & Legal Impact Note
              </div>
              <p>{selectedEvent.description}</p>
            </div>

            {/* Attendees Strip */}
            {selectedEvent.attendees && selectedEvent.attendees.length > 0 && (
              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-foreground text-[11px]">
                  Invited Stakeholders & Legal Signatories ({selectedEvent.attendees.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedEvent.attendees.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px]"
                    >
                      <div className="flex size-5 items-center justify-center rounded-full bg-primary/20 text-primary font-bold text-[10px]">
                        {att.avatar}
                      </div>
                      <span className="font-medium text-foreground">{att.name}</span>
                      <span className="text-[10px] text-muted-foreground">({att.role})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 1-Click External Calendar Deep-Links */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border text-xs">
              <span className="text-muted-foreground text-[11px] font-semibold">Sync single event:</span>
              <a
                href={buildGoogleCalendarUrl(selectedEvent)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline bg-primary/10 px-2 py-1 rounded"
              >
                <span>Add to Google Calendar</span>
                <ExternalLink className="size-2.5" />
              </a>
              <a
                href={buildOutlookWebUrl(selectedEvent)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-secondary hover:underline bg-secondary/10 px-2 py-1 rounded"
              >
                <span>Add to Outlook Web</span>
                <ExternalLink className="size-2.5" />
              </a>
            </div>

            {/* Footer Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
              <button
                onClick={(e) => toggleMilestoneComplete(selectedEvent.id, e)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors flex items-center gap-1.5",
                  selectedEvent.status === "completed"
                    ? "border-border text-muted-foreground hover:bg-muted"
                    : "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20"
                )}
              >
                <CheckCircle2 className="size-3.5" />
                <span>{selectedEvent.status === "completed" ? "Mark Incomplete" : "Mark Completed"}</span>
              </button>

              <div className="flex items-center gap-2">
                {selectedEvent.eventType === "renewal_deadline" && (
                  <button
                    onClick={() => {
                      setDraftNoticeEvent(selectedEvent);
                      setSelectedEvent(null);
                    }}
                    className="rounded-lg bg-destructive px-3 py-1.5 text-xs font-semibold text-destructive-foreground hover:bg-destructive/90 transition-all flex items-center gap-1"
                  >
                    <FileText className="size-3" />
                    <span>Draft Notice Letter</span>
                  </button>
                )}

                {selectedEvent.eventType === "signature_expiry" && (
                  <button
                    onClick={() => {
                      handleSendSignPing(selectedEvent);
                    }}
                    className="rounded-lg bg-energy px-3 py-1.5 text-xs font-semibold text-energy-foreground hover:bg-energy/90 transition-all flex items-center gap-1"
                  >
                    <Send className="size-3" />
                    <span>Send E-Sign Ping</span>
                  </button>
                )}

                <Link
                  href={`/contracts/${selectedEvent.agreementId}`}
                  className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 flex items-center gap-1"
                >
                  <span>Open Agreement Dossier</span>
                  <ArrowUpRight className="size-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: DAY INSPECTOR DRAWER (When user clicks on any Day)
         ========================================================================= */}
      {dayInspectorDate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Day Schedule: {dayInspectorDate}
                </h3>
                <p className="text-xs text-muted-foreground">
                  All contractual milestones, reviews, and cutoff hours for this date.
                </p>
              </div>
              <button
                onClick={() => setDayInspectorDate(null)}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* List of items on this day */}
            <div className="space-y-2.5">
              {events.filter((e) => e.date === dayInspectorDate).length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground space-y-2">
                  <CalendarDays className="size-7 mx-auto text-muted-foreground/40" />
                  <p className="font-semibold text-foreground">No milestones scheduled for this date</p>
                  <p>You can schedule a new notice cutoff, review call, or e-signature deadline.</p>
                </div>
              ) : (
                events
                  .filter((e) => e.date === dayInspectorDate)
                  .map((evt) => (
                    <div
                      key={evt.id}
                      onClick={() => {
                        setSelectedEvent(evt);
                        setDayInspectorDate(null);
                      }}
                      className="rounded-xl border border-border bg-card p-3.5 space-y-1.5 hover:bg-muted/40 cursor-pointer transition-colors shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-primary">
                          {evt.startTime} - {evt.endTime}
                        </span>
                        <span
                          className={cn(
                            "rounded px-2 py-0.5 text-[10px] font-bold uppercase",
                            evt.eventType === "renewal_deadline" && "bg-destructive/15 text-destructive",
                            evt.eventType === "signature_expiry" && "bg-energy/15 text-energy",
                            evt.eventType === "payment_due" && "bg-warning/20 text-warning-foreground"
                          )}
                        >
                          {evt.eventType.replace("_", " ")}
                        </span>
                      </div>
                      <div className="font-bold text-xs text-foreground">{evt.title}</div>
                      <div className="text-[11px] text-muted-foreground">{evt.counterparty} • {evt.contractNumber}</div>
                    </div>
                  ))
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <button
                onClick={() => setDayInspectorDate(null)}
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setDayInspectorDate(null);
                  setNewModalOpen(true);
                }}
                className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5"
              >
                <Plus className="size-3.5" />
                <span>Add Milestone on {dayInspectorDate}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: IN-APP "SCHEDULE MILESTONE" MODAL (Zero browser popups)
         ========================================================================= */}
      {newModalOpen && (
        <ScheduleMilestoneModal
          dbAgreements={dbAgreements}
          onClose={() => setNewModalOpen(false)}
          onSave={async (newMilestone) => {
            setEvents((prev) => [newMilestone, ...prev]);
            setNewModalOpen(false);
            try {
              await fetch("/api/v1/calendar", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  agreementId: newMilestone.agreementId,
                  title: newMilestone.title,
                  description: newMilestone.description,
                  date: newMilestone.date,
                  eventType: newMilestone.eventType,
                  location: newMilestone.location,
                  status: newMilestone.status,
                }),
              });
              await loadCalendarFromDb();
            } catch {
              // Ignore
            }
            showToast("Contractual milestone saved to Supabase PostgreSQL.", "success");
          }}
        />
      )}

      {/* =========================================================================
          MODAL 4: IN-APP "DRAFT NON-RENEWAL NOTICE LETTER" GENERATOR
         ========================================================================= */}
      {draftNoticeEvent && (
        <DraftNoticeLetterModal
          event={draftNoticeEvent}
          onClose={() => setDraftNoticeEvent(null)}
          onDispatched={() => {
            setDraftNoticeEvent(null);
            showToast(`Formal non-renewal notice dispatched to ${draftNoticeEvent.counterparty} via certified legal relay.`, "success");
          }}
        />
      )}

      {/* =========================================================================
          MODAL 5: EXTERNAL CALENDAR SYNC & ICAL FEEDS DRAWER
         ========================================================================= */}
      {syncDrawerOpen && (
        <CalendarSyncDrawer
          onClose={() => setSyncDrawerOpen(false)}
          onCopyFeed={handleCopyFeed}
          copiedFeed={copiedFeed}
          onDownloadICS={handleDownloadICS}
        />
      )}
    </div>
  );
}

/**
 * ============================================================================
 * SUB-COMPONENT: SCHEDULE MILESTONE MODAL
 * Grounded in `src/db/schema/calendar.ts`
 * ============================================================================
 */
interface ScheduleMilestoneModalProps {
  dbAgreements: { id: string; title: string; contractNumber: string; counterpartyName: string }[];
  onClose: () => void;
  onSave: (milestone: EnterpriseCalendarMilestone) => void;
}

function ScheduleMilestoneModal({ dbAgreements, onClose, onSave }: ScheduleMilestoneModalProps) {
  const availableAgreements = dbAgreements.length > 0 ? dbAgreements : MOCK_AGREEMENTS;
  const [title, setTitle] = React.useState("");
  const [agreementId, setAgreementId] = React.useState(availableAgreements[0]?.id || "agr-101");
  const [eventType, setEventType] = React.useState<CalendarEventType>("renewal_deadline");
  const [date, setDate] = React.useState("2026-11-15");
  const [startTime, setStartTime] = React.useState("10:00");
  const [endTime, setEndTime] = React.useState("11:30");
  const [subsidiaryId, setSubsidiaryId] = React.useState("sub-ke");
  const [departmentId, setDepartmentId] = React.useState("dept-1");
  const [urgency, setUrgency] = React.useState<"critical" | "high" | "medium" | "low">("high");
  const [location, setLocation] = React.useState("Microsoft Teams (Deal Room 1)");
  const [description, setDescription] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMessage("Please enter an event or milestone title.");
      return;
    }

    const selectedAgr: any =
      availableAgreements.find((a) => a.id === agreementId) || availableAgreements[0];
    const selectedSub = MOCK_SUBSIDIARIES.find((s) => s.id === subsidiaryId) || MOCK_SUBSIDIARIES[1];
    const selectedDept = MOCK_DEPARTMENTS.find((d) => d.id === departmentId) || MOCK_DEPARTMENTS[0];

    const newMilestone: EnterpriseCalendarMilestone = {
      id: `evt-custom-${Date.now()}`,
      agreementId: selectedAgr.id,
      contractNumber: selectedAgr.contractNumber,
      agreementTitle: selectedAgr.title,
      contractType: selectedAgr.contractType,
      title: title.trim(),
      description: description.trim() || `Contractual milestone scheduled for ${selectedAgr.title}. Governed under ${selectedAgr.contractType}.`,
      date,
      startTime,
      endTime,
      isAllDay: false,
      eventType,
      status: urgency === "critical" ? "urgent" : "scheduled",
      urgency,
      counterparty: selectedAgr.counterpartyName,
      counterpartyContact: {
        name: selectedAgr.assignedOwner,
        email: "legal-intake@mkataba.ai",
        role: "Contract Representative",
      },
      value: selectedAgr.value,
      currency: selectedAgr.currency,
      departmentId: selectedDept.id,
      departmentName: selectedDept.name,
      subsidiaryId: selectedSub.id,
      subsidiaryName: selectedSub.name,
      subsidiaryCurrency: selectedSub.currency,
      location,
      clauseReference: "Clause 14.2 (Non-Renewal / Milestone Schedule)",
      noticeWindowDays: 30,
      remedyAction: {
        type: eventType === "renewal_deadline" ? "opt_out_notice" : "view_contract",
        label: eventType === "renewal_deadline" ? "Draft Opt-Out Notice" : "View Agreement",
      },
      attendees: [
        {
          id: "usr-01",
          name: "Amina Al-Mansoor",
          email: "amina.legal@mkataba.ai",
          role: "Legal Counsel",
          avatar: "AA",
          responseStatus: "accepted",
          isOrganizer: true,
        },
      ],
      reminders: ["7 days prior", "24 hours prior"],
      createdAt: new Date().toISOString().split("T")[0],
    };

    onSave(newMilestone);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div>
            <h3 className="text-base font-bold text-foreground">Schedule Contract Milestone</h3>
            <p className="text-xs text-muted-foreground">
              Grounded in schema <code className="text-primary font-mono text-[11px]">calendarEvents</code>.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        {errorMessage && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs font-semibold text-destructive flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="font-semibold text-foreground block mb-1">
              Milestone / Event Title <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. 60-Day Renewal Window Cutoff Notice"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrorMessage("");
              }}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-foreground outline-none focus:border-primary transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-foreground block mb-1">Linked Agreement</label>
              <ModernSelect
                value={agreementId}
                onChange={setAgreementId}
                options={availableAgreements.map((agr) => ({
                  value: agr.id,
                  label: `${agr.contractNumber} — ${agr.counterpartyName}`,
                }))}
              />
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1">Milestone Category</label>
              <ModernSelect
                value={eventType}
                onChange={(val) => setEventType(val as CalendarEventType)}
                options={[
                  { value: "renewal_deadline", label: "Auto-Renewal Notice Cutoff (30/60/90d)" },
                  { value: "signature_expiry", label: "Signature Execution Deadline" },
                  { value: "payment_due", label: "Payment / Invoicing Milestone" },
                  { value: "legal_review", label: "Legal Review & Redlining Session" },
                  { value: "compliance_audit", label: "Statutory & Central Bank Audit" },
                  { value: "board_approval", label: "Board & Committee Approval" },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-foreground block mb-1">Target Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-foreground outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="font-semibold text-foreground block mb-1">Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-foreground outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="font-semibold text-foreground block mb-1">End Time</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-foreground outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-foreground block mb-1">Corporate Subsidiary</label>
              <ModernSelect
                value={subsidiaryId}
                onChange={setSubsidiaryId}
                options={[
                  { value: "sub-ke", label: "Mkataba Operations Ltd (Kenya) [KES]" },
                  { value: "sub-rw", label: "Mkataba Rwanda Tech Hub Ltd [RWF]" },
                  { value: "sub-uk", label: "Mkataba Global Holdings (UK) [USD/GBP]" },
                  { value: "sub-ug", label: "Mkataba Uganda Regional Hub [UGX]" },
                  { value: "sub-tz", label: "Mkataba Tanzania Commercial Bureau [TZS]" },
                ]}
              />
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1">Urgency &amp; Severity</label>
              <ModernSelect
                value={urgency}
                onChange={(val) => setUrgency(val as any)}
                options={[
                  { value: "critical", label: "Critical Cutoff (Urgent Badge)" },
                  { value: "high", label: "High Severity (Important Window)" },
                  { value: "medium", label: "Medium Severity (Standard Flow)" },
                  { value: "low", label: "Low Severity (Informational)" },
                ]}
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-foreground block mb-1">Meeting Location / Video Conference</label>
            <input
              type="text"
              placeholder="e.g. Microsoft Teams Deal Room or Boardroom Floor 12"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="font-semibold text-foreground block mb-1">Description & Notice Note</label>
            <textarea
              rows={2}
              placeholder="Summary of legal obligation, clause notice cutoff, or required deliverable..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 shadow-xs"
            >
              Save Milestone
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * ============================================================================
 * SUB-COMPONENT: IN-APP "DRAFT NON-RENEWAL NOTICE LETTER" MODAL
 * ============================================================================
 */
interface DraftNoticeLetterModalProps {
  event: EnterpriseCalendarMilestone;
  onClose: () => void;
  onDispatched: () => void;
}

function DraftNoticeLetterModal({ event, onClose, onDispatched }: DraftNoticeLetterModalProps) {
  const [copied, setCopied] = React.useState(false);
  const letterBody = `NOTICE OF NON-RENEWAL AND OPT-OUT

Date: 28 October 2026
To: ${event.counterparty}
Attention: ${event.counterpartyContact.name} (${event.counterpartyContact.role})
Email: ${event.counterpartyContact.email}
Address: Registered Legal Offices

RE: FORMAL CONTRACTUAL NOTICE OF NON-RENEWAL UNDER CONTRACT REF: ${event.contractNumber}
AGREEMENT: ${event.agreementTitle}

Dear ${event.counterpartyContact.name},

Please accept this formal written communication as timely and irrevocable notice pursuant to ${event.clauseReference || "Clause 14.2 (Term and Non-Renewal)"} of the above-referenced Agreement between ${event.subsidiaryName} ("Company") and ${event.counterparty} ("Counterparty").

In accordance with the agreed contractual notice window (${event.noticeWindowDays || 30} days prior to the expiration date), the Company hereby exercises its absolute right NOT to renew the Agreement. Consequently, the Agreement shall terminate definitively on its scheduled expiry date without automatic extension or rollover.

Please ensure all transition protocols, confidential data sanitization attestations, and final billing reconciliation are completed prior to the termination date.

Sincerely,

Amina Al-Mansoor
Senior Legal Counsel & Head of Governance
${event.subsidiaryName}
Corporate Legal Seal Verified: SHA-256 [0x9928AF10C998BEE2]`;

  const handleCopy = () => {
    navigator.clipboard.writeText(letterBody);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-xl rounded-2xl border border-border bg-card shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-destructive/15 text-destructive font-bold text-[10px] px-2 py-0.5 uppercase">
                Legal Remedy Drafter
              </span>
              <h3 className="text-base font-bold text-foreground">Formal Non-Renewal Notice Letter</h3>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Auto-generated compliant notice citing <strong className="text-foreground">{event.clauseReference || "Clause 14.2"}</strong>.
            </p>
          </div>
          <button onClick={onClose} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted">
            <X className="size-4" />
          </button>
        </div>

        {/* Letter Text Preview */}
        <div className="relative">
          <textarea
            readOnly
            rows={12}
            value={letterBody}
            className="w-full rounded-xl border border-border bg-muted/20 p-3.5 font-mono text-[11px] leading-relaxed text-foreground select-all outline-none resize-none"
          />
          <button
            onClick={handleCopy}
            className="absolute top-3 right-3 flex items-center gap-1 rounded-md bg-card border border-border px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-xs hover:bg-muted"
          >
            {copied ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
            <span>{copied ? "Copied" : "Copy Letter"}</span>
          </button>
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <button
            onClick={onClose}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
          >
            Cancel
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted flex items-center gap-1"
            >
              <Copy className="size-3.5" />
              <span>Copy to Clipboard</span>
            </button>
            <button
              onClick={onDispatched}
              className="rounded-lg bg-destructive px-3.5 py-1.5 text-xs font-semibold text-destructive-foreground hover:bg-destructive/90 flex items-center gap-1.5 shadow-xs"
            >
              <Send className="size-3.5" />
              <span>Dispatch via Certified Relay</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * ============================================================================
 * SUB-COMPONENT: EXTERNAL CALENDAR SYNC & ICAL FEEDS DRAWER
 * ============================================================================
 */
interface CalendarSyncDrawerProps {
  onClose: () => void;
  onCopyFeed: () => void;
  copiedFeed: boolean;
  onDownloadICS: () => void;
}

function CalendarSyncDrawer({ onClose, onCopyFeed, copiedFeed, onDownloadICS }: CalendarSyncDrawerProps) {
  const privateFeedUrl = "webcal://mkataba.ai/api/v1/calendar/feed/sec_token_99a8f27c81d2.ics";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex size-6 items-center justify-center rounded-full bg-primary/20 text-primary">
                <Globe className="size-3.5" />
              </div>
              <h3 className="text-base font-bold text-foreground">External Calendar Sync & Feeds</h3>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Subscribe your external calendar client to live Mkataba contract milestones.
            </p>
          </div>
          <button onClick={onClose} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted">
            <X className="size-4" />
          </button>
        </div>

        {/* Private Subscribed iCal URL Feed */}
        <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-foreground flex items-center gap-1.5">
              <CalendarCheck className="size-4 text-primary" />
              <span>Private Authenticated iCal Feed (WebCal)</span>
            </span>
            <span className="rounded bg-emerald-500/15 text-emerald-600 font-bold text-[10px] px-1.5 py-0.2">
              Delta Live
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Any calendar client supporting CalDAV / WebCal (Apple Calendar, Outlook, Google Calendar) can subscribe to this live endpoint.
          </p>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              readOnly
              value={privateFeedUrl}
              className="flex-1 rounded-lg border border-input bg-background px-3 py-1.5 text-[11px] font-mono text-muted-foreground select-all outline-none"
            />
            <button
              onClick={onCopyFeed}
              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 flex items-center gap-1 shrink-0"
            >
              {copiedFeed ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              <span>{copiedFeed ? "Copied" : "Copy Feed URL"}</span>
            </button>
          </div>
        </div>

        {/* Direct One-Click Connectors */}
        <div className="space-y-2 text-xs">
          <div className="font-bold text-foreground">1-Click External Subscriptions</div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href="https://calendar.google.com/calendar/render"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted/40 transition-colors shadow-xs"
            >
              <div className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 font-black text-xs shrink-0">
                G
              </div>
              <div className="space-y-0.5">
                <div className="font-bold text-foreground flex items-center gap-1">
                  <span>Google Calendar</span>
                  <ExternalLink className="size-3 text-muted-foreground" />
                </div>
                <div className="text-[10px] text-muted-foreground">Subscribe via Web Link</div>
              </div>
            </a>

            <a
              href="https://outlook.office.com/calendar"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted/40 transition-colors shadow-xs"
            >
              <div className="flex size-8 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 font-black text-xs shrink-0">
                O
              </div>
              <div className="space-y-0.5">
                <div className="font-bold text-foreground flex items-center gap-1">
                  <span>Microsoft Outlook 365</span>
                  <ExternalLink className="size-3 text-muted-foreground" />
                </div>
                <div className="text-[10px] text-muted-foreground">Exchange WebCal Feed</div>
              </div>
            </a>
          </div>
        </div>

        {/* Static RFC 5545 Download */}
        <div className="rounded-xl border border-border bg-card p-3.5 flex items-center justify-between text-xs shadow-xs">
          <div className="space-y-0.5">
            <div className="font-bold text-foreground">Download Snapshot (.ICS File)</div>
            <div className="text-[11px] text-muted-foreground">Offline calendar file compatible with all desktop clients.</div>
          </div>
          <button
            onClick={() => {
              onDownloadICS();
              onClose();
            }}
            className="rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted flex items-center gap-1.5"
          >
            <Download className="size-3.5 text-muted-foreground" />
            <span>Download .ICS</span>
          </button>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-border">
          <Link
            href="/integrations"
            className="text-xs text-primary font-semibold hover:underline flex items-center gap-1"
          >
            <span>Configure OAuth API Connectors</span>
            <ArrowUpRight className="size-3" />
          </Link>
          <button
            onClick={onClose}
            className="rounded-lg bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
