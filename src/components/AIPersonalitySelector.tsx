import React, { useCallback, useRef } from 'react';
import {
  Animated as RNAnimated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAIPersonalityStore, AIPersonality } from '../stores/aiPersonalityStore';
import { PERSONALITIES, PersonalityDefinition } from '../config/personalities';
import { colors, spacing, borderRadius, minTouchSize } from '../theme';

// ---------------------------------------------------------------------------
// Personality Card
// ---------------------------------------------------------------------------

interface CardProps {
  personality: PersonalityDefinition;
  isSelected: boolean;
  onSelect: (id: AIPersonality) => void;
}

const PersonalityCard: React.FC<CardProps> = ({ personality, isSelected, onSelect }) => {
  const scale = useRef(new RNAnimated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    RNAnimated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  }, [scale]);

  const handlePressOut = useCallback(() => {
    RNAnimated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 6,
    }).start();
  }, [scale]);

  const AvatarComponent = personality.avatarComponent;

  return (
    <RNAnimated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={() => onSelect(personality.id)}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.card,
          isSelected && {
            borderColor: personality.accentColor,
            shadowColor: personality.accentColor,
          },
        ]}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        accessibilityLabel={`Select ${personality.title}`}
      >
        {/* Selected checkmark */}
        {isSelected && (
          <View style={[styles.checkBadge, { backgroundColor: personality.accentColor }]}>
            <Text style={styles.checkMark}>✓</Text>
          </View>
        )}

        {/* Avatar */}
        <View style={styles.avatarWrapper}>
          <AvatarComponent size={84} />
        </View>

        {/* Text content */}
        <View style={styles.cardText}>
          <Text style={[styles.cardTitle, isSelected && { color: personality.accentColor }]}>
            {personality.title}
          </Text>
          <Text style={styles.cardTagline}>{personality.tagline}</Text>
          <Text style={styles.cardDescription}>{personality.description}</Text>

          {/* Skill bar */}
          <View style={styles.skillRow}>
            <Text style={styles.skillLabel}>Skill</Text>
            <View style={styles.skillTrack}>
              {[0, 1, 2, 3, 4].map(i => {
                const filled =
                  personality.id === 'The Blunderer'
                    ? i < 1
                    : personality.id === 'The Aggressive Teen'
                    ? i < 3
                    : i < 5;
                return (
                  <View
                    key={i}
                    style={[
                      styles.skillPip,
                      filled
                        ? { backgroundColor: personality.accentColor }
                        : { backgroundColor: colors.border.cream },
                    ]}
                  />
                );
              })}
            </View>
          </View>
        </View>
      </Pressable>
    </RNAnimated.View>
  );
};

// ---------------------------------------------------------------------------
// AIPersonalitySelector
// ---------------------------------------------------------------------------

interface AIPersonalitySelectorProps {
  visible: boolean;
  onClose: () => void;
}

export const AIPersonalitySelector: React.FC<AIPersonalitySelectorProps> = ({
  visible,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { selected, setPersonality } = useAIPersonalityStore();

  const handleSelect = useCallback(
    (id: AIPersonality) => {
      setPersonality(id);
    },
    [setPersonality],
  );

  const handleConfirm = useCallback(() => {
    onClose();
  }, [onClose]);

  const activePersonality = PERSONALITIES.find(p => p.id === selected)!;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={[styles.modalRoot, { paddingBottom: insets.bottom + spacing.lg }]}>
        {/* Handle bar */}
        <View style={styles.handleBar} />

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Choose Your Opponent</Text>
            <Text style={styles.headerSubtitle}>Pick a personality and prepare accordingly.</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={12}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Cards */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {PERSONALITIES.map(p => (
            <PersonalityCard
              key={p.id}
              personality={p}
              isSelected={selected === p.id}
              onSelect={handleSelect}
            />
          ))}
        </ScrollView>

        {/* Confirm button */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.confirmBtn, { borderColor: activePersonality.accentColor }]}
            onPress={handleConfirm}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={`Play as ${selected}`}
          >
            <View style={styles.confirmBtnTopRow}>
              <Text style={styles.confirmBtnLabel}>Ready to play</Text>
              <View
                style={[
                  styles.confirmBtnChip,
                  { backgroundColor: `${activePersonality.accentColor}1A`, borderColor: activePersonality.accentColor },
                ]}
              >
                <Text style={[styles.confirmBtnChipText, { color: activePersonality.accentColor }]}>Play As</Text>
              </View>
            </View>

            <View style={styles.confirmBtnBottomRow}>
              <Text style={[styles.confirmBtnName, { color: activePersonality.accentColor }]} numberOfLines={1}>
                {selected}
              </Text>
              <View style={[styles.confirmBtnArrowWrap, { backgroundColor: activePersonality.accentColor }]}>
                <Text style={styles.confirmBtnArrow}>→</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    backgroundColor: colors.background.cream,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border.slate,
    alignSelf: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: colors.border.slate,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text.slate,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.text.muted,
    marginTop: 3,
    maxWidth: 240,
  },
  closeBtn: {
    width: minTouchSize,
    height: minTouchSize,
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text.slate,
  },
  scrollContent: {
    padding: spacing.base,
    gap: spacing.md,
  },
  // ── Card ──
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.sm,
    padding: spacing.md,
    backgroundColor: colors.background.cream,
    // neo-brutalist shadow
    shadowColor: colors.border.slate,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
    position: 'relative',
    overflow: 'visible',
  },
  checkBadge: {
    position: 'absolute',
    top: -10,
    right: -10,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.background.cream,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  checkMark: {
    color: colors.background.cream,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 16,
  },
  avatarWrapper: {
    width: 88,
    height: 88,
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
    marginRight: spacing.md,
    backgroundColor: colors.background.cream,
  },
  cardText: {
    flex: 1,
    gap: spacing.xs,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text.slate,
    letterSpacing: -0.2,
  },
  cardTagline: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.muted,
    fontStyle: 'italic',
  },
  cardDescription: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.text.slate,
    opacity: 0.8,
    marginTop: 2,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  skillLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    width: 28,
  },
  skillTrack: {
    flexDirection: 'row',
    gap: 4,
  },
  skillPip: {
    width: 14,
    height: 8,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.border.slate,
  },
  // ── Footer ──
  footer: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    borderTopWidth: 2,
    borderTopColor: colors.border.slate,
  },
  confirmBtn: {
    borderWidth: 2,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primary.slate,
    shadowColor: colors.border.slate,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
    gap: spacing.xs,
  },
  confirmBtnTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  confirmBtnLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: `${colors.background.cream}CC`,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  confirmBtnChip: {
    borderWidth: 1.5,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  confirmBtnChipText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  confirmBtnBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  confirmBtnName: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  confirmBtnArrowWrap: {
    borderWidth: 2,
    borderColor: colors.background.cream,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnArrow: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.background.cream,
    lineHeight: 18,
  },
});
