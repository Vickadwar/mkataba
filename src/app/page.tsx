"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  FileText,
  Calendar,
  Layers,
  Search,
  Scale,
  Users2,
  Clock,
  TrendingUp,
  AlertTriangle,
  ChevronRight,
  Check,
  Split,
  RefreshCw,
  Building2,
  Lock,
  PenTool,
  BadgeCheck,
  FolderSync,
  Laptop,
  CheckCircle2,
  FileCheck2,
  Shield,
  FileSignature,
  FileSpreadsheet,
  Globe,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Stakeholder perspectives for interactive studio
type StakeholderView = "legal" | "procurement" | "finance" | "hr";

interface PerspectiveDetail {
  title: string;
  subtitle: string;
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
    title: "Legal & General Counsel",
    subtitle: "Eliminate uncapped liability and jurisdiction ambiguities before signature.",
    contractName: "Master Cloud Infrastructure Services Agreement",
    counterparty: "Apex Data Networks B.V.",
    clauseTitle: "Limitation of Consequential Damages & Liability Cap",
    clauseId: "Section 14.2",
    originalText:
      "Neither party shall be entitled to any aggregate liability ceiling for service interruptions, data latency, network downtime, or consequential commercial loss.",
    redlineText:
      "Each party's total aggregate liability arising out of this Agreement shall be strictly capped at 100% of the total fees paid in the twelve (12) months preceding the incident. Neither party shall be liable for indirect or consequential damages.",
    playbookNote:
      "Original clause leaves liability uncapped. Standard corporate policy mandates an annual fee cap.",
    initialScore: 42,
    correctedScore: 96,
    keyMetric: "100% Covered",
    metricLabel: "Standard liability cap adherence",
    badgeText: "High Liability Risk",
  },
  procurement: {
    title: "Procurement & Sourcing",
    subtitle: "Stop unwanted auto-renewals with enforceable notice periods and clear cutoffs.",
    contractName: "Enterprise Global Bandwidth Lease",
    counterparty: "Nordic Fiber Systems AS",
    clauseTitle: "Term, Auto-Renewal, and Notice of Termination",
    clauseId: "Section 8.3",
    originalText:
      "This Agreement automatically renews for successive 24-month periods unless formal non-renewal notice is delivered via registered courier at least 120 days prior to term end.",
    redlineText:
      "Upon completion of the Initial Term, this Agreement shall renew on a rolling monthly basis. Either party may terminate with thirty (30) days prior written email notice.",
    playbookNote:
      "120-day courier requirement risks automatic lock-in. Replaced with standard 30-day digital notice.",
    initialScore: 58,
    correctedScore: 94,
    keyMetric: "30-Day Notice",
    metricLabel: "Flexibility window achieved",
    badgeText: "Renewal Lock-in Risk",
  },
  finance: {
    title: "Finance & Operations",
    subtitle: "Protect margins with predictable rate indexation and clear payment terms.",
    contractName: "Clean Energy Power Purchase Agreement",
    counterparty: "Iberian Renewable Power Ltd",
    clauseTitle: "Tariff Adjustment & Unilateral Price Escalation",
    clauseId: "Section 5.1",
    originalText:
      "Supplier reserves unilateral discretion to increase unit kilowatt rates each quarter based on internal energy distribution and grid balancing surcharges.",
    redlineText:
      "Rate escalations may only occur annually and shall be strictly capped at the official Consumer Price Index (CPI), never to exceed 2.5% in any calendar year.",
    playbookNote:
      "Unilateral quarterly increases create budget unpredictability. Replaced with an annual 2.5% ceiling.",
    initialScore: 35,
    correctedScore: 98,
    keyMetric: "2.5% Max Cap",
    metricLabel: "Predictable annual ceiling",
    badgeText: "Uncontrolled Cost Risk",
  },
  hr: {
    title: "People & Human Resources",
    subtitle: "Safeguard proprietary IP, ensure statutory labor compliance, and prevent wrongful termination exposure.",
    contractName: "Senior Executive Employment & Restrictive Covenants Agreement",
    counterparty: "Dr. Kiptoo Sang (Executive Appointee)",
    clauseTitle: "Post-Employment Non-Compete & IP Assignment",
    clauseId: "Section 9.4",
    originalText:
      "Employee agrees not to engage in any competing technology business worldwide for a period of five (5) years post-separation, forfeiting all accrued bonuses and deferred compensation upon departure.",
    redlineText:
      "Employee agrees not to engage in directly competing software operations within Kenya/East Africa for twelve (12) months post-separation. Inventions created using company resources belong to Employer. Statutory severance and accrued compensation remain guaranteed under the Employment Act 2007.",
    playbookNote:
      "Worldwide 5-year non-competes are legally unenforceable under Kenya Employment Act and risk invalidation. Standardized to an enforceable 12-month regional covenant with clear IP assignment.",
    initialScore: 38,
    correctedScore: 97,
    keyMetric: "12-Mo Enforceable",
    metricLabel: "Statutory labor compliance & IP protected",
    badgeText: "Unenforceable Covenants Risk",
  },
};

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Self-Service Intake",
    description: "Department heads fill standardized requisition forms with dynamic fields and sign on canvas.",
    icon: PenTool,
  },
  {
    step: "02",
    title: "Automated Policy Audit",
    description: "Incoming drafts are verified against your approved corporate playbook to flag non-standard terms.",
    icon: Scale,
  },
  {
    step: "03",
    title: "One-Click Redlining",
    description: "Instant counter-proposals are generated with approved fallback clauses ready for negotiation.",
    icon: Sparkles,
  },
  {
    step: "04",
    title: "Proactive Deadlines",
    description: "Never miss a renewal with automated 30, 60, and 90-day alerts on critical notice cutoffs.",
    icon: Clock,
  },
];

export default function LandingPage() {
  const [activeTab, setActiveTab] = React.useState<StakeholderView>("legal");
  const [isRedlineApplied, setIsRedlineApplied] = React.useState<boolean>(false);

  const activeData = PERSPECTIVES[activeTab];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/20 selection:text-primary">
      {/* =========================================================================
          PUBLIC NAVIGATION BAR
         ========================================================================= */}
      <nav className="sticky top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-sm shadow-sm transition-transform group-hover:scale-105">
              MK
            </div>
            <span className="text-xl font-bold tracking-tight text-foreground">
              Mkataba<span className="text-primary font-black">.</span>
            </span>
          </Link>

          {/* Marketing Navigation Links */}
          <div className="hidden md:flex items-center gap-7 text-xs font-bold text-muted-foreground">
            <Link
              href="/solutions"
              className="text-foreground hover:text-primary transition-colors flex items-center gap-1.5 font-extrabold"
            >
              <span>Solutions</span>
              <span className="flex size-1.5 rounded-full bg-primary animate-pulse" />
            </Link>
            <a href="#features" className="hover:text-foreground transition-colors">
              Platform Features
            </a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">
              How It Works
            </a>
            <a href="#collaboration" className="hover:text-foreground transition-colors">
              Intake & Signing
            </a>
            <a href="#studio" className="hover:text-foreground transition-colors">
              Interactive Audit
            </a>
            <a href="#security" className="hover:text-foreground transition-colors">
              Enterprise Trust
            </a>
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-3">
            <Link
              href="/auth/login"
              className="text-xs font-bold text-foreground hover:text-primary px-3 py-2 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/auth/login"
              className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/90 transition-all active:scale-[0.98]"
            >
              <span>Explore Live Demo</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </nav>

      {/* =========================================================================
          HERO SECTION: WITH INNOVATIVE ATMOSPHERIC VECTOR ART BACKDROP
         ========================================================================= */}
      <section className="relative pt-16 pb-20 md:pt-24 md:pb-28 border-b border-border overflow-hidden">
        {/* Innovative Atmospheric Background Vector Artwork */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
          <Image
            src="/images/document_management_hero.jpg"
            alt="Intelligent Contract Operations Background"
            fill
            className="object-cover object-center opacity-10 dark:opacity-15 mix-blend-luminosity scale-105"
            priority
          />
          {/* Layered Gradient Masks ensuring 100% text legibility */}
          <div className="absolute inset-0 bg-gradient-to-b from-background via-background/85 to-background" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-background/60 to-background" />
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-7 relative z-10">
          {/* Pill Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-xs font-bold text-primary shadow-xs">
            <span className="flex size-2 rounded-full bg-primary animate-pulse" />
            <Sparkles className="size-3.5" />
            <span>Modern Contract Lifecycle Management & Intake System</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-foreground leading-[1.14]">
            Enterprise contract operations,{" "}
            <span className="bg-gradient-to-r from-blue-600 via-sky-600 to-blue-700 bg-clip-text text-transparent underline decoration-primary/40 underline-offset-8">
              automated from intake to renewal.
            </span>
          </h1>

          {/* Understandable, Actionable Value Proposition */}
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-muted-foreground leading-relaxed font-medium">
            Mkataba eliminates contract bottlenecks. Enable department heads to submit requisitions with electronic signatures, audit third-party paper against your approved legal playbook, and protect margins against unwanted auto-renewals.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            <Link
              href="/auth/login"
              className="flex h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-primary px-8 text-xs sm:text-sm font-bold text-primary-foreground shadow-md hover:bg-primary/90 transition-all active:scale-[0.98]"
            >
              <span>Explore Live Workspace</span>
              <ArrowRight className="size-4" />
            </Link>
            <a
              href="#how-it-works"
              className="flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 text-xs sm:text-sm font-bold text-foreground hover:bg-muted/50 transition-colors shadow-xs"
            >
              <span>See How It Works</span>
            </a>
          </div>

          {/* Strategic Value Metric Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 pt-8 text-left">
            <div className="rounded-xl border border-border bg-card/80 backdrop-blur-md p-4 shadow-xs">
              <div className="text-xs font-bold text-muted-foreground">Turnaround Velocity</div>
              <div className="text-2xl font-black text-foreground mt-1">3.5 Days</div>
              <div className="text-[11px] text-primary font-bold mt-0.5">Down from 14-day manual cycles</div>
            </div>

            <div className="rounded-xl border border-border bg-card/80 backdrop-blur-md p-4 shadow-xs">
              <div className="text-xs font-bold text-muted-foreground">Renewal Protection</div>
              <div className="text-2xl font-black text-primary mt-1">Zero Missed</div>
              <div className="text-[11px] text-muted-foreground font-medium mt-0.5">Automated 30/60/90-day cutoffs</div>
            </div>

            <div className="rounded-xl border border-border bg-card/80 backdrop-blur-md p-4 shadow-xs">
              <div className="text-xs font-bold text-muted-foreground">Playbook Match</div>
              <div className="text-2xl font-black text-foreground mt-1">99.4%</div>
              <div className="text-[11px] text-muted-foreground font-medium mt-0.5">Standardized corporate terms</div>
            </div>

            <div className="rounded-xl border border-border bg-card/80 backdrop-blur-md p-4 shadow-xs">
              <div className="text-xs font-bold text-muted-foreground">Audit Compliance</div>
              <div className="text-2xl font-black text-foreground mt-1">100% Verifiable</div>
              <div className="text-[11px] text-muted-foreground font-medium mt-0.5">Tamper-evident SHA-256 seals</div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 1: CORE VALUE PILLARS (Easy to understand and adopt)
         ========================================================================= */}
      <section id="features" className="py-20 bg-muted/20 border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Three Common Problems Solved
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-foreground">
              Built for How Modern Organizations Actually Work
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground font-medium">
              Contracts slow companies down when intake is scattered, redlines take days, and renewals get forgotten. Mkataba fixes all three.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Pillar 1 */}
            <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-xs hover:border-primary/40 transition-colors">
              <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <FileSignature className="size-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">
                  Self-Service Departmental Intake
                </h3>
                <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                  Stop chasing scattered emails. Department heads fill standardized intake forms (NDAs, Vendor Onboarding, Capex, Software) and sign directly in their browser.
                </p>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground font-medium pt-2 border-t border-border/80">
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-primary shrink-0" />
                  <span>HTML5 interactive touch/mouse signature pad</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-primary shrink-0" />
                  <span>Dynamic fields tailored to any industry</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-primary shrink-0" />
                  <span>1-click conversion into governed contracts</span>
                </li>
              </ul>
            </div>

            {/* Pillar 2 */}
            <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-xs hover:border-primary/40 transition-colors">
              <div className="flex size-11 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600">
                <Scale className="size-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">
                  Instant Playbook Verification
                </h3>
                <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                  Counterparty paper is automatically parsed and cross-referenced with your approved legal standards, highlighting risky deviations instantly.
                </p>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground font-medium pt-2 border-t border-border/80">
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-sky-600 shrink-0" />
                  <span>Flags uncapped liability and unilateral terms</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-sky-600 shrink-0" />
                  <span>Generates approved fallback counter-language</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-sky-600 shrink-0" />
                  <span>Calculates numerical playbook risk score</span>
                </li>
              </ul>
            </div>

            {/* Pillar 3 */}
            <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-xs hover:border-primary/40 transition-colors">
              <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                <Clock className="size-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">
                  Zero Missed Renewal Cutoffs
                </h3>
                <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                  Protect budgets from surprise auto-renewals. Mkataba monitors notice periods and deliverables, alerting stakeholders well in advance.
                </p>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground font-medium pt-2 border-t border-border/80">
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-emerald-600 shrink-0" />
                  <span>Proactive alerts at 90, 60, and 30-day thresholds</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-emerald-600 shrink-0" />
                  <span>Indexation and price escalation caps</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-emerald-600 shrink-0" />
                  <span>Comprehensive milestone obligations tracking</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 2: HOW IT WORKS (Clear step-by-step adoption)
         ========================================================================= */}
      <section id="how-it-works" className="py-20 bg-background border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Simple 4-Step Process
            </span>
            <h2 className="text-3xl font-black text-foreground">
              How Agreements Flow Through Mkataba
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground font-medium">
              From department submission to post-signature compliance, every contract follows a clean, auditable path.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-border bg-card p-5 space-y-3 relative overflow-hidden"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-black text-primary bg-primary/10 px-2.5 py-1 rounded-md">
                      STEP {item.step}
                    </span>
                    <Icon className="size-4 text-muted-foreground" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                  <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 3: INNOVATIVE DISPLAY OF VECTOR IMAGE 2 (Collaboration & E-Signatures)
         ========================================================================= */}
      <section id="collaboration" className="py-20 bg-muted/20 border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* High-Impact Feature Card with Innovative Vector Artwork as Ambient Underlay */}
          <div className="relative rounded-3xl border border-primary/30 bg-slate-950 text-white overflow-hidden shadow-2xl p-6 sm:p-10 lg:p-12">
            {/* The second vector image now clearly visible and vibrant */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <Image
                src="/images/document_sharing_portal.jpg"
                alt="Multi-Party Contract Collaboration and Secure Sharing Portal"
                fill
                className="object-cover object-center scale-105 opacity-80"
                priority
              />
              {/* Soft atmospheric gradient vignette letting the artwork shine while guaranteeing readability */}
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/30" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/40" />
            </div>

            {/* Content Layer: Wrapped in frosted glass cards */}
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-5 rounded-2xl bg-slate-950/75 backdrop-blur-md p-6 sm:p-8 border border-white/10 shadow-xl">
                <div className="inline-flex items-center gap-2 bg-blue-950/80 border border-blue-500/40 px-3.5 py-1 rounded-full">
                  <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold text-blue-200 uppercase tracking-wider">
                    Collaborative Intake & Cryptographic Signing
                  </span>
                </div>

                <h2 className="text-3xl sm:text-4xl font-black text-white leading-tight">
                  Connect Legal, Procurement, and Vendors in One Secure Room
                </h2>

                <p className="text-sm sm:text-base text-slate-300 font-medium leading-relaxed">
                  Eliminate fragmented signature links. Department heads, legal counsel, and counterparties review and sign documents with legally binding e-signatures backed by tamper-evident SHA-256 certificates.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-sky-400">
                      <ShieldCheck className="size-4" />
                      <span>ESIGN & UETA Compliant</span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-medium">
                      Legally enforceable electronic signatures across all jurisdictions.
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                      <Lock className="size-4" />
                      <span>SHA-256 Audit Seal</span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-medium">
                      Cryptographic timestamp and IP logging guarantee tamper prevention.
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <Link
                    href="/auth/login"
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-primary/90 transition-all"
                  >
                    <span>Test Intake & Signing in Demo</span>
                    <ArrowRight className="size-4" />
                  </Link>
                  <Link
                    href="/solutions"
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 px-5 py-3 text-xs sm:text-sm font-bold text-slate-200 transition-colors"
                  >
                    <span>Explore Department Solutions</span>
                  </Link>
                </div>
              </div>

              {/* Right Column: Live Telemetry Preview Card in Glass Panel */}
              <div className="lg:col-span-5 space-y-3">
                <div className="rounded-2xl border border-white/10 bg-slate-900/85 backdrop-blur-xl p-5 space-y-4 shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="size-2 rounded-full bg-emerald-400" />
                      <span className="text-xs font-bold text-slate-200">
                        Active Signing Requisition
                      </span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-sky-400 bg-sky-950/80 px-2 py-0.5 rounded border border-sky-800">
                      REQ-2026-084
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>Department:</span>
                      <span className="font-bold text-slate-200">Global Infrastructure & IT</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Estimated Value:</span>
                      <span className="font-bold text-emerald-400">KES 62,500,000 / year</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Sign-off Status:</span>
                      <span className="font-bold text-emerald-400">Department Head Signed ✓</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Next Action:</span>
                      <span className="font-bold text-sky-400">Procurement CFO Approval</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
                    <div className="text-[10px] uppercase font-bold text-slate-500">
                      Audit Fingerprint (SHA-256)
                    </div>
                    <div className="text-[11px] font-mono text-slate-300 truncate">
                      e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 4: INTERACTIVE PLAYBOOK REDLINE STUDIO
         ========================================================================= */}
      <section id="studio" className="py-20 bg-background border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Interactive Playbook Studio
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-foreground mt-1">
                See How Mkataba Catches Risky Contract Language
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-xl font-medium">
                Select a business stakeholder to test how counterparty draft terms are audited against your approved corporate playbook.
              </p>
            </div>

            {/* Stakeholder Perspective Toggles */}
            <div className="flex flex-wrap bg-card p-1 rounded-xl border border-border shadow-xs text-xs">
              {(["legal", "procurement", "finance", "hr"] as StakeholderView[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => {
                    setActiveTab(tab);
                    setIsRedlineApplied(false);
                  }}
                  className={cn(
                    "px-3.5 py-1.5 rounded-lg font-bold transition-all capitalize",
                    activeTab === tab
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab === "hr" ? "People & HR" : tab}
                </button>
              ))}
            </div>
          </div>

          {/* Studio Container */}
          <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between border-b border-border bg-muted/40 px-5 py-3 gap-2">
              <div className="flex items-center gap-3">
                <FileText className="size-4 text-primary" />
                <span className="text-xs font-bold text-foreground">
                  {activeData.contractName}
                </span>
                <span className="text-xs text-muted-foreground font-medium hidden sm:inline">
                  • {activeData.counterparty}
                </span>
              </div>
              <span className="rounded-full bg-destructive/10 text-destructive border border-destructive/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                {activeData.badgeText}
              </span>
            </div>

            {/* Main Interactive Body */}
            <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Draft & Redline */}
              <div className="lg:col-span-8 space-y-4">
                <div>
                  <div className="text-xs font-bold text-foreground">
                    {activeData.clauseId} &mdash; {activeData.clauseTitle}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5 font-medium">
                    {activeData.playbookNote}
                  </div>
                </div>

                {/* Diff Viewer Card */}
                <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3 font-mono text-xs">
                  {/* Original Text */}
                  <div className="space-y-1">
                    <div className="text-[10px] uppercase font-bold text-muted-foreground flex items-center justify-between">
                      <span>Counterparty Draft</span>
                      <span className="text-destructive font-sans font-bold">Non-Standard</span>
                    </div>
                    <p
                      className={cn(
                        "p-3 rounded-lg border text-xs leading-relaxed transition-all",
                        isRedlineApplied
                          ? "bg-card text-muted-foreground/60 border-border line-through"
                          : "bg-destructive/10 text-foreground border-destructive/20"
                      )}
                    >
                      &ldquo;{activeData.originalText}&rdquo;
                    </p>
                  </div>

                  {/* Playbook Standard Insertion */}
                  <div className="space-y-1">
                    <div className="text-[10px] uppercase font-bold text-primary flex items-center justify-between">
                      <span>Mkataba Approved Redline</span>
                      <span className="text-primary font-sans font-bold">Standard Clause</span>
                    </div>
                    <p
                      className={cn(
                        "p-3 rounded-lg border text-xs leading-relaxed transition-all",
                        isRedlineApplied
                          ? "bg-primary/10 text-foreground border-primary/30 font-semibold"
                          : "bg-card text-muted-foreground border-border"
                      )}
                    >
                      &ldquo;{activeData.redlineText}&rdquo;
                    </p>
                  </div>
                </div>

                {/* Controls */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-muted-foreground font-medium">
                    {isRedlineApplied
                      ? "Approved standard applied to draft agreement."
                      : "Click to apply your pre-approved corporate standard."}
                  </span>

                  <button
                    onClick={() => setIsRedlineApplied(!isRedlineApplied)}
                    className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary/90 transition-all active:scale-[0.98]"
                  >
                    {isRedlineApplied ? (
                      <>
                        <RefreshCw className="size-3.5" />
                        <span>Revert to Counterparty Draft</span>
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

              {/* Right Column: Scorecard */}
              <div className="lg:col-span-4 rounded-xl border border-border bg-muted/10 p-5 space-y-4">
                <div>
                  <div className="text-xs font-bold text-foreground">Playbook Conformance</div>
                  <div className="text-2xl font-black text-foreground mt-1 tabular-nums">
                    {isRedlineApplied ? `${activeData.correctedScore}/100` : `${activeData.initialScore}/100`}
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      isRedlineApplied ? "bg-primary" : "bg-destructive"
                    )}
                    style={{
                      width: `${isRedlineApplied ? activeData.correctedScore : activeData.initialScore}%`,
                    }}
                  />
                </div>

                <div className="rounded-lg border border-border bg-card p-3 space-y-1">
                  <div className="text-[11px] font-bold text-foreground">Operational Outcome</div>
                  <div className="text-base font-black text-primary">
                    {isRedlineApplied ? activeData.keyMetric : "Action Required"}
                  </div>
                  <div className="text-[11px] text-muted-foreground font-medium">
                    {activeData.metricLabel}
                  </div>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed font-medium">
                  {isRedlineApplied
                    ? "Agreement now complies with standard operating policy. Ready for internal circulation and stakeholder signing."
                    : "Significant risk deviation flagged. Counterparty language exceeds approved organizational risk thresholds."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 5: ENTERPRISE SECURITY & COMPLIANCE
         ========================================================================= */}
      <section id="security" className="py-20 bg-muted/20 border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Enterprise Governance
            </span>
            <h2 className="text-3xl font-black text-foreground">
              Security & Compliance Built In
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground font-medium">
              Architected to protect sensitive commercial terms, IP, and personal data across global enterprise standards.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl border border-border bg-card space-y-2 shadow-xs">
              <ShieldCheck className="size-5 text-emerald-600" />
              <h3 className="text-xs font-bold text-foreground">SOC-2 Type II Certified</h3>
              <p className="text-[11px] text-muted-foreground font-medium leading-relaxed">
                Independent yearly auditing guarantees stringent controls over data security, availability, and confidentiality.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card space-y-2 shadow-xs">
              <Lock className="size-5 text-primary" />
              <h3 className="text-xs font-bold text-foreground">AES-256 & TLS 1.3</h3>
              <p className="text-[11px] text-muted-foreground font-medium leading-relaxed">
                All contract drafts, attachments, and biometric signatures are encrypted at rest and in transit.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card space-y-2 shadow-xs">
              <BadgeCheck className="size-5 text-sky-600" />
              <h3 className="text-xs font-bold text-foreground">Multi-Industry Adaptable</h3>
              <p className="text-[11px] text-muted-foreground font-medium leading-relaxed">
                Pre-configured governance templates for Healthcare (HIPAA), FinTech (PCI-DSS), and Construction (FIDIC).
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card space-y-2 shadow-xs">
              <Users2 className="size-5 text-indigo-600" />
              <h3 className="text-xs font-bold text-foreground">Delegation of Authority</h3>
              <p className="text-[11px] text-muted-foreground font-medium leading-relaxed">
                Tiered financial approval matrix enforces dual-control authorization before any contract is executed.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          FINAL LAUNCH CTA
         ========================================================================= */}
      <section className="py-20 bg-background border-b border-border">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary">
            <Sparkles className="size-3.5" />
            <span>Ready for Production Deployment</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground">
            Bring total clarity to your contract operations today.
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto font-medium">
            Step directly into the live workspace to test contract intake, departmental forms, and automated playbook redlining.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            <Link
              href="/auth/login"
              className="flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-primary px-8 text-xs sm:text-sm font-bold text-primary-foreground shadow-md hover:bg-primary/90 transition-all active:scale-[0.98]"
            >
              <span>Explore Live Workspace</span>
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/auth/login"
              className="flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 text-xs sm:text-sm font-bold text-foreground hover:bg-muted/50 transition-colors shadow-xs"
            >
              <span>Instant Guest Login</span>
            </Link>
          </div>
        </div>
      </section>

      {/* =========================================================================
          CLEAN ENTERPRISE PUBLIC FOOTER (No Internal Dashboard Links)
         ========================================================================= */}
      <footer className="border-t border-border bg-card py-14 text-xs text-muted-foreground mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            {/* Brand Column */}
            <div className="col-span-2 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-xs shadow-xs">
                  MK
                </div>
                <span className="font-bold text-foreground text-base">
                  Mkataba<span className="text-primary font-black">.</span>
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-medium max-w-sm leading-relaxed">
                The modern contract lifecycle operations platform. Streamline intake, enforce playbook compliance, redline third-party paper, and protect margins against auto-renewals.
              </p>
              <div className="text-[11px] text-muted-foreground font-medium">
                SOC-2 Type II Certified • ISO 27001 Compliant • ESIGN Enforceable
              </div>
            </div>

            {/* Product Column */}
            <div className="space-y-3">
              <div className="font-bold text-foreground text-xs uppercase tracking-wider">
                Product
              </div>
              <ul className="space-y-2 font-medium">
                <li>
                  <a href="#features" className="hover:text-foreground transition-colors">
                    Intake & Forms Engine
                  </a>
                </li>
                <li>
                  <a href="#studio" className="hover:text-foreground transition-colors">
                    Playbook Redline Studio
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-foreground transition-colors">
                    Workflow Automation
                  </a>
                </li>
                <li>
                  <a href="#collaboration" className="hover:text-foreground transition-colors">
                    E-Signatures & Audit Trail
                  </a>
                </li>
                <li>
                  <a href="#security" className="hover:text-foreground transition-colors">
                    Renewal Tracking
                  </a>
                </li>
              </ul>
            </div>

            {/* Solutions Column */}
            <div className="space-y-3">
              <div className="font-bold text-foreground text-xs uppercase tracking-wider">
                Solutions
              </div>
              <ul className="space-y-2 font-medium">
                <li>
                  <Link href="/solutions#hr" className="hover:text-primary transition-colors flex items-center gap-1.5">
                    <span>People & HR Operations</span>
                    <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold">New</span>
                  </Link>
                </li>
                <li>
                  <Link href="/solutions#legal" className="hover:text-foreground transition-colors">
                    General Counsel & Legal
                  </Link>
                </li>
                <li>
                  <Link href="/solutions#procurement" className="hover:text-foreground transition-colors">
                    Procurement & Sourcing
                  </Link>
                </li>
                <li>
                  <Link href="/solutions#finance" className="hover:text-foreground transition-colors">
                    Finance & Commercial Operations
                  </Link>
                </li>
                <li>
                  <Link href="/solutions#industries" className="hover:text-foreground transition-colors">
                    Healthcare & Life Sciences
                  </Link>
                </li>
                <li>
                  <Link href="/solutions#industries" className="hover:text-foreground transition-colors">
                    FinTech & Enterprise SaaS
                  </Link>
                </li>
              </ul>
            </div>

            {/* Legal & Governance Column */}
            <div className="space-y-3">
              <div className="font-bold text-foreground text-xs uppercase tracking-wider">
                Company & Legal
              </div>
              <ul className="space-y-2 font-medium">
                <li>
                  <a href="#" className="hover:text-foreground transition-colors">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-foreground transition-colors">
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-foreground transition-colors">
                    Security Whitepaper
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-foreground transition-colors">
                    Compliance Architecture
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-foreground transition-colors">
                    Contact Enterprise Sales
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-border/80 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] font-medium text-muted-foreground">
            <div>&copy; {new Date().getFullYear()} Mkataba Enterprise Inc. All rights reserved.</div>
            <div className="flex items-center gap-6">
              <a href="#" className="hover:text-foreground transition-colors">Trust Center</a>
              <a href="#" className="hover:text-foreground transition-colors">System Status</a>
              <a href="#" className="hover:text-foreground transition-colors">Security Disclosures</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}