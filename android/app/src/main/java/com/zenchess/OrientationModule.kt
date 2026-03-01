package com.zenchess

import android.app.Activity
import android.content.pm.ActivityInfo
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Minimal native module that lets the JS side lock the screen to
 * landscape or portrait on demand.
 *
 * Usage from JS:
 *   import { NativeModules } from 'react-native';
 *   NativeModules.OrientationModule.lockToLandscape();
 *   NativeModules.OrientationModule.lockToPortrait();
 */
class OrientationModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "OrientationModule"

    @ReactMethod
    fun lockToLandscape() {
        reactContext.currentActivity?.requestedOrientation =
            ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE
    }

    @ReactMethod
    fun lockToPortrait() {
        reactContext.currentActivity?.requestedOrientation =
            ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
    }

    @ReactMethod
    fun unlockOrientation() {
        reactContext.currentActivity?.requestedOrientation =
            ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
    }
}
