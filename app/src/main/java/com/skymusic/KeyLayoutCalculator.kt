package com.skymusic

import android.content.res.Configuration
import android.content.res.Resources
import java.util.ArrayList

object KeyLayoutCalculator {

    data class LayoutInfo(
        val positions: List<Pair<Float, Float>>,
        val stepX: Float,
        val stepY: Float
    )

    fun getLayout(mode: Int, res: Resources): LayoutInfo {
        val dm = res.displayMetrics
        val screenW = dm.widthPixels.toFloat()
        val screenH = dm.heightPixels.toFloat()
        val isLand = res.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE

        val cols = if (mode == 15) 5 else 3
        val rows = 3

        // ★ 核心修改：缩小按键基础尺寸，让网格更紧凑
        val baseKeyW = if (mode == 15) screenW * 0.085f else screenW * 0.105f
        val baseKeyH = baseKeyW * 0.86f

        // 间距也进一步缩小
        val gapX = baseKeyW * if (isLand) 0.12f else 0.10f
        val gapY = baseKeyH * if (isLand) 0.18f else 0.15f

        val stepX = baseKeyW + gapX
        val stepY = baseKeyH + gapY

        val gridW = cols * baseKeyW + (cols - 1) * gapX
        val gridH = rows * baseKeyH + (rows - 1) * gapY

        // 保持居中，稍微往上提一点
        val centerX = screenW / 2f
        val centerY = screenH * (if (isLand) 0.58f else 0.52f)

        val baseX = centerX - gridW / 2f + baseKeyW / 2f
        val baseY = centerY - gridH / 2f + baseKeyH / 2f

        val positions = ArrayList<Pair<Float, Float>>(mode)
        for (i in 0 until mode) {
            val col = i % cols
            val row = i / cols
            positions.add(Pair(baseX + col * stepX, baseY + row * stepY))
        }

        return LayoutInfo(positions, stepX, stepY)
    }
}