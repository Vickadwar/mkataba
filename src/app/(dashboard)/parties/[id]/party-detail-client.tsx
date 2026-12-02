"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  Globe,
  FileText,
  Plus,
  ChevronRight,
  UserCheck,
  ShieldCheck,
} from "lucide-react";
import type { PocAgreement } from "@/lib/poc-store";
import {
  MetricStrip,
  UnderlineTabs,
  StatusPill,
} from "@/components/ui/compact-primitives";
import { contractUrl } from "@/lib/clean-urls";

interface PartyDetailProps {
  initialData: {
    party: {
      id: string;
      name: string;
      legalName: string;
      registrationNumber: string;
      taxPin: string;
      industry: string;
      entityType: string;
      country: string;
      city: string;
      currency: string;
      riskRating: "low" | "medium" | "high";
      status: string;
      email: string;
      phone: string;
      website: string;
    };
    contacts: {
      id: string;
      name: string;
      title: string;
      email: string;
      phone: string;
      isPrimary: boolean;
    }[];
    agreements: PocAgreement[];
  };
}

export function PartyDetailClient({ initialData }: PartyDetailProps) {
  const { party, contacts, agreements } = initialData;
  const [activeTab, setActiveTab] = React.useState("overview");

  const totalValue = agreements.reduce((sum, a) => sum + (a.value || 0), 0);
  const activeCount = agreements.filter((a) => a.status === "active").length;

  return (
    <div className="w-full space-y-4 pb-8">
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <Link
            href="/parties"
            className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Counterparties</span>
          </Link>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-[18px] font-semibold tracking-tight text-foreground">
              {party.name}
            </h1>
            <StatusPill
              label={
                party.riskRating === "high"
                  ? "High Risk"
                  : party.riskRating === "medium"
                    ? "Medium Risk"
                    : "Low Risk"
              }
              tone={
                party.riskRating === "high"
                  ? "danger"
                  : party.riskRating === "medium"
                    ? "warning"
                    : "success"
              }
            />
          </div>
          <p className="text-[12px] text-muted-foreground">
            {party.legalName} • {party.country} • {party.industry}
          </p>
        </div>

        <Link
          href={`/contracts/new?counterpartyId=${encodeURIComponent(party.id)}`}
          className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 shadow-2xs shrink-0 self-start sm:self-auto"
        >
          <Plus className="size-3.5" />
          <span>New Contract</span>
        </Link>
      </div>

      {/* Compact Metric Strip */}
      <MetricStrip
        items={[
          { label: "Total Agreements", value: agreements.length, subtext: `${activeCount} active` },
          {
            label: "Total Contract Value",
            value: totalValue > 0 ? `${party.currency} ${totalValue.toLocaleString()}` : "—",
            subtext: `Primary currency: ${party.currency}`,
            tone: "primary",
          },
          { label: "Authorized Contacts", value: contacts.length, subtext: "Registered signatories" },
          {
            label: "Compliance Status",
            value: party.status === "active" ? "Verified" : party.status,
            subtext: `Reg: ${party.registrationNumber}`,
            tone: "success",
          },
        ]}
      />

      {/* Noviq Underline Tabs */}
      <UnderlineTabs
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "overview", label: "Company Profile" },
          { id: "contracts", label: "Agreements", count: agreements.length },
          { id: "contacts", label: "Contacts & Signatories", count: contacts.length },
        ]}
      />

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-xl border border-border bg-card p-5 space-y-4">
            <h2 className="text-[13.5px] font-semibold text-foreground flex items-center gap-2">
              <Building2 className="size-4 text-primary" />
              <span>Corporate Registration Details</span>
            </h2>
            <div className="grid grid-cols-2 gap-4 text-[12px]">
              <div>
                <div className="text-[11px] font-medium text-muted-foreground">Legal Name</div>
                <div className="font-medium text-foreground mt-0.5">{party.legalName}</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-muted-foreground">Registration #</div>
                <div className="font-mono text-foreground mt-0.5">{party.registrationNumber}</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-muted-foreground">Tax PIN / VAT</div>
                <div className="font-mono text-foreground mt-0.5">{party.taxPin}</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-muted-foreground">Jurisdiction</div>
                <div className="font-medium text-foreground mt-0.5">
                  {party.city}, {party.country}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-muted-foreground">Industry</div>
                <div className="font-medium text-foreground mt-0.5">{party.industry}</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-muted-foreground">Base Currency</div>
                <div className="font-medium text-foreground mt-0.5">{party.currency}</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-border bg-card p-5 space-y-3">
            <h2 className="text-[13.5px] font-semibold text-foreground flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" />
              <span>Official Contact Channels</span>
            </h2>
            <div className="space-y-2.5 text-[12px]">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="size-3.5 text-primary" />
                <span className="text-foreground">{party.email || "—"}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="size-3.5 text-primary" />
                <span className="text-foreground">{party.phone || "—"}</span>
              </div>
              {party.website && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Globe className="size-3.5 text-primary" />
                  <span className="text-foreground">{party.website}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "contracts" && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          {agreements.length === 0 ? (
            <div className="p-10 text-center text-[12px] text-muted-foreground">
              No contracts linked to {party.name} yet.
            </div>
          ) : (
            <div className="divide-y divide-border/80">
              {agreements.map((agr) => (
                <Link
                  key={agr.id}
                  href={contractUrl(agr)}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <FileText className="size-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium text-foreground truncate">
                        {agr.title}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {agr.contractNumber} • Effective {agr.effectiveDate} • Exp {agr.expirationDate}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[12px] font-medium text-foreground tabular-nums">
                      {agr.currency} {agr.value.toLocaleString()}
                    </span>
                    <StatusPill
                      label={agr.status === "active" ? "Active" : "In Progress"}
                      tone={agr.status === "active" ? "success" : "warning"}
                    />
                    <ChevronRight className="size-3.5 text-muted-foreground" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "contacts" && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          {contacts.length === 0 ? (
            <div className="p-10 text-center text-[12px] text-muted-foreground">
              No authorized contacts recorded for {party.name} yet.
            </div>
          ) : (
            <div className="divide-y divide-border/80">
              {contacts.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <UserCheck className="size-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium text-foreground flex items-center gap-2">
                        <span>{c.name}</span>
                        {c.isPrimary && <StatusPill label="Primary" tone="primary" dot={false} />}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {c.title} • {c.email || "No email"}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11.5px] text-muted-foreground">{c.phone || "—"}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
