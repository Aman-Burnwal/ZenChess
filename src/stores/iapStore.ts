/**
 * iapStore.ts
 * Zustand store for supporter IAP state.
 * Manages purchase/restore flow and persists the supporter flag.
 */

import { create } from 'zustand';
import {
  initIAP,
  endIAP,
  fetchProductPrice,
  purchaseSupporter,
  restoreSupporter,
  loadSupporterStatus,
  setupPurchaseListeners,
  ErrorCode,
  SUPPORTER_PRODUCT_ID,
} from '../services/iapService';
import type { PurchaseError } from 'react-native-iap';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface IAPState {
  /** True once the user has a confirmed supporter_unlock purchase */
  isSupporter: boolean;
  /** True while a purchase or restore is in flight */
  isLoading: boolean;
  /** Localised price string from the store, e.g. '$1.99' */
  productPrice: string;
  /** Non-null when the last purchase attempt failed */
  purchaseError: string | null;

  /**
   * Call once on app mount (after initStats).
   * Loads persisted status, inits IAP connection, fetches price.
   */
  init: () => Promise<void>;

  /** Trigger the native purchase sheet for supporter_unlock */
  purchase: () => Promise<void>;

  /** Restore a previous purchase (e.g. after reinstall) */
  restore: () => Promise<void>;

  /** Teardown — call on app unmount */
  teardown: () => void;

  /** Internal: called by the purchase listener when a purchase succeeds */
  _onPurchaseSuccess: () => void;
}

// ─── Store ───────────────────────────────────────────────────────────────────

let _cleanupListeners: (() => void) | null = null;

export const useIAPStore = create<IAPState>((set, get) => ({
  isSupporter: false,
  isLoading: false,
  productPrice: '$1.99',
  purchaseError: null,

  init: async () => {
    // Load persisted supporter status immediately so UI reflects it on launch
    const persisted = await loadSupporterStatus();
    set({ isSupporter: persisted });

    // Start IAP connection (non-blocking: app works fine without it)
    const ok = await initIAP();
    if (!ok) return;

    // Fetch localised price
    const price = await fetchProductPrice();
    if (price) set({ productPrice: price });

    // Wire up listeners
    if (_cleanupListeners) _cleanupListeners();
    _cleanupListeners = setupPurchaseListeners(
      () => get()._onPurchaseSuccess(),
      (err: PurchaseError) => {
        // Only surface errors that aren't USER_CANCELLED
        const msg = err.message ?? 'Purchase failed';
        const isCancel =
          err.code === ErrorCode.UserCancelled ||
          (err.message ?? '').toLowerCase().includes('cancel');
        set({
          isLoading: false,
          purchaseError: isCancel ? null : msg,
        });
      },
    );
  },

  purchase: async () => {
    set({ isLoading: true, purchaseError: null });
    await purchaseSupporter();
    // Result handled by listener; isLoading will be reset there
    // Add a safety timeout in case listener never fires (e.g. simulator)
    setTimeout(() => {
      if (get().isLoading) set({ isLoading: false });
    }, 30_000);
  },

  restore: async () => {
    set({ isLoading: true, purchaseError: null });
    try {
      const found = await restoreSupporter();
      set({ isSupporter: found, isLoading: false });
      if (!found) {
        set({ purchaseError: 'No previous purchase found for this Apple/Google account.' });
      }
    } catch {
      set({ isLoading: false, purchaseError: 'Restore failed. Please try again.' });
    }
  },

  teardown: () => {
    if (_cleanupListeners) {
      _cleanupListeners();
      _cleanupListeners = null;
    }
    endIAP();
  },

  _onPurchaseSuccess: () => {
    set({ isSupporter: true, isLoading: false, purchaseError: null });
  },
}));

// Convenience re-export so callers don't need to import two files
export { SUPPORTER_PRODUCT_ID };
