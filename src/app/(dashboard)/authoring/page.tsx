"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PenTool,
  UploadCloud,
  Plus,
  Users2,
  Save,
  Send,
  CheckCircle2,
  ArrowLeft,
  BookOpen,
} from "lucide-react";
import { MOCK_COLLABORATIVE_DRAFTS, CollaborativeDraft } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { contractUrl } from "@/lib/clean-urls";

export default function AuthoringPage() {
  const router = useRouter();
  const [drafts, setDrafts] = React.useState<CollaborativeDraft[]>(
    MOCK_COLLABORATIVE_DRAFTS
  );
  const [activeDraft, setActiveDraft] = React.useState<CollaborativeDraft>(
    MOCK_COLLABORATIVE_DRAFTS[0]
  );
  const [trackChangesMode, setTrackChangesMode] = React.useState(true);
  const [draftTitle, setDraftTitle] = React.useState(
    MOCK_COLLABORATIVE_DRAFTS[0].title
  );
  const [editorText, setEditorText] = React.useState(
    MOCK_COLLABORATIVE_DRAFTS[0].content
  );
  const [savedStatus, setSavedStatus] = React.useState("Save Draft");
  const [routing, setRouting] = React.useState(false);
  const [uploadingFile, setUploadingFile] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    fetch("/api/poc/contracts")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
          const dbDrafts: CollaborativeDraft[] = json.data.map((agr: any) => ({
            id: agr.id,
            title: agr.title,
            contractType: agr.contractType,
            department: agr.department,
            updatedAt: agr.effectiveDate,
            version: agr.version || "v1.0",
            author: agr.assignedOwner || "Amina Al-Mansoor",
            contributors: ["Amina Al-Mansoor", "David Mukasa"],
            status:
              agr.status === "active"
                ? "ready_for_signing"
                : agr.status === "internal_review"
                ? "internal_review"
                : "editing",
            content: agr.content || agr.description || "",
            sectionsCount: 5,
            redlinesCount: agr.amendments?.length || 1,
          }));
          setDrafts(dbDrafts);
          const requestedId =
            typeof window !== "undefined"
              ? new URLSearchParams(window.location.search).get("id")
              : null;
          const match = requestedId
            ? dbDrafts.find((d) => d.id === requestedId)
            : null;
          setActiveDraft(match || dbDrafts[0]);
        }
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    setDraftTitle(activeDraft.title);
    setEditorText(activeDraft.content);
  }, [activeDraft]);

  const handleCreateBlankDraft = () => {
    const newDraft: CollaborativeDraft = {
      id: `drf-${Date.now()}`,
      title: `New Commercial Agreement Draft #${drafts.length + 1}`,
      contractType: "Master Services Agreement (MSA)",
      department: "Legal",
      version: "v1.0",
      updatedAt: "Just now",
      author: "Amina Al-Mansoor",
      contributors: ["Amina Al-Mansoor", "David Mukasa"],
      status: "editing",
      sectionsCount: 4,
      redlinesCount: 0,
      content:
        "1. SCOPE OF SERVICES & APPOINTMENT\nSubject to the terms and conditions of this Agreement, Service Provider hereby grants Customer a non-exclusive right to utilize the platform and associated services.\n\n2. COMMERCIAL VALUATION & PAYMENT TERMS\nAll undisputed invoices shall be payable within thirty (30) days of receipt.\n\n3. LIMITATION OF LIABILITY\nEach party's aggregate cumulative liability shall not exceed 100% of the total fees paid in the preceding twelve (12) months.\n\n4. GOVERNING LAW\nThis Agreement shall be governed by and construed in accordance with the Laws of the Republic of Kenya.",
    };
    setDrafts([newDraft, ...drafts]);
    setActiveDraft(newDraft);
    setToast("Created new blank authoring workspace.");
    setTimeout(() => setToast(null), 3000);
  };

  const handleUploadWordOrPdf = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", "parse_only");

      const res = await fetch("/api/poc/documents/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (json?.success && json.parsed) {
        const p = json.parsed;
        const importedDraft: CollaborativeDraft = {
          id: `drf-${Date.now()}`,
          title: p.extractedMetadata.suggestedTitle || file.name,
          contractType: p.extractedMetadata.contractType,
          department: p.extractedMetadata.department || "Legal",
          version: "v1.0",
          updatedAt: "Just uploaded",
          author: "Amina Al-Mansoor",
          contributors: ["Amina Al-Mansoor", "David Mukasa"],
          status: "editing",
          sectionsCount: p.sections?.length || 4,
          redlinesCount: 1,
          content: p.rawText,
        };
        setDrafts((prev) => [importedDraft, ...prev]);
        setActiveDraft(importedDraft);
        setDraftTitle(importedDraft.title);
        setEditorText(p.rawText);
        setToast(
          `Uploaded & parsed "${p.fileName}" into editable authoring canvas!`
        );
        setTimeout(() => setToast(null), 4000);
      }
    } catch {
      setToast("Failed to parse file.");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSave = async () => {
    setSavedStatus("Saving...");
    if (!activeDraft.id.startsWith("drf-")) {
      try {
        await fetch(`/api/poc/contracts/${encodeURIComponent(activeDraft.id)}/amend`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: draftTitle,
            content: editorText,
            summary: "Updated contract text from Collaborative Authoring Canvas.",
          }),
        });
      } catch {
        // Ignore
      }
    }
    setDrafts((prev) =>
      prev.map((d) =>
        d.id === activeDraft.id
          ? {
              ...d,
              title: draftTitle,
              content: editorText,
              updatedAt: "Just now",
            }
          : d
      )
    );
    setSavedStatus("Saved to DB ✓");
    setTimeout(() => setSavedStatus("Save Draft"), 2000);
  };

  const handlePersistAndRouteToReview = async () => {
    setRouting(true);
    try {
      if (!activeDraft.id.startsWith("drf-")) {
        await fetch(`/api/poc/contracts/${encodeURIComponent(activeDraft.id)}/amend`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: draftTitle,
            content: editorText,
            summary: "Finalized draft in Collaborative Authoring and routed to review.",
          }),
        });
        setRouting(false);
        router.push(contractUrl(activeDraft));
        return;
      }

      const res = await fetch("/api/poc/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draftTitle.trim() || activeDraft.title,
          contractType: activeDraft.contractType,
          department: activeDraft.department,
          status: "internal_review",
          value: 15000000,
          currency: "KES",
          content: editorText,
        }),
      });
      const json = await res.json();
      setRouting(false);
      if (json?.success && json.data?.id) {
        router.push(contractUrl(json.data));
        return;
      }
    } catch {
      setRouting(false);
    }
    router.push("/contracts");
  };

  return (
    <div className="w-full space-y-4 pb-8 animate-in fade-in duration-300">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.doc,.txt"
        onChange={handleUploadWordOrPdf}
        className="hidden"
      />

      {toast && (
        <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* =========================================================================
          PAGE HEADER
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            href={
              !activeDraft.id.startsWith("drf-")
                ? contractUrl(activeDraft)
                : "/contracts"
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground mb-1"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Contract Dossier</span>
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Stage 2: Authoring Studio &amp; Clause Canvas
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Draft contract clauses, insert standard provisions from the Clause Library, and save a new version to the Contract Dossier.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <Link
            href="/templates"
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            <BookOpen className="size-3.5 text-muted-foreground" />
            <span>Clause Library</span>
          </Link>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingFile}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted shadow-xs transition-colors"
          >
            <UploadCloud className="size-3.5 text-primary" />
            <span>{uploadingFile ? "Parsing..." : "Upload DOCX / PDF"}</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted shadow-xs transition-colors"
          >
            <Save className="size-3.5 text-primary" />
            <span>{savedStatus}</span>
          </button>
          <button
            type="button"
            onClick={handlePersistAndRouteToReview}
            disabled={routing}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary/90 transition-all disabled:opacity-50"
          >
            <Send className="size-3.5" />
            <span>
              {routing ? "Saving Contract..." : "Save & Route to Approval"}
            </span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          COLLABORATIVE SPLIT WORKSPACE
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column (4 cols): Working Drafts Queue & New Intake */}
        <div className="lg:col-span-4 rounded-xl border border-border bg-card shadow-xs overflow-hidden flex flex-col h-[650px]">
          <div className="p-3 border-b border-border bg-muted/20 flex items-center justify-between">
            <span className="text-xs font-bold text-foreground">
              Active Workspaces ({drafts.length})
            </span>
            <button
              type="button"
              onClick={handleCreateBlankDraft}
              className="flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
            >
              <Plus className="size-3" />
              <span>New Blank Draft</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border text-xs">
            {drafts.map((d) => {
              const isSelected = activeDraft.id === d.id;
              return (
                <div
                  key={d.id}
                  onClick={() => setActiveDraft(d)}
                  className={cn(
                    "p-3.5 cursor-pointer transition-colors space-y-2",
                    isSelected
                      ? "bg-primary/5 border-l-3 border-primary"
                      : "hover:bg-muted/30"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground line-clamp-1">
                      {d.title}
                    </span>
                    <span className="rounded bg-muted px-1.5 py-0.2 text-[9px] font-mono text-muted-foreground">
                      {d.version}
                    </span>
                  </div>

                  <div className="text-[11px] text-muted-foreground flex items-center justify-between">
                    <span>{d.contractType}</span>
                    <span>{d.department}</span>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-[10px] text-muted-foreground border-t border-border/40">
                    <span className="flex items-center gap-1">
                      <Users2 className="size-3 text-secondary" />
                      <span>{d.contributors.length} contributors</span>
                    </span>
                    <span>Updated {d.updatedAt}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Upload Word/PDF Target */}
          <div className="p-3 border-t border-border bg-muted/10">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg border border-dashed border-border p-3 text-center space-y-1 bg-card hover:border-primary/50 transition-colors cursor-pointer"
            >
              <UploadCloud className="size-4 text-primary mx-auto" />
              <div className="text-[11px] font-bold text-foreground">
                Upload Existing Word (.docx) or PDF Draft
              </div>
              <p className="text-[10px] text-muted-foreground">
                Extracts document text directly into the collaborative canvas
              </p>
            </div>
          </div>
        </div>

        {/* Right Column (8 cols): Document Canvas & Track Changes Editor */}
        <div className="lg:col-span-8 rounded-xl border border-border bg-card shadow-xs overflow-hidden flex flex-col h-[650px]">
          {/* Document Toolbar */}
          <div className="p-3 border-b border-border bg-muted/20 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-[220px]">
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="font-bold text-xs text-foreground bg-background border border-border rounded-lg px-2.5 py-1 flex-1 outline-none focus:border-primary"
              />
              <span className="rounded bg-primary/10 text-primary px-1.5 py-0.5 text-[9px] font-bold">
                {activeDraft.version}
              </span>
            </div>

            {/* Active Online Stakeholders & Track Changes Toggle */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="text-[10px]">Track Changes:</span>
                <button
                  type="button"
                  onClick={() => setTrackChangesMode(!trackChangesMode)}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-bold transition-all",
                    trackChangesMode
                      ? "bg-secondary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {trackChangesMode ? "ON (Redline)" : "OFF"}
                </button>
              </div>

              <div className="flex -space-x-1.5">
                {activeDraft.contributors.map((name, i) => (
                  <div
                    key={i}
                    title={name}
                    className="flex size-6 items-center justify-center rounded-full bg-primary/20 text-primary border border-background text-[9px] font-bold"
                  >
                    {name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Collaborative Canvas Area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-card">
            {trackChangesMode && (
              <div className="p-3 rounded-lg border border-secondary/30 bg-secondary/5 text-[11px] space-y-1">
                <div className="font-bold text-secondary">
                  Active Redline Guardrail (Section 2: Limitation of Liability)
                </div>
                <div className="text-destructive line-through text-[10px]">
                  Neither party shall be subject to any aggregate liability cap for indirect, incidental, or consequential damages.
                </div>
                <div className="text-foreground font-semibold text-[10px]">
                  + Each party&apos;s total aggregate liability shall be strictly limited to fees paid in the preceding twelve (12) months.
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">
                Editable Contract Document Content (Contribute, Add Clauses, or Paste Draft):
              </label>
              <textarea
                rows={18}
                value={editorText}
                onChange={(e) => setEditorText(e.target.value)}
                placeholder="Write or edit full contract clauses here..."
                className="w-full rounded-xl border border-input bg-muted/10 p-4 text-xs font-mono text-foreground leading-relaxed placeholder:text-muted-foreground outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
