import ToneMidi from '@tonejs/midi';
import { showToast } from './ui.js';
import { openSheetImagePreview } from './sheet-image/preview.js';
import {
    playPreview,
    pausePreview,
    resumePreview,
    stopPreview,
    seekPreview,
    isPreviewSupported,
    isActive,
    formatTime
} from './preview-player.js';

// 兼容 UMD 打包的 default 导出
const Midi = ToneMidi.Midi || ToneMidi.default || ToneMidi;

const KEY_MAP = { 60: "1Key0", 62: "1Key1", 64: "1Key2", 65: "1Key3", 67: "1Key4", 69: "1Key5", 71: "1Key6", 72: "1Key7", 74: "1Key8", 76: "1Key9" };
const VALID_KEYS = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76];

/** 反向映射：1Key0 → 60 */
const KEY_TO_MIDI = {};
for (const k in KEY_MAP) {
    KEY_TO_MIDI[KEY_MAP[k]] = parseInt(k, 10);
}

export function mapPitchToSky(midiPitch, shift = 0) {
    let p = midiPitch + shift;
    while (p < 60) p += 12;
    while (p > 76) p -= 12;
    let best = 60, minDist = 999;
    for (const key of VALID_KEYS) {
        const d = Math.abs(p - key);
        if (d < minDist) { minDist = d; best = key; }
    }
    return KEY_MAP[best];
}

function resolveActiveModel(mode) {
    const registry = window.SkyMusicModels;
    if (registry && typeof registry.getByMode === 'function') {
        const found = registry.getByMode(mode);
        if (found && typeof found.process === 'function') return found;
    }
    if (registry && registry.map && registry.map[mode] && typeof registry.map[mode].process === 'function') {
        return registry.map[mode];
    }
    if (registry && registry.selected && typeof registry.selected.process === 'function') {
        return registry.selected;
    }
    if (registry && Array.isArray(registry.list) && registry.list.length > 0) {
        return registry.list[0];
    }
    return null;
}

function applyLongNoteFilterIfEnabled(notes, activeModel, logger) {
    const switchEl = document.getElementById('filterLongNotesSwitch');
    const shouldFilter = switchEl ? switchEl.classList.contains('active') : true;

    if (!shouldFilter) {
        if (typeof logger === 'function') {
            logger(`[2] 自动过滤长音已关闭：保留全部长音（${notes.length} 个）`);
        }
        return notes;
    }

    const maxDurMs = 1000;
    let removedCount = 0;
    
    const uniqueKept = new Set();
    
    const kept = notes.filter(n => {
        const durMs = typeof n.durationMs === 'number' ? n.durationMs : (typeof n.duration === 'number' ? n.duration * 1000 : 0);
        if (durMs > maxDurMs) { 
            removedCount++; 
            return false; 
        }
        return true;
    });

    const actualRemoved = notes.length - kept.length;
    if (typeof logger === 'function') {
        logger(`[2] 自动过滤长音已开启（>${maxDurMs}ms）：剔除长音 -${actualRemoved} 个，剩余 ${kept.length} 个`);
    }
    return kept;
}

function ensureSheetImageButton(container, onClick) {
    if (!container) return null;
    let btn = container.querySelector('[data-role="sheet-image"]');
    if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'action-btn btn-image';
        btn.setAttribute('data-role', 'sheet-image');
        btn.textContent = '❖ 生成谱面图片';
        container.appendChild(btn);
    }
    btn.onclick = (e) => {
        e.preventDefault();
        onClick();
    };
    return btn;
}

/* ==================== 试听数据收集 ==================== */

function collectOriginalNotes(midiData, selectedIndices) {
    const notes = [];
    if (!midiData || !midiData.tracks) return notes;
    for (let t = 0; t < midiData.tracks.length; t++) {
        if (selectedIndices && !selectedIndices.has(t)) continue;
        const track = midiData.tracks[t];
        if (!track.notes) continue;
        for (let i = 0; i < track.notes.length; i++) {
            const n = track.notes[i];
            notes.push({
                midi: n.midi,
                startMs: Math.round(n.time * 1000),
                durationMs: Math.max(50, Math.round(n.duration * 1000)),
                velocity: typeof n.velocity === 'number' ? n.velocity : 0.8
            });
        }
    }
    return notes;
}

function collectSheetNotes(allNotes) {
    const notes = [];
    if (!allNotes || !allNotes.length) return notes;
    for (let i = 0; i < allNotes.length; i++) {
        const n = allNotes[i];
        const midi = KEY_TO_MIDI[n.key];
        if (midi === undefined) continue;
        notes.push({
            midi: midi,
            startMs: Math.max(0, n.time | 0),
            durationMs: 300,
            velocity: 0.8
        });
    }
    return notes;
}

function calcTotalMs(notes) {
    let max = 0;
    for (let i = 0; i < notes.length; i++) {
        const end = notes[i].startMs + notes[i].durationMs;
        if (end > max) max = end;
    }
    return max;
}

/* ==================== 主入口 ==================== */

export function initMidi() {
    // 1. 绑定长音过滤开关点击动画
    const filterRow = document.getElementById('filterLongNotesRow');
    const filterSwitch = document.getElementById('filterLongNotesSwitch');
    if (filterRow && filterSwitch) {
        filterRow.addEventListener('click', () => {
            filterSwitch.classList.toggle('active');
        });
    }

    // 2. 把试听原曲面板移动到音轨列表下方
    const srcPanelEl = document.getElementById('previewSrcPanel');
    const trackContainer = document.getElementById('trackListContainer');
    if (srcPanelEl && trackContainer && trackContainer.parentNode) {
        trackContainer.parentNode.insertBefore(srcPanelEl, trackContainer.nextSibling);
    }

    const midiInput = document.getElementById('midiFile');
    const dropZone = document.getElementById('dropZone');
    const dropText = document.getElementById('dropText');
    const configPanel = document.getElementById('configPanel');
    const trackListContainer = document.getElementById('trackListContainer');
    const convertBtn = document.getElementById('convertBtn');
    const statusDiv = document.getElementById('status');
    const logDiv = document.getElementById('log');
    const resultCard = document.getElementById('resultCard');

    let currentMidiData = null;
    let pendingTxtContent = null;
    let selectedTrackIndices = new Set();
    let hideResultTimeout = null;
    let lastConvertContext = null;
    let isConverting = false;

    /* ==================== 原曲试听 UI ==================== */
    const srcPanel = document.getElementById('previewSrcPanel');
    const srcTime = document.getElementById('previewSrcTime');
    const srcState = document.getElementById('previewSrcState');
    const srcFill = document.getElementById('previewSrcFill');
    const srcProgress = document.getElementById('previewSrcProgress');
    const srcHint = document.getElementById('previewSrcHint');
    const btnSrcPlay = document.getElementById('btnPreviewSrcPlay');
    const btnSrcToggle = document.getElementById('btnPreviewSrcToggle');
    const btnSrcStop = document.getElementById('btnPreviewSrcStop');

    /* ==================== 谱面试听 UI ==================== */
    const sheetPanel = document.getElementById('previewSheetPanel');
    const sheetTime = document.getElementById('previewSheetTime');
    const sheetState = document.getElementById('previewSheetState');
    const sheetFill = document.getElementById('previewSheetFill');
    const sheetProgress = document.getElementById('previewSheetProgress');
    const btnSheetPlay = document.getElementById('btnPreviewSheetPlay');
    const btnSheetToggle = document.getElementById('btnPreviewSheetToggle');
    const btnSheetStop = document.getElementById('btnPreviewSheetStop');

    let currentSource = null;
    let previewBusy = false;
    let lastTotalMs = 0;
    let ignoreNextState = false;
    let endedResetTimer = null;

    if (!isPreviewSupported()) {
        if (srcPanel) srcPanel.hidden = true;
        if (sheetPanel) sheetPanel.hidden = true;
    }

    /* ==================== 进度条拖动 seek ==================== */
    function bindSeek(progressEl) {
        if (!progressEl) return;
        let dragging = false;

        function seekFromEvent(e) {
            if (!isActive() || lastTotalMs <= 0) return;
            const rect = progressEl.getBoundingClientRect();
            const clientX = (e.touches && e.touches.length) ? e.touches[0].clientX : e.clientX;
            const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
            seekPreview(Math.round(ratio * lastTotalMs));
        }

        progressEl.addEventListener('touchstart', function (e) {
            if (!isActive()) return;
            dragging = true;
            seekFromEvent(e);
        }, { passive: true });

        progressEl.addEventListener('touchmove', function (e) {
            if (!dragging) return;
            seekFromEvent(e);
        }, { passive: true });

        progressEl.addEventListener('touchend', function () { dragging = false; });
        progressEl.addEventListener('click', function (e) {
            if (!isActive()) return;
            seekFromEvent(e);
        });
    }

    bindSeek(srcProgress);
    bindSeek(sheetProgress);

    /* ==================== 面板 UI ==================== */
    function resetPanelUI(which) {
        if (which === 'src') {
            if (srcTime) srcTime.textContent = '0:00 / 0:00';
            if (srcFill) srcFill.style.width = '0%';
            if (srcState) srcState.textContent = '未播放';
            if (btnSrcToggle) { btnSrcToggle.hidden = true; btnSrcToggle.classList.remove('is-paused'); }
            if (btnSrcStop) btnSrcStop.hidden = true;
            if (btnSrcPlay) btnSrcPlay.disabled = false;
        } else {
            if (sheetTime) sheetTime.textContent = '0:00 / 0:00';
            if (sheetFill) sheetFill.style.width = '0%';
            if (sheetState) sheetState.textContent = '未播放';
            if (btnSheetToggle) { btnSheetToggle.hidden = true; btnSheetToggle.classList.remove('is-paused'); }
            if (btnSheetStop) btnSheetStop.hidden = true;
            if (btnSheetPlay) btnSheetPlay.disabled = false;
        }
    }

    function updatePanelUI(which, state, progressMs, totalMs) {
        lastTotalMs = totalMs;
        const timeEl = which === 'src' ? srcTime : sheetTime;
        const fillEl = which === 'src' ? srcFill : sheetFill;
        const stateEl = which === 'src' ? srcState : sheetState;
        const toggleEl = which === 'src' ? btnSrcToggle : btnSheetToggle;
        const stopEl = which === 'src' ? btnSrcStop : btnSheetStop;
        const playEl = which === 'src' ? btnSrcPlay : btnSheetPlay;

        if (timeEl) timeEl.textContent = formatTime(progressMs) + ' / ' + formatTime(totalMs);
        if (fillEl) fillEl.style.width = (totalMs > 0 ? Math.min(100, (progressMs / totalMs) * 100) : 0) + '%';

        const active = (state === 'playing' || state === 'paused');

        if (toggleEl) {
            toggleEl.hidden = !active;
            if (state === 'paused') {
                toggleEl.textContent = '▶';
                toggleEl.classList.add('is-paused');
            } else {
                toggleEl.textContent = 'II';
                toggleEl.classList.remove('is-paused');
            }
        }
        if (stopEl) stopEl.hidden = !active;
        if (playEl) playEl.disabled = active;

        if (stateEl) {
            if (state === 'playing') stateEl.textContent = '播放中';
            else if (state === 'paused') stateEl.textContent = '已暂停';
            else stateEl.textContent = '未播放';
        }

        if (state === 'ended') {
            showToast('播放结束', 'success');
            if (stateEl) stateEl.textContent = '已结束';
            if (toggleEl) { toggleEl.hidden = true; toggleEl.classList.remove('is-paused'); }
            if (stopEl) stopEl.hidden = true;
            if (playEl) playEl.disabled = false;

            if (endedResetTimer) clearTimeout(endedResetTimer);
            endedResetTimer = setTimeout(function () {
                endedResetTimer = null;
                if (currentSource !== which) return;
                if (fillEl) fillEl.style.width = '0%';
                if (timeEl) timeEl.textContent = '0:00 / 0:00';
                if (stateEl) stateEl.textContent = '未播放';
                currentSource = null;
            }, 800);
            return;
        }

        if (state === 'stopped' || state === 'error') {
            if (ignoreNextState) {
                if (fillEl) fillEl.style.width = '0%';
                if (timeEl) timeEl.textContent = '0:00 / 0:00';
                if (stateEl) stateEl.textContent = '未播放';
                if (toggleEl) { toggleEl.hidden = true; toggleEl.classList.remove('is-paused'); }
                if (stopEl) stopEl.hidden = true;
                if (playEl) playEl.disabled = false;
                currentSource = null;
            }
        }
    }

    window.addEventListener('skymusic:preview-state', function (e) {
        const d = e.detail;
        if (!currentSource) return;
        updatePanelUI(currentSource, d.state, d.progressMs, d.totalMs);
    });

    function stopAllPreview() {
        ignoreNextState = true;
        if (endedResetTimer) { clearTimeout(endedResetTimer); endedResetTimer = null; }
        stopPreview();
        currentSource = null;
        lastTotalMs = 0;
        resetPanelUI('src');
        resetPanelUI('sheet');
        setTimeout(function () { ignoreNextState = false; }, 300);
    }

    function startPreview(source) {
        if (previewBusy) {
            showToast('正在启动播放，请稍候…', 'info');
            return;
        }
        previewBusy = true;

        try {
            let notes = null;
            if (source === 'src') {
                if (!currentMidiData) { showToast('请先选择 MIDI 文件', 'error'); return; }
                notes = collectOriginalNotes(currentMidiData, selectedTrackIndices);
                if (!notes.length) { showToast('请至少勾选一个音轨', 'error'); return; }
            } else {
                if (!lastConvertContext || !lastConvertContext.allNotes) { showToast('请先完成一次转谱', 'error'); return; }
                notes = collectSheetNotes(lastConvertContext.allNotes);
                if (!notes.length) { showToast('没有可试听的音符', 'error'); return; }
            }

            currentSource = source;
            lastTotalMs = calcTotalMs(notes);

            ignoreNextState = true;
            stopPreview();
            resetPanelUI(source === 'src' ? 'sheet' : 'src');

            const res = playPreview(notes, lastTotalMs + 500);
            ignoreNextState = false;

            if (!res.ok) { currentSource = null; showToast(res.error || '播放失败', 'error'); }
        } finally {
            setTimeout(function () { previewBusy = false; }, 300);
        }
    }

    if (btnSrcPlay) btnSrcPlay.addEventListener('click', () => startPreview('src'));
    if (btnSrcToggle) btnSrcToggle.addEventListener('click', () => btnSrcToggle.classList.contains('is-paused') ? resumePreview() : pausePreview());
    if (btnSrcStop) btnSrcStop.addEventListener('click', stopAllPreview);

    if (btnSheetPlay) btnSheetPlay.addEventListener('click', () => startPreview('sheet'));
    if (btnSheetToggle) btnSheetToggle.addEventListener('click', () => btnSheetToggle.classList.contains('is-paused') ? resumePreview() : pausePreview());
    if (btnSheetStop) btnSheetStop.addEventListener('click', stopAllPreview);

    /* ==================== 结果卡片显隐 ==================== */
    function hideResultSmoothly() {
        if (resultCard.style.display === 'none') return;
        resultCard.classList.remove('fade-in');
        resultCard.classList.add('fade-out');
        clearTimeout(hideResultTimeout);
        hideResultTimeout = setTimeout(() => {
            resultCard.style.display = 'none';
            resultCard.classList.remove('fade-out');
        }, 300);
    }

    /* ==================== 模型切换 ==================== */
    const modelContainer = document.getElementById('modelContainer');
    if (modelContainer) {
        modelContainer.addEventListener('click', (e) => {
            const card = e.target.closest('.model-card');
            if (!card) return;
            const mode = card.dataset.mode;
            if (window.SkyMusicModels?.map?.[mode]) {
                window.SkyMusicModels.selected = window.SkyMusicModels.map[mode];
            }
            if (currentSource === 'sheet') stopAllPreview();
            hideResultSmoothly();
            logDiv.style.display = 'none';
            statusDiv.textContent = `已切换至 ${card.querySelector('.model-name')?.textContent || mode}，准备就绪`;
        });
    }

    dropZone.addEventListener('click', (e) => {
        if (typeof window.AndroidBridge !== 'undefined' && window.AndroidBridge.openMidiPicker) {
            e.preventDefault();
            e.stopPropagation();
            window.AndroidBridge.openMidiPicker();
        }
    });

    midiInput.addEventListener('change', async () => {
        const file = midiInput.files[0];
        if (!file) return;
        const arrayBuffer = await file.arrayBuffer();
        processMidiData(arrayBuffer, file.name);
    });

    window.onMidiPathReceived = function (midiPath, fileName) {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', 'file://' + midiPath, true);
        xhr.responseType = 'arraybuffer';
        xhr.onload = function () {
            if (xhr.status === 200 || xhr.status === 0) {
                processMidiData(xhr.response, fileName);
            } else {
                showToast('MIDI 文件读取失败', 'error');
            }
        };
        xhr.onerror = function () { showToast('MIDI 文件网络读取异常', 'error'); };
        xhr.send();
    };

    function updateSrcHint() {
        if (!srcHint) return;
        const count = selectedTrackIndices.size;
        srcHint.textContent = count === 0 ? '未勾选任何轨道，无法试听' : `将播放已勾选的 ${count} 个轨道`;
    }

    async function processMidiData(arrayBuffer, fileName) {
        if (!arrayBuffer || arrayBuffer.byteLength === 0) { showToast('文件内容为空', 'error'); return; }
        stopAllPreview();

        dropZone.classList.add('has-file');
        dropText.innerHTML = `◈ 已选择：<br><span class="filename">${fileName}</span>`;

        let rawName = fileName.replace(/\.[^.]+$/, '');
        let songTitle = rawName, originalAuthor = '';
        const separators = [' - ', ' -', '- ', '-', '_', '—'];
        for (let sep of separators) {
            if (rawName.includes(sep)) {
                const parts = rawName.split(sep);
                if (parts.length >= 2) { songTitle = parts[0].trim(); originalAuthor = parts.slice(1).join(' ').trim(); break; }
            }
        }
        document.getElementById('songNameInput').value = songTitle;
        document.getElementById('authorInput').value = originalAuthor;

        statusDiv.textContent = '正在读取文件...';
        configPanel.style.display = 'none';
        hideResultSmoothly();
        logDiv.style.display = 'none';
        logDiv.textContent = '';

        try {
            let midiData = new Midi(arrayBuffer);
            if (!midiData || !midiData.tracks) throw new Error('无法读取音轨数据');

            currentMidiData = midiData;
            trackListContainer.innerHTML = '';
            selectedTrackIndices.clear();
            let totalNotes = 0, validTrackCount = 0;
            let instrumentsSet = new Set();
            let minMidi = 127, maxMidi = 0, maxTime = 0;

            currentMidiData.tracks.forEach((track, index) => {
                if (track.notes.length > 0) {
                    validTrackCount++;
                    totalNotes += track.notes.length;
                    const instName = track.instrument.name || '未知乐器';
                    instrumentsSet.add(instName);
                    let displayName = track.name && track.name.trim() !== "" ? track.name.trim() : `轨道 ${index + 1}`;

                    track.notes.forEach(n => {
                        if (n.midi < minMidi) minMidi = n.midi;
                        if (n.midi > maxMidi) maxMidi = n.midi;
                        if (n.time > maxTime) maxTime = n.time;
                    });

                    if (index !== 9) selectedTrackIndices.add(index);

                    const item = document.createElement('div');
                    item.className = `track-item ${selectedTrackIndices.has(index) ? 'active' : ''}`;
                    item.innerHTML = `<div class="track-info"><span class="track-name">${displayName}</span><span class="track-notes">${track.notes.length} 音符 - ${instName}</span></div><div class="check-circle"></div>`;
                    item.addEventListener('click', () => {
                        if (selectedTrackIndices.has(index)) { selectedTrackIndices.delete(index); item.classList.remove('active'); }
                        else { selectedTrackIndices.add(index); item.classList.add('active'); }
                        if (currentSource === 'src') stopAllPreview();
                        updateSrcHint();
                    });
                    trackListContainer.appendChild(item);
                }
            });

            const totalSeconds = Math.floor(maxTime);
            const mins = Math.floor(totalSeconds / 60), secs = totalSeconds % 60;
            let bpmVal = currentMidiData.header.tempos.length > 0 ? Math.round(currentMidiData.header.tempos[0].bpm) : 120;

            document.getElementById('infoTotalTracks').textContent = currentMidiData.tracks.length;
            document.getElementById('infoValidTracks').textContent = validTrackCount;
            document.getElementById('infoInstruments').textContent = Array.from(instrumentsSet).join(', ') || '无';
            document.getElementById('infoBpm').textContent = bpmVal;
            document.getElementById('infoDuration').textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
            document.getElementById('infoPitchRange').textContent = `${minMidi} ~ ${maxMidi}`;
            document.getElementById('infoTotalNotes').textContent = totalNotes;

            configPanel.style.display = 'block';
            convertBtn.disabled = false;
            statusDiv.textContent = '准备就绪';

            if (srcPanel && isPreviewSupported()) srcPanel.hidden = false;
            updateSrcHint();
        } catch (err) {
            statusDiv.textContent = '✕ 解析失败';
            showToast('解析失败: ' + err.message, 'error');
            dropZone.classList.remove('has-file');
            dropText.textContent = "点击选择或拖拽 MIDI 文件";
            if (srcPanel) srcPanel.hidden = true;
        }
    }

    convertBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (!currentMidiData) return;
        if (isConverting) return;

        if (selectedTrackIndices.size === 0) { showToast('请至少选择一个音轨！', 'error'); return; }

        const activeCard = document.querySelector('.model-card.active');
        const currentMode = activeCard ? activeCard.getAttribute('data-mode') : (window.SkyMusicModels?.selected?.mode || 'fastpro');
        const activeModel = resolveActiveModel(currentMode);

        if (!activeModel || typeof activeModel.process !== 'function') {
            showToast('未找到可用的提取模型', 'error');
            return;
        }

        const modelName = activeModel.shortName || activeModel.name.replace(/^OneStar-/i, '');

        isConverting = true;
        convertBtn.disabled = true;
        convertBtn.querySelector('.btn-text').textContent = '正在提取中...';

        if (currentSource === 'sheet') stopAllPreview();

        hideResultSmoothly();
        logDiv.style.display = 'block';
        logDiv.textContent = '';
        statusDiv.textContent = `正在使用 ${activeModel.name}...`;

        setTimeout(() => {
            try {
                let rawNotes = [];
                let extractedCount = 0;
                const selectedArr = Array.from(selectedTrackIndices);
                let tracksToProcess = currentMidiData.tracks.filter((t, i) => selectedArr.includes(i));

                tracksToProcess.forEach(track => {
                    track.notes.forEach(note => {
                        extractedCount++;
                        rawNotes.push({ time: Math.round(note.time * 1000), duration: note.duration || 0, midi: note.midi, velocity: note.velocity });
                    });
                });

                if (rawNotes.length === 0) throw new Error('无有效音符');

                logDiv.textContent += `[1] 原始识别: ${extractedCount} 个\n`;
                const logger = (msg) => logDiv.textContent += msg + '\n';
                const filteredRawNotes = applyLongNoteFilterIfEnabled(rawNotes, activeModel, logger);

                if (filteredRawNotes.length === 0) throw new Error('过滤长音后无有效音符');

                filteredRawNotes.sort((a, b) => a.time - b.time);

                let pitches = filteredRawNotes.map(n => n.midi).sort((a, b) => a - b);
                let medianPitch = pitches[Math.floor(pitches.length / 2)];
                const shift = Math.round((68 - medianPitch) / 12) * 12;

                let mappedNotes = filteredRawNotes.map(n => ({ time: n.time, duration: n.duration, key: mapPitchToSky(n.midi, shift), velocity: n.velocity, origMidi: n.midi }));
                let processedNotes = activeModel.process(mappedNotes, logger);

                const mergeWindowMs = (typeof activeModel.mergeChordWindowMs === 'number' && activeModel.mergeChordWindowMs >= 0) ? activeModel.mergeChordWindowMs : 15;

                let allNotes = [];
                if (mergeWindowMs <= 0) {
                    allNotes = processedNotes.map(n => ({ time: n.time, key: n.key }));
                } else {
                    let finalNotes = [], lastT = -9999;
                    processedNotes.forEach(n => {
                        if (n.time - lastT < mergeWindowMs) {
                            let prev = finalNotes[finalNotes.length - 1];
                            if (prev && !prev.keys.includes(n.key)) prev.keys.push(n.key);
                        } else {
                            finalNotes.push({ time: n.time, keys: [n.key] });
                            lastT = n.time;
                        }
                    });
                    finalNotes.forEach(g => g.keys.forEach(k => allNotes.push({ time: g.time, key: k })));
                }

                logDiv.textContent += `◈ 最终输出音符: ${allNotes.length} 个\n`;

                let originalBpm = currentMidiData.header.tempos.length > 0 ? currentMidiData.header.tempos[0].bpm : 120;
                let studioSpeed = Math.round(originalBpm * (700 / 120));
                if (studioSpeed < 100) studioSpeed = 100;
                if (studioSpeed > 4000) studioSpeed = 4000;

                let baseSongName = document.getElementById('songNameInput').value.trim() || '未命名曲目';
                if (baseSongName.includes(" || ")) baseSongName = baseSongName.split(" || ")[0].trim();
                const finalSongName = `${baseSongName} || ${modelName}`;

                const finalAuthor = document.getElementById('authorInput').value.trim() || '未知作者';
                const finalTranscriber = document.getElementById('transcriberInput').value.trim() || '_OneStar';

                const totalDurationSec = ((allNotes[allNotes.length - 1].time - allNotes[0].time) / 1000).toFixed(2);

                // ★ 终极元数据：把一切能想到的细节都写进 JSON
                const fullMetadata = {
                    // 核心信息
                    name: finalSongName,
                    author: finalAuthor,
                    transcribedBy: finalTranscriber,
                    model: modelName,
                    
                    // 播放参数
                    bpm: studioSpeed,
                    keyCount: 15,
                    bitsPerPage: 16,
                    pitchLevel: 0,
                    isComposed: false,
                    isEncrypted: false,
                    
                    // 歌曲统计数据
                    totalNotes: allNotes.length,
                    durationSec: parseFloat(totalDurationSec),
                    originalBpm: originalBpm,
                    pitchShift: shift,
                    
                    // 环境与生成细节
                    generateDate: new Date().toISOString().replace('T', ' ').substring(0, 19),
                    originalTracksCount: currentMidiData.tracks.length,
                    extractedTracks: Array.from(selectedTrackIndices).map(i => currentMidiData.tracks[i].name || `Track ${i+1}`).join(' | '),
                    instrumentsUsed: Array.from(new Set(currentMidiData.tracks.filter((t,i)=>selectedTrackIndices.has(i)).map(t=>t.instrument.name||'Unknown'))).join(', '),
                    mergeChordWindowMs: mergeWindowMs,
                    longNoteFiltered: document.getElementById('filterLongNotesSwitch')?.classList.contains('active'),
                    
                    // 用户代理环境
                    generator: "SkyMusic",
                    userAgent: navigator.userAgent,
                    
                    // 音符数据放在最尾部
                    songNotes: allNotes 
                };

                const skyStudioData = [fullMetadata];
                pendingTxtContent = JSON.stringify(skyStudioData);

                lastConvertContext = { 
                    sheet: skyStudioData[0], 
                    songName: finalSongName, 
                    baseSongName: baseSongName, 
                    author: finalAuthor, 
                    model: modelName, 
                    transcriber: finalTranscriber, 
                    bpm: studioSpeed, 
                    toleranceMs: mergeWindowMs > 0 ? mergeWindowMs : 25, 
                    keyCount: 15, 
                    allNotes: allNotes 
                };

                document.getElementById('stepFinalNotes').textContent = allNotes.length;
                document.getElementById('outDuration').textContent = `${totalDurationSec}s`;
                document.getElementById('outSpeed').textContent = studioSpeed;
                document.getElementById('outShift').textContent = (shift > 0 ? '+' : '') + shift;
                document.getElementById('outSongName').textContent = finalSongName;
                document.getElementById('outAuthor').textContent = finalAuthor;
                document.getElementById('outModel').textContent = modelName;
                document.getElementById('outTranscriber').textContent = finalTranscriber;

                clearTimeout(hideResultTimeout);
                resultCard.style.display = 'block';
                resultCard.classList.remove('fade-out');
                resultCard.classList.add('fade-in');
                setTimeout(() => resultCard.classList.remove('fade-in'), 500);
                
                statusDiv.textContent = '◈ 提取完成！';
                setTimeout(() => resultCard.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);

                if (sheetPanel) sheetPanel.hidden = false;
                resetPanelUI('sheet');

                const isApp = typeof window.AndroidBridge !== 'undefined';
                const appActions = document.getElementById('appActions');
                const browserActions = document.getElementById('browserActions');
                appActions.style.display = isApp ? 'flex' : 'none';
                browserActions.style.display = isApp ? 'none' : 'block';

                const openImage = () => {
                    if (!lastConvertContext) { showToast('请先完成一次转谱', 'error'); return; }
                    openSheetImagePreview(lastConvertContext.sheet, { songName: lastConvertContext.songName, author: lastConvertContext.author, model: lastConvertContext.model, transcriber: lastConvertContext.transcriber, bpm: lastConvertContext.bpm, keyCount: lastConvertContext.keyCount || 15, toleranceMs: lastConvertContext.toleranceMs });
                };

                ensureSheetImageButton(appActions, openImage);
                ensureSheetImageButton(browserActions, openImage);

                if (isApp) {
                    document.getElementById('btnSendApp').onclick = () => {
                        const payload = { name: finalSongName, author: finalAuthor, model: modelName, bpm: studioSpeed, notes: allNotes, fullJson: pendingTxtContent, targetFolder: "AppSheets" };
                        window.AndroidBridge.startPlay(JSON.stringify(payload));
                    };
                    document.getElementById('btnSaveLocal').onclick = () => {
                        const payload = { name: finalSongName, author: finalAuthor, fullJson: pendingTxtContent, targetFolder: "LocalSheets" };
                        window.AndroidBridge.saveLocal(JSON.stringify(payload));
                    };
                } else {
                    document.getElementById('btnDownload').onclick = () => {
                        const blob = new Blob([pendingTxtContent], { type: 'text/plain;charset=utf-8' });
                        const a = document.createElement('a');
                        a.href = URL.createObjectURL(blob);
                        a.download = `${baseSongName}-${finalAuthor} || ${modelName}.txt`;
                        a.click();
                    };
                }

            } catch (err) {
                statusDiv.textContent = '✕ 转换出错';
                logDiv.textContent += '错误: ' + err.message;
                showToast(err.message, 'error');
                if (sheetPanel) sheetPanel.hidden = true;
            } finally {
                isConverting = false;
                convertBtn.disabled = false;
                convertBtn.querySelector('.btn-text').textContent = '✦ 开始提取';
            }
        }, 50);
    });
}