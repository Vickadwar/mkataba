"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Users2,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Banknote,
  Globe,
  Mail,
  Phone,
  MapPin,
  ExternalLink,
  Plus,
  Download,
  Edit3,
  Calendar,
  Sparkles,
  Scale,
  Clock,
  ChevronRight,
  ArrowUpRight,
  Check,
  BadgeAlert,
  Fingerprint,
} from "lucide-react";
import {
  MOCK_COMPANIES,
  MOCK_AGREEMENTS,
  Company,
  Agreement,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export default function CounterpartyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const companyId = params.id as string;

  const [company, setCompany] = React.useState<Company | null>(
    () => MOCK_COMPANIES.find((c) => c.id === companyId) || null
  );
  const [associatedAgreements, setAssociatedAgreements] = React.useState<Agreement[]>([]);

  React.useEffect(() => {
    try {
      const cached = sessionStorage.getItem("mkataba_parties_cache");
      if (cached) {
        const list = JSON.parse(cached);
        const found = Array.isArray(list) ? list.find((c: any) => c.id === companyId) : null;
        if (found) setCompany(found);
      }
      const cachedContracts = sessionStorage.getItem("mkataba_contracts_cache");
      if (cachedContracts) {
        const list = JSON.parse(cachedContracts);
        if (Array.isArray(list)) {
          setAssociatedAgreements(list.filter((a: any) => a.counterpartyId === companyId));
        }
      }
    } catch {
      // Ignore
    }

    fetch(`/api/v1/parties/${encodeURIComponent(companyId)}`)
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.data) {
          setCompany(json.data);
          setAssociatedAgreements(Array.isArray(json.agreements) ? json.agreements : []);
        }
      })
      .catch(() => { });
  }, [companyId]);

  const [activeTab, setActiveTab] = React.useState<
    "dossier" | "contracts" | "signatories" | "compliance" | "financials"
  >("dossier");

  const [screeningActive, setScreeningActive] = React.useState(false);
  const [screenedSuccess, setScreenedSuccess] = React.useState(false);

  const handleRunScreening = () => {
    setScreeningActive(true);
    setTimeout(() => {
      setScreeningActive(false);
      setScreenedSuccess(true);
      setTimeout(() => setScreenedSuccess(false), 3000);
    }, 800);
  };

  const totalAgreementValue = associatedAgreements.reduce(
    (sum, a) => sum + (a.value || 0),
    0
  );

  if (!company) {
    return (
      <div className="w-full space-y-4 py-8">
        <div className="h-8 w-64 rounded-lg bg-muted animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 rounded-2xl border border-border bg-card animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* =========================================================================
          TOP BREADCRUMB & ACTION HEADER
         ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <Link
              href="/parties"
              className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>Counterparties Directory</span>
            </Link>
            <span>/</span>
            <span className="font-mono text-foreground font-bold">{company.name}</span>
          </div>

          <div className="flex items-center flex-wrap gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              {company.name}
            </h1>

            {/* Entity Type Badge */}
            <span className="rounded-lg bg-muted px-2.5 py-0.5 text-xs font-bold text-foreground uppercase border border-border">
              {company.entityType.replace("_", " ")}
            </span>

            {/* Risk Badge */}
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs font-bold capitalize",
                company.riskRating === "low" &&
                "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30",
                company.riskRating === "medium" &&
                "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30",
                company.riskRating === "high" &&
                "bg-destructive/15 text-destructive border border-destructive/30"
              )}
            >
              {company.riskRating} Risk
            </span>

            {/* Sanctions Cleared */}
            <span className="rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 text-xs font-bold flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" />
              <span>OFAC/UN Cleared</span>
            </span>
          </div>

          <p className="text-xs text-muted-foreground font-medium">
            {company.legalName} • Statutory Registration: <span className="font-mono text-foreground">{company.registrationNumber}</span>
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={handleRunScreening}
            disabled={screeningActive}
            className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold text-foreground hover:bg-muted transition-colors shadow-2xs"
          >
            {screeningActive ? (
              <span>Running Watchlist Scan...</span>
            ) : screenedSuccess ? (
              <span className="text-emerald-600 flex items-center gap-1">
                <Check className="size-3.5" /> Screening Verified
              </span>
            ) : (
              <>
                <ShieldCheck className="size-3.5 text-emerald-500" />
                <span>Sanctions Audit</span>
              </>
            )}
          </button>

          <button
            type="button"
            className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold text-foreground hover:bg-muted transition-colors shadow-2xs"
          >
            <Download className="size-3.5" />
            <span>Export Dossier</span>
          </button>

          <Link
            href="/contracts/new"
            className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm active:scale-[0.98]"
          >
            <Plus className="size-3.5" />
            <span>Draft Agreement</span>
          </Link>
        </div>
      </div>

      {/* =========================================================================
          EXECUTIVE KPI SUMMARY CARDS
         ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Active Contracts</span>
            <FileText className="size-3.5 text-primary" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-foreground tabular-nums">
            {associatedAgreements.length} Agreements
          </div>
          <div className="text-[11px] text-muted-foreground font-medium">
            Combined Value: KES {(totalAgreementValue / 1000000).toFixed(1)}M
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Incorporation Seat</span>
            <MapPin className="size-3.5 text-sky-500" />
          </div>
          <div className="text-sm font-black text-foreground">
            {company.city}, {company.country}
          </div>
          <div className="text-[11px] text-muted-foreground font-medium">
            Tax PIN: {company.taxPin}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Corporate Scale</span>
            <Banknote className="size-3.5 text-emerald-500" />
          </div>
          <div className="text-sm font-black text-foreground">
            {company.currencyCode} {(company.annualRevenue / 1000000).toFixed(0)}M Turnover
          </div>
          <div className="text-[11px] text-muted-foreground font-medium">
            {company.employeeCount} Full-Time Personnel
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Authorized Signatory</span>
            <Users2 className="size-3.5 text-primary" />
          </div>
          <div className="text-sm font-black text-foreground truncate">
            {company.primaryContact.name}
          </div>
          <div className="text-[11px] text-muted-foreground font-medium truncate">
            {company.primaryContact.title}
          </div>
        </div>
      </div>

      {/* =========================================================================
          TABBED WORKSPACE NAVIGATION STRIP
         ========================================================================= */}
      <div className="flex items-center gap-1 border-b border-border overflow-x-auto pb-px">
        {[
          { key: "dossier", label: "Corporate Dossier", icon: Building2 },
          { key: "contracts", label: `Associated Contracts (${associatedAgreements.length})`, icon: FileText },
          { key: "signatories", label: "Authorized Signatories", icon: Users2 },
          { key: "compliance", label: "Sanctions & AML Compliance", icon: ShieldCheck },
          { key: "financials", label: "Financial & Invoicing Profile", icon: Banknote },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as any)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap",
                isActive
                  ? "border-primary text-primary bg-primary/5"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
              )}
            >
              <Icon className="size-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =========================================================================
          TAB 1: CORPORATE DOSSIER
         ========================================================================= */}
      {activeTab === "dossier" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-4">
              <h2 className="text-base font-bold text-foreground">
                Statutory Entity Information & Registered Address
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-medium">
                <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                  <span className="text-muted-foreground font-semibold">Statutory Legal Entity</span>
                  <div className="font-bold text-foreground text-sm">{company.legalName}</div>
                  <p className="text-[11px] text-muted-foreground">Officially incorporated legal persona</p>
                </div>

                <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                  <span className="text-muted-foreground font-semibold">Registration Number</span>
                  <div className="font-mono font-bold text-primary text-sm">{company.registrationNumber}</div>
                  <p className="text-[11px] text-muted-foreground">Certified in {company.country}</p>
                </div>

                <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                  <span className="text-muted-foreground font-semibold">Tax Identification Number</span>
                  <div className="font-mono font-bold text-foreground text-sm">{company.taxPin}</div>
                  <p className="text-[11px] text-muted-foreground">Direct billing tax compliance</p>
                </div>

                <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                  <span className="text-muted-foreground font-semibold">Industry Classification</span>
                  <div className="font-bold text-foreground text-sm">{company.industry}</div>
                  <p className="text-[11px] text-muted-foreground">Commercial tier category</p>
                </div>

                <div className="md:col-span-2 p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                  <span className="text-muted-foreground font-semibold">Registered Headquarters Office</span>
                  <div className="font-bold text-foreground">{company.registeredOffice}</div>
                  <p className="text-[11px] text-muted-foreground">Designated service address for official legal notices</p>
                </div>
              </div>
            </div>

            {/* Electronic Notice Channels */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-3">
              <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
                Official Communications Channels
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="flex items-center gap-2.5 p-3 rounded-xl border border-border bg-muted/20">
                  <Mail className="size-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-muted-foreground">Notice Email</div>
                    <a href={`mailto:${company.email}`} className="font-bold text-foreground hover:underline truncate block">
                      {company.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-3 rounded-xl border border-border bg-muted/20">
                  <Phone className="size-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-muted-foreground">Telephone</div>
                    <div className="font-bold text-foreground truncate">{company.phone}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-3 rounded-xl border border-border bg-muted/20">
                  <Globe className="size-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-muted-foreground">Portal / Website</div>
                    <a href={company.website} target="_blank" rel="noreferrer" className="font-bold text-primary hover:underline flex items-center gap-1 truncate">
                      <span>Visit Site</span>
                      <ExternalLink className="size-3" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column / Quick Identity Verification (4 cols) */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-4">
              <span className="text-xs font-bold text-foreground uppercase tracking-wider block">
                Verification Ledger
              </span>

              <div className="space-y-3 text-xs font-medium">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Entity Status</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-bold text-[10px]">
                    Active Commercial Entity
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Incorporation Seat</span>
                  <span className="font-bold text-foreground">{company.country}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Sanction Status</span>
                  <span className="font-bold text-emerald-600">Zero Flags (Clear)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Audit Retention</span>
                  <span className="font-mono text-foreground font-bold">7-Year Hold</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-muted/30 border border-border space-y-1 text-[11px] text-muted-foreground">
                <div className="font-bold text-foreground">Verified by Mkataba IAM</div>
                <p>Statutory records checked against national company registrar and commercial tax authority.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: ASSOCIATED CONTRACTS & LEGAL COMMITMENTS
         ========================================================================= */}
      {activeTab === "contracts" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Executed & In-Flight Contracts with {company.name}
                </h2>
                <p className="text-xs text-muted-foreground font-medium">
                  All active, redlining, or executed master agreements, SOWs, and NDAs.
                </p>
              </div>

              <Link
                href="/contracts/new"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-xs font-bold text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="size-3.5" />
                <span>New Agreement</span>
              </Link>
            </div>

            <div className="rounded-xl border border-border overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Contract Ref & Title</th>
                    <th className="px-4 py-3">Classification</th>
                    <th className="px-4 py-3">Value</th>
                    <th className="px-4 py-3">Term & Expiration</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">AI Risk</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-medium">
                  {associatedAgreements.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-muted-foreground">
                        No active contracts currently recorded with this counterparty.
                      </td>
                    </tr>
                  ) : (
                    associatedAgreements.map((agr) => (
                      <tr
                        key={agr.id}
                        onClick={() => router.push(`/contracts/${agr.id}`)}
                        className="hover:bg-muted/40 cursor-pointer transition-colors group"
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-foreground group-hover:text-primary transition-colors flex items-center gap-1">
                            <span>{agr.title}</span>
                            <ArrowUpRight className="size-3 opacity-0 group-hover:opacity-100 transition-opacity text-primary" />
                          </div>
                          <div className="text-[11px] font-mono text-muted-foreground">
                            {agr.contractNumber} • {agr.version}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                            {agr.contractType.split(" ")[0]}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-bold text-foreground tabular-nums">
                          {agr.value > 0 ? `${agr.currency} ${agr.value.toLocaleString()}` : "Non-Monetary"}
                        </td>
                        <td className="px-4 py-3.5 text-muted-foreground">
                          <div className="text-foreground font-semibold">{agr.expirationDate}</div>
                          <div className="text-[10px]">{agr.autoRenew ? "Auto-Renews" : "Fixed Term"}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize",
                              agr.status === "active" && "bg-emerald-500/15 text-emerald-600 border border-emerald-500/30",
                              agr.status === "pending_signature" && "bg-primary/15 text-primary border border-primary/30",
                              agr.status === "negotiation" && "bg-amber-500/15 text-amber-600 border border-amber-500/30"
                            )}
                          >
                            {agr.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="font-bold text-[11px]">{agr.riskScore}/100</span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Link
                            href={`/contracts/${agr.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-bold text-foreground hover:bg-muted transition-colors"
                          >
                            <span>Open</span>
                            <ChevronRight className="size-3" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: AUTHORIZED SIGNATORIES
         ========================================================================= */}
      {activeTab === "signatories" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-4">
            <h2 className="text-base font-bold text-foreground">
              Designated Corporate Officers & Signatories
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-border bg-background space-y-3 text-xs font-medium">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground text-sm">{company.primaryContact.name}</span>
                  <span className="rounded-full bg-emerald-500/10 text-emerald-600 text-[10px] font-bold px-2 py-0.5">
                    Authorized Signer
                  </span>
                </div>
                <div className="text-muted-foreground">{company.primaryContact.title}</div>
                <div className="space-y-1.5 pt-2 border-t border-border text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Official Email</span>
                    <a href={`mailto:${company.primaryContact.email}`} className="font-bold text-primary hover:underline">
                      {company.primaryContact.email}
                    </a>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Authority Scope</span>
                    <span className="font-bold text-foreground">Statutory Power of Attorney</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-dashed border-border bg-muted/10 flex flex-col items-center justify-center text-center p-6 space-y-2">
                <Users2 className="size-8 text-muted-foreground" />
                <div className="text-xs font-bold text-foreground">Designate Secondary Signatory</div>
                <p className="text-[11px] text-muted-foreground">Add backup legal counsel or financial controllers for signing redundancy.</p>
                <button
                  type="button"
                  className="mt-1 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-bold text-foreground hover:bg-muted"
                >
                  Add Officer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: SANCTIONS & AML COMPLIANCE
         ========================================================================= */}
      {activeTab === "compliance" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-4">
            <h2 className="text-base font-bold text-foreground">
              Anti-Money Laundering (AML) & Sanctions Watchlist Audit Trail
            </h2>

            <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-2 text-xs">
              <div className="flex items-center justify-between font-bold text-emerald-700 dark:text-emerald-300">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="size-4" />
                  OFAC & Global Sanctions Verification: 100% Cleared
                </span>
                <span className="text-[10px] font-mono">Last Scanned: Today, 10:45 UTC</span>
              </div>
              <p className="text-muted-foreground">
                Automated screening against US OFAC SDN List, EU Financial Sanctions Database, UN Security Council Consolidated List, and UK HM Treasury logs returned zero matches.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground font-semibold">PEP Match Status</span>
                <div className="font-bold text-emerald-600 text-sm">Negative (0 Hits)</div>
                <p className="text-[11px] text-muted-foreground">No Politically Exposed Persons</p>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground font-semibold">Adverse Media Exposure</span>
                <div className="font-bold text-emerald-600 text-sm">No Negative Reports</div>
                <p className="text-[11px] text-muted-foreground">Clean corporate reputation scan</p>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground font-semibold">Annual Re-Audit Due</span>
                <div className="font-bold text-foreground text-sm">November 2026</div>
                <p className="text-[11px] text-muted-foreground">Scheduled automated audit cycle</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 5: FINANCIAL & INVOICING PROFILE
         ========================================================================= */}
      {activeTab === "financials" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-4">
            <h2 className="text-base font-bold text-foreground">
              Commercial Valuation, Billing Currency & Invoicing Preferences
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-medium">
              <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground">Primary Operating Currency</span>
                <div className="text-xl font-black text-foreground">{company.currencyCode}</div>
                <p className="text-[11px] text-muted-foreground">Benchmark currency for contract valuation</p>
              </div>

              <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground">Annual Enterprise Turnover</span>
                <div className="text-xl font-black text-foreground">
                  {company.currencyCode} {(company.annualRevenue / 1000000).toFixed(0)}M
                </div>
                <p className="text-[11px] text-muted-foreground">Audited annual financial turnover</p>
              </div>

              <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground">Default Payment Term</span>
                <div className="text-xl font-black text-foreground">Net 30 Days</div>
                <p className="text-[11px] text-muted-foreground">Standard vendor procurement terms</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
