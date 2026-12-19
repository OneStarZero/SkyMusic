@file:Suppress("DEPRECATION", "UNUSED_PARAMETER", "UNUSED_VARIABLE", "UNUSED_EXPRESSION")
package com.skymusic




import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.text.TextUtils
import android.view.Gravity
import android.view.View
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

    data class PanelTheme(
        val pageTitle: String,
        val currentPage: Int,
        val bgPanelColor: Int,
        val topBarColor: Int,
        val bottomBarColor: Int,
        val dividerColor: Int,
        val textMainColor: Int,
        val textSoftColor: Int,
        val accentColor: Int
    )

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
        val pauseBg: GradientDrawable
    )

    data class PanelViews(
        val root: LinearLayout,
        val titleText: TextView,
        val scrollView: ScrollView,
        val listContainer: LinearLayout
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

    // ============ 主页面同款深空蓝玻璃体系 ============
    private val bgBase = colorOf("#0B1120", "#0B1120")
    private val bgCard = colorOf("#1E293B", "#1E293B")
    private val bgRaised = colorOf("#233044", "#233044")
    private val bgChip = colorOf("#1A7DD3FC", "#1A7DD3FC")
    private val textMain = colorOf("#F8FAFC", "#F8FAFC")
    private val textSub = colorOf("#CBD5E1", "#CBD5E1")
    private val textWeak = colorOf("#94A3B8", "#94A3B8")
    private val cloudBlue = colorOf("#7DD3FC", "#7DD3FC")
    private val starGold = colorOf("#FDE047", "#FDE047")
    private val patina = colorOf("#34D399", "#34D399")
    private val vermilion = colorOf("#F87171", "#F87171")
    private val hairline = colorOf("#26FFFFFF", "#26FFFFFF")
    private val hairSoft = colorOf("#14FFFFFF", "#14FFFFFF")

    fun shapeDrawable(
        fillColor: Int,
        strokeWidthDp: Float = 0f,
        strokeColor: Int = Color.TRANSPARENT,
        cornerRadiusDp: Float = 10f,
        isOval: Boolean = false
    ): GradientDrawable {
        return GradientDrawable().apply {
            shape = if (isOval) GradientDrawable.OVAL else GradientDrawable.RECTANGLE
            setColor(fillColor)
            if (!isOval) cornerRadius = dp(cornerRadiusDp).toFloat()
            if (strokeWidthDp > 0f) setStroke(dp(strokeWidthDp), strokeColor)
        }
    }

    fun marqueeText(
        text: CharSequence,
        color: Int,
        sizeSp: Float,
        bold: Boolean = false,
        mono: Boolean = false,
        pad: IntArray = intArrayOf(0, 0, 0, 0)
    ): TextView {
        return TextView(context).apply {
            this.text = text
            setTextColor(color)
            textSize = sizeSp
            typeface = if (mono)
                Typeface.create("monospace", if (bold) Typeface.BOLD else Typeface.NORMAL)
            else
                Typeface.create("sans-serif", if (bold) Typeface.BOLD else Typeface.NORMAL)
            setSingleLine(true)
            ellipsize = TextUtils.TruncateAt.MARQUEE
            marqueeRepeatLimit = -1
            isSelected = true
            setPadding(pad[0], pad[1], pad[2], pad[3])
        }
    }

    @Suppress("UNUSED_PARAMETER")
    fun buildMiniBall(accent: Int, onClick: (View) -> Unit): FrameLayout {
        return FrameLayout(context).apply {
            background = shapeDrawable(bgRaised, 1f, hairline, 999f, isOval = true)
            val tv = TextView(context).apply {
                text = "✦"
                textSize = 17f
                setTextColor(starGold)
                gravity = Gravity.CENTER
            }
            addView(tv, FrameLayout.LayoutParams(-1, -1))
            setOnClickListener(onClick)
        }
    }

    fun buildPanel(
        theme: PanelTheme,
        onRefresh: () -> Unit,
        onClose: () -> Unit,
        onSelectPage: (Int) -> Unit,
        attachDrag: (View) -> Unit
    ): PanelViews {
        val root = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = shapeDrawable(bgBase, 1f, hairline, 12f)
            clipToOutline = true
        }

        val topBar = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(12f), dp(8f), dp(6f), dp(8f))
            setBackgroundColor(bgCard)
            attachDrag(this)
        }
        val titleCol = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
        }
        titleCol.addView(TextView(context).apply {
            text = theme.pageTitle
            setTextColor(textMain)
            textSize = 13f
            typeface = Typeface.create("sans-serif", Typeface.BOLD)
        })
        titleCol.addView(TextView(context).apply {
            text = "SKYMUSIC · ONE STAR"
            setTextColor(textWeak)
            textSize = 9f
            typeface = Typeface.create("monospace", Typeface.NORMAL)
            letterSpacing = 0.06f
        })
        topBar.addView(titleCol)

        fun topIcon(t: String, click: () -> Unit) = TextView(context).apply {
            text = t
            textSize = 15f
            setTextColor(textSub)
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(dp(30f), dp(30f))
            setOnClickListener { click() }
        }
        topBar.addView(topIcon("↻") { onRefresh() })
        topBar.addView(topIcon("×") { onClose() })
        root.addView(topBar, LinearLayout.LayoutParams(-1, -2))

        root.addView(View(context).apply {
            setBackgroundColor(hairSoft)
            layoutParams = LinearLayout.LayoutParams(-1, 1)
        })

        val scroll = ScrollView(context).apply {
            isVerticalScrollBarEnabled = false
            overScrollMode = View.OVER_SCROLL_NEVER
            layoutParams = LinearLayout.LayoutParams(-1, 0, 1f)
            setOnTouchListener { _, _ -> onRequestDisallowIntercept(false); false }
        }
        val list = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(6f), dp(6f), dp(6f), dp(6f))
        }
        scroll.addView(list, FrameLayout.LayoutParams(-1, -2))
        root.addView(scroll)

        root.addView(View(context).apply {
            setBackgroundColor(hairSoft)
            layoutParams = LinearLayout.LayoutParams(-1, 1)
        })
        val bottomBar = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(bgCard)
            setPadding(dp(6f), dp(6f), dp(6f), dp(6f))
        }
        val tabs = listOf("♩ 本地" to 0, "↗ 发送" to 1, "⚙ 设置" to 2)
        tabs.forEach { (label, idx) ->
            val active = idx == theme.currentPage
            val tab = LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER
                setPadding(dp(6f), dp(7f), dp(6f), dp(7f))
                background = if (active) shapeDrawable(bgRaised, 1f, hairline, 8f) else null
                setOnClickListener { onSelectPage(idx) }
            }
            tab.addView(TextView(context).apply {
                text = label
                textSize = 11f
                setTextColor(if (active) starGold else textWeak)
                typeface = Typeface.create("sans-serif", if (active) Typeface.BOLD else Typeface.NORMAL)
            })
            bottomBar.addView(tab, LinearLayout.LayoutParams(0, -2, 1f))
        }
        root.addView(bottomBar, LinearLayout.LayoutParams(-1, -2))

        return PanelViews(root, titleCol.getChildAt(0) as TextView, scroll, list)
    }

    @Suppress("UNUSED_PARAMETER")
    fun buildSpeedSliderRow(
        defaultSpeed: Float,
        textMainColor: Int,
        accentColor: Int,
        onPreviewSpeed: (Float) -> Unit,
        onCommitSpeed: (Float) -> Unit
    ): LinearLayout {
        return LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(12f), dp(8f), dp(12f), dp(8f))

            val top = LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
            }
            top.addView(TextView(context).apply {
                text = "默认速度"
                setTextColor(textSub)
                textSize = 12f
            }, LinearLayout.LayoutParams(0, -2, 1f))
            val valueTv = TextView(context).apply {
                text = FloatingWindowHelpers.formatSpeed(defaultSpeed)
                setTextColor(starGold)
                textSize = 12f
                typeface = Typeface.create("monospace", Typeface.BOLD)
            }
            top.addView(valueTv)
            addView(top)

            val sb = SeekBar(context).apply {
                max = 45
                progress = ((defaultSpeed - 0.5f) * 10).toInt().coerceIn(0, 45)
                setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                    override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                        if (fromUser) {
                            val s = FloatingWindowHelpers.roundSpeed(0.5f + progress / 10f)
                            valueTv.text = FloatingWindowHelpers.formatSpeed(s)
                            onPreviewSpeed(s)
                        }
                    }
                    override fun onStartTrackingTouch(seekBar: SeekBar?) {}
                    override fun onStopTrackingTouch(seekBar: SeekBar?) {
                        val s = FloatingWindowHelpers.roundSpeed(0.5f + (seekBar?.progress ?: 5) / 10f)
                        valueTv.text = FloatingWindowHelpers.formatSpeed(s)
                        onCommitSpeed(s)
                    }
                })
            }
            addView(sb, LinearLayout.LayoutParams(-1, -2))
        }
    }

    @Suppress("UNUSED_PARAMETER")
    fun buildAlphaSliderRow(
        panelAlpha: Float,
        textMainColor: Int,
        accentColor: Int,
        onPreviewAlpha: (Float) -> Unit,
        onCommitAlpha: (Float) -> Unit
    ): LinearLayout {
        return LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(12f), dp(8f), dp(12f), dp(8f))

            val top = LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
            }
            top.addView(TextView(context).apply {
                text = "面板不透明度"
                setTextColor(textSub)
                textSize = 12f
            }, LinearLayout.LayoutParams(0, -2, 1f))
            val valueTv = TextView(context).apply {
                text = "${(panelAlpha * 100).toInt()}%"
                setTextColor(starGold)
                textSize = 12f
                typeface = Typeface.create("monospace", Typeface.BOLD)
            }
            top.addView(valueTv)
            addView(top)

            val sb = SeekBar(context).apply {
                max = 40
                progress = (((panelAlpha.coerceIn(0.60f, 1.0f) - 0.60f) / 0.01f).toInt()).coerceIn(0, 40)
                setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                    override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                        if (fromUser) {
                            val a = 0.60f + progress * 0.01f
                            valueTv.text = "${(a * 100).toInt()}%"
                            onPreviewAlpha(a)
                        }
                    }
                    override fun onStartTrackingTouch(seekBar: SeekBar?) {}
                    override fun onStopTrackingTouch(seekBar: SeekBar?) {
                        val a = 0.60f + (seekBar?.progress ?: 0) * 0.01f
                        valueTv.text = "${(a * 100).toInt()}%"
                        onCommitAlpha(a)
                    }
                })
            }
            addView(sb, LinearLayout.LayoutParams(-1, -2))
        }
    }

    // ============ 极致紧凑播放器 ============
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
            background = shapeDrawable(bgBase, 1f, hairline, 12f)
            clipToOutline = true
            setPadding(dp(10f), dp(8f), dp(10f), dp(8f))
        }

        // 1. 标题行：歌名 + 模型 + 唯一关闭
        val header = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val pureName = if (theme.songName.contains(" || "))
            theme.songName.substringBefore(" || ").trim() else theme.songName.trim()
        val modelName = theme.model.ifBlank {
            if (theme.songName.contains(" || ")) theme.songName.substringAfter(" || ").trim() else ""
        }
        val titleTv = TextView(context).apply {
            text = if (modelName.isNotBlank()) "$pureName · $modelName" else pureName.ifBlank { "未命名谱面" }
            setTextColor(textMain)
            textSize = 13f
            typeface = Typeface.create("sans-serif", Typeface.BOLD)
            setSingleLine(true)
            ellipsize = TextUtils.TruncateAt.END
        }
        header.addView(titleTv, LinearLayout.LayoutParams(0, -2, 1f))

        val closeBtn = TextView(context).apply {
            text = "×"
            textSize = 16f
            setTextColor(textWeak)
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(dp(26f), dp(26f))
            setOnClickListener { onClosePlayer() }
        }
        header.addView(closeBtn)
        root.addView(header)

        // 2. 紧凑状态/时间行
        val metaRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(2f), 0, 0)
        }
        val tvStatus = TextView(context).apply {
            text = "▶ 暂停  |  ${theme.speedText}"
            setTextColor(starGold)
            textSize = 10f
            typeface = Typeface.create("monospace", Typeface.NORMAL)
        }
        metaRow.addView(tvStatus, LinearLayout.LayoutParams(0, -2, 1f))

        val tvTime = TextView(context).apply {
            text = "0:00 / ${theme.durationText}"
            setTextColor(textWeak)
            textSize = 10f
            typeface = Typeface.create("monospace", Typeface.NORMAL)
        }
        metaRow.addView(tvTime)
        root.addView(metaRow)

        // 3. 进度条
        val seek = SeekBar(context).apply {
            max = 100
            progress = 0
            setPadding(0, dp(2f), 0, dp(2f))
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                    onSeekChanged(progress.toFloat(), fromUser)
                }
                override fun onStartTrackingTouch(seekBar: SeekBar?) {}
                override fun onStopTrackingTouch(seekBar: SeekBar?) { onSeekStop() }
            })
        }
        root.addView(seek, LinearLayout.LayoutParams(-1, -2))

        // 4. 控制行：音符进度 chip + 速度 − / 播放 / +
        val ctrl = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(4f), 0, 0)
        }

        val tvNote = TextView(context).apply {
            text = "1/0 ↴"
            setTextColor(cloudBlue)
            textSize = 10f
            typeface = Typeface.create("monospace", Typeface.BOLD)
            setPadding(dp(6f), dp(3f), dp(6f), dp(3f))
            background = shapeDrawable(bgChip, 0f, Color.TRANSPARENT, 6f)
            setOnClickListener { onJumpClick() }
        }
        ctrl.addView(tvNote)
        ctrl.addView(Space(context).apply { layoutParams = LinearLayout.LayoutParams(0, 1, 1f) })

        fun smallBtn(
            t: String,
            bg: GradientDrawable? = null,
            color: Int = textSub,
            w: Int = dp(30f),
            h: Int = dp(30f),
            click: () -> Unit
        ) = Button(context).apply {
            text = t
            textSize = 12f
            setTextColor(color)
            isAllCaps = false
            setPadding(0, 0, 0, 0)
            background = bg ?: shapeDrawable(bgRaised, 1f, hairline, 8f)
            layoutParams = LinearLayout.LayoutParams(w, h)
            setOnClickListener { click() }
        }

        ctrl.addView(smallBtn("−") { onSpeedStep(-0.1f) })
        val btnPlay = Button(context).apply {
            text = "▶"
            textSize = 12f
            setTextColor(Color.WHITE)
            isAllCaps = false
            setPadding(0, 0, 0, 0)
            background = theme.playBg
            layoutParams = LinearLayout.LayoutParams(dp(38f), dp(30f))
            setOnClickListener { onTogglePlay() }
        }
        ctrl.addView(btnPlay)
        ctrl.addView(smallBtn("+") { onSpeedStep(0.1f) })

        root.addView(ctrl)

        return PlayerViews(root, tvStatus, tvNote, tvTime, seek, btnPlay, tvNote)
    }
}
