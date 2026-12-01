"use client";

import * as React from "react";
import Link from "next/link";
import { Globe, Building2, Plus, Search } from "lucide-react";
import {
  PageHeader,
  MetricStrip,
  StatusPill,
} from "@/components/ui/compact-primitives";
import type { OrgSubRow, OrgDeptRow } from "../departments-client";

export function SubsidiariesClient({
  initialData,
}: {
  initialData: {
    holdingName: string;
    departments: OrgDeptRow[];
    subsidiaries: OrgSubRow[];
  };
}) {
  const { subsidiaries, departments } = initialData;
  const [searchQuery, setSearchQuery] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subsidiaries.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q) ||
        s.currency.toLowerCase().includes(q) ||
        s.registrationNumber.toLowerCase().includes(q)
    );
  }, [subsidiaries, searchQuery]);

  const currencies = Array.from(new Set(subsidiaries.map((s) => s.currency).filter(Boolean)));

  return (
    <div className="w-full space-y-4 pb-8">
      <PageHeader
        title="Operating Subsidiaries"
        count={`${subsidiaries.length} entities`}
        subtitle="Registered group legal entities, tax identifiers, and statutory base currencies."
        actions={
          <>
            <Link
              href="/departments"
              className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted/60"
            >
              <Building2 className="size-3.5 text-primary" />
              <span>Departments ({departments.length})</span>
            </Link>
            <Link
              href="/departments/subsidiaries/new"
              className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 shadow-2xs"
            >
              <Plus className="size-3.5" />
              <span>Register Legal Entity</span>
            </Link>
          </>
        }
      />

      <MetricStrip
        items={[
          { label: "Legal Entities", value: subsidiaries.length, subtext: "Active operating companies" },
          { label: "Base Currencies", value: currencies.length, subtext: currencies.join(", ") || "KES", tone: "primary" },
          { label: "Departments", value: departments.length, subtext: "Across all entities" },
          {
            label: "Active Contracts",
            value: subsidiaries.reduce((s, e) => s + e.activeContractsCount, 0),
            subtext: "Entity-scoped agreements",
            tone: "success",
          },
        ]}
      />

      <div className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)] overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 border-b border-border">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search entities, country, currency..."
              className="w-full h-8 rounded-lg border border-border bg-background/60 pl-8 pr-3 text-[12px] outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-[11px] font-medium text-muted-foreground">
                <th className="px-4 py-2.5">Operating Entity</th>
                <th className="px-3 py-2.5">Country</th>
                <th className="px-3 py-2.5">Currency</th>
                <th className="px-3 py-2.5">Reg # / Tax PIN</th>
                <th className="px-3 py-2.5 text-center">Contracts</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[12px] text-muted-foreground">
                    No operating subsidiaries found.
                  </td>
                </tr>
              ) : (
                filtered.map((sub) => (
                  <tr key={sub.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <Globe className="size-3.5" />
                        </div>
                        <div className="text-[12.5px] font-medium text-foreground">{sub.name}</div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-[12px] text-foreground">{sub.country}</td>
                    <td className="px-3 py-2.5">
                      <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] font-medium text-foreground">
                        {sub.currency}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-muted-foreground">
                      {sub.registrationNumber} • {sub.taxPin}
                    </td>
                    <td className="px-3 py-2.5 text-center text-[12px] font-medium text-foreground tabular-nums">
                      {sub.activeContractsCount}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusPill label="Active" tone="success" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
