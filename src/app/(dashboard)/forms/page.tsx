"use client";

import * as React from "react";
import Link from "next/link";
import {
  ClipboardCheck,
  FileText,
  FileSignature,
  Building,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  PenTool,
  RotateCcw,
  Sparkles,
  Search,
  SlidersHorizontal,
  ChevronRight,
  Lock,
  Layers,
  Building2,
  Stethoscope,
  HardHat,
  Cpu,
  BadgeDollarSign,
  PlusCircle,
  FileCode,
  ExternalLink,
  Eye,
  Check,
  Hash,
} from "lucide-react";
import {
  MOCK_FORMS,
  MOCK_FORM_SUBMISSIONS,
  MockFormDefinition,
  MockFormSubmission,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export default function FormsPage() {
  const [activeTab, setActiveTab] = React.useState<"catalog" | "submissions" | "industries">("catalog");
  const [selectedForm, setSelectedForm] = React.useState<MockFormDefinition | null>(null);
  const [submissions, setSubmissions] = React.useState<MockFormSubmission[]>(MOCK_FORM_SUBMISSIONS);
  const [industryFilter, setIndustryFilter] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  // Modal / Wizard state for filling a form
  const [wizardOpen, setWizardOpen] = React.useState(false);
  const [wizardStep, setWizardStep] = React.useState(1);
  const [formAnswers, setFormAnswers] = React.useState<Record<string, any>>({});
  const [signatureMode, setSignatureMode] = React.useState<"draw" | "type">("type");
  const [typedSignature, setTypedSignature] = React.useState("David Omondi");
  const [declarationAgreed, setDeclarationAgreed] = React.useState(true);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submittedReceipt, setSubmittedReceipt] = React.useState<MockFormSubmission | null>(null);

  // Canvas ref for drawing signature
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = React.useState(false);

  // Initialize form answers when a form is opened
  const handleOpenForm = (form: MockFormDefinition) => {
    setSelectedForm(form);
    const initialAnswers: Record<string, any> = {};
    form.fields.forEach((f) => {
      initialAnswers[f.name] = f.defaultValue !== undefined ? f.defaultValue : "";
    });
    setFormAnswers(initialAnswers);
    setWizardStep(1);
    setSubmittedReceipt(null);
    setWizardOpen(true);
  };

  // Canvas drawing handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#1e293b";
    ctx.beginPath();
    const rect = canvas.getBoundingClientRect();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  // Submission handler
  const handleFinalSubmit = () => {
    if (!selectedForm) return;
    setIsSubmitting(true);

    setTimeout(() => {
      const generatedNumber = `REQ-2026-${String(submissions.length + 42).padStart(4, "0")}`;
      const fakeHash = Array.from({ length: 64 }, () =>
        Math.floor(Math.random() * 16).toString(16)
      ).join("");

      const newSubmission: MockFormSubmission = {
        id: `sub-${Date.now()}`,
        submissionNumber: generatedNumber,
        formId: selectedForm.id,
        formTitle: selectedForm.title,
        department: selectedForm.department,
        submittedBy: "David Omondi",
        submitterEmail: "d.omondi@mkataba.ai",
        submitterTitle: "Head of Department",
        status: "submitted",
        submittedAt: new Date().toISOString().replace("T", " ").substring(0, 19) + " UTC",
        amount: Number(formAnswers["estimated_spend"] || formAnswers["contract_sum"] || formAnswers["annual_base_salary"] || 0),
        currency: (formAnswers["currency"] as string) || "USD",
        counterpartyName:
          (formAnswers["vendor_name"] as string) ||
          (formAnswers["candidate_full_name"] as string) ||
          (formAnswers["medical_partner"] as string) ||
          (formAnswers["subcontractor_name"] as string) ||
          "Designated Counterparty",
        answers: formAnswers,
        signatureData:
          signatureMode === "type"
            ? `${typedSignature} [Electronically Certified]`
            : "Canvas Vector Seal Encrypted",
        signatureType: signatureMode === "type" ? "typed" : "drawn",
        signedAt: new Date().toISOString(),
        tamperHash: fakeHash,
      };

      setSubmissions((prev) => [newSubmission, ...prev]);
      setSubmittedReceipt(newSubmission);
      setIsSubmitting(false);
    }, 900);
  };

  // Convert submission to contract
  const handleConvertToContract = (subId: string) => {
    setSubmissions((prev) =>
      prev.map((sub) => {
        if (sub.id === subId) {
          const generatedContractNum = `MKT-2026-${Math.floor(100 + Math.random() * 900)}`;
          return {
            ...sub,
            status: "converted_to_contract",
            generatedAgreementId: `agr-auto-${Date.now()}`,
            generatedContractNumber: generatedContractNum,
          };
        }
        return sub;
      })
    );
  };

  // Filtered forms
  const filteredForms = React.useMemo(() => {
    return MOCK_FORMS.filter((f) => {
      const matchesIndustry =
        industryFilter === "all" ||
        f.category.toLowerCase().includes(industryFilter.toLowerCase()) ||
        f.industry.toLowerCase().includes(industryFilter.toLowerCase());
      const matchesSearch =
        f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.department.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesIndustry && matchesSearch;
    });
  }, [industryFilter, searchQuery]);

  return (
    <div className="w-full space-y-6 pb-12 animate-in fade-in duration-300">
      {/* =========================================================================
          PAGE HEADER
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
              <ClipboardCheck className="size-6 text-primary" />
              <span>Departmental Intake & Electronic Forms</span>
            </h1>
            <span className="rounded-full bg-primary/10 text-primary border border-primary/25 px-2.5 py-0.5 text-xs font-semibold">
              Universal Multi-Industry
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Empower department heads to initiate purchase requisitions, employment covenants, and clinical agreements with verifiable electronic signatures.
          </p>
        </div>

        {/* Quick Launch Buttons */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={() => handleOpenForm(MOCK_FORMS[0])}
            className="flex items-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 px-3.5 py-2 rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            <PlusCircle className="size-4" />
            <span>Launch Requisition</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          METRICS RIBBON
         ========================================================================= */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Requisitions Logged</span>
            <FileText className="size-4 text-primary" />
          </div>
          <div className="text-2xl font-bold tracking-tight mt-1.5">{submissions.length + 42}</div>
          <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1 text-emerald-600 font-medium">
            <CheckCircle2 className="size-3" />
            <span>100% Departmental Audit Trail</span>
          </p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Pending Review</span>
            <Clock className="size-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight mt-1.5">
            {submissions.filter((s) => s.status === "submitted" || s.status === "under_review").length}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            Awaiting Legal & CFO gatekeeper sign-off
          </p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Signed Requisitions</span>
            <FileSignature className="size-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight mt-1.5">
            {submissions.filter((s) => s.signatureData).length}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1 text-primary font-medium">
            <ShieldCheck className="size-3" />
            <span>SHA-256 Tamper-Sealed</span>
          </p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Converted to Contracts</span>
            <Layers className="size-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight mt-1.5">
            {submissions.filter((s) => s.status === "converted_to_contract").length}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            Live agreements in Master Repository
          </p>
        </div>
      </div>

      {/* =========================================================================
          TAB NAVIGATION
         ========================================================================= */}
      <div className="flex border-b border-border text-sm font-medium gap-2">
        <button
          onClick={() => setActiveTab("catalog")}
          className={cn(
            "pb-2.5 px-3 border-b-2 font-semibold transition-colors flex items-center gap-2",
            activeTab === "catalog"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <ClipboardCheck className="size-4" />
          <span>Active Form Catalog</span>
          <span className="text-xs bg-muted px-2 py-0.5 rounded-full">{filteredForms.length}</span>
        </button>

        <button
          onClick={() => setActiveTab("submissions")}
          className={cn(
            "pb-2.5 px-3 border-b-2 font-semibold transition-colors flex items-center gap-2",
            activeTab === "submissions"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <FileSignature className="size-4" />
          <span>Departmental Submissions & Sign-offs</span>
          <span className="text-xs bg-muted px-2 py-0.5 rounded-full">{submissions.length}</span>
        </button>

        <button
          onClick={() => setActiveTab("industries")}
          className={cn(
            "pb-2.5 px-3 border-b-2 font-semibold transition-colors flex items-center gap-2",
            activeTab === "industries"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Building2 className="size-4" />
          <span>Multi-Industry Blueprints</span>
          <span className="text-xs bg-emerald-500/15 text-emerald-600 px-2 py-0.5 rounded-full font-bold">5 Verticals</span>
        </button>
      </div>

      {/* =========================================================================
          TAB 1: FORM CATALOG
         ========================================================================= */}
      {activeTab === "catalog" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search intake forms, templates, or departments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* Industry Preset Selector */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1 shrink-0 mr-1">
                <SlidersHorizontal className="size-3.5" />
                <span>Industry:</span>
              </span>
              {[
                { label: "All Sectors", value: "all" },
                { label: "Procurement", value: "procurement" },
                { label: "Healthcare", value: "healthcare" },
                { label: "Construction", value: "construction" },
                { label: "Human Resources", value: "hr_employment" },
              ].map((pill) => (
                <button
                  key={pill.value}
                  onClick={() => setIndustryFilter(pill.value)}
                  className={cn(
                    "text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors shrink-0",
                    industryFilter === pill.value
                      ? "bg-primary text-primary-foreground font-semibold"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Form Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredForms.map((form) => (
              <div
                key={form.id}
                className="flex flex-col justify-between p-5 rounded-xl border border-border bg-card hover:border-primary/50 transition-all shadow-xs group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-lg bg-primary/10 text-primary p-2.5">
                        {form.category === "procurement" && <Building className="size-5" />}
                        {form.category === "hr_employment" && <Lock className="size-5 text-destructive" />}
                        {form.category === "healthcare" && <Stethoscope className="size-5 text-emerald-600" />}
                        {form.category === "construction" && <HardHat className="size-5 text-amber-600" />}
                      </span>
                      <div>
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                          {form.department}
                        </span>
                        <h3 className="text-lg font-bold text-foreground leading-snug group-hover:text-primary transition-colors">
                          {form.title}
                        </h3>
                      </div>
                    </div>
                    <span className="text-xs bg-muted text-muted-foreground px-2.5 py-1 rounded-md font-semibold shrink-0">
                      {form.estimatedTime}
                    </span>
                  </div>

                  <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2 mb-4 font-medium">
                    {form.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mb-4">
                    <span className="inline-flex items-center gap-1.5 bg-muted px-2.5 py-1 rounded font-medium">
                      <Layers className="size-3.5 text-primary" />
                      <span>{form.fields.length} Questions</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 bg-muted px-2.5 py-1 rounded font-medium">
                      <FileSignature className="size-3.5 text-emerald-600" />
                      <span>E-Sign Required</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 bg-muted px-2.5 py-1 rounded font-medium">
                      <Cpu className="size-3.5 text-purple-600" />
                      <span>Target: {form.targetContractType}</span>
                    </span>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-border flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Industry: <strong className="text-foreground font-semibold">{form.industry}</strong>
                  </span>
                  <button
                    onClick={() => handleOpenForm(form)}
                    className="flex items-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded-lg text-sm font-semibold transition-colors shadow-xs"
                  >
                    <span>Fill & Sign Electronically</span>
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: SUBMISSIONS & SIGN-OFFS
         ========================================================================= */}
      {activeTab === "submissions" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-foreground">Departmental Requisition Trail</h2>
                <p className="text-xs text-muted-foreground">
                  Timestamped records with electronic signatures, budget approvals, and contract links.
                </p>
              </div>
              <span className="text-xs font-semibold bg-muted px-2.5 py-1 rounded-md text-muted-foreground">
                Showing {submissions.length} Requisitions
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm font-medium">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-xs font-bold tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5">Req Number</th>
                    <th className="px-4 py-3.5">Form & Department</th>
                    <th className="px-4 py-3.5">Submitter & Role</th>
                    <th className="px-4 py-3.5">Counterparty / Target</th>
                    <th className="px-4 py-3.5">Value</th>
                    <th className="px-4 py-3.5">E-Sign Status</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-4 font-mono font-bold text-foreground text-sm">
                        {sub.submissionNumber}
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-bold text-foreground text-sm">{sub.formTitle}</div>
                        <div className="text-xs font-medium text-muted-foreground mt-0.5">{sub.department}</div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-semibold text-foreground text-sm">{sub.submittedBy}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{sub.submitterTitle}</div>
                      </td>
                      <td className="px-4 py-4 font-semibold text-foreground text-sm">
                        {sub.counterpartyName}
                      </td>
                      <td className="px-4 py-4 font-bold text-foreground text-sm">
                        {sub.amount ? `${sub.currency} ${sub.amount.toLocaleString()}` : "N/A"}
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/10 text-emerald-600 border border-emerald-500/25 px-2.5 py-1 text-xs font-bold">
                          <CheckCircle2 className="size-3.5" />
                          <span>Signed by Dept Head</span>
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        {sub.status === "submitted" && (
                          <span className="rounded-full bg-blue-500/10 text-blue-600 border border-blue-500/25 px-3 py-1 text-xs font-bold">
                            Submitted
                          </span>
                        )}
                        {sub.status === "under_review" && (
                          <span className="rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/25 px-3 py-1 text-xs font-bold">
                            Under Review
                          </span>
                        )}
                        {sub.status === "approved" && (
                          <span className="rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/25 px-3 py-1 text-xs font-bold">
                            Approved
                          </span>
                        )}
                        {sub.status === "converted_to_contract" && (
                          <span className="rounded-full bg-purple-500/10 text-purple-600 border border-purple-500/25 px-3 py-1 text-xs font-bold flex items-center gap-1.5 w-fit">
                            <Layers className="size-3.5" />
                            <span>{sub.generatedContractNumber || "Contract Generated"}</span>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-right">
                        {sub.status !== "converted_to_contract" ? (
                          <button
                            onClick={() => handleConvertToContract(sub.id)}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-xs"
                          >
                            Approve & Generate Contract
                          </button>
                        ) : (
                          <Link
                            href="/contracts"
                            className="text-primary hover:underline font-bold text-xs inline-flex items-center gap-1"
                          >
                            <span>Open Contract</span>
                            <ExternalLink className="size-3.5" />
                          </Link>
                        )}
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
          TAB 3: MULTI-INDUSTRY BLUEPRINTS
         ========================================================================= */}
      {activeTab === "industries" && (
        <div className="space-y-4">
          <div className="p-5 rounded-xl border border-primary/20 bg-primary/5">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              <span>Universal Industry Schema Adaptation Engine</span>
            </h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-3xl">
              Mkataba eliminates rigid vertical silos. By combining dynamic form schemas with pre-configured Industry Blueprints in the database, organizations configure specialized compliance checks and custom field attributes without altering the underlying database.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-border bg-card space-y-3">
              <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm">
                <Stethoscope className="size-4" />
                <span>Healthcare & Life Sciences</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Enforces HIPAA Privacy Rule compliance, Business Associate Agreements (BAA), and Institutional Review Board (IRB) clinical trial milestones.
              </p>
              <div className="bg-muted p-2.5 rounded text-[11px] space-y-1 font-mono">
                <div>• phi_handled: boolean</div>
                <div>• irb_protocol_id: varchar(100)</div>
                <div>• breach_notice_sla: 24h</div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-border bg-card space-y-3">
              <div className="flex items-center gap-2 text-amber-600 font-bold text-sm">
                <HardHat className="size-4" />
                <span>Construction & Infrastructure</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Models FIDIC & AIA standard contracts, mechanical lien waivers, defect liability warranty periods, and 5%–10% retention money reserves.
              </p>
              <div className="bg-muted p-2.5 rounded text-[11px] space-y-1 font-mono">
                <div>• retention_percentage: 5.0%</div>
                <div>• defects_liability_months: 12</div>
                <div>• lien_waiver_mandatory: true</div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-border bg-card space-y-3">
              <div className="flex items-center gap-2 text-primary font-bold text-sm">
                <BadgeDollarSign className="size-4" />
                <span>FinTech & Banking</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Enforces PCI-DSS security standards, four-eyes dual control approval matrices, sanction screening, and multi-currency foreign exchange conversion.
              </p>
              <div className="bg-muted p-2.5 rounded text-[11px] space-y-1 font-mono">
                <div>• four_eyes_approval: true</div>
                <div>• sanctions_cleared: verified</div>
                <div>• fx_rate_locked: true</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          INTERACTIVE WIZARD MODAL: FILL & SIGN ELECTRONICALLY
         ========================================================================= */}
      {wizardOpen && selectedForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-muted/40">
              <div>
                <span className="text-xs font-bold text-primary uppercase tracking-wider">
                  {selectedForm.department} • Stage {wizardStep} of 3
                </span>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{selectedForm.title}</h3>
              </div>
              <button
                onClick={() => setWizardOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-semibold p-1.5 rounded-lg hover:bg-muted transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {!submittedReceipt ? (
                <>
                  {/* Step 1: Requisition Context */}
                  {wizardStep === 1 && (
                    <div className="space-y-4 animate-in fade-in">
                      <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/20 text-sm font-semibold text-foreground flex items-center gap-2.5">
                        <FileText className="size-4.5 text-primary shrink-0" />
                        <span>Step 1: Department Identification & Proposed Counterparty</span>
                      </div>

                      {selectedForm.fields
                        .filter((f) => f.step === 1)
                        .map((f) => (
                          <div key={f.id} className="space-y-1.5">
                            <label className="text-sm font-semibold text-foreground flex items-center justify-between">
                              <span>
                                {f.label} {f.required && <span className="text-destructive">*</span>}
                              </span>
                            </label>
                            {f.type === "select" ? (
                              <select
                                value={formAnswers[f.name] || ""}
                                onChange={(e) =>
                                  setFormAnswers({ ...formAnswers, [f.name]: e.target.value })
                                }
                                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/40 font-medium"
                              >
                                {f.options?.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type={f.type === "number" || f.type === "currency" ? "number" : "text"}
                                placeholder={f.placeholder}
                                value={formAnswers[f.name] || ""}
                                onChange={(e) =>
                                  setFormAnswers({ ...formAnswers, [f.name]: e.target.value })
                                }
                                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/40 font-medium"
                              />
                            )}
                          </div>
                        ))}
                    </div>
                  )}

                  {/* Step 2: Commercial Values & Spend Details */}
                  {wizardStep === 2 && (
                    <div className="space-y-4 animate-in fade-in">
                      <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/20 text-sm font-semibold text-foreground flex items-center gap-2.5">
                        <BadgeDollarSign className="size-4.5 text-primary shrink-0" />
                        <span>Step 2: Financial Valuation, Budget Code & Justification</span>
                      </div>

                      {selectedForm.fields
                        .filter((f) => f.step === 2)
                        .map((f) => (
                          <div key={f.id} className="space-y-1.5">
                            <label className="text-sm font-semibold text-foreground flex items-center justify-between">
                              <span>
                                {f.label} {f.required && <span className="text-destructive">*</span>}
                              </span>
                            </label>
                            {f.type === "textarea" ? (
                              <textarea
                                rows={3}
                                placeholder={f.placeholder}
                                value={formAnswers[f.name] || ""}
                                onChange={(e) =>
                                  setFormAnswers({ ...formAnswers, [f.name]: e.target.value })
                                }
                                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/40 font-medium"
                              />
                            ) : f.type === "select" ? (
                              <select
                                value={formAnswers[f.name] || ""}
                                onChange={(e) =>
                                  setFormAnswers({ ...formAnswers, [f.name]: e.target.value })
                                }
                                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/40 font-medium"
                              >
                                {f.options?.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type={f.type === "number" || f.type === "currency" ? "number" : "text"}
                                placeholder={f.placeholder}
                                value={formAnswers[f.name] || ""}
                                onChange={(e) =>
                                  setFormAnswers({ ...formAnswers, [f.name]: e.target.value })
                                }
                                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/40 font-medium"
                              />
                            )}
                            {f.helpText && (
                              <p className="text-xs text-muted-foreground mt-1 font-medium">{f.helpText}</p>
                            )}
                          </div>
                        ))}
                    </div>
                  )}

                  {/* Step 3: Terms & Electronic Signing Canvas */}
                  {wizardStep === 3 && (
                    <div className="space-y-4 animate-in fade-in">
                      <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-sm font-semibold text-foreground flex items-center gap-2.5">
                        <FileSignature className="size-4.5 text-emerald-600 shrink-0" />
                        <span>Step 3: Department Head Electronic Sign-Off & Verification</span>
                      </div>

                      {/* Additional Step 3 fields if any */}
                      {selectedForm.fields
                        .filter((f) => f.step === 3)
                        .map((f) => (
                          <div key={f.id} className="space-y-1.5">
                            <label className="text-sm font-semibold text-foreground flex items-center justify-between">
                              <span>
                                {f.label} {f.required && <span className="text-destructive">*</span>}
                              </span>
                            </label>
                            {f.type === "checkbox" ? (
                              <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={!!formAnswers[f.name]}
                                  onChange={(e) =>
                                    setFormAnswers({ ...formAnswers, [f.name]: e.target.checked })
                                  }
                                  className="size-4 rounded border-border text-primary focus:ring-primary"
                                />
                                <span>{f.label}</span>
                              </label>
                            ) : f.type === "select" ? (
                              <select
                                value={formAnswers[f.name] || ""}
                                onChange={(e) =>
                                  setFormAnswers({ ...formAnswers, [f.name]: e.target.value })
                                }
                                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/40 font-medium"
                              >
                                {f.options?.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                placeholder={f.placeholder}
                                value={formAnswers[f.name] || ""}
                                onChange={(e) =>
                                  setFormAnswers({ ...formAnswers, [f.name]: e.target.value })
                                }
                                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/40 font-medium"
                              />
                            )}
                          </div>
                        ))}

                      {/* Electronic Signature Component */}
                      <div className="pt-3 border-t border-border space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="text-sm font-bold text-foreground flex items-center gap-2">
                            <PenTool className="size-4 text-primary" />
                            <span>Department Head Electronic Signature</span>
                          </label>

                          <div className="flex items-center gap-1.5 bg-muted p-1 rounded-lg text-xs">
                            <button
                              type="button"
                              onClick={() => setSignatureMode("type")}
                              className={cn(
                                "px-3 py-1.5 rounded-md font-semibold transition-colors",
                                signatureMode === "type"
                                  ? "bg-background text-foreground shadow-xs"
                                  : "text-muted-foreground"
                              )}
                            >
                              Type Name
                            </button>
                            <button
                              type="button"
                              onClick={() => setSignatureMode("draw")}
                              className={cn(
                                "px-3 py-1.5 rounded-md font-semibold transition-colors",
                                signatureMode === "draw"
                                  ? "bg-background text-foreground shadow-xs"
                                  : "text-muted-foreground"
                              )}
                            >
                              Draw Signature
                            </button>
                          </div>
                        </div>

                        {signatureMode === "type" ? (
                          <div className="space-y-2">
                            <input
                              type="text"
                              value={typedSignature}
                              onChange={(e) => setTypedSignature(e.target.value)}
                              placeholder="Type your full legal name..."
                              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/40 font-medium"
                            />
                            <div className="p-4 rounded-xl border border-dashed border-primary/40 bg-muted/40 flex items-center justify-center">
                              <span className="font-serif italic text-2xl text-foreground font-semibold tracking-wide">
                                {typedSignature || "Your Signature Preview"}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="relative border border-dashed border-primary/50 bg-white rounded-xl overflow-hidden">
                              <canvas
                                ref={canvasRef}
                                width={560}
                                height={130}
                                onMouseDown={startDrawing}
                                onMouseMove={draw}
                                onMouseUp={stopDrawing}
                                onMouseLeave={stopDrawing}
                                className="w-full h-[130px] cursor-crosshair"
                              />
                              <button
                                type="button"
                                onClick={clearCanvas}
                                className="absolute top-2 right-2 flex items-center gap-1.5 bg-muted/90 hover:bg-muted text-xs font-semibold text-muted-foreground px-2.5 py-1 rounded shadow-xs"
                              >
                                <RotateCcw className="size-3.5" />
                                <span>Clear</span>
                              </button>
                            </div>
                            <p className="text-xs text-muted-foreground text-center font-medium">
                              Draw your signature using mouse, touchpad, or stylus.
                            </p>
                          </div>
                        )}

                        {/* Statutory Consent Box */}
                        <div className="p-3.5 rounded-xl border border-border bg-muted/40 space-y-2">
                          <label className="flex items-start gap-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={declarationAgreed}
                              onChange={(e) => setDeclarationAgreed(e.target.checked)}
                              className="mt-0.5 size-4 rounded border-border text-primary focus:ring-primary"
                            />
                            <span className="text-xs font-medium text-muted-foreground leading-relaxed">
                              {selectedForm.signatureDeclaration}
                            </span>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                /* Submission Confirmation Receipt */
                <div className="py-6 text-center space-y-4 animate-in zoom-in-95">
                  <div className="mx-auto size-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600">
                    <CheckCircle2 className="size-8" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-foreground">
                      Requisition Successfully Submitted!
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Tracking Number: <strong className="font-mono text-foreground">{submittedReceipt.submissionNumber}</strong>
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-border bg-muted/30 text-left text-xs space-y-2 max-w-md mx-auto">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Department:</span>
                      <span className="font-semibold">{submittedReceipt.department}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Signer:</span>
                      <span className="font-semibold">{submittedReceipt.submittedBy}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Signed At:</span>
                      <span className="font-semibold">{submittedReceipt.submittedAt}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-border">
                      <span className="text-muted-foreground">SHA-256 Fingerprint:</span>
                      <span className="font-mono text-[10px] bg-muted px-1.5 py-0.5 rounded truncate max-w-[180px]">
                        {submittedReceipt.tamperHash}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      onClick={() => {
                        setWizardOpen(false);
                        setActiveTab("submissions");
                      }}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded-lg text-xs font-semibold"
                    >
                      View in Submissions Log
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            {!submittedReceipt && (
              <div className="px-6 py-4 border-t border-border bg-muted/40 flex items-center justify-between">
                {wizardStep > 1 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep((prev) => prev - 1)}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-border hover:bg-muted transition-colors"
                  >
                    Back
                  </button>
                ) : (
                  <div />
                )}

                {wizardStep < 3 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep((prev) => prev + 1)}
                    className="flex items-center gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 text-xs font-semibold rounded-lg transition-colors"
                  >
                    <span>Proceed to Step {wizardStep + 1}</span>
                    <ChevronRight className="size-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isSubmitting || !declarationAgreed}
                    onClick={handleFinalSubmit}
                    className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-5 py-2 text-xs font-bold rounded-lg shadow-sm transition-colors"
                  >
                    {isSubmitting ? (
                      <span>Sealing & Submitting...</span>
                    ) : (
                      <>
                        <ShieldCheck className="size-4" />
                        <span>Sign Electronically & Submit Requisition</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
