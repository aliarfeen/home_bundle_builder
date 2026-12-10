import type { BuilderStep } from '@shared/types';

interface StepHeaderProps {
  step: BuilderStep;
  totalSteps: number;
  isOpen: boolean;
  selectedCount: number;
  panelId: string;
  buttonId: string;
  onToggle: () => void;
}

function StepIcon({ icon }: { icon: string }) {
  switch (icon) {
    case 'camera':
      return (
        <svg
          aria-hidden="true"
          className="h-5 w-5 shrink-0 text-text-secondary"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="5" y="3.5" width="14" height="13.5" rx="2.5" />
          <circle cx="12" cy="10.25" r="3" />
          <path d="M12 17v3" />
          <path d="M8.5 20h7" />
        </svg>
      );
    case 'shield':
      return (
        <svg
          aria-hidden="true"
          className="h-5 w-5 shrink-0 text-text-secondary"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z" />
        </svg>
      );
    case 'sensor':
      return (
        <svg
          aria-hidden="true"
          className="h-5 w-5 shrink-0 text-text-secondary"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="8" y="3.5" width="8" height="9.5" rx="2.25" />
          <circle cx="12" cy="8.25" r="1.1" fill="currentColor" stroke="none" />
          <path d="M6 16c3.2 2.2 8.8 2.2 12 0" />
          <path d="M8.25 19c2.1 1.4 5.4 1.4 7.5 0" />
        </svg>
      );
    default:
      return (
        <svg
          aria-hidden="true"
          className="h-5 w-5 shrink-0 text-text-secondary"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 9.5L12 4l7 5.5" />
          <rect x="6.5" y="11.5" width="2.5" height="2.5" rx="0.4" />
          <rect x="10.75" y="11.5" width="2.5" height="2.5" rx="0.4" />
          <rect x="15" y="11.5" width="2.5" height="2.5" rx="0.4" />
          <rect x="6.5" y="16" width="2.5" height="2.5" rx="0.4" />
          <rect x="10.75" y="16" width="2.5" height="2.5" rx="0.4" />
          <rect x="15" y="16" width="2.5" height="2.5" rx="0.4" />
        </svg>
      );
  }
}

export function StepHeader({
  step,
  totalSteps,
  isOpen,
  selectedCount,
  panelId,
  buttonId,
  onToggle,
}: StepHeaderProps) {
  return (
    <h2>
      <button
        id={buttonId}
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="w-full rounded-lg text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
      >
        <div
          className={`border-b pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-text-secondary ${
            isOpen ? 'border-brand-border' : 'border-border-default'
          }`}
        >
          STEP {step.stepNumber} OF {totalSteps}
        </div>

        <div className="flex items-center justify-between py-3.5">
          <div className="flex items-center gap-2.5">
            <StepIcon icon={step.icon} />
            <span className="text-lg font-semibold leading-snug text-text-primary">
              {step.title}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isOpen && (
              <span className="text-xs font-medium text-brand-purple">
                {selectedCount} selected
              </span>
            )}
            <svg
              className={`h-2 w-2.5 text-brand-purple transition-transform ${
                isOpen ? 'rotate-180' : ''
              }`}
              viewBox="0 0 10 6"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M5 6L0 0H10L5 6Z" />
            </svg>
          </div>
        </div>
      </button>
    </h2>
  );
}
