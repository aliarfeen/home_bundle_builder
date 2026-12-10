import type { ProductVariant } from '@shared/types';

interface VariantSelectorProps {
  productName: string;
  variants: ProductVariant[];
  activeVariantId: string;
  onSelect: (variantId: string) => void;
}

export function VariantSelector({
  productName,
  variants,
  activeVariantId,
  onSelect,
}: VariantSelectorProps) {
  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label={`${productName} color`}>
      {variants.map((variant) => {
        const isActive = variant.id === activeVariantId;
        return (
          <button
            key={variant.id}
            type="button"
            onClick={() => onSelect(variant.id)}
            aria-pressed={isActive}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-purple ${
              isActive
                ? 'border-savings-green bg-white text-text-primary shadow-xs'
                : 'border-border-default bg-white text-text-secondary hover:border-border-hover'
            }`}
          >
            {variant.thumbnail ? (
              <img
                src={variant.thumbnail}
                alt=""
                className="h-3.5 w-3.5 rounded-full object-contain"
              />
            ) : variant.colorHex ? (
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-full border border-black/15"
                style={{ backgroundColor: variant.colorHex }}
              />
            ) : null}
            <span>{variant.label}</span>
          </button>
        );
      })}
    </div>
  );
}
