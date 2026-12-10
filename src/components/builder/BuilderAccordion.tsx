import { useLayoutEffect, useRef } from 'react';
import type { BuilderStep, Product } from '@shared/types';
import { getQuantityKey } from '../../utils/bundleCalculations';
import { ProductCard } from './ProductCard';
import { StepHeader } from './StepHeader';

interface BuilderAccordionProps {
  steps: BuilderStep[];
  products: Product[];
  openStepId: string;
  activeVariants: Record<string, string>;
  onToggleStep: (stepId: string) => void;
  onNextStep: () => string | undefined;
  onSelectVariant: (productId: string, variantId: string) => void;
  getItemQuantity: (productId: string, variantId?: string) => number;
  getMinQuantity: (key: string) => number;
  getStepSelectedCount: (stepId: string) => number;
  isProductSelected: (productId: string) => boolean;
  onIncrement: (key: string) => void;
  onDecrement: (key: string) => void;
  onLearnMore: (product: Product) => void;
}

function getStepGridClasses(itemCount: number): string {
  if (itemCount === 1) {
    return 'grid grid-cols-1 gap-4 md:mx-auto md:max-w-xs xl:max-w-md';
  }
  if (itemCount === 2) {
    return 'grid grid-cols-1 gap-4 md:mx-auto md:max-w-xl md:grid-cols-2 md:gap-4 xl:max-w-none';
  }
  return 'grid grid-cols-1 gap-4 md:grid-cols-5 md:gap-2.5 lg:gap-4 xl:grid-cols-2 xl:gap-4';
}

export function BuilderAccordion({
  steps,
  products,
  openStepId,
  activeVariants,
  onToggleStep,
  onNextStep,
  onSelectVariant,
  getItemQuantity,
  getMinQuantity,
  getStepSelectedCount,
  isProductSelected,
  onIncrement,
  onDecrement,
  onLearnMore,
}: BuilderAccordionProps) {
  const nextStepToFocus = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (nextStepToFocus.current !== openStepId) return;
    nextStepToFocus.current = null;
    const header = document.getElementById(`step-header-${openStepId}`);
    header?.focus({ preventScroll: true });
    header?.scrollIntoView({ block: 'start', inline: 'nearest' });
  }, [openStepId]);

  function advanceStep() {
    nextStepToFocus.current = onNextStep() ?? null;
  }

  return (
    <div className="space-y-3">
      {steps.map((step) => {
        const isOpen = openStepId === step.id;
        const stepProducts = products.filter((p) => p.stepId === step.id);
        const hasOddLastItem = stepProducts.length % 2 === 1 && stepProducts.length > 1;
        const panelId = `step-panel-${step.id}`;
        const buttonId = `step-header-${step.id}`;

        return (
          <section
            key={step.id}
            className={
              isOpen
                ? 'rounded-xl bg-brand-tint px-4 pb-6 pt-3.5 sm:px-6'
                : 'border-b border-border-default px-1'
            }
          >
            <StepHeader
              step={step}
              totalSteps={steps.length}
              isOpen={isOpen}
              selectedCount={getStepSelectedCount(step.id)}
              panelId={panelId}
              buttonId={buttonId}
              onToggle={() => onToggleStep(step.id)}
            />

            {isOpen && (
              <div id={panelId} role="region" aria-labelledby={buttonId} className="mt-1">
                <div className={getStepGridClasses(stepProducts.length)}>
                  {stepProducts.map((product, index) => {
                    const activeVariantId = activeVariants[product.id];
                    const qtyKey = getQuantityKey(product.id, activeVariantId);
                    const isLastOdd = hasOddLastItem && index === stepProducts.length - 1;

                    return (
                      <div
                        key={product.id}
                        className={
                          isLastOdd
                            ? 'xl:col-span-2 xl:mx-auto xl:w-[calc(50%-0.5rem)]'
                            : ''
                        }
                      >
                        <ProductCard
                          product={product}
                          activeVariantId={activeVariantId}
                          quantity={getItemQuantity(product.id, activeVariantId)}
                          minQuantity={getMinQuantity(qtyKey)}
                          isSelected={isProductSelected(product.id)}
                          onSelectVariant={(variantId) => onSelectVariant(product.id, variantId)}
                          onIncrement={() => onIncrement(qtyKey)}
                          onDecrement={() => onDecrement(qtyKey)}
                          onLearnMore={onLearnMore}
                        />
                      </div>
                    );
                  })}
                </div>

                {step.nextButtonLabel && (
                  <div className="mt-6 flex justify-center">
                    <button
                      type="button"
                      onClick={advanceStep}
                      className="rounded-lg border border-brand-purple bg-white px-6 py-2.5 text-xs font-semibold text-brand-purple transition-colors hover:bg-brand-purple hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
                    >
                      {step.nextButtonLabel}
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
