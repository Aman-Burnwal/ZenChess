import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUiThemeStore } from '../stores/uiThemeStore';
import { useAppFlowStore } from '../stores/appFlowStore';
import { useAIPersonalityStore } from '../stores/aiPersonalityStore';
import { useMatchSetupStore } from '../stores/matchSetupStore';
import { getPersonality } from '../config/personalities';
import { UI_THEMES, typography, spacing, borderRadius, hitSlop } from '../theme';

export const HomeScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { theme: uiTheme, themeId: uiThemeId, setTheme: setUiTheme } = useUiThemeStore();
  const setScreen = useAppFlowStore(s => s.setScreen);
  
  // Quick status info
  const { selected: selectedPersonality } = useAIPersonalityStore();
  const activePersonality = getPersonality(selectedPersonality);
  const user1Name = useMatchSetupStore(s => s.user1Name);
  const user2Name = useMatchSetupStore(s => s.user2Name);

  const safeUser1Name = user1Name.trim() || 'User 1';
  const safeUser2Name = user2Name.trim() || 'User 2';

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: uiTheme.bg }]}>
      
      {/* ── Theme Switcher Header ── */}
      <View style={styles.header}>
        <View style={[styles.segmented, { backgroundColor: uiTheme.card, borderColor: uiTheme.border }]}>
          {UI_THEMES.map((t, index) => {
            const isFirst = index === 0;
            const isLast = index === UI_THEMES.length - 1;
            return (
              <TouchableOpacity
                key={t.id}
                style={[
                  styles.segment,
                  uiThemeId === t.id && { backgroundColor: uiTheme.accent },
                  isFirst && { borderTopLeftRadius: borderRadius.sm, borderBottomLeftRadius: borderRadius.sm },
                  isLast && { borderTopRightRadius: borderRadius.sm, borderBottomRightRadius: borderRadius.sm },
                ]}
                onPress={() => setUiTheme(t.id)}
                activeOpacity={0.7}
                hitSlop={hitSlop}
                accessibilityLabel={`${t.label} theme`}
              >
                <Text style={styles.segmentEmoji}>{t.emoji}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.content}>
        {/* ── Title Area ── */}
        <View style={styles.titleContainer}>
          <Image source={require('../assets/app_icon.png')} style={styles.logo} />
          <Text style={[styles.title, { color: uiTheme.text }]}>ZenChess</Text>
          <Text style={[styles.subtitle, { color: uiTheme.textMuted }]}>
            Players: {safeUser1Name} vs {safeUser2Name}
          </Text>
          <Text style={[styles.subtitleDetail, { color: uiTheme.textMuted }]}>
            AI Style: {activePersonality.title}
          </Text>
        </View>

        {/* ── Primary Actions ── */}
        <View style={styles.actionGroup}>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: uiTheme.buttonBg }]}
            onPress={() => setScreen('pregame')}
            activeOpacity={0.8}
          >
            <Text style={[styles.primaryBtnText, { color: uiTheme.buttonText }]}>New Game</Text>
          </TouchableOpacity>

          {/* <TouchableOpacity
            style={[styles.secondaryBtn, { backgroundColor: uiTheme.card, borderColor: uiTheme.border }]}
            onPress={() => openPuzzleSheet()}
            activeOpacity={0.8}
          >
            <Text style={[styles.secondaryBtnText, { color: uiTheme.text }]}>Daily Puzzle</Text>
          </TouchableOpacity> */}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
  },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: borderRadius.sm,
    height: 34,
  },
  segment: {
    width: 34,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentEmoji: {
    fontSize: 16,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: '20%',
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: spacing['4xl'],
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 28,
    marginBottom: spacing.md,
  },
  title: {
    fontFamily: typography.fontFamily.heading,
    fontSize: 42,
    fontWeight: '700',
    letterSpacing: -1,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontFamily: typography.fontFamily.body,
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  subtitleDetail: {
    fontFamily: typography.fontFamily.body,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  actionGroup: {
    width: '100%',
    maxWidth: 320,
    gap: spacing.md,
  },
  primaryBtn: {
    height: 56,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryBtnText: {
    fontFamily: typography.fontFamily.body,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  secondaryBtn: {
    height: 56,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontFamily: typography.fontFamily.body,
    fontSize: 16,
    fontWeight: '600',
  },
});
