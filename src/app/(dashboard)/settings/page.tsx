"use client";

import * as React from "react";
import Link from "next/link";
import {
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  FileText,
  Lock,
  Unlock,
  KeyRound,
  Database,
  Cpu,
  Clock,
  Calendar,
  Hash,
  AlertTriangle,
  CheckCircle2,
  Download,
  UploadCloud,
  FileSignature,
  FileCode,
  Building,
  Users2,
  Sparkles,
  RefreshCw,
  Sliders,
  Eye,
  Archive,
  Trash2,
  Layers,
  ChevronRight,
  Info,
  Check,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";

type SettingsTab = "security" | "retention" | "serialization" | "clearance" | "intelligence" | "audit";

interface LegalHoldRecord {
  id: string;
  code: string;
  title: string;
  reason: string;
  initiatedBy: string;
  affectedContracts: number;
  dateImposed: string;
  status: "ACTIVE" | "PENDING_RELEASE";
}

const MOCK_LEGAL_HOLDS: LegalHoldRecord[] = [
  {
    id: "hold-1",
    code: "LGL-HOLD-2024-001",
    title: "Project Apex Commercial Dispute & Discovery",
    reason: "Civil subpoena issued by High Court Commercial Division regarding cloud SLA penalties.",
    initiatedBy: "Amina Al-Mansoor (General Counsel)",
    affectedContracts: 14,
    dateImposed: "2024-11-12",
    status: "ACTIVE",
  },
  {
    id: "hold-2",
    code: "LGL-HOLD-2025-014",
    title: "FY2023 Cross-Border Transfer Pricing Audit",
    reason: "Statutory tax authority compliance review on international IP licensing agreements.",
    initiatedBy: "Eleanor Sterling (VP Finance & Tax)",
    affectedContracts: 8,
    dateImposed: "2025-03-04",
    status: "ACTIVE",
  },
  {
    id: "hold-3",
    code: "LGL-HOLD-2026-003",
    title: "Merger & Acquisition Exclusivity Period",
    reason: "Antitrust filing preservation order covering all enterprise vendor MSA disclosures.",
    initiatedBy: "Board of Directors Secretariat",
    affectedContracts: 26,
    dateImposed: "2026-01-18",
    status: "ACTIVE",
  },
];

interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  category: "RETENTION" | "SECURITY" | "SERIALIZATION" | "OCR";
  hash: string;
}

const MOCK_AUDIT_LOGS: AuditEntry[] = [
  {
    id: "aud-01",
    timestamp: "2026-10-23 09:41:12",
    actor: "Amina Al-Mansoor",
    action: "Enforced 7-Year Statutory Lock",
    target: "Policy Rule #RET-STAT-7YR",
    category: "RETENTION",
    hash: "e3b0c442...89a1",
  },
  {
    id: "aud-02",
    timestamp: "2026-10-23 08:15:30",
    actor: "System Engine",
    action: "Serialized Agreement Intake",
    target: "MKT-2026-PRC-0941 (Apex Cloud MSA)",
    category: "SERIALIZATION",
    hash: "7f83b165...7f01",
  },
  {
    id: "aud-03",
    timestamp: "2026-10-22 17:22:04",
    actor: "Beatrice Vance",
    action: "Accessed Level 4 HR Vault",
    target: "Executive Employment Agreement (CTO-2026)",
    category: "SECURITY",
    hash: "9b71d224...15c2",
  },
  {
    id: "aud-04",
    timestamp: "2026-10-22 14:05:18",
    actor: "Mkataba AI / Paperless",
    action: "OCR Text Layer Extraction (94.2% conf)",
    target: "DocuSeal Envelope #DS-9042",
    category: "OCR",
    hash: "4a28f110...e42a",
  },
  {
    id: "aud-05",
    timestamp: "2026-10-21 11:30:00",
    actor: "Eleanor Sterling",
    action: "Verified Immutable WORM Glacier Seal",
    target: "Vault Storage Cluster Nairobi-01",
    category: "RETENTION",
    hash: "1d8b827e...bc99",
  },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = React.useState<SettingsTab>("security");
  const [saveSuccess, setSaveSuccess] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [savingSettings, setSavingSettings] = React.useState(false);

  // Live DB Authentication, Provisioning & Holding Organization State
  const [allowEmailInvitations, setAllowEmailInvitations] = React.useState(false);
  const [twoFactorPolicy, setTwoFactorPolicy] = React.useState<"optional" | "admins" | "all">("optional");
  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = React.useState(480);
  const [minPasswordLength, setMinPasswordLength] = React.useState(10);
  const [holdingOrg, setHoldingOrg] = React.useState({
    name: "",
    legalName: "",
    registrationNumber: "",
    taxPin: "",
    countryCode: "KE",
    defaultCurrencyCode: "USD",
    officialEmail: "",
    industry: "",
  });

  const [availableCurrencies, setAvailableCurrencies] = React.useState<SelectOption[]>([
    { value: "USD", label: "USD — US Dollar" },
    { value: "KES", label: "KES — Kenyan Shilling" },
  ]);

  React.useEffect(() => {
    fetch("/api/v1/settings/security", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.data) {
          setAllowEmailInvitations(Boolean(json.data.allowEmailInvitations));
          setTwoFactorPolicy(json.data.twoFactorPolicy || "optional");
          setSessionTimeoutMinutes(Number(json.data.sessionTimeoutMinutes) || 480);
          setMinPasswordLength(Number(json.data.minPasswordLength) || 10);
          if (Array.isArray(json.data.availableCurrencies) && json.data.availableCurrencies.length > 0) {
            setAvailableCurrencies(
              json.data.availableCurrencies.map((c: { code: string; label: string }) => ({
                value: c.code,
                label: c.label,
              }))
            );
          }
          if (json.data.holdingOrganization) {
            setHoldingOrg({
              name: json.data.holdingOrganization.name || "",
              legalName: json.data.holdingOrganization.legalName || "",
              registrationNumber: json.data.holdingOrganization.registrationNumber || "",
              taxPin: json.data.holdingOrganization.taxPin || "",
              countryCode: json.data.holdingOrganization.countryCode || "KE",
              defaultCurrencyCode: json.data.holdingOrganization.defaultCurrencyCode || "USD",
              officialEmail: json.data.holdingOrganization.officialEmail || "",
              industry: json.data.holdingOrganization.industry || "",
            });
          }
        }
      })
      .catch(() => {});
  }, []);

  // Statutory Retention Config State
  const [retentionYears, setRetentionYears] = React.useState(7);
  const [strictStatutoryLock, setStrictStatutoryLock] = React.useState(true);
  const [tamperProofWORM, setTamperProofWORM] = React.useState(true);
  const [dispositionAction, setDispositionAction] = React.useState<"glacier" | "shred">("glacier");
  const [notifyBeforeExpiryDays, setNotifyBeforeExpiryDays] = React.useState(90);

  // Serialization Config State
  const [serialPrefix, setSerialPrefix] = React.useState("MKT");
  const [includeYear, setIncludeYear] = React.useState(true);
  const [includeDept, setIncludeDept] = React.useState(true);
  const [seqPadding, setSeqPadding] = React.useState<4 | 5 | 6>(4);
  const [yearlyReset, setYearlyReset] = React.useState(true);

  // OCR & Intelligence Config State
  const [ocrConfidenceThreshold, setOcrConfidenceThreshold] = React.useState(85);
  const [autoIndexPgVector, setAutoIndexPgVector] = React.useState(true);
  const [autoTagClauses, setAutoTagClauses] = React.useState(true);
  const [signingOrderDefault, setSigningOrderDefault] = React.useState<"sequential" | "parallel">("sequential");

  const currentYear = new Date().getFullYear();
  const sampleSequence = "0482".padStart(seqPadding, "0");
  const sampleSerializedId = `${serialPrefix}${includeYear ? `-${currentYear}` : ""}${includeDept ? "-LGL" : ""}-${sampleSequence}`;

  const handleSave = async () => {
    setSaveError(null);
    setSavingSettings(true);
    try {
      const res = await fetch("/api/v1/settings/security", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          allowEmailInvitations,
          twoFactorPolicy,
          sessionTimeoutMinutes,
          minPasswordLength,
          holdingOrganization: holdingOrg,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setSaveError(json?.error?.message || "Admin permission required to update company settings.");
        setSavingSettings(false);
        return;
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch {
      setSaveError("Failed to save settings to PostgreSQL.");
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="w-full space-y-4 pb-8 animate-in fade-in duration-300">
      {/* =========================================================================
          PAGE HEADER
          ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-card border border-border/70 rounded-lg p-3.5 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-secondary/15 flex items-center justify-center text-secondary">
              <Settings className="w-4 h-4" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
              Enterprise Governance & Settings
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                SOC2 / ISO 27001
              </span>
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure statutory 7-year document retention policies, tamper-proof WORM storage, serialization schemes, and clearance matrices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {saveSuccess && (
            <span className="flex items-center gap-1.5 text-xs text-secondary font-medium bg-secondary/10 px-2.5 py-1 rounded-md border border-secondary/20 animate-in fade-in">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Configuration Saved
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={savingSettings}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5" />
            {savingSettings ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {saveError && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-bold">
          <AlertTriangle className="size-4 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      {/* =========================================================================
          HORIZONTAL TAB NAVIGATION (Compact ClickUp Density)
          ========================================================================= */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-border text-xs scrollbar-none">
        <button
          onClick={() => setActiveTab("security")}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors",
            activeTab === "security"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
          )}
        >
          <KeyRound className="w-3.5 h-3.5" />
          Authentication, Provisioning &amp; Holding Org
        </button>

        <button
          onClick={() => setActiveTab("retention")}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors",
            activeTab === "retention"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
          )}
        >
          <Clock className="w-3.5 h-3.5" />
          7-Year Statutory Retention & Holds
          <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-warning/20 text-warning-foreground font-bold">
            Mandatory
          </span>
        </button>

        <button
          onClick={() => setActiveTab("serialization")}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors",
            activeTab === "serialization"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
          )}
        >
          <Hash className="w-3.5 h-3.5" />
          Document Serialization & Prefixes
        </button>

        <button
          onClick={() => setActiveTab("clearance")}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors",
            activeTab === "clearance"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
          )}
        >
          <Shield className="w-3.5 h-3.5" />
          Security Clearance & HR Vault Gates
        </button>

        <button
          onClick={() => setActiveTab("intelligence")}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors",
            activeTab === "intelligence"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
          )}
        >
          <Cpu className="w-3.5 h-3.5" />
          OCR & Vector Intelligence
        </button>

        <button
          onClick={() => setActiveTab("audit")}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors",
            activeTab === "audit"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
          )}
        >
          <Database className="w-3.5 h-3.5" />
          Cryptographic Audit Trail
        </button>
      </div>

      {/* =========================================================================
          TAB 0: AUTHENTICATION, USER PROVISIONING & HOLDING ORGANIZATION (LIVE DB)
          ========================================================================= */}
      {activeTab === "security" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 space-y-4">
            {/* User Provisioning & Auth Policy */}
            <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-2xs">
              <div>
                <h2 className="text-sm font-black text-foreground flex items-center gap-2">
                  <ShieldCheck className="size-4 text-primary" />
                  <span>Authentication &amp; Provisioning Policy</span>
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Control how new accounts are provisioned, Two-Factor Authentication enforcement, and session lifetimes.
                </p>
              </div>

              {/* Email Invitations Toggle */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/30 p-4">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-foreground">
                    Enable Email Invitations on User Creation
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {allowEmailInvitations
                      ? "ON: Admins can choose between Direct Provisioning and Email Invitation Links."
                      : "OFF (Recommended): Only Direct Account Provisioning with copyable temporary passwords is active."}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={allowEmailInvitations}
                  onClick={() => setAllowEmailInvitations((v) => !v)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                    allowEmailInvitations ? "bg-primary" : "bg-muted-foreground/30"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block size-4 transform rounded-full bg-white shadow transition-transform",
                      allowEmailInvitations ? "translate-x-6" : "translate-x-1"
                    )}
                  />
                </button>
              </div>

              {/* 2FA Enforcement Policy */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground block">
                  Two-Factor Authentication (TOTP 2FA) Policy
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: "optional", label: "Optional", desc: "Users opt in via 2FA Setup" },
                      { id: "admins", label: "Admins Only", desc: "Mandatory for Admin roles" },
                      { id: "all", label: "Mandatory All", desc: "Required for every user" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTwoFactorPolicy(opt.id)}
                      className={cn(
                        "rounded-xl border p-3 text-left transition-all",
                        twoFactorPolicy === opt.id
                          ? "border-primary bg-primary/10 ring-1 ring-primary"
                          : "border-border bg-background hover:bg-muted/40"
                      )}
                    >
                      <div className="text-xs font-bold text-foreground">{opt.label}</div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">
                    Session Expiry Timeout (Minutes)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={43200}
                    value={sessionTimeoutMinutes}
                    onChange={(e) => setSessionTimeoutMinutes(Number(e.target.value) || 480)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground"
                  />
                  <p className="text-[10px] text-muted-foreground">Default: 480 mins (8 hours)</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">
                    Minimum Password Length
                  </label>
                  <input
                    type="number"
                    min={8}
                    max={32}
                    value={minPasswordLength}
                    onChange={(e) => setMinPasswordLength(Number(e.target.value) || 10)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground"
                  />
                  <p className="text-[10px] text-muted-foreground">Enforced on password changes &amp; resets</p>
                </div>
              </div>
            </div>

            {/* Holding Organization Legal Profile */}
            <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-2xs">
              <div>
                <h2 className="text-sm font-black text-foreground flex items-center gap-2">
                  <Building className="size-4 text-primary" />
                  <span>Overall Holding Organization Profile</span>
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Root parent group entity governing all subsidiary operating entities.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-foreground block">Group Display Name</label>
                  <input
                    type="text"
                    value={holdingOrg.name}
                    onChange={(e) => setHoldingOrg((p) => ({ ...p, name: e.target.value }))}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground block">Registered Legal Name</label>
                  <input
                    type="text"
                    value={holdingOrg.legalName}
                    onChange={(e) => setHoldingOrg((p) => ({ ...p, legalName: e.target.value }))}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground block">Registration Number</label>
                  <input
                    type="text"
                    value={holdingOrg.registrationNumber}
                    onChange={(e) => setHoldingOrg((p) => ({ ...p, registrationNumber: e.target.value }))}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground block">Group Tax PIN / VAT ID</label>
                  <input
                    type="text"
                    value={holdingOrg.taxPin}
                    onChange={(e) => setHoldingOrg((p) => ({ ...p, taxPin: e.target.value }))}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground block">Reporting Currency</label>
                  <ModernSelect
                    value={holdingOrg.defaultCurrencyCode}
                    onChange={(val) => setHoldingOrg((p) => ({ ...p, defaultCurrencyCode: val }))}
                    options={availableCurrencies}
                    placeholder="Select currency"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground block">Official Group Email</label>
                  <input
                    type="email"
                    value={holdingOrg.officialEmail}
                    onChange={(e) => setHoldingOrg((p) => ({ ...p, officialEmail: e.target.value }))}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Entity Onboarding & IAM Quick Guide */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-border bg-card p-5 space-y-3 shadow-2xs">
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <Layers className="size-4 text-primary" />
                <span>Multi-Entity Onboarding Checklist</span>
              </h3>
              <p className="text-xs text-muted-foreground">
                Follow these 4 steps whenever you onboard a new country subsidiary or operating entity:
              </p>
              <ol className="space-y-2.5 text-xs">
                <li className="rounded-xl border border-border bg-muted/20 p-3 space-y-1">
                  <div className="font-bold text-foreground">1. Register Operating Entity</div>
                  <p className="text-[11px] text-muted-foreground">
                    Add the subsidiary&apos;s legal name, base currency, and Tax PIN.
                  </p>
                  <Link href="/departments/subsidiaries/new" className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline">
                    Onboard New Subsidiary Entity →
                  </Link>
                </li>
                <li className="rounded-xl border border-border bg-muted/20 p-3 space-y-1">
                  <div className="font-bold text-foreground">2. Configure Entity Departments &amp; Naming Series</div>
                  <p className="text-[11px] text-muted-foreground">
                    Create departments and contract numbering prefixes linked to the entity.
                  </p>
                  <Link href="/departments/new" className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline">
                    Create Department &amp; Prefix →
                  </Link>
                </li>
                <li className="rounded-xl border border-border bg-muted/20 p-3 space-y-1">
                  <div className="font-bold text-foreground">3. Define System Role Profiles (RBAC)</div>
                  <p className="text-[11px] text-muted-foreground">
                    Create custom non-admin or administrative Role Profiles for your organization.
                  </p>
                  <Link href="/users/roles" className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline">
                    Manage Role Profiles →
                  </Link>
                </li>
                <li className="rounded-xl border border-border bg-muted/20 p-3 space-y-1">
                  <div className="font-bold text-foreground">4. Provision Scoped Users</div>
                  <p className="text-[11px] text-muted-foreground">
                    Assign users to the new entity for strict row-level isolation (or Overall Holding for group oversight).
                  </p>
                  <Link href="/users/new" className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline">
                    Provision New Member →
                  </Link>
                </li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 1: 7-YEAR STATUTORY DOCUMENT RETENTION POLICY & LEGAL HOLDS
          ========================================================================= */}
      {activeTab === "retention" && (
        <div className="space-y-4">
          {/* Statutory Mandate Banner */}
          <div className="p-4 rounded-lg border border-primary/30 bg-primary/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-md bg-primary/20 text-primary flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-foreground">
                    7-Year Statutory Document Retention Policy (Active & Enforced)
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary/15 text-secondary border border-secondary/30">
                    Compliant: Companies Act & ISO 27001
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-4xl">
                  Under statutory corporate law, tax statutes (KRA / IRS / HMRC), and corporate governance frameworks, all executed commercial contracts, vendor agreements, amendments, and financial schedules must be preserved for a strict mandatory minimum of <strong>7 years</strong> following the termination or expiration date. Mkataba enforces immutable WORM storage locks to prevent premature deletion.
                </p>
              </div>
            </div>

            <div className="shrink-0 flex items-center gap-2">
              <button className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md bg-card border border-border hover:bg-accent transition-colors text-foreground shadow-xs">
                <Download className="w-3.5 h-3.5 text-muted-foreground" />
                Export Retention Certificate
              </button>
            </div>
          </div>

          {/* Retention Configuration Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Policy Parameters */}
            <div className="md:col-span-2 bg-card border border-border/70 rounded-lg p-4 space-y-4 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-border/60">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Statutory Clock & Retention Parameters
                  </h3>
                </div>
                <span className="text-[11px] text-muted-foreground">Immutable Policy #RET-STAT-7YR</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Mandatory Retention Duration</span>
                    <span className="text-primary font-bold">{retentionYears} Years (84 Months)</span>
                  </label>
                  <input
                    type="range"
                    min="7"
                    max="15"
                    step="1"
                    value={retentionYears}
                    onChange={(e) => setRetentionYears(Number(e.target.value))}
                    className="w-full accent-primary cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
                    <span>7 yrs (Statutory Min)</span>
                    <span>10 yrs (High Risk)</span>
                    <span>15 yrs (Permanent)</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Pre-Expiration Advisory Window</span>
                    <span className="text-foreground font-bold">{notifyBeforeExpiryDays} Days</span>
                  </label>
                  <select
                    value={notifyBeforeExpiryDays}
                    onChange={(e) => setNotifyBeforeExpiryDays(Number(e.target.value))}
                    className="w-full text-xs bg-muted/40 border border-input rounded-md px-2.5 py-1.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="60">60 Days Prior to 7-Yr Expiry</option>
                    <option value="90">90 Days Prior to 7-Yr Expiry (Recommended)</option>
                    <option value="180">180 Days Prior to 7-Yr Expiry</option>
                  </select>
                  <p className="text-[10px] text-muted-foreground">
                    Alerts Legal Counsel before any contract enters the post-7-year review window.
                  </p>
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between p-3 rounded-md bg-muted/30 border border-border/50">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-secondary" />
                      <span className="text-xs font-semibold text-foreground">Strict Statutory Lock Enforcement</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Prevents any user (including Global Super Administrators) from deleting or expunging any contract prior to the 7-year cutoff.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={strictStatutoryLock}
                    onChange={(e) => setStrictStatutoryLock(e.target.checked)}
                    className="w-4 h-4 accent-secondary rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-md bg-muted/30 border border-border/50">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Database className="w-3.5 h-3.5 text-primary" />
                      <span className="text-xs font-semibold text-foreground">Tamper-Proof WORM (Write Once, Read Many) Storage</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Cryptographically commits executed PDFs and OCR text layers to immutable object storage with SHA-256 integrity checks.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={tamperProofWORM}
                    onChange={(e) => setTamperProofWORM(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                </div>
              </div>

              {/* Post-7-Year Disposition Action */}
              <div className="space-y-2 pt-2 border-t border-border/60">
                <label className="text-xs font-semibold text-foreground block">
                  Automated Disposition at Conclusion of 7-Year Statutory Period
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label
                    onClick={() => setDispositionAction("glacier")}
                    className={cn(
                      "flex items-start gap-2.5 p-3 rounded-md border cursor-pointer transition-all",
                      dispositionAction === "glacier"
                        ? "border-primary bg-primary/5 text-foreground ring-1 ring-primary/40"
                        : "border-border/60 bg-muted/20 text-muted-foreground hover:bg-muted/40"
                    )}
                  >
                    <Archive className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-foreground">Transfer to Cold Glacier Archive</div>
                      <div className="text-[10px] text-muted-foreground">
                        Compresses to ultra-low cost deep glacier tier with 99.999999999% durability. Retains search index.
                      </div>
                    </div>
                  </label>

                  <label
                    onClick={() => setDispositionAction("shred")}
                    className={cn(
                      "flex items-start gap-2.5 p-3 rounded-md border cursor-pointer transition-all",
                      dispositionAction === "shred"
                        ? "border-destructive bg-destructive/5 text-foreground ring-1 ring-destructive/40"
                        : "border-border/60 bg-muted/20 text-muted-foreground hover:bg-muted/40"
                    )}
                  >
                    <Trash2 className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-foreground">Cryptographic Shred & Expunge</div>
                      <div className="text-[10px] text-muted-foreground">
                        DoD 5220.22-M multi-pass cryptographic shredding. Issues certificate of destruction to General Counsel.
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Retention Statistics & Status */}
            <div className="space-y-4">
              <div className="bg-card border border-border/70 rounded-lg p-4 space-y-3 shadow-xs">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Vault Retention Health
                </h4>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs pb-1.5 border-b border-border/40">
                    <span className="text-muted-foreground">Total Archived Contracts</span>
                    <span className="font-mono font-bold text-foreground">148</span>
                  </div>
                  <div className="flex items-center justify-between text-xs pb-1.5 border-b border-border/40">
                    <span className="text-muted-foreground">Under 7-Year Mandatory Lock</span>
                    <span className="font-mono font-bold text-secondary">148 (100%)</span>
                  </div>
                  <div className="flex items-center justify-between text-xs pb-1.5 border-b border-border/40">
                    <span className="text-muted-foreground">Contracts Under Legal Hold</span>
                    <span className="font-mono font-bold text-warning-foreground">48</span>
                  </div>
                  <div className="flex items-center justify-between text-xs pb-1.5 border-b border-border/40">
                    <span className="text-muted-foreground">Eligible for Review in 2026</span>
                    <span className="font-mono font-bold text-foreground">0</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Earliest Disposition Date</span>
                    <span className="font-mono font-bold text-primary">Dec 31, 2031</span>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="p-2.5 rounded-md bg-secondary/10 border border-secondary/20 flex items-center gap-2 text-xs text-secondary font-medium">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    Zero non-compliant purges recorded.
                  </div>
                </div>
              </div>

              {/* Quick Legal Hold Trigger */}
              <div className="bg-card border border-border/70 rounded-lg p-4 space-y-2.5 shadow-xs">
                <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <ShieldAlert className="w-4 h-4 text-warning-foreground" />
                  Instant Legal Hold Freeze
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Notice of litigation or regulatory investigation? Freeze all related agreements from scheduled deletion immediately.
                </p>
                <button className="w-full py-1.5 text-xs font-semibold rounded-md bg-warning/15 hover:bg-warning/25 text-warning-foreground border border-warning/30 transition-colors">
                  + Issue New Legal Hold Order
                </button>
              </div>
            </div>
          </div>

          {/* Active Legal Holds Registry */}
          <div className="bg-card border border-border/70 rounded-lg p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-warning-foreground" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Active Legal Holds Registry ({MOCK_LEGAL_HOLDS.length} Active Orders)
                </h3>
              </div>
              <span className="text-xs text-muted-foreground font-mono">Overrides 7-Year Expiry</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/40 text-muted-foreground font-semibold border-b border-border">
                  <tr>
                    <th className="px-3 py-2">Hold Code</th>
                    <th className="px-3 py-2">Proceeding / Purpose</th>
                    <th className="px-3 py-2">Initiated By</th>
                    <th className="px-3 py-2">Imposed Date</th>
                    <th className="px-3 py-2">Frozen Contracts</th>
                    <th className="px-3 py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {MOCK_LEGAL_HOLDS.map((hold) => (
                    <tr key={hold.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-3 py-2.5 font-mono font-bold text-primary">
                        {hold.code}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-foreground">{hold.title}</div>
                        <div className="text-[10px] text-muted-foreground line-clamp-1">{hold.reason}</div>
                      </td>
                      <td className="px-3 py-2.5 text-foreground">{hold.initiatedBy}</td>
                      <td className="px-3 py-2.5 font-mono text-muted-foreground">{hold.dateImposed}</td>
                      <td className="px-3 py-2.5 font-semibold text-warning-foreground">
                        {hold.affectedContracts} Agreements
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-warning/15 text-warning-foreground border border-warning/30">
                          {hold.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: DOCUMENT SERIALIZATION & PREFIX BUILDER
          ========================================================================= */}
      {activeTab === "serialization" && (
        <div className="space-y-4">
          <div className="bg-card border border-border/70 rounded-lg p-4 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-primary" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Global Document Serialization Schema
                </h3>
              </div>
              <span className="text-[11px] text-muted-foreground">Pattern: {`{PREFIX}-{YEAR}-{DEPT}-{SEQUENCE}`}</span>
            </div>

            {/* Live Interactive Identifier Preview */}
            <div className="p-4 rounded-lg bg-muted/30 border border-primary/30 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Live Generated Contract Identifier Preview:
                </span>
                <div className="text-2xl font-mono font-black text-primary tracking-wide">
                  {sampleSerializedId}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Applied to all ingested PDFs, OCR bounding boxes, and DocuSeal signature certificates.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md text-xs font-mono bg-secondary/15 text-secondary border border-secondary/30 font-semibold">
                  SHA-256 Fingerprint Active
                </span>
              </div>
            </div>

            {/* Pattern Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Organization Prefix</label>
                <input
                  type="text"
                  value={serialPrefix}
                  maxLength={6}
                  onChange={(e) => setSerialPrefix(e.target.value.toUpperCase())}
                  className="w-full text-xs font-mono font-bold bg-muted/40 border border-input rounded-md px-2.5 py-1.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary uppercase"
                />
                <p className="text-[10px] text-muted-foreground">Default: MKT (Mkataba Enterprise)</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Sequence Number Padding</label>
                <select
                  value={seqPadding}
                  onChange={(e) => setSeqPadding(Number(e.target.value) as 4 | 5 | 6)}
                  className="w-full text-xs bg-muted/40 border border-input rounded-md px-2.5 py-1.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="4">4 Digits (0001 - 9999)</option>
                  <option value="5">5 Digits (00001 - 99999)</option>
                  <option value="6">6 Digits (000001 - 999999)</option>
                </select>
                <p className="text-[10px] text-muted-foreground">Auto-increments per department</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Include Year Token</label>
                <div className="pt-1.5 flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={includeYear}
                    onChange={(e) => setIncludeYear(e.target.checked)}
                    id="chk-year"
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                  <label htmlFor="chk-year" className="text-xs text-foreground cursor-pointer">
                    Embed 4-digit Year ({currentYear})
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Include Department Acronym</label>
                <div className="pt-1.5 flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={includeDept}
                    onChange={(e) => setIncludeDept(e.target.checked)}
                    id="chk-dept"
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                  <label htmlFor="chk-dept" className="text-xs text-foreground cursor-pointer">
                    Embed Department Code
                  </label>
                </div>
              </div>
            </div>

            {/* Department Acronym Mapping Table */}
            <div className="space-y-2 pt-2 border-t border-border/60">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Department Acronym & Counter Registry
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                {[
                  { name: "Legal", code: "LGL", count: "0482" },
                  { name: "Procurement", code: "PRC", count: "0941" },
                  { name: "Finance", code: "FIN", count: "0219" },
                  { name: "Sales", code: "SLS", count: "0174" },
                  { name: "HR Vault", code: "HRV", count: "0052" },
                  { name: "Trademarks / IP", code: "IPR", count: "0088" },
                ].map((dept) => (
                  <div key={dept.code} className="p-2.5 rounded-md bg-muted/20 border border-border/60 text-xs">
                    <div className="font-semibold text-foreground">{dept.name}</div>
                    <div className="flex items-center justify-between mt-1 font-mono text-[11px]">
                      <span className="text-primary font-bold">{dept.code}</span>
                      <span className="text-muted-foreground">Seq #{dept.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: SECURITY CLEARANCE & RESTRICTED HR VAULT
          ========================================================================= */}
      {activeTab === "clearance" && (
        <div className="space-y-4">
          <div className="bg-card border border-border/70 rounded-lg p-4 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Role-Based Access Control (RBAC) & Clearance Matrix
                </h3>
              </div>
              <span className="text-[11px] text-muted-foreground">Grounded in `core.ts` schema</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {[
                {
                  level: "Level 1",
                  title: "Standard Viewer",
                  desc: "Read-only access to standard published contract templates and general MSA playbooks.",
                  users: 34,
                  color: "border-border/60 bg-muted/20 text-muted-foreground",
                  badge: "General Access",
                },
                {
                  level: "Level 2",
                  title: "Contract Drafter",
                  desc: "Create new drafts, propose redlines in Collaborative Canvas, upload Word/PDF contracts.",
                  users: 18,
                  color: "border-primary/30 bg-primary/5 text-primary",
                  badge: "Authoring Enabled",
                },
                {
                  level: "Level 3",
                  title: "Counsel / Signatory",
                  desc: "Approve deviation flags, initiate sequential/parallel DocuSeal envelopes, sign up to KES 65,000,000.",
                  users: 7,
                  color: "border-secondary/30 bg-secondary/5 text-secondary",
                  badge: "Execution Power",
                },
                {
                  level: "Level 4",
                  title: "Restricted HR & Board Vault",
                  desc: "Exclusive cryptographic clearance to access executive compensation, non-competes, and board M&A records.",
                  users: 3,
                  color: "border-warning/40 bg-warning/5 text-warning-foreground",
                  badge: "Top Clearance",
                },
              ].map((tier) => (
                <div key={tier.level} className={cn("p-3.5 rounded-lg border space-y-2", tier.color)}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold">{tier.level}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-background/80 border border-current">
                      {tier.badge}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-foreground">{tier.title}</div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{tier.desc}</p>
                  <div className="pt-2 flex items-center justify-between text-[11px] font-mono border-t border-border/40">
                    <span className="text-muted-foreground">Active Seats:</span>
                    <span className="font-bold text-foreground">{tier.users} Members</span>
                  </div>
                </div>
              ))}
            </div>

            {/* HR Vault Policy Box */}
            <div className="p-3.5 rounded-lg border border-warning/30 bg-warning/5 flex items-start gap-3">
              <KeyRound className="w-4 h-4 text-warning-foreground shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <span className="font-bold text-foreground">
                  HR Employee Contract Shield Protocol
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Agreements tagged under the <strong>Human Resources</strong> department automatically inherit Level 4 vault restrictions. Even internal Legal Counsel without explicit HR Security Clearance will see salary terms, benefits schedules, and bonus tiers redacted with cryptographic placeholders.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: OCR & VECTOR INTELLIGENCE
          ========================================================================= */}
      {activeTab === "intelligence" && (
        <div className="space-y-4">
          <div className="bg-card border border-border/70 rounded-lg p-4 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-primary" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Document Ingestion & AI Engine Settings
                </h3>
              </div>
              <span className="text-[11px] text-muted-foreground">Paperless-ngx & pgvector</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>OCR Confidence Review Cutoff</span>
                    <span className="text-primary font-bold">{ocrConfidenceThreshold}%</span>
                  </label>
                  <input
                    type="range"
                    min="70"
                    max="98"
                    step="1"
                    value={ocrConfidenceThreshold}
                    onChange={(e) => setOcrConfidenceThreshold(Number(e.target.value))}
                    className="w-full accent-primary cursor-pointer"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Documents extracted with lower confidence than {ocrConfidenceThreshold}% are routed to the Parser & OCR review queue for manual bounding-box verification.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Default E-Signature Workflow</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setSigningOrderDefault("sequential")}
                      className={cn(
                        "p-2.5 rounded-md border text-xs text-left transition-all",
                        signingOrderDefault === "sequential"
                          ? "border-primary bg-primary/10 font-bold text-foreground"
                          : "border-border/60 bg-muted/20 text-muted-foreground"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span>Sequential</span>
                        {signingOrderDefault === "sequential" && <Check className="w-3.5 h-3.5 text-primary" />}
                      </div>
                      <div className="text-[10px] font-normal text-muted-foreground mt-0.5">
                        Signer 1 ➔ Signer 2 ➔ Signer 3
                      </div>
                    </button>

                    <button
                      onClick={() => setSigningOrderDefault("parallel")}
                      className={cn(
                        "p-2.5 rounded-md border text-xs text-left transition-all",
                        signingOrderDefault === "parallel"
                          ? "border-primary bg-primary/10 font-bold text-foreground"
                          : "border-border/60 bg-muted/20 text-muted-foreground"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span>Parallel / Random</span>
                        {signingOrderDefault === "parallel" && <Check className="w-3.5 h-3.5 text-primary" />}
                      </div>
                      <div className="text-[10px] font-normal text-muted-foreground mt-0.5">
                        Simultaneous signing invites
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-md bg-muted/30 border border-border/50">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-foreground">Automatic pgvector Semantic Indexing</span>
                    <p className="text-[11px] text-muted-foreground">
                      Embeds contracts with 1536-dimensional vectors for semantic search in Mkataba AI Copilot.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoIndexPgVector}
                    onChange={(e) => setAutoIndexPgVector(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-md bg-muted/30 border border-border/50">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-foreground">Automated Legal Clause Tagging</span>
                    <p className="text-[11px] text-muted-foreground">
                      Extracts governing law, liability caps, notice windows, and indemnification caps automatically.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoTagClauses}
                    onChange={(e) => setAutoTagClauses(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 5: CRYPTOGRAPHIC AUDIT TRAIL
          ========================================================================= */}
      {activeTab === "audit" && (
        <div className="space-y-4">
          <div className="bg-card border border-border/70 rounded-lg p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-primary" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Immutable Cryptographic Audit Trail
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-muted hover:bg-muted/80 text-foreground transition-colors border border-border/60">
                  <Download className="w-3.5 h-3.5 text-muted-foreground" />
                  Export Audit CSV
                </button>
                <button className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-muted hover:bg-muted/80 text-foreground transition-colors border border-border/60">
                  <Download className="w-3.5 h-3.5 text-muted-foreground" />
                  JSON Ledger
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/40 text-muted-foreground font-semibold border-b border-border">
                  <tr>
                    <th className="px-3 py-2">Timestamp (UTC)</th>
                    <th className="px-3 py-2">Actor</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2">Action Executed</th>
                    <th className="px-3 py-2">Target Object</th>
                    <th className="px-3 py-2 text-right">SHA-256 Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {MOCK_AUDIT_LOGS.map((log) => (
                    <tr key={log.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-3 py-2 font-mono text-muted-foreground">{log.timestamp}</td>
                      <td className="px-3 py-2 font-semibold text-foreground">{log.actor}</td>
                      <td className="px-3 py-2">
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold border",
                          log.category === "RETENTION" && "bg-primary/10 text-primary border-primary/20",
                          log.category === "SECURITY" && "bg-warning/10 text-warning-foreground border-warning/20",
                          log.category === "SERIALIZATION" && "bg-secondary/10 text-secondary border-secondary/20",
                          log.category === "OCR" && "bg-muted text-muted-foreground border-border"
                        )}>
                          {log.category}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-foreground">{log.action}</td>
                      <td className="px-3 py-2 font-mono text-xs text-foreground">{log.target}</td>
                      <td className="px-3 py-2 text-right font-mono text-[11px] text-muted-foreground">
                        {log.hash}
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
