package com.skymusic

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.view.animation.OvershootInterpolator
import android.webkit.*
import android.widget.*
import com.skymusic.preview.PreviewBridge
import org.json.JSONObject
import java.io.File
import java.io.PrintWriter
import java.io.StringWriter
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : Activity() {
    private var webViewInstance: WebView? = null
    private var density = 1f
    private val mainHandler = Handler(Looper.getMainLooper())

    private var btnOverlay: TextView? = null
    private var btnAccessibility: TextView? = null
    private var btnRefreshBg: TextView? = null
    private var btnFloatBall: TextView? = null
    private var topBarScroll: HorizontalScrollView? = null

    // 原生 Activity 的权限请求，不再使用 ActivityResultContracts
    private val REQUEST_CODE_PICK_MIDI = 1001
    private val REQUEST_CODE_STORAGE = 1002

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // 原生沉浸式
        window.setFlags(
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }
        window.statusBarColor = Color.TRANSPARENT
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.insetsController?.hide(WindowInsets.Type.statusBars())
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = (View.SYSTEM_UI_FLAG_FULLSCREEN
                    or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN)
        }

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

        val prefs = getSharedPreferences("SkyMusicPrefs", MODE_PRIVATE)
        val bgTop = prefs.getString("theme_bg_top", "#0B1120") ?: "#0B1120"
        val accent = prefs.getString("theme_accent", "#7DD3FC") ?: "#7DD3FC"

        val rootLayout = FrameLayout(this).apply {
            setBackgroundColor(safeColor(bgTop, "#0B1120"))
        }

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

        rootLayout.addView(webViewInstance, FrameLayout.LayoutParams(-1, -1))

        // ==================== 原生悬浮工具栏 (极简版) ====================
        val barScroll = HorizontalScrollView(this).apply {
            isHorizontalScrollBarEnabled = false
            overScrollMode = View.OVER_SCROLL_NEVER
            clipToPadding = false
        }
        topBarScroll = barScroll

        val barContainer = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(5), dp(4), dp(5), dp(4))
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                setColor(Color.parseColor("#CC0B1120"))
                cornerRadius = dp(16).toFloat()
                setStroke(dp(1), Color.parseColor("#33FFFFFF"))
            }
        }

        fun createActionBtn(label: String, strokeHex: String = "#33FFFFFF", onClick: () -> Unit): TextView {
            return TextView(this).apply {
                text = label
                textSize = 11f
                setTextColor(Color.parseColor("#F8FAFC"))
                gravity = Gravity.CENTER
                setSingleLine(true)
                ellipsize = TextUtils.TruncateAt.MARQUEE
                marqueeRepeatLimit = -1
                isSelected = true
                setPadding(dp(8), dp(4), dp(8), dp(4))
                background = GradientDrawable().apply {
                    shape = GradientDrawable.RECTANGLE
                    setColor(Color.parseColor("#551E293B"))
                    cornerRadius = dp(12).toFloat()
                    setStroke(dp(1), safeColor(strokeHex, "#33FFFFFF"))
                }
                setOnClickListener { view ->
                    view.animate()
                        .scaleX(0.92f).scaleY(0.92f).setDuration(80)
                        .withEndAction {
                            view.animate().scaleX(1f).scaleY(1f)
                                .setInterpolator(OvershootInterpolator(1.6f)).setDuration(140).start()
                        }.start()
                    onClick()
                }
            }
        }

        btnOverlay = createActionBtn("悬浮窗") { openOverlayPermissionSettings() }
        btnAccessibility = createActionBtn("无障碍") {
            startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }
        btnRefreshBg = createActionBtn("刷新背景") {
            webViewInstance?.evaluateJavascript("if (window.refreshRandomBackground) window.refreshRandomBackground();", null)
            Toast.makeText(this, "刷新中", Toast.LENGTH_SHORT).show()
        }
        btnFloatBall = createActionBtn("悬浮球", accent) {
            if (!hasOverlayPermission()) {
                Toast.makeText(this, "先开权限", Toast.LENGTH_SHORT).show()
                openOverlayPermissionSettings()
            } else {
                startFloatingServiceSafe()
                Toast.makeText(this, "已启动", Toast.LENGTH_SHORT).show()
                pushBridgeStateToWeb()
            }
        }

        val gap = dp(4)
        barContainer.addView(btnOverlay)
        barContainer.addView(Space(this).apply { layoutParams = LinearLayout.LayoutParams(gap, 1) })
        barContainer.addView(btnAccessibility)
        barContainer.addView(Space(this).apply { layoutParams = LinearLayout.LayoutParams(gap, 1) })
        barContainer.addView(btnRefreshBg)
        barContainer.addView(Space(this).apply { layoutParams = LinearLayout.LayoutParams(gap, 1) })
        barContainer.addView(btnFloatBall)

        barScroll.addView(barContainer)

        rootLayout.addView(barScroll, FrameLayout.LayoutParams(-2, -2).apply {
            gravity = Gravity.TOP or Gravity.START
            topMargin = dp(16)
            leftMargin = dp(12)
        })

        setContentView(rootLayout)
        refreshPermissionIndicators()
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
        refreshPermissionIndicators()
        pushBridgeStateToWeb()
    }

    override fun onDestroy() {
        PreviewBridge.stop()
        PreviewBridge.setOnStateChange(null)
        webViewInstance?.apply {
            stopLoading()
            removeJavascriptInterface("AndroidBridge")
            destroy()
        }
        webViewInstance = null
        super.onDestroy()
    }

    // ★ 原生 Activity 的权限申请
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQUEST_CODE_PICK_MIDI && resultCode == RESULT_OK && data != null) {
            val midiPath = data.getStringExtra("midiPath")
            val fileName = data.getStringExtra("fileName")
            if (midiPath != null && fileName != null) {
                val safeName = JSONObject.quote(fileName)
                val safePath = JSONObject.quote(midiPath)
                webViewInstance?.evaluateJavascript("if (window.onMidiPathReceived) window.onMidiPathReceived($safePath,$safeName);", null)
            }
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQUEST_CODE_STORAGE && grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            // 获得存储权限
        }
    }

    private fun requestLegacyStorageIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            if (!Environment.isExternalStorageManager()) {
                try { startActivity(Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:$packageName"))) } catch (e: Exception) {}
            }
        } else if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            val missing = mutableListOf<String>()
            if (checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                missing.add(Manifest.permission.READ_EXTERNAL_STORAGE)
            }
            if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.P && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                missing.add(Manifest.permission.WRITE_EXTERNAL_STORAGE)
            }
            if (missing.isNotEmpty()) {
                requestPermissions(missing.toTypedArray(), REQUEST_CODE_STORAGE)
            }
        }
    }

    private fun hasOverlayPermission(): Boolean {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this)
    }

    private fun openOverlayPermissionSettings() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try { startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName"))) } catch (e: Exception) {}
        }
    }

    private fun startFloatingServiceSafe(extraIntent: Intent? = null) {
        val intent = extraIntent ?: Intent(this, FloatingWindowService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(intent)
        } else {
            startService(intent)
        }
    }

    private fun refreshPermissionIndicators() {
        val hasOverlay = hasOverlayPermission()
        val hasA11y = SkyAccessibilityService.instance != null

        btnOverlay?.text = if (hasOverlay) "悬浮窗√" else "悬浮窗"
        btnOverlay?.setTextColor(if (hasOverlay) Color.parseColor("#86EFAC") else Color.parseColor("#F8FAFC"))

        btnAccessibility?.text = if (hasA11y) "无障碍√" else "无障碍"
        btnAccessibility?.setTextColor(if (hasA11y) Color.parseColor("#86EFAC") else Color.parseColor("#F8FAFC"))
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

    private fun dp(value: Int): Int = (value * density).toInt()

    private fun safeColor(hex: String, fallback: String): Int {
        return try { Color.parseColor(hex) } catch (_: Exception) { Color.parseColor(fallback) }
    }

    inner class WebAppInterface {
        @JavascriptInterface
        fun getAppVersion(): String {
            return try {
                packageManager.getPackageInfo(packageName, 0).versionName ?: "0.2.2"
            } catch (_: Exception) { "0.2.2" }
        }

        @JavascriptInterface
        fun startPlay(jsonString: String) = runOnUiThread { handleSendApp(jsonString) }

        @JavascriptInterface
        fun saveLocal(jsonString: String) = runOnUiThread { handleSaveLocal(jsonString) }

        @JavascriptInterface
        fun openMidiPicker() = runOnUiThread { 
            try { startActivityForResult(Intent(this@MainActivity, MidiPickerActivity::class.java), REQUEST_CODE_PICK_MIDI) } catch (e: Exception) {} 
        }

        @JavascriptInterface
        fun setTopBarVisible(visible: Boolean) = runOnUiThread {
            topBarScroll?.visibility = if (visible) View.VISIBLE else View.GONE
        }

        @JavascriptInterface
        fun startFloatingWindow() = runOnUiThread {
            if (!hasOverlayPermission()) {
                Toast.makeText(this@MainActivity, "先开权限", Toast.LENGTH_SHORT).show()
                openOverlayPermissionSettings()
            } else {
                try {
                    startFloatingServiceSafe()
                    Toast.makeText(this@MainActivity, "已启动", Toast.LENGTH_SHORT).show()
                    pushBridgeStateToWeb()
                } catch (e: Exception) {
                    Toast.makeText(this@MainActivity, "失败: ${e.message}", Toast.LENGTH_SHORT).show()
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
            startFloatingServiceSafe(intent)
            Toast.makeText(this, "已发送", Toast.LENGTH_SHORT).show()
        } catch (e: Exception) {
            Toast.makeText(this, "失败: ${e.message}", Toast.LENGTH_SHORT).show()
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
            Toast.makeText(this, "已保存", Toast.LENGTH_LONG).show()
        } catch (e: Exception) {
            Toast.makeText(this, "保存失败: ${e.message}", Toast.LENGTH_SHORT).show()
        }
    }
}