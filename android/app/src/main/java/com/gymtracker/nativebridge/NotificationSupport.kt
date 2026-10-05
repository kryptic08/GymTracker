package com.gymtracker.nativebridge

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

/** Notification plumbing for the rest-timer alert. */
object NotificationSupport {
  const val CHANNEL_ID = "rest_timer"
  private const val CHANNEL_NAME = "Rest timer"

  @Volatile var isAppForeground: Boolean = false

  fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        ?: return
    if (manager.getNotificationChannel(CHANNEL_ID) != null) return
    val channel =
        NotificationChannel(
                CHANNEL_ID, CHANNEL_NAME, NotificationManager.IMPORTANCE_HIGH)
            .apply {
              description = "Alerts when a rest interval finishes"
              enableVibration(true)
              setShowBadge(false)
            }
    manager.createNotificationChannel(channel)
  }

  fun hasPermission(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return true
    return ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
        PackageManager.PERMISSION_GRANTED
  }

  private const val COUNTDOWN_ID = 1001

  /**
   * Posts the running rest interval as a chronometer notification.
   *
   * `setUsesChronometer` with a countdown lets the platform render and tick the
   * remaining time itself, so nothing has to push an update every second while
   * the phone is locked or the app is backgrounded.
   */
  fun showRestCountdown(context: Context, label: String, remainingSeconds: Double, totalSeconds: Double) {
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
    val remainingMs = remainingSeconds.coerceAtLeast(0.0).toLong() * 1000L
    val ended = System.currentTimeMillis() + remainingMs

    val open =
        context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }

    val builder =
        NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_popup_reminder)
            .setContentTitle(if (label.isBlank()) "Resting" else label)
            .setContentText(
                "${Math.round(totalSeconds.coerceAtLeast(0.0)) / 60} min rest")
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setShowWhen(true)
            .setUsesChronometer(true)
            .setChronometerCountDown(true)
            .setWhen(ended)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)

    if (open != null) {
      val content =
          PendingIntent.getActivity(
              context,
              COUNTDOWN_ID,
              open,
              PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
      builder.setContentIntent(content)
    }

    try {
      manager.notify(COUNTDOWN_ID, builder.build())
    } catch (_: SecurityException) {
      // POST_NOTIFICATIONS revoked between the check and the post.
    }
  }

  fun hideRestCountdown(context: Context) {
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
    manager.cancel(COUNTDOWN_ID)
  }
}
