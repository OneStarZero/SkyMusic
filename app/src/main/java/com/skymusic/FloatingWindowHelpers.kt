package com.skymusic

import android.util.Base64
import org.json.JSONObject
import java.io.File
import java.math.BigDecimal
import java.math.RoundingMode
import java.util.Locale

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
     * ★ 1(a) 快速读取：只读文件头前 2KB，绝不加载整体内容，用于列表飞速渲染
     */
    fun readQuickInfo(file: File): List<String> {
        if (!file.exists() || file.length() == 0L) return emptyList()
        try {
            // 打开流，只读 2048 字节
            val buffer = ByteArray(2048)
            val fis = file.inputStream()
            val len = fis.read(buffer)
            fis.close()
            if (len <= 0) return emptyList()

            var text = String(buffer, 0, len, Charsets.UTF_8)
            
            // 尝试从截断的文本中提取元数据
            var name = file.nameWithoutExtension
            var author = "未知作者"
            var model = "未知模型"

            // 简单的正则提取 JSON 头部字段
            val nameMatch = Regex("\"name\"\\s*:\\s*\"([^\"]+)\"").find(text)
            if (nameMatch != null) name = nameMatch.groupValues[1]
            
            val authorMatch = Regex("\"author\"\\s*:\\s*\"([^\"]+)\"").find(text)
            if (authorMatch != null) author = authorMatch.groupValues[1]

            val modelMatch = Regex("\"model\"\\s*:\\s*\"([^\"]+)\"").find(text)
            if (modelMatch != null) model = modelMatch.groupValues[1]

            // 把名称切开，分离模型
            var pureName = name
            if (name.contains(" || ")) {
                pureName = name.substringBefore(" || ")
                if (model == "未知模型") model = name.substringAfter(" || ")
            }

            return listOf(pureName, author, "0:00", "0", "120", model)
        } catch (e: Exception) {
            return emptyList()
        }
    }

    /**
     * ★ 1(b) 全量解析：点击时加载，解析完整 JSON 或 SkyStudio 文本
     */
    fun parseFullSheet(file: File): ParsedSheet? {
        if (!file.exists() || file.length() == 0L) return null
        try {
            val rawText = file.readText().trim()
            if (rawText.isEmpty()) return null

            // 尝试识别 SkyStudio
            if (!rawText.startsWith("[") && !rawText.startsWith("{")) {
                // Base64 尝试
                try {
                    val decodedBytes = Base64.decode(rawText, Base64.DEFAULT)
                    val decodedStr = String(decodedBytes, Charsets.UTF_8)
                    val parsed = parseSkyStudioText(decodedStr, file.nameWithoutExtension)
                    if (parsed != null) return parsed
                } catch (_: Exception) {}

                // 纯文本尝试
                val parsed = parseSkyStudioText(rawText, file.nameWithoutExtension)
                if (parsed != null) return parsed
            }

            // JSON 解析
            val rootArray = org.json.JSONArray(rawText)
            if (rootArray.length() == 0) return null
            val root = rootArray.optJSONObject(0) ?: return null
            
            val songName = root.optString("name", "未命名").trim()
            val author = root.optString("author", "未知作者").trim()
            val bpm = root.optString("bpm", "120")
            val model = root.optString("model", "")
            val notesArr = root.optJSONArray("songNotes") ?: return null

            val totalNotes = notesArr.length()
            if (totalNotes == 0) return null

            val notesList = ArrayList<Pair<Long, Int>>(totalNotes)
            var maxTime = 0L
            for (i in 0 until totalNotes) {
                val noteObj = notesArr.getJSONObject(i)
                val time = noteObj.optLong("time", 0L)
                val keyStr = noteObj.optString("key", "")
                
                val keyIndex = if (keyStr.startsWith("1Key")) {
                    keyStr.substring(4).toIntOrNull() ?: 0
                } else {
                    keyStr.toIntOrNull() ?: 0
                }

                notesList.add(Pair(time, keyIndex))
                if (time > maxTime) maxTime = time
            }

            val duration = calculateDuration(notesList)
            return ParsedSheet(songName, author, duration, bpm, model, notesList)
        } catch (e: Exception) {
            return null
        }
    }

    private fun parseSkyStudioText(text: String, fileName: String): ParsedSheet? {
        try {
            var bpm = "120"
            var durationMs = 30000L
            var songName = fileName
            var author = "SkyStudio"

            val notesList = ArrayList<Pair<Long, Int>>()

            text.lines().forEach { line ->
                val trimmed = line.trim()
                if (trimmed.startsWith("\"bpm\"")) {
                    bpm = trimmed.substringAfter("=").replace("\"", "").trim()
                } else if (trimmed.startsWith("\"duration\"")) {
                    val durSec = trimmed.substringAfter("=").replace("\"", "").trim().toFloatOrNull() ?: 30f
                    durationMs = (durSec * 1000).toLong()
                } else if (trimmed.startsWith("\"name\"")) {
                    val name = trimmed.substringAfter("=").replace("\"", "").trim()
                    if (name.isNotEmpty()) songName = name
                } else if (trimmed.startsWith("[") && trimmed.contains("]")) {
                    val timeStr = trimmed.substringAfter("[").substringBefore("]")
                    val time = timeStr.toLongOrNull() ?: 0L
                    val keysStr = trimmed.substringAfter("=").replace("\"", "").trim()

                    if (keysStr.isNotEmpty()) {
                        val keys = keysStr.split(",").map { it.trim() }
                        for (k in keys) {
                            val keyIndex = k.replace("1Key", "").toIntOrNull()?.minus(1) ?: -1
                            if (keyIndex in 0..14) {
                                notesList.add(Pair(time, keyIndex))
                            }
                        }
                    }
                }
            }

            if (notesList.isEmpty()) return null
            notesList.sortBy { it.first }
            val actualDuration = if (notesList.isNotEmpty()) notesList.last().first + 1000 else durationMs
            
            return ParsedSheet(songName, author, formatDurationMs(actualDuration), bpm, "SkyStudio", notesList)
        } catch (e: Exception) {
            return null
        }
    }

    fun calculateDuration(notes: List<Pair<Long, Int>>): String {
        if (notes.isEmpty()) return "0:00"
        var maxTime = 0L
        for (note in notes) { if (note.first > maxTime) maxTime = note.first }
        return formatDurationMs(maxTime)
    }

    fun formatDurationMs(ms: Long): String {
        val totalSec = ms / 1000
        val min = totalSec / 60
        val sec = totalSec % 60
        return String.format(Locale.US, "%d:%02d", min, sec)
    }

    fun formatSpeed(speed: Float): String = String.format(Locale.US, "%.1fx", speed)

    fun roundSpeed(speed: Float): Float {
        if (speed < 0.5f) return 0.5f
        if (speed > 3.0f) return 3.0f
        return try { BigDecimal(speed.toString()).setScale(1, RoundingMode.HALF_UP).toFloat() } catch (e: Exception) { 1.0f }
    }
}