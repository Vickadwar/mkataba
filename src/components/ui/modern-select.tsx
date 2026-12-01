"use client";

/**
 * ============================================================================
 * MODERN ENTERPRISE SELECT DROPDOWN COMPONENT (PORTAL-RENDERED)
 * FILE: src/components/ui/modern-select.tsx
 * ============================================================================
 *
 * Uses a React Portal rendered to `document.body` with dynamic fixed viewport
 * coordinates so dropdown menus are NEVER clipped by parent cards, tables,
 * modals, or overflow containers.
 */

import * as React from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  icon?: React.ElementType;
}

interface ModernSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  icon?: React.ElementType;
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
  size?: "compact" | "sm" | "default";
  direction?: "up" | "down" | "auto";
  disabled?: boolean;
}

export function ModernSelect({
  value,
  onChange,
  options,
  placeholder = "Select an option",
  icon: Icon,
  className,
  triggerClassName,
  contentClassName,
  size = "default",
  direction = "auto",
  disabled = false,
}: ModernSelectProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [menuStyle, setMenuStyle] = React.useState<React.CSSProperties>({});

  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const selectedOption = options.find((opt) => opt.value === value);

  const updateMenuPosition = React.useCallback(() => {
    if (!triggerRef.current || typeof window === "undefined") return;
    const rect = triggerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;
    const estimatedHeight = Math.min(260, Math.max(88, options.length * 38 + 16));
    const spaceBelow = viewportHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;

    let openUp = false;
    if (direction === "up") {
      openUp = true;
    } else if (direction === "down") {
      openUp = false;
    } else {
      openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
    }

    const hasLongLabel = options.some((o) => o.label.length > 26);
    const desiredWidth = hasLongLabel ? Math.max(rect.width, 300) : Math.max(rect.width, 210);
    const width = Math.min(desiredWidth, viewportWidth - 16);
    const left = Math.min(Math.max(8, rect.left), viewportWidth - width - 8);
    const maxHeight = Math.max(140, Math.min(280, openUp ? spaceAbove : spaceBelow));

    if (openUp) {
      setMenuStyle({
        position: "fixed",
        left,
        bottom: viewportHeight - rect.top + 6,
        width,
        maxHeight,
        zIndex: 9999,
      });
    } else {
      setMenuStyle({
        position: "fixed",
        left,
        top: rect.bottom + 6,
        width,
        maxHeight,
        zIndex: 9999,
      });
    }
  }, [direction, options.length]);

  const handleToggleOpen = () => {
    if (disabled) return;
    if (!isOpen) {
      updateMenuPosition();
    }
    setIsOpen((prev) => !prev);
  };

  // Reposition on scroll / resize while open
  React.useEffect(() => {
    if (!isOpen) return;
    updateMenuPosition();
    const handleReposition = () => updateMenuPosition();
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [isOpen, updateMenuPosition]);

  // Close when clicking outside trigger OR portal menu
  React.useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Close on Escape
  React.useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  return (
    <div className={cn("relative", className)}>
      <button
        ref={triggerRef}
        type="button"
        suppressHydrationWarning
        disabled={disabled}
        onClick={handleToggleOpen}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-lg border border-input bg-background text-foreground transition-all focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs select-none",
          size === "compact" && "px-2 py-1 text-xs h-7",
          size === "sm" && "px-2.5 py-1.5 text-xs h-8",
          size === "default" && "px-3 py-2 text-xs h-9",
          disabled && "opacity-50 cursor-not-allowed bg-muted",
          isOpen && "ring-1 ring-primary border-primary",
          triggerClassName
        )}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          {Icon && <Icon className="size-3.5 text-muted-foreground shrink-0" />}
          {selectedOption?.icon && (
            <selectedOption.icon className="size-3.5 text-primary shrink-0" />
          )}
          <span className="truncate font-medium">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption?.badge && (
            <span className="rounded bg-muted px-1.5 py-0.2 text-[9px] font-mono text-muted-foreground shrink-0">
              {selectedOption.badge}
            </span>
          )}
        </div>

        <ChevronDown
          className={cn(
            "size-3.5 text-muted-foreground shrink-0 transition-transform duration-200",
            isOpen && "rotate-180 text-foreground"
          )}
        />
      </button>

      {isOpen &&
        mounted &&
        createPortal(
          <div
            ref={menuRef}
            style={menuStyle}
            className={cn(
              "overflow-y-auto rounded-xl border border-border bg-card p-1 shadow-2xl animate-in fade-in zoom-in-95 duration-100 scrollbar-thin",
              contentClassName
            )}
          >
            {options.length === 0 ? (
              <div className="px-3 py-2 text-xs text-muted-foreground text-center">
                No options available
              </div>
            ) : (
              options.map((option) => {
                const isSelected = option.value === value;
                const OptionIcon = option.icon;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleSelect(option.value)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs text-left transition-colors",
                      isSelected
                        ? "bg-primary/10 text-primary font-bold"
                        : "text-foreground hover:bg-muted/70 font-medium"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {OptionIcon && (
                        <OptionIcon
                          className={cn(
                            "size-3.5 shrink-0",
                            isSelected ? "text-primary" : "text-muted-foreground"
                          )}
                        />
                      )}
                      <div className="min-w-0">
                        <div className="leading-snug flex items-center gap-1.5 flex-wrap">
                          <span className="whitespace-normal break-words">{option.label}</span>
                          {option.badge && (
                            <span className="rounded bg-muted px-1.5 py-0.2 text-[9px] font-mono text-muted-foreground font-normal shrink-0">
                              {option.badge}
                            </span>
                          )}
                        </div>
                        {option.description && (
                          <div className="text-[10.5px] text-muted-foreground leading-snug mt-0.5 font-normal whitespace-normal">
                            {option.description}
                          </div>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <Check className="size-3.5 text-primary shrink-0 ml-2" />
                    )}
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
