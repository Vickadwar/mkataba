"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Users2,
  Mail,
  Key,
  ShieldCheck,
  Building,
  Phone,
  Briefcase,
  Lock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Clock,
  Sparkles,
  Layers,
  Laptop,
  Smartphone,
  Globe,
  Trash2,
  Edit3,
  ShieldAlert,
  Ban,
  UserCheck,
  Check,
  X,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Copy,
  LogOut,
  Fingerprint,
  Calendar,
  AlertCircle,
  Eye,
  EyeOff,
  UserX,
} from "lucide-react";
import { MOCK_USERS, User, MOCK_AGREEMENTS, Agreement } from "@/lib/mock-data";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { cn } from "@/lib/utils";

// Department Options for editing
const EDIT_DEPARTMENT_OPTIONS: SelectOption[] = [
  { value: "Legal & General Counsel", label: "Legal & General Counsel" },
  { value: "Procurement & Sourcing", label: "Procurement & Sourcing" },
  { value: "Finance & Operations", label: "Finance & Operations" },
  { value: "Human Resources", label: "Human Resources (Restricted Vault)" },
  { value: "Engineering & IT", label: "Engineering & IT" },
  { value: "Commercial Sales", label: "Commercial Sales & Deal Desk" },
];

// Role Profile Options
const EDIT_ROLE_OPTIONS: SelectOption[] = [
  {
    value: "legal_counsel",
    label: "Senior Legal Counsel",
    description: "Can author, redline, approve, and execute high-value contracts",
    badge: "Full CLM",
  },
  {
    value: "procurement",
    label: "Procurement Specialist",
    description: "Vendor intake requisitions, sourcing tenders, and SOW management",
    badge: "Sourcing",
  },
  {
    value: "cfo",
    label: "Chief Financial Officer",
    description: "Statutory delegation of authority executive signatory",
    badge: "Signatory",
  },
  {
    value: "hr_director",
    label: "VP of Human Resources",
    description: "Confidential employment contracts and IP assignment vault",
    badge: "HR Vault",
  },
  {
    value: "contract_manager",
    label: "Deal Desk Manager",
    description: "Commercial sales contracts, addenda, and partner NDAs",
    badge: "Commercial",
  },
  {
    value: "auditor",
    label: "Security Auditor",
    description: "Read-only access to audit logs and retention archives",
    badge: "Audit Only",
  },
];

interface MockSession {
  id: string;
  tokenPreview: string;
  device: string;
  browser: string;
  ipAddress: string;
  location: string;
  lastActive: string;
  expiresAt: string;
  rememberDevice: boolean;
  isCurrent: boolean;
}

export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const userId = params?.id as string;

  // Find user or fallback to first mock user
  const initialUser = React.useMemo(() => {
    return MOCK_USERS.find((u) => u.id === userId) || {
      id: userId || "usr-01",
      name: "Amina Al-Mansoor",
      email: "amina.legal@mkataba.ai",
      jobTitle: "Senior Legal Counsel & Head of Governance",
      role: "legal_counsel",
      roleProfile: "Senior Legal Counsel",
      department: "Legal & General Counsel",
      status: "active" as const,
      twoFactorEnabled: true,
      mustResetPassword: false,
      phoneNumber: "+254 722 100 200",
      lastActive: "Active Now",
      assignedContractsCount: 14,
      sessionsCount: 3,
      createdAt: "2024-01-15",
      directPermissions: [
        "agreements:create",
        "agreements:approve",
        "agreements:redline",
        "signatures:execute",
        "clauses:publish",
      ],
    };
  }, [userId]);

  const [user, setUser] = React.useState<User>(initialUser);
  const [activeTab, setActiveTab] = React.useState<"profile" | "rbac" | "sessions" | "contracts" | "audit">("profile");

  // Notifications / feedback toasts
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // --------------------------------------------------------------------------
  // ACTIVE SESSIONS STATE (Guided by `sessions` table in `src/db/schema/auth.ts`)
  // --------------------------------------------------------------------------
  const [sessionsList, setSessionsList] = React.useState<MockSession[]>([
    {
      id: "sess-01",
      tokenPreview: "mkt_tok_928f...39c1",
      device: "MacBook Pro 16\" (M3 Max)",
      browser: "Chrome 124.0 (macOS)",
      ipAddress: "197.232.84.10",
      location: "Nairobi, Kenya",
      lastActive: "Active Now (Current Session)",
      expiresAt: "2026-11-28",
      rememberDevice: true,
      isCurrent: true,
    },
    {
      id: "sess-02",
      tokenPreview: "mkt_tok_471b...88aa",
      device: "iPhone 15 Pro Max",
      browser: "Mkataba Mobile Native App",
      ipAddress: "102.134.12.5",
      location: "Mombasa, Kenya",
      lastActive: "2 hours ago",
      expiresAt: "2026-11-25",
      rememberDevice: true,
      isCurrent: false,
    },
    {
      id: "sess-03",
      tokenPreview: "mkt_tok_110a...62d4",
      device: "Dell XPS 15 (Windows 11)",
      browser: "Edge 123.0 (Corporate VPN)",
      ipAddress: "41.89.20.14",
      location: "Nairobi HQ, Kenya",
      lastActive: "Yesterday at 18:40",
      expiresAt: "2026-11-04",
      rememberDevice: false,
      isCurrent: false,
    },
  ]);

  const handleRevokeSession = (sessionId: string) => {
    setSessionsList((prev) => prev.filter((s) => s.id !== sessionId));
    setUser((prev) => ({ ...prev, sessionsCount: Math.max(0, prev.sessionsCount - 1) }));
    showToast("Session token revoked and terminated immediately.");
  };

  const handleRevokeAllOtherSessions = () => {
    setSessionsList((prev) => prev.filter((s) => s.isCurrent));
    setUser((prev) => ({ ...prev, sessionsCount: 1 }));
    showToast("All secondary multi-device sessions have been purged.");
  };

  // --------------------------------------------------------------------------
  // CRUD MODALS STATE
  // --------------------------------------------------------------------------
  const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = React.useState(false);
  const [isStatusModalOpen, setIsStatusModalOpen] = React.useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = React.useState(false);

  // Edit form state
  const [editName, setEditName] = React.useState(user.name);
  const [editEmail, setEditEmail] = React.useState(user.email);
  const [editJobTitle, setEditJobTitle] = React.useState(user.jobTitle);
  const [editDept, setEditDept] = React.useState(user.department);
  const [editPhone, setEditPhone] = React.useState(user.phoneNumber);
  const [editRole, setEditRole] = React.useState(user.role);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const roleOpt = EDIT_ROLE_OPTIONS.find((r) => r.value === editRole);
    setUser((prev) => ({
      ...prev,
      name: editName,
      email: editEmail,
      jobTitle: editJobTitle,
      department: editDept,
      phoneNumber: editPhone,
      role: editRole,
      roleProfile: roleOpt ? roleOpt.label : prev.roleProfile,
    }));
    setIsEditModalOpen(false);
    showToast("User identity profile updated successfully.");
  };

  // Password reset modal state
  const [resetType, setResetType] = React.useState<"email_token" | "direct_temp">("direct_temp");
  const [tempPassword, setTempPassword] = React.useState("Mkataba2026!Temp");
  const [enforceFirstLoginReset, setEnforceFirstLoginReset] = React.useState(true);
  const [showPassword, setShowPassword] = React.useState(false);

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUser((prev) => ({
      ...prev,
      mustResetPassword: enforceFirstLoginReset,
    }));
    setIsPasswordModalOpen(false);
    showToast(
      resetType === "email_token"
        ? `Encrypted password reset token dispatched to ${user.email}.`
        : `Temporary credentials set. Force reset on next login: ${enforceFirstLoginReset ? "Enabled" : "Disabled"}.`
    );
  };

  // Account status modal state
  const [newStatus, setNewStatus] = React.useState<User["status"]>(user.status);
  const [statusReason, setStatusReason] = React.useState("");

  const handleUpdateStatus = (e: React.FormEvent) => {
    e.preventDefault();
    setUser((prev) => ({
      ...prev,
      status: newStatus,
    }));
    setIsStatusModalOpen(false);
    showToast(`Account status updated to: ${newStatus.toUpperCase()}`);
  };

  // Delete User
  const handleDeleteUser = () => {
    setIsDeleteModalOpen(false);
    showToast(`Account ${user.name} has been soft-deleted and access revoked.`);
    setTimeout(() => {
      router.push("/users");
    }, 1000);
  };

  // Copy helper
  const [copiedId, setCopiedId] = React.useState(false);
  const copyUserId = () => {
    navigator.clipboard.writeText(user.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  // Associated contracts for this user (or contracts in same department)
  const userContracts: Agreement[] = React.useMemo(() => {
    return MOCK_AGREEMENTS.filter(
      (a) =>
        a.assignedOwner.toLowerCase().includes(user.name.split(" ")[0].toLowerCase()) ||
        a.department.toLowerCase().includes(user.department.split(" ")[0].toLowerCase())
    );
  }, [user]);

  // Direct permissions state
  const [selectedPermissions, setSelectedPermissions] = React.useState<string[]>(user.directPermissions);
  const togglePermission = (perm: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-foreground text-background px-4 py-3 shadow-2xl flex items-center gap-2.5 text-xs font-bold border border-border animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="ml-2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* =========================================================================
          TOP BREADCRUMB & PRIMARY ACTION BAR
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-1">
          <Link
            href="/users"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Users & RBAC Directory</span>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              {user.name}
            </h1>
            <button
              onClick={copyUserId}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground hover:text-foreground bg-muted/60 hover:bg-muted px-2 py-0.5 rounded-md transition-colors"
              title="Copy User UUID"
            >
              <span>{user.id}</span>
              {copiedId ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
            </button>
          </div>
        </div>

        {/* Top Action Buttons (CRUD) */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Edit Profile Button */}
          <button
            type="button"
            onClick={() => setIsEditModalOpen(true)}
            className="rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-foreground hover:bg-muted transition-colors shadow-2xs flex items-center gap-1.5"
          >
            <Edit3 className="size-3.5 text-primary" />
            <span>Edit Profile</span>
          </button>

          {/* Reset Password Button */}
          <button
            type="button"
            onClick={() => setIsPasswordModalOpen(true)}
            className="rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-foreground hover:bg-muted transition-colors shadow-2xs flex items-center gap-1.5"
          >
            <Key className="size-3.5 text-amber-500" />
            <span>Reset Password</span>
          </button>

          {/* Account Status / Suspend */}
          <button
            type="button"
            onClick={() => setIsStatusModalOpen(true)}
            className={cn(
              "rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors shadow-2xs flex items-center gap-1.5",
              user.status === "active"
                ? "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20"
                : "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20"
            )}
          >
            {user.status === "active" ? (
              <>
                <Ban className="size-3.5" />
                <span>Suspend / Ban</span>
              </>
            ) : (
              <>
                <UserCheck className="size-3.5" />
                <span>Reactivate User</span>
              </>
            )}
          </button>

          {/* Soft Delete */}
          <button
            type="button"
            onClick={() => setIsDeleteModalOpen(true)}
            className="rounded-xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs font-bold text-destructive hover:bg-destructive/20 transition-colors shadow-2xs flex items-center gap-1.5"
            title="Delete or Purge Member"
          >
            <Trash2 className="size-3.5" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          HERO PROFILE SUMMARY CARD
         ========================================================================= */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            {/* Avatar with Initials */}
            <div className="relative">
              <div className="size-16 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-black text-xl shadow-inner">
                {user.name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")}
              </div>
              <span
                className={cn(
                  "absolute -bottom-1 -right-1 size-4 rounded-full border-2 border-card",
                  user.status === "active"
                    ? "bg-emerald-500"
                    : user.status === "invited"
                    ? "bg-sky-500"
                    : "bg-destructive"
                )}
              />
            </div>

            {/* Profile Info */}
            <div className="space-y-1">
              <div className="flex items-center flex-wrap gap-2">
                <h2 className="text-xl font-bold text-foreground">{user.name}</h2>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                    user.status === "active" && "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
                    user.status === "invited" && "bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20",
                    user.status === "suspended" && "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20",
                    user.status === "banned" && "bg-destructive/10 text-destructive border border-destructive/20"
                  )}
                >
                  {user.status}
                </span>

                {user.twoFactorEnabled ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold">
                    <ShieldCheck className="size-3" />
                    <span>2FA Enforced (TOTP)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold">
                    <AlertTriangle className="size-3" />
                    <span>2FA Not Enrolled</span>
                  </span>
                )}

                {user.mustResetPassword && (
                  <span className="rounded-full bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold">
                    Must Reset Password on Login
                  </span>
                )}
              </div>

              <div className="text-xs text-muted-foreground flex items-center flex-wrap gap-3 font-medium">
                <span className="text-foreground font-semibold">{user.jobTitle}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Building className="size-3 text-muted-foreground" />
                  {user.department}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Mail className="size-3 text-muted-foreground" />
                  {user.email}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Phone className="size-3 text-muted-foreground" />
                  {user.phoneNumber}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Impersonation / Active Status summary */}
          <div className="flex items-center gap-2 border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6 text-xs text-muted-foreground">
            <div>
              <div className="text-[11px] font-semibold">Current State</div>
              <div className="font-bold text-foreground text-sm flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                {user.lastActive}
              </div>
              <div className="text-[10px]">Joined {user.createdAt}</div>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          EXECUTIVE KPI SUMMARY METRIC STRIP
         ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Assigned Contracts</span>
            <FileText className="size-3.5 text-primary" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {userContracts.length || user.assignedContractsCount} Documents
          </div>
          <div className="text-[11px] text-muted-foreground">Active legal & procurement files</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Active Web Sessions</span>
            <Laptop className="size-3.5 text-sky-500" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {sessionsList.length} Connected Devices
          </div>
          <div className="text-[11px] text-muted-foreground">Logged in via Supabase Better Auth</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Role Profile</span>
            <Layers className="size-3.5 text-emerald-500" />
          </div>
          <div className="text-base font-black text-foreground truncate">
            {user.roleProfile}
          </div>
          <div className="text-[11px] text-muted-foreground">Composite SAP/Frappe profile tier</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Direct Permissions</span>
            <ShieldCheck className="size-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {selectedPermissions.length} Capabilities
          </div>
          <div className="text-[11px] text-muted-foreground">Granular operational flags granted</div>
        </div>
      </div>

      {/* =========================================================================
          TAB NAVIGATION
         ========================================================================= */}
      <div className="flex items-center gap-1 border-b border-border text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={cn(
            "px-4 py-2.5 border-b-2 transition-colors flex items-center gap-2",
            activeTab === "profile"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Briefcase className="size-3.5" />
          <span>Profile & Identity</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("rbac")}
          className={cn(
            "px-4 py-2.5 border-b-2 transition-colors flex items-center gap-2",
            activeTab === "rbac"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Layers className="size-3.5" />
          <span>Enterprise IAM & Permissions</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("sessions")}
          className={cn(
            "px-4 py-2.5 border-b-2 transition-colors flex items-center gap-2",
            activeTab === "sessions"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Laptop className="size-3.5" />
          <span>Active Sessions ({sessionsList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("contracts")}
          className={cn(
            "px-4 py-2.5 border-b-2 transition-colors flex items-center gap-2",
            activeTab === "contracts"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <FileText className="size-3.5" />
          <span>Assigned Contracts ({userContracts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("audit")}
          className={cn(
            "px-4 py-2.5 border-b-2 transition-colors flex items-center gap-2",
            activeTab === "audit"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Clock className="size-3.5" />
          <span>Audit Trail & Security</span>
        </button>
      </div>

      {/* =========================================================================
          TAB 1: PROFILE & IDENTITY
         ========================================================================= */}
      {activeTab === "profile" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-in fade-in duration-150">
          {/* Identity Dossier */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Briefcase className="size-4 text-primary" />
                <span>Corporate Identity & Contact</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
              >
                <Edit3 className="size-3" />
                <span>Modify</span>
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-muted-foreground font-semibold">Full Legal Name</dt>
                <dd className="font-bold text-foreground text-sm mt-0.5">{user.name}</dd>
              </div>

              <div>
                <dt className="text-muted-foreground font-semibold">Corporate Email</dt>
                <dd className="font-bold text-foreground text-sm mt-0.5 flex items-center gap-1.5">
                  <span>{user.email}</span>
                  <span title="Email Verified">
                    <CheckCircle2 className="size-3.5 text-emerald-500" />
                  </span>
                </dd>
              </div>

              <div>
                <dt className="text-muted-foreground font-semibold">Official Job Title</dt>
                <dd className="font-semibold text-foreground mt-0.5">{user.jobTitle}</dd>
              </div>

              <div>
                <dt className="text-muted-foreground font-semibold">Assigned Department</dt>
                <dd className="font-semibold text-foreground mt-0.5">{user.department}</dd>
              </div>

              <div>
                <dt className="text-muted-foreground font-semibold">Corporate Phone</dt>
                <dd className="font-semibold text-foreground mt-0.5">{user.phoneNumber}</dd>
              </div>

              <div>
                <dt className="text-muted-foreground font-semibold">Account UUID</dt>
                <dd className="font-mono text-muted-foreground mt-0.5 text-[11px] truncate">{user.id}</dd>
              </div>
            </dl>
          </div>

          {/* Security & Credential Posture */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Lock className="size-4 text-primary" />
                <span>Security & Credential Posture</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(true)}
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
              >
                <Key className="size-3" />
                <span>Credentials</span>
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border">
                <div>
                  <div className="font-bold text-foreground">Two-Factor Authentication (TOTP)</div>
                  <div className="text-[11px] text-muted-foreground">
                    {user.twoFactorEnabled
                      ? "Enforced with Google / Microsoft Authenticator app."
                      : "User has not yet scanned RFC 6238 QR code."}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUser((prev) => ({ ...prev, twoFactorEnabled: !prev.twoFactorEnabled }));
                    showToast(user.twoFactorEnabled ? "2FA disabled for user." : "2FA enforced for user.");
                  }}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-bold transition-colors",
                    user.twoFactorEnabled
                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                      : "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                  )}
                >
                  {user.twoFactorEnabled ? "Enforced" : "Enforce Now"}
                </button>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border">
                <div>
                  <div className="font-bold text-foreground">Password Reset Rule</div>
                  <div className="text-[11px] text-muted-foreground">
                    {user.mustResetPassword
                      ? "User will be forced to change password upon next login."
                      : "Standard credential active. No reset pending."}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUser((prev) => ({ ...prev, mustResetPassword: !prev.mustResetPassword }));
                    showToast(
                      user.mustResetPassword
                        ? "Must reset password requirement cleared."
                        : "Must reset password flag set to TRUE."
                    );
                  }}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-bold transition-colors",
                    user.mustResetPassword
                      ? "bg-rose-500/10 text-rose-600 border border-rose-500/20"
                      : "bg-muted text-muted-foreground border border-border"
                  )}
                >
                  {user.mustResetPassword ? "Flag Active" : "Force Reset"}
                </button>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border">
                <div>
                  <div className="font-bold text-foreground">Account Status Governance</div>
                  <div className="text-[11px] text-muted-foreground">
                    Current account status: <strong className="capitalize">{user.status}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsStatusModalOpen(true)}
                  className="rounded-lg bg-card border border-border px-2.5 py-1 text-xs font-bold hover:bg-muted transition-colors"
                >
                  Change Status
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: ENTERPRISE IAM & PERMISSIONS (SAP/Frappe Style)
         ========================================================================= */}
      {activeTab === "rbac" && (
        <div className="space-y-5 animate-in fade-in duration-150">
          {/* Composite Role Profile Selector */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-4">
            <div className="border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Layers className="size-4 text-primary" />
                <span>Assigned Role Profile (Composite Role)</span>
              </h3>
              <p className="text-xs text-muted-foreground">
                Mkataba bundles granular permissions into composite role profiles modeled after SAP NetWeaver PFCG and Frappe Role Profiles.
              </p>
            </div>

            <div className="max-w-md">
              <label className="text-xs font-bold text-foreground block mb-1.5">
                Composite Role Assignment
              </label>
              <ModernSelect
                value={user.role}
                onChange={(val) => {
                  const opt = EDIT_ROLE_OPTIONS.find((r) => r.value === val);
                  setUser((prev) => ({
                    ...prev,
                    role: val,
                    roleProfile: opt ? opt.label : prev.roleProfile,
                  }));
                  showToast(`Role profile updated to ${opt?.label}`);
                }}
                options={EDIT_ROLE_OPTIONS}
              />
            </div>
          </div>

          {/* Module Access Profiles (Frappe Module Profile style) */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-4">
            <div className="border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Globe className="size-4 text-primary" />
                <span>Module Work Center Gates (`module_profiles`)</span>
              </h3>
              <p className="text-xs text-muted-foreground">
                Enables or restricts whole workspace desks (e.g. Legal Vault, Sourcing, Deal Desk, Financial Approval, Audit).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { title: "Core CLM & Contracts Desk", active: true, desc: "Author, view, search, and manage legal agreements" },
                { title: "Procurement & Sourcing Desk", active: user.department.includes("Procurement") || user.role === "procurement", desc: "Vendor intake, requisition approvals, and purchase orders" },
                { title: "Deal Desk & Commercial Addenda", active: user.department.includes("Commercial") || user.role === "contract_manager", desc: "Sales quotes, partner amendments, and NDAs" },
                { title: "Executive Signatory Gate", active: user.role === "cfo" || user.role === "legal_counsel", desc: "Delegation of authority digital signing and certificate issuance" },
                { title: "Restricted HR Agreements Vault", active: user.department.includes("Human Resources") || user.role === "hr_director", desc: "Confidential employee contracts, offer letters, and non-competes" },
                { title: "Security, Retention & Audit Archive", active: user.role === "auditor" || user.role === "legal_counsel", desc: "Immutable audit logs, retention certificates, and statutory exports" },
              ].map((mod, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "p-3.5 rounded-xl border space-y-1 transition-all",
                    mod.active
                      ? "bg-primary/5 border-primary/30"
                      : "bg-muted/20 border-border opacity-60"
                  )}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-foreground">
                    <span>{mod.title}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.2 text-[9px] font-bold",
                        mod.active
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {mod.active ? "Granted" : "Restricted"}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">{mod.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Granular Direct Capability Permissions */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-4">
            <div className="border-b border-border pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <ShieldCheck className="size-4 text-primary" />
                  <span>Granular Direct Capability Overrides</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Direct operational flags assigned to this user in addition to their composite role.
                </p>
              </div>
              <button
                type="button"
                onClick={() => showToast("Direct capability overrides saved.")}
                className="rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-2xs"
              >
                Save Overrides
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {[
                { key: "agreements:create", label: "Create New Contracts" },
                { key: "agreements:redline", label: "Redline & Negotiate" },
                { key: "agreements:approve", label: "Standard Approval Gate" },
                { key: "agreements:approve_high_value", label: "High Value Approval (> $1M)" },
                { key: "signatures:execute", label: "Execute Electronic Signature" },
                { key: "clauses:publish", label: "Publish to Clause Library" },
                { key: "parties:create", label: "Create Counterparties" },
                { key: "financials:manage", label: "Financial Ledger Access" },
                { key: "audit:export", label: "Export Regulatory Audit Logs" },
              ].map((perm) => {
                const isChecked = selectedPermissions.includes(perm.key);
                return (
                  <label
                    key={perm.key}
                    onClick={() => togglePermission(perm.key)}
                    className={cn(
                      "flex items-center gap-2.5 p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors select-none",
                      isChecked
                        ? "border-primary bg-primary/5 text-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-muted/40"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}} // Handled by label click
                      className="size-4 rounded text-primary focus:ring-primary accent-primary"
                    />
                    <span>{perm.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: ACTIVE MULTI-DEVICE SESSIONS (`sessions` table)
         ========================================================================= */}
      {activeTab === "sessions" && (
        <div className="space-y-5 animate-in fade-in duration-150">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Laptop className="size-4 text-primary" />
                  <span>Active Device Sessions Governance (`sessions` table)</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Real-time multi-device sessions with IP geolocation, user agent fingerprinting, and device trust flags.
                </p>
              </div>

              {sessionsList.length > 1 && (
                <button
                  type="button"
                  onClick={handleRevokeAllOtherSessions}
                  className="rounded-xl border border-destructive/20 bg-destructive/10 px-3.5 py-1.5 text-xs font-bold text-destructive hover:bg-destructive/20 transition-colors shadow-2xs self-start sm:self-auto flex items-center gap-1.5"
                >
                  <LogOut className="size-3.5" />
                  <span>Revoke All Other Sessions</span>
                </button>
              )}
            </div>

            {/* Sessions Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-2.5">Device & User Agent</th>
                    <th className="px-4 py-2.5">IP Address & Geo</th>
                    <th className="px-4 py-2.5">Session Token</th>
                    <th className="px-4 py-2.5">Device Trust</th>
                    <th className="px-4 py-2.5">Last Active</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-medium">
                  {sessionsList.map((s) => (
                    <tr key={s.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {s.device.includes("iPhone") ? (
                            <Smartphone className="size-4 text-sky-500 shrink-0" />
                          ) : (
                            <Laptop className="size-4 text-primary shrink-0" />
                          )}
                          <div>
                            <div className="font-bold text-foreground flex items-center gap-1.5">
                              <span>{s.device}</span>
                              {s.isCurrent && (
                                <span className="rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-1.5 py-0.2 text-[9px] font-bold">
                                  Current
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-muted-foreground">{s.browser}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-mono text-foreground font-semibold">{s.ipAddress}</div>
                        <div className="text-[11px] text-muted-foreground">{s.location}</div>
                      </td>

                      <td className="px-4 py-3">
                        <span className="font-mono text-[11px] text-muted-foreground bg-muted/60 px-2 py-0.5 rounded">
                          {s.tokenPreview}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        {s.rememberDevice ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            <ShieldCheck className="size-3" />
                            <span>Trusted 30-Day Device</span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-muted-foreground">Standard Session</span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-semibold text-foreground">{s.lastActive}</div>
                        <div className="text-[10px] text-muted-foreground">Expires {s.expiresAt}</div>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRevokeSession(s.id)}
                          className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold text-destructive hover:bg-destructive/10 hover:border-destructive/30 transition-colors"
                        >
                          Revoke
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: ASSIGNED CONTRACTS DOSSIER
         ========================================================================= */}
      {activeTab === "contracts" && (
        <div className="space-y-5 animate-in fade-in duration-150">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <FileText className="size-4 text-primary" />
                  <span>Contracts Owned or Scoped to {user.name}</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Directly assigned agreements, SOWs, and NDAs managed under this member&apos;s governance.
                </p>
              </div>

              <Link
                href="/contracts/new"
                className="rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-2xs"
              >
                + New Contract
              </Link>
            </div>

            {userContracts.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <FileText className="size-8 mx-auto mb-2 text-muted-foreground/60" />
                <div className="font-bold text-foreground">No assigned contracts yet</div>
                <div className="text-xs">Contracts assigned to this member will appear here.</div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
                    <tr>
                      <th className="px-4 py-2.5">Contract Title & Ref</th>
                      <th className="px-4 py-2.5">Counterparty</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Value (KES)</th>
                      <th className="px-4 py-2.5">Expiration</th>
                      <th className="px-4 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-medium">
                    {userContracts.map((c) => (
                      <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <Link
                            href={`/contracts/${c.id}`}
                            className="font-bold text-foreground hover:text-primary transition-colors flex items-center gap-1.5"
                          >
                            <span>{c.title}</span>
                            <ExternalLink className="size-3 text-muted-foreground" />
                          </Link>
                          <div className="text-[11px] text-muted-foreground font-mono">{c.contractNumber}</div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-semibold text-foreground">{c.counterpartyName}</div>
                          <div className="text-[11px] text-muted-foreground">{c.department}</div>
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize",
                              c.status === "active" && "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
                              c.status === "pending_signature" && "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20",
                              c.status === "negotiation" && "bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20",
                              c.status === "expiring_soon" && "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                            )}
                          >
                            {c.status.replace("_", " ")}
                          </span>
                        </td>

                        <td className="px-4 py-3 font-mono font-bold text-foreground">
                          {c.currency} {c.value.toLocaleString()}
                        </td>

                        <td className="px-4 py-3 font-semibold text-foreground">
                          {c.expirationDate}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/contracts/${c.id}`}
                            className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground hover:bg-muted transition-colors inline-block"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 5: AUDIT TRAIL & SECURITY EVENTS
         ========================================================================= */}
      {activeTab === "audit" && (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-4 animate-in fade-in duration-150">
          <div className="border-b border-border pb-3">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Clock className="size-4 text-primary" />
              <span>Immutable Identity & Access Audit Trail</span>
            </h3>
            <p className="text-xs text-muted-foreground">
              Every authentication, token issuance, role modification, and credential reset is cryptographically recorded.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                event: "Successful 2FA TOTP Authentication",
                actor: user.email,
                ip: "197.232.84.10",
                device: "Chrome 124 on macOS",
                time: "Today at 10:14 AM",
                icon: ShieldCheck,
                color: "text-emerald-500",
              },
              {
                event: "Executed Electronic Signature on MKT-2026-001",
                actor: user.name,
                ip: "197.232.84.10",
                device: "Desktop Browser",
                time: "Yesterday at 16:32",
                icon: FileText,
                color: "text-primary",
              },
              {
                event: "Remember Device 30-Day Certificate Generated",
                actor: "System Auth Gate",
                ip: "102.134.12.5",
                device: "Mkataba Mobile Native App",
                time: "2026-10-25 09:20",
                icon: Laptop,
                color: "text-sky-500",
              },
              {
                event: "Assigned Composite Role: Senior Legal Counsel",
                actor: "Admin (System Superuser)",
                ip: "127.0.0.1",
                device: "Admin IAM Console",
                time: "2026-01-15 08:00",
                icon: Layers,
                color: "text-amber-500",
              },
            ].map((entry, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 p-3.5 rounded-xl border border-border bg-muted/20 hover:bg-muted/40 transition-colors text-xs"
              >
                <entry.icon className={cn("size-4 shrink-0 mt-0.5", entry.color)} />
                <div className="flex-1 space-y-0.5">
                  <div className="font-bold text-foreground flex items-center justify-between">
                    <span>{entry.event}</span>
                    <span className="text-[11px] text-muted-foreground font-normal">{entry.time}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                    <span>Actor: <strong className="text-foreground">{entry.actor}</strong></span>
                    <span>•</span>
                    <span className="font-mono">IP: {entry.ip}</span>
                    <span>•</span>
                    <span>{entry.device}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          CRUD MODAL 1: EDIT PROFILE MODAL
         ========================================================================= */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Edit3 className="size-4 text-primary" />
                <span>Edit User Identity Dossier</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-foreground block">Full Legal Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-foreground font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground block">Corporate Work Email</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-foreground font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground block">Official Job Title</label>
                <input
                  type="text"
                  required
                  value={editJobTitle}
                  onChange={(e) => setEditJobTitle(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-foreground font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground block">Department Scoping</label>
                <ModernSelect
                  value={editDept}
                  onChange={setEditDept}
                  options={EDIT_DEPARTMENT_OPTIONS}
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground block">Corporate Phone</label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-foreground font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-bold text-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
                >
                  Save Profile Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          CRUD MODAL 2: RESET PASSWORD / FORCE PASSWORD RULE
         ========================================================================= */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Key className="size-4 text-amber-500" />
                <span>Reset Credentials & First Login Policy</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleResetPasswordSubmit} className="space-y-4 text-xs">
              {/* Reset Mode Selector */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setResetType("direct_temp")}
                  className={cn(
                    "p-3 rounded-xl border text-left space-y-1 transition-all",
                    resetType === "direct_temp"
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "border-border bg-card hover:bg-muted/40"
                  )}
                >
                  <div className="font-bold text-foreground">Direct Temporary Password</div>
                  <div className="text-[11px] text-muted-foreground">Set password immediately in DB</div>
                </button>

                <button
                  type="button"
                  onClick={() => setResetType("email_token")}
                  className={cn(
                    "p-3 rounded-xl border text-left space-y-1 transition-all",
                    resetType === "email_token"
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "border-border bg-card hover:bg-muted/40"
                  )}
                >
                  <div className="font-bold text-foreground">Email Security Token</div>
                  <div className="text-[11px] text-muted-foreground">Send reset link to user email</div>
                </button>
              </div>

              {resetType === "direct_temp" && (
                <div className="space-y-1.5 p-3.5 rounded-xl border border-border bg-muted/20">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-foreground block">
                      New Temporary Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
                        let gen = "";
                        for (let i = 0; i < 14; i++) gen += chars.charAt(Math.floor(Math.random() * chars.length));
                        setTempPassword(gen);
                      }}
                      className="text-[11px] text-primary font-bold hover:underline flex items-center gap-1"
                    >
                      <RefreshCw className="size-3" />
                      <span>Generate Strong</span>
                    </button>
                  </div>

                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={tempPassword}
                      onChange={(e) => setTempPassword(e.target.value)}
                      className="w-full rounded-xl border border-input bg-background pl-3.5 pr-10 py-2 font-mono text-xs text-foreground font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                  </div>
                </div>
              )}

              {/* Must Reset Password Enforcement Toggle */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enforceFirstLoginReset}
                  onChange={(e) => setEnforceFirstLoginReset(e.target.checked)}
                  className="size-4 mt-0.5 rounded text-amber-600 focus:ring-amber-500 accent-amber-600"
                />
                <div>
                  <div className="font-bold text-foreground">
                    Enforce Mandatory Password Change on Next Login
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Sets `must_reset_password = true` in the DB. User cannot access any contracts until they set their own confidential password.
                  </div>
                </div>
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-bold text-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
                >
                  Apply Password Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          CRUD MODAL 3: STATUS / SUSPENSION MODAL
         ========================================================================= */}
      {isStatusModalOpen && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <ShieldAlert className="size-4 text-amber-500" />
                <span>Account Access Status Governance</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsStatusModalOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateStatus} className="space-y-4 text-xs">
              <div className="space-y-2">
                <label className="font-bold text-foreground block">Select Status State</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["active", "suspended", "banned", "invited"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setNewStatus(st)}
                      className={cn(
                        "p-2.5 rounded-xl border text-center font-bold capitalize transition-all",
                        newStatus === st
                          ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                          : "border-border bg-card text-muted-foreground hover:bg-muted/40"
                      )}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground block">Reason for Status Change</label>
                <textarea
                  rows={3}
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  placeholder="e.g. Temporary leave of absence, statutory audit hold, or department transfer..."
                  className="w-full rounded-xl border border-input bg-background p-3 text-foreground font-medium outline-none focus:border-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsStatusModalOpen(false)}
                  className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-bold text-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
                >
                  Confirm Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          CRUD MODAL 4: DELETE CONFIRMATION MODAL
         ========================================================================= */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-destructive/30 bg-card p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-destructive">
              <div className="size-10 rounded-xl bg-destructive/10 flex items-center justify-center shrink-0">
                <Trash2 className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-bold">Soft-Delete Team Member</h3>
                <p className="text-xs text-muted-foreground">This action will deactivate access and revoke sessions.</p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Are you sure you want to remove <strong className="text-foreground">{user.name}</strong> ({user.email})? In accordance with corporate governance, historical contract redlines and signatures authored by this user will remain preserved in the immutable audit log.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-bold text-foreground hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteUser}
                className="rounded-xl bg-destructive px-4 py-2 text-xs font-bold text-destructive-foreground hover:bg-destructive/90 transition-all shadow-sm"
              >
                Confirm Deletion
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
