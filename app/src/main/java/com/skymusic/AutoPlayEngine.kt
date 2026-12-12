package com.skymusic

import android.os.Handler
import android.os.Looper
import android.view.Choreographer
import kotlin.math.abs

/**
 * 自动演奏引擎：独立负责 Choreographer 帧同步、时钟对轨、多音符同刻合并注入。
 * 不持有任何 UI，全部状态通过回调通知宿主。
 */
internal class AutoPlayEngine {

    interface Listener {
        /** 当前音符索引变化（用于 UI 更新） */
        fun onNoteIndexChanged(index: Int)
        /** 播放状态变化 */
        fun onPlayStateChanged(isPlaying: Boolean)
        /** 播放自然结束 */
        fun onFinished()
    }

    private val choreographer = Choreographer.getInstance()
    private val handler = Handler(Looper.getMainLooper())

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

    private val frameCallback = object : Choreographer.FrameCallback {
        override fun doFrame(frameTimeNanos: Long) {
            if (!_isPlaying) return
            val nowMs = System.currentTimeMillis()

            // 50ms 节流 UI 回调
            if (nowMs - lastUiUpdateMs > 50) {
                listener?.onNoteIndexChanged(_currentIndex)
                lastUiUpdateMs = nowMs
            }

            val currentTimeMs = (nowMs - playbackStartTime) * speed
            while (_currentIndex < notes.size) {
                val note = notes[_currentIndex]
                if (note.first <= currentTimeMs + 2) {
                    val pts = mutableListOf<Pair<Float, Float>>()
                    val currentT = note.first
                    while (_currentIndex < notes.size && notes[_currentIndex].first == currentT) {
                        val p = keyPositions.getOrNull(notes[_currentIndex].second)
                        if (p != null && p.first != -1f) pts.add(p)
                        _currentIndex++
                    }
                    if (pts.isNotEmpty()) SkyAccessibilityService.instance?.clickPoints(pts)
                } else {
                    break
                }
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

    fun setData(
        notes: List<Pair<Long, Int>>,
        keyPositions: List<Pair<Float, Float>>,
        speed: Float
    ) {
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

    /** 当前播放位置对应的时间（毫秒） */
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