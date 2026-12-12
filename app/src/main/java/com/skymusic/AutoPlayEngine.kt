package com.skymusic

import android.view.Choreographer
import kotlin.math.abs

internal class AutoPlayEngine {

    interface Listener {
        fun onNoteIndexChanged(index: Int)
        fun onPlayStateChanged(isPlaying: Boolean)
        fun onFinished()
    }

    private val choreographer = Choreographer.getInstance()
    private var listener: Listener? = null

    private var notes: List<Pair<Long, Int>> = emptyList()
    private var keyPositions: List<Pair<Float, Float>> = emptyList()
    private var speed: Float = 1.0f

    private var _isPlaying = false
    val isPlaying: Boolean get() = _isPlaying
    private var _currentIndex = 0
    val currentIndex: Int get() = _currentIndex

    private var playbackStartTime = 0L
    private var lastUiUpdateMs = 0L

// 在类的属性里加上：
var clickToleranceMs = 25L

// 修改 frameCallback 里的循环逻辑：
private val frameCallback = object : Choreographer.FrameCallback {
    override fun doFrame(frameTimeNanos: Long) {
        if (!_isPlaying) return
        val nowMs = System.currentTimeMillis()

        if (nowMs - lastUiUpdateMs > 50) {
            listener?.onNoteIndexChanged(_currentIndex)
            lastUiUpdateMs = nowMs
        }

        val currentTimeMs = (nowMs - playbackStartTime) * speed
        val pointsToClick = mutableListOf<Pair<Float, Float>>()

        // ★ 使用容差提前抓取即将到来的音符
        while (_currentIndex < notes.size) {
            val note = notes[_currentIndex]
            // 只要音符在容差范围内，就抓进当前批次，绝不漏掉任何一个
            if (note.first <= currentTimeMs + clickToleranceMs) {
                val position = keyPositions.getOrNull(note.second)
                if (position != null && position.first != -1f) {
                    pointsToClick.add(position)
                }
                _currentIndex++
            } else {
                break
            }
        }

        // 同一批次全部下发
        if (pointsToClick.isNotEmpty()) {
            SkyAccessibilityService.instance?.clickPoints(pointsToClick)
        }

        listener?.onNoteIndexChanged(_currentIndex)

        if (_currentIndex >= notes.size) {
            finishPlayback()
        } else {
            choreographer.postFrameCallback(this)
        }
    }
}