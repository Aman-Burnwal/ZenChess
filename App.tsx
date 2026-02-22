import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';

// Screens
import { HomeScreen } from './src/screens/HomeScreen';
import { PreGameScreen } from './src/screens/PreGameScreen';
import { GameScreen } from './src/screens/GameScreen';
import { ResultScreen } from './src/screens/ResultScreen';

// Global Components
import { DailyPuzzleSheet } from './src/components/DailyPuzzleSheet';
import { SupportButton } from './src/components/SupportButton';

// State & Theme
import { useAppFlowStore } from './src/stores/appFlowStore';
import { useUiThemeStore } from './src/stores/uiThemeStore';
import { usePlayerStatsStore } from './src/stores/playerStatsStore';
import { useAIPersonalityStore } from './src/stores/aiPersonalityStore';
import { useIAPStore } from './src/stores/iapStore';
import { usePieceThemeStore } from './src/stores/pieceThemeStore';

// ---------------------------------------------------------------------------
// Main Flow Router
// ---------------------------------------------------------------------------

function RootRouter() {
  const currentScreen = useAppFlowStore(s => s.currentScreen);
  const { loadSavedTheme } = useUiThemeStore();
  
  // App-wide initialization
  const { initStats, recordLogin } = usePlayerStatsStore();
  const { initPersonality } = useAIPersonalityStore();
  const { init: initIAP, teardown: teardownIAP } = useIAPStore();
  const { initTheme } = usePieceThemeStore();

  useEffect(() => {
    loadSavedTheme();
    initStats().then(() => recordLogin());
    initPersonality();
    initIAP();
    initTheme();
    return () => {
      teardownIAP();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.container}>
      {currentScreen === 'home' && <HomeScreen />}
      {currentScreen === 'pregame' && <PreGameScreen />}
      {currentScreen === 'game' && <GameScreen />}
      {currentScreen === 'result' && <ResultScreen />}

      {/* Global overlays */}
      <DailyPuzzleSheet />
      {/* <SupportButton /> */}
    </View>
  );
}

// ---------------------------------------------------------------------------
// App Root
// ---------------------------------------------------------------------------

function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <BottomSheetModalProvider>
          <RootRouter />
        </BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: {
    flex: 1,
  },
});

export default App;
