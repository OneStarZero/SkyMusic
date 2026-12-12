package com.skymusic

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.View
import android.view.WindowManager
import android.webkit.*
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.skymusic.preview.PreviewBridge
import org.json.JSONObject
import java.io.File
import java.io.PrintWriter
import java.io.StringWriter
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : AppCompatActivity() {
    private var webViewInstance: WebView? = null
    private var density = 1f
    private val mainHandler = Handler(Looper.getMainLooper())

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

    private val storagePermissionLauncher = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {}

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // ★ 开启沉浸式全屏，防止顶部被状态栏遮挡
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = Color.TRANSPARENT
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.hide(WindowInsetsCompat.Type.statusBars())
        controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE

        Thread.setDefaultUncaughtExceptionHandler { _, throwable ->
            try {
                val sw = StringWriter()
                throwable.printStackTrace(PrintWriter(sw))
                val time = SimpleDateFormat("HH:mm:ss.SSS", Locale.US).format(Date())
                val folder = File("/storage/emulated/0/SkyMusic-OneStar")
                if (!folder.exists()) folder.mkdirs()
                File(folder, "debug.log").appendText("\n[$time] [NATIVE-CRASH]\n${sw.toString()}\n", Charsets.UTF_8)
            } catch (_: Exception) {}
            android.os.Process.killProcess(android.os.Process.myPid())
            System.exit(10)
        }

        density = resources.displayMetrics.density
        requestLegacyStorageIfNeeded()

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

            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    pushBridgeStateToWeb()
                }
            }

            addJavascriptInterface(WebAppInterface(), "AndroidBridge")
            loadUrl("file:///android_asset/index.html")
        }

        setContentView(webViewInstance)
        
        // 避免被导航栏或状态栏遮挡，设置底部内边距等（如果适用）
        ViewCompat.setOnApplyWindowInsetsListener(webViewInstance!!) { v, insets ->
            val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.setPadding(0, systemBars.top, 0, systemBars.bottom)
            insets
        }

        mainHandler.postDelayed({ pushBridgeStateToWeb() }, 100)

        PreviewBridge.setOnStateChange { state, progressMs, totalMs ->
            runOnUiThread {
                webViewInstance?.evaluateJavascript(
                    "if (window.onPreviewState) window.onPreviewState('$state', $progressMs, $totalMs);",
                    null
                )
            }
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        density = resources.displayMetrics.density
        pushBridgeStateToWeb()
    }

    override fun onResume() {
        super.onResume()
        ToolbarOverlayService.start(this)
        pushBridgeStateToWeb()
        // 延迟多次推送，确保网页 DOM 完全渲染后能收到正确的环境状态
        mainHandler.postDelayed({ pushBridgeStateToWeb() }, 300)
        mainHandler.postDelayed({ pushBridgeStateToWeb() }, 1000)
    }

    // ★ 移除了 onPause() 里的 ToolbarOverlayService.stop(this)，避免误杀
    // 改为在真正销毁时清理

    override fun onDestroy() {
        PreviewBridge.stop()
        PreviewBridge.setOnStateChange(null)
        ToolbarOverlayService.stop(this)
        webViewInstance?.apply {
            stopLoading()
            removeJavascriptInterface("AndroidBridge")
            destroy()
        }
        webViewInstance = null
        super.onDestroy()
    }

    private fun requestLegacyStorageIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            if (!Environment.isExternalStorageManager()) {
                try { startActivity(Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:$packageName"))) } catch (e: Exception) {}
            }
        } else if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            val perms = mutableListOf(Manifest.permission.READ_EXTERNAL_STORAGE)
            if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.P) perms.add(Manifest.permission.WRITE_EXTERNAL_STORAGE)
            val missing = perms.filter { ContextCompat.checkSelfPermission(this, it) != PackageManager.PERMISSION_GRANTED }
            if (missing.isNotEmpty()) storagePermissionLauncher.launch(missing.toTypedArray())
        }
    }

    fun hasOverlayPermission(): Boolean {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this)
    }

    fun openOverlayPermissionSettings() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try { startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName"))) } catch (e: Exception) {}
        }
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
            webViewInstance?.evaluateJavascript(
                "if (window.onNativeStateSync) window.onNativeStateSync(${JSONObject.quote(stateJson.toString())});",
                null
            )
        }
    }

    inner class WebAppInterface {
        @JavascriptInterface
        fun getAppVersion(): String {
            return try {
                val pInfo = packageManager.getPackageInfo(packageName, 0)
                pInfo.versionName ?: "0.2.2"
            } catch (_: Exception) { "0.2.2" }
        }

        @JavascriptInterface
        fun startPlay(jsonString: String) = runOnUiThread { handleSendApp(jsonString) }

        @JavascriptInterface
        fun saveLocal(jsonString: String) = runOnUiThread { handleSaveLocal(jsonString) }

        @JavascriptInterface
        fun openMidiPicker() = runOnUiThread { try { midiPickerLauncher.launch(Intent(this@MainActivity, MidiPickerActivity::class.java)) } catch (e: Exception) {} }

        @JavascriptInterface
        fun startFloatingWindow() = runOnUiThread {
            if (!hasOverlayPermission()) {
                Toast.makeText(this@MainActivity, "请先开启悬浮窗权限", Toast.LENGTH_SHORT).show()
                openOverlayPermissionSettings()
            } else {
                try {
                    val intent = Intent(this@MainActivity, FloatingWindowService::class.java)
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(intent) else startService(intent)
                    Toast.makeText(this@MainActivity, "√ 悬浮球已启动", Toast.LENGTH_SHORT).show()
                    pushBridgeStateToWeb()
                } catch (e: Exception) {
                    Toast.makeText(this@MainActivity, "启动失败: ${e.message}", Toast.LENGTH_SHORT).show()
                }
            }
        }

        @JavascriptInterface
        fun openOverlaySettings() = runOnUiThread { openOverlayPermissionSettings() }

        @JavascriptInterface
        fun openAccessibilitySettings() = runOnUiThread {
            try { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) {}
        }

        @JavascriptInterface
        fun saveSheetImage(payloadJson: String): String {
            return try {
                val baseDir = File(Environment.getExternalStorageDirectory(), "SkyMusic-OneStar")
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

        @JavascriptInterface
        fun appendDebugLog(msg: String) {
            try {
                val folder = File("/storage/emulated/0/SkyMusic-OneStar")
                if (!folder.exists()) folder.mkdirs()
                val file = File(folder, "debug.log")
                if (file.exists() && file.length() > 5 * 1024 * 1024) file.delete()
                synchronized(this) { file.appendText("$msg\n", Charsets.UTF_8) }
            } catch (_: Exception) {}
        }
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
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(intent) else startService(intent)
            Toast.makeText(this, "√ 已发送至悬浮窗", Toast.LENGTH_SHORT).show()
        } catch (e: Exception) {
            Toast.makeText(this, "× 发送失败: ${e.message}", Toast.LENGTH_SHORT).show()
        }
    }

    private fun handleSaveLocal(payloadStr: String) {
        try {
            val payload = JSONObject(payloadStr)
            val name = payload.optString("name", "未命名")
            val author = payload.optString("author", "未知作者")
            val fullJson = payload.optString("fullJson", payloadStr)
            val folder = File(Environment.getExternalStorageDirectory(), "SkyMusic-OneStar/LocalSheets")
            if (!folder.exists()) folder.mkdirs()

            val baseName = if (name.contains(" || ")) name.substringBefore(" || ").trim() else name
            val modelName = if (name.contains(" || ")) name.substringAfter(" || ").trim() else payload.optString("model", "")

            val fileName = if (modelName.isNotBlank()) "$baseName-$author ||$modelName.txt" else "$baseName-$author.txt"
            val safeFileName = fileName.replace(Regex("[\\\\/:*?\"<>|]"), "_")

            File(folder, safeFileName).writeText(fullJson, Charsets.UTF_8)
            Toast.makeText(this, "√ 已保存", Toast.LENGTH_LONG).show()
        } catch (e: Exception) {
            Toast.makeText(this, "× 保存失败: ${e.message}", Toast.LENGTH_SHORT).show()
        }
    }
}