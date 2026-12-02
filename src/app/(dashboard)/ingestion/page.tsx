"use client";

/**
 * ============================================================================
 * PHASE 1: CONTRACT INTAKE & INGESTION COMMAND CENTER
 * FILE: src/app/(dashboard)/ingestion/page.tsx
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Contract Intake is Stage 1 of the Contract Lifecycle Management (CLM) pipeline.
 * It serves as the enterprise triage hub for inbound agreements: third-party paper,
 * scanned paper contracts, email attachments, and department procurement requisitions.
 * 
 * RELATION TO "CREATE NEW CONTRACT" (/contracts/new):
 * - Create New Contract (/contracts/new): Authoring an agreement internally from scratch
 *   or standard corporate templates/clause library.
 * - Intake & Ingestion (/ingestion): Receiving external/third-party documents, running
 *   neural OCR extraction, identifying duplicate collisions, and promoting validated
 *   dossiers directly into the Contract Repository.
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UploadCloud,
  ClipboardCheck,
  FileText,
  Search,
  CheckCircle2,
  AlertTriangle,
  Building2,
  ScanLine,
  Eye,
  Plus,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  FileUp,
  Mail,
  Network,
  ChevronLeft,
  ChevronRight,
  Info,
  CheckSquare,
  Cpu,
  Users2,
  ShoppingBag,
  DollarSign,
  Headphones,
  Scale,
  Layers,
  ArrowUpRight,
  Inbox,
  PenTool,
  Check,
  X,
} from "lucide-react";
import {
  MOCK_INGESTION_QUEUE,
  MOCK_SUBSIDIARIES,
  IngestionQueueItem,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { contractUrl } from "@/lib/clean-urls";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";

type IngestionActiveTab = "queue" | "upload" | "requisition";

// Modern Select Options Definitions
const DEPARTMENT_OPTIONS: SelectOption[] = [
  { value: "ICT", label: "ICT & Infrastructure", icon: Cpu },
  { value: "HR", label: "Human Resources", icon: Users2 },
  { value: "Procurement", label: "Procurement & Supply Chain", icon: ShoppingBag },
  { value: "Finance", label: "Finance & Treasury", icon: DollarSign },
  { value: "Customer Service", label: "Customer Experience & BPO", icon: Headphones },
  { value: "Legal", label: "Legal & Governance", icon: Scale },
];

const SUBSIDIARY_OPTIONS: SelectOption[] = MOCK_SUBSIDIARIES.map((sub) => ({
  value: sub.id,
  label: sub.name,
  description: `${sub.country} • Currency: ${sub.currency}`,
  badge: sub.shortCode,
}));

const CONTRACT_TYPE_OPTIONS: SelectOption[] = [
  { value: "Master Services Agreement (MSA)", label: "Master Services Agreement (MSA)", badge: "Framework" },
  { value: "Service Level Agreement (SLA)", label: "Service Level Agreement (SLA)", badge: "Operations" },
  { value: "Software License & Cloud Terms", label: "Software License & Cloud Terms", badge: "SaaS/Tech" },
  { value: "Non-Disclosure Agreement (NDA)", label: "Non-Disclosure Agreement (NDA)", badge: "Confidential" },
  { value: "Statement of Work (SOW)", label: "Statement of Work (SOW)", badge: "Project" },
];

const CURRENCY_OPTIONS: SelectOption[] = [
  { value: "USD", label: "USD ($)" },
  { value: "KES", label: "KES (KSh)" },
  { value: "UGX", label: "UGX (USh)" },
  { value: "TZS", label: "TZS (TSh)" },
  { value: "EUR", label: "EUR (€)" },
];

const URGENCY_OPTIONS: SelectOption[] = [
  { value: "Standard (5 Business Days)", label: "Standard (5 Business Days)", description: "Standard legal review queue" },
  { value: "Expedited (48 Hours)", label: "Expedited (48 Hours)", description: "High-priority commercial review", badge: "Urgent" },
  { value: "Critical / Executive Escalation (24 Hours)", label: "Critical / Executive (24 Hours)", description: "Requires executive approval notification", badge: "Critical" },
];

const CHANNEL_FILTER_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Intake Channels" },
  { value: "direct_upload", label: "Manual OCR Upload" },
  { value: "intake_form", label: "Department Portal" },
  { value: "email_forward", label: "Exchange Mail Relay" },
  { value: "erp_webhook", label: "SAP S/4HANA Sync" },
];

const STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Statuses" },
  { value: "ready_for_review", label: "Ready for Review" },
  { value: "duplicate", label: "Duplicate Collisions" },
];

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "5", label: "5 per page" },
  { value: "10", label: "10 per page" },
  { value: "25", label: "25 per page" },
];

export default function IngestionPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<IngestionActiveTab>("queue");
  const [queue, setQueue] = React.useState<IngestionQueueItem[]>(MOCK_INGESTION_QUEUE);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedChannel, setSelectedChannel] = React.useState("ALL");
  const [selectedStatus, setSelectedStatus] = React.useState("ALL");

  // Pagination State
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  // Direct Upload Simulation State
  const [isSimulatingUpload, setIsSimulatingUpload] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const [activePreviewItem, setActivePreviewItem] = React.useState<IngestionQueueItem>(queue[0]);
  const [promotingContract, setPromotingContract] = React.useState(false);
  const ingestionFileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleRealFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsSimulatingUpload(true);
    setUploadProgress(35);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", "parse_only");

      const res = await fetch("/api/poc/documents/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      setUploadProgress(100);
      setIsSimulatingUpload(false);

      if (json?.success && json.parsed) {
        const p = json.parsed;
        const newId = `ing-${Date.now().toString().slice(-4)}`;
        const newItem: IngestionQueueItem = {
          id: newId,
          trackingNumber: p.serialNumber,
          channel: "direct_upload",
          title: p.fileName,
          senderName: "Amina Al-Mansoor",
          senderEmail: "amina.legal@mkataba.ai",
          sourceSystem: "Direct DOCX/PDF Upload",
          receivedAt: "Just now",
          fileFormat: p.fileName.toLowerCase().endsWith(".docx") ? "docx" : "pdf",
          fileSize: p.fileSizeFormatted,
          fileUrl: json.fileUrl || "/mock/contracts/uploaded.pdf",
          status: "ready_for_review",
          ocrConfidence: p.ocrConfidence,
          extractedMetadata: p.extractedMetadata,
          keyClausesDetected: p.keyClausesDetected.map((k: any) => ({
            clauseName: k.clauseName,
            snippet: k.snippet,
            confidence: k.confidence,
          })),
          duplicateRisk: {
            isDuplicate: false,
            similarityScore: 5,
          },
          rawTextPreview: p.rawText,
        };

        setQueue((prev) => [newItem, ...prev]);
        setActivePreviewItem(newItem);
        showToast(
          `Parsed "${p.fileName}" (${p.pageCount} page(s), SHA-256: ${p.sha256Hash.slice(0, 12)}...). Click "Promote to Contract" to save!`
        );
      }
    } catch {
      setIsSimulatingUpload(false);
      showToast("Failed to parse uploaded file.");
    }
  };

  const handlePromotePreviewToContract = async () => {
    setPromotingContract(true);
    try {
      const m = activePreviewItem.extractedMetadata;
      const res = await fetch("/api/poc/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: m.suggestedTitle,
          contractType: m.contractType,
          counterpartyName: m.counterpartyName,
          subsidiaryId: m.subsidiaryId,
          subsidiaryName: m.subsidiaryName,
          department: m.department,
          value: m.estimatedValue,
          currency: m.currency,
          effectiveDate: m.effectiveDate,
          expirationDate: m.expirationDate,
          autoRenew: m.autoRenew,
          governingLaw: m.governingLaw,
          status: "internal_review",
          content: activePreviewItem.rawTextPreview,
          uploadedDocument: {
            fileName: activePreviewItem.title,
            fileUrl: activePreviewItem.fileUrl,
            mimeType:
              activePreviewItem.fileFormat === "docx"
                ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                : "application/pdf",
            fileSizeFormatted: activePreviewItem.fileSize,
            pageCount: 4,
            serialNumber: activePreviewItem.trackingNumber,
          },
        }),
      });
      const json = await res.json();
      setPromotingContract(false);
      if (json?.success && json.data?.id) {
        router.push(contractUrl(json.data));
        return;
      }
    } catch {
      setPromotingContract(false);
    }
    router.push("/contracts");
  };

  // Toast feedback
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Requisition Form State
  const [requisitionForm, setRequisitionForm] = React.useState({
    title: "",
    department: "ICT",
    subsidiaryId: "sub-ke",
    counterpartyName: "",
    contractType: "Master Services Agreement (MSA)",
    estimatedValue: "150000",
    currency: "USD",
    urgency: "Standard (5 Business Days)",
    businessJustification: "",
  });
  const [lastCreatedRequisitionId, setLastCreatedRequisitionId] = React.useState<string | null>(null);

  // Reset to page 1 on search or filter change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedChannel, selectedStatus, pageSize]);

  // Trigger simulated OCR extraction on sample file drop/click
  const handleSimulateDrop = (itemIndex: number) => {
    setIsSimulatingUpload(true);
    setUploadProgress(20);

    const targetItem = queue[itemIndex] || queue[0];

    const timer1 = setTimeout(() => setUploadProgress(55), 300);
    const timer2 = setTimeout(() => setUploadProgress(88), 650);
    const timer3 = setTimeout(() => {
      setUploadProgress(100);
      setIsSimulatingUpload(false);
      setActivePreviewItem(targetItem);
      showToast(`Neural OCR complete: "${targetItem.extractedMetadata.suggestedTitle}" extracted (${targetItem.ocrConfidence}% confidence).`);
    }, 950);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  };

  // Handle self-service requisition submission
  const handleRequisitionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = `ing-${Date.now().toString().slice(-4)}`;
    const trackingNum = `REQ-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const newItem: IngestionQueueItem = {
      id: newId,
      trackingNumber: trackingNum,
      channel: "intake_form",
      title: requisitionForm.title || "New Department Contract Requisition",
      senderName: "Internal Requisition Lead",
      senderEmail: "requisitions@mkatabagroup.com",
      sourceSystem: "Department Requisition Portal",
      receivedAt: "Just now",
      fileFormat: "docx",
      fileSize: "1.2 MB",
      fileUrl: "/mock/contracts/requisition.docx",
      status: "ready_for_review",
      ocrConfidence: 100,
      extractedMetadata: {
        suggestedTitle: requisitionForm.title || "Custom Commercial Agreement",
        contractType: requisitionForm.contractType,
        counterpartyName: requisitionForm.counterpartyName || "Designated Counterparty",
        subsidiaryId: requisitionForm.subsidiaryId,
        subsidiaryName:
          MOCK_SUBSIDIARIES.find((s) => s.id === requisitionForm.subsidiaryId)?.name ||
          "Mkataba Kenya Operations Ltd",
        department: requisitionForm.department,
        estimatedValue: parseFloat(requisitionForm.estimatedValue) || 100000,
        currency: requisitionForm.currency,
        effectiveDate: "2026-06-01",
        expirationDate: "2027-05-31",
        autoRenew: false,
        governingLaw: "Laws of Kenya",
      },
      keyClausesDetected: [
        {
          clauseName: "Term & Termination",
          snippet: "12-month initial term with 30-day written notice for convenience",
          confidence: 99,
        },
        {
          clauseName: "Liability Cap",
          snippet: "Direct damages capped at 100% of aggregate fees paid",
          confidence: 96,
        },
      ],
      duplicateRisk: {
        isDuplicate: false,
        similarityScore: 4,
      },
      rawTextPreview: `CONTRACT REQUISITION FORM\nTracking ID: ${trackingNum}\nDepartment: ${requisitionForm.department}\nBusiness Justification: ${requisitionForm.businessJustification || "Standard departmental procurement request"}\nEstimated Budget: ${requisitionForm.currency} ${requisitionForm.estimatedValue}\nTarget Counterparty: ${requisitionForm.counterpartyName}`,
    };

    setQueue([newItem, ...queue]);
    setActivePreviewItem(newItem);
    setLastCreatedRequisitionId(newId);
    showToast(`Requisition ${trackingNum} enqueued for Legal Ops review!`);
  };

  // Filtered queue items
  const filteredQueue = React.useMemo(() => {
    return queue.filter((item) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !searchQuery ||
        item.title.toLowerCase().includes(q) ||
        item.extractedMetadata.suggestedTitle.toLowerCase().includes(q) ||
        item.extractedMetadata.counterpartyName.toLowerCase().includes(q) ||
        item.extractedMetadata.department.toLowerCase().includes(q) ||
        item.trackingNumber.toLowerCase().includes(q);

      const matchesChannel =
        selectedChannel === "ALL" || item.channel === selectedChannel;

      const matchesStatus =
        selectedStatus === "ALL" ||
        (selectedStatus === "duplicate" && item.duplicateRisk.isDuplicate) ||
        (selectedStatus === "ready_for_review" && !item.duplicateRisk.isDuplicate);

      return matchesSearch && matchesChannel && matchesStatus;
    });
  }, [queue, searchQuery, selectedChannel, selectedStatus]);

  // Pagination calculation
  const totalRecords = filteredQueue.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalRecords);
  const paginatedQueue = filteredQueue.slice(startIndex, endIndex);

  // Professional Source Channel Badge Component
  const renderSourceBadge = (channel: IngestionQueueItem["channel"]) => {
    switch (channel) {
      case "direct_upload":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-md bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 text-[10px] font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
            <UploadCloud className="size-3" />
            <span>Manual OCR Upload</span>
          </span>
        );
      case "intake_form":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
            <ClipboardCheck className="size-3" />
            <span>Department Portal</span>
          </span>
        );
      case "email_forward":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-600 dark:text-cyan-400 whitespace-nowrap">
            <Mail className="size-3" />
            <span>Exchange Mail Relay</span>
          </span>
        );
      case "erp_webhook":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-md bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 text-[10px] font-bold text-purple-600 dark:text-purple-400 whitespace-nowrap">
            <Network className="size-3" />
            <span>SAP S/4HANA Sync</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
            {channel}
          </span>
        );
    }
  };

  // Dynamic Delegation of Authority (DoA) Matrix calculation
  const numericVal = parseFloat(requisitionForm.estimatedValue) || 0;
  const currentTier =
    numericVal <= 50000 ? 1 : numericVal <= 250000 ? 2 : 3;

  return (
    <div className="w-full space-y-5 pb-16 animate-in fade-in duration-200">
      {/* Globally Mounted Hidden File Input */}
      <input
        ref={ingestionFileInputRef}
        type="file"
        accept=".pdf,.docx,.doc,.txt"
        onChange={handleRealFileUpload}
        className="hidden"
      />

      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 rounded-xl bg-card text-foreground px-3.5 py-2.5 shadow-lg flex items-center gap-2.5 text-[12px] font-medium border border-emerald-500/30 animate-in slide-in-from-top-2 duration-200">
          <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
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
          PAGE HEADER WITH DUAL PATHWAY RELATIONSHIP
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/15 border border-secondary/30 px-2.5 py-0.5 text-xs font-bold text-secondary">
              <UploadCloud className="size-3.5" /> Stage 1: Intake & Triage
            </span>
            <h1 className="text-2xl font-black tracking-tight text-foreground">
              Contract Intake & Ingestion Engine
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-1 font-medium">
            Central repository for receiving, scanning, extracting, and triaging inbound third-party paper, department requisitions, and email relays.
          </p>
        </div>

        {/* Relationship Action to Create New Contract */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Link
            href="/contracts/new"
            className="flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs font-bold text-primary hover:bg-primary/20 transition-all active:scale-[0.98] shadow-2xs"
          >
            <PenTool className="size-3.5" />
            <span>Draft from Scratch (Template)</span>
            <ArrowRight className="size-3" />
          </Link>
        </div>
      </div>

      {/* =========================================================================
          EXECUTIVE KPI SUMMARY METRIC CARDS
         ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Pending Intake Queue</span>
            <Inbox className="size-3.5 text-primary" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            {queue.length} Records
          </div>
          <div className="text-[11px] text-muted-foreground">Awaiting legal triage & validation</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Neural OCR Accuracy</span>
            <Sparkles className="size-3.5 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
            99.2% Accuracy
          </div>
          <div className="text-[11px] text-muted-foreground">High-confidence metadata parsing</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Duplicate Collisions</span>
            <AlertTriangle className="size-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
            {queue.filter((q) => q.duplicateRisk.isDuplicate).length} Flagged
          </div>
          <div className="text-[11px] text-muted-foreground">Potential duplicate agreement alerts</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Avg Triage Velocity</span>
            <ScanLine className="size-3.5 text-sky-500" />
          </div>
          <div className="text-xl font-black text-foreground tabular-nums">
            4.2 Hours
          </div>
          <div className="text-[11px] text-muted-foreground">Intake to active contract promotion</div>
        </div>
      </div>

      {/* =========================================================================
          PRIMARY WORKBENCH TABS (UNCLUTTERED, COMPACT & INTUITIVE)
         ========================================================================= */}
      <div className="flex items-center gap-2 border-b border-border pb-1">
        <button
          type="button"
          onClick={() => setActiveTab("queue")}
          className={cn(
            "flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all",
            activeTab === "queue"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
          )}
        >
          <Inbox className="size-3.5" />
          <span>Intake Pipeline & Triage Queue</span>
          <span
            className={cn(
              "rounded-full px-2 py-0.2 text-[10px] font-mono",
              activeTab === "queue"
                ? "bg-primary-foreground/20 text-primary-foreground"
                : "bg-muted text-muted-foreground"
            )}
          >
            {filteredQueue.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("upload")}
          className={cn(
            "flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all",
            activeTab === "upload"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
          )}
        >
          <UploadCloud className="size-3.5" />
          <span>AI Neural OCR Upload Workbench</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("requisition")}
          className={cn(
            "flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all",
            activeTab === "requisition"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
          )}
        >
          <ClipboardCheck className="size-3.5" />
          <span>Department Requisition Portal</span>
        </button>
      </div>

      {/* =========================================================================
          TAB 1: MASTER INTAKE & TRIAGE QUEUE (PRIMARY WORKING SURFACE)
         ========================================================================= */}
      {activeTab === "queue" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Filter & Search Toolbar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 shadow-2xs">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 size-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by title, counterparty, tracking #, or department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-input bg-background pl-9 pr-4 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary font-medium shadow-2xs"
              />
            </div>

            <div className="flex items-center flex-wrap gap-2 text-xs font-semibold">
              <div className="w-48">
                <ModernSelect
                  value={selectedChannel}
                  onChange={setSelectedChannel}
                  options={CHANNEL_FILTER_OPTIONS}
                  placeholder="Intake Channel"
                />
              </div>

              <div className="w-44">
                <ModernSelect
                  value={selectedStatus}
                  onChange={setSelectedStatus}
                  options={STATUS_FILTER_OPTIONS}
                  placeholder="Status"
                />
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("upload")}
                className="rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-2xs flex items-center gap-1.5"
              >
                <UploadCloud className="size-3.5" />
                <span>+ Upload Paper</span>
              </button>
            </div>
          </div>

          {/* Master Ingestion Queue Table */}
          <div className="rounded-2xl border border-border bg-card shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-3">Tracking #</th>
                    <th className="px-4 py-3">Source Channel</th>
                    <th className="px-4 py-3">Contract Title & Counterparty</th>
                    <th className="px-4 py-3">Subsidiary & Dept</th>
                    <th className="px-4 py-3">Estimated Value</th>
                    <th className="px-4 py-3">OCR Confidence</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-medium">
                  {paginatedQueue.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => router.push(`/ingestion/${item.id}`)}
                      className={cn(
                        "hover:bg-muted/40 transition-colors cursor-pointer group",
                        item.duplicateRisk.isDuplicate && "bg-amber-500/5 hover:bg-amber-500/10"
                      )}
                    >
                      <td className="px-4 py-3.5 font-mono text-[11px] font-bold text-muted-foreground group-hover:text-primary transition-colors whitespace-nowrap">
                        {item.trackingNumber}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {renderSourceBadge(item.channel)}
                      </td>

                      <td className="px-4 py-3.5 min-w-[220px]">
                        <div className="font-bold text-foreground leading-snug truncate max-w-xs group-hover:text-primary transition-colors flex items-center gap-1.5">
                          <span>{item.extractedMetadata.suggestedTitle}</span>
                          <ArrowUpRight className="size-3 opacity-0 group-hover:opacity-100 transition-opacity text-primary shrink-0" />
                        </div>
                        <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Building2 className="size-3 text-primary shrink-0" />
                          <span>{item.extractedMetadata.counterpartyName}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-muted-foreground">
                        <div className="font-semibold text-foreground">
                          {item.extractedMetadata.subsidiaryName
                            .replace("Mkataba ", "")
                            .replace(" Ltd", "")}
                        </div>
                        <div className="text-[11px] text-muted-foreground font-medium">
                          {item.extractedMetadata.department}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-mono font-bold text-foreground whitespace-nowrap">
                        {item.extractedMetadata.currency}{" "}
                        {item.extractedMetadata.estimatedValue.toLocaleString()}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-14 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-emerald-500"
                              style={{ width: `${item.ocrConfidence}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] font-bold text-muted-foreground">
                            {item.ocrConfidence}%
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {item.duplicateRisk.isDuplicate ? (
                          <span className="rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold inline-flex items-center gap-1">
                            <AlertTriangle className="size-3" /> Duplicate Collision
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold inline-flex items-center gap-1">
                            <CheckCircle2 className="size-3" /> Ready for Review
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <Link
                            href={`/ingestion/${item.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground hover:bg-muted transition-colors shadow-2xs"
                          >
                            <span>Inspect Dossier</span>
                            <Eye className="size-3 text-muted-foreground" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {paginatedQueue.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-muted-foreground">
                        <Inbox className="size-8 mx-auto mb-2 text-muted-foreground/60" />
                        <div className="font-bold text-foreground">No intake records found</div>
                        <div className="text-xs">Try adjusting your search criteria or filter tags.</div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-border bg-muted/20 text-xs rounded-b-2xl">
              <div className="flex items-center gap-3 text-muted-foreground font-medium">
                <span>
                  Showing <strong className="text-foreground">{totalRecords > 0 ? startIndex + 1 : 0}</strong> to{" "}
                  <strong className="text-foreground">{endIndex}</strong> of{" "}
                  <strong className="text-foreground">{totalRecords}</strong> intake records
                </span>

                <div className="flex items-center gap-1.5 pl-2 border-l border-border">
                  <span className="shrink-0">Per page:</span>
                  <div className="w-28">
                    <ModernSelect
                      value={String(pageSize)}
                      onChange={(val) => setPageSize(Number(val))}
                      options={PAGE_SIZE_OPTIONS}
                      size="compact"
                    />
                  </div>
                </div>
              </div>

              {/* Page Buttons */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1 rounded-lg border border-border bg-card text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  title="Previous Page"
                >
                  <ChevronLeft className="size-3.5" />
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={cn(
                      "min-w-6 h-6 px-1.5 rounded-lg text-xs font-bold transition-colors",
                      currentPage === pageNum
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "border border-border bg-card text-foreground hover:bg-muted"
                    )}
                  >
                    {pageNum}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1 rounded-lg border border-border bg-card text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  title="Next Page"
                >
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: AI NEURAL OCR DOCUMENT INGEST WORKBENCH
         ========================================================================= */}
      {activeTab === "upload" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 w-full animate-in fade-in duration-150">
          {/* Left Column: Drag & Drop Zone + Sample Contracts */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border-2 border-dashed border-border bg-card p-6 text-center space-y-3 relative hover:border-primary/50 transition-colors shadow-2xs">
              <div
                onClick={() => ingestionFileInputRef.current?.click()}
                className="cursor-pointer space-y-2"
              >
                <div className="flex size-14 mx-auto items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <UploadCloud className="size-7" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    Upload Real DOCX or PDF Contract to Parse
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Click to select any .PDF or .DOCX file from your computer (up to 50MB).
                  </p>
                </div>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary/90"
                >
                  <UploadCloud className="size-3.5" />
                  <span>Browse &amp; Parse .DOCX / .PDF</span>
                </button>
              </div>

              {/* Upload Simulation Progress */}
              {isSimulatingUpload && (
                <div className="space-y-1.5 text-left py-2">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span className="text-foreground flex items-center gap-1.5">
                      <ScanLine className="size-3 animate-spin text-primary" />
                      Neural OCR Extraction running...
                    </span>
                    <span className="text-primary">{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Instant Test Sample Documents */}
              <div className="pt-3 border-t border-border space-y-2">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block text-left tracking-wider">
                  Or load sample contracts for instant extraction:
                </span>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => handleSimulateDrop(0)}
                    className="w-full flex items-center justify-between p-3 rounded-xl border border-border bg-background hover:bg-muted/50 text-left text-xs transition-colors"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-bold text-foreground truncate">
                        Microsoft Azure Cloud Addendum 4
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        ICT • USD 1,250,000 • 99.4% OCR Confidence
                      </div>
                    </div>
                    <FileUp className="size-4 text-primary shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSimulateDrop(4)}
                    className="w-full flex items-center justify-between p-3 rounded-xl border border-border bg-background hover:bg-muted/50 text-left text-xs transition-colors"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-bold text-foreground truncate">
                        Standard Chartered Revolving Credit Facility
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Finance • USD 15,000,000 • 99.8% OCR Confidence
                      </div>
                    </div>
                    <FileUp className="size-4 text-primary shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSimulateDrop(3)}
                    className="w-full flex items-center justify-between p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10 text-left text-xs transition-colors"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-bold text-amber-700 dark:text-amber-400 truncate">
                        G4S Armed Security & Cash-in-Transit Renewal
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Procurement • KES 24,000,000 • Duplicate Collision Alert
                      </div>
                    </div>
                    <FileUp className="size-4 text-amber-500 shrink-0" />
                  </button>
                </div>
              </div>
            </div>

            {/* Cryptographic Security Assurance */}
            <div className="rounded-2xl border border-border bg-card p-4 text-xs space-y-2 shadow-2xs">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="flex items-center gap-1.5 text-foreground font-bold">
                  <ShieldCheck className="size-4 text-emerald-500" />
                  <span>Tamper-Evident SHA-256 Storage</span>
                </span>
                <span className="rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.2 text-[10px] font-mono font-bold">
                  Active
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed font-medium">
                Every uploaded document is cryptographically fingerprinted upon entry. Extracted metadata can be verified against the visual document in the inspection dossier.
              </p>
            </div>
          </div>

          {/* Right Column: AI Extraction Intelligence Card */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-border bg-card p-6 space-y-5 shadow-2xs">
              <div className="flex items-center justify-between border-b border-border pb-3.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="rounded-md bg-primary/10 text-primary px-2.5 py-0.5 text-xs font-mono font-bold">
                    {activePreviewItem.trackingNumber}
                  </span>
                  <span className="text-sm font-bold text-foreground truncate">
                    Extraction Intelligence Card
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">OCR Quality:</span>
                  <span className="rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono px-2.5 py-0.5 text-xs font-bold">
                    {activePreviewItem.ocrConfidence}%
                  </span>
                </div>
              </div>

              {/* Title & Counterparty Summary */}
              <div className="space-y-1">
                <h2 className="text-base font-bold text-foreground">
                  {activePreviewItem.extractedMetadata.suggestedTitle}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-medium">
                  <span className="flex items-center gap-1">
                    <Building2 className="size-3.5 text-primary shrink-0" />
                    <span className="font-bold text-foreground">
                      {activePreviewItem.extractedMetadata.counterpartyName}
                    </span>
                  </span>
                  <span>•</span>
                  <span>{activePreviewItem.extractedMetadata.subsidiaryName}</span>
                  <span>•</span>
                  <span>Dept: <strong className="text-foreground">{activePreviewItem.extractedMetadata.department}</strong></span>
                </div>
              </div>

              {/* Commercial Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                <div className="rounded-xl bg-muted/40 p-3 border border-border">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                    Estimated Value
                  </span>
                  <span className="font-mono font-black text-foreground text-sm">
                    {activePreviewItem.extractedMetadata.currency}{" "}
                    {activePreviewItem.extractedMetadata.estimatedValue.toLocaleString()}
                  </span>
                </div>

                <div className="rounded-xl bg-muted/40 p-3 border border-border">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                    Contract Type
                  </span>
                  <span className="font-bold text-foreground text-xs truncate block">
                    {activePreviewItem.extractedMetadata.contractType}
                  </span>
                </div>

                <div className="rounded-xl bg-muted/40 p-3 border border-border">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                    Effective Date
                  </span>
                  <span className="font-mono text-foreground text-xs font-bold block">
                    {activePreviewItem.extractedMetadata.effectiveDate}
                  </span>
                </div>

                <div className="rounded-xl bg-muted/40 p-3 border border-border">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                    Expiration Date
                  </span>
                  <span className="font-mono text-foreground text-xs font-bold block">
                    {activePreviewItem.extractedMetadata.expirationDate}
                  </span>
                </div>
              </div>

              {/* Detected Key Clauses */}
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                  Detected Clauses & Risk Markers ({activePreviewItem.keyClausesDetected.length})
                </span>
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {activePreviewItem.keyClausesDetected.map((clause, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-border bg-background p-2.5 text-xs flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-foreground text-xs">
                          {clause.clauseName}
                        </div>
                        <div className="text-[11px] text-muted-foreground italic truncate">
                          &quot;{clause.snippet}&quot;
                        </div>
                      </div>
                      <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-mono text-muted-foreground shrink-0 font-bold">
                        {clause.confidence}% match
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Collision Alert if Present */}
              {activePreviewItem.duplicateRisk.isDuplicate && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="size-4 text-amber-500 shrink-0" />
                    <div>
                      <span className="font-bold text-amber-700 dark:text-amber-400">
                        Potential Duplicate Contract Collision ({activePreviewItem.duplicateRisk.similarityScore}% match)
                      </span>
                      <p className="text-[11px] text-muted-foreground">
                        Matches existing contract #{activePreviewItem.duplicateRisk.existingContractId}. Requires legal de-duplication review.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons: Navigate to Review Dossier or Directly Promote to Contract */}
              <div className="pt-3 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-[11px] text-muted-foreground font-medium">
                  File: <code className="font-mono text-foreground font-bold">{activePreviewItem.title}</code> ({activePreviewItem.fileSize})
                </span>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Link
                    href={`/ingestion/${activePreviewItem.id}`}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-foreground hover:bg-muted transition-colors shadow-2xs"
                  >
                    <Eye className="size-3.5" />
                    <span>Inspect Dual-Pane Dossier</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handlePromotePreviewToContract}
                    disabled={promotingContract}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm disabled:opacity-50"
                  >
                    <span>
                      {promotingContract
                        ? "Creating Contract..."
                        : "Promote & Save Contract"}
                    </span>
                    <ArrowRight className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: DEPARTMENT SELF-SERVICE REQUISITION PORTAL
         ========================================================================= */}
      {activeTab === "requisition" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 w-full animate-in fade-in duration-150">
          {/* Left Column (8 cols): Requisition Form */}
          <div className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-5 shadow-2xs">
            <div className="border-b border-border pb-3">
              <h2 className="text-base font-bold text-foreground">
                Department Contract Requisition Form
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                Submit an internal commercial request for technology licenses, consulting services, equipment leases, or HR contracts.
              </p>
            </div>

            {/* Success Banner if Requisition Created */}
            {lastCreatedRequisitionId && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="size-5 text-emerald-500 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      Requisition Successfully Created and Enqueued!
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Tracking reference: <strong className="font-mono text-foreground">{lastCreatedRequisitionId}</strong>. You can inspect it immediately in the intake queue.
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("queue")}
                  className="rounded-lg bg-emerald-600 text-white px-3 py-1.5 text-xs font-bold hover:bg-emerald-700 transition-colors shrink-0"
                >
                  View in Pipeline Queue
                </button>
              </div>
            )}

            <form onSubmit={handleRequisitionSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-foreground block">
                  Contract / Project Title <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Enterprise Cloud Hosting & AI Compute Lease"
                  value={requisitionForm.title}
                  onChange={(e) =>
                    setRequisitionForm({ ...requisitionForm, title: e.target.value })
                  }
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-foreground font-medium outline-none focus:border-primary shadow-2xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-foreground block">
                    Operating Subsidiary Legal Entity
                  </label>
                  <ModernSelect
                    value={requisitionForm.subsidiaryId}
                    onChange={(val) =>
                      setRequisitionForm({ ...requisitionForm, subsidiaryId: val })
                    }
                    options={SUBSIDIARY_OPTIONS}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-foreground block">
                    Initiating Corporate Department
                  </label>
                  <ModernSelect
                    value={requisitionForm.department}
                    onChange={(val) =>
                      setRequisitionForm({ ...requisitionForm, department: val })
                    }
                    options={DEPARTMENT_OPTIONS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-foreground block">
                    Target Vendor / Counterparty Legal Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Oracle Systems Africa Ltd"
                    value={requisitionForm.counterpartyName}
                    onChange={(e) =>
                      setRequisitionForm({
                        ...requisitionForm,
                        counterpartyName: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-foreground font-medium outline-none focus:border-primary shadow-2xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-foreground block">
                    Contract Classification
                  </label>
                  <ModernSelect
                    value={requisitionForm.contractType}
                    onChange={(val) =>
                      setRequisitionForm({ ...requisitionForm, contractType: val })
                    }
                    options={CONTRACT_TYPE_OPTIONS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-bold text-foreground block">
                    Estimated Commercial Consideration / Budget
                  </label>
                  <div className="flex gap-2">
                    <div className="w-28 shrink-0">
                      <ModernSelect
                        value={requisitionForm.currency}
                        onChange={(val) =>
                          setRequisitionForm({ ...requisitionForm, currency: val })
                        }
                        options={CURRENCY_OPTIONS}
                      />
                    </div>
                    <input
                      type="number"
                      value={requisitionForm.estimatedValue}
                      onChange={(e) =>
                        setRequisitionForm({
                          ...requisitionForm,
                          estimatedValue: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-foreground font-mono font-bold outline-none focus:border-primary shadow-2xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-foreground block">
                    Urgency Classification
                  </label>
                  <ModernSelect
                    value={requisitionForm.urgency}
                    onChange={(val) =>
                      setRequisitionForm({ ...requisitionForm, urgency: val })
                    }
                    options={URGENCY_OPTIONS}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground block">
                  Business Justification & Operational Requirements
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe business objectives, budget code, or specific legal stipulations needed..."
                  value={requisitionForm.businessJustification}
                  onChange={(e) =>
                    setRequisitionForm({
                      ...requisitionForm,
                      businessJustification: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-input bg-background p-3 text-xs text-foreground focus:outline-none focus:border-primary resize-none font-medium shadow-2xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3 border-t border-border">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm active:scale-[0.98]"
                >
                  <Plus className="size-3.5" />
                  <span>Submit Requisition to Legal Intake Desk</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Column (4 cols): Live Delegation of Authority Matrix & Checklist */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-2xs">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <Info className="size-4 text-primary" />
                <h3 className="text-xs font-bold text-foreground">
                  Delegation of Authority (DoA) Advisory
                </h3>
              </div>

              <div className="space-y-2.5 text-xs">
                <div
                  className={cn(
                    "rounded-xl p-3 space-y-1 transition-all border",
                    currentTier === 1
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "border-border bg-muted/40 opacity-70"
                  )}
                >
                  <div className="flex items-center justify-between font-bold text-foreground text-xs">
                    <span>Tier 1: Up to $50,000</span>
                    {currentTier === 1 && (
                      <span className="text-[10px] bg-primary text-primary-foreground font-bold px-1.5 py-0.2 rounded">
                        Active Tier
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Requires Head of Department and Senior Legal Counsel approval.
                  </p>
                </div>

                <div
                  className={cn(
                    "rounded-xl p-3 space-y-1 transition-all border",
                    currentTier === 2
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "border-border bg-muted/40 opacity-70"
                  )}
                >
                  <div className="flex items-center justify-between font-bold text-foreground text-xs">
                    <span>Tier 2: $50,000 - $250,000</span>
                    {currentTier === 2 && (
                      <span className="text-[10px] bg-primary text-primary-foreground font-bold px-1.5 py-0.2 rounded">
                        Active Tier
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Requires Operating Subsidiary Managing Director and Finance VP.
                  </p>
                </div>

                <div
                  className={cn(
                    "rounded-xl p-3 space-y-1 transition-all border",
                    currentTier === 3
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "border-border bg-muted/40 opacity-70"
                  )}
                >
                  <div className="flex items-center justify-between font-bold text-foreground text-xs">
                    <span>Tier 3: Over $250,000</span>
                    {currentTier === 3 && (
                      <span className="text-[10px] bg-primary text-primary-foreground font-bold px-1.5 py-0.2 rounded">
                        Active Tier
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Requires Group CFO, Group General Counsel & Board Risk Committee sign-off.
                  </p>
                </div>
              </div>
            </div>

            {/* Required Documentation Checklist */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3 shadow-2xs">
              <div className="flex items-center gap-2 border-b border-border pb-2.5">
                <CheckSquare className="size-4 text-emerald-500" />
                <h3 className="text-xs font-bold text-foreground">
                  Statutory Pre-Requisites Checklist
                </h3>
              </div>
              <ul className="space-y-2 text-xs text-muted-foreground font-medium">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Valid Vendor Tax PIN & Certificate of Incorporation</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Technical Scope of Work (SOW) or Delivery Milestones</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Approved Annual Operating Budget Code (AOP)</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
