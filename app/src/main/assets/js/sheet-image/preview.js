import { STYLE_DEFAULTS, getThemeStyle, sanitizeFileName, MAX_LONG_PIXELS } from './style.js';
import { buildLayout, buildPages, computeInfo, buildInfoItems, collectNotes } from './layout.js';
import { injectStyle, OVERLAY_HTML } from './preview-ui.js';
import { renderPageToCanvas } from './preview-render.js';
import { buildThemeLists, applyTheme, applyCorner, applyRandom } from './preview-theme.js';
import { drawPageToCanvas } from './render.js';
import { createZipWriter, canvasToBytes } from './zip.js';

export const view = {
  raw: null, title: '未命名乐谱', author: '', model: '', transcriber: '',
  rows: 15, tol: 25, bpm: 0, style: STYLE_DEFAULTS, layout: null, pages: [], selected: [],
  info: null, infoItems: [], busy: false,
  customCols: 5, customRows: 12, currentPageIndex: 0, 
  zoomLevel: 0.8, panX: 0, panY: 0,
  root: null, canvas: null, zoomWrap: null, zoomBadge: null, floatPageEl: null, pickEl: null, btnSelectAll: null,
  progOverlay: null, progText: null, progFill: null, themePanel: null, themeList: null, cornerList: null,
  unselectedTipEl: null, titleEl: null, jumpModal: null,
  _lastRows: -1, _lastTol: -1,
  saveTimeoutId: null,
  key15Btn: null, key9Btn: null,
  tipPageIndex: 0 // ★ 未选中提示的当前页码
};

let isRendering = false;
let savedScrollTop = 0;

function showToast(msg) { if (window.showToast) window.showToast(msg); else console.log(msg); }

let startTime = 0;
let fakeTimer = null;
let currentPercent = 0;
let progressHistory = [];

function showProgress(text, percent) {
  // 1. 缺失的显示逻辑补上：确保进度界面出现并显示文字
  if (!view.progOverlay) {
    console.warn("【警告】找不到进度遮罩元素，请检查 DOM 是否加载完整");
    return;
  }
  view.progOverlay.classList.add('smsi-show');
  if (view.progText) view.progText.textContent = text;
  
  percent = Number(percent) || 0;
  const now = Date.now();
  
  // 2. 初始化
  if (percent <= 0) {
    startTime = now;
    currentPercent = 0;
    progressHistory = [{ p: 0, t: now }];
    updateUIOnly(0);
    const timeEl = document.getElementById('smsi-progress-time');
    if (timeEl) timeEl.textContent = '预计剩余: 计算中...';
    
    // 3. 开启假进度，防卡死
    if (fakeTimer) clearInterval(fakeTimer);
    fakeTimer = setInterval(() => {
        if (currentPercent < 99) {
            let next = currentPercent + 0.2 + Math.random() * 0.3; // 缓慢爬升
            if (next > 99) next = 99;
            updateUIOnly(next);
        }
    }, 500);
    return;
  }
  
  if (percent >= 100) {
    currentPercent = 100;
    updateUIOnly(100);
    const timeEl = document.getElementById('smsi-progress-time');
    if (timeEl) timeEl.textContent = '即将完成...';
    if (fakeTimer) clearInterval(fakeTimer);
    return;
  }

  // 4. 收到真实进度，更新并关闭“大步长”的假进度
  currentPercent = percent;
  updateUIOnly(percent);

  const lastRecord = progressHistory[progressHistory.length - 1];
  // 如果进度发生了变化，或者距离上次记录超过了 500ms，就记录一次
  if (percent > lastRecord.p || (now - lastRecord.t > 500)) {
    progressHistory.push({ p: percent, t: now });
  }

  // 5. 滑动窗口：只保留最近 5 秒的历史记录
  while (progressHistory.length > 1 && now - progressHistory[0].t > 5000) {
    progressHistory.shift();
  }

  let speed = 0;

  // 优先使用最近 5 秒的速度
  if (progressHistory.length >= 2) {
    const first = progressHistory[0];
    const last = progressHistory[progressHistory.length - 1];
    const deltaP = last.p - first.p;
    const deltaT = (last.t - first.t) / 1000;
    if (deltaT > 0.5) speed = deltaP / deltaT; 
  } 
  
  // 如果卡死了，用从 0% 开始的全局平均速度保底
  if (speed <= 0 && startTime > 0) {
    const totalElapsed = (now - startTime) / 1000;
    if (totalElapsed > 2) {
        speed = percent / totalElapsed; 
    }
  }

  // 算出时间
  if (speed > 0.001) {
    const remainingSec = Math.ceil((100 - percent) / speed);
    let timeText = '预计剩余: 计算中...';
    if (remainingSec > 60) {
      timeText = `预计剩余: ${Math.floor(remainingSec / 60)} 分 ${remainingSec % 60} 秒`;
    } else if (remainingSec > 0) {
      timeText = `预计剩余: ${remainingSec} 秒`;
    } else {
      timeText = '即将完成...';
    }
    const timeEl = document.getElementById('smsi-progress-time');
    if (timeEl) timeEl.textContent = timeText;
  }
}

// 统一更新 UI 的辅助函数
function updateUIOnly(pct) {
    if (view.progFill) view.progFill.style.width = Math.max(0, Math.min(100, pct)) + '%';
    const pctEl = document.getElementById('smsi-progress-percent');
    if (pctEl) pctEl.textContent = Math.round(pct) + '%';
}

function hideProgress() { 
  if (view.progOverlay) view.progOverlay.classList.remove('smsi-show'); 
  if (fakeTimer) clearInterval(fakeTimer);
  startTime = 0;
  currentPercent = 0;
  progressHistory = [];
}

window.onSheetImageProgress = function(text, percent) { 
  showProgress(text, percent); 
  if (percent >= 100) setTimeout(hideProgress, 800); 
};

window.onSheetImageSaved = function(resStr) {
  if (view.saveTimeoutId) { clearTimeout(view.saveTimeoutId); view.saveTimeoutId = null; }
  hideProgress();
  try {
    const res = JSON.parse(resStr);
    if (res.ok) showToast('◈ 保存成功'); else showToast('保存失败: ' + res.error);
  } catch (e) { showToast('保存回调解析出错'); }
};

function resetZoom() { view.zoomLevel = 0.8; view.panX = 0; view.panY = 0; applyTransform(); }

function applyTransform() {
  if (view.zoomWrap) view.zoomWrap.style.transform = `scale(${view.zoomLevel}) translate(${view.panX}px, ${view.panY}px)`;
  if (view.zoomBadge) view.zoomBadge.textContent = Math.round(view.zoomLevel * 100) + '%';
}

function updateTitleMarquee() {
  if (!view.titleEl) return;
  view.titleEl.textContent = view.title;
  view.titleEl.classList.remove('marquee');
  view.titleEl.style.transform = 'translateX(0)';
  void view.titleEl.offsetWidth; 
  const containerWidth = view.titleEl.parentElement.clientWidth;
  const textWidth = view.titleEl.scrollWidth;
  if (textWidth > containerWidth) {
    const scrollAmount = containerWidth - textWidth - 20;
    view.titleEl.style.setProperty('--scroll-amount', `${scrollAmount}px`);
    view.titleEl.classList.add('marquee');
  }
}

function updateKeyUI() {
  if (view.key15Btn) view.key15Btn.classList.toggle('active', view.rows === 15);
  if (view.key9Btn) view.key9Btn.classList.toggle('active', view.rows === 9);
}

function updateSelectUI() {
  const count = view.selected.filter(Boolean).length;
  const currentPageEl = view.root.querySelector('.smsi-page');
  
  if (view.pickEl) {
    view.pickEl.classList.toggle('active', view.selected[view.currentPageIndex]);
    view.pickEl.textContent = view.selected[view.currentPageIndex] ? '✓' : '';
  }
  
  if (currentPageEl) currentPageEl.classList.toggle('smsi-unselected', !view.selected[view.currentPageIndex]);
  if (view.btnSelectAll) view.btnSelectAll.textContent = count === view.pages.length ? '取消全选' : '全选';

  const unselected = [];
  view.selected.forEach((sel, idx) => { if (!sel) unselected.push(idx + 1); });
  
  if (view.unselectedTipEl) {
    if (unselected.length > 0) {
      const ITEMS_PER_PAGE = 30; // 每页显示 30 个按钮
      const totalTipPages = Math.ceil(unselected.length / ITEMS_PER_PAGE);
      
      if (view.tipPageIndex >= totalTipPages) view.tipPageIndex = totalTipPages - 1;
      if (view.tipPageIndex < 0) view.tipPageIndex = 0;

      const startIdx = view.tipPageIndex * ITEMS_PER_PAGE;
      const pageItems = unselected.slice(startIdx, startIdx + ITEMS_PER_PAGE);

      let html = `<div class="tip-header"><span>未选中 ${unselected.length} 页</span>`;
      
      if (totalTipPages > 1) {
        html += `<div class="tip-pagination">
                   <div class="tip-page-nav ${view.tipPageIndex === 0 ? 'smsi-disabled' : ''}" data-tip-nav="-1">上一页</div>
                   <div class="tip-page-nav ${view.tipPageIndex === totalTipPages - 1 ? 'smsi-disabled' : ''}" data-tip-nav="1">下一页</div>
                 </div>`;
      }
      html += `</div><div class="tip-btn-container">`;

      pageItems.forEach(pageNum => {
        html += `<div class="tip-page-btn" data-jump-page="${pageNum}">${pageNum}</div>`;
      });
      html += `</div>`;
      
      view.unselectedTipEl.innerHTML = html;
      view.unselectedTipEl.classList.add('smsi-show');
    } else {
      view.unselectedTipEl.classList.remove('smsi-show');
    }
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

    updateKeyUI();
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

async function saveBrowserImage(isLong) {
  const meta = { rows: view.rows, title: view.title, infoItems: view.infoItems, rowsPerPage: view.customRows, cols: view.customCols };
  const fileNameBase = sanitizeFileName(view.title);
  const exportStyle = JSON.parse(JSON.stringify(view.style));

  try {
    if (isLong) {
      const canvases = [];
      const total = view.pages.length;
      
      // 1. 生成单页（0% - 50%）
      for (let i = 0; i < total; i++) {
        const c = document.createElement('canvas');
        let globalStart = 0;
        for(let j=0; j<i; j++) globalStart += view.pages[j].columns.length;
        drawPageToCanvas(c, view.pages[i], i, globalStart, total, meta, exportStyle, 1.0);
        canvases.push(c);
        showProgress(`生成长图中... ${i+1}/${total}`, Math.round((i/total)*50));
        await new Promise(r => setTimeout(r, 20)); // 必须加延迟让浏览器刷新 UI
      }
      
      // 2. 拼接阶段（50% - 95%）
      const gapPx = Math.round(exportStyle.pad * 0.6);
      let totalH = 0, maxW = 0;
      canvases.forEach(c => { totalH += c.height; if (c.width > maxW) maxW = c.width; });
      totalH += gapPx * (canvases.length - 1);
      
      const longCanvas = document.createElement('canvas');
      longCanvas.width = maxW;
      longCanvas.height = totalH;
      const ctx = longCanvas.getContext('2d');
      ctx.fillStyle = exportStyle.bg || '#0B1120';
      ctx.fillRect(0, 0, maxW, totalH);
      
      let y = 0;
      // ★ 核心修复：分片绘制，让拼接也有平滑的进度
      for (let i = 0; i < canvases.length; i++) {
        const c = canvases[i];
        ctx.drawImage(c, (maxW - c.width)/2, y);
        y += c.height + gapPx;
        
        const pct = 50 + Math.round((i / canvases.length) * 45);
        showProgress(`拼接图片中... ${i+1}/${canvases.length}`, pct);
        await new Promise(r => setTimeout(r, 15)); // 释放主线程，刷新时间
      }
      
      // 3. 导出下载（95% - 100%）
      showProgress('正在生成最终图片...', 98);
      await new Promise(r => setTimeout(r, 100));
      
      longCanvas.toBlob(blob => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${fileNameBase}-Full.png`;
        a.click();
        showProgress('完成！', 100);
        setTimeout(hideProgress, 800);
        showToast('◈ 下载已触发');
      }, 'image/png');
      
    } else {
      // 打包 ZIP 的逻辑（0% - 100%）
      const targets = [];
      for (let i = 0; i < view.pages.length; i++) {
        if (view.selected[i]) targets.push(i);
      }
      if (targets.length === 0) throw new Error('没有选中任何页面');

      const zip = createZipWriter();
      for (let k = 0; k < targets.length; k++) {
        const i = targets[k];
        showProgress(`打包图片... ${k+1}/${targets.length}`, Math.round((k/targets.length)*90));
        
        const c = document.createElement('canvas');
        let globalStart = 0;
        for(let j=0; j<i; j++) globalStart += view.pages[j].columns.length;
        drawPageToCanvas(c, view.pages[i], i, globalStart, view.pages.length, meta, exportStyle, 1.0);
        
        const bytes = await canvasToBytes(c);
        zip.addFile(i === 0 ? `${fileNameBase}.png` : `${fileNameBase}-${i+1}.png`, bytes);
        await new Promise(r => setTimeout(r, 15));
      }
      
      showProgress('正在压缩...', 95);
      await new Promise(r => setTimeout(r, 100));
      
      const blob = zip.finish();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${fileNameBase}.zip`;
      a.click();
      
      showProgress('完成！', 100);
      setTimeout(hideProgress, 800);
      showToast('◈ 已打包下载');
    }
  } catch (err) {
    hideProgress();
    showToast('下载失败: ' + err.message);
  }
}

function setupGestures() {
  const el = document.getElementById('smsi-preview-area');
  if (!el) return;

  let startDist = 0;
  let startZoom = 1.0;
  let startPanX = 0;
  let startPanY = 0;
  let lastX = 0;
  let lastY = 0;
  let isDragging = false;

  el.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      startDist = Math.hypot(e.touches[0].pageX - e.touches[1].pageX, e.touches[0].pageY - e.touches[1].pageY);
      startZoom = view.zoomLevel;
      isDragging = false;
    } else if (e.touches.length === 1) {
      isDragging = true;
      lastX = e.touches[0].pageX;
      lastY = e.touches[0].pageY;
      startPanX = view.panX;
      startPanY = view.panY;
    }
  }, { passive: false });

  el.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && startDist > 0) {
      e.preventDefault();
      const dist = Math.hypot(e.touches[0].pageX - e.touches[1].pageX, e.touches[0].pageY - e.touches[1].pageY);
      const newZoom = Math.max(0.4, Math.min(1.5, startZoom * (dist / startDist)));
      
      view.zoomLevel = newZoom;
      applyTransform();
      
    } else if (e.touches.length === 1 && isDragging) {
      e.preventDefault();
      const dx = e.touches[0].pageX - lastX;
      const dy = e.touches[0].pageY - lastY;
      
      view.panX = startPanX + dx / view.zoomLevel;
      view.panY = startPanY + dy / view.zoomLevel;
      
      applyTransform();
    }
  }, { passive: false });

  el.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) {
      startDist = 0;
    }
    if (e.touches.length === 0) {
      isDragging = false;
    }
  }, { passive: false });
}

// ★ 统一的退出/隐藏逻辑 (修复主页面隐藏)
function closeOverlay() {
  if (view.root) view.root.style.display = 'none';
  const mainView = document.getElementById('viewMidi');
  if (mainView) {
    mainView.style.display = 'block';
    window.scrollTo(0, savedScrollTop); 
  }
  const btnSettings = document.getElementById('btn-settings');
  if (btnSettings) btnSettings.style.display = 'flex';
  const btnRefresh = document.getElementById('btn-refresh-bg');
  if (btnRefresh) btnRefresh.style.display = 'flex';
}

function onOverlayClick(e) {
  // ★ 翻页按钮拦截
  const tipNav = e.target.closest('.tip-page-nav');
  if (tipNav) {
    const dir = parseInt(tipNav.getAttribute('data-tip-nav'), 10);
    view.tipPageIndex += dir;
    updateSelectUI();
    return;
  }

  // ★ 页码跳转拦截
  const tipBtn = e.target.closest('.tip-page-btn');
  if (tipBtn) {
    const targetPage = parseInt(tipBtn.getAttribute('data-jump-page'), 10) - 1;
    if (targetPage >= 0 && targetPage < view.pages.length) {
      view.currentPageIndex = targetPage;
      renderCurrentPage();
    }
    return;
  }

  const pick = e.target.closest('.smsi-pick');
  if (pick) { view.selected[view.currentPageIndex] = !view.selected[view.currentPageIndex]; updateSelectUI(); return; }

  const floatPage = e.target.closest('.smsi-float-page');
  if (floatPage && view.jumpModal) {
    view.jumpModal.classList.add('smsi-show');
    document.getElementById('smsi-total-pages').textContent = view.pages.length;
    document.getElementById('smsi-jump-input').value = view.currentPageIndex + 1;
    document.getElementById('smsi-jump-input').focus();
    return;
  }

  const themeItem = e.target.closest('[data-role="theme-item"]');
  if (themeItem) { if(applyTheme(view, themeItem.dataset.key, showToast)) { rebuild(); renderCurrentPage(); } return; }

  const cornerItem = e.target.closest('[data-role="corner-item"]');
  if (cornerItem) { if(applyCorner(view, cornerItem.dataset.key, showToast)) { rebuild(); renderCurrentPage(); } return; }

  const actEl = e.target.closest('[data-act]');
  if (!actEl) return;
  const act = actEl.getAttribute('data-act');

  if (act === 'close') { closeOverlay(); } 
  else if (act === 'prev') { if (view.currentPageIndex > 0) { view.currentPageIndex--; renderCurrentPage(); } }
  else if (act === 'next') { if (view.currentPageIndex < view.pages.length - 1) { view.currentPageIndex++; renderCurrentPage(); } }
  else if (act === 'theme') { view.themePanel.classList.add('smsi-show'); }
  else if (act === 'theme-close') { view.themePanel.classList.remove('smsi-show'); }
  else if (act === 'random') { if(applyRandom(view, showToast)) { rebuild(); renderCurrentPage(); } }
  else if (act === 'reset-zoom') { resetZoom(); }
  else if (act === 'key15' || act === 'key9') { view.rows = act === 'key15' ? 15 : 9; rebuild(); renderCurrentPage(); }
  else if (act === 'select-all') { const next = view.selected.filter(Boolean).length !== view.pages.length; view.selected.fill(next); updateSelectUI(); }
  else if (act === 'save' || act === 'save-long') {
    const isLong = act === 'save-long';
    
    // ★ 核心拦截逻辑
    if (isLong && view.pages.length > 80) {
      const modal = document.getElementById('smsi-modal-limit');
      const countEl = document.getElementById('smsi-limit-count');
      
      if (modal && countEl) {
        // 1. 显示弹窗并更新数字
        countEl.textContent = view.pages.length;
        modal.style.display = 'flex'; // 先让它可以被渲染
        void modal.offsetWidth;       // 强制重绘
        modal.style.opacity = '1';    // 触发透明渐变动画
        modal.classList.add('smsi-show');

        // 2. 绑定“取消”按钮
        document.getElementById('smsi-btn-cancel-limit').onclick = () => {
          modal.style.opacity = '0';
          setTimeout(() => { modal.style.display = 'none'; }, 300);
          modal.classList.remove('smsi-show');
        };

        // 3. 绑定“保存分页”按钮
        document.getElementById('smsi-btn-save-split').onclick = () => {
          // 先关掉弹窗
          modal.style.opacity = '0';
          setTimeout(() => { modal.style.display = 'none'; }, 300);
          modal.classList.remove('smsi-show');
          
          // ★ 直接执行普通保存逻辑，绕开这个 if (isLong) 拦截
          if (!window.AndroidBridge || !window.AndroidBridge.saveSheetImage) {
            saveBrowserImage(false); // false 表示保存分页
          } else {
            showProgress('正在后台保存...', 0);
            if (view.saveTimeoutId) clearTimeout(view.saveTimeoutId);
            view.saveTimeoutId = setTimeout(() => {
              hideProgress();
              showToast('保存超时，请检查文件权限');
              view.saveTimeoutId = null;
            }, 30000);

            setTimeout(() => {
              try {
                const pagesPayload = view.pages.map((p, i) => ({ index: i, columns: p.columns }));
                const safeStyle = JSON.parse(JSON.stringify(view.style || {}));
                const safeInfoItems = JSON.parse(JSON.stringify(view.infoItems || []));
                const payload = {
                  songName: view.title || '未命名',
                  rows: view.rows,
                  totalPages: view.pages.length,
                  cols: view.customCols,
                  rowsPerPage: view.customRows,
                  style: safeStyle,
                  infoItems: safeInfoItems,
                  longOnly: false, // 强制为 false，只存分页
                  pages: pagesPayload.filter((_, i) => view.selected[i]) // 过滤掉未选中的页
                };
                window.AndroidBridge.saveSheetImage(JSON.stringify(payload));
              } catch (err) {
                if (view.saveTimeoutId) clearTimeout(view.saveTimeoutId);
                hideProgress();
                showToast('调用保存出错: ' + err.message);
              }
            }, 50);
          }
        };
      }
      return; // 拦截结束，不往下执行原本的保存
    }
    
    if (!window.AndroidBridge || !window.AndroidBridge.saveSheetImage) {
      saveBrowserImage(isLong);
      return;
    }
    showProgress(isLong ? '正在后台生成长图...' : '正在后台保存...', 0);
    if (view.saveTimeoutId) clearTimeout(view.saveTimeoutId);
    view.saveTimeoutId = setTimeout(() => {
      hideProgress();
      showToast('保存超时，请检查文件权限');
      view.saveTimeoutId = null;
    }, 30000);

    setTimeout(() => {
      try {
        const pagesPayload = view.pages.map((p, i) => ({ index: i, columns: p.columns }));
        const safeStyle = JSON.parse(JSON.stringify(view.style || {}));
        const safeInfoItems = JSON.parse(JSON.stringify(view.infoItems || []));
        const payload = {
          songName: view.title || '未命名',
          rows: view.rows,
          totalPages: view.pages.length,
          cols: view.customCols,
          rowsPerPage: view.customRows,
          style: safeStyle,
          infoItems: safeInfoItems,
          longOnly: isLong,
          pages: isLong ? pagesPayload : pagesPayload.filter((_, i) => view.selected[i])
        };
        window.AndroidBridge.saveSheetImage(JSON.stringify(payload));
      } catch (err) {
        if (view.saveTimeoutId) clearTimeout(view.saveTimeoutId);
        hideProgress();
        showToast('调用保存出错: ' + err.message);
      }
    }, 50);
  }
}

export function openSheetImagePreview(sheet, opts) {
  opts = opts || {};
  view.raw = sheet; view.title = opts.songName || '未命名'; view.author = opts.author || '';
  view.model = opts.model || ''; view.bpm = opts.bpm || 0; view.rows = opts.keyCount === 9 ? 9 : 15;
  view.currentPageIndex = 0;
  view.tipPageIndex = 0;
  view.style = getThemeStyle('morning', 'round');

  // ★ 恢复隐藏主页面逻辑
  const mainView = document.getElementById('viewMidi');
  if (mainView) {
    savedScrollTop = window.scrollY || document.documentElement.scrollTop;
    mainView.style.display = 'none';
  }
  const btnSettings = document.getElementById('btn-settings');
  if (btnSettings) btnSettings.style.display = 'none';
  const btnRefresh = document.getElementById('btn-refresh-bg');
  if (btnRefresh) btnRefresh.style.display = 'none';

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
    view.unselectedTipEl = rootEl.querySelector('#smsi-unselected-tip');
    view.titleEl = rootEl.querySelector('#smsi-title-text');
    view.jumpModal = rootEl.querySelector('#smsi-jump-modal');
    view.key15Btn = rootEl.querySelector('[data-act="key15"]');
    view.key9Btn = rootEl.querySelector('[data-act="key9"]');

    const jumpInput = rootEl.querySelector('#smsi-jump-input');
    const jumpCancel = rootEl.querySelector('#smsi-jump-cancel');
    const jumpOk = rootEl.querySelector('#smsi-jump-ok');
    
    jumpCancel.addEventListener('click', () => view.jumpModal.classList.remove('smsi-show'));
    jumpOk.addEventListener('click', () => {
        const val = parseInt(jumpInput.value, 10);
        if (val >= 1 && val <= view.pages.length) {
            view.currentPageIndex = val - 1;
            renderCurrentPage();
            view.jumpModal.classList.remove('smsi-show');
        } else {
            showToast('输入无效，页码范围 1 - ' + view.pages.length);
        }
    });

    buildThemeLists(view);
    setupGestures();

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

  updateTitleMarquee();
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