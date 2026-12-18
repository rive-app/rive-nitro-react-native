package com.margelo.nitro.rive

import android.util.Log
import androidx.annotation.Keep
import app.rive.Artboard
import com.facebook.proguard.annotations.DoNotStrip
import com.rive.RiveReactNativeView

@Keep
@DoNotStrip
class HybridViewModelArtboardProperty(
  private val owner: HybridViewModelInstance,
  private val path: String,
  private val riveFile: HybridRiveFile
) : HybridViewModelArtboardPropertySpec() {
  private val instance get() = owner.viewModelInstance

  companion object {
    private const val TAG = "HybridViewModelArtboardProperty"
  }

  override fun set(artboard: HybridBindableArtboardSpec?) {
    if (artboard == null) {
      instance.setArtboard(path, null)
      RiveReactNativeView.onViewModelChanged()
      return
    }
    val hybridArtboard = artboard as? HybridBindableArtboard ?: return
    val sourceFile = hybridArtboard.file.riveFile ?: return
    try {
      val newArtboard = Artboard.fromFile(sourceFile, hybridArtboard.artboardName)
      instance.setArtboard(path, newArtboard)
      RiveReactNativeView.onViewModelChanged()
    } catch (e: Exception) {
      Log.e(TAG, "Failed to set artboard for path '$path'", e)
    }
  }
}
