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
    private var btnOverlay: TextView? = null
    private var btnA11y: TextView? = null

    fun buildAndAttach(context: Context, rootLayout: FrameLayout) {
        if (toolbarView != null) return

        val density = context.resources.displayMetrics.density
        fun dp(v: Float) = (v * density).toInt()

        val toolbar = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(2f), dp(2f), dp(2f), dp(2f))
        }

        fun createBtn(onClick: () -> Unit): TextView {
            return TextView(context).apply {
                textSize = 10f 
                setTextColor(Color.parseColor("#E2E8F0"))
                gravity = Gravity.CENTER
                setPadding(dp(8f), dp(4f), dp(8f), dp(4f))
                background = GradientDrawable().apply {
                    shape = GradientDrawable.RECTANGLE
                    cornerRadius = dp(12f).toFloat()
                    setColor(Color.parseColor("#1AFFFFFF"))
                    setStroke(dp(0.6f).coerceAtLeast(1), Color.parseColor("#26FFFFFF"))
                }
                
                setOnClickListener { 
                    animate().scaleX(0.85f).scaleY(0.85f).setDuration(50).withEndAction {
                        animate().scaleX(1f).scaleY(1f).setDuration(100).start()
                        onClick()
                    }.start()
                }
            }
        }

        btnOverlay = createBtn {
            try {
                val intent = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${context.packageName}"))
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
            } catch (e: Exception) {}
        }
        
        btnA11y = createBtn {
            try {
                val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
            } catch (e: Exception) {}
        }

        val gap = View(context).apply { layoutParams = LinearLayout.LayoutParams(dp(4f), 1) }

        toolbar.addView(btnOverlay)
        toolbar.addView(gap)
        toolbar.addView(btnA11y)

        val params = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT,
            FrameLayout.LayoutParams.WRAP_CONTENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            topMargin = dp(16f)
            leftMargin = dp(16f)
        }

        toolbarView = toolbar
        rootLayout.addView(toolbar, params)
        
        updateStatus(false, false)
    }

    fun updateStatus(hasOverlay: Boolean, hasA11y: Boolean) {
        btnOverlay?.text = if (hasOverlay) "✅ 悬浮窗权限" else "❌ 悬浮窗权限"
        btnOverlay?.setTextColor(if (hasOverlay) Color.parseColor("#86EFAC") else Color.parseColor("#F87171"))
        
        btnA11y?.text = if (hasA11y) "✅ 无障碍权限" else "❌ 无障碍权限"
        btnA11y?.setTextColor(if (hasA11y) Color.parseColor("#86EFAC") else Color.parseColor("#F87171"))
    }

    fun setVisibility(visible: Boolean) {
        toolbarView?.visibility = if (visible) View.VISIBLE else View.GONE
    }
}