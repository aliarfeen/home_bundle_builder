import { useCallback, useEffect, useMemo, useState } from 'react';
import { applyQuantityMaximums, getMaxQuantityForKey } from '@shared/quantities';
import type { BundleConfig, SavedSystem } from '@shared/types';
import {
  fetchBundleConfig,
  fetchRemoteSystem,
  getOrCreateSessionId,
  loadLocalSystem,
  persistRemoteSystem,
  saveLocalSystem,
} from '../services/bundleApi';
import {
  applyRequiredProducts,
  buildReviewGroups,
  calculateTotals,
  EMPTY_TOTALS,
  getMinQuantityForKey,
  getProductTotalQuantity,
  getQuantityKey,
  getStepSelectedCount as calcStepSelectedCount,
} from '../utils/bundleCalculations';
import { resolveSavedSystem, restoreActiveVariants } from '../utils/savedSystem';

/**
 * - `saved`: written to this device (and to the backend when reachable).
 * - `saved-local`: written to this device only; backend unavailable.
 */
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'saved-local' | 'error';

export function useBundleBuilder() {
  const [config, setConfig] = useState<BundleConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [openStepId, setOpenStepId] = useState<string>('');
  const [activeVariants, setActiveVariants] = useState<Record<string, string>>({});
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        setIsLoading(true);
        setError(null);

        const loadedConfig = await fetchBundleConfig();
        if (cancelled) return;

        // localStorage is the source of truth; the backend copy (bonus) is used
        // only if it is strictly newer (e.g. returning on another browser tab
        // that shares the same session id).
        const local = loadLocalSystem();
        const remote = await fetchRemoteSystem(getOrCreateSessionId());
        if (cancelled) return;
        const saved = resolveSavedSystem(local, remote);

        const firstStep =
          [...loadedConfig.steps].sort((a, b) => a.stepNumber - b.stepNumber)[0];

        setConfig(loadedConfig);
        setActiveVariants(restoreActiveVariants(loadedConfig, saved?.activeVariants));
        setQuantities(
          applyQuantityMaximums(loadedConfig.products, saved?.quantities ?? loadedConfig.initialQuantities)
        );
        setOpenStepId(firstStep?.id ?? '');
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load bundle');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleStep = useCallback((stepId: string) => {
    setOpenStepId((prev) => (prev === stepId ? '' : stepId));
  }, []);

  const goToNextStep = useCallback(() => {
    if (!config) return;
    const currentIndex = config.steps.findIndex((s) => s.id === openStepId);
    const nextStep = currentIndex === -1 ? undefined : config.steps[currentIndex + 1];
    if (!nextStep) return;
    setOpenStepId(nextStep.id);
    return nextStep.id;
  }, [config, openStepId]);

  const selectVariant = useCallback((productId: string, variantId: string) => {
    setActiveVariants((prev) => ({ ...prev, [productId]: variantId }));
    setSaveStatus('idle');
  }, []);

  const getItemQuantity = useCallback(
    (productId: string, variantId?: string): number =>
      quantities[getQuantityKey(productId, variantId)] ?? 0,
    [quantities]
  );

  const getMinQuantity = useCallback(
    (key: string): number => (config ? getMinQuantityForKey(key, config.products, quantities) : 0),
    [config, quantities]
  );

  /** Enforces quantity limits and required products. */
  const updateQuantity = useCallback(
    (key: string, delta: number) => {
      if (!config) return;
      setQuantities((prev) => {
        const current = prev[key] ?? 0;
        const min = getMinQuantityForKey(key, config.products, prev);
        const max = getMaxQuantityForKey(key, config.products);
        const nextValue = Math.max(min, Math.min(max, current + delta));
        if (nextValue === current) return prev;

        const next = { ...prev };
        if (nextValue <= 0) {
          delete next[key];
        } else {
          next[key] = nextValue;
        }
        return applyRequiredProducts(config.products, next);
      });
      setSaveStatus('idle');
    },
    [config]
  );

  const incrementQuantity = useCallback((key: string) => updateQuantity(key, 1), [updateQuantity]);
  const decrementQuantity = useCallback((key: string) => updateQuantity(key, -1), [updateQuantity]);

  const reviewGroups = useMemo(
    () => (config ? buildReviewGroups(config.products, quantities) : []),
    [config, quantities]
  );

  const totals = useMemo(
    () => (config ? calculateTotals(reviewGroups, config.shipping) : EMPTY_TOTALS),
    [config, reviewGroups]
  );

  const getStepSelectedCount = useCallback(
    (stepId: string): number =>
      config ? calcStepSelectedCount(stepId, config.products, quantities) : 0,
    [config, quantities]
  );

  const isProductSelected = useCallback(
    (productId: string): boolean => getProductTotalQuantity(productId, quantities) > 0,
    [quantities]
  );

  const saveSystem = useCallback(async () => {
    setSaveStatus('saving');
    const system: SavedSystem = {
      version: 1,
      savedAt: new Date().toISOString(),
      quantities,
      activeVariants,
    };

    const savedLocally = saveLocalSystem(system);

    try {
      await persistRemoteSystem(getOrCreateSessionId(), system);
      setSaveStatus('saved');
    } catch {
      setSaveStatus(savedLocally ? 'saved-local' : 'error');
    }
  }, [quantities, activeVariants]);

  return {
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
  };
}
