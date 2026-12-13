document.addEventListener('DOMContentLoaded', () => {
    const isApp = typeof window.AndroidBridge !== 'undefined';

    // 拆分控制粒度：可以独立控制右上角按钮和主标题
    window.toggleToolbarUI = function(show, target = 'all') {
        const actions = document.getElementById('top-right-actions');
        const mainHeader = document.getElementById('main-app-header');
        
        if (target === 'all' || target === 'actions') {
            if (actions) actions.style.display = show ? 'flex' : 'none';
        }
        if (target === 'all' || target === 'header') {
            if (mainHeader) mainHeader.style.display = show ? 'block' : 'none';
        }
    };

    // 初始化：确保默认全部显示
    window.toggleToolbarUI(true);
        if(window.AndroidBridge && window.AndroidBridge.setTopBarVisible) window.AndroidBridge.setTopBarVisible(true);

    // 浏览器环境隐藏原生专属按钮
    if (!isApp) {
        document.querySelectorAll('.native-only').forEach(el => {
            el.style.display = 'none';
        });
    }

    // ==================== 按钮事件 ====================
    document.getElementById('btn-toolbar-refresh')?.addEventListener('click', () => {
        if (window.refreshRandomBackground) window.refreshRandomBackground();
    });

    const settingsPage = document.getElementById('settings-page');
    
    document.getElementById('btn-settings')?.addEventListener('click', () => {
        // ★ 修改：打开设置页时，只隐藏右上角按钮，保留主标题
        window.toggleToolbarUI(false, 'actions');
        if(window.AndroidBridge && window.AndroidBridge.setTopBarVisible) window.AndroidBridge.setTopBarVisible(false);
        settingsPage.style.display = 'flex';
        void settingsPage.offsetWidth;
        settingsPage.classList.add('show');
    });

    document.getElementById('btn-close-settings')?.addEventListener('click', () => {
        // 关闭时全部恢复
        window.toggleToolbarUI(true);
        if(window.AndroidBridge && window.AndroidBridge.setTopBarVisible) window.AndroidBridge.setTopBarVisible(true);
        settingsPage.classList.remove('show');
        setTimeout(() => { settingsPage.style.display = 'none'; }, 450);
    });

    // ==================== 其他逻辑 ====================
    document.getElementById('set-overlay')?.addEventListener('click', () => window.AndroidBridge?.openOverlaySettings());
    document.getElementById('set-a11y')?.addEventListener('click', () => window.AndroidBridge?.openAccessibilitySettings());
    document.getElementById('set-github')?.addEventListener('click', () => window.open('https://github.com/OneStarZero/SkyMusic', '_blank'));

    const limitModal = document.getElementById('smsi-modal-limit');
    document.getElementById('smsi-btn-cancel-limit')?.addEventListener('click', () => limitModal.classList.remove('smsi-show'));
    document.getElementById('smsi-btn-save-split')?.addEventListener('click', () => {
        limitModal.classList.remove('smsi-show');
        window.dispatchEvent(new CustomEvent('smsi:save-split'));
    });

    document.getElementById('dropZone').addEventListener('click', function(e) {
        if (e.target.tagName === 'INPUT') return;
        if (isApp && window.AndroidBridge.openMidiPicker) {
            e.preventDefault();
            window.AndroidBridge.openMidiPicker();
        }
    });

    // ==================== 原生桥接守卫 ====================
    window.onNativeStateSync = function(rawState) {
        const settingsPage = document.getElementById('settings-page');
        const previewRoot = document.querySelector('.smsi-root');
        
        const isSettingsOpen = settingsPage && settingsPage.classList.contains('show');
        const isPreviewOpen = previewRoot && previewRoot.style.display !== 'none';
        
        // 只有在完全空闲的主界面下，才强制恢复 UI
        if (!isSettingsOpen && !isPreviewOpen) {
            window.toggleToolbarUI(true);
        if(window.AndroidBridge && window.AndroidBridge.setTopBarVisible) window.AndroidBridge.setTopBarVisible(true);
        }
    };
});