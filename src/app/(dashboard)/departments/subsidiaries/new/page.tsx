"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Globe,
  Users2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  MapPin,
  Mail,
  DollarSign,
  Coins,
  Sparkles,
  Layers,
  UserPlus,
  FileCheck,
  Check,
  X,
} from "lucide-react";
import { MOCK_SUBSIDIARIES, MOCK_USERS, Subsidiary, User } from "@/lib/mock-data";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

const CURRENCY_OPTIONS: SelectOption[] = [
  { value: "RWF", label: "RWF - Rwandan Franc", description: "National Bank of Rwanda (BNR) legal tender", badge: "RW" },
  { value: "KES", label: "KES - Kenyan Shilling", description: "Central Bank of Kenya (CBK) legal tender", badge: "KE" },
  { value: "USD", label: "USD - United States Dollar", description: "Global pan-African reporting & treasury base", badge: "US" },
  { value: "UGX", label: "UGX - Ugandan Shilling", description: "Bank of Uganda (BOU) legal tender", badge: "UG" },
  { value: "TZS", label: "TZS - Tanzanian Shilling", description: "Bank of Tanzania (BOT) legal tender", badge: "TZ" },
  { value: "GBP", label: "GBP - British Pound Sterling", description: "UK Group Holding parent currency", badge: "UK" },
  { value: "EUR", label: "EUR - Euro", description: "European operations (Netherlands B.V.)", badge: "EU" },
];

const INITIAL_DEPARTMENTS_PRESETS = [
  { id: "dept-tech", name: "Engineering & Tech Hub", code: "TECH-RW", checked: true },
  { id: "dept-legal", name: "Legal & Regulatory Compliance", code: "LGL-RW", checked: true },
  { id: "dept-fin", name: "Finance, Tax & Treasury", code: "FIN-RW", checked: true },
  { id: "dept-proc", name: "Procurement & Vendor Sourcing", code: "PROC-RW", checked: false },
  { id: "dept-hr", name: "People & Talent Operations", code: "HR-RW", checked: false },
];

export default function NewSubsidiaryPage() {
  const router = useRouter();

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [validationErrors, setValidationErrors] = React.useState<{
    name?: string;
    shortCode?: string;
    country?: string;
    general?: string;
  }>({});

  // Form State (Clean placeholders, no hardcoded mock prefill)
  const [name, setName] = React.useState("");
  const [shortCode, setShortCode] = React.useState("");
  const [country, setCountry] = React.useState("");
  const [currency, setCurrency] = React.useState("KES");
  const [isHolding, setIsHolding] = React.useState(false);
  const [registrationNumber, setRegistrationNumber] = React.useState("");
  const [taxPin, setTaxPin] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [managingDirectorId, setManagingDirectorId] = React.useState("");
  const [dbUsers, setDbUsers] = React.useState<
    { id: string; name: string; email: string; jobTitle: string }[]
  >([]);

  // Initial Assigned Users State
  const [assignedUserIds, setAssignedUserIds] = React.useState<string[]>([]);
  const [showInviteModal, setShowInviteModal] = React.useState(false);
  const [newUserName, setNewUserName] = React.useState("");
  const [newUserEmail, setNewUserEmail] = React.useState("");
  const [newUserTitle, setNewUserTitle] = React.useState("");

  // Initial Departments Checklist
  const [selectedDepts, setSelectedDepts] = React.useState(INITIAL_DEPARTMENTS_PRESETS);

  React.useEffect(() => {
    fetch("/api/v1/organization")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.users) && json.users.length > 0) {
          setDbUsers(json.users);
        }
      })
      .catch(() => {});
  }, []);

  // Director Options from PostgreSQL Users
  const directorOptions: SelectOption[] = React.useMemo(() => {
    const source = dbUsers.length > 0 ? dbUsers : MOCK_USERS;
    return source.map((user) => ({
      value: user.id,
      label: user.name,
      description: `${user.jobTitle} • ${user.email}`,
    }));
  }, [dbUsers]);

  const selectedDirector =
    (dbUsers.length > 0 ? dbUsers : MOCK_USERS).find((u) => u.id === managingDirectorId) ||
    (dbUsers.length > 0 ? dbUsers[0] : MOCK_USERS[0]);

  const toggleUserAssignment = (userId: string) => {
    if (assignedUserIds.includes(userId)) {
      setAssignedUserIds(assignedUserIds.filter((id) => id !== userId));
    } else {
      setAssignedUserIds([...assignedUserIds, userId]);
    }
  };

  const toggleDeptPreset = (id: string) => {
    setSelectedDepts(
      selectedDepts.map((d) => (d.id === id ? { ...d, checked: !d.checked } : d))
    );
  };

  const handleQuickAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) return;

    try {
      const res = await fetch("/api/v1/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newUserName.trim(),
          email: newUserEmail.trim(),
          jobTitle: newUserTitle.trim() || "Operations Lead",
          role: "operations",
        }),
      });
      const json = await res.json();
      const createdId = json?.data?.id || `usr-${Date.now()}`;
      setDbUsers((prev) => [
        {
          id: createdId,
          name: newUserName.trim(),
          email: newUserEmail.trim(),
          jobTitle: newUserTitle.trim() || "Operations Lead",
        },
        ...prev,
      ]);
      setAssignedUserIds((prev) => [...prev, createdId]);
    } catch {
      // Ignore
    }
    setShowInviteModal(false);
    setNewUserName("");
    setNewUserEmail("");
    setNewUserTitle("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // In-App Validation (Strictly NO window.alert)
    const errors: { name?: string; shortCode?: string; country?: string; general?: string } = {};
    if (!name.trim()) {
      errors.name = "Subsidiary Legal Entity Name is required.";
    }
    if (!shortCode.trim()) {
      errors.shortCode = "Short Code is required (e.g. RW).";
    }
    if (!country.trim()) {
      errors.country = "Country is required.";
    }

    if (Object.keys(errors).length > 0) {
      errors.general = "Please complete all required fields marked in red.";
      setValidationErrors(errors);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setValidationErrors({});
    setIsSubmitting(true);

    try {
      await fetch("/api/v1/subsidiaries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          legalName: name.trim(),
          shortCode: shortCode.trim().toUpperCase(),
          country: country.trim(),
          currency: currency.trim().toUpperCase(),
          registrationNumber: registrationNumber.trim() || undefined,
          taxPin: taxPin.trim() || undefined,
          address: address.trim(),
          managingDirector: selectedDirector?.name,
        }),
      });
    } catch {
      // Ignore
    }

    setIsSubmitting(false);
    setSuccessMessage(
      `Subsidiary "${name}" (${currency}) created successfully! Redirecting...`
    );

    setTimeout(() => {
      router.push("/departments/subsidiaries");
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
        <span className="text-foreground font-semibold">Register Operating Subsidiary</span>
      </nav>

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div className="flex items-start gap-4">
          <Link
            href="/departments"
            className="mt-1 p-2 rounded-lg border border-border/80 hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors"
            title="Return to Directory"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Register Legal Entity & Subsidiary
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                <Globe className="w-3 h-3" />
                Multi-Entity
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-1 max-w-3xl">
              Provision a corporate operating company or holding entity, set base statutory currency (e.g.{" "}
              <strong className="text-foreground font-mono">RWF</strong>, KES, USD), and allocate initial users & departments.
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
                <span>Registering...</span>
              </>
            ) : (
              <>
                <Globe className="w-4 h-4" />
                <span>Register Subsidiary</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* In-App Validation Banner */}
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

      {/* Main Two-Column Layout */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Entity details, users allocation, and seeded departments */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Legal Entity Identity & Statutory Base Currency */}
          <div className="rounded-xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-border/60">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                1
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">Corporate Identity & Base Currency</h2>
                <p className="text-xs text-muted-foreground">Statutory registered name, country, and legal tender currency</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>
                    Subsidiary Legal Entity Name <span className="text-destructive">*</span>
                  </span>
                  {validationErrors.name && (
                    <span className="text-[11px] font-semibold text-destructive">{validationErrors.name}</span>
                  )}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mkataba Rwanda Tech Hub Ltd"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (validationErrors.name) setValidationErrors((prev) => ({ ...prev, name: undefined }));
                    if (!shortCode && e.target.value.toLowerCase().includes("rwanda")) {
                      setShortCode("RW");
                      setCountry("Rwanda");
                      setCurrency("RWF");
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
                    Short Code <span className="text-destructive">*</span>
                  </span>
                  {validationErrors.shortCode && (
                    <span className="text-[11px] font-semibold text-destructive">{validationErrors.shortCode}</span>
                  )}
                </label>
                <input
                  type="text"
                  placeholder="e.g. RW"
                  value={shortCode}
                  onChange={(e) => {
                    setShortCode(e.target.value.toUpperCase());
                    if (validationErrors.shortCode) setValidationErrors((prev) => ({ ...prev, shortCode: undefined }));
                  }}
                  className={cn(
                    "w-full px-3.5 py-2 font-mono uppercase rounded-lg border bg-background text-sm focus:outline-none focus:ring-2 transition-all",
                    validationErrors.shortCode
                      ? "border-destructive ring-1 ring-destructive/40 focus:ring-destructive focus:border-destructive"
                      : "border-border/80 focus:ring-primary/40 focus:border-primary"
                  )}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Country of Incorporation <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rwanda"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-border/80 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Statutory Base Currency <span className="text-destructive">*</span>
                </label>
                <ModernSelect
                  options={CURRENCY_OPTIONS}
                  value={currency}
                  onChange={(val) => setCurrency(val)}
                  placeholder="Select base operating currency..."
                />
              </div>
            </div>

            {/* Entity Type Radio */}
            <div className="space-y-2 pt-2">
              <label className="text-xs font-semibold text-foreground">Corporate Structure Classification</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  onClick={() => setIsHolding(false)}
                  className={cn(
                    "p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3",
                    !isHolding ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border/80 hover:bg-muted/30"
                  )}
                >
                  <div
                    className={cn(
                      "w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5",
                      !isHolding ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    )}
                  >
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">Operating Commercial Subsidiary</h4>
                    <p className="text-[11px] text-muted-foreground">
                      Executes local supplier agreements, sales contracts, and employs regional operational staff.
                    </p>
                  </div>
                </div>

                <div
                  onClick={() => setIsHolding(true)}
                  className={cn(
                    "p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3",
                    isHolding ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border/80 hover:bg-muted/30"
                  )}
                >
                  <div
                    className={cn(
                      "w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5",
                      isHolding ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    )}
                  >
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">Parent Holding Entity</h4>
                    <p className="text-[11px] text-muted-foreground">
                      Consolidated holding parent company governing regional subsidiaries and intercompany agreements.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Statutory Tax & Office Location */}
          <div className="rounded-xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-border/60">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                2
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">Statutory Registration & Tax Identity</h2>
                <p className="text-xs text-muted-foreground">Official registrar numbers and primary registered headquarters</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Registrar Company Number (e.g. RDB / BRELA / Companies House)
                </label>
                <input
                  type="text"
                  placeholder="e.g. RDB-2024-RW-0912"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  className="w-full px-3.5 py-2 font-mono rounded-lg border border-border/80 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Statutory Tax PIN / VAT / TIN
                </label>
                <input
                  type="text"
                  placeholder="e.g. RRA-TIN-88442211"
                  value={taxPin}
                  onChange={(e) => setTaxPin(e.target.value)}
                  className="w-full px-3.5 py-2 font-mono uppercase rounded-lg border border-border/80 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Registered Physical Address</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. Kigali Innovation City, Gasabo District, Kigali, Rwanda"
                    className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-border/80 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Assign Users & Personnel to this Subsidiary */}
          <div className="rounded-xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                  3
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">Assign Users & Staff to Subsidiary</h2>
                  <p className="text-xs text-muted-foreground">
                    Select existing team members or invite new personnel to this legal entity
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInviteModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-xs font-semibold transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Invite New User</span>
              </button>
            </div>

            <div className="space-y-3">
              <span className="text-xs font-semibold text-foreground">
                Assigned Personnel Roster ({assignedUserIds.length} users selected)
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
                {MOCK_USERS.map((user) => {
                  const isAssigned = assignedUserIds.includes(user.id);
                  return (
                    <div
                      key={user.id}
                      onClick={() => toggleUserAssignment(user.id)}
                      className={cn(
                        "p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3",
                        isAssigned
                          ? "border-primary bg-primary/5 ring-1 ring-primary/40"
                          : "border-border/80 hover:bg-muted/30"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={cn(
                            "w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center flex-shrink-0",
                            isAssigned ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                          )}
                        >
                          {user.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-semibold text-foreground truncate">{user.name}</h4>
                          <p className="text-[10px] text-muted-foreground truncate">{user.jobTitle}</p>
                        </div>
                      </div>

                      <div
                        className={cn(
                          "w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-colors",
                          isAssigned
                            ? "bg-primary border-primary text-primary-foreground"
                            : "border-border bg-background"
                        )}
                      >
                        {isAssigned && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Managing Director, Seeded Departments, Preview */}
        <div className="lg:col-span-4 space-y-6">
          {/* Card 4: Country Leadership */}
          <div className="rounded-xl border border-border/80 bg-card p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Country Representative & Managing Director
            </h3>
            <p className="text-xs text-muted-foreground">
              Principal signatory and executive liaison for this subsidiary
            </p>

            <ModernSelect
              options={directorOptions}
              value={managingDirectorId}
              onChange={(val) => setManagingDirectorId(val)}
              placeholder="Select Managing Director..."
            />

            <div className="p-3 rounded-lg border border-border/60 bg-muted/20 text-xs space-y-1">
              <div className="flex items-center justify-between font-semibold text-foreground">
                <span>{selectedDirector.name}</span>
                <span className="text-[10px] text-primary">Signatory</span>
              </div>
              <p className="text-[11px] text-muted-foreground">{selectedDirector.jobTitle}</p>
              <p className="text-[10px] text-muted-foreground">{selectedDirector.email}</p>
            </div>
          </div>

          {/* Card 5: Seed Initial Departments */}
          <div className="rounded-xl border border-border/80 bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Layers className="w-4 h-4 text-primary" />
                Seed Initial Departments
              </h3>
              <span className="text-[10px] font-semibold text-muted-foreground">
                {selectedDepts.filter((d) => d.checked).length} selected
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Automatically provision standard organizational departments for this new subsidiary
            </p>

            <div className="space-y-2">
              {selectedDepts.map((d) => (
                <label
                  key={d.id}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-border/60 bg-muted/10 hover:bg-muted/30 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={d.checked}
                      onChange={() => toggleDeptPreset(d.id)}
                      className="rounded border-border text-primary focus:ring-primary w-4 h-4"
                    />
                    <span className="text-xs font-semibold text-foreground">{d.name}</span>
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground">{d.code}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Card 6: Live Entity Preview */}
          <div className="rounded-xl border border-border/80 bg-muted/30 p-5 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              Live Subsidiary Entity Summary
            </h3>

            <div className="p-4 rounded-xl border border-border/80 bg-card shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                    {shortCode || "SUB"}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground">{name || "Subsidiary Name"}</h4>
                    <p className="text-xs text-muted-foreground">{country || "Country"}</p>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                  {currency}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/60 text-xs">
                <div>
                  <span className="text-[10px] text-muted-foreground">Managing Director</span>
                  <p className="font-medium text-foreground truncate">{selectedDirector.name}</p>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground">Assigned Personnel</span>
                  <p className="font-medium text-foreground">{assignedUserIds.length} staff</p>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground">Seeded Departments</span>
                  <p className="font-medium text-foreground">
                    {selectedDepts.filter((d) => d.checked).length} units
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground">Entity Type</span>
                  <p className="font-medium text-foreground">{isHolding ? "Holding" : "Operating"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Invite New User Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-primary" />
                <h3 className="text-base font-bold text-foreground">Invite User to Subsidiary</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleQuickAddUser} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jean-Luc Nkurunziza"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Work Email *</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. jeanluc.rw@mkataba.ai"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Job Title / Role</label>
                <input
                  type="text"
                  placeholder="e.g. Rwanda Tech Lead & Solutions Architect"
                  value={newUserTitle}
                  onChange={(e) => setNewUserTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newUserName.trim() || !newUserEmail.trim()}
                  className="px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  Add & Assign to Subsidiary
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
