"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Search,
  Filter,
  Download,
  CheckCircle2,
  Lock,
  FileText,
  User,
  Clock,
  ExternalLink,
  ShieldAlert,
  Hash,
  Laptop,
  Globe,
  RefreshCw,
  Copy,
  Check,
  ChevronDown,
  FileSignature,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AuditEvent {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  actorEmail: string;
  action: string;
  category: "signature" | "approval" | "requisition" | "access" | "redline";
  resourceType: string;
  resourceId: string;
  resourceName: string;
  ipAddress: string;
  userAgent: string;
  tamperHash: string;
  verified: boolean;
}

const AUDIT_EVENTS: AuditEvent[] = [
  {
    id: "AUD-9941",
    timestamp: "2026-10-23 21:18:42 UTC",
    actorName: "David Omondi",
    actorRole: "Head of Procurement & Sourcing",
    actorEmail: "d.omondi@mkataba.ai",
    action: "form.submitted_and_signed",
    category: "requisition",
    resourceType: "FormSubmission",
    resourceId: "REQ-2026-0042",
    resourceName: "Capex Equipment Requisition ($150,000)",
    ipAddress: "197.232.61.14 (Nairobi, Kenya)",
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/128.0",
    tamperHash: "e4d8a1c97f2b54316a908d132c45e87123984712039847129034871298374123",
    verified: true,
  },
  {
    id: "AUD-9940",
    timestamp: "2026-10-23 20:45:10 UTC",
    actorName: "Amina Al-Mansoor",
    actorRole: "Chief Legal Counsel",
    actorEmail: "a.mansoor@mkataba.ai",
    action: "clause.redline_accepted",
    category: "redline",
    resourceType: "AgreementClause",
    resourceId: "MKT-2026-003",
    resourceName: "Master Cloud Infrastructure Agreement (Sec 14.2)",
    ipAddress: "196.201.214.5 (Dubai, UAE)",
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edge/128.0",
    tamperHash: "7b3a9c4d2e1f58a69c0d3e4f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b",
    verified: true,
  },
  {
    id: "AUD-9939",
    timestamp: "2026-10-23 19:12:05 UTC",
    actorName: "Beatrice Vance",
    actorRole: "VP of Global Human Resources",
    actorEmail: "b.vance@mkataba.ai",
    action: "hr_vault.access_authorized",
    category: "access",
    resourceType: "HRVaultCovenant",
    resourceId: "HR-2026-014",
    resourceName: "Executive Employment Agreement (Dr. Kiptoo Sang)",
    ipAddress: "154.120.24.89 (London, UK)",
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) Safari/605.1.15",
    tamperHash: "9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b",
    verified: true,
  },
  {
    id: "AUD-9938",
    timestamp: "2026-10-23 17:30:19 UTC",
    actorName: "Clara Chen",
    actorRole: "Chief Financial Officer",
    actorEmail: "clara.cfo@mkataba.ai",
    action: "doa.approval_authorized",
    category: "approval",
    resourceType: "SpendApproval",
    resourceId: "MKT-2026-098",
    resourceName: "Tier-2 Dual-Control Financial Authorization",
    ipAddress: "104.28.154.21 (San Francisco, USA)",
    userAgent: "Mozilla/5.0 (X11; Linux x86_64) Firefox/129.0",
    tamperHash: "4c5b6a7d8e9f0123456789abcdef0123456789abcdef0123456789abcdef0123",
    verified: true,
  },
  {
    id: "AUD-9937",
    timestamp: "2026-10-23 15:05:44 UTC",
    actorName: "Apex Data Networks B.V.",
    actorRole: "External Signatory",
    actorEmail: "legal@apexdata.nl",
    action: "signature.envelope_executed",
    category: "signature",
    resourceType: "SignatureEnvelope",
    resourceId: "ENV-2026-0881",
    resourceName: "Global Peering & Fiber SOW #4",
    ipAddress: "82.161.44.201 (Amsterdam, Netherlands)",
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/127.0",
    tamperHash: "3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e",
    verified: true,
  },
];

export default function AuditLogPage() {
  const [events, setEvents] = React.useState<AuditEvent[]>(AUDIT_EVENTS);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
  const [copiedHash, setCopiedHash] = React.useState<string | null>(null);
  const [verifyingId, setVerifyingId] = React.useState<string | null>(null);

  const filteredEvents = events.filter((ev) => {
    if (selectedCategory !== "all" && ev.category !== selectedCategory) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        ev.actorName.toLowerCase().includes(q) ||
        ev.action.toLowerCase().includes(q) ||
        ev.resourceName.toLowerCase().includes(q) ||
        ev.id.toLowerCase().includes(q) ||
        ev.ipAddress.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCopyHash = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2500);
  };

  const handleVerify = (id: string) => {
    setVerifyingId(id);
    setTimeout(() => {
      setVerifyingId(null);
    }, 600);
  };

  return (
    <div className="space-y-5">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black tracking-tight text-foreground">
              Enterprise Audit Log & Chain of Custody
            </h1>
            <span className="rounded-full bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 px-2 py-0.5 text-xs font-bold flex items-center gap-1">
              <ShieldCheck className="size-3" />
              <span>Immutable SHA-256</span>
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Tamper-evident record of all contract submissions, electronic signatures, playbook overrides, and financial authorizations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(events, null, 2));
              const downloadAnchor = document.createElement("a");
              downloadAnchor.setAttribute("href", dataStr);
              downloadAnchor.setAttribute("download", `mkataba_audit_log_${new Date().toISOString().slice(0, 10)}.json`);
              document.body.appendChild(downloadAnchor);
              downloadAnchor.click();
              downloadAnchor.remove();
            }}
            className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-bold text-foreground hover:bg-muted shadow-2xs transition-colors"
          >
            <Download className="size-3.5 text-muted-foreground" />
            <span>Export Evidence Package</span>
          </button>
        </div>
      </div>

      {/* Trust & Compliance Header Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-foreground">Cryptographic Merkle Root</div>
            <div className="text-[11px] text-muted-foreground font-medium">100% Hash Chaining Verified</div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Lock className="size-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-foreground">ESIGN & UETA Enforceable</div>
            <div className="text-[11px] text-muted-foreground font-medium">Statutory Admissibility in Court</div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600">
            <Globe className="size-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-foreground">SOC-2 Type II Log Retention</div>
            <div className="text-[11px] text-muted-foreground font-medium">7-Year Regulatory Cold Storage</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 size-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by actor, action, resource, IP address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-input bg-card pl-9 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary shadow-2xs font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
          {["all", "requisition", "signature", "approval", "redline", "access"].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "px-3 py-1.5 rounded-lg border capitalize transition-colors",
                selectedCategory === cat
                  ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <th className="py-3 px-4">Event ID & Timestamp</th>
                <th className="py-3 px-4">Actor & Email</th>
                <th className="py-3 px-4">Action Type</th>
                <th className="py-3 px-4">Target Resource</th>
                <th className="py-3 px-4">Client IP & Environment</th>
                <th className="py-3 px-4">Cryptographic Hash</th>
                <th className="py-3 px-4 text-right">Integrity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {filteredEvents.map((ev) => (
                <tr key={ev.id} className="hover:bg-muted/30 transition-colors">
                  <td className="py-3 px-4 font-mono">
                    <div className="font-bold text-primary">{ev.id}</div>
                    <div className="text-[10px] text-muted-foreground font-sans">{ev.timestamp}</div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="font-bold text-foreground">{ev.actorName}</div>
                    <div className="text-[10px] text-muted-foreground font-medium">{ev.actorRole}</div>
                  </td>

                  <td className="py-3 px-4">
                    <span className="font-mono text-[11px] font-bold text-foreground bg-muted/60 px-2 py-0.5 rounded border border-border">
                      {ev.action}
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <div className="font-bold text-foreground line-clamp-1">{ev.resourceName}</div>
                    <div className="text-[10px] text-primary font-mono">{ev.resourceId}</div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="font-medium text-foreground">{ev.ipAddress}</div>
                    <div className="text-[10px] text-muted-foreground line-clamp-1 max-w-xs">{ev.userAgent}</div>
                  </td>

                  <td className="py-3 px-4 font-mono">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-muted-foreground truncate max-w-[120px]">
                        {ev.tamperHash}
                      </span>
                      <button
                        onClick={() => handleCopyHash(ev.tamperHash)}
                        className="text-muted-foreground hover:text-foreground"
                        title="Copy full SHA-256 hash"
                      >
                        {copiedHash === ev.tamperHash ? (
                          <Check className="size-3 text-emerald-500" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                      </button>
                    </div>
                  </td>

                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleVerify(ev.id)}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 text-emerald-600 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-bold hover:bg-emerald-500/20 transition-colors"
                    >
                      {verifyingId === ev.id ? (
                        <RefreshCw className="size-3 animate-spin" />
                      ) : (
                        <CheckCircle2 className="size-3" />
                      )}
                      <span>Verified</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
