"use client";

import * as React from "react";
import { FiCreditCard, FiFileText, FiHome } from "react-icons/fi";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { cn } from "@/lib/cn";

export type CheckoutStepId = 1 | 2 | 3;

interface CheckoutStepperProps {
  currentStep: CheckoutStepId;
  onSelectStep?: (step: CheckoutStepId) => void;
}

export function CheckoutStepper({
  currentStep,
  onSelectStep,
}: CheckoutStepperProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const steps: Array<{
    id: CheckoutStepId;
    label: string;
    Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  }> = [
    { id: 1, label: t.checkout.stepAddress, Icon: FiHome },
    { id: 2, label: t.checkout.stepPayment, Icon: FiCreditCard },
    { id: 3, label: t.checkout.stepReview, Icon: FiFileText },
  ];

  return (
    <nav aria-label={t.checkout.pageTitle} className="mb-8">
      <ol className="flex items-center justify-between gap-2">
        {steps.map((step, index) => {
          const isReached = step.id <= currentStep;
          const canJump = step.id < currentStep && Boolean(onSelectStep);
          const { Icon } = step;
          return (
            <React.Fragment key={step.id}>
              <li className="flex min-w-0 shrink-0 flex-col items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  disabled={!canJump}
                  onClick={() => {
                    if (canJump && onSelectStep) onSelectStep(step.id);
                  }}
                  aria-label={step.label}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-lg border transition-colors sm:size-10",
                    isReached
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface-neutral text-foreground",
                    canJump ? "cursor-pointer hover:opacity-90" : "cursor-default"
                  )}
                  aria-current={step.id === currentStep ? "step" : undefined}
                >
                  <Icon className="size-4" aria-hidden={true} />
                </button>
                <span
                  className={cn(
                    "max-w-[78px] text-center text-[11px] leading-tight font-medium sm:max-w-none sm:text-xs",
                    isReached ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {step.label}
                </span>
              </li>

              {index < steps.length - 1 ? (
                <li
                  aria-hidden="true"
                  className={cn(
                    "mb-5 h-px min-w-3 flex-1 border-t border-dashed sm:mb-6",
                    step.id < currentStep ? "border-primary" : "border-border"
                  )}
                />
              ) : null}
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
