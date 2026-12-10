interface QuantityStepperProps {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  /** Decrement is disabled at or below this value. Defaults to 0. */
  minQuantity?: number;
  /** Increment is disabled at or above this value. */
  maxQuantity?: number;
  size?: 'sm' | 'md';
  itemName?: string;
}

export function QuantityStepper({
  quantity,
  onIncrement,
  onDecrement,
  minQuantity = 0,
  maxQuantity = Infinity,
  size = 'md',
  itemName = 'item',
}: QuantityStepperProps) {
  const isCompact = size === 'sm';
  const btnSize = isCompact ? 'h-5 w-5 text-xs' : 'h-6 w-6 md:h-5 md:w-5 lg:h-6 lg:w-6 text-sm md:text-xs lg:text-sm';
  const isAtMin = quantity <= minQuantity;
  const baseButtonClass = `${btnSize} flex items-center justify-center rounded border border-border-default bg-surface-muted font-semibold transition-colors hover:bg-surface-muted-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-purple disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface-muted`;

  return (
    <div
      className="inline-flex items-center gap-1.5 lg:gap-2"
      role="group"
      aria-label={`${itemName} quantity`}
    >
      <button
        type="button"
        onClick={onDecrement}
        disabled={isAtMin}
        aria-label={`Decrease ${itemName} quantity`}
        title={isAtMin && minQuantity > 0 ? `${itemName} is required` : undefined}
        className={`${baseButtonClass} text-text-secondary`}
      >
        <span aria-hidden="true">−</span>
      </button>
      <span
        aria-live="polite"
        className={`min-w-[1rem] text-center font-semibold tabular-nums text-text-primary ${
          isCompact ? 'text-xs' : 'text-sm md:text-xs lg:text-sm'
        }`}
      >
        {quantity}
      </span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={quantity >= maxQuantity}
        aria-label={`Increase ${itemName} quantity`}
        className={`${baseButtonClass} text-brand-purple`}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}
