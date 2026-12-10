import type { Product } from '@shared/types';
import {
  formatBillingSuffix,
  formatPrice,
  type BundleTotals,
  type ReviewGroup,
} from '../utils/bundleCalculations';
import { Modal } from './Modal';

interface LearnMoreModalProps {
  product: Product | null;
  activeVariantId?: string;
  onClose: () => void;
}

export function LearnMoreModal({ product, activeVariantId, onClose }: LearnMoreModalProps) {
  const variant = product?.variants?.find((v) => v.id === activeVariantId);
  const image = variant?.image ?? product?.image;

  return (
    <Modal isOpen={product !== null} title={product?.name} onClose={onClose}>
      {product && (
        <>
          <div className="mt-4 flex justify-center rounded-xl bg-surface-muted p-4">
            <img src={image} alt={product.name} className="h-32 w-32 object-contain" />
          </div>

          {product.description && (
            <p className="mt-4 text-sm leading-relaxed text-text-secondary">
              {product.description}
            </p>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-border-default pt-4">
            <span className="text-base font-bold text-text-primary">
              {product.price === 0
                ? 'FREE'
                : `${formatPrice(product.price)}${formatBillingSuffix(product.billingPeriod)}`}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-brand-purple px-4 py-2 text-sm font-semibold text-white hover:bg-brand-purple-hover"
            >
              Got it
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

interface CheckoutModalProps {
  isOpen: boolean;
  reviewGroups: ReviewGroup[];
  totals: BundleTotals;
  onClose: () => void;
}

export function CheckoutModal({ isOpen, reviewGroups, totals, onClose }: CheckoutModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      title="Order Summary"
      subtitle={`Ready to proceed with your ${totals.totalItemCount}-item security bundle.`}
      onClose={onClose}
    >
      <ul className="mt-4 max-h-60 space-y-2 overflow-y-auto border-y border-border-default py-3">
        {reviewGroups
          .flatMap((g) => g.items)
          .map((item) => (
            <li key={item.key} className="flex justify-between gap-4 text-xs">
              <span className="text-text-primary">
                {item.quantity}× {item.displayName}
              </span>
              <span className="shrink-0 font-semibold text-text-primary">
                {item.lineTotal === 0
                  ? 'FREE'
                  : `${formatPrice(item.lineTotal)}${formatBillingSuffix(item.billingPeriod)}`}
              </span>
            </li>
          ))}
      </ul>

      <div className="mt-4 space-y-1">
        <div className="flex items-center justify-between text-sm font-semibold">
          <span>Due today</span>
          <span className="text-lg text-brand-purple">{formatPrice(totals.grandTotal)}</span>
        </div>
        {totals.recurringTotal > 0 && (
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Billed monthly</span>
            <span>{formatPrice(totals.recurringTotal)}/mo</span>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full rounded-lg bg-brand-purple py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-hover"
      >
        Close Preview
      </button>
    </Modal>
  );
}
