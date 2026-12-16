"use client";

import * as React from "react";
import { Slot } from "radix-ui";
import { cn } from "@/lib/cn";

interface ShimmerButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  children: React.ReactNode;
}

/**
 * Magic UI-inspired primary CTA button with restrained surface sheen on pointer hover
 * (respecting design.md #131118 obsidian surface and prefers-reduced-motion).
 */
export function ShimmerButton({
  asChild = false,
  className,
  children,
  ...props
}: ShimmerButtonProps) {
  const classes = cn(
    "group relative inline-flex h-14 cursor-pointer items-center justify-center gap-2.5 overflow-hidden rounded-lg bg-[#131118] px-6 text-base font-medium text-white transition-[transform,background-color] duration-150 [transition-timing-function:var(--ease-out)] hover:bg-[#2b292f] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#131118] disabled:pointer-events-none disabled:opacity-50",
    className
  );

  if (asChild && React.isValidElement<{ children?: React.ReactNode }>(children)) {
    return (
      <Slot.Root className={classes} {...props}>
        {React.cloneElement(
          children,
          undefined,
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full motion-reduce:hidden"
            />
            <span className="relative z-10 inline-flex items-center gap-2.5">
              {children.props.children}
            </span>
          </>
        )}
      </Slot.Root>
    );
  }

  return (
    <button className={classes} {...props}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full motion-reduce:hidden"
      />
      <span className="relative z-10 inline-flex items-center gap-2.5">
        {children}
      </span>
    </button>
  );
}
