import type { BundleConfig, SavedSystem } from '@shared/types';

const MAX_KEY_LENGTH = 200;

function sanitizeQuantities(value: unknown): Record<string, number> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const result: Record<string, number> = {};
  for (const [key, qty] of Object.entries(value)) {
    if (key.length > MAX_KEY_LENGTH) continue;
    if (typeof qty === 'number' && Number.isInteger(qty) && qty > 0) {
      result[key] = qty;
    }
  }
  return result;
}

function sanitizeActiveVariants(value: unknown): Record<string, string> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  const result: Record<string, string> = {};
  for (const [key, variantId] of Object.entries(value)) {
    if (typeof variantId === 'string' && key.length <= MAX_KEY_LENGTH) {
      result[key] = variantId;
    }
  }
  return result;
}

/**
 * Validates an unknown value (from localStorage or the API) into a SavedSystem.
 * Returns null for anything malformed so callers can fall back safely.
 */
export function parseSavedSystem(value: unknown): SavedSystem | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;

  const quantities = sanitizeQuantities(record.quantities);
  if (!quantities) return null;

  const savedAt =
    typeof record.savedAt === 'string' && !Number.isNaN(Date.parse(record.savedAt))
      ? record.savedAt
      : new Date(0).toISOString();

  return {
    version: 1,
    savedAt,
    quantities,
    activeVariants: sanitizeActiveVariants(record.activeVariants),
  };
}

/** Picks the most recently saved system; ties prefer the local copy. */
export function resolveSavedSystem(
  local: SavedSystem | null,
  remote: SavedSystem | null
): SavedSystem | null {
  if (!local) return remote;
  if (!remote) return local;
  return Date.parse(remote.savedAt) > Date.parse(local.savedAt) ? remote : local;
}

/** Default active variant (first option) for every product that has variants. */
export function getDefaultActiveVariants(config: BundleConfig): Record<string, string> {
  const result: Record<string, string> = {};
  for (const product of config.products) {
    if (product.variants && product.variants.length > 0) {
      result[product.id] = product.variants[0].id;
    }
  }
  return result;
}

/**
 * Merges restored active variants over defaults, dropping any product/variant
 * ids that no longer exist in the current config.
 */
export function restoreActiveVariants(
  config: BundleConfig,
  saved: Record<string, string> | undefined
): Record<string, string> {
  const result = getDefaultActiveVariants(config);
  if (!saved) return result;
  for (const product of config.products) {
    const savedVariantId = saved[product.id];
    if (savedVariantId && product.variants?.some((v) => v.id === savedVariantId)) {
      result[product.id] = savedVariantId;
    }
  }
  return result;
}
