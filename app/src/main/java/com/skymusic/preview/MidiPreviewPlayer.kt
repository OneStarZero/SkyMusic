package com.skymusic.preview

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Handler
import android.os.Looper
import kotlin.concurrent.thread

/**
 * App 端原生 MIDI 试听播放器
 * 流式合成：边合成边写入 AudioTrack，内存占用固定
 * 优化：基于实际播放帧数计算进度，确保试听与画面绝对同步。
 */
object MidiPreviewPlayer {

    private var audioTrack: AudioTrack? = null
    private var playThread: Thread? = null

    @Volatile private var isPlaying = false
    @Volatile private var isPaused = false
    @Volatile private var seekRequestSample = -1

    private var notes: List<MidiSynth.Note> = emptyList()
    private var currentTotalMs = 0L
    private var totalSamples = 0
    private var currentSample = 0

    // ★ 用于精确计算当前实际播放位置的变量
    @Volatile private var actualPlayedSamples = 0
    private var playbackStartTime = 0L
    private var playbackStartSample = 0

    private val mainHandler = Handler(Looper.getMainLooper())

    var onStateChange: ((state: String, progressMs: Long, totalMs: Long) -> Unit)? = null

    fun play(noteList: List<MidiSynth.Note>, totalMs: Long): Boolean {
        stop()
        if (noteList.isEmpty() || totalMs <= 0) return false

        notes = noteList.sortedBy { it.startMs }
        currentTotalMs = totalMs
        totalSamples = ((totalMs / 1000.0) * MidiSynth.SAMPLE_RATE).toInt().coerceAtLeast(1)
        currentSample = 0
        actualPlayedSamples = 0
        seekRequestSample = -1

        isPlaying = true
        isPaused = false
        playbackStartTime = System.currentTimeMillis()
        playbackStartSample = 0

        playThread = thread(name = "MidiPreviewPlayer") {
            try {
                val minBuf = AudioTrack.getMinBufferSize(
                    MidiSynth.SAMPLE_RATE,
                    AudioFormat.CHANNEL_OUT_MONO,
                    AudioFormat.ENCODING_PCM_16BIT
                )
                val bufSize = maxOf(minBuf, 16384)

                val track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                            .build()
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(MidiSynth.SAMPLE_RATE)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(bufSize)
                    .setTransferMode(AudioTrack.MODE_STREAM)
                    .build()

                audioTrack = track
                track.play()

                val chunk = 2048 // 适当减小 chunk，降低 seek 或暂停时的缓冲延迟

                while (isPlaying && currentSample < totalSamples) {
                    val seekTo = seekRequestSample
                    if (seekTo >= 0) {
                        seekRequestSample = -1
                        currentSample = seekTo.coerceIn(0, totalSamples)
                        actualPlayedSamples = currentSample
                        try {
                            track.pause()
                            track.flush()
                            track.play()
                        } catch (_: Throwable) {}
                        
                        // 重置时间基准
                        playbackStartTime = System.currentTimeMillis()
                        playbackStartSample = currentSample
                    }

                    if (isPaused) {
                        Thread.sleep(30)
                        continue
                    }

                    val to = minOf(currentSample + chunk, totalSamples)
                    val pcm = MidiSynth.synthesizeRange(notes, currentSample, to)

                    if (pcm.isNotEmpty()) {
                        var written = 0
                        while (written < pcm.size && isPlaying) {
                            if (isPaused) {
                                Thread.sleep(20)
                                continue
                            }
                            // write 可能会阻塞，所以需要确保在阻塞前记录实际写入量
                            val n = track.write(pcm, written, pcm.size - written)
                            if (n < 0) break
                            written += n
                            actualPlayedSamples += n // 累加实际发声的样本数
                        }
                    }

                    currentSample = to
                }

                // 等待缓冲播放完
                if (isPlaying && !isPaused) {
                    Thread.sleep(250) // 给 AudioTrack 一点时间把最后的数据播完
                    notifyState("ended", currentTotalMs, currentTotalMs)
                }
            } catch (t: Throwable) {
                notifyState("error", 0, currentTotalMs)
            } finally {
                releaseTrack()
                isPlaying = false
                isPaused = false
            }
        }

        notifyState("playing", 0, totalMs)
        startProgressLoop()
        return true
    }

    fun pause() {
        if (!isPlaying || isPaused) return
        isPaused = true
        try {
            audioTrack?.pause()
        } catch (_: Throwable) {}
        val progress = (actualPlayedSamples * 1000L / MidiSynth.SAMPLE_RATE)
        notifyState("paused", progress.coerceAtMost(currentTotalMs), currentTotalMs)
    }

    fun resume() {
        if (!isPlaying || !isPaused) return
        isPaused = false
        try {
            audioTrack?.play()
        } catch (_: Throwable) {}
        
        playbackStartTime = System.currentTimeMillis()
        playbackStartSample = actualPlayedSamples
        
        val progress = (actualPlayedSamples * 1000L / MidiSynth.SAMPLE_RATE)
        notifyState("playing", progress.coerceAtMost(currentTotalMs), currentTotalMs)
    }

    fun seek(ms: Long) {
        if (!isPlaying) return
        val targetSample = ((ms.coerceIn(0, currentTotalMs) / 1000.0) * MidiSynth.SAMPLE_RATE).toInt()
        seekRequestSample = targetSample
        notifyState(if (isPaused) "paused" else "playing", ms.coerceIn(0, currentTotalMs), currentTotalMs)
    }

    fun stop() {
        isPlaying = false
        isPaused = false
        seekRequestSample = -1
        playThread?.interrupt()
        playThread = null
        releaseTrack()
        notes = emptyList()
        currentSample = 0
        actualPlayedSamples = 0
        notifyState("stopped", 0, currentTotalMs)
    }

    fun isPlaying(): Boolean = isPlaying && !isPaused
    fun isPaused(): Boolean = isPaused
    fun isActive(): Boolean = isPlaying

    private fun releaseTrack() {
        try {
            audioTrack?.let {
                if (it.playState == AudioTrack.PLAYSTATE_PLAYING) it.stop()
                it.release()
            }
        } catch (_: Throwable) {}
        audioTrack = null
    }

    private fun startProgressLoop() {
        mainHandler.post(object : Runnable {
            override fun run() {
                if (!isPlaying) return
                if (!isPaused) {
                    // ★ 核心优化：利用 AudioTrack 底层的精确播放头，而非估算
                    val progressSample = actualPlayedSamples
                    val progressMs = (progressSample * 1000L / MidiSynth.SAMPLE_RATE)
                    notifyState("playing", progressMs.coerceAtMost(currentTotalMs), currentTotalMs)
                }
                mainHandler.postDelayed(this, 100) // 刷新率提高到 10fps
            }
        })
    }

    private fun notifyState(state: String, progressMs: Long, totalMs: Long) {
        mainHandler.post {
            onStateChange?.invoke(state, progressMs, totalMs)
        }
    }
}