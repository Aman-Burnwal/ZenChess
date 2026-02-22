import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUiThemeStore } from '../stores/uiThemeStore';
import { useAppFlowStore } from '../stores/appFlowStore';
import { useChessLogic } from '../hooks/useChessLogic';
import { useChessStore } from '../stores/chessStore';
import { useMatchSetupStore } from '../stores/matchSetupStore';
import { typography, spacing, borderRadius, shadows } from '../theme';

export const ResultScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const uiTheme = useUiThemeStore(s => s.theme);
  const setScreen = useAppFlowStore(s => s.setScreen);
  const resetGame = useChessStore(s => s.resetGame);
  const currentTurn = useChessStore(s => s.game.turn());
  const whitePlayerName = useMatchSetupStore(s => s.whitePlayerName);
  const blackPlayerName = useMatchSetupStore(s => s.blackPlayerName);
  
  const { isCheckmate, isGameOver } = useChessLogic();

  // Determine result
  let title = 'Game Over';
  let subtitle = '';
  
  if (!isGameOver) {
    // Should theoretically not happen if routed correctly, but fallback
    title = 'Match Abandoned';
  } else if (isCheckmate) {
    // The player whose turn it is lost
    const winner = currentTurn === 'w' ? blackPlayerName : whitePlayerName;
    title = `${winner} Wins!`;
    subtitle = 'by Checkmate';
  } else {
    title = 'Draw';
    subtitle = 'Stalemate / Repetition';
  }

  const handleRematch = () => {
    resetGame();
    setScreen('game');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: uiTheme.bg }]}>
      
      <View style={styles.content}>
        {/* ── Banner/Title ── */}
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: uiTheme.text }]}>{title}</Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: uiTheme.textMuted }]}>{subtitle}</Text>
          ) : null}
        </View>

        {/* ── Action Buttons ── */}
        <View style={styles.actionGroup}>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: uiTheme.buttonBg }]}
            onPress={handleRematch}
            activeOpacity={0.8}
          >
            <Text style={[styles.primaryBtnText, { color: uiTheme.buttonText }]}>Rematch</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.secondaryBtn, { backgroundColor: uiTheme.card, borderColor: uiTheme.border }]}
            onPress={() => setScreen('home')}
            activeOpacity={0.8}
          >
            <Text style={[styles.secondaryBtnText, { color: uiTheme.text }]}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </View>
      
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  title: {
    fontFamily: typography.fontFamily.heading,
    fontSize: 42,
    fontWeight: '700',
    letterSpacing: -1,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: typography.fontFamily.body,
    fontSize: 16,
    fontWeight: '500',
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
    ...shadows.sm,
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
