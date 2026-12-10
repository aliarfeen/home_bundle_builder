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
        <svg aria-hidden="true" className="h-5 w-5 text-text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <rect x="4" y="4" width="16" height="14" rx="2" />
          <circle cx="12" cy="11" r="3" />
          <path d="M9 20h6" />
        </svg>
      );
    case 'shield':
      return (
        <svg aria-hidden="true" className="h-5 w-5 text-text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z" />
        </svg>
      );
    case 'sensor':
      return (
        <svg aria-hidden="true" className="h-5 w-5 text-text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <rect x="8" y="4" width="8" height="10" rx="2" />
          <path d="M5 16c2 2 12 2 14 0" />
          <path d="M7 19c1.5 1.5 8.5 1.5 10 0" />
        </svg>
      );
    default:
      return (
        <svg aria-hidden="true" className="h-5 w-5 text-text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M3 10l9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10z" />
          <path d="M9 21V12h6v9" />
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
      className="flex w-full items-center justify-between rounded-lg py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
    >
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-text-secondary">
          STEP {step.stepNumber} OF {totalSteps}
        </div>
        <div className="mt-1 flex items-center gap-2.5">
          <StepIcon icon={step.icon} />
          <span className="text-lg font-semibold text-text-primary">{step.title}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {isOpen && (
          <span className="text-xs font-medium text-brand-purple">
            {selectedCount} selected
          </span>
        )}
        <svg
          className={`h-3.5 w-3.5 text-brand-purple transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
          viewBox="0 0 12 8"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M6 7.4L0.6 2L2 0.6L6 4.6L10 0.6L11.4 2L6 7.4Z" />
        </svg>
      </div>
    </button>
    </h2>
  );
}
