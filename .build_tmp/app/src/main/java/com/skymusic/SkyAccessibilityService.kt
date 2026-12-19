package com.skymusic

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.graphics.Path
import android.view.accessibility.AccessibilityEvent

class SkyAccessibilityService : AccessibilityService() {
    companion object { 
        var instance: SkyAccessibilityService? = null 
        var is9KeyMode = false 
    }

    override fun onServiceConnected() { instance = this }
    override fun onAccessibilityEvent(event: AccessibilityEvent?) {}
    override fun onInterrupt() { instance = null }

    fun clickPoints(points: List<Pair<Float, Float>>) {
        if (points.isEmpty() || instance == null) return

        val builder = GestureDescription.Builder()
        val startTime = 0L 
        val duration = 60L 

        // 完全取消限制：遍历传入的所有点，不截断，直接塞进同一个手势
        for (p in points) {
            val path = Path().apply { 
                moveTo(p.first, p.second) 
                lineTo(p.first + 1f, p.second + 1f) 
            }
            builder.addStroke(GestureDescription.StrokeDescription(path, startTime, duration))
        }
        try { 
            dispatchGesture(builder.build(), null, null) 
        } catch (e: Exception) { 
            e.printStackTrace() 
        }
    }
}