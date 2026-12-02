"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Globe,
  Users2,
  FileText,
  ShieldCheck,
  MapPin,
  Mail,
  DollarSign,
  Layers,
  Sparkles,
  GitFork,
  CheckCircle2,
  Plus,
  Trash2,
  ExternalLink,
  Search,
  Check,
  X,
  UserPlus,
  Coins,
  History,
  Lock,
  ChevronRight,
  Briefcase,
  AlertTriangle,
} from "lucide-react";
import {
  MOCK_SUBSIDIARIES,
  Subsidiary,
  MOCK_DEPARTMENTS,
  Department,
  MOCK_USERS,
  User,
  MOCK_AGREEMENTS,
  Agreement,
} from "@/lib/mock-data";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";
import { contractUrl, departmentUrl, userUrl } from "@/lib/clean-urls";

export default function SubsidiaryDetailPage() {
  const params = useParams();
  const router = useRouter();
  const subId = params?.id as string;

  // Resolve subsidiary
  const initialSub = React.useMemo(() => {
    const found = MOCK_SUBSIDIARIES.find(
      (s) => s.id === subId || s.shortCode.toLowerCase() === subId?.toLowerCase()
    );
    return (
      found ||
      MOCK_SUBSIDIARIES.find((s) => s.id === "sub-rw") ||
      MOCK_SUBSIDIARIES[0]
    );
  }, [subId]);

  const [subsidiary, setSubsidiary] = React.useState<Subsidiary>(initialSub);
  const [activeTab, setActiveTab] = React.useState<"users" | "departments" | "contracts" | "statutory">("users");

  // Users assigned state
  const [userSearch, setUserSearch] = React.useState("");
  const [showAddUserModal, setShowAddUserModal] = React.useState(false);
  const [selectedUserToAssign, setSelectedUserToAssign] = React.useState("usr-05");
  const [assignedUsers, setAssignedUsers] = React.useState<User[]>(() => {
    // Return users matching subsidiary or a rich set
    return MOCK_USERS.slice(0, 6);
  });

  // Departments under this subsidiary
  const subDepartments = React.useMemo(() => {
    return MOCK_DEPARTMENTS.filter(
      (d) =>
        d.subsidiaryId === subsidiary.id ||
        d.subsidiaryName.toLowerCase().includes(subsidiary.country.toLowerCase()) ||
        d.subsidiaryName.toLowerCase().includes(subsidiary.shortCode.toLowerCase())
    );
  }, [subsidiary]);

  // Fallback if none found
  const displayDepts = subDepartments.length > 0 ? subDepartments : MOCK_DEPARTMENTS.slice(0, 3);

  // Contracts under this subsidiary
  const subContracts = React.useMemo(() => {
    return MOCK_AGREEMENTS.filter(
      (agr) => agr.currency === subsidiary.currency || agr.tags.includes(subsidiary.country)
    );
  }, [subsidiary]);

  const displayContracts = subContracts.length > 0 ? subContracts : MOCK_AGREEMENTS.slice(0, 3);

  const handleAssignUser = (e: React.FormEvent) => {
    e.preventDefault();
    const user = MOCK_USERS.find((u) => u.id === selectedUserToAssign);
    if (user && !assignedUsers.some((u) => u.id === user.id)) {
      setAssignedUsers([...assignedUsers, user]);
      setSubsidiary((prev) => ({
        ...prev,
        headcount: (prev.headcount || 0) + 1,
      }));
    }
    setShowAddUserModal(false);
  };

  const handleRemoveUserFromSub = (userId: string) => {
    setAssignedUsers(assignedUsers.filter((u) => u.id !== userId));
  };

  const filteredUsers = React.useMemo(() => {
    if (!userSearch) return assignedUsers;
    const q = userSearch.toLowerCase();
    return assignedUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.jobTitle.toLowerCase().includes(q)
    );
  }, [assignedUsers, userSearch]);

  const userSelectOptions: SelectOption[] = React.useMemo(() => {
    return MOCK_USERS.map((u) => ({
      value: u.id,
      label: u.name,
      description: `${u.jobTitle} • ${u.email}`,
    }));
  }, []);

  return (
    <div className="w-full space-y-5 pb-16 animate-in fade-in duration-300">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
        <Link href="/departments" className="hover:text-foreground transition-colors flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-primary" />
          <span>Departments & Org Units</span>
        </Link>
        <span>/</span>
        <Link href="/departments?tab=subsidiaries" className="hover:text-foreground transition-colors">
          <span>Operating Subsidiaries</span>
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold">{subsidiary.name}</span>
      </nav>

      {/* Top Dossier Header Card */}
      <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-border/60">
          <div className="flex items-start gap-4">
            <Link
              href="/departments?tab=subsidiaries"
              className="mt-1 p-2 rounded-lg border border-border/80 hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors"
              title="Return to Directory"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold text-xl flex-shrink-0">
              {subsidiary.shortCode}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">{subsidiary.name}</h1>
                <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 font-bold">
                  {subsidiary.currency}
                </span>

                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                  Active Legal Entity
                </span>

                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border/60">
                  <Globe className="w-3 h-3 text-primary" />
                  {subsidiary.country}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
                <span className="flex items-center gap-1.5 font-mono">
                  <span>Reg:</span>
                  <strong className="text-foreground">{subsidiary.registrationNumber}</strong>
                </span>
                <span className="flex items-center gap-1.5 font-mono">
                  <span>TIN/PIN:</span>
                  <strong className="text-foreground">{subsidiary.taxPin}</strong>
                </span>
                {subsidiary.address && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-primary" />
                    <span>{subsidiary.address}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 self-end md:self-auto flex-shrink-0">
            <Link
              href={`/departments/new?subsidiaryId=${subsidiary.id}`}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-border/80 text-xs font-semibold hover:bg-muted/80 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-primary" />
              <span>Add Department</span>
            </Link>

            <button
              onClick={() => setShowAddUserModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-sm"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add User to Subsidiary</span>
            </button>
          </div>
        </div>

        {/* 4 Stat Highlights */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Users2 className="w-3.5 h-3.5 text-primary" />
              Assigned Personnel
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground">{assignedUsers.length}</span>
              <span className="text-xs text-muted-foreground">allocated staff</span>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-primary" />
              Operating Departments
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground">{displayDepts.length}</span>
              <span className="text-xs text-muted-foreground">active business units</span>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-primary" />
              Executed Contracts
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground">{displayContracts.length}</span>
              <span className="text-xs text-muted-foreground">in {subsidiary.currency}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-primary" />
              Statutory Tender
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-primary font-mono">{subsidiary.currency}</span>
              <span className="text-xs text-muted-foreground">{subsidiary.country}</span>
            </div>
          </div>
        </div>

        {/* Managing Director Spotlight Card */}
        <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold flex items-center justify-center text-sm">
              {subsidiary.managingDirector?.substring(0, 2).toUpperCase() || "MD"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Managing Director & Legal Signatory
                </span>
                <span className="text-xs text-muted-foreground">•</span>
                <span className="text-xs text-muted-foreground">{subsidiary.country} Operations</span>
              </div>
              <h3 className="text-sm font-bold text-foreground">{subsidiary.managingDirector || "Executive Committee"}</h3>
            </div>
          </div>

          {subsidiary.managingDirectorId && (
            <Link
              href={userUrl(subsidiary.managingDirectorId || "")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80 transition-colors self-start sm:self-auto"
            >
              <span>View User Profile</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Interactive Tabs Header */}
      <div className="border-b border-border/80">
        <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-px">
          <button
            onClick={() => setActiveTab("users")}
            className={cn(
              "px-4 py-2.5 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "users"
                ? "border-primary text-primary bg-primary/5 rounded-t-lg"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Users2 className="w-3.5 h-3.5" />
            <span>Assigned Personnel ({assignedUsers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("departments")}
            className={cn(
              "px-4 py-2.5 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "departments"
                ? "border-primary text-primary bg-primary/5 rounded-t-lg"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Operating Departments ({displayDepts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("contracts")}
            className={cn(
              "px-4 py-2.5 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "contracts"
                ? "border-primary text-primary bg-primary/5 rounded-t-lg"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Executed Contracts ({displayContracts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("statutory")}
            className={cn(
              "px-4 py-2.5 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "statutory"
                ? "border-primary text-primary bg-primary/5 rounded-t-lg"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Corporate Identity & Statutory</span>
          </button>
        </div>
      </div>

      {/* TAB 1: ASSIGNED PERSONNEL & USERS */}
      {activeTab === "users" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-border/80 bg-card">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Users2 className="w-4 h-4 text-primary" />
                Subsidiary Personnel & User Allocations
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Staff members authorized to author, sign, and manage contracts under {subsidiary.name}.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Filter users..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary w-48 sm:w-64"
                />
              </div>

              <button
                onClick={() => setShowAddUserModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-sm"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Assign User</span>
              </button>
            </div>
          </div>

          {/* Users Table */}
          <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border/80 bg-muted/40 font-semibold text-muted-foreground">
                    <th className="py-3 px-4">Member Name</th>
                    <th className="py-3 px-4">Job Title & Profile</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">2FA Security</th>
                    <th className="py-3 px-4">Active Contracts</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4">
                        <Link href={userUrl(user)} className="flex items-center gap-3 group">
                          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs group-hover:scale-105 transition-transform">
                            {user.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-foreground group-hover:text-primary transition-colors">
                              {user.name}
                            </div>
                            <span className="text-[11px] text-muted-foreground">{user.email}</span>
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-foreground font-medium">{user.jobTitle}</div>
                        <span className="text-[10px] text-muted-foreground">{user.roleProfile}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-medium text-foreground">{user.department}</span>
                      </td>
                      <td className="py-3 px-4">
                        {user.twoFactorEnabled ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                            <ShieldCheck className="w-3 h-3 text-emerald-500" />
                            2FA Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                            <AlertTriangle className="w-3 h-3 text-amber-500" />
                            Password Only
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-foreground">{user.assignedContractsCount}</span>
                        <span className="text-muted-foreground text-[10px] ml-1">contracts</span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={userUrl(user)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border/80 hover:bg-muted font-medium text-foreground text-[11px]"
                          >
                            <span>Profile</span>
                            <ExternalLink className="w-3 h-3 text-muted-foreground" />
                          </Link>
                          <button
                            onClick={() => handleRemoveUserFromSub(user.id)}
                            className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            title="Unassign from subsidiary"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: OPERATING DEPARTMENTS */}
      {activeTab === "departments" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-border/80 bg-card">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary" />
                Operating Departments under {subsidiary.name}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Business units executing operations in {subsidiary.country} with their own sub-teams and clearance vaults.
              </p>
            </div>

            <Link
              href={`/departments/new?subsidiaryId=${subsidiary.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Department</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayDepts.map((d) => (
              <div
                key={d.id}
                className="rounded-xl border border-border/80 bg-card p-5 shadow-sm space-y-4 hover:border-primary/40 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                      {d.code.substring(0, 3)}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-foreground">{d.name}</h4>
                      <span className="font-mono text-[10px] text-muted-foreground font-semibold">{d.code}</span>
                    </div>
                  </div>

                  <span
                    className={cn(
                      "text-[10px] font-semibold px-2 py-0.5 rounded-full border",
                      d.isRestricted
                        ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30"
                        : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                    )}
                  >
                    {d.isRestricted ? "Vault" : "Standard"}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground line-clamp-2">{d.description}</p>

                <div className="space-y-1.5 pt-2 border-t border-border/60 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Department Head:</span>
                    <span className="font-semibold text-foreground">{d.headName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Headcount:</span>
                    <span className="font-semibold text-foreground">{d.userCount} members</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Active Contracts:</span>
                    <span className="font-semibold text-foreground">{d.contractsCount} contracts</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end">
                  <Link
                    href={departmentUrl(d)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <span>Manage Department</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CONTRACTS */}
      {activeTab === "contracts" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-border/80 bg-card">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                Contracts Executed by {subsidiary.name}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Binding agreements where this internal operating subsidiary is the legal signing party.
              </p>
            </div>

            <Link
              href="/contracts/new"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Contract</span>
            </Link>
          </div>

          <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border/80 bg-muted/40 font-semibold text-muted-foreground">
                    <th className="py-3 px-4">Contract Number & Title</th>
                    <th className="py-3 px-4">Counterparty</th>
                    <th className="py-3 px-4">Contract Value</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {displayContracts.map((agr) => (
                    <tr key={agr.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4">
                        <Link href={contractUrl(agr)} className="group block space-y-0.5">
                          <div className="font-mono text-[10px] text-muted-foreground font-semibold">
                            {agr.contractNumber}
                          </div>
                          <div className="font-semibold text-foreground group-hover:text-primary transition-colors truncate max-w-xs">
                            {agr.title}
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-medium text-foreground">{agr.counterpartyName}</span>
                        <div className="text-[10px] text-muted-foreground">{agr.contractType}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-foreground">
                          {subsidiary.currency} {(agr.value / 1000000).toFixed(1)}M
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 capitalize">
                          {agr.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={contractUrl(agr)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border/80 hover:bg-muted font-medium text-foreground text-[11px] transition-colors"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3 h-3 text-muted-foreground" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STATUTORY & CORPORATE IDENTITY */}
      {activeTab === "statutory" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-6">
            <div>
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Globe className="w-4 h-4 text-primary" />
                Statutory Regulatory Registration & Treasury
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Official corporate registry records, tax jurisdiction, and banking tender parameters.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-border/60 bg-muted/20 space-y-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Registrar Company Number
                </span>
                <span className="font-mono text-sm font-bold text-foreground">{subsidiary.registrationNumber}</span>
                <p className="text-xs text-muted-foreground">Certified in {subsidiary.country}</p>
              </div>

              <div className="p-4 rounded-xl border border-border/60 bg-muted/20 space-y-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Statutory Tax PIN / VAT / TIN
                </span>
                <span className="font-mono text-sm font-bold text-foreground">{subsidiary.taxPin}</span>
                <p className="text-xs text-muted-foreground">National Revenue Authority Certified</p>
              </div>

              <div className="p-4 rounded-xl border border-border/60 bg-muted/20 space-y-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Reporting Base Tender
                </span>
                <span className="font-mono text-sm font-bold text-primary">{subsidiary.currency}</span>
                <p className="text-xs text-muted-foreground">All contracts signed by this entity settle in this base currency.</p>
              </div>

              <div className="p-4 rounded-xl border border-border/60 bg-muted/20 space-y-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Registered Headquarters
                </span>
                <span className="text-sm font-semibold text-foreground">{subsidiary.address || "Main City Campus"}</span>
                <p className="text-xs text-muted-foreground">{subsidiary.country}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Assign User to Subsidiary */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-primary" />
                <h3 className="text-base font-bold text-foreground">Assign Staff to {subsidiary.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddUserModal(false)}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAssignUser} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Select User from Organization</label>
                <ModernSelect
                  options={userSelectOptions}
                  value={selectedUserToAssign}
                  onChange={(val) => setSelectedUserToAssign(val)}
                  placeholder="Select employee..."
                />
              </div>

              <p className="text-[11px] text-muted-foreground">
                Assigning this user grants them operational authority to manage and review contracts governed by{" "}
                <strong>{subsidiary.name}</strong> ({subsidiary.currency}).
              </p>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
                >
                  Assign to Subsidiary
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
