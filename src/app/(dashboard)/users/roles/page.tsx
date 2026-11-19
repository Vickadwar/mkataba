"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Plus,
  ArrowLeft,
  Pencil,
  Trash2,
  Check,
  X,
  Lock,
  Users2,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PermissionDef {
  key: string;
  label: string;
  description: string;
  category: string;
  isAdminPrivilege?: boolean;
}

interface RoleProfileItem {
  id: string;
  name: string;
  code: string;
  description: string;
  isSystem: boolean;
  status: string;
  permissions: string[];
  isAdmin: boolean;
  assignedUsersCount: number;
}

export default function RoleProfilesPage() {
  const [profiles, setProfiles] = React.useState<RoleProfileItem[]>([]);
  const [catalog, setCatalog] = React.useState<PermissionDef[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [isAdminViewer, setIsAdminViewer] = React.useState(false);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [formName, setFormName] = React.useState("");
  const [formDescription, setFormDescription] = React.useState("");
  const [formPermissions, setFormPermissions] = React.useState<string[]>([]);
  const [saving, setSaving] = React.useState(false);

  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  const showFeedback = (type: "success" | "error", text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4500);
  };

  const fetchProfiles = React.useCallback(async () => {
    setLoading(true);
    try {
      const [rpRes, meRes] = await Promise.all([
        fetch("/api/v1/role-profiles", { cache: "no-store" }),
        fetch("/api/v1/auth/me", { cache: "no-store" }),
      ]);
      const rpJson = await rpRes.json();
      const meJson = await meRes.json();

      if (rpJson?.success) {
        setProfiles(rpJson.data || []);
        setCatalog(rpJson.permissionCatalog || []);
      }
      if (meJson?.success && meJson.data?.user) {
        setIsAdminViewer(Boolean(meJson.data.user.isAdmin));
      }
    } catch {
      showFeedback("error", "Failed to load role profiles from database.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  const groupedCatalog = React.useMemo(() => {
    const groups = new Map<string, PermissionDef[]>();
    for (const item of catalog) {
      const list = groups.get(item.category) || [];
      list.push(item);
      groups.set(item.category, list);
    }
    return Array.from(groups.entries());
  }, [catalog]);

  const openCreate = () => {
    setEditingId(null);
    setFormName("");
    setFormDescription("");
    setFormPermissions(["contracts.read", "contracts.create", "contracts.download"]);
    setModalOpen(true);
  };

  const openEdit = (rp: RoleProfileItem) => {
    setEditingId(rp.id);
    setFormName(rp.name);
    setFormDescription(rp.description || "");
    setFormPermissions([...rp.permissions]);
    setModalOpen(true);
  };

  const togglePermission = (key: string) => {
    setFormPermissions((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      showFeedback("error", "Role Profile name is required.");
      return;
    }

    setSaving(true);
    try {
      const url = editingId ? `/api/v1/role-profiles/${editingId}` : "/api/v1/role-profiles";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName.trim(),
          description: formDescription.trim(),
          permissions: formPermissions,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showFeedback("error", json?.error?.message || "Failed to save role profile.");
        setSaving(false);
        return;
      }

      setModalOpen(false);
      setSaving(false);
      showFeedback(
        "success",
        editingId ? `Updated Role Profile "${formName.trim()}".` : `Created Role Profile "${formName.trim()}".`
      );
      fetchProfiles();
    } catch {
      showFeedback("error", "Network error saving role profile.");
      setSaving(false);
    }
  };

  const handleDelete = async (rp: RoleProfileItem) => {
    if (!window.confirm(`Delete Role Profile "${rp.name}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/v1/role-profiles/${rp.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showFeedback("error", json?.error?.message || "Cannot delete this role profile.");
        return;
      }
      showFeedback("success", `Deleted Role Profile "${rp.name}".`);
      fetchProfiles();
    } catch {
      showFeedback("error", "Network error deleting role profile.");
    }
  };

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/users"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Users &amp; Access</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight text-foreground">
              System Role Profiles (RBAC)
            </h1>
            <span className="rounded-full bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5 text-xs font-bold tabular-nums">
              {profiles.length} Profiles
            </span>
          </div>
          <p className="text-xs text-muted-foreground font-medium">
            Create and manage system Role Profiles. Only Role Profiles configured here appear when provisioning users.
          </p>
        </div>

        {isAdminViewer && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/90 self-start sm:self-auto"
          >
            <Plus className="size-4" />
            <span>Create Role Profile</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={cn(
            "flex items-center gap-2 p-3 rounded-xl border text-xs font-bold",
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="size-4 shrink-0" />
          ) : (
            <AlertCircle className="size-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center text-xs text-muted-foreground">
          Loading Role Profiles...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {profiles.map((rp) => (
            <div
              key={rp.id}
              className="rounded-2xl border border-border bg-card p-5 shadow-2xs flex flex-col justify-between gap-4 hover:border-primary/40 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-black text-foreground">{rp.name}</h2>
                      {rp.isAdmin && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 px-2 py-0.5 text-[10px] font-bold">
                          <ShieldAlert className="size-2.5" />
                          Admin Rights
                        </span>
                      )}
                      {rp.isSystem && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-muted border border-border text-muted-foreground px-2 py-0.5 text-[10px] font-bold">
                          <Lock className="size-2.5" />
                          System
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {rp.description || "Custom enterprise permission profile."}
                    </p>
                  </div>
                </div>

                {/* Permission chips */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {rp.permissions.includes("*") ? (
                    <span className="rounded-lg bg-primary/10 border border-primary/20 text-primary px-2 py-0.5 text-[10px] font-bold">
                      Unrestricted Super Admin (*)
                    </span>
                  ) : rp.permissions.length === 0 ? (
                    <span className="text-[11px] text-muted-foreground italic">No permissions assigned</span>
                  ) : (
                    rp.permissions.slice(0, 6).map((p) => (
                      <span
                        key={p}
                        className="rounded-lg bg-muted/70 border border-border px-2 py-0.5 text-[10px] font-mono text-foreground"
                      >
                        {p}
                      </span>
                    ))
                  )}
                  {!rp.permissions.includes("*") && rp.permissions.length > 6 && (
                    <span className="rounded-lg bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                      +{rp.permissions.length - 6} more
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                  <Users2 className="size-3.5 text-primary" />
                  <span>{rp.assignedUsersCount} assigned user(s)</span>
                </div>

                {isAdminViewer && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(rp)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[11px] font-bold text-foreground hover:bg-muted"
                    >
                      <Pencil className="size-3" />
                      <span>Edit</span>
                    </button>
                    {!rp.isSystem && (
                      <button
                        type="button"
                        onClick={() => handleDelete(rp)}
                        className="inline-flex items-center gap-1 rounded-lg border border-destructive/30 px-2 py-1 text-[11px] font-bold text-destructive hover:bg-destructive/10"
                        title="Delete Role Profile"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Role Profile Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-primary" />
                <h2 className="text-base font-black text-foreground">
                  {editingId ? "Edit Role Profile" : "Create New Role Profile"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-foreground block">
                    Role Profile Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Kenya Regional Legal Officer"
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-foreground block">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Briefly describe what users with this role profile can perform..."
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                    Capability &amp; Permission Matrix ({formPermissions.length} Selected)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setFormPermissions([])}
                    className="text-[11px] font-bold text-muted-foreground hover:text-foreground"
                  >
                    Clear All
                  </button>
                </div>

                {groupedCatalog.map(([category, perms]) => (
                  <div key={category} className="rounded-xl border border-border bg-muted/20 p-4 space-y-2.5">
                    <div className="text-xs font-black text-foreground">{category}</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {perms.map((perm) => {
                        const checked = formPermissions.includes(perm.key);
                        return (
                          <button
                            key={perm.key}
                            type="button"
                            onClick={() => togglePermission(perm.key)}
                            className={cn(
                              "flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all",
                              checked
                                ? "border-primary bg-primary/10"
                                : "border-border bg-background hover:bg-muted/50"
                            )}
                          >
                            <span
                              className={cn(
                                "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border",
                                checked
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-input bg-background"
                              )}
                            >
                              {checked && <Check className="size-3" />}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-foreground flex items-center gap-1.5 flex-wrap">
                                <span>{perm.label}</span>
                                {perm.isAdminPrivilege && (
                                  <span className="rounded bg-amber-500/15 px-1.5 py-0.2 text-[9px] font-bold text-amber-600">
                                    Admin
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                                {perm.description}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-primary px-5 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Create Role Profile"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
