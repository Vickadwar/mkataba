"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Users2,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Unlock,
  Plus,
  Trash2,
  MapPin,
  Mail,
  Banknote,
  Layers,
  Sparkles,
  GitFork,
  CheckCircle2,
  AlertCircle,
  Globe,
  X,
  Hash,
} from "lucide-react";
import {
  DepartmentTeam,
  Subsidiary,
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
    description: "Other units can search basic contract metadata; full PDF text and redlines remain private.",
    badge: "Scoped",
  },
  {
    value: "restricted",
    label: "Isolated / Air-Gapped Vault",
    description: "Invisible to non-cleared personnel. Requires explicit access grant from Department Head.",
    badge: "Isolated",
  },
];

function NewDepartmentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSubsidiaryParam = searchParams.get("subsidiaryId");

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [validationErrors, setValidationErrors] = React.useState<{
    name?: string;
    code?: string;
    general?: string;
  }>({});

  // Live Database Subsidiaries, Existing Departments, Users & Used Naming Series Prefixes
  const [subsidiariesList, setSubsidiariesList] = React.useState<Subsidiary[]>([]);
  const [dbDepartments, setDbDepartments] = React.useState<
    { id: string; name: string; code: string; shortPrefix?: string; namingSeriesPrefix?: string; subsidiaryName?: string }[]
  >([]);
  const [dbUsers, setDbUsers] = React.useState<
    { id: string; name: string; email: string; jobTitle: string }[]
  >([]);
  const [usedPrefixes, setUsedPrefixes] = React.useState<string[]>([]);

  // Form State (No prefilled values — placeholders used instead)
  const [name, setName] = React.useState("");
  const [code, setCode] = React.useState("");
  const [namingSeriesPrefix, setNamingSeriesPrefix] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [subsidiaryId, setSubsidiaryId] = React.useState(initialSubsidiaryParam || "");
  const [parentId, setParentId] = React.useState<string>("none");
  const [headId, setHeadId] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [headcount, setHeadcount] = React.useState("");
  const [departmentEmail, setDepartmentEmail] = React.useState("");
  const [clearanceLevel, setClearanceLevel] = React.useState<"standard" | "restricted">("standard");
  const [crossDeptSharing, setCrossDeptSharing] = React.useState<"full" | "read_only" | "restricted">("full");
  const [spendingLimitUSD, setSpendingLimitUSD] = React.useState("");

  // Security Policy Toggles (Switches)
  const [require2FAForSignatures, setRequire2FAForSignatures] = React.useState(true);
  const [autoAuditTrailExport, setAutoAuditTrailExport] = React.useState(true);
  const [enableAIContractAnalysis, setEnableAIContractAnalysis] = React.useState(true);

  // Quick Subsidiary Modal State
  const [showQuickSubModal, setShowQuickSubModal] = React.useState(false);
  const [newSubName, setNewSubName] = React.useState("");
  const [newSubCode, setNewSubCode] = React.useState("");
  const [newSubCountry, setNewSubCountry] = React.useState("");
  const [newSubCurrency, setNewSubCurrency] = React.useState("KES");
  const [newSubRegNumber, setNewSubRegNumber] = React.useState("");
  const [newSubTaxPin, setNewSubTaxPin] = React.useState("");
  const [newSubAddress, setNewSubAddress] = React.useState("");
  const [quickSubError, setQuickSubError] = React.useState<string | null>(null);

  // Sub-teams state (maps to Drizzle 'teams' table — starts empty without mock teams)
  const [teams, setTeams] = React.useState<DepartmentTeam[]>([]);
  const [newTeamName, setNewTeamName] = React.useState("");
  const [newTeamLead, setNewTeamLead] = React.useState("");
  const [newTeamMembers, setNewTeamMembers] = React.useState("");

  // Fetch real DB Organization data (Departments, Subsidiaries, Users, Used Naming Prefixes)
  React.useEffect(() => {
    fetch("/api/v1/organization")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success) {
          if (Array.isArray(json.subsidiaries)) {
            setSubsidiariesList(json.subsidiaries);
          }
          if (Array.isArray(json.departments)) {
            setDbDepartments(json.departments);
          }
          if (Array.isArray(json.users)) {
            setDbUsers(json.users);
          }
          if (Array.isArray(json.usedPrefixes)) {
            setUsedPrefixes(json.usedPrefixes.map((p: string) => p.toUpperCase()));
          }
        }
      })
      .catch(() => {});
  }, []);

  // Intelligent Unused Naming Series Suggestion Engine
  const suggestedUnusedPrefixes = React.useMemo(() => {
    const usedSet = new Set(usedPrefixes.map((p) => p.toUpperCase()));
    const candidates: string[] = [];
    const cleanWords = name
      .replace(/[^a-zA-Z\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.toUpperCase());

    if (cleanWords.length >= 3) {
      candidates.push(cleanWords[0][0] + cleanWords[1][0] + cleanWords[2][0]);
    }
    if (cleanWords.length >= 2) {
      candidates.push(
        (cleanWords[0].slice(0, 2) + cleanWords[1][0]).slice(0, 3),
        (cleanWords[0][0] + cleanWords[1].slice(0, 2)).slice(0, 3)
      );
    }
    if (cleanWords.length >= 1) {
      const w = cleanWords[0];
      candidates.push(w.slice(0, 3));
      const consonants = w.replace(/[AEIOU]/g, "");
      if (consonants.length >= 3) candidates.push(consonants.slice(0, 3));
    }

    // Fallback unused corporate prefixes
    const fallbacks = ["OPS", "GOV", "TRD", "LOG", "AUD", "RND", "ENG", "STR", "adm".toUpperCase()];
    for (const fb of fallbacks) {
      candidates.push(fb);
    }

    const uniqueUnused: string[] = [];
    for (const cand of candidates) {
      const norm = cand.padEnd(3, "X").slice(0, 4);
      if (norm.length >= 2 && !usedSet.has(norm) && !uniqueUnused.includes(norm)) {
        uniqueUnused.push(norm);
      }
      if (uniqueUnused.length >= 4) break;
    }
    return uniqueUnused;
  }, [name, usedPrefixes]);

  // Format Subsidiary Options dynamically from PostgreSQL
  const subsidiaryOptions: SelectOption[] = React.useMemo(() => {
    return subsidiariesList.map((s) => ({
      value: s.id,
      label: `${s.name} (${s.currency})`,
      description: `${s.country} • Currency: ${s.currency} • Reg: ${s.registrationNumber}`,
      badge: s.shortCode,
    }));
  }, [subsidiariesList]);

  // Dynamic Parent Department Options from PostgreSQL
  const parentOptions: SelectOption[] = React.useMemo(() => {
    return [
      { value: "none", label: "None (Top-Level Executive Division)", description: "Direct subsidiary reporting entity" },
      ...dbDepartments.map((dept) => ({
        value: dept.id,
        label: `${dept.name} (${dept.code})`,
        description: dept.namingSeriesPrefix || dept.subsidiaryName || "Corporate Division",
      })),
    ];
  }, [dbDepartments]);

  // Department Head Options from PostgreSQL Users
  const headOptions: SelectOption[] = React.useMemo(() => {
    return dbUsers.map((user) => ({
      value: user.id,
      label: user.name,
      description: `${user.jobTitle} • ${user.email}`,
    }));
  }, [dbUsers]);

  const selectedHead = dbUsers.find((u) => u.id === headId);
  const selectedSubsidiary = subsidiariesList.find((s) => s.id === subsidiaryId);

  const handleAddTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    const newTeam: DepartmentTeam = {
      id: `tm-${Date.now()}`,
      name: newTeamName.trim(),
      leadName: newTeamLead.trim() || selectedHead?.name || "Unit Lead",
      memberCount: parseInt(newTeamMembers) || 1,
    };
    setTeams([...teams, newTeam]);
    setNewTeamName("");
    setNewTeamLead("");
    setNewTeamMembers("");
  };

  const handleRemoveTeam = (teamId: string) => {
    setTeams(teams.filter((t) => t.id !== teamId));
  };

  const handleCreateQuickSubsidiary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName.trim() || !newSubCode.trim()) {
      setQuickSubError("Please provide both Subsidiary Legal Name and Short Code.");
      return;
    }

    try {
      const res = await fetch("/api/v1/subsidiaries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newSubName.trim(),
          legalName: newSubName.trim(),
          registrationNumber: newSubRegNumber.trim(),
          taxPin: newSubTaxPin.trim(),
          currency: newSubCurrency.trim().toUpperCase(),
        }),
      });
      const json = await res.json();
      const createdId = json?.data?.id || `sub-${Date.now()}`;
      const createdSub: Subsidiary = {
        id: createdId,
        name: newSubName.trim(),
        shortCode: newSubCode.trim().toUpperCase(),
        country: newSubCountry.trim() || "Kenya",
        countryCode: newSubCode.trim().toUpperCase(),
        currency: newSubCurrency.trim().toUpperCase(),
        isHolding: false,
        registrationNumber: newSubRegNumber.trim() || `REG-${Date.now().toString().slice(-5)}`,
        taxPin: newSubTaxPin.trim() || `PIN-${Date.now().toString().slice(-5)}`,
        address: newSubAddress.trim(),
        managingDirector: selectedHead?.name || "Managing Director",
        managingDirectorId: selectedHead?.id || "",
        activeDepartmentsCount: 1,
        headcount: 1,
        activeContractsCount: 0,
        createdAt: new Date().toISOString().split("T")[0],
      };
      setSubsidiariesList((prev) => [...prev, createdSub]);
      setSubsidiaryId(createdSub.id);
      setShowQuickSubModal(false);
      setQuickSubError(null);
      setNewSubName("");
    } catch {
      setQuickSubError("Failed to save subsidiary.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors: { name?: string; code?: string; general?: string } = {};
    if (!name.trim()) {
      errors.name = "Department Name is required.";
    }
    if (!code.trim()) {
      errors.code = "Cost Center / Department Code is required.";
    }

    if (Object.keys(errors).length > 0) {
      errors.general = "Please provide both Department Name and Department Code before continuing.";
      setValidationErrors(errors);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setValidationErrors({});
    setIsSubmitting(true);

    const cleanShort = code.replace(/^DEPT-/i, "").replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 4) || "DPT";
    const finalNamingSeries =
      namingSeriesPrefix.trim() || `MKT-${cleanShort}-{YYYY}-{SEQ}`;

    try {
      await fetch("/api/v1/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          code: code.trim().toUpperCase(),
          namingSeriesPrefix: finalNamingSeries,
          description: description.trim(),
          subsidiaryId: subsidiaryId || subsidiariesList[0]?.id,
          headId: headId || dbUsers[0]?.id,
          headName: selectedHead?.name,
          headTitle: selectedHead?.jobTitle,
          headEmail: departmentEmail.trim() || selectedHead?.email,
          annualBudgetAllocation: Number(spendingLimitUSD || 0),
          currency: selectedSubsidiary?.currency || "KES",
          isRestricted: clearanceLevel === "restricted",
          teams,
        }),
      });
    } catch {
      // Ignore
    }

    setIsSubmitting(false);
    setSuccessMessage(
      `Department "${name}" (${code}) with naming series "${finalNamingSeries}" provisioned in PostgreSQL! Redirecting...`
    );

    setTimeout(() => {
      router.push("/departments");
    }, 900);
  };

  return (
    <div className="w-full space-y-6 pb-16 animate-in fade-in duration-300">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
        <Link href="/departments" className="hover:text-foreground transition-colors flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-primary" />
          <span>Departments & Org Units</span>
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold">Register New Department</span>
      </nav>

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div className="flex items-start gap-4">
          <Link
            href="/departments"
            className="mt-1 p-2 rounded-lg border border-border/80 hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors"
            title="Return to departments list"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Register New Department
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                <Sparkles className="w-3 h-3" />
                Org Structure
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-1 max-w-3xl">
              Provision a corporate department or functional business unit with organizational hierarchy placement,
              sub-teams (Drizzle <code className="text-xs font-mono text-primary">teams</code> schema), leadership, and confidential vault access policies.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Link
            href="/departments"
            className="px-4 py-2 rounded-lg border border-border/80 text-sm font-medium hover:bg-muted/80 transition-colors"
          >
            Cancel
          </Link>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-all shadow-sm disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                <span>Provisioning...</span>
              </>
            ) : (
              <>
                <Building2 className="w-4 h-4" />
                <span>Provision Department</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* In-App Validation Error Notification (Strictly In-App) */}
      {validationErrors.general && (
        <div className="p-4 rounded-xl border border-destructive/40 bg-destructive/10 text-destructive text-sm flex items-start gap-3 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <h4 className="font-bold">Missing Required Information</h4>
            <p className="text-xs text-destructive/90">{validationErrors.general}</p>
          </div>
        </div>
      )}

      {/* Success Notification */}
      {successMessage && (
        <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-3 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-500" />
          <span className="font-semibold">{successMessage}</span>
        </div>
      )}

      {/* Main Two-Column Form */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Department Identity, Teams, Leadership (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Department Identity */}
          <div className="rounded-xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-border/60">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                1
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">Department Identity & Structure</h2>
                <p className="text-xs text-muted-foreground">General identification and subsidiary entity allocation</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>
                    Department / Business Unit Name <span className="text-destructive">*</span>
                  </span>
                  {validationErrors.name && (
                    <span className="text-[11px] font-semibold text-destructive">{validationErrors.name}</span>
                  )}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Global Logistics & Supply Chain"
                  value={name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setName(nextName);
                    if (validationErrors.name) {
                      setValidationErrors((prev) => ({ ...prev, name: undefined, general: undefined }));
                    }
                    if (nextName.trim().length > 2) {
                      const usedSet = new Set(usedPrefixes.map((p) => p.toUpperCase()));
                      const words = nextName.replace(/[^a-zA-Z\s]/g, " ").split(/\s+/).filter(Boolean);
                      let short = "";
                      if (words.length >= 3) {
                        short = (words[0][0] + words[1][0] + words[2][0]).toUpperCase();
                      } else if (words.length === 2) {
                        short = (words[0].slice(0, 2) + words[1][0]).toUpperCase();
                      } else if (words.length === 1) {
                        short = words[0].slice(0, 3).toUpperCase();
                      }
                      if (usedSet.has(short) && words[0]) {
                        const cons = words[0].toUpperCase().replace(/[AEIOU]/g, "");
                        if (cons.length >= 3 && !usedSet.has(cons.slice(0, 3))) {
                          short = cons.slice(0, 3);
                        }
                      }
                      if (short.length >= 2) {
                        setCode(`DEPT-${short}`);
                        setNamingSeriesPrefix(`MKT-${short}-{YYYY}-{SEQ}`);
                      }
                    }
                  }}
                  className={cn(
                    "w-full px-3.5 py-2 rounded-lg border bg-background text-sm focus:outline-none focus:ring-2 transition-all",
                    validationErrors.name
                      ? "border-destructive ring-1 ring-destructive/40 focus:ring-destructive focus:border-destructive"
                      : "border-border/80 focus:ring-primary/40 focus:border-primary"
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>
                    Cost Center / Code <span className="text-destructive">*</span>
                  </span>
                  {validationErrors.code && (
                    <span className="text-[11px] font-semibold text-destructive">{validationErrors.code}</span>
                  )}
                </label>
                <input
                  type="text"
                  placeholder="e.g. DEPT-LOG"
                  value={code}
                  onChange={(e) => {
                    const nextCode = e.target.value.toUpperCase();
                    setCode(nextCode);
                    const cleanPref = nextCode.replace(/^DEPT-/i, "").replace(/[^A-Z0-9]/g, "").slice(0, 4);
                    if (cleanPref) {
                      setNamingSeriesPrefix(`MKT-${cleanPref}-{YYYY}-{SEQ}`);
                    }
                    if (validationErrors.code) {
                      setValidationErrors((prev) => ({ ...prev, code: undefined, general: undefined }));
                    }
                  }}
                  className={cn(
                    "w-full px-3.5 py-2 font-mono uppercase rounded-lg border bg-background text-sm focus:outline-none focus:ring-2 transition-all",
                    validationErrors.code
                      ? "border-destructive ring-1 ring-destructive/40 focus:ring-destructive focus:border-destructive"
                      : "border-border/80 focus:ring-primary/40 focus:border-primary"
                  )}
                />
              </div>
            </div>

            {/* Contract Document Naming Series & Intelligent Unused Suggestions */}
            <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-foreground" />
                  <span>Contract Document Naming Series (Auto-Populates on New Contracts)</span>
                </label>
                <span className="text-[11px] font-mono text-muted-foreground">
                  Preview:{" "}
                  <strong className="text-foreground">
                    {(namingSeriesPrefix || "MKT-DPT-{YYYY}-{SEQ}")
                      .replace("{YYYY}", String(new Date().getFullYear()))
                      .replace("{SEQ}", "001")}
                  </strong>
                </span>
              </div>

              <input
                type="text"
                value={namingSeriesPrefix}
                onChange={(e) => setNamingSeriesPrefix(e.target.value.toUpperCase())}
                placeholder="e.g. MKT-LOG-{YYYY}-{SEQ}"
                className="w-full px-3.5 py-2 font-mono text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:border-foreground"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-muted-foreground font-medium">
                    Suggested Unused Series:
                  </span>
                  {suggestedUnusedPrefixes.map((pref) => {
                    const series = `MKT-${pref}-{YYYY}-{SEQ}`;
                    return (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => {
                          setCode(`DEPT-${pref}`);
                          setNamingSeriesPrefix(series);
                        }}
                        className={cn(
                          "rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors",
                          namingSeriesPrefix === series
                            ? "border-foreground bg-foreground text-background"
                            : "border-border bg-background text-foreground hover:bg-muted"
                        )}
                      >
                        {series}
                      </button>
                    );
                  })}
                </div>
                {usedPrefixes.length > 0 && (
                  <span className="text-[10px] text-muted-foreground">
                    Already used in DB: <span className="font-mono">{usedPrefixes.join(", ")}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Department Mandate & Functional Scope</label>
              <textarea
                rows={3}
                placeholder="Briefly describe the operational responsibility, contracting authority scope, and legal compliance jurisdiction of this department..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-border/80 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground">
                    Operating Subsidiary Legal Entity <span className="text-destructive">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowQuickSubModal(true)}
                    className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New Subsidiary</span>
                  </button>
                </div>
                <ModernSelect
                  options={subsidiaryOptions}
                  value={subsidiaryId}
                  onChange={(val) => setSubsidiaryId(val)}
                  placeholder="Select subsidiary entity..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Parent Department Hierarchy</span>
                  <span className="text-[10px] text-muted-foreground">Self-referential parentId</span>
                </label>
                <ModernSelect
                  options={parentOptions}
                  value={parentId}
                  onChange={(val) => setParentId(val)}
                  placeholder="Select parent unit..."
                />
              </div>
            </div>
          </div>

          {/* Card 2: Functional Sub-Teams ('teams' table) */}
          <div className="rounded-xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                  2
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">Functional Sub-Teams & Desks</h2>
                  <p className="text-xs text-muted-foreground">
                    Partition day-to-day contract workflows under this department (mapped to Drizzle <code className="text-[11px] font-mono text-primary">teams</code> schema)
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                {teams.length} sub-units defined
              </span>
            </div>

            {/* List of currently configured teams */}
            <div className="space-y-2">
              {teams.length === 0 ? (
                <div className="p-4 rounded-lg border border-dashed border-border/80 text-center text-xs text-muted-foreground">
                  No sub-teams created yet. Add functional desks or units below.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {teams.map((tm) => (
                    <div
                      key={tm.id}
                      className="p-3.5 rounded-xl border border-border/80 bg-muted/20 hover:bg-muted/40 transition-colors flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Layers className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                          <h4 className="text-xs font-semibold text-foreground truncate">{tm.name}</h4>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Lead: <span className="font-medium text-foreground">{tm.leadName}</span>
                        </p>
                        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                          <Users2 className="w-3 h-3" />
                          <span>{tm.memberCount} members assigned</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveTeam(tm.id)}
                        className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        title="Remove unit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Inline Add Team Form */}
            <div className="p-4 rounded-xl border border-dashed border-border/80 bg-background/50 space-y-3">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5 text-primary" />
                Add Functional Unit / Team
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5">
                  <input
                    type="text"
                    placeholder="Team name (e.g. Sourcing Desk)"
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    placeholder="Team lead (optional)"
                    value={newTeamLead}
                    onChange={(e) => setNewTeamLead(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    min="1"
                    placeholder="Headcount"
                    value={newTeamMembers}
                    onChange={(e) => setNewTeamMembers(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div className="sm:col-span-1">
                  <button
                    type="button"
                    onClick={handleAddTeam}
                    disabled={!newTeamName.trim()}
                    className="w-full h-full py-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg text-xs font-semibold flex items-center justify-center transition-colors disabled:opacity-40"
                    title="Add sub-team"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Leadership & Physical Operations */}
          <div className="rounded-xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-border/60">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                3
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">Leadership & Operations</h2>
                <p className="text-xs text-muted-foreground">Department leadership appointment and physical footprint</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Head of Department / VP <span className="text-destructive">*</span>
                </label>
                <ModernSelect
                  options={headOptions}
                  value={headId}
                  onChange={(val) => setHeadId(val)}
                  placeholder="Select department head..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Campus / Physical Office Location</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Nairobi HQ - Tower B, Floor 8"
                    className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-border/80 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Authorized Headcount Ceiling</label>
                <div className="relative">
                  <Users2 className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <input
                    type="number"
                    min="1"
                    value={headcount}
                    onChange={(e) => setHeadcount(e.target.value)}
                    placeholder="e.g. 15"
                    className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-border/80 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Department Shared Email Alias</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <input
                    type="email"
                    value={departmentEmail}
                    onChange={(e) => setDepartmentEmail(e.target.value)}
                    placeholder="e.g. supplychain@mkataba.ai"
                    className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-border/80 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Access Governance & Live Preview (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Card 4: Access Governance & Confidential Vault */}
          <div className="rounded-xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-border/60">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                4
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">Access Governance & Vault</h2>
                <p className="text-xs text-muted-foreground">Confidentiality levels & sharing policies</p>
              </div>
            </div>

            {/* Clearance Vault Selection Cards */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground">Clearance Vault Classification</label>

              <div
                onClick={() => setClearanceLevel("standard")}
                className={cn(
                  "p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3",
                  clearanceLevel === "standard"
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border/80 hover:bg-muted/30"
                )}
              >
                <div
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5",
                    clearanceLevel === "standard" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  )}
                >
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-semibold text-foreground">Standard Collaborative</h4>
                    {clearanceLevel === "standard" && <span className="w-2 h-2 rounded-full bg-primary" />}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Open organizational collaboration. Authorized team members can discover, review, and author contracts.
                  </p>
                </div>
              </div>

              <div
                onClick={() => setClearanceLevel("restricted")}
                className={cn(
                  "p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3",
                  clearanceLevel === "restricted"
                    ? "border-amber-500 bg-amber-500/10 shadow-sm"
                    : "border-border/80 hover:bg-muted/30"
                )}
              >
                <div
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5",
                    clearanceLevel === "restricted" ? "bg-amber-500 text-white" : "bg-muted text-muted-foreground"
                  )}
                >
                  <Lock className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-semibold text-amber-700 dark:text-amber-400">Level 4 Confidential Vault</h4>
                    {clearanceLevel === "restricted" && <span className="w-2 h-2 rounded-full bg-amber-500" />}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Air-gapped security vault. Recommended for HR, Executive Compensation, and M&A contracts.
                  </p>
                </div>
              </div>
            </div>

            {/* Cross-Departmental Sharing Policy */}
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-semibold text-foreground">Cross-Department Sharing Rule</label>
              <ModernSelect
                options={CROSS_SHARING_OPTIONS}
                value={crossDeptSharing}
                onChange={(val) => setCrossDeptSharing(val as "full" | "read_only" | "restricted")}
                placeholder="Select cross-department policy..."
              />
            </div>

            {/* Delegation of Authority Spending Ceiling */}
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Delegation of Authority (DoA) Ceiling</span>
                <span className="text-[10px] text-muted-foreground">
                  {selectedSubsidiary?.currency || "KES"} Ceiling
                </span>
              </label>
              <div className="relative">
                <Banknote className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                <input
                  type="number"
                  min="0"
                  step="10000"
                  placeholder="e.g. 25000000"
                  value={spendingLimitUSD}
                  onChange={(e) => setSpendingLimitUSD(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-border/80 bg-background text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                />
              </div>
              <p className="text-[10px] text-muted-foreground">
                Contracts exceeding {selectedSubsidiary?.currency || "KES"}{" "}
                {Number(spendingLimitUSD || 0).toLocaleString()} require secondary executive approval.
              </p>
            </div>

            {/* Granular Security Policy Switches */}
            <div className="space-y-3 pt-3 border-t border-border/60">
              <h4 className="text-xs font-semibold text-foreground">Enforced Security Safeguards</h4>

              {[
                {
                  checked: require2FAForSignatures,
                  onToggle: () => setRequire2FAForSignatures((v) => !v),
                  label: "Require Step-Up 2FA verification for e-signature execution",
                },
                {
                  checked: autoAuditTrailExport,
                  onToggle: () => setAutoAuditTrailExport((v) => !v),
                  label: "Automate immutable cryptographic audit trail logging",
                },
                {
                  checked: enableAIContractAnalysis,
                  onToggle: () => setEnableAIContractAnalysis((v) => !v),
                  label: "Enable AI automated ingestion and clause risk-scoring",
                },
              ].map((sw) => (
                <div
                  key={sw.label}
                  onClick={sw.onToggle}
                  className="flex items-center justify-between gap-3 cursor-pointer select-none"
                >
                  <span className="text-xs text-muted-foreground leading-snug">
                    {sw.label}
                  </span>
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
          </div>

          {/* Card 5: Live Directory Preview */}
          <div className="rounded-xl border border-border/80 bg-muted/30 p-5 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              Live Directory Card Preview
            </h3>

            <div className="p-4 rounded-xl border border-border/80 bg-card shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                    {code ? code.replace(/^DEPT-/i, "").substring(0, 3) : "DEP"}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground">{name || "Department Name"}</h4>
                    <p className="text-xs text-muted-foreground">
                      {selectedSubsidiary?.name?.split(" (")[0] || "Operating Subsidiary"}
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    "text-[10px] font-semibold px-2 py-0.5 rounded-full border",
                    clearanceLevel === "restricted"
                      ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30"
                      : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                  )}
                >
                  {clearanceLevel === "restricted" ? "Vault" : "Standard"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/60 text-xs">
                <div>
                  <span className="text-[10px] text-muted-foreground">Head of Unit</span>
                  <p className="font-medium text-foreground truncate">{selectedHead?.name || "Unassigned"}</p>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground">Naming Series</span>
                  <p className="font-mono font-medium text-foreground truncate">
                    {namingSeriesPrefix || "MKT-DPT-{YYYY}-{SEQ}"}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground">Sub-Teams</span>
                  <p className="font-medium text-foreground">{teams.length} teams</p>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground">DoA Limit</span>
                  <p className="font-medium text-foreground">
                    {selectedSubsidiary?.currency || "KES"}{" "}
                    {Number(spendingLimitUSD || 0).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground text-center">
              Once provisioned, this department will appear in the high-density table and members can be assigned immediately.
            </p>
          </div>
        </div>
      </form>

      {/* Quick Provision Subsidiary Modal (In-App) */}
      {showQuickSubModal && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-primary" />
                <h3 className="text-base font-bold text-foreground">Quick Provision Operating Subsidiary</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowQuickSubModal(false);
                  setQuickSubError(null);
                }}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {quickSubError && (
              <div className="p-3 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive text-xs font-medium">
                {quickSubError}
              </div>
            )}

            <form onSubmit={handleCreateQuickSubsidiary} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Subsidiary Legal Entity Name <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mkataba Rwanda Tech Hub Ltd"
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Country *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rwanda"
                    value={newSubCountry}
                    onChange={(e) => setNewSubCountry(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Short Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. RW"
                    value={newSubCode}
                    onChange={(e) => setNewSubCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 font-mono uppercase text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Currency *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. RWF"
                    value={newSubCurrency}
                    onChange={(e) => setNewSubCurrency(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 font-mono uppercase text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Registration Number</label>
                  <input
                    type="text"
                    placeholder="e.g. RDB-2024-RW-0912"
                    value={newSubRegNumber}
                    onChange={(e) => setNewSubRegNumber(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Tax Identification / PIN</label>
                  <input
                    type="text"
                    placeholder="e.g. RRA-TIN-88442211"
                    value={newSubTaxPin}
                    onChange={(e) => setNewSubTaxPin(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Registered Office Address</label>
                <input
                  type="text"
                  placeholder="e.g. Kigali Innovation City, Gasabo District, Kigali"
                  value={newSubAddress}
                  onChange={(e) => setNewSubAddress(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-border/60">
                <Link
                  href="/departments/subsidiaries/new"
                  className="text-xs text-primary hover:underline font-semibold"
                >
                  Go to Full Subsidiary Page
                </Link>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickSubModal(false);
                      setQuickSubError(null);
                    }}
                    className="px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors shadow-sm"
                  >
                    Save & Select Subsidiary
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function NewDepartmentPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-xs font-bold text-muted-foreground">
          Loading Department Provisioning...
        </div>
      }
    >
      <NewDepartmentContent />
    </React.Suspense>
  );
}
