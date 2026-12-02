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
import { userUrl } from "@/lib/clean-urls";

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
    let active = true;

    Promise.all([
      fetch("/api/v1/settings/security", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/v1/organization", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/v1/role-profiles", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/v1/auth/me", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([secJson, orgJson, rpJson, meJson]) => {
        if (!active) return;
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
        if (active) setError("Unable to load organization options. Please try again.");
      })
      .finally(() => {
        if (active) setLoadingOptions(false);
      });

    return () => {
      active = false;
    };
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
        label: `Overall / ${holdingOrgName} (All Entities)`,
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

  const selectedEntityLabel = React.useMemo(
    () => entitySelectOptions.find((e) => e.value === entityId)?.label || "Overall Group Holding",
    [entitySelectOptions, entityId]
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
      `Mkataba Account Credentials`,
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
      setError("Please select a System Role Profile.");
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
      <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
        <div className="rounded-2xl border border-emerald-500/30 bg-card p-7 shadow-sm max-w-2xl space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600">
              <CheckCircle2 className="size-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-foreground">Account Created Successfully</h1>
              <p className="text-xs text-muted-foreground">
                The user can now sign in with the credentials below.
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
                  Temporary Password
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
              onClick={() => router.push(userUrl(createdSummary.id))}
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
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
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
            Create an authorized user account with entity access controls, department assignment, and role permissions.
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
          Preparing account provisioning form...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 8 Columns: Main Provisioning Form */}
          <div className="lg:col-span-8 space-y-5">
            {/* 1. Provisioning Method */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                  1. Account Provisioning Method
                </h2>
                {!allowEmailInvitations && (
                  <Link href="/settings" className="text-[11px] font-bold text-primary hover:underline">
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
                    Activate the account immediately with a copyable temporary password and optional first-login reset.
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
                      ? "Send an email invitation link for self-service activation."
                      : "Disabled in Company Settings."}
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

            {/* 3. Entity Scope, Department & System Role Profile */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-2xs">
              <h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                3. Organization Entity, Department &amp; Role Profile
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                        Overall Holding access: User can view and manage records across all operating entities.
                      </span>
                    ) : (
                      <span>
                        Scoped Entity access: User will only see contracts, dashboards, calendar events, and approvals for the selected entity.
                      </span>
                    )}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-foreground">Department</label>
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

            {/* 4. Credentials */}
            {provisioningMode === "direct" && (
              <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-2xs">
                <h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                  4. Temporary Password &amp; First-Login Policy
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

                <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/30 p-4">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <ShieldCheck className="size-4 text-primary" />
                      <span>Enforce Password Reset on First Login</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {mustResetPassword
                        ? "User will be prompted to set and confirm a new personal password on first sign-in."
                        : "User will sign directly into the workspace using this password."}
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
          </div>

          {/* Right 4 Columns: Live Provisioning Summary & Submit */}
          <div className="lg:col-span-4 space-y-4 sticky top-4">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-2xs">
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" />
                <span>Access Summary</span>
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2 pb-2 border-b border-border">
                  <span className="text-muted-foreground">Member</span>
                  <span className="font-bold text-foreground truncate">{name || "—"}</span>
                </div>
                <div className="flex justify-between gap-2 pb-2 border-b border-border">
                  <span className="text-muted-foreground">Work Email</span>
                  <span className="font-bold text-foreground truncate">{email || "—"}</span>
                </div>
                <div className="flex justify-between gap-2 pb-2 border-b border-border">
                  <span className="text-muted-foreground">Entity Scope</span>
                  <span className="font-bold text-primary text-right truncate max-w-[180px]">
                    {selectedEntityLabel}
                  </span>
                </div>
                <div className="flex justify-between gap-2 pb-2 border-b border-border">
                  <span className="text-muted-foreground">Role Profile</span>
                  <span className="font-bold text-foreground text-right truncate max-w-[180px]">
                    {selectedRoleProfile?.name || "—"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">First-Login Reset</span>
                  <span className="font-bold text-foreground">
                    {mustResetPassword ? "Enforced" : "Optional"}
                  </span>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
                >
                  <UserPlus className="size-4" />
                  <span>{submitting ? "Creating Account..." : "Provision Account"}</span>
                </button>
                <Link
                  href="/users"
                  className="w-full inline-flex items-center justify-center rounded-xl border border-border px-4 py-2 text-xs font-bold text-foreground hover:bg-muted"
                >
                  Cancel
                </Link>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
