@file:Suppress("DEPRECATION", "UNUSED_PARAMETER", "UNUSED_VARIABLE", "UNUSED_EXPRESSION")
package com.skymusic
import java.io.File
import java.util.Locale

internal object FloatingWindowHelpers {

    fun formatDurationMs(ms: Long): String {
        val totalSec = ms.coerceAtLeast(0L) / 1000L
        return String.format(Locale.getDefault(), "%d:%02d", totalSec / 60L, totalSec % 60L)
    }

    /** 文件大小格式化：B / KB / MB */
    fun formatSize(bytes: Long): String {
        if (bytes < 0) return "—"
        if (bytes < 1024) return "$bytes B"
        val kb = bytes / 1024.0
        if (kb < 1024) return String.format(Locale.US, "%.1f KB", kb)
        val mb = kb / 1024.0
        return String.format(Locale.US, "%.2f MB", mb)
    }

    fun calculateDuration(notes: List<Pair<Long, Int>>): String {
        if (notes.isEmpty()) return "0:00"
        return formatDurationMs(notes.last().first)
    }

    fun buildSheetCacheKey(path: String, keyMode: Int): String = "$path#$keyMode"

    fun isFileMetaUnchanged(cached: FileMetaCacheEntry?, file: File): Boolean {
        if (cached == null || !file.exists()) return false
        return cached.sizeBytes == file.length() && cached.lastModified == file.lastModified()
    }

    fun roundSpeed(speed: Float): Float =
        (Math.round(speed.coerceIn(0.5f, 5f) * 10f) / 10f)

    fun formatSpeed(speed: Float): String =
        String.format(Locale.getDefault(), "%.1fx", speed)

    fun readCleanFileText(file: File): String {
        var text = file.readText(Charsets.UTF_8)
        if (text.contains("\u0000")) {
            text = file.readText(Charsets.UTF_16LE)
        }
        return text.replace("\u0000", "").replace("\uFEFF", "")
    }

    /** 只读文件前 N 字节，避免大文件全量读入内存 */
    fun readHeadText(file: File, maxBytes: Int = 2048): String {
        return try {
            file.inputStream().use { ins ->
                val buf = ByteArray(maxBytes)
                val n = ins.read(buf)
                if (n <= 0) return ""
                String(buf, 0, n, Charsets.UTF_8)
            }
        } catch (_: Exception) { "" }
    }

    /** 从文件头部 3KB 抽取元数据，无需全量解析 */
    fun readLocalFileMeta(file: File): List<String> {
        return try {
            val head = readHeadText(file, 2048)
            var name = Regex("\"(?:name|songName)\"\s*:\s*\"([^\"]*)\"").find(head)?.groupValues?.getOrNull(1)
            var author = Regex("\"(?:author|artist|composer|transcribedBy)\"\s*:\s*\"([^\"]*)\"").find(head)?.groupValues?.getOrNull(1)
            var bpm = Regex("(?i)\"(?:bpm|tempo)\"\s*:\s*([0-9]+(?:\.[0-9]+)?)").find(head)?.groupValues?.getOrNull(1)
            var model = Regex("\"(?:model|instrument)\"\s*:\s*\"([^\"]*)\"").find(head)?.groupValues?.getOrNull(1) ?: ""
            var notesCount = Regex("\"totalNotes\"\s*:\s*(\d+)").find(head)?.groupValues?.getOrNull(1)
            var durationSec = Regex("\"durationSec\"\s*:\s*([\d.]+)").find(head)?.groupValues?.getOrNull(1)

            val missing = bpm == null || notesCount == null || durationSec == null
            var duration = "…"
            if (missing) {
                val content = readCleanFileText(file)
                if (name == null) name = Regex("\"(?:name|songName)\"\s*:\s*\"([^\"]*)\"").find(content)?.groupValues?.getOrNull(1)
                if (author == null) author = Regex("\"(?:author|artist|composer|transcribedBy)\"\s*:\s*\"([^\"]*)\"").find(content)?.groupValues?.getOrNull(1)
                if (bpm == null) bpm = Regex("(?i)\"(?:bpm|tempo)\"\s*:\s*([0-9]+(?:\.[0-9]+)?)").find(content)?.groupValues?.getOrNull(1)
                if (model.isBlank()) model = Regex("\"(?:model|instrument)\"\s*:\s*\"([^\"]*)\"").find(content)?.groupValues?.getOrNull(1) ?: ""
                if (notesCount == null) {
                    val times = Regex("\"time\"\s*:\s*(\d+)").findAll(content)
                        .mapNotNull { it.groupValues.getOrNull(1)?.toLongOrNull() }
                        .toList()
                    notesCount = times.size.takeIf { it > 0 }?.toString()
                    if (durationSec == null && times.isNotEmpty()) {
                        durationSec = (times.last() / 1000.0).toString()
                    }
                }
                if (durationSec != null) {
                    val sec = durationSec.toDoubleOrNull()?.toLong() ?: 0L
                    duration = formatDurationMs(sec * 1000)
                }
            } else {
                val sec = durationSec.toDoubleOrNull()?.toLong() ?: 0L
                duration = formatDurationMs(sec * 1000)
            }

            if (name.isNullOrBlank()) name = file.nameWithoutExtension.substringBefore("-")
            if (author.isNullOrBlank()) author = file.nameWithoutExtension.substringAfter("-", "未知作者")
            if (model.isBlank() && name.contains(" || ")) model = name.substringAfter(" || ")
            val bpmOut = bpm?.substringBefore(".") ?: "…"

            listOf(name!!, author!!, duration, notesCount ?: "…", "", bpmOut, model)
        } catch (_: Exception) {
            listOf(file.nameWithoutExtension, "未知作者", "…", "…", "", "…", "")
        }
    }

    fun readLocalFileInfo(file: File): List<String> {
        return try {
            val content = readCleanFileText(file)
            var name = Regex("\"name\"\\s*:\\s*\"([^\"]*)\"").find(content)?.groupValues?.getOrNull(1)
                ?: file.nameWithoutExtension.substringBefore("-")
            var author = Regex("\"author\"\\s*:\\s*\"([^\"]*)\"").find(content)?.groupValues?.getOrNull(1)
                ?: file.nameWithoutExtension.substringAfter("-", "未知作者")
            val bpm = Regex("\"bpm\"\\s*:\\s*(\\d+)").find(content)?.groupValues?.getOrNull(1) ?: "0"
            var model = Regex("\"model\"\\s*:\\s*\"([^\"]*)\"").find(content)?.groupValues?.getOrNull(1) ?: ""
            if (model.isBlank() && name.contains(" || ")) {
                model = name.substringAfter(" || ")
            }
            if (author.isBlank()) author = "未知作者"
            if (name.isBlank()) name = file.nameWithoutExtension

            val timeMatches = Regex("\"time\"\\s*:\\s*(\\d+)").findAll(content).toList()
            val notesCount = timeMatches.size
            val duration = if (notesCount > 0) {
                val lastMs = timeMatches.last().groupValues.getOrNull(1)?.toLongOrNull() ?: 0L
                formatDurationMs(lastMs)
            } else {
                "0:00"
            }
            listOf(name, author, duration, notesCount.toString(), "", bpm, model)
        } catch (_: Exception) {
            listOf(file.nameWithoutExtension, "未知作者", "0:00", "0", "", "0", "")
        }
    }

    fun parseLocalSheet(file: File): ParsedLocalSheet? {
        return try {
            val content = readCleanFileText(file)
            // 兼容 songNotes[{time,key}] 与 time/key 独立数组
            val times = Regex("\"time\"\\s*:\\s*(\\d+)").findAll(content)
                .mapNotNull { it.groupValues.getOrNull(1)?.toLongOrNull() }
                .toList()
            val keys = Regex("\"key\"\\s*:\\s*\"1Key(\\d+)\"").findAll(content)
                .mapNotNull { it.groupValues.getOrNull(1)?.toIntOrNull() }
                .toList()
            if (times.isEmpty() || keys.isEmpty()) return null

            var name = Regex("\"(?:name|songName)\"\\s*:\\s*\"([^\"]*)\"").find(content)?.groupValues?.getOrNull(1)
                ?: file.nameWithoutExtension.substringBefore("-")
            var author = Regex("\"(?:author|artist|composer|transcribedBy)\"\\s*:\\s*\"([^\"]*)\"").find(content)?.groupValues?.getOrNull(1)
                ?: file.nameWithoutExtension.substringAfter("-", "未知作者")
            val bpm = Regex("(?i)\"(?:bpm|tempo)\"\\s*:\\s*([0-9]+(?:\\.[0-9]+)?)").find(content)?.groupValues?.getOrNull(1)?.substringBefore(".") ?: "…"
            var model = Regex("\"(?:model|instrument)\"\\s*:\\s*\"([^\"]*)\"").find(content)?.groupValues?.getOrNull(1) ?: ""
            if (model.isBlank() && name.contains(" || ")) {
                model = name.substringAfter(" || ")
            }
            if (author.isBlank()) author = "未知作者"
            if (name.isBlank()) name = file.nameWithoutExtension

            val notes = times.indices
                .mapNotNull { i -> if (i < keys.size) Pair(times[i], keys[i]) else null }
                .sortedBy { it.first }
            if (notes.isEmpty()) return null

            ParsedLocalSheet(
                songName = name,
                author = author,
                duration = calculateDuration(notes),
                bpm = bpm,
                model = model,
                notes = notes
            )
        } catch (_: Exception) {
            null
        }
    }
}
