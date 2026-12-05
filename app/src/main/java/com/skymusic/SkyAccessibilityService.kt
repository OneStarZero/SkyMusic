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
        // 加入随机微小偏移防封，确保每个点都是独立路径
        val offsetRange = 1.5f
        for ((x, y) in points) {
            val offsetX = x + (random.nextFloat() * 2 - 1) * offsetRange
            val offsetY = y + (random.nextFloat() * 2 - 1) * offsetRange
            path.moveTo(offsetX, offsetY)
        }

        // ★ 核心防滑动优化：按下的持续时间设为 35~45ms 之间的随机数
        // 不能太短（会被当成滑动/未击中），也不能太长（会连音）
        val duration = 35L + random.nextInt(11)

        val stroke = GestureDescription.StrokeDescription(path, 0, duration)
        val gesture = GestureDescription.Builder().addStroke(stroke).build()

        try {
            dispatchGesture(gesture, null, handler)
        } catch (e: Exception) {
            Log.e("SkyA11y", "点击注入失败: ${e.message}")
        }
    }
}