package app.post.live

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

internal enum class WidgetKind { SMALL, WIDE, LARGE }

/** Handles minute refreshes, re-showing a dismissed notification, reboots and app updates. */
class LiveReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    LiveEngine.refresh(context.applicationContext)
  }
}

open class PostWidgetBase : AppWidgetProvider() {
  override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
    LiveEngine.refresh(context.applicationContext)
  }

  override fun onAppWidgetOptionsChanged(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetId: Int,
    newOptions: Bundle,
  ) {
    LiveEngine.refresh(context.applicationContext)
  }

  override fun onEnabled(context: Context) {
    LiveEngine.refresh(context.applicationContext)
  }

  override fun onDisabled(context: Context) {
    LiveEngine.refresh(context.applicationContext)
  }
}

class PostWidgetSmall : PostWidgetBase()

class PostWidgetWide : PostWidgetBase()

class PostWidgetLarge : PostWidgetBase()

internal class WidgetTheme(
  val background: Int,
  val text: Int,
  val sub: Int,
  val track: Int,
  val head: Int,
) {
  companion object {
    fun of(name: String?): WidgetTheme = when (name) {
      "light" -> WidgetTheme(
        R.drawable.post_widget_bg_light,
        0xFF0D0F14.toInt(),
        0xFF5D6270.toInt(),
        0xFFE3E6EE.toInt(),
        0xFFFFFFFF.toInt(),
      )
      "dark" -> WidgetTheme(
        R.drawable.post_widget_bg_dark,
        0xFFF2F4F8.toInt(),
        0xFF9BA1AF.toInt(),
        0xFF2A2F3B.toInt(),
        0xFFF5F6FA.toInt(),
      )
      else -> WidgetTheme(
        R.drawable.post_widget_bg_black,
        0xFFF5F6FA.toInt(),
        0xFF9A9CA8.toInt(),
        0xFF1E1E26.toInt(),
        0xFFF5F6FA.toInt(),
      )
    }
  }
}

internal object WidgetRenderer {
  private fun clamp(v: Float, lo: Float, hi: Float) = max(lo, min(hi, v))

  private fun px(dp: Float, density: Float, lo: Int, hi: Int): Int =
    max(lo, min(hi, (dp * density).roundToInt()))

  fun build(context: Context, kind: WidgetKind, state: LiveState?, now: Long, options: Bundle?): RemoteViews {
    val layout = when (kind) {
      WidgetKind.SMALL -> R.layout.post_widget_small
      WidgetKind.WIDE -> R.layout.post_widget_wide
      WidgetKind.LARGE -> R.layout.post_widget_large
    }
    val views = RemoteViews(context.packageName, layout)
    val theme = WidgetTheme.of(state?.theme)
    views.setInt(R.id.post_root, "setBackgroundResource", theme.background)
    views.setOnClickPendingIntent(R.id.post_root, LiveEngine.openAppIntent(context))

    val density = context.resources.displayMetrics.density
    val widthDp = options?.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0) ?: 0
    val heightDp = options?.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0) ?: 0

    val content = if (state != null) LiveContent.compute(state, now) else null
    val emoji = content?.emoji ?: "⏱️"
    val label = content?.label ?: "Post"
    val time = content?.time ?: "Open Post"
    val progress = content?.progress ?: 0f
    val colors = content?.colors ?: intArrayOf(0xFF3D7BFF.toInt(), 0xFF8B5CF6.toInt(), 0xFFD946EF.toInt())
    val primary = state?.primary ?: 0xFF4F8CFF.toInt()

    views.setTextViewText(R.id.post_emoji, emoji)
    views.setTextViewText(R.id.post_time, time)
    views.setTextColor(R.id.post_time, theme.text)
    views.setTextColor(R.id.post_label, theme.sub)

    when (kind) {
      WidgetKind.SMALL -> {
        val w = if (widthDp > 0) widthDp else 110
        val h = if (heightDp > 0) heightDp else 110
        val minDim = min(w, h).toFloat()
        views.setTextViewText(R.id.post_label, content?.shortLabel ?: "tap to open")
        views.setTextViewTextSize(R.id.post_time, TypedValue.COMPLEX_UNIT_SP, clamp(minDim * 0.15f, 12f, 26f))
        views.setTextViewTextSize(R.id.post_label, TypedValue.COMPLEX_UNIT_SP, clamp(minDim * 0.085f, 9f, 13f))
        views.setTextViewTextSize(R.id.post_emoji, TypedValue.COMPLEX_UNIT_SP, clamp(minDim * 0.13f, 11f, 22f))
        val ring = Painter.ring(px(minDim - 20f, density, 96, 520), progress, colors, theme.track, theme.head)
        views.setImageViewBitmap(R.id.post_ring, ring)
      }

      WidgetKind.WIDE -> {
        val h = if (heightDp > 0) heightDp else 80
        views.setTextViewText(R.id.post_label, label)
        views.setTextViewText(R.id.post_detail, content?.detail ?: "Tap to open Post")
        views.setTextColor(R.id.post_detail, theme.sub)
        views.setViewVisibility(R.id.post_detail, if (h < 90) View.GONE else View.VISIBLE)
        views.setTextViewText(R.id.post_percent, content?.percent ?: "")
        views.setTextColor(R.id.post_percent, primary)
        views.setViewVisibility(R.id.post_percent, if (content?.percent.isNullOrEmpty()) View.GONE else View.VISIBLE)
        views.setTextViewTextSize(R.id.post_time, TypedValue.COMPLEX_UNIT_SP, clamp(h * 0.3f, 16f, 26f))
        val ring = Painter.ring(px(h - 24f, density, 64, 360), progress, colors, theme.track, theme.head)
        views.setImageViewBitmap(R.id.post_ring, ring)
      }

      WidgetKind.LARGE -> {
        val h = if (heightDp > 0) heightDp else 150
        views.setTextViewText(R.id.post_label, label)
        views.setTextViewText(R.id.post_detail, content?.detail ?: "Tap to open Post")
        views.setTextColor(R.id.post_detail, theme.sub)
        views.setTextViewText(R.id.post_start, content?.startLine ?: "")
        views.setTextColor(R.id.post_start, theme.sub)
        val plan = when {
          state == null -> ""
          content?.fasting == true -> state.planName
          else -> state.nextLabel
        }
        views.setTextViewText(R.id.post_plan, plan)
        views.setTextColor(R.id.post_plan, primary)
        views.setViewVisibility(R.id.post_plan, if (plan.isEmpty()) View.GONE else View.VISIBLE)
        views.setTextViewText(R.id.post_percent, content?.percent ?: "")
        views.setTextColor(R.id.post_percent, theme.text)
        views.setViewVisibility(R.id.post_percent, if (content?.percent.isNullOrEmpty()) View.GONE else View.VISIBLE)
        views.setTextViewTextSize(R.id.post_time, TypedValue.COMPLEX_UNIT_SP, clamp(h * 0.2f, 18f, 34f))
        val ring = Painter.ring(px(h - 28f, density, 96, 520), progress, colors, theme.track, theme.head)
        views.setImageViewBitmap(R.id.post_ring, ring)
      }
    }
    return views
  }
}
