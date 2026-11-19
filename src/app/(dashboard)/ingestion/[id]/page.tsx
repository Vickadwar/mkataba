"use client";

/**
 * ============================================================================
 * PHASE 1: CONTRACT INTAKE REVIEW & VALIDATION DOSSIER
 * FILE: src/app/(dashboard)/ingestion/[id]/page.tsx
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * In a true enterprise Contract Lifecycle Management (CLM) system, contract intake
 * is not a casual modal or a cramped preview box. When a contract enters the
 * enterprise (via OCR scan, third-party paper, or department requisition), legal ops,
 * procurement counsel, and risk teams require a full-screen review cockpit to:
 * 1. Perform forensic verification (SHA-256 cryptographic hash, file integrity).
 * 2. Scrutinize visual document pages alongside raw neural OCR text extraction.
 * 3. Validate and correct machine-extracted commercial terms (Value, Parties, Term).
 * 4. Resolve duplicate contract number collisions across Pan-African operating entities.
 * 5. Formally approve and route the record into Stage 2 (Creation & Authoring) or
 *    Stage 4 (Approval Workflows).
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Renders a full-screen, dual-pane enterprise inspection workbench for any ingestion record.
 * - Uses modern custom dropdown selects (`<ModernSelect>`) for in-place metadata editing.
 * - Uses an In-App Toast system (`<InAppToastContainer>`) for downloads, copy actions,
 *   and collision resolution—strictly avoiding native browser `window.alert()` popups.
 * - Left Pane: High-fidelity visual document canvas with zoom controls, bounding-box
 *   annotations, and instant toggle to searchable raw OCR text.
 * - Right Pane: Structured commercial metadata editor, detected key clauses with
 *   confidence scores, anti-collision analyzer, and complete chain-of-custody audit trail.
 */

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Download,
  Lock,
  Sparkles,
  Eye,
  FileCode,
  ZoomIn,
  ZoomOut,
  GitFork,
  ArrowRight,
  Clock,
  Copy,
  Check,
  Edit3,
  Save,
  XCircle,
  FileSearch,
} from "lucide-react";
import {
  MOCK_INGESTION_QUEUE,
  MOCK_SUBSIDIARIES,
  getIngestionItemById,
  IngestionQueueItem,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { useInAppToast, InAppToastContainer } from "@/components/ui/in-app-toast";

// Modern Select Options Definitions
const CONTRACT_TYPE_OPTIONS: SelectOption[] = [
  { value: "Master Services Agreement (MSA)", label: "Master Services Agreement (MSA)", badge: "Framework" },
  { value: "Service Level Agreement (SLA)", label: "Service Level Agreement (SLA)", badge: "Operations" },
  { value: "Software License & Cloud Terms", label: "Software License & Cloud Terms", badge: "SaaS/Tech" },
  { value: "Statement of Work (SOW)", label: "Statement of Work (SOW)", badge: "Project" },
];

const SUBSIDIARY_OPTIONS: SelectOption[] = MOCK_SUBSIDIARIES.map((sub) => ({
  value: sub.id,
  label: sub.name,
  description: `${sub.country} • Currency: ${sub.currency}`,
  badge: sub.shortCode,
}));

const DEPARTMENT_OPTIONS: SelectOption[] = [
  { value: "ICT", label: "ICT & Infrastructure" },
  { value: "HR", label: "Human Resources" },
  { value: "Procurement", label: "Procurement & Supply Chain" },
  { value: "Finance", label: "Finance & Treasury" },
  { value: "Customer Service", label: "Customer Experience & BPO" },
  { value: "Legal", label: "Legal & Governance" },
];

const CURRENCY_OPTIONS: SelectOption[] = [
  { value: "USD", label: "USD ($)" },
  { value: "KES", label: "KES (KSh)" },
  { value: "UGX", label: "UGX (USh)" },
  { value: "TZS", label: "TZS (TSh)" },
  { value: "EUR", label: "EUR (€)" },
];

export default function IngestionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const recordId = (params?.id as string) || "ing-01";

  // In-App Toast System
  const { toasts, addToast, dismissToast } = useInAppToast();

  // Lookup the target intake item or fallback to first record
  const initialRecord = getIngestionItemById(recordId) || MOCK_INGESTION_QUEUE[0];

  // Local state for interactive editing and inspection
  const [record, setRecord] = React.useState<IngestionQueueItem>(initialRecord);
  const [isEditingMetadata, setIsEditingMetadata] = React.useState(false);
  const [savedFeedback, setSavedFeedback] = React.useState(false);
  const [copiedHash, setCopiedHash] = React.useState(false);
  const [documentViewMode, setDocumentViewMode] = React.useState<"canvas" | "ocr_text">("canvas");
  const [zoomLevel, setZoomLevel] = React.useState(100);

  // Workflow Action States
  const [actionStatus, setActionStatus] = React.useState<"idle" | "promoting" | "promoted" | "flagged" | "rejected">("idle");
  const [actionMessage, setActionMessage] = React.useState<string | null>(null);

  // Form state for metadata editing
  const [editForm, setEditForm] = React.useState({
    title: record.extractedMetadata.suggestedTitle,
    counterparty: record.extractedMetadata.counterpartyName,
    subsidiaryId: record.extractedMetadata.subsidiaryId,
    department: record.extractedMetadata.department,
    contractType: record.extractedMetadata.contractType,
    estimatedValue: record.extractedMetadata.estimatedValue.toString(),
    currency: record.extractedMetadata.currency,
    effectiveDate: record.extractedMetadata.effectiveDate,
    expirationDate: record.extractedMetadata.expirationDate,
    autoRenew: record.extractedMetadata.autoRenew,
    governingLaw: record.extractedMetadata.governingLaw,
  });

  // Save metadata changes
  const handleSaveMetadata = () => {
    const updated: IngestionQueueItem = {
      ...record,
      extractedMetadata: {
        ...record.extractedMetadata,
        suggestedTitle: editForm.title,
        counterpartyName: editForm.counterparty,
        subsidiaryId: editForm.subsidiaryId,
        subsidiaryName:
          MOCK_SUBSIDIARIES.find((s) => s.id === editForm.subsidiaryId)?.name ||
          record.extractedMetadata.subsidiaryName,
        department: editForm.department,
        contractType: editForm.contractType,
        estimatedValue: parseFloat(editForm.estimatedValue) || record.extractedMetadata.estimatedValue,
        currency: editForm.currency,
        effectiveDate: editForm.effectiveDate,
        expirationDate: editForm.expirationDate,
        autoRenew: editForm.autoRenew,
        governingLaw: editForm.governingLaw,
      },
    };
    setRecord(updated);
    setIsEditingMetadata(false);
    setSavedFeedback(true);
    addToast({
      type: "success",
      title: "Metadata Verified & Updated",
      message: "Commercial terms confirmed and saved to the contract record.",
    });
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  // Handle Promote to Stage 2: Creation & Authoring
  const handlePromoteToAuthoring = () => {
    setActionStatus("promoting");
    setTimeout(() => {
      setActionStatus("promoted");
      setActionMessage("Contract successfully validated and promoted to Stage 2: Collaborative Authoring & Canvas!");
      addToast({
        type: "success",
        title: "Promoted to Authoring Canvas",
        message: "Routing contract into Collaborative Drafts (Stage 2).",
      });
      setTimeout(() => {
        router.push(`/authoring?fromIngestion=${record.id}&title=${encodeURIComponent(record.extractedMetadata.suggestedTitle)}`);
      }, 1500);
    }, 900);
  };

  // Handle Flag for Legal Hold
  const handleFlagForReview = () => {
    setActionStatus("flagged");
    setActionMessage("Record placed under Legal Hold & escalated to Chief Legal Counsel for exception review.");
    addToast({
      type: "warning",
      title: "Legal Hold Initiated",
      message: "Contract locked pending legal escalation review.",
    });
  };

  // Copy SHA-256 hash helper
  const handleCopyHash = () => {
    const hash = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
    navigator.clipboard.writeText(hash);
    setCopiedHash(true);
    addToast({
      type: "success",
      title: "Fingerprint Copied",
      message: "SHA-256 tamper hash copied to clipboard.",
    });
    setTimeout(() => setCopiedHash(false), 2000);
  };

  // Simulated raw OCR text
  const ocrRawText = record.rawTextPreview || `MASTER SERVICES AGREEMENT / CONTRACT SPECIFICATION
DOCUMENT IDENTIFIER: ${record.trackingNumber}
ORIGINATING FILE: ${record.title}
SOURCE CHANNEL: ${record.sourceSystem}

1. PARTIES & RECITALS
This Agreement is entered into by and between ${record.extractedMetadata.subsidiaryName} ("Company") and ${record.extractedMetadata.counterpartyName} ("Contractor").

2. COMMERCIAL CONSIDERATION & VALUE
The total contract consideration is established at ${record.extractedMetadata.currency} ${record.extractedMetadata.estimatedValue.toLocaleString()} payable in accordance with the milestone deliverables schedule set forth in Annexure A.

3. TERM AND COMMENCEMENT
This Agreement shall commence on ${record.extractedMetadata.effectiveDate} and remain in full force and effect until ${record.extractedMetadata.expirationDate}${record.extractedMetadata.autoRenew ? ", automatically renewing for successive 12-month periods unless 60 days prior written notice is given" : ", subject to explicit bilateral renewal"}.

4. GOVERNING LAW & JURISDICTION
This Agreement and any dispute or claim arising out of or in connection with it shall be governed by and construed in accordance with the ${record.extractedMetadata.governingLaw}.

5. RISK ALLOCATION & LIMITATION OF LIABILITY
${record.keyClausesDetected.map(c => `• [${c.clauseName}]: "${c.snippet}" (OCR Confidence: ${c.confidence}%)`).join("\n")}`;

  return (
    <div className="w-full space-y-5 pb-16 animate-in fade-in duration-200">
      {/* =========================================================================
          BREADCRUMB & BACK NAVIGATION
         ========================================================================= */}
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2 text-xs">
          <Link
            href="/ingestion"
            className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground font-semibold transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Intake Queue</span>
          </Link>
          <span className="text-muted-foreground">/</span>
          <span className="font-mono text-muted-foreground font-bold">
            {record.trackingNumber}
          </span>
          <span className="text-muted-foreground">/</span>
          <span className="text-foreground font-bold truncate max-w-sm">
            {record.extractedMetadata.suggestedTitle}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground font-mono hidden sm:inline">
            Status:
          </span>
          {record.duplicateRisk.isDuplicate ? (
            <span className="rounded bg-warning/15 text-warning px-2.5 py-0.5 text-xs font-bold flex items-center gap-1">
              <AlertTriangle className="size-3" /> Duplicate Collision Warning
            </span>
          ) : actionStatus === "promoted" ? (
            <span className="rounded bg-secondary/15 text-secondary px-2.5 py-0.5 text-xs font-bold flex items-center gap-1">
              <CheckCircle2 className="size-3" /> Promoted to Stage 2
            </span>
          ) : actionStatus === "flagged" ? (
            <span className="rounded bg-destructive/15 text-destructive px-2.5 py-0.5 text-xs font-bold flex items-center gap-1">
              <Lock className="size-3" /> Under Legal Hold
            </span>
          ) : (
            <span className="rounded bg-secondary/15 text-secondary px-2.5 py-0.5 text-xs font-bold flex items-center gap-1">
              <CheckCircle2 className="size-3" /> Ready for Review
            </span>
          )}
        </div>
      </div>

      {/* =========================================================================
          ACTION BANNER IF WORKFLOW TRIGGERED
         ========================================================================= */}
      {actionMessage && (
        <div className={cn(
          "rounded-xl border p-4 flex items-center justify-between gap-3 text-xs animate-in slide-in-from-top-2 duration-200",
          actionStatus === "promoted"
            ? "border-secondary/40 bg-secondary/10 text-secondary"
            : actionStatus === "flagged"
            ? "border-destructive/40 bg-destructive/10 text-destructive"
            : "border-primary/40 bg-primary/10 text-primary"
        )}>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="size-4 shrink-0" />
            <span className="font-bold">{actionMessage}</span>
          </div>
          {actionStatus === "promoted" && (
            <span className="text-[11px] font-mono font-bold animate-pulse">
              Redirecting to Drafting Canvas...
            </span>
          )}
        </div>
      )}

      {/* =========================================================================
          HEADER HERO CARD & PRIMARY ACTION TOOLBAR
         ========================================================================= */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-primary/10 text-primary font-mono text-xs font-bold px-2.5 py-0.5">
                {record.trackingNumber}
              </span>
              <span className="rounded bg-muted text-muted-foreground text-xs font-semibold px-2 py-0.5 capitalize">
                {record.channel === "direct_upload"
                  ? "Manual OCR Upload"
                  : record.channel === "intake_form"
                  ? "Department Requisition"
                  : record.channel === "email_forward"
                  ? "Exchange Mail Relay"
                  : "SAP S/4HANA Sync"}
              </span>
              <span className="rounded bg-secondary/15 text-secondary text-xs font-mono font-bold px-2 py-0.5 flex items-center gap-1">
                <Sparkles className="size-3" /> {record.ocrConfidence}% OCR Accuracy
              </span>
            </div>

            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
              {record.extractedMetadata.suggestedTitle}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Building2 className="size-3.5 text-primary shrink-0" />
                <strong className="text-foreground">{record.extractedMetadata.counterpartyName}</strong>
              </span>
              <span>•</span>
              <span>{record.extractedMetadata.subsidiaryName}</span>
              <span>•</span>
              <span>Department: <strong className="text-foreground">{record.extractedMetadata.department}</strong></span>
              <span>•</span>
              <span>Ingested: <span className="font-mono">{record.receivedAt}</span></span>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleFlagForReview}
              className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors shadow-xs"
            >
              <Lock className="size-3.5 text-warning" />
              <span>Flag / Legal Hold</span>
            </button>

            <button
              type="button"
              onClick={() => {
                addToast({
                  type: "download",
                  title: "Source File Download Initiated",
                  message: `${record.title} (${record.fileSize}) dispatched from secure vault.`,
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors shadow-xs"
            >
              <Download className="size-3.5 text-muted-foreground" />
              <span>Download File</span>
            </button>

            <button
              type="button"
              onClick={handlePromoteToAuthoring}
              disabled={actionStatus === "promoting" || actionStatus === "promoted"}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold text-primary-foreground shadow-xs transition-all",
                actionStatus === "promoted"
                  ? "bg-secondary text-secondary-foreground cursor-default"
                  : "bg-primary hover:bg-primary/90"
              )}
            >
              <GitFork className="size-3.5" />
              <span>
                {actionStatus === "promoting"
                  ? "Validating & Promoting..."
                  : actionStatus === "promoted"
                  ? "Promoted to Authoring"
                  : "Approve & Promote to Authoring (Stage 2)"}
              </span>
              <ArrowRight className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          DUAL-PANE WORKSPACE: LEFT (DOCUMENT PREVIEW) VS RIGHT (COMMERCIAL DATA)
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* =======================================================================
            LEFT COLUMN: DOCUMENT VIEWER & FORENSIC VAULT
           ======================================================================= */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs flex flex-col h-[760px]">
            {/* Document Header & Mode Switcher */}
            <div className="flex items-center justify-between p-3 border-b border-border bg-muted/30">
              <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setDocumentViewMode("canvas")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1 rounded-md transition-all",
                    documentViewMode === "canvas"
                      ? "bg-card text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Eye className="size-3" />
                  <span>Document Canvas</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDocumentViewMode("ocr_text")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1 rounded-md transition-all",
                    documentViewMode === "ocr_text"
                      ? "bg-card text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <FileCode className="size-3" />
                  <span>Raw OCR Stream</span>
                </button>
              </div>

              {/* Canvas Controls */}
              {documentViewMode === "canvas" ? (
                <div className="flex items-center gap-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.max(75, z - 15))}
                    className="p-1 rounded text-muted-foreground hover:bg-muted"
                    title="Zoom Out"
                  >
                    <ZoomOut className="size-3.5" />
                  </button>
                  <span className="font-mono text-[10px] text-muted-foreground w-10 text-center">
                    {zoomLevel}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.min(150, z + 15))}
                    className="p-1 rounded text-muted-foreground hover:bg-muted"
                    title="Zoom In"
                  >
                    <ZoomIn className="size-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(ocrRawText);
                    addToast({
                      type: "success",
                      title: "OCR Stream Copied",
                      message: "Full neural OCR text extraction copied to clipboard.",
                    });
                  }}
                  className="flex items-center gap-1 rounded bg-muted px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Copy className="size-3" />
                  <span>Copy OCR Text</span>
                </button>
              )}
            </div>

            {/* Document Body Viewport */}
            <div className="flex-1 overflow-y-auto p-4 bg-muted/20 scrollbar-thin">
              {documentViewMode === "canvas" ? (
                /* High Fidelity Visual Document Canvas Preview */
                <div
                  className="mx-auto rounded-lg border border-border bg-background shadow-lg transition-all duration-150 p-8 space-y-6 text-foreground font-serif leading-relaxed text-xs max-w-xl"
                  style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: "top center" }}
                >
                  {/* Watermark & Legal Header */}
                  <div className="text-center border-b border-border pb-4 space-y-1">
                    <div className="text-[10px] uppercase font-sans font-bold tracking-widest text-muted-foreground">
                      CONFIDENTIAL & PROPRIETARY LEGAL INSTRUMENT
                    </div>
                    <div className="text-sm font-sans font-bold text-foreground">
                      {record.extractedMetadata.suggestedTitle.toUpperCase()}
                    </div>
                    <div className="text-[10px] font-sans text-muted-foreground">
                      File Ref: {record.title} • Tracking No: {record.trackingNumber}
                    </div>
                  </div>

                  {/* Recitals with Visual OCR Bounding Boxes */}
                  <div className="space-y-3 font-serif text-[11px] leading-relaxed text-foreground/90">
                    <p>
                      <strong>THIS AGREEMENT</strong> is made and entered into this{" "}
                      <span className="border-b border-primary text-primary font-sans font-semibold px-1">
                        {record.extractedMetadata.effectiveDate}
                      </span>
                      , by and between:
                    </p>
                    <p className="pl-3 border-l-2 border-primary/40 italic">
                      <strong>1. {record.extractedMetadata.subsidiaryName.toUpperCase()}</strong>, a corporation duly incorporated under the laws of {record.extractedMetadata.governingLaw.replace("Laws of ", "")}, having its registered office within the jurisdiction; and
                    </p>
                    <p className="pl-3 border-l-2 border-primary/40 italic">
                      <strong>2. {record.extractedMetadata.counterpartyName.toUpperCase()}</strong>, a commercial entity duly registered under corporate code{" "}
                      <span className="font-mono">{record.extractedMetadata.counterpartyRegistration || "REG-99124"}</span> ("Counterparty").
                    </p>

                    <h4 className="font-sans font-bold text-xs pt-2 text-foreground border-b border-border pb-1">
                      1. SCOPE OF SERVICES & CONSIDERATION
                    </h4>
                    <p>
                      In consideration of the mutual covenants herein contained, the total aggregate commercial consideration for the performance of the engagement is hereby agreed and set at{" "}
                      <span className="bg-secondary/15 text-secondary border border-secondary/30 rounded px-1.5 py-0.5 font-sans font-mono font-bold">
                        {record.extractedMetadata.currency} {record.extractedMetadata.estimatedValue.toLocaleString()}
                      </span>
                      , payable pursuant to the invoice certification schedule.
                    </p>

                    <h4 className="font-sans font-bold text-xs pt-2 text-foreground border-b border-border pb-1">
                      2. EXTRACTED REGULATORY & LIABILITY PROVISIONS
                    </h4>
                    {record.keyClausesDetected.map((c, i) => (
                      <div
                        key={i}
                        className="rounded border border-primary/30 bg-primary/5 p-2 font-sans text-[11px] space-y-0.5"
                      >
                        <div className="flex items-center justify-between font-bold text-primary">
                          <span>Clause: {c.clauseName}</span>
                          <span className="font-mono text-[9px] bg-primary/10 px-1 py-0.2 rounded">
                            {c.confidence}% match
                          </span>
                        </div>
                        <p className="italic text-foreground/80 font-serif">"{c.snippet}"</p>
                      </div>
                    ))}

                    <h4 className="font-sans font-bold text-xs pt-2 text-foreground border-b border-border pb-1">
                      3. TERM & JURISDICTION
                    </h4>
                    <p>
                      This Agreement shall commence on {record.extractedMetadata.effectiveDate} and terminate on {record.extractedMetadata.expirationDate}. This contract is governed by the <strong>{record.extractedMetadata.governingLaw}</strong>.
                    </p>

                    {/* Signature Blocks */}
                    <div className="pt-6 border-t border-border grid grid-cols-2 gap-6 text-[10px] font-sans">
                      <div className="space-y-3">
                        <div>FOR AND ON BEHALF OF:<br /><strong>{record.extractedMetadata.subsidiaryName}</strong></div>
                        <div className="h-8 border-b border-dashed border-border flex items-end font-mono text-[9px] text-muted-foreground pb-0.5">
                          [Pending Digital Execution]
                        </div>
                        <div>Name: Group Authorized Signatory<br />Title: Chief Legal Counsel</div>
                      </div>
                      <div className="space-y-3">
                        <div>FOR AND ON BEHALF OF:<br /><strong>{record.extractedMetadata.counterpartyName}</strong></div>
                        <div className="h-8 border-b border-dashed border-border flex items-end font-mono text-[9px] text-muted-foreground pb-0.5">
                          [Pending Counterparty Sign]
                        </div>
                        <div>Name: Authorized Representative<br />Title: Managing Director</div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Raw OCR Extracted Monospace Text */
                <pre className="font-mono text-[11px] text-foreground/90 whitespace-pre-wrap leading-relaxed bg-background p-4 rounded-lg border border-border">
                  {ocrRawText}
                </pre>
              )}
            </div>

            {/* Document Integrity Footer */}
            <div className="border-t border-border p-3 bg-muted/10 text-xs space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-secondary" />
                  <span>SHA-256 Tamper-Proof Cryptographic Hash</span>
                </span>
                <button
                  type="button"
                  onClick={handleCopyHash}
                  className="flex items-center gap-1 text-[10px] font-mono font-bold text-primary hover:underline"
                >
                  {copiedHash ? <Check className="size-3 text-secondary" /> : <Copy className="size-3" />}
                  <span>{copiedHash ? "Copied!" : "Copy Full Hash"}</span>
                </button>
              </div>
              <div className="font-mono text-[10px] text-muted-foreground truncate bg-muted/40 p-1 rounded">
                e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
              </div>
              <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-0.5">
                <span>File Size: {record.fileSize} ({record.fileFormat.toUpperCase()})</span>
                <span>Legal Hold: 7-Year Pan-African Statutory Retention</span>
              </div>
            </div>
          </div>
        </div>

        {/* =======================================================================
            RIGHT COLUMN: COMMERCIAL METADATA, CLAUSES, DEDUPLICATION & AUDIT
           ======================================================================= */}
        <div className="lg:col-span-6 space-y-4">
          {/* SECTION 1: STRUCTURED COMMERCIAL METADATA */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <FileSearch className="size-4 text-primary" />
                <h3 className="text-sm font-bold text-foreground">
                  Extracted Commercial Metadata
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {savedFeedback && (
                  <span className="text-[10px] font-bold text-secondary flex items-center gap-1">
                    <Check className="size-3" /> Saved to Record
                  </span>
                )}
                {!isEditingMetadata ? (
                  <button
                    type="button"
                    onClick={() => setIsEditingMetadata(true)}
                    className="inline-flex items-center gap-1 rounded bg-muted px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted/80 transition-colors"
                  >
                    <Edit3 className="size-3" />
                    <span>Edit Fields</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsEditingMetadata(false)}
                      className="rounded p-1 text-muted-foreground hover:bg-muted"
                      title="Cancel"
                    >
                      <XCircle className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveMetadata}
                      className="inline-flex items-center gap-1 rounded bg-primary text-primary-foreground px-2.5 py-1 text-xs font-bold hover:bg-primary/90 transition-colors"
                    >
                      <Save className="size-3" />
                      <span>Save Changes</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {isEditingMetadata ? (
              /* Editable Metadata Form with Modern Dropdowns */
              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-muted-foreground">Contract Title</label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full rounded-lg border border-input bg-background p-2 text-xs font-bold text-foreground h-9"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground">Counterparty</label>
                    <input
                      type="text"
                      value={editForm.counterparty}
                      onChange={(e) => setEditForm({ ...editForm, counterparty: e.target.value })}
                      className="w-full rounded-lg border border-input bg-background p-2 text-xs text-foreground h-9"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground">Contract Type</label>
                    <ModernSelect
                      value={editForm.contractType}
                      onChange={(val) => setEditForm({ ...editForm, contractType: val })}
                      options={CONTRACT_TYPE_OPTIONS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground">Operating Subsidiary</label>
                    <ModernSelect
                      value={editForm.subsidiaryId}
                      onChange={(val) => setEditForm({ ...editForm, subsidiaryId: val })}
                      options={SUBSIDIARY_OPTIONS}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground">Department</label>
                    <ModernSelect
                      value={editForm.department}
                      onChange={(val) => setEditForm({ ...editForm, department: val })}
                      options={DEPARTMENT_OPTIONS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground">Currency</label>
                    <ModernSelect
                      value={editForm.currency}
                      onChange={(val) => setEditForm({ ...editForm, currency: val })}
                      options={CURRENCY_OPTIONS}
                    />
                  </div>

                  <div className="space-y-1 col-span-2">
                    <label className="text-[11px] font-bold text-muted-foreground">Total Contract Value</label>
                    <input
                      type="number"
                      value={editForm.estimatedValue}
                      onChange={(e) => setEditForm({ ...editForm, estimatedValue: e.target.value })}
                      className="w-full rounded-lg border border-input bg-background p-2 text-xs font-mono font-bold text-secondary h-9"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground">Effective Date</label>
                    <input
                      type="date"
                      value={editForm.effectiveDate}
                      onChange={(e) => setEditForm({ ...editForm, effectiveDate: e.target.value })}
                      className="w-full rounded-lg border border-input bg-background p-2 text-xs text-foreground h-9"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground">Expiration Date</label>
                    <input
                      type="date"
                      value={editForm.expirationDate}
                      onChange={(e) => setEditForm({ ...editForm, expirationDate: e.target.value })}
                      className="w-full rounded-lg border border-input bg-background p-2 text-xs text-foreground h-9"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* Verified Metadata Grid (Display Mode) */
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-muted/30 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                    Contract Value
                  </span>
                  <span className="font-mono font-bold text-secondary text-sm">
                    {record.extractedMetadata.currency}{" "}
                    {record.extractedMetadata.estimatedValue.toLocaleString()}
                  </span>
                </div>

                <div className="rounded-lg bg-muted/30 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                    Contract Classification
                  </span>
                  <span className="font-semibold text-foreground text-xs truncate block">
                    {record.extractedMetadata.contractType}
                  </span>
                </div>

                <div className="rounded-lg bg-muted/30 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                    Operating Subsidiary
                  </span>
                  <span className="font-semibold text-foreground text-xs truncate block">
                    {record.extractedMetadata.subsidiaryName}
                  </span>
                </div>

                <div className="rounded-lg bg-muted/30 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                    Department
                  </span>
                  <span className="font-semibold text-foreground text-xs truncate block">
                    {record.extractedMetadata.department}
                  </span>
                </div>

                <div className="rounded-lg bg-muted/30 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                    Effective Date
                  </span>
                  <span className="font-mono text-foreground text-xs block">
                    {record.extractedMetadata.effectiveDate}
                  </span>
                </div>

                <div className="rounded-lg bg-muted/30 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                    Expiration Date
                  </span>
                  <span className="font-mono text-foreground text-xs block">
                    {record.extractedMetadata.expirationDate}
                  </span>
                </div>

                <div className="rounded-lg bg-muted/30 p-2.5 col-span-2">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                    Governing Law & Jurisdiction
                  </span>
                  <span className="font-semibold text-foreground text-xs block">
                    {record.extractedMetadata.governingLaw}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 2: DETECTED KEY CLAUSES & PLAYBOOK ALIGNMENT */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-secondary" />
                <h3 className="text-sm font-bold text-foreground">
                  Detected Clauses & Playbook Alignment ({record.keyClausesDetected.length})
                </h3>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">
                Model: Mkataba-LegalOps-4.2
              </span>
            </div>

            <div className="space-y-2">
              {record.keyClausesDetected.map((clause, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-border bg-background p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground">
                      {clause.clauseName}
                    </span>
                    <div className="flex items-center gap-2">
                      {clause.riskAlert && (
                        <span className="rounded bg-secondary/15 text-secondary px-1.5 py-0.2 text-[9px] font-bold">
                          {clause.riskAlert}
                        </span>
                      )}
                      <span className="rounded bg-muted px-1.5 py-0.2 text-[9px] font-mono text-muted-foreground">
                        {clause.confidence}% confidence
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground italic leading-relaxed">
                    "{clause.snippet}"
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 3: ANTI-COLLISION & DEDUPLICATION ANALYZER */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className={cn(
                  "size-4",
                  record.duplicateRisk.isDuplicate ? "text-warning" : "text-secondary"
                )} />
                <h3 className="text-sm font-bold text-foreground">
                  Anti-Collision & Deduplication Check
                </h3>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">
                Scope: 148 Active Agreements
              </span>
            </div>

            {record.duplicateRisk.isDuplicate ? (
              <div className="rounded-lg border border-warning/40 bg-warning/10 p-3.5 space-y-2 text-xs">
                <div className="flex items-start gap-2 text-warning font-bold">
                  <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                  <div>
                    High Probability Collision Detected ({record.duplicateRisk.similarityScore}% match)
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed pl-6">
                  This document exhibits 94% lexical and commercial overlap with existing executed agreement{" "}
                  <code className="font-mono text-foreground font-bold">#{record.duplicateRisk.existingContractId}</code>{" "}
                  (G4S Facilities Physical Security SLA). Please verify whether this record should be processed as an Addendum or rejected as a duplicate.
                </p>
                <div className="flex items-center gap-2 pl-6 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      addToast({
                        type: "info",
                        title: "Marked as Valid Addendum",
                        message: `Record linked as legal addendum to master agreement #${record.duplicateRisk.existingContractId}.`,
                      });
                    }}
                    className="rounded bg-warning text-warning-foreground px-2.5 py-1 text-[11px] font-bold hover:bg-warning/90 transition-colors"
                  >
                    Accept as Addendum
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addToast({
                        type: "warning",
                        title: "Duplicate Collision Rejected",
                        message: "Contract intake submission flagged and rejected as duplicate.",
                      });
                    }}
                    className="rounded border border-warning/40 bg-background px-2.5 py-1 text-[11px] font-bold text-warning hover:bg-muted transition-colors"
                  >
                    Reject Duplicate
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-secondary/30 bg-secondary/10 p-3 flex items-center gap-2.5 text-xs text-secondary font-bold">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>
                  Anti-Collision Check Passed: No duplicate records or conflicting contract numbers found across group companies.
                </span>
              </div>
            )}
          </div>

          {/* SECTION 4: INGESTION AUDIT TRAIL & CUSTODY LOG */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 border-b border-border pb-2.5">
              <Clock className="size-4 text-muted-foreground" />
              <h3 className="text-sm font-bold text-foreground">
                Ingestion Audit Trail & Custody Chain
              </h3>
            </div>

            <div className="space-y-3 text-xs pl-2 border-l-2 border-border ml-2">
              <div className="space-y-0.5 relative pl-3">
                <div className="absolute -left-[19px] top-1 size-2 rounded-full bg-secondary" />
                <div className="font-bold text-foreground">
                  File Received & Serialized
                </div>
                <div className="text-[10px] text-muted-foreground font-mono">
                  {record.receivedAt} via {record.sourceSystem} by {record.senderName}
                </div>
              </div>

              <div className="space-y-0.5 relative pl-3">
                <div className="absolute -left-[19px] top-1 size-2 rounded-full bg-secondary" />
                <div className="font-bold text-foreground">
                  SHA-256 Tamper Hash Anchored
                </div>
                <div className="text-[10px] text-muted-foreground font-mono">
                  Vault Signature: e3b0c44298fc1c149afbf4c8... (Enforced)
                </div>
              </div>

              <div className="space-y-0.5 relative pl-3">
                <div className="absolute -left-[19px] top-1 size-2 rounded-full bg-secondary" />
                <div className="font-bold text-foreground">
                  Neural OCR Parsing Completed
                </div>
                <div className="text-[10px] text-muted-foreground font-mono">
                  Extracted 8 commercial fields with {record.ocrConfidence}% confidence score
                </div>
              </div>

              <div className="space-y-0.5 relative pl-3">
                <div className="absolute -left-[19px] top-1 size-2 rounded-full bg-primary" />
                <div className="font-bold text-foreground">
                  Awaiting Legal Routing to Authoring
                </div>
                <div className="text-[10px] text-muted-foreground font-mono">
                  Assigned Operator: Group Legal Intake Desk
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* In-App Floating Toast Container */}
      <InAppToastContainer notifications={toasts} onDismiss={dismissToast} />
    </div>
  );
}
