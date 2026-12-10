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
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="5.5" y="3" width="13" height="13" rx="2.5" />
          <circle cx="12" cy="9.5" r="3" />
          <circle cx="12" cy="9.5" r="1" fill="currentColor" stroke="none" />
          <path d="M10 16v2.25M14 16v2.25" />
          <rect x="7.5" y="18.25" width="9" height="2.25" rx="1" />
        </svg>
      );
    case 'shield':
      return (
        <svg
          aria-hidden="true"
          className="h-5 w-5 shrink-0 text-text-secondary"
          viewBox="0 0 19 22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
        >
          <path d="M1.10516 2.59496C1.10516 2.59496 1.14792 2.58438 1.17464 2.57908L8.42745 0.345281C8.83365 0.21824 9.27191 0.21824 9.67811 0.345281L16.9309 2.57908C16.9309 2.57908 16.9737 2.58967 17.0004 2.59496C17.0004 2.59496 17.0111 2.59496 17.0271 2.60026C17.0538 2.60555 17.0913 2.61614 17.1394 2.63202C17.2356 2.66378 17.3585 2.71142 17.4814 2.78023C17.7166 2.91786 17.8716 3.09783 17.8716 3.37309V11.4349C17.8716 12.3718 17.5188 13.3776 16.9042 14.4098C16.2949 15.4367 15.4504 16.4477 14.5258 17.3846C12.6712 19.2638 10.5386 20.7936 9.46432 21.487C9.21847 21.6458 8.90313 21.6458 8.65727 21.487C7.57763 20.7883 5.45043 19.2585 3.5958 17.3793C2.67117 16.4424 1.8267 15.4314 1.2174 14.4045C0.608097 13.3776 0.25 12.3718 0.25 11.4296V3.37309C0.25 3.09783 0.399653 2.91786 0.640166 2.78023C0.75775 2.71142 0.880679 2.66378 0.982229 2.63202C1.03033 2.61614 1.06774 2.60555 1.09447 2.60026C1.10516 2.60026 1.11585 2.60026 1.12119 2.59496H1.10516Z" />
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
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="8.5" y="3.5" width="7" height="7" rx="1.75" />
          <circle cx="10.75" cy="7" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="13.25" cy="7" r="0.8" fill="currentColor" stroke="none" />
          <path d="M6.5 14.5c3 2.2 8 2.2 11 0" />
          <path d="M4.5 17.5c4.2 2.8 10.8 2.8 15 0" />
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
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9.5 6L12 3.5L14.5 6" />
          <circle cx="7.5" cy="9.5" r="1.2" />
          <circle cx="12" cy="9.5" r="1.2" />
          <circle cx="16.5" cy="9.5" r="1.2" />
          <circle cx="7.5" cy="13.75" r="1.2" />
          <circle cx="12" cy="13.75" r="1.2" />
          <circle cx="16.5" cy="13.75" r="1.2" />
          <circle cx="7.5" cy="18" r="1.2" />
          <circle cx="12" cy="18" r="1.2" />
          <circle cx="16.5" cy="18" r="1.2" />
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
        className="w-full scroll-mt-6 rounded-lg text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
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
