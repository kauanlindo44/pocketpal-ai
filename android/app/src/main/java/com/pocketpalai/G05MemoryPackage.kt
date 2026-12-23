package com.pocketpal

import android.app.ActivityManager
import android.content.Context
import android.os.Debug
import com.facebook.react.TurboReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.pocketpal.specs.NativeG05MemorySpec
import java.io.File

@ReactModule(name = NativeG05MemorySpec.NAME)
class G05MemoryModule(context: ReactApplicationContext) : NativeG05MemorySpec(context) {
  override fun getName(): String = NativeG05MemorySpec.NAME

  // VmRSS is optional. Some OEMs restrict procfs, even for the caller.
  private fun rssBytes(): Double? = runCatching {
    File("/proc/self/status").useLines { lines ->
      lines.firstOrNull { it.startsWith("VmRSS:") }
          ?.substringAfter(':')?.substringBefore("kB")?.trim()
          ?.toLongOrNull()?.takeIf { it > 0L }?.times(1024.0)
    }
  }.getOrNull()

  override fun sample(promise: Promise) {
    try {
      // Read the current process directly. ActivityManager.getProcessMemoryInfo
      // can return the previous value for successive requests on Android Q+.
      val pssKb = Debug.getPss()
      check(pssKb > 0L) { "PSS indisponível" }
      val rss = rssBytes()
      val manager = reactApplicationContext
          .getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
      val system = ActivityManager.MemoryInfo()
      manager.getMemoryInfo(system)
      promise.resolve(Arguments.createMap().apply {
        putDouble("pssBytes", pssKb * 1024.0)
        if (rss == null) putNull("rssBytes") else putDouble("rssBytes", rss)
        putDouble("availableBytes", system.availMem.toDouble())
        putDouble("totalBytes", system.totalMem.toDouble())
      })
    } catch (e: Exception) {
      promise.reject("E_G05_MEMORY", "Falha ao medir a memória do processo", e)
    }
  }
}

class G05MemoryPackage : TurboReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      if (name == NativeG05MemorySpec.NAME) G05MemoryModule(reactContext) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    val name = NativeG05MemorySpec.NAME
    mapOf(name to ReactModuleInfo(name, G05MemoryModule::class.java.name, false, false, false, false, true))
  }
}
