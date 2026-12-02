"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  Search,
  Plus,
  LayoutGrid,
  List,
  Kanban,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  GitFork,
  BookOpen,
  UploadCloud,
  Wrench,
  Trash2,
} from "lucide-react";
import type { PocAgreement } from "@/lib/poc-store";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import {
  PageHeader,
  PillFilterBar,
  StatusPill,
  ActionDropdown,
  type StatusTone,
} from "@/components/ui/compact-primitives";
import { cn } from "@/lib/utils";
import { useAppFeedback } from "@/components/ui/app-feedback";
import { contractUrl } from "@/lib/clean-urls";

const SORT_OPTIONS: SelectOption[] = [
  { value: "date", label: "Newest Effective" },
  { value: "value", label: "Highest Value" },
  { value: "risk", label: "Highest Risk" },
];

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "10", label: "10 / page" },
  { value: "20", label: "20 / page" },
  { value: "50", label: "50 / page" },
];

function getStatusPill(status: string): { label: string; tone: StatusTone } {
  switch (status) {
    case "active":
      return { label: "Active", tone: "success" };
    case "pending_signature":
      return { label: "Signature", tone: "primary" };
    case "negotiation":
      return { label: "Negotiation", tone: "purple" };
    case "internal_review":
      return { label: "In Review", tone: "warning" };
    case "expiring_soon":
      return { label: "Expiring", tone: "danger" };
    case "terminated":
      return { label: "Terminated", tone: "neutral" };
    default:
      return { label: "Draft", tone: "neutral" };
  }
}

export function ContractsClient({
  initialData,
}: {
  initialData: {
    agreements: PocAgreement[];
    contractTypes: { id: string; name: string }[];
  };
}) {
  const router = useRouter();
  const { notify, confirm } = useAppFeedback();
  const [agreements, setAgreements] = React.useState<PocAgreement[]>(initialData.agreements);
  const [viewMode, setViewMode] = React.useState<"table" | "kanban" | "grid">("table");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedStatus, setSelectedStatus] = React.useState("ALL");
  const [selectedType, setSelectedType] = React.useState("ALL");
  const [sortBy, setSortBy] = React.useState<"date" | "value" | "risk">("date");
  const [maskFinancials, setMaskFinancials] = React.useState(true);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const typeOptions = React.useMemo<SelectOption[]>(
    () => [
      { value: "ALL", label: "All Types" },
      ...initialData.contractTypes.map((t) => ({ value: t.id, label: t.name })),
    ],
    [initialData.contractTypes]
  );

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return agreements
      .filter((a) => {
        const matchesSearch =
          !q ||
          a.title.toLowerCase().includes(q) ||
          a.contractNumber.toLowerCase().includes(q) ||
          a.counterpartyName.toLowerCase().includes(q) ||
          a.department.toLowerCase().includes(q);
        const matchesStatus =
          selectedStatus === "ALL" ||
          (selectedStatus === "in_review"
            ? a.status === "internal_review" || a.status === "negotiation"
            : a.status === selectedStatus);
        const matchesType = selectedType === "ALL" || a.contractTypeId === selectedType;
        return matchesSearch && matchesStatus && matchesType;
      })
      .sort((a, b) => {
        if (sortBy === "value") return (b.value || 0) - (a.value || 0);
        if (sortBy === "risk") return (b.riskScore || 0) - (a.riskScore || 0);
        return new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime();
      });
  }, [agreements, searchQuery, selectedStatus, selectedType, sortBy]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedStatus, selectedType, sortBy]);

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginated = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = agreements.find((item) => item.id === id);
    const ok = await confirm({
      title: "Remove contract record?",
      description: target
        ? `Remove "${target.title}" (${target.contractNumber}) from the repository? This action cannot be undone.`
        : "Remove this contract record from the repository?",
      confirmLabel: "Remove Contract",
      variant: "danger",
    });
    if (!ok) return;
    await fetch(`/api/v1/contracts/${encodeURIComponent(id)}`, { method: "DELETE" });
    setAgreements((prev) => prev.filter((item) => item.id !== id));
    notify("Contract record removed.", "success");
  };

  const activeCount = agreements.filter((a) => a.status === "active").length;
  const reviewCount = agreements.filter(
    (a) => a.status === "internal_review" || a.status === "negotiation"
  ).length;
  const sigCount = agreements.filter((a) => a.status === "pending_signature").length;
  const draftCount = agreements.filter((a) => a.status === "draft").length;

  const kanbanStages = [
    { key: "draft", title: "Draft" },
    { key: "internal_review", title: "In Review" },
    { key: "negotiation", title: "Negotiation" },
    { key: "pending_signature", title: "Signature" },
    { key: "active", title: "Active" },
  ];

  return (
    <div className="w-full space-y-4 pb-8">
      {/* Strictly Single-Row Header with Innovative Quick Tools Dropdown */}
      <PageHeader
        title="Contracts"
        count={`${agreements.length} total`}
        subtitle="Centralized agreement repository with workflow routing, clause versioning, and active archive."
        actions={
          <>
            <ActionDropdown
              label="Quick Tools"
              icon={Wrench}
              items={[
                {
                  label: "Upload Active Contract",
                  description: "Archive an already-signed PDF or Word agreement",
                  href: "/contracts/new?mode=executed",
                  icon: UploadCloud,
                },
                {
                  label: "Clause & Template Library",
                  description: "Browse standard templates and fallback clauses",
                  href: "/templates",
                  icon: BookOpen,
                },
                {
                  label: "Workflow Builder",
                  description: "Configure multi-stage approval pipelines",
                  href: "/workflows",
                  icon: GitFork,
                },
              ]}
            />
            <Link
              href="/contracts/new"
              className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 transition-colors shadow-2xs whitespace-nowrap"
            >
              <Plus className="size-3.5" />
              <span>New Contract</span>
            </Link>
          </>
        }
      />

      {/* Noviq Pill Filter Bar */}
      <PillFilterBar
        value={selectedStatus}
        onChange={setSelectedStatus}
        options={[
          { id: "ALL", label: "All Agreements", count: agreements.length },
          { id: "active", label: "Active", count: activeCount },
          { id: "in_review", label: "In Review", count: reviewCount },
          { id: "pending_signature", label: "Pending Signature", count: sigCount },
          { id: "draft", label: "Drafts", count: draftCount },
        ]}
      />

      {/* Compact Single-Row Workspace Container (Noviq Card Style) */}
      <div className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)] overflow-visible">
        {/* Compact Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 px-3.5 py-2.5 border-b border-border">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, contract #, counterparty..."
              className="w-full h-8 rounded-lg border border-border bg-background/60 pl-8 pr-3 text-[12px] text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:bg-card"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="w-36">
              <ModernSelect
                value={selectedType}
                onChange={setSelectedType}
                options={typeOptions}
                size="sm"
              />
            </div>

            <div className="w-36">
              <ModernSelect
                value={sortBy}
                onChange={(v) => setSortBy(v as "date" | "value" | "risk")}
                options={SORT_OPTIONS}
                size="sm"
              />
            </div>

            <button
              type="button"
              onClick={() => setMaskFinancials((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1.5 h-8 rounded-lg border px-2.5 text-[11.5px] font-medium transition-colors",
                maskFinancials
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
              )}
              title="Toggle contract value visibility"
            >
              {maskFinancials ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              <span className="hidden sm:inline">{maskFinancials ? "Masked" : "Values"}</span>
            </button>

            <div className="inline-flex items-center rounded-lg border border-border bg-muted/50 p-0.5">
              {(
                [
                  { id: "table", icon: List, title: "Table View" },
                  { id: "kanban", icon: Kanban, title: "Pipeline View" },
                  { id: "grid", icon: LayoutGrid, title: "Cards View" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  title={m.title}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-md transition-colors",
                    viewMode === m.id
                      ? "bg-card text-primary shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <m.icon className="size-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* VIEW 1: COMPACT TABLE */}
        {viewMode === "table" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-[11px] font-medium text-muted-foreground">
                  <th className="px-4 py-2.5">Agreement</th>
                  <th className="px-3 py-2.5">Counterparty</th>
                  <th className="px-3 py-2.5">Entity &amp; Dept</th>
                  <th className="px-3 py-2.5 text-right">Value</th>
                  <th className="px-3 py-2.5">Expires</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/80">
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center space-y-2">
                      <div className="text-[13px] font-medium text-foreground">
                        No agreements found
                      </div>
                      <p className="text-[12px] text-muted-foreground">
                        Adjust your filters or create a new contract.
                      </p>
                    </td>
                  </tr>
                ) : (
                  paginated.map((agr) => {
                    const st = getStatusPill(agr.status);
                    return (
                      <tr
                        key={agr.id}
                        onClick={() => router.push(contractUrl(agr))}
                        className="hover:bg-muted/30 cursor-pointer transition-colors group"
                      >
                        <td className="px-4 py-2.5 max-w-[280px]">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                              <FileText className="size-3.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-medium text-foreground truncate group-hover:text-primary transition-colors">
                                {agr.title}
                              </div>
                              <div className="text-[11px] text-muted-foreground font-mono truncate">
                                {agr.contractNumber} • {agr.version}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-2.5 text-[12px] text-foreground max-w-[180px] truncate">
                          {agr.counterpartyName}
                        </td>

                        <td className="px-3 py-2.5 max-w-[180px]">
                          <div className="text-[12px] text-foreground truncate">
                            {agr.subsidiaryName || "Group"}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            {agr.department}
                          </div>
                        </td>

                        <td className="px-3 py-2.5 text-right text-[12px] font-medium text-foreground tabular-nums whitespace-nowrap">
                          {maskFinancials
                            ? `${agr.currency} ••••••`
                            : `${agr.currency} ${agr.value.toLocaleString()}`}
                        </td>

                        <td className="px-3 py-2.5 text-[11.5px] text-muted-foreground whitespace-nowrap tabular-nums">
                          {agr.expirationDate}
                        </td>

                        <td className="px-3 py-2.5">
                          <StatusPill label={st.label} tone={st.tone} />
                        </td>

                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => handleDelete(agr.id, e)}
                            className="rounded-md p-1 text-muted-foreground/60 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-all"
                            title="Delete contract"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW 2: COMPACT PIPELINE */}
        {viewMode === "kanban" && (
          <div className="p-3.5 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {kanbanStages.map((col) => {
              const colItems = filtered.filter((a) => a.status === col.key);
              return (
                <div
                  key={col.key}
                  className="rounded-lg bg-muted/40 border border-border/70 p-2.5 space-y-2 min-h-[240px]"
                >
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11.5px] font-semibold text-foreground">{col.title}</span>
                    <span className="rounded-md bg-card border border-border px-1.5 py-0.5 text-[10.5px] font-medium text-muted-foreground tabular-nums">
                      {colItems.length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {colItems.map((agr) => (
                      <div
                        key={agr.id}
                        onClick={() => router.push(contractUrl(agr))}
                        className="rounded-lg border border-border bg-card p-2.5 hover:border-primary/40 cursor-pointer transition-all space-y-1 shadow-2xs"
                      >
                        <div className="text-[10.5px] font-mono text-primary">{agr.contractNumber}</div>
                        <div className="text-[12px] font-medium text-foreground line-clamp-2 leading-snug">
                          {agr.title}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {agr.counterpartyName}
                        </div>
                        <div className="pt-1 border-t border-border/60 text-[11px] font-medium text-foreground tabular-nums">
                          {maskFinancials ? "••••••" : `${agr.currency} ${agr.value.toLocaleString()}`}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* VIEW 3: COMPACT CARDS */}
        {viewMode === "grid" && (
          <div className="p-3.5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {paginated.map((agr) => {
              const st = getStatusPill(agr.status);
              return (
                <div
                  key={agr.id}
                  onClick={() => router.push(contractUrl(agr))}
                  className="rounded-xl border border-border bg-card p-3.5 hover:border-primary/40 cursor-pointer transition-all space-y-2.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-primary font-medium">
                      {agr.contractNumber}
                    </span>
                    <StatusPill label={st.label} tone={st.tone} />
                  </div>
                  <div>
                    <div className="text-[13px] font-medium text-foreground line-clamp-1">
                      {agr.title}
                    </div>
                    <div className="text-[11.5px] text-muted-foreground truncate mt-0.5">
                      {agr.counterpartyName} • {agr.department}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border/70 text-[11.5px]">
                    <span className="font-medium text-foreground tabular-nums">
                      {maskFinancials ? "••••••" : `${agr.currency} ${agr.value.toLocaleString()}`}
                    </span>
                    <span className="text-muted-foreground">Exp {agr.expirationDate}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Compact Pagination Footer */}
        {viewMode !== "kanban" && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 border-t border-border text-[11.5px] text-muted-foreground">
            <div>
              Showing {totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, totalItems)} of {totalItems} agreements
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
        )}
      </div>
    </div>
  );
}
