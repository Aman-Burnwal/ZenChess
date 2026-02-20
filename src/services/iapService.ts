/**
 * iapService.ts
 * Low-level wrapper around react-native-iap for the supporter_unlock product.
 */

import {
  initConnection,
  endConnection,
  getProducts,
  requestPurchase,
  getAvailablePurchases,
  purchaseUpdatedListener,
  purchaseErrorListener,
  finishTransaction,
  type ProductPurchase,
  type PurchaseError,
} from 'react-native-iap';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { EmitterSubscription } from 'react-native';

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

export const endIAP = (): void => {
  endConnection();
};

// ─── Product info ──────────────────────────────────────────────────────────

/** Returns the localised price string, e.g. '$1.99', or null on failure. */
export const fetchProductPrice = async (): Promise<string | null> => {
  try {
    const products = await getProducts({ skus: [SUPPORTER_PRODUCT_ID] });
    const p = products.find(prod => prod.productId === SUPPORTER_PRODUCT_ID);
    return p?.localizedPrice ?? null;
  } catch {
    return null;
  }
};

// ─── Purchase ─────────────────────────────────────────────────────────────

/** Triggers the native purchase sheet. Resolves true on success, false on failure/cancel. */
export const purchaseSupporter = async (): Promise<boolean> => {
  try {
    await requestPurchase({ skus: [SUPPORTER_PRODUCT_ID] });
    // Result handled via purchase listener in setupPurchaseListeners
    return true;
  } catch {
    return false;
  }
};

// ─── Restore ─────────────────────────────────────────────────────────────

/** Returns true if the user has a previous purchase of supporter_unlock. */
export const restoreSupporter = async (): Promise<boolean> => {
  try {
    const purchases = await getAvailablePurchases();
    const found = purchases.some(p => p.productId === SUPPORTER_PRODUCT_ID);
    if (found) {
      await saveSupporterStatus(true);
    }
    return found;
  } catch {
    return false;
  }
};

// ─── Listeners ───────────────────────────────────────────────────────────────

/**
 * Set up purchase-updated and purchase-error listeners.
 * Call once after initIAP(); call the returned cleanup on app unmount.
 *
 * @param onSuccess called when a purchase is confirmed; store should update isSupporter
 * @param onError   called on purchase error; can show a toast / log
 */
export const setupPurchaseListeners = (
  onSuccess: () => void,
  onError: (err: PurchaseError) => void,
): (() => void) => {
  const successSub: EmitterSubscription = purchaseUpdatedListener(
    async (purchase: ProductPurchase) => {
      if (purchase.productId === SUPPORTER_PRODUCT_ID) {
        await saveSupporterStatus(true);
        await finishTransaction({ purchase, isConsumable: false });
        onSuccess();
      }
    },
  );

  const errorSub: EmitterSubscription = purchaseErrorListener(
    (err: PurchaseError) => {
      onError(err);
    },
  );

  return () => {
    successSub.remove();
    errorSub.remove();
  };
};
