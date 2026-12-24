package com.pocketpal

import android.app.ActivityManager
import android.content.Context
import android.os.Debug
import android.os.SystemClock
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
import java.io.IOException

@ReactModule(name = NativeG05MemorySpec.NAME)
class G05MemoryModule(context: ReactApplicationContext) : NativeG05MemorySpec(context) {
  override fun getName(): String = NativeG05MemorySpec.NAME

  private data class Snapshot(
      val pssKiB: Long,
      val rssKiB: Long?,
      val swapPssKiB: Long?,
      val source: String
  )

  private fun readKiB(line: String): Long? {
    val field = line.substringAfter(':').trim()
    if (!field.endsWith("kB")) return null
    return field.removeSuffix("kB").trim().toLongOrNull()?.takeIf { it >= 0L }
  }

  // One kernel snapshot. Pss counts resident pages; SwapPss is separate.
  private fun rollup(): Snapshot? {
    var pss: Long? = null
    var rss: Long? = null
    var swap: Long? = null
    try {
      File("/proc/self/smaps_rollup").bufferedReader().useLines { lines ->
        for (line in lines) {
          when {
            line.startsWith("Pss:") -> pss = readKiB(line)
            line.startsWith("Rss:") -> rss = readKiB(line)
            line.startsWith("SwapPss:") -> swap = readKiB(line)
          }
        }
      }
    } catch (_: IOException) {
      return null
    } catch (_: SecurityException) {
      return null
    }
    val p = pss ?: return null
    val r = rss ?: return null
    if (p <= 0L || p > r) return null
    return Snapshot(p, r, swap, "smaps_rollup")
  }

  // Android's aggregate can include swap. Never pair it with an unrelated VmRSS.
  private fun androidSnapshot(): Snapshot {
    val info = Debug.MemoryInfo()
    Debug.getMemoryInfo(info)
    val pss = info.totalPss.toLong()
    check(pss > 0L) { "PSS indisponível" }
    return Snapshot(pss, null, null, "android_total_pss")
  }

  override fun internetAvailable(promise: Promise) {
    try {
      val manager = reactApplicationContext.getSystemService(Context.CONNECTIVITY_SERVICE) as android.net.ConnectivityManager
      val caps = manager.getNetworkCapabilities(manager.activeNetwork)
      promise.resolve(caps?.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true)
    } catch (e: Exception) {
      promise.reject("JARVIS_NETWORK", "Rede indisponível", e)
    }
  }

  override fun sample(promise: Promise) {
    try {
      val start = SystemClock.elapsedRealtimeNanos()
      val snapshot = rollup() ?: androidSnapshot()
      val manager = reactApplicationContext
          .getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
      val system = ActivityManager.MemoryInfo()
      manager.getMemoryInfo(system)
      promise.resolve(Arguments.createMap().apply {
        putString("source", snapshot.source)
        putDouble("sampleMs", (SystemClock.elapsedRealtimeNanos() - start) / 1_000_000.0)
        putDouble("pssBytes", snapshot.pssKiB * 1024.0)
        val rss = snapshot.rssKiB
        if (rss == null) putNull("rssBytes") else putDouble("rssBytes", rss * 1024.0)
        val swap = snapshot.swapPssKiB
        if (swap == null) putNull("swapPssBytes") else putDouble("swapPssBytes", swap * 1024.0)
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
