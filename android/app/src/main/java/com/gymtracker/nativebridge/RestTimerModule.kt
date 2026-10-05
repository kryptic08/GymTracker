package com.gymtracker.nativebridge

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Rest-timer scheduling that survives the process being suspended.
 *
 * The JavaScript timer already derives its remaining time from the wall clock, so
 * a suspended process never loses time. What JS *cannot* do is wake the device to
 * alert the user. This module arms an [AlarmManager] alarm for the exact moment
 * the rest interval ends; [RestAlarmReceiver] delivers the alert.
 *
 * When the app is in the foreground JS detects the end itself and clears the
 * alarm, so the user never gets both a notification and an in-app cue.
 */
class RestTimerModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  private val ctx: Context get() = reactApplicationContext

  @ReactMethod
  fun setAppForeground(foreground: Boolean) {
    NotificationSupport.isAppForeground = foreground
  }

  @ReactMethod
  fun schedule(
      endsAtEpochMs: Double,
      title: String,
      body: String,
      useSound: Boolean,
      useVibration: Boolean,
      promise: Promise,
  ) {
    try {
      val manager = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
      if (manager == null) {
        promise.resolve(false)
        return
      }
      NotificationSupport.ensureChannel(ctx)
      val triggerAt = endsAtEpochMs.toLong().coerceAtLeast(System.currentTimeMillis() + 250)
      val pending = restPendingIntent(ctx, title, body, useSound, useVibration)

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && manager.canScheduleExactAlarms()) {
        manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pending)
      } else {
        // No exact-alarm permission: a two-second window is imperceptible for a
        // rest timer and works under Doze without a special permission.
        manager.setWindow(AlarmManager.RTC_WAKEUP, triggerAt, 2_000L, pending)
      }
      promise.resolve(true)
    } catch (t: Throwable) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun cancel(promise: Promise) {
    try {
      val manager = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
      manager?.cancel(restPendingIntent(ctx, "", "", false, false))
      promise.resolve(true)
    } catch (t: Throwable) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun canScheduleExactAlarms(promise: Promise) {
    try {
      val manager = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || manager == null) {
        promise.resolve(false)
      } else {
        promise.resolve(manager.canScheduleExactAlarms())
      }
    } catch (t: Throwable) {
      promise.resolve(false)
    }
  }

  /**
   * Keeps a live, self-updating countdown in the shade while the rest interval
   * runs, so the remaining time is readable without unlocking the phone.
   *
   * The notification uses a system chronometer rather than a JS-driven update
   * loop: the platform ticks the countdown down on its own, so this costs one
   * post at the start, one when the user pauses, and one cancel at the end.
   */
  @ReactMethod
  fun showCountdown(label: String, remainingSeconds: Double, totalSeconds: Double, promise: Promise) {
    try {
      if (!NotificationSupport.hasPermission(ctx)) {
        promise.resolve(false)
        return
      }
      NotificationSupport.ensureChannel(ctx)
      NotificationSupport.showRestCountdown(ctx, label, remainingSeconds, totalSeconds)
      promise.resolve(true)
    } catch (t: Throwable) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun hideCountdown(promise: Promise) {
    try {
      NotificationSupport.hideRestCountdown(ctx)
      promise.resolve(true)
    } catch (t: Throwable) {
      promise.resolve(false)
    }
  }

  companion object {
    const val NAME = "GymRestTimer"

    fun restPendingIntent(
        context: Context,
        title: String,
        body: String,
        useSound: Boolean,
        useVibration: Boolean,
    ): PendingIntent {
      val intent =
          Intent(context, RestAlarmReceiver::class.java).apply {
            action = ACTION_REST_END
            putExtra(EXTRA_TITLE, title)
            putExtra(EXTRA_BODY, body)
            putExtra(EXTRA_SOUND, useSound)
            putExtra(EXTRA_VIBRATE, useVibration)
          }
      return PendingIntent.getBroadcast(
          context,
          REQUEST_CODE,
          intent,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    }

    const val ACTION_REST_END = "com.gymtracker.action.REST_END"
    const val EXTRA_TITLE = "title"
    const val EXTRA_BODY = "body"
    const val EXTRA_SOUND = "sound"
    const val EXTRA_VIBRATE = "vibrate"
    private const val REQUEST_CODE = 9001
  }
}
