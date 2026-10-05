package com.gymtracker.nativebridge

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.gymtracker.MainActivity
import com.gymtracker.R

/** Fires when a rest interval ends. See [RestTimerModule] for why this exists. */
class RestAlarmReceiver : BroadcastReceiver() {

  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != RestTimerModule.ACTION_REST_END) return

    val vibrate = intent.getBooleanExtra(RestTimerModule.EXTRA_VIBRATE, true)
    val sound = intent.getBooleanExtra(RestTimerModule.EXTRA_SOUND, true)
    val title = intent.getStringExtra(RestTimerModule.EXTRA_TITLE) ?: "Rest complete"
    val body = intent.getStringExtra(RestTimerModule.EXTRA_BODY) ?: "Time for your next set."

    if (vibrate) vibrate(context)
    if (sound) playTone(context)

    // The interval is over, so the running countdown must not linger in the shade
    // reading 00:00 next to the finished alert.
    NotificationSupport.hideRestCountdown(context)

    // While the app is visible the JS timer already produced feedback; a
    // heads-up notification on top of it would be doubled up.
    if (NotificationSupport.isAppForeground) return
    if (!NotificationSupport.hasPermission(context)) return

    NotificationSupport.ensureChannel(context)
    val open =
        Intent(context, MainActivity::class.java).apply {
          flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
    val contentIntent =
        PendingIntent.getActivity(
            context,
            0,
            open,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

    val notification =
        NotificationCompat.Builder(context, NotificationSupport.CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(body)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setAutoCancel(true)
            .setContentIntent(contentIntent)
            .build()

    try {
      NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, notification)
    } catch (t: SecurityException) {
      // Permission was revoked between the check and the post; nothing to do.
    }
  }

  private fun vibrate(context: Context) {
    try {
      val vibrator =
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)
                ?.defaultVibrator
          } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
          }
      if (vibrator?.hasVibrator() != true) return
      val pattern = longArrayOf(0, 180, 120, 180)
      vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1))
    } catch (t: Throwable) {
      // Haptics are best-effort.
    }
  }

  private fun playTone(context: Context) {
    try {
      val generator = ToneGenerator(AudioManager.STREAM_NOTIFICATION, 80)
      generator.startTone(ToneGenerator.TONE_CDMA_ALERT_CALL_GUARD, 400)
      generator.release()
    } catch (t: Throwable) {
      // Some emulators have no tone generator; the vibration still fires.
    }
  }

  companion object {
    const val NOTIFICATION_ID = 4001
  }
}
