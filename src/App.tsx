import { useState } from 'react';
import type { Product } from '@shared/types';
import { BuilderAccordion } from './components/builder/BuilderAccordion';
import { CheckoutModal, LearnMoreModal } from './components/Modals';
import { ReviewPanel } from './components/review/ReviewPanel';
import { useBundleBuilder } from './hooks/useBundleBuilder';

export function App() {
  const {
    config,
    isLoading,
    error,
    openStepId,
    toggleStep,
    goToNextStep,
    activeVariants,
    selectVariant,
    getItemQuantity,
    getMinQuantity,
    incrementQuantity,
    decrementQuantity,
    reviewGroups,
    totals,
    getStepSelectedCount,
    isProductSelected,
    saveSystem,
    saveStatus,
  } = useBundleBuilder();

  const [learnMoreProduct, setLearnMoreProduct] = useState<Product | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  if (isLoading) {
    return (
      <main
        aria-busy="true"
        className="flex min-h-screen items-center justify-center bg-white text-sm text-text-secondary"
      >
        Loading your security system builder...
      </main>
    );
  }

  if (error || !config) {
    return (
      <main
        role="alert"
        className="flex min-h-screen items-center justify-center bg-white p-6 text-sm text-price-strike"
      >
        {error ?? 'Unable to load bundle configuration.'}
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-white text-text-primary">
      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="sr-only">Build your security system</h1>
        <div className="flex flex-col gap-8 xl:flex-row xl:items-start xl:gap-6">
          <div className="min-w-0 xl:flex-1">
            <BuilderAccordion
              steps={config.steps}
              products={config.products}
              openStepId={openStepId}
              activeVariants={activeVariants}
              onToggleStep={toggleStep}
              onNextStep={goToNextStep}
              onSelectVariant={selectVariant}
              getItemQuantity={getItemQuantity}
              getMinQuantity={getMinQuantity}
              getStepSelectedCount={getStepSelectedCount}
              isProductSelected={isProductSelected}
              onIncrement={incrementQuantity}
              onDecrement={decrementQuantity}
              onLearnMore={setLearnMoreProduct}
            />
          </div>

          <div className="w-full xl:sticky xl:top-6 xl:w-[380px] xl:shrink-0">
            <ReviewPanel
              reviewGroups={reviewGroups}
              totals={totals}
              shipping={config.shipping}
              guarantee={config.guarantee}
              financing={config.financing}
              saveStatus={saveStatus}
              getMinQuantity={getMinQuantity}
              onIncrement={incrementQuantity}
              onDecrement={decrementQuantity}
              onCheckout={() => setIsCheckoutOpen(true)}
              onSaveSystem={() => void saveSystem()}
            />
          </div>
        </div>
      </main>

      <LearnMoreModal
        product={learnMoreProduct}
        activeVariantId={learnMoreProduct ? activeVariants[learnMoreProduct.id] : undefined}
        onClose={() => setLearnMoreProduct(null)}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        reviewGroups={reviewGroups}
        totals={totals}
        onClose={() => setIsCheckoutOpen(false)}
      />
    </div>
  );
}

export default App;
