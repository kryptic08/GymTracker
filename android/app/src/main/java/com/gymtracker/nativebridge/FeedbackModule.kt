package com.gymtracker.nativebridge

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.media.ToneGenerator
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import android.view.WindowManager
import androidx.core.app.ActivityCompat
import androidx.core.view.WindowCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Haptics, a short completion tone and the runtime notification permission.
 *
 * Kept as one small module because they are all "make the device react" concerns
 * and none of them justify a third-party dependency.
 */
class FeedbackModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  private val appContext: ReactApplicationContext get() = reactApplicationContext

  private val ctx: Context get() = reactApplicationContext

  private val activity: Activity? get() = appContext.currentActivity

  @ReactMethod
  fun vibrate(durationMs: Int, promise: Promise) {
    try {
      val vibrator =
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val manager =
                ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            manager?.defaultVibrator
          } else {
            @Suppress("DEPRECATION")
            ctx.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
          }
      if (vibrator?.hasVibrator() == true) {
        val effect = VibrationEffect.createOneShot(durationMs.toLong(), DEFAULT_AMPLITUDE)
        vibrator.vibrate(effect)
      }
      promise.resolve(true)
    } catch (t: Throwable) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun isVibratorAvailable(promise: Promise) {
    try {
      val vibrator = ctx.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
      promise.resolve(vibrator?.hasVibrator() == true)
    } catch (t: Throwable) {
      promise.resolve(false)
    }
  }

  /** Short completion tone, used for in-app cues while the app is visible. */
  @ReactMethod
  fun beep(promise: Promise) {
    try {
      val generator = ToneGenerator(AudioManager.STREAM_NOTIFICATION, 80)
      generator.startTone(ToneGenerator.TONE_CDMA_ALERT_CALL_GUARD, 350)
      // The tone outlives the React call, so release it on a Handler rather than
      // immediately, and guard against a double release.
      Handler(Looper.getMainLooper()).postDelayed({
        try {
          generator.release()
        } catch (_: Throwable) {
        }
      }, 450)
      promise.resolve(true)
    } catch (t: Throwable) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun canPostNotifications(promise: Promise) {
    promise.resolve(NotificationSupport.hasPermission(ctx))
  }

  @ReactMethod
  fun requestNotificationPermission(promise: Promise) {
    val activity = this.activity
    if (activity == null) {
      promise.resolve(false)
      return
    }
    if (NotificationSupport.hasPermission(ctx)) {
      promise.resolve(true)
      return
    }
    try {
      ActivityCompat.requestPermissions(
          activity, arrayOf(Manifest.permission.POST_NOTIFICATIONS), REQ_PERMISSION)
      promise.resolve(true)
    } catch (t: Throwable) {
      promise.resolve(false)
    }
  }

  /**
   * Flips the status/navigation bar icon colour so the bars stay legible against
   * whatever surface the app is currently drawing. Called whenever the resolved
   * theme flips, since the in-app theme can differ from the system one.
   */
  @ReactMethod
  fun setSystemBarAppearance(darkSurface: Boolean) {
    val host: Activity = this.activity ?: return
    host.runOnUiThread {
      val controller = WindowCompat.getInsetsController(host.window, host.window.decorView)
      val lightBars = !darkSurface
      controller.isAppearanceLightStatusBars = lightBars
      controller.isAppearanceLightNavigationBars = lightBars
    }
  }

  @ReactMethod
  fun keepScreenOn(enabled: Boolean, promise: Promise) {
    val activity: Activity? = this.activity
    if (activity == null) {
      promise.resolve(false)
      return
    }
    activity.runOnUiThread {
      if (enabled) {
        activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      } else {
        activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      }
    }
    promise.resolve(true)
  }

  @ReactMethod
  fun openAppSettings(promise: Promise) {
    try {
      val intent =
          Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
            data = Uri.fromParts("package", ctx.packageName, null)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          }
      ctx.startActivity(intent)
      promise.resolve(true)
    } catch (t: Throwable) {
      promise.resolve(false)
    }
  }

  companion object {
    const val NAME = "GymFeedback"
    private const val REQ_PERMISSION = 4711
    private const val DEFAULT_AMPLITUDE = VibrationEffect.DEFAULT_AMPLITUDE
  }
}
