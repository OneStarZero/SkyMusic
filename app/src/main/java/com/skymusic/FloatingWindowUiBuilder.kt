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

    fun shapeDrawable(
        fillColor: Int,
        cornerRadiusDp: Float = 0f,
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
            textSize = 20f
            gravity = Gravity.CENTER
            setTextColor(colorOf("#FDE047", "#FDE047"))
            setShadowLayer(6f, 0f, 0f, colorOf("#EAB308", "#EAB308"))
        }
        val wrap = FrameLayout(context).apply {
            background = shapeDrawable(Color.parseColor("#CC0F172A"), isOval = true)
            layoutParams = FrameLayout.LayoutParams(-1, -1)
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
                cornerRadiusDp = 14f,
                strokeWidthDp = 1f,
                strokeColor = Color.parseColor("#38FFFFFF")
            )
            layoutParams = FrameLayout.LayoutParams(-1, -1)
        }

        val topBar = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(12f), dp(9f), dp(10f), dp(9f))
            setBackgroundColor(theme.topBarColor)
        }
        val titleText = marqueeText(
            text = theme.pageTitle,
            textColor = theme.textMainColor,
            textSizeSp = 14.5f,
            bold = true,
            lp = LinearLayout.LayoutParams(0, -2, 1f)
        )
        val btnRefresh = TextView(context).apply {
            text = "↻"
            textSize = 15f
            setTextColor(theme.accentColor)
            setPadding(dp(8f), dp(2f), dp(8f), dp(2f))
            setOnClickListener { onRefresh() }
        }
        val btnClose = TextView(context).apply {
            text = "✕"
            textSize = 15f
            setTextColor(theme.textMainColor)
            setPadding(dp(8f), dp(2f), dp(4f), dp(2f))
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
            layoutParams = LinearLayout.LayoutParams(-1, dp(46f))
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
                    textSize = 15f
                    setTextColor(fg)
                    gravity = Gravity.CENTER
                })
                addView(TextView(context).apply {
                    text = label
                    textSize = 10f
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

    // ============================ 设置页：透明度滑杆 ============================

    fun buildAlphaSliderRow(
        panelAlpha: Float,
        textMainColor: Int,
        accentColor: Int,
        onPreviewAlpha: (Float) -> Unit,
        onCommitAlpha: (Float) -> Unit
    ): LinearLayout {
        val row = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(12f), dp(8f), dp(12f), dp(8f))
        }
        val label = TextView(context).apply {
            text = "面板透明度 ${(panelAlpha * 100).toInt()}%"
            textSize = 13f
            setTextColor(textMainColor)
        }
        val seek = SeekBar(context).apply {
            max = 65 // 35% ~ 100%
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

    // ============================ 播放器面板 ============================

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
                cornerRadiusDp = 14f,
                strokeWidthDp = 1f,
                strokeColor = Color.parseColor("#38FFFFFF")
            )
            setPadding(dp(12f), dp(10f), dp(12f), dp(10f))
        }

        // --- 顶部：歌名 + 关闭 ---
        val header = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val titleView = marqueeText(
            text = buildTitleWithBlueModel(theme.songName, theme.model),
            textColor = theme.textMainColor,
            textSizeSp = 13.5f,
            bold = true,
            lp = LinearLayout.LayoutParams(0, -2, 1f)
        )
        val btnClose = TextView(context).apply {
            text = "✕"
            textSize = 14f
            setTextColor(theme.textSoftColor)
            setPadding(dp(8f), dp(2f), dp(2f), dp(2f))
            setOnClickListener { onClosePlayer() }
        }
        header.addView(titleView)
        header.addView(btnClose)
        root.addView(header)

        // --- 信息行 ---
        val infoView = marqueeText(
            text = theme.infoLine,
            textColor = theme.textSoftColor,
            textSizeSp = 11f,
            pad = intArrayOf(0, dp(2f), 0, dp(4f))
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
            textSizeSp = 11.5f,
            bold = true,
            lp = LinearLayout.LayoutParams(0, -2, 1f)
        )
        val tvNoteProgress = marqueeText(
            text = "0/0 音符 ↴",
            textColor = theme.textSoftColor,
            textSizeSp = 11f,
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
            textSizeSp = 10.5f,
            pad = intArrayOf(0, dp(2f), 0, dp(2f))
        )
        root.addView(tvTimeProgress)

        // --- SeekBar ---
        val seekBar = SeekBar(context).apply {
            max = if (theme.totalDurationMs > 0L) theme.totalDurationMs.toInt().coerceAtLeast(1) else 100
            progress = 0
            progressTintList = android.content.res.ColorStateList.valueOf(theme.accentColor)
            thumbTintList = android.content.res.ColorStateList.valueOf(theme.accentColor)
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
            setPadding(0, dp(4f), 0, 0)
        }

        fun roundBtn(text: String, bg: GradientDrawable? = null, textColor: Int = theme.textMainColor): Button {
            return Button(context).apply {
                this.text = text
                textSize = 13f
                setTextColor(textColor)
                isAllCaps = false
                setPadding(dp(14f), dp(4f), dp(14f), dp(4f))
                if (bg != null) background = bg
                else background = shapeDrawable(Color.parseColor("#331E293B"), cornerRadiusDp = 6f,
                    strokeWidthDp = 1f, strokeColor = Color.parseColor("#33FFFFFF"))
            }
        }

        val btnSpeedDown = roundBtn("−0.1x", textColor = theme.textSoftColor).apply {
            setOnClickListener { onSpeedStep(-0.1f) }
        }
        val tvSpeed = TextView(context).apply {
            text = theme.speedText
            textSize = 12f
            gravity = Gravity.CENTER
            setTextColor(theme.accentColor)
            layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
        }
        val btnPlayPause = roundBtn("▶", theme.playBg, Color.WHITE).apply {
            textSize = 15f
            setPadding(dp(18f), dp(4f), dp(18f), dp(4f))
            setOnClickListener { onTogglePlay() }
        }
        val btnSpeedUp = roundBtn("+0.1x", textColor = theme.textSoftColor).apply {
            setOnClickListener { onSpeedStep(0.1f) }
        }

        controlRow.addView(btnSpeedDown)
        controlRow.addView(Space(context).apply { layoutParams = LinearLayout.LayoutParams(dp(6f), 1) })
        controlRow.addView(btnPlayPause)
        controlRow.addView(Space(context).apply { layoutParams = LinearLayout.LayoutParams(dp(6f), 1) })
        controlRow.addView(btnSpeedUp)
        controlRow.addView(tvSpeed)
        root.addView(controlRow)

        playAppearAnimation(root)
        return PlayerViews(root, tvStatus, tvNoteProgress, tvTimeProgress, seekBar, btnPlayPause, tvSpeed)
    }
}