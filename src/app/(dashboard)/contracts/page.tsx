"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  Search,
  Filter,
  Plus,
  LayoutGrid,
  List,
  Kanban,
  ArrowUpDown,
  Download,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sparkles,
  ChevronRight,
  ShieldAlert,
  Building2,
  Calendar,
  FileCheck,
  Hash,
  Scale,
  Banknote,
  UserCheck,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  ShieldCheck,
  Layers,
  ArrowUpRight,
} from "lucide-react";
import {
  MOCK_AGREEMENTS,
  MOCK_CONTRACT_TYPES,
  Agreement,
} from "@/lib/mock-data";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

const STATUS_SELECT_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Stages" },
  { value: "active", label: "Active" },
  { value: "pending_signature", label: "Pending Signature" },
  { value: "negotiation", label: "Negotiation" },
  { value: "internal_review", label: "Internal Review" },
  { value: "expiring_soon", label: "Expiring Soon" },
];

const SORT_SELECT_OPTIONS: SelectOption[] = [
  { value: "date", label: "Sort: Effective Date" },
  { value: "value", label: "Sort: Total Value" },
  { value: "risk", label: "Sort: AI Risk Score" },
];

const CONTRACTS_PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "5", label: "5 per page" },
  { value: "10", label: "10 per page" },
  { value: "20", label: "20 per page" },
];

export default function ContractsPage() {
  const router = useRouter();
  const [agreements, setAgreements] = React.useState<Agreement[]>([]);
  const [dbContractTypes, setDbContractTypes] = React.useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [viewMode, setViewMode] = React.useState<"table" | "kanban" | "grid">("table");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedType, setSelectedType] = React.useState("ALL");
  const [selectedStatus, setSelectedStatus] = React.useState("ALL");
  const [sortBy, setSortBy] = React.useState<"date" | "value" | "risk">("date");
  
  // Privacy toggle for sensitive values
  const [maskFinancials, setMaskFinancials] = React.useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const loadContracts = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/poc/contracts");
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setAgreements(json.data);
        try {
          sessionStorage.setItem("mkataba_contracts_cache", JSON.stringify(json.data));
        } catch {
          // Ignore
        }
      }
      if (json?.success && Array.isArray(json.contractTypes)) {
        setDbContractTypes(json.contractTypes);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    try {
      const cached = sessionStorage.getItem("mkataba_contracts_cache");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          setAgreements(parsed);
          setLoading(false);
        }
      }
    } catch {
      // Ignore
    }
    loadContracts();
  }, [loadContracts]);

  const handleDeleteContract = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await fetch(`/api/poc/contracts/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setAgreements((prev) => prev.filter((item) => item.id !== id));
  };

  const contractTypeSelectOptions: SelectOption[] = React.useMemo(() => [
    { value: "ALL", label: "All Contract Types" },
    ...(dbContractTypes.length > 0 ? dbContractTypes : MOCK_CONTRACT_TYPES).map((t) => ({
      value: t.id,
      label: t.name,
    })),
  ], [dbContractTypes]);

  // Filtered agreements
  const filteredAgreements = React.useMemo(() => {
    return agreements.filter((agr) => {
      const matchesSearch =
        agr.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        agr.contractNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        agr.counterpartyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        agr.department.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType =
        selectedType === "ALL" || agr.contractTypeId === selectedType;
      const matchesStatus =
        selectedStatus === "ALL" || agr.status === selectedStatus;
      return matchesSearch && matchesType && matchesStatus;
    }).sort((a, b) => {
      if (sortBy === "value") return b.value - a.value;
      if (sortBy === "risk") return b.riskScore - a.riskScore;
      return new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime();
    });
  }, [agreements, searchQuery, selectedType, selectedStatus, sortBy]);

  // Reset pagination when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedType, selectedStatus, sortBy]);

  // Paginated records
  const totalItems = filteredAgreements.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedAgreements = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAgreements.slice(start, start + pageSize);
  }, [filteredAgreements, currentPage, pageSize]);

  // Summary Metrics
  const activeCount = agreements.filter((a) => a.status === "active").length;
  const negotiationCount = agreements.filter(
    (a) => a.status === "negotiation" || a.status === "internal_review"
  ).length;
  const highRiskCount = agreements.filter((a) => a.riskLevel === "high").length;
  const totalActiveValue = agreements.reduce((sum, a) => sum + (a.value || 0), 0);

  const kanbanColumns = [
    { key: "draft", title: "Drafting", count: 1 },
    { key: "internal_review", title: "Internal Review", count: 1 },
    { key: "negotiation", title: "Counterparty Negotiation", count: 1 },
    { key: "pending_signature", title: "Pending Signature", count: 1 },
    { key: "active", title: "Active & Executed", count: 3 },
  ];

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* =========================================================================
          PAGE HEADER & PRIMARY ACTIONS
         ========================================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              Contracts Repository
            </h1>
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-foreground tabular-nums">
              {totalItems} Records
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Centralized agreement repository with workflow routing, clause versioning, and active document archive.
          </p>
        </div>

        {/* Clean Single-Row Action Bar */}
        <div className="flex items-center flex-wrap gap-2">
          <Link
            href="/workflows"
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            <Layers className="size-3.5 text-muted-foreground" />
            <span>Workflow Builder</span>
          </Link>

          <Link
            href="/templates"
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            <Scale className="size-3.5 text-muted-foreground" />
            <span>Clause Library</span>
          </Link>

          <Link
            href="/contracts/new?mode=executed"
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            <FileCheck className="size-3.5 text-muted-foreground" />
            <span>Upload Active Contract</span>
          </Link>

          <Link
            href="/contracts/new"
            className="flex items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-2 text-xs font-bold text-background hover:opacity-90 transition-all"
          >
            <Plus className="size-3.5" />
            <span>New Contract</span>
          </Link>
        </div>
      </div>

      {/* =========================================================================
          EXECUTIVE KPI SUMMARY METRIC CARDS
         ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Active Contracts</span>
            <CheckCircle2 className="size-3.5 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {activeCount}
          </div>
          <div className="text-[11px] text-muted-foreground">Executed & currently legally binding</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>In Review / Sourcing</span>
            <Clock className="size-3.5 text-sky-500" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {negotiationCount}
          </div>
          <div className="text-[11px] text-muted-foreground">Internal triage & redlining</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Portfolio Exposure</span>
            <Banknote className="size-3.5 text-primary" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {maskFinancials ? "••••••••••••" : `KES ${(totalActiveValue / 1000000).toFixed(1)}M`}
          </div>
          <div className="text-[11px] text-muted-foreground">Across all corporate divisions</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>High Risk / Flagged</span>
            <AlertTriangle className="size-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
            {highRiskCount}
          </div>
          <div className="text-[11px] text-muted-foreground">Requires legal indemnification review</div>
        </div>
      </div>

      {/* =========================================================================
          FILTER, SEARCH & VIEW TOOLBAR
         ========================================================================= */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-2xs">
        {/* Search Input & Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center flex-wrap gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-2.5 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by contract name, reference, department, or counterparty..."
              className="w-full rounded-lg border border-input bg-background pl-9 pr-4 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground font-medium"
            />
          </div>

          <div className="w-full sm:w-44">
            <ModernSelect
              value={selectedType}
              onChange={setSelectedType}
              options={contractTypeSelectOptions}
              placeholder="Contract Type"
            />
          </div>

          <div className="w-full sm:w-40">
            <ModernSelect
              value={selectedStatus}
              onChange={setSelectedStatus}
              options={STATUS_SELECT_OPTIONS}
              placeholder="Stage"
            />
          </div>

          <div className="w-full sm:w-44">
            <ModernSelect
              value={sortBy}
              onChange={(val) => setSortBy(val as "date" | "value" | "risk")}
              options={SORT_SELECT_OPTIONS}
              placeholder="Sort By"
            />
          </div>
        </div>

        {/* View Mode & Privacy Controls */}
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setMaskFinancials(!maskFinancials)}
            className={cn(
              "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all",
              maskFinancials
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            )}
            title={maskFinancials ? "Sensitive financials masked" : "Click to mask sensitive financials"}
          >
            {maskFinancials ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            <span>{maskFinancials ? "Masked" : "Mask Values"}</span>
          </button>

          <div className="flex items-center rounded-lg border border-border bg-background p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-all",
                viewMode === "table"
                  ? "bg-foreground text-background font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <List className="size-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={cn(
                "flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-all",
                viewMode === "kanban"
                  ? "bg-foreground text-background font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Kanban className="size-3.5" />
              <span>Pipeline</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={cn(
                "flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-all",
                viewMode === "grid"
                  ? "bg-foreground text-background font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutGrid className="size-3.5" />
              <span>Cards</span>
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          VIEW 1: SLEEK ENTERPRISE TABLE VIEW WITH PAGINATION
         ========================================================================= */}
      {viewMode === "table" && (
        <div className="rounded-2xl border border-border bg-card shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3">Contract Ref &amp; Title</th>
                  <th className="px-4 py-3">Type &amp; Dept</th>
                  <th className="px-4 py-3">Counterparty</th>
                  <th className="px-4 py-3">Term &amp; Expiration</th>
                  <th className="px-4 py-3">Lifecycle Stage</th>
                  <th className="px-4 py-3">AI Risk</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-medium">
                {paginatedAgreements.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center text-muted-foreground">
                      <FileText className="size-8 mx-auto mb-2 text-muted-foreground/60" />
                      <div className="font-bold text-foreground text-sm">
                        No contracts found
                      </div>
                      <div className="text-xs mb-4">
                        Try adjusting your search criteria or filters, or create a new contract.
                      </div>
                      <Link
                        href="/contracts/new"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-xs font-bold text-background hover:opacity-90 transition-all"
                      >
                        <Plus className="size-3.5" />
                        <span>+ Create New Contract</span>
                      </Link>
                    </td>
                  </tr>
                ) : (
                  paginatedAgreements.map((agr) => (
                    <tr
                      key={agr.id}
                      onClick={() => router.push(`/contracts/${agr.id}`)}
                      className="hover:bg-muted/40 cursor-pointer transition-colors group"
                    >
                      {/* Contract Ref & Title */}
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                          <span>{agr.title}</span>
                          <ArrowUpRight className="size-3 opacity-0 group-hover:opacity-100 transition-opacity text-primary" />
                        </div>
                        <div className="text-[11px] font-mono text-muted-foreground flex items-center gap-2 mt-0.5">
                          <span className="font-semibold text-foreground/80">
                            {agr.contractNumber}
                          </span>
                          <span>•</span>
                          <span>{agr.version}</span>
                          <span>•</span>
                          <span>{agr.assignedOwner}</span>
                        </div>
                      </td>

                      {/* Type & Dept */}
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-foreground">
                          {agr.contractType}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {agr.department}
                        </div>
                      </td>

                      {/* Counterparty */}
                      <td className="px-4 py-3.5 font-semibold text-foreground">
                        {agr.counterpartyName}
                      </td>

                      {/* Term & Expiration */}
                      <td className="px-4 py-3.5 text-muted-foreground">
                        <div className="text-foreground font-semibold">
                          {agr.expirationDate}
                        </div>
                        <div className="text-[10px]">
                          {agr.autoRenew ? `Auto-renews (${agr.renewalNoticeDays}d notice)` : "Fixed Term"}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize",
                            agr.status === "active" &&
                              "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30",
                            agr.status === "pending_signature" &&
                              "bg-primary/15 text-primary border border-primary/30",
                            agr.status === "expiring_soon" &&
                              "bg-destructive/15 text-destructive border border-destructive/30",
                            agr.status === "negotiation" &&
                              "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30",
                            agr.status === "internal_review" &&
                              "bg-muted text-muted-foreground border border-border"
                          )}
                        >
                          {agr.status.replace("_", " ")}
                        </span>
                      </td>

                      {/* AI Risk Score */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "size-2 rounded-full",
                              agr.riskLevel === "low" && "bg-emerald-500",
                              agr.riskLevel === "medium" && "bg-amber-500",
                              agr.riskLevel === "high" && "bg-destructive animate-pulse"
                            )}
                          />
                          <span className="font-bold text-[11px] tabular-nums">
                            {agr.riskScore}/100
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/contracts/${agr.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-bold text-foreground hover:bg-muted hover:text-primary transition-colors"
                          >
                            <span>Details</span>
                            <ChevronRight className="size-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* =========================================================================
              PAGINATION CONTROLS
             ========================================================================= */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border bg-muted/20 text-xs">
            <div className="flex items-center gap-3 text-muted-foreground font-medium">
              <span>
                Showing <strong className="text-foreground">{Math.min(totalItems, (currentPage - 1) * pageSize + 1)}</strong> to{" "}
                <strong className="text-foreground">{Math.min(totalItems, currentPage * pageSize)}</strong> of{" "}
                <strong className="text-foreground">{totalItems}</strong> agreements
              </span>

              <div className="flex items-center gap-1.5 pl-2 border-l border-border">
                <span className="shrink-0">Per page:</span>
                <div className="w-28">
                  <ModernSelect
                    value={String(pageSize)}
                    onChange={(val) => {
                      setPageSize(Number(val));
                      setCurrentPage(1);
                    }}
                    options={CONTRACTS_PAGE_SIZE_OPTIONS}
                    size="compact"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-bold text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="size-3.5" />
                <span>Previous</span>
              </button>

              {Array.from({ length: totalPages }).map((_, i) => {
                const pageNum = i + 1;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={cn(
                      "size-7 rounded-lg text-xs font-bold transition-all",
                      currentPage === pageNum
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "border border-border bg-background hover:bg-muted text-foreground"
                    )}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-bold text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <span>Next</span>
                <ChevronRightIcon className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 2: KANBAN PIPELINE VIEW
         ========================================================================= */}
      {viewMode === "kanban" && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {kanbanColumns.map((col) => {
            const items = filteredAgreements.filter((agr) => agr.status === col.key);
            return (
              <div
                key={col.key}
                className="rounded-2xl border border-border bg-muted/30 p-3 flex flex-col space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <h3 className="font-bold text-xs text-foreground tracking-tight">
                    {col.title}
                  </h3>
                  <span className="rounded-full bg-background border border-border px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                    {items.length}
                  </span>
                </div>

                <div className="space-y-2 flex-1">
                  {items.map((agr) => (
                    <Link
                      key={agr.id}
                      href={`/contracts/${agr.id}`}
                      className="block rounded-xl border border-border bg-card p-3 shadow-2xs hover:border-primary/50 hover:shadow-xs transition-all space-y-2 group"
                    >
                      <div className="font-bold text-xs text-foreground group-hover:text-primary transition-colors leading-snug">
                        {agr.title}
                      </div>

                      <div className="text-[11px] font-mono text-muted-foreground flex items-center justify-between">
                        <span>{agr.contractNumber}</span>
                        <span className="font-bold text-foreground">
                          {maskFinancials ? "••••••" : `${agr.currency} ${(agr.value / 1000).toFixed(0)}k`}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-border/60 text-[10px] text-muted-foreground">
                        <span>{agr.counterpartyName}</span>
                        <span className="font-semibold text-primary">View →</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* =========================================================================
          VIEW 3: CARD GRID VIEW
         ========================================================================= */}
      {viewMode === "grid" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginatedAgreements.map((agr) => (
            <Link
              key={agr.id}
              href={`/contracts/${agr.id}`}
              className="rounded-2xl border border-border bg-card p-5 shadow-2xs hover:border-primary/50 hover:shadow-sm transition-all space-y-4 group flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[11px] font-bold text-primary">
                    {agr.contractNumber}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-bold capitalize",
                      agr.status === "active" && "bg-emerald-500/15 text-emerald-600 border border-emerald-500/30",
                      agr.status === "pending_signature" && "bg-primary/15 text-primary border border-primary/30",
                      agr.status === "negotiation" && "bg-amber-500/15 text-amber-600 border border-amber-500/30",
                      agr.status === "internal_review" && "bg-muted text-muted-foreground border border-border"
                    )}
                  >
                    {agr.status.replace("_", " ")}
                  </span>
                </div>

                <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors leading-snug">
                  {agr.title}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {agr.description}
                </p>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-border text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Counterparty</span>
                  <span className="font-bold text-foreground">{agr.counterpartyName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Contract Value</span>
                  <span className="font-bold text-foreground">
                    {maskFinancials ? "••••••••••••" : `${agr.currency} ${agr.value.toLocaleString()}`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Expiration</span>
                  <span className="font-semibold text-foreground">{agr.expirationDate}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
