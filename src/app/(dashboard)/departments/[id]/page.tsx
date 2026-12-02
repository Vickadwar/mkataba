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
  Lock,
  Key,
  MapPin,
  Banknote,
  Layers,
  GitFork,
  Plus,
  Trash2,
  ExternalLink,
  Search,
  Check,
  X,
  History,
  ChevronRight,
  UserPlus,
  Shield,
  Hash,
} from "lucide-react";
import type { DepartmentTeam, Agreement } from "@/lib/mock-data";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import {
  ActionDropdown,
  MetricStrip,
  StatusPill,
  UnderlineTabs,
} from "@/components/ui/compact-primitives";
import { ToggleSwitch, useAppFeedback } from "@/components/ui/app-feedback";
import { contractUrl, userUrl } from "@/lib/clean-urls";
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
    description: "Invisible to non-cleared personnel. Requires explicit clearance from Head of Unit.",
    badge: "Isolated",
  },
];

interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  status: "success" | "warning";
}

export default function DepartmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { notify, confirm } = useAppFeedback();
  const deptId = String(params?.id || "");

  const [loading, setLoading] = React.useState(true);
  const [dept, setDept] = React.useState<any>(null);
  const [dbContracts, setDbContracts] = React.useState<Agreement[]>([]);
  const [dbMembers, setDbMembers] = React.useState<any[]>([]);
  const [allDbUsers, setAllDbUsers] = React.useState<any[]>([]);
  const [assignUserId, setAssignUserId] = React.useState("");
  const [savingPolicy, setSavingPolicy] = React.useState(false);

  const [activeTab, setActiveTab] = React.useState<
    "access" | "teams" | "personnel" | "contracts" | "hierarchy"
  >("access");

  // Policy & Identity Form State
  const [editDeptName, setEditDeptName] = React.useState("");
  const [editDeptCode, setEditDeptCode] = React.useState("");
  const [editNamingSeries, setEditNamingSeries] = React.useState("MKT-DPT-{YYYY}-{SEQ}");
  const [clearanceLevel, setClearanceLevel] = React.useState<"standard" | "restricted">("standard");
  const [crossDeptSharing, setCrossDeptSharing] = React.useState<"full" | "read_only" | "restricted">("full");
  const [spendingLimitUSD, setSpendingLimitUSD] = React.useState<string>("45000000");
  const [require2FA, setRequire2FA] = React.useState(true);
  const [enableAIOCR, setEnableAIOCR] = React.useState(true);
  const [allowIntercompanyTransfer, setAllowIntercompanyTransfer] = React.useState(true);

  // Sub-teams state
  const [teams, setTeams] = React.useState<DepartmentTeam[]>([]);
  const [showAddTeamModal, setShowAddTeamModal] = React.useState(false);
  const [newTeamName, setNewTeamName] = React.useState("");
  const [newTeamLead, setNewTeamLead] = React.useState("");
  const [newTeamCount, setNewTeamCount] = React.useState("3");

  // Search filters
  const [personnelSearch, setPersonnelSearch] = React.useState("");
  const [contractsSearch, setContractsSearch] = React.useState("");

  // Activity Log
  const [auditLogs, setAuditLogs] = React.useState<AuditLogEntry[]>([
    {
      id: "log-1",
      actor: "System Governance",
      action: "Department Profile Synchronized",
      target: "Naming series, vault rules, and delegation ceiling verified",
      timestamp: "Today",
      status: "success",
    },
  ]);

  const loadDepartment = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/departments/${encodeURIComponent(deptId)}`, { cache: "no-store" });
      const json = await res.json();
      if (json?.success && json.data) {
        const d = json.data;
        setDept({
          ...d,
          clearanceLevel: d.isRestricted ? "restricted" : "standard",
          crossDeptSharing: d.isRestricted ? "restricted" : "full",
          spendingLimitUSD: Number(d.annualBudgetAllocation || 45000000),
          currency: d.currency || "KES",
        });
        setEditDeptName(d.name || "");
        setEditDeptCode(d.code || "");
        setEditNamingSeries(d.namingSeriesPrefix || `MKT-${d.shortPrefix || "DPT"}-{YYYY}-{SEQ}`);
        setClearanceLevel(d.isRestricted ? "restricted" : "standard");
        setCrossDeptSharing(d.isRestricted ? "restricted" : "full");
        setSpendingLimitUSD(String(d.annualBudgetAllocation || 45000000));
        if (Array.isArray(d.teams)) setTeams(d.teams);
        if (Array.isArray(json.contracts)) setDbContracts(json.contracts);
        if (Array.isArray(json.members)) setDbMembers(json.members);
        if (Array.isArray(json.allUsers)) setAllDbUsers(json.allUsers);
      }
    } catch {
      notify("Unable to load department record.", "error");
    } finally {
      setLoading(false);
    }
  }, [deptId, notify]);

  React.useEffect(() => {
    if (deptId) loadDepartment();
  }, [deptId, loadDepartment]);

  const displayMembers = React.useMemo(() => {
    const source = dbMembers.length > 0 ? dbMembers : allDbUsers;
    return source
      .filter((user) => {
        if (!personnelSearch) return true;
        const q = personnelSearch.toLowerCase();
        return (
          String(user.name || "").toLowerCase().includes(q) ||
          String(user.email || "").toLowerCase().includes(q) ||
          String(user.jobTitle || "").toLowerCase().includes(q)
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

  const departmentContracts = React.useMemo(() => {
    return dbContracts.filter((agr) => {
      if (!contractsSearch) return true;
      const q = contractsSearch.toLowerCase();
      return (
        agr.title.toLowerCase().includes(q) ||
        agr.contractNumber.toLowerCase().includes(q) ||
        agr.counterpartyName.toLowerCase().includes(q)
      );
    });
  }, [dbContracts, contractsSearch]);

  const handleSaveAccessPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dept) return;
    setSavingPolicy(true);
    try {
      const res = await fetch(`/api/v1/departments/${encodeURIComponent(dept.id)}`, {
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
      if (!res.ok) {
        notify("Failed to save department policy changes.", "error");
        return;
      }
      await loadDepartment();
      notify("Department profile, naming series, and vault policies saved.", "success");
      setAuditLogs((prev) => [
        {
          id: `log-${Date.now()}`,
          actor: "Administrator",
          action: "Profile & Naming Series Updated",
          target: `Code: ${editDeptCode} · Series: ${editNamingSeries} · Vault: ${clearanceLevel}`,
          timestamp: "Just now",
          status: clearanceLevel === "restricted" ? "warning" : "success",
        },
        ...prev,
      ]);
    } catch {
      notify("Network error saving department settings.", "error");
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim() || !dept) return;
    try {
      await fetch(`/api/v1/departments/${encodeURIComponent(dept.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newTeamName: newTeamName.trim() }),
      });
      await loadDepartment();
      notify(`Sub-team "${newTeamName.trim()}" added.`, "success");
    } catch {
      notify("Could not create sub-team.", "error");
    }
    setShowAddTeamModal(false);
    setNewTeamName("");
    setNewTeamLead("");
    setNewTeamCount("3");
  };

  const handleAssignMemberToDept = async () => {
    if (!assignUserId || !dept) return;
    try {
      await fetch(`/api/v1/departments/${encodeURIComponent(dept.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addUserId: assignUserId }),
      });
      setAssignUserId("");
      await loadDepartment();
      notify("Team member assigned to this department.", "success");
    } catch {
      notify("Could not assign member.", "error");
    }
  };

  const handleDeleteDepartment = async () => {
    if (!dept) return;
    const ok = await confirm({
      title: `Delete "${dept.name}"?`,
      description: `This removes ${dept.name} (${dept.code}) from active departments. Existing contracts retain their historical reference codes.`,
      confirmLabel: "Delete Department",
      variant: "danger",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/v1/departments/${encodeURIComponent(dept.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        notify(`Department "${dept.name}" removed.`, "success");
        router.push("/departments");
      } else {
        notify("Could not delete department.", "error");
      }
    } catch {
      notify("Network error deleting department.", "error");
    }
  };

  const handleDeleteTeam = async (tm: DepartmentTeam) => {
    const ok = await confirm({
      title: `Remove sub-team "${tm.name}"?`,
      description: "This sub-team will be removed from this department's routing list.",
      confirmLabel: "Remove Team",
      variant: "danger",
    });
    if (!ok) return;
    setTeams((prev) => prev.filter((t) => t.id !== tm.id));
    notify(`Removed sub-team "${tm.name}".`, "info");
  };

  if (loading) {
    return (
      <div className="w-full space-y-4 pb-12 animate-pulse">
        <div className="h-5 w-44 rounded bg-muted" />
        <div className="h-16 w-full rounded-xl bg-card border border-border" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 rounded-xl bg-card border border-border" />
          ))}
        </div>
        <div className="h-72 rounded-xl bg-card border border-border" />
      </div>
    );
  }

  if (!dept) {
    return (
      <div className="w-full py-16 text-center space-y-3">
        <p className="text-[13px] font-semibold text-foreground">Department not found.</p>
        <Link href="/departments" className="text-xs font-medium text-primary hover:underline">
          ← Back to Departments
        </Link>
      </div>
    );
  }

  const headInitials = String(dept.headAvatar || dept.headName || "DH")
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-200">
      {/* Compact Breadcrumb + Header */}
      <div className="space-y-3">
        <nav className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
          <Link href="/departments" className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
            <ArrowLeft className="size-3.5" />
            <span>Departments</span>
          </Link>
          <span>/</span>
          <span className="font-medium text-foreground">{dept.name}</span>
        </nav>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold text-[13px] shrink-0">
              {String(dept.code || "DPT").slice(0, 3)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[18px] font-semibold tracking-tight text-foreground truncate">
                  {dept.name}
                </h1>
                <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-muted text-foreground border border-border">
                  {dept.code}
                </span>
                <StatusPill
                  tone={dept.clearanceLevel === "restricted" ? "warning" : "success"}
                  label={dept.clearanceLevel === "restricted" ? "Level 4 Vault" : "Standard"}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground mt-0.5">
                {dept.subsidiaryName && (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="size-3 text-primary" />
                    {dept.subsidiaryName}
                  </span>
                )}
                {dept.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3 text-muted-foreground" />
                    {dept.location}
                  </span>
                )}
                {dept.headName && (
                  <span className="inline-flex items-center gap-1.5">
                    <span>·</span>
                    <span>Head:</span>
                    {dept.headId ? (
                      <Link
                        href={userUrl(dept.headId)}
                        className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>{dept.headName}</span>
                        <ExternalLink className="size-2.5" />
                      </Link>
                    ) : (
                      <span className="font-medium text-foreground">{dept.headName}</span>
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ActionDropdown
              label="Actions"
              items={[
                {
                  label: "New Department",
                  icon: Plus,
                  href: "/departments/new",
                },
                {
                  label: "Add Sub-Team",
                  icon: Layers,
                  onClick: () => {
                    setActiveTab("teams");
                    setShowAddTeamModal(true);
                  },
                },
                {
                  label: "Invite Member",
                  icon: UserPlus,
                  href: "/users/new",
                },
                {
                  label: "Delete Department",
                  icon: Trash2,
                  danger: true,
                  onClick: handleDeleteDepartment,
                },
              ]}
            />
            <Link
              href="/contracts/new"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-primary-foreground text-[12px] font-medium hover:bg-primary/90 transition-colors shadow-2xs"
            >
              <Plus className="size-3.5" />
              <span>New Agreement</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Compact Metric Strip */}
      <MetricStrip
        items={[
          {
            label: "Headcount",
            value: String(displayMembers.length),
            subtext: `${teams.length} sub-team${teams.length === 1 ? "" : "s"}`,
          },
          {
            label: "Naming Series",
            value: dept.namingSeriesPrefix || "MKT-DPT-{YYYY}-{SEQ}",
            subtext: `Next: ${dept.nextContractNumber || "Auto"}`,
          },
          {
            label: "Governed Agreements",
            value: String(departmentContracts.length),
            subtext: "Scoped to unit",
          },
          {
            label: "DoA Approval Ceiling",
            value: `${dept.currency || "KES"} ${(Number(dept.spendingLimitUSD || 45000000) / 1000000).toFixed(1)}M`,
            subtext: dept.headName ? `Lead: ${dept.headName}` : "Unit ceiling",
          },
        ]}
      />

      {/* Underline Navigation Tabs */}
      <UnderlineTabs
        value={activeTab}
        onChange={(v) => setActiveTab(v as typeof activeTab)}
        tabs={[
          { id: "access", label: "Profile & Vault Policy" },
          { id: "teams", label: "Sub-Teams", count: teams.length },
          { id: "personnel", label: "Personnel", count: displayMembers.length },
          { id: "contracts", label: "Contracts", count: departmentContracts.length },
          { id: "hierarchy", label: "Hierarchy" },
        ]}
      />

      {/* TAB 1: PROFILE, NAMING SERIES & VAULT POLICY */}
      {activeTab === "access" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveAccessPolicy}
            className="lg:col-span-8 rounded-xl border border-border bg-card p-5 space-y-5 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-border">
              <div>
                <h2 className="text-[13.5px] font-semibold text-foreground">
                  Identity, Naming Series &amp; Vault Controls
                </h2>
                <p className="text-[11.5px] text-muted-foreground mt-0.5">
                  Configure department code, automated contract numbering format, and approval thresholds.
                </p>
              </div>
              <button
                type="submit"
                disabled={savingPolicy}
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-primary text-primary-foreground text-[12px] font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 shrink-0"
              >
                <Check className="size-3.5" />
                <span>{savingPolicy ? "Saving..." : "Save Changes"}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-[11.5px] font-medium text-foreground">Department Name</label>
                <input
                  type="text"
                  value={editDeptName}
                  onChange={(e) => setEditDeptName(e.target.value)}
                  className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11.5px] font-medium text-foreground">Unit Code</label>
                <input
                  type="text"
                  value={editDeptCode}
                  onChange={(e) => setEditDeptCode(e.target.value.toUpperCase())}
                  className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] font-mono uppercase text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11.5px] font-medium text-foreground inline-flex items-center gap-1">
                    <Hash className="size-3 text-muted-foreground" />
                    <span>Contract Naming Series</span>
                  </label>
                  <span className="font-mono text-[10.5px] text-muted-foreground">
                    Next: <strong className="text-foreground">{dept.nextContractNumber || "Auto"}</strong>
                  </span>
                </div>
                <input
                  type="text"
                  value={editNamingSeries}
                  onChange={(e) => setEditNamingSeries(e.target.value.toUpperCase())}
                  placeholder="MKT-LGL-{YYYY}-{SEQ}"
                  className="w-full h-8 rounded-lg border border-input bg-background px-2.5 font-mono text-[12px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11.5px] font-medium text-foreground inline-flex items-center gap-1">
                  <Banknote className="size-3 text-muted-foreground" />
                  <span>DoA Approval Ceiling ({dept.currency || "KES"})</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="50000"
                  value={spendingLimitUSD}
                  onChange={(e) => setSpendingLimitUSD(e.target.value)}
                  className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] font-medium tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>

            {/* Clearance Mode */}
            <div className="space-y-2">
              <label className="text-[11.5px] font-medium text-foreground block">
                Clearance Vault Mode
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  {
                    id: "standard" as const,
                    title: "Standard Collaborative",
                    desc: "Authorized users can discover and co-author contracts across units.",
                    icon: <ShieldCheck className="size-3.5 text-primary" />,
                  },
                  {
                    id: "restricted" as const,
                    title: "Level 4 Confidential Vault",
                    desc: "Air-gapped access restricted to explicitly cleared personnel.",
                    icon: <Lock className="size-3.5 text-amber-600" />,
                  },
                ].map((opt) => {
                  const selected = clearanceLevel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setClearanceLevel(opt.id)}
                      className={cn(
                        "p-3 rounded-lg border text-left transition-all flex items-start gap-2.5",
                        selected
                          ? "border-primary bg-primary/[0.04] ring-1 ring-primary/30"
                          : "border-border bg-background hover:bg-muted/30"
                      )}
                    >
                      <div className="mt-0.5 shrink-0">{opt.icon}</div>
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold text-foreground">{opt.title}</div>
                        <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                          {opt.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cross-Departmental Scope */}
            <div className="space-y-1">
              <label className="text-[11.5px] font-medium text-foreground block">
                Cross-Departmental Collaboration Scope
              </label>
              <ModernSelect
                options={CROSS_SHARING_OPTIONS}
                value={crossDeptSharing}
                onChange={(val) => setCrossDeptSharing(val as "full" | "read_only" | "restricted")}
                placeholder="Select sharing mode..."
              />
            </div>

            {/* Safeguards Switches */}
            <div className="space-y-2 pt-3 border-t border-border">
              <h3 className="text-[12px] font-semibold text-foreground">
                Security &amp; Contracting Safeguards
              </h3>
              {[
                {
                  checked: require2FA,
                  onChange: setRequire2FA,
                  title: "Require Step-Up 2FA for Signatures",
                  desc: "Verify authenticator code before signing binding envelopes.",
                },
                {
                  checked: allowIntercompanyTransfer,
                  onChange: setAllowIntercompanyTransfer,
                  title: "Allow Intercompany Entity Re-assignment",
                  desc: "Permit assigning obligations across regional subsidiary entities.",
                },
                {
                  checked: enableAIOCR,
                  onChange: setEnableAIOCR,
                  title: "Automated Clause Extraction & Review",
                  desc: "Analyze incoming third-party agreements against playbook clauses.",
                },
              ].map((sw) => (
                <div
                  key={sw.title}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border border-border/80 bg-muted/15"
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium text-foreground">{sw.title}</div>
                    <p className="text-[11px] text-muted-foreground">{sw.desc}</p>
                  </div>
                  <ToggleSwitch checked={sw.checked} onChange={sw.onChange} label={sw.title} />
                </div>
              ))}
            </div>
          </form>

          {/* Right Column: Unit Lead & Governance Summary */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-border">
                <h3 className="text-[12px] font-semibold text-foreground flex items-center gap-1.5">
                  <Shield className="size-3.5 text-primary" />
                  <span>Unit Governance</span>
                </h3>
                <StatusPill tone="success" label="Active" />
              </div>

              {dept.headName && (
                <div className="flex items-center justify-between gap-2.5 p-2.5 rounded-lg bg-muted/25 border border-border/60">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="size-8 rounded-full bg-primary/10 text-primary font-semibold text-[11px] flex items-center justify-center shrink-0">
                      {headInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-foreground truncate">{dept.headName}</div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {dept.headTitle || "Department Head"}
                      </div>
                    </div>
                  </div>
                  {dept.headId && (
                    <Link
                      href={userUrl(dept.headId)}
                      className="text-[11px] font-medium text-primary hover:underline shrink-0"
                    >
                      Profile
                    </Link>
                  )}
                </div>
              )}

              <dl className="space-y-2 text-[12px]">
                <div className="flex items-center justify-between py-1 border-b border-border/50">
                  <dt className="text-muted-foreground">Clearance Mode</dt>
                  <dd className="font-medium text-foreground">
                    {clearanceLevel === "restricted" ? "Level 4 Vault" : "Standard"}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-border/50">
                  <dt className="text-muted-foreground">Discovery Scope</dt>
                  <dd className="font-medium text-foreground capitalize">
                    {crossDeptSharing.replace("_", " ")}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-border/50">
                  <dt className="text-muted-foreground">Approval Ceiling</dt>
                  <dd className="font-medium font-mono text-foreground">
                    {dept.currency || "KES"} {Number(spendingLimitUSD || 0).toLocaleString()}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-1">
                  <dt className="text-muted-foreground">Step-Up 2FA</dt>
                  <dd className={cn("font-medium", require2FA ? "text-emerald-600" : "text-muted-foreground")}>
                    {require2FA ? "Enforced" : "Optional"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-border">
                <h3 className="text-[12px] font-semibold text-foreground flex items-center gap-1.5">
                  <History className="size-3.5 text-primary" />
                  <span>Recent Activity</span>
                </h3>
                <span className="text-[11px] text-muted-foreground">{auditLogs.length}</span>
              </div>
              <div className="space-y-2">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-2.5 rounded-lg border border-border/60 bg-muted/15 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-medium text-foreground">{log.action}</span>
                      <span className="text-[10.5px] text-muted-foreground shrink-0">{log.timestamp}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-snug">{log.target}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FUNCTIONAL SUB-TEAMS */}
      {activeTab === "teams" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[13.5px] font-semibold text-foreground">Functional Sub-Teams</h2>
              <p className="text-[11.5px] text-muted-foreground">
                Partition authoring desks, procurement squads, and approval queues within {dept.name}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddTeamModal(true)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-primary-foreground text-[12px] font-medium hover:bg-primary/90 transition-colors"
            >
              <Plus className="size-3.5" />
              <span>Add Sub-Team</span>
            </button>
          </div>

          {teams.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center space-y-2">
              <p className="text-[12.5px] font-medium text-foreground">No functional sub-teams configured yet</p>
              <p className="text-[11.5px] text-muted-foreground">
                Create a sub-team to route contracts to specialized desks inside this department.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {teams.map((tm) => (
                <div
                  key={tm.id}
                  className="rounded-xl border border-border bg-card p-4 space-y-3 hover:border-primary/40 transition-colors shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Layers className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[13px] font-semibold text-foreground truncate">{tm.name}</h3>
                        <span className="text-[11px] text-muted-foreground">
                          Lead: {tm.leadName || dept.headName || "Unassigned"}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteTeam(tm)}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      title="Remove sub-team"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                  <div className="pt-2.5 border-t border-border/60 flex items-center justify-between text-[11.5px]">
                    <span className="text-muted-foreground">{tm.memberCount || 0} allocated staff</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab("personnel")}
                      className="inline-flex items-center gap-0.5 text-primary font-medium hover:underline"
                    >
                      <span>Roster</span>
                      <ChevronRight className="size-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {showAddTeamModal && (
            <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between pb-2.5 border-b border-border">
                  <h3 className="text-[14px] font-semibold text-foreground">Add Functional Sub-Team</h3>
                  <button
                    type="button"
                    onClick={() => setShowAddTeamModal(false)}
                    className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <form onSubmit={handleCreateTeam} className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="text-[11.5px] font-medium text-foreground">Sub-Team Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sourcing & Requisitions Unit"
                      value={newTeamName}
                      onChange={(e) => setNewTeamName(e.target.value)}
                      className="w-full h-8 px-2.5 text-[12px] rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11.5px] font-medium text-foreground">Team Lead</label>
                      <input
                        type="text"
                        placeholder={dept.headName || "Lead name"}
                        value={newTeamLead}
                        onChange={(e) => setNewTeamLead(e.target.value)}
                        className="w-full h-8 px-2.5 text-[12px] rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11.5px] font-medium text-foreground">Member Count</label>
                      <input
                        type="number"
                        min="1"
                        value={newTeamCount}
                        onChange={(e) => setNewTeamCount(e.target.value)}
                        className="w-full h-8 px-2.5 text-[12px] rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                  </div>
                  <div className="pt-2 flex items-center justify-end gap-2 border-t border-border">
                    <button
                      type="button"
                      onClick={() => setShowAddTeamModal(false)}
                      className="h-8 px-3 rounded-lg border border-border text-[12px] font-medium text-foreground hover:bg-muted"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!newTeamName.trim()}
                      className="h-8 px-3.5 rounded-lg bg-primary text-primary-foreground text-[12px] font-medium hover:bg-primary/90 disabled:opacity-50"
                    >
                      Create Sub-Team
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PERSONNEL ROSTER */}
      {activeTab === "personnel" && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative">
              <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search personnel..."
                value={personnelSearch}
                onChange={(e) => setPersonnelSearch(e.target.value)}
                className="h-8 pl-8 pr-3 text-[12px] rounded-lg border border-input bg-card focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary w-56"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {allDbUsers.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <div className="w-52">
                    <ModernSelect
                      value={assignUserId}
                      onChange={setAssignUserId}
                      options={allDbUsers.map((u) => ({
                        value: u.id,
                        label: u.name,
                        description: u.jobTitle,
                      }))}
                      placeholder="Assign existing user..."
                      size="compact"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!assignUserId}
                    onClick={handleAssignMemberToDept}
                    className="h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted disabled:opacity-40"
                  >
                    Assign
                  </button>
                </div>
              )}
              <Link
                href="/users/new"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-primary-foreground text-[12px] font-medium hover:bg-primary/90 transition-colors"
              >
                <UserPlus className="size-3.5" />
                <span>Add Member</span>
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-border bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="py-2.5 px-4">Member</th>
                    <th className="py-2.5 px-4">Title &amp; Role</th>
                    <th className="py-2.5 px-4">2FA</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Contracts</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {displayMembers.map((member) => (
                    <tr key={member.id} className="hover:bg-muted/25 transition-colors">
                      <td className="py-2.5 px-4">
                        <Link href={userUrl(member)} className="flex items-center gap-2.5 group">
                          <div className="size-7 rounded-full bg-primary/10 text-primary font-semibold flex items-center justify-center text-[11px] shrink-0">
                            {String(member.name || "U").slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                              <span className="truncate">{member.name}</span>
                              {member.id === dept.headId && (
                                <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                                  Head
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-muted-foreground">{member.email}</span>
                          </div>
                        </Link>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="text-foreground font-medium">{member.jobTitle || "—"}</div>
                        <span className="text-[11px] text-muted-foreground">{member.roleProfile}</span>
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusPill
                          tone={member.twoFactorEnabled ? "success" : "warning"}
                          label={member.twoFactorEnabled ? "2FA Active" : "Password Only"}
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusPill tone="success" label="Active" />
                      </td>
                      <td className="py-2.5 px-4 tabular-nums font-medium text-foreground">
                        {member.assignedContractsCount}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <Link
                          href={userUrl(member)}
                          className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
                        >
                          <span>Manage</span>
                          <ChevronRight className="size-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {displayMembers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-muted-foreground">
                        No personnel match your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SCOPED CONTRACTS */}
      {activeTab === "contracts" && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative">
              <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search department contracts..."
                value={contractsSearch}
                onChange={(e) => setContractsSearch(e.target.value)}
                className="h-8 pl-8 pr-3 text-[12px] rounded-lg border border-input bg-card focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary w-64"
              />
            </div>
            <Link
              href="/contracts/new"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-primary-foreground text-[12px] font-medium hover:bg-primary/90 transition-colors"
            >
              <Plus className="size-3.5" />
              <span>New Agreement</span>
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-border bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="py-2.5 px-4">Agreement</th>
                    <th className="py-2.5 px-4">Counterparty</th>
                    <th className="py-2.5 px-4">Value</th>
                    <th className="py-2.5 px-4">Expiration</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {departmentContracts.map((agr) => (
                    <tr key={agr.id} className="hover:bg-muted/25 transition-colors">
                      <td className="py-2.5 px-4">
                        <Link href={contractUrl(agr)} className="group block">
                          <div className="font-mono text-[10.5px] text-muted-foreground">{agr.contractNumber}</div>
                          <div className="font-medium text-foreground group-hover:text-primary transition-colors truncate max-w-xs">
                            {agr.title}
                          </div>
                        </Link>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="text-foreground">{agr.counterpartyName}</div>
                        <div className="text-[10.5px] text-muted-foreground">{agr.contractType}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono font-medium tabular-nums text-foreground">
                        {agr.currency} {(Number(agr.value || 0) / 1000000).toFixed(1)}M
                      </td>
                      <td className="py-2.5 px-4 text-muted-foreground tabular-nums">
                        {agr.expirationDate || "—"}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusPill
                          tone={
                            agr.status === "active"
                              ? "success"
                              : agr.status === "pending_signature"
                              ? "warning"
                              : "neutral"
                          }
                          label={String(agr.status || "draft").replace(/_/g, " ")}
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <Link
                          href={contractUrl(agr)}
                          className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
                        >
                          <span>Open</span>
                          <ChevronRight className="size-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {departmentContracts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-muted-foreground">
                        No agreements assigned to this department yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ORGANIZATION HIERARCHY */}
      {activeTab === "hierarchy" && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-2xs">
          <div>
            <h2 className="text-[13.5px] font-semibold text-foreground">Organizational Tree Position</h2>
            <p className="text-[11.5px] text-muted-foreground mt-0.5">
              Reporting structure from operating subsidiary down to functional sub-teams.
            </p>
          </div>

          <div className="p-5 rounded-xl border border-border/70 bg-muted/15 space-y-3">
            <div className="p-3 rounded-lg border border-border bg-card max-w-md">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                Operating Subsidiary
              </span>
              <div className="flex items-center gap-2 mt-1">
                <Building2 className="size-4 text-primary" />
                <span className="text-[13px] font-semibold text-foreground">
                  {dept.subsidiaryName || "Group Holding"}
                </span>
              </div>
            </div>

            <div className="w-px h-5 bg-border ml-5" />

            {dept.parentName && (
              <>
                <div className="p-3 rounded-lg border border-border bg-card max-w-md">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                    Parent Division
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <Layers className="size-4 text-primary" />
                    <span className="text-[13px] font-semibold text-foreground">{dept.parentName}</span>
                  </div>
                </div>
                <div className="w-px h-5 bg-border ml-5" />
              </>
            )}

            <div className="p-3.5 rounded-lg border border-primary bg-primary/[0.04] max-w-md">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-primary block">
                Current Department
              </span>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span className="text-[13px] font-semibold text-foreground">{dept.name}</span>
                <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-card border border-border">
                  {dept.code}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                Head: {dept.headName || "Unassigned"} {dept.location ? `· ${dept.location}` : ""}
              </p>
            </div>

            {teams.length > 0 && (
              <>
                <div className="w-px h-5 bg-border ml-5" />
                <div className="pl-5 space-y-1.5 max-w-lg">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                    Sub-Teams ({teams.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {teams.map((tm) => (
                      <div
                        key={tm.id}
                        className="px-3 py-2 rounded-lg border border-border bg-card text-[12px] flex items-center justify-between"
                      >
                        <span className="font-medium text-foreground truncate">{tm.name}</span>
                        <span className="text-[11px] text-muted-foreground">{tm.memberCount || 0} staff</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
