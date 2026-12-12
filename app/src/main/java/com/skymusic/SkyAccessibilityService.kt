package com.skymusic

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.graphics.Path
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import androidx.annotation.RequiresApi

class SkyAccessibilityService : AccessibilityService() {

    companion object {
        var instance: SkyAccessibilityService? = null
            private set
    }

    private val handler = Handler(Looper.getMainLooper())

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
        Log.d("SkyA11y", "无障碍服务已连接")
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {}
    override fun onInterrupt() {}

    override fun onDestroy() {
        super.onDestroy()
        instance = null
        Log.d("SkyA11y", "无障碍服务已断开")
    }

    /**
     * 精准注入，按下时长缩短为 15ms
     */
    @RequiresApi(Build.VERSION_CODES.N)
    fun clickPoints(points: List<Pair<Float, Float>>) {
        if (points.isEmpty()) return

        try {
            val builder = GestureDescription.Builder()
            // ★ 时长缩短为 15ms，解决快速连音被吞问题
            val baseDuration = 15L 

            for ((x, y) in points) {
                val path = Path()
                // ±1 像素防检测
                val offsetX = x + (Math.random() * 2 - 1).toFloat()
                val offsetY = y + (Math.random() * 2 - 1).toFloat()
                path.moveTo(offsetX, offsetY)
                
                val stroke = GestureDescription.StrokeDescription(path, 0, baseDuration)
                builder.addStroke(stroke)
            }

            val gesture = builder.build()
            dispatchGesture(gesture, null, handler)
            
        } catch (e: Exception) {
            Log.e("SkyA11y", "注入演奏失败: ${e.message}")
        }
    }
}