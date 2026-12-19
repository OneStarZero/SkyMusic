// app/src/main/assets/js/app-ui.js

// ==========================================
// 动态版本号填充逻辑
// ==========================================
window.onAppVersionReady = function(version) {
    window.APP_VERSION = version;
    updateVersionUI();
};

function updateVersionUI() {
    const v = window.APP_VERSION || "0.2.2"; 
    const els = ['app-version-loading', 'app-version-subtitle', 'app-version-settings'];
    els.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = `v${v}`;
    });
}

document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.AndroidBridge !== 'undefined' && typeof window.AndroidBridge.getAppVersion === 'function') {
        try { window.APP_VERSION = window.AndroidBridge.getAppVersion(); } catch (e) { window.APP_VERSION = "0.2.2"; }
    } else {
        window.APP_VERSION = "0.2.2";
    }
    updateVersionUI();

    const btnSettings = document.getElementById('btn-settings');
    const settingsPage = document.getElementById('settings-page');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    const btnRefreshBg = document.getElementById('btn-refresh-bg');
    const isBrowser = !window.AndroidBridge;

    if (btnRefreshBg) {
        btnRefreshBg.addEventListener('click', (e) => {
            if (window.refreshRandomBackground) {
                window.refreshRandomBackground();
                const icon = e.currentTarget.querySelector('.icon-rotate');
                if (icon) {
                    icon.style.transform = 'rotate(360deg)';
                    setTimeout(() => { icon.style.transform = 'rotate(0deg)'; }, 400);
                }
            }
        });
    }

    if (btnSettings && settingsPage) {
        btnSettings.addEventListener('click', () => {
            settingsPage.style.display = 'flex';
            void settingsPage.offsetWidth;
            settingsPage.style.opacity = '1';
            settingsPage.style.transform = 'translateX(0) scale(1)';
        });
    }
    if (btnCloseSettings && settingsPage) {
        btnCloseSettings.addEventListener('click', () => {
            settingsPage.style.opacity = '0';
            settingsPage.style.transform = 'translateX(20px) scale(0.95)';
            setTimeout(() => { settingsPage.style.display = 'none'; }, 300);
        });
    }

    document.getElementById('set-overlay')?.addEventListener('click', () => {
        if (isBrowser) alert("【提示】该功能仅在 App 内可用。");
        else if (window.AndroidBridge.openOverlaySettings) window.AndroidBridge.openOverlaySettings();
    });
    document.getElementById('set-a11y')?.addEventListener('click', () => {
        if (isBrowser) alert("【提示】该功能仅在 App 内可用。");
        else if (window.AndroidBridge.openAccessibilitySettings) window.AndroidBridge.openAccessibilitySettings();
    });

    const versionCard = document.getElementById('set-version-card');
    if (versionCard) {
        versionCard.addEventListener('click', async () => {
            const actionText = versionCard.querySelector('.setting-action');
            const { checkForUpdates } = await import('./update-checker.js');
            checkForUpdates((statusText) => {
                if (actionText) actionText.textContent = statusText;
            });
        });
    }

    document.getElementById('set-github')?.addEventListener('click', () => {
        if (window.AndroidBridge && typeof window.AndroidBridge.openExternalUrl === 'function') {
            window.AndroidBridge.openExternalUrl('https://github.com/OneStarZero/SkyMusic');
        } else {
            window.open('https://github.com/OneStarZero/SkyMusic', '_blank');
        }
    });
});

/* 安全区：监听原生状态同步（若 app-ui 使用了自定义事件） */
(function(){
    const orig = window.onNativeStateSync;
    window.onNativeStateSync = function(state){
        try {
            if (typeof orig === 'function') orig(state);
        } catch(_) {}
        try {
            const raw = typeof state === 'string' ? JSON.parse(state) : state;
            if (raw && raw.safeTop !== undefined && window.setSafeAreaFromNative) {
                window.setSafeAreaFromNative(raw.safeTop||0, raw.safeBottom||0, raw.safeLeft||0, raw.safeRight||0);
            }
        } catch(_) {}
    };
})();

/* ===== App 端更新检测：优先原生桥接，避免 file:// CORS ===== */
(function(){
    window.onUpdateChecked = window.onUpdateChecked || function(cb, payload){
        try {
            const data = JSON.parse(payload);
            if (window.__updateCheckResolvers && window.__updateCheckResolvers[cb]) {
                window.__updateCheckResolvers[cb](data);
                delete window.__updateCheckResolvers[cb];
            }
        } catch(_) {}
    };
    window.__updateCheckResolvers = window.__updateCheckResolvers || {};
    window.nativeCheckUpdate = function(url){
        return new Promise((resolve) => {
            if (!(window.AndroidBridge && window.AndroidBridge.checkUpdate)) {
                resolve({ ok:false, code:-1, error:"no bridge" });
                return;
            }
            const cb = "cb_" + Date.now() + "_" + Math.floor(Math.random()*10000);
            window.__updateCheckResolvers[cb] = resolve;
            try { window.AndroidBridge.checkUpdate(url || "", cb); }
            catch(e){ resolve({ ok:false, code:-1, error:String(e) }); }
        });
    };
})();
