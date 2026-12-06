package com.skymusic

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Intent
import android.graphics.Path
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import androidx.annotation.RequiresApi
import java.util.Random
import kotlin.concurrent.thread

class SkyAccessibilityService : AccessibilityService() {

    companion object {
        var instance: SkyAccessibilityService? = null
            private set
    }

    private val handler = Handler(Looper.getMainLooper())
    private val random = Random()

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
     * 供外部调用的精准多点点击
     * @param points 需要点击的坐标列表（光遇同时间点可能存在和弦）
     */
    @RequiresApi(Build.VERSION_CODES.N)
    fun clickPoints(points: List<Pair<Float, Float>>) {
        if (points.isEmpty()) return

        val path = Path()
        // 微小的随机偏移，防止被光遇的防作弊检测判定为脚本
        for ((x, y) in points) {
            val offsetX = x + (Math.random() * 2 - 1).toFloat()
            val offsetY = y + (Math.random() * 2 - 1).toFloat()
            path.moveTo(offsetX, offsetY)
        }

        // ★ 35~45ms 是最佳点击时间，太短会被判定为滑动，太长会吞音
        val duration = 35L + (Math.random() * 10).toLong()

        val stroke = GestureDescription.StrokeDescription(path, 0, duration)
        val gesture = GestureDescription.Builder().addStroke(stroke).build()

        try {
            dispatchGesture(gesture, null, handler)
        } catch (e: Exception) {
            Log.e("SkyA11y", "点击注入失败: ${e.message}")
        }
    }
}