"use client";

import * as React from "react";
import Link from "next/link";
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Lock,
  KeyRound,
  Database,
  Cpu,
  Clock,
  Hash,
  Download,
  Building,
  Archive,
  Trash2,
  Layers,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import {
  PageHeader,
  StatusPill,
  UnderlineTabs,
} from "@/components/ui/compact-primitives";
import { ToggleSwitch, useAppFeedback } from "@/components/ui/app-feedback";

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

const LEGAL_HOLDS: LegalHoldRecord[] = [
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
    reason: "Antitrust filing preservation order covering enterprise vendor MSA disclosures.",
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

const AUDIT_LOGS: AuditEntry[] = [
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
    actor: "Mkataba AI Engine",
    action: "OCR Text Layer Extraction (94.2% conf)",
    target: "Signature Envelope #DS-9042",
    category: "OCR",
    hash: "4a28f110...e42a",
  },
  {
    id: "aud-05",
    timestamp: "2026-10-21 11:30:00",
    actor: "Eleanor Sterling",
    action: "Verified Immutable WORM Archive Seal",
    target: "Vault Storage Cluster Nairobi-01",
    category: "RETENTION",
    hash: "1d8b827e...bc99",
  },
];

const EXPIRY_ADVISORY_OPTIONS: SelectOption[] = [
  { value: "30", label: "30 Days Prior to Retention Expiry", badge: "Short" },
  { value: "60", label: "60 Days Prior to Retention Expiry" },
  { value: "90", label: "90 Days Prior to Retention Expiry", badge: "Recommended" },
  { value: "180", label: "180 Days Prior to Retention Expiry" },
];

const SEQ_PADDING_OPTIONS: SelectOption[] = [
  { value: "4", label: "4 Digits (0001 – 9999)" },
  { value: "5", label: "5 Digits (00001 – 99999)" },
  { value: "6", label: "6 Digits (000001 – 999999)" },
];

export default function SettingsPage() {
  const { notify } = useAppFeedback();
  const [activeTab, setActiveTab] = React.useState<SettingsTab>("security");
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
      .catch(() => { });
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

  // OCR & Intelligence Config State
  const [ocrConfidenceThreshold, setOcrConfidenceThreshold] = React.useState(85);
  const [autoSemanticIndex, setAutoSemanticIndex] = React.useState(true);
  const [autoTagClauses, setAutoTagClauses] = React.useState(true);
  const [signingOrderDefault, setSigningOrderDefault] = React.useState<"sequential" | "parallel">("sequential");

  const currentYear = new Date().getFullYear();
  const retentionMonths = retentionYears * 12;
  const sampleSequence = "0482".padStart(seqPadding, "0");
  const sampleSerializedId = `${serialPrefix}${includeYear ? `-${currentYear}` : ""}${includeDept ? "-LGL" : ""}-${sampleSequence}`;

  const handleSave = async () => {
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
        notify(json?.error?.message || "Admin permission required to update company settings.", "error");
        return;
      }
      notify("Enterprise settings saved successfully.", "success");
    } catch {
      notify("Network error saving settings.", "error");
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-200">
      <PageHeader
        title="Governance & Settings"
        subtitle="Authentication policy, holding organization profile, statutory retention, and security controls."
        count="SOC2 / ISO 27001"
        actions={
          <button
            type="button"
            onClick={handleSave}
            disabled={savingSettings}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12px] font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-2xs disabled:opacity-50"
          >
            <Check className="size-3.5" />
            <span>{savingSettings ? "Saving..." : "Save Changes"}</span>
          </button>
        }
      />

      <UnderlineTabs
        value={activeTab}
        onChange={(v) => setActiveTab(v as SettingsTab)}
        tabs={[
          { id: "security", label: "Auth & Holding Org" },
          { id: "retention", label: "Retention & Holds", count: LEGAL_HOLDS.length },
          { id: "serialization", label: "Serialization" },
          { id: "clearance", label: "Clearance Matrix" },
          { id: "intelligence", label: "AI & OCR" },
          { id: "audit", label: "Audit Trail" },
        ]}
      />

      {/* TAB 1: AUTHENTICATION, PROVISIONING & HOLDING ORGANIZATION */}
      {activeTab === "security" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            {/* Auth Policy Card */}
            <div className="rounded-xl border border-border bg-card p-5 space-y-5 shadow-2xs">
              <div className="pb-3 border-b border-border">
                <h2 className="text-[13.5px] font-semibold text-foreground flex items-center gap-2">
                  <ShieldCheck className="size-4 text-primary" />
                  <span>Authentication &amp; User Provisioning</span>
                </h2>
                <p className="text-[11.5px] text-muted-foreground mt-0.5">
                  Configure user onboarding mode, two-factor authentication policy, and session lifetimes.
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-lg border border-border/80 bg-muted/15 px-3.5 py-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[12px] font-medium text-foreground">
                    Enable Email Invitations on User Creation
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {allowEmailInvitations
                      ? "Admins can choose between Direct Provisioning and Email Invitation links."
                      : "Recommended: Direct account provisioning with copyable temporary passwords only."}
                  </p>
                </div>
                <ToggleSwitch
                  checked={allowEmailInvitations}
                  onChange={setAllowEmailInvitations}
                  label="Enable Email Invitations"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[11.5px] font-medium text-foreground block">
                  Two-Factor Authentication (TOTP) Enforcement
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: "optional", label: "Optional", desc: "Users opt in voluntarily" },
                      { id: "admins", label: "Admins Only", desc: "Mandatory for admin roles" },
                      { id: "all", label: "Mandatory All", desc: "Required for every account" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTwoFactorPolicy(opt.id)}
                      className={cn(
                        "rounded-lg border p-3 text-left transition-all",
                        twoFactorPolicy === opt.id
                          ? "border-primary bg-primary/[0.04] ring-1 ring-primary/30"
                          : "border-border bg-background hover:bg-muted/30"
                      )}
                    >
                      <div className="text-[12px] font-semibold text-foreground">{opt.label}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">
                    Session Expiry Timeout (Minutes)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={43200}
                    value={sessionTimeoutMinutes}
                    onChange={(e) => setSessionTimeoutMinutes(Number(e.target.value) || 480)}
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                  <p className="text-[10.5px] text-muted-foreground">Default: 480 minutes (8 hours)</p>
                </div>

                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">
                    Minimum Password Length
                  </label>
                  <input
                    type="number"
                    min={8}
                    max={32}
                    value={minPasswordLength}
                    onChange={(e) => setMinPasswordLength(Number(e.target.value) || 10)}
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                  <p className="text-[10.5px] text-muted-foreground">Enforced on password changes &amp; resets</p>
                </div>
              </div>
            </div>

            {/* Holding Organization Card */}
            <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-2xs">
              <div className="pb-3 border-b border-border">
                <h2 className="text-[13.5px] font-semibold text-foreground flex items-center gap-2">
                  <Building className="size-4 text-primary" />
                  <span>Holding Organization Profile</span>
                </h2>
                <p className="text-[11.5px] text-muted-foreground mt-0.5">
                  Parent group legal identity governing all regional operating entities.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Group Display Name</label>
                  <input
                    type="text"
                    value={holdingOrg.name}
                    onChange={(e) => setHoldingOrg((p) => ({ ...p, name: e.target.value }))}
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Registered Legal Name</label>
                  <input
                    type="text"
                    value={holdingOrg.legalName}
                    onChange={(e) => setHoldingOrg((p) => ({ ...p, legalName: e.target.value }))}
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Registration Number</label>
                  <input
                    type="text"
                    value={holdingOrg.registrationNumber}
                    onChange={(e) => setHoldingOrg((p) => ({ ...p, registrationNumber: e.target.value }))}
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Group Tax PIN / VAT ID</label>
                  <input
                    type="text"
                    value={holdingOrg.taxPin}
                    onChange={(e) => setHoldingOrg((p) => ({ ...p, taxPin: e.target.value }))}
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Reporting Currency</label>
                  <ModernSelect
                    value={holdingOrg.defaultCurrencyCode}
                    onChange={(val) => setHoldingOrg((p) => ({ ...p, defaultCurrencyCode: val }))}
                    options={availableCurrencies}
                    placeholder="Select currency"
                    size="compact"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Official Group Email</label>
                  <input
                    type="email"
                    value={holdingOrg.officialEmail}
                    onChange={(e) => setHoldingOrg((p) => ({ ...p, officialEmail: e.target.value }))}
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Entity Onboarding Checklist */}
          <div className="lg:col-span-4 rounded-xl border border-border bg-card p-5 space-y-3.5 shadow-2xs">
            <div className="pb-2.5 border-b border-border">
              <h3 className="text-[13.5px] font-semibold text-foreground flex items-center gap-2">
                <Layers className="size-4 text-primary" />
                <span>Entity Onboarding Guide</span>
              </h3>
              <p className="text-[11.5px] text-muted-foreground mt-0.5">
                Quick links for setting up a new country subsidiary.
              </p>
            </div>
            <ol className="space-y-2.5">
              {[
                {
                  step: "1. Register Operating Entity",
                  desc: "Add subsidiary legal name, base currency, and tax PIN.",
                  href: "/departments/subsidiaries/new",
                  cta: "Onboard Subsidiary →",
                },
                {
                  step: "2. Configure Departments & Series",
                  desc: "Set up departments and automated contract prefixes.",
                  href: "/departments/new",
                  cta: "Create Department →",
                },
                {
                  step: "3. Define System Role Profiles",
                  desc: "Configure administrative and departmental RBAC scopes.",
                  href: "/users/roles",
                  cta: "Manage Roles →",
                },
                {
                  step: "4. Provision Scoped Users",
                  desc: "Assign users to their operating entity or holding scope.",
                  href: "/users/new",
                  cta: "Add Team Member →",
                },
              ].map((item) => (
                <li key={item.step} className="rounded-lg border border-border/70 bg-muted/15 p-3 space-y-1">
                  <div className="text-[12px] font-semibold text-foreground">{item.step}</div>
                  <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                  <Link href={item.href} className="inline-block text-[11px] font-medium text-primary hover:underline">
                    {item.cta}
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* TAB 2: STATUTORY RETENTION & LEGAL HOLDS */}
      {activeTab === "retention" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Policy Controls */}
            <div className="lg:col-span-8 rounded-xl border border-border bg-card p-5 space-y-5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                <div>
                  <h2 className="text-[13.5px] font-semibold text-foreground flex items-center gap-2">
                    <Clock className="size-4 text-primary" />
                    <span>Statutory Retention Parameters</span>
                  </h2>
                  <p className="text-[11.5px] text-muted-foreground mt-0.5">
                    Preserve executed agreements with immutable WORM locks following expiration.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => notify("Statutory retention compliance certificate prepared.", "success")}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border bg-card text-[11.5px] font-medium text-foreground hover:bg-muted transition-colors"
                >
                  <Download className="size-3.5 text-muted-foreground" />
                  <span>Export Certificate</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-[11.5px] font-medium text-foreground flex items-center justify-between">
                    <span>Mandatory Retention Duration</span>
                    <span className="text-primary font-semibold tabular-nums">
                      {retentionYears} Years ({retentionMonths} Months)
                    </span>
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
                  <div className="flex justify-between text-[10.5px] text-muted-foreground font-mono">
                    <span>7 yrs (84 mo)</span>
                    <span>10 yrs (120 mo)</span>
                    <span>15 yrs (180 mo)</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11.5px] font-medium text-foreground flex items-center justify-between">
                    <span>Pre-Expiration Advisory Window</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {notifyBeforeExpiryDays} Days
                    </span>
                  </label>
                  <ModernSelect
                    value={String(notifyBeforeExpiryDays)}
                    onChange={(val) => setNotifyBeforeExpiryDays(Number(val))}
                    options={EXPIRY_ADVISORY_OPTIONS}
                    placeholder="Select advisory window..."
                    size="compact"
                  />
                  <p className="text-[10.5px] text-muted-foreground">
                    Alerts Legal Counsel before contracts enter the post-{retentionYears}-year disposition review.
                  </p>
                </div>
              </div>

              {/* Switches (No checkboxes) */}
              <div className="space-y-2.5 pt-2 border-t border-border">
                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 rounded-lg bg-muted/15 border border-border/80">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 text-[12px] font-medium text-foreground">
                      <Lock className="size-3.5 text-primary" />
                      <span>Strict Statutory Lock Enforcement</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Blocks deletion of executed agreements prior to the {retentionYears}-year ({retentionMonths}-month) cutoff.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={strictStatutoryLock}
                    onChange={setStrictStatutoryLock}
                    label="Strict Statutory Lock Enforcement"
                  />
                </div>

                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 rounded-lg bg-muted/15 border border-border/80">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 text-[12px] font-medium text-foreground">
                      <Database className="size-3.5 text-primary" />
                      <span>Tamper-Proof WORM Storage</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Commits signed PDFs and extracted text to immutable storage with SHA-256 verification.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={tamperProofWORM}
                    onChange={setTamperProofWORM}
                    label="Tamper-Proof WORM Storage"
                  />
                </div>
              </div>

              {/* Disposition Action */}
              <div className="space-y-2 pt-2 border-t border-border">
                <label className="text-[11.5px] font-medium text-foreground block">
                  Disposition After {retentionYears}-Year Retention Period
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDispositionAction("glacier")}
                    className={cn(
                      "flex items-start gap-2.5 p-3 rounded-lg border text-left transition-all",
                      dispositionAction === "glacier"
                        ? "border-primary bg-primary/[0.04] ring-1 ring-primary/30"
                        : "border-border bg-background hover:bg-muted/30"
                    )}
                  >
                    <Archive className="size-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[12px] font-semibold text-foreground">Transfer to Cold Archive</div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Moves files to deep cold storage while preserving the search index.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDispositionAction("shred")}
                    className={cn(
                      "flex items-start gap-2.5 p-3 rounded-lg border text-left transition-all",
                      dispositionAction === "shred"
                        ? "border-destructive bg-destructive/[0.04] ring-1 ring-destructive/30"
                        : "border-border bg-background hover:bg-muted/30"
                    )}
                  >
                    <Trash2 className="size-4 text-destructive shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[12px] font-semibold text-foreground">Cryptographic Shred &amp; Expunge</div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Multi-pass erasure with certificate of destruction issued to General Counsel.
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Retention Health & Legal Hold Trigger */}
            <div className="lg:col-span-4 space-y-4">
              <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between pb-2 border-b border-border">
                  <h3 className="text-[12px] font-semibold text-foreground">Vault Retention Health</h3>
                  <StatusPill tone="success" label="Compliant" />
                </div>
                <dl className="space-y-2 text-[12px]">
                  <div className="flex items-center justify-between py-1 border-b border-border/50">
                    <dt className="text-muted-foreground">Archived Contracts</dt>
                    <dd className="font-mono font-semibold text-foreground">148</dd>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-border/50">
                    <dt className="text-muted-foreground">Under {retentionYears}-Yr Lock</dt>
                    <dd className="font-mono font-semibold text-emerald-600">148 (100%)</dd>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-border/50">
                    <dt className="text-muted-foreground">Under Legal Hold</dt>
                    <dd className="font-mono font-semibold text-amber-600">48</dd>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <dt className="text-muted-foreground">Earliest Disposition</dt>
                    <dd className="font-mono font-semibold text-primary">Dec 31, 2031</dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 space-y-2.5 shadow-2xs">
                <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-foreground">
                  <ShieldAlert className="size-4 text-amber-600" />
                  <span>Instant Legal Hold Freeze</span>
                </div>
                <p className="text-[11.5px] text-muted-foreground leading-relaxed">
                  Freeze related agreements immediately upon notice of litigation or regulatory audit.
                </p>
                <button
                  type="button"
                  onClick={() => notify("Legal Hold intake workflow initialized.", "info")}
                  className="w-full h-8 text-[12px] font-medium rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 transition-colors"
                >
                  + Issue New Legal Hold Order
                </button>
              </div>
            </div>
          </div>

          {/* Active Legal Holds Table */}
          <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <h3 className="text-[13px] font-semibold text-foreground flex items-center gap-2">
                <ShieldAlert className="size-4 text-amber-600" />
                <span>Active Legal Holds ({LEGAL_HOLDS.length})</span>
              </h3>
              <span className="text-[11px] text-muted-foreground">Overrides scheduled expiration</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[12px] text-left">
                <thead className="bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-2.5">Hold Code</th>
                    <th className="px-4 py-2.5">Proceeding</th>
                    <th className="px-4 py-2.5">Initiated By</th>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Frozen</th>
                    <th className="px-4 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {LEGAL_HOLDS.map((hold) => (
                    <tr key={hold.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-medium text-primary">{hold.code}</td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-foreground">{hold.title}</div>
                        <div className="text-[11px] text-muted-foreground line-clamp-1">{hold.reason}</div>
                      </td>
                      <td className="px-4 py-2.5 text-foreground">{hold.initiatedBy}</td>
                      <td className="px-4 py-2.5 font-mono text-muted-foreground">{hold.dateImposed}</td>
                      <td className="px-4 py-2.5 font-medium text-amber-700">{hold.affectedContracts}</td>
                      <td className="px-4 py-2.5 text-right">
                        <StatusPill tone="warning" label={hold.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DOCUMENT SERIALIZATION */}
      {activeTab === "serialization" && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
            <div>
              <h2 className="text-[13.5px] font-semibold text-foreground flex items-center gap-2">
                <Hash className="size-4 text-primary" />
                <span>Document Serialization Schema</span>
              </h2>
              <p className="text-[11.5px] text-muted-foreground mt-0.5">
                Standard reference format applied to new contracts, uploads, and signature certificates.
              </p>
            </div>
            <span className="font-mono text-[11px] text-muted-foreground">
              {`{PREFIX}-{YEAR}-{DEPT}-{SEQ}`}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-primary/[0.04] border border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground block">
                Live Identifier Preview
              </span>
              <div className="text-[20px] font-mono font-bold text-primary tracking-wide mt-0.5">
                {sampleSerializedId}
              </div>
            </div>
            <StatusPill tone="success" label="SHA-256 Fingerprinting Active" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="text-[11.5px] font-medium text-foreground block">Organization Prefix</label>
              <input
                type="text"
                value={serialPrefix}
                maxLength={6}
                onChange={(e) => setSerialPrefix(e.target.value.toUpperCase())}
                className="w-full h-8 font-mono font-semibold text-[12px] bg-background border border-input rounded-lg px-2.5 text-foreground uppercase focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11.5px] font-medium text-foreground block">Sequence Padding</label>
              <ModernSelect
                value={String(seqPadding)}
                onChange={(val) => setSeqPadding(Number(val) as 4 | 5 | 6)}
                options={SEQ_PADDING_OPTIONS}
                size="compact"
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-muted/15 px-3 py-2">
              <div>
                <div className="text-[12px] font-medium text-foreground">Year Token</div>
                <div className="text-[10.5px] text-muted-foreground">Embed {currentYear}</div>
              </div>
              <ToggleSwitch checked={includeYear} onChange={setIncludeYear} label="Include Year Token" />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-muted/15 px-3 py-2">
              <div>
                <div className="text-[12px] font-medium text-foreground">Department Code</div>
                <div className="text-[10.5px] text-muted-foreground">Embed acronym</div>
              </div>
              <ToggleSwitch checked={includeDept} onChange={setIncludeDept} label="Include Department Code" />
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-border">
            <h3 className="text-[12px] font-semibold text-foreground">Department Counter Registry</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              {[
                { name: "Legal", code: "LGL", count: "0482" },
                { name: "Procurement", code: "PRC", count: "0941" },
                { name: "Finance", code: "FIN", count: "0219" },
                { name: "Sales", code: "SLS", count: "0174" },
                { name: "HR Vault", code: "HRV", count: "0052" },
                { name: "IP & Trademarks", code: "IPR", count: "0088" },
              ].map((dept) => (
                <div key={dept.code} className="p-2.5 rounded-lg bg-muted/15 border border-border/70 text-[12px]">
                  <div className="font-medium text-foreground truncate">{dept.name}</div>
                  <div className="flex items-center justify-between mt-1 font-mono text-[11px]">
                    <span className="text-primary font-semibold">{dept.code}</span>
                    <span className="text-muted-foreground">#{dept.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CLEARANCE MATRIX */}
      {activeTab === "clearance" && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-5 shadow-2xs">
          <div className="pb-3 border-b border-border flex items-center justify-between">
            <div>
              <h2 className="text-[13.5px] font-semibold text-foreground flex items-center gap-2">
                <Shield className="size-4 text-primary" />
                <span>Security Clearance &amp; Vault Tiers</span>
              </h2>
              <p className="text-[11.5px] text-muted-foreground mt-0.5">
                Four-tier clearance model governing agreement visibility and restricted vaults.
              </p>
            </div>
            <Link href="/users/roles" className="text-[12px] font-medium text-primary hover:underline">
              Configure Role Profiles →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              {
                level: "Level 1",
                title: "Standard Viewer",
                desc: "Read-only access to published templates and standard commercial agreements.",
                users: 34,
                tone: "neutral" as const,
              },
              {
                level: "Level 2",
                title: "Contract Drafter",
                desc: "Author drafts, propose redlines, and upload agreements for internal review.",
                users: 18,
                tone: "primary" as const,
              },
              {
                level: "Level 3",
                title: "Counsel / Signatory",
                desc: "Approve deviations, dispatch signature envelopes, and execute up to DoA ceiling.",
                users: 7,
                tone: "success" as const,
              },
              {
                level: "Level 4",
                title: "Restricted HR & Board Vault",
                desc: "Isolated clearance for executive compensation, non-competes, and M&A records.",
                users: 3,
                tone: "warning" as const,
              },
            ].map((tier) => (
              <div key={tier.level} className="p-4 rounded-xl border border-border bg-muted/15 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold text-muted-foreground">{tier.level}</span>
                    <StatusPill tone={tier.tone} label={`${tier.users} seats`} />
                  </div>
                  <div className="text-[13px] font-semibold text-foreground">{tier.title}</div>
                  <p className="text-[11.5px] text-muted-foreground leading-relaxed">{tier.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-lg border border-amber-500/25 bg-amber-500/[0.05] flex items-start gap-3">
            <KeyRound className="size-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="text-[12px] font-semibold text-foreground">HR Contract Shield Protocol</div>
              <p className="text-[11.5px] text-muted-foreground leading-relaxed">
                Agreements assigned to Human Resources automatically inherit Level 4 vault isolation. Compensation and benefits schedules remain masked for non-cleared users.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: AI & OCR INTELLIGENCE */}
      {activeTab === "intelligence" && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-5 shadow-2xs">
          <div className="pb-3 border-b border-border">
            <h2 className="text-[13.5px] font-semibold text-foreground flex items-center gap-2">
              <Cpu className="size-4 text-primary" />
              <span>Document Ingestion &amp; AI Intelligence</span>
            </h2>
            <p className="text-[11.5px] text-muted-foreground mt-0.5">
              Tune OCR review thresholds, semantic search indexing, and default e-signature routing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[11.5px] font-medium text-foreground flex items-center justify-between">
                  <span>OCR Confidence Review Cutoff</span>
                  <span className="text-primary font-semibold tabular-nums">{ocrConfidenceThreshold}%</span>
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
                <p className="text-[11px] text-muted-foreground">
                  Files extracted below {ocrConfidenceThreshold}% confidence route to manual review before indexing.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11.5px] font-medium text-foreground block">Default E-Signature Order</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: "sequential" as const, title: "Sequential", sub: "Signer 1 → Signer 2 → Signer 3" },
                    { id: "parallel" as const, title: "Parallel", sub: "Simultaneous signing invites" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSigningOrderDefault(opt.id)}
                      className={cn(
                        "p-3 rounded-lg border text-left transition-all",
                        signingOrderDefault === opt.id
                          ? "border-primary bg-primary/[0.04] ring-1 ring-primary/30"
                          : "border-border bg-background hover:bg-muted/30"
                      )}
                    >
                      <div className="text-[12px] font-semibold text-foreground">{opt.title}</div>
                      <div className="text-[10.5px] text-muted-foreground mt-0.5">{opt.sub}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-4 px-3.5 py-3 rounded-lg bg-muted/15 border border-border/80">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[12px] font-medium text-foreground">Automatic Semantic Search Indexing</div>
                  <p className="text-[11px] text-muted-foreground">
                    Indexes uploaded contracts for instant natural-language queries in Mkataba AI.
                  </p>
                </div>
                <ToggleSwitch
                  checked={autoSemanticIndex}
                  onChange={setAutoSemanticIndex}
                  label="Automatic Semantic Search Indexing"
                />
              </div>

              <div className="flex items-center justify-between gap-4 px-3.5 py-3 rounded-lg bg-muted/15 border border-border/80">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[12px] font-medium text-foreground">Automated Legal Clause Tagging</div>
                  <p className="text-[11px] text-muted-foreground">
                    Extracts governing law, liability caps, notice windows, and indemnity clauses automatically.
                  </p>
                </div>
                <ToggleSwitch
                  checked={autoTagClauses}
                  onChange={setAutoTagClauses}
                  label="Automated Legal Clause Tagging"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: CRYPTOGRAPHIC AUDIT TRAIL */}
      {activeTab === "audit" && (
        <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
          <div className="px-4 py-3 border-b border-border flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[13px] font-semibold text-foreground flex items-center gap-2">
              <Database className="size-4 text-primary" />
              <span>Immutable Audit Trail</span>
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => notify("Audit trail CSV export started.", "success")}
                className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11.5px] font-medium rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors"
              >
                <Download className="size-3 text-muted-foreground" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => notify("JSON ledger snapshot exported.", "success")}
                className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11.5px] font-medium rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors"
              >
                <Download className="size-3 text-muted-foreground" />
                <span>JSON Ledger</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[12px] text-left">
              <thead className="bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-2.5">Timestamp (UTC)</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Target</th>
                  <th className="px-4 py-2.5 text-right">Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {AUDIT_LOGS.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-[11px] text-muted-foreground">{log.timestamp}</td>
                    <td className="px-4 py-2.5 font-medium text-foreground">{log.actor}</td>
                    <td className="px-4 py-2.5">
                      <StatusPill
                        tone={
                          log.category === "RETENTION"
                            ? "primary"
                            : log.category === "SECURITY"
                              ? "warning"
                              : log.category === "SERIALIZATION"
                                ? "success"
                                : "neutral"
                        }
                        label={log.category}
                      />
                    </td>
                    <td className="px-4 py-2.5 text-foreground">{log.action}</td>
                    <td className="px-4 py-2.5 font-mono text-[11.5px] text-foreground">{log.target}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-[11px] text-muted-foreground">{log.hash}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
