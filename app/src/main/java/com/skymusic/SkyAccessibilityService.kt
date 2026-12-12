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
     * ★ 无上限点击注入
     * 将一帧内的所有按键打包成一个 GestureDescription，每个按键独立 Stroke
     * 这样不论同帧有多少个音符，系统都只算作 1 次手势，彻底解决吞音与队列溢出限制
     */
    @RequiresApi(Build.VERSION_CODES.N)
    fun clickPoints(points: List<Pair<Float, Float>>) {
        if (points.isEmpty()) return

        try {
            val builder = GestureDescription.Builder()
            val baseDuration = 35L // 光遇单次按下 35ms，短促且完美识别

            // 遍历当前帧需要按下的所有点
            for ((x, y) in points) {
                val path = Path()
                // 加入 ±1 像素随机偏移防反作弊
                val offsetX = x + (Math.random() * 2 - 1).toFloat()
                val offsetY = y + (Math.random() * 2 - 1).toFloat()
                
                path.moveTo(offsetX, offsetY)
                
                // 每个点作为一个独立的 Stroke，加入同一个手势中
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