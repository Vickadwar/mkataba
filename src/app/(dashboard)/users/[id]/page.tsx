"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  KeyRound,
  Building2,
  Globe,
  Laptop,
  Trash2,
  Copy,
  Check,
  RefreshCw,
  Ban,
  Save,
  X,
  Lock,
  Mail,
  Phone,
  ShieldAlert,
} from "lucide-react";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { MetricStrip, StatusPill } from "@/components/ui/compact-primitives";
import { ToggleSwitch, useAppFeedback } from "@/components/ui/app-feedback";
import { cn } from "@/lib/utils";

interface LiveSessionRow {
  id: string;
  ipAddress: string;
  deviceLabel?: string;
  userAgent: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

interface UserDetailData {
  id: string;
  name: string;
  email: string;
  jobTitle: string;
  phoneNumber: string;
  role: string;
  roleProfileId: string | null;
  roleProfileName: string;
  permissions: string[];
  isAdmin: boolean;
  departmentId: string | null;
  department: string;
  entityScopeType: "overall" | "entity";
  entityId: string;
  entityName: string;
  status: string;
  twoFactorEnabled: boolean;
  mustResetPassword: boolean;
  hasLinkedTransactions?: boolean;
  sessions: LiveSessionRow[];
}

function genPassword(): string {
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
  while (arr.length < 14) arr.push(all[Math.floor(Math.random() * all.length)]);
  return arr.sort(() => Math.random() - 0.5).join("");
}

export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { notify, confirm } = useAppFeedback();
  const userId = String(params?.id || "");

  const [user, setUser] = React.useState<UserDetailData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [viewerId, setViewerId] = React.useState<string>("");
  const [viewerIsAdmin, setViewerIsAdmin] = React.useState(false);
  const [viewerCanResetPwd, setViewerCanResetPwd] = React.useState(false);
  const [viewerLockedEntity, setViewerLockedEntity] = React.useState<string | null>(null);

  const [departments, setDepartments] = React.useState<Array<{ id: string; name: string }>>([]);
  const [roleProfiles, setRoleProfiles] = React.useState<Array<{ id: string; name: string; isAdmin: boolean }>>([]);
  const [entities, setEntities] = React.useState<Array<{ id: string; name: string }>>([]);

  // Editable Profile State
  const [editName, setEditName] = React.useState("");
  const [editJobTitle, setEditJobTitle] = React.useState("");
  const [editPhone, setEditPhone] = React.useState("");
  const [editDeptId, setEditDeptId] = React.useState("NONE");
  const [editRoleProfileId, setEditRoleProfileId] = React.useState("");
  const [editEntityId, setEditEntityId] = React.useState("ALL");
  const [editStatus, setEditStatus] = React.useState("active");
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Admin Password Reset Modal State
  const [resetModalOpen, setResetModalOpen] = React.useState(false);
  const [tempPwd, setTempPwd] = React.useState("");
  const [forceResetFlag, setForceResetFlag] = React.useState(true);
  const [revokeSessionsFlag, setRevokeSessionsFlag] = React.useState(true);
  const [resettingPwd, setResettingPwd] = React.useState(false);
  const [resetResult, setResetResult] = React.useState<{
    temporaryPassword: string;
    revokedSessionsCount: number;
  } | null>(null);
  const [copiedPwd, setCopiedPwd] = React.useState(false);

  // Delete / Disable Modal State
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [deletingUser, setDeletingUser] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  const loadAll = React.useCallback(async () => {
    try {
      const [uRes, meRes, orgRes, rpRes] = await Promise.all([
        fetch(`/api/v1/users/${userId}`, { cache: "no-store" }),
        fetch("/api/v1/auth/me", { cache: "no-store" }),
        fetch("/api/v1/organization", { cache: "no-store" }),
        fetch("/api/v1/role-profiles", { cache: "no-store" }),
      ]);
      const [uJson, meJson, orgJson, rpJson] = await Promise.all([
        uRes.json(),
        meRes.json(),
        orgRes.json(),
        rpRes.json(),
      ]);

      if (uJson?.success && uJson.data) {
        const d: UserDetailData = uJson.data;
        setUser(d);
        setEditName(d.name);
        setEditJobTitle(d.jobTitle || "");
        setEditPhone(d.phoneNumber || "");
        setEditDeptId(d.departmentId || "NONE");
        setEditRoleProfileId(d.roleProfileId || "");
        setEditEntityId(d.entityId || "ALL");
        setEditStatus(d.status || "active");
      }

      if (meJson?.success && meJson.data?.user) {
        const perms: string[] = meJson.data.user.permissions || [];
        setViewerId(meJson.data.user.id || "");
        setViewerIsAdmin(Boolean(meJson.data.user.isAdmin));
        setViewerCanResetPwd(
          perms.includes("*") || perms.includes("users.reset_password") || Boolean(meJson.data.user.isAdmin)
        );
        if (meJson.data.entityScope?.isLocked) {
          setViewerLockedEntity(meJson.data.entityScope.entityId);
        }
      }

      if (orgJson?.success) {
        setDepartments((orgJson.departments || []).map((d: any) => ({ id: d.id, name: d.name })));
        setEntities((orgJson.subsidiaries || []).map((s: any) => ({ id: s.id, name: s.name })));
      }

      if (rpJson?.success && Array.isArray(rpJson.data)) {
        setRoleProfiles(rpJson.data);
      }
    } catch {
      notify("Failed to load user profile.", "error");
    } finally {
      setLoading(false);
    }
  }, [userId, notify]);

  React.useEffect(() => {
    if (userId) loadAll();
  }, [userId, loadAll]);

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      const res = await fetch(`/api/v1/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          jobTitle: editJobTitle,
          phoneNumber: editPhone,
          departmentId: editDeptId,
          roleProfileId: editRoleProfileId || undefined,
          entityId: editEntityId,
          status: editStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        notify(json?.error?.message || "Failed to update user.", "error");
      } else {
        notify("User profile and access settings updated.", "success");
        loadAll();
      }
    } catch {
      notify("Network error updating user.", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDisableAccount = async () => {
    setDeletingUser(true);
    try {
      const res = await fetch(`/api/v1/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "suspended" }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setDeleteError(json?.error?.message || "Failed to disable account.");
      } else {
        setDeleteModalOpen(false);
        notify("Account disabled and all active sessions revoked.", "success");
        loadAll();
      }
    } catch {
      setDeleteError("Network error disabling account.");
    } finally {
      setDeletingUser(false);
    }
  };

  const handleDeleteUser = async () => {
    setDeleteError(null);
    setDeletingUser(true);
    try {
      const res = await fetch(`/api/v1/users/${userId}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setDeleteError(
          json?.error?.message ||
          "This user has linked transactions and cannot be deleted. Disable their account instead."
        );
        setDeletingUser(false);
        return;
      }
      notify("User account permanently deleted.", "success");
      router.push("/users");
    } catch {
      setDeleteError("Network error deleting user.");
      setDeletingUser(false);
    }
  };

  const openResetModal = () => {
    setTempPwd(genPassword());
    setForceResetFlag(true);
    setRevokeSessionsFlag(true);
    setResetResult(null);
    setResetModalOpen(true);
  };

  const handleConfirmPasswordReset = async () => {
    setResettingPwd(true);
    try {
      const res = await fetch(`/api/v1/users/${userId}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          temporaryPassword: tempPwd,
          forceResetOnNextLogin: forceResetFlag,
          revokeSessions: revokeSessionsFlag,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        notify(json?.error?.message || "Password reset failed.", "error");
        setResettingPwd(false);
        return;
      }
      setResetResult({
        temporaryPassword: json.data.temporaryPassword,
        revokedSessionsCount: json.data.revokedSessionsCount,
      });
      notify("Temporary password issued.", "success");
      setResettingPwd(false);
      loadAll();
    } catch {
      notify("Network error resetting password.", "error");
      setResettingPwd(false);
    }
  };

  const handleReset2FA = async () => {
    if (!user) return;
    const ok = await confirm({
      title: `Reset 2FA for ${user.name}?`,
      description: "This clears their authenticator binding and requires fresh enrollment if 2FA policy applies.",
      confirmLabel: "Reset 2FA",
      variant: "danger",
    });
    if (!ok) return;
    const res = await fetch("/api/v1/auth/2fa/disable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id }),
    });
    if (res.ok) {
      notify("Two-factor authentication reset for this user.", "success");
      loadAll();
    } else {
      notify("Failed to reset 2FA.", "error");
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    const res = await fetch(`/api/v1/users/${userId}/sessions/${sessionId}`, { method: "DELETE" });
    if (res.ok) {
      notify("Session terminated immediately.", "success");
      loadAll();
    }
  };

  const handleRevokeAllSessions = async () => {
    if (!user) return;
    const ok = await confirm({
      title: `Revoke all sessions for ${user.name}?`,
      description: `All ${user.sessions.length} signed-in device(s) will be logged out immediately.`,
      confirmLabel: "Revoke All",
      variant: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/v1/users/${userId}/sessions`, { method: "DELETE" });
    if (res.ok) {
      notify("All active sessions terminated.", "success");
      loadAll();
    }
  };

  const deptOptions: SelectOption[] = [
    { value: "NONE", label: "Unassigned" },
    ...departments.map((d) => ({ value: d.id, label: d.name })),
  ];
  const rpOptions: SelectOption[] = roleProfiles.map((rp) => ({
    value: rp.id,
    label: rp.isAdmin ? `${rp.name} (Admin)` : rp.name,
  }));
  const entityOptions: SelectOption[] = [
    ...(!viewerLockedEntity ? [{ value: "ALL", label: "Overall / Group Holding (All Entities)" }] : []),
    ...entities.map((e) => ({ value: e.id, label: e.name })),
  ];
  const statusOptions: SelectOption[] = [
    { value: "active", label: "Active" },
    { value: "suspended", label: "Disabled / Suspended" },
  ];

  if (loading) {
    return (
      <div className="w-full space-y-4 pb-12 animate-pulse">
        <div className="h-5 w-40 rounded bg-muted" />
        <div className="h-14 w-full rounded-xl bg-card border border-border" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 rounded-xl bg-card border border-border" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 h-64 rounded-xl bg-card border border-border" />
          <div className="lg:col-span-4 h-64 rounded-xl bg-card border border-border" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full py-16 text-center space-y-3">
        <p className="text-[13px] font-semibold text-foreground">
          User not found or outside your entity scope.
        </p>
        <Link href="/users" className="text-xs font-medium text-primary hover:underline">
          ← Back to Users Directory
        </Link>
      </div>
    );
  }

  const isViewingSelf = viewerId === user.id;
  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-200">
      {/* Compact Header */}
      <div className="space-y-3">
        <nav className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
          <Link href="/users" className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
            <ArrowLeft className="size-3.5" />
            <span>Users &amp; Access</span>
          </Link>
          <span>/</span>
          <span className="font-medium text-foreground">{user.name}</span>
        </nav>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-full bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-semibold text-[13px] shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[18px] font-semibold tracking-tight text-foreground truncate">
                  {user.name}
                </h1>
                <StatusPill
                  tone={user.status === "active" ? "success" : "danger"}
                  label={user.status === "suspended" ? "Disabled" : "Active"}
                />
                {user.mustResetPassword && (
                  <StatusPill tone="warning" label="Password Reset Pending" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground mt-0.5">
                <span className="inline-flex items-center gap-1">
                  <Mail className="size-3" /> {user.email}
                </span>
                {user.phoneNumber && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="size-3" /> {user.phoneNumber}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 font-medium text-primary">
                  {user.entityScopeType === "overall" ? (
                    <Globe className="size-3" />
                  ) : (
                    <Building2 className="size-3" />
                  )}
                  {user.entityName}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {viewerCanResetPwd && (
              <button
                type="button"
                onClick={openResetModal}
                className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted transition-colors"
              >
                <KeyRound className="size-3.5 text-amber-600" />
                <span>Reset Password</span>
              </button>
            )}
            {viewerIsAdmin && !isViewingSelf && (
              <button
                type="button"
                onClick={() => {
                  setDeleteError(null);
                  setDeleteModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-destructive/30 bg-destructive/5 px-3 text-[12px] font-medium text-destructive hover:bg-destructive/15 transition-colors"
              >
                <Trash2 className="size-3.5" />
                <span>{user.hasLinkedTransactions ? "Disable User" : "Delete User"}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Compact Metric Strip */}
      <MetricStrip
        items={[
          {
            label: "Entity Scope",
            value: user.entityName,
            subtext: user.entityScopeType === "overall" ? "Group-wide visibility" : "Entity-isolated",
          },
          {
            label: "Role Profile",
            value: user.roleProfileName || user.role || "Standard",
            subtext: user.isAdmin ? "Administrative privileges" : "Standard access",
          },
          {
            label: "Department",
            value: user.department || "Unassigned",
            subtext: user.jobTitle || "No title set",
          },
          {
            label: "Security & Sessions",
            value: `${user.sessions.length} Active`,
            subtext: user.twoFactorEnabled ? "2FA Enrolled" : "2FA Not Enrolled",
          },
        ]}
      />

      {/* Full-width 12-col layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 8 cols: Account Profile & Entity Scope */}
        <div className="lg:col-span-8 rounded-xl border border-border bg-card p-5 space-y-5 shadow-2xs">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-border">
            <div>
              <h2 className="text-[13.5px] font-semibold text-foreground">
                Account Profile &amp; Access Scope
              </h2>
              <p className="text-[11.5px] text-muted-foreground mt-0.5">
                Manage user details, entity isolation boundary, department, and role profile.
              </p>
            </div>
            {viewerIsAdmin && (
              <button
                type="button"
                disabled={savingProfile}
                onClick={handleSaveProfile}
                className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3.5 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 shrink-0"
              >
                <Save className="size-3.5" />
                <span>{savingProfile ? "Saving..." : "Save Changes"}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-[11.5px] font-medium text-foreground block">Full Name</label>
              <input
                type="text"
                disabled={!viewerIsAdmin}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11.5px] font-medium text-foreground block">Job Title</label>
              <input
                type="text"
                disabled={!viewerIsAdmin}
                value={editJobTitle}
                onChange={(e) => setEditJobTitle(e.target.value)}
                className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11.5px] font-medium text-foreground block">Direct Phone</label>
              <input
                type="text"
                disabled={!viewerIsAdmin}
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11.5px] font-medium text-foreground block">Entity Access Scope</label>
              <ModernSelect
                value={editEntityId}
                onChange={setEditEntityId}
                options={entityOptions}
                disabled={!viewerIsAdmin}
                size="compact"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11.5px] font-medium text-foreground block">Department</label>
              <ModernSelect
                value={editDeptId}
                onChange={setEditDeptId}
                options={deptOptions}
                disabled={!viewerIsAdmin}
                size="compact"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11.5px] font-medium text-foreground block">System Role Profile</label>
              <ModernSelect
                value={editRoleProfileId}
                onChange={setEditRoleProfileId}
                options={rpOptions}
                disabled={!viewerIsAdmin}
                size="compact"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11.5px] font-medium text-foreground block">Account Status</label>
              <ModernSelect
                value={editStatus}
                onChange={setEditStatus}
                options={statusOptions}
                disabled={!viewerIsAdmin || isViewingSelf}
                size="compact"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-[11.5px] font-medium text-foreground block">
                Two-Factor Authentication
              </label>
              <div className="flex items-center justify-between h-8 rounded-lg border border-border bg-muted/25 px-3 text-[12px]">
                <span className="flex items-center gap-2 font-medium">
                  <ShieldCheck
                    className={cn("size-3.5", user.twoFactorEnabled ? "text-emerald-600" : "text-muted-foreground")}
                  />
                  {user.twoFactorEnabled ? "TOTP Authenticator Active" : "Not Enrolled in 2FA"}
                </span>
                {viewerIsAdmin && user.twoFactorEnabled && (
                  <button
                    type="button"
                    onClick={handleReset2FA}
                    className="text-[11px] font-medium text-destructive hover:underline"
                  >
                    Reset 2FA
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right 4 cols: Active Sessions */}
        <div className="lg:col-span-4 rounded-xl border border-border bg-card p-5 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
            <div>
              <h2 className="text-[13.5px] font-semibold text-foreground flex items-center gap-1.5">
                <Laptop className="size-3.5 text-primary" />
                <span>Active Sessions ({user.sessions.length})</span>
              </h2>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Signed-in browsers and devices.
              </p>
            </div>
            {user.sessions.length > 0 && (
              <button
                type="button"
                onClick={handleRevokeAllSessions}
                className="inline-flex items-center gap-1 rounded-lg border border-destructive/30 bg-destructive/5 px-2.5 py-1 text-[11px] font-medium text-destructive hover:bg-destructive/15"
              >
                <Ban className="size-3" />
                <span>Revoke All</span>
              </button>
            )}
          </div>

          {user.sessions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-6 text-center text-[12px] text-muted-foreground">
              No active sessions for this account.
            </div>
          ) : (
            <div className="space-y-2.5">
              {user.sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-start justify-between gap-2.5 rounded-lg border border-border/80 bg-muted/15 p-3 text-[12px]"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-medium text-foreground flex items-center gap-1.5 flex-wrap">
                      <span>{s.deviceLabel || "Web Browser"}</span>
                      {s.isCurrent && <StatusPill tone="success" label="Current" />}
                    </div>
                    <div className="text-[11px] text-muted-foreground font-mono">IP: {s.ipAddress}</div>
                    <div className="text-[10.5px] text-muted-foreground">
                      Signed in: {new Date(s.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(s.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-[10.5px] font-medium text-destructive hover:bg-destructive/10 shrink-0"
                  >
                    <Trash2 className="size-3" />
                    <span>Revoke</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Admin Password Reset Modal */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-border">
              <div className="flex items-center gap-2">
                <KeyRound className="size-4 text-primary" />
                <h3 className="text-[14px] font-semibold text-foreground">Reset User Password</h3>
              </div>
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            {resetResult ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-[12px] font-medium text-emerald-700">
                  Password reset succeeded. {resetResult.revokedSessionsCount} active session(s) revoked.
                </div>
                <div className="space-y-1.5">
                  <div className="text-[11.5px] font-medium text-foreground">
                    Temporary Password for {user.email}
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded-lg border border-border bg-muted px-3 py-2 font-mono text-[13px] font-semibold text-foreground">
                      {resetResult.temporaryPassword}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(resetResult.temporaryPassword);
                        setCopiedPwd(true);
                        notify("Temporary password copied to clipboard.", "info");
                        setTimeout(() => setCopiedPwd(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 h-9 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground"
                    >
                      {copiedPwd ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                      <span>{copiedPwd ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Share this temporary password securely with {user.name}. They will be prompted to set a new password upon sign-in.
                </p>
                <button
                  type="button"
                  onClick={() => setResetModalOpen(false)}
                  className="w-full h-8 rounded-lg bg-primary text-[12px] font-medium text-primary-foreground"
                >
                  Done
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-[12px] text-muted-foreground">
                  Issue a temporary password for <strong className="text-foreground">{user.name}</strong> ({user.email}).
                </p>

                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Temporary Password</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={tempPwd}
                      onChange={(e) => setTempPwd(e.target.value)}
                      className="flex-1 h-8 rounded-lg border border-input bg-background px-2.5 font-mono text-[12px] font-semibold text-foreground"
                    />
                    <button
                      type="button"
                      onClick={() => setTempPwd(genPassword())}
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-border hover:bg-muted"
                      title="Regenerate"
                    >
                      <RefreshCw className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(tempPwd);
                        setCopiedPwd(true);
                        notify("Temporary password copied.", "info");
                        setTimeout(() => setCopiedPwd(false), 2000);
                      }}
                      className="h-8 px-2.5 inline-flex items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary"
                      title="Copy"
                    >
                      {copiedPwd ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-muted/15 px-3 py-2">
                    <span className="text-[12px] text-foreground">Require password change on next login</span>
                    <ToggleSwitch
                      checked={forceResetFlag}
                      onChange={setForceResetFlag}
                      label="Require password change on next login"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-muted/15 px-3 py-2">
                    <span className="text-[12px] text-foreground">Sign out from all active sessions</span>
                    <ToggleSwitch
                      checked={revokeSessionsFlag}
                      onChange={setRevokeSessionsFlag}
                      label="Sign out from all active sessions"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setResetModalOpen(false)}
                    className="h-8 rounded-lg border border-border px-3 text-[12px] font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={resettingPwd}
                    onClick={handleConfirmPasswordReset}
                    className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3.5 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                  >
                    <Lock className="size-3.5" />
                    <span>{resettingPwd ? "Resetting..." : "Confirm Reset"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Safe Delete / Disable Account Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-border">
              <div className="flex items-center gap-2 text-destructive">
                <ShieldAlert className="size-4" />
                <h3 className="text-[14px] font-semibold">
                  {user.hasLinkedTransactions ? "Disable User Account" : "Delete User Account"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            {deleteError && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-[12px] font-medium">
                {deleteError}
              </div>
            )}

            {user.hasLinkedTransactions ? (
              <div className="space-y-3 text-[12px] text-muted-foreground leading-relaxed">
                <p>
                  <strong className="text-foreground">{user.name}</strong> has linked contracts or approval history and cannot be permanently deleted for audit compliance.
                </p>
                <p>
                  Disabling their account immediately blocks sign-in and revokes all active sessions while preserving contract history.
                </p>
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setDeleteModalOpen(false)}
                    className="h-8 rounded-lg border border-border px-3 text-[12px] font-medium text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deletingUser}
                    onClick={handleDisableAccount}
                    className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-destructive px-3.5 text-[12px] font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
                  >
                    <Ban className="size-3.5" />
                    <span>{deletingUser ? "Disabling..." : "Disable Account"}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-[12px] text-muted-foreground leading-relaxed">
                <p>
                  No linked contract transactions were found for <strong className="text-foreground">{user.name}</strong>. You may permanently delete this user or simply disable their access.
                </p>
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setDeleteModalOpen(false)}
                    className="h-8 rounded-lg border border-border px-3 text-[12px] font-medium text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deletingUser}
                    onClick={handleDisableAccount}
                    className="h-8 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 text-[12px] font-medium text-amber-700"
                  >
                    Disable Only
                  </button>
                  <button
                    type="button"
                    disabled={deletingUser}
                    onClick={handleDeleteUser}
                    className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-destructive px-3.5 text-[12px] font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
                  >
                    <Trash2 className="size-3.5" />
                    <span>{deletingUser ? "Deleting..." : "Delete Permanently"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
