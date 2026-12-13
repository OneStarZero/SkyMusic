package com.skymusic

import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.text.TextUtils
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.animation.OvershootInterpolator
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.Space
import android.widget.TextView

internal class FloatingWindowUiBuilder(
    private val context: Context,
    private val dp: (Float) -> Int,
    private val colorOf: (String, String) -> Int,
    private val playAppearAnimation: (View) -> Unit,
    private val buildTitleWithBlueModel: (String, String) -> CharSequence,
    private val captureScrollY: () -> Unit,
    private val onRequestDisallowIntercept: (Boolean) -> Unit
) {
    private val panelBgRadius = 18f
    private val buttonRadius = 12f
    private val miniBallRadius = 22f

    fun shapeDrawable(
        fillColor: Int,
        cornerRadiusDp: Float = buttonRadius,
        strokeWidthDp: Float = 0f,
        strokeColor: Int = Color.TRANSPARENT,
        isOval: Boolean = false
    ): GradientDrawable = GradientDrawable().apply {
        shape = if (isOval) GradientDrawable.OVAL else GradientDrawable.RECTANGLE
        if (!isOval && cornerRadiusDp > 0f) cornerRadius = dp(cornerRadiusDp).toFloat()
        setColor(fillColor)
        if (strokeWidthDp > 0f) setStroke(dp(strokeWidthDp).coerceAtLeast(1), strokeColor)
    }

    fun marqueeText(
        text: CharSequence, textColor: Int, textSizeSp: Float,
        bold: Boolean = false, gravity: Int = Gravity.START or Gravity.CENTER_VERTICAL,
        lp: LinearLayout.LayoutParams? = null, pad: IntArray? = null
    ): TextView = TextView(context).apply {
        this.text = text; setTextColor(textColor); textSize = textSizeSp
        if (bold) setTypeface(null, Typeface.BOLD)
        this.gravity = gravity; setSingleLine(true)
        ellipsize = TextUtils.TruncateAt.MARQUEE; marqueeRepeatLimit = -1
        isSelected = true; isFocusable = true; isFocusableInTouchMode = true
        if (lp != null) layoutParams = lp
        if (pad != null && pad.size == 4) setPadding(pad[0], pad[1], pad[2], pad[3])
    }

    fun buildMiniBall(accentColor: Int, onClickBall: (FrameLayout) -> Unit): FrameLayout {
        val ball = TextView(context).apply {
            text = "✦"; textSize = 22f; gravity = Gravity.CENTER
            setTextColor(colorOf("#FDE047", "#FDE047"))
            setShadowLayer(8f, 0f, 0f, colorOf("#EAB308", "#EAB308"))
        }
        val wrap = FrameLayout(context).apply {
            background = shapeDrawable(Color.parseColor("#CC0F172A"), isOval = true)
            layoutParams = FrameLayout.LayoutParams(-1, -1)
            clipToOutline = true
        }
        wrap.addView(ball); playAppearAnimation(wrap)
        wrap.setOnClickListener { onClickBall(wrap) }
        return wrap
    }

    data class PanelViews(val root: LinearLayout, val titleText: TextView, val scrollView: ScrollView, val listContainer: LinearLayout)
    data class PanelTheme(
        val pageTitle: String, val currentPage: Int,
        val bgPanelColor: Int, val topBarColor: Int, val bottomBarColor: Int,
        val dividerColor: Int, val textMainColor: Int, val textSoftColor: Int, val accentColor: Int
    )

    fun buildPanel(
        theme: PanelTheme, onRefresh: () -> Unit, onClose: () -> Unit,
        onSelectPage: (Int) -> Unit, attachDrag: (View) -> Unit
    ): PanelViews {
        val root = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = shapeDrawable(theme.bgPanelColor, cornerRadiusDp = panelBgRadius, strokeWidthDp = 1f, strokeColor = Color.parseColor("#38FFFFFF"))
            clipToOutline = true; layoutParams = FrameLayout.LayoutParams(-1, -1)
        }

        val topBar = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(14f), dp(10f), dp(10f), dp(10f)); background = shapeDrawable(theme.topBarColor)
        }
        val titleText = marqueeText(theme.pageTitle, theme.textMainColor, 14.5f, true, lp = LinearLayout.LayoutParams(0, -2, 1f))
        val btnRefresh = TextView(context).apply {
            text = "↻"; textSize = 15f; setTextColor(theme.accentColor)
            setPadding(dp(8f), dp(2f), dp(8f), dp(2f)); setOnClickListener { onRefresh() }
        }
        val btnClose = TextView(context).apply {
            text = "✕"; textSize = 15f; setTextColor(theme.textMainColor)
            setPadding(dp(8f), dp(2f), dp(4f), dp(2f)); setOnClickListener { onClose() }
        }
        topBar.addView(titleText); topBar.addView(btnRefresh); topBar.addView(btnClose)
        root.addView(topBar); attachDrag(topBar)

        root.addView(View(context).apply { setBackgroundColor(theme.dividerColor); layoutParams = LinearLayout.LayoutParams(-1, 1) })

        val scrollView = ScrollView(context).apply {
            layoutParams = LinearLayout.LayoutParams(-1, 0, 1f)
            isFillViewport = true; overScrollMode = View.OVER_SCROLL_NEVER
        }
        val listContainer = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
        scrollView.addView(listContainer); root.addView(scrollView)

        val bottom = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL; background = shapeDrawable(theme.bottomBarColor)
            layoutParams = LinearLayout.LayoutParams(-1, dp(48f))
        }
        fun navItem(icon: String, label: String, targetPage: Int): LinearLayout {
            val active = theme.currentPage == targetPage
            val fg = if (active) theme.accentColor else theme.textSoftColor
            return LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER
                layoutParams = LinearLayout.LayoutParams(0, -1, 1f)
                setOnClickListener {
                    it.animate().scaleX(0.92f).scaleY(0.92f).setDuration(70).withEndAction {
                        it.animate().scaleX(1f).scaleY(1f).setInterpolator(OvershootInterpolator(1.5f)).setDuration(120).start()
                    }.start()
                    onSelectPage(targetPage)
                }
                addView(TextView(context).apply { text = icon; textSize = 16f; setTextColor(fg); gravity = Gravity.CENTER })
                addView(TextView(context).apply { text = label; textSize = 10.5f; if (active) setTypeface(null, Typeface.BOLD); setTextColor(fg); gravity = Gravity.CENTER })
            }
        }
        bottom.addView(navItem("♩", "本地", 0))
        bottom.addView(navItem("✈", "发送", 1))
        bottom.addView(navItem("⚙", "设置", 2))
        root.addView(bottom)

        playAppearAnimation(root)
        return PanelViews(root, titleText, scrollView, listContainer)
    }

    fun buildSpeedSliderRow(
        defaultSpeed: Float, textMainColor: Int, accentColor: Int,
        onPreviewSpeed: (Float) -> Unit, onCommitSpeed: (Float) -> Unit
    ): LinearLayout {
        val row = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(12f), dp(8f), dp(12f), dp(8f)) }
        val top = LinearLayout(context).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        val tvVal = TextView(context).apply { text = FloatingWindowHelpers.formatSpeed(defaultSpeed); setTextColor(accentColor); textSize = 12f; setSingleLine(true) }
        top.addView(marqueeText("默认倍速", textMainColor, 13.5f, lp = LinearLayout.LayoutParams(0, -2, 1f)))
        top.addView(tvVal); row.addView(top)

        val sb = SeekBar(context).apply {
            max = 25; progress = ((defaultSpeed - 0.5f) / 0.1f).toInt().coerceIn(0, 25)
            layoutParams = LinearLayout.LayoutParams(-1, dp(22f)).apply { topMargin = dp(4f) }
            setOnTouchListener { _, event ->
                when (event.action) {
                    MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE -> { captureScrollY(); onRequestDisallowIntercept(true) }
                    MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> onRequestDisallowIntercept(false)
                }
                false
            }
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(seekBar: SeekBar?, p: Int, fromUser: Boolean) {
                    if (!fromUser) return
                    val newSpeed = FloatingWindowHelpers.roundSpeed(0.5f + p * 0.1f)
                    tvVal.text = FloatingWindowHelpers.formatSpeed(newSpeed)
                    onPreviewSpeed(newSpeed)
                }
                override fun onStartTrackingTouch(seekBar: SeekBar?) { captureScrollY() }
                override fun onStopTrackingTouch(seekBar: SeekBar?) {
                    val p = seekBar?.progress ?: return
                    val newSpeed = FloatingWindowHelpers.roundSpeed(0.5f + p * 0.1f)
                    onCommitSpeed(newSpeed)
                }
            })
        }
        row.addView(sb)
        return row
    }

    fun buildAlphaSliderRow(
        panelAlpha: Float, textMainColor: Int, accentColor: Int,
        onPreviewAlpha: (Float) -> Unit, onCommitAlpha: (Float) -> Unit
    ): LinearLayout {
        val row = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(12f), dp(8f), dp(12f), dp(8f)) }
        val top = LinearLayout(context).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        val pct = (panelAlpha * 100f).toInt().coerceIn(35, 100)
        val tvVal = TextView(context).apply { text = "$pct%"; setTextColor(accentColor); textSize = 12f; setSingleLine(true) }
        top.addView(marqueeText("悬浮窗透明度", textMainColor, 13.5f, lp = LinearLayout.LayoutParams(0, -2, 1f)))
        top.addView(tvVal); row.addView(top)

        val sb = SeekBar(context).apply {
            max = 65; progress = (pct - 35).coerceIn(0, 65)
            layoutParams = LinearLayout.LayoutParams(-1, dp(22f)).apply { topMargin = dp(4f) }
            setOnTouchListener { _, event ->
                when (event.action) {
                    MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE -> { captureScrollY(); onRequestDisallowIntercept(true) }
                    MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> onRequestDisallowIntercept(false)
                }
                false
            }
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(seekBar: SeekBar?, p: Int, fromUser: Boolean) {
                    if (!fromUser) return
                    val currentPct = (35 + p).coerceIn(35, 100)
                    tvVal.text = "$currentPct%"
                    onPreviewAlpha(currentPct / 100f)
                }
                override fun onStartTrackingTouch(seekBar: SeekBar?) { captureScrollY() }
                override fun onStopTrackingTouch(seekBar: SeekBar?) {
                    val p = seekBar?.progress ?: return
                    val currentPct = (35 + p).coerceIn(35, 100)
                    tvVal.text = "$currentPct%"
                    onCommitAlpha(currentPct / 100f)
                }
            })
        }
        row.addView(sb)
        return row
    }

    data class PlayerViews(val root: LinearLayout, val tvStatus: TextView, val tvNoteProgress: TextView, val tvTimeProgress: TextView, val seekBar: SeekBar, val btnPlayPause: Button, val tvSpeed: TextView)
    data class PlayerTheme(
        val songName: String, val model: String, val infoLine: String,
        val durationText: String, val speedText: String, val totalDurationMs: Long,
        val bgPanelColor: Int, val textMainColor: Int, val textSoftColor: Int, val accentColor: Int,
        val playBg: GradientDrawable, val pauseBg: GradientDrawable
    )

    fun buildPlayer(
        theme: PlayerTheme, onJumpClick: () -> Unit,
        onSeekChanged: (Float, Boolean) -> Unit, onSeekStop: () -> Unit,
        onTogglePlay: () -> Unit, onSpeedStep: (Float) -> Unit, onClosePlayer: () -> Unit
    ): PlayerViews {
        val layout = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = theme.bgPanelColor.let { GradientDrawable().apply { setColor(it); cornerRadius = dp(18f).toFloat() } }
            clipToOutline = true
            setPadding(dp(12f), dp(8f), dp(12f), dp(8f))
            layoutParams = FrameLayout.LayoutParams(-1, -1)
        }

        // 顶部标题栏
        layout.addView(marqueeText(buildTitleWithBlueModel(theme.songName, theme.model), theme.textMainColor, 14f, bold = true, pad = intArrayOf(0, dp(2f), 0, dp(2f))))
        
        val infoRow = LinearLayout(context).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(0, 0, 0, dp(4f)) }
        infoRow.addView(marqueeText(theme.infoLine, theme.textSoftColor, 10.5f, lp = LinearLayout.LayoutParams(0, -2, 1f)))
        
        // 快捷跳转按钮
        val btnJump = TextView(context).apply {
            text = "↴"
            setTextColor(theme.accentColor)
            textSize = 14f
            setPadding(dp(6f), dp(2f), dp(6f), dp(2f))
            background = shapeDrawable(theme.bgPanelColor, cornerRadiusDp = 6f)
            setOnClickListener { onJumpClick() }
        }
        infoRow.addView(btnJump)
        layout.addView(infoRow)

        // 进度条与时间
        val progressBox = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL; setPadding(0, dp(2f), 0, dp(4f)) }
        val seekBar = SeekBar(context).apply {
            max = if (theme.totalDurationMs > 0L) theme.totalDurationMs.toInt().coerceAtLeast(1) else 100
            layoutParams = LinearLayout.LayoutParams(-1, dp(20f))
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(sb: SeekBar?, p: Int, fromUser: Boolean) { onSeekChanged(p.toFloat(), fromUser) }
                override fun onStartTrackingTouch(sb: SeekBar?) {}
                override fun onStopTrackingTouch(sb: SeekBar?) { onSeekStop() }
            })
        }
        progressBox.addView(seekBar)
        
        val timeRow = LinearLayout(context).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        val tvTimeProgress = TextView(context).apply { text = "0:00 / ${theme.durationText}"; setTextColor(theme.textSoftColor); textSize = 10f; setSingleLine(true) }
        val tvNoteProgress = TextView(context).apply {
            setTextColor(theme.accentColor); textSize = 11f; setTypeface(null, Typeface.BOLD)
            text = "0 音符"
            setOnClickListener { onJumpClick() }
        }
        timeRow.addView(tvTimeProgress, LinearLayout.LayoutParams(0, -2, 1f))
        timeRow.addView(tvNoteProgress)
        progressBox.addView(timeRow)
        layout.addView(progressBox)

        // 底部控制舱
        val row = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            layoutParams = LinearLayout.LayoutParams(-1, dp(36f)).apply { topMargin = dp(4f) }
        }

        // 播放键
        val btnPlayPause = Button(context).apply {
            text = "▶"; textSize = 14f; setTextColor(Color.WHITE); background = theme.playBg
            setOnClickListener { onTogglePlay() }
            layoutParams = LinearLayout.LayoutParams(0, -1, 0.8f)
        }
        row.addView(btnPlayPause)

        // 速度胶囊
        fun speedStepBtn(symbol: String, delta: Float): TextView = TextView(context).apply {
            text = symbol; textSize = 16f; setTypeface(null, Typeface.BOLD); setTextColor(theme.textMainColor); gravity = Gravity.CENTER
            setOnClickListener { onSpeedStep(delta) }
        }
        val speedBox = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            background = shapeDrawable(Color.parseColor("#55090D16"), cornerRadiusDp = 12f, strokeWidthDp = 1f, strokeColor = Color.parseColor("#2BFFFFFF"))
            layoutParams = LinearLayout.LayoutParams(0, -1, 1.8f).apply { leftMargin = dp(8f); rightMargin = dp(8f) }
        }
        val tvSpeed = marqueeText(theme.speedText, theme.accentColor, 12f, true, Gravity.CENTER)
        speedBox.addView(speedStepBtn("−", -0.1f), LinearLayout.LayoutParams(dp(32f), -1))
        speedBox.addView(tvSpeed, LinearLayout.LayoutParams(0, -2, 1f))
        speedBox.addView(speedStepBtn("+", 0.1f), LinearLayout.LayoutParams(dp(32f), -1))
        row.addView(speedBox)

        // 关闭键
        val btnClose = TextView(context).apply {
            text = "×"; textSize = 18f; setTextColor(theme.textMainColor); gravity = Gravity.CENTER
            setOnClickListener { onClosePlayer() }
            layoutParams = LinearLayout.LayoutParams(dp(32f), -1)
            background = shapeDrawable(Color.parseColor("#22FFFFFF"), cornerRadiusDp = 12f)
        }
        row.addView(btnClose)
        
        layout.addView(row)
        playAppearAnimation(layout)
        return PlayerViews(layout, tvStatus = TextView(context), tvNoteProgress, tvTimeProgress, seekBar, btnPlayPause, tvSpeed)
    }
}