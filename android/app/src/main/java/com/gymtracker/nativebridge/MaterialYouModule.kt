package com.gymtracker.nativebridge

import android.content.Context
import android.content.res.Configuration
import android.os.Build
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

/**
 * Bridges Android's Material You dynamic color into JavaScript.
 *
 * On API 31+ the OS publishes a tonal palette derived from the user's wallpaper
 * (`system_accent1_*`, `system_neutral1_*`, …). Tonal palettes run 0 (lightest)
 * to 1000 (darkest), which is what makes a single tone table work for both the
 * light and the dark scheme.
 *
 * `on*` roles are derived from the matching role's relative luminance rather
 * than read as fixed tones, so readable contrast is guaranteed for every palette
 * the system can generate.
 */
class MaterialYouModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  private val ctx: Context get() = reactApplicationContext

  @ReactMethod
  fun isDynamicColorAvailable(promise: Promise) {
    val available = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && accent(1, 500) != null
    promise.resolve(available)
  }

  @ReactMethod
  fun getSystemTheme(promise: Promise) {
    val mode = ctx.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
    val dark = mode == Configuration.UI_MODE_NIGHT_YES
    promise.resolve(if (dark) "dark" else "light")
  }

  /**
   * Tones per Material 3 role. `palette` is 1-3 for the system accent palettes and
   * -1 / -2 for the two neutral palettes; the sign keeps `tone()` unambiguous.
   */
  private data class Role(val key: String, val palette: Int, val light: Int, val dark: Int)

  private val roles =
      listOf(
          Role("primary", 1, 500, 200),
          Role("primaryContainer", 1, 100, 700),
          Role("inversePrimary", 1, 600, 200),
          Role("secondary", 2, 500, 200),
          Role("secondaryContainer", 2, 100, 700),
          Role("tertiary", 3, 500, 200),
          Role("tertiaryContainer", 3, 100, 700),
          Role("surface", -1, 50, 900),
          Role("surfaceDim", -1, 200, 700),
          Role("surfaceBright", -1, 100, 400),
          Role("surfaceContainerLowest", -1, 0, 1000),
          Role("surfaceContainerLow", -1, 100, 900),
          Role("surfaceContainer", -1, 200, 800),
          Role("surfaceContainerHigh", -1, 300, 700),
          Role("surfaceContainerHighest", -1, 400, 600),
          Role("inverseSurface", -1, 900, 50),
          Role("onSurface", -1, 900, 50),
          Role("inverseOnSurface", -1, 50, 900),
          Role("surfaceVariant", -2, 200, 800),
          Role("onSurfaceVariant", -2, 700, 300),
          Role("outline", -2, 500, 400),
          Role("outlineVariant", -2, 300, 600),
          Role("scrim", -1, 0, 0),
      )

  @ReactMethod
  fun getColorScheme(dark: Boolean, promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
      promise.resolve(null)
      return
    }

    val values = HashMap<String, Int>()
    for (role in roles) {
      val color = tone(role.palette, if (dark) role.dark else role.light) ?: surfaceTone()
      values[role.key] = color
    }

    val primary = values.getValue("primary")
    val primaryContainer = values.getValue("primaryContainer")
    val secondary = values.getValue("secondary")
    val secondaryContainer = values.getValue("secondaryContainer")
    val tertiary = values.getValue("tertiary")
    val tertiaryContainer = values.getValue("tertiaryContainer")
    val surface = values.getValue("surface")
    val onSurface = values.getValue("onSurface")
    val error = errorColor(dark)
    val errorContainer = errorContainerColor()

    val out: WritableMap = Arguments.createMap()
    put(out, "primary", primary)
    put(out, "onPrimary", onColor(primary))
    put(out, "primaryContainer", primaryContainer)
    put(out, "onPrimaryContainer", onColor(primaryContainer))
    put(out, "inversePrimary", values.getValue("inversePrimary"))
    put(out, "secondary", secondary)
    put(out, "onSecondary", onColor(secondary))
    put(out, "secondaryContainer", secondaryContainer)
    put(out, "onSecondaryContainer", onColor(secondaryContainer))
    put(out, "tertiary", tertiary)
    put(out, "onTertiary", onColor(tertiary))
    put(out, "tertiaryContainer", tertiaryContainer)
    put(out, "onTertiaryContainer", onColor(tertiaryContainer))
    put(out, "error", error)
    put(out, "onError", onColor(error))
    put(out, "errorContainer", errorContainer)
    put(out, "onErrorContainer", onColor(errorContainer))
    put(out, "background", surface)
    put(out, "onBackground", onSurface)
    put(out, "surface", surface)
    put(out, "onSurface", onSurface)
    put(out, "surfaceVariant", values.getValue("surfaceVariant"))
    put(out, "onSurfaceVariant", values.getValue("onSurfaceVariant"))
    put(out, "surfaceDim", values.getValue("surfaceDim"))
    put(out, "surfaceBright", values.getValue("surfaceBright"))
    put(out, "surfaceContainerLowest", values.getValue("surfaceContainerLowest"))
    put(out, "surfaceContainerLow", values.getValue("surfaceContainerLow"))
    put(out, "surfaceContainer", values.getValue("surfaceContainer"))
    put(out, "surfaceContainerHigh", values.getValue("surfaceContainerHigh"))
    put(out, "surfaceContainerHighest", values.getValue("surfaceContainerHighest"))
    put(out, "inverseSurface", values.getValue("inverseSurface"))
    put(out, "inverseOnSurface", values.getValue("inverseOnSurface"))
    put(out, "outline", values.getValue("outline"))
    put(out, "outlineVariant", values.getValue("outlineVariant"))
    put(out, "scrim", values.getValue("scrim"))
    promise.resolve(out)
  }

  private fun put(target: WritableMap, key: String, value: Int) {
    target.putString(key, hex(value))
  }

  /* palette access */

  private fun resolve(name: String): Int? =
      try {
        val id = ctx.resources.getIdentifier(name, "color", "android")
        if (id == 0) null else ContextCompat.getColor(ctx, id)
      } catch (t: Throwable) {
        null
      }

  /** Reads tone `index` from accent palette 1-3 or neutral palette 1-2. */
  private fun tone(palette: Int, index: Int): Int? {
    val prefix = if (palette < 0) "system_neutral" else "system_accent"
    val number = if (palette < 0) -palette else palette
    return resolve(prefix + number + "_" + index)
  }

  private fun accent(number: Int, index: Int): Int? = resolve("system_accent" + number + "_" + index)

  private fun surfaceTone(): Int = 0xFF1B1B1F.toInt()

  private fun errorColor(dark: Boolean): Int {
    val name = if (dark) "system_error_dark" else "system_error_light"
    return resolve(name) ?: 0xFFB3261E.toInt()
  }

  private fun errorContainerColor(): Int =
      resolve("system_error_container_light") ?: resolve("system_error_light") ?: 0xFFF9DEDC.toInt()

  /* colour maths */

  private fun channel(value: Int): Double {
    val s = (value and 0xFF) / 255.0
    return if (s <= 0.04045) s / 12.92 else Math.pow((s + 0.055) / 1.055, 2.4)
  }

  private fun luminance(color: Int): Double {
    val r = channel(color)
    val g = channel((color shr 8) and 0xFF)
    val b = channel((color shr 16) and 0xFF)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  private fun contrastRatio(a: Int, b: Int): Double {
    val la = luminance(a)
    val lb = luminance(b)
    val hi = max(la, lb)
    val lo = min(la, lb)
    return (hi + 0.05) / (lo + 0.05)
  }

  /** Whichever of near-white / near-black contrasts better with the background. */
  private fun onColor(background: Int): Int {
    val light = 0xFFFFFFFF.toInt()
    val dark = 0xFF1B1B1F.toInt()
    return if (contrastRatio(background, light) >= contrastRatio(background, dark)) light else dark
  }

  private fun hex(color: Int): String = String.format("#%06X", 0xFFFFFF and color)

  companion object {
    const val NAME = "MaterialYou"
  }
}
