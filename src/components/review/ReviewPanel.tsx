import type { BundleConfig } from '@shared/types';
import type { SaveStatus } from '../../hooks/useBundleBuilder';
import {
  formatBillingSuffix,
  formatFinancingLabel,
  formatPrice,
  type BundleTotals,
  type ReviewGroup,
} from '../../utils/bundleCalculations';
import { QuantityStepper } from '../builder/QuantityStepper';

interface ReviewPanelProps {
  reviewGroups: ReviewGroup[];
  totals: BundleTotals;
  shipping: BundleConfig['shipping'];
  guarantee: BundleConfig['guarantee'];
  financing: BundleConfig['financing'];
  saveStatus: SaveStatus;
  getMinQuantity: (key: string) => number;
  onIncrement: (key: string) => void;
  onDecrement: (key: string) => void;
  onCheckout: () => void;
  onSaveSystem: () => void;
}

const SAVE_MESSAGES: Partial<Record<SaveStatus, { text: string; className: string }>> = {
  saved: {
    text: 'System saved! Your selections will be restored when you return.',
    className: 'text-savings-green',
  },
  'saved-local': {
    text: 'System saved on this device. Your selections will be restored when you return.',
    className: 'text-savings-green',
  },
  error: {
    text: "We couldn't save your system. Please check your browser storage settings.",
    className: 'text-price-strike',
  },
};

function renderPlanLabel(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) {
    return <span className="font-bold text-brand-purple">{name}</span>;
  }
  const accent = parts.pop();
  return (
    <>
      <span className="font-bold text-text-primary">{parts.join(' ')}</span>{' '}
      <span className="font-bold text-brand-purple">{accent}</span>
    </>
  );
}

export function ReviewPanel({
  reviewGroups,
  totals,
  shipping,
  guarantee,
  financing,
  saveStatus,
  getMinQuantity,
  onIncrement,
  onDecrement,
  onCheckout,
  onSaveSystem,
}: ReviewPanelProps) {
  const { hasShippableItems } = totals;
  const isFreeShipping = hasShippableItems && totals.shippingCost === 0;
  const saveMessage = SAVE_MESSAGES[saveStatus];

  return (
    <aside
      aria-labelledby="review-heading"
      className="rounded-2xl bg-brand-tint p-6 md:p-8 lg:p-10 xl:rounded-xl xl:p-6"
    >
      <div className="md:grid md:grid-cols-12 md:items-start md:gap-8 lg:gap-10 xl:block">
        {/* Left Column: Header + Itemized List + Shipping */}
        <div className="md:col-span-7">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-text-secondary md:hidden xl:block">
            Review
          </div>
          <h2
            id="review-heading"
            className="mt-1 text-[22px] font-semibold leading-tight text-text-primary md:mt-0 xl:mt-1"
          >
            Your security system
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
            Review your personalized protection system designed to keep what matters most safe.
          </p>

          {/* Grouped Line Items */}
          <div className="mt-6 space-y-5">
            {reviewGroups.length === 0 ? (
              <p className="rounded-lg border border-dashed border-brand-border bg-white/60 p-4 text-center text-xs text-text-secondary">
                Select cameras, plans, or sensors to build your system.
              </p>
            ) : (
              reviewGroups.map((group) => (
                <section key={group.category} aria-label={group.category}>
                  <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                    {group.category}
                  </h3>

                  <ul className="divide-y divide-divider">
                    {group.items.map((item) => {
                      const isPlan = group.category === 'Plan';
                      const suffix = formatBillingSuffix(item.billingPeriod);
                      const hasOriginal = item.lineOriginalTotal > item.lineTotal;

                      return (
                        <li
                          key={item.key}
                          className={`flex items-center justify-between py-2.5 ${isPlan ? 'gap-2 sm:gap-3' : 'gap-3'}`}
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            {!isPlan ? (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white p-1">
                                <img
                                  src={item.displayImage}
                                  alt=""
                                  className="h-full w-full object-contain"
                                />
                              </div>
                            ) : (
                              <span
                                aria-hidden="true"
                                className="relative inline-flex h-[22px] w-[19px] shrink-0 items-center justify-center"
                              >
                                <img
                                  src={item.displayImage}
                                  alt=""
                                  className="h-full w-full object-contain"
                                />
                                <span className="-mt-0.5 text-[4.5px] font-extrabold tracking-[0.06em] text-[#0046C7]">
                                  WYZE
                                </span>
                              </span>
                            )}
                            <span
                              className={
                                isPlan
                                  ? 'min-w-0 wrap-anywhere text-xs leading-snug tracking-tight sm:text-[15px]'
                                  : 'text-xs font-medium leading-snug text-text-primary'
                              }
                            >
                              {isPlan ? renderPlanLabel(item.displayName) : item.displayName}
                            </span>
                          </div>

                          <QuantityStepper
                            size="sm"
                            quantity={item.quantity}
                            minQuantity={getMinQuantity(item.key)}
                            maxQuantity={item.product.maxQuantity}
                            onIncrement={() => onIncrement(item.key)}
                            onDecrement={() => onDecrement(item.key)}
                            itemName={item.displayName}
                          />

                          <div className="flex shrink-0 flex-col items-end whitespace-nowrap text-right md:min-w-[6.75rem] md:flex-row md:items-baseline md:justify-end md:gap-2 xl:min-w-[4rem] xl:flex-col xl:items-end xl:gap-0">
                            {hasOriginal && (
                              <span className="text-[11px] text-text-muted line-through md:text-xs xl:text-[11px]">
                                {formatPrice(item.lineOriginalTotal)}
                                {suffix}
                              </span>
                            )}
                            <span className="text-xs font-semibold text-brand-purple">
                              {item.lineTotal === 0
                                ? 'FREE'
                                : `${formatPrice(item.lineTotal)}${suffix}`}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))
            )}
          </div>

          {/* Shipping Row */}
          <div className="mt-4 flex items-center justify-between border-t border-brand-border pt-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/svgs/Wyze%20Sense%20Keypad.svg"
                alt=""
                className="h-9 w-9 shrink-0"
              />
              <span className="text-xs font-medium text-text-primary">{shipping.label}</span>
            </div>

            <div className="flex flex-col items-end text-right md:flex-row md:items-baseline md:gap-2 xl:flex-col xl:items-end xl:gap-0">
              {isFreeShipping && shipping.price > 0 && (
                <span className="text-[11px] text-text-muted line-through md:text-xs xl:text-[11px]">
                  {formatPrice(shipping.price)}
                </span>
              )}
              <span className="text-xs font-semibold text-brand-purple">
                {isFreeShipping || !hasShippableItems ? 'FREE' : formatPrice(totals.shippingCost)}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Guarantee + Financing + Total + Checkout */}
        <div className="mt-6 md:col-span-5 md:mt-2 lg:mt-4 xl:mt-5">
          {/* Tablet-only Guarantee Block */}
          <div className="hidden items-center gap-4 md:flex xl:hidden">
            <img
              src={guarantee.badgeImage}
              alt={guarantee.badgeAlt}
              className="h-24 w-24 shrink-0 object-contain"
            />
            <div>
              <h3 className="text-[15px] font-semibold text-text-primary">{guarantee.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
                {guarantee.body}
              </p>
            </div>
          </div>

          {/* Financing + Total (badge on the left for mobile & desktop sidebar) */}
          <div className="flex items-center justify-between gap-3 md:mt-8 xl:mt-0">
            <img
              src={guarantee.badgeImage}
              alt={guarantee.badgeAlt}
              className="h-16 w-16 shrink-0 object-contain md:hidden xl:block"
            />

            <div className="flex flex-1 flex-col items-end">
              <div className="flex w-full flex-col items-end md:flex-row md:items-center md:justify-between xl:flex-col xl:items-end">
                {totals.oneTimeTotal > 0 && (
                  <span className="rounded-md bg-brand-purple px-3 py-1 text-[11px] font-medium text-white md:text-xs xl:px-2.5 xl:py-0.5 xl:text-[11px]">
                    {formatFinancingLabel(financing.label, totals.oneTimeTotal, financing.months)}
                  </span>
                )}
                <div
                  className="mt-2 flex items-baseline gap-2 md:mt-0 xl:mt-2"
                  aria-live="polite"
                >
                  {totals.originalTotal > totals.subtotal && (
                    <span className="text-sm font-medium text-text-muted line-through md:text-lg xl:text-sm">
                      <span className="sr-only">Original price </span>
                      {formatPrice(totals.originalTotal)}
                    </span>
                  )}
                  <span className="text-2xl font-bold tracking-tight text-brand-purple md:text-[28px] xl:text-2xl">
                    <span className="sr-only">Total </span>
                    {formatPrice(totals.grandTotal)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Savings Callout */}
          {totals.totalSavings > 0 && (
            <p className="mt-4 text-center text-xs font-semibold text-savings-green">
              Congrats! You&apos;re saving {formatPrice(totals.totalSavings)} on your security
              bundle!
            </p>
          )}

          {/* Checkout CTA */}
          <button
            type="button"
            onClick={onCheckout}
            disabled={totals.totalItemCount === 0}
            className="mt-3 w-full rounded-lg bg-brand-purple py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-purple-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple disabled:cursor-not-allowed disabled:opacity-50 xl:py-3"
          >
            Checkout
          </button>

          {/* Save for later */}
          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={onSaveSystem}
              disabled={saveStatus === 'saving'}
              className="text-xs font-medium text-text-secondary underline underline-offset-2 hover:text-text-primary disabled:opacity-50"
            >
              {saveStatus === 'saving' ? 'Saving...' : 'Save my system for later'}
            </button>

            <p role="status" className="min-h-0">
              {saveMessage && (
                <span className={`mt-1.5 block text-[11px] font-medium ${saveMessage.className}`}>
                  {saveMessage.text}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
