"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users2,
  Plus,
  Search,
  ShieldCheck,
  Building2,
  Mail,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Key,
  Laptop,
  Ban,
  Shield,
  Globe,
} from "lucide-react";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

interface DbUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  roleProfileId: string | null;
  roleProfileName: string;
  jobTitle: string;
  phoneNumber: string;
  departmentId: string | null;
  department: string;
  entityScopeType: "overall" | "entity";
  entityId: string;
  entityName: string;
  status: string;
  twoFactorEnabled: boolean;
  mustResetPassword: boolean;
  activeSessionsCount: number;
}

const STATUS_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Statuses" },
  { value: "active", label: "Active" },
  { value: "invited", label: "Invitation Pending" },
  { value: "suspended", label: "Suspended" },
];

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "10", label: "10 per page" },
  { value: "20", label: "20 per page" },
  { value: "50", label: "50 per page" },
];

export default function UsersRolesPage() {
  const router = useRouter();
  const [users, setUsers] = React.useState<DbUserRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedDept, setSelectedDept] = React.useState("ALL");
  const [selectedRole, setSelectedRole] = React.useState("ALL");
  const [selectedEntity, setSelectedEntity] = React.useState("ALL");
  const [selectedStatus, setSelectedStatus] = React.useState("ALL");

  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    fetch("/api/v1/users", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (active && json?.success && Array.isArray(json.data)) {
          setUsers(json.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Dynamically derive filter options strictly from real DB records
  const departmentOptions = React.useMemo<SelectOption[]>(() => {
    const names = Array.from(new Set(users.map((u) => u.department).filter(Boolean))).sort();
    return [{ value: "ALL", label: "All Departments" }, ...names.map((n) => ({ value: n, label: n }))];
  }, [users]);

  const roleOptions = React.useMemo<SelectOption[]>(() => {
    const names = Array.from(new Set(users.map((u) => u.roleProfileName).filter(Boolean))).sort();
    return [{ value: "ALL", label: "All Role Profiles" }, ...names.map((n) => ({ value: n, label: n }))];
  }, [users]);

  const entityOptions = React.useMemo<SelectOption[]>(() => {
    const names = Array.from(new Set(users.map((u) => u.entityName).filter(Boolean))).sort();
    return [{ value: "ALL", label: "All Entity Scopes" }, ...names.map((n) => ({ value: n, label: n }))];
  }, [users]);

  const filteredUsers = React.useMemo(() => {
    const q = searchQuery.toLowerCase();
    return users.filter((u) => {
      const matchesSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.jobTitle.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.entityName.toLowerCase().includes(q);
      const matchesDept = selectedDept === "ALL" || u.department === selectedDept;
      const matchesRole = selectedRole === "ALL" || u.roleProfileName === selectedRole;
      const matchesEntity = selectedEntity === "ALL" || u.entityName === selectedEntity;
      const matchesStatus = selectedStatus === "ALL" || u.status === selectedStatus;
      return matchesSearch && matchesDept && matchesRole && matchesEntity && matchesStatus;
    });
  }, [users, searchQuery, selectedDept, selectedRole, selectedEntity, selectedStatus]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedDept, selectedRole, selectedEntity, selectedStatus]);

  const totalItems = filteredUsers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginatedUsers = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  const activeCount = users.filter((u) => u.status === "active").length;
  const twoFactorEnforcedCount = users.filter((u) => u.twoFactorEnabled).length;
  const totalSessionsCount = users.reduce((sum, u) => sum + (u.activeSessionsCount || 0), 0);
  const resetRequiredCount = users.filter((u) => u.mustResetPassword).length;

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-black tracking-tight text-foreground">
              Users, Role Profiles &amp; Entity Access
            </h1>
            <span className="rounded-full bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5 text-xs font-bold tabular-nums">
              {totalItems} Team Members
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 font-medium">
            Provision accounts, enforce entity isolation (Overall Holding vs. Subsidiary), manage Role Profiles, and govern active sessions.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href="/users/roles"
            className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-foreground shadow-2xs hover:bg-muted transition-all"
          >
            <Shield className="size-3.5 text-primary" />
            <span>Manage Role Profiles</span>
          </Link>
          <Link
            href="/users/new"
            className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/90 transition-all active:scale-[0.98]"
          >
            <Plus className="size-4" />
            <span>Provision New Member</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Active Members</span>
            <Users2 className="size-3.5 text-primary" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">{activeCount} Active</div>
          <div className="text-[11px] text-muted-foreground">Active enterprise user seats</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>2FA Hardening</span>
            <ShieldCheck className="size-3.5 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
            {Math.round((twoFactorEnforcedCount / Math.max(1, users.length)) * 100)}% Enrolled
          </div>
          <div className="text-[11px] text-muted-foreground">
            {twoFactorEnforcedCount} of {users.length} using TOTP 2FA
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Live Sessions</span>
            <Laptop className="size-3.5 text-sky-500" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {totalSessionsCount} Active
          </div>
          <div className="text-[11px] text-muted-foreground">Authenticated browser sessions</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Password Reset Due</span>
            <Key className="size-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
            {resetRequiredCount} Pending
          </div>
          <div className="text-[11px] text-muted-foreground">Forced reset on next sign-in</div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 size-3.5 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, job title, department, or entity..."
            className="w-full rounded-xl border border-input bg-background pl-9 pr-4 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary font-medium"
          />
        </div>

        <div className="flex items-center flex-wrap gap-2 text-xs font-semibold">
          <div className="w-44">
            <ModernSelect value={selectedEntity} onChange={setSelectedEntity} options={entityOptions} />
          </div>
          <div className="w-44">
            <ModernSelect value={selectedDept} onChange={setSelectedDept} options={departmentOptions} />
          </div>
          <div className="w-44">
            <ModernSelect value={selectedRole} onChange={setSelectedRole} options={roleOptions} />
          </div>
          <div className="w-36">
            <ModernSelect value={selectedStatus} onChange={setSelectedStatus} options={STATUS_OPTIONS} />
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl border border-border bg-card shadow-2xs overflow-visible">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Member &amp; Designation</th>
                <th className="px-4 py-3">Entity Scope</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Role Profile</th>
                <th className="px-4 py-3">Security &amp; Sessions</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                    Loading team members...
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                    No matching users found.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => router.push(`/users/${u.id}`)}
                    className="hover:bg-muted/30 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-black text-[11px] border border-primary/20">
                          {u.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-foreground truncate">{u.name}</div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            {u.email} • {u.jobTitle}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      {u.entityScopeType === "overall" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 border border-primary/20 text-primary px-2.5 py-0.5 text-[10px] font-bold">
                          <Globe className="size-3" />
                          <span>Overall Holding</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-600 dark:text-sky-400 px-2.5 py-0.5 text-[10px] font-bold">
                          <Building2 className="size-3" />
                          <span className="max-w-[160px] truncate">{u.entityName}</span>
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-muted-foreground font-medium">{u.department}</td>

                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-lg bg-muted border border-border px-2 py-0.5 text-[11px] font-bold text-foreground">
                        {u.roleProfileName}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {u.twoFactorEnabled ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 text-emerald-600 px-1.5 py-0.5 text-[10px] font-bold">
                            <ShieldCheck className="size-3" /> 2FA
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-md bg-muted text-muted-foreground px-1.5 py-0.5 text-[10px] font-medium">
                            No 2FA
                          </span>
                        )}
                        {u.mustResetPassword && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 text-amber-600 px-1.5 py-0.5 text-[10px] font-bold">
                            <Key className="size-3" /> Reset Req
                          </span>
                        )}
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {u.activeSessionsCount} session(s)
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      {u.status === "active" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-600 px-2 py-0.5 text-[10px] font-bold">
                          <CheckCircle2 className="size-3" /> Active
                        </span>
                      ) : u.status === "suspended" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 text-destructive px-2 py-0.5 text-[10px] font-bold">
                          <Ban className="size-3" /> Suspended
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 text-sky-600 px-2 py-0.5 text-[10px] font-bold">
                          <Mail className="size-3" /> Invited
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                        <span>Inspect</span>
                        <ChevronRight className="size-3.5" />
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-border text-xs text-muted-foreground">
          <div>
            Showing {totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{" "}
            {Math.min(currentPage * pageSize, totalItems)} of {totalItems} members
          </div>
          <div className="flex items-center gap-3">
            <div className="w-32">
              <ModernSelect
                value={String(pageSize)}
                onChange={(v) => {
                  setPageSize(Number(v));
                  setCurrentPage(1);
                }}
                options={PAGE_SIZE_OPTIONS}
                size="compact"
              />
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-border p-1.5 hover:bg-muted disabled:opacity-40"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <span className="px-2 font-bold text-foreground">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-border p-1.5 hover:bg-muted disabled:opacity-40"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
