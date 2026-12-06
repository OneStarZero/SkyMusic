package com.skymusic

import android.util.Base64
import org.json.JSONArray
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
     * ★ 1(a) 快速读取：只读文件头前 4KB，极大提升列表加载速度
     */
    fun readQuickInfo(file: File): List<String> {
        if (!file.exists() || file.length() == 0L) return emptyList()
        try {
            val buffer = ByteArray(4096) // 读到 4KB 足够匹配头部元数据了
            val fis = file.inputStream()
            val len = fis.read(buffer)
            fis.close()
            if (len <= 0) return emptyList()

            // 忽略截断产生的中文乱码
            val text = String(buffer, 0, len, Charsets.UTF_8).replace("\uFFFD", "")
            
            var name = file.nameWithoutExtension
            var author = "未知作者"
            var model = "未知模型"

            // 正则容错提取
            val nameMatch = Regex("\"name\"\\s*:\\s*\"([^\"]+)\"").find(text)
            if (nameMatch != null) name = nameMatch.groupValues[1].trim()
            
            val authorMatch = Regex("\"author\"\\s*:\\s*\"([^\"]+)\"").find(text)
            if (authorMatch != null) author = authorMatch.groupValues[1].trim()

            val modelMatch = Regex("\"model\"\\s*:\\s*\"([^\"]+)\"").find(text)
            if (modelMatch != null) model = modelMatch.groupValues[1].trim()

            // 优先从文件名里获取模型
            if (name.contains(" || ")) {
                if (model == "未知模型" || model.isEmpty()) {
                    model = name.substringAfter(" || ").trim()
                }
                name = name.substringBefore(" || ").trim()
            }
            if (model.isBlank()) model = "未知模型"

            // 占位数据，点击时真实全量加载
            return listOf(name, author, "0:00", "0", "120", model)
        } catch (e: Exception) {
            return emptyList()
        }
    }

    /**
     * ★ 1(b) 全量解析：点击时加载，完美兼容纯文本/Base64/单行大型 JSON
     */
    fun parseFullSheet(file: File): ParsedSheet? {
        if (!file.exists() || file.length() == 0L) return null
        try {
            val rawText = file.readText().trim()
            if (rawText.isEmpty()) return null

            // 识别是否为纯文本/Base64
            if (!rawText.startsWith("[") && !rawText.startsWith("{")) {
                try {
                    val decodedBytes = Base64.decode(rawText, Base64.DEFAULT)
                    val decodedStr = String(decodedBytes, Charsets.UTF_8).trim()
                    if (decodedStr.startsWith("[") || decodedStr.startsWith("{")) {
                        return parseJsonText(decodedStr, file.nameWithoutExtension)
                    }
                    val parsed = parseSkyStudioText(decodedStr, file.nameWithoutExtension)
                    if (parsed != null) return parsed
                } catch (_: Exception) {}

                val parsed = parseSkyStudioText(rawText, file.nameWithoutExtension)
                if (parsed != null) return parsed
            }

            // 正常 JSON 解析
            return parseJsonText(rawText, file.nameWithoutExtension)
        } catch (e: Exception) {
            return null
        }
    }

    private fun parseJsonText(rawText: String, fallbackName: String): ParsedSheet? {
        try {
            val rootArray = JSONArray(rawText)
            if (rootArray.length() == 0) return null
            val root = rootArray.optJSONObject(0) ?: return null
            
            val songName = root.optString("name", fallbackName).trim()
            val author = root.optString("author", "未知作者").trim()
            val bpm = root.optString("bpm", "120")
            var model = root.optString("model", "")
            
            if (model.isBlank() && songName.contains(" || ")) {
                model = songName.substringAfter(" || ").trim()
            }
            
            val notesArr = root.optJSONArray("songNotes") ?: return null
            val totalNotes = notesArr.length()
            if (totalNotes == 0) return null

            val notesList = ArrayList<Pair<Long, Int>>(totalNotes)
            var maxTime = 0L
            
            for (i in 0 until totalNotes) {
                val noteObj = notesArr.optJSONObject(i) ?: continue
                // 兼容 SkyMusic 导出的 "time" 和原生 SkyStudio 可能存在的 "timeMs" 或浮点
                val time = noteObj.optLong("time", 0L)
                val keyStr = noteObj.optString("key", "")
                
                // 提取 1KeyX 里的 X，例如 "1Key7" -> 7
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
                    val timeStr = trimmed.substringAfter("[").substringBefore("]").trim()
                    val time = timeStr.toFloatOrNull()?.toLong() ?: 0L
                    val keysStr = trimmed.substringAfter("=").replace("\"", "").trim()

                    if (keysStr.isNotEmpty()) {
                        val keys = keysStr.split(",").map { it.trim() }
                        for (k in keys) {
                            // 兼容 1Key0 或直接数字 0
                            val keyIndex = k.replace("1Key", "").toIntOrNull() ?: -1
                            if (keyIndex in 0..14) notesList.add(Pair(time, keyIndex))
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