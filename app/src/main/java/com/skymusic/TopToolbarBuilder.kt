package com.skymusic

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView

object TopToolbarBuilder {
    
    private var toolbarView: LinearLayout? = null

    fun buildAndAttach(
        context: Context,
        rootLayout: FrameLayout,
        onRefreshBg: () -> Unit,
        onStartFloat: () -> Unit
    ) {
        if (toolbarView != null) return

        val density = context.resources.displayMetrics.density
        fun dp(v: Float) = (v * density).toInt()

        val toolbar = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(1f), dp(1f), dp(1f), dp(1f))
        }

        fun createBtn(
            text: String,
            textColorHex: String,
            bgColorHex: String = "#1AFFFFFF",
            strokeHex: String = "#26FFFFFF",
            onClick: () -> Unit
        ): TextView {
            return TextView(context).apply {
                this.text = text
                // 极致缩小字号
                textSize = 8.5f
                setTextColor(Color.parseColor(textColorHex))
                gravity = Gravity.CENTER
                // 极致缩小内边距
                setPadding(dp(5f), dp(2f), dp(5f), dp(2f))
                background = GradientDrawable().apply {
                    shape = GradientDrawable.RECTANGLE
                    // 变扁变小
                    cornerRadius = dp(10f).toFloat()
                    setColor(Color.parseColor(bgColorHex))
                    setStroke(dp(0.5f).coerceAtLeast(1), Color.parseColor(strokeHex))
                }
                
                setOnClickListener { 
                    animate().scaleX(0.85f).scaleY(0.85f).setDuration(50).withEndAction {
                        animate().scaleX(1f).scaleY(1f).setDuration(100).start()
                        onClick()
                    }.start()
                }
            }
        }

        val btnOverlay = createBtn("悬浮窗权限", "#E2E8F0") {
            try {
                val intent = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${context.packageName}"))
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
            } catch (e: Exception) {}
        }
        
        val btnA11y = createBtn("无障碍权限", "#E2E8F0") {
            try {
                val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
            } catch (e: Exception) {}
        }

        val btnRefreshBg = createBtn("刷新背景", "#E2E8F0") {
            onRefreshBg()
        }

        val btnStartFloat = createBtn("开启悬浮窗(球)", "#7DD3FC", "#2238BDF8", "#33FFFFFF") {
            onStartFloat()
        }

        // 按钮之间的间隙缩小
        val gap = View(context).apply { layoutParams = LinearLayout.LayoutParams(dp(3f), 1) }

        toolbar.addView(btnOverlay)
        toolbar.addView(gap)
        toolbar.addView(btnA11y)
        toolbar.addView(View(context).apply { layoutParams = LinearLayout.LayoutParams(dp(3f), 1) })
        toolbar.addView(btnRefreshBg)
        toolbar.addView(View(context).apply { layoutParams = LinearLayout.LayoutParams(dp(3f), 1) })
        toolbar.addView(btnStartFloat)

        val params = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT,
            FrameLayout.LayoutParams.WRAP_CONTENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            // 上边距和左边距也要缩小
            topMargin = dp(12f)
            leftMargin = dp(12f)
        }

        toolbarView = toolbar
        rootLayout.addView(toolbar, params)
    }

    fun setVisibility(visible: Boolean) {
        toolbarView?.visibility = if (visible) View.VISIBLE else View.GONE
    }
}