package com.skymusic

import android.content.res.Configuration
import android.content.res.Resources
import java.util.ArrayList

/**
 * 专门负责：根据屏幕分辨率，计算光遇 15 键 / 9 键的绝对精准坐标
 * 核心原理：根据不同手机屏幕的宽高，动态适配网格的宽窄和间距
 */
object KeyLayoutCalculator {

    // 统一封装计算结果的实体类
    data class LayoutInfo(
        val positions: List<Pair<Float, Float>>, // 每个按键的中心点坐标
        val stepX: Float,                         // 水平间距（含按键宽度）
        val stepY: Float                          // 垂直间距（含按键高度）
    )

    /**
     * 获取自动排列的坐标信息
     * @param mode 15 或 9
     */
    fun getLayout(mode: Int, res: Resources): LayoutInfo {
        val dm = res.displayMetrics
        val screenW = dm.widthPixels.toFloat()
        val screenH = dm.heightPixels.toFloat()
        val isLand = res.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE

        val cols = if (mode == 15) 5 else 3
        val rows = 3

        // --- 核心比例校准 ---
        // 15键：键比较小，间距比较密；9键：键大，间距大
        val baseKeyW = if (mode == 15) screenW * 0.110f else screenW * 0.135f
        val baseKeyH = baseKeyW * 0.86f // 光遇按键略扁

        // X和Y的间距也分开算，避免像之前那样出现行错位
        val gapX = baseKeyW * if (isLand) 0.18f else 0.15f
        val gapY = baseKeyH * if (isLand) 0.25f else 0.22f

        val stepX = baseKeyW + gapX
        val stepY = baseKeyH + gapY

        // 整个网格的宽高
        val gridW = cols * baseKeyW + (cols - 1) * gapX
        val gridH = rows * baseKeyH + (rows - 1) * gapY

        // 基准点：屏幕中心偏下（光遇按键占据屏幕的中下部）
        val centerX = screenW / 2f
        val centerY = screenH * (if (isLand) 0.60f else 0.55f)

        // 计算第一个键(左上角，即第1键)的中心点
        val baseX = centerX - gridW / 2f + baseKeyW / 2f
        val baseY = centerY - gridH / 2f + baseKeyH / 2f

        val positions = ArrayList<Pair<Float, Float>>(mode)
        for (i in 0 until mode) {
            val col = i % cols
            val row = i / cols
            // 严格按照步长累加
            positions.add(Pair(baseX + col * stepX, baseY + row * stepY))
        }

        return LayoutInfo(positions, stepX, stepY)
    }
}