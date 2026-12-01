"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Users2,
  CalendarDays,
  Sparkles,
  Search,
  Bell,
  Plus,
  ChevronDown,
  Layers,
  ChevronRight,
  Menu,
  X,
  ShieldAlert,
  ArrowUpRight,
  LogOut,
  SlidersHorizontal,
  CheckCircle2,
  FileSignature,
  ScanLine,
  BookOpen,
  Building,
  Copyright,
  Settings,
  PenTool,
  UploadCloud,
  FileUp,
  ClipboardCheck,
  Inbox,
  ShieldCheck,
  GitFork,
  Network,
  BarChart3,
  ArrowRight,
  Building2,
  Check,
  Globe,
  FileCheck2,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ModernSelect } from "@/components/ui/modern-select";
import { ModernDatePicker } from "@/components/ui/modern-date-picker";
import { AppFeedbackProvider } from "@/components/ui/app-feedback";

/**
 * ============================================================================
 * ENTERPRISE NAVIGATION TAXONOMY (WORKDAY / SAP / IRONCLAD STANDARD)
 * ============================================================================
 * We group navigation into 4 logical, clean enterprise functional modules:
 * 1. Workspace: Day-to-day landing, action items, and full contract inventory.
 * 2. Contract Lifecycle: End-to-end CLM pipeline from Ingestion (Phase 1) to Milestones.
 * 3. Intelligence & Governance: Clause playbooks, counterparty intelligence, AI, audit & reports.
 * 4. System Administration: Enterprise user management (RBAC), integrations, and system settings.
 *
 * Each group supports collapsible submenus so the user can keep the workspace
 * compact and free from vertical scrolling.
 */
interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
}

interface NavGroup {
  id: string;
  category: string;
  items: NavItem[];
}

const NAVIGATION_GROUPS: NavGroup[] = [
  {
    id: "workspace",
    category: "Workspace",
    items: [
      { title: "Overview", href: "/overview", icon: LayoutDashboard },
      { title: "Action Inbox", href: "/inbox", icon: Inbox },
      { title: "Contracts", href: "/contracts", icon: FileText },
      { title: "Workflow Builder", href: "/workflows", icon: GitFork },
      { title: "Signatures", href: "/signatures", icon: FileSignature },
      { title: "Calendar", href: "/calendar", icon: CalendarDays },
      { title: "Counterparties", href: "/parties", icon: Building },
    ],
  },
  {
    id: "system",
    category: "Administration",
    items: [
      { title: "Organization", href: "/departments", icon: Building2 },
      { title: "Users & Access", href: "/users", icon: Users2 },
      { title: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [searchModalOpen, setSearchModalOpen] = React.useState(false);
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const [uploadModalOpen, setUploadModalOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [activeUser, setActiveUser] = React.useState<{
    id: string;
    name: string;
    email: string;
    jobTitle: string;
    roleProfileName: string;
    isAdmin: boolean;
    twoFactorEnabled: boolean;
  }>({
    id: "",
    name: "Loading...",
    email: "",
    jobTitle: "",
    roleProfileName: "",
    isAdmin: false,
    twoFactorEnabled: false,
  });
  const [holdingOrg, setHoldingOrg] = React.useState<{
    id: string;
    name: string;
    defaultCurrencyCode: string;
  } | null>(null);
  const [entityScope, setEntityScope] = React.useState<{
    type: "overall" | "entity";
    isLocked: boolean;
    entityId: string | null;
    entityName: string;
  }>({
    type: "overall",
    isLocked: false,
    entityId: null,
    entityName: "All Entities (Holding)",
  });
  const [availableEntities, setAvailableEntities] = React.useState<
    Array<{ id: string; name: string; currencyCode: string }>
  >([]);
  const [activeEntityId, setActiveEntityId] = React.useState<string>("ALL");

  // Global Upload Modal State
  const [selectedUploadFile, setSelectedUploadFile] = React.useState<File | null>(null);
  const [uploadMode, setUploadMode] = React.useState<"create_draft" | "executed_archive">("executed_archive");
  const [uploadingDoc, setUploadingDoc] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [uploadParams, setUploadParams] = React.useState({
    title: "",
    counterpartyName: "",
    value: "",
    currency: "KES",
    effectiveDate: new Date().toISOString().split("T")[0],
    expirationDate: new Date(Date.now() + 365 * 86400000).toISOString().split("T")[0],
    renewalNoticeDays: "60",
    department: "Legal & General Counsel",
  });
  const globalFileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/v1/auth/me", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          router.replace(`/auth/login?next=${encodeURIComponent(window.location.pathname || "/overview")}`);
          return null;
        }
        return res.json();
      })
      .then((json) => {
        if (!active || !json?.success || !json.data) return;
        const d = json.data;
        setActiveUser({
          id: d.user.id,
          name: d.user.name,
          email: d.user.email,
          jobTitle: d.user.jobTitle || d.user.roleProfileName || "Team Member",
          roleProfileName: d.user.roleProfileName || d.user.role,
          isAdmin: Boolean(d.user.isAdmin),
          twoFactorEnabled: Boolean(d.user.twoFactorEnabled),
        });
        if (d.holdingOrganization) {
          setHoldingOrg(d.holdingOrganization);
        }
        if (d.entityScope) {
          setEntityScope(d.entityScope);
        }
        if (Array.isArray(d.availableEntities)) {
          setAvailableEntities(d.availableEntities);
        }
        if (d.activeEntityId) {
          setActiveEntityId(d.activeEntityId);
        }
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    try {
      sessionStorage.clear();
    } catch {
      // Ignore
    }
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors
    }
    window.location.href = "/auth/login";
  };

  const handleSwitchEntity = async (nextEntityId: string) => {
    if (entityScope.isLocked) return;
    setActiveEntityId(nextEntityId);
    setSubsidiaryDropdownOpen(false);
    try {
      await fetch("/api/v1/auth/active-entity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entityId: nextEntityId }),
      });
      window.location.reload();
    } catch {
      // Ignore
    }
  };

  const handleGlobalUploadSubmit = async () => {
    if (!selectedUploadFile) {
      setUploadError("Please select a .PDF or .DOCX document first.");
      return;
    }

    setUploadingDoc(true);
    setUploadError(null);

    try {
      const fd = new FormData();
      fd.append("file", selectedUploadFile);
      fd.append("mode", uploadMode);
      fd.append("uploadedBy", activeUser.name);
      if (uploadParams.title.trim()) fd.append("title", uploadParams.title.trim());
      if (uploadParams.counterpartyName.trim()) fd.append("counterpartyName", uploadParams.counterpartyName.trim());
      if (uploadParams.value.trim()) fd.append("value", uploadParams.value.trim());
      if (uploadParams.currency) fd.append("currency", uploadParams.currency);
      if (uploadParams.effectiveDate) fd.append("effectiveDate", uploadParams.effectiveDate);
      if (uploadParams.expirationDate) fd.append("expirationDate", uploadParams.expirationDate);
      if (uploadParams.renewalNoticeDays) fd.append("renewalNoticeDays", uploadParams.renewalNoticeDays);
      if (uploadParams.department) fd.append("department", uploadParams.department);

      const res = await fetch("/api/poc/documents/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      setUploadingDoc(false);

      if (json?.success && json.agreement?.id) {
        setUploadModalOpen(false);
        setSelectedUploadFile(null);
        router.push(`/contracts/${json.agreement.id}?tab=document_viewer`);
        return;
      } else {
        setUploadError(json?.error?.message || "Failed to upload document.");
      }
    } catch {
      setUploadingDoc(false);
      setUploadError("Upload failed. Please try again.");
    }
  };

  const [subsidiaryDropdownOpen, setSubsidiaryDropdownOpen] = React.useState(false);
  const [liveNotifications, setLiveNotifications] = React.useState<any[]>([]);

  const activeEntityDisplay = React.useMemo(() => {
    if (entityScope.isLocked) {
      const match = availableEntities.find((e) => e.id === entityScope.entityId);
      return {
        label: match?.name || entityScope.entityName,
        currency: match?.currencyCode || "KES",
      };
    }
    if (activeEntityId === "ALL") {
      return {
        label: holdingOrg ? `${holdingOrg.name} (All Entities)` : "All Entities (Holding)",
        currency: holdingOrg?.defaultCurrencyCode || "USD",
      };
    }
    const match = availableEntities.find((e) => e.id === activeEntityId);
    return {
      label: match?.name || "Selected Entity",
      currency: match?.currencyCode || "KES",
    };
  }, [entityScope, activeEntityId, availableEntities, holdingOrg]);

  React.useEffect(() => {
    fetch("/api/v1/inbox")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          setLiveNotifications(json.data);
        }
      })
      .catch(() => { });
  }, [pathname]);

  // Enterprise collapsible navigation submenus state
  const [collapsedGroups, setCollapsedGroups] = React.useState<Record<string, boolean>>({});

  const toggleGroupCollapse = (groupId: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  // Keyboard shortcut for Cmd+K / Ctrl+K
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const getBreadcrumbTitle = () => {
    if (pathname.startsWith("/ingestion")) return "Phase 1: Contract Initiation & Multi-Source Ingestion";
    if (pathname.startsWith("/inbox")) return "Inbox & Action Center";
    if (pathname.startsWith("/audit")) return "Enterprise Audit Log & Chain of Custody";
    if (pathname.startsWith("/workflows")) return "Workflow Engine & Delegation of Authority";
    if (pathname.startsWith("/integrations")) return "Connected Integrations & Webhooks";
    if (pathname.startsWith("/users")) return "Users, Roles & Departmental RBAC";
    if (pathname.startsWith("/reports")) return "Executive Contract Intelligence & Reports";
    if (pathname.startsWith("/overview")) return "Executive Overview";
    if (pathname.startsWith("/contracts")) return "Master Contracts Repository";
    if (pathname.startsWith("/authoring")) return "Collaborative Drafts & Canvas";
    if (pathname.startsWith("/forms")) return "Departmental Forms & Intake Requisitions";
    if (pathname.startsWith("/signatures")) return "E-Signatures & Approval Pipeline";
    if (pathname.startsWith("/parser")) return "Document Parser & Visual OCR";
    if (pathname.startsWith("/templates")) return "Playbook & Clause Library";
    if (pathname.startsWith("/parties")) return "Counterparties Directory";
    if (pathname.startsWith("/calendar")) return "Contract Lifecycle Calendar";
    if (pathname.startsWith("/departments")) return "Organization Structure & Legal Entities";
    if (pathname.startsWith("/trademarks")) return "Trademarks & IP Portfolio";
    if (pathname.startsWith("/mkataba-ai")) return "Mkataba AI Copilot";
    if (pathname.startsWith("/settings")) return "Settings & Statutory Retention";
    return "Workspace";
  };

  return (
    <AppFeedbackProvider>
      <div className="flex h-screen w-full overflow-hidden bg-background">
        {/* =========================================================================
          CLICKUP-INSPIRED WORKSPACE SIDEBAR WITH COLLAPSIBLE SUBMENUS
         ========================================================================= */}
        <aside
          className={cn(
            "relative flex flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-200 z-30 shrink-0",
            sidebarOpen ? "w-56" : "w-14",
            "hidden md:flex"
          )}
        >
          {/* Workspace Header */}
          <div className="flex h-12 items-center justify-between px-3 border-b border-sidebar-border">
            <Link
              href="/overview"
              className="flex items-center gap-2 overflow-hidden group"
            >
              <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-xs shadow-2xs transition-transform group-hover:scale-105">
                MK
              </div>
              {sidebarOpen && (
                <span className="text-[14px] font-semibold tracking-tight text-foreground truncate">
                  Mkataba<span className="text-primary font-bold">.</span>
                </span>
              )}
            </Link>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded-md p-1 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            >
              <SlidersHorizontal className="size-3.5" />
            </button>
          </div>

          {/* Compact Primary Action */}
          {sidebarOpen ? (
            <div className="px-3 pt-3 pb-1">
              <button
                onClick={() => router.push("/contracts/new")}
                className="flex w-full h-8 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground shadow-2xs hover:bg-primary/90 active:scale-[0.99] transition-all"
              >
                <Plus className="size-3.5" />
                <span>New Contract</span>
              </button>
            </div>
          ) : (
            <div className="p-2 flex justify-center">
              <button
                onClick={() => router.push("/contracts/new")}
                className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-2xs hover:bg-primary/90"
                title="New Contract"
              >
                <Plus className="size-3.5" />
              </button>
            </div>
          )}

          {/* Navigation Content with Collapsible Structured Submenus */}
          <div className="flex-1 overflow-y-auto px-2 py-2 space-y-3 scrollbar-none">
            {NAVIGATION_GROUPS.map((group) => {
              const isCollapsed = collapsedGroups[group.id] ?? false;
              const hasActiveRoute = group.items.some((item) => pathname.startsWith(item.href));

              return (
                <div key={group.id} className="space-y-0.5">
                  {sidebarOpen ? (
                    <button
                      type="button"
                      onClick={() => toggleGroupCollapse(group.id)}
                      className="flex w-full items-center justify-between px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors group"
                    >
                      <span className="truncate">{group.category}</span>
                      <ChevronDown
                        className={cn(
                          "size-3 text-muted-foreground transition-transform duration-200",
                          isCollapsed ? "-rotate-90" : "rotate-0"
                        )}
                      />
                    </button>
                  ) : (
                    <div className="my-1 border-t border-sidebar-border" />
                  )}

                  {/* Submenu Item Links */}
                  {(!isCollapsed || !sidebarOpen) && (
                    <nav className="space-y-0.5 pt-0.5">
                      {group.items.map((item) => {
                        const isActive = pathname.startsWith(item.href);
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                              "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all group",
                              isActive
                                ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold shadow-xs"
                                : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                            )}
                            title={!sidebarOpen ? item.title : undefined}
                          >
                            <Icon
                              className={cn(
                                "size-3.5 shrink-0 transition-colors",
                                isActive
                                  ? "text-primary"
                                  : "text-sidebar-foreground/70 group-hover:text-primary"
                              )}
                            />
                            {sidebarOpen && (
                              <span className="flex-1 truncate text-xs">{item.title}</span>
                            )}
                          </Link>
                        );
                      })}
                    </nav>
                  )}
                </div>
              );
            })}
          </div>

          {/* User Profile & Footer Bar */}
          <div className="border-t border-sidebar-border p-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary/15 text-[11px] font-bold text-secondary border border-secondary/30">
                  {activeUser.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                {sidebarOpen && (
                  <div className="min-w-0 truncate">
                    <div className="text-xs font-bold text-sidebar-foreground truncate leading-tight">
                      {activeUser.name}
                    </div>
                    <div className="text-[10px] text-muted-foreground truncate">
                      {activeUser.jobTitle}
                    </div>
                  </div>
                )}
              </div>
              {sidebarOpen && (
                <div className="flex items-center gap-1">
                  <Link
                    href="/auth/2fa/setup"
                    className={cn(
                      "rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors",
                      activeUser.twoFactorEnabled
                        ? "bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25"
                        : "bg-primary/10 text-primary hover:bg-primary/20"
                    )}
                    title={activeUser.twoFactorEnabled ? "2FA Active — Manage" : "Configure 2FA"}
                  >
                    2FA
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded p-1 text-muted-foreground hover:bg-sidebar-accent hover:text-destructive transition-colors"
                    title="Sign Out"
                  >
                    <LogOut className="size-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* =========================================================================
          MAIN WORKSPACE CANVAS (FULL WIDTH & HIGH DENSITY)
         ========================================================================= */}
        <div className="flex flex-1 flex-col overflow-hidden min-w-0">
          {/* Top Header Bar */}
          <header className="flex h-12 shrink-0 items-center justify-between border-b border-border bg-card px-3 md:px-5 z-20">
            <div className="flex items-center gap-3 min-w-0">
              {/* Mobile Menu Trigger */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="rounded p-1.5 text-muted-foreground hover:bg-muted md:hidden"
              >
                <Menu className="size-4" />
              </button>

              {/* Multi-Company Entity Selector (Live DB + Scope Lock) */}
              <div className="relative">
                {entityScope.isLocked ? (
                  <div
                    className="flex h-8 items-center gap-1.5 rounded-lg border border-primary/25 bg-primary/5 px-2.5 text-xs font-bold text-foreground shadow-xs"
                    title="Your account is strictly scoped to this operating entity"
                  >
                    <Lock className="size-3 text-primary shrink-0" />
                    <span className="max-w-[140px] sm:max-w-[210px] truncate">
                      {activeEntityDisplay.label}
                    </span>
                    <span className="rounded bg-background border border-border px-1.5 py-0.2 text-[9px] font-mono text-muted-foreground">
                      {activeEntityDisplay.currency}
                    </span>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => setSubsidiaryDropdownOpen(!subsidiaryDropdownOpen)}
                      className="flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-bold text-foreground hover:bg-muted transition-colors shadow-xs"
                      title="Filter Workspace by Operating Entity"
                    >
                      <Building2 className="size-3.5 text-primary shrink-0" />
                      <span className="max-w-[130px] sm:max-w-[210px] truncate">
                        {activeEntityDisplay.label}
                      </span>
                      <span className="rounded bg-muted px-1.5 py-0.2 text-[9px] font-mono text-muted-foreground">
                        {activeEntityDisplay.currency}
                      </span>
                      <ChevronDown className="size-3 text-muted-foreground shrink-0" />
                    </button>

                    {subsidiaryDropdownOpen && (
                      <div className="absolute left-0 mt-2 w-72 rounded-xl border border-border bg-card p-2 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-150">
                        <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Organization &amp; Entity View
                        </div>
                        <div className="space-y-0.5 mt-1">
                          <button
                            onClick={() => handleSwitchEntity("ALL")}
                            className={cn(
                              "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-left transition-colors",
                              activeEntityId === "ALL"
                                ? "bg-primary/10 text-primary font-bold"
                                : "text-foreground hover:bg-muted font-medium"
                            )}
                          >
                            <div className="min-w-0">
                              <div className="truncate">
                                {holdingOrg ? `${holdingOrg.name} (All Entities)` : "Overall / All Entities"}
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                Consolidated Group View
                              </div>
                            </div>
                            {activeEntityId === "ALL" && (
                              <Check className="size-3.5 text-primary shrink-0 ml-2" />
                            )}
                          </button>

                          {availableEntities.map((sub) => (
                            <button
                              key={sub.id}
                              onClick={() => handleSwitchEntity(sub.id)}
                              className={cn(
                                "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-left transition-colors",
                                activeEntityId === sub.id
                                  ? "bg-primary/10 text-primary font-bold"
                                  : "text-foreground hover:bg-muted font-medium"
                              )}
                            >
                              <div className="min-w-0">
                                <div className="truncate">{sub.name}</div>
                                <div className="text-[10px] text-muted-foreground">
                                  Operating Entity • Currency: {sub.currencyCode || "KES"}
                                </div>
                              </div>
                              {activeEntityId === sub.id && (
                                <Check className="size-3.5 text-primary shrink-0 ml-2" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="h-4 w-px bg-border hidden sm:block" />

              {/* Breadcrumb Navigation */}
              <nav className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium truncate">
                <Link
                  href="/overview"
                  className="hover:text-foreground transition-colors shrink-0"
                >
                  Mkataba
                </Link>
                <ChevronRight className="size-3 opacity-50 shrink-0" />
                <span className="text-foreground font-bold truncate">
                  {getBreadcrumbTitle()}
                </span>
              </nav>
            </div>

            {/* Right Header Utilities */}
            <div className="flex items-center gap-2">
              {/* Global Search Bar Trigger */}
              <button
                onClick={() => setSearchModalOpen(true)}
                className="flex h-8 items-center gap-2 rounded-lg border border-input bg-background px-2.5 text-xs text-muted-foreground shadow-xs hover:border-primary/50 hover:bg-muted/30 transition-all w-36 sm:w-60"
              >
                <Search className="size-3" />
                <span className="flex-1 text-left truncate text-[11px]">
                  Search contracts, clauses, parties...
                </span>
                <kbd className="hidden sm:inline-flex items-center rounded border border-border bg-muted px-1 text-[9px] font-mono text-muted-foreground">
                  ⌘K
                </kbd>
              </button>

              {/* Notifications Trigger */}
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className="relative flex size-8 items-center justify-center rounded-lg border border-border text-foreground/80 hover:bg-muted hover:text-foreground transition-colors"
                  title="Notifications"
                >
                  <Bell className="size-3.5" />
                </button>

                {/* Notifications Popover */}
                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-card p-4 shadow-xl z-50">
                    <div className="flex items-center justify-between pb-2 border-b border-border">
                      <span className="text-xs font-bold text-foreground">
                        Notifications &amp; Action Queue ({liveNotifications.length})
                      </span>
                    </div>
                    <div className="mt-2.5 space-y-2 text-xs max-h-64 overflow-y-auto">
                      {liveNotifications.length === 0 ? (
                        <div className="text-[11px] text-muted-foreground py-3 text-center">
                          No pending approvals or deadline alerts.
                        </div>
                      ) : (
                        liveNotifications.slice(0, 4).map((notif) => (
                          <Link
                            key={notif.id}
                            href={notif.agreementId ? `/contracts/${notif.agreementId}` : "/inbox"}
                            onClick={() => setNotificationsOpen(false)}
                            className="block rounded-lg border border-border bg-muted/30 hover:bg-muted/60 p-2.5 text-xs transition-colors"
                          >
                            <div className="font-semibold text-foreground text-[11px] truncate">
                              {notif.title}
                            </div>
                            <div className="text-[10px] text-muted-foreground mt-0.5 truncate">
                              {notif.counterparty} • {notif.requesterRole}
                            </div>
                          </Link>
                        ))
                      )}
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-border flex items-center justify-between text-xs font-medium">
                      <Link
                        href="/calendar"
                        onClick={() => setNotificationsOpen(false)}
                        className="text-muted-foreground hover:text-foreground text-[11px]"
                      >
                        Open Calendar →
                      </Link>
                      <Link
                        href="/inbox"
                        onClick={() => setNotificationsOpen(false)}
                        className="text-foreground font-semibold hover:underline text-[11px]"
                      >
                        Open Action Inbox →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Scrollable Viewport (Full Width Fluid Layout, Clean Minimalist Viewport) */}
          <main className="flex-1 overflow-y-auto bg-background p-4 md:px-6 py-5 w-full">
            {children}
          </main>
        </div>

        {/* =========================================================================
          UPLOAD CONTRACT MODAL (DOCUMENTS, WORD & PDF INTAKE OR EXECUTED ARCHIVE)
         ========================================================================= */}
        {uploadModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    Upload Contract Document (.DOCX or .PDF)
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Parse a draft to collaborate, amend &amp; approve—or upload an already-completed contract document to view.
                  </p>
                </div>
                <button
                  onClick={() => setUploadModalOpen(false)}
                  className="rounded p-1 text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Mode Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => setUploadMode("create_draft")}
                  className={cn(
                    "p-3 rounded-xl border text-left transition-all space-y-1",
                    uploadMode === "create_draft"
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "border-border bg-background hover:bg-muted/40"
                  )}
                >
                  <div className="font-bold text-foreground flex items-center gap-1.5">
                    <ScanLine className="size-3.5 text-primary" />
                    <span>Parse &amp; Create Working Contract</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    Extracts text &amp; clauses from DOCX/PDF so the team can contribute, amend, and approve.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setUploadMode("executed_archive")}
                  className={cn(
                    "p-3 rounded-xl border text-left transition-all space-y-1",
                    uploadMode === "executed_archive"
                      ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500"
                      : "border-border bg-background hover:bg-muted/40"
                  )}
                >
                  <div className="font-bold text-foreground flex items-center gap-1.5">
                    <FileCheck2 className="size-3.5 text-emerald-500" />
                    <span>Already-Done Contract (View Only)</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    Archives an already-executed PDF/DOCX contract directly for viewing &amp; compliance.
                  </p>
                </button>
              </div>

              {/* Drag & Drop / File Picker Surface */}
              <div
                onClick={() => globalFileInputRef.current?.click()}
                className="border border-dashed border-border rounded-xl p-5 text-center space-y-2 bg-muted/20 hover:border-foreground/40 transition-colors cursor-pointer"
              >
                <input
                  ref={globalFileInputRef}
                  type="file"
                  accept=".pdf,.docx,.doc,.txt"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setSelectedUploadFile(file);
                      setUploadError(null);
                      const cleanTitle = file.name
                        .replace(/\.(pdf|docx|doc|txt)$/i, "")
                        .replace(/[_-]+/g, " ");
                      setUploadParams((prev) => ({
                        ...prev,
                        title: prev.title || cleanTitle,
                      }));
                    }
                  }}
                  className="hidden"
                />
                <div className="flex size-10 mx-auto items-center justify-center rounded-lg bg-muted text-foreground">
                  <UploadCloud className="size-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    {selectedUploadFile
                      ? `Selected: ${selectedUploadFile.name} (${(selectedUploadFile.size / 1024).toFixed(1)} KB)`
                      : "Click to select a .PDF or .DOCX contract document"}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    Automatically encrypted, indexed, and archived in the contract vault
                  </div>
                </div>
              </div>

              {/* Reference Parameters Form */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                    Contract Title (optional — auto-extracted if left blank)
                  </label>
                  <input
                    type="text"
                    value={uploadParams.title}
                    onChange={(e) => setUploadParams((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Safaricom Enterprise Fiber Master Agreement"
                    className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-foreground"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                    Counterparty Name
                  </label>
                  <input
                    type="text"
                    value={uploadParams.counterpartyName}
                    onChange={(e) => setUploadParams((p) => ({ ...p, counterpartyName: e.target.value }))}
                    placeholder="e.g. Safaricom PLC"
                    className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-foreground"
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="col-span-1">
                    <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                      Currency
                    </label>
                    <ModernSelect
                      value={uploadParams.currency}
                      onChange={(val) =>
                        setUploadParams((p) => ({ ...p, currency: val }))
                      }
                      options={[
                        { value: "KES", label: "KES" },
                        { value: "USD", label: "USD" },
                        { value: "EUR", label: "EUR" },
                        { value: "GBP", label: "GBP" },
                        { value: "UGX", label: "UGX" },
                      ]}
                      size="compact"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                      Contract Value
                    </label>
                    <input
                      type="number"
                      value={uploadParams.value}
                      onChange={(e) => setUploadParams((p) => ({ ...p, value: e.target.value }))}
                      placeholder="15000000"
                      className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-foreground"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                    Effective Date
                  </label>
                  <ModernDatePicker
                    value={uploadParams.effectiveDate}
                    onChange={(val) => setUploadParams((p) => ({ ...p, effectiveDate: val }))}
                    size="sm"
                    placeholder="Select start date"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                    Expiration Date
                  </label>
                  <ModernDatePicker
                    value={uploadParams.expirationDate}
                    onChange={(val) => setUploadParams((p) => ({ ...p, expirationDate: val }))}
                    min={uploadParams.effectiveDate || undefined}
                    showTermPresets
                    size="sm"
                    placeholder="Select end date"
                  />
                </div>
              </div>

              {uploadError && (
                <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs font-bold">
                  {uploadError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  onClick={() => setUploadModalOpen(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  onClick={handleGlobalUploadSubmit}
                  disabled={uploadingDoc}
                  className="rounded-lg bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {uploadingDoc
                    ? "Uploading & Parsing..."
                    : uploadMode === "executed_archive"
                      ? "Upload & View Executed Contract"
                      : "Parse & Create Working Contract"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
          COMMAND PALETTE / SEARCH MODAL (CMD+K)
         ========================================================================= */}
        {searchModalOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <div className="w-full max-w-xl rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
              <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                <Search className="size-4 text-muted-foreground" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search contracts, legal clauses, counterparties, or ask AI..."
                  className="flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none"
                />
                <button
                  onClick={() => setSearchModalOpen(false)}
                  className="rounded p-1 text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="p-3 text-xs space-y-1.5 max-h-80 overflow-y-auto">
                <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground px-2">
                  Quick Navigation
                </div>
                <button
                  onClick={() => {
                    setSearchModalOpen(false);
                    router.push("/overview");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-muted transition-colors text-xs"
                >
                  <LayoutDashboard className="size-3.5 text-primary" />
                  <span className="font-semibold text-foreground">Executive Overview</span>
                </button>
                <button
                  onClick={() => {
                    setSearchModalOpen(false);
                    router.push("/contracts");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-muted transition-colors text-xs"
                >
                  <FileText className="size-3.5 text-secondary" />
                  <span className="font-semibold text-foreground">Contracts Repository</span>
                </button>
                <button
                  onClick={() => {
                    setSearchModalOpen(false);
                    router.push("/parser");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-muted transition-colors text-xs"
                >
                  <ScanLine className="size-3.5 text-warning" />
                  <span className="font-semibold text-foreground">Parser & OCR Studio</span>
                </button>
                <button
                  onClick={() => {
                    setSearchModalOpen(false);
                    router.push("/signatures");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-muted transition-colors text-xs"
                >
                  <FileSignature className="size-3.5 text-energy" />
                  <span className="font-semibold text-foreground">E-Sign & Approvals</span>
                </button>
                <button
                  onClick={() => {
                    setSearchModalOpen(false);
                    router.push("/departments");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-muted transition-colors text-xs"
                >
                  <Building className="size-3.5 text-destructive" />
                  <span className="font-semibold text-foreground">Departments & HR Vault</span>
                </button>
                <button
                  onClick={() => {
                    setSearchModalOpen(false);
                    router.push("/trademarks");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-muted transition-colors text-xs"
                >
                  <Copyright className="size-3.5 text-primary" />
                  <span className="font-semibold text-foreground">Trademarks & IP Portfolio</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
          MOBILE SIDEBAR DRAWER
         ========================================================================= */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden bg-black/60 backdrop-blur-xs">
            <div className="w-72 bg-sidebar h-full flex flex-col p-4 shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-sidebar-border">
                <span className="font-bold text-xs text-sidebar-foreground">Mkataba LegalOps</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded text-muted-foreground hover:bg-sidebar-accent"
                >
                  <X className="size-4" />
                </button>
              </div>
              <nav className="mt-3 space-y-1 flex-1 overflow-y-auto">
                {NAVIGATION_GROUPS.flatMap((g) => g.items).map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-sidebar-foreground hover:bg-sidebar-accent font-medium"
                  >
                    <item.icon className="size-3.5 text-primary" />
                    <span>{item.title}</span>
                  </Link>
                ))}
              </nav>
              <div className="border-t border-sidebar-border pt-3">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 text-xs text-muted-foreground hover:text-destructive"
                >
                  <LogOut className="size-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppFeedbackProvider>
  );
}
