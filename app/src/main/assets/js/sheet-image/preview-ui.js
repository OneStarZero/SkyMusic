export const OVERLAY_CSS = `
  /* ======== 全局透明 ======== */
  .smsi-root { 
    position:fixed; inset:0; z-index:99999; display:flex; flex-direction:column; 
    background: transparent; 
    color:#F8FAFC; font-family:sans-serif; 
    overscroll-behavior:contain; touch-action:none; 
  }
  ::-webkit-scrollbar { display: none; }

  /* ======== 顶部栏 ======== */
  .smsi-head { 
    display:flex; align-items:center; gap:12px; padding:14px 16px; 
    background: transparent; 
    border-bottom:1px solid rgba(255,255,255,0.2); z-index:10; 
  }
  .smsi-close { 
    width:32px; height:32px; display:flex; align-items:center; justify-content:center; 
    font-size:22px; color:#F8FAFC; cursor:pointer; border-radius:8px; transition:all 0.2s; 
    text-shadow: 0 1px 4px rgba(0,0,0,1);
  }
  .smsi-close:active { background:rgba(255,255,255,0.15); }
  
  .smsi-title-wrapper { flex:1; overflow:hidden; display:flex; align-items:center; }
  .smsi-title { 
    font-size:15px; font-weight:700; white-space:nowrap; color:#FFF; 
    text-shadow: 0 2px 5px rgba(0,0,0,1); 
  }
  
  .smsi-tools { display:flex; gap:8px; align-items:center; }
  .smsi-tool-btn { 
    padding:6px 12px; flex-shrink:0; border-radius:8px; 
    border:1px solid rgba(255,255,255,0.3); 
    background: transparent; 
    color:#FFF; font-size:13px; font-weight:600; cursor:pointer; transition:all 0.2s;
    text-shadow: 0 1px 3px rgba(0,0,0,1);
  }
  .smsi-tool-btn.active {
    background: transparent; 
    border-color:#7DD3FC; 
    color:#7DD3FC;
    box-shadow: 0 0 10px rgba(125,211,252,0.3);
  }
  .smsi-tool-btn:active { transform:scale(0.96); }

  /* ======== 预览区 ======== */
  .smsi-preview { 
    flex:1; overflow-y:auto; overflow-x:hidden;
    position:relative; padding:20px; 
    -webkit-overflow-scrolling: touch;
  }
  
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
  
  .smsi-page { 
    position:relative; border-radius:12px; overflow:hidden; background:#000; 
    box-shadow:0 10px 30px rgba(0,0,0,0.8); 
    width: 100%; max-width: 800px; display: flex; justify-content: center; align-items: center;
  }
  .smsi-page.smsi-unselected { opacity:.35; }
  .smsi-canvas { display:block; width:100%; height:auto; }
  
  .smsi-pick { 
    position:absolute; top:12px; right:12px; width:36px; height:36px; 
    border-radius:50%; display:flex; justify-content:center; align-items:center; 
    cursor:pointer; background:transparent; border:2px solid rgba(255,255,255,0.6); 
    color:transparent; font-size:18px; font-weight:700; transition:all 0.2s; z-index:30; 
  }
  .smsi-pick.active { background:rgba(125,211,252,0.2); border-color:#7DD3FC; color:#7DD3FC; }

  .smsi-reset-btn-container { position: absolute; top: 20px; right: 20px; z-index: 30; }
  .smsi-reset-btn {
    width: 36px; height: 36px; background: transparent; border-radius: 8px;
    display: flex; justify-content: center; align-items: center;
    cursor: pointer; border: 1px solid rgba(255,255,255,0.4);
  }
  .smsi-reset-icon { position: relative; width: 14px; height: 14px; }
  .smsi-reset-icon::before { content: ''; position: absolute; top: 0; left: 0; width: 4px; height: 4px; border-top: 2px solid #FFF; border-left: 2px solid #FFF; }
  .smsi-reset-icon::after { content: ''; position: absolute; bottom: 0; right: 0; width: 4px; height: 4px; border-bottom: 2px solid #FFF; border-right: 2px solid #FFF; }
  .smsi-reset-icon-inner-1 { position: absolute; top: 0; right: 0; width: 4px; height: 4px; border-top: 2px solid #FFF; border-right: 2px solid #FFF; }
  .smsi-reset-icon-inner-2 { position: absolute; bottom: 0; left: 0; width: 4px; height: 4px; border-bottom: 2px solid #FFF; border-left: 2px solid #FFF; }

  .smsi-zoom-badge { 
    position:fixed; top:70px; left:20px; background:transparent; 
    color:#FFF; padding:4px 10px; border-radius:8px; font-size:12px; font-weight:700; 
    z-index:30; pointer-events:none; border: 1px solid rgba(255,255,255,0.3);
    text-shadow: 0 1px 3px rgba(0,0,0,1);
  }
  
  /* ★ 未选中提示框：带翻页版 */
  .smsi-unselected-tip { 
    position:fixed; top:70px; left:50%; transform:translateX(-50%); 
    background: rgba(127,29,29,0.85); 
    border:1px solid #F87171; 
    border-radius:8px; padding:6px 8px; z-index:30; display:none; 
    width: 85vw; max-height: 25vh; 
    box-shadow: 0 4px 15px rgba(248,113,113,0.4);
    flex-direction: column; 
  }
  
  .smsi-unselected-tip.smsi-show { display:flex; }

  .tip-header {
    display: flex; justify-content: space-between; align-items: center;
    font-size: 12px; color: #FCA5A5; font-weight: 600; margin-bottom: 6px; padding: 0 4px;
  }

  .tip-pagination { display: flex; gap: 6px; }
  .tip-page-nav {
    padding: 2px 8px; background: rgba(248,113,113,0.2);
    border: 1px solid rgba(248,113,113,0.5); border-radius: 4px;
    font-size: 11px; color: #FFF; cursor: pointer; transition: all 0.15s;
  }
  .tip-page-nav:active { background: #F87171; }
  .tip-page-nav.smsi-disabled { opacity: 0.3; pointer-events: none; }

  .tip-btn-container {
    display: flex; flex-wrap: wrap; gap: 4px; overflow-y: auto;
    align-content: flex-start; -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain; justify-content: center;
  }
  .tip-btn-container::-webkit-scrollbar { display: none; }

  .tip-page-btn {
    padding: 2px 6px; background: rgba(248,113,113,0.2);
    border: 1px solid rgba(248,113,113,0.4); color: #FCA5A5;
    border-radius: 4px; font-size: 11px; font-weight: 700;
    cursor: pointer; text-align: center; min-width: 24px; transition: all 0.15s;
  }
  .tip-page-btn:active { transform: scale(0.9); background: #F87171; color: #FFF; }

  /* 底部控件 */
  .smsi-page-btn { 
    position:fixed; bottom: 200px; width: auto; padding: 8px 20px; height: 40px; 
    background:transparent; border-radius:20px; display:flex; justify-content:center; align-items:center; 
    font-size:14px; font-weight:700; color:#FFF; z-index:20; cursor:pointer; user-select:none; 
    border:1px solid rgba(255,255,255,0.3); transition:all 0.2s; 
    text-shadow: 0 1px 3px rgba(0,0,0,1);
  }
  .smsi-page-btn.prev { left:20px; }
  .smsi-page-btn.next { right:20px; }
  .smsi-page-btn.smsi-disabled { opacity:0.3; pointer-events:none; }

  .smsi-float-page { 
    position:fixed; bottom:210px; left:50%; transform:translateX(-50%); background:transparent; 
    border:1px solid rgba(255,255,255,0.3); color:#FFF; padding:6px 16px; border-radius:20px; 
    font-size:13px; font-weight:700; z-index:30; cursor:pointer; 
    text-shadow: 0 1px 3px rgba(0,0,0,1);
  }

  .smsi-bottom-panel { 
    border-top: 1px solid rgba(255,255,255,0.2); 
    display:flex; flex-direction:column; flex:0 0 auto; z-index:10;
    background: transparent; 
  }
  
  .smsi-slider-bar { display:flex; flex-direction:column; gap:12px; padding:16px 20px; border-bottom:1px solid rgba(255,255,255,0.1); }
  .smsi-slider-row { display:flex; flex-direction:column; gap:6px; }
  .smsi-slider-head { display:flex; align-items:center; justify-content:space-between; }
  .smsi-slider-label { font-size:13px; color:#FFF; font-weight:600; text-shadow: 0 1px 4px rgba(0,0,0,1); }
  .smsi-slider-val { font-size:12px; font-weight:700; color:#7DD3FC; background:transparent; padding:2px 8px; border-radius:6px; border: 1px solid rgba(125,211,252,0.4); text-shadow: 0 1px 2px rgba(0,0,0,1); }
  .smsi-slider { width:100%; height:6px; -webkit-appearance:none; background:rgba(255,255,255,0.2); border-radius:3px; outline:none; }
  .smsi-slider::-webkit-slider-thumb { -webkit-appearance:none; width:20px; height:20px; border-radius:50%; background:#7DD3FC; cursor:pointer; box-shadow:0 2px 6px rgba(0,0,0,0.5); }

  .smsi-actions { display:flex; gap:8px; padding:12px 16px calc(12px + env(safe-area-inset-bottom)); align-items: center; }
  .smsi-btn { border:none; font-weight:700; cursor:pointer; transition:all 0.2s; display:flex; align-items:center; justify-content:center; border-radius:12px; height: 44px; padding: 0; }
  .smsi-btn:active { transform:scale(0.97); }
  
  .smsi-btn.smsi-icon-random { flex: 0 0 44px; width: 44px; font-size: 20px; background: transparent; color:#FFF; border: 1px solid rgba(255,255,255,0.3); }
  .smsi-btn.smsi-icon { flex: 0 0 76px; font-size:13px; background: transparent; color:#FFF; border: 1px solid rgba(255,255,255,0.3); text-shadow: 0 1px 3px rgba(0,0,0,1); }
  .smsi-btn.smsi-long { flex: 1; font-size:13px; background: transparent; color:#FFF; border:1px solid rgba(255,255,255,0.3); text-shadow: 0 1px 3px rgba(0,0,0,1); }
  .smsi-btn.smsi-primary { flex: 3; font-size:15px; background:transparent; color:#7DD3FC; border: 1px solid #7DD3FC; text-shadow: 0 0 10px rgba(125,211,252,0.5); }

  /* ======== 主题面板 ======== */
  .smsi-theme-panel { 
    position:absolute; top: 50%; left: 50%; transform: translate(-50%, -45%) scale(0.95); 
    opacity: 0; pointer-events: none; width: min(92%, 400px); max-height: 75vh; 
    background: rgba(11, 17, 32, 0.75); 
    border: 1px solid rgba(255, 255, 255, 0.3); border-radius: 24px;
    display: flex; flex-direction: column; z-index: 100; overflow: hidden; 
    box-shadow: 0 20px 40px rgba(0,0,0,0.8);
    transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease;
  }
  .smsi-theme-panel.smsi-show { transform: translate(-50%, -50%) scale(1); opacity: 1; pointer-events: auto; }
  
  .smsi-theme-head { display:flex; align-items:center; justify-content:space-between; padding:18px 20px; border-bottom:1px solid rgba(255,255,255,0.2); font-size:16px; font-weight:800; color:#FFF; text-shadow: 0 1px 4px rgba(0,0,0,1); }
  .smsi-theme-close { width:28px; height:28px; display:flex; align-items:center; justify-content:center; font-size:16px; color:#FFF; cursor:pointer; border-radius:50%; background: transparent; border: 1px solid rgba(255,255,255,0.3); }
  
  .smsi-theme-body-scroll { flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch; padding-right: 4px; }
  .smsi-theme-body-scroll::-webkit-scrollbar { width: 6px; display: block; }
  .smsi-theme-body-scroll::-webkit-scrollbar-track { background: rgba(255,255,255,0.05); border-radius: 3px; }
  .smsi-theme-body-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.3); border-radius: 3px; }
  
  .smsi-theme-section { padding: 16px 20px; }
  .smsi-theme-section:first-of-type { padding-bottom: 8px; } 
  .smsi-theme-section:last-of-type { padding-top: 8px; padding-bottom: 24px; } 
  
  .smsi-theme-label { font-size:12px; color:#7DD3FC; margin-bottom:12px; font-weight:800; letter-spacing:1px; text-shadow: 0 1px 3px rgba(0,0,0,1); }
  
  .smsi-theme-list { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; }
  .smsi-theme-item { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; padding:10px 0; border-radius: 12px; background: transparent; border:1px solid rgba(255,255,255,0.1); cursor:pointer; font-size:11px; color:#FFF; text-align: center; transition:all 0.2s; text-shadow: 0 1px 2px rgba(0,0,0,1); }
  .smsi-theme-item.smsi-selected { background:transparent; color:#7DD3FC; border-color:#7DD3FC; font-weight: 700; box-shadow: 0 0 10px rgba(125,211,252,0.2); }
  .smsi-theme-swatch { position:relative; width:32px; height:32px; flex:0 0 auto; }
  .smsi-swatch-dot { position:absolute; border-radius:50%; display:block; }
  .smsi-swatch-bg { width:32px; height:32px; }
  .smsi-swatch-fill { width:20px; height:20px; left:6px; top:6px; }
  .smsi-swatch-alt { width:10px; height:10px; left:11px; top:11px; }

  .smsi-corner-row { display: flex; gap: 10px; justify-content: space-between; }
  .smsi-corner-item { flex: 1; display:flex; flex-direction:column; align-items:center; gap:8px; padding:12px 8px; border-radius:12px; background:transparent; border:1px solid rgba(255,255,255,0.1); cursor:pointer; font-size:12px; color:#FFF; transition:all 0.2s; text-shadow: 0 1px 2px rgba(0,0,0,1); }
  .smsi-corner-item.smsi-selected { background:transparent; color:#7DD3FC; border-color:#7DD3FC; font-weight: 700; box-shadow: 0 0 10px rgba(125,211,252,0.2); }
  .smsi-corner-preview { width:36px; height:36px; display:flex; align-items:center; justify-content:center; }

  .smsi-theme-backdrop { position: absolute; inset: 0; background: transparent; z-index: 99; opacity: 0; pointer-events: none; }
  .smsi-theme-backdrop.smsi-show { opacity: 1; pointer-events: auto; }

  /* ======== ★ 保存进度遮罩与预计时间 ======== */
  .smsi-progress-overlay { 
    position:absolute; inset:0; background:rgba(0,0,0,0.7); z-index:100; 
    display:flex; flex-direction:column; align-items:center; justify-content:center; 
    opacity:0; pointer-events:none; transition: opacity 0.3s ease;
  }
  .smsi-progress-overlay.smsi-show { opacity:1; pointer-events:auto; }
  
  .smsi-progress-box {
    background: rgba(15,23,42,0.9);
    border: 1px solid #7DD3FC;
    border-radius: 16px;
    padding: 24px;
    width: 80%;
    max-width: 300px;
    text-align: center;
    box-shadow: 0 10px 30px rgba(125,211,252,0.2);
    transform: scale(0.9);
    transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .smsi-progress-overlay.smsi-show .smsi-progress-box {
    transform: scale(1);
  }

  .smsi-progress-text { color:#FFF; font-size:15px; font-weight:700; margin-bottom: 6px; text-shadow: 0 1px 3px rgba(0,0,0,1); }
  .smsi-progress-time { color:#7DD3FC; font-size:12px; font-weight:600; margin-bottom: 16px; }
  
  .smsi-progress-bar { width:100%; height:8px; background:rgba(255,255,255,0.1); border-radius:4px; overflow:hidden; position: relative; }
  .smsi-progress-fill { height:100%; background:linear-gradient(90deg, #38BDF8, #7DD3FC); width:0%; transition:width 0.2s; box-shadow: 0 0 10px #7DD3FC; }
  
  .smsi-progress-percent {
    position: absolute; right: 0; top: -20px; font-size: 11px; color: #7DD3FC; font-weight: 700;
  }

  /* 其他模态框去模糊 */
  .smsi-jump-modal { position:absolute; inset:0; background:rgba(0,0,0,0.6); z-index:50; display:none; justify-content:center; align-items:center; }
  .smsi-jump-modal.smsi-show { display:flex; }
  .smsi-jump-box { background:rgba(15,23,42,0.95); padding:20px; border-radius:16px; width:80%; max-width:300px; text-align:center; border:1px solid rgba(255,255,255,0.2); box-shadow: 0 10px 30px rgba(0,0,0,0.8); }
  .smsi-jump-box p { margin:0 0 12px 0; color:#FFF; font-size:14px; text-shadow: 0 1px 3px rgba(0,0,0,1); }
  .smsi-jump-input { width:100%; padding:10px; border-radius:8px; border:1px solid rgba(255,255,255,0.4); background:rgba(0,0,0,0.2); color:#FFF; text-align:center; font-size:16px; outline:none; margin-bottom:16px; }
  .smsi-jump-actions { display:flex; gap:10px; }
  .smsi-jump-actions button { flex:1; padding:10px; border:1px solid rgba(255,255,255,0.3); border-radius:8px; font-weight:700; cursor:pointer; background:rgba(255,255,255,0.1); color:#FFF; }
  .smsi-jump-btn-ok { border-color:#7DD3FC; color:#7DD3FC; background: rgba(125,211,252,0.1); }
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
    <div class="smsi-unselected-tip" id="smsi-unselected-tip"></div>
    
    <div class="smsi-reset-btn-container">
      <div class="smsi-reset-btn" data-act="reset-zoom">
        <div class="smsi-reset-icon">
            <div class="smsi-reset-icon-inner-1"></div>
            <div class="smsi-reset-icon-inner-2"></div>
        </div>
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
        <div class="smsi-slider-head"><span class="smsi-slider-label">每页行数</span><span class="smsi-slider-val" data-role="rows-val">12 行</span></div>
        <input type="range" class="smsi-slider" data-role="rows-slider" min="1" max="30" step="1" value="12">
      </div>
      <div class="smsi-slider-row">
        <div class="smsi-slider-head"><span class="smsi-slider-label">每页列数</span><span class="smsi-slider-val" data-role="cols-val">5 列</span></div>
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

  <div class="smsi-theme-backdrop" data-act="theme-close"></div>
  
  <div class="smsi-theme-panel" data-role="theme-panel">
    <div class="smsi-theme-head"><span>主题与样式</span><div class="smsi-theme-close" data-act="theme-close">✕</div></div>
    <div class="smsi-theme-body-scroll">
      <div class="smsi-theme-section">
        <div class="smsi-theme-label">主题配色</div>
        <div class="smsi-theme-list" data-role="theme-list"></div>
      </div>
      <div class="smsi-theme-section">
        <div class="smsi-theme-label">按键样式</div>
        <div class="smsi-corner-row" data-role="corner-list"></div>
      </div>
    </div>
  </div>
  
  <!-- ★ 更新后的进度遮罩 -->
  <div class="smsi-progress-overlay" id="smsi-progress-overlay">
    <div class="smsi-progress-box">
      <div class="smsi-progress-text" id="smsi-progress-text">正在处理...</div>
      <div class="smsi-progress-time" id="smsi-progress-time">预计剩余: 计算中...</div>
      <div class="smsi-progress-bar">
        <div class="smsi-progress-fill" id="smsi-progress-fill"></div>
        <div class="smsi-progress-percent" id="smsi-progress-percent">0%</div>
      </div>
    </div>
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