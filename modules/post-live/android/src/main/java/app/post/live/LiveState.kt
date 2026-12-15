package app.post.live

import android.graphics.Color
import org.json.JSONObject
import java.util.Calendar
import java.util.Locale
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToLong

internal const val MINUTE_MS = 60_000L
internal const val HOUR_MS = 3_600_000L
internal const val DAY_MS = 86_400_000L

internal data class StageInfo(val hours: Double, val name: String, val emoji: String)

/** Snapshot of the app state that the notification and widgets need. Sent from JS as JSON. */
internal class LiveState(
  val active: Boolean,
  val start: Long,
  /** Goal length in ms. Null for open-ended (Flexi) fasts. */
  val goalMs: Long?,
  val planName: String,
  val lastEnd: Long?,
  val nextGoalHours: Double?,
  val nextLabel: String,
  val remainingMode: Boolean,
  val hoursFormat: Boolean,
  val notify: Boolean,
  val theme: String,
  val colors: IntArray,
  val primary: Int,
  val stages: List<StageInfo>,
  val clock24: Boolean,
) {
  companion object {
    private val DEFAULT_COLORS = intArrayOf(
      Color.rgb(0x3D, 0x7B, 0xFF),
      Color.rgb(0x8B, 0x5C, 0xF6),
      Color.rgb(0xD9, 0x46, 0xEF),
    )

    private fun color(value: String?, fallback: Int): Int {
      if (value.isNullOrEmpty()) return fallback
      return try {
        Color.parseColor(value)
      } catch (e: IllegalArgumentException) {
        fallback
      }
    }

    private fun optLongOrNull(o: JSONObject, key: String): Long? =
      if (!o.has(key) || o.isNull(key)) null else o.optLong(key)

    private fun optDoubleOrNull(o: JSONObject, key: String): Double? =
      if (!o.has(key) || o.isNull(key)) null else o.optDouble(key)

    fun parse(json: String): LiveState? {
      return try {
        val o = JSONObject(json)
        val colorArray = o.optJSONArray("colors")
        val colors = IntArray(3) { i -> color(colorArray?.optString(i), DEFAULT_COLORS[i]) }
        val stageArray = o.optJSONArray("stages")
        val stages = ArrayList<StageInfo>()
        if (stageArray != null) {
          for (i in 0 until stageArray.length()) {
            val s = stageArray.optJSONObject(i) ?: continue
            stages.add(StageInfo(s.optDouble("h", 0.0), s.optString("name", ""), s.optString("emoji", "")))
          }
        }
        stages.sortBy { it.hours }
        LiveState(
          active = o.optBoolean("active", false),
          start = o.optLong("start", 0L),
          goalMs = optLongOrNull(o, "goalMs"),
          planName = o.optString("planName", ""),
          lastEnd = optLongOrNull(o, "lastEnd"),
          nextGoalHours = optDoubleOrNull(o, "nextGoalHours"),
          nextLabel = o.optString("nextLabel", ""),
          remainingMode = o.optString("mode", "elapsed") == "remaining",
          hoursFormat = o.optString("format", "days") == "hours",
          notify = o.optBoolean("notify", false),
          theme = o.optString("theme", "black"),
          colors = colors,
          primary = color(o.optString("primary", ""), DEFAULT_COLORS[0]),
          stages = stages,
          clock24 = o.optBoolean("clock24", true),
        )
      } catch (e: Exception) {
        null
      }
    }
  }
}

/** Formatting that matches the app's own JavaScript formatting. */
internal object Fmt {
  private val DAYS = arrayOf("Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat")

  fun duration(ms: Long, hoursFormat: Boolean): String {
    val totalMin = max(0L, ms) / MINUTE_MS
    val m = totalMin % 60
    val totalH = totalMin / 60
    if (hoursFormat) return if (totalH > 0) "${totalH}h ${m}m" else "${m}m"
    val d = totalH / 24
    val h = totalH % 24
    return when {
      d > 0 -> "${d}d ${h}h"
      totalH > 0 -> "${h}h ${m}m"
      else -> "${m}m"
    }
  }

  fun clock(ts: Long, h24: Boolean): String {
    val c = Calendar.getInstance()
    c.timeInMillis = ts
    val h = c.get(Calendar.HOUR_OF_DAY)
    val m = c.get(Calendar.MINUTE)
    if (h24) return String.format(Locale.ROOT, "%02d:%02d", h, m)
    val hh = if (h % 12 == 0) 12 else h % 12
    return String.format(Locale.ROOT, "%d:%02d %s", hh, m, if (h < 12) "AM" else "PM")
  }

  private fun startOfDay(ts: Long): Long {
    val c = Calendar.getInstance()
    c.timeInMillis = ts
    c.set(Calendar.HOUR_OF_DAY, 0)
    c.set(Calendar.MINUTE, 0)
    c.set(Calendar.SECOND, 0)
    c.set(Calendar.MILLISECOND, 0)
    return c.timeInMillis
  }

  /** "12:00", "Tomorrow 12:00" or "Thu 12:00". */
  fun clockWithDay(ts: Long, now: Long, h24: Boolean): String {
    val diff = ((startOfDay(ts) - startOfDay(now)).toDouble() / DAY_MS).roundToLong()
    val prefix = when (diff) {
      0L -> ""
      1L -> "Tomorrow "
      -1L -> "Yesterday "
      else -> {
        val c = Calendar.getInstance()
        c.timeInMillis = ts
        DAYS[c.get(Calendar.DAY_OF_WEEK) - 1] + " "
      }
    }
    return prefix + clock(ts, h24)
  }
}

/** Everything shown in the notification and widgets for one moment in time. */
internal class LiveContent(
  val fasting: Boolean,
  val emoji: String,
  /** "Fasting for", "Remaining", "Goal reached!", "Eating window"... */
  val label: String,
  /** Short label for small widgets: "left", "fasting", "eating"... */
  val shortLabel: String,
  val time: String,
  /** Notification title, e.g. "12h 23m left". */
  val title: String,
  /** "🔥 Fat Burning · Goal 12:00" */
  val detail: String,
  /** "Started 20:00 · Goal Tomorrow 12:00" */
  val startLine: String,
  val percent: String,
  /** 0..1 for the progress ring. */
  val progress: Float,
  /** Ring colors: the accent gradient, or green for the eating window. */
  val colors: IntArray,
  /** Base time for the system chronometer. */
  val chronoBase: Long,
  val countDown: Boolean,
) {
  companion object {
    private val EAT_COLORS = intArrayOf(
      Color.rgb(0x34, 0xD3, 0x99),
      Color.rgb(0x22, 0xC5, 0x5E),
      Color.rgb(0x14, 0xB8, 0xA6),
    )

    private fun flexiScaleHours(hours: Double): Double =
      if (hours < 24) 24.0 else ceil((hours + 0.001) / 24.0) * 24.0

    fun compute(state: LiveState, now: Long): LiveContent {
      val fmt = state.hoursFormat
      if (state.active) {
        val elapsed = max(0L, now - state.start)
        val elapsedH = elapsed.toDouble() / HOUR_MS
        val goal = state.goalMs
        val reached = goal != null && elapsed >= goal
        val stage = state.stages.lastOrNull { elapsedH >= it.hours }
        val stageText = if (stage != null) "${stage.emoji} ${stage.name}" else "⏱️ Fasting"
        // Goal length when counting down, null when counting up.
        val countdownGoal: Long? = if (state.remainingMode && !reached) goal else null
        val showRemaining = countdownGoal != null
        val time = if (countdownGoal != null) Fmt.duration(countdownGoal - elapsed, fmt) else Fmt.duration(elapsed, fmt)
        val label = when {
          reached -> "Goal reached!"
          showRemaining -> "Remaining"
          else -> "Fasting for"
        }
        val title = when {
          reached -> "Goal reached · $time"
          showRemaining -> "$time left"
          else -> "Fasting for $time"
        }
        val detail = when {
          goal == null -> "$stageText · Flexi"
          reached -> "$stageText · +${Fmt.duration(elapsed - goal, fmt)} past goal"
          else -> "$stageText · Goal ${Fmt.clockWithDay(state.start + goal, now, state.clock24)}"
        }
        val startLine = "Started ${Fmt.clockWithDay(state.start, now, state.clock24)}" +
          if (goal != null) " · Goal ${Fmt.clockWithDay(state.start + goal, now, state.clock24)}" else ""
        val progress = if (goal != null && goal > 0) {
          min(1.0, elapsed.toDouble() / goal).toFloat()
        } else {
          (elapsedH / flexiScaleHours(elapsedH)).toFloat()
        }
        val percent = if (goal != null && goal > 0) "${min(999L, elapsed * 100 / goal)}%" else ""
        return LiveContent(
          fasting = true,
          emoji = if (reached) "🎉" else stage?.emoji ?: "⏱️",
          label = label,
          shortLabel = when {
            reached -> "goal reached"
            showRemaining -> "left"
            else -> "fasting"
          },
          time = time,
          title = title,
          detail = detail,
          startLine = startLine,
          percent = percent,
          progress = progress,
          colors = state.colors,
          chronoBase = if (countdownGoal != null) state.start + countdownGoal else state.start,
          countDown = showRemaining,
        )
      }

      val lastEnd = state.lastEnd
      val next = state.nextGoalHours
      val nextText = if (next != null) "Next: ${floor(next).toLong()}h fast" else "Next: Flexi fast"
      if (lastEnd != null) {
        val eating = max(0L, now - lastEnd)
        val progress = if (next != null && next < 24) {
          min(1.0, eating.toDouble() / ((24 - next) * HOUR_MS)).toFloat()
        } else {
          0f
        }
        val time = Fmt.duration(eating, fmt)
        return LiveContent(
          fasting = false,
          emoji = "🍴",
          label = "Eating window",
          shortLabel = "eating",
          time = time,
          title = "Eating for $time",
          detail = "$nextText · Tap to start",
          startLine = "Last fast ended ${Fmt.clockWithDay(lastEnd, now, state.clock24)}",
          percent = "",
          progress = progress,
          colors = EAT_COLORS,
          chronoBase = lastEnd,
          countDown = false,
        )
      }
      return LiveContent(
        fasting = false,
        emoji = "✨",
        label = "Ready when you are",
        shortLabel = "tap to start",
        time = "Start a fast",
        title = "Ready to fast",
        detail = "$nextText · Tap to start",
        startLine = state.nextLabel,
        percent = "",
        progress = 0f,
        colors = state.colors,
        chronoBase = now,
        countDown = false,
      )
    }
  }
}
