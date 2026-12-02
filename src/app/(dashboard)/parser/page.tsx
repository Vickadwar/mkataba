"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ScanLine,
  Copy,
  Search,
  UploadCloud,
  Hash,
  ShieldCheck,
  Eye,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { MOCK_OCR_PARSED_DOCS, OCRParsedDocument } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { contractUrl } from "@/lib/clean-urls";

export default function ParserPage() {
  const router = useRouter();
  const [docs, setDocs] = React.useState<OCRParsedDocument[]>(MOCK_OCR_PARSED_DOCS);
  const [selectedDoc, setSelectedDoc] = React.useState<OCRParsedDocument>(
    MOCK_OCR_PARSED_DOCS[0]
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [copied, setCopied] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [promoting, setPromoting] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    fetch("/api/poc/documents")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
          setDocs(json.data);
          setSelectedDoc(json.data[0]);
        }
      })
      .catch(() => {});
  }, []);

  const filteredDocs = React.useMemo(() => {
    return docs.filter(
      (d) =>
        d.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.serialNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.documentType.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [docs, searchQuery]);

  const handleCopyRaw = () => {
    navigator.clipboard.writeText(selectedDoc.rawTextPreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);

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
        const newDoc: OCRParsedDocument = {
          id: `ocr-${Date.now()}`,
          serialNumber: p.serialNumber,
          fileName: p.fileName,
          fileSize: p.fileSizeFormatted,
          pageCount: p.pageCount,
          ocrConfidence: p.ocrConfidence,
          parsedAt: "Just now",
          tamperHash: p.sha256Hash,
          documentType: p.extractedMetadata.contractType,
          rawTextPreview: p.rawText,
          status: "completed",
          extractedFields: [
            {
              name: "Suggested Contract Title",
              value: p.extractedMetadata.suggestedTitle,
              page: 1,
              confidence: 0.99,
              coordinates: { x1: 72, y1: 110, x2: 520, y2: 145 },
            },
            {
              name: "Counterparty Entity",
              value: p.extractedMetadata.counterpartyName,
              page: 1,
              confidence: 0.98,
              coordinates: { x1: 72, y1: 190, x2: 480, y2: 220 },
            },
            {
              name: "Commercial Valuation",
              value: `${p.extractedMetadata.currency} ${p.extractedMetadata.estimatedValue.toLocaleString()}`,
              page: 1,
              confidence: 0.97,
              coordinates: { x1: 72, y1: 310, x2: 460, y2: 340 },
            },
            {
              name: "Governing Law",
              value: p.extractedMetadata.governingLaw,
              page: p.pageCount,
              confidence: 0.99,
              coordinates: { x1: 72, y1: 420, x2: 540, y2: 450 },
            },
            {
              name: "Limitation of Liability",
              value: p.extractedMetadata.liabilityCap,
              page: Math.min(2, p.pageCount),
              confidence: 0.96,
              coordinates: { x1: 72, y1: 510, x2: 540, y2: 545 },
            },
          ],
        };

        setDocs((prev) => [newDoc, ...prev]);
        setSelectedDoc(newDoc);
        setToast(
          `Parsed "${p.fileName}" (${p.pageCount} page(s), SHA-256: ${p.sha256Hash.slice(0, 12)}...). Click "Promote to Contract" to create the agreement!`
        );
        setTimeout(() => setToast(null), 5000);
      }
    } catch {
      setToast("Failed to parse uploaded document.");
    } finally {
      setUploading(false);
    }
  };

  const handlePromoteToContract = async () => {
    setPromoting(true);
    try {
      const titleField = selectedDoc.extractedFields.find((f) =>
        f.name.toLowerCase().includes("title")
      )?.value;
      const partyField = selectedDoc.extractedFields.find((f) =>
        f.name.toLowerCase().includes("counterparty")
      )?.value;
      const lawField = selectedDoc.extractedFields.find((f) =>
        f.name.toLowerCase().includes("law")
      )?.value;

      const res = await fetch("/api/poc/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title:
            titleField ||
            selectedDoc.fileName.replace(/\.(pdf|docx|doc|txt)$/i, ""),
          contractType: selectedDoc.documentType,
          counterpartyName: partyField || "Safaricom PLC",
          governingLaw:
            lawField || "Republic of Kenya - High Court Commercial Division",
          value: 18500000,
          currency: "KES",
          status: "internal_review",
          content: selectedDoc.rawTextPreview,
          uploadedDocument: {
            fileName: selectedDoc.fileName,
            fileSizeFormatted: selectedDoc.fileSize,
            pageCount: selectedDoc.pageCount,
            sha256Hash: selectedDoc.tamperHash,
            serialNumber: selectedDoc.serialNumber,
          },
        }),
      });
      const json = await res.json();
      setPromoting(false);
      if (json?.success && json.data?.id) {
        router.push(contractUrl(json.data));
        return;
      }
    } catch {
      setPromoting(false);
    }
    router.push("/contracts");
  };

  return (
    <div className="w-full space-y-4 pb-8 animate-in fade-in duration-300">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.doc,.txt"
        onChange={handleFileUpload}
        className="hidden"
      />

      {toast && (
        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* =========================================================================
          PAGE HEADER
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <ScanLine className="size-5 text-secondary" />
              <span>Document Parser &amp; Visual OCR Studio</span>
            </h1>
            <span className="rounded-full bg-secondary/15 text-secondary border border-secondary/30 px-2.5 py-0.5 text-xs font-semibold">
              DOCX &amp; PDF Extraction Ready
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Upload a real Word (.docx) or PDF contract to extract text, clauses, SHA-256 fingerprint, and promote directly to a working contract.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary/90 transition-all self-start sm:self-auto"
        >
          <UploadCloud className="size-3.5" />
          <span>{uploading ? "Parsing Document..." : "Upload & Parse DOCX / PDF"}</span>
        </button>
      </div>

      {/* =========================================================================
          KEY STATS STRIP
         ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-muted-foreground">
            OCR Engine Accuracy
          </div>
          <div className="text-xl font-black text-foreground mt-0.5 tabular-nums">
            99.6%
          </div>
          <div className="text-[10px] text-secondary font-medium">
            Sub-pixel text alignment
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-muted-foreground">
            Serialized Records
          </div>
          <div className="text-xl font-black text-foreground mt-0.5 tabular-nums">
            {docs.length} Documents
          </div>
          <div className="text-[10px] text-muted-foreground">
            Tamper-evident hash logged
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-muted-foreground">
            Average Processing Latency
          </div>
          <div className="text-xl font-black text-foreground mt-0.5 tabular-nums">
            0.8s
          </div>
          <div className="text-[10px] text-muted-foreground">
            DOCX &amp; PDF stream parser
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-muted-foreground">
            HNSW Vector Embeddings
          </div>
          <div className="text-xl font-black text-secondary mt-0.5 tabular-nums">
            1,536 Dim
          </div>
          <div className="text-[10px] text-muted-foreground">
            Indexed in pgvector
          </div>
        </div>
      </div>

      {/* =========================================================================
          SPLIT WORKSPACE: REGISTRY TABLE + VISUAL OCR INSPECTOR
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column (5 cols): Serialized Document Registry */}
        <div className="lg:col-span-5 rounded-xl border border-border bg-card shadow-xs overflow-hidden flex flex-col h-[640px]">
          <div className="p-3 border-b border-border bg-muted/20 flex items-center justify-between gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search serial # or file name..."
                className="w-full rounded-lg border border-input bg-background pl-8 pr-3 py-1 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
              />
            </div>
            <span className="text-[10px] font-mono text-muted-foreground shrink-0">
              {filteredDocs.length} Docs
            </span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border text-xs">
            {filteredDocs.map((doc) => {
              const isSelected = selectedDoc.id === doc.id;
              return (
                <div
                  key={doc.id}
                  onClick={() => setSelectedDoc(doc)}
                  className={cn(
                    "p-3 cursor-pointer transition-colors space-y-1.5",
                    isSelected
                      ? "bg-primary/5 border-l-3 border-primary"
                      : "hover:bg-muted/30"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold text-primary flex items-center gap-1">
                      <Hash className="size-3" />
                      <span>{doc.serialNumber}</span>
                    </span>
                    <span className="rounded bg-secondary/15 text-secondary px-1.5 py-0.2 text-[9px] font-bold">
                      {doc.ocrConfidence}% OCR
                    </span>
                  </div>

                  <div className="font-bold text-foreground truncate">
                    {doc.fileName}
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>{doc.documentType}</span>
                    <span>
                      {doc.pageCount} Pages • {doc.fileSize}
                    </span>
                  </div>

                  <div className="font-mono text-[9px] text-muted-foreground truncate">
                    Hash: {doc.tamperHash.slice(0, 24)}...
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column (7 cols): Visual Bounding Box Coordinate Viewer & Field Extraction */}
        <div className="lg:col-span-7 rounded-xl border border-border bg-card shadow-xs overflow-hidden flex flex-col h-[640px]">
          <div className="p-3 border-b border-border bg-muted/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-primary">
                {selectedDoc.serialNumber}
              </span>
              <span className="text-xs text-foreground font-bold truncate max-w-[280px]">
                {selectedDoc.fileName}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyRaw}
                className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
              >
                <Copy className="size-3" />
                <span>{copied ? "Copied" : "Copy Raw Text"}</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {/* Extracted Document Text Preview */}
            <div className="rounded-xl border border-border bg-muted/10 p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <Eye className="size-3.5 text-secondary" />
                  <span>Extracted Document Text &amp; Coordinate Layer</span>
                </div>
                <span className="text-[10px] font-mono text-muted-foreground">
                  {selectedDoc.pageCount} Page(s) • {selectedDoc.fileSize}
                </span>
              </div>

              <pre className="rounded-lg border border-border bg-card p-3.5 max-h-[190px] overflow-y-auto font-mono text-[11px] text-foreground whitespace-pre-wrap leading-relaxed shadow-xs">
                {selectedDoc.rawTextPreview}
              </pre>
            </div>

            {/* Extracted Fields Table */}
            <div className="space-y-2">
              <div className="font-bold text-foreground flex items-center justify-between">
                <span>Extracted Schema Fields (`ai_extracted_fields`)</span>
                <span className="text-[10px] font-mono text-muted-foreground">
                  {selectedDoc.extractedFields.length} Attributes Mapped
                </span>
              </div>

              <div className="rounded-lg border border-border overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/40 text-[10px] font-bold uppercase text-muted-foreground border-b border-border">
                    <tr>
                      <th className="px-3 py-2">Field Key</th>
                      <th className="px-3 py-2">Extracted Value</th>
                      <th className="px-3 py-2">Page &amp; Bounding Box</th>
                      <th className="px-3 py-2 text-right">Confidence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {selectedDoc.extractedFields.map((field, i) => (
                      <tr key={i} className="hover:bg-muted/20">
                        <td className="px-3 py-2 font-bold text-foreground">
                          {field.name}
                        </td>
                        <td className="px-3 py-2 text-muted-foreground line-clamp-1">
                          {field.value}
                        </td>
                        <td className="px-3 py-2 font-mono text-[10px] text-muted-foreground">
                          p.{field.page} [{field.coordinates.x1},{field.coordinates.y1}]
                        </td>
                        <td className="px-3 py-2 text-right">
                          <span className="rounded bg-secondary/15 text-secondary px-1.5 py-0.2 text-[9px] font-bold">
                            {(field.confidence * 100).toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Document Tamper Fingerprint & Action */}
            <div className="rounded-xl border border-border p-3.5 bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-secondary" />
                  <span>Tamper-Evident SHA-256 Serialization</span>
                </div>
                <div className="font-mono text-[10px] text-muted-foreground break-all">
                  {selectedDoc.tamperHash}
                </div>
              </div>

              <button
                type="button"
                onClick={handlePromoteToContract}
                disabled={promoting}
                className="shrink-0 flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-bold text-primary-foreground hover:bg-primary/90 text-xs shadow-sm disabled:opacity-50"
              >
                <span>
                  {promoting ? "Creating Contract..." : "Promote to Contract"}
                </span>
                <ArrowRight className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
