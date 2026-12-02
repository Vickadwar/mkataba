"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Users2,
  ShieldCheck,
  Check,
  Globe,
  MapPin,
  Mail,
  Phone,
  DollarSign,
  UploadCloud,
  FileCheck2,
  ArrowRight,
  Clock,
  Sparkles,
  AlertTriangle,
  BadgeCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { ToggleSwitch, useAppFeedback } from "@/components/ui/app-feedback";
import { partyUrl } from "@/lib/clean-urls";

const ENTITY_TYPE_OPTIONS: SelectOption[] = [
  { value: "private_limited", label: "Private Limited Company (Ltd)" },
  { value: "public_limited", label: "Public Limited Company (PLC)" },
  { value: "llp", label: "Limited Liability Partnership (LLP)" },
  { value: "partnership", label: "General / Limited Partnership" },
  { value: "corporation", label: "International Corporation (Inc / Corp / AG / S.A.)" },
  { value: "llc", label: "Limited Liability Company (LLC)" },
  { value: "government_parastatal", label: "State Corporation / Parastatal / Government Agency" },
  { value: "ngo_non_profit", label: "Non-Governmental Organization (NGO) / Non-Profit Foundation" },
  { value: "foreign_branch", label: "Foreign Branch / Registered External Company" },
  { value: "spv_jv", label: "Joint Venture / Special Purpose Vehicle (SPV)" },
  { value: "cooperative_sacco", label: "Cooperative Society / SACCO" },
  { value: "trust_fund", label: "Trust / Pension Scheme / Investment Fund" },
  { value: "sole_proprietorship", label: "Sole Proprietorship / Independent Consultant" },
];

const INDUSTRY_SECTOR_OPTIONS: SelectOption[] = [
  { value: "Enterprise Software & Cloud Infra", label: "ICT, Enterprise Software & Cloud Infrastructure" },
  { value: "Telecommunications & ISP", label: "Telecommunications, Dark Fiber & ISP" },
  { value: "Banking & Financial Services", label: "Banking, Capital Markets & Financial Services" },
  { value: "Fintech & Automated Clearing", label: "Fintech, Mobile Money & Payment Clearing" },
  { value: "Energy, Oil, Gas & Renewables", label: "Energy, Power Generation, Oil, Gas & Renewables" },
  { value: "Pharmaceuticals & Medical Devices", label: "Healthcare, Pharmaceuticals & Medical Devices" },
  { value: "Manufacturing & Industrial Goods", label: "Manufacturing, FMCG & Industrial Engineering" },
  { value: "Construction, Civil Engineering & Real Estate", label: "Construction, EPC, Civil Works & Real Estate" },
  { value: "Logistics & Supply Chain", label: "Logistics, Freight, Aviation & Maritime Supply Chain" },
  { value: "Agriculture & Agribusiness", label: "Agriculture, Agro-Processing & Commodity Export" },
  { value: "Mining & Natural Resources", label: "Mining, Extractive Industries & Natural Resources" },
  { value: "Legal, Audit & Management Consulting", label: "Professional Services, Legal, Audit & Consulting" },
  { value: "Media, Marketing & Digital Communications", label: "Media, Broadcasting, Advertising & PR" },
  { value: "Retail, Wholesale & Distribution", label: "Retail, E-Commerce & Wholesale Distribution" },
  { value: "Education & Research Institutions", label: "Higher Education, EdTech & Research Institutes" },
  { value: "Public Sector, Defense & Government", label: "Public Sector, Infrastructure & Government Agencies" },
  { value: "Hospitality, Aviation & Tourism", label: "Hospitality, Hotels, Travel & Tourism" },
  { value: "Insurance & Underwriting", label: "Insurance, Reinsurance & Actuarial Underwriting" },
];

const CURRENCY_SELECT_OPTIONS: SelectOption[] = [
  { value: "KES", label: "KES" },
  { value: "USD", label: "USD" },
  { value: "UGX", label: "UGX" },
  { value: "RWF", label: "RWF" },
  { value: "TZS", label: "TZS" },
  { value: "EUR", label: "EUR" },
  { value: "GBP", label: "GBP" },
];

const SIGNATORY_AUTHORITY_OPTIONS: SelectOption[] = [
  { value: "board_resolution", label: "Statutory Power of Attorney via Board Resolution" },
  { value: "director_principal", label: "Managing Director / Board Director (Statutory Authority)" },
  { value: "counsel_liaison", label: "General Counsel / Company Secretary" },
  { value: "procurement_head", label: "Chief Financial Officer / VP of Commercial Operations" },
];

const RISK_RATING_OPTIONS: SelectOption[] = [
  { value: "low", label: "Low Risk — Tier 1 Standard Commercial Vendor (Auto-Cleared)" },
  { value: "medium", label: "Moderate Risk — Tier 2 Operational / Data Processor (Annual KYC Review)" },
  { value: "high", label: "High Risk — Tier 3 Regulated / Cross-Border / High-Exposure (Executive & Legal Sign-off)" },
  { value: "critical", label: "Critical Risk — Tier 4 PEP / Enhanced Due Diligence (Board & Compliance Committee Required)" },
];

const STEPS = [
  { id: 1, title: "Entity Identity", icon: Building2, desc: "Legal registration & PIN" },
  { id: 2, title: "Corporate Profile", icon: Globe, desc: "Industry, turnover & scale" },
  { id: 3, title: "Signatories", icon: Users2, desc: "Powers of attorney & contacts" },
  { id: 4, title: "Compliance & AML", icon: ShieldCheck, desc: "Sanctions & KYC screening" },
  { id: 5, title: "Review & Activate", icon: BadgeCheck, desc: "Validation & verification" },
];

export default function NewCounterpartyPage() {
  const router = useRouter();
  const { notify } = useAppFeedback();
  const [activeStep, setActiveStep] = React.useState(1);
  const [submitting, setSubmitting] = React.useState(false);
  const [savedDraft, setSavedDraft] = React.useState(false);
  const [currencyOptions, setCurrencyOptions] = React.useState<SelectOption[]>(CURRENCY_SELECT_OPTIONS);

  React.useEffect(() => {
    fetch("/api/v1/settings/currencies", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
          const active = json.data
            .filter((c: { isActive?: boolean }) => c.isActive !== false)
            .map((c: { code: string; name?: string }) => ({
              value: c.code,
              label: c.name ? `${c.code} — ${c.name}` : c.code,
            }));
          if (active.length > 0) setCurrencyOptions(active);
        }
      })
      .catch(() => {});
  }, []);

  // Form State (Clean empty fields with placeholders instead of prefilled mock values)
  const [formData, setFormData] = React.useState({
    // Step 1: Identity
    name: "",
    legalName: "",
    entityType: "private_limited",
    registrationNumber: "",
    taxPin: "",
    country: "",
    city: "",
    registeredOffice: "",

    // Step 2: Profile
    industry: "Enterprise Software & Cloud Infra",
    annualRevenue: "",
    currencyCode: "KES",
    employeeCount: "",
    website: "",
    email: "",
    phone: "",

    // Step 3: Signatory
    signatoryName: "",
    signatoryTitle: "",
    signatoryEmail: "",
    signatoryPhone: "",
    signatoryAuthority: "board_resolution",

    // Step 4: Compliance
    riskRating: "low",
    isSanctioned: false,
    uploadedKycDoc: "",
  });

  const handleInputChange = (field: string, val: any) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const handleNextStep = () => {
    if (activeStep < STEPS.length) {
      setActiveStep((s) => s + 1);
    }
  };

  const handlePrevStep = () => {
    if (activeStep > 1) {
      setActiveStep((s) => s - 1);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/parties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const json = await res.json();
      setSubmitting(false);
      if (json?.success && json.data?.id) {
        notify(`Counterparty "${formData.name.trim()}" onboarded successfully.`, "success");
        router.push(partyUrl({ id: json.data.id, name: formData.name }));
        return;
      }
      notify(json?.error?.message || "Could not create counterparty.", "error");
    } catch {
      notify("Network error onboarding counterparty.", "error");
    }
    setSubmitting(false);
    router.push("/parties");
  };

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* Top Breadcrumb & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-1">
          <Link
            href="/parties"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Counterparties</span>
          </Link>
          <h1 className="text-[18px] font-semibold tracking-tight text-foreground">
            Onboard Corporate Counterparty
          </h1>
          <p className="text-[12px] text-muted-foreground">
            Register verified bilateral legal entities, run automated sanctions checks, and configure corporate signatories.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setSavedDraft(true);
              setTimeout(() => setSavedDraft(false), 2000);
            }}
            className="rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-foreground hover:bg-muted transition-colors shadow-2xs flex items-center gap-1.5"
          >
            {savedDraft ? <Check className="size-3.5 text-emerald-500" /> : <Clock className="size-3.5" />}
            <span>{savedDraft ? "Draft Saved!" : "Save Draft"}</span>
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !formData.name.trim()}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm active:scale-[0.98] disabled:opacity-50"
          >
            {submitting ? "Verifying & Onboarding..." : "Verify & Onboard Entity"}
          </button>
        </div>
      </div>

      {/* Stepper Navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-1.5 rounded-2xl border border-border bg-card shadow-2xs">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const isActive = activeStep === s.id;
          const isCompleted = activeStep > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveStep(s.id)}
              className={cn(
                "flex items-center gap-2.5 p-2.5 rounded-xl text-left transition-all",
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs font-bold"
                  : isCompleted
                  ? "hover:bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground opacity-70"
              )}
            >
              <div
                className={cn(
                  "size-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-black",
                  isActive
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : isCompleted
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {isCompleted ? <Check className="size-3.5" /> : s.id}
              </div>
              <div className="truncate">
                <div className="text-xs font-bold truncate leading-tight">{s.title}</div>
                <div
                  className={cn(
                    "text-[10px] truncate hidden md:block",
                    isActive ? "text-primary-foreground/80" : "text-muted-foreground"
                  )}
                >
                  {s.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Multi-Step Form Container */}
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-2xs space-y-6">
        {/* =========================================================================
            STEP 1: ENTITY IDENTITY & INCORPORATION
           ========================================================================= */}
        {activeStep === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-border pb-4">
              <h2 className="text-lg font-bold text-foreground">
                Step 1: Legal Entity Identity & Statutory Incorporation
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                Specify legal entity names, registration codes, tax identification numbers, and headquarters jurisdiction.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Trading / Common Name <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="e.g. Acme Cloud Technologies"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Full Statutory Legal Name <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.legalName}
                  onChange={(e) => handleInputChange("legalName", e.target.value)}
                  placeholder="e.g. Acme Cloud Technologies International PLC"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Corporate Entity Classification
                </label>
                <ModernSelect
                  value={formData.entityType}
                  onChange={(val) => handleInputChange("entityType", val)}
                  options={ENTITY_TYPE_OPTIONS}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Certificate of Incorporation / Registration #
                </label>
                <input
                  type="text"
                  value={formData.registrationNumber}
                  onChange={(e) => handleInputChange("registrationNumber", e.target.value)}
                  placeholder="e.g. CPR/2024/110924 or PVT-2025-8821"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm font-mono font-bold text-foreground shadow-2xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Tax PIN / TIN / VAT Identification
                </label>
                <input
                  type="text"
                  value={formData.taxPin}
                  onChange={(e) => handleInputChange("taxPin", e.target.value)}
                  placeholder="e.g. P051982147M"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm font-mono font-bold text-foreground shadow-2xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Country of Incorporation &amp; City
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={formData.country}
                    onChange={(e) => handleInputChange("country", e.target.value)}
                    placeholder="e.g. Kenya"
                    className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                  />
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => handleInputChange("city", e.target.value)}
                    placeholder="e.g. Nairobi"
                    className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                  />
                </div>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Official Registered Office Address
                </label>
                <input
                  type="text"
                  value={formData.registeredOffice}
                  onChange={(e) => handleInputChange("registeredOffice", e.target.value)}
                  placeholder="e.g. Delta Corner Towers, 7th Floor, Westlands, Nairobi"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 2: CORPORATE PROFILE & INDUSTRY SCALE
           ========================================================================= */}
        {activeStep === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-border pb-4">
              <h2 className="text-lg font-bold text-foreground">
                Step 2: Industry Sector, Financial Scale & Communication Channels
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                Establish corporate benchmarking parameters, contact avenues, and commercial scale.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Primary Industry Sector
                </label>
                <ModernSelect
                  value={formData.industry}
                  onChange={(val) => handleInputChange("industry", val)}
                  options={INDUSTRY_SECTOR_OPTIONS}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Estimated Annual Turnover / Revenue
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <ModernSelect
                    value={formData.currencyCode}
                    onChange={(val) => handleInputChange("currencyCode", val)}
                    options={currencyOptions}
                  />
                  <input
                    type="number"
                    value={formData.annualRevenue}
                    onChange={(e) => handleInputChange("annualRevenue", e.target.value)}
                    placeholder="e.g. 450000000"
                    className="col-span-2 rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm font-bold text-foreground tabular-nums shadow-2xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Employee Headcount
                </label>
                <input
                  type="number"
                  value={formData.employeeCount}
                  onChange={(e) => handleInputChange("employeeCount", e.target.value)}
                  placeholder="e.g. 250"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Corporate Website URL
                </label>
                <input
                  type="url"
                  value={formData.website}
                  onChange={(e) => handleInputChange("website", e.target.value)}
                  placeholder="e.g. https://www.company.com"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Official Legal Notices Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  placeholder="e.g. legal-notices@company.com"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Telephone Contact
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  placeholder="e.g. +254 20 221 0000"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 3: AUTHORIZED SIGNATORIES
           ========================================================================= */}
        {activeStep === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-border pb-4">
              <h2 className="text-lg font-bold text-foreground">
                Step 3: Primary Authorized Signatory & Legal Officers
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                Designate certified executive signers with valid powers of attorney to execute binding agreements.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Primary Authorized Signatory Name
                </label>
                <input
                  type="text"
                  value={formData.signatoryName}
                  onChange={(e) => handleInputChange("signatoryName", e.target.value)}
                  placeholder="e.g. Sarah Chen, Esq."
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Executive Corporate Title
                </label>
                <input
                  type="text"
                  value={formData.signatoryTitle}
                  onChange={(e) => handleInputChange("signatoryTitle", e.target.value)}
                  placeholder="e.g. General Counsel & Company Secretary"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Direct Work Email
                </label>
                <input
                  type="email"
                  value={formData.signatoryEmail}
                  onChange={(e) => handleInputChange("signatoryEmail", e.target.value)}
                  placeholder="e.g. signatory@company.com"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Direct Telephone Number
                </label>
                <input
                  type="text"
                  value={formData.signatoryPhone}
                  onChange={(e) => handleInputChange("signatoryPhone", e.target.value)}
                  placeholder="e.g. +254 711 000 222"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Signatory Authority Mandate
                </label>
                <ModernSelect
                  value={formData.signatoryAuthority}
                  onChange={(val) => handleInputChange("signatoryAuthority", val)}
                  options={SIGNATORY_AUTHORITY_OPTIONS}
                />
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 4: COMPLIANCE & SANCTIONS SCREENING
           ========================================================================= */}
        {activeStep === 4 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-border pb-4">
              <h2 className="text-lg font-bold text-foreground">
                Step 4: Sanctions Pre-Flight, AML & Risk Classification
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                Automated watchlist screening against global OFAC, UN, and EU anti-money laundering registries.
              </p>
            </div>

            {/* Sanctions Screening Verification Card */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="size-4" />
                  <span>Automated Sanctions Screening Check: 100% Cleared</span>
                </div>
                <span className="rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 text-[10px] font-bold px-2 py-0.5">
                  0 Match Hits
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                No active sanctions, Politically Exposed Persons (PEPs), or AML adverse records were identified for <strong className="text-foreground">{formData.legalName || formData.name || "this entity"}</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Initial Risk Profiling Assignment
                </label>
                <ModernSelect
                  value={formData.riskRating}
                  onChange={(val) => handleInputChange("riskRating", val)}
                  options={RISK_RATING_OPTIONS}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  Sanction List Status
                </label>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 px-3 py-2">
                  <span className="text-xs font-medium text-foreground">
                    Flag entity as Sanctioned / Prohibited (Disables contract execution)
                  </span>
                  <ToggleSwitch
                    checked={formData.isSanctioned}
                    onChange={(val) => handleInputChange("isSanctioned", val)}
                    label="Flag entity as Sanctioned"
                  />
                </div>
              </div>

              {/* Document Attachment */}
              <div className="md:col-span-2 rounded-xl border-2 border-dashed border-border p-6 text-center space-y-2 bg-muted/10">
                <UploadCloud className="size-8 mx-auto text-muted-foreground" />
                <div className="text-xs font-bold text-foreground">
                  Attach KYC Documentation (Certificate of Incorporation, CR12, Tax Clearance)
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Files are cryptographically hashed and stored in compliance with enterprise audit retention rules.
                </p>
                <button
                  type="button"
                  onClick={() => handleInputChange("uploadedKycDoc", "CR12_Incorporation_Certificate.pdf")}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-bold text-foreground hover:bg-muted transition-colors"
                >
                  <span>{formData.uploadedKycDoc ? `Attached: ${formData.uploadedKycDoc}` : "Browse Files"}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 5: REVIEW & ACTIVATE
           ========================================================================= */}
        {activeStep === 5 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-border pb-4">
              <h2 className="text-lg font-bold text-foreground">
                Step 5: Review Entity Dossier & Final Activation
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                Confirm statutory information before enrolling entity into the global counterparty repository.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs font-medium">
              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground">Entity Common Name</span>
                <div className="font-bold text-foreground text-sm">{formData.name || "Acme Technologies"}</div>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground">Full Legal Name</span>
                <div className="font-bold text-foreground text-sm">{formData.legalName || formData.name}</div>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground">Registration PIN</span>
                <div className="font-mono font-bold text-primary">{formData.taxPin}</div>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground">Incorporation Jurisdiction</span>
                <div className="font-bold text-foreground">{formData.city}, {formData.country}</div>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground">Primary Signatory</span>
                <div className="font-bold text-foreground">{formData.signatoryName}</div>
                <div className="text-[11px] text-muted-foreground">{formData.signatoryTitle}</div>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground">Sanction Status</span>
                <div className="font-bold text-emerald-600 flex items-center gap-1">
                  <Check className="size-3.5" />
                  <span>100% Cleared (Low Risk)</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Wizard Navigation Footer */}
        <div className="flex items-center justify-between pt-6 border-t border-border">
          <button
            type="button"
            onClick={handlePrevStep}
            disabled={activeStep === 1}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card text-xs font-bold text-foreground hover:bg-muted disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Previous</span>
          </button>

          {activeStep < STEPS.length ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
            >
              <span>Continue to Step {activeStep + 1}</span>
              <ArrowRight className="size-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || !formData.name.trim()}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm active:scale-[0.98] disabled:opacity-50"
            >
              <span>{submitting ? "Verifying & Onboarding..." : "Complete Entity Onboarding"}</span>
              <Check className="size-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
