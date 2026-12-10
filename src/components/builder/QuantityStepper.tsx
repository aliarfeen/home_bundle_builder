interface QuantityStepperProps {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  /** Decrement is disabled at or below this value. Defaults to 0. */
  minQuantity?: number;
  size?: 'sm' | 'md';
  itemName?: string;
}

export function QuantityStepper({
  quantity,
  onIncrement,
  onDecrement,
  minQuantity = 0,
  size = 'md',
  itemName = 'item',
}: QuantityStepperProps) {
  const isCompact = size === 'sm';
  const btnSize = isCompact ? 'h-5 w-5 text-xs' : 'h-6 w-6 text-sm';
  const isAtMin = quantity <= minQuantity;
  const buttonClass = `${btnSize} flex items-center justify-center rounded border border-border-default bg-surface-muted font-medium text-text-primary transition-colors hover:bg-surface-muted-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-purple disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface-muted`;

  return (
    <div className="inline-flex items-center gap-2" role="group" aria-label={`${itemName} quantity`}>
      <button
        type="button"
        onClick={onDecrement}
        disabled={isAtMin}
        aria-label={`Decrease ${itemName} quantity`}
        title={isAtMin && minQuantity > 0 ? `${itemName} is required` : undefined}
        className={buttonClass}
      >
        <span aria-hidden="true">−</span>
      </button>
      <span
        aria-live="polite"
        className={`min-w-[1.25rem] text-center font-medium tabular-nums text-text-primary ${
          isCompact ? 'text-xs' : 'text-sm'
        }`}
      >
        {quantity}
      </span>
      <button
        type="button"
        onClick={onIncrement}
        aria-label={`Increase ${itemName} quantity`}
        className={buttonClass}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}
