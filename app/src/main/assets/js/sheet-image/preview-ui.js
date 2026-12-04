export const OVERLAY_CSS = `
  .smsi-root { 
    position:fixed; inset:0; z-index:99999; display:flex; flex-direction:column; 
    background:#0B1120; color:#F8FAFC; font-family:sans-serif; 
    overscroll-behavior:contain; touch-action:none; 
  }
  ::-webkit-scrollbar { display: none; }
  
  /* ======== 顶部栏 ======== */
  .smsi-head { 
    display:flex; align-items:center; gap:12px; padding:14px 16px; 
    background:rgba(15,23,42,0.95); 
    backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px);
    border-bottom:1px solid rgba(255,255,255,0.06); z-index:10; 
  }
  .smsi-close { 
    width:32px; height:32px; display:flex; align-items:center; justify-content:center; 
    font-size:22px; color:#94A3B8; cursor:pointer; border-radius:8px; transition:all 0.2s; 
  }
  .smsi-close:active { background:rgba(255,255,255,0.1); color:#F8FAFC; }
  
  .smsi-title-wrapper { flex:1; overflow:hidden; display:flex; align-items:center; }
  .smsi-title { font-size:15px; font-weight:700; white-space:nowrap; color:#E2E8F0; }
  .smsi-title.marquee { animation: smsi-marquee 6s linear infinite alternate; }
  @keyframes smsi-marquee { 0% { transform: translateX(0); } 100% { transform: translateX(var(--scroll-amount, 0px)); } }
  
  .smsi-tools { display:flex; gap:8px; align-items:center; }
  .smsi-tool-btn { 
    padding:6px 12px; flex-shrink:0; border-radius:8px; 
    border:1px solid rgba(255,255,255,0.1); 
    background:rgba(255,255,255,0.03); 
    color:#94A3B8; font-size:13px; font-weight:600; cursor:pointer; transition:all 0.2s;
  }
  .smsi-tool-btn.active {
    background:rgba(232,200,138,0.15); 
    border-color:rgba(232,200,138,0.5); 
    color:#E8C88A;
  }
  .smsi-tool-btn:active { transform:scale(0.96); }

  /* ======== 预览区 ======== */
  .smsi-preview { 
    flex:1; overflow-y:auto; overflow-x:hidden;
    position:relative; padding:20px 20px 20px 20px; 
    -webkit-overflow-scrolling: touch;
  }
  /* 始终可见的滚动条 */
  .smsi-preview::-webkit-scrollbar { width: 6px; display: block; }
  .smsi-preview::-webkit-scrollbar-track { background: rgba(255,255,255,0.05); }
  .smsi-preview::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.3); border-radius: 3px; }
  
  .smsi-page-zoom-wrap { 
    display: flex; justify-content: center; align-items: flex-start; 
    width: 100%; min-height: 100%; 
    transition: transform 0.1s ease-out;
    transform-origin: center top;
  }
  .smsi-pages { 
    display:flex; flex-direction:column; align-items:center; justify-content:flex-start; 
    width:100%; position:relative; padding:10px 0;
  }
  
  /* 单页画布：限制最大宽度 */
  .smsi-page { 
    position:relative; border-radius:12px; overflow:hidden; background:#000; 
    box-shadow:0 10px 30px rgba(0,0,0,0.8); transition:opacity 0.3s; 
    width: 100%; max-width: 800px; display: flex; justify-content: center; align-items: center;
  }
  .smsi-page.smsi-unselected { opacity:.35; }
  .smsi-canvas { display:block; width:100%; height:auto; }
  
  /* 勾选圆点 */
  .smsi-pick { 
    position:absolute; top:12px; right:12px; width:36px; height:36px; 
    border-radius:50%; display:flex; justify-content:center; align-items:center; 
    cursor:pointer; background:rgba(15,23,42,0.7); border:2px solid rgba(255,255,255,0.2); 
    color:transparent; font-size:18px; font-weight:700; transition:all 0.2s; z-index:30; 
    backdrop-filter:blur(4px);
  }
  .smsi-pick.active { background:#E8C88A; border-color:#E8C88A; color:#0F172A; }

  /* ★ 重置按钮：现在放到预览区右上角 */
  .smsi-reset-btn-container {
    position: absolute; top: 20px; right: 20px; z-index: 30;
  }
  .smsi-reset-btn {
    width: 36px; height: 36px; background: rgba(50, 50, 50, 0.6); border-radius: 6px;
    display: flex; justify-content: center; align-items: center;
    cursor: pointer; backdrop-filter: blur(4px); border: 1px solid rgba(255,255,255,0.1);
    transition: all 0.2s;
  }
  .smsi-reset-btn:active { transform: scale(0.9); background: rgba(80,80,80,0.8); }
  .smsi-reset-corner { position: absolute; width: 8px; height: 8px; pointer-events: none; }
  .smsi-reset-tl { top: 4px; left: 4px; border-top: 2px solid #7DD3FC; border-left: 2px solid #7DD3FC; }
  .smsi-reset-tr { top: 4px; right: 4px; border-top: 2px solid #7DD3FC; border-right: 2px solid #7DD3FC; }
  .smsi-reset-bl { bottom: 4px; left: 4px; border-bottom: 2px solid #7DD3FC; border-left: 2px solid #7DD3FC; }
  .smsi-reset-br { bottom: 4px; right: 4px; border-bottom: 2px solid #7DD3FC; border-right: 2px solid #7DD3FC; }

  /* 缩放比例 */
  .smsi-zoom-badge { 
    position:fixed; top:70px; left:20px; background:rgba(30,41,59,0.8); 
    color:#7DD3FC; padding:4px 10px; border-radius:8px; font-size:12px; font-weight:700; 
    z-index:30; pointer-events:none; backdrop-filter:blur(4px); 
  }
  
  .smsi-unselected-tip { 
    position:fixed; top:70px; left:50%; transform:translateX(-50%); 
    background:rgba(248,113,113,0.15); color:#F87171; border:1px solid rgba(248,113,113,0.3); 
    padding:4px 12px; border-radius:8px; font-size:12px; font-weight:600; z-index:30; 
    pointer-events:none; backdrop-filter:blur(4px); display:none; 
  }
  .smsi-unselected-tip.smsi-show { display:block; }

  /* 左右翻页按钮（固定在底栏上方） */
  .smsi-page-btn { 
    position:fixed; bottom: 200px; width: auto; padding: 8px 20px; height: 40px; 
    background:rgba(15,23,42,0.85); border-radius:20px; display:flex; justify-content:center; align-items:center; 
    font-size:14px; font-weight:700; color:#E2E8F0; z-index:20; cursor:pointer; user-select:none; 
    backdrop-filter:blur(6px); border:1px solid rgba(255,255,255,0.1); transition:all 0.2s; 
  }
  .smsi-page-btn:active { background:rgba(30,41,59,0.95); transform:scale(0.95); }
  .smsi-page-btn.prev { left:20px; }
  .smsi-page-btn.next { right:20px; }
  .smsi-page-btn.smsi-disabled { opacity:0.3; pointer-events:none; }

  /* 页码标签 */
  .smsi-float-page { 
    position:fixed; bottom:210px; left:50%; transform:translateX(-50%); background:rgba(30,41,59,0.8); 
    border:1px solid rgba(255,255,255,0.1); color:#E2E8F0; padding:6px 16px; border-radius:20px; 
    font-size:13px; font-weight:700; z-index:30; cursor:pointer; backdrop-filter:blur(4px); 
    transition:all 0.2s; 
  }
  .smsi-float-page:active { transform:translateX(-50%) scale(0.95); }

  /* ======== 底部面板 ======== */
  .smsi-bottom-panel { 
    background:rgba(15,23,42,0.95); backdrop-filter:blur(20px); 
    border-top:1px solid rgba(255,255,255,0.08); display:flex; flex-direction:column; flex:0 0 auto; z-index:10; border-radius:20px 20px 0 0;
  }
  
  .smsi-slider-bar { display:flex; flex-direction:column; gap:12px; padding:16px 20px; border-bottom:1px solid rgba(255,255,255,0.04); }
  .smsi-slider-row { display:flex; flex-direction:column; gap:6px; }
  .smsi-slider-head { display:flex; align-items:center; justify-content:space-between; }
  .smsi-slider-label { font-size:13px; color:#94A3B8; font-weight:600; }
  .smsi-slider-val { font-size:12px; font-weight:700; color:#E8C88A; background:rgba(232,200,138,0.1); padding:2px 8px; border-radius:6px; }
  .smsi-slider { width:100%; height:6px; -webkit-appearance:none; background:rgba(255,255,255,0.1); border-radius:3px; outline:none; }
  .smsi-slider::-webkit-slider-thumb { -webkit-appearance:none; width:20px; height:20px; border-radius:50%; background:#E8C88A; cursor:pointer; box-shadow:0 2px 6px rgba(0,0,0,0.5); }

  .smsi-actions { display:flex; gap:8px; padding:12px 16px calc(12px + env(safe-area-inset-bottom)); align-items: center; }
  .smsi-btn { border:none; font-weight:700; cursor:pointer; transition:all 0.2s; display:flex; align-items:center; justify-content:center; border-radius:12px; height: 44px; padding: 0; }
  .smsi-btn:active { transform:scale(0.97); }
  
  .smsi-btn.smsi-icon-random { flex: 0 0 44px; width: 44px; font-size: 20px; background:rgba(232,200,138,0.15); color:#E8C88A; }
  .smsi-btn.smsi-icon { flex: 0 0 76px; font-size:13px; background:rgba(255,255,255,0.05); color:#E2E8F0; }
  .smsi-btn.smsi-long { flex: 1; font-size:13px; background:rgba(30,41,59,0.8); color:#CBD5E1; border:1px solid rgba(255,255,255,0.1); }
  .smsi-btn.smsi-primary { flex: 3; font-size:15px; background:#E8C88A; color:#0F172A; }

  /* 主题面板等其它保持不变 */
  .smsi-theme-panel { position:absolute; top:0; right:0; bottom:0; width:min(85%,340px); background:#0F172A; border-left:1px solid rgba(255,255,255,0.08); transform:translateX(100%); display:flex; flex-direction:column; z-index:40; overflow-y:auto; transition:transform 0.3s cubic-bezier(0.4, 0, 0.2, 1); box-shadow:-10px 0 30px rgba(0,0,0,0.5); }
  .smsi-theme-panel.smsi-show { transform:translateX(0); }
  .smsi-theme-head { display:flex; align-items:center; justify-content:space-between; padding:16px 20px; border-bottom:1px solid rgba(255,255,255,0.06); font-size:15px; font-weight:700; color:#E2E8F0; }
  .smsi-theme-close { width:28px; height:28px; display:flex; align-items:center; justify-content:center; font-size:16px; color:#94A3B8; cursor:pointer; border-radius:6px; }
  .smsi-theme-section { padding:16px 20px; }
  .smsi-theme-label { font-size:12px; color:#94A3B8; margin-bottom:12px; font-weight:700; letter-spacing:1px; }
  .smsi-theme-list { display:flex; flex-direction:column; gap:10px; }
  .smsi-theme-item { display:flex; align-items:center; gap:12px; padding:12px 16px; border-radius:12px; background:rgba(255,255,255,0.03); border:1px solid transparent; cursor:pointer; font-size:13px; color:#E2E8F0; transition:all 0.2s; }
  .smsi-theme-item.smsi-selected { background:rgba(232,200,138,0.1); color:#E8C88A; border-color:rgba(232,200,138,0.3); }
  .smsi-theme-swatch { position:relative; width:32px; height:32px; flex:0 0 auto; }
  .smsi-swatch-dot { position:absolute; border-radius:50%; display:block; box-shadow:0 2px 4px rgba(0,0,0,0.2); }
  .smsi-swatch-bg { width:32px; height:32px; }
  .smsi-swatch-fill { width:20px; height:20px; left:6px; top:6px; }
  .smsi-swatch-alt { width:10px; height:10px; left:11px; top:11px; }
  .smsi-corner-row { display:flex; gap:10px; }
  .smsi-corner-item { flex:1; display:flex; flex-direction:column; align-items:center; gap:8px; padding:12px 8px; border-radius:12px; background:rgba(255,255,255,0.03); border:1px solid transparent; cursor:pointer; font-size:12px; color:#94A3B8; transition:all 0.2s; }
  .smsi-corner-item.smsi-selected { background:rgba(232,200,138,0.1); color:#E8C88A; border-color:rgba(232,200,138,0.3); }
  .smsi-corner-preview { width:36px; height:36px; background:rgba(232,200,138,0.2); border:1.5px solid rgba(232,200,138,0.4); display:flex; align-items:center; justify-content:center; }

  .smsi-progress-overlay { position:absolute; inset:0; background:rgba(11,17,32,0.85); z-index:100; display:flex; flex-direction:column; align-items:center; justify-content:center; backdrop-filter:blur(8px); opacity:0; pointer-events:none; transition:opacity 0.3s; }
  .smsi-progress-overlay.smsi-show { opacity:1; pointer-events:auto; }
  .smsi-progress-bar { width:60%; max-width:300px; height:8px; background:rgba(255,255,255,0.1); border-radius:4px; overflow:hidden; margin-top:20px; }
  .smsi-progress-fill { height:100%; background:#E8C88A; width:0%; transition:width 0.2s; }
  .smsi-progress-text { color:#E8C88A; font-size:14px; font-weight:600; margin-top:12px; }

  .smsi-jump-modal { position:absolute; inset:0; background:rgba(0,0,0,0.7); z-index:50; display:none; justify-content:center; align-items:center; }
  .smsi-jump-modal.smsi-show { display:flex; }
  .smsi-jump-box { background:#1E293B; padding:20px; border-radius:16px; width:80%; max-width:300px; text-align:center; border:1px solid rgba(255,255,255,0.1); }
  .smsi-jump-box p { margin:0 0 12px 0; color:#E2E8F0; font-size:14px; }
  .smsi-jump-input { width:100%; padding:10px; border-radius:8px; border:1px solid rgba(255,255,255,0.2); background:rgba(0,0,0,0.2); color:#FFF; text-align:center; font-size:16px; outline:none; margin-bottom:16px; }
  .smsi-jump-actions { display:flex; gap:10px; }
  .smsi-jump-actions button { flex:1; padding:10px; border:none; border-radius:8px; font-weight:700; cursor:pointer; }
  .smsi-jump-btn-cancel { background:rgba(255,255,255,0.1); color:#FFF; }
  .smsi-jump-btn-ok { background:#E8C88A; color:#0B1120; }
`;

export const OVERLAY_HTML = `
  <div class="smsi-head">
    <div class="smsi-close" data-act="close">✕</div>
    <div class="smsi-title-wrapper">
      <div class="smsi-title" id="smsi-title-text"></div>
    </div>
    <div class="smsi-tools">
      <button class="smsi-tool-btn" data-act="key15" type="button">15 键</button>
      <button class="smsi-tool-btn" data-act="key9" type="button">9 键</button>
      <button class="smsi-tool-btn" data-act="theme" type="button">主题</button>
    </div>
  </div>
  
  <div class="smsi-preview" id="smsi-preview-area">
    <div class="smsi-zoom-badge" id="smsi-zoom-badge">80%</div>
    <div class="smsi-unselected-tip" id="smsi-unselected-tip">⚠️ 存在未选中页</div>
    
    <!-- 重置按钮放到预览区右上角 -->
    <div class="smsi-reset-btn-container">
      <div class="smsi-reset-btn" data-act="reset-zoom">
        <div class="smsi-reset-corner smsi-reset-tl"></div>
        <div class="smsi-reset-corner smsi-reset-tr"></div>
        <div class="smsi-reset-corner smsi-reset-bl"></div>
        <div class="smsi-reset-corner smsi-reset-br"></div>
      </div>
    </div>

    <div class="smsi-page-btn prev" data-act="prev">上一页</div>
    <div class="smsi-page-btn next" data-act="next">下一页</div>
    
    <div class="smsi-page-zoom-wrap" id="smsi-page-zoom-wrap" style="transform: scale(0.8) translate(0px, 0px);">
      <div class="smsi-pages">
        <div class="smsi-page" id="smsi-single-page">
          <canvas class="smsi-canvas"></canvas>
          <div class="smsi-pick active" data-act="pick">✓</div>
        </div>
      </div>
    </div>
    
    <div class="smsi-float-page" id="smsi-float-page">1 / 1</div>
  </div>
  
  <div class="smsi-bottom-panel">
    <div class="smsi-slider-bar">
      <div class="smsi-slider-row">
        <div class="smsi-slider-head"><span class="smsi-slider-label">最大行数</span><span class="smsi-slider-val" data-role="rows-val">12 行</span></div>
        <input type="range" class="smsi-slider" data-role="rows-slider" min="1" max="30" step="1" value="12">
      </div>
      <div class="smsi-slider-row">
        <div class="smsi-slider-head"><span class="smsi-slider-label">节奏数量</span><span class="smsi-slider-val" data-role="cols-val">5 列</span></div>
        <input type="range" class="smsi-slider" data-role="cols-slider" min="2" max="8" step="1" value="5">
      </div>
    </div>
    
    <div class="smsi-actions">
      <button class="smsi-btn smsi-icon-random" data-act="random" type="button">🎲</button>
      <button class="smsi-btn smsi-icon" data-act="select-all" type="button" id="btn-select-all">全选</button>
      <button class="smsi-btn smsi-long" data-act="save-long" type="button">长图</button>
      <button class="smsi-btn smsi-primary" data-act="save" type="button">保存</button>
    </div>
  </div>
  
  <div class="smsi-progress-overlay" id="smsi-progress-overlay">
    <div class="smsi-progress-text" id="smsi-progress-text">正在处理...</div>
    <div class="smsi-progress-bar"><div class="smsi-progress-fill" id="smsi-progress-fill"></div></div>
  </div>

  <div class="smsi-theme-panel" data-role="theme-panel">
    <div class="smsi-theme-head"><span>主题与样式</span><div class="smsi-theme-close" data-act="theme-close">✕</div></div>
    <div class="smsi-theme-section"><div class="smsi-theme-label">主题配色</div><div class="smsi-theme-list" data-role="theme-list"></div></div>
    <div class="smsi-theme-section"><div class="smsi-theme-label">按键样式</div><div class="smsi-corner-row" data-role="corner-list"></div></div>
  </div>

  <div class="smsi-jump-modal" id="smsi-jump-modal">
    <div class="smsi-jump-box">
      <p>跳转到页数 (1 - <span id="smsi-total-pages">1</span>)</p>
      <input type="number" class="smsi-jump-input" id="smsi-jump-input" value="1">
      <div class="smsi-jump-actions">
        <button class="smsi-jump-btn-cancel" id="smsi-jump-cancel">取消</button>
        <button class="smsi-jump-btn-ok" id="smsi-jump-ok">确定</button>
      </div>
    </div>
  </div>
`;

export function injectStyle() {
  if (document.getElementById('smsi-style')) return;
  const style = document.createElement('style');
  style.id = 'smsi-style';
  style.textContent = OVERLAY_CSS;
  document.head.appendChild(style);
}