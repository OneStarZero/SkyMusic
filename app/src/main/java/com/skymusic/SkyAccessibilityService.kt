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
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {}
    override fun onInterrupt() {}

    override fun onDestroy() {
        super.onDestroy()
        instance = null
    }

    /**
     * 接收同一时刻的所有坐标，打包进一个 GestureDescription 进行并发注入。
     * 无论传入多少个点，都算作 1 次手势分发，绝对不会吞音。
     */
    @RequiresApi(Build.VERSION_CODES.N)
    fun injectPoints(points: List<Pair<Float, Float>>) {
        if (points.isEmpty()) return
        try {
            val builder = GestureDescription.Builder()
            val duration = 15L // 极速下压时长

            for ((x, y) in points) {
                val path = Path()
                // ±1 像素随机偏移，防检测
                val offsetX = x + (Math.random() * 2 - 1).toFloat()
                val offsetY = y + (Math.random() * 2 - 1).toFloat()
                path.moveTo(offsetX, offsetY)
                
                builder.addStroke(GestureDescription.StrokeDescription(path, 0, duration))
            }

            dispatchGesture(builder.build(), null, handler)
        } catch (e: Exception) {
            Log.e("SkyA11y", "注入失败: ${e.message}")
        }
    }
}