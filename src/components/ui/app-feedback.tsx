"use client";

/**
 * ============================================================================
 * GLOBAL IN-APP FEEDBACK SYSTEM (UNIFIED TOASTS, CONFIRM MODAL & TOGGLE SWITCH)
 * FILE: src/components/ui/app-feedback.tsx
 * ============================================================================
 */

import * as React from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  AlertCircle,
  Info,
  AlertTriangle,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* --------------------------------------------------------------------------
 * 1. Reusable Sleek Toggle Switch (Replaces all native checkboxes)
 * -------------------------------------------------------------------------- */
export function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  label,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onChange(!checked);
      }}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary/25",
        checked ? "bg-primary" : "bg-slate-300 dark:bg-slate-700",
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
        className
      )}
    >
      <span
        className={cn(
          "inline-block size-3.5 transform rounded-full bg-white shadow-xs transition-transform",
          checked ? "translate-x-4.5" : "translate-x-1"
        )}
      />
    </button>
  );
}

/* --------------------------------------------------------------------------
 * 2. Unified Toast & Confirm Modal Context Provider
 * -------------------------------------------------------------------------- */
export type ToastVariant = "success" | "error" | "info" | "warning";

interface ToastEntry {
  id: string;
  message: string;
  variant: ToastVariant;
}

export interface ConfirmOptions {
  title: string;
  message?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  variant?: "danger" | "primary";
}

interface AppFeedbackContextValue {
  notify: (message: string, variant?: ToastVariant) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const AppFeedbackContext = React.createContext<AppFeedbackContextValue>({
  notify: () => {},
  confirm: async () => false,
});

export function useAppFeedback() {
  return React.useContext(AppFeedbackContext);
}

export function AppFeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastEntry[]>([]);
  const [confirmState, setConfirmState] = React.useState<{
    options: ConfirmOptions;
    resolve: (val: boolean) => void;
  } | null>(null);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const notify = React.useCallback((message: string, variant: ToastVariant = "success") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const confirm = React.useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setConfirmState({ options, resolve });
    });
  }, []);

  const handleConfirmClose = (result: boolean) => {
    if (confirmState) {
      confirmState.resolve(result);
      setConfirmState(null);
    }
  };

  const variantMeta: Record<
    ToastVariant,
    { icon: React.ElementType; iconCls: string; borderCls: string }
  > = {
    success: {
      icon: CheckCircle2,
      iconCls: "text-emerald-600 bg-emerald-50",
      borderCls: "border-emerald-200/80",
    },
    error: {
      icon: AlertCircle,
      iconCls: "text-rose-600 bg-rose-50",
      borderCls: "border-rose-200/80",
    },
    warning: {
      icon: AlertTriangle,
      iconCls: "text-amber-600 bg-amber-50",
      borderCls: "border-amber-200/80",
    },
    info: {
      icon: Info,
      iconCls: "text-primary bg-indigo-50",
      borderCls: "border-indigo-200/80",
    },
  };

  return (
    <AppFeedbackContext.Provider value={{ notify, confirm }}>
      {children}

      {/* Unified Floating Top-Right Toasts */}
      {mounted &&
        toasts.length > 0 &&
        createPortal(
          <div className="fixed top-4 right-4 z-[10000] flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] pointer-events-none">
            {toasts.map((t) => {
              const meta = variantMeta[t.variant];
              const Icon = meta.icon;
              return (
                <div
                  key={t.id}
                  className={cn(
                    "pointer-events-auto flex items-start gap-2.5 rounded-xl border bg-card px-3.5 py-2.5 shadow-lg animate-in slide-in-from-top-2 fade-in duration-150",
                    meta.borderCls
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-lg mt-0.5",
                      meta.iconCls
                    )}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  <span className="flex-1 text-[12px] font-medium text-foreground leading-snug pt-0.5">
                    {t.message}
                  </span>
                  <button
                    type="button"
                    onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                    className="p-0.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              );
            })}
          </div>,
          document.body
        )}

      {/* Unified Modern Confirmation Modal (Zero Native Browser Popups!) */}
      {mounted &&
        confirmState &&
        createPortal(
          <div
            className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 animate-in fade-in duration-150"
            onClick={() => handleConfirmClose(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150"
            >
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-xl",
                    (confirmState.options.tone === "danger" || confirmState.options.variant === "danger")
                      ? "bg-rose-50 text-rose-600"
                      : "bg-indigo-50 text-primary"
                  )}
                >
                  <AlertTriangle className="size-4.5" />
                </div>
                <div className="space-y-1 min-w-0">
                  <h3 className="text-[14px] font-semibold text-foreground leading-snug">
                    {confirmState.options.title}
                  </h3>
                  {(confirmState.options.description || confirmState.options.message) && (
                    <p className="text-[12px] text-muted-foreground leading-relaxed">
                      {confirmState.options.description || confirmState.options.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => handleConfirmClose(false)}
                  className="h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted transition-colors"
                >
                  {confirmState.options.cancelLabel || "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmClose(true)}
                  className={cn(
                    "h-8 rounded-lg px-3.5 text-[12px] font-medium text-white shadow-2xs transition-colors",
                    (confirmState.options.tone === "danger" || confirmState.options.variant === "danger")
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-primary hover:bg-primary/90"
                  )}
                >
                  {confirmState.options.confirmLabel || "Confirm"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </AppFeedbackContext.Provider>
  );
}
