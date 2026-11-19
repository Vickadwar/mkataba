"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  Users2,
  FileText,
  Search,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  MapPin,
  ArrowUpRight,
  Layers,
  Sparkles,
  GitFork,
  ExternalLink,
  Eye,
  Globe,
  Coins,
  Briefcase,
  UserPlus,
} from "lucide-react";
import {
  MOCK_DEPARTMENTS,
  Department,
  MOCK_SUBSIDIARIES,
  Subsidiary,
} from "@/lib/mock-data";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

const SUBSIDIARY_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Operating Subsidiaries" },
  { value: "Mkataba Operations Ltd (Kenya)", label: "Kenya Operations Ltd" },
  { value: "Mkataba Global Holdings (UK)", label: "UK Global Holdings" },
  { value: "Mkataba Europe B.V.", label: "Europe B.V. (Netherlands)" },
  { value: "Mkataba Tech Rwanda Ltd", label: "Rwanda Tech Ltd (RWF)" },
  { value: "Mkataba Uganda Services Ltd", label: "Uganda Services Ltd (UGX)" },
  { value: "Mkataba Tanzania Commercial Ltd", label: "Tanzania Commercial Ltd (TZS)" },
];

const CLEARANCE_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Access Policies" },
  { value: "standard", label: "Standard Collaborative" },
  { value: "restricted", label: "Restricted Confidential Vault" },
];

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "5", label: "5 per page" },
  { value: "10", label: "10 per page" },
  { value: "20", label: "20 per page" },
  { value: "50", label: "50 per page" },
];

function DepartmentsDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "subsidiaries" ? "subsidiaries" : "departments";

  const [activeTab, setActiveTab] = React.useState<"departments" | "subsidiaries">(initialTab);

  // Departments State
  const [departments, setDepartments] = React.useState<Department[]>([]);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedSubsidiary, setSelectedSubsidiary] = React.useState("ALL");
  const [selectedClearance, setSelectedClearance] = React.useState("ALL");

  // Subsidiaries State
  const [subsidiaries, setSubsidiaries] = React.useState<Subsidiary[]>([]);
  const [subSearchQuery, setSubSearchQuery] = React.useState("");

  React.useEffect(() => {
    let active = true;
    fetch("/api/v1/organization", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!active || !json?.success) return;
        if (Array.isArray(json.departments)) setDepartments(json.departments);
        if (Array.isArray(json.subsidiaries)) setSubsidiaries(json.subsidiaries);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const dynamicSubsidiaryOptions: SelectOption[] = React.useMemo(() => {
    return [
      { value: "ALL", label: "All Operating Subsidiaries" },
      ...subsidiaries.map((s) => ({
        value: s.name,
        label: `${s.name} (${s.currency})`,
      })),
    ];
  }, [subsidiaries]);

  // Pagination state for departments
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  // Filtered departments
  const filteredDepartments = React.useMemo(() => {
    return departments.filter((d) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        d.name.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        d.headName.toLowerCase().includes(q) ||
        d.location.toLowerCase().includes(q) ||
        d.subsidiaryName.toLowerCase().includes(q);

      const matchesSub =
        selectedSubsidiary === "ALL" || d.subsidiaryName === selectedSubsidiary;

      const matchesClearance =
        selectedClearance === "ALL" ||
        (selectedClearance === "restricted" && d.isRestricted) ||
        (selectedClearance === "standard" && !d.isRestricted);

      return matchesSearch && matchesSub && matchesClearance;
    });
  }, [departments, searchQuery, selectedSubsidiary, selectedClearance]);

  // Filtered subsidiaries
  const filteredSubsidiaries = React.useMemo(() => {
    if (!subSearchQuery) return subsidiaries;
    const q = subSearchQuery.toLowerCase();
    return subsidiaries.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.shortCode.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q) ||
        s.currency.toLowerCase().includes(q) ||
        s.registrationNumber.toLowerCase().includes(q) ||
        s.taxPin.toLowerCase().includes(q) ||
        (s.managingDirector && s.managingDirector.toLowerCase().includes(q))
    );
  }, [subsidiaries, subSearchQuery]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedSubsidiary, selectedClearance]);

  const totalItems = filteredDepartments.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedDepartments = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDepartments.slice(start, start + pageSize);
  }, [filteredDepartments, currentPage, pageSize]);

  // Executive KPI summary calculations
  const totalHeadcount = departments.reduce(
    (acc, d) => acc + (Number(d.userCount ?? (d as any).memberCount) || 0),
    0
  );
  const totalContracts = departments.reduce(
    (acc, d) => acc + (Number(d.contractsCount ?? (d as any).activeContractsCount) || 0),
    0
  );
  const totalVaults = departments.filter((d) => d.isRestricted).length;

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* =========================================================================
          PAGE HEADER
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
              <Building2 className="size-6 text-primary" />
              <span>Organizational Structure & Hierarchy</span>
            </h1>
            <span className="rounded-full bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5 text-xs font-bold tabular-nums">
              {activeTab === "departments" ? `${totalItems} Departments` : `${filteredSubsidiaries.length} Legal Entities`}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1 font-medium">
            Manage multi-country operating subsidiaries, statutory base currencies (e.g. <strong className="text-foreground">RWF</strong>, KES, USD), corporate departments, and confidential access vaults.
          </p>
        </div>

        {/* Action CTAs */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href="/departments/subsidiaries/new"
            className="flex items-center gap-1.5 rounded-xl border border-border/80 bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-2xs hover:bg-muted/80 transition-all active:scale-[0.98]"
          >
            <Globe className="size-3.5 text-primary" />
            <span>+ Add Subsidiary</span>
          </Link>

          <Link
            href="/departments/new"
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/90 transition-all active:scale-[0.98]"
          >
            <Plus className="size-4" />
            <span>+ Add Department</span>
          </Link>
        </div>
      </div>

      {/* =========================================================================
          TOP LEVEL SWITCHER TABS (Departments vs Operating Subsidiaries)
         ========================================================================= */}
      <div className="flex items-center gap-2 border-b border-border/80">
        <Link
          href="/departments"
          className="px-4 py-2.5 text-xs font-bold border-b-2 border-primary text-primary bg-primary/5 rounded-t-lg transition-all flex items-center gap-2"
        >
          <Building2 className="w-4 h-4" />
          <span>Departments Directory ({departments.length})</span>
        </Link>

        <Link
          href="/departments/subsidiaries"
          className="px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
        >
          <Globe className="w-4 h-4" />
          <span>Operating Subsidiaries & Legal Entities ({subsidiaries.length})</span>
        </Link>
      </div>

      {/* =========================================================================
          EXECUTIVE KPI SUMMARY METRIC CARDS
         ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Operating Subsidiaries</span>
            <Globe className="size-3.5 text-primary" />
          </div>
          <div className="text-2xl font-black text-foreground tabular-nums">
            {subsidiaries.length}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Multi-currency corporate entities
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Departments & Divisions</span>
            <Building2 className="size-3.5 text-primary" />
          </div>
          <div className="text-2xl font-black text-foreground tabular-nums">
            {departments.length}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {departments.reduce((acc, d) => acc + (d.teams?.length || 0), 0)} functional sub-teams
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Allocated Headcount</span>
            <Users2 className="size-3.5 text-primary" />
          </div>
          <div className="text-2xl font-black text-foreground tabular-nums">
            {totalHeadcount}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Personnel across all subsidiaries
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Clearance Vaults</span>
            <Lock className="size-3.5 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
            {totalVaults}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Level 4 confidential HR / M&A vaults
          </p>
        </div>
      </div>

      {/* =========================================================================
          TAB 1: DEPARTMENTS DIRECTORY (HIGH-DENSITY ENTERPRISE TABLE FOR 500+ ROWS)
         ========================================================================= */}
      {activeTab === "departments" && (
        <div className="space-y-4">
          {/* SEARCH & FILTERS TOOLBAR */}
          <div className="rounded-2xl border border-border bg-card p-3 shadow-2xs">
            <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
              {/* Search Bar */}
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search departments by name, code (e.g. DEPT-LGL), unit head, location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-4 text-xs font-medium placeholder:text-muted-foreground focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary transition-all"
                />
              </div>

              {/* Filter Controls */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <div className="w-full sm:w-56">
                  <ModernSelect
                    options={dynamicSubsidiaryOptions}
                    value={selectedSubsidiary}
                    onChange={(val) => setSelectedSubsidiary(val)}
                    placeholder="Filter by Subsidiary..."
                  />
                </div>

                <div className="w-full sm:w-48">
                  <ModernSelect
                    options={CLEARANCE_OPTIONS}
                    value={selectedClearance}
                    onChange={(val) => setSelectedClearance(val)}
                    placeholder="Clearance Policy..."
                  />
                </div>

                {(searchQuery || selectedSubsidiary !== "ALL" || selectedClearance !== "ALL") && (
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedSubsidiary("ALL");
                      setSelectedClearance("ALL");
                    }}
                    className="px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground rounded-lg border border-border hover:bg-muted/80 transition-colors whitespace-nowrap"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* TABLE CONTAINER */}
          <div className="rounded-2xl border border-border bg-card shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/30 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Department & Code</th>
                    <th className="py-3 px-4">Parent Division</th>
                    <th className="py-3 px-4">Subsidiary & Location</th>
                    <th className="py-3 px-4">Department Head</th>
                    <th className="py-3 px-4 text-center">Sub-Teams</th>
                    <th className="py-3 px-4 text-center">Headcount</th>
                    <th className="py-3 px-4 text-center">Contracts</th>
                    <th className="py-3 px-4">Access Policy</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {paginatedDepartments.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center">
                        <Building2 className="size-8 mx-auto text-muted-foreground/40 mb-2" />
                        <h4 className="text-sm font-bold text-foreground">No matching departments found</h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Try adjusting your search criteria or filter selections.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    paginatedDepartments.map((dept) => {
                      return (
                        <tr
                          key={dept.id}
                          className="hover:bg-muted/30 transition-colors group cursor-pointer"
                          onClick={() => router.push(`/departments/${dept.id}`)}
                        >
                          {/* Department Name & Code */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="size-8 rounded-lg bg-primary/10 text-primary font-bold flex items-center justify-center text-xs flex-shrink-0">
                                {dept.code.substring(0, 2)}
                              </div>
                              <div className="min-w-0">
                                <Link
                                  href={`/departments/${dept.id}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="font-bold text-foreground hover:text-primary transition-colors block truncate max-w-xs"
                                >
                                  {dept.name}
                                </Link>
                                <span className="font-mono text-[10px] text-muted-foreground font-semibold">
                                  {dept.code}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Parent Hierarchy */}
                          <td className="py-3.5 px-4 text-muted-foreground">
                            {dept.parentName ? (
                              <div className="flex items-center gap-1.5 text-foreground font-medium">
                                <GitFork className="size-3 text-primary flex-shrink-0" />
                                <span className="truncate max-w-[140px]">{dept.parentName}</span>
                              </div>
                            ) : (
                              <span className="text-[10px] text-muted-foreground/70 font-mono">
                                [Top-Level]
                              </span>
                            )}
                          </td>

                          {/* Subsidiary & Location */}
                          <td className="py-3.5 px-4">
                            <div className="text-foreground font-medium truncate max-w-[170px]">
                              {dept.subsidiaryName.split(" (")[0]}
                            </div>
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1 truncate max-w-[170px]">
                              <MapPin className="size-2.5 flex-shrink-0 text-muted-foreground" />
                              {dept.location}
                            </span>
                          </td>

                          {/* Department Head */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <div className="size-6 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                                {dept.headAvatar}
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-foreground truncate max-w-[130px]">
                                  {dept.headName}
                                </div>
                                <span className="text-[10px] text-muted-foreground truncate block max-w-[130px]">
                                  {dept.headTitle}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Teams count */}
                          <td className="py-3.5 px-4 text-center font-semibold text-foreground tabular-nums">
                            {dept.teams.length}
                          </td>

                          {/* Headcount */}
                          <td className="py-3.5 px-4 text-center font-semibold text-foreground tabular-nums">
                            {Number(dept.userCount ?? (dept as any).memberCount) || 0}
                          </td>

                          {/* Contracts */}
                          <td className="py-3.5 px-4 text-center font-semibold text-foreground tabular-nums">
                            {Number(dept.contractsCount ?? (dept as any).activeContractsCount) || 0}
                          </td>

                          {/* Access Policy */}
                          <td className="py-3.5 px-4">
                            {dept.isRestricted ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 whitespace-nowrap">
                                <Lock className="size-2.5 text-amber-500" />
                                Level 4 Vault
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 whitespace-nowrap">
                                <ShieldCheck className="size-2.5 text-emerald-500" />
                                Standard
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <Link
                              href={`/departments/${dept.id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border hover:bg-muted font-semibold text-foreground text-[11px] transition-colors"
                            >
                              <span>Manage</span>
                              <ChevronRight className="size-3 text-muted-foreground" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* HIGH-DENSITY PAGINATION CONTROLS */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-3.5 border-t border-border bg-card text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <span>Showing</span>
                <span className="font-bold text-foreground">
                  {totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1}
                </span>
                <span>to</span>
                <span className="font-bold text-foreground">
                  {Math.min(currentPage * pageSize, totalItems)}
                </span>
                <span>of</span>
                <span className="font-bold text-foreground">{totalItems}</span>
                <span>departments</span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-muted-foreground text-[11px]">Rows:</span>
                  <div className="w-28">
                    <ModernSelect
                      options={PAGE_SIZE_OPTIONS}
                      value={pageSize.toString()}
                      onChange={(val) => {
                        setPageSize(parseInt(val));
                        setCurrentPage(1);
                      }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40 transition-colors"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <span className="px-2 font-bold text-foreground">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40 transition-colors"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: OPERATING SUBSIDIARIES & LEGAL ENTITIES (Multi-Country Legal Entities)
         ========================================================================= */}
      {activeTab === "subsidiaries" && (
        <div className="space-y-4">
          {/* SEARCH TOOLBAR FOR SUBSIDIARIES */}
          <div className="rounded-2xl border border-border bg-card p-3 shadow-2xs">
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search legal entities by name (e.g. Rwanda Tech Hub), currency (RWF), country, TIN..."
                  value={subSearchQuery}
                  onChange={(e) => setSubSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-4 text-xs font-medium placeholder:text-muted-foreground focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary transition-all"
                />
              </div>

              <Link
                href="/departments/subsidiaries/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all shadow-sm whitespace-nowrap self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Register Legal Entity</span>
              </Link>
            </div>
          </div>

          {/* SUBSIDIARIES DIRECTORY TABLE */}
          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/30 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Legal Entity & Code</th>
                    <th className="py-3 px-4">Country & Entity Type</th>
                    <th className="py-3 px-4 text-center">Base Currency</th>
                    <th className="py-3 px-4">Registration & Tax PIN</th>
                    <th className="py-3 px-4">Managing Director</th>
                    <th className="py-3 px-4 text-center">Departments</th>
                    <th className="py-3 px-4 text-center">Personnel</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredSubsidiaries.map((sub) => (
                    <tr
                      key={sub.id}
                      className="hover:bg-muted/30 transition-colors group cursor-pointer"
                      onClick={() => router.push(`/departments/subsidiaries/${sub.id}`)}
                    >
                      {/* Entity Name & Code */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="size-8 rounded-lg bg-primary/10 text-primary font-bold flex items-center justify-center text-xs flex-shrink-0">
                            {sub.shortCode}
                          </div>
                          <div>
                            <Link
                              href={`/departments/subsidiaries/${sub.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="font-bold text-foreground hover:text-primary transition-colors block"
                            >
                              {sub.name}
                            </Link>
                            <span className="font-mono text-[10px] text-muted-foreground">ID: {sub.id}</span>
                          </div>
                        </div>
                      </td>

                      {/* Country & Type */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 font-medium text-foreground">
                          <Globe className="size-3 text-primary flex-shrink-0" />
                          <span>{sub.country}</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground">
                          {sub.isHolding ? "Parent Holding Entity" : "Operating Commercial Entity"}
                        </span>
                      </td>

                      {/* Currency Badge */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-md bg-primary/10 text-primary border border-primary/20">
                          {sub.currency}
                        </span>
                      </td>

                      {/* Registration & Tax */}
                      <td className="py-3.5 px-4 font-mono text-[11px]">
                        <div className="text-foreground">{sub.registrationNumber}</div>
                        <span className="text-[10px] text-muted-foreground">PIN: {sub.taxPin}</span>
                      </td>

                      {/* Managing Director */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-foreground">{sub.managingDirector || "Executive Committee"}</div>
                        <span className="text-[10px] text-muted-foreground">Country Head</span>
                      </td>

                      {/* Active Departments */}
                      <td className="py-3.5 px-4 text-center font-semibold text-foreground tabular-nums">
                        {sub.activeDepartmentsCount || 3} units
                      </td>

                      {/* Personnel */}
                      <td className="py-3.5 px-4 text-center font-semibold text-foreground tabular-nums">
                        {sub.headcount || 12} staff
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/departments/new?subsidiaryId=${sub.id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-border hover:bg-muted font-medium text-foreground text-[11px] transition-colors"
                            title="Add department under this subsidiary"
                          >
                            <Plus className="size-3 text-primary" />
                            <span>Dept</span>
                          </Link>

                          <Link
                            href={`/departments/subsidiaries/${sub.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 font-semibold text-primary text-[11px] transition-colors"
                          >
                            <span>Manage</span>
                            <ChevronRight className="size-3 text-primary" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DepartmentsDirectoryPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-xs font-bold text-muted-foreground">
          Loading Organization Directory...
        </div>
      }
    >
      <DepartmentsDirectoryContent />
    </React.Suspense>
  );
}
