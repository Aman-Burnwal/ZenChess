/**
 * SupporterBadge.tsx
 * Gold "★ Supporter" badge shown next to the streak flame when the user
 * has purchased supporter_unlock.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, borderRadius } from '../theme';

interface SupporterBadgeProps {
  visible: boolean;
}

export const SupporterBadge: React.FC<SupporterBadgeProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <View style={styles.badge}>
      <Text style={styles.star}>★</Text>
      <Text style={styles.label}>Supporter</Text>
    </View>
  );
};

const GOLD = '#C8981A';
const GOLD_LIGHT = '#FFF3C4';

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: GOLD_LIGHT,
    borderWidth: 2,
    borderColor: GOLD,
    borderRadius: borderRadius.sm,
    paddingHorizontal: 7,
    paddingVertical: 3,
    // neo-brutalist hard shadow in gold
    shadowColor: GOLD,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  star: {
    fontSize: 11,
    color: GOLD,
    fontWeight: '900',
  },
  label: {
    fontSize: 11,
    color: GOLD,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});
