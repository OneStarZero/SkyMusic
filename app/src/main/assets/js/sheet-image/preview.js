import { STYLE_DEFAULTS, getThemeStyle, sanitizeFileName, MAX_LONG_PIXELS } from './style.js';
import { buildLayout, buildPages, computeInfo, buildInfoItems, collectNotes } from './layout.js';
import { injectStyle, OVERLAY_HTML } from './preview-ui.js';
import { renderPageToCanvas } from './preview-render.js';
import { buildThemeLists, applyTheme, applyCorner, applyRandom } from './preview-theme.js';

export const view = {
  raw: null, title: '未命名乐谱', author: '', model: '', transcriber: '',
  rows: 15, tol: 25, bpm: 0, style: STYLE_DEFAULTS, layout: null, pages: [], selected: [],
  info: null, infoItems: [], busy: false,
  customCols: 5, customRows: 12, currentPageIndex: 0, zoomLevel: 0.8,
  root: null, canvas: null, zoomWrap: null, zoomBadge: null, floatPageEl: null, pickEl: null, btnSelectAll: null,
  progOverlay: null, progText: null, progFill: null, themePanel: null, themeList: null, cornerList: null,
  _lastRows: -1, _lastTol: -1,
};

let isRendering = false;

function showToast(msg) { if (window.showToast) window.showToast(msg); else console.log(msg); }
function showProgress(text, percent) {
  if (!view.progOverlay) return;
  view.progOverlay.classList.add('smsi-show');
  if (view.progText) view.progText.textContent = text;
  if (view.progFill) view.progFill.style.width = Math.max(0, Math.min(100, percent)) + '%';
}
function hideProgress() { if (view.progOverlay) view.progOverlay.classList.remove('smsi-show'); }

window.onSheetImageProgress = function(text, percent) { showProgress(text, percent); if (percent >= 100) setTimeout(hideProgress, 800); };
window.onSheetImageSaved = function(resStr) {
  hideProgress();
  try {
    const res = JSON.parse(resStr);
    if (res.ok) { showToast('✅ 保存成功'); view.root.style.display = 'none'; }
    else { showToast('保存失败: ' + res.error); }
  } catch (e) { showToast('保存出错'); }
};

function resetZoom() {
  view.zoomLevel = 0.8;
  if (view.zoomWrap) view.zoomWrap.style.transform = `scale(0.8)`;
  if (view.zoomBadge) view.zoomBadge.textContent = '50%';
}

function updateSelectUI() {
  const count = view.selected.filter(Boolean).length;
  if (view.pickEl && view.pickEl.parentElement) {
    view.pickEl.parentElement.classList.toggle('smsi-unselected', !view.selected[view.currentPageIndex]);
  }
  if (view.btnSelectAll) {
    view.btnSelectAll.textContent = count === view.pages.length ? '取消全选' : '全选';
  }
}

function renderCurrentPage() {
  if (isRendering) return;
  isRendering = true;
  requestAnimationFrame(() => {
    renderPageToCanvas(view, view.currentPageIndex, view.canvas);
    
    if (view.floatPageEl) view.floatPageEl.textContent = `${view.currentPageIndex + 1} / ${view.pages.length}`;
    
    const prevBtn = view.root.querySelector('.prev');
    const nextBtn = view.root.querySelector('.next');
    if (prevBtn) prevBtn.classList.toggle('smsi-disabled', view.currentPageIndex === 0);
    if (nextBtn) nextBtn.classList.toggle('smsi-disabled', view.currentPageIndex === view.pages.length - 1);

    resetZoom();
    updateSelectUI();
    isRendering = false;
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

// 🌟 核心新增：恢复双指缩放交互
function setupPinchZoom() {
  const el = document.getElementById('smsi-preview-area');
  if (!el) return;
  let startDist = 0;
  let startZoom = 1.0;

  el.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      startDist = Math.hypot(e.touches[0].pageX - e.touches[1].pageX, e.touches[0].pageY - e.touches[1].pageY);
      startZoom = view.zoomLevel;
    }
  }, { passive: false });

  el.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && startDist > 0) {
      e.preventDefault(); // 阻止内部页面滚动
      const dist = Math.hypot(e.touches[0].pageX - e.touches[1].pageX, e.touches[0].pageY - e.touches[1].pageY);
      const newZoom = Math.max(0.2, Math.min(4.0, startZoom * (dist / startDist)));
      
      view.zoomLevel = newZoom;
      if (view.zoomWrap) {
        view.zoomWrap.style.transition = 'none'; // 拖拽时去掉过渡效果防止卡顿
        view.zoomWrap.style.transform = `scale(${newZoom})`;
      }
      if (view.zoomBadge) view.zoomBadge.textContent = Math.round(newZoom * 100) + '%';
    }
  }, { passive: false });

  el.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) {
      startDist = 0;
      if (view.zoomWrap) view.zoomWrap.style.transition = 'transform 0.2s ease-out';
    }
  }, { passive: false });
}

function onOverlayClick(e) {
  const pick = e.target.closest('.smsi-pick');
  if (pick) { view.selected[view.currentPageIndex] = !view.selected[view.currentPageIndex]; updateSelectUI(); return; }

  const themeItem = e.target.closest('[data-role="theme-item"]');
  if (themeItem) { if(applyTheme(view, themeItem.dataset.key, showToast)) { rebuild(); renderCurrentPage(); } return; }

  const cornerItem = e.target.closest('[data-role="corner-item"]');
  if (cornerItem) { if(applyCorner(view, cornerItem.dataset.key, showToast)) { rebuild(); renderCurrentPage(); } return; }

  const actEl = e.target.closest('[data-act]');
  if (!actEl) return;
  const act = actEl.getAttribute('data-act');

  if (act === 'close') { view.root.style.display = 'none'; }
  else if (act === 'prev') { if (view.currentPageIndex > 0) { view.currentPageIndex--; renderCurrentPage(); } }
  else if (act === 'next') { if (view.currentPageIndex < view.pages.length - 1) { view.currentPageIndex++; renderCurrentPage(); } }
  else if (act === 'theme') { view.themePanel.classList.add('smsi-show'); }
  else if (act === 'theme-close') { view.themePanel.classList.remove('smsi-show'); }
  else if (act === 'random') { if(applyRandom(view, showToast)) { rebuild(); renderCurrentPage(); } }
  else if (act === 'select-all') {
    const next = view.selected.filter(Boolean).length !== view.pages.length;
    view.selected.fill(next); updateSelectUI();
  }
  else if (act === 'save' || act === 'save-long') {
    if (window.AndroidBridge) {
      try {
        const pagesPayload = view.pages.map((p, i) => ({ index: i, columns: p.columns }));
        const isLong = act === 'save-long';
        const payload = {
          songName: view.title || '未命名',
          rows: view.rows,
          totalPages: view.pages.length,
          cols: view.customCols,
          rowsPerPage: view.customRows,
          style: JSON.parse(JSON.stringify(view.style)), 
          infoItems: JSON.parse(JSON.stringify(view.infoItems)),
          longOnly: isLong,
          pages: isLong ? pagesPayload : pagesPayload.filter((_, i) => view.selected[i])
        };
        window.AndroidBridge.saveSheetImage(JSON.stringify(payload));
        showProgress(isLong ? '正在后台生成长图...' : '正在后台保存...', 0);
      } catch (err) {
        showToast('调用原生保存失败: ' + err.message);
      }
    } else {
      showToast('请使用 App 保存');
    }
  }
}

export function openSheetImagePreview(sheet, opts) {
  opts = opts || {};
  view.raw = sheet; view.title = opts.songName || '未命名'; view.author = opts.author || '';
  view.model = opts.model || ''; view.bpm = opts.bpm || 0; view.rows = opts.keyCount === 9 ? 9 : 15;
  view.currentPageIndex = 0;
  view.style = getThemeStyle('morning', 'round');

  if (!view.root) {
    injectStyle();
    const rootEl = document.createElement('div');
    rootEl.className = 'smsi-root';
    rootEl.innerHTML = OVERLAY_HTML;
    rootEl.addEventListener('click', onOverlayClick);
    document.body.appendChild(rootEl);

    view.root = rootEl;
    view.canvas = rootEl.querySelector('.smsi-canvas');
    view.zoomWrap = rootEl.querySelector('#smsi-page-zoom-wrap');
    view.zoomBadge = rootEl.querySelector('#smsi-zoom-badge');
    view.floatPageEl = rootEl.querySelector('#smsi-float-page');
    view.pickEl = rootEl.querySelector('.smsi-pick');
    view.btnSelectAll = rootEl.querySelector('#btn-select-all');
    view.progOverlay = rootEl.querySelector('#smsi-progress-overlay');
    view.progText = rootEl.querySelector('#smsi-progress-text');
    view.progFill = rootEl.querySelector('#smsi-progress-fill');
    view.themePanel = rootEl.querySelector('[data-role="theme-panel"]');
    view.themeList = rootEl.querySelector('[data-role="theme-list"]');
    view.cornerList = rootEl.querySelector('[data-role="corner-list"]');

    buildThemeLists(view);
    setupPinchZoom(); // 🌟 绑定双指缩放

    const rowsSlider = rootEl.querySelector('[data-role="rows-slider"]');
    const colsSlider = rootEl.querySelector('[data-role="cols-slider"]');
    if (rowsSlider) rowsSlider.addEventListener('input', (e) => { 
      view.customRows = +e.target.value; 
      rootEl.querySelector('[data-role="rows-val"]').textContent = `${view.customRows} 行`;
      rebuild(); renderCurrentPage(); 
    });
    if (colsSlider) colsSlider.addEventListener('input', (e) => { 
      view.customCols = +e.target.value; 
      rootEl.querySelector('[data-role="cols-val"]').textContent = `${view.customCols} 列`;
      rebuild(); renderCurrentPage(); 
    });
  }

  view.root.querySelector('.smsi-title').textContent = view.title;
  view.root.querySelector('[data-role="rows-slider"]').value = view.customRows;
  view.root.querySelector('[data-role="cols-slider"]').value = view.customCols;
  view.root.querySelector('[data-role="rows-val"]').textContent = `${view.customRows} 行`;
  view.root.querySelector('[data-role="cols-val"]').textContent = `${view.customCols} 列`;

  if (rebuild()) {
    view.root.style.display = 'flex';
    renderCurrentPage();
  } else {
    showToast('无有效音符');
  }
}
