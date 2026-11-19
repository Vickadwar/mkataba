"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Users2,
  ShieldCheck,
  Search,
  Plus,
  Mail,
  Phone,
  Globe,
  MapPin,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  FileText,
  DollarSign,
  ChevronRight,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  Scale,
  Briefcase,
  ArrowUpRight,
  Filter,
} from "lucide-react";
import { MOCK_COMPANIES, Company, MOCK_AGREEMENTS } from "@/lib/mock-data";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

const RISK_SELECT_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Risk Ratings" },
  { value: "low", label: "Low Risk Profile" },
  { value: "medium", label: "Medium Risk Profile" },
  { value: "high", label: "High Risk Profile" },
];

const INDUSTRY_SELECT_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Industries" },
  { value: "Software", label: "Software & Cloud Services" },
  { value: "Telecommunications", label: "Telecommunications" },
  { value: "Pharmaceuticals", label: "Healthcare & Pharma" },
  { value: "Data", label: "Data & Optical Fiber" },
  { value: "Fintech", label: "Fintech & Mobile Money" },
];

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "5", label: "5 per page" },
  { value: "10", label: "10 per page" },
  { value: "20", label: "20 per page" },
];

export default function PartiesPage() {
  const router = useRouter();
  const [companies, setCompanies] = React.useState<Company[]>([]);
  const [totalContractsCount, setTotalContractsCount] = React.useState(0);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedRisk, setSelectedRisk] = React.useState("ALL");
  const [selectedIndustry, setSelectedIndustry] = React.useState("ALL");

  // Pagination state
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  React.useEffect(() => {
    try {
      const cached = sessionStorage.getItem("mkataba_parties_cache");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) setCompanies(parsed);
      }
    } catch {
      // Ignore
    }
    fetch("/api/v1/parties")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          setCompanies(json.data);
          setTotalContractsCount(Number(json.totalAgreementsCount || 0));
          try {
            sessionStorage.setItem("mkataba_parties_cache", JSON.stringify(json.data));
          } catch {
            // Ignore
          }
        }
      })
      .catch(() => { });
  }, []);

  const filteredCompanies = React.useMemo(() => {
    return companies.filter((c) => {
      const matchesSearch =
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.legalName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.registrationNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.taxPin.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.country.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRisk = selectedRisk === "ALL" || c.riskRating === selectedRisk;
      const matchesIndustry = selectedIndustry === "ALL" || c.industry.includes(selectedIndustry);
      return matchesSearch && matchesRisk && matchesIndustry;
    });
  }, [companies, searchQuery, selectedRisk, selectedIndustry]);

  // Reset page when filter changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedRisk, selectedIndustry]);

  const totalItems = filteredCompanies.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedCompanies = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCompanies.slice(start, start + pageSize);
  }, [filteredCompanies, currentPage, pageSize]);

  // Key stats
  const totalContracts = totalContractsCount;
  const totalSanctionCleared = companies.filter((c) => !c.isSanctioned).length;
  const totalSignatories = companies.reduce((acc, c) => acc + (c.primaryContact ? 1 : 0), 0);

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* =========================================================================
          PAGE HEADER
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight text-foreground">
              Counterparties & Legal Entities
            </h1>
            <span className="rounded-full bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5 text-xs font-bold tabular-nums">
              {totalItems} Verified Entities
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 font-medium">
            Centralized corporate directory of verified counterparties, authorized signatories, tax identification numbers, and AML/sanctions compliance.
          </p>
        </div>

        {/* Dedicated New Counterparty Action */}
        <Link
          href="/parties/new"
          className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/90 transition-all active:scale-[0.98] self-start sm:self-auto"
        >
          <Plus className="size-4" />
          <span>Add Counterparty</span>
        </Link>
      </div>

      {/* =========================================================================
          KEY STATS SUMMARY CARDS
         ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Corporate Entities</span>
            <Building2 className="size-3.5 text-primary" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {companies.length} Entities
          </div>
          <div className="text-[11px] text-muted-foreground">US, EMEA, UK & East Africa</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Sanctions Screening</span>
            <ShieldCheck className="size-3.5 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
            100% Cleared
          </div>
          <div className="text-[11px] text-muted-foreground">OFAC, UN & EU watchlist verified</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Active Agreements</span>
            <FileText className="size-3.5 text-primary" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {totalContracts} Contracts
          </div>
          <div className="text-[11px] text-muted-foreground">Bilateral legal commitments</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Authorized Signatories</span>
            <Users2 className="size-3.5 text-sky-500" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {totalSignatories} Officers
          </div>
          <div className="text-[11px] text-muted-foreground">Active powers of attorney on file</div>
        </div>
      </div>

      {/* =========================================================================
          FILTER & SEARCH TOOLBAR
         ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-2xs">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 size-3.5 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by company name, registration #, tax PIN, or city..."
            className="w-full rounded-xl border border-input bg-background pl-9 pr-4 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary font-medium shadow-2xs"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex items-center flex-wrap gap-2 text-xs font-semibold">
          <div className="w-44">
            <ModernSelect
              value={selectedRisk}
              onChange={setSelectedRisk}
              options={RISK_SELECT_OPTIONS}
              placeholder="Risk Rating"
            />
          </div>

          <div className="w-52">
            <ModernSelect
              value={selectedIndustry}
              onChange={setSelectedIndustry}
              options={INDUSTRY_SELECT_OPTIONS}
              placeholder="Industry"
            />
          </div>
        </div>
      </div>

      {/* =========================================================================
          PARTIES DIRECTORY TABLE WITH PAGINATION
         ========================================================================= */}
      <div className="rounded-2xl border border-border bg-card shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3">Counterparty Name & Reg #</th>
                <th className="px-4 py-3">Entity Type</th>
                <th className="px-4 py-3">Tax PIN / TIN</th>
                <th className="px-4 py-3">Jurisdiction</th>
                <th className="px-4 py-3">Primary Signatory</th>
                <th className="px-4 py-3">Contracts</th>
                <th className="px-4 py-3">Risk Profiling</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-medium">
              {paginatedCompanies.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-muted-foreground">
                    <Building2 className="size-8 mx-auto mb-2 text-muted-foreground/60" />
                    <div className="font-bold text-foreground">No counterparties found</div>
                    <div className="text-xs">Try adjusting your search criteria or filters.</div>
                  </td>
                </tr>
              ) : (
                paginatedCompanies.map((comp) => {
                  const activeContractCount = Number((comp as any).activeContractsCount ?? 0);

                  return (
                    <tr
                      key={comp.id}
                      onClick={() => router.push(`/parties/${comp.id}`)}
                      className="hover:bg-muted/40 cursor-pointer transition-colors group"
                    >
                      {/* Name & Reg # */}
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                          <span>{comp.name}</span>
                          <ArrowUpRight className="size-3 opacity-0 group-hover:opacity-100 transition-opacity text-primary" />
                          {comp.isSanctioned ? (
                            <span className="rounded bg-destructive/15 text-destructive px-1.5 py-0.2 text-[9px] font-bold">
                              Sanctioned
                            </span>
                          ) : (
                            <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
                          Reg: {comp.registrationNumber} • {comp.industry}
                        </div>
                      </td>

                      {/* Entity Type */}
                      <td className="px-4 py-3.5">
                        <span className="rounded-lg bg-muted px-2 py-0.5 text-[11px] font-bold text-foreground uppercase border border-border">
                          {comp.entityType.replace("_", " ")}
                        </span>
                      </td>

                      {/* Tax PIN */}
                      <td className="px-4 py-3.5 font-mono text-foreground font-bold">
                        {comp.taxPin}
                      </td>

                      {/* Jurisdiction */}
                      <td className="px-4 py-3.5 text-foreground">
                        <div className="font-semibold">{comp.city}</div>
                        <div className="text-[10px] text-muted-foreground">{comp.country}</div>
                      </td>

                      {/* Primary Signatory */}
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-foreground">{comp.primaryContact.name}</div>
                        <div className="text-[11px] text-muted-foreground">{comp.primaryContact.title}</div>
                      </td>

                      {/* Contracts count */}
                      <td className="px-4 py-3.5">
                        <span className="rounded-full bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 text-[11px] font-bold tabular-nums">
                          {activeContractCount} Contracts
                        </span>
                      </td>

                      {/* Risk Profiling */}
                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize",
                            comp.riskRating === "low" &&
                            "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30",
                            comp.riskRating === "medium" &&
                            "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30",
                            comp.riskRating === "high" &&
                            "bg-destructive/15 text-destructive border border-destructive/30"
                          )}
                        >
                          {comp.riskRating} Risk
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          href={`/parties/${comp.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-bold text-foreground hover:bg-muted hover:text-primary transition-colors"
                        >
                          <span>Dossier</span>
                          <ChevronRight className="size-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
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
              <strong className="text-foreground">{totalItems}</strong> counterparties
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
                  options={PAGE_SIZE_OPTIONS}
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
    </div>
  );
}
