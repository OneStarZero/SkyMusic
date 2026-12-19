/* =======================================================
   SkyMusic · 安全区控制（全透明可见 + 全 UI 实时生效）
   ======================================================= */
(function () {
    const DEFAULTS = { top: 0, bottom: 0, left: 0, right: 0 };
    const KEY = 'skymusic_safe_area';

    function clamp(v) {
        const n = Number(v);
        if (!isFinite(n)) return 0;
        return Math.max(0, Math.min(120, Math.round(n)));
    }
    function loadLocal() {
        try {
            const raw = localStorage.getItem(KEY);
            if (!raw) return { ...DEFAULTS };
            const o = JSON.parse(raw);
            return { top: clamp(o.top), bottom: clamp(o.bottom), left: clamp(o.left), right: clamp(o.right) };
        } catch (_) { return { ...DEFAULTS }; }
    }
    function saveLocal(v) {
        try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {}
        try {
            if (window.AndroidBridge && window.AndroidBridge.setSafeArea) {
                window.AndroidBridge.setSafeArea(v.top, v.bottom, v.left, v.right);
            }
        } catch (_) {}
    }

    function applyToDOM(v) {
        const root = document.documentElement;
        root.style.setProperty('--safe-top', v.top + 'px');
        root.style.setProperty('--safe-bottom', v.bottom + 'px');
        root.style.setProperty('--safe-left', v.left + 'px');
        root.style.setProperty('--safe-right', v.right + 'px');
        // 触发全局重排（fixed 元素依赖 CSS 变量已即时响应）
        try { document.documentElement.offsetHeight; } catch(_) {}

        const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setText('safeTopVal', v.top + 'dp');
        setText('safeBottomVal', v.bottom + 'dp');
        setText('safeLeftVal', v.left + 'dp');
        setText('safeRightVal', v.right + 'dp');
        setText('safeVisTop', '上 ' + v.top + 'dp');
        setText('safeVisBottom', '下 ' + v.bottom + 'dp');
        setText('safeVisLeft', '左 ' + v.left + 'dp');
        setText('safeVisRight', '右 ' + v.right + 'dp');

        ['Top', 'Bottom', 'Left', 'Right'].forEach(dir => {
            const sl = document.getElementById('safe' + dir + 'Slider');
            const val = v[dir.toLowerCase()];
            if (sl) sl.value = val;
        });
    }

    let current = loadLocal();
    applyToDOM(current);

    window.openSafeAreaPage = function () {
        try { if (window.AndroidBridge && window.AndroidBridge.setTopBarVisible) window.AndroidBridge.setTopBarVisible(false); } catch(_) {}
        const p = document.getElementById('safe-area-page');
        const ov = document.getElementById('safe-visual-overlay');
        if (p) { p.classList.add('show'); p.setAttribute('aria-hidden', 'false'); }
        if (ov) { ov.classList.add('show'); ov.setAttribute('aria-hidden', 'false'); }
        bindSliders();
        applyToDOM(current);
    };
    window.closeSafeAreaPage = function () {
        try { if (window.AndroidBridge && window.AndroidBridge.setTopBarVisible) window.AndroidBridge.setTopBarVisible(true); } catch(_) {}
        const p = document.getElementById('safe-area-page');
        const ov = document.getElementById('safe-visual-overlay');
        if (p) { p.classList.remove('show'); p.setAttribute('aria-hidden', 'true'); }
        if (ov) { ov.classList.remove('show'); ov.setAttribute('aria-hidden', 'true'); }
    };
    window.resetSafeArea = function () {
        current = { ...DEFAULTS };
        saveLocal(current);
        applyToDOM(current);
    };

    let bound = false;
    function bindSliders() {
        if (bound) return;
        bound = true;
        ['Top', 'Bottom', 'Left', 'Right'].forEach(dir => {
            const sl = document.getElementById('safe' + dir + 'Slider');
            if (!sl) return;
            sl.addEventListener('input', () => {
                const val = clamp(sl.value);
                current[dir.toLowerCase()] = val;
                applyToDOM(current);
            });
            sl.addEventListener('change', () => saveLocal(current));
        });
    }

    window.setSafeAreaFromNative = function (top, bottom, left, right) {
        current = { top: clamp(top), bottom: clamp(bottom), left: clamp(left), right: clamp(right) };
        applyToDOM(current);
        saveLocal(current);
    };
    window.getSafeArea = () => ({ ...current });
})();


/* 导出弹窗/长图预览出现时，强制重排安全区 */
(function(){
    const obs = new MutationObserver((muts) => {
        for (const m of muts) {
            if (m.type === 'childList') {
                const nodes = [...m.addedNodes];
                if (nodes.some(n => n.nodeType === 1 && (n.id || n.className || '').toString().match(/smsi|preview|sheet|long|modal/i))) {
                    if (window.getSafeArea) {
                        const v = window.getSafeArea();
                        const root = document.documentElement;
                        root.style.setProperty('--safe-top', v.top + 'px');
                        root.style.setProperty('--safe-bottom', v.bottom + 'px');
                        root.style.setProperty('--safe-left', v.left + 'px');
                        root.style.setProperty('--safe-right', v.right + 'px');
                    }
                }
            }
        }
    });
    obs.observe(document.body, { childList: true, subtree: true });
})();
