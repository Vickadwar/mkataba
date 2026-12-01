"use client";

import * as React from "react";
import {
  Plus,
  Save,
  Trash2,
  ArrowRight,
  Clock,
  UserCheck,
  CheckCircle2,
  GitFork,
  X,
  RotateCcw,
} from "lucide-react";
import {
  PageHeader,
  PillFilterBar,
  StatusPill,
} from "@/components/ui/compact-primitives";
import { ModernSelect } from "@/components/ui/modern-select";
import { useAppFeedback } from "@/components/ui/app-feedback";

export interface WorkflowStepConfig {
  order: number;
  title: string;
  role: string;
  slaHours: number;
  mandatory: boolean;
  canReturnTo?: string[];
}

export interface WorkflowRuleItem {
  id: string;
  name: string;
  category: string;
  description: string;
  spendThreshold: string;
  approvalType: "sequential" | "parallel" | "dual_control";
  steps: WorkflowStepConfig[];
  active: boolean;
}

const ROLE_OPTIONS = [
  { value: "Initiating Officer", label: "Initiating Officer" },
  { value: "Head of Department (HOD)", label: "Head of Department (HOD)" },
  { value: "Company Legal Counsel", label: "Company Legal Counsel" },
  { value: "Chief Financial Officer (CFO)", label: "Chief Financial Officer (CFO)" },
  { value: "Designated Signatories & Counterparty", label: "Designated Signatories & Counterparty" },
  { value: "Managing Director / Board", label: "Managing Director / Board" },
];

export function WorkflowsClient({
  initialWorkflows,
}: {
  initialWorkflows: WorkflowRuleItem[];
}) {
  const { notify, confirm } = useAppFeedback();
  const [workflows, setWorkflows] = React.useState<WorkflowRuleItem[]>(initialWorkflows);
  const [selectedId, setSelectedId] = React.useState<string>(initialWorkflows[0]?.id || "");
  const [saving, setSaving] = React.useState(false);

  const [newStepTitle, setNewStepTitle] = React.useState("");
  const [newStepRole, setNewStepRole] = React.useState("Head of Department (HOD)");
  const [newStepSla, setNewStepSla] = React.useState("24");

  const [createOpen, setCreateOpen] = React.useState(false);
  const [newWfName, setNewWfName] = React.useState("");
  const [newWfCategory, setNewWfCategory] = React.useState("Commercial Contracts");
  const [newWfDesc, setNewWfDesc] = React.useState("");

  const showToast = (msg: string) => notify(msg, "success");

  const selectedWf =
    workflows.find((w) => w.id === selectedId) || workflows[0] || null;

  const updateSelected = (updater: (wf: WorkflowRuleItem) => WorkflowRuleItem) => {
    if (!selectedWf) return;
    setWorkflows((prev) =>
      prev.map((w) => (w.id === selectedWf.id ? updater(w) : w))
    );
  };

  const handleAddStage = () => {
    if (!selectedWf || !newStepTitle.trim()) return;
    updateSelected((wf) => ({
      ...wf,
      steps: [
        ...wf.steps,
        {
          order: wf.steps.length + 1,
          title: newStepTitle.trim(),
          role: newStepRole,
          slaHours: Number(newStepSla) || 24,
          mandatory: true,
          canReturnTo: wf.steps.length > 0 ? [wf.steps[wf.steps.length - 1].role] : [],
        },
      ],
    }));
    setNewStepTitle("");
  };

  const handleRemoveStage = (order: number) => {
    if (!selectedWf) return;
    updateSelected((wf) => ({
      ...wf,
      steps: wf.steps
        .filter((s) => s.order !== order)
        .map((s, idx) => ({ ...s, order: idx + 1 })),
    }));
  };

  const handleSaveWorkflow = async () => {
    if (!selectedWf) return;
    setSaving(true);
    try {
      const res = await fetch("/api/v1/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selectedWf),
      });
      if (res.ok) {
        showToast(`Workflow "${selectedWf.name}" saved.`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWfName.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: newWfName.trim(),
        category: newWfCategory.trim() || "Contract Workflow",
        description: newWfDesc.trim() || "Custom multi-stage contract approval pipeline.",
        spendThreshold: "All Contracts",
        approvalType: "sequential",
        active: true,
        steps: [
          { order: 1, title: "Contract Initiation", role: "Initiating Officer", slaHours: 12, mandatory: true, canReturnTo: [] },
          { order: 2, title: "Departmental Review", role: "Head of Department (HOD)", slaHours: 24, mandatory: true, canReturnTo: ["Initiating Officer"] },
          { order: 3, title: "Legal Compliance Check", role: "Company Legal Counsel", slaHours: 24, mandatory: true, canReturnTo: ["Head of Department (HOD)"] },
          { order: 4, title: "Execution & E-Signatures", role: "Designated Signatories & Counterparty", slaHours: 48, mandatory: true, canReturnTo: [] },
        ],
      };

      const res = await fetch("/api/v1/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json?.success) {
        const refreshed = await fetch("/api/v1/workflows", { cache: "no-store" }).then((r) => r.json());
        if (refreshed?.success && Array.isArray(refreshed.data)) {
          setWorkflows(refreshed.data);
          const created = refreshed.data.find((w: WorkflowRuleItem) => w.name === newWfName.trim());
          if (created) setSelectedId(created.id);
        }
        setCreateOpen(false);
        setNewWfName("");
        setNewWfDesc("");
        showToast("New workflow created.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteWorkflow = async (wf: WorkflowRuleItem) => {
    const ok = await confirm({
      title: `Delete workflow "${wf.name}"?`,
      description:
        "This approval pipeline will be permanently removed from your workspace. Existing active contracts keep their current stage assignments.",
      confirmLabel: "Delete Workflow",
      variant: "danger",
    });
    if (!ok) return;
    await fetch(`/api/v1/workflows/${encodeURIComponent(wf.id)}`, { method: "DELETE" });
    const next = workflows.filter((w) => w.id !== wf.id);
    setWorkflows(next);
    if (selectedId === wf.id) setSelectedId(next[0]?.id || "");
    showToast(`Workflow "${wf.name}" removed.`);
  };

  return (
    <div className="w-full space-y-4 pb-8">
      <PageHeader
        title="Workflow Builder"
        count={`${workflows.length} pipelines`}
        subtitle="Design reusable contract approval pipelines attached automatically during contract creation."
        actions={
          <>
            {selectedWf && (
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveWorkflow}
                className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted/60 disabled:opacity-50"
              >
                <Save className="size-3.5 text-primary" />
                <span>{saving ? "Saving..." : "Save Changes"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 shadow-2xs"
            >
              <Plus className="size-3.5" />
              <span>New Workflow</span>
            </button>
          </>
        }
      />

      {/* Noviq Pill Switcher for Saved Workflows */}
      {workflows.length > 0 && (
        <PillFilterBar
          value={selectedWf?.id || ""}
          onChange={setSelectedId}
          options={workflows.map((wf) => ({
            id: wf.id,
            label: wf.name.length > 36 ? `${wf.name.slice(0, 36)}…` : wf.name,
            count: wf.steps.length,
            icon: GitFork,
          }))}
        />
      )}

      {!selectedWf ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center space-y-2">
          <GitFork className="size-7 text-muted-foreground mx-auto" />
          <div className="text-[13.5px] font-semibold text-foreground">No approval workflows yet</div>
          <p className="text-[12px] text-muted-foreground">
            Create your first multi-stage approval pipeline to attach to new contracts.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Workflow Header Card */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-[14px] font-semibold text-foreground">{selectedWf.name}</h2>
                  <StatusPill
                    label={selectedWf.active ? "Active" : "Paused"}
                    tone={selectedWf.active ? "success" : "neutral"}
                  />
                  <StatusPill
                    label={`${selectedWf.steps.length} Stages`}
                    tone="primary"
                    dot={false}
                  />
                </div>
                {selectedWf.description && (
                  <p className="text-[12px] text-muted-foreground leading-relaxed">
                    {selectedWf.description}
                  </p>
                )}
              </div>

              {workflows.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteWorkflow(selectedWf)}
                  className="inline-flex items-center gap-1 h-7 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-medium text-rose-600 hover:bg-rose-100 shrink-0"
                >
                  <Trash2 className="size-3" />
                  <span>Delete</span>
                </button>
              )}
            </div>

            {/* Innovative Horizontal Visual Pipeline Track */}
            <div className="pt-2 overflow-x-auto pb-1">
              <div className="flex items-stretch gap-2 min-w-max">
                {selectedWf.steps.map((step, idx) => (
                  <React.Fragment key={step.order}>
                    <div className="w-56 rounded-xl border border-border bg-background/50 p-3 flex flex-col justify-between gap-2.5 hover:border-primary/40 transition-colors group">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                            <span className="flex size-5 items-center justify-center rounded-md bg-primary text-primary-foreground text-[10px] font-bold">
                              {step.order}
                            </span>
                            Stage {step.order}
                          </span>
                          <div className="flex items-center gap-1">
                            <span className="inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                              <Clock className="size-2.5" /> {step.slaHours}h
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveStage(step.order)}
                              className="rounded p-0.5 text-muted-foreground/60 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity"
                              title="Remove stage"
                            >
                              <X className="size-3" />
                            </button>
                          </div>
                        </div>
                        <div className="text-[12.5px] font-medium text-foreground leading-snug">
                          {step.title}
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-border/70">
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <UserCheck className="size-3 text-primary shrink-0" />
                          <span className="truncate">{step.role}</span>
                        </div>
                        {step.canReturnTo && step.canReturnTo.length > 0 && (
                          <div className="flex items-center gap-1 text-[10.5px] text-amber-600 truncate">
                            <RotateCcw className="size-2.5 shrink-0" />
                            <span className="truncate">Can return: {step.canReturnTo[0]}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {idx < selectedWf.steps.length - 1 && (
                      <div className="flex items-center text-muted-foreground/50">
                        <ArrowRight className="size-4" />
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* Add New Stage Inline Card */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-3">
            <h3 className="text-[13px] font-semibold text-foreground">Append Approval Stage</h3>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
              <div className="md:col-span-5 space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">
                  Stage Name
                </label>
                <input
                  type="text"
                  value={newStepTitle}
                  onChange={(e) => setNewStepTitle(e.target.value)}
                  placeholder="e.g. Finance Budget Sign-Off"
                  className="w-full h-8 rounded-lg border border-border bg-background px-3 text-[12px] text-foreground outline-none focus:border-primary"
                />
              </div>

              <div className="md:col-span-4 space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">
                  Approver Role
                </label>
                <ModernSelect
                  value={newStepRole}
                  onChange={setNewStepRole}
                  options={ROLE_OPTIONS}
                  size="sm"
                />
              </div>

              <div className="md:col-span-1 space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">
                  SLA (h)
                </label>
                <input
                  type="number"
                  min={1}
                  value={newStepSla}
                  onChange={(e) => setNewStepSla(e.target.value)}
                  className="w-full h-8 rounded-lg border border-border bg-background px-2.5 text-[12px] text-foreground outline-none focus:border-primary"
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="button"
                  onClick={handleAddStage}
                  className="w-full h-8 inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <Plus className="size-3.5" />
                  <span>Add Stage</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create New Workflow Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-foreground">Create Workflow Pipeline</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="p-1 text-muted-foreground hover:text-foreground">
                <X className="size-4" />
              </button>
            </div>
            <form onSubmit={handleCreateWorkflow} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">Workflow Name *</label>
                <input
                  type="text"
                  required
                  value={newWfName}
                  onChange={(e) => setNewWfName(e.target.value)}
                  placeholder="e.g. Fast-Track NDA Approval"
                  className="w-full h-8 rounded-lg border border-border bg-background px-3 text-[12px] outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">Category</label>
                <input
                  type="text"
                  value={newWfCategory}
                  onChange={(e) => setNewWfCategory(e.target.value)}
                  className="w-full h-8 rounded-lg border border-border bg-background px-3 text-[12px] outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">Description</label>
                <textarea
                  rows={2}
                  value={newWfDesc}
                  onChange={(e) => setNewWfDesc(e.target.value)}
                  placeholder="When should teams use this approval workflow?"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[12px] outline-none focus:border-primary"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-8 rounded-lg border border-border px-3 text-[12px] font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-8 rounded-lg bg-primary px-4 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Workflow"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
