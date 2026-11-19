"use client";

/**
 * ============================================================================
 * MODERN ENTERPRISE SELECT DROPDOWN COMPONENT
 * FILE: src/components/ui/modern-select.tsx
 * ============================================================================
 * 
 * WHY WE NEED THIS COMPONENT:
 * Native browser `<select>` elements look dated, inconsistent across operating systems,
 * and lack support for rich metadata (such as icons, badges, secondary subtitles,
 * and custom design-token styling).
 * 
 * This modern enterprise dropdown select provides:
 * 1. Rich custom trigger with optional prefix icon and animated chevron indicator.
 * 2. Elegant floating popover with glassmorphism/card styling matching our theme.
 * 3. Support for option icons, subsidiary flags, department badges, and descriptions.
 * 4. Active item checkmark indicator and keyboard/click-outside dismissal.
 * 5. Versatile sizing (compact, default, small) suitable for inline forms and toolbars.
 */

import * as React from "react";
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
  const [openUpward, setOpenUpward] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  const handleToggleOpen = () => {
    if (disabled) return;
    if (!isOpen && containerRef.current && typeof window !== "undefined") {
      if (direction === "up") {
        setOpenUpward(true);
      } else if (direction === "down") {
        setOpenUpward(false);
      } else {
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        setOpenUpward(spaceBelow < 240 || size === "compact");
      }
    }
    setIsOpen(!isOpen);
  };

  // Close when clicking outside
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Close on Escape key
  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {/* Trigger Button */}
      <button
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

      {/* Floating Popover Options */}
      {isOpen && (
        <div
          className={cn(
            "absolute left-0 w-full min-w-[180px] max-h-60 overflow-y-auto rounded-xl border border-border bg-card p-1 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-150 scrollbar-thin",
            openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5",
            contentClassName
          )}
        >
          {options.map((option) => {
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
                    <div className="truncate flex items-center gap-1.5">
                      <span>{option.label}</span>
                      {option.badge && (
                        <span className="rounded bg-muted px-1.5 py-0.2 text-[9px] font-mono text-muted-foreground font-normal">
                          {option.badge}
                        </span>
                      )}
                    </div>
                    {option.description && (
                      <div className="text-[10px] text-muted-foreground truncate font-normal">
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
          })}
        </div>
      )}
    </div>
  );
}
