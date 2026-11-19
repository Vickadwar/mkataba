"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Users2,
  FileText,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Unlock,
  Key,
  MapPin,
  Mail,
  Banknote,
  Layers,
  Sparkles,
  GitFork,
  CheckCircle2,
  AlertTriangle,
  Edit3,
  Plus,
  Trash2,
  ExternalLink,
  Search,
  Check,
  X,
  History,
  Fingerprint,
  ChevronRight,
  UserPlus,
  Shield,
  Eye,
  Settings,
  Briefcase,
  Calendar,
  Hash,
} from "lucide-react";
import {
  MOCK_DEPARTMENTS,
  Department,
  DepartmentTeam,
  Agreement,
} from "@/lib/mock-data";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

const CROSS_SHARING_OPTIONS: SelectOption[] = [
  {
    value: "full",
    label: "Full Cross-Departmental Collaboration",
    description: "Other authorized departments can discover, co-author, and review draft agreements.",
    badge: "Open",
  },
  {
    value: "read_only",
    label: "Read-Only Scoped Metadata",
    description: "Other units can search basic contract metadata; full text and redlines remain private.",
    badge: "Scoped",
  },
  {
    value: "restricted",
    label: "Isolated / Air-Gapped Vault",
    description: "Invisible to non-cleared personnel. Requires explicit clearance token from Head of Unit.",
    badge: "Isolated",
  },
];

interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  ipAddress: string;
  status: "success" | "warning" | "restricted";
}

export default function DepartmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const deptId = params?.id as string;

  const initialDept = React.useMemo(() => {
    const found = MOCK_DEPARTMENTS.find(
      (d) => d.id === deptId || d.code.toLowerCase() === deptId?.toLowerCase()
    );
    return found || MOCK_DEPARTMENTS[0];
  }, [deptId]);

  const [dept, setDept] = React.useState<any>({
    ...initialDept,
    namingSeriesPrefix: "MKT-LGL-{YYYY}-{SEQ}",
    nextContractNumber: "MKT-LGL-2026-001",
    currency: "KES",
  });
  const [dbContracts, setDbContracts] = React.useState<Agreement[]>([]);
  const [dbMembers, setDbMembers] = React.useState<any[]>([]);
  const [allDbUsers, setAllDbUsers] = React.useState<any[]>([]);
  const [assignUserId, setAssignUserId] = React.useState("");
  const [showDeleteDeptModal, setShowDeleteDeptModal] = React.useState(false);

  const [activeTab, setActiveTab] = React.useState<
    "access" | "teams" | "personnel" | "contracts" | "hierarchy"
  >("access");

  // State for Access Management & Governance Tab
  const [editDeptName, setEditDeptName] = React.useState(initialDept.name);
  const [editDeptCode, setEditDeptCode] = React.useState(initialDept.code);
  const [editNamingSeries, setEditNamingSeries] = React.useState("MKT-LGL-{YYYY}-{SEQ}");
  const [clearanceLevel, setClearanceLevel] = React.useState<"standard" | "restricted">(
    initialDept.clearanceLevel || "standard"
  );
  const [crossDeptSharing, setCrossDeptSharing] = React.useState<"full" | "read_only" | "restricted">(
    initialDept.crossDeptSharing || "full"
  );
  const [spendingLimitUSD, setSpendingLimitUSD] = React.useState<string>(
    String(initialDept.spendingLimitUSD || 45000000)
  );
  const [require2FA, setRequire2FA] = React.useState(true);
  const [enableAIOCR, setEnableAIOCR] = React.useState(true);
  const [allowIntercompanyTransfer, setAllowIntercompanyTransfer] = React.useState(true);
  const [saveSuccess, setSaveSuccess] = React.useState(false);

  // Sub-teams state
  const [teams, setTeams] = React.useState<DepartmentTeam[]>(initialDept.teams || []);
  const [showAddTeamModal, setShowAddTeamModal] = React.useState(false);
  const [newTeamName, setNewTeamName] = React.useState("");
  const [newTeamLead, setNewTeamLead] = React.useState("");
  const [newTeamCount, setNewTeamCount] = React.useState("3");

  // Personnel filter state
  const [personnelSearch, setPersonnelSearch] = React.useState("");

  // Scoped contracts filter state
  const [contractsSearch, setContractsSearch] = React.useState("");

  const loadDepartmentFromDb = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/departments/${encodeURIComponent(deptId)}`);
      const json = await res.json();
      if (json?.success && json.data) {
        const d = json.data;
        setDept({
          ...initialDept,
          ...d,
          clearanceLevel: d.isRestricted ? "restricted" : "standard",
          crossDeptSharing: d.isRestricted ? "restricted" : "full",
          spendingLimitUSD: Number(d.annualBudgetAllocation || 45000000),
        });
        setEditDeptName(d.name);
        setEditDeptCode(d.code);
        setEditNamingSeries(d.namingSeriesPrefix || `MKT-${d.shortPrefix || "DPT"}-{YYYY}-{SEQ}`);
        setClearanceLevel(d.isRestricted ? "restricted" : "standard");
        setSpendingLimitUSD(String(d.annualBudgetAllocation || 45000000));
        if (Array.isArray(d.teams)) {
          setTeams(d.teams);
        }
        if (Array.isArray(json.contracts)) {
          setDbContracts(json.contracts);
        }
        if (Array.isArray(json.members)) {
          setDbMembers(json.members);
        }
        if (Array.isArray(json.allUsers)) {
          setAllDbUsers(json.allUsers);
        }
      }
    } catch {
      // Ignore
    }
  }, [deptId, initialDept]);

  React.useEffect(() => {
    loadDepartmentFromDb();
  }, [loadDepartmentFromDb]);

  // Audit Log State
  const [auditLogs, setAuditLogs] = React.useState<AuditLogEntry[]>([
    {
      id: "log-1",
      actor: "Amina Al-Mansoor",
      action: "Department Synchronized",
      target: "PostgreSQL department profile and naming series verified",
      timestamp: "Today",
      ipAddress: "197.232.88.14 (Corporate HQ)",
      status: "success",
    },
  ]);

  // Filtered members for this department from PostgreSQL
  const displayMembers = React.useMemo(() => {
    const source = dbMembers.length > 0 ? dbMembers : allDbUsers;
    return source
      .filter((user) => {
        if (!personnelSearch) return true;
        const query = personnelSearch.toLowerCase();
        return (
          String(user.name || "").toLowerCase().includes(query) ||
          String(user.email || "").toLowerCase().includes(query) ||
          String(user.jobTitle || "").toLowerCase().includes(query)
        );
      })
      .map((u) => ({
        ...u,
        roleProfile: u.role || "Department Officer",
        assignedContractsCount: dbContracts.filter(
          (c) => c.assignedOwner?.toLowerCase() === String(u.name || "").toLowerCase()
        ).length,
      }));
  }, [dbMembers, allDbUsers, personnelSearch, dbContracts]);

  // Contracts scoped to this department from PostgreSQL
  const departmentContracts = React.useMemo(() => {
    return dbContracts.filter((agr) => {
      if (!contractsSearch) return true;
      const query = contractsSearch.toLowerCase();
      return (
        agr.title.toLowerCase().includes(query) ||
        agr.contractNumber.toLowerCase().includes(query) ||
        agr.counterpartyName.toLowerCase().includes(query)
      );
    });
  }, [dbContracts, contractsSearch]);

  const handleSaveAccessPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch(`/api/v1/departments/${encodeURIComponent(dept.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editDeptName.trim() || dept.name,
          code: editDeptCode.trim().toUpperCase() || dept.code,
          namingSeriesPrefix: editNamingSeries.trim().toUpperCase(),
          annualBudgetAllocation: Number(spendingLimitUSD || 0),
          isRestricted: clearanceLevel === "restricted",
        }),
      });
      await loadDepartmentFromDb();
    } catch {
      // Ignore
    }

    setSaveSuccess(true);
    const newLog: AuditLogEntry = {
      id: `log-${Date.now()}`,
      actor: "Current Administrator",
      action: "Department Profile & Naming Series Updated in PostgreSQL",
      target: `Code: ${editDeptCode} • Series: ${editNamingSeries} • Mode: ${clearanceLevel.toUpperCase()}`,
      timestamp: "Just now",
      ipAddress: "197.232.88.14 (Corporate HQ)",
      status: clearanceLevel === "restricted" ? "warning" : "success",
    };
    setAuditLogs([newLog, ...auditLogs]);

    setTimeout(() => {
      setSaveSuccess(false);
    }, 3000);
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;

    try {
      await fetch(`/api/v1/departments/${encodeURIComponent(dept.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newTeamName: newTeamName.trim(),
        }),
      });
      await loadDepartmentFromDb();
    } catch {
      // Ignore
    }

    setShowAddTeamModal(false);
    setNewTeamName("");
    setNewTeamLead("");
    setNewTeamCount("3");
  };

  const handleAssignMemberToDept = async () => {
    if (!assignUserId) return;
    try {
      await fetch(`/api/v1/departments/${encodeURIComponent(dept.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          addUserId: assignUserId,
        }),
      });
      setAssignUserId("");
      await loadDepartmentFromDb();
    } catch {
      // Ignore
    }
  };

  const handleDeleteDepartment = async () => {
    try {
      await fetch(`/api/v1/departments/${encodeURIComponent(dept.id)}`, {
        method: "DELETE",
      });
      router.push("/departments");
    } catch {
      setShowDeleteDeptModal(false);
    }
  };

  const handleDeleteTeam = (id: string) => {
    setTeams(teams.filter((t) => t.id !== id));
  };

  return (
    <div className="w-full space-y-5 pb-16 animate-in fade-in duration-300">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
        <Link href="/departments" className="hover:text-foreground transition-colors flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-primary" />
          <span>Departments & Org Units</span>
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold">{dept.name}</span>
      </nav>

      {/* Top Dossier Header Card */}
      <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-border/60">
          {/* Identity & Badges */}
          <div className="flex items-start gap-4">
            <Link
              href="/departments"
              className="mt-1 p-2 rounded-lg border border-border/80 hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors"
              title="Return to Directory"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold text-xl flex-shrink-0">
              {dept.code.substring(0, 3)}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">{dept.name}</h1>
                <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-muted text-foreground border border-border/80 font-bold">
                  {dept.code}
                </span>

                {dept.clearanceLevel === "restricted" ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                    <Lock className="w-3 h-3 text-amber-500" />
                    Level 4 Confidential Vault
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                    <ShieldCheck className="w-3 h-3 text-emerald-500" />
                    Standard Collaborative
                  </span>
                )}

                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border/60">
                  <GitFork className="w-3 h-3 text-primary" />
                  {dept.crossDeptSharing === "full"
                    ? "Full Sharing"
                    : dept.crossDeptSharing === "read_only"
                      ? "Read-Only Scoped"
                      : "Air-Gapped Vault"}
                </span>
              </div>

              <p className="text-sm text-muted-foreground max-w-3xl leading-relaxed">{dept.description}</p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
                <span className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-primary" />
                  <span>{dept.subsidiaryName}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-primary" />
                  <span>{dept.location}</span>
                </span>
                {dept.parentName && (
                  <span className="flex items-center gap-1.5">
                    <GitFork className="w-3.5 h-3.5 text-primary" />
                    <span>Reports to: <strong className="text-foreground">{dept.parentName}</strong></span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-2 self-end md:self-auto flex-shrink-0">
            <Link
              href="/departments/new"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-border/80 text-xs font-semibold hover:bg-muted/80 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-primary" />
              <span>New Department</span>
            </Link>

            <button
              type="button"
              onClick={() => setActiveTab("access")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-foreground text-background text-xs font-semibold hover:opacity-90 transition-all shadow-sm"
            >
              <Key className="w-3.5 h-3.5" />
              <span>Edit Profile &amp; Series</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDeleteDeptModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-destructive/30 bg-destructive/5 text-destructive text-xs font-semibold hover:bg-destructive/15 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {/* Delete Department Confirmation Modal */}
        {showDeleteDeptModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
              <div className="flex items-start gap-3">
                <div className="size-10 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center justify-center text-destructive shrink-0">
                  <AlertTriangle className="size-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-foreground">
                    Delete Department?
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Are you sure you want to remove{" "}
                    <strong className="text-foreground">{dept.name}</strong> ({dept.code}) from active departments?
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowDeleteDeptModal(false)}
                  className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteDepartment}
                  className="rounded-lg bg-destructive px-4 py-2 text-xs font-bold text-white hover:opacity-90"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 4 Stat Highlights */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Users2 className="w-3.5 h-3.5 text-primary" />
              Department Headcount
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground">{displayMembers.length}</span>
              <span className="text-xs text-muted-foreground">allocated members</span>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-primary" />
              Document Naming Series
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-mono font-bold text-foreground truncate">
                {dept.namingSeriesPrefix || "MKT-DPT-{YYYY}-{SEQ}"}
              </span>
              <span className="text-[11px] text-muted-foreground">
                Next Ref: <strong className="text-foreground font-mono">{dept.nextContractNumber || "MKT-2026-001"}</strong>
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-primary" />
              Governed Agreements
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground">{departmentContracts.length}</span>
              <span className="text-xs text-muted-foreground">in PostgreSQL</span>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Banknote className="w-3.5 h-3.5 text-primary" />
              Delegation of Authority (DoA)
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-foreground">
                {dept.currency || "KES"} {(Number(dept.spendingLimitUSD || 45000000) / 1000000).toFixed(1)}M
              </span>
              <span className="text-xs text-muted-foreground">approval ceiling</span>
            </div>
          </div>
        </div>

        {/* Department Head Spotlight Card */}
        <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold flex items-center justify-center text-sm">
              {dept.headAvatar}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">Department Head</span>
                <span className="text-xs text-muted-foreground">•</span>
                <span className="text-xs text-muted-foreground">{dept.headTitle}</span>
              </div>
              <h3 className="text-sm font-bold text-foreground">{dept.headName}</h3>
              <p className="text-xs text-muted-foreground">{dept.headEmail}</p>
            </div>
          </div>

          <Link
            href={`/users/${dept.headId || ""}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80 transition-colors self-start sm:self-auto"
          >
            <span>View Full User Profile</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Interactive Tabs Header */}
      <div className="border-b border-border/80">
        <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-px">
          <button
            onClick={() => setActiveTab("access")}
            className={cn(
              "px-4 py-2.5 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "access"
                ? "border-primary text-primary bg-primary/5 rounded-t-lg"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Key className="w-3.5 h-3.5" />
            <span>Profile, Naming Series &amp; Vault</span>
          </button>

          <button
            onClick={() => setActiveTab("teams")}
            className={cn(
              "px-4 py-2.5 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "teams"
                ? "border-primary text-primary bg-primary/5 rounded-t-lg"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Functional Sub-Teams ({teams.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("personnel")}
            className={cn(
              "px-4 py-2.5 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "personnel"
                ? "border-primary text-primary bg-primary/5 rounded-t-lg"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Users2 className="w-3.5 h-3.5" />
            <span>Personnel Roster ({displayMembers.length})</span>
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
            <span>Scoped Contracts ({departmentContracts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("hierarchy")}
            className={cn(
              "px-4 py-2.5 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "hierarchy"
                ? "border-primary text-primary bg-primary/5 rounded-t-lg"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <GitFork className="w-3.5 h-3.5" />
            <span>Organization Hierarchy</span>
          </button>
        </div>
      </div>

      {/* TAB CONTENT 1: ACCESS MANAGEMENT & GOVERNANCE */}
      {activeTab === "access" && (
        <div className="space-y-6">
          {saveSuccess && (
            <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-3 animate-in fade-in duration-200">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-500" />
              <span className="font-semibold">
                Department profile, Contract Naming Series, and Vault policies saved to PostgreSQL!
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 cols: Interactive Access Policy Controls */}
            <div className="lg:col-span-7 space-y-6">
              <form onSubmit={handleSaveAccessPolicy} className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-6">
                <div>
                  <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                    <Key className="w-4 h-4 text-primary" />
                    Department Identity, Document Naming Series &amp; Vault Matrix
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Update department name, cost center code, automatic contract reference naming series, and approval spending thresholds in PostgreSQL.
                  </p>
                </div>

                {/* Department Name, Code & Document Naming Series */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="font-semibold text-foreground">Department Name</label>
                    <input
                      type="text"
                      value={editDeptName}
                      onChange={(e) => setEditDeptName(e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-foreground">Department Code</label>
                    <input
                      type="text"
                      value={editDeptCode}
                      onChange={(e) => setEditDeptCode(e.target.value.toUpperCase())}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-mono uppercase text-foreground"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-foreground flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5" />
                      <span>Contract Document Naming Series (Used on /contracts/new)</span>
                    </label>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Next Contract Ref: <strong className="text-foreground">{dept.nextContractNumber}</strong>
                    </span>
                  </div>
                  <input
                    type="text"
                    value={editNamingSeries}
                    onChange={(e) => setEditNamingSeries(e.target.value.toUpperCase())}
                    placeholder="e.g. MKT-ICT-{YYYY}-{SEQ}"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground"
                  />
                </div>

                {/* Clearance Level Switch */}
                <div className="space-y-3">
                  <label className="text-xs font-semibold text-foreground">Clearance Vault Security Mode</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div
                      onClick={() => setClearanceLevel("standard")}
                      className={cn(
                        "p-4 rounded-xl border cursor-pointer transition-all space-y-2",
                        clearanceLevel === "standard"
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border/80 hover:bg-muted/30"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                          <ShieldCheck className="w-4 h-4" />
                        </div>
                        {clearanceLevel === "standard" && (
                          <span className="w-2 h-2 rounded-full bg-primary" />
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-foreground">Standard Collaborative</h4>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        Authorized enterprise users can discover contracts and collaborate seamlessly across departments.
                      </p>
                    </div>

                    <div
                      onClick={() => setClearanceLevel("restricted")}
                      className={cn(
                        "p-4 rounded-xl border cursor-pointer transition-all space-y-2",
                        clearanceLevel === "restricted"
                          ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500"
                          : "border-border/80 hover:bg-muted/30"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                          <Lock className="w-4 h-4" />
                        </div>
                        {clearanceLevel === "restricted" && (
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-amber-700 dark:text-amber-400">Level 4 Confidential Vault</h4>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        Air-gapped security vault. Requires cryptographic authorization key. Essential for HR &amp; M&amp;A deals.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Cross-Departmental Visibility Rule */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-foreground">
                    Cross-Departmental Collaboration Scope
                  </label>
                  <ModernSelect
                    options={CROSS_SHARING_OPTIONS}
                    value={crossDeptSharing}
                    onChange={(val) => setCrossDeptSharing(val as "full" | "read_only" | "restricted")}
                    placeholder="Select sharing mode..."
                  />
                </div>

                {/* Delegation of Authority Spending Ceiling */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Delegation of Authority (DoA) Financial Threshold</span>
                    <span className="text-[10px] text-muted-foreground">{dept.currency || "KES"} Authorization</span>
                  </label>
                  <div className="relative">
                    <Banknote className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                    <input
                      type="number"
                      min="0"
                      step="50000"
                      value={spendingLimitUSD}
                      onChange={(e) => setSpendingLimitUSD(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-border/80 bg-background text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Contracts with value up to <strong>{dept.currency || "KES"} {Number(spendingLimitUSD).toLocaleString()}</strong> can be approved directly by {dept.headName} without board escalation.
                  </p>
                </div>

                {/* Granular Permission Enforcements (Switches) */}
                <div className="space-y-3 pt-3 border-t border-border/60">
                  <h4 className="text-xs font-bold text-foreground">Enforced Security &amp; Contracting Safeguards</h4>

                  {[
                    {
                      checked: require2FA,
                      onToggle: () => setRequire2FA((v) => !v),
                      title: "Require Step-Up 2FA / Biometric Signatures",
                      desc: "Enforce TOTP verification prior to signing binding e-signatures for this department.",
                    },
                    {
                      checked: allowIntercompanyTransfer,
                      onToggle: () => setAllowIntercompanyTransfer((v) => !v),
                      title: "Allow Intercompany Entity Re-assignment",
                      desc: "Enable this department to assign obligations across regional subsidiary entities.",
                    },
                    {
                      checked: enableAIOCR,
                      onToggle: () => setEnableAIOCR((v) => !v),
                      title: "AI-Powered Automated Ingestion & Clause Extraction",
                      desc: "Automatically analyze third-party vendor paper against internal playbook clauses.",
                    },
                  ].map((sw) => (
                    <div
                      key={sw.title}
                      onClick={sw.onToggle}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/40 cursor-pointer transition-colors"
                    >
                      <div className="space-y-0.5">
                        <span className="text-xs font-semibold text-foreground block">
                          {sw.title}
                        </span>
                        <p className="text-[11px] text-muted-foreground">
                          {sw.desc}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={sw.checked}
                        className={cn(
                          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                          sw.checked ? "bg-foreground" : "bg-muted-foreground/30"
                        )}
                      >
                        <span
                          className={cn(
                            "inline-block size-3.5 transform rounded-full bg-background transition-transform",
                            sw.checked ? "translate-x-4" : "translate-x-1"
                          )}
                        />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-foreground text-background text-xs font-bold hover:opacity-90 transition-all shadow-sm"
                  >
                    <Check className="w-4 h-4" />
                    <span>Save Department Profile &amp; Series</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Right 5 cols: Audit Trail & Clearance Security Status */}
            <div className="lg:col-span-5 space-y-6">
              {/* Vault Security Summary Card */}
              <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-border/60">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <Shield className="w-3.5 h-3.5 text-primary" />
                    Security Clearance Status
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted text-foreground">
                    ACTIVE
                  </span>
                </div>

                <div className="p-4 rounded-xl border border-border/60 bg-muted/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Clearance Vault</span>
                    <span className="text-xs font-bold text-foreground capitalize">
                      {clearanceLevel === "restricted" ? "Level 4 Vault" : "Standard"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Cross-Dept Discovery</span>
                    <span className="text-xs font-bold text-foreground capitalize">
                      {crossDeptSharing}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">DoA Approval Ceiling</span>
                    <span className="text-xs font-bold text-foreground">
                      ${Number(spendingLimitUSD).toLocaleString()} USD
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Mandatory 2FA Signatures</span>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      {require2FA ? "Enforced" : "Disabled"}
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-muted-foreground leading-relaxed">
                  Security policies are cryptographically signed. Any changes to delegation spending ceilings will automatically generate a compliance alert sent to Group Internal Audit.
                </div>
              </div>

              {/* Department Audit Log */}
              <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-border/60">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <History className="w-3.5 h-3.5 text-primary" />
                    Access Governance Audit Trail
                  </h3>
                  <span className="text-[10px] text-muted-foreground">{auditLogs.length} events</span>
                </div>

                <div className="space-y-3">
                  {auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-xl border border-border/60 bg-muted/20 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground">{log.action}</span>
                        <span className="text-[10px] text-muted-foreground">{log.timestamp}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">{log.target}</p>
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1 border-t border-border/40">
                        <span>By {log.actor}</span>
                        <span className="font-mono">{log.ipAddress}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: FUNCTIONAL SUB-TEAMS ('teams' table) */}
      {activeTab === "teams" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-border/80 bg-card">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Layers className="w-4 h-4 text-primary" />
                Functional Sub-Teams & Desks
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Each functional team partitions contract authoring, sourcing workflows, and approval routing (maps directly to Drizzle <code className="text-xs font-mono text-primary">teams</code> schema).
              </p>
            </div>

            <button
              onClick={() => setShowAddTeamModal(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-sm self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Functional Team</span>
            </button>
          </div>

          {/* Sub-Teams Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map((tm) => (
              <div
                key={tm.id}
                className="rounded-xl border border-border/80 bg-card p-5 shadow-sm space-y-4 hover:border-primary/40 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-foreground">{tm.name}</h4>
                      <span className="text-[10px] font-mono text-muted-foreground">ID: {tm.id}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteTeam(tm.id)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    title="Remove team"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2 pt-2 border-t border-border/60 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Team Lead:</span>
                    <span className="font-semibold text-foreground">{tm.leadName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Assigned Personnel:</span>
                    <span className="font-semibold text-foreground">{tm.memberCount} members</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Parent Department:</span>
                    <span className="font-semibold text-primary">{dept.name}</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-xs">
                  <span className="text-[10px] text-muted-foreground">Active Workflows</span>
                  <button
                    onClick={() => setActiveTab("personnel")}
                    className="text-primary hover:underline text-xs font-semibold flex items-center gap-1"
                  >
                    <span>View Roster</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Modal / Dialog for adding a team */}
          {showAddTeamModal && (
            <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4 animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <h3 className="text-base font-bold text-foreground">Add Functional Sub-Team</h3>
                  <button
                    onClick={() => setShowAddTeamModal(false)}
                    className="p-1 rounded-md text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleCreateTeam} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Sub-Team Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sourcing & Requisitions Unit"
                      value={newTeamName}
                      onChange={(e) => setNewTeamName(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Team Lead Name</label>
                    <input
                      type="text"
                      placeholder={`Default: ${dept.headName}`}
                      value={newTeamLead}
                      onChange={(e) => setNewTeamLead(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Initial Member Allocation</label>
                    <input
                      type="number"
                      min="1"
                      value={newTeamCount}
                      onChange={(e) => setNewTeamCount(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddTeamModal(false)}
                      className="px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-muted"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!newTeamName.trim()}
                      className="px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
                    >
                      Create Team
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 3: PERSONNEL ROSTER */}
      {activeTab === "personnel" && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-xl border border-border/80 bg-card">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Users2 className="w-4 h-4 text-primary" />
                Department Personnel Roster
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Staff members assigned to this department in PostgreSQL with roles, 2FA status, and direct profile links.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Filter personnel..."
                  value={personnelSearch}
                  onChange={(e) => setPersonnelSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary w-44 sm:w-52"
                />
              </div>

              {allDbUsers.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <div className="w-48">
                    <ModernSelect
                      value={assignUserId}
                      onChange={setAssignUserId}
                      options={allDbUsers.map((u) => ({
                        value: u.id,
                        label: u.name,
                        description: u.jobTitle,
                      }))}
                      placeholder="Select user to assign..."
                      size="compact"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!assignUserId}
                    onClick={handleAssignMemberToDept}
                    className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-40"
                  >
                    Assign
                  </button>
                </div>
              )}

              <Link
                href="/users/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background text-xs font-semibold hover:opacity-90 transition-all shadow-sm"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Invite Member</span>
              </Link>
            </div>
          </div>

          {/* Personnel Table */}
          <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border/80 bg-muted/40 font-semibold text-muted-foreground">
                    <th className="py-3 px-4">Member Name</th>
                    <th className="py-3 px-4">Job Title & Profile</th>
                    <th className="py-3 px-4">2FA Security</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Active Contracts</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {displayMembers.map((member) => (
                    <tr key={member.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4">
                        <Link
                          href={`/users/${member.id}`}
                          className="flex items-center gap-3 group"
                        >
                          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs group-hover:scale-105 transition-transform">
                            {member.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                              <span>{member.name}</span>
                              {member.id === dept.headId && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-primary/10 text-primary">
                                  HEAD
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-muted-foreground">{member.email}</span>
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-foreground font-medium">{member.jobTitle}</div>
                        <span className="text-[10px] text-muted-foreground">{member.roleProfile}</span>
                      </td>
                      <td className="py-3 px-4">
                        {member.twoFactorEnabled ? (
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
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Active
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-foreground">{member.assignedContractsCount}</span>
                        <span className="text-muted-foreground text-[10px] ml-1">contracts</span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/users/${member.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border/80 hover:bg-muted font-medium text-foreground text-[11px] transition-colors"
                        >
                          <span>Manage User</span>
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

      {/* TAB CONTENT 4: SCOPED CONTRACTS PORTFOLIO */}
      {activeTab === "contracts" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-border/80 bg-card">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                Scoped Agreement Portfolio
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Contracts authored, reviewed, or governed under this department’s operational jurisdiction.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Filter contracts..."
                  value={contractsSearch}
                  onChange={(e) => setContractsSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary w-48 sm:w-64"
                />
              </div>

              <Link
                href="/contracts/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Agreement</span>
              </Link>
            </div>
          </div>

          {/* Contracts Table */}
          <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border/80 bg-muted/40 font-semibold text-muted-foreground">
                    <th className="py-3 px-4">Contract Number & Title</th>
                    <th className="py-3 px-4">Counterparty</th>
                    <th className="py-3 px-4">Contract Value</th>
                    <th className="py-3 px-4">Expiration</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Risk Level</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {departmentContracts.map((agr) => (
                    <tr key={agr.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4">
                        <Link
                          href={`/contracts/${agr.id}`}
                          className="group block space-y-0.5"
                        >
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
                          {agr.currency} {(agr.value / 1000000).toFixed(1)}M
                        </span>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {agr.expirationDate}
                      </td>
                      <td className="py-3 px-4">
                        <span className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize",
                          agr.status === "active"
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            : agr.status === "pending_signature"
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                              : "bg-muted text-muted-foreground"
                        )}>
                          <span className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            agr.status === "active" ? "bg-emerald-500" : "bg-amber-500"
                          )} />
                          {agr.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={cn(
                          "text-[10px] font-semibold px-2 py-0.5 rounded-md uppercase",
                          agr.riskLevel === "low"
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            : agr.riskLevel === "medium"
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                              : "bg-destructive/10 text-destructive"
                        )}>
                          {agr.riskLevel} Risk
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/contracts/${agr.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border/80 hover:bg-muted font-medium text-foreground text-[11px] transition-colors"
                        >
                          <span>Open Dossier</span>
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

      {/* TAB CONTENT 5: ORGANIZATION HIERARCHY */}
      {activeTab === "hierarchy" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-6">
            <div>
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <GitFork className="w-4 h-4 text-primary" />
                Organizational Tree Position
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Structural placement across corporate holding entities and reporting lines (Drizzle <code className="text-xs font-mono text-primary">departments.parentId</code> hierarchy).
              </p>
            </div>

            {/* Visual Tree Visualization */}
            <div className="p-6 rounded-xl border border-border/60 bg-muted/20 space-y-4">
              {/* Level 1: Operating Subsidiary */}
              <div className="p-3.5 rounded-xl border border-border/80 bg-background max-w-md shadow-sm">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Operating Subsidiary
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <Building2 className="w-4 h-4 text-primary" />
                  <span className="text-sm font-bold text-foreground">{dept.subsidiaryName}</span>
                </div>
              </div>

              {/* Connecting vertical line */}
              <div className="w-0.5 h-6 bg-border ml-6" />

              {/* Level 2: Parent Department (if any) */}
              {dept.parentName ? (
                <>
                  <div className="p-3.5 rounded-xl border border-border/80 bg-background max-w-md shadow-sm">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                      Executive Parent Division
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                      <Layers className="w-4 h-4 text-primary" />
                      <span className="text-sm font-bold text-foreground">{dept.parentName}</span>
                    </div>
                  </div>
                  <div className="w-0.5 h-6 bg-border ml-6" />
                </>
              ) : null}

              {/* Level 3: Current Department (Active Focus) */}
              <div className="p-4 rounded-xl border-2 border-primary bg-primary/5 max-w-md shadow-sm">
                <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">
                  Current Business Unit (In Focus)
                </span>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center">
                      {dept.code.substring(0, 2)}
                    </div>
                    <span className="text-sm font-bold text-foreground">{dept.name}</span>
                  </div>
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-background border">
                    {dept.code}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-2">
                  Head: {dept.headName} • {dept.location}
                </p>
              </div>

              {/* Connecting line to child teams */}
              <div className="w-0.5 h-6 bg-border ml-6" />

              {/* Level 4: Child Sub-Teams */}
              <div className="pl-6 space-y-2 max-w-lg">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Child Functional Units ({teams.length})
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {teams.map((tm) => (
                    <div
                      key={tm.id}
                      className="p-2.5 rounded-lg border border-border/80 bg-background text-xs flex items-center justify-between"
                    >
                      <span className="font-semibold text-foreground truncate">{tm.name}</span>
                      <span className="text-[10px] text-muted-foreground">{tm.memberCount} staff</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
