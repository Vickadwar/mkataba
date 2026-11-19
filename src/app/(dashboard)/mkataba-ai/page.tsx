"use client";

import * as React from "react";
import Link from "next/link";
import {
  Sparkles,
  Send,
  Paperclip,
  Check,
  AlertTriangle,
  ShieldCheck,
  Scale,
  FileText,
  Building2,
  RefreshCw,
  Copy,
  ChevronDown,
  ArrowRight,
  ThumbsUp,
  ThumbsDown,
  FileCheck2,
} from "lucide-react";
import {
  MOCK_AI_CONVERSATION,
  AIChatMessage,
  MOCK_AGREEMENTS,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export default function MkatabaAIPage() {
  const [messages, setMessages] = React.useState<AIChatMessage[]>(MOCK_AI_CONVERSATION);
  const [inputPrompt, setInputPrompt] = React.useState("");
  const [selectedContractId, setSelectedContractId] = React.useState("agr-104"); // Apex Data Networks
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [redlineApplied, setRedlineApplied] = React.useState(false);

  const selectedContract = React.useMemo(() => {
    return (
      MOCK_AGREEMENTS.find((a) => a.id === selectedContractId) ||
      MOCK_AGREEMENTS[0]
    );
  }, [selectedContractId]);

  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputPrompt.trim()) return;

    const userMsg: AIChatMessage = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: inputPrompt,
      timestamp: "Just now",
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt("");
    setIsAnalyzing(true);

    setTimeout(() => {
      let aiResponseText = `### 📋 Legal Analysis for ${selectedContract.title}\n\nBased on your prompt, I have evaluated the contract text and cross-referenced your **Corporate Legal Playbook**:\n\n- **Governing Law**: Governed by *${selectedContract.governingLaw}*.\n- **Risk Status**: Assessed at **${selectedContract.riskScore}/100** risk score.\n- **Clause Recommendation**: We suggest enforcing our standard 12-month trailing revenue cap to eliminate unbudgeted liability exposure.`;
      
      const assistantMsg: AIChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: "assistant",
        content: aiResponseText,
        timestamp: "Just now",
        citations: [
          {
            document: `${selectedContract.contractNumber}-executed.pdf`,
            section: "Section 14.1",
            clause: "Standard Liability Limitation",
          },
        ],
        suggestedAction: {
          label: "Apply Playbook Redline",
          action: "apply_redline",
        },
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setIsAnalyzing(false);
    }, 900);
  };

  const handleSuggestedPrompt = (promptText: string) => {
    setInputPrompt(promptText);
  };

  return (
    <div className="w-full space-y-4 pb-8 animate-in fade-in duration-300">
      {/* =========================================================================
          PAGE HEADER
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Sparkles className="size-6 text-secondary" />
              <span>Mkataba AI Legal Copilot</span>
            </h1>
            <span className="rounded-full bg-secondary/15 text-secondary border border-secondary/30 px-2.5 py-0.5 text-xs font-semibold">
              Gemini 2.5 Flash • Vector HNSW
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time clause deviation analysis, legal playbook auditing, and autonomous contract redlining.
          </p>
        </div>

        {/* Contract Selector */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-muted-foreground hidden sm:inline">
            Active Context:
          </label>
          <select
            value={selectedContractId}
            onChange={(e) => setSelectedContractId(e.target.value)}
            className="rounded-lg border border-input bg-card px-3 py-1.5 text-xs font-semibold text-foreground outline-none focus:border-primary shadow-xs"
          >
            {MOCK_AGREEMENTS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.contractNumber} - {a.counterpartyName} ({a.contractType.split(" ")[0]})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* =========================================================================
          TWO-COLUMN AI WORKSPACE
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* =======================================================================
            LEFT COLUMN (7 cols): CONVERSATIONAL LEGAL COPILOT
           ======================================================================= */}
        <div className="lg:col-span-7 rounded-2xl border border-border bg-card shadow-xs flex flex-col h-[700px] overflow-hidden">
          {/* Chat Header */}
          <div className="flex items-center justify-between p-3.5 border-b border-border bg-muted/20">
            <div className="flex items-center gap-2.5">
              <div className="flex size-7 items-center justify-center rounded-lg bg-secondary/15 text-secondary border border-secondary/30 font-bold text-xs">
                AI
              </div>
              <div>
                <div className="text-xs font-bold text-foreground">Legal Copilot Assistant</div>
                <div className="text-[10px] text-muted-foreground">
                  Grounded in corporate playbook & jurisdiction precedents
                </div>
              </div>
            </div>
            <button
              onClick={() => setMessages([MOCK_AI_CONVERSATION[0]])}
              className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
              title="Reset conversation"
            >
              <RefreshCw className="size-3" />
              <span>Reset</span>
            </button>
          </div>

          {/* Chat Message Scrollport */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs scrollbar-thin">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "flex gap-3",
                  msg.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                {msg.role === "assistant" && (
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary/15 text-secondary border border-secondary/30 font-bold text-xs">
                    AI
                  </div>
                )}

                <div
                  className={cn(
                    "rounded-2xl p-4 max-w-[85%] space-y-2 shadow-xs",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-tr-xs"
                      : "bg-muted/30 border border-border text-foreground rounded-tl-xs"
                  )}
                >
                  <div className="whitespace-pre-wrap leading-relaxed">
                    {msg.content}
                  </div>

                  {/* Citations if any */}
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-border/60 space-y-1">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Document Citations & Precedents
                      </div>
                      {msg.citations.map((cite, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-1.5 text-[11px] text-primary"
                        >
                          <FileText className="size-3 shrink-0" />
                          <span className="font-semibold">{cite.document}</span>
                          <span className="text-muted-foreground">
                            ({cite.section} - {cite.clause})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Suggested 1-click action */}
                  {msg.suggestedAction && (
                    <div className="mt-2.5 pt-2 border-t border-border/60">
                      <button
                        onClick={() => setRedlineApplied(true)}
                        disabled={redlineApplied}
                        className={cn(
                          "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold shadow-xs transition-all",
                          redlineApplied
                            ? "bg-secondary text-primary-foreground cursor-default"
                            : "bg-secondary text-secondary-foreground hover:bg-secondary/90 active:scale-95"
                        )}
                      >
                        {redlineApplied ? (
                          <>
                            <Check className="size-3.5" />
                            <span>Redline Applied to Draft</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="size-3.5" />
                            <span>{msg.suggestedAction.label}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  <div className="text-[10px] text-muted-foreground text-right pt-1">
                    {msg.timestamp}
                  </div>
                </div>

                {msg.role === "user" && (
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-primary border border-primary/30 font-bold text-xs">
                    You
                  </div>
                )}
              </div>
            ))}

            {isAnalyzing && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground py-2 animate-pulse">
                <Sparkles className="size-4 text-secondary" />
                <span>Mkataba AI is parsing vector embeddings and legal playbook rules...</span>
              </div>
            )}
          </div>

          {/* Prompt Suggestion Chips */}
          <div className="px-4 py-2 border-t border-border bg-muted/10 flex items-center gap-2 overflow-x-auto scrollbar-none text-[11px]">
            <span className="text-muted-foreground shrink-0 font-medium">Try:</span>
            {[
              "Audit liability cap against Kenya/US standard",
              "Check 30-day auto-renewal notice cutoffs",
              "Draft mutual indemnification clause",
            ].map((chip) => (
              <button
                key={chip}
                onClick={() => handleSuggestedPrompt(chip)}
                className="shrink-0 rounded-full border border-border bg-card px-2.5 py-1 text-foreground hover:border-primary/50 hover:bg-muted/40 transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Chat Input Bar */}
          <form
            onSubmit={handleSendMessage}
            className="p-3 border-t border-border bg-card flex items-center gap-2"
          >
            <button
              type="button"
              className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
              title="Attach document snippet"
            >
              <Paperclip className="size-4" />
            </button>
            <input
              type="text"
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              placeholder="Ask anything about this contract or request an AI redline..."
              className="flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none"
            />
            <button
              type="submit"
              disabled={!inputPrompt.trim() || isAnalyzing}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-all shadow-xs"
            >
              <Send className="size-3.5" />
            </button>
          </form>
        </div>

        {/* =======================================================================
            RIGHT COLUMN (5 cols): DOCUMENT INTELLIGENCE & PLAYBOOK AUDIT
           ======================================================================= */}
        <div className="lg:col-span-5 space-y-4">
          {/* AI Health Gauge Card */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                  AI Playbook Alignment Score
                </span>
                <div className="text-sm font-bold text-foreground">
                  {selectedContract.counterpartyName}
                </div>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black text-secondary tabular-nums">
                  {100 - selectedContract.riskScore}
                </span>
                <span className="text-xs font-semibold text-muted-foreground">/100</span>
              </div>
            </div>

            <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-secondary h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${100 - selectedContract.riskScore}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Risk Tier: <strong className="capitalize text-foreground">{selectedContract.riskLevel}</strong></span>
              <span>12 Playbook rules checked</span>
            </div>
          </div>

          {/* Extracted Key Terms Card */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <span className="text-xs font-bold text-foreground">
                Structured Metadata Extraction
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">
                Confidence: 99.4%
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Governing Jurisdiction</span>
                <span className="font-semibold text-foreground text-right">
                  {selectedContract.governingLaw}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Contract Term</span>
                <span className="font-semibold text-foreground">
                  {selectedContract.effectiveDate} to {selectedContract.expirationDate}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Auto-Renewal Window</span>
                <span className="font-semibold text-foreground">
                  {selectedContract.autoRenew
                    ? `Active (${selectedContract.renewalNoticeDays}d notice required)`
                    : "Non-Renewing"}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground">Committed TCV</span>
                <span className="font-semibold text-foreground">
                  {selectedContract.value > 0
                    ? `${selectedContract.currency} ${selectedContract.value.toLocaleString()}`
                    : "Non-Financial"}
                </span>
              </div>
            </div>
          </div>

          {/* Flagged Clause Deviations & Redlines */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <AlertTriangle className="size-4 text-destructive" />
                <span>Playbook Deviations</span>
              </span>
              <span className="rounded-full bg-destructive/10 text-destructive px-2 py-0.5 text-[10px] font-bold">
                1 High Severity
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              {/* Deviation Item */}
              <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 space-y-1.5">
                <div className="font-bold text-destructive flex items-center justify-between">
                  <span>Section 14.2: Unlimited Consequential Damages</span>
                  <span className="text-[10px] uppercase font-mono">High Risk</span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Draft does not disclaim loss of profits or indirect damages. Exposes company to uncapped operational transit liability.
                </p>
              </div>

              {/* Recommended Redline Diff Card */}
              <div className="rounded-xl border border-secondary/30 bg-secondary/5 p-3 space-y-2">
                <div className="font-bold text-secondary flex items-center justify-between text-xs">
                  <span>AI Recommended Playbook Clause</span>
                  <span className="text-[10px] font-mono text-muted-foreground">Standard §14</span>
                </div>
                <div className="rounded bg-background/80 p-2 text-[11px] font-mono text-muted-foreground leading-relaxed border border-border">
                  <span className="text-destructive line-through">
                    Neither party shall be limited in consequential downtime damages.
                  </span>
                  <br />
                  <span className="text-secondary font-bold">
                    + In no event shall either party be liable for any lost profits, special, incidental, or consequential damages.
                  </span>
                </div>
                <button
                  onClick={() => setRedlineApplied(!redlineApplied)}
                  className="w-full rounded-lg bg-secondary py-1.5 text-xs font-semibold text-secondary-foreground hover:bg-secondary/90 transition-all flex items-center justify-center gap-1.5"
                >
                  {redlineApplied ? (
                    <>
                      <Check className="size-3.5" />
                      <span>Clause Applied to Agreement Draft</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="size-3.5" />
                      <span>Accept & Apply Redline</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
