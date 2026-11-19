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
  CheckCircle2,
  AlertCircle,
  Ban,
  Save,
  X,
  Lock,
  Mail,
  Phone,
  ShieldAlert,
} from "lucide-react";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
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

  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4500);
  };

  const loadAll = React.useCallback(async () => {
    setLoading(true);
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
        setDepartments(
          (orgJson.departments || []).map((d: any) => ({ id: d.id, name: d.name }))
        );
        setEntities(
          (orgJson.subsidiaries || []).map((s: any) => ({ id: s.id, name: s.name }))
        );
      }

      if (rpJson?.success && Array.isArray(rpJson.data)) {
        setRoleProfiles(rpJson.data);
      }
    } catch {
      showToast("error", "Failed to load user details.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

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
        showToast("error", json?.error?.message || "Failed to update user.");
      } else {
        showToast("success", "User profile and access settings updated.");
        loadAll();
      }
    } catch {
      showToast("error", "Network error updating user.");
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
        showToast("success", "Account has been disabled and all active sessions revoked.");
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
        showToast("error", json?.error?.message || "Password reset failed.");
        setResettingPwd(false);
        return;
      }
      setResetResult({
        temporaryPassword: json.data.temporaryPassword,
        revokedSessionsCount: json.data.revokedSessionsCount,
      });
      setResettingPwd(false);
      loadAll();
    } catch {
      showToast("error", "Network error resetting password.");
      setResettingPwd(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    const res = await fetch(`/api/v1/users/${userId}/sessions/${sessionId}`, { method: "DELETE" });
    if (res.ok) {
      showToast("success", "Session terminated immediately.");
      loadAll();
    }
  };

  const handleRevokeAllSessions = async () => {
    const res = await fetch(`/api/v1/users/${userId}/sessions`, { method: "DELETE" });
    if (res.ok) {
      showToast("success", "All active sessions for this user were terminated.");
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
        <div className="h-8 w-64 rounded-lg bg-muted" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 h-64 rounded-2xl bg-card border border-border" />
          <div className="lg:col-span-4 h-64 rounded-2xl bg-card border border-border" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full p-10 text-center space-y-3">
        <p className="text-sm font-bold text-foreground">User not found or outside your entity scope.</p>
        <Link href="/users" className="text-xs font-bold text-primary hover:underline">
          ← Back to Users Directory
        </Link>
      </div>
    );
  }

  const isViewingSelf = viewerId === user.id;

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-1">
          <Link
            href="/users"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Users &amp; Access</span>
          </Link>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-black tracking-tight text-foreground">{user.name}</h1>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-bold border",
                user.status === "active"
                  ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-600"
                  : "bg-destructive/10 border-destructive/25 text-destructive"
              )}
            >
              {user.status === "suspended" ? "DISABLED" : user.status.toUpperCase()}
            </span>
            {user.mustResetPassword && (
              <span className="rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-600 px-2.5 py-0.5 text-[10px] font-bold">
                Password Reset Required on Next Login
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
            <span className="inline-flex items-center gap-1">
              <Mail className="size-3" /> {user.email}
            </span>
            {user.phoneNumber && (
              <span className="inline-flex items-center gap-1">
                <Phone className="size-3" /> {user.phoneNumber}
              </span>
            )}
            <span className="inline-flex items-center gap-1 font-semibold text-primary">
              {user.entityScopeType === "overall" ? <Globe className="size-3" /> : <Building2 className="size-3" />}
              {user.entityName}
            </span>
          </div>
        </div>

        {/* Admin Actions */}
        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          {viewerCanResetPwd && (
            <button
              type="button"
              onClick={openResetModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-700 dark:text-amber-400 hover:bg-amber-500/20 transition-colors"
            >
              <KeyRound className="size-3.5" />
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2 text-xs font-bold text-destructive hover:bg-destructive/20 transition-colors"
            >
              <Trash2 className="size-3.5" />
              <span>{user.hasLinkedTransactions ? "Disable User" : "Delete User"}</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={cn(
            "flex items-center gap-2 p-3 rounded-xl border text-xs font-bold",
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          )}
        >
          {feedback.type === "success" ? <CheckCircle2 className="size-4" /> : <AlertCircle className="size-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Full-width 12-col layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 8 cols: Account Profile & Entity Scope */}
        <div className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-foreground">
              Account Profile, Role Profile &amp; Entity Scope
            </h2>
            {viewerIsAdmin && (
              <button
                type="button"
                disabled={savingProfile}
                onClick={handleSaveProfile}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                <Save className="size-3.5" />
                <span>{savingProfile ? "Saving..." : "Save Changes"}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">Full Name</label>
              <input
                type="text"
                disabled={!viewerIsAdmin}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground disabled:opacity-60"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">Job Title</label>
              <input
                type="text"
                disabled={!viewerIsAdmin}
                value={editJobTitle}
                onChange={(e) => setEditJobTitle(e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground disabled:opacity-60"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">Direct Phone</label>
              <input
                type="text"
                disabled={!viewerIsAdmin}
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground disabled:opacity-60"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">Entity Access Scope</label>
              <ModernSelect
                value={editEntityId}
                onChange={setEditEntityId}
                options={entityOptions}
                disabled={!viewerIsAdmin}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">Department</label>
              <ModernSelect
                value={editDeptId}
                onChange={setEditDeptId}
                options={deptOptions}
                disabled={!viewerIsAdmin}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">System Role Profile</label>
              <ModernSelect
                value={editRoleProfileId}
                onChange={setEditRoleProfileId}
                options={rpOptions}
                disabled={!viewerIsAdmin}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">Account Status</label>
              <ModernSelect
                value={editStatus}
                onChange={setEditStatus}
                options={statusOptions}
                disabled={!viewerIsAdmin || isViewingSelf}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-bold text-foreground block">Two-Factor Authentication</label>
              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-3.5 py-2 text-xs">
                <span className="flex items-center gap-2 font-semibold">
                  <ShieldCheck
                    className={cn("size-4", user.twoFactorEnabled ? "text-emerald-500" : "text-muted-foreground")}
                  />
                  {user.twoFactorEnabled ? "Two-Factor Authentication Active" : "Not Enrolled in 2FA"}
                </span>
                {viewerIsAdmin && user.twoFactorEnabled && (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/v1/auth/2fa/disable", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ userId: user.id }),
                      });
                      showToast("success", "2FA has been reset for this user.");
                      loadAll();
                    }}
                    className="text-[11px] font-bold text-destructive hover:underline"
                  >
                    Reset 2FA
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right 4 cols: Active Sessions */}
        <div className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-foreground flex items-center gap-2">
                <Laptop className="size-4 text-primary" />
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
                className="inline-flex items-center gap-1 rounded-lg border border-destructive/30 bg-destructive/10 px-2.5 py-1 text-[11px] font-bold text-destructive hover:bg-destructive/20"
              >
                <Ban className="size-3" />
                <span>Revoke All</span>
              </button>
            )}
          </div>

          {user.sessions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              No active sessions for this account.
            </div>
          ) : (
            <div className="space-y-2.5">
              {user.sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-background p-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-bold text-foreground flex items-center gap-1.5 flex-wrap">
                      <span>{s.deviceLabel || "Web Browser"}</span>
                      {s.isCurrent && (
                        <span className="rounded-full bg-emerald-500/15 text-emerald-600 px-2 py-0.5 text-[10px] font-bold">
                          Current
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      IP: {s.ipAddress}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Signed in: {new Date(s.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(s.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-destructive/30 px-2 py-1 text-[10px] font-bold text-destructive hover:bg-destructive/10 shrink-0"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="size-5 text-amber-500" />
                <h3 className="text-base font-black text-foreground">Reset User Password</h3>
              </div>
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            {resetResult ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  Password reset succeeded! {resetResult.revokedSessionsCount} active session(s) revoked.
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-foreground">
                    New Temporary Password for {user.email}
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded-xl border border-border bg-muted px-3 py-2 font-mono text-sm font-bold text-foreground">
                      {resetResult.temporaryPassword}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(resetResult.temporaryPassword);
                        setCopiedPwd(true);
                        setTimeout(() => setCopiedPwd(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground"
                    >
                      {copiedPwd ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                      <span>{copiedPwd ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Share this temporary password securely with {user.name}. When they next sign in, they will be prompted to set and confirm a new password.
                </p>
                <button
                  type="button"
                  onClick={() => setResetModalOpen(false)}
                  className="w-full rounded-xl bg-primary py-2 text-xs font-bold text-primary-foreground"
                >
                  Done
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  Issue a temporary password for <strong className="text-foreground">{user.name}</strong> ({user.email}).
                </p>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">Temporary Password</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={tempPwd}
                      onChange={(e) => setTempPwd(e.target.value)}
                      className="flex-1 rounded-xl border border-input bg-background px-3 py-2 font-mono text-xs font-bold text-foreground"
                    />
                    <button
                      type="button"
                      onClick={() => setTempPwd(genPassword())}
                      className="rounded-xl border border-border p-2 hover:bg-muted"
                      title="Regenerate"
                    >
                      <RefreshCw className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(tempPwd);
                        setCopiedPwd(true);
                        setTimeout(() => setCopiedPwd(false), 2000);
                      }}
                      className="rounded-xl border border-primary/30 bg-primary/10 px-2.5 py-2 text-xs font-bold text-primary"
                    >
                      {copiedPwd ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forceResetFlag}
                    onChange={(e) => setForceResetFlag(e.target.checked)}
                    className="rounded border-input"
                  />
                  <span>Require user to set a new password on next login</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={revokeSessionsFlag}
                    onChange={(e) => setRevokeSessionsFlag(e.target.checked)}
                    className="rounded border-input"
                  />
                  <span>Sign out user from all active sessions</span>
                </label>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setResetModalOpen(false)}
                    className="rounded-xl border border-border px-4 py-2 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={resettingPwd}
                    onClick={handleConfirmPasswordReset}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-destructive">
                <ShieldAlert className="size-5" />
                <h3 className="text-base font-black">
                  {user.hasLinkedTransactions ? "Disable User Account" : "Delete User Account"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            {deleteError && (
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-bold">
                {deleteError}
              </div>
            )}

            {user.hasLinkedTransactions ? (
              <div className="space-y-3 text-xs text-muted-foreground">
                <p>
                  <strong className="text-foreground">{user.name}</strong> has linked contracts or approval history and cannot be permanently deleted for audit compliance.
                </p>
                <p>
                  You can safely <strong className="text-foreground">Disable</strong> their account instead — this immediately blocks sign-in and revokes all active sessions while preserving contract history.
                </p>
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setDeleteModalOpen(false)}
                    className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deletingUser}
                    onClick={handleDisableAccount}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-destructive px-4 py-2 text-xs font-bold text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
                  >
                    <Ban className="size-3.5" />
                    <span>{deletingUser ? "Disabling..." : "Disable Account"}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-muted-foreground">
                <p>
                  No linked contract transactions were found for <strong className="text-foreground">{user.name}</strong>. You may permanently delete this user or simply disable their access.
                </p>
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setDeleteModalOpen(false)}
                    className="rounded-xl border border-border px-3.5 py-2 text-xs font-bold text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deletingUser}
                    onClick={handleDisableAccount}
                    className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-700 dark:text-amber-400"
                  >
                    Disable Only
                  </button>
                  <button
                    type="button"
                    disabled={deletingUser}
                    onClick={handleDeleteUser}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-destructive px-4 py-2 text-xs font-bold text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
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
