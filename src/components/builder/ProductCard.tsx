import type { Product } from '@shared/types';
import { formatBillingSuffix, formatPrice } from '../../utils/bundleCalculations';
import { QuantityStepper } from './QuantityStepper';
import { VariantSelector } from './VariantSelector';

interface ProductCardProps {
  product: Product;
  activeVariantId?: string;
  quantity: number;
  minQuantity?: number;
  isSelected: boolean;
  onSelectVariant: (variantId: string) => void;
  onIncrement: () => void;
  onDecrement: () => void;
  onLearnMore: (product: Product) => void;
}

export function ProductCard({
  product,
  activeVariantId,
  quantity,
  minQuantity = 0,
  isSelected,
  onSelectVariant,
  onIncrement,
  onDecrement,
  onLearnMore,
}: ProductCardProps) {
  const activeVariant = product.variants?.find((v) => v.id === activeVariantId);
  const displayImage = activeVariant?.image ?? product.image;
  const suffix = formatBillingSuffix(product.billingPeriod);
  const hasOriginalPrice =
    product.originalPrice !== undefined && product.originalPrice > product.price;
  const stepperLabel = activeVariant ? `${product.name} (${activeVariant.label})` : product.name;

  return (
    <article
      aria-label={product.name}
      className={`relative flex h-full flex-row items-stretch gap-3 overflow-hidden rounded-xl bg-white p-3.5 transition-all ${
        isSelected
          ? 'border-[1.5px] border-brand-purple shadow-xs'
          : 'border border-border-default hover:border-border-hover'
      }`}
    >
      {/* Left: Badge + Product Image */}
      <div className="relative flex w-24 shrink-0 flex-col items-center justify-center">
        {product.discountBadge && (
          <span className="absolute left-0 top-0 rounded-full bg-brand-purple px-2.5 py-0.5 text-[11px] font-semibold text-white">
            {product.discountBadge}
          </span>
        )}
        <img
          src={displayImage}
          alt={activeVariant ? `${product.name} in ${activeVariant.label}` : product.name}
          className="h-20 w-20 object-contain"
        />
      </div>

      {/* Right: Details, Variants, Stepper & Price */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
        <div>
          <h3 className="text-[15px] font-semibold leading-snug text-text-primary">
            {product.name}
          </h3>
          {product.description && (
            <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
              {product.description}{' '}
              {product.hasLearnMore && (
                <button
                  type="button"
                  onClick={() => onLearnMore(product)}
                  aria-label={`Learn more about ${product.name}`}
                  className="font-medium text-brand-purple underline underline-offset-2 hover:text-brand-purple-hover"
                >
                  Learn More
                </button>
              )}
            </p>
          )}
        </div>

        {product.variants && product.variants.length > 0 && activeVariantId && (
          <VariantSelector
            productName={product.name}
            variants={product.variants}
            activeVariantId={activeVariantId}
            onSelect={onSelectVariant}
          />
        )}

        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <QuantityStepper
            quantity={quantity}
            minQuantity={minQuantity}
            onIncrement={onIncrement}
            onDecrement={onDecrement}
            itemName={stepperLabel}
          />

          <div className="flex items-center gap-1.5 whitespace-nowrap text-right xl:flex-col xl:items-end xl:gap-0">
            {hasOriginalPrice && (
              <span className="text-xs font-medium text-price-strike line-through">
                <span className="sr-only">Was </span>
                {formatPrice(product.originalPrice!)}
                {suffix}
              </span>
            )}
            <span className="text-sm font-semibold text-text-primary">
              {product.price === 0 ? 'FREE' : `${formatPrice(product.price)}${suffix}`}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
