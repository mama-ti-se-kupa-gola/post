package app.post.live

import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PostLiveModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext
      ?: throw IllegalStateException("Post: Android context is not available")

  override fun definition() = ModuleDefinition {
    Name("PostLive")

    AsyncFunction("sync") { json: String ->
      LiveEngine.sync(context, json)
    }

    Function<Boolean>("isIgnoringBatteryOptimizations") {
      LiveEngine.isIgnoringBatteryOptimizations(context)
    }

    Function<Boolean>("openBatterySettings") {
      LiveEngine.openBatterySettings(context)
    }

    Function("requestPinWidget") { kind: String ->
      LiveEngine.requestPinWidget(context, kind)
    }
  }
}
