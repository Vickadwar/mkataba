"use client";

import * as React from "react";
import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  FileText,
  Calendar,
  Scale,
  Users2,
  Clock,
  Check,
  RefreshCw,
  Building2,
  Lock,
  PenTool,
  FileSignature,
  Globe,
  GitBranch,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  LayoutDashboard,
  Inbox,
} from "lucide-react";
import { cn } from "@/lib/utils";

type StakeholderView = "legal" | "procurement" | "finance" | "hr";
type PreviewTab = "contracts" | "signatures" | "calendar";

interface PerspectiveDetail {
  title: string;
  contractName: string;
  counterparty: string;
  clauseTitle: string;
  clauseId: string;
  originalText: string;
  redlineText: string;
  playbookNote: string;
  initialScore: number;
  correctedScore: number;
  keyMetric: string;
  metricLabel: string;
  badgeText: string;
}

const PERSPECTIVES: Record<StakeholderView, PerspectiveDetail> = {
  legal: {
    title: "Legal & Counsel",
    contractName: "Master Cloud Infrastructure Services Agreement",
    counterparty: "Apex Data Networks B.V.",
    clauseTitle: "Limitation of Consequential Damages & Liability Cap",
    clauseId: "Section 14.2",
    originalText:
      "Neither party shall be entitled to any aggregate liability ceiling for service interruptions, data latency, network downtime, or consequential commercial loss.",
    redlineText:
      "Each party's total aggregate liability arising out of this Agreement shall be strictly capped at 100% of the total fees paid in the twelve (12) months preceding the incident. Neither party shall be liable for indirect or consequential damages.",
    playbookNote:
      "Uncapped liability violates standard group risk policy. Replaced with a 12-month trailing fee cap.",
    initialScore: 42,
    correctedScore: 96,
    keyMetric: "12-Mo Fee Cap",
    metricLabel: "Standard liability guardrail restored",
    badgeText: "Uncapped Liability",
  },
  procurement: {
    title: "Procurement",
    contractName: "East Africa Dark Fiber Lease Agreement",
    counterparty: "Nordic Fiber Systems AS",
    clauseTitle: "Term, Auto-Renewal, and Notice of Termination",
    clauseId: "Section 8.3",
    originalText:
      "This Agreement automatically renews for successive 24-month periods unless formal non-renewal notice is delivered via registered courier at least 120 days prior to term end.",
    redlineText:
      "Upon completion of the Initial Term, this Agreement shall renew on a rolling monthly basis. Either party may terminate with thirty (30) days prior written email notice.",
    playbookNote:
      "120-day courier notice creates evergreen lock-in risk. Replaced with 30-day digital notice.",
    initialScore: 58,
    correctedScore: 94,
    keyMetric: "30-Day Notice",
    metricLabel: "Evergreen lock-in eliminated",
    badgeText: "Renewal Lock-In",
  },
  finance: {
    title: "Finance & Ops",
    contractName: "Clean Energy Power Purchase Agreement",
    counterparty: "Iberian Renewable Power Ltd",
    clauseTitle: "Tariff Adjustment & Price Escalation",
    clauseId: "Section 5.1",
    originalText:
      "Supplier reserves unilateral discretion to increase unit kilowatt rates each quarter based on internal energy distribution and grid balancing surcharges.",
    redlineText:
      "Rate escalations may only occur annually and shall be strictly capped at the official Consumer Price Index (CPI), never to exceed 2.5% in any calendar year.",
    playbookNote:
      "Unilateral quarterly increases create budget volatility. Replaced with a hard 2.5% annual ceiling.",
    initialScore: 35,
    correctedScore: 98,
    keyMetric: "2.5% Max Cap",
    metricLabel: "Predictable multi-year margin",
    badgeText: "Uncontrolled Escalation",
  },
  hr: {
    title: "People & HR",
    contractName: "Executive Employment & Restrictive Covenants",
    counterparty: "Dr. Kiptoo Sang (Executive Appointee)",
    clauseTitle: "Post-Employment Non-Compete & IP Assignment",
    clauseId: "Section 9.4",
    originalText:
      "Employee agrees not to engage in any competing technology business worldwide for five (5) years post-separation, forfeiting all accrued bonuses upon departure.",
    redlineText:
      "Employee agrees not to engage in directly competing software operations within East Africa for twelve (12) months post-separation. Work-product IP assigns to Employer while statutory severance remains guaranteed.",
    playbookNote:
      "Worldwide 5-year non-competes risk unenforceability. Standardized to a 12-month regional covenant.",
    initialScore: 38,
    correctedScore: 97,
    keyMetric: "12-Mo Compliant",
    metricLabel: "Statutory labor & IP protection",
    badgeText: "Unenforceable Covenant",
  },
};

const LIFECYCLE_STEPS = [
  {
    step: "01",
    title: "Structured Initiation",
    description:
      "Draft from approved templates, import vendor paper, or archive signed contracts with automatic department numbering.",
    icon: PenTool,
  },
  {
    step: "02",
    title: "Playbook & Workflow Review",
    description:
      "Route through configurable HOD, Legal, and Finance approval gates with inline redlines and amendment loops.",
    icon: GitBranch,
  },
  {
    step: "03",
    title: "Cryptographic Execution",
    description:
      "Dispatch sequential or parallel e-signature envelopes sealed with tamper-evident SHA-256 audit certificates.",
    icon: FileSignature,
  },
  {
    step: "04",
    title: "Obligations & Renewals",
    description:
      "Track 30, 60, and 90-day renewal cutoffs across entities on an interactive calendar with calendar-feed sync.",
    icon: Calendar,
  },
];

export default function LandingPage() {
  const [activeTab, setActiveTab] = React.useState<StakeholderView>("legal");
  const [isRedlineApplied, setIsRedlineApplied] = React.useState<boolean>(false);
  const [previewTab, setPreviewTab] = React.useState<PreviewTab>("contracts");

  const activeData = PERSPECTIVES[activeTab];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-slate-900 flex flex-col font-sans antialiased selection:bg-[#4F63F5]/15 selection:text-[#4F63F5]">
      {/* =====================================================================
          MINIMALIST STICKY HEADER
         ===================================================================== */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto flex h-14 items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex size-8 items-center justify-center rounded-lg bg-[#4F63F5] text-white font-bold text-[12px] tracking-tight shadow-xs">
              MK
            </div>
            <span className="text-[16px] font-semibold tracking-tight text-slate-900">
              Mkataba<span className="text-[#4F63F5]">.</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-[12.5px] font-medium text-slate-600">
            <a href="#platform" className="hover:text-slate-900 transition-colors">
              Platform
            </a>
            <a href="#lifecycle" className="hover:text-slate-900 transition-colors">
              Lifecycle
            </a>
            <a href="#studio" className="hover:text-slate-900 transition-colors">
              Playbook Audit
            </a>
            <a href="#security" className="hover:text-slate-900 transition-colors">
              Security
            </a>
            <Link href="/solutions" className="hover:text-[#4F63F5] transition-colors">
              Solutions
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/auth/login"
              className="h-8 inline-flex items-center px-3 text-[12.5px] font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#4F63F5] px-3.5 text-[12.5px] font-medium text-white shadow-xs hover:bg-[#4355E0] transition-colors"
            >
              <span>Open Workspace</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* =====================================================================
          HERO SECTION + LIVE WORKSPACE PREVIEW FRAME
         ===================================================================== */}
      <section className="relative pt-14 pb-16 sm:pt-20 sm:pb-24 bg-gradient-to-b from-[#F6F7FB] via-white to-white border-b border-slate-200/80 overflow-hidden">
        {/* Subtle atmospheric grid glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_65%_50%_at_50%_-10%,rgba(79,99,245,0.12),transparent)]"
        />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
          {/* Headline Block */}
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#4F63F5]/20 bg-[#4F63F5]/[0.06] px-3 py-1 text-[11.5px] font-medium text-[#4F63F5]">
              <span className="size-1.5 rounded-full bg-[#4F63F5]" />
              <span>Enterprise Contract Lifecycle Management</span>
            </div>

            <h1 className="text-[34px] sm:text-[46px] md:text-[52px] font-semibold tracking-[-0.03em] text-slate-900 leading-[1.1]">
              Contract operations, governed from{" "}
              <span className="text-[#4F63F5]">intake to renewal.</span>
            </h1>

            <p className="max-w-2xl mx-auto text-[14.5px] sm:text-[16px] text-slate-600 leading-relaxed">
              Unify multi-entity contract repositories, automated DoA approval workflows, cryptographic e-signatures, and renewal obligations in one minimalist workspace built for Legal, Procurement, and Finance teams.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
              <Link
                href="/auth/login"
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#4F63F5] px-5 text-[13px] font-medium text-white shadow-sm hover:bg-[#4355E0] transition-colors"
              >
                <span>Sign In to Workspace</span>
                <ArrowRight className="size-4" />
              </Link>
              <a
                href="#studio"
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
              >
                <span>Try Interactive Playbook Audit</span>
              </a>
            </div>
          </div>

          {/* Interactive Live Product Preview Frame */}
          <div className="mt-12 sm:mt-14 rounded-2xl border border-slate-200/90 bg-white shadow-[0_20px_50px_-20px_rgba(15,23,42,0.14)] overflow-hidden">
            {/* Browser Top Chrome */}
            <div className="h-10 border-b border-slate-200/80 bg-[#F9FAFC] px-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-slate-300" />
                <span className="size-2.5 rounded-full bg-slate-300" />
                <span className="size-2.5 rounded-full bg-slate-300" />
              </div>
              <div className="hidden sm:flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-0.5 text-[11px] font-mono text-slate-500">
                <Lock className="size-3 text-emerald-600" />
                <span>app.mkataba.enterprise/{previewTab}</span>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 text-[11px] font-medium">
                {(
                  [
                    { id: "contracts", label: "Contracts" },
                    { id: "signatures", label: "Signatures" },
                    { id: "calendar", label: "Calendar" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPreviewTab(t.id)}
                    className={cn(
                      "px-2.5 py-1 rounded-md transition-all",
                      previewTab === t.id
                        ? "bg-white text-[#4F63F5] shadow-2xs font-semibold"
                        : "text-slate-500 hover:text-slate-800"
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Simulated App Interior */}
            <div className="grid grid-cols-1 md:grid-cols-12 min-h-[340px] bg-[#F6F7FB]">
              {/* Mini Sidebar */}
              <div className="hidden md:flex md:col-span-3 lg:col-span-2 flex-col border-r border-slate-200/80 bg-white p-3 space-y-1">
                <div className="flex items-center gap-2 px-2 py-1.5 mb-2">
                  <div className="size-6 rounded-md bg-[#4F63F5] text-white text-[10px] font-bold flex items-center justify-center">
                    MK
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-semibold text-slate-900 leading-tight truncate">
                      Mkataba Group
                    </div>
                    <div className="text-[9.5px] text-slate-500 truncate">All Entities (KE · UG · TZ)</div>
                  </div>
                </div>
                {[
                  { id: "overview", label: "Overview", icon: LayoutDashboard, active: false },
                  { id: "inbox", label: "Action Inbox", icon: Inbox, active: false, badge: "4" },
                  { id: "contracts", label: "Contracts", icon: FileText, active: previewTab === "contracts" },
                  { id: "signatures", label: "Signatures", icon: FileSignature, active: previewTab === "signatures" },
                  { id: "calendar", label: "Obligations", icon: Calendar, active: previewTab === "calendar" },
                ].map((nav) => {
                  const Icon = nav.icon;
                  return (
                    <button
                      key={nav.id}
                      type="button"
                      onClick={() => {
                        if (nav.id === "contracts" || nav.id === "signatures" || nav.id === "calendar") {
                          setPreviewTab(nav.id);
                        }
                      }}
                      className={cn(
                        "flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium transition-colors text-left",
                        nav.active
                          ? "bg-[#4F63F5]/10 text-[#4F63F5] font-semibold"
                          : "text-slate-600 hover:bg-slate-50"
                      )}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Icon className="size-3.5 shrink-0" />
                        <span className="truncate">{nav.label}</span>
                      </span>
                      {nav.badge && (
                        <span className="text-[9.5px] font-semibold bg-[#4F63F5] text-white rounded-full px-1.5">
                          {nav.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Workspace Main Area */}
              <div className="md:col-span-9 lg:col-span-10 p-4 sm:p-5 space-y-4">
                {/* Compact Metric Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 rounded-xl border border-slate-200/80 bg-white">
                  {[
                    { label: "Active Portfolio", value: "KES 482.4M", sub: "Across 3 entities" },
                    { label: "Avg. Cycle Time", value: "3.2 Days", sub: "Down from 14 days", accent: true },
                    { label: "Playbook Match", value: "99.4%", sub: "Zero uncapped risk" },
                    { label: "Missed Renewals", value: "0", sub: "30/60/90d cutoffs active" },
                  ].map((m) => (
                    <div key={m.label} className="px-3.5 py-2.5">
                      <div className="text-[10.5px] text-slate-500 font-medium">{m.label}</div>
                      <div
                        className={cn(
                          "text-[15px] font-semibold tabular-nums mt-0.5",
                          m.accent ? "text-[#4F63F5]" : "text-slate-900"
                        )}
                      >
                        {m.value}
                      </div>
                      <div className="text-[10px] text-slate-400">{m.sub}</div>
                    </div>
                  ))}
                </div>

                {/* Tab-Specific Elevated Table Preview */}
                {previewTab === "contracts" && (
                  <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-slate-200/80 flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-slate-900">
                        Active Agreements Repository
                      </span>
                      <span className="text-[10.5px] font-medium text-[#4F63F5] bg-[#4F63F5]/10 px-2 py-0.5 rounded-md">
                        Row-Level Entity Isolation
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100 text-[11.5px]">
                      {[
                        {
                          ref: "MKT-KE-2026-014",
                          title: "Enterprise Cloud Infrastructure MSA",
                          party: "Apex Data Networks",
                          entity: "Kenya Ltd",
                          val: "KES 64.5M",
                          status: "Active",
                          tone: "bg-emerald-50 text-emerald-700",
                        },
                        {
                          ref: "MKT-UG-2026-009",
                          title: "Metropolitan Dark Fiber Connectivity",
                          party: "Kampala Fiber Corp",
                          entity: "Uganda Ltd",
                          val: "UGX 142.0M",
                          status: "In Review",
                          tone: "bg-amber-50 text-amber-700",
                        },
                        {
                          ref: "MKT-TZ-2026-021",
                          title: "Regional Logistics & Fleet Lease",
                          party: "East Coast Hauliers",
                          entity: "Tanzania Ltd",
                          val: "USD 185,000",
                          status: "Signature",
                          tone: "bg-indigo-50 text-[#4F63F5]",
                        },
                      ].map((row) => (
                        <div
                          key={row.ref}
                          className="px-4 py-2.5 grid grid-cols-12 items-center gap-2 hover:bg-slate-50/70"
                        >
                          <div className="col-span-5 min-w-0">
                            <div className="font-mono text-[10px] text-slate-400">{row.ref}</div>
                            <div className="font-medium text-slate-900 truncate">{row.title}</div>
                          </div>
                          <div className="col-span-3 text-slate-600 truncate hidden sm:block">
                            {row.party}
                          </div>
                          <div className="col-span-2 font-mono text-[11px] font-medium text-slate-800 text-right">
                            {row.val}
                          </div>
                          <div className="col-span-4 sm:col-span-2 flex justify-end">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-medium",
                                row.tone
                              )}
                            >
                              {row.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {previewTab === "signatures" && (
                  <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-slate-200/80 flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-slate-900">
                        E-Signature Envelopes
                      </span>
                      <span className="text-[10.5px] font-mono text-slate-500">
                        SHA-256 Tamper-Evident Seals
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100 text-[11.5px]">
                      {[
                        {
                          env: "ENV-2026-084",
                          title: "Master Cloud Infrastructure MSA",
                          signers: "2 / 3 Signed",
                          progress: 67,
                          mode: "Sequential",
                        },
                        {
                          env: "ENV-2026-081",
                          title: "Executive Employment & IP Covenant",
                          signers: "2 / 2 Signed",
                          progress: 100,
                          mode: "Completed",
                        },
                        {
                          env: "ENV-2026-079",
                          title: "Regional Distribution Agency Addendum",
                          signers: "1 / 3 Signed",
                          progress: 33,
                          mode: "Parallel",
                        },
                      ].map((e) => (
                        <div key={e.env} className="px-4 py-2.5 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <div className="font-mono text-[10px] text-slate-400">{e.env}</div>
                            <div className="font-medium text-slate-900 truncate">{e.title}</div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="w-24 hidden sm:block">
                              <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                                <span>{e.signers}</span>
                                <span>{e.progress}%</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#4F63F5]"
                                  style={{ width: `${e.progress}%` }}
                                />
                              </div>
                            </div>
                            <span
                              className={cn(
                                "rounded-md px-2 py-0.5 text-[10px] font-medium",
                                e.progress === 100
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-indigo-50 text-[#4F63F5]"
                              )}
                            >
                              {e.mode}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {previewTab === "calendar" && (
                  <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-slate-200/80 flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-slate-900">
                        Upcoming Renewal Cutoffs &amp; Obligations
                      </span>
                      <span className="text-[10.5px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                        ICS Calendar Sync Active
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100 text-[11.5px]">
                      {[
                        {
                          date: "15 Jan 2027",
                          title: "60-Day Renewal Notice Cutoff — Dark Fiber Lease",
                          entity: "Uganda Ltd",
                          tag: "Renewal Cutoff",
                          tone: "bg-amber-50 text-amber-700",
                        },
                        {
                          date: "01 Feb 2027",
                          title: "Annual CPI Tariff Review — Clean Energy PPA",
                          entity: "Kenya Ltd",
                          tag: "Price Cap",
                          tone: "bg-indigo-50 text-[#4F63F5]",
                        },
                        {
                          date: "28 Feb 2027",
                          title: "Quarterly SLA Uptime Audit — Apex Data Networks",
                          entity: "Group Holding",
                          tag: "Compliance",
                          tone: "bg-emerald-50 text-emerald-700",
                        },
                      ].map((ev) => (
                        <div key={ev.title} className="px-4 py-2.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono text-[11px] font-semibold text-[#4F63F5] bg-[#4F63F5]/[0.07] px-2 py-1 rounded-md shrink-0">
                              {ev.date}
                            </span>
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 truncate">{ev.title}</div>
                              <div className="text-[10px] text-slate-400">{ev.entity}</div>
                            </div>
                          </div>
                          <span className={cn("rounded-md px-2 py-0.5 text-[10px] font-medium shrink-0", ev.tone)}>
                            {ev.tag}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 1: CORE CAPABILITIES BENTO GRID
         ===================================================================== */}
      <section id="platform" className="py-16 sm:py-20 bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-2">
            <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#4F63F5]">
              Core Architecture
            </span>
            <h2 className="text-[26px] sm:text-[32px] font-semibold tracking-tight text-slate-900 leading-tight">
              Built for multi-entity enterprises with strict governance.
            </h2>
            <p className="text-[14px] text-slate-600 leading-relaxed">
              Every module works together out of the box — from entity-scoped directories and automated contract numbering to cryptographic signing and renewal protection.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                icon: Building2,
                title: "Multi-Entity Isolation & Holding Oversight",
                desc: "Operate subsidiary entities (Kenya, Uganda, Tanzania, and beyond) in one instance. Country teams only see their entity's contracts, while Group Holding retains consolidated visibility.",
                points: [
                  "Per-department automated contract naming series",
                  "Custom RBAC Role Profiles with granular permissions",
                  "Direct user provisioning with enforced first-login password reset",
                ],
              },
              {
                icon: GitBranch,
                title: "Configurable 5-Stage Approval Pipelines",
                desc: "Design reusable Delegation of Authority (DoA) workflows routing agreements from Initiating Officer to HOD, Legal Counsel, E-Signatures, and Active Adoption.",
                points: [
                  "Return-for-amendment loops with full version snapshots",
                  "Departmental financial approval ceilings",
                  "Real-time Action Inbox for pending executive sign-offs",
                ],
              },
              {
                icon: FileSignature,
                title: "Executive E-Signatures & Vault Locks",
                desc: "Send sequential or parallel signing envelopes to internal officers, Board Directors, and external counterparties with verifiable SHA-256 integrity seals.",
                points: [
                  "Configurable 7-to-15 year statutory retention enforcement",
                  "Tamper-proof WORM archive & Legal Hold freeze registry",
                  "Level 4 restricted vaults for HR & executive agreements",
                ],
              },
              {
                icon: Clock,
                title: "Proactive Obligations & Renewal Calendar",
                desc: "Eliminate costly evergreen auto-renewals. Every executed contract schedules its expiration, notice cutoffs, and milestone obligations automatically.",
                points: [
                  "30, 60, and 90-day pre-expiration advisory alerts",
                  "Month grid + paginated executive Agenda table",
                  "One-click ICS calendar feed subscription",
                ],
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-xl border border-slate-200/90 bg-white p-6 space-y-4 hover:border-[#4F63F5]/40 transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-[#4F63F5]/10 text-[#4F63F5] shrink-0">
                      <Icon className="size-4.5" />
                    </div>
                    <h3 className="text-[15px] font-semibold text-slate-900">{card.title}</h3>
                  </div>
                  <p className="text-[13px] text-slate-600 leading-relaxed">{card.desc}</p>
                  <ul className="space-y-1.5 pt-2 border-t border-slate-100 text-[12px] text-slate-600">
                    {card.points.map((pt) => (
                      <li key={pt} className="flex items-center gap-2">
                        <Check className="size-3.5 text-[#4F63F5] shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: 4-STEP LIFECYCLE FLOW
         ===================================================================== */}
      <section id="lifecycle" className="py-16 sm:py-20 bg-[#F6F7FB] border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-xl space-y-2">
            <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#4F63F5]">
              End-to-End Flow
            </span>
            <h2 className="text-[26px] sm:text-[32px] font-semibold tracking-tight text-slate-900 leading-tight">
              Four clean stages from draft to active archive.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {LIFECYCLE_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-xl border border-slate-200/90 bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold text-[#4F63F5] bg-[#4F63F5]/[0.08] px-2 py-0.5 rounded-md">
                      STEP {item.step}
                    </span>
                    <Icon className="size-4 text-slate-400" />
                  </div>
                  <h3 className="text-[14px] font-semibold text-slate-900">{item.title}</h3>
                  <p className="text-[12.5px] text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: INTERACTIVE PLAYBOOK REDLINE STUDIO
         ===================================================================== */}
      <section id="studio" className="py-16 sm:py-20 bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-xl">
              <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#4F63F5]">
                Interactive Playbook Audit
              </span>
              <h2 className="text-[26px] sm:text-[30px] font-semibold tracking-tight text-slate-900 leading-tight">
                See how Mkataba flags and redlines risky clauses.
              </h2>
              <p className="text-[13.5px] text-slate-600">
                Switch stakeholder teams below and apply the approved corporate fallback clause in one click.
              </p>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-[#F6F7FB] p-1 text-[12px]">
              {(["legal", "procurement", "finance", "hr"] as StakeholderView[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab);
                    setIsRedlineApplied(false);
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded-lg font-medium transition-all",
                    activeTab === tab
                      ? "bg-[#4F63F5] text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  {PERSPECTIVES[tab].title}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_8px_30px_-12px_rgba(15,23,42,0.08)] overflow-hidden">
            {/* Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-[#F9FAFC] px-5 py-3">
              <div className="flex items-center gap-2.5 text-[12.5px]">
                <FileText className="size-4 text-[#4F63F5]" />
                <span className="font-semibold text-slate-900">{activeData.contractName}</span>
                <span className="text-slate-400 hidden sm:inline">· {activeData.counterparty}</span>
              </div>
              <span
                className={cn(
                  "rounded-md px-2.5 py-0.5 text-[11px] font-medium",
                  isRedlineApplied
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                )}
              >
                {isRedlineApplied ? "Playbook Compliant" : activeData.badgeText}
              </span>
            </div>

            <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 8 cols */}
              <div className="lg:col-span-8 space-y-4">
                <div>
                  <div className="text-[13px] font-semibold text-slate-900">
                    {activeData.clauseId} — {activeData.clauseTitle}
                  </div>
                  <p className="text-[12px] text-slate-500 mt-0.5">{activeData.playbookNote}</p>
                </div>

                <div className="grid grid-cols-1 gap-3 font-mono text-[12px]">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10.5px] font-sans font-medium">
                      <span className="text-slate-500 uppercase tracking-wider">Counterparty Draft</span>
                      <span className="text-rose-600">Non-Standard</span>
                    </div>
                    <p
                      className={cn(
                        "p-3.5 rounded-xl border leading-relaxed transition-all",
                        isRedlineApplied
                          ? "bg-slate-50 text-slate-400 border-slate-200 line-through"
                          : "bg-rose-50/50 text-slate-800 border-rose-200/80"
                      )}
                    >
                      &ldquo;{activeData.originalText}&rdquo;
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10.5px] font-sans font-medium">
                      <span className="text-[#4F63F5] uppercase tracking-wider">Approved Fallback Clause</span>
                      <span className="text-[#4F63F5]">Corporate Standard</span>
                    </div>
                    <p
                      className={cn(
                        "p-3.5 rounded-xl border leading-relaxed transition-all",
                        isRedlineApplied
                          ? "bg-[#4F63F5]/[0.05] text-slate-900 border-[#4F63F5]/30"
                          : "bg-white text-slate-500 border-slate-200"
                      )}
                    >
                      &ldquo;{activeData.redlineText}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-[12px] text-slate-500">
                    {isRedlineApplied
                      ? "Fallback language applied to the draft agreement."
                      : "Apply your approved corporate standard in one click."}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsRedlineApplied((v) => !v)}
                    className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-[#4F63F5] px-3.5 text-[12px] font-medium text-white hover:bg-[#4355E0] transition-colors shadow-2xs"
                  >
                    {isRedlineApplied ? (
                      <>
                        <RefreshCw className="size-3.5" />
                        <span>Revert to Draft</span>
                      </>
                    ) : (
                      <>
                        <Check className="size-3.5" />
                        <span>Accept Approved Redline</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Right 4 cols */}
              <div className="lg:col-span-4 rounded-xl border border-slate-200/80 bg-[#F9FAFC] p-5 space-y-4">
                <div>
                  <div className="text-[11.5px] font-medium text-slate-500">Playbook Conformance</div>
                  <div className="text-[28px] font-semibold tracking-tight text-slate-900 tabular-nums mt-0.5">
                    {isRedlineApplied ? activeData.correctedScore : activeData.initialScore}
                    <span className="text-[14px] text-slate-400 font-normal">/100</span>
                  </div>
                </div>

                <div className="w-full bg-slate-200/80 rounded-full h-2 overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      isRedlineApplied ? "bg-[#4F63F5]" : "bg-rose-500"
                    )}
                    style={{
                      width: `${isRedlineApplied ? activeData.correctedScore : activeData.initialScore}%`,
                    }}
                  />
                </div>

                <div className="rounded-lg border border-slate-200/80 bg-white p-3 space-y-0.5">
                  <div className="text-[10.5px] font-medium text-slate-500">Operational Outcome</div>
                  <div
                    className={cn(
                      "text-[15px] font-semibold",
                      isRedlineApplied ? "text-[#4F63F5]" : "text-rose-600"
                    )}
                  >
                    {isRedlineApplied ? activeData.keyMetric : "Review Required"}
                  </div>
                  <div className="text-[11px] text-slate-500">{activeData.metricLabel}</div>
                </div>

                <p className="text-[12px] text-slate-600 leading-relaxed">
                  {isRedlineApplied
                    ? "Agreement conforms to corporate thresholds and is ready for executive approval and signing."
                    : "Clause deviates from group legal policy and triggers mandatory Legal Counsel escalation."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: ENTERPRISE SECURITY & TRUST
         ===================================================================== */}
      <section id="security" className="py-16 sm:py-20 bg-[#F6F7FB] border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-xl space-y-1.5">
            <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#4F63F5]">
              Enterprise Trust
            </span>
            <h2 className="text-[26px] sm:text-[30px] font-semibold tracking-tight text-slate-900">
              Security &amp; compliance engineered into every layer.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: ShieldCheck,
                title: "SOC-2 & ISO 27001 Ready",
                desc: "Strict access governance, immutable audit logging, and 7-to-15 year statutory retention enforcement.",
              },
              {
                icon: KeyRound,
                title: "TOTP 2FA & Session Control",
                desc: "Enforce two-factor authentication by policy with instant per-device session revocation.",
              },
              {
                icon: Lock,
                title: "AES-256 & SHA-256 Seals",
                desc: "Every executed agreement and attachment is encrypted and fingerprinted for tamper evidence.",
              },
              {
                icon: Globe,
                title: "Entity-Level Data Isolation",
                desc: "Strict subsidiary boundaries ensure country teams access only their authorized agreements.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200/90 bg-white p-5 space-y-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div className="size-8 rounded-lg bg-[#4F63F5]/10 text-[#4F63F5] flex items-center justify-center">
                    <Icon className="size-4" />
                  </div>
                  <h3 className="text-[13.5px] font-semibold text-slate-900">{item.title}</h3>
                  <p className="text-[12px] text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          FINAL CTA SECTION
         ===================================================================== */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl border border-[#4F63F5]/20 bg-gradient-to-br from-[#F6F7FB] via-white to-[#4F63F5]/[0.06] p-8 sm:p-12 text-center space-y-5 shadow-xs">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#4F63F5]/10 px-3 py-1 text-[11.5px] font-medium text-[#4F63F5]">
              <Sparkles className="size-3.5" />
              <span>Production-Ready Contract Operations</span>
            </div>
            <h2 className="text-[26px] sm:text-[34px] font-semibold tracking-tight text-slate-900 max-w-2xl mx-auto leading-tight">
              Bring clarity and speed to every agreement across your organization.
            </h2>
            <p className="text-[14px] text-slate-600 max-w-xl mx-auto">
              Sign in with your corporate credentials to access entity-scoped contracts, approval pipelines, e-signatures, and renewal tracking.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
              <Link
                href="/auth/login"
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#4F63F5] px-6 text-[13px] font-medium text-white shadow-sm hover:bg-[#4355E0] transition-colors"
              >
                <span>Sign In to Mkataba</span>
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/solutions"
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <span>Explore Solutions</span>
                <ChevronRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          CLEAN ENTERPRISE FOOTER
         ===================================================================== */}
      <footer className="border-t border-slate-200/80 bg-[#F9FAFC] py-12 text-[12px] text-slate-500 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            <div className="col-span-2 space-y-3">
              <div className="flex items-center gap-2">
                <div className="flex size-7 items-center justify-center rounded-lg bg-[#4F63F5] text-white font-bold text-[11px]">
                  MK
                </div>
                <span className="font-semibold text-slate-900 text-[15px]">
                  Mkataba<span className="text-[#4F63F5]">.</span>
                </span>
              </div>
              <p className="text-[12px] text-slate-500 max-w-xs leading-relaxed">
                Enterprise Contract Lifecycle Management for multi-entity organizations. Govern intake, workflows, signatures, and renewals in one place.
              </p>
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <CheckCircle2 className="size-3.5 text-emerald-600" />
                <span>SOC-2 Ready · ISO 27001 · ESIGN Compliant</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="font-semibold text-slate-900 text-[11.5px]">Platform</div>
              <ul className="space-y-1.5">
                <li><a href="#platform" className="hover:text-slate-900 transition-colors">Multi-Entity Vault</a></li>
                <li><a href="#lifecycle" className="hover:text-slate-900 transition-colors">Approval Workflows</a></li>
                <li><a href="#studio" className="hover:text-slate-900 transition-colors">Playbook Redlining</a></li>
                <li><a href="#security" className="hover:text-slate-900 transition-colors">Security &amp; Retention</a></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="font-semibold text-slate-900 text-[11.5px]">Solutions</div>
              <ul className="space-y-1.5">
                <li><Link href="/solutions#legal" className="hover:text-slate-900 transition-colors">Legal &amp; Counsel</Link></li>
                <li><Link href="/solutions#procurement" className="hover:text-slate-900 transition-colors">Procurement</Link></li>
                <li><Link href="/solutions#finance" className="hover:text-slate-900 transition-colors">Finance &amp; Ops</Link></li>
                <li><Link href="/solutions#hr" className="hover:text-slate-900 transition-colors">People &amp; HR</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="font-semibold text-slate-900 text-[11.5px]">Access</div>
              <ul className="space-y-1.5">
                <li><Link href="/auth/login" className="hover:text-[#4F63F5] transition-colors">Workspace Sign In</Link></li>
                <li><a href="#security" className="hover:text-slate-900 transition-colors">Trust &amp; Compliance</a></li>
                <li><Link href="/solutions" className="hover:text-slate-900 transition-colors">Enterprise Overview</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-200/80 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
            <div>&copy; {new Date().getFullYear()} Mkataba Enterprise. All rights reserved.</div>
            <div className="flex items-center gap-5">
              <span>Privacy</span>
              <span>Terms</span>
              <span>Security</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
