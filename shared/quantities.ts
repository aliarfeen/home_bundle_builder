import type { Product } from './types.js';

const KEY_SEPARATOR = ':';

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

export function getMaxQuantityForKey(key: string, products: Product[]): number {
  const { productId } = parseQuantityKey(key);
  return products.find((product) => product.id === productId)?.maxQuantity ?? Infinity;
}

export function applyQuantityMaximums(
  products: Product[],
  quantities: Record<string, number>
): Record<string, number> {
  let next = quantities;
  for (const [key, quantity] of Object.entries(quantities)) {
    const max = getMaxQuantityForKey(key, products);
    if (quantity <= max) continue;
    if (next === quantities) next = { ...quantities };
    if (max === 0) {
      delete next[key];
    } else {
      next[key] = max;
    }
  }
  return next;
}
