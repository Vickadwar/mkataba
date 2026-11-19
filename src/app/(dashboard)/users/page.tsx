"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users2,
  Plus,
  Search,
  Filter,
  ShieldCheck,
  UserCheck,
  Building,
  Mail,
  Lock,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  MoreVertical,
  Check,
  Key,
  BadgeCheck,
  Phone,
  ArrowUpRight,
  Sparkles,
  Laptop,
  Ban,
} from "lucide-react";
import { MOCK_USERS, User } from "@/lib/mock-data";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

const DEPARTMENT_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Departments" },
  { value: "Legal & General Counsel", label: "Legal & Counsel" },
  { value: "Procurement & Sourcing", label: "Procurement & Sourcing" },
  { value: "Finance & Operations", label: "Finance & Operations" },
  { value: "Human Resources", label: "Human Resources" },
  { value: "Engineering & IT", label: "Engineering & IT" },
  { value: "Commercial Sales", label: "Commercial Sales" },
];

const ROLE_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All System Roles" },
  { value: "legal_counsel", label: "Senior Legal Counsel" },
  { value: "procurement", label: "Procurement Specialist" },
  { value: "cfo", label: "Chief Financial Officer" },
  { value: "hr_director", label: "VP of Human Resources" },
  { value: "contract_manager", label: "Contract Manager" },
  { value: "auditor", label: "Security Auditor" },
];

const STATUS_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Account Statuses" },
  { value: "active", label: "Active" },
  { value: "invited", label: "Invitation Pending" },
  { value: "suspended", label: "Suspended" },
];

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "5", label: "5 per page" },
  { value: "10", label: "10 per page" },
  { value: "20", label: "20 per page" },
];

export default function UsersRolesPage() {
  const router = useRouter();
  const [users, setUsers] = React.useState<User[]>([]);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedDept, setSelectedDept] = React.useState("ALL");
  const [selectedRole, setSelectedRole] = React.useState("ALL");
  const [selectedStatus, setSelectedStatus] = React.useState("ALL");

  // Pagination state
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  React.useEffect(() => {
    fetch("/api/poc/users")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          setUsers(json.data);
        }
      })
      .catch(() => {});
  }, []);

  const filteredUsers = React.useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.jobTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.department.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDept = selectedDept === "ALL" || u.department === selectedDept;
      const matchesRole = selectedRole === "ALL" || u.role === selectedRole;
      const matchesStatus = selectedStatus === "ALL" || u.status === selectedStatus;
      return matchesSearch && matchesDept && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, selectedDept, selectedRole, selectedStatus]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedDept, selectedRole, selectedStatus]);

  const totalItems = filteredUsers.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedUsers = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  // Executive KPI stats
  const activeCount = users.filter((u) => u.status === "active").length;
  const twoFactorEnforcedCount = users.filter((u) => u.twoFactorEnabled).length;
  const invitedCount = users.filter((u) => u.status === "invited").length;
  const resetRequiredCount = users.filter((u) => u.mustResetPassword).length;

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* =========================================================================
          PAGE HEADER
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight text-foreground">
              Users, Roles & Departmental RBAC
            </h1>
            <span className="rounded-full bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5 text-xs font-bold tabular-nums">
              {totalItems} Team Members
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 font-medium">
            Manage enterprise role-based access control (RBAC), departmental scoping, Two-Factor Authentication, and active session governance.
          </p>
        </div>

        {/* Dedicated Create User Action */}
        <Link
          href="/users/new"
          className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/90 transition-all active:scale-[0.98] self-start sm:self-auto"
        >
          <Plus className="size-4" />
          <span>Provision New Member</span>
        </Link>
      </div>

      {/* =========================================================================
          EXECUTIVE KPI SUMMARY CARDS
         ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Active Members</span>
            <Users2 className="size-3.5 text-primary" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {activeCount} Active
          </div>
          <div className="text-[11px] text-muted-foreground">Certified enterprise seats</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>2FA Hardening</span>
            <ShieldCheck className="size-3.5 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
            {Math.round((twoFactorEnforcedCount / (users.length || 1)) * 100)}% Enforced
          </div>
          <div className="text-[11px] text-muted-foreground">{twoFactorEnforcedCount} of {users.length} enrolled in TOTP</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Pending Invitations</span>
            <Mail className="size-3.5 text-sky-500" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {invitedCount} Invited
          </div>
          <div className="text-[11px] text-muted-foreground">Awaiting email token verification</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Password Reset Due</span>
            <Key className="size-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
            {resetRequiredCount} Required
          </div>
          <div className="text-[11px] text-muted-foreground">Enforced on next account login</div>
        </div>
      </div>

      {/* =========================================================================
          FILTER & SEARCH TOOLBAR (USING MODERN SELECT)
         ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-2xs">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 size-3.5 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, job title, or department..."
            className="w-full rounded-xl border border-input bg-background pl-9 pr-4 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary font-medium shadow-2xs"
          />
        </div>

        {/* Modern Select Dropdown Filters */}
        <div className="flex items-center flex-wrap gap-2 text-xs font-semibold">
          <div className="w-44">
            <ModernSelect
              value={selectedDept}
              onChange={setSelectedDept}
              options={DEPARTMENT_OPTIONS}
              placeholder="Department"
            />
          </div>

          <div className="w-44">
            <ModernSelect
              value={selectedRole}
              onChange={setSelectedRole}
              options={ROLE_OPTIONS}
              placeholder="System Role"
            />
          </div>

          <div className="w-40">
            <ModernSelect
              value={selectedStatus}
              onChange={setSelectedStatus}
              options={STATUS_OPTIONS}
              placeholder="Status"
            />
          </div>
        </div>
      </div>

      {/* =========================================================================
          USERS DIRECTORY TABLE WITH PAGINATION
         ========================================================================= */}
      <div className="rounded-2xl border border-border bg-card shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3">Member & Email</th>
                <th className="px-4 py-3">Department & Job Title</th>
                <th className="px-4 py-3">Role Profile</th>
                <th className="px-4 py-3">2FA Security</th>
                <th className="px-4 py-3">Password Rule</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-medium">
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    <Users2 className="size-8 mx-auto mb-2 text-muted-foreground/60" />
                    <div className="font-bold text-foreground">No members found</div>
                    <div className="text-xs">Try adjusting your search criteria or filters.</div>
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => router.push(`/users/${u.id}`)}
                    className="hover:bg-muted/40 cursor-pointer transition-colors group"
                  >
                    {/* Name & Email with Avatar */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="size-8 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold text-xs shrink-0">
                          {u.name
                            .split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("")}
                        </div>
                        <div>
                          <div className="font-bold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                            <span>{u.name}</span>
                            <ArrowUpRight className="size-3 opacity-0 group-hover:opacity-100 transition-opacity text-primary" />
                          </div>
                          <div className="text-[11px] text-muted-foreground">{u.email}</div>
                        </div>
                      </div>
                    </td>

                    {/* Department & Title */}
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-foreground">{u.department}</div>
                      <div className="text-[11px] text-muted-foreground truncate max-w-[200px]">
                        {u.jobTitle}
                      </div>
                    </td>

                    {/* Role Profile */}
                    <td className="px-4 py-3.5">
                      <span className="rounded-lg bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 text-[11px] font-bold">
                        {u.roleProfile}
                      </span>
                    </td>

                    {/* 2FA Status */}
                    <td className="px-4 py-3.5">
                      {u.twoFactorEnabled ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="size-3.5" />
                          <span>Enforced (TOTP)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                          <AlertTriangle className="size-3" />
                          <span>Not Enrolled</span>
                        </span>
                      )}
                    </td>

                    {/* Password Policy */}
                    <td className="px-4 py-3.5">
                      {u.mustResetPassword ? (
                        <span className="rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 px-2 py-0.5 text-[10px] font-bold">
                          Reset on Login
                        </span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">Standard Active</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize",
                          u.status === "active" &&
                            "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30",
                          u.status === "invited" &&
                            "bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30",
                          u.status === "suspended" &&
                            "bg-destructive/15 text-destructive border border-destructive/30"
                        )}
                      >
                        {u.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/users/${u.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-bold text-foreground hover:bg-muted hover:text-primary transition-colors"
                      >
                        <span>Manage</span>
                        <ChevronRight className="size-3" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* =========================================================================
            PAGINATION CONTROLS
           ========================================================================= */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border bg-muted/20 text-xs">
          <div className="flex items-center gap-3 text-muted-foreground font-medium">
            <span>
              Showing <strong className="text-foreground">{Math.min(totalItems, (currentPage - 1) * pageSize + 1)}</strong> to{" "}
              <strong className="text-foreground">{Math.min(totalItems, currentPage * pageSize)}</strong> of{" "}
              <strong className="text-foreground">{totalItems}</strong> team members
            </span>

            <div className="flex items-center gap-1.5 pl-2 border-l border-border">
              <span className="shrink-0">Per page:</span>
              <div className="w-28">
                <ModernSelect
                  value={String(pageSize)}
                  onChange={(val) => {
                    setPageSize(Number(val));
                    setCurrentPage(1);
                  }}
                  options={PAGE_SIZE_OPTIONS}
                  size="compact"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-bold text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft className="size-3.5" />
              <span>Previous</span>
            </button>

            {Array.from({ length: totalPages }).map((_, i) => {
              const pageNum = i + 1;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={cn(
                    "size-7 rounded-lg text-xs font-bold transition-all",
                    currentPage === pageNum
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "border border-border bg-background hover:bg-muted text-foreground"
                  )}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-bold text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <span>Next</span>
              <ChevronRightIcon className="size-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
