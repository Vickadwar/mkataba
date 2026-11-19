"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Users2,
  Mail,
  Key,
  ShieldCheck,
  Check,
  Building,
  Phone,
  Briefcase,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  Layers,
  ArrowRight,
  RefreshCw,
  Clock,
  Shield,
  Laptop,
} from "lucide-react";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

const DEPARTMENT_SELECT_OPTIONS: SelectOption[] = [
  { value: "Legal & General Counsel", label: "Legal & General Counsel" },
  { value: "Procurement & Sourcing", label: "Procurement & Sourcing" },
  { value: "Finance & Operations", label: "Finance & Operations" },
  { value: "Human Resources", label: "Human Resources (Restricted Vault)" },
  { value: "Engineering & IT", label: "Engineering & IT" },
  { value: "Commercial Sales", label: "Commercial Sales & Deal Desk" },
];

const ROLE_PROFILE_OPTIONS: SelectOption[] = [
  {
    value: "legal_counsel",
    label: "Senior Legal Counsel",
    description: "Can author, redline, approve, and execute high-value legal contracts",
    badge: "Full CLM",
  },
  {
    value: "procurement",
    label: "Procurement Specialist",
    description: "Can initiate intake requisitions, triage vendors, and negotiate SOWs",
    badge: "Sourcing",
  },
  {
    value: "cfo",
    label: "Chief Financial Officer",
    description: "Executive signer with statutory delegation of authority approval gates",
    badge: "Signatory",
  },
  {
    value: "hr_director",
    label: "VP of Human Resources",
    description: "Confidential employee agreements and restricted IP assignment vault",
    badge: "HR Vault",
  },
  {
    value: "contract_manager",
    label: "Deal Desk Manager",
    description: "Commercial sales contracts, pricing addenda, and customer NDAs",
    badge: "Commercial",
  },
  {
    value: "auditor",
    label: "Security & Compliance Auditor",
    description: "Read-only audit trail inspection and statutory retention certificates",
    badge: "Audit Only",
  },
];

export default function NewUserPage() {
  const router = useRouter();
  const [provisionMethod, setProvisionMethod] = React.useState<"invite" | "direct">("direct");
  const [submitting, setSubmitting] = React.useState(false);
  const [savedDraft, setSavedDraft] = React.useState(false);

  // Form State
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [department, setDepartment] = React.useState("Legal & General Counsel");
  const [role, setRole] = React.useState("legal_counsel");
  const [phoneNumber, setPhoneNumber] = React.useState("");

  // Direct Credential State
  const [password, setPassword] = React.useState("Mkataba2026!Secure");
  const [showPassword, setShowPassword] = React.useState(false);
  const [mustResetPassword, setMustResetPassword] = React.useState(true);
  const [requireTwoFactor, setRequireTwoFactor] = React.useState(true);

  const generateRandomPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
    let generated = "";
    for (let i = 0; i < 14; i++) {
      generated += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(generated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch("/api/poc/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          jobTitle,
          department,
          role,
          phoneNumber,
          password,
          mustResetPassword,
          requireTwoFactor,
          provisionMethod,
        }),
      });
    } catch {
      // Ignore
    }
    setSubmitting(false);
    router.push("/users");
  };

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* Top Breadcrumb & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-1">
          <Link
            href="/users"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Users & RBAC Directory</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            Provision Enterprise Member
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground font-medium">
            Enroll verified legal counsel, procurement directors, and executive approvers with granular enterprise RBAC.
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
            disabled={submitting || !name.trim() || !email.trim()}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm active:scale-[0.98] disabled:opacity-50"
          >
            {submitting
              ? "Provisioning Account..."
              : provisionMethod === "invite"
              ? "Send Email Invitation"
              : "Complete Provisioning"}
          </button>
        </div>
      </div>

      {/* Provisioning Mode Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => setProvisionMethod("direct")}
          className={cn(
            "p-4 rounded-2xl border text-left transition-all space-y-1 shadow-2xs",
            provisionMethod === "direct"
              ? "border-primary bg-primary/5 ring-1 ring-primary"
              : "border-border bg-card hover:bg-muted/30"
          )}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Key className="size-4 text-primary" />
              <span>Direct Account Provisioning</span>
            </div>
            {provisionMethod === "direct" && (
              <span className="rounded-full bg-primary text-primary-foreground size-4 flex items-center justify-center text-[10px] font-bold">
                ✓
              </span>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Create user credentials immediately with temporary password and optional mandatory password reset on first login.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setProvisionMethod("invite")}
          className={cn(
            "p-4 rounded-2xl border text-left transition-all space-y-1 shadow-2xs",
            provisionMethod === "invite"
              ? "border-primary bg-primary/5 ring-1 ring-primary"
              : "border-border bg-card hover:bg-muted/30"
          )}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Mail className="size-4 text-primary" />
              <span>Cryptographic Email Invitation</span>
            </div>
            {provisionMethod === "invite" && (
              <span className="rounded-full bg-primary text-primary-foreground size-4 flex items-center justify-center text-[10px] font-bold">
                ✓
              </span>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Sends an encrypted time-limited invitation token. The team member follows the link to configure their own corporate password.
          </p>
        </button>
      </div>

      {/* Main Multi-Section Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Member Identity */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-5">
          <div className="border-b border-border pb-3">
            <h2 className="text-base font-bold text-foreground">
              1. Member Identity & Corporate Contact
            </h2>
            <p className="text-xs text-muted-foreground">
              Basic identification information used across the contract audit trail and delegation of authority.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">
                Full Legal Name <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Amina Al-Mansoor"
                className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">
                Corporate Work Email Address <span className="text-destructive">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. a.mansoor@mkataba.ai"
                className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">
                Job Title & Designation
              </label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Senior Legal Counsel & Head of Governance"
                className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">
                Direct Work Telephone
              </label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="e.g. +254 722 100 200"
                className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Department & Role Scoping (Using ModernSelect) */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-5">
          <div className="border-b border-border pb-3">
            <h2 className="text-base font-bold text-foreground">
              2. Departmental Scoping & Enterprise IAM Role Profile
            </h2>
            <p className="text-xs text-muted-foreground">
              Modeled after SAP NetWeaver Composite Roles and Frappe Module Profiles to govern contract view and execution limits.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">
                Assigned Corporate Department
              </label>
              <ModernSelect
                value={department}
                onChange={setDepartment}
                options={DEPARTMENT_SELECT_OPTIONS}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">
                System Role Profile (Composite Mandate)
              </label>
              <ModernSelect
                value={role}
                onChange={setRole}
                options={ROLE_PROFILE_OPTIONS}
              />
            </div>
          </div>
        </div>

        {/* Section 3: Credentials, First-Login Reset & 2FA Enforcement */}
        {provisionMethod === "direct" ? (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-5">
            <div className="border-b border-border pb-3">
              <h2 className="text-base font-bold text-foreground">
                3. Initial Credentials & Password Governance Rules
              </h2>
              <p className="text-xs text-muted-foreground">
                Configure direct initial password and enforce mandatory first-login password rotation.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-bold text-foreground">Temporary Initial Password</label>
                  <button
                    type="button"
                    onClick={generateRandomPassword}
                    className="font-semibold text-primary hover:underline text-[11px] flex items-center gap-1"
                  >
                    <RefreshCw className="size-3" />
                    <span>Generate Strong</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background pl-4 pr-10 py-2.5 text-xs sm:text-sm font-mono font-bold text-foreground shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Minimum 12 characters with numbers and special symbols per enterprise policy.
                </p>
              </div>

              {/* Security Rule Checkboxes */}
              <div className="space-y-3 p-4 rounded-xl border border-border bg-muted/20">
                <label className="flex items-start gap-2.5 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mustResetPassword}
                    onChange={(e) => setMustResetPassword(e.target.checked)}
                    className="size-4 rounded border-input text-primary accent-primary cursor-pointer mt-0.5 shrink-0"
                  />
                  <div className="space-y-0.5">
                    <span className="font-bold text-foreground block">
                      Enforce Password Reset on First Login
                    </span>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      User will be required to choose a new private password immediately upon entering the workspace.
                    </p>
                  </div>
                </label>

                <div className="border-t border-border pt-3">
                  <label className="flex items-start gap-2.5 text-xs text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={requireTwoFactor}
                      onChange={(e) => setRequireTwoFactor(e.target.checked)}
                      className="size-4 rounded border-input text-primary accent-primary cursor-pointer mt-0.5 shrink-0"
                    />
                    <div className="space-y-0.5">
                      <span className="font-bold text-foreground block">
                        Mandate Two-Factor Authentication (TOTP) Enrollment
                      </span>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        User must scan QR code and register an Authenticator app before accessing contracts.
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Mail className="size-4 text-primary" />
              <span>Invitation Token Lifecycle</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              An enterprise onboarding link with a 7-day cryptographic validity token will be dispatched to <strong className="text-foreground">{email || "the provided email address"}</strong>. The recipient will authenticate and establish their own corporate credentials conforming to the enterprise security policy.
            </p>
          </div>
        )}

        {/* Submit Action Bar */}
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <Link
            href="/users"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card text-xs font-bold text-foreground hover:bg-muted transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Cancel</span>
          </Link>

          <button
            type="submit"
            disabled={submitting || !name.trim() || !email.trim()}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm active:scale-[0.98] disabled:opacity-50"
          >
            <span>
              {submitting
                ? "Processing..."
                : provisionMethod === "invite"
                ? "Send Cryptographic Invitation"
                : "Provision User & Issue Credentials"}
            </span>
            <Check className="size-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}
