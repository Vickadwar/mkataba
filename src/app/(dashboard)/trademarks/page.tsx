"use client";

import * as React from "react";
import Link from "next/link";
import {
  Copyright,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Globe2,
  Scale,
  Calendar,
  AlertTriangle,
  ExternalLink,
  ShieldCheck,
  FileText,
  X,
} from "lucide-react";
import { MOCK_TRADEMARKS, TrademarkRecord } from "@/lib/mock-data";
import { ModernDatePicker } from "@/components/ui/modern-date-picker";
import { cn } from "@/lib/utils";

export default function TrademarksPage() {
  const [trademarksList, setTrademarksList] = React.useState<TrademarkRecord[]>(MOCK_TRADEMARKS);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [newModalOpen, setNewModalOpen] = React.useState(false);
  const [renewalDate, setRenewalDate] = React.useState("2036-04-20");

  const filteredTrademarks = React.useMemo(() => {
    return trademarksList.filter(
      (tm) =>
        tm.markName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tm.registrationNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tm.jurisdiction.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [trademarksList, searchQuery]);

  return (
    <div className="w-full space-y-4 pb-8 animate-in fade-in duration-300">
      {/* =========================================================================
          PAGE HEADER
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Copyright className="size-5 text-secondary" />
              <span>Intellectual Property & Trademarks Portfolio</span>
            </h1>
            <span className="rounded-full bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5 text-[11px] font-medium">
              Global IP Registry
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Monitor international trademark registrations, Nice Classification classes, and 10-year statutory renewal cutoffs.
          </p>
        </div>

        <button
          onClick={() => setNewModalOpen(true)}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary/90 transition-all self-start sm:self-auto"
        >
          <Plus className="size-3.5" />
          <span>Register New Trademark</span>
        </button>
      </div>

      {/* =========================================================================
          TRADEMARK METRICS
         ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-muted-foreground">Active Registered Marks</div>
          <div className="text-xl font-black text-foreground mt-0.5 tabular-nums">3 Protected</div>
          <div className="text-[10px] text-secondary font-medium">100% in good standing</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-muted-foreground">International Registries</div>
          <div className="text-xl font-black text-foreground mt-0.5 tabular-nums">3 Jurisdictions</div>
          <div className="text-[10px] text-muted-foreground">USPTO, EUIPO, KIPI</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-muted-foreground">Statutory Renewal Cycle</div>
          <div className="text-xl font-black text-foreground mt-0.5 tabular-nums">10 Years</div>
          <div className="text-[10px] text-muted-foreground">Automated notice triggers</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-muted-foreground">Oppositions / Challenges</div>
          <div className="text-xl font-black text-secondary mt-0.5 tabular-nums">Zero Active</div>
          <div className="text-[10px] text-muted-foreground">Clean title clearance</div>
        </div>
      </div>

      {/* =========================================================================
          TRADEMARKS REGISTRY TABLE
         ========================================================================= */}
      <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="p-3 border-b border-border bg-muted/20 flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by mark name, registration #, or jurisdiction..."
              className="w-full rounded-lg border border-input bg-background pl-8 pr-3 py-1 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
            />
          </div>
          <span className="text-[10px] font-mono text-muted-foreground">
            {filteredTrademarks.length} Assets Registered
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 text-[10px] font-bold uppercase text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-2.5">Trademark Name & Type</th>
                <th className="px-4 py-2.5">Registration & App #</th>
                <th className="px-4 py-2.5">Registry Jurisdiction</th>
                <th className="px-4 py-2.5">Nice Classification Classes</th>
                <th className="px-4 py-2.5">10-Year Renewal Deadline</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredTrademarks.map((tm) => (
                <tr key={tm.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-bold text-foreground text-xs">{tm.markName}</div>
                    <div className="text-[10px] text-muted-foreground capitalize">
                      {tm.markType.replace("_", " ")}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-foreground font-semibold">
                    <div>{tm.registrationNumber}</div>
                    <div className="text-[10px] text-muted-foreground">App: {tm.applicationNumber}</div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    <div className="font-medium text-foreground">{tm.jurisdiction}</div>
                    <div className="text-[10px]">{tm.attorneyOfRecord}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="space-y-0.5">
                      {tm.niceClasses.map((cls, i) => (
                        <div key={i} className="text-[10px] font-mono text-muted-foreground">
                          {cls}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-foreground">{tm.renewalDate}</div>
                    <div className="text-[10px] text-secondary font-medium">
                      {tm.daysToRenewal} days remaining
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-secondary/15 text-secondary px-2 py-0.5 text-[9px] font-bold uppercase">
                      {tm.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* =========================================================================
          NEW TRADEMARK MODAL
         ========================================================================= */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-sm font-bold text-foreground">Register Trademark Asset</h3>
                <p className="text-[11px] text-muted-foreground">
                  Logged in `src/db/schema/ip.ts`.
                </p>
              </div>
              <button
                onClick={() => setNewModalOpen(false)}
                className="rounded p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-medium text-foreground block mb-1">Trademark Name / Wordmark</label>
                <input
                  type="text"
                  placeholder="e.g. MKATABA"
                  className="w-full rounded-lg border border-input bg-background px-3 py-1.5 text-foreground outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-medium text-foreground block mb-1">Registration #</label>
                  <input
                    type="text"
                    placeholder="KE/T/..."
                    className="w-full rounded-lg border border-input bg-background px-3 py-1.5 text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="font-medium text-foreground block mb-1">Jurisdiction</label>
                  <select className="w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-foreground outline-none focus:border-primary">
                    <option value="KE">Kenya (KIPI)</option>
                    <option value="US">United States (USPTO)</option>
                    <option value="EU">European Union (EUIPO)</option>
                    <option value="UK">United Kingdom (UKIPO)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-medium text-foreground block mb-1">Nice Classification Classes</label>
                <input
                  type="text"
                  placeholder="Class 9 (Software), Class 42 (Cloud SaaS)"
                  className="w-full rounded-lg border border-input bg-background px-3 py-1.5 text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="font-medium text-foreground block mb-1">10-Year Statutory Renewal Date</label>
                <ModernDatePicker
                  value={renewalDate}
                  onChange={setRenewalDate}
                  showTermPresets
                  size="compact"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <button
                onClick={() => setNewModalOpen(false)}
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={() => setNewModalOpen(false)}
                className="rounded-lg bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90"
              >
                Save Trademark
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
