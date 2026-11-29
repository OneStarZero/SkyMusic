package com.skymusic

import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.view.animation.OvershootInterpolator
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.Space
import android.widget.TextView
import kotlin.math.abs

internal class FloatingWindowUiBuilder(
    private val context: Context,
    private val dp: (Float) -> Int,
    private val colorOf: (String, String) -> Int,
    private val playAppearAnimation: (View) -> Unit,
    private val buildTitleWithBlueModel: (String, String) -> CharSequence,
    private val captureScrollY: () -> Unit,
    private val onRequestDisallowIntercept: (Boolean) -> Unit
) {

    // 🌟 全局圆角参数调大，更现代
    private val CORNER_RADIUS = 20f

    fun shapeDrawable(
        fillColor: Int,
        cornerRadiusDp: Float = CORNER_RADIUS,
        strokeWidthDp: Float = 0f,
        strokeColor: Int = Color.TRANSPARENT,
        isOval: Boolean = false
    ): GradientDrawable = GradientDrawable().apply {
        shape = if (isOval) GradientDrawable.OVAL else GradientDrawable.RECTANGLE
        if (!isOval && cornerRadiusDp > 0f) cornerRadius = dp(cornerRadiusDp).toFloat()
        setColor(fillColor)
        if (strokeWidthDp > 0f) {
            setStroke(dp(strokeWidthDp).coerceAtLeast(1), strokeColor)
        }
    }

    fun marqueeText(
        text: CharSequence,
        textColor: Int,
        textSizeSp: Float,
        bold: Boolean = false,
        gravity: Int = Gravity.START or Gravity.CENTER_VERTICAL,
        lp: LinearLayout.LayoutParams? = null,
        pad: IntArray? = null
    ): TextView = TextView(context).apply {
        this.text = text
        setTextColor(textColor)
        textSize = textSizeSp
        if (bold) setTypeface(null, Typeface.BOLD)
        this.gravity = gravity
        setSingleLine(true)
        ellipsize = TextUtils.TruncateAt.MARQUEE
        marqueeRepeatLimit = -1
        isSelected = true
        isFocusable = true
        isFocusableInTouchMode = true
        if (lp != null) layoutParams = lp
        if (pad != null && pad.size == 4) setPadding(pad[0], pad[1], pad[2], pad[3])
    }

    fun buildMiniBall(
        accentColor: Int,
        onClickBall: (FrameLayout) -> Unit
    ): FrameLayout {
        val ball = TextView(context).apply {
            text = "✦"
            textSize = 16f // 缩小悬浮球文字
            gravity = Gravity.CENTER
            setTextColor(colorOf("#FDE047", "#FDE047"))
            setShadowLayer(6f, 0f, 0f, colorOf("#EAB308", "#EAB308"))
        }
        val wrap = FrameLayout(context).apply {
            background = shapeDrawable(Color.parseColor("#CC0F172A"), isOval = true)
            layoutParams = FrameLayout.LayoutParams(dp(42f), dp(42f)) // 缩小悬浮球尺寸为 42dp
        }
        wrap.addView(ball)
        playAppearAnimation(wrap)
        wrap.setOnClickListener { onClickBall(wrap) }
        return wrap
    }

    data class PanelViews(
        val root: LinearLayout,
        val titleText: TextView,
        val scrollView: ScrollView,
        val listContainer: LinearLayout
    )

    data class PanelTheme(
        val pageTitle: String,
        val currentPage: Int,
        val bgPanelColor: Int,
        val topBarColor: Int,
        val bottomBarColor: Int,
        val dividerColor: Int,
        val textMainColor: Int,
        val textSoftColor: Int,
        val accentColor: Int,
    )

    fun buildPanel(
        theme: PanelTheme,
        onRefresh: () -> Unit,
        onClose: () -> Unit,
        onSelectPage: (Int) -> Unit,
        attachDrag: (View) -> Unit
    ): PanelViews {
        val root = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = shapeDrawable(
                fillColor = theme.bgPanelColor,
                cornerRadiusDp = CORNER_RADIUS,
                strokeWidthDp = 1f,
                strokeColor = Color.parseColor("#38FFFFFF")
            )
            layoutParams = FrameLayout.LayoutParams(-1, -1)
        }

        val topBar = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(10f), dp(8f), dp(10f), dp(8f)) // 缩小 padding
            setBackgroundColor(theme.topBarColor)
        }
        val titleText = marqueeText(
            text = theme.pageTitle,
            textColor = theme.textMainColor,
            textSizeSp = 13f, // 缩小字体
            bold = true,
            lp = LinearLayout.LayoutParams(0, -2, 1f)
        )
        val btnRefresh = TextView(context).apply {
            text = "↻"
            textSize = 13f
            setTextColor(theme.accentColor)
            setPadding(dp(6f), dp(2f), dp(6f), dp(2f))
            setOnClickListener { onRefresh() }
        }
        val btnClose = TextView(context).apply {
            text = "✕"
            textSize = 13f
            setTextColor(theme.textMainColor)
            setPadding(dp(6f), dp(2f), dp(4f), dp(2f))
            setOnClickListener { onClose() }
        }
        topBar.addView(titleText)
        topBar.addView(btnRefresh)
        topBar.addView(btnClose)
        root.addView(topBar)
        attachDrag(topBar)

        root.addView(View(context).apply {
            setBackgroundColor(theme.dividerColor)
            layoutParams = LinearLayout.LayoutParams(-1, 1)
        })

        val scrollView = ScrollView(context).apply {
            layoutParams = LinearLayout.LayoutParams(-1, 0, 1f)
            isFillViewport = true
            overScrollMode = View.OVER_SCROLL_NEVER
        }
        val listContainer = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
        scrollView.addView(listContainer)
        root.addView(scrollView)

        val bottom = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(theme.bottomBarColor)
            layoutParams = LinearLayout.LayoutParams(-1, dp(40f)) // 缩小底栏高度
        }
        fun navItem(icon: String, label: String, targetPage: Int): LinearLayout {
            val active = theme.currentPage == targetPage
            val fg = if (active) theme.accentColor else theme.textSoftColor
            return LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER
                layoutParams = LinearLayout.LayoutParams(0, -1, 1f)
                setOnClickListener {
                    it.animate().scaleX(0.92f).scaleY(0.92f)
                        .setDuration(80)
                        .withEndAction {
                            it.animate().scaleX(1f).scaleY(1f)
                                .setInterpolator(OvershootInterpolator(1.6f))
                                .setDuration(140)
                                .start()
                        }.start()
                    onSelectPage(targetPage)
                }
                addView(TextView(context).apply {
                    text = icon
                    textSize = 13f
                    setTextColor(fg)
                    gravity = Gravity.CENTER
                })
                addView(TextView(context).apply {
                    text = label
                    textSize = 9f
                    setTextColor(fg)
                    gravity = Gravity.CENTER
                    setPadding(0, dp(1f), 0, 0)
                })
            }
        }
        bottom.addView(navItem("♪", "本地", 0))
        bottom.addView(navItem("✈", "App", 1))
        bottom.addView(navItem("⚙", "设置", 2))
        root.addView(bottom)

        return PanelViews(root, titleText, scrollView, listContainer)
    }

    fun buildAlphaSliderRow(
        panelAlpha: Float,
        textMainColor: Int,
        accentColor: Int,
        onPreviewAlpha: (Float) -> Unit,
        onCommitAlpha: (Float) -> Unit
    ): LinearLayout {
        val row = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(10f), dp(6f), dp(10f), dp(6f)) // 缩小 padding
        }
        val label = TextView(context).apply {
            text = "面板透明度 ${(panelAlpha * 100).toInt()}%"
            textSize = 12f
            setTextColor(textMainColor)
        }
        val seek = SeekBar(context).apply {
            max = 65
            progress = ((panelAlpha.coerceIn(0.35f, 1.0f) - 0.35f) * 100f).toInt()
            progressTintList = android.content.res.ColorStateList.valueOf(accentColor)
            thumbTintList = android.content.res.ColorStateList.valueOf(accentColor)
        }
        seek.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(sb: SeekBar?, progress: Int, fromUser: Boolean) {
                if (!fromUser) return
                val alpha = 0.35f + progress / 100f
                label.text = "面板透明度 ${(alpha * 100).toInt()}%"
                onPreviewAlpha(alpha)
            }
            override fun onStartTrackingTouch(sb: SeekBar?) {}
            override fun onStopTrackingTouch(sb: SeekBar?) {
                val alpha = 0.35f + (sb?.progress ?: 0) / 100f
                onCommitAlpha(alpha.coerceIn(0.35f, 1.0f))
            }
        })
        row.addView(label)
        row.addView(seek)
        return row
    }

    data class PlayerTheme(
        val songName: String,
        val model: String,
        val infoLine: String,
        val durationText: String,
        val speedText: String,
        val totalDurationMs: Long,
        val bgPanelColor: Int,
        val textMainColor: Int,
        val textSoftColor: Int,
        val accentColor: Int,
        val playBg: GradientDrawable,
        val pauseBg: GradientDrawable,
    )

    data class PlayerViews(
        val root: LinearLayout,
        val tvStatus: TextView,
        val tvNoteProgress: TextView,
        val tvTimeProgress: TextView,
        val seekBar: SeekBar,
        val btnPlayPause: Button,
        val tvSpeed: TextView
    )

    fun buildPlayer(
        theme: PlayerTheme,
        onJumpClick: () -> Unit,
        onSeekChanged: (Float, Boolean) -> Unit,
        onSeekStop: () -> Unit,
        onTogglePlay: () -> Unit,
        onSpeedStep: (Float) -> Unit,
        onClosePlayer: () -> Unit
    ): PlayerViews {
        val root = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = shapeDrawable(
                fillColor = theme.bgPanelColor,
                cornerRadiusDp = CORNER_RADIUS, // 使用大圆角
                strokeWidthDp = 1f,
                strokeColor = Color.parseColor("#38FFFFFF")
            )
            // 缩小整体 padding
            setPadding(dp(10f), dp(8f), dp(10f), dp(8f))
        }

        // --- 顶部：歌名 + 关闭 ---
        val header = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val titleView = marqueeText(
            text = buildTitleWithBlueModel(theme.songName, theme.model),
            textColor = theme.textMainColor,
            textSizeSp = 12.5f, // 缩小字号
            bold = true,
            lp = LinearLayout.LayoutParams(0, -2, 1f)
        )
        val btnClose = TextView(context).apply {
            text = "✕"
            textSize = 12f
            setTextColor(theme.textSoftColor)
            setPadding(dp(6f), dp(2f), dp(2f), dp(2f))
            setOnClickListener { onClosePlayer() }
        }
        header.addView(titleView)
        header.addView(btnClose)
        root.addView(header)

        // --- 信息行 ---
        val infoView = marqueeText(
            text = theme.infoLine,
            textColor = theme.textSoftColor,
            textSizeSp = 10f, // 缩小字号
            pad = intArrayOf(0, dp(1f), 0, dp(3f))
        )
        root.addView(infoView)

        // --- 状态行：状态 + 音符进度（点击跳转） ---
        val statusRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val tvStatus = marqueeText(
            text = "暂停  |  ${theme.speedText}",
            textColor = theme.accentColor,
            textSizeSp = 10f, // 缩小字号
            bold = true,
            lp = LinearLayout.LayoutParams(0, -2, 1f)
        )
        val tvNoteProgress = marqueeText(
            text = "0/0 音符 ↴",
            textColor = theme.textSoftColor,
            textSizeSp = 10f,
            gravity = Gravity.END or Gravity.CENTER_VERTICAL
        ).apply {
            setOnClickListener { onJumpClick() }
        }
        statusRow.addView(tvStatus)
        statusRow.addView(tvNoteProgress)
        root.addView(statusRow)

        // --- 时间进度 ---
        val tvTimeProgress = marqueeText(
            text = "0:00/0:00",
            textColor = theme.textSoftColor,
            textSizeSp = 9.5f,
            pad = intArrayOf(0, dp(1f), 0, dp(1f))
        )
        root.addView(tvTimeProgress)

        // --- SeekBar ---
        val seekBar = SeekBar(context).apply {
            max = if (theme.totalDurationMs > 0L) theme.totalDurationMs.toInt().coerceAtLeast(1) else 100
            progress = 0
            progressTintList = android.content.res.ColorStateList.valueOf(theme.accentColor)
            thumbTintList = android.content.res.ColorStateList.valueOf(theme.accentColor)
            // 缩小 SeekBar 高度
            layoutParams = LinearLayout.LayoutParams(-1, dp(24f))
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(sb: SeekBar?, progress: Int, fromUser: Boolean) {
                    onSeekChanged(progress.toFloat(), fromUser)
                }
                override fun onStartTrackingTouch(sb: SeekBar?) {}
                override fun onStopTrackingTouch(sb: SeekBar?) { onSeekStop() }
            })
        }
        root.addView(seekBar)

        // --- 控制行：倍速 - / 播放 / 倍速 + ---
        val controlRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(2f), 0, 0)
        }

        fun roundBtn(text: String, bg: GradientDrawable? = null, textColor: Int = theme.textMainColor): Button {
            return Button(context).apply {
                this.text = text
                textSize = 11.5f // 缩小按钮字号
                setTextColor(textColor)
                isAllCaps = false
                // 缩小按钮内边距
                setPadding(dp(10f), dp(2f), dp(10f), dp(2f))
                minHeight = 0
                minWidth = 0
                if (bg != null) background = bg
                else background = shapeDrawable(Color.parseColor("#331E293B"), cornerRadiusDp = 8f,
                    strokeWidthDp = 1f, strokeColor = Color.parseColor("#33FFFFFF"))
            }
        }

        val btnSpeedDown = roundBtn("−0.1x", textColor = theme.textSoftColor).apply {
            setOnClickListener { onSpeedStep(-0.1f) }
        }
        val tvSpeed = TextView(context).apply {
            text = theme.speedText
            textSize = 11f
            gravity = Gravity.CENTER
            setTextColor(theme.accentColor)
            layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
        }
        val btnPlayPause = roundBtn("▶", theme.playBg, Color.WHITE).apply {
            textSize = 13f
            setPadding(dp(14f), dp(2f), dp(14f), dp(2f))
            setOnClickListener { onTogglePlay() }
        }
        val btnSpeedUp = roundBtn("+0.1x", textColor = theme.textSoftColor).apply {
            setOnClickListener { onSpeedStep(0.1f) }
        }

        controlRow.addView(btnSpeedDown)
        controlRow.addView(Space(context).apply { layoutParams = LinearLayout.LayoutParams(dp(4f), 1) })
        controlRow.addView(btnPlayPause)
        controlRow.addView(Space(context).apply { layoutParams = LinearLayout.LayoutParams(dp(4f), 1) })
        controlRow.addView(btnSpeedUp)
        controlRow.addView(tvSpeed)
        root.addView(controlRow)

        playAppearAnimation(root)
        return PlayerViews(root, tvStatus, tvNoteProgress, tvTimeProgress, seekBar, btnPlayPause, tvSpeed)
    }
}
