package com.skymusic

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.text.TextUtils
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.animation.OvershootInterpolator
import android.webkit.*
import android.widget.*
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.skymusic.preview.PreviewBridge
import org.json.JSONObject
import java.io.File

class MainActivity : AppCompatActivity() {
    private var webViewInstance: WebView? = null
    private var density = 1f

    // MIDI 选择器回调
    private val midiPickerLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        if (result.resultCode == RESULT_OK && result.data != null) {
            val midiPath = result.data?.getStringExtra("midiPath")
            val fileName = result.data?.getStringExtra("fileName")
            if (midiPath != null && fileName != null) {
                val safeName = JSONObject.quote(fileName)
                val safePath = JSONObject.quote(midiPath)
                webViewInstance?.evaluateJavascript("if (window.onMidiPathReceived) window.onMidiPathReceived($safePath,$safeName);", null)
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        try {
            density = resources.displayMetrics.density
            val prefs = getSharedPreferences("SkyMusicPrefs", MODE_PRIVATE)
            val bgTop = prefs.getString("theme_bg_top", "#0B1120") ?: "#0B1120"
            val accent = prefs.getString("theme_accent", "#7DD3FC") ?: "#7DD3FC"

            val rootLayout = FrameLayout(this).apply {
                setBackgroundColor(safeColor(bgTop, "#0B1120"))
            }

            // ★ 1. 初始化 WebView 并统一配置
            webViewInstance = WebView(this).apply {
                setBackgroundColor(Color.TRANSPARENT)
                settings.apply {
                    javaScriptEnabled = true
                    domStorageEnabled = true
                    allowFileAccess = true
                    allowContentAccess = true
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN) {
                        allowFileAccessFromFileURLs = true
                    }
                    cacheMode = WebSettings.LOAD_NO_CACHE
                }
                webChromeClient = object : WebChromeClient() {
                    override fun onConsoleMessage(msg: ConsoleMessage?): Boolean {
                        msg?.let { Log.e("WebViewError", "${it.message()} -- Line ${it.lineNumber()}") }
                        return super.onConsoleMessage(msg)
                    }
                }

                // ★ 获取版本号
                val appVersion = try {
                    packageManager.getPackageInfo(packageName, 0).versionName ?: "0.0.0"
                } catch (e: Exception) { "0.0.0" }

                // ★ 2. 唯一的 WebViewClient 配置
                webViewClient = object : WebViewClient() {
                    override fun onPageFinished(view: WebView?, url: String?) {
                        super.onPageFinished(view, url)
                        try { 
                            pushBridgeStateToWeb()
                            view?.evaluateJavascript("window.APP_VERSION = '$appVersion'; if(window.onAppVersionReady) window.onAppVersionReady('$appVersion');", null)
                        } catch (e: Exception) {}
                    }
                    override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                        val url = request?.url?.toString() ?: return false
                        if (url.startsWith("http://") || url.startsWith("https://")) {
                            try {
                                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                                intent.addCategory(Intent.CATEGORY_BROWSABLE)
                                startActivity(intent)
                                return true
                            } catch (e: Exception) {
                                Log.e("MainActivity", "打开浏览器失败", e)
                            }
                        }
                        return super.shouldOverrideUrlLoading(view, request)
                    }
                }

                addJavascriptInterface(WebAppInterface(), "AndroidBridge")
                loadUrl("file:///android_asset/index.html")
            } // ★ 这里的 } 闭合了 WebView 的 apply

            // ★ 3. 把 WebView 加入布局
            rootLayout.addView(webViewInstance, FrameLayout.LayoutParams(-1, -1))
            setContentView(rootLayout)

            // ★ 4. 挂载悬浮工具栏
            TopToolbarBuilder.buildAndAttach(
                context = this,
                rootLayout = rootLayout,
                onRefreshBg = {
                    webViewInstance?.evaluateJavascript("if (window.refreshRandomBackground) window.refreshRandomBackground();", null)
                    Toast.makeText(this, "正在刷新星空背景", Toast.LENGTH_SHORT).show()
                },
                onStartFloat = {
                    if (!hasOverlayPermission()) {
                        Toast.makeText(this, "请先开启悬浮窗权限", Toast.LENGTH_SHORT).show()
                        openOverlayPermissionSettings()
                    } else {
                        startFloatingServiceSafe()
                        Toast.makeText(this, "悬浮球已启动", Toast.LENGTH_SHORT).show()
                    }
                }
            )

            // ★ 5. 设置试听状态监听 (PreviewBridge)
            PreviewBridge.setOnStateChange { state, progressMs, totalMs ->
                runOnUiThread {
                    try {
                        webViewInstance?.evaluateJavascript(
                            "if (window.onPreviewState) window.onPreviewState('$state', $progressMs, $totalMs);",
                            null
                        )
                    } catch (e: Exception) {}
                }
            }
        } catch (e: Throwable) {
            Log.e("MainActivity", "启动异常崩溃", e)
            val tv = TextView(this).apply {
                text = "启动异常: ${e.message}"
                setTextColor(Color.RED); textSize = 16f; gravity = Gravity.CENTER
            }
            setContentView(tv)
        }
    }

    private fun hasOverlayPermission(): Boolean {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this)
    }

    private fun openOverlayPermissionSettings() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
            } catch (e: Exception) {}
        }
    }

    private fun startFloatingServiceSafe(extraIntent: Intent? = null) {
        try {
            val intent = extraIntent ?: Intent(this, FloatingWindowService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(intent) else startService(intent)
        } catch (e: Exception) {}
    }

    private fun pushBridgeStateToWeb() {
        val prefs = getSharedPreferences("SkyMusicPrefs", MODE_PRIVATE)
        val stateJson = JSONObject().apply {
            put("hasOverlay", hasOverlayPermission())
            put("hasAccessibility", SkyAccessibilityService.instance != null)
            put("themeHue", prefs.getFloat("theme_hue", 220f))
            put("accent", prefs.getString("theme_accent", "#7DD3FC") ?: "#7DD3FC")
            put("bgTop", prefs.getString("theme_bg_top", "#0B1120") ?: "#0B1120")
            put("bgBottom", prefs.getString("theme_bg_bottom", "#1E1B4B") ?: "#1E1B4B")
            put("panelAlpha", prefs.getFloat("panel_alpha", 0.85f))
            put("sdkInt", Build.VERSION.SDK_INT)
        }
        webViewInstance?.post {
            try {
                webViewInstance?.evaluateJavascript(
                    "if (window.onNativeStateSync) window.onNativeStateSync(${JSONObject.quote(stateJson.toString())});",
                    null
                )
            } catch (e: Exception) {}
        }
    }

    private fun dp(value: Float): Int = (value * density).toInt()
    private fun safeColor(hex: String, fallback: String): Int = try { Color.parseColor(hex) } catch (_: Exception) { Color.parseColor(fallback) }

    inner class WebAppInterface {
        @JavascriptInterface
        fun checkOverlayPermission(): Boolean = hasOverlayPermission()

        @JavascriptInterface
        fun checkAccessibilityPermission(): Boolean = SkyAccessibilityService.instance != null

        @JavascriptInterface
        fun startFloatingWindow() = runOnUiThread {
            try {
                val intent = Intent(this@MainActivity, FloatingWindowService::class.java)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    startForegroundService(intent)
                } else {
                    startService(intent)
                }
                Toast.makeText(this@MainActivity, "悬浮窗已启动", Toast.LENGTH_SHORT).show()
            } catch (e: Exception) {
                Toast.makeText(this@MainActivity, "启动失败: ${e.message}", Toast.LENGTH_SHORT).show()
            }
        }

        @JavascriptInterface
        fun startPlay(payloadStr: String) = runOnUiThread {
            try {
                val payload = JSONObject(payloadStr)
                val fullJson = payload.optString("fullJson", "")
                
                // ★ 4(a) 保存到 AppSheets 目录
                val folder = File("/storage/emulated/0/SkyMusic-OneStar/AppSheets/")
                if (!folder.exists()) folder.mkdirs()
                val name = payload.optString("name", "未命名")
                val fileName = "${name.replace("[\\\\/:*?\"<>|]".toRegex(), "_")}.txt"
                File(folder, fileName).writeText(fullJson, Charsets.UTF_8)

                // 然后继续原本的启动播放逻辑
                val notesArray = payload.optJSONArray("notes")
                val notesList = ArrayList<Pair<Long, Int>>()
                if (notesArray != null) {
                    for (i in 0 until notesArray.length()) {
                        val obj = notesArray.getJSONObject(i)
                        notesList.add(Pair(obj.optLong("time", 0L), obj.optString("key", "").replace("1Key", "").toIntOrNull() ?: 0))
                    }
                }
                
                val intent = Intent(this@MainActivity, FloatingWindowService::class.java).apply {
                    putExtra("is_new_data", true)
                    putExtra("song_data", notesList)
                    putExtra("song_name", name)
                    putExtra("song_author", payload.optString("author", "未知作者"))
                    putExtra("song_model", payload.optString("model", ""))
                    putExtra("song_bpm", payload.optString("bpm", "0"))
                }
                startFloatingServiceSafe(intent)
                Toast.makeText(this@MainActivity, "❖ 已发送至悬浮窗并保存", Toast.LENGTH_SHORT).show()
            } catch (e: Exception) {
                Toast.makeText(this@MainActivity, "✕ 发送失败: ${e.message}", Toast.LENGTH_SHORT).show()
            }
        }

        @JavascriptInterface
        fun saveLocal(jsonString: String) = runOnUiThread { handleSaveLocal(jsonString) }

        @JavascriptInterface
        fun openMidiPicker() {
            runOnUiThread {
                try {
                    midiPickerLauncher.launch(Intent(this@MainActivity, MidiPickerActivity::class.java))
                } catch (e: Exception) {
                    Toast.makeText(this@MainActivity, "无法启动文件选择器: ${e.message}", Toast.LENGTH_LONG).show()
                    Log.e("MainActivity", "MIDI 选择器崩溃", e)
                }
            }
        }

        @JavascriptInterface
        fun saveTheme(jsonString: String) = runOnUiThread {
            try {
                val o = JSONObject(jsonString)
                getSharedPreferences("SkyMusicPrefs", MODE_PRIVATE).edit()
                    .putFloat("theme_hue", o.optDouble("hue", 220.0).toFloat())
                    .putString("theme_accent", o.optString("accent", "#7DD3FC"))
                    .putString("theme_bg_top", o.optString("bgTop", "#0B1120"))
                    .putString("theme_bg_bottom", o.optString("bgBottom", "#1E1B4B"))
                    .apply()
                pushBridgeStateToWeb()
            } catch (_: Exception) {}
        }

        @JavascriptInterface
        fun requestStateSync() = runOnUiThread { pushBridgeStateToWeb() }

        @JavascriptInterface
        fun openOverlaySettings() = runOnUiThread { openOverlayPermissionSettings() }

        @JavascriptInterface
        fun openAccessibilitySettings() = runOnUiThread {
            try {
                startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            } catch (e: Exception) {}
        }

        @JavascriptInterface
        fun openExternalUrl(url: String) = runOnUiThread {
            try {
                val uri = Uri.parse(url)
                val intent = Intent(Intent.ACTION_VIEW, uri)
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                intent.addCategory(Intent.CATEGORY_BROWSABLE)
                startActivity(intent)
            } catch (e: Exception) {
                Toast.makeText(this@MainActivity, "未找到可用的浏览器", Toast.LENGTH_SHORT).show()
            }
        }

        @JavascriptInterface
        fun saveSheetImage(payloadJson: String): String {
            return try {
                val baseDir = File("/storage/emulated/0/SkyMusic-OneStar/")
                if (!baseDir.exists()) baseDir.mkdirs()
                SheetImageExporter.export(baseDir, payloadJson) { text, percent ->
                    runOnUiThread {
                        val safeText = JSONObject.quote(text)
                        webViewInstance?.evaluateJavascript(
                            "if (window.onSheetImageProgress) window.onSheetImageProgress($safeText, $percent);",
                            null
                        )
                    }
                }.toString()
            } catch (e: Throwable) {
                JSONObject().put("ok", false).put("error", e.message ?: "未知错误").toString()
            }
        }

        @JavascriptInterface
        fun getAppVersion(): String {
            return try {
                packageManager.getPackageInfo(packageName, 0).versionName ?: "0.0.0"
            } catch (e: Exception) {
                "0.0.0"
            }
        }

        @JavascriptInterface
        fun playPreview(payloadJson: String): Boolean = PreviewBridge.play(payloadJson)
        @JavascriptInterface
        fun pausePreview() = PreviewBridge.pause()
        @JavascriptInterface
        fun resumePreview() = PreviewBridge.resume()
        @JavascriptInterface
        fun stopPreview() = PreviewBridge.stop()
        @JavascriptInterface
        fun seekPreview(ms: Long) = PreviewBridge.seek(ms)
        @JavascriptInterface
        fun isPreviewPlaying(): Boolean = PreviewBridge.isPlaying()
        @JavascriptInterface
        fun isPreviewPaused(): Boolean = PreviewBridge.isPaused()
        @JavascriptInterface
        fun isPreviewActive(): Boolean = PreviewBridge.isActive()
    }

    private fun handleSendApp(payloadStr: String) {
        try {
            val payload = JSONObject(payloadStr)
            val notesArray = payload.optJSONArray("notes")
            val notesList = ArrayList<Pair<Long, Int>>()
            if (notesArray != null) {
                for (i in 0 until notesArray.length()) {
                    val obj = notesArray.getJSONObject(i)
                    notesList.add(Pair(obj.optLong("time", 0L), obj.optString("key", "").replace("1Key", "").toIntOrNull() ?: 0))
                }
            }
            val intent = Intent(this, FloatingWindowService::class.java).apply {
                putExtra("is_new_data", true)
                putExtra("song_data", notesList)
                putExtra("song_name", payload.optString("name", "未命名"))
                putExtra("song_author", payload.optString("author", "未知作者"))
                putExtra("song_model", payload.optString("model", ""))
                putExtra("song_bpm", payload.optString("bpm", "0"))
            }
            startFloatingServiceSafe(intent)
            Toast.makeText(this, "❖ 已发送至悬浮窗", Toast.LENGTH_SHORT).show()
        } catch (e: Exception) {
            Toast.makeText(this, "✕ 发送失败: ${e.message}", Toast.LENGTH_SHORT).show()
        }
    }

    private fun handleSaveLocal(payloadStr: String) {
        try {
            val payload = JSONObject(payloadStr)
            val name = payload.optString("name", "未命名")
            val author = payload.optString("author", "未知作者")
            val fullJson = payload.optString("fullJson", payloadStr)
            val folder = File("/storage/emulated/0/SkyMusic-OneStar/LocalSheets/")
            if (!folder.exists()) folder.mkdirs()

            val baseName = if (name.contains(" || ")) name.substringBefore(" || ").trim() else name
            val modelName = if (name.contains(" || ")) name.substringAfter(" || ").trim() else payload.optString("model", "")

            val fileName = if (modelName.isNotBlank()) "$baseName-$author ||$modelName.txt" else "$baseName-$author.txt"
            File(folder, fileName.replace(Regex("[\\\\/:*?\"<>|]"), "_")).writeText(fullJson, Charsets.UTF_8)
            Toast.makeText(this, "◈ 已保存", Toast.LENGTH_LONG).show()
        } catch (e: Exception) {
            Toast.makeText(this, "✕ 保存失败: ${e.message}", Toast.LENGTH_SHORT).show()
        }
    }
}