/**
 * orientationUtils.ts
 *
 * Thin JS wrapper around the native OrientationModule (Android only).
 * On platforms where the module isn't available the calls are silently no-ops.
 */
import { NativeModules, Platform } from 'react-native';

const { OrientationModule } = NativeModules;

export function lockToLandscape(): void {
  if (Platform.OS === 'android' && OrientationModule) {
    OrientationModule.lockToLandscape();
  }
}

export function lockToPortrait(): void {
  if (Platform.OS === 'android' && OrientationModule) {
    OrientationModule.lockToPortrait();
  }
}

export function unlockOrientation(): void {
  if (Platform.OS === 'android' && OrientationModule) {
    OrientationModule.unlockOrientation();
  }
}
