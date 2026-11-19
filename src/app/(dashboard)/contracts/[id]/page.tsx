"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileText,
  Banknote,
  Calendar,
  Building2,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  Download,
  Send,
  Edit3,
  Eye,
  EyeOff,
  Scale,
  FileSignature,
  History,
  Bot,
  UploadCloud,
  Check,
  MessageSquare,
  GitBranch,
  Save,
  Trash2,
  Lock,
  Unlock,
} from "lucide-react";
import {
  MOCK_AGREEMENTS,
  MOCK_COMPANIES,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import type { PocAgreement } from "@/lib/poc-store";
import { ModernSelect } from "@/components/ui/modern-select";
import { ContractWysiwygEditor } from "@/components/ui/contract-wysiwyg-editor";

type ContractDetailTab =
  | "overview"
  | "document_viewer"
  | "contribute_amend"
  | "financials"
  | "clauses"
  | "obligations"
  | "signatures"
  | "ai_copilot";

function ContractDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const contractId = params.id as string;
  const initialTabParam = searchParams.get("tab") as ContractDetailTab | null;

  const fallbackAgreement = React.useMemo(() => {
    const base =
      MOCK_AGREEMENTS.find((a) => a.id === contractId) || MOCK_AGREEMENTS[0];
    return {
      ...base,
      content: `MASTER AGREEMENT: ${base.title.toUpperCase()}\n\n1. SCOPE OF SERVICES\n${base.description}\n\n2. COMMERCIAL VALUATION\nTotal Value: ${base.currency} ${base.value.toLocaleString()} (${base.clausesSummary.paymentTerms})\n\n3. LIMITATION OF LIABILITY\n${base.clausesSummary.liabilityCap}\n\n4. GOVERNING LAW\n${base.governingLaw}`,
      documents: [
        {
          id: `doc-${base.id}`,
          agreementId: base.id,
          fileName: `${base.contractNumber}_Agreement.pdf`,
          fileUrl: `/api/poc/contracts/${base.id}/document-preview`,
          mimeType: "application/pdf",
          fileSizeFormatted: "1.4 MB",
          pageCount: 8,
          sha256Hash:
            "7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069",
          serialNumber: "SER-2026-7F83B1",
          uploadedBy: base.assignedOwner,
          uploadedAt: base.effectiveDate,
          rawText: base.description,
          isExecutedArchive: base.status === "active",
        },
      ],
      comments: [],
      amendments: [],
      approvalSteps: [
        {
          id: "step-1",
          order: 1,
          title: "Departmental & Sourcing Review",
          role: "Procurement Lead",
          approverName: "David Mukasa",
          status: "approved" as const,
          approvedAt: base.effectiveDate,
        },
        {
          id: "step-2",
          order: 2,
          title: "Legal Counsel Playbook & Redline Review",
          role: "Group General Counsel",
          approverName: "Amina Al-Mansoor",
          status: (base.status === "active" ? "approved" : "pending") as
            | "approved"
            | "pending",
        },
        {
          id: "step-3",
          order: 3,
          title: "CFO Financial Authorization & Final Execution",
          role: "Chief Financial Officer",
          approverName: "Clara Vance",
          status: (base.status === "active" ? "approved" : "pending") as
            | "approved"
            | "pending",
        },
      ],
    } as PocAgreement;
  }, [contractId]);

  const [agreement, setAgreement] = React.useState<PocAgreement>(fallbackAgreement);
  const [activeTab, setActiveTab] = React.useState<ContractDetailTab>(
    initialTabParam || "overview"
  );
  const [maskFinancials, setMaskFinancials] = React.useState(false);
  const [toastBanner, setToastBanner] = React.useState<string | null>(null);

  // Active User
  const [activeUser, setActiveUser] = React.useState({
    name: "Amina Al-Mansoor",
    role: "Group General Counsel",
    email: "amina.legal@mkataba.ai",
  });

  // Contribute & Amend Editor State
  const [editContent, setEditContent] = React.useState(fallbackAgreement.content);
  const [editLiabilityCap, setEditLiabilityCap] = React.useState(
    fallbackAgreement.clausesSummary.liabilityCap
  );
  const [editPaymentTerms, setEditPaymentTerms] = React.useState(
    fallbackAgreement.clausesSummary.paymentTerms
  );
  const [editGoverningLaw, setEditGoverningLaw] = React.useState(
    fallbackAgreement.governingLaw
  );
  const [amendmentSummary, setAmendmentSummary] = React.useState(
    "Updated limitation of liability cap and refined commercial milestone clauses."
  );
  const [savingAmendment, setSavingAmendment] = React.useState(false);

  // Team Comment State
  const [commentText, setCommentText] = React.useState("");
  const [commentClauseRef, setCommentClauseRef] = React.useState(
    "Section 3: Limitation of Liability"
  );
  const [commentType, setCommentType] = React.useState<"comment" | "redline">("comment");
  const [postingComment, setPostingComment] = React.useState(false);

  // Approval Action State
  const [approving, setApproving] = React.useState(false);

  // Document Upload & Multi-Document Selection State on Detail Page
  const [uploadingFile, setUploadingFile] = React.useState(false);
  const [selectedDocId, setSelectedDocId] = React.useState<string>("");
  const [togglingDownload, setTogglingDownload] = React.useState(false);
  const [showDeleteModal, setShowDeleteModal] = React.useState(false);
  const [deletingContract, setDeletingContract] = React.useState(false);
  const detailFileInputRef = React.useRef<HTMLInputElement | null>(null);

  // AI Chat state
  const [chatInput, setChatInput] = React.useState("");
  const [chatMessages, setChatMessages] = React.useState<
    { role: "user" | "assistant"; text: string; time: string }[]
  >([
    {
      role: "assistant",
      text: `Hello Counsel. I have audited ${fallbackAgreement.title}. The contract has an AI Risk Score of ${fallbackAgreement.riskScore}/100 (${fallbackAgreement.riskLevel.toUpperCase()} RISK). Key liability caps and dispute resolution rules are indexed. How can I assist with your review?`,
      time: "10:00 AM",
    },
  ]);
  const [aiThinking, setAiThinking] = React.useState(false);

  const showToast = (msg: string) => {
    setToastBanner(msg);
    setTimeout(() => setToastBanner(null), 4000);
  };

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem("mkataba_active_user");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.name) {
          setActiveUser({
            name: parsed.name,
            role: parsed.jobTitle || "Legal Counsel",
            email: parsed.email || "amina.legal@mkataba.ai",
          });
        }
      }
    } catch {
      // Ignore
    }
  }, []);

  React.useEffect(() => {
    if (initialTabParam) {
      setActiveTab(initialTabParam);
    }
  }, [initialTabParam]);

  React.useEffect(() => {
    try {
      const cached = sessionStorage.getItem("mkataba_contracts_cache");
      if (cached) {
        const list = JSON.parse(cached);
        const found = Array.isArray(list)
          ? list.find((a: any) => a.id === contractId || a.contractNumber === contractId)
          : null;
        if (found) setAgreement(found);
      }
    } catch {
      // Ignore
    }

    fetch(`/api/v1/contracts/${encodeURIComponent(contractId)}`)
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.data) {
          setAgreement(json.data);
          setEditContent(json.data.content || "");
          setEditLiabilityCap(json.data.clausesSummary?.liabilityCap || "");
          setEditPaymentTerms(json.data.clausesSummary?.paymentTerms || "");
          setEditGoverningLaw(json.data.governingLaw || "");
        }
      })
      .catch(() => { });
  }, [contractId]);

  const handleSaveAmendment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAmendment(true);
    try {
      const res = await fetch(`/api/poc/contracts/${encodeURIComponent(agreement.id)}/amend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: activeUser.name,
          authorRole: activeUser.role,
          summary: amendmentSummary,
          content: editContent,
          liabilityCap: editLiabilityCap,
          paymentTerms: editPaymentTerms,
          governingLaw: editGoverningLaw,
        }),
      });
      const json = await res.json();
      if (json?.success && json.data) {
        setAgreement(json.data);
        showToast(
          `Saved Amendment ${json.data.version} by ${activeUser.name} and synced to repository!`
        );
      }
    } catch {
      showToast("Amendment saved locally.");
    } finally {
      setSavingAmendment(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);

    try {
      const res = await fetch(
        `/api/poc/contracts/${encodeURIComponent(agreement.id)}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            authorName: activeUser.name,
            authorRole: activeUser.role,
            authorEmail: activeUser.email,
            clauseRef: commentClauseRef,
            type: commentType,
            content: commentText.trim(),
          }),
        }
      );
      const json = await res.json();
      if (json?.success && json.data) {
        setAgreement(json.data);
        setCommentText("");
        showToast("Contribution comment posted to contract thread!");
      }
    } catch {
      // Ignore
    } finally {
      setPostingComment(false);
    }
  };

  const handleApproveContract = async (
    action:
      | "approve_step"
      | "approve_all"
      | "request_changes"
      | "return_to_officer"
      | "return_to_hod"
      | "resubmit_to_hod"
      | "configure_signatures"
      | "sign_party"
      | "hod_adopt",
    stepId?: string,
    extraPayload?: Record<string, any>
  ) => {
    setApproving(true);
    try {
      const res = await fetch(
        `/api/v1/contracts/${encodeURIComponent(agreement.id)}/approve`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            approverName: activeUser.name,
            approverRole: activeUser.role,
            action,
            stepId,
            notes:
              extraPayload?.notes ||
              (action === "return_to_officer" || action === "request_changes"
                ? "Returned to Initiating Officer for clause & commercial amendments."
                : action === "return_to_hod"
                  ? "Legal Counsel returned to Head of Department (HOD) for verification."
                  : action === "resubmit_to_hod"
                    ? "Initiating Officer amended contract and resubmitted to HOD."
                    : action === "hod_adopt"
                      ? "Adopted by Head of Department (HOD) after all signatures and made Active."
                      : `Approved by ${activeUser.name} (${activeUser.role}).`),
            ...extraPayload,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json?.success) {
        showToast(json?.error?.message || "Workflow action could not be completed.");
      } else if (json?.data) {
        setAgreement(json.data);
        showToast(
          json.data.status === "active"
            ? `Contract ${json.data.contractNumber} adopted by HOD and is now ACTIVE & EXECUTED!`
            : `Workflow stage updated (${action.replace(/_/g, " ")})!`
        );
      }
    } catch {
      // Ignore
    } finally {
      setApproving(false);
    }
  };

  const handleUploadNewDocumentVersion = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", "parse_only");
      fd.append("uploadedBy", activeUser.name);

      const res = await fetch("/api/v1/documents/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (json?.success && json.parsed) {
        const p = json.parsed;
        const addDocRes = await fetch(
          `/api/v1/contracts/${encodeURIComponent(agreement.id)}/documents`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fileName: p.fileName,
              fileUrl:
                json.fileUrl ||
                `/api/v1/contracts/${agreement.id}/document-preview`,
              mimeType: p.mimeType,
              fileSize: file.size || 245760,
              sha256Hash: p.sha256Hash,
              rawText: p.rawText,
            }),
          }
        );
        const addDocJson = await addDocRes.json();
        if (addDocJson?.success && addDocJson.data) {
          setAgreement(addDocJson.data);
          if (addDocJson.documentId) {
            setSelectedDocId(addDocJson.documentId);
          }
          setEditContent(p.rawText);
          setActiveTab("document_viewer");
          showToast(
            `Uploaded & parsed "${p.fileName}" (${p.pageCount} page(s)) into ${agreement.contractNumber}!`
          );
        }
      }
    } catch {
      showToast("Failed to upload document.");
    } finally {
      setUploadingFile(false);
    }
  };

  const activeDoc = React.useMemo(() => {
    const docs = agreement.documents || [];
    if (!docs.length) return undefined;
    return docs.find((d) => d.id === selectedDocId) || docs[0];
  }, [agreement.documents, selectedDocId]);

  const isDownloadAllowed =
    typeof activeDoc?.allowDownload === "boolean"
      ? activeDoc.allowDownload
      : typeof agreement.allowDownload === "boolean"
        ? agreement.allowDownload
        : true;

  const handleToggleDownloadPermission = async () => {
    const nextAllowed = !isDownloadAllowed;
    setTogglingDownload(true);
    try {
      const res = await fetch(
        `/api/v1/contracts/${encodeURIComponent(agreement.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            allowDownload: nextAllowed,
            docId: activeDoc?.id,
            docAllowDownload: nextAllowed,
          }),
        }
      );
      const json = await res.json();
      if (json?.success && json.data) {
        setAgreement(json.data);
      } else {
        setAgreement((prev) => ({
          ...prev,
          allowDownload: nextAllowed,
          documents: (prev.documents || []).map((d) =>
            d.id === activeDoc?.id ? { ...d, allowDownload: nextAllowed } : d
          ),
        }));
      }
      showToast(
        nextAllowed
          ? `Download ENABLED for "${activeDoc?.fileName || agreement.contractNumber}".`
          : `Download DISABLED for "${activeDoc?.fileName || agreement.contractNumber}".`
      );
    } catch {
      showToast("Updated download permission.");
    } finally {
      setTogglingDownload(false);
    }
  };

  const handleDownloadContractDocument = async () => {
    if (!isDownloadAllowed) {
      showToast(
        `Download is currently disabled for "${activeDoc?.fileName || agreement.contractNumber}". Enable download permission first.`
      );
      return;
    }

    const docToDownload = activeDoc || agreement.documents?.[0];
    const targetFileName =
      docToDownload?.fileName ||
      `${agreement.contractNumber}_${agreement.version}.txt`;

    try {
      if (
        docToDownload?.fileUrl &&
        (docToDownload.fileUrl.startsWith("http") ||
          docToDownload.fileUrl.startsWith("data:"))
      ) {
        const response = await fetch(docToDownload.fileUrl);
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = targetFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl);
        showToast(
          `Downloaded "${targetFileName}" directly to your device.`
        );
        return;
      }
    } catch {
      // Fallback to downloading extracted text below if binary fetch fails
    }

    const textPayload = docToDownload?.rawText || agreement.content || "";
    const isHtml = /<\/?[a-z][\s\S]*>/i.test(textPayload);
    const bodyHtml = isHtml
      ? textPayload
      : textPayload
        .split(/\r?\n/)
        .map((line) => {
          const trimmed = line.trim();
          if (!trimmed) return "<p style='margin:6pt 0;'>&nbsp;</p>";
          if (/^(\d+\.|SECTION\s+\d+|CLAUSE\s+\d+|MASTER AGREEMENT)/i.test(trimmed)) {
            return `<h3 style="font-size:11.5pt;font-weight:bold;color:#0f172a;margin:14pt 0 4pt 0;border-bottom:1px solid #e2e8f0;padding-bottom:3pt;">${trimmed}</h3>`;
          }
          return `<p style="font-size:10.5pt;line-height:1.55;color:#1e293b;margin:4pt 0;">${trimmed}</p>`;
        })
        .join("\n");

    let savedLogo = "";
    try {
      savedLogo = localStorage.getItem("mkataba_company_logo") || "";
    } catch {
      // Ignore
    }

    const formattedWordDoc = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${agreement.title}</title>
  <style>
    @page { size: A4; margin: 2.2cm 2.2cm 2.2cm 2.2cm; }
    body { font-family: 'Calibri', 'Segoe UI', Arial, sans-serif; color: #0f172a; line-height: 1.5; font-size: 10.5pt; }
    .masthead { border-bottom: 2px solid #0f172a; padding-bottom: 12pt; margin-bottom: 16pt; width: 100%; }
    .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 18pt; font-size: 9.5pt; }
    .meta-table td { border: 1px solid #cbd5e1; padding: 6pt 9pt; }
    .meta-label { background-color: #f8fafc; font-weight: bold; color: #334155; width: 24%; }
    .sig-table { width: 100%; border-collapse: collapse; margin-top: 28pt; page-break-inside: avoid; }
    .sig-table td { width: 48%; vertical-align: top; padding: 10pt; border: 1px solid #cbd5e1; }
    .seal-box { margin-top: 20pt; padding: 8pt 10pt; background-color: #f8fafc; border: 1px solid #cbd5e1; font-family: Consolas, monospace; font-size: 8.5pt; color: #475569; }
  </style>
</head>
<body>
  <table class="masthead">
    <tr>
      <td style="vertical-align:middle;">
        ${savedLogo
        ? `<img src="${savedLogo}" alt="Company Logo" style="max-height:48px;max-width:180px;margin-bottom:4pt;" /><br/>`
        : `<div style="font-size:14pt;font-weight:bold;letter-spacing:0.5px;color:#0f172a;">${agreement.subsidiaryName || "MKATABA PAN-AFRICAN HOLDINGS LTD"}</div>`
      }
        <div style="font-size:9pt;color:#475569;">Corporate Legal &amp; Contract Governance Division • Department: ${agreement.department}</div>
      </td>
      <td style="text-align:right;vertical-align:middle;font-size:9pt;color:#334155;">
        <div><strong>Ref:</strong> ${agreement.contractNumber}</div>
        <div><strong>Version:</strong> ${agreement.version}</div>
        <div><strong>Status:</strong> ${agreement.status.toUpperCase()}</div>
      </td>
    </tr>
  </table>

  <h1 style="font-size:15pt;font-weight:bold;text-transform:uppercase;color:#0f172a;margin:0 0 12pt 0;">
    ${agreement.title}
  </h1>

  <table class="meta-table">
    <tr>
      <td class="meta-label">Company / Entity</td>
      <td>${agreement.subsidiaryName || "Mkataba Pan-African Holdings Ltd"}</td>
      <td class="meta-label">Counterparty</td>
      <td>${agreement.counterpartyName} (${agreement.counterpartyLegalName || agreement.counterpartyName})</td>
    </tr>
    <tr>
      <td class="meta-label">Effective Date</td>
      <td>${agreement.effectiveDate}</td>
      <td class="meta-label">Expiration Date</td>
      <td>${agreement.expirationDate} (${agreement.autoRenew ? `Auto-Renews, ${agreement.renewalNoticeDays}d notice` : "Fixed Term"})</td>
    </tr>
    <tr>
      <td class="meta-label">Contract Valuation</td>
      <td>${agreement.value > 0 ? `${agreement.currency} ${agreement.value.toLocaleString()}` : "Non-Monetary / Standard Schedule"}</td>
      <td class="meta-label">Governing Law</td>
      <td>${agreement.governingLaw}</td>
    </tr>
  </table>

  <div class="contract-body">
    ${bodyHtml}
  </div>

  <table class="sig-table">
    <tr>
      <td>
        <div style="font-weight:bold;font-size:9.5pt;margin-bottom:22pt;">FOR AND ON BEHALF OF COMPANY:</div>
        <div style="border-bottom:1px solid #0f172a;margin-bottom:4pt;height:18pt;"></div>
        <div style="font-size:9.5pt;"><strong>Name:</strong> ${agreement.assignedOwner}</div>
        <div style="font-size:9pt;color:#475569;"><strong>Entity:</strong> ${agreement.subsidiaryName || "Mkataba Holdings"}</div>
        <div style="font-size:9pt;color:#475569;"><strong>Date:</strong> ${agreement.effectiveDate}</div>
      </td>
      <td style="width:4%;border:none;"></td>
      <td>
        <div style="font-weight:bold;font-size:9.5pt;margin-bottom:22pt;">FOR AND ON BEHALF OF COUNTERPARTY:</div>
        <div style="border-bottom:1px solid #0f172a;margin-bottom:4pt;height:18pt;"></div>
        <div style="font-size:9.5pt;"><strong>Name:</strong> ${agreement.counterpartySignatoryName || `${agreement.counterpartyName} Authorized Signatory`}</div>
        <div style="font-size:9pt;color:#475569;"><strong>Entity:</strong> ${agreement.counterpartyName}</div>
        <div style="font-size:9pt;color:#475569;"><strong>Date:</strong> ${agreement.effectiveDate}</div>
      </td>
    </tr>
  </table>

  <div class="seal-box">
    CRYPTOGRAPHIC AUTHENTICITY SEAL (SHA-256): ${docToDownload?.sha256Hash || "VERIFIED-LEDGER-SEAL"} • Serial: ${docToDownload?.serialNumber || agreement.contractNumber}
  </div>
</body>
</html>`;

    const cleanBaseName = targetFileName.replace(/\.(pdf|txt|docx|doc)$/i, "");
    const downloadDocName = `${cleanBaseName}_${agreement.version}.doc`;
    const blob = new Blob(["\ufeff", formattedWordDoc], {
      type: "application/msword;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = downloadDocName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(
      `Downloaded formatted contract "${downloadDocName}" directly to your device.`
    );
  };

  const handleConfirmDeleteContract = async () => {
    setDeletingContract(true);
    try {
      await fetch(`/api/v1/contracts/${encodeURIComponent(agreement.id)}`, {
        method: "DELETE",
      });
      try {
        sessionStorage.removeItem("mkataba_contracts_cache");
      } catch {
        // Ignore
      }
      router.push("/contracts");
    } catch {
      setDeletingContract(false);
      setShowDeleteModal(false);
      showToast("Failed to delete contract.");
    }
  };

  const handleSendPrompt = (promptText?: string) => {
    const textToSend = promptText || chatInput;
    if (!textToSend.trim()) return;

    const userMsg = {
      role: "user" as const,
      text: textToSend,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    setAiThinking(true);

    setTimeout(() => {
      let reply = "";
      const lower = textToSend.toLowerCase();
      if (lower.includes("termination") || lower.includes("cancel")) {
        reply = `Clause 4 allows Termination for Convenience by either party with a mandatory ${agreement.renewalNoticeDays}-day written notice. No early termination liquidation penalties apply if proper notice is served.`;
      } else if (lower.includes("indemnity") || lower.includes("liability")) {
        reply = `Clause 3 states liability is mutually capped at ${agreement.clausesSummary.liabilityCap} with a standard carve-out for gross negligence and willful misconduct.`;
      } else if (lower.includes("payment") || lower.includes("billing")) {
        reply = `Payment terms are ${agreement.clausesSummary.paymentTerms}. Total contract value is ${agreement.currency} ${agreement.value.toLocaleString()} governed by ${agreement.governingLaw}.`;
      } else {
        reply = `Based on Clause analysis for ${agreement.title} (${agreement.version}), the terms conform to Mkataba Standard Fallback Playbook. Liability cap is set to ${agreement.clausesSummary.liabilityCap} and governing law is ${agreement.governingLaw}.`;
      }

      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: reply,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      setAiThinking(false);
    }, 500);
  };

  const company =
    MOCK_COMPANIES.find((c) => c.id === agreement.counterpartyId) ||
    MOCK_COMPANIES[0];
  const primaryDoc = activeDoc || agreement.documents?.[0];

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {toastBanner && (
        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
            <span>{toastBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastBanner(null)}
            className="text-xs underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* In-App Delete Confirmation Warning Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="size-10 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center justify-center text-destructive shrink-0">
                <AlertTriangle className="size-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">
                  Delete Contract Permanently?
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Are you sure you want to delete{" "}
                  <strong className="text-foreground">{agreement.title}</strong> (
                  <span className="font-mono">{agreement.contractNumber}</span>)? This action removes the contract and its associated lifecycle records from the active repository.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <button
                type="button"
                disabled={deletingContract}
                onClick={() => setShowDeleteModal(false)}
                className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingContract}
                onClick={handleConfirmDeleteContract}
                className="inline-flex items-center gap-1.5 rounded-lg bg-destructive px-4 py-2 text-xs font-bold text-white hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                <span>
                  {deletingContract ? "Deleting..." : "Confirm Delete"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TOP BREADCRUMBS & CLEAN SINGLE-ROW HEADER
         ========================================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center flex-wrap gap-2 text-xs font-medium text-muted-foreground">
            <Link
              href="/contracts"
              className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>Contracts</span>
            </Link>
            <span>/</span>
            <span className="font-mono text-foreground font-semibold">
              {agreement.contractNumber}
            </span>
            <span>•</span>
            <span className="text-muted-foreground truncate">
              {agreement.counterpartyName}
            </span>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {agreement.title}
            </h1>

            <span
              className={cn(
                "rounded-md px-2.5 py-0.5 text-xs font-semibold capitalize",
                agreement.status === "active"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                  : "bg-muted text-foreground border border-border"
              )}
            >
              {agreement.status === "active"
                ? "Active & Adopted"
                : agreement.status.replace("_", " ")}
            </span>

            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-mono font-semibold text-muted-foreground border border-border">
              {agreement.version}
            </span>
          </div>
        </div>

        {/* Compact Single-Row Action Bar */}
        <div className="flex items-center flex-wrap gap-2 shrink-0">
          <input
            ref={detailFileInputRef}
            type="file"
            accept=".pdf,.docx,.doc,.txt"
            onChange={handleUploadNewDocumentVersion}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => detailFileInputRef.current?.click()}
            disabled={uploadingFile}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap"
          >
            <UploadCloud className="size-3.5 text-muted-foreground" />
            <span>{uploadingFile ? "Uploading..." : "Add Document"}</span>
          </button>

          <Link
            href={`/authoring?id=${encodeURIComponent(agreement.id)}`}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap"
          >
            <Scale className="size-3.5 text-muted-foreground" />
            <span>Authoring Studio</span>
          </Link>

          <button
            type="button"
            onClick={handleToggleDownloadPermission}
            disabled={togglingDownload}
            title="Enable or disable downloading for this document"
            className={cn(
              "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap",
              isDownloadAllowed
                ? "border-border bg-card text-foreground hover:bg-muted"
                : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
            )}
          >
            {isDownloadAllowed ? (
              <Unlock className="size-3.5 text-emerald-600" />
            ) : (
              <Lock className="size-3.5 text-amber-600" />
            )}
            <span>{isDownloadAllowed ? "Download: On" : "Download: Off"}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadContractDocument}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap",
              isDownloadAllowed
                ? "bg-foreground text-background hover:opacity-90"
                : "border border-border bg-muted text-muted-foreground cursor-not-allowed"
            )}
          >
            <Download className="size-3.5" />
            <span>Download</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/5 px-2.5 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/15 transition-colors whitespace-nowrap"
          >
            <Trash2 className="size-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          SENSITIVE FINANCIAL & COMMERCIAL TERMS KPI BANNER
         ========================================================================= */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
            <span>Total Valuation</span>
            <Banknote className="size-3.5 text-muted-foreground" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-foreground tabular-nums">
            {maskFinancials ? (
              <span className="font-mono text-muted-foreground">••••••••••••</span>
            ) : agreement.value > 0 ? (
              `${agreement.currency} ${agreement.value.toLocaleString()}`
            ) : (
              "Non-Monetary"
            )}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Payment Terms: {agreement.clausesSummary.paymentTerms}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
            <span>Term Horizon</span>
            <Calendar className="size-3.5 text-muted-foreground" />
          </div>
          <div className="text-sm font-bold text-foreground">
            {agreement.effectiveDate} → {agreement.expirationDate}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {agreement.autoRenew
              ? `Auto-renews (${agreement.renewalNoticeDays}d notice required)`
              : "Fixed-term non-renewable"}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
            <span>Counterparty Entity</span>
            <Building2 className="size-3.5 text-muted-foreground" />
          </div>
          <div className="text-sm font-bold text-foreground truncate">
            {agreement.counterpartyName}
          </div>
          <div className="text-[11px] text-muted-foreground truncate">
            Tax PIN: {agreement.counterpartyTaxPin || company.taxPin} •{" "}
            {agreement.counterpartyCountry || company.country}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
            <span>Department &amp; Owner</span>
            <ShieldCheck className="size-3.5 text-muted-foreground" />
          </div>
          <div className="text-sm font-bold text-foreground">
            {agreement.assignedOwner}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Department: {agreement.department}
          </div>
        </div>
      </div>

      {/* =========================================================================
          TAB NAVIGATION STRIP
         ========================================================================= */}
      <div className="flex items-center gap-1 border-b border-border overflow-x-auto pb-px">
        {[
          { key: "overview", label: "Overview", icon: FileText },
          {
            key: "document_viewer",
            label: `Documents (${agreement.documents?.length || 1})`,
            icon: Eye,
          },
          {
            key: "contribute_amend",
            label: `Amend & History (${agreement.amendments?.length || 1})`,
            icon: Edit3,
          },
          { key: "financials", label: "Financials", icon: Banknote },
          { key: "clauses", label: "Clauses & Playbook", icon: Scale },
          {
            key: "signatures",
            label: "Workflow & Approvals",
            icon: FileSignature,
          },
          { key: "ai_copilot", label: "AI Copilot", icon: Bot },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as ContractDetailTab)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap",
                isActive
                  ? "border-foreground text-foreground bg-muted/40"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
              )}
            >
              <Icon className="size-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =========================================================================
          TAB: CONTRACT DOCUMENT VIEWER (MULTI-DOCUMENT SWITCHER + DOWNLOAD TOGGLE)
         ========================================================================= */}
      {activeTab === "document_viewer" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4 cols: Attached Document Artifacts List & Download Control */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-border bg-card p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    Contract Documents ({agreement.documents?.length || 1})
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Click any document below to switch the active viewer.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => detailFileInputRef.current?.click()}
                  className="text-xs font-semibold text-foreground hover:underline flex items-center gap-1"
                >
                  <UploadCloud className="size-3.5" />
                  <span>+ Add File</span>
                </button>
              </div>

              <div className="space-y-2">
                {(agreement.documents || []).map((doc, idx) => {
                  const isSelected = primaryDoc?.id === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setSelectedDocId(doc.id)}
                      className={cn(
                        "w-full text-left p-3.5 rounded-xl border transition-all space-y-1.5 text-xs",
                        isSelected
                          ? "border-foreground bg-muted/50 shadow-2xs"
                          : "border-border bg-background hover:bg-muted/30"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-semibold text-muted-foreground">
                          DOC #{idx + 1} • {doc.serialNumber}
                        </span>
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                            isSelected
                              ? "bg-foreground text-background"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          {isSelected ? "Active View" : "Select"}
                        </span>
                      </div>
                      <div className="font-bold text-foreground break-all">
                        {doc.fileName}
                      </div>
                      <div className="text-[11px] text-muted-foreground flex items-center justify-between">
                        <span>
                          {doc.pageCount} Page(s) • {doc.fileSizeFormatted}
                        </span>
                        <span>{doc.uploadedAt}</span>
                      </div>
                      <div className="font-mono text-[10px] text-muted-foreground truncate">
                        SHA-256: {doc.sha256Hash}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Per-Document Download Governance Toggle */}
              <div className="rounded-xl border border-border bg-muted/20 p-3 flex items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="font-semibold text-foreground flex items-center gap-1.5">
                    {isDownloadAllowed ? (
                      <Unlock className="size-3.5 text-emerald-600" />
                    ) : (
                      <Lock className="size-3.5 text-amber-600" />
                    )}
                    <span>Document Download Permission</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {isDownloadAllowed
                      ? "Users can download this document in-app."
                      : "Downloading is currently restricted for this document."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleDownloadPermission}
                  disabled={togglingDownload}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-semibold border transition-colors shrink-0",
                    isDownloadAllowed
                      ? "border-border bg-background text-foreground hover:bg-muted"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  )}
                >
                  {isDownloadAllowed ? "Disable" : "Enable"}
                </button>
              </div>

              <button
                type="button"
                onClick={handleDownloadContractDocument}
                className={cn(
                  "w-full flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all",
                  isDownloadAllowed
                    ? "bg-foreground text-background hover:opacity-90"
                    : "border border-border bg-muted text-muted-foreground cursor-not-allowed"
                )}
              >
                <Download className="size-3.5" />
                <span>
                  {isDownloadAllowed
                    ? `Download "${primaryDoc?.fileName || "Document"}"`
                    : "Download Disabled for Document"}
                </span>
              </button>
            </div>
          </div>

          {/* Right 8 cols: Inline Document Viewer (PDF / Parsed Text View) */}
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-xl border border-border bg-card shadow-2xs overflow-hidden">
              <div className="p-3.5 border-b border-border bg-muted/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <FileText className="size-4 text-foreground" />
                  <span className="font-bold text-foreground">
                    {primaryDoc?.fileName || `${agreement.contractNumber}.pdf`}
                  </span>
                  <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-mono text-muted-foreground">
                    {agreement.version}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {(agreement.documents?.length || 0) > 1 && (
                    <div className="flex items-center gap-1">
                      {(agreement.documents || []).map((doc, idx) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => setSelectedDocId(doc.id)}
                          className={cn(
                            "rounded-md px-2 py-1 text-[11px] font-semibold transition-colors",
                            primaryDoc?.id === doc.id
                              ? "bg-foreground text-background"
                              : "bg-background border border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          Doc {idx + 1}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab("contribute_amend")}
                    className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted"
                  >
                    Amend Text →
                  </button>
                </div>
              </div>

              {primaryDoc?.fileUrl &&
                primaryDoc.mimeType.includes("pdf") &&
                (primaryDoc.fileUrl.startsWith("data:application/pdf") ||
                  primaryDoc.fileUrl.startsWith("http")) ? (
                <iframe
                  src={primaryDoc.fileUrl}
                  title={primaryDoc.fileName}
                  className="w-full h-[540px] border-0 bg-white"
                />
              ) : (
                <iframe
                  src={`/api/v1/contracts/${encodeURIComponent(agreement.id)}/document-preview?v=${encodeURIComponent(agreement.version)}&docId=${encodeURIComponent(primaryDoc?.id || "")}`}
                  title={agreement.title}
                  className="w-full h-[540px] border-0 bg-white"
                />
              )}

              {/* Extracted Plain-Text Content of the Selected Document */}
              <div className="p-4 border-t border-border bg-muted/10 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">
                    Parsed Text — {primaryDoc?.fileName || agreement.contractNumber}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {primaryDoc?.pageCount || 1} Page(s)
                  </span>
                </div>
                <pre className="p-3.5 rounded-xl border border-border bg-background text-xs font-mono text-foreground whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
                  {primaryDoc?.rawText || agreement.content}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB: CONTRIBUTE, AMEND & VERSION HISTORY (TEAM COLLABORATION)
         ========================================================================= */}
      {activeTab === "contribute_amend" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Live Contract Amendment & Clause Editor */}
          <div className="lg:col-span-7 space-y-5">
            <form
              onSubmit={handleSaveAmendment}
              className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-4"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                    <Edit3 className="size-4 text-primary" />
                    <span>Contribute &amp; Amend Contract Text</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Edit clauses below and save to create a new version snapshot ({agreement.version} → next version).
                  </p>
                </div>
                <span className="rounded-lg bg-primary/10 text-primary border border-primary/20 px-2.5 py-1 text-xs font-mono font-bold">
                  Current: {agreement.version}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Liability Cap</label>
                  <input
                    type="text"
                    value={editLiabilityCap}
                    onChange={(e) => setEditLiabilityCap(e.target.value)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Payment Terms</label>
                  <input
                    type="text"
                    value={editPaymentTerms}
                    onChange={(e) => setEditPaymentTerms(e.target.value)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Governing Law</label>
                  <input
                    type="text"
                    value={editGoverningLaw}
                    onChange={(e) => setEditGoverningLaw(e.target.value)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-medium"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Full Contract Text &amp; Clauses (Word-Style Rich Editor with Company Logo)
                </label>
                <ContractWysiwygEditor
                  value={editContent}
                  onChange={setEditContent}
                  companyName={
                    agreement.subsidiaryName || "Mkataba Pan-African Holdings Ltd"
                  }
                  contractNumber={agreement.contractNumber}
                  minHeight="360px"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Amendment Summary / Change Rationale
                </label>
                <input
                  type="text"
                  required
                  value={amendmentSummary}
                  onChange={(e) => setAmendmentSummary(e.target.value)}
                  placeholder="Describe the clauses contributed or amended..."
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs text-foreground font-medium"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border">
                <span className="text-[11px] text-muted-foreground">
                  Contributor: <strong className="text-foreground">{activeUser.name}</strong> ({activeUser.role})
                </span>
                <button
                  type="submit"
                  disabled={savingAmendment}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 shadow-sm disabled:opacity-50"
                >
                  <Save className="size-3.5" />
                  <span>
                    {savingAmendment
                      ? "Saving Amendment..."
                      : "Save Amendment & New Version"}
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Right 5 cols: Team Comments / Redline Thread + Version History */}
          <div className="lg:col-span-5 space-y-5">
            {/* Post Team Comment / Redline Note */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-4">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <MessageSquare className="size-4 text-primary" />
                <span>Team Review Comments &amp; Redlines ({agreement.comments?.length || 0})</span>
              </h3>

              <form onSubmit={handlePostComment} className="space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={commentClauseRef}
                    onChange={(e) => setCommentClauseRef(e.target.value)}
                    placeholder="Clause Reference"
                    className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs"
                  />
                  <ModernSelect
                    value={commentType}
                    onChange={(val) =>
                      setCommentType(val as "comment" | "redline")
                    }
                    options={[
                      { value: "comment", label: "Review Comment" },
                      { value: "redline", label: "Redline Counter-Proposal" },
                    ]}
                    size="compact"
                  />
                </div>
                <textarea
                  rows={2}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a team review comment, clause contribution, or redline note..."
                  className="w-full rounded-lg border border-input bg-background p-2.5 text-xs outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  disabled={postingComment || !commentText.trim()}
                  className="w-full rounded-lg bg-secondary text-primary-foreground py-2 text-xs font-bold hover:opacity-90 disabled:opacity-50"
                >
                  {postingComment ? "Posting..." : "Post Team Comment"}
                </button>
              </form>

              <div className="space-y-2.5 max-h-60 overflow-y-auto pt-2 border-t border-border text-xs">
                {(agreement.comments || []).map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl border border-border bg-muted/20 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground">
                        {c.authorName}{" "}
                        <span className="text-[10px] font-normal text-muted-foreground">
                          ({c.authorRole})
                        </span>
                      </span>
                      <span className="text-[10px] font-mono text-primary">
                        {c.clauseRef}
                      </span>
                    </div>
                    <p className="text-muted-foreground leading-relaxed">{c.content}</p>
                    <div className="text-[10px] text-muted-foreground font-mono">
                      {c.createdAt}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Immutable Amendment & Version Ledger */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <GitBranch className="size-4 text-primary" />
                <span>Amendment &amp; Version History ({agreement.amendments?.length || 1})</span>
              </h3>

              <div className="space-y-2.5 max-h-60 overflow-y-auto text-xs">
                {(agreement.amendments || []).map((amd) => (
                  <div
                    key={amd.id}
                    className="p-3 rounded-xl border border-border bg-background space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-primary">
                        {amd.version}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {amd.createdAt}
                      </span>
                    </div>
                    <div className="font-semibold text-foreground">{amd.summary}</div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-muted-foreground">
                        By {amd.authorName} ({amd.authorRole})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditContent(amd.contentSnapshot);
                          showToast(`Loaded ${amd.version} snapshot into editor.`);
                        }}
                        className="text-[10px] font-bold text-primary hover:underline"
                      >
                        Load Snapshot
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 1: EXECUTIVE OVERVIEW
         ========================================================================= */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <Sparkles className="size-4 text-primary" />
                  <span>AI Plain-Language Executive Summary</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("document_viewer")}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  Open Full Document Viewer →
                </button>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground font-medium leading-relaxed">
                {agreement.description} This agreement establishes operational SLAs, bilateral intellectual property rights, and bounds liability strictly to the commercial fee ceiling. Governing law is established under {agreement.governingLaw}.
              </p>
            </div>

            {/* Live Contract Content Preview Card with Multi-Document Switcher */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    Active Contract Text ({agreement.version})
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    Showing: <strong className="text-foreground">{primaryDoc?.fileName || agreement.contractNumber}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => detailFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted"
                  >
                    <UploadCloud className="size-3" />
                    <span>+ Add Document</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("contribute_amend")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-1 text-xs font-semibold text-foreground hover:bg-muted/80"
                  >
                    <Edit3 className="size-3" />
                    <span>Amend / Edit Clauses</span>
                  </button>
                </div>
              </div>

              {/* Multi-Document Toggle Strip */}
              {(agreement.documents?.length || 0) > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  {(agreement.documents || []).map((doc, idx) => {
                    const isSelected = primaryDoc?.id === doc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => setSelectedDocId(doc.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors",
                          isSelected
                            ? "border-foreground bg-foreground text-background"
                            : "border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/40"
                        )}
                      >
                        <FileText className="size-3" />
                        <span>
                          Doc {idx + 1}: {doc.fileName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/<\/?(p|h1|h2|h3|h4|ul|ol|li|div|strong|em|u|s|table|br)\b/i.test(
                primaryDoc?.rawText || agreement.content || ""
              ) ? (
                <div
                  className="p-4 rounded-xl border border-border bg-muted/20 text-xs text-foreground leading-relaxed max-h-72 overflow-y-auto [&_h2]:text-sm [&_h2]:font-bold [&_h2]:my-2 [&_h3]:text-xs [&_h3]:font-bold [&_h3]:mt-3 [&_h3]:mb-1 [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
                  dangerouslySetInnerHTML={{
                    __html: primaryDoc?.rawText || agreement.content || "",
                  }}
                />
              ) : (
                <pre className="p-4 rounded-xl border border-border bg-muted/20 text-xs font-mono text-foreground whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
                  {primaryDoc?.rawText || agreement.content}
                </pre>
              )}
            </div>

            {/* Key Commercial & Legal Terms Grid */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-4">
              <h2 className="text-base font-bold text-foreground">
                Core Legal Architecture &amp; Risk Guardrails
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-medium">
                <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                  <span className="text-muted-foreground font-semibold">
                    Liability Cap Ceiling
                  </span>
                  <div className="font-bold text-foreground text-sm">
                    {agreement.clausesSummary.liabilityCap}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Matches standard corporate safe harbor of 1x to 2x trailing 12-month fees.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                  <span className="text-muted-foreground font-semibold">
                    Indemnification Scope
                  </span>
                  <div className="font-bold text-foreground text-sm">
                    {agreement.clausesSummary.indemnity}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Bilateral IP defense obligations with standard notice requirements.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                  <span className="text-muted-foreground font-semibold">
                    Termination for Convenience
                  </span>
                  <div className="font-bold text-foreground text-sm">
                    {agreement.clausesSummary.terminationNotice}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Requires written notice before automated contract renewal triggers.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                  <span className="text-muted-foreground font-semibold">
                    Governing Law Jurisdiction
                  </span>
                  <div className="font-bold text-foreground text-sm">
                    {agreement.governingLaw}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Disputes settled via expedited arbitration under designated commercial court rules.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column / Counterparty Card (4 cols) */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Counterparty Dossier
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 text-[10px] font-bold">
                  Verified
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">
                  {agreement.counterpartyName}
                </h3>
                <p className="text-xs text-muted-foreground font-medium">
                  {agreement.counterpartyLegalName || agreement.counterpartyName}
                </p>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-border text-xs font-medium">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Registration PIN</span>
                  <span className="font-mono font-bold text-foreground">
                    {agreement.counterpartyRegistrationNumber || "CPR/2024/11092"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Tax Identification</span>
                  <span className="font-mono font-bold text-foreground">
                    {agreement.counterpartyTaxPin || "P051223344K"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Entity Country</span>
                  <span className="font-bold text-foreground">
                    {agreement.counterpartyCountry || "Kenya"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Primary Signatory</span>
                  <span className="font-bold text-foreground">
                    {agreement.counterpartySignatoryName || `${agreement.counterpartyName} Counsel`}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-2.5 text-xs font-medium">
              <div className="flex items-center gap-2 text-foreground font-bold">
                <ShieldCheck className="size-4 text-emerald-500" />
                <span>Cryptographic Version Authenticity</span>
              </div>
              <p className="text-muted-foreground text-[11px] leading-relaxed">
                Document SHA-256 verified against Mkataba immutable ledger.
              </p>
              <div className="p-2 rounded bg-muted font-mono text-[10px] text-muted-foreground truncate select-all">
                SHA256:{" "}
                {primaryDoc?.sha256Hash ||
                  "7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069"}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB: SENSITIVE FINANCIALS & MILESTONES
         ========================================================================= */}
      {activeTab === "financials" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Sensitive Commercial Financial Terms &amp; Payment Milestones
                </h2>
                <p className="text-xs text-muted-foreground font-medium">
                  Detailed payment tranches, currency conversion benchmarks, and milestone disbursements.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setMaskFinancials(!maskFinancials)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs font-bold text-foreground hover:bg-muted"
              >
                {maskFinancials ? (
                  <Eye className="size-3.5" />
                ) : (
                  <EyeOff className="size-3.5" />
                )}
                <span>{maskFinancials ? "Reveal Values" : "Mask Values"}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-medium pt-2">
              <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-1">
                <span className="text-muted-foreground">Total Agreed Valuation</span>
                <div className="text-xl font-black text-foreground">
                  {maskFinancials
                    ? "••••••••••••"
                    : `${agreement.currency} ${agreement.value.toLocaleString()}`}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Fixed Contract Sum
                </div>
              </div>

              <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-1">
                <span className="text-muted-foreground">Invoicing Cycle</span>
                <div className="text-xl font-black text-foreground">
                  {agreement.clausesSummary.paymentTerms}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Disbursed via Electronic Wire / SWIFT
                </div>
              </div>

              <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-1">
                <span className="text-muted-foreground">Late Payment Surcharge</span>
                <div className="text-xl font-black text-amber-600 dark:text-amber-400">
                  1.5% Monthly
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Statutory penalty under contract terms
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB: CLAUSES & PLAYBOOK
         ========================================================================= */}
      {activeTab === "clauses" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Clauses Breakdown &amp; Playbook Deviations
                </h2>
                <p className="text-xs text-muted-foreground font-medium">
                  Clause-by-clause audit comparing terms against Mkataba corporate legal playbooks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("contribute_amend")}
                className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold"
              >
                Amend Clauses
              </button>
            </div>

            <div className="space-y-3 pt-2">
              <div className="p-4 rounded-xl border border-border bg-background space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-foreground">
                    Limitation of Liability ({agreement.clausesSummary.liabilityCap})
                  </span>
                  <span className="text-emerald-600 font-bold text-[11px] flex items-center gap-1">
                    <CheckCircle2 className="size-3.5" />
                    Playbook Verified
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  &quot;Except for breach of confidentiality obligations or willful misconduct, neither party&apos;s aggregate liability shall exceed {agreement.clausesSummary.liabilityCap}.&quot;
                </p>
              </div>

              <div className="p-4 rounded-xl border border-border bg-background space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-foreground">
                    Termination &amp; Renewal Notice ({agreement.clausesSummary.terminationNotice})
                  </span>
                  <span className="text-amber-600 font-bold text-[11px] flex items-center gap-1">
                    <AlertTriangle className="size-3.5" />
                    Notice Window Tracked ({agreement.renewalNoticeDays} Days)
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  &quot;Either party may terminate this Master Agreement by providing {agreement.renewalNoticeDays} days prior written notice.&quot;
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB: 5-STAGE WORKFLOW, E-SIGNATURES & HOD ADOPTION
         ========================================================================= */}
      {activeTab === "signatures" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  5-Stage Corporate Approval, Multi-Party E-Signatures &amp; HOD Adoption
                </h2>
                <p className="text-xs text-muted-foreground">
                  Officer Initiation → HOD Review → Legal Counsel Review → E-Signatures (Sequential or Random, Counterparty &amp; Director) → HOD Final Adoption.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/workflows"
                  className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                >
                  Open Workflow Builder
                </Link>
                {agreement.status !== "active" && (
                  <button
                    type="button"
                    onClick={() => handleApproveContract("hod_adopt")}
                    disabled={approving}
                    className="rounded-lg bg-foreground px-4 py-1.5 text-xs font-bold text-background hover:opacity-90"
                  >
                    Fast-Track: Adopt &amp; Make Active
                  </button>
                )}
              </div>
            </div>

            {/* 5-Stage Interactive Pipeline Cards */}
            <div className="space-y-3">
              {(agreement.approvalSteps || []).map((step) => {
                const isSigStage = step.order === 4 || step.stageKey === "signatures";
                const isHodReview = step.order === 2 || step.stageKey === "hod_review";
                const isLegalReview = step.order === 3 || step.stageKey === "legal_review";
                const isHodAdoption = step.order === 5 || step.stageKey === "hod_adoption";
                const isOfficerStage = step.order === 1 || step.stageKey === "officer_initiation";

                return (
                  <div
                    key={step.id}
                    className={cn(
                      "rounded-xl border p-4 space-y-3 transition-all",
                      step.status === "approved"
                        ? "border-border bg-muted/20"
                        : step.status === "returned" || step.status === "rejected"
                          ? "border-amber-500/40 bg-amber-500/5"
                          : "border-foreground/30 bg-background"
                    )}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-foreground">
                            {step.title}
                          </span>
                          <span
                            className={cn(
                              "rounded px-2 py-0.5 text-[10px] font-bold uppercase",
                              step.status === "approved"
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : step.status === "returned" || step.status === "rejected"
                                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                  : "bg-muted text-muted-foreground"
                            )}
                          >
                            {step.status === "returned"
                              ? `Returned to ${step.returnedTo === "hod" ? "HOD" : "Officer"}`
                              : step.status}
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          Role: <strong className="text-foreground">{step.role}</strong> • Designated:{" "}
                          <strong className="text-foreground">{step.approverName}</strong>
                          {step.approvedAt ? ` • Completed: ${step.approvedAt}` : ""}
                        </div>
                        {step.notes && (
                          <p className="text-xs text-muted-foreground pt-1">
                            {step.notes}
                          </p>
                        )}
                      </div>

                      {/* Stage-Specific Action Controls */}
                      {agreement.status !== "active" && (
                        <div className="flex items-center flex-wrap gap-1.5">
                          {isOfficerStage && (
                            <button
                              type="button"
                              disabled={approving}
                              onClick={() => handleApproveContract("resubmit_to_hod", step.id)}
                              className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-muted"
                            >
                              Officer: Resubmit Amended Contract to HOD
                            </button>
                          )}

                          {isHodReview && (
                            <>
                              <button
                                type="button"
                                disabled={approving}
                                onClick={() => handleApproveContract("return_to_officer", step.id)}
                                className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-muted"
                              >
                                HOD: Return to Officer for Amendments
                              </button>
                              {step.status !== "approved" && (
                                <button
                                  type="button"
                                  disabled={approving}
                                  onClick={() =>
                                    handleApproveContract("approve_step", step.id, {
                                      notes: "HOD approved commercial & technical scope; forwarded to Legal Review.",
                                    })
                                  }
                                  className="rounded-lg bg-foreground px-3 py-1.5 text-[11px] font-bold text-background hover:opacity-90"
                                >
                                  HOD: Approve → Legal Review
                                </button>
                              )}
                            </>
                          )}

                          {isLegalReview && (
                            <>
                              <button
                                type="button"
                                disabled={approving}
                                onClick={() => handleApproveContract("return_to_officer", step.id)}
                                className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-muted"
                              >
                                Legal: Return to Officer
                              </button>
                              <button
                                type="button"
                                disabled={approving}
                                onClick={() => handleApproveContract("return_to_hod", step.id)}
                                className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-muted"
                              >
                                Legal: Return to HOD
                              </button>
                              {step.status !== "approved" && (
                                <button
                                  type="button"
                                  disabled={approving}
                                  onClick={() =>
                                    handleApproveContract("approve_step", step.id, {
                                      notes: "Company Legal Counsel verified clauses; dispatched for E-Signatures.",
                                    })
                                  }
                                  className="rounded-lg bg-foreground px-3 py-1.5 text-[11px] font-bold text-background hover:opacity-90"
                                >
                                  Legal: Verify → Send to Signatures
                                </button>
                              )}
                            </>
                          )}

                          {isHodAdoption && (
                            <button
                              type="button"
                              disabled={approving}
                              onClick={() => handleApproveContract("hod_adopt", step.id)}
                              className="rounded-lg bg-foreground px-3.5 py-1.5 text-[11px] font-bold text-background hover:opacity-90"
                            >
                              HOD: Adopt Signed Contract &amp; Make Active
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Stage 4 Sub-Panel: Multi-Party E-Signatures (Sequential vs Random + Counterparty + Director) */}
                    {isSigStage && (
                      <div className="pt-3 border-t border-border space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-semibold text-muted-foreground">
                              Signing Order:
                            </span>
                            <button
                              type="button"
                              disabled={approving}
                              onClick={() =>
                                handleApproveContract("configure_signatures", step.id, {
                                  signingMode: "sequential",
                                })
                              }
                              className={cn(
                                "rounded-md px-2.5 py-1 text-[11px] font-semibold border transition-colors",
                                (step.signingMode || "sequential") === "sequential"
                                  ? "border-foreground bg-foreground text-background"
                                  : "border-border bg-card text-foreground hover:bg-muted"
                              )}
                            >
                              Sequential (1 → 2 → 3)
                            </button>
                            <button
                              type="button"
                              disabled={approving}
                              onClick={() =>
                                handleApproveContract("configure_signatures", step.id, {
                                  signingMode: "random",
                                })
                              }
                              className={cn(
                                "rounded-md px-2.5 py-1 text-[11px] font-semibold border transition-colors",
                                step.signingMode === "random"
                                  ? "border-foreground bg-foreground text-background"
                                  : "border-border bg-card text-foreground hover:bg-muted"
                              )}
                            >
                              Random / Parallel (Any Order)
                            </button>
                          </div>

                          <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-foreground cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(step.requireDirectorSignature)}
                              onChange={(e) =>
                                handleApproveContract("configure_signatures", step.id, {
                                  requireDirectorSignature: e.target.checked,
                                })
                              }
                              className="size-3.5 rounded"
                            />
                            <span>Require Board Director Signature (High-Level Document)</span>
                          </label>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                          {(step.signers || []).map((sg) => (
                            <div
                              key={sg.id}
                              className="rounded-lg border border-border bg-card p-3 flex flex-col justify-between gap-2"
                            >
                              <div>
                                <div className="flex items-center justify-between">
                                  <span className="font-mono text-[10px] text-muted-foreground uppercase">
                                    #{sg.order} • {sg.partyType}
                                  </span>
                                  <span
                                    className={cn(
                                      "rounded px-1.5 py-0.5 text-[10px] font-bold uppercase",
                                      sg.status === "signed"
                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                        : "bg-muted text-muted-foreground"
                                    )}
                                  >
                                    {sg.status}
                                  </span>
                                </div>
                                <div className="font-bold text-foreground mt-1">
                                  {sg.name}
                                </div>
                                <div className="text-[11px] text-muted-foreground">
                                  {sg.role}
                                </div>
                              </div>

                              {sg.status !== "signed" ? (
                                <button
                                  type="button"
                                  disabled={approving}
                                  onClick={() =>
                                    handleApproveContract("sign_party", step.id, {
                                      signerId: sg.id,
                                    })
                                  }
                                  className="w-full rounded-md border border-border bg-background py-1.5 text-[11px] font-semibold text-foreground hover:bg-muted transition-colors"
                                >
                                  Execute Signature ({sg.partyType})
                                </button>
                              ) : (
                                <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                                  Signed on {sg.signedAt}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {agreement.executionCertificate && (
              <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-1 text-xs">
                <div className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="size-4" />
                  <span>
                    Execution Certificate Issued: {agreement.executionCertificate.certificateId}
                  </span>
                </div>
                <div className="text-muted-foreground">
                  Adopted &amp; Executed By: <strong>{agreement.executionCertificate.executedBy}</strong> on{" "}
                  {agreement.executionCertificate.executedAt}
                </div>
                <div className="font-mono text-[10px] text-muted-foreground break-all">
                  SHA-256 Seal: {agreement.executionCertificate.sha256Seal}
                </div>
              </div>
            )}

            <div className="pt-2 space-y-2 text-xs">
              <h3 className="font-bold text-foreground uppercase tracking-wider text-[11px]">
                Contract Activity &amp; Contribution Ledger
              </h3>
              {(agreement.comments || []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/60"
                >
                  <div>
                    <span className="font-bold text-foreground">{item.authorName}: </span>
                    <span className="text-muted-foreground">{item.content}</span>
                  </div>
                  <span className="font-mono text-[10px] text-muted-foreground shrink-0 ml-3">
                    {item.createdAt}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB: AI CONTRACT COPILOT
         ========================================================================= */}
      {activeTab === "ai_copilot" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Bot className="size-5 text-primary" />
                  <div>
                    <h3 className="font-bold text-sm text-foreground">
                      Mkataba AI Contract Copilot
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      Ask plain-language questions about terms, liabilities, indemnities, or breach penalties.
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                  Gemini 2.5 Active
                </span>
              </div>

              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "p-3.5 rounded-2xl text-xs font-medium space-y-1 max-w-[85%]",
                      msg.role === "user"
                        ? "ml-auto bg-primary text-primary-foreground rounded-br-none"
                        : "bg-muted/50 border border-border text-foreground rounded-bl-none"
                    )}
                  >
                    <div className="leading-relaxed">{msg.text}</div>
                    <div
                      className={cn(
                        "text-[10px] text-right font-mono",
                        msg.role === "user"
                          ? "text-primary-foreground/70"
                          : "text-muted-foreground"
                      )}
                    >
                      {msg.time}
                    </div>
                  </div>
                ))}

                {aiThinking && (
                  <div className="p-3 rounded-2xl bg-muted/40 text-xs text-muted-foreground font-medium inline-flex items-center gap-2">
                    <Sparkles className="size-3.5 animate-spin text-primary" />
                    <span>Analyzing contract clauses...</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-border">
                {[
                  "What is the liability cap?",
                  "Can we terminate without cause?",
                  "What are the payment terms?",
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSendPrompt(prompt)}
                    className="px-2.5 py-1 rounded-lg border border-border bg-background hover:bg-muted text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendPrompt();
                }}
                className="flex items-center gap-2 pt-1"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask a question about this contract..."
                  className="flex-1 rounded-xl border border-input bg-background px-3.5 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary shadow-2xs font-medium"
                />
                <button
                  type="submit"
                  disabled={aiThinking || !chatInput.trim()}
                  className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm disabled:opacity-50"
                >
                  <Send className="size-3.5" />
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Risk Assessment
                </span>
                <span className="font-bold text-emerald-600 text-xs">
                  Score: {agreement.riskScore}/100
                </span>
              </div>

              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{ width: `${100 - agreement.riskScore}%` }}
                />
              </div>

              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                This contract contains safe harbor provisions conforming to enterprise risk policy standards.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ContractDetailPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-xs font-bold text-muted-foreground">
          Loading Contract Dossier...
        </div>
      }
    >
      <ContractDetailContent />
    </React.Suspense>
  );
}
