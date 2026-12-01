"use client";

import * as React from "react";
import Link from "next/link";
import {
  BookOpen,
  Plus,
  FileText,
  CheckCircle2,
  ShieldCheck,
  Save,
  Trash2,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { ContractWysiwygEditor } from "@/components/ui/contract-wysiwyg-editor";
import { cn } from "@/lib/utils";

const CONTRACT_TYPE_TEMPLATE_OPTIONS: SelectOption[] = [
  { value: "Master Services Agreement (MSA)", label: "Master Services Agreement (MSA)" },
  { value: "Statement of Work (SOW) & Technical Consultancy", label: "Statement of Work (SOW) & Technical Consultancy" },
  { value: "Software Licensing, SaaS & Cloud Subscription", label: "Software Licensing, SaaS & Cloud Subscription" },
  { value: "Domain Name, DNS & SSL Certificate Registration", label: "Domain Name, DNS & SSL Certificate Registration" },
  { value: "Web Hosting, Cloud Server & Data Center Infrastructure", label: "Web Hosting, Cloud Server & Data Center Infrastructure" },
  { value: "Mutual & Unilateral Non-Disclosure Agreement (NDA)", label: "Mutual & Unilateral Non-Disclosure Agreement (NDA)" },
  { value: "Service Level & Maintenance Agreement (SLA)", label: "Service Level & Maintenance Agreement (SLA)" },
  { value: "Hardware Supply, Procurement & Equipment Lease", label: "Hardware Supply, Procurement & Equipment Lease" },
  { value: "Telecommunications, Dark Fiber & Interconnect", label: "Telecommunications, Dark Fiber & Interconnect" },
  { value: "Commercial Real Estate Lease & Tenancy", label: "Commercial Real Estate Lease & Tenancy" },
  { value: "Joint Venture, Consortium & Strategic Partnership", label: "Joint Venture, Consortium & Strategic Partnership" },
  { value: "Banking, Credit Facility & Escrow Agreement", label: "Banking, Credit Facility & Escrow Agreement" },
  { value: "Data Processing & Privacy Addendum (DPA / GDPR)", label: "Data Processing & Privacy Addendum (DPA / GDPR)" },
  { value: "Distribution, Reseller & Agency Agreement", label: "Distribution, Reseller & Agency Agreement" },
  { value: "Construction, EPC & Civil Engineering Works", label: "Construction, EPC & Civil Engineering Works" },
  { value: "Employment, Executive Retainer & Independent Contractor", label: "Employment, Executive Retainer & Independent Contractor" },
  { value: "Intellectual Property Assignment & Trademark License", label: "Intellectual Property Assignment & Trademark License" },
];

interface ContractTemplateRecord {
  id: string;
  name: string;
  contractType: string;
  description: string;
  version: string;
  contentHtml: string;
  isCustom?: boolean;
}

const STANDARD_PROTECTIVE_CLAUSES = [
  {
    id: "indemnity",
    title: "Bilateral Indemnification Safe Harbor",
    purpose:
      "Protects your company if the vendor's product or service causes a third-party lawsuit (e.g., patent/copyright infringement or negligence), while capping routine liability to 12 months of fees paid.",
    htmlSnippet: `<h3><strong>BILATERAL INDEMNIFICATION &amp; SAFE HARBOR</strong></h3><p>Each Party shall defend, indemnify, and hold harmless the other Party from third-party claims arising out of intellectual property infringement, gross negligence, or willful misconduct. Routine commercial liability shall be mutually capped at 100% of fees paid in the preceding twelve (12) months.</p>`,
  },
  {
    id: "ip_assignment",
    title: "Intellectual Property Work for Hire",
    purpose:
      "Ensures that any custom software, designs, reports, or deliverables you pay a consultant or vendor to build belong 100% to your company—not the vendor.",
    htmlSnippet: `<h3><strong>INTELLECTUAL PROPERTY &amp; WORK FOR HIRE ASSIGNMENT</strong></h3><p>All custom deliverables, source code, technical architectures, and derivative works created specifically for the Company under this Agreement shall constitute "Work Made for Hire" and vest exclusively in the Company upon creation.</p>`,
  },
  {
    id: "dpa_gdpr",
    title: "Data Protection Addendum (KDPA / GDPR / DPA)",
    purpose:
      "Legally required whenever a vendor processes employee, customer, or corporate data. Enforces encryption, breach notification within 24–48 hours, and compliance with the Data Protection Act.",
    htmlSnippet: `<h3><strong>DATA PROTECTION &amp; PRIVACY SAFEGUARDS (DPA / GDPR)</strong></h3><p>Counterparty shall process personal and confidential corporate data strictly as a Data Processor in compliance with statutory Data Protection laws, maintaining end-to-end encryption and notifying the Company within twenty-four (24) hours of any security incident.</p>`,
  },
  {
    id: "security_audit",
    title: "Enterprise Security Audit Rights",
    purpose:
      "Gives your ICT and Internal Audit teams the contractual right to inspect the vendor's ISO-27001 / SOC-2 security posture and verify compliance annually.",
    htmlSnippet: `<h3><strong>ENTERPRISE SECURITY &amp; COMPLIANCE AUDIT RIGHTS</strong></h3><p>The Company reserves the right, upon reasonable written notice, to conduct annual security and compliance audits or inspect Counterparty's current ISO-27001 and SOC-2 Type II certifications.</p>`,
  },
];

export default function TemplatesPage() {
  const [templates, setTemplates] = React.useState<ContractTemplateRecord[]>([]);
  const [selectedTpl, setSelectedTpl] = React.useState<ContractTemplateRecord | null>(null);
  const [creatingNew, setCreatingNew] = React.useState(false);

  // Editor form state
  const [editName, setEditName] = React.useState("");
  const [editContractType, setEditContractType] = React.useState(
    CONTRACT_TYPE_TEMPLATE_OPTIONS[0].value
  );
  const [editDesc, setEditDesc] = React.useState("");
  const [editHtml, setEditHtml] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const loadTemplates = React.useCallback(async () => {
    try {
      const res = await fetch("/api/v1/templates");
      const json = await res.json();
      if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
        setTemplates(json.data);
        setSelectedTpl((prev) => {
          const match = prev ? json.data.find((t: ContractTemplateRecord) => t.id === prev.id) : null;
          const target = match || json.data[0];
          setEditName(target.name);
          setEditContractType(target.contractType);
          setEditDesc(target.description);
          setEditHtml(target.contentHtml);
          return target;
        });
      }
    } catch {
      // Ignore
    }
  }, []);

  React.useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const handleSelectTemplate = (tpl: ContractTemplateRecord) => {
    setCreatingNew(false);
    setSelectedTpl(tpl);
    setEditName(tpl.name);
    setEditContractType(tpl.contractType);
    setEditDesc(tpl.description);
    setEditHtml(tpl.contentHtml);
  };

  const handleStartNewTemplate = () => {
    setCreatingNew(true);
    setSelectedTpl(null);
    setEditName("");
    setEditContractType(CONTRACT_TYPE_TEMPLATE_OPTIONS[0].value);
    setEditDesc("");
    setEditHtml(`<h2><strong>CONTRACT AGREEMENT</strong></h2>
<p><strong>Contract Reference:</strong> {{CONTRACT_NUMBER}} &nbsp;|&nbsp; <strong>Effective Date:</strong> {{EFFECTIVE_DATE}} &nbsp;|&nbsp; <strong>Expiration Date:</strong> {{EXPIRATION_DATE}}</p>
<p>This Agreement is entered into between <strong>{{COMPANY_NAME}}</strong> ("Company") and <strong>{{COUNTERPARTY_NAME}}</strong> ("Counterparty").</p>
<h3><strong>1. SCOPE OF SERVICES &amp; OBLIGATIONS</strong></h3>
<p>Counterparty shall perform all contractual deliverables in accordance with agreed corporate service standards.</p>
<h3><strong>2. COMMERCIAL VALUATION &amp; PAYMENT TERMS</strong></h3>
<p>Total Contract Valuation: <strong>{{CONTRACT_VALUE}}</strong> payable under <strong>{{PAYMENT_TERMS}}</strong>.</p>
<h3><strong>3. GOVERNING LAW</strong></h3>
<p>This Agreement shall be governed by <strong>{{GOVERNING_LAW}}</strong>.</p>`);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      showToast("Please enter a Template Name.");
      return;
    }
    setSaving(true);
    try {
      if (creatingNew || !selectedTpl || selectedTpl.id.startsWith("TPL-")) {
        const res = await fetch("/api/v1/templates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editName.trim(),
            contractType: editContractType,
            description: editDesc.trim(),
            contentHtml: editHtml,
          }),
        });
        const json = await res.json();
        if (json?.success) {
          setCreatingNew(false);
          await loadTemplates();
          showToast(`Saved template "${editName}" assigned to "${editContractType}".`);
        }
      } else {
        await fetch(`/api/v1/templates/${encodeURIComponent(selectedTpl.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editName.trim(),
            contractType: editContractType,
            description: editDesc.trim(),
            contentHtml: editHtml,
          }),
        });
        await loadTemplates();
        showToast(`Updated template "${editName}".`);
      }
    } catch {
      showToast("Failed to save template.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTemplate = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await fetch(`/api/v1/templates/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      await loadTemplates();
      showToast("Deleted custom template.");
    } catch {
      // Ignore
    }
  };

  const handleInsertProtectiveClause = (snippet: string, title: string) => {
    setEditHtml((prev) => `${prev}\n${snippet}`);
    showToast(`Inserted "${title}" into template editor.`);
  };

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {toastMsg && (
        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-500" />
            <span>{toastMsg}</span>
          </div>
          <button type="button" onClick={() => setToastMsg(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BookOpen className="size-5 text-foreground" />
            <span>Contract Templates &amp; Clause Library</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Design Word-style contract templates with company logos, dynamic placeholders, and assign each template to a specific Contract Type.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/contracts/new"
            className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
          >
            Go to New Contract →
          </Link>
          <button
            type="button"
            onClick={handleStartNewTemplate}
            className="flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3.5 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 transition-all shadow-2xs"
          >
            <Plus className="size-3.5" />
            <span>New Contract Template</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 4 cols: Templates List & Protective Clause Bank */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-foreground">
              <span>Assigned Contract Templates ({templates.length})</span>
              <span className="text-muted-foreground font-normal">Click to edit</span>
            </div>

            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {templates.map((tpl) => {
                const isSelected = !creatingNew && selectedTpl?.id === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => handleSelectTemplate(tpl)}
                    className={cn(
                      "p-3.5 rounded-xl border cursor-pointer transition-all space-y-1.5 text-xs",
                      isSelected
                        ? "border-primary bg-primary/[0.04] ring-1 ring-primary/30"
                        : "border-border bg-background hover:bg-muted/30"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-semibold text-foreground truncate">
                        {tpl.contractType}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {tpl.version}
                        </span>
                        {tpl.isCustom && (
                          <button
                            type="button"
                            onClick={(e) => handleDeleteTemplate(tpl.id, e)}
                            className="text-muted-foreground hover:text-destructive"
                            title="Delete Template"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="font-bold text-foreground">{tpl.name}</div>
                    <p className="text-[11px] text-muted-foreground line-clamp-2">
                      {tpl.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Standard Protective Clauses Quick-Inserter & Explanation */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-3">
            <div>
              <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-foreground" />
                <span>Standard Protective Clauses (Click to Insert)</span>
              </h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                What each protective guardrail does and why enterprise contracts include them:
              </p>
            </div>

            <div className="space-y-2.5">
              {STANDARD_PROTECTIVE_CLAUSES.map((cls) => (
                <div
                  key={cls.id}
                  className="p-3 rounded-xl border border-border bg-muted/15 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-foreground">{cls.title}</span>
                    <button
                      type="button"
                      onClick={() => handleInsertProtectiveClause(cls.htmlSnippet, cls.title)}
                      className="rounded-md border border-border bg-background px-2 py-0.5 text-[10px] font-semibold text-foreground hover:bg-muted shrink-0"
                    >
                      + Insert Clause
                    </button>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {cls.purpose}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 8 cols: Template Metadata + Word-Style WYSIWYG Designer */}
        <div className="lg:col-span-8 space-y-4">
          <form
            onSubmit={handleSaveTemplate}
            className="rounded-xl border border-border bg-card p-5 shadow-2xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  {creatingNew ? "Create New Contract Template" : `Edit Template: ${editName}`}
                </h2>
                <p className="text-xs text-muted-foreground">
                  When a user selects the assigned Contract Type on{" "}
                  <Link href="/contracts/new" className="underline text-foreground font-medium">
                    /contracts/new
                  </Link>{" "}
                  (without uploading an external file), this template auto-populates the contract editor.
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3.5 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 transition-all disabled:opacity-50 shadow-2xs"
              >
                <Save className="size-3.5" />
                <span>{saving ? "Saving..." : "Save Template"}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-foreground">
                  Template Title *
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="e.g. Standard ICT Cloud & SaaS Subscription Agreement"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-foreground"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">
                  Assigned Contract Type *
                </label>
                <ModernSelect
                  value={editContractType}
                  onChange={setEditContractType}
                  options={CONTRACT_TYPE_TEMPLATE_OPTIONS}
                  placeholder="Select Contract Type..."
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="font-semibold text-foreground">
                  Template Scope &amp; Usage Notes
                </label>
                <input
                  type="text"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="e.g. Automatically loaded when creating a new contract under this classification..."
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-foreground"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">
                Word-Style Template Body &amp; Corporate Letterhead (Supports Logo, Bold, Lists, Underline &amp; Variables)
              </label>
              <ContractWysiwygEditor
                value={editHtml}
                onChange={setEditHtml}
                showVariablePills={true}
                minHeight="420px"
              />
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
