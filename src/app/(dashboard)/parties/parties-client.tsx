"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle2,
} from "lucide-react";
import {
  PageHeader,
  MetricStrip,
  PillFilterBar,
  StatusPill,
  type StatusTone,
} from "@/components/ui/compact-primitives";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";

export interface PartySummaryRow {
  id: string;
  name: string;
  legalName: string;
  registrationNumber: string;
  taxPin: string;
  industry: string;
  country: string;
  city: string;
  currency: string;
  riskRating: "low" | "medium" | "high";
  status: string;
  email: string;
  phone: string;
  website: string;
  contractsCount: number;
  totalValue: number;
  contactsCount: number;
}

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "10", label: "10 / page" },
  { value: "20", label: "20 / page" },
  { value: "50", label: "50 / page" },
];

function getRiskPill(risk: string): { label: string; tone: StatusTone } {
  if (risk === "high") return { label: "High Risk", tone: "danger" };
  if (risk === "medium") return { label: "Medium", tone: "warning" };
  return { label: "Low Risk", tone: "success" };
}

export function PartiesClient({
  initialData,
}: {
  initialData: { parties: PartySummaryRow[]; totalAgreementsCount: number };
}) {
  const router = useRouter();
  const [parties, setParties] = React.useState<PartySummaryRow[]>(initialData.parties);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedRisk, setSelectedRisk] = React.useState("ALL");
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const [addModalOpen, setAddModalOpen] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newLegalName, setNewLegalName] = React.useState("");
  const [newReg, setNewReg] = React.useState("");
  const [newTaxPin, setNewTaxPin] = React.useState("");
  const [newIndustry, setNewIndustry] = React.useState("");
  const [newCurrency, setNewCurrency] = React.useState("KES");
  const [newEmail, setNewEmail] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return parties.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.legalName.toLowerCase().includes(q) ||
        p.registrationNumber.toLowerCase().includes(q) ||
        p.industry.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q);
      const matchesRisk = selectedRisk === "ALL" || p.riskRating === selectedRisk;
      return matchesSearch && matchesRisk;
    });
  }, [parties, searchQuery, selectedRisk]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedRisk]);

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginated = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const lowRiskCount = parties.filter((p) => p.riskRating === "low").length;
  const medRiskCount = parties.filter((p) => p.riskRating === "medium").length;
  const highRiskCount = parties.filter((p) => p.riskRating === "high").length;

  const handleAddParty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/v1/parties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          legalName: newLegalName.trim() || newName.trim(),
          registrationNumber: newReg.trim(),
          taxPin: newTaxPin.trim(),
          industry: newIndustry.trim() || "Commercial Services",
          currency: newCurrency,
          email: newEmail.trim(),
        }),
      });
      if (res.ok) {
        const refreshed = await fetch("/api/v1/parties", { cache: "no-store" }).then((r) => r.json());
        if (refreshed?.success && Array.isArray(refreshed.data)) {
          setParties(refreshed.data);
        }
        setAddModalOpen(false);
        setNewName("");
        setNewLegalName("");
        setNewReg("");
        setNewTaxPin("");
        setNewIndustry("");
        setNewEmail("");
        setToast("Counterparty added.");
        setTimeout(() => setToast(null), 3000);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-4 pb-8">
      <PageHeader
        title="Counterparties"
        count={`${parties.length} organizations`}
        subtitle="External vendors, clients, legal registration identifiers, and risk profiles."
        actions={
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 shadow-2xs"
          >
            <Plus className="size-3.5" />
            <span>Add Counterparty</span>
          </button>
        }
      />

      {toast && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] font-medium text-emerald-700">
          <CheckCircle2 className="size-3.5" />
          <span>{toast}</span>
        </div>
      )}

      <MetricStrip
        items={[
          { label: "Registered Counterparties", value: parties.length, subtext: "Active external organizations" },
          { label: "Linked Contracts", value: initialData.totalAgreementsCount, subtext: "Across active entities", tone: "primary" },
          { label: "Low Risk Verified", value: lowRiskCount, subtext: "Standard due diligence passed", tone: "success" },
          { label: "Elevated Risk", value: medRiskCount + highRiskCount, subtext: `${highRiskCount} high risk`, tone: highRiskCount > 0 ? "danger" : "default" },
        ]}
      />

      <PillFilterBar
        value={selectedRisk}
        onChange={setSelectedRisk}
        options={[
          { id: "ALL", label: "All Counterparties", count: parties.length },
          { id: "low", label: "Low Risk", count: lowRiskCount },
          { id: "medium", label: "Medium Risk", count: medRiskCount },
          { id: "high", label: "High Risk", count: highRiskCount },
        ]}
      />

      {/* Compact Table Card — Tuned cleanly for 100% Browser Zoom */}
      <div className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)] overflow-visible">
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 border-b border-border">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, registration #, country, industry..."
              className="w-full h-8 rounded-lg border border-border bg-background/60 pl-8 pr-3 text-[12px] outline-none focus:border-primary focus:bg-card"
            />
          </div>
          <span className="text-[11.5px] text-muted-foreground hidden sm:inline">
            {totalItems} showing
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-[11px] font-medium text-muted-foreground">
                <th className="px-4 py-2.5">Counterparty</th>
                <th className="px-3 py-2.5">Jurisdiction &amp; Industry</th>
                <th className="px-3 py-2.5">Reg # / Tax PIN</th>
                <th className="px-3 py-2.5 text-center">Contracts</th>
                <th className="px-3 py-2.5 text-right">Portfolio Value</th>
                <th className="px-3 py-2.5">Risk</th>
                <th className="px-3 py-2.5 text-right w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/80">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-[12px] text-muted-foreground">
                    No counterparties found matching your search.
                  </td>
                </tr>
              ) : (
                paginated.map((party) => {
                  const risk = getRiskPill(party.riskRating);
                  return (
                    <tr
                      key={party.id}
                      onClick={() => router.push(`/parties/${party.id}`)}
                      className="hover:bg-muted/30 cursor-pointer transition-colors group"
                    >
                      <td className="px-4 py-2.5 max-w-[240px]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                            <Building2 className="size-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-medium text-foreground truncate group-hover:text-primary transition-colors">
                              {party.name}
                            </div>
                            <div className="text-[11px] text-muted-foreground truncate">
                              {party.legalName}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-2.5 max-w-[180px]">
                        <div className="text-[12px] text-foreground truncate">{party.country}</div>
                        <div className="text-[11px] text-muted-foreground truncate">{party.industry}</div>
                      </td>

                      <td className="px-3 py-2.5 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        <div>{party.registrationNumber}</div>
                        <div className="text-[10.5px] opacity-80">{party.taxPin}</div>
                      </td>

                      <td className="px-3 py-2.5 text-center">
                        <span className="inline-flex items-center justify-center rounded-md bg-muted px-2 py-0.5 text-[11.5px] font-medium text-foreground tabular-nums">
                          {party.contractsCount}
                        </span>
                      </td>

                      <td className="px-3 py-2.5 text-right text-[12px] font-medium text-foreground tabular-nums whitespace-nowrap">
                        {party.totalValue > 0
                          ? `${party.currency} ${party.totalValue.toLocaleString()}`
                          : "—"}
                      </td>

                      <td className="px-3 py-2.5">
                        <StatusPill label={risk.label} tone={risk.tone} />
                      </td>

                      <td className="px-3 py-2.5 text-right">
                        <ChevronRight className="size-3.5 text-muted-foreground group-hover:text-primary inline" />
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
            {Math.min(currentPage * pageSize, totalItems)} of {totalItems} counterparties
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

      {/* Add Counterparty Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-foreground">Add Counterparty</h3>
              <button type="button" onClick={() => setAddModalOpen(false)} className="p-1 text-muted-foreground">
                <X className="size-4" />
              </button>
            </div>
            <form onSubmit={handleAddParty} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">Display Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Safaricom PLC"
                  className="w-full h-8 rounded-lg border border-border bg-background px-3 text-[12px]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">Registered Legal Name</label>
                <input
                  type="text"
                  value={newLegalName}
                  onChange={(e) => setNewLegalName(e.target.value)}
                  placeholder="e.g. Safaricom Public Limited Company"
                  className="w-full h-8 rounded-lg border border-border bg-background px-3 text-[12px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">Registration #</label>
                  <input
                    type="text"
                    value={newReg}
                    onChange={(e) => setNewReg(e.target.value)}
                    className="w-full h-8 rounded-lg border border-border bg-background px-3 text-[12px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">Tax PIN / VAT</label>
                  <input
                    type="text"
                    value={newTaxPin}
                    onChange={(e) => setNewTaxPin(e.target.value)}
                    className="w-full h-8 rounded-lg border border-border bg-background px-3 text-[12px]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">Industry</label>
                  <input
                    type="text"
                    value={newIndustry}
                    onChange={(e) => setNewIndustry(e.target.value)}
                    placeholder="e.g. Telecommunications"
                    className="w-full h-8 rounded-lg border border-border bg-background px-3 text-[12px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">Currency</label>
                  <ModernSelect
                    value={newCurrency}
                    onChange={setNewCurrency}
                    options={[
                      { value: "KES", label: "KES" },
                      { value: "USD", label: "USD" },
                      { value: "UGX", label: "UGX" },
                      { value: "TZS", label: "TZS" },
                      { value: "RWF", label: "RWF" },
                      { value: "EUR", label: "EUR" },
                    ]}
                    size="sm"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">Primary Legal Contact Email</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="legal@counterparty.com"
                  className="w-full h-8 rounded-lg border border-border bg-background px-3 text-[12px]"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="h-8 rounded-lg border border-border px-3 text-[12px] font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-8 rounded-lg bg-primary px-4 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Counterparty"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
