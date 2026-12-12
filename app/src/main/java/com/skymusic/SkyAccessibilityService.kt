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
     * ★ 重构后的精准演奏注入
     * 严格按照谱面分发，不和弦使用单一 Stroke（防止被判定为滑动）
     * 而是将同一时间点上的多个按键拆分为多个独立的 Stroke，同时下发。
     */
    @RequiresApi(Build.VERSION_CODES.N)
    fun clickPoints(points: List<Pair<Float, Float>>) {
        if (points.isEmpty()) return

        try {
            val builder = GestureDescription.Builder()
            
            // 光遇单次按下的时长设定为 30~40ms，既短促又不会被吞
            val baseDuration = 35L

            for ((x, y) in points) {
                val path = Path()
                // 加入极微小的随机偏移（±1 像素），规避游戏的反脚本检测
                val offsetX = x + (Math.random() * 2 - 1).toFloat()
                val offsetY = y + (Math.random() * 2 - 1).toFloat()
                
                path.moveTo(offsetX, offsetY)
                
                // 独立 Stroke，每个按键都走独立通道，保证多押（和弦）完全不吞音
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