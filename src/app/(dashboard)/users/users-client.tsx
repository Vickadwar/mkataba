"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  ChevronRight,
  ChevronLeft,
  Shield,
  Globe,
  Building2,
} from "lucide-react";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import {
  PageHeader,
  MetricStrip,
  StatusPill,
} from "@/components/ui/compact-primitives";
import { userUrl } from "@/lib/clean-urls";

export interface DbUserRow {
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
  { value: "invited", label: "Invited" },
  { value: "suspended", label: "Disabled" },
];

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "10", label: "10 / page" },
  { value: "20", label: "20 / page" },
  { value: "50", label: "50 / page" },
];

export function UsersClient({ initialUsers }: { initialUsers: DbUserRow[] }) {
  const router = useRouter();
  const [users] = React.useState<DbUserRow[]>(initialUsers);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedEntity, setSelectedEntity] = React.useState("ALL");
  const [selectedRole, setSelectedRole] = React.useState("ALL");
  const [selectedStatus, setSelectedStatus] = React.useState("ALL");
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const entityOptions = React.useMemo<SelectOption[]>(() => {
    const names = Array.from(new Set(users.map((u) => u.entityName).filter(Boolean))).sort();
    return [{ value: "ALL", label: "All Entities" }, ...names.map((n) => ({ value: n, label: n }))];
  }, [users]);

  const roleOptions = React.useMemo<SelectOption[]>(() => {
    const names = Array.from(new Set(users.map((u) => u.roleProfileName).filter(Boolean))).sort();
    return [{ value: "ALL", label: "All Role Profiles" }, ...names.map((n) => ({ value: n, label: n }))];
  }, [users]);

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const matchesSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.jobTitle.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.entityName.toLowerCase().includes(q);
      const matchesEntity = selectedEntity === "ALL" || u.entityName === selectedEntity;
      const matchesRole = selectedRole === "ALL" || u.roleProfileName === selectedRole;
      const matchesStatus = selectedStatus === "ALL" || u.status === selectedStatus;
      return matchesSearch && matchesEntity && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, selectedEntity, selectedRole, selectedStatus]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedEntity, selectedRole, selectedStatus]);

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginated = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const activeCount = users.filter((u) => u.status === "active").length;
  const twoFaCount = users.filter((u) => u.twoFactorEnabled).length;
  const sessionsCount = users.reduce((s, u) => s + (u.activeSessionsCount || 0), 0);
  const resetDueCount = users.filter((u) => u.mustResetPassword).length;

  return (
    <div className="w-full space-y-4 pb-8">
      <PageHeader
        title="Users & Access"
        count={`${users.length} members`}
        subtitle="Manage team members, Role Profiles, entity scoping, two-factor protection, and active sessions."
        actions={
          <>
            <Link
              href="/users/roles"
              className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted/60"
            >
              <Shield className="size-3.5 text-primary" />
              <span>Role Profiles</span>
            </Link>
            <Link
              href="/users/new"
              className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 shadow-2xs"
            >
              <Plus className="size-3.5" />
              <span>Provision Member</span>
            </Link>
          </>
        }
      />

      <MetricStrip
        items={[
          { label: "Active Members", value: activeCount, subtext: `${users.length} total accounts` },
          {
            label: "2FA Enrolled",
            value: `${Math.round((twoFaCount / Math.max(1, users.length)) * 100)}%`,
            subtext: `${twoFaCount} of ${users.length} protected`,
            tone: "success",
          },
          { label: "Active Sessions", value: sessionsCount, subtext: "Live signed-in devices", tone: "primary" },
          {
            label: "Password Reset Due",
            value: resetDueCount,
            subtext: "Enforced on next sign-in",
            tone: resetDueCount > 0 ? "warning" : "default",
          },
        ]}
      />

      <div className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)] overflow-visible">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 px-3.5 py-2.5 border-b border-border">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, department, entity..."
              className="w-full h-8 rounded-lg border border-border bg-background/60 pl-8 pr-3 text-[12px] outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="w-36">
              <ModernSelect value={selectedEntity} onChange={setSelectedEntity} options={entityOptions} size="sm" />
            </div>
            <div className="w-36">
              <ModernSelect value={selectedRole} onChange={setSelectedRole} options={roleOptions} size="sm" />
            </div>
            <div className="w-32">
              <ModernSelect value={selectedStatus} onChange={setSelectedStatus} options={STATUS_OPTIONS} size="sm" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-[11px] font-medium text-muted-foreground">
                <th className="px-4 py-2.5">Member</th>
                <th className="px-3 py-2.5">Entity Scope</th>
                <th className="px-3 py-2.5">Department</th>
                <th className="px-3 py-2.5">Role Profile</th>
                <th className="px-3 py-2.5">Security</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/80">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[12px] text-muted-foreground">
                    No matching users found.
                  </td>
                </tr>
              ) : (
                paginated.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => router.push(userUrl(u))}
                    className="hover:bg-muted/30 cursor-pointer transition-colors group"
                  >
                    <td className="px-4 py-2.5 max-w-[240px]">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-[11px]">
                          {u.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-medium text-foreground truncate group-hover:text-primary">
                            {u.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">{u.email}</div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-2.5">
                      {u.entityScopeType === "overall" ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 text-indigo-700 px-2 py-0.5 text-[11px] font-medium">
                          <Globe className="size-3" />
                          <span>Overall Holding</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 text-sky-700 px-2 py-0.5 text-[11px] font-medium max-w-[160px] truncate">
                          <Building2 className="size-3 shrink-0" />
                          <span className="truncate">{u.entityName}</span>
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-2.5 text-[12px] text-muted-foreground">{u.department}</td>

                    <td className="px-3 py-2.5">
                      <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                        {u.roleProfileName}
                      </span>
                    </td>

                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {u.twoFactorEnabled && <StatusPill label="2FA" tone="success" dot={false} />}
                        {u.mustResetPassword && <StatusPill label="Reset Req" tone="warning" dot={false} />}
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {u.activeSessionsCount} sess.
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-2.5">
                      <StatusPill
                        label={u.status === "suspended" ? "Disabled" : u.status === "active" ? "Active" : "Invited"}
                        tone={u.status === "suspended" ? "danger" : u.status === "active" ? "success" : "info"}
                      />
                    </td>

                    <td className="px-3 py-2.5 text-right">
                      <ChevronRight className="size-3.5 text-muted-foreground group-hover:text-primary inline" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 border-t border-border text-[11.5px] text-muted-foreground">
          <div>
            Showing {totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
            {Math.min(currentPage * pageSize, totalItems)} of {totalItems} members
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-28">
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
                className="rounded-md border border-border p-1 hover:bg-muted disabled:opacity-40"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <span className="px-2 font-medium text-foreground tabular-nums">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-md border border-border p-1 hover:bg-muted disabled:opacity-40"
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
