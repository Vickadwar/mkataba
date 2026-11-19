"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Globe,
  Building2,
  Users2,
  FileText,
  Search,
  Plus,
  ChevronRight,
  ChevronLeft,
  MapPin,
  Coins,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  UserPlus,
} from "lucide-react";
import { MOCK_SUBSIDIARIES, Subsidiary, MOCK_DEPARTMENTS, MOCK_USERS } from "@/lib/mock-data";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

const CURRENCY_FILTER_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Base Currencies" },
  { value: "RWF", label: "RWF - Rwandan Franc" },
  { value: "KES", label: "KES - Kenyan Shilling" },
  { value: "USD", label: "USD - United States Dollar" },
  { value: "UGX", label: "UGX - Ugandan Shilling" },
  { value: "TZS", label: "TZS - Tanzanian Shilling" },
];

const ENTITY_TYPE_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Corporate Entity Types" },
  { value: "operating", label: "Operating Commercial Subsidiaries" },
  { value: "holding", label: "Parent Holding Entities" },
];

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "5", label: "5 per page" },
  { value: "10", label: "10 per page" },
  { value: "20", label: "20 per page" },
];

export default function SubsidiariesDirectoryPage() {
  const router = useRouter();
  const [subsidiaries, setSubsidiaries] = React.useState<Subsidiary[]>([]);
  const [departmentsCount, setDepartmentsCount] = React.useState<number>(0);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedCurrency, setSelectedCurrency] = React.useState("ALL");
  const [selectedEntityType, setSelectedEntityType] = React.useState("ALL");

  // Pagination
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    fetch("/api/v1/organization", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!active || !json?.success) return;
        if (Array.isArray(json.subsidiaries)) {
          setSubsidiaries(json.subsidiaries);
        }
        if (Array.isArray(json.departments)) {
          setDepartmentsCount(json.departments.length);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Filtered subsidiaries
  const filteredSubsidiaries = React.useMemo(() => {
    return subsidiaries.filter((sub) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        (sub.name || "").toLowerCase().includes(q) ||
        (sub.shortCode || "").toLowerCase().includes(q) ||
        (sub.country || "").toLowerCase().includes(q) ||
        (sub.currency || "").toLowerCase().includes(q) ||
        (sub.registrationNumber || "").toLowerCase().includes(q) ||
        (sub.taxPin || "").toLowerCase().includes(q) ||
        (sub.managingDirector && sub.managingDirector.toLowerCase().includes(q)) ||
        (sub.address && sub.address.toLowerCase().includes(q));

      const matchesCurrency =
        selectedCurrency === "ALL" || sub.currency === selectedCurrency;

      const matchesType =
        selectedEntityType === "ALL" ||
        (selectedEntityType === "holding" && sub.isHolding) ||
        (selectedEntityType === "operating" && !sub.isHolding);

      return matchesSearch && matchesCurrency && matchesType;
    });
  }, [subsidiaries, searchQuery, selectedCurrency, selectedEntityType]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCurrency, selectedEntityType]);

  const totalItems = filteredSubsidiaries.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedSubsidiaries = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredSubsidiaries.slice(start, start + pageSize);
  }, [filteredSubsidiaries, currentPage, pageSize]);

  // Summary Metrics from PostgreSQL
  const uniqueCurrencies = React.useMemo(
    () => Array.from(new Set(subsidiaries.map((s) => s.currency).filter(Boolean))),
    [subsidiaries]
  );
  const totalHeadcount = subsidiaries.reduce((acc, s) => acc + (Number(s.headcount) || 0), 0);
  const totalDepts = departmentsCount;

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* =========================================================================
          BREADCRUMB & SWITCHER PILLS
         ========================================================================= */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
        <Link href="/departments" className="hover:text-foreground transition-colors flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-primary" />
          <span>Organization Hub</span>
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold">Operating Subsidiaries &amp; Legal Entities</span>
      </nav>

      {/* Top Level Section Switcher */}
      <div className="flex items-center gap-2 border-b border-border/80">
        <Link
          href="/departments"
          className="px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
        >
          <Building2 className="w-4 h-4" />
          <span>Departments Directory ({departmentsCount})</span>
        </Link>

        <Link
          href="/departments/subsidiaries"
          className="px-4 py-2.5 text-xs font-bold border-b-2 border-primary text-primary bg-primary/5 rounded-t-lg transition-all flex items-center gap-2"
        >
          <Globe className="w-4 h-4" />
          <span>Operating Subsidiaries ({subsidiaries.length})</span>
        </Link>
      </div>

      {/* =========================================================================
          PAGE HEADER
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
              <Globe className="size-6 text-primary" />
              <span>Operating Subsidiaries &amp; Legal Entities</span>
            </h1>
            <span className="rounded-full bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5 text-xs font-bold tabular-nums">
              {totalItems} Legal Entities
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1 font-medium">
            Multi-country corporate operating companies, legal registration identities, and statutory base currencies.
          </p>
        </div>

        {/* Action CTAs */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href="/departments/new"
            className="flex items-center gap-1.5 rounded-xl border border-border/80 bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-2xs hover:bg-muted/80 transition-all active:scale-[0.98]"
          >
            <Building2 className="size-3.5 text-primary" />
            <span>+ Add Department</span>
          </Link>

          <Link
            href="/departments/subsidiaries/new"
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/90 transition-all active:scale-[0.98]"
          >
            <Plus className="size-4" />
            <span>Register Legal Entity</span>
          </Link>
        </div>
      </div>

      {/* =========================================================================
          EXECUTIVE KPI SUMMARY METRIC CARDS
         ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Corporate Legal Entities</span>
            <Globe className="size-3.5 text-primary" />
          </div>
          <div className="text-2xl font-black text-foreground tabular-nums">
            {subsidiaries.length}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Multi-jurisdiction operations
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Base Currencies</span>
            <Coins className="size-3.5 text-primary" />
          </div>
          <div className="text-2xl font-black text-foreground font-mono tabular-nums">
            {uniqueCurrencies.length} {uniqueCurrencies.length === 1 ? "Currency" : "Currencies"}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {uniqueCurrencies.join(", ") || "KES"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Operating Departments</span>
            <Building2 className="size-3.5 text-primary" />
          </div>
          <div className="text-2xl font-black text-foreground tabular-nums">
            {totalDepts}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Active regional business units
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Total Headcount</span>
            <Users2 className="size-3.5 text-primary" />
          </div>
          <div className="text-2xl font-black text-foreground tabular-nums">
            {totalHeadcount}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Allocated enterprise personnel
          </p>
        </div>
      </div>

      {/* =========================================================================
          SEARCH & FILTERS TOOLBAR
         ========================================================================= */}
      <div className="rounded-2xl border border-border bg-card p-3 shadow-2xs">
        <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search legal entities by name, short code, currency, country, or registration number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-4 text-xs font-medium placeholder:text-muted-foreground focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary transition-all"
            />
          </div>

          {/* Filter Controls */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div className="w-full sm:w-52">
              <ModernSelect
                options={CURRENCY_FILTER_OPTIONS}
                value={selectedCurrency}
                onChange={(val) => setSelectedCurrency(val)}
                placeholder="Filter by Currency..."
              />
            </div>

            <div className="w-full sm:w-56">
              <ModernSelect
                options={ENTITY_TYPE_OPTIONS}
                value={selectedEntityType}
                onChange={(val) => setSelectedEntityType(val)}
                placeholder="Entity Classification..."
              />
            </div>

            {(searchQuery || selectedCurrency !== "ALL" || selectedEntityType !== "ALL") && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCurrency("ALL");
                  setSelectedEntityType("ALL");
                }}
                className="px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground rounded-lg border border-border hover:bg-muted/80 transition-colors whitespace-nowrap"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
          HIGH-DENSITY ENTERPRISE TABLE OF SUBSIDIARIES
         ========================================================================= */}
      <div className="rounded-2xl border border-border bg-card shadow-2xs">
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
              {paginatedSubsidiaries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <Globe className="size-8 mx-auto text-muted-foreground/40 mb-2" />
                    <h4 className="text-sm font-bold text-foreground">No matching legal entities found</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Try adjusting your search criteria or filter selections.
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedSubsidiaries.map((sub) => (
                  <tr
                    key={sub.id}
                    className="hover:bg-muted/30 transition-colors group cursor-pointer"
                    onClick={() => router.push(`/departments/subsidiaries/${sub.id}`)}
                  >
                    {/* Legal Entity & Code */}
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

                    {/* Country & Entity Type */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 font-medium text-foreground">
                        <Globe className="size-3 text-primary flex-shrink-0" />
                        <span>{sub.country}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {sub.isHolding ? "Parent Holding Entity" : "Operating Commercial Entity"}
                      </span>
                    </td>

                    {/* Base Currency Badge */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-md bg-primary/10 text-primary border border-primary/20">
                        {sub.currency}
                      </span>
                    </td>

                    {/* Registration & Tax */}
                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      <div className="text-foreground font-semibold">{sub.registrationNumber}</div>
                      <span className="text-[10px] text-muted-foreground">PIN: {sub.taxPin}</span>
                    </td>

                    {/* Managing Director */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-foreground">
                        {sub.managingDirector || "Executive Committee"}
                      </div>
                      <span className="text-[10px] text-muted-foreground">Country Head</span>
                    </td>

                    {/* Active Departments */}
                    <td className="py-3.5 px-4 text-center font-semibold text-foreground tabular-nums">
                      {sub.activeDepartmentsCount || 3} units
                    </td>

                    {/* Headcount */}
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
                ))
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
            <span>legal entities</span>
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
  );
}
