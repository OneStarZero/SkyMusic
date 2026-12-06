package com.skymusic

import android.os.SystemClock
import org.json.JSONObject
import java.io.File
import java.math.BigDecimal
import java.math.RoundingMode
import java.util.Locale

/**
 * 性能优化的工具类，处理文件解析、时间格式化等。
 */
object FloatingWindowHelpers {

    data class ParsedSheet(
        val songName: String,
        val author: String,
        val duration: String,
        val bpm: String,
        val model: String,
        val notes: List<Pair<Long, Int>>
    )

    /**
     * ★ 极致优化的乐谱解析方法
     * 直接解析，尽量不产生无用对象，提升 GC 效率。
     */
    fun parseLocalSheet(file: File): ParsedSheet? {
        if (!file.exists() || file.length() == 0L) return null

        try {
            // 一次性读取全部文本（相比逐行读取对于几千个音符的小文件反而更快）
            val jsonString = file.readText()
            if (jsonString.isBlank()) return null

            // ★ 核心优化：直接把 jsonString 丢给 JSONObject。不用先转 Array 再转回 String
            val rootArray = org.json.JSONArray(jsonString)
            if (rootArray.length() == 0) return null
            
            val root = rootArray.optJSONObject(0) ?: return null

            val songName = root.optString("name", "未命名").trim()
            val author = root.optString("author", "未知作者").trim()
            val bpm = root.optString("bpm", "120")
            val model = root.optString("model", "")
            val notesArr = root.optJSONArray("songNotes") ?: return null

            val totalNotes = notesArr.length()
            if (totalNotes == 0) return null

            // ★ 核心优化：预分配列表容量，避免 ArrayList 内部多次扩容
            val notesList = ArrayList<Pair<Long, Int>>(totalNotes)

            var maxTime = 0L
            for (i in 0 until totalNotes) {
                val noteObj = notesArr.getJSONObject(i)
                val time = noteObj.optLong("time", 0L)
                val keyStr = noteObj.optString("key", "")
                
                // 提取 1KeyXX 的数字，比 replace 更快
                val keyIndex = if (keyStr.startsWith("1Key")) {
                    keyStr.substring(4).toIntOrNull() ?: 0
                } else {
                    keyStr.toIntOrNull() ?: 0
                }

                // 添加到列表
                notesList.add(Pair(time, keyIndex))
                if (time > maxTime) maxTime = time
            }

            // 计算总时长文本
            val duration = calculateDuration(notesList)

            return ParsedSheet(songName, author, duration, bpm, model, notesList)

        } catch (e: Exception) {
            e.printStackTrace()
            return null
        }
    }

    /**
     * 获取本地文件简单信息用于列表显示
     */
    fun readLocalFileInfo(file: File): List<String> {
        // 这个函数只用于 UI 显示，不会频繁调用，但在悬浮窗列表有大量文件时仍然产生 I/O 开销。
        // 实际上通过缓存可以极大地优化
        return try {
            val parsed = parseLocalSheet(file) ?: return listOf(file.nameWithoutExtension, "未知作者", "0:00", "0", "120", "", "暂无模型")
            listOf(
                parsed.songName,
                parsed.author,
                parsed.duration,
                parsed.notes.size.toString(),
                "",
                parsed.bpm,
                parsed.model
            )
        } catch (e: Exception) {
            listOf(file.nameWithoutExtension, "读取异常", "0:00", "0", "120", "", "暂无模型")
        }
    }

    /**
     * 计算时长 00:00 形式
     */
    fun calculateDuration(notes: List<Pair<Long, Int>>): String {
        if (notes.isEmpty()) return "0:00"
        var maxTime = 0L
        for (note in notes) {
            if (note.first > maxTime) maxTime = note.first
        }
        return formatDurationMs(maxTime)
    }

    /**
     * 格式化毫秒到 分:秒
     */
    fun formatDurationMs(ms: Long): String {
        val totalSec = ms / 1000
        val min = totalSec / 60
        val sec = totalSec % 60
        return String.format(Locale.US, "%d:%02d", min, sec)
    }

    /**
     * 格式化倍速显示
     */
    fun formatSpeed(speed: Float): String {
        return String.format(Locale.US, "%.1fx", speed)
    }

    /**
     * 将小数转速转成保留一位的小数
     */
    fun roundSpeed(speed: Float): Float {
        if (speed < 0.5f) return 0.5f
        if (speed > 3.0f) return 3.0f
        // 四舍五入到 1 位小数
        return try {
            BigDecimal(speed.toString()).setScale(1, RoundingMode.HALF_UP).toFloat()
        } catch (e: Exception) {
            1.0f
        }
    }

    /**
     * 用于缓存文件的唯一标识符生成
     */
    fun buildSheetCacheKey(filePath: String, mode: Int): String {
        return "${filePath}#${mode}"
    }
}