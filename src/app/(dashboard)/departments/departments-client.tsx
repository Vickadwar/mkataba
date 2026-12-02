"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Globe,
  Plus,
  Search,
  ChevronRight,
  Lock,
} from "lucide-react";
import {
  PageHeader,
  MetricStrip,
  UnderlineTabs,
  StatusPill,
} from "@/components/ui/compact-primitives";
import { departmentUrl } from "@/lib/clean-urls";

export interface OrgDeptRow {
  id: string;
  name: string;
  code: string;
  namingSeriesPrefix: string;
  subsidiaryId: string;
  subsidiaryName: string;
  headName: string;
  location: string;
  clearanceLevel: "standard" | "restricted";
  membersCount: number;
  contractsCount: number;
}

export interface OrgSubRow {
  id: string;
  name: string;
  shortCode: string;
  country: string;
  currency: string;
  taxPin: string;
  registrationNumber: string;
  isHolding: boolean;
  activeContractsCount: number;
  departmentsCount: number;
  headcount: number;
}

export function DepartmentsClient({
  initialData,
}: {
  initialData: {
    holdingName: string;
    departments: OrgDeptRow[];
    subsidiaries: OrgSubRow[];
  };
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState("departments");
  const [searchQuery, setSearchQuery] = React.useState("");

  const { departments, subsidiaries, holdingName } = initialData;

  const filteredDepts = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return departments.filter(
      (d) =>
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        d.subsidiaryName.toLowerCase().includes(q) ||
        d.headName.toLowerCase().includes(q)
    );
  }, [departments, searchQuery]);

  const filteredSubs = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subsidiaries.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q) ||
        s.currency.toLowerCase().includes(q) ||
        s.taxPin.toLowerCase().includes(q)
    );
  }, [subsidiaries, searchQuery]);

  const restrictedCount = departments.filter((d) => d.clearanceLevel === "restricted").length;

  return (
    <div className="w-full space-y-4 pb-8">
      <PageHeader
        title="Organization Structure"
        count={holdingName}
        subtitle="Manage operating subsidiaries, internal departments, and contract naming series."
        actions={
          <>
            <Link
              href="/departments/subsidiaries/new"
              className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted/60"
            >
              <Globe className="size-3.5 text-primary" />
              <span>Register Entity</span>
            </Link>
            <Link
              href="/departments/new"
              className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 shadow-2xs"
            >
              <Plus className="size-3.5" />
              <span>New Department</span>
            </Link>
          </>
        }
      />

      <MetricStrip
        items={[
          { label: "Departments", value: departments.length, subtext: "Active business units" },
          { label: "Operating Entities", value: subsidiaries.length, subtext: "Registered legal subsidiaries", tone: "primary" },
          { label: "Restricted Vaults", value: restrictedCount, subtext: "Confidential clearance units", tone: restrictedCount > 0 ? "warning" : "default" },
          {
            label: "Active Currencies",
            value: Array.from(new Set(subsidiaries.map((s) => s.currency))).join(", ") || "KES",
            subtext: "Multi-entity billing",
          },
        ]}
      />

      <UnderlineTabs
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "departments", label: "Departments", count: departments.length },
          { id: "subsidiaries", label: "Operating Entities", count: subsidiaries.length },
        ]}
        rightSlot={
          <div className="relative w-56">
            <Search className="absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={activeTab === "departments" ? "Search departments..." : "Search entities..."}
              className="w-full h-7 rounded-lg border border-border bg-card pl-8 pr-2.5 text-[12px] outline-none focus:border-primary"
            />
          </div>
        }
      />

      {activeTab === "departments" ? (
        <div className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-[11px] font-medium text-muted-foreground">
                <th className="px-4 py-2.5">Department</th>
                <th className="px-3 py-2.5">Operating Entity</th>
                <th className="px-3 py-2.5">Naming Prefix</th>
                <th className="px-3 py-2.5">Department Head</th>
                <th className="px-3 py-2.5 text-center">Contracts</th>
                <th className="px-3 py-2.5">Access</th>
                <th className="px-3 py-2.5 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/80">
              {filteredDepts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[12px] text-muted-foreground">
                    No departments found.
                  </td>
                </tr>
              ) : (
                filteredDepts.map((dept) => (
                  <tr
                    key={dept.id}
                    onClick={() => router.push(departmentUrl(dept))}
                    className="hover:bg-muted/30 cursor-pointer transition-colors group"
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <Building2 className="size-3.5" />
                        </div>
                        <div>
                          <div className="text-[12.5px] font-medium text-foreground group-hover:text-primary">
                            {dept.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground">{dept.location}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-[12px] text-foreground">{dept.subsidiaryName}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-primary font-medium">
                      {dept.namingSeriesPrefix}
                    </td>
                    <td className="px-3 py-2.5 text-[12px] text-muted-foreground">{dept.headName}</td>
                    <td className="px-3 py-2.5 text-center text-[12px] font-medium text-foreground tabular-nums">
                      {dept.contractsCount}
                    </td>
                    <td className="px-3 py-2.5">
                      {dept.clearanceLevel === "restricted" ? (
                        <StatusPill label="Restricted" tone="warning" />
                      ) : (
                        <StatusPill label="Standard" tone="success" />
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <ChevronRight className="size-3.5 text-muted-foreground group-hover:text-primary inline" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-[11px] font-medium text-muted-foreground">
                <th className="px-4 py-2.5">Legal Entity</th>
                <th className="px-3 py-2.5">Country</th>
                <th className="px-3 py-2.5">Currency</th>
                <th className="px-3 py-2.5">Reg # / Tax PIN</th>
                <th className="px-3 py-2.5 text-center">Contracts</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/80">
              {filteredSubs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[12px] text-muted-foreground">
                    No operating entities registered yet.
                  </td>
                </tr>
              ) : (
                filteredSubs.map((sub) => (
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
      )}
    </div>
  );
}
