import { Check } from "lucide-react";

export interface LifecycleStep {
  key: string;
  label: string;
  description?: string | undefined;
}

export interface LifecycleStepperProps {
  steps: readonly LifecycleStep[];
  currentKey: string;
  nextActionText?: string | undefined;
  ariaLabel?: string | undefined;
}

export function LifecycleStepper({
  steps,
  currentKey,
  nextActionText,
  ariaLabel = "Workflow progress",
}: LifecycleStepperProps) {
  const currentIndex = steps.findIndex((step) => step.key === currentKey);

  return (
    <div className="space-y-2 border border-border-default bg-bg-main p-3">
      <ol aria-label={ariaLabel} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {steps.map((step, index) => {
          const isCompleted = currentIndex > index;
          const isCurrent = currentIndex === index;

          return (
            <li
              key={step.key}
              aria-current={isCurrent ? "step" : undefined}
              className={`flex items-start gap-2.5 border p-2.5 ${
                isCurrent
                  ? "border-brand-primary bg-bg-active"
                  : isCompleted
                    ? "border-success/50 bg-bg-surface"
                    : "border-border-default bg-bg-surface opacity-75"
              }`}
            >
              <span
                className={`mt-0.5 flex size-5 shrink-0 items-center justify-center border text-xs font-semibold ${
                  isCompleted
                    ? "border-success bg-success/10 text-text-success"
                    : isCurrent
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-border-default bg-bg-main text-text-secondary"
                }`}
                aria-hidden="true"
              >
                {isCompleted ? <Check className="size-3.5" /> : index + 1}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-text-primary">{step.label}</p>
                {step.description && (
                  <p className="text-xs text-text-secondary">{step.description}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {nextActionText && (
        <p className="text-xs font-medium text-text-body">{nextActionText}</p>
      )}
    </div>
  );
}
