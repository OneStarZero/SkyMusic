@file:Suppress("DEPRECATION", "UNUSED_PARAMETER", "UNUSED_VARIABLE", "UNUSED_EXPRESSION")
package com.skymusic





import androidx.appcompat.app.AppCompatActivity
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
import android.webkit.*
import android.widget.*
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.skymusic.preview.PreviewBridge
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.io.PrintWriter
import java.io.StringWriter
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : AppCompatActivity() {
    private var webViewInstance: WebView? = null
    private var webViewContainer: FrameLayout? = null
    private var density = 1f
    private var safeTopDp = 0f
    private var safeBottomDp = 0f
    private var safeLeftDp = 0f
    private var safeRightDp = 0f
    private val mainHandler = Handler(Looper.getMainLooper())

    private var btnOverlay: TextView? = null
    private var btnAccessibility: TextView? = null
    private var btnRefreshBg: TextView? = null
    private var btnFloatBall: TextView? = null
    private var topBarScroll: HorizontalScrollView? = null

    private val REQUEST_CODE_PICK_MIDI = 1001
    private val REQUEST_CODE_STORAGE = 1002

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.setFlags(WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS, WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }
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

        val prefs = getSharedPreferences("SkyMusicPrefs", MODE_PRIVATE)
        safeTopDp = prefs.getFloat("safe_top", 0f).coerceIn(0f, 120f)
        safeBottomDp = prefs.getFloat("safe_bottom", 0f).coerceIn(0f, 120f)
        safeLeftDp = prefs.getFloat("safe_left", 0f).coerceIn(0f, 120f)
        safeRightDp = prefs.getFloat("safe_right", 0f).coerceIn(0f, 120f)
        val bgTop = prefs.getString("theme_bg_top", "#0B1120") ?: "#0B1120"
        val accent = prefs.getString("theme_accent", "#7DD3FC") ?: "#7DD3FC"

        val rootLayout = FrameLayout(this).apply {
            setBackgroundColor(safeColor(bgTop, "#0B1120"))
        }

        webViewContainer = FrameLayout(this).apply {
            setBackgroundColor(Color.TRANSPARENT)
            clipToPadding = true
        }
        webViewInstance = WebView(this).apply {
            setBackgroundColor(Color.TRANSPARENT)
            settings.apply {
                javaScriptCanOpenWindowsAutomatically = true
                setSupportMultipleWindows(true)
                javaScriptEnabled = true
                domStorageEnabled = true
                allowFileAccess = true
                allowContentAccess = true
                @Suppress("DEPRECATION")
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN) {
                    allowFileAccessFromFileURLs = true
                }
                cacheMode = WebSettings.LOAD_DEFAULT
            }
            webChromeClient = object : WebChromeClient() {
                override fun onCreateWindow(view: WebView?, isDialog: Boolean, isUserGesture: Boolean, resultMsg: android.os.Message?): Boolean {
                    // 尝试让 window.open 的 URL 由 shouldOverrideUrlLoading 接管
                    val newWebView = WebView(this@MainActivity)
                    newWebView.webViewClient = object : WebViewClient() {
                        override fun shouldOverrideUrlLoading(v: WebView?, request: WebResourceRequest?): Boolean {
                            val u = request?.url?.toString() ?: return false
                            try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u))) } catch (_: Exception) {}
                            return true
                        }
                    }
                    val transport = resultMsg?.obj as? WebView.WebViewTransport
                    transport?.webView = newWebView
                    resultMsg?.sendToTarget()
                    return true
                }
            }
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                    val urlStr = request?.url?.toString() ?: ""
                    if (urlStr.startsWith("http://") || urlStr.startsWith("https://")) { try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(urlStr))) } catch (_: Exception) {}; return true }
                    val u = request?.url?.toString() ?: return false
                    if (u.startsWith("http://") || u.startsWith("https://")) {
                        try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u))) } catch (_: Exception) {}
                        return true
                    }
                    return false
                }
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    pushBridgeStateToWeb()
                }
            }
            addJavascriptInterface(WebAppInterface(), "AndroidBridge")
            loadUrl("file:///android_asset/index.html")
        }
        webViewContainer!!.addView(webViewInstance, FrameLayout.LayoutParams(-1, -1))
        rootLayout.addView(webViewContainer, FrameLayout.LayoutParams(-1, -1))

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
            // ★ 去掉 OvershootInterpolator，只保留轻微 scale 反馈
            view.animate().scaleX(0.95f).scaleY(0.95f).setDuration(80)
                .withEndAction {
                    view.animate().scaleX(1f).scaleY(1f).setDuration(100).start()
                }.start()
            onClick()
        }
    }
}

        btnOverlay = createActionBtn("悬浮窗") { openOverlayPermissionSettings() }
        btnAccessibility = createActionBtn("无障碍") {
            startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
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
                barContainer.addView(btnFloatBall)

        barScroll.addView(barContainer)
        
        val topBarParams = FrameLayout.LayoutParams(-2, -2).apply {
            gravity = Gravity.TOP or Gravity.START
            leftMargin = dp(12) + (safeLeftDp * density).toInt() + (safeLeftDp * density).toInt() + (safeLeftDp * density).toInt()
        }
        rootLayout.addView(barScroll, topBarParams)

        setContentView(rootLayout)
        applySafeAreaToWebView()

        ViewCompat.setOnApplyWindowInsetsListener(rootLayout) { _, insets ->
            val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            topBarParams.topMargin = systemBars.top + dp(8) + (safeTopDp * density).toInt() + (safeTopDp * density).toInt() + (safeTopDp * density).toInt()
            barScroll.layoutParams = topBarParams
            insets
        }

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

    private fun requestLegacyStorageIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            if (!Environment.isExternalStorageManager()) {
                try { startActivity(Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:$packageName"))) } catch (e: Exception) {}
            }
        } else if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            val perms = mutableListOf(Manifest.permission.READ_EXTERNAL_STORAGE)
            if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.P) perms.add(Manifest.permission.WRITE_EXTERNAL_STORAGE)
            val missing = perms.filter { ContextCompat.checkSelfPermission(this, it) != PackageManager.PERMISSION_GRANTED }
            if (missing.isNotEmpty()) {
                requestPermissions(missing.toTypedArray(), REQUEST_CODE_STORAGE)
            }
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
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
            put("safeTop", safeTopDp.toInt())
            put("safeBottom", safeBottomDp.toInt())
            put("safeLeft", safeLeftDp.toInt())
            put("safeRight", safeRightDp.toInt())
        }
        webViewInstance?.post {
            webViewInstance?.evaluateJavascript(
                "if (window.onNativeStateSync) window.onNativeStateSync(${JSONObject.quote(stateJson.toString())});",
                null
            )
        }
    }

    private fun dp(value: Int): Int = (value * density).toInt()

    private fun applySafeAreaToWebView() {
        webViewContainer?.setPadding(
            (safeLeftDp * density).toInt(),
            (safeTopDp * density).toInt(),
            (safeRightDp * density).toInt(),
            (safeBottomDp * density).toInt()
        )
    }

    private fun applySafeAreaToNativeBar() {
        val bar = topBarScroll ?: return
        val lp = bar.layoutParams as? FrameLayout.LayoutParams ?: return
        val insetsTop = ViewCompat.getRootWindowInsets(bar)?.getInsets(WindowInsetsCompat.Type.systemBars())?.top ?: 0
        lp.leftMargin = dp(12) + (safeLeftDp * density).toInt()
        lp.rightMargin = (safeRightDp * density).toInt()
        lp.topMargin = insetsTop + dp(8) + (safeTopDp * density).toInt()
        bar.layoutParams = lp
    }

    private fun safeColor(hex: String, fallback: String): Int {
        return try { Color.parseColor(hex) } catch (_: Exception) { Color.parseColor(fallback) }
    }

    inner class WebAppInterface {
        @JavascriptInterface
        fun setSafeArea(top: Int, bottom: Int, left: Int, right: Int) = runOnUiThread {
            val t = top.coerceIn(0, 120).toFloat()
            val b = bottom.coerceIn(0, 120).toFloat()
            val l = left.coerceIn(0, 120).toFloat()
            val r = right.coerceIn(0, 120).toFloat()
            safeTopDp = t; safeBottomDp = b; safeLeftDp = l; safeRightDp = r
            getSharedPreferences("SkyMusicPrefs", MODE_PRIVATE).edit()
                .putFloat("safe_top", t).putFloat("safe_bottom", b)
                .putFloat("safe_left", l).putFloat("safe_right", r).apply()
            applySafeAreaToWebView()
            applySafeAreaToWebView()
            applySafeAreaToNativeBar()
        }

        @JavascriptInterface
        fun getSafeArea(): String {
            return JSONObject().apply {
                put("top", safeTopDp.toInt())
                put("bottom", safeBottomDp.toInt())
                put("left", safeLeftDp.toInt())
                put("right", safeRightDp.toInt())
            }.toString()
        }

        @JavascriptInterface
        fun checkUpdate(url: String?, callbackId: String?) = runOnUiThread {
            val target = (url ?: "").ifBlank { "https://api.github.com/repos/OneStarZero/SkyMusic/releases/latest" }
            val cb = callbackId ?: ""
            Thread {
                var conn: HttpURLConnection? = null
                try {
                    val u = URL(target)
                    conn = (u.openConnection() as HttpURLConnection).apply {
                        connectTimeout = 8000
                        readTimeout = 8000
                        instanceFollowRedirects = true
                        setRequestProperty("User-Agent", "SkyMusic/${getAppVersion()}")
                        setRequestProperty("Accept", "application/vnd.github+json")
                    }
                    val code = conn.responseCode
                    val stream = if (code in 200..299) conn.inputStream else conn.errorStream
                    val body = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: ""
                    val payload = JSONObject().apply {
                        put("ok", code in 200..299)
                        put("code", code)
                        put("body", body)
                    }.toString()
                    webViewInstance?.post {
                        webViewInstance?.evaluateJavascript(
                            "if (window.onUpdateChecked) window.onUpdateChecked(${JSONObject.quote(cb)}, ${JSONObject.quote(payload)});",
                            null
                        )
                    }
                } catch (e: Exception) {
                    val payload = JSONObject().apply {
                        put("ok", false)
                        put("code", -1)
                        put("error", e.message ?: "network error")
                    }.toString()
                    webViewInstance?.post {
                        webViewInstance?.evaluateJavascript(
                            "if (window.onUpdateChecked) window.onUpdateChecked(${JSONObject.quote(cb)}, ${JSONObject.quote(payload)});",
                            null
                        )
                    }
                } finally {
                    try { conn?.disconnect() } catch (_: Exception) {}
                }
            }.start()
        }

        @JavascriptInterface
        fun getAppVersion(): String {
            return try { packageManager.getPackageInfo(packageName, 0).versionName ?: "0.2.2" } catch (_: Exception) { "0.2.2" }
        }

        @JavascriptInterface
        fun startPlay(jsonString: String) = runOnUiThread { handleSendApp(jsonString) }

        @JavascriptInterface
        fun saveLocal(jsonString: String) = runOnUiThread { handleSaveLocal(jsonString) }

        @JavascriptInterface
        @Suppress("DEPRECATION")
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
                        webViewInstance?.evaluateJavascript("if (window.onSheetImageProgress) window.onSheetImageProgress($safeText, $percent);", null)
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
