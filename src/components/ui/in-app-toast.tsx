"use client";

/**
 * ============================================================================
 * IN-APP TOAST & NOTIFICATION BANNER COMPONENT
 * FILE: src/components/ui/in-app-toast.tsx
 * ============================================================================
 * 
 * WHY WE NEED THIS COMPONENT:
 * Native browser `window.alert(...)` modals interrupt the user, display ugly
 * "localhost says:" headers, and degrade the enterprise application experience.
 * 
 * This in-app toast component provides:
 * 1. Non-blocking, beautiful floating notification cards.
 * 2. Visual indicators for success, file downloads, warning collisions, and info.
 * 3. Automatic 3.5-second dismissal with smooth exit transition.
 * 4. Manual dismiss 'X' button.
 */

import * as React from "react";
import { CheckCircle2, AlertTriangle, Download, Info, XCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ToastNotification {
  id: string;
  type: "success" | "download" | "warning" | "info" | "error";
  title: string;
  message?: string;
}

interface InAppToastProps {
  notifications: ToastNotification[];
  onDismiss: (id: string) => void;
}

export function InAppToastContainer({ notifications, onDismiss }: InAppToastProps) {
  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {notifications.map((toast) => {
        let Icon = CheckCircle2;
        let borderClass = "border-secondary/40 bg-card/95 text-foreground";
        let iconClass = "text-secondary";

        if (toast.type === "download") {
          Icon = Download;
          borderClass = "border-primary/40 bg-card/95 text-foreground";
          iconClass = "text-primary";
        } else if (toast.type === "warning") {
          Icon = AlertTriangle;
          borderClass = "border-warning/40 bg-card/95 text-foreground";
          iconClass = "text-warning";
        } else if (toast.type === "error") {
          Icon = XCircle;
          borderClass = "border-destructive/40 bg-card/95 text-foreground";
          iconClass = "text-destructive";
        } else if (toast.type === "info") {
          Icon = Info;
          borderClass = "border-border bg-card/95 text-foreground";
          iconClass = "text-primary";
        }

        return (
          <div
            key={toast.id}
            className={cn(
              "pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-xl backdrop-blur-md transition-all animate-in slide-in-from-bottom-3 duration-200",
              borderClass
            )}
          >
            <Icon className={cn("size-4 shrink-0 mt-0.5", iconClass)} />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-foreground leading-snug">
                {toast.title}
              </div>
              {toast.message && (
                <div className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                  {toast.message}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="p-1 rounded text-muted-foreground hover:bg-muted transition-colors shrink-0"
              title="Dismiss"
            >
              <X className="size-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Hook to trigger in-app toasts easily in any component
 */
export function useInAppToast() {
  const [toasts, setToasts] = React.useState<ToastNotification[]>([]);

  const addToast = React.useCallback(
    (toast: Omit<ToastNotification, "id">) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
      const newToast: ToastNotification = { ...toast, id };
      setToasts((prev) => [...prev, newToast]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const dismissToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, addToast, dismissToast };
}
