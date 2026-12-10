import type {
  BillingPeriod,
  BundleConfig,
  Product,
  ProductVariant,
  ReviewCategory,
} from '@shared/types';

export const REVIEW_CATEGORY_ORDER: ReviewCategory[] = [
  'Cameras',
  'Sensors',
  'Accessories',
  'Plan',
];

/** Separator between product id and variant id in quantity keys. */
const KEY_SEPARATOR = ':';

export interface ReviewLineItem {
  key: string;
  product: Product;
  variant?: ProductVariant;
  quantity: number;
  displayName: string;
  displayImage: string;
  unitPrice: number;
  lineTotal: number;
  lineOriginalTotal: number;
  billingPeriod?: BillingPeriod;
}

export interface ReviewGroup {
  category: ReviewCategory;
  items: ReviewLineItem[];
}

export interface BundleTotals {
  /** One-time items only. */
  subtotal: number;
  /** One-time items at compare-at prices. */
  originalTotal: number;
  /** One-time savings (compare-at minus active). */
  totalSavings: number;
  shippingCost: number;
  /** One-time subtotal + shipping. */
  grandTotal: number;
  /** One-time grand total before discounts (incl. full shipping price). */
  originalGrandTotal: number;
  /** Sum of recurring (e.g. monthly) line totals. */
  recurringTotal: number;
  recurringOriginalTotal: number;
  totalItemCount: number;
}

export const EMPTY_TOTALS: BundleTotals = {
  subtotal: 0,
  originalTotal: 0,
  totalSavings: 0,
  shippingCost: 0,
  grandTotal: 0,
  originalGrandTotal: 0,
  recurringTotal: 0,
  recurringOriginalTotal: 0,
  totalItemCount: 0,
};

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatPrice(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function formatBillingSuffix(period?: BillingPeriod): string {
  return period === 'month' ? '/mo' : '';
}

export function getQuantityKey(productId: string, variantId?: string): string {
  return variantId ? `${productId}${KEY_SEPARATOR}${variantId}` : productId;
}

export function parseQuantityKey(key: string): { productId: string; variantId?: string } {
  const idx = key.indexOf(KEY_SEPARATOR);
  if (idx === -1) {
    return { productId: key };
  }
  return {
    productId: key.slice(0, idx),
    variantId: key.slice(idx + KEY_SEPARATOR.length),
  };
}

export function getProductTotalQuantity(
  productId: string,
  quantities: Record<string, number>
): number {
  let total = 0;
  for (const [key, qty] of Object.entries(quantities)) {
    if (qty <= 0) continue;
    if (parseQuantityKey(key).productId === productId) {
      total += qty;
    }
  }
  return total;
}

export function getStepSelectedCount(
  stepId: string,
  products: Product[],
  quantities: Record<string, number>
): number {
  let count = 0;
  for (const product of products) {
    if (product.stepId !== stepId) continue;
    if (getProductTotalQuantity(product.id, quantities) > 0) {
      count += 1;
    }
  }
  return count;
}

function isRequirementActive(
  product: Product,
  products: Product[],
  quantities: Record<string, number>
): boolean {
  if (!product.minQuantity || !product.requiredWithStepId) return false;
  return products.some(
    (other) =>
      other.id !== product.id &&
      other.stepId === product.requiredWithStepId &&
      getProductTotalQuantity(other.id, quantities) > 0
  );
}

/**
 * Minimum allowed quantity for a key. Non-zero only for required products
 * (e.g. a hub) while other products in their `requiredWithStepId` are selected.
 */
export function getMinQuantityForKey(
  key: string,
  products: Product[],
  quantities: Record<string, number>
): number {
  const { productId, variantId } = parseQuantityKey(key);
  if (variantId) return 0;
  const product = products.find((p) => p.id === productId);
  if (!product || !isRequirementActive(product, products, quantities)) return 0;
  return product.minQuantity ?? 0;
}

/** Raises required products to their minimum when their requirement is active. */
export function applyRequiredProducts(
  products: Product[],
  quantities: Record<string, number>
): Record<string, number> {
  let next = quantities;
  for (const product of products) {
    if (product.variants?.length) continue;
    if (!isRequirementActive(product, products, quantities)) continue;
    const min = product.minQuantity ?? 0;
    if ((next[product.id] ?? 0) < min) {
      if (next === quantities) next = { ...quantities };
      next[product.id] = min;
    }
  }
  return next;
}

export function buildReviewGroups(
  products: Product[],
  quantities: Record<string, number>
): ReviewGroup[] {
  const productMap = new Map<string, Product>();
  for (const p of products) {
    productMap.set(p.id, p);
  }

  const grouped = new Map<ReviewCategory, ReviewLineItem[]>();
  for (const cat of REVIEW_CATEGORY_ORDER) {
    grouped.set(cat, []);
  }

  for (const [key, qty] of Object.entries(quantities)) {
    if (qty <= 0) continue;
    const { productId, variantId } = parseQuantityKey(key);
    const product = productMap.get(productId);
    if (!product) continue;

    const variant = variantId
      ? product.variants?.find((v) => v.id === variantId)
      : undefined;
    // Stale variant ids (removed from data) are dropped rather than mispriced.
    if (variantId && !variant) continue;

    const unitPrice = product.price;
    const unitOriginalPrice = product.originalPrice ?? product.price;

    grouped.get(product.category)?.push({
      key,
      product,
      variant,
      quantity: qty,
      displayName: variant ? `${product.name} (${variant.label})` : product.name,
      displayImage: variant?.image ?? product.image,
      unitPrice,
      lineTotal: roundCurrency(unitPrice * qty),
      lineOriginalTotal: roundCurrency(unitOriginalPrice * qty),
      billingPeriod: product.billingPeriod,
    });
  }

  return REVIEW_CATEGORY_ORDER.map((category) => ({
    category,
    items: grouped.get(category) ?? [],
  })).filter((group) => group.items.length > 0);
}

export function calculateTotals(
  reviewGroups: ReviewGroup[],
  shipping: BundleConfig['shipping']
): BundleTotals {
  let subtotal = 0;
  let originalTotal = 0;
  let recurringTotal = 0;
  let recurringOriginalTotal = 0;
  let oneTimeItemCount = 0;
  let totalItemCount = 0;

  for (const group of reviewGroups) {
    for (const item of group.items) {
      totalItemCount += item.quantity;
      if (item.billingPeriod) {
        recurringTotal += item.lineTotal;
        recurringOriginalTotal += item.lineOriginalTotal;
      } else {
        subtotal += item.lineTotal;
        originalTotal += item.lineOriginalTotal;
        oneTimeItemCount += item.quantity;
      }
    }
  }

  subtotal = roundCurrency(subtotal);
  originalTotal = roundCurrency(originalTotal);
  recurringTotal = roundCurrency(recurringTotal);
  recurringOriginalTotal = roundCurrency(recurringOriginalTotal);

  const hasShippableItems = oneTimeItemCount > 0;
  const qualifiesForFreeShipping =
    shipping.freeThreshold !== undefined && subtotal >= shipping.freeThreshold;
  const shippingCost =
    !hasShippableItems || qualifiesForFreeShipping ? 0 : roundCurrency(shipping.price);

  const grandTotal = roundCurrency(subtotal + shippingCost);
  const originalGrandTotal = roundCurrency(
    originalTotal + (hasShippableItems ? shipping.price : 0)
  );
  const totalSavings = roundCurrency(Math.max(0, originalGrandTotal - grandTotal));

  return {
    subtotal,
    originalTotal,
    totalSavings,
    shippingCost,
    grandTotal,
    originalGrandTotal,
    recurringTotal,
    recurringOriginalTotal,
    totalItemCount,
  };
}

/** Monthly financing amount for a one-time total. */
export function calculateFinancingAmount(grandTotal: number, months: number): number {
  if (months <= 0) return grandTotal;
  return roundCurrency(grandTotal / months);
}

/** Renders a financing label template such as "as low as {amount}/mo". */
export function formatFinancingLabel(template: string, grandTotal: number, months: number): string {
  return template.replace('{amount}', formatPrice(calculateFinancingAmount(grandTotal, months)));
}
