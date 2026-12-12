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

    // 用户设置的容差，由 FloatingWindowService 注入
    var clickToleranceMs = 25L

    private val frameCallback = object : Choreographer.FrameCallback {
        override fun doFrame(frameTimeNanos: Long) {
            if (!_isPlaying) return
            val nowMs = System.currentTimeMillis()

            // 50ms 刷新一次 UI，避免过度绘制
            if (nowMs - lastUiUpdateMs > 50) {
                listener?.onNoteIndexChanged(_currentIndex)
                lastUiUpdateMs = nowMs
            }

            // 计算当前应该执行的时间点
            val currentTimeMs = (nowMs - playbackStartTime) * speed
            val pointsToClick = mutableListOf<Pair<Float, Float>>()

            // ★ 核心1：根据点击容差，批量提取当前帧要按下的所有音符
            while (_currentIndex < notes.size) {
                val note = notes[_currentIndex]
                if (note.first <= currentTimeMs + clickToleranceMs) {
                    val pos = keyPositions.getOrNull(note.second)
                    if (pos != null && pos.first != -1f) {
                        pointsToClick.add(pos)
                    }
                    _currentIndex++
                } else {
                    break
                }
            }

            // ★ 核心2：将同一批次的所有音符一次性打包交给无障碍服务
            if (pointsToClick.isNotEmpty()) {
                SkyAccessibilityService.instance?.injectPoints(pointsToClick)
            }

            listener?.onNoteIndexChanged(_currentIndex)

            if (_currentIndex >= notes.size) {
                finishPlayback()
            } else {
                choreographer.postFrameCallback(this)
            }
        }
    }

    fun setListener(l: Listener?) { listener = l }

    fun setData(notes: List<Pair<Long, Int>>, keyPositions: List<Pair<Float, Float>>, speed: Float) {
        stop()
        this.notes = notes
        this.keyPositions = keyPositions
        this.speed = speed
        this._currentIndex = 0
    }

    fun updateKeyPositions(positions: List<Pair<Float, Float>>) {
        this.keyPositions = positions
    }

    fun setSpeed(newSpeed: Float) {
        val clamped = newSpeed.coerceIn(0.5f, 5f)
        if (abs(clamped - speed) < 0.001f) return
        val wasPlaying = _isPlaying
        if (wasPlaying) stop()
        speed = clamped
        if (wasPlaying && _currentIndex < notes.size) start()
    }

    fun start() {
        if (notes.isEmpty() || _currentIndex >= notes.size) return
        _isPlaying = true
        lastUiUpdateMs = 0L
        // 从当前索引音符的时间点反推开始时间，确保无缝衔接
        val startNoteTime = if (_currentIndex < notes.size) notes[_currentIndex].first else 0L
        playbackStartTime = System.currentTimeMillis() - (startNoteTime / speed).toLong()
        choreographer.postFrameCallback(frameCallback)
        listener?.onPlayStateChanged(true)
    }

    fun stop() {
        if (!_isPlaying) return
        _isPlaying = false
        choreographer.removeFrameCallback(frameCallback)
        listener?.onPlayStateChanged(false)
    }

    fun seekTo(index: Int) {
        if (notes.isEmpty()) return
        val clamped = index.coerceIn(0, notes.size - 1)
        val wasPlaying = _isPlaying
        if (wasPlaying) stop()
        _currentIndex = clamped
        listener?.onNoteIndexChanged(_currentIndex)
        if (wasPlaying) start()
    }

    fun reset() {
        stop()
        _currentIndex = 0
        listener?.onNoteIndexChanged(_currentIndex)
    }

    private fun finishPlayback() {
        _isPlaying = false
        choreographer.removeFrameCallback(frameCallback)
        listener?.onPlayStateChanged(false)
        listener?.onFinished()
    }

    fun currentTimeMs(): Long {
        if (notes.isEmpty()) return 0L
        val idx = _currentIndex.coerceIn(0, notes.size - 1)
        return notes[idx].first.coerceAtLeast(0L)
    }

    fun totalDurationMs(): Long = if (notes.isEmpty()) 0L else notes.last().first.coerceAtLeast(0L)

    fun findIndexByTimeMs(targetMs: Long): Int {
        if (notes.isEmpty()) return 0
        var low = 0
        var high = notes.size - 1
        var ans = notes.size - 1
        while (low <= high) {
            val mid = (low + high) ushr 1
            if (notes[mid].first >= targetMs) { ans = mid; high = mid - 1 } else { low = mid + 1 }
        }
        return ans.coerceIn(0, notes.size - 1)
    }
}