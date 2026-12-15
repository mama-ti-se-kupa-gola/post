package app.post.live

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.util.Log

/**
 * Keeps the live fasting notification and the home screen widgets up to date.
 *
 * Battery use: nothing runs in the background. The seconds in the notification are drawn by
 * Android's own chronometer. Text refreshes use a non-waking alarm once a minute, which Android
 * only delivers while the phone is already awake, so the phone is never woken up for it.
 */
internal object LiveEngine {
  private const val TAG = "PostLive"
  private const val PREFS = "post_live"
  private const val KEY_STATE = "state"
  private const val CHANNEL_ID = "post-live"
  private const val NOTIFICATION_ID = 41016
  private const val LEGACY_TAG = "post-ongoing"
  const val ACTION_TICK = "app.post.live.TICK"
  const val ACTION_REPOST = "app.post.live.REPOST"

  private val lock = Any()

  private val PROVIDERS: List<Pair<Class<*>, WidgetKind>> = listOf(
    Pair(PostWidgetSmall::class.java, WidgetKind.SMALL),
    Pair(PostWidgetWide::class.java, WidgetKind.WIDE),
    Pair(PostWidgetLarge::class.java, WidgetKind.LARGE),
  )

  fun sync(context: Context, json: String) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_STATE, json).apply()
    refresh(context)
  }

  private fun load(context: Context): LiveState? {
    val json = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_STATE, null) ?: return null
    return LiveState.parse(json)
  }

  fun refresh(context: Context) {
    synchronized(lock) {
      val state = load(context)
      val now = System.currentTimeMillis()
      try {
        renderNotification(context, state, now)
      } catch (e: Exception) {
        Log.w(TAG, "Could not update the live notification", e)
      }
      try {
        renderWidgets(context, state, now)
      } catch (e: Exception) {
        Log.w(TAG, "Could not update widgets", e)
      }
      try {
        scheduleNext(context, state, now)
      } catch (e: Exception) {
        Log.w(TAG, "Could not schedule the next refresh", e)
      }
    }
  }

  // ---------------------------------------------------------------- Notification

  private fun ensureChannel(manager: NotificationManager) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    if (manager.getNotificationChannel(CHANNEL_ID) != null) return
    val channel = NotificationChannel(CHANNEL_ID, "Live fast timer", NotificationManager.IMPORTANCE_LOW)
    channel.description = "Shows your current fast. Silent."
    channel.setShowBadge(false)
    channel.setSound(null, null)
    channel.enableVibration(false)
    channel.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    manager.createNotificationChannel(channel)
  }

  private fun renderNotification(context: Context, state: LiveState?, now: Long) {
    val manager = context.getSystemService(NotificationManager::class.java) ?: return
    // Remove the old non-live status notification from earlier versions of the app.
    manager.cancel(LEGACY_TAG, 0)

    if (state == null || !state.active || !state.notify) {
      manager.cancel(NOTIFICATION_ID)
      return
    }
    ensureChannel(manager)
    val content = LiveContent.compute(state, now)

    val builder: Notification.Builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(context, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(context).setPriority(Notification.PRIORITY_LOW)
    }

    builder
      .setSmallIcon(R.drawable.post_ic_stat)
      .setContentTitle(content.title)
      .setContentText(content.detail)
      .setSubText(state.planName)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setLocalOnly(true)
      .setCategory(Notification.CATEGORY_PROGRESS)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setColor(state.primary)
      .setLargeIcon(Painter.ring(144, content.progress, content.colors, 0x55888888, 0xFFFFFFFF.toInt()))
      .setContentIntent(openAppIntent(context))
      .setDeleteIntent(broadcast(context, ACTION_REPOST, 1))

    if (state.hoursFormat) {
      // Live, system-drawn H:MM:SS timer. Costs no battery.
      builder.setShowWhen(true)
      builder.setWhen(content.chronoBase)
      builder.setUsesChronometer(true)
      builder.setChronometerCountDown(content.countDown)
    } else {
      builder.setShowWhen(false)
    }

    if (state.goalMs != null) {
      builder.setProgress(1000, (content.progress * 1000).toInt(), false)
    }

    requestPromotion(builder, content.time)

    try {
      manager.notify(NOTIFICATION_ID, builder.build())
    } catch (e: SecurityException) {
      Log.w(TAG, "Notification permission missing", e)
    }
  }

  /** On Android 16+, asks for the notification to be shown as a Live Update (status bar chip). */
  private fun requestPromotion(builder: Notification.Builder, shortText: String) {
    if (Build.VERSION.SDK_INT < 36) return
    try {
      builder.javaClass.getMethod("setRequestPromotedOngoing", Boolean::class.javaPrimitiveType).invoke(builder, true)
    } catch (e: Throwable) {
      // Not available on this device.
    }
    try {
      builder.javaClass.getMethod("setShortCriticalText", String::class.java).invoke(builder, shortText)
    } catch (e: Throwable) {
      // Not available on this device.
    }
  }

  fun openAppIntent(context: Context): PendingIntent {
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
      ?: Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setPackage(context.packageName)
    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
    return PendingIntent.getActivity(
      context,
      0,
      launch,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun broadcast(context: Context, action: String, requestCode: Int): PendingIntent {
    val intent = Intent(context, LiveReceiver::class.java).setAction(action)
    return PendingIntent.getBroadcast(
      context,
      requestCode,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  // ---------------------------------------------------------------- Widgets

  private fun renderWidgets(context: Context, state: LiveState?, now: Long) {
    val manager = AppWidgetManager.getInstance(context) ?: return
    for ((provider, kind) in PROVIDERS) {
      val ids = manager.getAppWidgetIds(ComponentName(context, provider)) ?: continue
      for (id in ids) {
        val views = WidgetRenderer.build(context, kind, state, now, manager.getAppWidgetOptions(id))
        manager.updateAppWidget(id, views)
      }
    }
  }

  private fun hasWidgets(context: Context): Boolean {
    val manager = AppWidgetManager.getInstance(context) ?: return false
    return PROVIDERS.any { (provider, _) ->
      (manager.getAppWidgetIds(ComponentName(context, provider))?.size ?: 0) > 0
    }
  }

  fun requestPinWidget(context: Context, kind: String): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false
    val manager = AppWidgetManager.getInstance(context) ?: return false
    if (!manager.isRequestPinAppWidgetSupported) return false
    val provider: Class<*> = when (kind) {
      "small" -> PostWidgetSmall::class.java
      "wide" -> PostWidgetWide::class.java
      "large" -> PostWidgetLarge::class.java
      else -> return false
    }
    return try {
      manager.requestPinAppWidget(ComponentName(context, provider), null, null)
    } catch (e: Exception) {
      false
    }
  }

  // ---------------------------------------------------------------- Refresh schedule

  private fun scheduleNext(context: Context, state: LiveState?, now: Long) {
    val alarms = context.getSystemService(AlarmManager::class.java) ?: return
    val pending = broadcast(context, ACTION_TICK, 2)
    val needed = state != null && ((state.active && state.notify) || hasWidgets(context))
    if (!needed) {
      alarms.cancel(pending)
      return
    }
    // Next minute boundary. RTC (not RTC_WAKEUP) never wakes the phone: Android delivers it
    // the next time the phone is awake anyway, so a sleeping phone uses no extra battery.
    val next = (now / MINUTE_MS + 1) * MINUTE_MS + 500
    val exactAllowed = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
    try {
      if (exactAllowed) {
        alarms.setExact(AlarmManager.RTC, next, pending)
      } else {
        alarms.set(AlarmManager.RTC, next, pending)
      }
    } catch (e: SecurityException) {
      alarms.set(AlarmManager.RTC, next, pending)
    }
  }

  // ---------------------------------------------------------------- Battery

  fun isIgnoringBatteryOptimizations(context: Context): Boolean {
    val power = context.getSystemService(PowerManager::class.java) ?: return true
    return power.isIgnoringBatteryOptimizations(context.packageName)
  }

  fun openBatterySettings(context: Context): Boolean {
    val packageUri = Uri.parse("package:" + context.packageName)
    val intents = ArrayList<Intent>()
    if (!isIgnoringBatteryOptimizations(context)) {
      intents.add(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, packageUri))
    }
    intents.add(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, packageUri))
    for (intent in intents) {
      try {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        return true
      } catch (e: Exception) {
        // Try the next option.
      }
    }
    return false
  }
}
