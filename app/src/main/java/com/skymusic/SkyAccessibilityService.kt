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
        // 保留你 0.1.1 里的标识（虽然新引擎不依赖这个，但为了防报错保留）
        var is9KeyMode = false 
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
     * 全新精准注入：
     * 1. 去除 10 根手指的上限限制。
     * 2. 按压时长从 80ms 缩短至 15ms（适配极速连音）。
     * 3. 取消 lineTo，改为纯精准点击，防止被判定为滑动。
     */
    @RequiresApi(Build.VERSION_CODES.N)
    fun injectPoints(points: List<Pair<Float, Float>>) {
        if (points.isEmpty()) return

        try {
            val builder = GestureDescription.Builder()
            // 15ms 极速轻触，既能被游戏识别，又不会阻塞下一个音符
            val duration = 15L 

            for ((x, y) in points) {
                val path = Path()
                // ±1 像素随机防检测偏移
                val offsetX = x + (Math.random() * 2 - 1).toFloat()
                val offsetY = y + (Math.random() * 2 - 1).toFloat()
                
                // 纯点击，不加 lineTo，防止被识别为滑动
                path.moveTo(offsetX, offsetY)
                
                // 每一个点作为一个独立的 Stroke 加入到同一个手势中
                builder.addStroke(GestureDescription.StrokeDescription(path, 0, duration))
            }

            val gesture = builder.build()
            dispatchGesture(gesture, null, handler)
            
        } catch (e: Exception) {
            Log.e("SkyA11y", "注入失败: ${e.message}")
        }
    }
}