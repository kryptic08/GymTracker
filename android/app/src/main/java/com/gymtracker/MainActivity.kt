package com.gymtracker

import android.os.Bundle
import androidx.core.view.WindowCompat
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.gymtracker.nativebridge.NotificationSupport

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "GymTracker"

  override fun onCreate(savedInstanceState: Bundle?) {
    // Draw behind the status and navigation bars. Safe-area insets are consumed on
    // the JS side, which lets the Material 3 surfaces blend into the bars.
    WindowCompat.setDecorFitsSystemWindows(window, false)
    NotificationSupport.ensureChannel(this)
    // Pass null, not the saved state: react-native-screens owns the screen
    // fragments and throws "Screen fragments should never be restored" if Android
    // restores them (process death while backgrounded). Navigation state lives in
    // JS and is rehydrated from AsyncStorage instead.
    super.onCreate(null)
  }

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
