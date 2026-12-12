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