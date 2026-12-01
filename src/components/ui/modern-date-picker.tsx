"use client";

/**
 * ============================================================================
 * MODERN PORTAL DATE PICKER (NOVIQ / LINEAR MINIMALIST STANDARD)
 * FILE: src/components/ui/modern-date-picker.tsx
 * ============================================================================
 * Features:
 * - React Portal popover (never clipped by modals, cards, or overflow containers)
 * - Smart top/bottom viewport flip + horizontal edge clamping
 * - Interactive Month & Year quick-switcher (jump multi-year contract dates in 2 clicks)
 * - Quick presets (Today, +1 Yr, +2 Yrs) & optional Clear button
 * - Zero timezone drift (strict YYYY-MM-DD local date parsing & formatting)
 */

import * as React from "react";
import { createPortal } from "react-dom";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseIsoDate(iso: string): { year: number; month: number; day: number } | null {
  if (!iso || typeof iso !== "string") return null;
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function toIsoDate(year: number, month: number, day: number): string {
  const m = String(month + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function formatDisplayDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return "";
  return `${String(parsed.day).padStart(2, "0")} ${MONTHS_SHORT[parsed.month]} ${parsed.year}`;
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

function addYearsIso(baseIso: string, years: number): string {
  const base = parseIsoDate(baseIso);
  const now = new Date();
  const y = (base ? base.year : now.getFullYear()) + years;
  const m = base ? base.month : now.getMonth();
  const maxDay = new Date(y, m + 1, 0).getDate();
  const d = Math.min(base ? base.day : now.getDate(), maxDay);
  return toIsoDate(y, m, d);
}

export interface ModernDatePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  min?: string;
  max?: string;
  size?: "sm" | "compact" | "default";
  showTermPresets?: boolean;
  className?: string;
}

export function ModernDatePicker({
  value,
  onChange,
  placeholder = "Select date...",
  disabled = false,
  required = false,
  min,
  max,
  size = "compact",
  showTermPresets = false,
  className,
}: ModernDatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<"days" | "months">("days");
  const [mounted, setMounted] = React.useState(false);

  const todayIso = React.useMemo(() => getTodayIso(), []);
  const parsedValue = React.useMemo(() => parseIsoDate(value), [value]);

  const initialDate = React.useMemo(() => {
    if (parsedValue) return { year: parsedValue.year, month: parsedValue.month };
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [parsedValue]);

  const [viewYear, setViewYear] = React.useState(initialDate.year);
  const [viewMonth, setViewMonth] = React.useState(initialDate.month);

  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const popoverRef = React.useRef<HTMLDivElement>(null);
  const [coords, setCoords] = React.useState<{
    top: number;
    left: number;
    openUpward: boolean;
  }>({ top: 0, left: 0, openUpward: false });

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (open) {
      if (parsedValue) {
        setViewYear(parsedValue.year);
        setViewMonth(parsedValue.month);
      }
      setViewMode("days");
    }
  }, [open, parsedValue]);

  const updatePosition = React.useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popoverWidth = 284;
    const popoverHeight = 336;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < popoverHeight && rect.top > popoverHeight;

    let left = rect.left;
    if (left + popoverWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - popoverWidth - 12);
    }

    const top = openUpward ? rect.top - 6 : rect.bottom + 6;
    setCoords({ top, left, openUpward });
  }, []);

  React.useEffect(() => {
    if (!open) return;
    updatePosition();

    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, updatePosition]);

  // Build 42-day calendar grid (6 rows x 7 cols)
  const calendarDays = React.useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstOfMonth.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{
      iso: string;
      day: number;
      inCurrentMonth: boolean;
    }> = [];

    // Leading days from previous month
    const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
    const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      cells.push({
        iso: toIsoDate(prevYear, prevMonth, d),
        day: d,
        inCurrentMonth: false,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: toIsoDate(viewYear, viewMonth, d),
        day: d,
        inCurrentMonth: true,
      });
    }

    // Trailing days from next month
    const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
    const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
    let nextDay = 1;
    while (cells.length < 42) {
      cells.push({
        iso: toIsoDate(nextYear, nextMonth, nextDay),
        day: nextDay,
        inCurrentMonth: false,
      });
      nextDay++;
    }

    return cells;
  }, [viewYear, viewMonth]);

  const isDateDisabled = (iso: string) => {
    if (min && iso < min) return true;
    if (max && iso > max) return true;
    return false;
  };

  const handleSelectDate = (iso: string) => {
    if (isDateDisabled(iso)) return;
    onChange(iso);
    setOpen(false);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const heightCls =
    size === "sm"
      ? "h-8 px-2.5 text-[12px] rounded-lg"
      : size === "compact"
      ? "h-8 px-2.5 text-[12px] rounded-lg"
      : "h-9 px-3 text-[12.5px] rounded-xl";

  const displayLabel = formatDisplayDate(value);

  return (
    <div className={cn("relative w-full", className)}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          "w-full flex items-center justify-between gap-2 border border-input bg-background text-left transition-all",
          "hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary",
          open && "border-primary ring-2 ring-primary/20",
          disabled && "opacity-55 cursor-not-allowed bg-muted/40",
          heightCls
        )}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          <CalendarIcon
            className={cn(
              "size-3.5 shrink-0 transition-colors",
              open || value ? "text-primary" : "text-muted-foreground"
            )}
          />
          <span
            className={cn(
              "truncate tabular-nums",
              displayLabel ? "font-medium text-foreground" : "text-muted-foreground"
            )}
          >
            {displayLabel || placeholder}
          </span>
        </span>

        <span className="flex items-center gap-1 shrink-0">
          {value && !required && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear date"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="size-3" />
            </span>
          )}
          <ChevronDown
            className={cn(
              "size-3.5 text-muted-foreground transition-transform duration-150",
              open && "rotate-180 text-primary"
            )}
          />
        </span>
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: 284,
              transform: coords.openUpward ? "translateY(-100%)" : undefined,
            }}
            className="z-[9999] rounded-xl border border-border bg-card shadow-xl p-3 space-y-2.5 animate-in fade-in zoom-in-95 duration-100"
          >
            {/* Header Bar */}
            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={
                  viewMode === "days"
                    ? handlePrevMonth
                    : () => setViewYear((y) => y - 1)
                }
                className="flex size-7 items-center justify-center rounded-lg border border-transparent hover:border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                aria-label={viewMode === "days" ? "Previous month" : "Previous year"}
              >
                <ChevronLeft className="size-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setViewMode((m) => (m === "days" ? "months" : "days"))}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12.5px] font-semibold text-foreground hover:bg-muted transition-colors"
              >
                <span>
                  {viewMode === "days"
                    ? `${MONTHS[viewMonth]} ${viewYear}`
                    : String(viewYear)}
                </span>
                <ChevronDown
                  className={cn(
                    "size-3 text-muted-foreground transition-transform",
                    viewMode === "months" && "rotate-180 text-primary"
                  )}
                />
              </button>

              <button
                type="button"
                onClick={
                  viewMode === "days"
                    ? handleNextMonth
                    : () => setViewYear((y) => y + 1)
                }
                className="flex size-7 items-center justify-center rounded-lg border border-transparent hover:border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                aria-label={viewMode === "days" ? "Next month" : "Next year"}
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>

            {viewMode === "days" ? (
              <>
                {/* Weekday Header */}
                <div className="grid grid-cols-7 gap-0.5 text-center">
                  {WEEKDAYS.map((wd) => (
                    <div
                      key={wd}
                      className="text-[10.5px] font-semibold text-muted-foreground py-1"
                    >
                      {wd}
                    </div>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-0.5">
                  {calendarDays.map((cell) => {
                    const isSelected = value === cell.iso;
                    const isToday = todayIso === cell.iso;
                    const cellDisabled = isDateDisabled(cell.iso);

                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={cellDisabled}
                        onClick={() => handleSelectDate(cell.iso)}
                        className={cn(
                          "h-8 w-full rounded-lg text-[12px] tabular-nums transition-all flex items-center justify-center relative",
                          cellDisabled && "opacity-30 cursor-not-allowed",
                          !cellDisabled &&
                            !isSelected &&
                            "hover:bg-primary/10 hover:text-primary",
                          isSelected
                            ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                            : cell.inCurrentMonth
                            ? "text-foreground font-medium"
                            : "text-muted-foreground/55",
                          isToday && !isSelected && "ring-1 ring-primary/50 text-primary font-semibold"
                        )}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              /* Quick Month + Year Grid */
              <div className="space-y-2 py-1">
                <div className="grid grid-cols-3 gap-1.5">
                  {MONTHS_SHORT.map((mLabel, mIdx) => {
                    const isCurrent = mIdx === viewMonth;
                    return (
                      <button
                        key={mLabel}
                        type="button"
                        onClick={() => {
                          setViewMonth(mIdx);
                          setViewMode("days");
                        }}
                        className={cn(
                          "h-8 rounded-lg text-[12px] font-medium transition-colors",
                          isCurrent
                            ? "bg-primary text-primary-foreground font-semibold"
                            : "text-foreground hover:bg-primary/10 hover:text-primary"
                        )}
                      >
                        {mLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick Footer Actions */}
            <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-border">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleSelectDate(todayIso)}
                  className="rounded-md px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary/10 transition-colors"
                >
                  Today
                </button>
                {showTermPresets && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSelectDate(addYearsIso(value || todayIso, 1))}
                      className="rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    >
                      +1 Yr
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectDate(addYearsIso(value || todayIso, 2))}
                      className="rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    >
                      +2 Yrs
                    </button>
                  </>
                )}
              </div>

              {!required && value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                  className="rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
