/**
 * iapService.ts
 * Wrapper around react-native-iap v14 (Nitro-based) for the supporter_unlock product.
 */

import {
  initConnection,
  endConnection,
  fetchProducts,
  requestPurchase,
  getAvailablePurchases,
  purchaseUpdatedListener,
  purchaseErrorListener,
  finishTransaction,
  ErrorCode,
  type Purchase,
  type PurchaseError,
} from 'react-native-iap';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Constants ───────────────────────────────────────────────────────────────

export const SUPPORTER_PRODUCT_ID = 'supporter_unlock';
export const SUPPORTER_STORAGE_KEY = 'zenchess:supporter';

// ─── Helpers ─────────────────────────────────────────────────────────────────

export const loadSupporterStatus = async (): Promise<boolean> => {
  try {
    const raw = await AsyncStorage.getItem(SUPPORTER_STORAGE_KEY);
    return raw === 'true';
  } catch {
    return false;
  }
};

export const saveSupporterStatus = async (value: boolean): Promise<void> => {
  try {
    await AsyncStorage.setItem(SUPPORTER_STORAGE_KEY, value ? 'true' : 'false');
  } catch {
    // best-effort
  }
};

// ─── Connection ───────────────────────────────────────────────────────────────

export const initIAP = async (): Promise<boolean> => {
  try {
    await initConnection();
    return true;
  } catch {
    return false;
  }
};

export const endIAP = async (): Promise<void> => {
  try {
    await endConnection();
  } catch {
    // best-effort
  }
};

// ─── Product info ─────────────────────────────────────────────────────────────

/** Returns the localised price string, e.g. '$1.99', or null on failure. */
export const fetchProductPrice = async (): Promise<string | null> => {
  try {
    const products = await fetchProducts({ skus: [SUPPORTER_PRODUCT_ID] });
    // v14: products use `id` (not productId) and `displayPrice` (not localizedPrice)
    const p = products?.find(prod => prod.id === SUPPORTER_PRODUCT_ID);
    return p?.displayPrice ?? null;
  } catch {
    return null;
  }
};

// ─── Purchase ─────────────────────────────────────────────────────────────────

/** Triggers the native purchase sheet. Result is handled asynchronously via the listener. */
export const purchaseSupporter = async (): Promise<void> => {
  await requestPurchase({
    request: {
      android: { skus: [SUPPORTER_PRODUCT_ID] },
      ios: { sku: SUPPORTER_PRODUCT_ID },
    },
    type: 'in-app',
  });
};

// ─── Restore ─────────────────────────────────────────────────────────────────

/** Returns true if the user has a previous purchase of supporter_unlock. */
export const restoreSupporter = async (): Promise<boolean> => {
  const purchases = await getAvailablePurchases();
  const found = purchases.some(p => p.productId === SUPPORTER_PRODUCT_ID || (p as any).id === SUPPORTER_PRODUCT_ID);
  if (found) {
    await saveSupporterStatus(true);
  }
  return found;
};

// ─── Listeners ───────────────────────────────────────────────────────────────

/**
 * Set up purchase-updated and purchase-error listeners.
 * Returns a cleanup function to remove both.
 */
export const setupPurchaseListeners = (
  onSuccess: () => void,
  onError: (err: PurchaseError) => void,
): (() => void) => {
  const successSub = purchaseUpdatedListener(async (purchase: Purchase) => {
    if (purchase.productId === SUPPORTER_PRODUCT_ID) {
      await saveSupporterStatus(true);
      try {
        await finishTransaction({ purchase, isConsumable: false });
      } catch {
        // best-effort finish
      }
      onSuccess();
    }
  });

  const errorSub = purchaseErrorListener((err: PurchaseError) => {
    onError(err);
  });

  return () => {
    successSub.remove();
    errorSub.remove();
  };
};

// Re-export so callers can compare without importing from iap directly
export { ErrorCode };
