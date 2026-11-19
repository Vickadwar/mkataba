"use client";

import * as React from "react";
import Link from "next/link";
import {
  Plus,
  CheckCircle2,
  DollarSign,
  Save,
  ArrowLeft,
  RotateCcw,
  FileSignature,
  UserCheck,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ModernSelect } from "@/components/ui/modern-select";

interface WorkflowStepConfig {
  order: number;
  title: string;
  role: string;
  slaHours: number;
  mandatory: boolean;
  canReturnTo?: string[];
}

interface WorkflowRule {
  id: string;
  name: string;
  category: string;
  description: string;
  spendThreshold: string;
  approvalType: "sequential" | "parallel" | "dual_control";
  steps: WorkflowStepConfig[];
  active: boolean;
}

const DEFAULT_WORKFLOWS: WorkflowRule[] = [
  {
    id: "WF-CORP-5STAGE",
    name: "Standard 5-Stage HQ Officer → HOD → Legal → Signatures → HOD Adoption",
    category: "Corporate Contract Lifecycle & Adoption Workflow",
    description:
      "1. Officer (e.g. ICT Officer at HQ) uploads/authors contract -> 2. HOD reviews & approves (or returns to Officer for amendments) -> 3. Legal Counsel verifies clauses (or returns to HOD/Officer) -> 4. Multi-Party E-Signatures (Sequential or Random/Parallel, including Counterparties & Board Director for high-level docs) -> 5. Returns to HOD for Final Adoption & Activation.",
    spendThreshold: "All Enterprise Contracts (Director Signature required for high-level docs)",
    approvalType: "sequential",
    active: true,
    steps: [
      {
        order: 1,
        title: "Officer Initiation & Contract Upload",
        role: "Initiating Officer (e.g. ICT / Dept Officer at HQ)",
        slaHours: 12,
        mandatory: true,
        canReturnTo: [],
      },
      {
        order: 2,
        title: "HOD Review & Departmental Approval",
        role: "Head of Department (HOD)",
        slaHours: 24,
        mandatory: true,
        canReturnTo: ["Initiating Officer (for Amendments)"],
      },
      {
        order: 3,
        title: "Company Legal Counsel Verification & Review",
        role: "Company Legal Counsel",
        slaHours: 24,
        mandatory: true,
        canReturnTo: ["Head of Department (HOD)", "Initiating Officer"],
      },
      {
        order: 4,
        title: "Multi-Party E-Signatures (Sequential or Random/Parallel)",
        role: "Internal Signatories + Counterparty + Board Director (High-Level)",
        slaHours: 48,
        mandatory: true,
        canReturnTo: ["Company Legal Counsel"],
      },
      {
        order: 5,
        title: "HOD Final Adoption & Contract Activation",
        role: "Head of Department (HOD)",
        slaHours: 12,
        mandatory: true,
        canReturnTo: [],
      },
    ],
  },
];

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = React.useState<WorkflowRule[]>(DEFAULT_WORKFLOWS);
  const [selectedWf, setSelectedWf] = React.useState<WorkflowRule>(DEFAULT_WORKFLOWS[0]);
  const [saving, setSaving] = React.useState(false);
  const [savedSuccess, setSavedSuccess] = React.useState(false);
  const [newStepTitle, setNewStepTitle] = React.useState("");
  const [newStepRole, setNewStepRole] = React.useState("Head of Department (HOD)");
  const [creatingNewWf, setCreatingNewWf] = React.useState(false);
  const [newWfName, setNewWfName] = React.useState("");
  const [newWfDesc, setNewWfDesc] = React.useState("");

  const loadWorkflows = React.useCallback(() => {
    fetch("/api/v1/workflows")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
          setWorkflows(json.data);
          setSelectedWf((prev) => json.data.find((w: any) => w.id === prev.id) || json.data[0]);
        }
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    loadWorkflows();
  }, [loadWorkflows]);

  const handleCreateNewWorkflowBlueprint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWfName.trim()) return;
    setSaving(true);
    const defaultSteps: WorkflowStepConfig[] = [
      {
        order: 1,
        title: "Officer Initiation & Upload",
        role: "Initiating Officer (HQ / Dept)",
        slaHours: 12,
        mandatory: true,
        canReturnTo: [],
      },
      {
        order: 2,
        title: "HOD Review & Departmental Approval",
        role: "Head of Department (HOD)",
        slaHours: 24,
        mandatory: true,
        canReturnTo: ["Initiating Officer (for Amendments)"],
      },
      {
        order: 3,
        title: "Legal Counsel Verification",
        role: "Company Legal Counsel",
        slaHours: 24,
        mandatory: true,
        canReturnTo: ["Head of Department (HOD)", "Initiating Officer"],
      },
      {
        order: 4,
        title: "Multi-Party E-Signatures",
        role: "Internal Signatories + Counterparty",
        slaHours: 48,
        mandatory: true,
        canReturnTo: ["Company Legal Counsel"],
      },
      {
        order: 5,
        title: "HOD Final Adoption & Activation",
        role: "Head of Department (HOD)",
        slaHours: 12,
        mandatory: true,
        canReturnTo: [],
      },
    ];

    try {
      const res = await fetch("/api/v1/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newWfName.trim(),
          description:
            newWfDesc.trim() ||
            "Custom multi-stage approval and adoption workflow configured in Workflow Builder.",
          steps: defaultSteps,
        }),
      });
      const json = await res.json();
      if (json?.success) {
        setNewWfName("");
        setNewWfDesc("");
        setCreatingNewWf(false);
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3500);
        loadWorkflows();
      }
    } catch {
      // Ignore
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteWorkflow = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await fetch(`/api/v1/workflows/${encodeURIComponent(id)}`, { method: "DELETE" });
      setWorkflows((prev) => prev.filter((w) => w.id !== id));
      if (selectedWf.id === id && workflows.length > 1) {
        setSelectedWf(workflows[0]);
      }
    } catch {
      // Ignore
    }
  };

  const handleAddStep = () => {
    if (!newStepTitle.trim()) return;
    const nextOrder = selectedWf.steps.length + 1;
    const updatedSteps: WorkflowStepConfig[] = [
      ...selectedWf.steps,
      {
        order: nextOrder,
        title: newStepTitle.trim(),
        role: newStepRole,
        slaHours: 24,
        mandatory: true,
        canReturnTo: ["Initiating Officer", "Head of Department (HOD)"],
      },
    ];
    const updatedWf = { ...selectedWf, steps: updatedSteps };
    setSelectedWf(updatedWf);
    setWorkflows((prev) => prev.map((w) => (w.id === updatedWf.id ? updatedWf : w)));
    setNewStepTitle("");
  };

  const handleRemoveStep = (order: number) => {
    const filtered = selectedWf.steps
      .filter((s) => s.order !== order)
      .map((s, idx) => ({ ...s, order: idx + 1 }));
    const updatedWf = { ...selectedWf, steps: filtered };
    setSelectedWf(updatedWf);
    setWorkflows((prev) => prev.map((w) => (w.id === updatedWf.id ? updatedWf : w)));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch("/api/v1/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: selectedWf.name,
          description: selectedWf.description,
          steps: selectedWf.steps,
        }),
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
      loadWorkflows();
    } catch {
      // Ignore
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <Link
            href="/contracts"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground mb-1"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Contracts</span>
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Corporate Workflow Builder
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Build and customize multi-stage approval workflows that can be selected and attached to any contract during creation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {savedSuccess && (
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="size-3.5" />
              <span>Saved to PostgreSQL!</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => setCreatingNewWf(!creatingNewWf)}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-all"
          >
            <Plus className="size-3.5" />
            <span>New Workflow Blueprint</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-xs font-bold text-background hover:opacity-90 transition-all"
          >
            <Save className="size-3.5" />
            <span>{saving ? "Saving..." : "Save Workflow"}</span>
          </button>
        </div>
      </div>

      {/* Create New Workflow Drawer */}
      {creatingNewWf && (
        <form
          onSubmit={handleCreateNewWorkflowBlueprint}
          className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-2xs text-xs"
        >
          <div className="font-bold text-sm text-foreground">
            Create New Approval Workflow Blueprint
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Workflow Blueprint Name *
              </label>
              <input
                type="text"
                required
                value={newWfName}
                onChange={(e) => setNewWfName(e.target.value)}
                placeholder="e.g. ICT Infrastructure & Cloud Vendor Approval Workflow"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Description &amp; Scope
              </label>
              <input
                type="text"
                value={newWfDesc}
                onChange={(e) => setNewWfDesc(e.target.value)}
                placeholder="e.g. Routes from ICT Officer -> ICT HOD -> Legal Counsel -> Signatures -> HOD Adoption"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreatingNewWf(false)}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-foreground px-4 py-1.5 text-xs font-bold text-background hover:opacity-90"
            >
              Create &amp; Configure Stages →
            </button>
          </div>
        </form>
      )}

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Workflow Templates */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-foreground">
            <span>Available Workflows (Attachable on Contracts)</span>
            <span className="text-muted-foreground">{workflows.length} Active</span>
          </div>

          <div className="space-y-2.5">
            {workflows.map((wf) => {
              const isSelected = selectedWf.id === wf.id;
              return (
                <div
                  key={wf.id}
                  onClick={() => setSelectedWf(wf)}
                  className={cn(
                    "p-4 rounded-xl border text-left cursor-pointer transition-all space-y-2 select-none",
                    isSelected
                      ? "border-foreground bg-muted/40 ring-1 ring-foreground"
                      : "border-border bg-card hover:bg-muted/20"
                  )}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-foreground">
                      {wf.id.slice(0, 16)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-bold text-foreground uppercase">
                        {wf.steps.length} Stages
                      </span>
                      {!wf.id.startsWith("WF-") && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteWorkflow(wf.id, e)}
                          className="p-1 text-muted-foreground hover:text-destructive"
                          title="Delete Custom Workflow"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="font-bold text-xs sm:text-sm text-foreground">
                    {wf.name}
                  </div>

                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {wf.description}
                  </p>

                  <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[11px]">
                    <span className="font-medium text-muted-foreground flex items-center gap-1">
                      <DollarSign className="size-3" />
                      <span>{wf.spendThreshold}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Visual Stage Pipeline Editor */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-2xl border border-border bg-card p-6 space-y-5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-4">
              <div className="flex-1">
                <span className="text-[10px] uppercase font-mono font-bold text-muted-foreground">
                  {selectedWf.category}
                </span>
                <input
                  type="text"
                  value={selectedWf.name}
                  onChange={(e) => {
                    const updated = { ...selectedWf, name: e.target.value };
                    setSelectedWf(updated);
                    setWorkflows((prev) =>
                      prev.map((w) => (w.id === updated.id ? updated : w))
                    );
                  }}
                  className="block w-full text-base font-bold text-foreground bg-transparent border-b border-transparent focus:border-border outline-none mt-0.5"
                />
              </div>
              <Link
                href="/contracts/new"
                className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted self-start"
              >
                Use in New Contract →
              </Link>
            </div>

            {/* Stage Pipeline Sequence */}
            <div className="space-y-3">
              {selectedWf.steps.map((step) => (
                <div
                  key={step.order}
                  className="rounded-xl border border-border bg-background p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground text-background font-bold text-xs">
                        {step.order}
                      </div>
                      <div>
                        <div className="font-bold text-xs sm:text-sm text-foreground">
                          {step.title}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                          Responsible Role: <strong className="text-foreground">{step.role}</strong> • Target SLA:{" "}
                          <strong className="text-foreground">{step.slaHours}h</strong>
                        </div>
                      </div>
                    </div>

                    {selectedWf.steps.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveStep(step.order)}
                        className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                        title="Remove Stage"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Bidirectional Return & Signature Rules */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60 text-[11px]">
                    {step.canReturnTo && step.canReturnTo.length > 0 ? (
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <RotateCcw className="size-3 text-foreground" />
                        <span>Can Return For Amendments To:</span>
                        {step.canReturnTo.map((target) => (
                          <span
                            key={target}
                            className="rounded bg-muted px-2 py-0.5 text-[10px] font-semibold text-foreground"
                          >
                            {target}
                          </span>
                        ))}
                      </div>
                    ) : step.order === 1 ? (
                      <span className="text-muted-foreground flex items-center gap-1">
                        <UserCheck className="size-3" /> Initiating Officer uploads/authors contract and submits to HOD.
                      </span>
                    ) : (
                      <span className="text-muted-foreground flex items-center gap-1">
                        <ShieldCheck className="size-3" /> HOD adopts fully signed contract and marks it Active in repository.
                      </span>
                    )}

                    {step.title.toLowerCase().includes("sign") && (
                      <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-semibold text-foreground flex items-center gap-1">
                        <FileSignature className="size-3" /> Supports Sequential or Random/Parallel + Counterparty + Director Sign-off
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Add Custom Stage Form */}
            <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3 text-xs">
              <div className="font-bold text-foreground">
                Add Stage to "{selectedWf.name}"
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={newStepTitle}
                  onChange={(e) => setNewStepTitle(e.target.value)}
                  placeholder="Stage title (e.g. Board Director Review)"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none"
                />
                <ModernSelect
                  value={newStepRole}
                  onChange={setNewStepRole}
                  options={[
                    { value: "Initiating Officer (HQ / Dept)", label: "Initiating Officer (HQ / Dept)" },
                    { value: "Head of Department (HOD)", label: "Head of Department (HOD)" },
                    { value: "Company Legal Counsel", label: "Company Legal Counsel" },
                    { value: "Internal + Counterparty Signatories", label: "Internal + Counterparty Signatories" },
                    { value: "Board Managing Director", label: "Board Managing Director" },
                    { value: "Chief Financial Officer (CFO)", label: "Chief Financial Officer (CFO)" },
                  ]}
                />
                <button
                  type="button"
                  onClick={handleAddStep}
                  className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted flex items-center justify-center gap-1.5"
                >
                  <Plus className="size-3.5" />
                  <span>Add Stage</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
