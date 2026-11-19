"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  UserPlus,
  Mail,
  KeyRound,
  ShieldCheck,
  Building2,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  Lock,
  AlertCircle,
  Globe,
  Shield,
} from "lucide-react";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

interface DeptOption {
  id: string;
  name: string;
  subsidiaryName?: string;
}

interface RoleProfileOption {
  id: string;
  name: string;
  description: string;
  isAdmin: boolean;
}

interface EntityOption {
  id: string;
  name: string;
  currencyCode?: string;
}

function generateClientTempPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const nums = "23456789";
  const syms = "!@#$%&*";
  const all = upper + lower + nums + syms;
  const arr = [
    upper[Math.floor(Math.random() * upper.length)],
    lower[Math.floor(Math.random() * lower.length)],
    nums[Math.floor(Math.random() * nums.length)],
    syms[Math.floor(Math.random() * syms.length)],
  ];
  while (arr.length < 14) {
    arr.push(all[Math.floor(Math.random() * all.length)]);
  }
  return arr.sort(() => Math.random() - 0.5).join("");
}

export default function ProvisionNewUserPage() {
  const router = useRouter();

  const [loadingOptions, setLoadingOptions] = React.useState(true);
  const [allowEmailInvitations, setAllowEmailInvitations] = React.useState(false);
  const [callerLockedEntityId, setCallerLockedEntityId] = React.useState<string | null>(null);
  const [holdingOrgName, setHoldingOrgName] = React.useState("Overall / Group Holding");

  const [departments, setDepartments] = React.useState<DeptOption[]>([]);
  const [roleProfiles, setRoleProfiles] = React.useState<RoleProfileOption[]>([]);
  const [entities, setEntities] = React.useState<EntityOption[]>([]);

  // Form State
  const [provisioningMode, setProvisioningMode] = React.useState<"direct" | "email_invite">("direct");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [phoneNumber, setPhoneNumber] = React.useState("");
  const [departmentId, setDepartmentId] = React.useState("NONE");
  const [entityId, setEntityId] = React.useState("ALL");
  const [roleProfileId, setRoleProfileId] = React.useState("");
  const [temporaryPassword, setTemporaryPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(true);
  const [mustResetPassword, setMustResetPassword] = React.useState(true);
  const [copiedPwd, setCopiedPwd] = React.useState(false);

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [createdSummary, setCreatedSummary] = React.useState<{
    id: string;
    name: string;
    email: string;
    roleProfileName: string;
    entityName: string;
    temporaryPassword?: string;
    mustResetPassword: boolean;
  } | null>(null);
  const [copiedSummary, setCopiedSummary] = React.useState(false);

  React.useEffect(() => {
    setTemporaryPassword(generateClientTempPassword());

    Promise.all([
      fetch("/api/v1/settings/security").then((r) => r.json()),
      fetch("/api/v1/organization").then((r) => r.json()),
      fetch("/api/v1/role-profiles").then((r) => r.json()),
      fetch("/api/v1/auth/me").then((r) => r.json()),
    ])
      .then(([secJson, orgJson, rpJson, meJson]) => {
        if (secJson?.success && secJson.data) {
          setAllowEmailInvitations(Boolean(secJson.data.allowEmailInvitations));
          if (secJson.data.holdingOrganization?.name) {
            setHoldingOrgName(secJson.data.holdingOrganization.name);
          }
        }
        if (orgJson?.success) {
          const depts = Array.isArray(orgJson.departments)
            ? orgJson.departments.map((d: any) => ({
                id: d.id,
                name: d.name,
                subsidiaryName: d.subsidiaryName,
              }))
            : [];
          setDepartments(depts);
          if (depts.length > 0) setDepartmentId(depts[0].id);

          const subs = Array.isArray(orgJson.subsidiaries)
            ? orgJson.subsidiaries.map((s: any) => ({
                id: s.id,
                name: s.name,
                currencyCode: s.currency || s.currencyCode || "KES",
              }))
            : [];
          setEntities(subs);
        }
        if (rpJson?.success && Array.isArray(rpJson.data)) {
          setRoleProfiles(rpJson.data);
          const defaultProfile =
            rpJson.data.find((p: RoleProfileOption) => !p.isAdmin) || rpJson.data[0];
          if (defaultProfile) setRoleProfileId(defaultProfile.id);
        }
        if (meJson?.success && meJson.data?.entityScope?.isLocked && meJson.data.entityScope.entityId) {
          setCallerLockedEntityId(meJson.data.entityScope.entityId);
          setEntityId(meJson.data.entityScope.entityId);
        }
      })
      .catch(() => {
        setError("Failed to load live departments, entities, and role profiles.");
      })
      .finally(() => setLoadingOptions(false));
  }, []);

  const departmentSelectOptions = React.useMemo<SelectOption[]>(() => {
    if (departments.length === 0) {
      return [{ value: "NONE", label: "No departments created yet" }];
    }
    return [
      { value: "NONE", label: "Unassigned / Cross-Departmental" },
      ...departments.map((d) => ({
        value: d.id,
        label: d.subsidiaryName ? `${d.name} (${d.subsidiaryName})` : d.name,
      })),
    ];
  }, [departments]);

  const entitySelectOptions = React.useMemo<SelectOption[]>(() => {
    const opts: SelectOption[] = [];
    if (!callerLockedEntityId) {
      opts.push({
        value: "ALL",
        label: `Overall / ${holdingOrgName} (Full Access to All Entities)`,
      });
    }
    for (const ent of entities) {
      opts.push({
        value: ent.id,
        label: `${ent.name}${ent.currencyCode ? ` (${ent.currencyCode})` : ""}`,
      });
    }
    return opts;
  }, [entities, callerLockedEntityId, holdingOrgName]);

  const roleProfileSelectOptions = React.useMemo<SelectOption[]>(() => {
    return roleProfiles.map((rp) => ({
      value: rp.id,
      label: rp.isAdmin ? `${rp.name} — Admin Rights` : rp.name,
    }));
  }, [roleProfiles]);

  const selectedRoleProfile = React.useMemo(
    () => roleProfiles.find((r) => r.id === roleProfileId) || null,
    [roleProfiles, roleProfileId]
  );

  const handleCopyTempPassword = () => {
    if (!temporaryPassword) return;
    navigator.clipboard.writeText(temporaryPassword);
    setCopiedPwd(true);
    setTimeout(() => setCopiedPwd(false), 2000);
  };

  const handleCopySummaryCredentials = () => {
    if (!createdSummary) return;
    const text = [
      `Mkataba CLM Account Credentials`,
      `Name: ${createdSummary.name}`,
      `Email: ${createdSummary.email}`,
      `Role Profile: ${createdSummary.roleProfileName}`,
      `Entity Scope: ${createdSummary.entityName}`,
      createdSummary.temporaryPassword
        ? `Temporary Password: ${createdSummary.temporaryPassword}`
        : "",
      createdSummary.mustResetPassword
        ? `Note: You will be prompted to set a new password upon first login.`
        : "",
    ]
      .filter(Boolean)
      .join("\n");
    navigator.clipboard.writeText(text);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !email.trim()) {
      setError("Full name and work email are required.");
      return;
    }
    if (!roleProfileId) {
      setError("Please select a System Role Profile from the database.");
      return;
    }
    if (provisioningMode === "direct" && temporaryPassword.trim().length < 8) {
      setError("Temporary password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provisioningMode,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          jobTitle: jobTitle.trim(),
          phoneNumber: phoneNumber.trim(),
          departmentId: departmentId !== "NONE" ? departmentId : null,
          entityId,
          roleProfileId,
          temporaryPassword: provisioningMode === "direct" ? temporaryPassword.trim() : undefined,
          mustResetPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message || "Failed to provision user.");
        setSubmitting(false);
        return;
      }

      setCreatedSummary(json.data);
      setSubmitting(false);
    } catch {
      setError("Network error while provisioning user.");
      setSubmitting(false);
    }
  };

  if (createdSummary) {
    return (
      <div className="max-w-xl mx-auto py-8 space-y-5 animate-in fade-in duration-300">
        <div className="rounded-2xl border border-emerald-500/30 bg-card p-7 shadow-lg space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600">
              <CheckCircle2 className="size-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-foreground">User Account Provisioned</h1>
              <p className="text-xs text-muted-foreground">
                Saved to PostgreSQL with scrypt-hashed credentials and entity scope binding.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Full Name</span>
              <span className="font-bold text-foreground">{createdSummary.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Work Email</span>
              <span className="font-bold text-foreground">{createdSummary.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Role Profile</span>
              <span className="font-bold text-foreground">{createdSummary.roleProfileName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Entity Scope</span>
              <span className="font-bold text-primary">{createdSummary.entityName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">First-Login Reset</span>
              <span className="font-bold text-foreground">
                {createdSummary.mustResetPassword ? "Enforced (Required)" : "Not Required"}
              </span>
            </div>
            {createdSummary.temporaryPassword && (
              <div className="pt-2 mt-2 border-t border-border">
                <div className="text-[11px] font-bold text-muted-foreground mb-1">
                  Temporary Password (Share Securely)
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm font-bold text-foreground">
                    {createdSummary.temporaryPassword}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopySummaryCredentials}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90"
                  >
                    {copiedSummary ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    <span>{copiedSummary ? "Copied!" : "Copy All"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => {
                setCreatedSummary(null);
                setName("");
                setEmail("");
                setJobTitle("");
                setPhoneNumber("");
                setTemporaryPassword(generateClientTempPassword());
              }}
              className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-foreground hover:bg-muted"
            >
              Provision Another User
            </button>
            <button
              type="button"
              onClick={() => router.push(`/users/${createdSummary.id}`)}
              className="rounded-xl bg-primary px-5 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90"
            >
              View User Profile →
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-12 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/users"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Users &amp; Access</span>
          </Link>
          <h1 className="text-2xl font-black tracking-tight text-foreground">
            Provision New Organization Member
          </h1>
          <p className="text-xs text-muted-foreground font-medium">
            Create an authorized account scoped to your Holding Group or a specific Operating Entity using database Role Profiles and Departments.
          </p>
        </div>

        <Link
          href="/users/roles"
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-foreground hover:bg-muted self-start sm:self-auto"
        >
          <Shield className="size-3.5 text-primary" />
          <span>Manage Role Profiles</span>
        </Link>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3.5 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-bold">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loadingOptions ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center text-xs text-muted-foreground">
          Loading live Departments, Entities, and Role Profiles from PostgreSQL...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 1. Provisioning Method Selector */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                1. Account Provisioning Method
              </h2>
              {!allowEmailInvitations && (
                <Link
                  href="/settings"
                  className="text-[11px] font-bold text-primary hover:underline"
                >
                  Email invites disabled in Company Settings →
                </Link>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setProvisioningMode("direct")}
                className={cn(
                  "rounded-xl border p-4 text-left transition-all space-y-1",
                  provisioningMode === "direct"
                    ? "border-primary bg-primary/10 ring-1 ring-primary"
                    : "border-border bg-background hover:bg-muted/40"
                )}
              >
                <div className="flex items-center gap-2 text-xs font-black text-foreground">
                  <KeyRound className="size-4 text-primary" />
                  <span>Direct Account Provisioning</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Create the active account immediately with a copyable temporary password and optional first-login reset enforcement.
                </p>
              </button>

              <button
                type="button"
                disabled={!allowEmailInvitations}
                onClick={() => allowEmailInvitations && setProvisioningMode("email_invite")}
                className={cn(
                  "rounded-xl border p-4 text-left transition-all space-y-1",
                  !allowEmailInvitations
                    ? "border-border bg-muted/40 opacity-60 cursor-not-allowed"
                    : provisioningMode === "email_invite"
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "border-border bg-background hover:bg-muted/40"
                )}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-black text-foreground">
                  <span className="flex items-center gap-2">
                    <Mail className="size-4 text-sky-500" />
                    <span>Email Invitation Link</span>
                  </span>
                  {!allowEmailInvitations && (
                    <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">
                      <Lock className="size-2.5" /> Disabled
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {allowEmailInvitations
                    ? "Issue a tokenized invitation for the user to activate their account."
                    : "Disabled by Company Settings. Enable in Settings → Authentication & Provisioning if needed."}
                </p>
              </button>
            </div>
          </div>

          {/* 2. Identity Details */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-2xs">
            <h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
              2. Identity &amp; Contact Profile
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Grace Wanjiku"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">Work Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="grace.wanjiku@company.com"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Job Title &amp; Designation
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Regional Contract Officer"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">Direct Phone</label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="e.g. +254 712 345 678"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          {/* 3. Organization / Entity Scope, Department & System Role Profile */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-2xs">
            <h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
              3. Entity Isolation, Department &amp; Role Profile (Database-Backed)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Entity Scope */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Building2 className="size-3.5 text-primary" />
                  <span>Assigned Organization / Operating Entity *</span>
                </label>
                <ModernSelect
                  value={entityId}
                  onChange={setEntityId}
                  options={entitySelectOptions}
                />
                <p className="text-[11px] text-muted-foreground">
                  {entityId === "ALL" ? (
                    <span className="inline-flex items-center gap-1 text-primary font-semibold">
                      <Globe className="size-3" />
                      Overall Group Holding access: This user can view and manage records across ALL operating entities.
                    </span>
                  ) : (
                    <span>
                      Strict Entity Isolation: This user will <strong>only</strong> see contracts, dashboards, calendar events, and approvals belonging to the selected entity.
                    </span>
                  )}
                </p>
              </div>

              {/* Department (Live DB Only) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground">Department (From DB)</label>
                  <Link href="/departments/new" className="text-[10px] font-bold text-primary hover:underline">
                    + Create Dept
                  </Link>
                </div>
                <ModernSelect
                  value={departmentId}
                  onChange={setDepartmentId}
                  options={departmentSelectOptions}
                />
              </div>

              {/* Role Profile (Live DB Only) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground">System Role Profile *</label>
                  <Link href="/users/roles" className="text-[10px] font-bold text-primary hover:underline">
                    + Manage Profiles
                  </Link>
                </div>
                <ModernSelect
                  value={roleProfileId}
                  onChange={setRoleProfileId}
                  options={roleProfileSelectOptions}
                />
                {selectedRoleProfile && (
                  <p className="text-[11px] text-muted-foreground">
                    {selectedRoleProfile.description}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 4. Credentials & First-Login Reset Policy */}
          {provisioningMode === "direct" && (
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-2xs">
              <h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                4. Temporary Password &amp; First-Login Security
              </h2>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Temporary Password *
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={temporaryPassword}
                      onChange={(e) => setTemporaryPassword(e.target.value)}
                      className="w-full rounded-xl border border-input bg-background pl-3.5 pr-10 py-2 text-xs font-mono font-bold text-foreground outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-2 p-0.5 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTemporaryPassword(generateClientTempPassword())}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground hover:bg-muted"
                    title="Generate Strong Password"
                  >
                    <RefreshCw className="size-3.5" />
                    <span>Generate</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyTempPassword}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-bold text-primary hover:bg-primary/20"
                  >
                    {copiedPwd ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    <span>{copiedPwd ? "Copied!" : "Copy"}</span>
                  </button>
                </div>
              </div>

              {/* Enforce Password Reset Toggle */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/30 p-4">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <ShieldCheck className="size-4 text-primary" />
                    <span>Enforce Password Reset on First Login</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {mustResetPassword
                      ? "ON: User will be redirected to Set New Password & Confirm Password immediately upon signing in with the temporary password."
                      : "OFF: User will sign directly into the workspace using this password without being prompted to change it."}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={mustResetPassword}
                  onClick={() => setMustResetPassword((v) => !v)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                    mustResetPassword ? "bg-primary" : "bg-muted-foreground/30"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block size-4 transform rounded-full bg-white shadow transition-transform",
                      mustResetPassword ? "translate-x-6" : "translate-x-1"
                    )}
                  />
                </button>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3">
            <Link
              href="/users"
              className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
            >
              <UserPlus className="size-4" />
              <span>{submitting ? "Provisioning Account..." : "Provision Account"}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
