import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUiThemeStore } from '../stores/uiThemeStore';
import { useAppFlowStore } from '../stores/appFlowStore';
import { useAIPersonalityStore, type AIPersonality } from '../stores/aiPersonalityStore';
import { PERSONALITIES } from '../config/personalities';
import { useChessStore } from '../stores/chessStore';
import { useMatchSetupStore, type SideChoice } from '../stores/matchSetupStore';
import { typography, spacing, borderRadius } from '../theme';

const PERSONALITY_EMOJIS: Record<AIPersonality, string> = {
  'The Blunderer': '🤪',
  'The Aggressive Teen': '🔥',
  'The Defensive Grandmaster': '🛡️',
};

export const PreGameScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const uiTheme = useUiThemeStore(s => s.theme);
  const setScreen = useAppFlowStore(s => s.setScreen);
  const resetGame = useChessStore(s => s.resetGame);

  const savedUser1Name = useMatchSetupStore(s => s.user1Name);
  const savedUser2Name = useMatchSetupStore(s => s.user2Name);
  const savedSideChoice = useMatchSetupStore(s => s.sideChoice);
  const applySetup = useMatchSetupStore(s => s.applySetup);

  // Local state for setup choices
  const [user1Name, setUser1Name] = useState(savedUser1Name);
  const [user2Name, setUser2Name] = useState(savedUser2Name);
  const [side, setSide] = useState<SideChoice>(savedSideChoice);
  const [selectedAI, setSelectedAI] = useState<AIPersonality>(
    useAIPersonalityStore.getState().selected,
  );

  const setPersonality = useAIPersonalityStore(s => s.setPersonality);
  const safeUser1Name = user1Name.trim() || 'User 1';
  const safeUser2Name = user2Name.trim() || 'User 2';

  const sideOptions = [
    {
      id: 'white' as const,
      label: 'White',
      emoji: '♔',
      hint: `${safeUser1Name} starts`,
    },
    {
      id: 'random' as const,
      label: 'Random',
      emoji: '🎲',
      hint: 'Assign on start',
    },
    {
      id: 'black' as const,
      label: 'Black',
      emoji: '♚',
      hint: `${safeUser2Name} starts`,
    },
  ];

  const sidePreview = useMemo(() => {
    if (side === 'white') {
      return {
        title: `${safeUser1Name} plays White`,
        description: `${safeUser2Name} plays Black.`,
      };
    }
    if (side === 'black') {
      return {
        title: `${safeUser2Name} plays White`,
        description: `${safeUser1Name} plays Black.`,
      };
    }
    return {
      title: 'Random color draw',
      description: `${safeUser1Name} and ${safeUser2Name} will get colors when match starts.`,
    };
  }, [safeUser1Name, safeUser2Name, side]);

  const handleStartMatch = () => {
    applySetup({
      user1Name,
      user2Name,
      sideChoice: side,
    });
    setPersonality(selectedAI);

    resetGame();
    setScreen('game');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: uiTheme.bg }]}>
      {/* ── Header ── */}
      <View style={[styles.header, { borderBottomColor: uiTheme.border }]}>
        <View style={[styles.headerInner, styles.constrainedWidth]}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => setScreen('home')}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={[styles.backIcon, { color: uiTheme.textMuted }]}>←</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: uiTheme.text }]}>Match Setup</Text>
          <View style={styles.backBtn} /* placeholder for flex balance */ />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          styles.constrainedWidth,
          { paddingBottom: Math.max(insets.bottom + spacing.xl, spacing['4xl']) },
        ]}
      >
        {/* ── Name Setup ── */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: uiTheme.textMuted }]}>PLAYERS</Text>
          <View style={[styles.columnGroup, { backgroundColor: uiTheme.card, borderColor: uiTheme.border }]}>
            <View style={[styles.nameRow, styles.nameRowWithDivider, { borderBottomColor: uiTheme.border }]}>
              <Text style={[styles.nameLabel, { color: uiTheme.text }]}>User 1</Text>
              <TextInput
                value={user1Name}
                onChangeText={setUser1Name}
                placeholder="Enter first player name"
                placeholderTextColor={uiTheme.textMuted}
                style={[
                  styles.nameInput,
                  { color: uiTheme.text, borderColor: uiTheme.border, backgroundColor: uiTheme.bg },
                ]}
                returnKeyType="next"
                maxLength={24}
              />
            </View>

            <View style={styles.nameRow}>
              <Text style={[styles.nameLabel, { color: uiTheme.text }]}>User 2</Text>
              <TextInput
                value={user2Name}
                onChangeText={setUser2Name}
                placeholder="Enter second player name"
                placeholderTextColor={uiTheme.textMuted}
                style={[
                  styles.nameInput,
                  { color: uiTheme.text, borderColor: uiTheme.border, backgroundColor: uiTheme.bg },
                ]}
                returnKeyType="done"
                maxLength={24}
              />
            </View>
          </View>
        </View>

        {/* ── Side Selection ── */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: uiTheme.textMuted }]}>PLAY AS</Text>
          <View style={[styles.sideCardsContainer, { backgroundColor: uiTheme.card, borderColor: uiTheme.border }]}>
            {sideOptions.map((option) => {
              const isActive = side === option.id;
              const selectedBadgeStyle = {
                borderColor: isActive ? uiTheme.accent : uiTheme.border,
                backgroundColor: isActive ? `${uiTheme.accent}22` : 'transparent',
              };
              return (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.sideCard,
                    {
                      backgroundColor: isActive ? uiTheme.bgElevated : uiTheme.bg,
                      borderColor: isActive ? uiTheme.accent : uiTheme.border,
                    },
                    isActive && styles.sideCardActive,
                  ]}
                  onPress={() => setSide(option.id)}
                  activeOpacity={0.8}
                >
                  <View style={styles.sideCardTopRow}>
                    <Text style={[styles.sideCardEmoji, { color: isActive ? uiTheme.text : uiTheme.textMuted }]}>
                      {option.emoji}
                    </Text>
                    <View
                      style={[
                        styles.sideSelectedBadge,
                        selectedBadgeStyle,
                      ]}
                    >
                      {isActive ? (
                        <Text style={[styles.sideSelectedBadgeIcon, { color: uiTheme.accent }]}>✓</Text>
                      ) : null}
                    </View>
                  </View>
                  <Text style={[
                    styles.sideCardText,
                    { color: isActive ? uiTheme.text : uiTheme.textMuted }
                  ]}>
                    {option.label}
                  </Text>
                  <Text style={[styles.sideCardHint, { color: uiTheme.textMuted }]}>
                    {option.hint}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={[styles.sidePreviewCard, { backgroundColor: uiTheme.card, borderColor: uiTheme.border }]}>
            <Text style={[styles.sidePreviewTitle, { color: uiTheme.text }]}>{sidePreview.title}</Text>
            <Text style={[styles.sidePreviewDescription, { color: uiTheme.textMuted }]}>
              {sidePreview.description}
            </Text>
          </View>
        </View>

        {/* ── AI Style Selection ── */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: uiTheme.textMuted }]}>AI STYLE</Text>
          <View style={[styles.columnGroup, { backgroundColor: uiTheme.card, borderColor: uiTheme.border }]}>
            {PERSONALITIES.map((p, i, arr) => (
              <TouchableOpacity
                key={p.id}
                style={[
                  styles.columnItem,
                  i !== arr.length - 1 && styles.columnItemWithDivider,
                  i !== arr.length - 1 && { borderBottomColor: uiTheme.border }
                ]}
                onPress={() => setSelectedAI(p.id)}
                activeOpacity={0.7}
              >
                <View style={styles.columnItemLeft}>
                  <Text style={styles.columnItemEmoji}>{PERSONALITY_EMOJIS[p.id]}</Text>
                  <View style={styles.columnItemTextWrap}>
                    <Text style={[styles.columnItemTitle, { color: uiTheme.text }]}>{p.title}</Text>
                    <Text style={[styles.columnItemDesc, { color: uiTheme.textMuted }]}>{p.description}</Text>
                  </View>
                </View>
                <View style={[
                  styles.radioCircle,
                  { borderColor: selectedAI === p.id ? uiTheme.accent : uiTheme.border }
                ]}>
                  {selectedAI === p.id && <View style={[styles.radioDot, { backgroundColor: uiTheme.accent }]} />}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.startMatchWrap}>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: uiTheme.buttonBg }]}
            onPress={handleStartMatch}
            activeOpacity={0.8}
          >
            <Text style={[styles.primaryBtnText, { color: uiTheme.buttonText }]}>Start Match</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  constrainedWidth: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  header: {
    height: 56,
    borderBottomWidth: 1,
  },
  headerInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  backBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 24,
  },
  headerTitle: {
    fontFamily: typography.fontFamily.body,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  content: {
    padding: spacing.base,
    gap: spacing['2xl'],
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontFamily: typography.fontFamily.body,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginLeft: spacing.sm,
  },
  nameRow: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  nameRowWithDivider: {
    borderBottomWidth: 1,
  },
  nameLabel: {
    fontFamily: typography.fontFamily.body,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  nameInput: {
    height: 44,
    borderWidth: 1,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    fontFamily: typography.fontFamily.body,
    fontSize: 15,
    fontWeight: '600',
  },
  sideCardsContainer: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.xs,
    gap: spacing.xs,
  },
  sideCard: {
    flex: 1,
    minHeight: 92,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    gap: 2,
  },
  sideCardActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
  },
  sideCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sideCardEmoji: {
    fontSize: 22,
  },
  sideSelectedBadge: {
    borderWidth: 1,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideSelectedBadgeIcon: {
    fontFamily: typography.fontFamily.body,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 14,
  },
  sideCardText: {
    fontFamily: typography.fontFamily.body,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  sideCardHint: {
    fontFamily: typography.fontFamily.body,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  sidePreviewCard: {
    marginTop: spacing.xs,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  sidePreviewTitle: {
    fontFamily: typography.fontFamily.body,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  sidePreviewDescription: {
    fontFamily: typography.fontFamily.body,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  columnGroup: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  columnItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    minHeight: 64,
  },
  columnItemWithDivider: {
    borderBottomWidth: 1,
  },
  columnItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  columnItemEmoji: {
    fontSize: 24,
  },
  columnItemTitle: {
    fontFamily: typography.fontFamily.body,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
    letterSpacing: 0.2,
  },
  columnItemTextWrap: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  columnItemDesc: {
    fontFamily: typography.fontFamily.body,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  startMatchWrap: {
    marginTop: spacing.sm,
  },
  primaryBtn: {
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryBtnText: {
    fontFamily: typography.fontFamily.body,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
