"use client";

/**
 * ============================================================================
 * INNOVATIVE WORDMARK LOGO — "mkataba" (Signature Flourish Wordmark)
 * FILE: src/components/ui/mkataba-logo.tsx
 * ============================================================================
 * Clean lowercase typographic wordmark with a subtle Indigo-Blue signature
 * stroke & precision seal dot — zero generic square monogram badges.
 */

import * as React from "react";
import { cn } from "@/lib/utils";

export interface MkatabaLogoProps {
  size?: "sm" | "md" | "lg";
  collapsed?: boolean;
  className?: string;
}

export function MkatabaLogo({
  size = "md",
  collapsed = false,
  className,
}: MkatabaLogoProps) {
  const sizeMap = {
    sm: { text: "text-[16px]", dot: "size-1.5", arcW: 34, arcH: 6 },
    md: { text: "text-[19px]", dot: "size-1.5", arcW: 42, arcH: 7 },
    lg: { text: "text-[23px]", dot: "size-2", arcW: 52, arcH: 8 },
  }[size];

  if (collapsed) {
    return (
      <span
        className={cn(
          "inline-flex flex-col items-center justify-center select-none leading-none",
          className
        )}
        aria-label="mkataba"
      >
        <span className="inline-flex items-baseline font-semibold tracking-[-0.06em] text-[20px] text-foreground">
          <span>m</span>
          <span className="ml-[1px] inline-block size-1.5 rounded-full bg-primary" />
        </span>
        <svg
          width="18"
          height="5"
          viewBox="0 0 24 6"
          fill="none"
          aria-hidden="true"
          className="-mt-0.5 text-primary"
        >
          <path
            d="M2 4.5C7.5 1.5 16.5 1.2 22 3.2"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex flex-col items-start select-none leading-none group",
        className
      )}
      aria-label="mkataba"
    >
      <span
        className={cn(
          "inline-flex items-baseline font-semibold tracking-[-0.045em] text-foreground",
          sizeMap.text
        )}
      >
        <span>mka</span>
        <span className="text-primary">taba</span>
        <span
          className={cn(
            "ml-[2px] inline-block rounded-full bg-primary transition-transform duration-200 group-hover:scale-125",
            sizeMap.dot
          )}
        />
      </span>
      {/* Subtle signature-pen flourish anchored beneath the wordmark */}
      <svg
        width={sizeMap.arcW}
        height={sizeMap.arcH}
        viewBox="0 0 48 8"
        fill="none"
        aria-hidden="true"
        className="ml-auto -mt-[1px] text-primary/75"
      >
        <path
          d="M2 5.8C14.5 2.0 31.0 1.4 46 3.6"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
