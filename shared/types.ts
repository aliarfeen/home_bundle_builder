export type ReviewCategory = 'Cameras' | 'Sensors' | 'Accessories' | 'Plan';

export type BillingPeriod = 'month';

export interface ProductVariant {
  id: string;
  label: string;
  colorHex?: string;
  thumbnail?: string;
  image?: string;
}

export interface Product {
  id: string;
  stepId: string;
  category: ReviewCategory;
  name: string;
  description?: string;
  image: string;
  price: number;
  originalPrice?: number;
  discountBadge?: string;
  hasLearnMore?: boolean;
  variants?: ProductVariant[];
  /** Recurring charge (e.g. subscription). Excluded from the one-time total. */
  billingPeriod?: BillingPeriod;
  /** Minimum quantity enforced while `requiredWithStepId` has other selections. */
  minQuantity?: number;
  /** Maximum quantity per SKU, including per variant when the product has options. */
  maxQuantity?: number;
  /** Step whose other selected products make this product required. */
  requiredWithStepId?: string;
}

export interface BuilderStep {
  id: string;
  stepNumber: number;
  title: string;
  icon: string;
  nextButtonLabel?: string;
  category: ReviewCategory;
}

export interface BundleConfig {
  steps: BuilderStep[];
  products: Product[];
  initialQuantities: Record<string, number>;
  shipping: {
    label: string;
    price: number;
    freeThreshold?: number;
  };
  guarantee: {
    badgeImage: string;
    badgeAlt: string;
    title: string;
    body: string;
  };
  financing: {
    /** Number of monthly installments used to compute the financing amount. */
    months: number;
    /** Template; `{amount}` is replaced with the formatted monthly amount. */
    label: string;
  };
}

/** Shape persisted for "Save my system for later" (client + server). */
export interface SavedSystem {
  version: 1;
  savedAt: string;
  quantities: Record<string, number>;
  activeVariants: Record<string, string>;
}

export interface SavedSystemRecord extends SavedSystem {
  id: string;
}
