"use client";

/**
 * ============================================================================
 * UNIFIED COMPACT DESIGN PRIMITIVES (NOVIQ-INSPIRED, CALIBRATED FOR 100% ZOOM)
 * FILE: src/components/ui/compact-primitives.tsx
 * ============================================================================
 */

import * as React from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/* --------------------------------------------------------------------------
 * 1. PageHeader — Strictly single-row compact header (18px H1 + 32px actions)
 * -------------------------------------------------------------------------- */
export function PageHeader({
  title,
  count,
  subtitle,
  actions,
  className,
}: {
  title: string;
  count?: number | string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
        className
      )}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="text-[18px] font-semibold tracking-tight text-foreground leading-snug truncate">
            {title}
          </h1>
          {count !== undefined && (
            <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
              {count}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="text-[12px] text-muted-foreground mt-0.5 leading-snug">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
          {actions}
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 2. MetricStrip — Compact horizontal metadata/KPI bar (Noviq top strip style)
 * -------------------------------------------------------------------------- */
export interface MetricStripItem {
  label: string;
  value: React.ReactNode;
  subtext?: string;
  tone?: "default" | "primary" | "success" | "warning" | "danger";
}

export function MetricStrip({
  items,
  className,
}: {
  items: MetricStripItem[];
  className?: string;
}) {
  const toneClass: Record<NonNullable<MetricStripItem["tone"]>, string> = {
    default: "text-foreground",
    primary: "text-primary",
    success: "text-emerald-600 dark:text-emerald-400",
    warning: "text-amber-600 dark:text-amber-400",
    danger: "text-rose-600 dark:text-rose-400",
  };

  return (
    <div
      className={cn(
        "grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)]",
        className
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="px-4 py-3 space-y-0.5">
          <div className="text-[11px] font-medium text-muted-foreground">
            {item.label}
          </div>
          <div
            className={cn(
              "text-[16px] font-semibold tracking-tight tabular-nums leading-tight",
              toneClass[item.tone || "default"]
            )}
          >
            {item.value}
          </div>
          {item.subtext && (
            <div className="text-[11px] text-muted-foreground truncate">
              {item.subtext}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 3. StatusPill — Delicate, compact 11px pastel status pill (never chunky!)
 * -------------------------------------------------------------------------- */
export type StatusTone =
  | "neutral"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "purple"
  | "info";

const STATUS_TONE_STYLES: Record<StatusTone, { bg: string; dot: string }> = {
  neutral: {
    bg: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    dot: "bg-slate-400",
  },
  primary: {
    bg: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
    dot: "bg-indigo-500",
  },
  success: {
    bg: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  warning: {
    bg: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  danger: {
    bg: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
    dot: "bg-rose-500",
  },
  purple: {
    bg: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
    dot: "bg-violet-500",
  },
  info: {
    bg: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    dot: "bg-sky-500",
  },
};

export function StatusPill({
  label,
  tone = "neutral",
  dot = true,
  className,
}: {
  label: string;
  tone?: StatusTone;
  dot?: boolean;
  className?: string;
}) {
  const style = STATUS_TONE_STYLES[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium leading-none whitespace-nowrap",
        style.bg,
        className
      )}
    >
      {dot && <span className={cn("size-1.5 rounded-full shrink-0", style.dot)} />}
      <span>{label}</span>
    </span>
  );
}

/* --------------------------------------------------------------------------
 * 4. PillFilterBar — Noviq horizontal rounded pill category buttons
 * -------------------------------------------------------------------------- */
export interface PillOption {
  id: string;
  label: string;
  count?: number;
  icon?: React.ElementType;
}

export function PillFilterBar({
  options,
  value,
  onChange,
  className,
}: {
  options: PillOption[];
  value: string;
  onChange: (val: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-1.5 overflow-x-auto scrollbar-none", className)}>
      {options.map((opt) => {
        const active = value === opt.id;
        const Icon = opt.icon;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 h-7 text-[12px] font-medium whitespace-nowrap transition-all border",
              active
                ? "bg-primary text-primary-foreground border-primary shadow-[0_1px_2px_rgba(79,99,245,0.25)]"
                : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted/50"
            )}
          >
            {Icon && <Icon className="size-3.5 shrink-0" />}
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={cn(
                  "text-[10px] tabular-nums rounded-full px-1.5 py-0.2",
                  active ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 5. UnderlineTabs — Noviq clean bottom-border section tabs
 * -------------------------------------------------------------------------- */
export function UnderlineTabs({
  tabs,
  value,
  onChange,
  rightSlot,
  className,
}: {
  tabs: { id: string; label: string; count?: number }[];
  value: string;
  onChange: (val: string) => void;
  rightSlot?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 border-b border-border",
        className
      )}
    >
      <div className="flex items-center gap-5 overflow-x-auto scrollbar-none">
        {tabs.map((tab) => {
          const active = value === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={cn(
                "relative pb-2.5 pt-1 text-[12.5px] font-medium whitespace-nowrap transition-colors",
                active
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="ml-1.5 text-[11px] text-muted-foreground tabular-nums">
                  ({tab.count})
                </span>
              )}
              {active && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-primary" />
              )}
            </button>
          );
        })}
      </div>
      {rightSlot && <div className="pb-1.5 shrink-0">{rightSlot}</div>}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 6. ActionDropdown — Clean overflow menu replacing cluttered 4-button rows
 * -------------------------------------------------------------------------- */
export interface ActionDropdownItem {
  label: string;
  description?: string;
  href?: string;
  onClick?: () => void;
  icon?: React.ElementType;
  danger?: boolean;
}

export function ActionDropdown({
  label = "Quick Tools",
  items,
  icon: TriggerIcon,
}: {
  label?: string;
  items: ActionDropdownItem[];
  icon?: React.ElementType;
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted/60 transition-colors shadow-[0_1px_2px_rgba(16,24,40,0.03)] whitespace-nowrap"
      >
        {TriggerIcon && <TriggerIcon className="size-3.5 text-muted-foreground" />}
        <span>{label}</span>
        <ChevronDown
          className={cn(
            "size-3.5 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-60 rounded-xl border border-border bg-card p-1.5 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-100">
          {items.map((item) => {
            const Icon = item.icon;
            const inner = (
              <>
                {Icon && (
                  <Icon
                    className={cn(
                      "size-3.5 shrink-0 mt-0.5",
                      item.danger ? "text-destructive" : "text-primary"
                    )}
                  />
                )}
                <div className="min-w-0">
                  <div
                    className={cn(
                      "text-[12px] font-medium leading-tight",
                      item.danger ? "text-destructive" : "text-foreground"
                    )}
                  >
                    {item.label}
                  </div>
                  {item.description && (
                    <div className="text-[10.5px] text-muted-foreground mt-0.5 leading-snug">
                      {item.description}
                    </div>
                  )}
                </div>
              </>
            );

            if (item.href) {
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 hover:bg-muted/70 transition-colors"
                >
                  {inner}
                </Link>
              );
            }

            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-muted/70 transition-colors"
              >
                {inner}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
