package com.skymusic

import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

class ToolbarOverlayService : Service() {

    private lateinit var windowManager: WindowManager
    private lateinit var rootView: LinearLayout
    private lateinit var params: WindowManager.LayoutParams
    private var density = 1f

    private var btnOverlay: TextView? = null
    private var btnA11y: TextView? = null
    private var btnRefresh: TextView? = null
    private var btnFloat: TextView? = null

    companion object {
        private var instance: ToolbarOverlayService? = null

        fun start(context: Context) {
            if (instance != null) return
            val intent = Intent(context, ToolbarOverlayService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stop(context: Context) {
            val intent = Intent(context, ToolbarOverlayService::class.java)
            context.stopService(intent)
            instance = null
        }
    }

    override fun onCreate() {
        super.onCreate()
        instance = this
        density = resources.displayMetrics.density
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        setupView()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForeground(10087, android.app.Notification.Builder(this, FloatingWindowConstants.CHANNEL_ID)
                .setContentTitle("SkyMusic")
                .setContentText("工具栏运行中")
                .setSmallIcon(android.R.drawable.ic_menu_compass)
                .build())
        }
        refreshState()
        return START_STICKY
    }

    private fun dp(v: Float): Int = (v * density).toInt()

    private fun setupView() {
        rootView = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }

        val btnSize = dp(40f) // 和设置按钮一样大

        fun createBtn(text: String, bgColor: Int, textColor: Int, onClick: () -> Unit): TextView {
            return TextView(this).apply {
                this.text = text
                setTextColor(textColor)
                textSize = 12f
                gravity = Gravity.CENTER
                background = FloatingWindowUiBuilder(this@ToolbarOverlayService, ::dp, { h, f -> try { Color.parseColor(h) } catch (e: Exception) { Color.parseColor(f) } }, {}, { _, _ -> "" }, {}, {}).shapeDrawable(bgColor, cornerRadiusDp = 20f)
                setPadding(dp(8f), 0, dp(8f), 0)
                layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, btnSize).apply {
                    marginEnd = dp(6f)
                }
                setOnClickListener { onClick() }
            }
        }

        // 悬浮窗权限按钮
        btnOverlay = createBtn("Χ 悬浮窗", Color.parseColor("#33F87171"), Color.parseColor("#F87171")) {
            startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, android.net.Uri.parse("package:$packageName")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }
        rootView.addView(btnOverlay)

        // 无障碍权限按钮
        btnA11y = createBtn("Χ 无障碍", Color.parseColor("#33F87171"), Color.parseColor("#F87171")) {
            startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }
        rootView.addView(btnA11y)

        // 刷新按钮
        btnRefresh = createBtn("↻", Color.parseColor("#33FDE047"), Color.parseColor("#FDE047")) {
            Toast.makeText(this, "刷新背景", Toast.LENGTH_SHORT).show()
            // 这里可以发个广播通知网页刷新
        }
        rootView.addView(btnRefresh)

        // 开启悬浮窗按钮
        btnFloat = createBtn("开悬浮", Color.parseColor("#337DD3FC"), Color.parseColor("#7DD3FC")) {
            val main = applicationContext as? MainActivity
            if (main != null && main.hasOverlayPermission()) {
                val intent = Intent(this, FloatingWindowService::class.java)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(intent) else startService(intent)
                Toast.makeText(this, "√ 悬浮球已启动", Toast.LENGTH_SHORT).show()
            } else {
                Toast.makeText(this, "请先开启悬浮窗权限", Toast.LENGTH_SHORT).show()
                startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, android.net.Uri.parse("package:$packageName")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            }
        }
        rootView.addView(btnFloat)

        // 根据屏幕宽度，放在右上角偏左一点，避开系统设置按钮
        val screenW = resources.displayMetrics.widthPixels
        params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            dp(40f),
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else WindowManager.LayoutParams.TYPE_PHONE,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.END
            x = dp(60f) // 距离右侧 60dp，刚好在设置齿轮左边
            y = dp(16f) // 顶部对齐
        }

        try {
            windowManager.addView(rootView, params)
        } catch (e: Exception) {}
    }

    fun refreshState() {
        val hasOverlay = Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this)
        val hasA11y = SkyAccessibilityService.instance != null

        btnOverlay?.apply {
            text = if (hasOverlay) "√ 悬浮窗" else "Χ 悬浮窗"
            setTextColor(Color.parseColor(if (hasOverlay) "#86EFAC" else "#F87171"))
            background = FloatingWindowUiBuilder(this@ToolbarOverlayService, ::dp, { h, f -> try { Color.parseColor(h) } catch (e: Exception) { Color.parseColor(f) } }, {}, { _, _ -> "" }, {}, {}).shapeDrawable(Color.parseColor(if (hasOverlay) "#3386EFAC" else "#33F87171"), cornerRadiusDp = 20f)
        }

        btnA11y?.apply {
            text = if (hasA11y) "√ 无障碍" else "Χ 无障碍"
            setTextColor(Color.parseColor(if (hasA11y) "#86EFAC" else "#F87171"))
            background = FloatingWindowUiBuilder(this@ToolbarOverlayService, ::dp, { h, f -> try { Color.parseColor(h) } catch (e: Exception) { Color.parseColor(f) } }, {}, { _, _ -> "" }, {}, {}).shapeDrawable(Color.parseColor(if (hasA11y) "#3386EFAC" else "#33F87171"), cornerRadiusDp = 20f)
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        instance = null
        try {
            if (::rootView.isInitialized) windowManager.removeView(rootView)
        } catch (e: Exception) {}
    }

    override fun onBind(intent: Intent?): IBinder? = null
}