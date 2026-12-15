package app.post.live

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.SweepGradient
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin

/** Draws the gradient progress ring used by the notification and widgets. */
internal object Painter {
  /** Color along a 3-stop gradient, t in 0..1. */
  fun mix(colors: IntArray, t: Float): Int {
    val c = max(0f, min(1f, t))
    val a: Int
    val b: Int
    val local: Float
    if (c < 0.5f) {
      a = colors[0]
      b = colors[1]
      local = c / 0.5f
    } else {
      a = colors[1]
      b = colors[2]
      local = (c - 0.5f) / 0.5f
    }
    fun ch(x: Int, y: Int) = (x + (y - x) * local).roundToInt()
    return Color.rgb(
      ch(Color.red(a), Color.red(b)),
      ch(Color.green(a), Color.green(b)),
      ch(Color.blue(a), Color.blue(b)),
    )
  }

  fun ring(sizePx: Int, progress: Float, colors: IntArray, trackColor: Int, headColor: Int): Bitmap {
    val size = max(16, sizePx)
    val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    val cx = size / 2f
    val cy = size / 2f
    val stroke = size * 0.1f
    val radius = (size - stroke) / 2f - size * 0.04f
    val rect = RectF(cx - radius, cy - radius, cx + radius, cy + radius)
    val p = max(0f, min(1f, progress))

    val track = Paint(Paint.ANTI_ALIAS_FLAG)
    track.style = Paint.Style.STROKE
    track.strokeWidth = stroke
    track.color = trackColor
    canvas.drawCircle(cx, cy, radius, track)

    if (p <= 0.002f) return bitmap

    val gradient = SweepGradient(cx, cy, intArrayOf(colors[0], colors[1], colors[2]), floatArrayOf(0f, 0.5f, 1f))
    val rotate = Matrix()
    rotate.setRotate(-90f, cx, cy)
    gradient.setLocalMatrix(rotate)

    val arc = Paint(Paint.ANTI_ALIAS_FLAG)
    arc.style = Paint.Style.STROKE
    arc.strokeWidth = stroke
    arc.strokeCap = Paint.Cap.BUTT
    arc.shader = gradient
    canvas.drawArc(rect, -90f, 360f * p, false, arc)

    val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    fill.style = Paint.Style.FILL

    // Rounded start cap
    fill.color = colors[0]
    canvas.drawCircle(cx, cy - radius, stroke / 2f, fill)

    // Progress head
    val angle = Math.toRadians((-90.0 + 360.0 * p))
    val hx = cx + radius * cos(angle).toFloat()
    val hy = cy + radius * sin(angle).toFloat()
    fill.color = headColor
    canvas.drawCircle(hx, hy, stroke * 0.62f, fill)
    fill.color = mix(colors, p)
    canvas.drawCircle(hx, hy, stroke * 0.40f, fill)
    return bitmap
  }
}
