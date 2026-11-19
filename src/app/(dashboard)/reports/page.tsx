"use client";

import * as React from "react";
import {
  BarChart3,
  TrendingUp,
  Download,
  Calendar,
  DollarSign,
  Clock,
  ShieldCheck,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Building,
  Filter,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function ReportsPage() {
  const [timeRange, setTimeRange] = React.useState("ytd");

  return (
    <div className="space-y-5">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black tracking-tight text-foreground">
              Executive Contract Intelligence & Reports
            </h1>
            <span className="rounded-full bg-primary/15 text-primary border border-primary/30 px-2 py-0.5 text-xs font-bold">
              Real-Time BI
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Holistic insights into committed supplier spend, turnaround velocity, playbook risk exposure, and renewal deadlines.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="rounded-xl border border-input bg-card px-3 py-1.5 text-xs font-semibold text-foreground outline-none shadow-2xs"
          >
            <option value="q1">Q1 2026</option>
            <option value="q2">Q2 2026</option>
            <option value="ytd">Year-to-Date (2026)</option>
            <option value="all">Trailing 12 Months</option>
          </select>

          <button
            onClick={() => {
              window.print();
            }}
            className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-bold text-foreground hover:bg-muted shadow-2xs transition-colors"
          >
            <Download className="size-3.5 text-muted-foreground" />
            <span>Download PDF / CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-xs">
          <div className="text-xs font-bold text-muted-foreground">Portfolio Value Tracked</div>
          <div className="text-2xl font-black text-foreground">KES 6,240,000,000</div>
          <div className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
            <ArrowUpRight className="size-3" />
            <span>+14.2% vs prior quarter</span>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-xs">
          <div className="text-xs font-bold text-muted-foreground">Average Cycle Velocity</div>
          <div className="text-2xl font-black text-foreground">3.5 Days</div>
          <div className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
            <ArrowDownRight className="size-3" />
            <span>75% faster than 14-day benchmark</span>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-xs">
          <div className="text-xs font-bold text-muted-foreground">Playbook Match Rate</div>
          <div className="text-2xl font-black text-primary">98.5%</div>
          <div className="text-[11px] font-medium text-muted-foreground">
            Standard fallback enforcement
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-xs">
          <div className="text-xs font-bold text-muted-foreground">Renewals Guarded</div>
          <div className="text-2xl font-black text-emerald-600">Zero Missed</div>
          <div className="text-[11px] font-medium text-muted-foreground">
            100% notice cutoffs met on time
          </div>
        </div>
      </div>

      {/* Analytics Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Spend by Department */}
        <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Committed Contract Spend by Department
              </h2>
              <span className="text-[11px] text-muted-foreground">
                Active commercial obligations under management
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-primary">
              KES 6.24B Total
            </span>
          </div>

          <div className="space-y-3 pt-1">
            {[
              { dept: "Engineering & IT Infrastructure", spend: "KES 2,760,000,000", pct: 44, color: "bg-primary" },
              { dept: "Operations & Facilities (Capex)", spend: "KES 1,840,000,000", pct: 29, color: "bg-sky-500" },
              { dept: "Legal & Professional Services", spend: "KES 790,000,000", pct: 13, color: "bg-blue-700" },
              { dept: "Commercial Sales & Channel", spend: "KES 560,000,000", pct: 9, color: "bg-emerald-500" },
              { dept: "Human Resources & Talent", spend: "KES 290,000,000", pct: 5, color: "bg-amber-500" },
            ].map((item) => (
              <div key={item.dept} className="space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">{item.dept}</span>
                  <span className="font-bold text-foreground">{item.spend} ({item.pct}%)</span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className={cn("h-full rounded-full", item.color)}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Turnaround Velocity by Contract Type */}
        <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Turnaround Velocity by Contract Type
              </h2>
              <span className="text-[11px] text-muted-foreground">
                Median days from intake requisition to execution
              </span>
            </div>
            <Clock className="size-4 text-muted-foreground" />
          </div>

          <div className="space-y-3 pt-1 text-xs">
            {[
              { type: "Mutual NDAs & Confidentiality", days: "0.5 Days", status: "Instant 1-Click" },
              { type: "Executive Employment Covenants", days: "2.1 Days", status: "HR Verified" },
              { type: "Software Orders & SaaS Addendums", days: "2.8 Days", status: "Sales Automated" },
              { type: "Master Services Agreements (MSA)", days: "4.2 Days", status: "Playbook Verified" },
              { type: "Complex Civil Works & Subcontracts", days: "6.8 Days", status: "Multi-Tier Approval" },
            ].map((row) => (
              <div
                key={row.type}
                className="p-2.5 rounded-xl border border-border bg-muted/20 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-foreground">{row.type}</div>
                  <span className="text-[10px] text-muted-foreground">{row.status}</span>
                </div>
                <span className="font-mono font-bold text-primary">{row.days}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
