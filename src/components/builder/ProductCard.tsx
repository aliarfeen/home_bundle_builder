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
      className={`relative flex h-full flex-row items-stretch gap-3 overflow-hidden rounded-xl bg-white p-3.5 transition-all md:flex-col md:gap-2.5 md:p-2.5 lg:p-3.5 xl:flex-row xl:gap-3 xl:p-3.5 ${
        isSelected
          ? 'border-2 border-brand-purple shadow-xs'
          : 'border border-white shadow-2xs hover:border-brand-border xl:border-border-default xl:hover:border-border-hover'
      }`}
    >
      {product.discountBadge && (
        <span className="absolute left-2.5 top-2.5 z-10 rounded-full bg-brand-purple px-2.5 py-0.5 text-[10px] font-semibold leading-tight text-white">
          {product.discountBadge}
        </span>
      )}

      {/* Top (Tablet) / Left (Mobile & Desktop): Product Image */}
      <div className="flex w-24 shrink-0 flex-col items-center justify-center pt-3 md:w-full md:pb-1 md:pt-5 xl:w-24 xl:pb-0 xl:pt-3">
        <img
          src={displayImage}
          alt={activeVariant ? `${product.name} in ${activeVariant.label}` : product.name}
          className="h-20 w-20 object-contain md:h-24 md:w-24 lg:h-28 lg:w-28 xl:h-20 xl:w-20"
        />
      </div>

      {/* Bottom (Tablet) / Right (Mobile & Desktop): Details, Variants, Stepper & Price */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
        <div>
          <h3 className="text-[14px] font-semibold leading-snug text-text-primary lg:text-[15px]">
            {product.name}
          </h3>
          {product.description && (
            <p className="mt-1 text-[11px] leading-relaxed text-text-secondary lg:text-xs">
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

        <div className="mt-auto flex flex-col gap-2.5 pt-1">
          {product.variants && product.variants.length > 0 && activeVariantId && (
            <VariantSelector
              productName={product.name}
              variants={product.variants}
              activeVariantId={activeVariantId}
              onSelect={onSelectVariant}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <QuantityStepper
              quantity={quantity}
              minQuantity={minQuantity}
              maxQuantity={product.maxQuantity}
              onIncrement={onIncrement}
              onDecrement={onDecrement}
              itemName={stepperLabel}
            />

            <div className="flex items-baseline gap-1.5 whitespace-nowrap text-right xl:flex-col xl:items-end xl:gap-0">
              {hasOriginalPrice && (
                <span className="text-[11px] font-medium text-price-strike line-through lg:text-xs">
                  <span className="sr-only">Was </span>
                  {formatPrice(product.originalPrice!)}
                  {suffix}
                </span>
              )}
              <span className="text-xs font-semibold text-text-primary lg:text-sm">
                {product.price === 0 ? 'FREE' : `${formatPrice(product.price)}${suffix}`}
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
