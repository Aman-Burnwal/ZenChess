import React, { useEffect } from 'react';
import { StyleSheet, View, BackHandler, Alert } from 'react-native';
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
  const setScreen = useAppFlowStore(s => s.setScreen);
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

  // Hardware Back Press handling (Android)
  useEffect(() => {
    const handleBackPress = () => {
      if (currentScreen === 'home') {
        Alert.alert(
          'Exit App',
          'Are you sure you want to exit?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Exit', style: 'destructive', onPress: () => BackHandler.exitApp() },
          ],
          { cancelable: true }
        );
        return true;
      } else if (currentScreen === 'game') {
        Alert.alert(
          'Leave Game?',
          'Are you sure you want to leave? Your progress will be lost.',
          [
            { text: 'Stay', style: 'cancel' },
            { text: 'Leave', style: 'destructive', onPress: () => setScreen('home') },
          ],
          { cancelable: true }
        );
        return true;
      } else {
        // For pregame or result, just go back to home without prompt
        setScreen('home');
        return true;
      }
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', handleBackPress);
    return () => subscription.remove();
  }, [currentScreen, setScreen]);

  return (
    <View style={styles.container}>
      {currentScreen === 'home' && <HomeScreen />}
      {currentScreen === 'pregame' && <PreGameScreen />}
      {currentScreen === 'game' && <GameScreen />}
      {currentScreen === 'result' && <ResultScreen />}

      {/* Global overlays */}
      {/* <DailyPuzzleSheet /> */}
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
