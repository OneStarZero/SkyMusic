import { STYLE_DEFAULTS, sanitizeFileName, MAX_LONG_PIXELS } from './style.js';
import { buildLayout, buildPages, computeInfo, buildInfoItems, collectNotes } from './layout.js';
import { injectStyle, OVERLAY_HTML } from './preview-ui.js';
import { renderPageToCanvas } from './preview-render.js';
import { buildThemeLists, applyTheme, applyCorner, applyRandom } from './preview-theme.js';
import { createZipWriter, canvasToBytes, buildLongPngBytes } from './zip.js';
import { drawPageToCanvas, previewScaleFor } from './render.js';

export const view = {
  raw: null, title: '未命名乐谱', author: '', model: '', transcriber: '',
  rows: 15, tol: 25, bpm: 0, style: STYLE_DEFAULTS, layout: null, pages: [], selected: [],
  info: null, infoItems: [], busy: false,
  customCols: 5, customRows: 12, 
  currentPageIndex: 0, zoomLevel: 0.5, 
  showWatermark: true, showInfoPanel: true, showTime: true,

  _lastRows: -1, _lastTol: -1,

  root: null, titleEl: null, canvas: null, floatPageEl: null, zoomWrap: null, zoomBadge: null,
  unselectedTipEl: null, progOverlay: null, progText: null, progFill: null,
  themePanel: null, themeList: null, cornerList: null,
  rowsSlider: null, colsSlider: null, rowsValEl: null, colsValEl: null,
  btnPrev: null, btnNext: null, pickEl: null, btnSelectAll: null
};

let isRendering = false;

function getBridge() { return window.AndroidBridge || window.Android || null; }
function setNativeTopBarVisible(v) { try { getBridge()?.setTopBarVisible(v); } catch (e) {} }
function showToast(msg) { if(window.showToast) window.showToast(msg); else console.log(msg); }

function showProgress(text, percent) {
  if (!view.progOverlay) return;
  view.progOverlay.classList.add('smsi-show');
  if (view.progText) view.progText.textContent = text;
  if (view.progFill) view.progFill.style.width = Math.max(0, Math.min(100, percent)) + '%';
}
function hideProgress() {
  if (view.progOverlay) view.progOverlay.classList.remove('smsi-show');
}

window.onSheetImageProgress = function(text, percent) {
  showProgress(text, percent);
  if (percent >= 100) setTimeout(hideProgress, 800);
};

function updateSelectUI() {
  const count = view.selected.filter(Boolean).length;
  if (view.pickEl) view.pickEl.parentElement.classList.toggle('smsi-unselected', !view.selected[view.currentPageIndex]);
  
  if (view.btnSelectAll) {
    view.btnSelectAll.textContent = count === view.pages.length ? '取消全选' : '全选';
  }

  const unselected = [];
  view.selected.forEach((sel, idx) => { if (!sel) unselected.push(idx + 1); });
  if (view.unselectedTipEl) {
    if (unselected.length > 0) {
      view.unselectedTipEl.textContent = `未选中页: ${unselected.join(', ')}`;
      view.unselectedTipEl.classList.add('smsi-show');
    } else {
      view.unselectedTipEl.classList.remove('smsi-show');
    }
  }
}

function resetZoom() {
  view.zoomLevel = 0.5;
  if (view.zoomWrap) view.zoomWrap.style.transform = `scale(0.5)`;
  if (view.zoomBadge) view.zoomBadge.textContent = '50%';
}

function renderCurrentPage() {
  if (isRendering || !view.canvas || !view.pages.length) return;
  isRendering = true;
  requestAnimationFrame(() => {
    try {
      renderPageToCanvas(view, view.currentPageIndex, view.canvas);
      if (view.floatPageEl) view.floatPageEl.textContent = `${view.currentPageIndex + 1} / ${view.pages.length}`;
      if (view.btnPrev) view.btnPrev.classList.toggle('smsi-disabled', view.currentPageIndex === 0);
      if (view.btnNext) view.btnNext.classList.toggle('smsi-disabled', view.currentPageIndex === view.pages.length - 1);
      resetZoom();
      updateSelectUI();
    } finally {
      isRendering = false;
    }
  });
}

function rebuild() {
  if (!view.layout || view._lastRows !== view.rows || view._lastTol !== view.tol) {
    const notes = collectNotes(view.raw, view.rows);
    if (!notes.length) return false;
    view.layout = buildLayout(notes, view.rows, view.tol);
    view.info = computeInfo(view.layout, view.rows, view.tol);
    view.infoItems = buildInfoItems(view.info, view.rows, view.bpm, view.model, view.author, view.transcriber);
    view._lastRows = view.rows;
    view._lastTol = view.tol;
  }
  
  view.pages = buildPages(view.layout, view.style, view.customRows, view.customCols);
  
  const oldSel = view.selected || [];
  view.selected = new Array(view.pages.length).fill(true).map((def, i) => (i < oldSel.length ? oldSel[i] !== false : true));

  if (view.currentPageIndex >= view.pages.length) view.currentPageIndex = 0;
  return true;
}

async function saveBrowserImage(isLong) {
  const meta = { rows: view.rows, title: view.title, infoItems: view.infoItems, rowsPerPage: view.customRows, cols: view.customCols };
  const fileNameBase = sanitizeFileName(view.title);
  const exportStyle = Object.assign({}, STYLE_DEFAULTS, view.style);
  exportStyle.showWatermark = view.showWatermark;
  exportStyle.showInfoPanel = view.showInfoPanel;
  exportStyle.showTime = view.showTime;
  
  try {
    if (isLong) {
      // 长图直接生成一张图，不再使用 zip
      const canvases = [];
      const total = view.pages.length;
      for (let i = 0; i < total; i++) {
        const c = document.createElement('canvas');
        let globalStart = 0; for(let j=0; j<i; j++) globalStart += view.pages[j].columns.length;
        const scale = previewScaleFor(view.rows, exportStyle, view.infoItems.length, view.customRows, view.customCols);
        drawPageToCanvas(c, view.pages[i], i, globalStart, total, meta, exportStyle, scale);
        canvases.push(c);
        showProgress(`生成长图 ${i+1}/${total}...`, Math.round((i/total)*50));
        await new Promise(r => setTimeout(r, 10));
      }
      showProgress('正在拼接...', 60);
      const gapPx = Math.round(view.style.pad * 0.6);
      const parts = await buildLongPngBytes(canvases, gapPx, view.style.bg, MAX_LONG_PIXELS, (p) => showProgress(`拼接中 ${p}%`, 50 + Math.round(p * 0.5)));
      
      if (parts.length > 0) {
        const blob = new Blob([parts[0].bytes], { type: 'image/png' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileNameBase + '-Full.png'; a.click();
      }
    } else {
      const targets = []; for (let i = 0; i < view.pages.length; i++) if (view.selected[i]) targets.push(i);
      if (!targets.length) throw new Error('没有选中任何页面');
      
      const zip = createZipWriter();
      const total = targets.length;
      for (let k = 0; k < total; k++) {
        const i = targets[k];
        showProgress(`生成图片 ${k+1}/${total}...`, Math.round((k/total)*80));
        const c = document.createElement('canvas');
        let globalStart = 0; for(let j=0; j<i; j++) globalStart += view.pages[j].columns.length;
        const scale = previewScaleFor(view.rows, exportStyle, view.infoItems.length, view.customRows, view.customCols);
        drawPageToCanvas(c, view.pages[i], i, globalStart, view.pages.length, meta, exportStyle, scale);
        zip.addFile(i === 0 ? fileNameBase + '.png' : fileNameBase + '-' + (i + 1) + '.png', await canvasToBytes(c));
        await new Promise(r => setTimeout(r, 10));
      }
      showProgress('正在打包...', 95);
      const a = document.createElement('a'); a.href = URL.createObjectURL(zip.finish()); a.download = fileNameBase + '.zip'; a.click();
    }
    showToast('已成功保存到本地');
  } catch (err) {
    showToast('保存失败: ' + err.message);
  } finally {
    hideProgress();
  }
}

function onOverlayClick(ev) {
  const target = ev.target;
  
  if (target.closest('#smsi-float-page')) {
    const p = prompt('跳转到页数 (1 - ' + view.pages.length + '):', String(view.currentPageIndex + 1));
    if (p) { const idx = parseInt(p, 10) - 1; if (idx >= 0 && idx < view.pages.length) { view.currentPageIndex = idx; renderCurrentPage(); } else showToast('输入无效'); }
    return;
  }

  const pick = target.closest('.smsi-pick');
  if (pick) { view.selected[view.currentPageIndex] = !view.selected[view.currentPageIndex]; updateSelectUI(); return; }

  const themeItem = target.closest('[data-role="theme-item"]');
  if (themeItem) { if(applyTheme(view, themeItem.dataset.key, showToast)) renderCurrentPage(); return; }

  const cornerItem = target.closest('[data-role="corner-item"]');
  if (cornerItem) { if(applyCorner(view, cornerItem.dataset.key, showToast)) renderCurrentPage(); return; }

  const actEl = target.closest('[data-act]');
  if (!actEl) return;
  const act = actEl.getAttribute('data-act');

  if (act === 'close') { view.root.style.display = 'none'; setNativeTopBarVisible(true); }
  else if (act === 'prev') { if (view.currentPageIndex > 0) { view.currentPageIndex--; renderCurrentPage(); } }
  else if (act === 'next') { if (view.currentPageIndex < view.pages.length - 1) { view.currentPageIndex++; renderCurrentPage(); } }
  else if (act === 'zoom-reset') { resetZoom(); }
  else if (act === 'theme') view.themePanel.classList.toggle('smsi-show');
  else if (act === 'theme-close') view.themePanel.classList.remove('smsi-show');
  else if (act === 'random') { if(applyRandom(view, showToast)) renderCurrentPage(); }
  
  else if (act === 'select-all') {
    const next = view.selected.filter(Boolean).length !== view.pages.length;
    view.selected.fill(next); updateSelectUI();
  }
  else if (act === 'save') {
    if (window.AndroidBridge) {
      const payload = { ...view, songName: view.title, longOnly: false, pages: view.pages.map((p, i) => ({ index: i, columns: p.columns })).filter((_, i) => view.selected[i]) };
      window.AndroidBridge.saveSheetImage(JSON.stringify(payload));
      showProgress('正在保存...', 0);
    } else {
      saveBrowserImage(false);
    }
  }
  else if (act === 'save-long') {
    if (window.AndroidBridge) {
      const payload = { ...view, songName: view.title, longOnly: true, pages: view.pages.map((p, i) => ({ index: i, columns: p.columns })) };
      window.AndroidBridge.saveSheetImage(JSON.stringify(payload));
      showProgress('正在生成长图...', 0);
    } else {
      saveBrowserImage(true);
    }
  }
}

function setupPinchZoom() {
  const el = document.getElementById('smsi-preview-area');
  if (!el) return;
  let startDist = 0, startZoom = 1.0;

  el.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) { startDist = Math.hypot(e.touches[0].pageX - e.touches[1].pageX, e.touches[0].pageY - e.touches[1].pageY); startZoom = view.zoomLevel; }
  }, { passive: false });

  el.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && startDist > 0) {
      e.preventDefault();
      const dist = Math.hypot(e.touches[0].pageX - e.touches[1].pageX, e.touches[0].pageY - e.touches[1].pageY);
      const newZoom = Math.max(0.1, Math.min(3.0, startZoom * (dist / startDist)));
      view.zoomLevel = newZoom;
      if (view.zoomWrap) view.zoomWrap.style.transform = `scale(${newZoom})`;
      if (view.zoomBadge) view.zoomBadge.textContent = Math.round(newZoom * 100) + '%';
    }
  }, { passive: false });

  el.addEventListener('touchend', (e) => { if (e.touches.length < 2) startDist = 0; }, { passive: true });
}

function ensureOverlay() {
  if (view.root) return;
  injectStyle();
  const root = document.createElement('div');
  root.className = 'smsi-root';
  root.innerHTML = OVERLAY_HTML;
  root.addEventListener('click', onOverlayClick);
  document.body.appendChild(root);
  
  view.root = root;
  view.titleEl = root.querySelector('.smsi-title');
  view.canvas = root.querySelector('.smsi-canvas');
  view.floatPageEl = root.querySelector('#smsi-float-page');
  view.pickEl = root.querySelector('.smsi-pick');
  view.btnPrev = root.querySelector('[data-act="prev"]');
  view.btnNext = root.querySelector('[data-act="next"]');
  view.zoomWrap = root.querySelector('#smsi-page-zoom-wrap');
  view.zoomBadge = root.querySelector('#smsi-zoom-badge');
  view.unselectedTipEl = root.querySelector('#smsi-unselected-tip');
  
  view.progOverlay = root.querySelector('#smsi-progress-overlay');
  view.progText = root.querySelector('#smsi-progress-text');
  view.progFill = root.querySelector('#smsi-progress-fill');
  
  view.themePanel = root.querySelector('[data-role="theme-panel"]');
  view.themeList = root.querySelector('[data-role="theme-list"]');
  view.cornerList = root.querySelector('[data-role="corner-list"]');
  
  view.rowsSlider = root.querySelector('[data-role="rows-slider"]');
  view.colsSlider = root.querySelector('[data-role="cols-slider"]');
  view.rowsValEl = root.querySelector('[data-role="rows-val"]');
  view.colsValEl = root.querySelector('[data-role="cols-val"]');
  view.btnSelectAll = root.querySelector('#btn-select-all');
  
  buildThemeLists(view);
  setupPinchZoom();
  
  if (view.rowsSlider) {
    view.rowsSlider.value = view.customRows;
    view.rowsValEl.textContent = `${view.customRows} 行`;
    view.rowsSlider.addEventListener('input', (e) => { 
      view.customRows = +e.target.value; 
      view.rowsValEl.textContent = `${view.customRows} 行`; 
      rebuild();
      renderCurrentPage();
    });
  }
  
  if (view.colsSlider) {
    view.colsSlider.value = view.customCols;
    view.colsValEl.textContent = `${view.customCols} 列`;
    view.colsSlider.addEventListener('input', (e) => { 
      view.customCols = +e.target.value; 
      view.colsValEl.textContent = `${view.customCols} 列`; 
      rebuild();
      renderCurrentPage();
    });
  }
}

export function openSheetImagePreview(sheet, opts) {
  opts = opts || {};
  view.raw = sheet; view.title = opts.songName || '未命名'; view.author = opts.author || '';
  view.model = opts.model || ''; view.bpm = opts.bpm || 0; view.rows = opts.keyCount === 9 ? 9 : 15;
  view.currentPageIndex = 0;
  view.showWatermark = true; view.showInfoPanel = true; view.showTime = true;
  
  ensureOverlay();
  view.titleEl.textContent = view.title;
  
  if (rebuild()) {
    renderCurrentPage();
    view.root.style.display = 'flex'; 
    setNativeTopBarVisible(false);
  }
}