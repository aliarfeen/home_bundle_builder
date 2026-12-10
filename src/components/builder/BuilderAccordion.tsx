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
  onNextStep: () => void;
  onSelectVariant: (productId: string, variantId: string) => void;
  getItemQuantity: (productId: string, variantId?: string) => number;
  getMinQuantity: (key: string) => number;
  getStepSelectedCount: (stepId: string) => number;
  isProductSelected: (productId: string) => boolean;
  onIncrement: (key: string) => void;
  onDecrement: (key: string) => void;
  onLearnMore: (product: Product) => void;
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
  return (
    <div className="divide-y divide-border-default">
      {steps.map((step) => {
        const isOpen = openStepId === step.id;
        const stepProducts = products.filter((p) => p.stepId === step.id);
        const hasOddLastItem = stepProducts.length % 2 === 1 && stepProducts.length > 1;
        const panelId = `step-panel-${step.id}`;
        const buttonId = `step-header-${step.id}`;

        return (
          <section
            key={step.id}
            className={isOpen ? 'rounded-xl bg-brand-tint px-4 pb-6 pt-3 sm:px-6' : 'px-2 py-1'}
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
              <div id={panelId} role="region" aria-labelledby={buttonId} className="mt-3">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-3 xl:gap-4">
                  {stepProducts.map((product, index) => {
                    const activeVariantId = activeVariants[product.id];
                    const qtyKey = getQuantityKey(product.id, activeVariantId);
                    const isLastOdd = hasOddLastItem && index === stepProducts.length - 1;

                    return (
                      <div
                        key={product.id}
                        className={
                          isLastOdd
                            ? 'md:col-span-2 md:mx-auto md:w-[calc(50%-0.375rem)] xl:w-[calc(50%-0.5rem)]'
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
                      onClick={onNextStep}
                      className="rounded-lg border border-brand-purple bg-white px-5 py-2.5 text-sm font-semibold text-brand-purple transition-colors hover:bg-brand-purple hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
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
