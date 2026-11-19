"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  FileText,
  Scale,
  Users2,
  Clock,
  TrendingUp,
  AlertTriangle,
  ChevronRight,
  Check,
  RefreshCw,
  Building2,
  Lock,
  PenTool,
  BadgeCheck,
  FileCheck2,
  Shield,
  FileSignature,
  FileSpreadsheet,
  Globe,
  Briefcase,
  Layers,
  HeartPulse,
  HardHat,
  CreditCard,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Laptop,
} from "lucide-react";
import { cn } from "@/lib/utils";

type SolutionTab = "hr" | "legal" | "procurement" | "finance" | "industries";

export default function SolutionsPage() {
  const [activeTab, setActiveTab] = React.useState<SolutionTab>("hr");
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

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
              href="/"
              className="hover:text-foreground transition-colors"
            >
              Home
            </Link>
            <Link
              href="/solutions"
              className="text-foreground transition-colors font-extrabold flex items-center gap-1.5"
            >
              <span className="text-primary">Solutions</span>
              <span className="flex size-1.5 rounded-full bg-primary" />
            </Link>
            <a href="#how-mkataba-sorts-them" className="hover:text-foreground transition-colors">
              How It Sorts Them All
            </a>
            <a href="#matrix" className="hover:text-foreground transition-colors">
              Department Matrix
            </a>
            <a href="#faq" className="hover:text-foreground transition-colors">
              FAQ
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
          HERO SECTION: ENTERPRISE SOLUTIONS OVERVIEW
         ========================================================================= */}
      <section className="relative pt-16 pb-20 md:pt-20 md:pb-24 border-b border-border overflow-hidden bg-muted/20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-xs font-bold text-primary shadow-xs">
            <Sparkles className="size-3.5" />
            <span>Cross-Departmental Contract Operations & Governance</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-foreground leading-[1.12]">
            Engineered for every department.{" "}
            <span className="bg-gradient-to-r from-blue-600 via-sky-600 to-blue-700 bg-clip-text text-transparent">
              Governed by one intelligent system.
            </span>
          </h1>

          <p className="max-w-3xl mx-auto text-base sm:text-lg text-muted-foreground leading-relaxed font-medium">
            From General HR and talent operations to Legal counsel, Procurement sourcing, and Finance controls—discover how Mkataba eliminates organizational bottlenecks, enforces approved playbooks, and automates contract lifecycle management in KES.
          </p>

          {/* Quick Department Selector Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
            <button
              onClick={() => {
                setActiveTab("hr");
                const el = document.getElementById("department-breakdown");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all",
                activeTab === "hr"
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card hover:bg-muted text-foreground border-border"
              )}
            >
              <Users2 className="size-4 text-amber-500" />
              <span>People & General HR</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("legal");
                const el = document.getElementById("department-breakdown");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all",
                activeTab === "legal"
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card hover:bg-muted text-foreground border-border"
              )}
            >
              <Scale className="size-4 text-sky-500" />
              <span>Legal & General Counsel</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("procurement");
                const el = document.getElementById("department-breakdown");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all",
                activeTab === "procurement"
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card hover:bg-muted text-foreground border-border"
              )}
            >
              <Briefcase className="size-4 text-emerald-500" />
              <span>Procurement & Sourcing</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("finance");
                const el = document.getElementById("department-breakdown");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all",
                activeTab === "finance"
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card hover:bg-muted text-foreground border-border"
              )}
            >
              <CreditCard className="size-4 text-indigo-500" />
              <span>Finance & Operations</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("industries");
                const el = document.getElementById("department-breakdown");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all",
                activeTab === "industries"
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card hover:bg-muted text-foreground border-border"
              )}
            >
              <Building2 className="size-4 text-purple-500" />
              <span>Industry Verticals</span>
            </button>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 1: THE ARCHITECTURAL CORE: "HOW MKATABA SORTS THEM ALL"
         ========================================================================= */}
      <section id="how-mkataba-sorts-them" className="py-20 bg-background border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Unified Operating System
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-foreground">
              How Mkataba Sorts Them All
            </h2>
            <p className="text-sm text-muted-foreground font-medium">
              Regardless of whether a contract originates from HR, Legal, Procurement, or Finance, every document flows through an automated 5-stage governance pipeline.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 relative">
            {/* Step 1 */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3 relative">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-black text-primary bg-primary/10 px-2 py-0.5 rounded">
                  01
                </span>
                <PenTool className="size-4 text-muted-foreground" />
              </div>
              <h3 className="text-sm font-bold text-foreground">Self-Service Intake</h3>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                Department heads fill standardized digital questionnaires with dynamic fields and sign on touch canvas. No lost emails or untracked PDFs.
              </p>
              <div className="text-[11px] font-bold text-primary pt-1 border-t border-border/80">
                Guaranteed required fields
              </div>
            </div>

            {/* Step 2 */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3 relative">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-black text-sky-600 bg-sky-500/10 px-2 py-0.5 rounded">
                  02
                </span>
                <Scale className="size-4 text-sky-600" />
              </div>
              <h3 className="text-sm font-bold text-foreground">Playbook & Legal Audit</h3>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                Incoming paper is parsed with high-accuracy OCR. Non-standard liability, missing statutory terms, and unfavorable clauses are automatically redlined.
              </p>
              <div className="text-[11px] font-bold text-sky-600 pt-1 border-t border-border/80">
                Instant numerical risk score
              </div>
            </div>

            {/* Step 3 */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3 relative">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-black text-indigo-600 bg-indigo-500/10 px-2 py-0.5 rounded">
                  03
                </span>
                <Layers className="size-4 text-indigo-600" />
              </div>
              <h3 className="text-sm font-bold text-foreground">Tiered DoA Routing</h3>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                Delegation of Authority matrix automatically routes requisitions based on KES spend thresholds and risk ratings before signature generation.
              </p>
              <div className="text-[11px] font-bold text-indigo-600 pt-1 border-t border-border/80">
                Four-eyes principle enforced
              </div>
            </div>

            {/* Step 4 */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3 relative">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-black text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded">
                  04
                </span>
                <Lock className="size-4 text-emerald-600" />
              </div>
              <h3 className="text-sm font-bold text-foreground">Cryptographic Signing</h3>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                Execute contracts with legally binding sequential or parallel e-signatures, backed by tamper-evident SHA-256 audit certificates under KICA & ESIGN.
              </p>
              <div className="text-[11px] font-bold text-emerald-600 pt-1 border-t border-border/80">
                Court-admissible execution
              </div>
            </div>

            {/* Step 5 */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3 relative">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-black text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded">
                  05
                </span>
                <Clock className="size-4 text-amber-600" />
              </div>
              <h3 className="text-sm font-bold text-foreground">Lifecycle Sentinel</h3>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                Post-execution tracking monitors 90/60/30-day auto-renewal cutoffs, milestone deliverables, rate indexations, and employee probationary milestones.
              </p>
              <div className="text-[11px] font-bold text-amber-600 pt-1 border-t border-border/80">
                Zero surprise lock-ins
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 2: DEEP-DIVE DEPARTMENTAL SOLUTIONS SHOWCASE
         ========================================================================= */}
      <section id="department-breakdown" className="py-20 bg-muted/20 border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Tab Navigation Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2 border-b border-border pb-4">
            <button
              onClick={() => setActiveTab("hr")}
              className={cn(
                "flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all",
                activeTab === "hr"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card hover:bg-muted text-muted-foreground"
              )}
            >
              <Users2 className="size-4" />
              <span>People & General HR</span>
            </button>

            <button
              onClick={() => setActiveTab("legal")}
              className={cn(
                "flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all",
                activeTab === "legal"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card hover:bg-muted text-muted-foreground"
              )}
            >
              <Scale className="size-4" />
              <span>Legal & General Counsel</span>
            </button>

            <button
              onClick={() => setActiveTab("procurement")}
              className={cn(
                "flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all",
                activeTab === "procurement"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card hover:bg-muted text-muted-foreground"
              )}
            >
              <Briefcase className="size-4" />
              <span>Procurement & Sourcing</span>
            </button>

            <button
              onClick={() => setActiveTab("finance")}
              className={cn(
                "flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all",
                activeTab === "finance"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card hover:bg-muted text-muted-foreground"
              )}
            >
              <CreditCard className="size-4" />
              <span>Finance & Operations</span>
            </button>

            <button
              onClick={() => setActiveTab("industries")}
              className={cn(
                "flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all",
                activeTab === "industries"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card hover:bg-muted text-muted-foreground"
              )}
            >
              <Building2 className="size-4" />
              <span>Industry Verticals</span>
            </button>
          </div>

          {/* =========================================================================
              TAB CONTENT 1: PEOPLE & GENERAL HR OPERATIONS
             ========================================================================= */}
          {activeTab === "hr" && (
            <div className="space-y-10 animate-in fade-in duration-300">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-bold text-amber-600">
                    <Users2 className="size-3.5" />
                    <span>General HR & Talent Operations</span>
                  </div>

                  <h2 className="text-3xl sm:text-4xl font-black text-foreground">
                    Streamline Offer-to-Contract While Safeguarding Corporate IP
                  </h2>

                  <p className="text-sm sm:text-base text-muted-foreground font-medium leading-relaxed">
                    HR operations frequently suffer from scattered offer letters, un-enforced intellectual property assignment deeds, missed 3/6-month probationary review dates (which risk unintended permanent tenure), and legally invalid non-compete clauses.
                  </p>

                  <div className="space-y-3 pt-2">
                    <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <Check className="size-4 text-emerald-600" />
                        <span>Automated Employment Contract Generator</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        Hiring managers fill candidate details with compensation in KES, salary grade, and position. Mkataba generates fully governed employment agreements compliant with the Kenya Employment Act 2007.
                      </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <Check className="size-4 text-emerald-600" />
                        <span>Restricted Level-4 Executive Vault</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        Highly sensitive executive compensation packages, separation deeds, and disciplinary agreements are cryptographically quarantined to designated HR VPs and General Counsel.
                      </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <Check className="size-4 text-emerald-600" />
                        <span>Probationary & Fixed-Term Expiry Sentinel</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        Automated alerts trigger 30 days before statutory 3-month or 6-month probation windows conclude, and 60 days before expatriate work permits or fixed-term consultant contracts expire.
                      </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <Check className="size-4 text-emerald-600" />
                        <span>Enforceable Restrictive Covenants & IP Assignment</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        Audits post-employment non-competes to ensure geographic boundaries and 12-month duration limits are legally enforceable under regional courts.
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center gap-3">
                    <Link
                      href="/forms"
                      className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs sm:text-sm font-bold text-primary-foreground shadow-md hover:bg-primary/90 transition-all"
                    >
                      <span>Try HR Intake Requisition Form</span>
                      <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </div>

                {/* Right Column: HR Interactive Mock Telemetry */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="rounded-2xl border border-border bg-card p-6 space-y-5 shadow-lg">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                      <div className="flex items-center gap-2">
                        <span className="size-2 rounded-full bg-amber-500 animate-pulse" />
                        <span className="text-xs font-bold text-foreground">
                          HR Requisition Under Review
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                        REQ-2026-0043
                      </span>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Contract Type:</span>
                        <span className="font-bold text-foreground">Executive Employment & IP</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Candidate Appointee:</span>
                        <span className="font-bold text-foreground">Dr. Kiptoo Sang</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Compensation Package:</span>
                        <span className="font-bold text-emerald-600">KES 24,000,000 / year</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Probationary Period:</span>
                        <span className="font-bold text-foreground">6 Months (Alert set for Day 150)</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Non-Compete Term:</span>
                        <span className="font-bold text-primary">12 Months (Enforceable)</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Statutory Act Alignment:</span>
                        <span className="font-bold text-emerald-600">Kenya Employment Act 2007 ✓</span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-1.5">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground">
                        Confidential HR Vault Hash
                      </div>
                      <div className="text-[11px] font-mono text-foreground truncate">
                        9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b
                      </div>
                    </div>

                    <div className="text-[11px] text-muted-foreground italic">
                      Automated audit verified candidate background check, tax PIN compliance, and signed IP assignment schedule.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB CONTENT 2: LEGAL & GENERAL COUNSEL
             ========================================================================= */}
          {activeTab === "legal" && (
            <div className="space-y-10 animate-in fade-in duration-300">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3.5 py-1 text-xs font-bold text-sky-600">
                    <Scale className="size-3.5" />
                    <span>Legal & General Counsel Operations</span>
                  </div>

                  <h2 className="text-3xl sm:text-4xl font-black text-foreground">
                    Eliminate Redlining Fatigue with Playbook-Enforced Governance
                  </h2>

                  <p className="text-sm sm:text-base text-muted-foreground font-medium leading-relaxed">
                    General Counsel and legal teams waste hundreds of hours reviewing repetitive vendor drafts, hunting for uncapped consequential damages, checking indemnities, and redlining hostile third-party paper.
                  </p>

                  <div className="space-y-3 pt-2">
                    <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <Check className="size-4 text-sky-600" />
                        <span>Automated Liability Super-Cap Audit</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        Instantly flags uncapped liability and replaces rogue language with your corporate 100% trailing 12-month fees paid cap in KES.
                      </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <Check className="size-4 text-sky-600" />
                        <span>Pre-Approved Fallback Clause Library</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        Attorneys don’t need to rewrite counter-proposals from scratch. 1-click fallback injection applies pre-approved standard corporate clauses.
                      </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <Check className="size-4 text-sky-600" />
                        <span>Governing Law & Dispute Resolution Guardrails</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        Standardizes arbitration venues and enforces the Laws of Kenya (High Court Commercial Division) or approved East African jurisdictions.
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center gap-3">
                    <Link
                      href="/templates"
                      className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs sm:text-sm font-bold text-primary-foreground shadow-md hover:bg-primary/90 transition-all"
                    >
                      <span>Explore Clause & Playbook Library</span>
                      <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-lg">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                      <span className="text-xs font-bold text-foreground">Playbook Risk Scorecard</span>
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded">
                        Score: 96/100
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Contract:</span>
                        <span className="font-bold text-foreground">Multi-Region Cloud Infra MSA</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Counterparty:</span>
                        <span className="font-bold text-foreground">Acme Cloud Technologies</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Value:</span>
                        <span className="font-bold text-foreground">KES 188,500,000</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Liability Cap:</span>
                        <span className="font-bold text-emerald-600">KES 188.5M (12-Mo Trailing Fees)</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Indemnification:</span>
                        <span className="font-bold text-foreground">Mutual IP Indemnity with Gross Negligence carve-out</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 font-medium">
                      ✓ Zero non-standard liability deviations detected. Ready for executive countersignature.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB CONTENT 3: PROCUREMENT & SOURCING
             ========================================================================= */}
          {activeTab === "procurement" && (
            <div className="space-y-10 animate-in fade-in duration-300">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold text-emerald-600">
                    <Briefcase className="size-3.5" />
                    <span>Procurement & Sourcing Operations</span>
                  </div>

                  <h2 className="text-3xl sm:text-4xl font-black text-foreground">
                    Stop Unwanted Auto-Renewals and Master Vendor Obligations
                  </h2>

                  <p className="text-sm sm:text-base text-muted-foreground font-medium leading-relaxed">
                    Enterprises lose millions annually to surprise software renewals, unmonitored SLA penalties, off-contract maverick spend, and vendor rate escalations that kick in automatically.
                  </p>

                  <div className="space-y-3 pt-2">
                    <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <Check className="size-4 text-emerald-600" />
                        <span>Automated Renewal Cutoff Alarms</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        Replaces 120-day courier traps with 30-day digital notice terms. Proactive alerts fire at 90, 60, and 30 days before lock-in cutoffs.
                      </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <Check className="size-4 text-emerald-600" />
                        <span>Vendor Statutory Verification</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        Standardizes counterparty onboarding with required statutory fields: KRA PIN, Tax Compliance Certificate verification, and CR12 directors logging.
                      </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <Check className="size-4 text-emerald-600" />
                        <span>CPI Price Escalation Ceilings</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        Guarantees vendor price increases cannot exceed official inflation indexation (CPI), capping annual price adjustments at a maximum 2.5%.
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center gap-3">
                    <Link
                      href="/contracts"
                      className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs sm:text-sm font-bold text-primary-foreground shadow-md hover:bg-primary/90 transition-all"
                    >
                      <span>View Sourcing Repository</span>
                      <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-lg">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                      <span className="text-xs font-bold text-foreground">Sourcing Capex Requisition</span>
                      <span className="text-xs font-mono font-bold text-primary">REQ-2026-0042</span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Vendor:</span>
                        <span className="font-bold text-foreground">Cisco Systems East Africa Ltd</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Vendor KRA PIN:</span>
                        <span className="font-bold text-foreground">P051294821Z (Verified)</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Spend Amount:</span>
                        <span className="font-bold text-foreground">KES 19,500,000</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Approval Path:</span>
                        <span className="font-bold text-sky-600">Tier-2: Head of Sourcing & CFO</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Hardware Warranty:</span>
                        <span className="font-bold text-emerald-600">36 Months Full SLA</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-xs text-primary font-medium">
                      ✓ Converted directly from approved requisition into executed MSA MKT-2026-098.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB CONTENT 4: FINANCE & OPERATIONS
             ========================================================================= */}
          {activeTab === "finance" && (
            <div className="space-y-10 animate-in fade-in duration-300">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-bold text-indigo-600">
                    <CreditCard className="size-3.5" />
                    <span>Finance & Commercial Operations</span>
                  </div>

                  <h2 className="text-3xl sm:text-4xl font-black text-foreground">
                    Protect Gross Margins and Link Cash Disbursements to Milestones
                  </h2>

                  <p className="text-sm sm:text-base text-muted-foreground font-medium leading-relaxed">
                    Finance leadership needs total predictability over cash outflows. Mkataba binds contract payment installments directly to cryptographic proof of deliverable acceptance and strict Delegation of Authority matrices in KES.
                  </p>

                  <div className="space-y-3 pt-2">
                    <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <Check className="size-4 text-indigo-600" />
                        <span>Delegation of Authority (DoA) Thresholds</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        Contracts under KES 6,500,000 route to Department Heads. Requisitions up to KES 32,500,000 mandate CFO authorization. Over KES 32.5M triggers four-eyes dual executive controls.
                      </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <Check className="size-4 text-indigo-600" />
                        <span>Milestone-Gated Disbursements</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        Disbursements (e.g. 20% on signing, 40% on UAT, 40% production release) cannot be initiated in Accounts Payable until a counter-signed milestone completion certificate is lodged.
                      </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <Check className="size-4 text-indigo-600" />
                        <span>Multi-Currency Governance</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        Dominantly values portfolios in KES while supporting seamless multi-currency hedging and tracking across USD, EUR, and GBP with daily Central Bank FX rates.
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center gap-3">
                    <Link
                      href="/reports"
                      className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs sm:text-sm font-bold text-primary-foreground shadow-md hover:bg-primary/90 transition-all"
                    >
                      <span>Explore Financial Spend Reports</span>
                      <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-lg">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                      <span className="text-xs font-bold text-foreground">Active Milestone Schedule</span>
                      <span className="text-xs font-mono font-bold text-emerald-600">KES 106.6M SOW</span>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-1">
                        <div className="flex justify-between font-bold">
                          <span>Milestone 1: Project Kickoff & Signing</span>
                          <span className="text-emerald-600">KES 21,320,000 (20%) ✓</span>
                        </div>
                        <div className="text-[11px] text-muted-foreground">Disbursed upon bilateral contract execution</div>
                      </div>

                      <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-1">
                        <div className="flex justify-between font-bold">
                          <span>Milestone 2: User Acceptance Testing (UAT)</span>
                          <span className="text-sky-600">KES 42,640,000 (40%)</span>
                        </div>
                        <div className="text-[11px] text-muted-foreground">Pending Head of Engineering signoff certificate</div>
                      </div>

                      <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-1">
                        <div className="flex justify-between font-bold">
                          <span>Milestone 3: Production Rollout</span>
                          <span className="text-muted-foreground">KES 42,640,000 (40%)</span>
                        </div>
                        <div className="text-[11px] text-muted-foreground">Scheduled for Q3 2026</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB CONTENT 5: INDUSTRY VERTICALS
             ========================================================================= */}
          {activeTab === "industries" && (
            <div className="space-y-8 animate-in fade-in duration-300">
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  Specialized Industry Frameworks
                </span>
                <h2 className="text-3xl font-black text-foreground">
                  Pre-Configured Governance for Specialized Sectors
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground font-medium">
                  Mkataba includes built-in compliance schemas tailored for highly regulated business environments.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* FinTech & Banking */}
                <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-xs">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <CreditCard className="size-6" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">FinTech & Commercial Banking</h3>
                  <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                    Designed for Central Bank of Kenya (CBK) prudential guidelines, PCI-DSS payment gateways, and mandatory merchant reconciliation addenda.
                  </p>
                  <ul className="space-y-2 text-xs text-muted-foreground font-medium pt-2 border-t border-border">
                    <li className="flex items-center gap-2">
                      <Check className="size-3.5 text-primary shrink-0" />
                      <span>Regulatory compliance indemnification</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="size-3.5 text-primary shrink-0" />
                      <span>Data localization & cloud residency checks</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="size-3.5 text-primary shrink-0" />
                      <span>7-year financial record retention seals</span>
                    </li>
                  </ul>
                </div>

                {/* Healthcare & Pharmaceuticals */}
                <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-xs">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600">
                    <HeartPulse className="size-6" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">Healthcare & Life Sciences</h3>
                  <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                    Tailored for diagnostic labs, medical equipment distributors, and hospitals managing Protected Health Information (PHI) under Data Protection Acts.
                  </p>
                  <ul className="space-y-2 text-xs text-muted-foreground font-medium pt-2 border-t border-border">
                    <li className="flex items-center gap-2">
                      <Check className="size-3.5 text-sky-600 shrink-0" />
                      <span>Business Associate Agreements (BAA)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="size-3.5 text-sky-600 shrink-0" />
                      <span>24-hour mandatory breach notification SLAs</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="size-3.5 text-sky-600 shrink-0" />
                      <span>Cold-chain spoilage liability protection</span>
                    </li>
                  </ul>
                </div>

                {/* Construction & Infrastructure */}
                <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-xs">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                    <HardHat className="size-6" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">Construction & Civil Engineering</h3>
                  <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                    Engineered for FIDIC, NEC, and AIA subcontractor agreements, tracking defect liability periods, site safety covenants, and retention releases.
                  </p>
                  <ul className="space-y-2 text-xs text-muted-foreground font-medium pt-2 border-t border-border">
                    <li className="flex items-center gap-2">
                      <Check className="size-3.5 text-amber-600 shrink-0" />
                      <span>5% and 10% defect retention monies tracking</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="size-3.5 text-amber-600 shrink-0" />
                      <span>12 to 24-month post-completion warranty alerts</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="size-3.5 text-amber-600 shrink-0" />
                      <span>Unconditional mechanic lien waiver verification</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* =========================================================================
          SECTION 3: CROSS-DEPARTMENTAL COMPARISON MATRIX
         ========================================================================= */}
      <section id="matrix" className="py-20 bg-background border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Feature Matrix
            </span>
            <h2 className="text-3xl font-black text-foreground">
              How Mkataba Compares Across Departments
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground font-medium">
              Every department gains tailored tools while the organization maintains one unified audit trail.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground font-bold">
                    <th className="p-4">Operational Capability</th>
                    <th className="p-4">People & HR</th>
                    <th className="p-4">Legal & Counsel</th>
                    <th className="p-4">Procurement & Sourcing</th>
                    <th className="p-4">Finance & Leadership</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  <tr>
                    <td className="p-4 font-bold text-foreground">Standardized Intake Forms</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Offer & Covenants</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ NDAs & Third-Party</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Capex Requisitions</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Budget Authorization</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-foreground">Automated Risk Auditing</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Labor Act compliance</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Uncapped liability flags</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Lock-in renewals</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Unilateral rate hikes</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-foreground">Delegation of Authority (DoA)</td>
                    <td className="p-4 text-muted-foreground">Compensation bands</td>
                    <td className="p-4 text-muted-foreground">Risk-based escalation</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ KES 6.5M / 32.5M rules</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Four-eyes approval</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-foreground">Electronic Signatures</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ 60-second mobile sign</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Sequential execution</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Parallel vendor sign</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Board token seal</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-foreground">Proactive Deadline Sentinel</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Probation & Permits</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Jurisdiction notice</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ 30/60/90-day cutoffs</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Milestone payments</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-foreground">Restricted Privacy Vault</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Level-4 Executive</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ M&A Confidentiality</td>
                    <td className="p-4 text-muted-foreground">Vendor tiering</td>
                    <td className="p-4 text-emerald-600 font-bold">✓ Audit Committee</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 4: INTERACTIVE FAQ SECTION
         ========================================================================= */}
      <section id="faq" className="py-20 bg-muted/20 border-b border-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Got Questions?
            </span>
            <h2 className="text-3xl font-black text-foreground">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground font-medium">
              Everything you need to know about implementing Mkataba in your organization.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                q: "How does Mkataba ensure HR contracts comply with the Kenya Employment Act 2007?",
                a: "Mkataba's HR Playbook engine evaluates probation periods (flagging anything over 6 months), tests non-compete clauses for reasonable duration and geographical bounds, and ensures mandatory statutory benefits and severance terms cannot be stripped during authoring.",
              },
              {
                q: "Can we dominantly track contract values and budgets in KES while supporting USD counterparties?",
                a: "Yes! Mkataba operates natively in KES (Kenyan Shillings) with automatic multi-currency conversion for foreign counterparties billing in USD, EUR, or GBP. Exchange rates can be fixed per contract or updated dynamically against Central Bank feeds.",
              },
              {
                q: "Are electronic signatures executed in Mkataba legally enforceable in Kenya?",
                a: "Absolutely. Mkataba generates court-admissible advanced electronic signatures complying with the Kenya Information and Communications Act (KICA), the Evidence Act (Cap 80), ESIGN, and UETA, backed by tamper-evident SHA-256 cryptographic hashes and IP audit trails.",
              },
              {
                q: "How does Mkataba prevent unwanted auto-renewals?",
                a: "During OCR document intake, Mkataba identifies the exact notice cutoff requirements (e.g., 60-day written notice). It creates automatic calendar milestones at 90, 60, and 30 days, alerting procurement stakeholders before the non-renewal window closes.",
              },
              {
                q: "How long does it take for a company to deploy Mkataba?",
                a: "Most organizations deploy Mkataba in under 48 hours. Pre-configured templates for HR onboarding, Capex procurement, and standard commercial NDAs are ready out-of-the-box, allowing departments to start generating governed contracts immediately.",
              },
            ].map((faq, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-border bg-card overflow-hidden transition-all shadow-xs"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between p-4 text-left font-bold text-xs sm:text-sm text-foreground hover:bg-muted/40 transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={cn(
                      "size-4 text-muted-foreground transition-transform duration-200 shrink-0 ml-3",
                      openFaq === idx && "rotate-180 text-primary"
                    )}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-4 pb-4 pt-1 text-xs text-muted-foreground font-medium leading-relaxed border-t border-border/60">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          FINAL CALL TO ACTION BANNER
         ========================================================================= */}
      <section className="py-20 bg-background border-b border-border">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary">
            <Sparkles className="size-3.5" />
            <span>Ready for Departmental Deployment</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground">
            Bring total operational clarity to your organization today.
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto font-medium">
            Step directly into the live workspace to test HR requisitions, procurement approvals, and automated playbook redlining.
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
              href="/"
              className="flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 text-xs sm:text-sm font-bold text-foreground hover:bg-muted/50 transition-colors shadow-xs"
            >
              <span>Back to Landing Page</span>
            </Link>
          </div>
        </div>
      </section>

      {/* =========================================================================
          ENTERPRISE FOOTER
         ========================================================================= */}
      <footer className="border-t border-border bg-card py-14 text-xs text-muted-foreground mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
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
                The modern contract lifecycle operations platform. Streamline intake, enforce playbook compliance, redline third-party paper, and protect margins against auto-renewals in KES.
              </p>
              <div className="text-[11px] text-muted-foreground font-medium">
                SOC-2 Type II Certified • KICA & ESIGN Enforceable • KDPA Compliant
              </div>
            </div>

            <div className="space-y-3">
              <div className="font-bold text-foreground text-xs uppercase tracking-wider">
                Product
              </div>
              <ul className="space-y-2 font-medium">
                <li><Link href="/forms" className="hover:text-foreground transition-colors">Intake & Forms Engine</Link></li>
                <li><Link href="/templates" className="hover:text-foreground transition-colors">Playbook Redline Studio</Link></li>
                <li><Link href="/workflows" className="hover:text-foreground transition-colors">Workflow Automation</Link></li>
                <li><Link href="/signatures" className="hover:text-foreground transition-colors">E-Signatures & Audit Trail</Link></li>
                <li><Link href="/calendar" className="hover:text-foreground transition-colors">Renewal Tracking</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-bold text-foreground text-xs uppercase tracking-wider">
                Solutions
              </div>
              <ul className="space-y-2 font-medium">
                <li><Link href="/solutions#hr" className="hover:text-foreground transition-colors">People & HR Operations</Link></li>
                <li><Link href="/solutions#legal" className="hover:text-foreground transition-colors">General Counsel & Legal</Link></li>
                <li><Link href="/solutions#procurement" className="hover:text-foreground transition-colors">Procurement & Sourcing</Link></li>
                <li><Link href="/solutions#finance" className="hover:text-foreground transition-colors">Finance & Operations</Link></li>
                <li><Link href="/solutions#industries" className="hover:text-foreground transition-colors">FinTech & Banking</Link></li>
                <li><Link href="/solutions#industries" className="hover:text-foreground transition-colors">Healthcare & Life Sciences</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-bold text-foreground text-xs uppercase tracking-wider">
                Company & Trust
              </div>
              <ul className="space-y-2 font-medium">
                <li><a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Terms of Service</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Security Architecture</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Trust Center</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Contact Enterprise Sales</a></li>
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
