"use client";

import * as React from "react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Heading1,
  Heading2,
  ImagePlus,
  Trash2,
  FileText,
  Undo2,
  Redo2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface ContractWysiwygEditorProps {
  value: string;
  onChange: (htmlOrText: string) => void;
  logoUrl?: string;
  onLogoChange?: (logoDataUrl: string) => void;
  companyName?: string;
  contractNumber?: string;
  placeholder?: string;
  minHeight?: string;
  showVariablePills?: boolean;
}

/**
 * Converts plain text (if not already HTML) into clean semantic HTML paragraphs and headings
 * so templates and parsed documents render like a formatted Word document.
 */
export function normalizeToEditorHtml(input: string): string {
  if (!input || !input.trim()) return "";
  if (/<\/?(p|h1|h2|h3|h4|ul|ol|li|div|strong|em|u|s|table|br)\b/i.test(input)) {
    return input;
  }
  return input
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "<p><br/></p>";
      if (/^(MASTER AGREEMENT|CONTRACT AGREEMENT|SERVICE AGREEMENT|NON-DISCLOSURE)/i.test(trimmed)) {
        return `<h2><strong>${trimmed}</strong></h2>`;
      }
      if (/^(\d+\.\s+[A-Z\s&,-]{4,}|SECTION\s+\d+|CLAUSE\s+\d+|SCHEDULE\s+\d+)/.test(trimmed)) {
        return `<h3><strong>${trimmed}</strong></h3>`;
      }
      return `<p>${trimmed}</p>`;
    })
    .join("");
}

export function ContractWysiwygEditor({
  value,
  onChange,
  logoUrl: externalLogoUrl,
  onLogoChange,
  companyName = "Mkataba Pan-African Holdings Ltd",
  contractNumber,
  placeholder = "Start typing contract clauses, headings, and commercial terms...",
  minHeight = "360px",
  showVariablePills = false,
}: ContractWysiwygEditorProps) {
  const editorRef = React.useRef<HTMLDivElement | null>(null);
  const logoInputRef = React.useRef<HTMLInputElement | null>(null);
  const lastEmittedRef = React.useRef<string>("");
  const [logoDataUrl, setLogoDataUrl] = React.useState<string>(externalLogoUrl || "");

  // Load persisted company logo on mount
  React.useEffect(() => {
    if (externalLogoUrl !== undefined && externalLogoUrl !== "") {
      setLogoDataUrl(externalLogoUrl);
      return;
    }
    try {
      const saved = localStorage.getItem("mkataba_company_logo");
      if (saved) setLogoDataUrl(saved);
    } catch {
      // Ignore
    }
  }, [externalLogoUrl]);

  // Sync external `value` changes into contentEditable without resetting cursor during user typing
  React.useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (value === lastEmittedRef.current) return;
    const normalized = normalizeToEditorHtml(value);
    if (el.innerHTML !== normalized) {
      el.innerHTML = normalized;
      lastEmittedRef.current = value;
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const html = el.innerHTML;
    lastEmittedRef.current = html;
    onChange(html);
  };

  const execFormat = (command: string, arg?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, arg);
    emitChange();
  };

  const insertToken = (token: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand("insertHTML", false, `<strong>${token}</strong>&nbsp;`);
    emitChange();
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (result) {
        setLogoDataUrl(result);
        try {
          localStorage.setItem("mkataba_company_logo", result);
        } catch {
          // Ignore storage quota
        }
        onLogoChange?.(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoDataUrl("");
    try {
      localStorage.removeItem("mkataba_company_logo");
    } catch {
      // Ignore
    }
    onLogoChange?.("");
  };

  return (
    <div className="rounded-xl border border-border bg-card shadow-2xs overflow-hidden">
      {/* =====================================================================
          WORD-STYLE RICH FORMATTING TOOLBAR
         ===================================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 px-3 py-2 border-b border-border bg-muted/30">
        <div className="flex flex-wrap items-center gap-1">
          {/* Headings */}
          <button
            type="button"
            onClick={() => execFormat("formatBlock", "H2")}
            title="Document Section Title (H1/H2)"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
          >
            <Heading1 className="size-3.5" />
            <span className="hidden sm:inline">Title</span>
          </button>
          <button
            type="button"
            onClick={() => execFormat("formatBlock", "H3")}
            title="Clause Heading (H3)"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
          >
            <Heading2 className="size-3.5" />
            <span className="hidden sm:inline">Clause Header</span>
          </button>
          <button
            type="button"
            onClick={() => execFormat("formatBlock", "P")}
            title="Normal Paragraph"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <FileText className="size-3.5" />
            <span className="hidden sm:inline">Paragraph</span>
          </button>

          <div className="h-4 w-px bg-border mx-1" />

          {/* Bold, Italic, Underline, Strikethrough */}
          <button
            type="button"
            onClick={() => execFormat("bold")}
            title="Bold (Ctrl+B)"
            className="rounded-md p-1.5 text-foreground hover:bg-muted transition-colors"
          >
            <Bold className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execFormat("italic")}
            title="Italic (Ctrl+I)"
            className="rounded-md p-1.5 text-foreground hover:bg-muted transition-colors"
          >
            <Italic className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execFormat("underline")}
            title="Underline (Ctrl+U)"
            className="rounded-md p-1.5 text-foreground hover:bg-muted transition-colors"
          >
            <Underline className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execFormat("strikeThrough")}
            title="Strikethrough / Redline Cross-Out"
            className="rounded-md p-1.5 text-foreground hover:bg-muted transition-colors"
          >
            <Strikethrough className="size-3.5" />
          </button>

          <div className="h-4 w-px bg-border mx-1" />

          {/* Numbered & Bulleted Lists */}
          <button
            type="button"
            onClick={() => execFormat("insertOrderedList")}
            title="Numbered Clause List (1. 2. 3.)"
            className="rounded-md p-1.5 text-foreground hover:bg-muted transition-colors"
          >
            <ListOrdered className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execFormat("insertUnorderedList")}
            title="Bulleted Sub-Clause List"
            className="rounded-md p-1.5 text-foreground hover:bg-muted transition-colors"
          >
            <List className="size-3.5" />
          </button>

          <div className="h-4 w-px bg-border mx-1" />

          {/* Alignment */}
          <button
            type="button"
            onClick={() => execFormat("justifyLeft")}
            title="Align Left"
            className="rounded-md p-1.5 text-foreground hover:bg-muted transition-colors"
          >
            <AlignLeft className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execFormat("justifyCenter")}
            title="Align Center"
            className="rounded-md p-1.5 text-foreground hover:bg-muted transition-colors"
          >
            <AlignCenter className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execFormat("justifyRight")}
            title="Align Right"
            className="rounded-md p-1.5 text-foreground hover:bg-muted transition-colors"
          >
            <AlignRight className="size-3.5" />
          </button>

          <div className="h-4 w-px bg-border mx-1" />

          {/* Undo / Redo */}
          <button
            type="button"
            onClick={() => execFormat("undo")}
            title="Undo"
            className="rounded-md p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <Undo2 className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execFormat("redo")}
            title="Redo"
            className="rounded-md p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <Redo2 className="size-3.5" />
          </button>
        </div>

        {/* Company Logo Upload Controls */}
        <div className="flex items-center gap-1.5">
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/svg+xml,image/webp"
            onChange={handleLogoFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-muted transition-colors"
          >
            <ImagePlus className="size-3.5 text-muted-foreground" />
            <span>{logoDataUrl ? "Change Company Logo" : "Add Company Logo"}</span>
          </button>
          {logoDataUrl && (
            <button
              type="button"
              onClick={handleRemoveLogo}
              title="Remove Company Logo"
              className="rounded-lg border border-border bg-background p-1 text-muted-foreground hover:text-destructive transition-colors"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Optional Variable Placeholder Pills for Template Designers */}
      {showVariablePills && (
        <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 border-b border-border bg-muted/15 text-[11px]">
          <span className="font-semibold text-muted-foreground mr-1">
            Insert Dynamic Field:
          </span>
          {[
            "{{CONTRACT_NUMBER}}",
            "{{COUNTERPARTY_NAME}}",
            "{{COMPANY_NAME}}",
            "{{EFFECTIVE_DATE}}",
            "{{EXPIRATION_DATE}}",
            "{{CONTRACT_VALUE}}",
            "{{GOVERNING_LAW}}",
            "{{PAYMENT_TERMS}}",
          ].map((tok) => (
            <button
              key={tok}
              type="button"
              onClick={() => insertToken(tok)}
              className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10px] font-semibold text-foreground hover:bg-muted transition-colors"
            >
              {tok}
            </button>
          ))}
        </div>
      )}

      {/* =====================================================================
          WORD DOCUMENT PAGE CANVAS WITH CORPORATE LETTERHEAD & LOGO
         ===================================================================== */}
      <div className="bg-muted/20 p-3 sm:p-5">
        <div className="mx-auto max-w-4xl rounded-lg border border-border bg-background shadow-xs overflow-hidden">
          {/* Document Letterhead Header */}
          <div className="flex items-center justify-between gap-4 border-b-2 border-foreground/80 px-6 py-4 bg-card/50">
            <div className="flex items-center gap-3">
              {logoDataUrl ? (
                <img
                  src={logoDataUrl}
                  alt="Company Logo"
                  className="max-h-11 max-w-[160px] object-contain"
                />
              ) : (
                <div className="flex size-9 items-center justify-center rounded-lg bg-foreground text-background font-bold text-xs tracking-wider">
                  MKT
                </div>
              )}
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-foreground">
                  {companyName}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  Official Corporate Legal Instrument &amp; Commercial Agreement
                </div>
              </div>
            </div>

            {contractNumber && (
              <div className="text-right font-mono text-[11px] text-muted-foreground">
                <div className="font-bold text-foreground">{contractNumber}</div>
                <div className="text-[10px]">Verified Template Canvas</div>
              </div>
            )}
          </div>

          {/* Editable Word-Style Content Area */}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={emitChange}
            onBlur={emitChange}
            data-placeholder={placeholder}
            style={{ minHeight }}
            className={cn(
              "w-full px-6 py-5 text-xs sm:text-sm text-foreground leading-relaxed outline-none",
              "[&_h1]:text-lg [&_h1]:font-bold [&_h1]:mt-4 [&_h1]:mb-2",
              "[&_h2]:text-base [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:uppercase",
              "[&_h3]:text-sm [&_h3]:font-bold [&_h3]:mt-3.5 [&_h3]:mb-1.5 [&_h3]:border-b [&_h3]:border-border/60 [&_h3]:pb-1",
              "[&_p]:my-1.5",
              "[&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-2",
              "[&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-2",
              "[&_li]:my-0.5"
            )}
          />
        </div>
      </div>
    </div>
  );
}
