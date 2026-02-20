/**
 * SupportButton.tsx
 *
 * A transparent "Buy me a coffee ☕" floating button.
 * Tapping it opens a bottom-sheet with product info and buy/restore buttons.
 * NEVER shows a popup automatically — only opens on explicit user tap.
 */

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useIAPStore } from '../stores/iapStore';
import { colors, borderRadius, spacing } from '../theme';

// ─── Main component ───────────────────────────────────────────────────────────

export const SupportButton: React.FC = () => {
  const { isSupporter, isLoading, productPrice, purchaseError, purchase, restore } =
    useIAPStore();

  const [sheetOpen, setSheetOpen] = useState(false);
  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['52%'], []);

  // Open / close
  const openSheet = useCallback(() => {
    setSheetOpen(true);
    bottomSheetRef.current?.expand();
  }, []);

  const handleSheetChange = useCallback((index: number) => {
    if (index === -1) setSheetOpen(false);
  }, []);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.35}
      />
    ),
    [],
  );

  // Actions
  const handleBuy = useCallback(async () => {
    await purchase();
  }, [purchase]);

  const handleRestore = useCallback(async () => {
    await restore();
  }, [restore]);

  return (
    <>
      {/* ── Floating trigger button ── */}
      <TouchableOpacity
        style={styles.floatBtn}
        onPress={openSheet}
        activeOpacity={0.75}
        accessibilityLabel="Buy me a coffee — support ZenChess"
        accessibilityRole="button"
      >
        <Text style={styles.floatIcon}>☕</Text>
        {!isSupporter && <Text style={styles.floatLabel}>Support</Text>}
        {isSupporter && <Text style={[styles.floatLabel, styles.floatLabelGold]}>★</Text>}
      </TouchableOpacity>

      {/* ── Bottom sheet ── */}
      <BottomSheet
        ref={bottomSheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        onChange={handleSheetChange}
        handleIndicatorStyle={styles.indicator}
        backgroundStyle={styles.sheetBg}
      >
        <BottomSheetView style={styles.sheetContent}>
          {isSupporter ? (
            <SupporterContent />
          ) : (
            <PurchaseContent
              price={productPrice}
              isLoading={isLoading}
              error={purchaseError}
              onBuy={handleBuy}
              onRestore={handleRestore}
            />
          )}
        </BottomSheetView>
      </BottomSheet>
    </>
  );
};

// ─── Sub-views ────────────────────────────────────────────────────────────────

const SupporterContent: React.FC = () => (
  <View style={styles.supporterWrap}>
    <Text style={styles.thankYouEmoji}>☕</Text>
    <Text style={styles.thankYouTitle}>Thank you, Supporter!</Text>
    <Text style={styles.thankYouBody}>
      You've unlocked all supporter perks. Your support keeps ZenChess ad-free and
      indie. ♟
    </Text>

    <View style={styles.perksBox}>
      <PerkRow icon="★" label="Gold Supporter badge on your profile" />
      <PerkRow icon="🎨" label="2 exclusive piece themes" />
      <PerkRow icon="🚫" label="Ad-free experience — forever" />
    </View>
  </View>
);

interface PurchaseContentProps {
  price: string;
  isLoading: boolean;
  error: string | null;
  onBuy: () => void;
  onRestore: () => void;
}

const PurchaseContent: React.FC<PurchaseContentProps> = ({
  price,
  isLoading,
  error,
  onBuy,
  onRestore,
}) => (
  <View style={styles.purchaseWrap}>
    <Text style={styles.coffeeEmoji}>☕</Text>
    <Text style={styles.purchaseTitle}>Buy me a coffee</Text>
    <Text style={styles.purchasePrice}>{price} · One-time</Text>
    <Text style={styles.purchaseBody}>
      Support an indie chess app and unlock perks forever.
    </Text>

    <View style={styles.perksBox}>
      <PerkRow icon="★" label="Gold Supporter badge" />
      <PerkRow icon="🎨" label="Midnight & Forest piece themes" />
      <PerkRow icon="🚫" label="Ad-free experience" />
    </View>

    {error ? (
      <View style={styles.errorBox}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    ) : null}

    <TouchableOpacity
      style={[styles.buyBtn, isLoading && styles.btnDisabled]}
      onPress={onBuy}
      disabled={isLoading}
      activeOpacity={0.85}
      accessibilityLabel={`Buy supporter unlock for ${price}`}
    >
      {isLoading ? (
        <ActivityIndicator color={colors.background.cream} size="small" />
      ) : (
        <Text style={styles.buyBtnText}>Buy · {price}</Text>
      )}
    </TouchableOpacity>

    <TouchableOpacity
      style={[styles.restoreBtn, isLoading && styles.btnDisabled]}
      onPress={onRestore}
      disabled={isLoading}
      activeOpacity={0.8}
      accessibilityLabel="Restore previous purchase"
    >
      <Text style={styles.restoreBtnText}>Restore Purchase</Text>
    </TouchableOpacity>
  </View>
);

interface PerkRowProps {
  icon: string;
  label: string;
}

const PerkRow: React.FC<PerkRowProps> = ({ icon, label }) => (
  <View style={styles.perkRow}>
    <Text style={styles.perkIcon}>{icon}</Text>
    <Text style={styles.perkLabel}>{label}</Text>
  </View>
);

// ─── Styles ───────────────────────────────────────────────────────────────────

const GOLD = '#C8981A';
const GOLD_LIGHT = '#FFF3C4';

const styles = StyleSheet.create({
  // Floating button
  floatBtn: {
    position: 'absolute',
    bottom: 20,
    left: 12,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    // Transparent feel — very light background, thin border
    backgroundColor: 'rgba(245, 240, 232, 0.85)',
    borderWidth: 1.5,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: colors.border.slate,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 0,
    elevation: 3,
  },
  floatIcon: {
    fontSize: 15,
  },
  floatLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text.slate,
    letterSpacing: 0.3,
  },
  floatLabelGold: {
    color: GOLD,
  },

  // Bottom sheet
  sheetBg: {
    backgroundColor: colors.background.cream,
    borderTopWidth: 2,
    borderTopColor: colors.border.slate,
    borderLeftWidth: 2,
    borderLeftColor: colors.border.slate,
    borderRightWidth: 2,
    borderRightColor: colors.border.slate,
  },
  indicator: {
    backgroundColor: colors.border.slate,
    width: 40,
    height: 3,
  },
  sheetContent: {
    flex: 1,
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.lg,
  },

  // Purchase view
  purchaseWrap: {
    flex: 1,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  coffeeEmoji: {
    fontSize: 36,
    textAlign: 'center',
  },
  purchaseTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text.slate,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  purchasePrice: {
    fontSize: 14,
    color: colors.text.muted,
    textAlign: 'center',
    fontWeight: '600',
  },
  purchaseBody: {
    fontSize: 14,
    color: colors.text.muted,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Perks box
  perksBox: {
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background.white,
    gap: spacing.xs,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  perkIcon: {
    fontSize: 14,
    width: 20,
    textAlign: 'center',
  },
  perkLabel: {
    fontSize: 13,
    color: colors.text.slate,
    fontWeight: '600',
    flex: 1,
  },

  // Error
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#EF4444',
    borderRadius: borderRadius.sm,
    padding: spacing.sm,
  },
  errorText: {
    fontSize: 13,
    color: '#B91C1C',
    textAlign: 'center',
  },

  // Buttons
  buyBtn: {
    backgroundColor: colors.primary.slate,
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.md,
    alignItems: 'center',
    shadowColor: colors.border.slate,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  buyBtnText: {
    color: colors.background.cream,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  restoreBtn: {
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.background.cream,
  },
  restoreBtnText: {
    color: colors.text.slate,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  btnDisabled: {
    opacity: 0.5,
  },

  // Supporter thank-you view
  supporterWrap: {
    flex: 1,
    paddingTop: spacing.sm,
    gap: spacing.sm,
    alignItems: 'center',
  },
  thankYouEmoji: {
    fontSize: 40,
    textAlign: 'center',
  },
  thankYouTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: GOLD,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  thankYouBody: {
    fontSize: 14,
    color: colors.text.muted,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: spacing.sm,
  },
});
