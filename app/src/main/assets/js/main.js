import { initMidi } from './midi-parser.js';
import { initRandomBackground } from './bg.js';
import { initAutoModels } from './modelRegistry.js';
import { showToast } from './ui.js';

// 全局 Loading 遮罩层隐藏
function hideLoadingOverlay(loadingScreen) {
    if (!loadingScreen) return;
    loadingScreen.style.transition = 'opacity 0.5s ease, visibility 0.5s';
    loadingScreen.style.opacity = '0';
    loadingScreen.style.visibility = 'hidden';
    setTimeout(() => {
        loadingScreen.style.display = 'none';
    }, 500);
}

document.addEventListener('DOMContentLoaded', () => {
    const loadingScreen = document.getElementById('loading-screen');
    const loadStatus = document.getElementById('loadStatus');
    const loadSubStatus = document.getElementById('loadSubStatus');
    const progressText = document.getElementById('loadProgressText');
    const progressBar = document.getElementById('loadProgressBar');
    const progressGlow = document.getElementById('loadProgressGlow');

    window.SkyMusicModels = { selected: null, map: {}, list: [] };

    function updateLoadState(title, sub, percent) {
        if (loadStatus) loadStatus.textContent = title;
        if (loadSubStatus) loadSubStatus.textContent = sub;
        if (progressText) progressText.textContent = Math.round(percent) + '%';
        if (progressBar) progressBar.style.width = percent + '%';
        if (progressGlow) progressGlow.style.left = `calc(${percent}% - 50px)`;
    }

    window.addEventListener('error', (e) => {
        updateLoadState('发生了一个小故障', e.message || '未知错误', 100);
        setTimeout(() => hideLoadingOverlay(loadingScreen), 1000);
    });

    window.addEventListener('unhandledrejection', (e) => {
        const reason = e.reason?.message || e.reason || '未处理的异步异常';
        updateLoadState('发生了一个小故障', reason, 100);
        setTimeout(() => hideLoadingOverlay(loadingScreen), 1000);
    });

    updateLoadState('正在初始化核心模块...', '加载本地配置', 10);

    setTimeout(() => {
        updateLoadState('正在生成背景光影...', '初始化本地资源', 40);
        try {
            initRandomBackground();
            const canvas = document.getElementById('bgCanvas');
            if (canvas) canvas.classList.add('loaded');
        } catch (err) {}

        setTimeout(async () => {
            updateLoadState('正在加载 MIDI 解析引擎...', '初始化本地模型', 75);
            try {
                const { models, modelMap } = await initAutoModels({
                    containerId: 'modelContainer',
                    defaultMode: 'fastpro'
                });
                window.SkyMusicModels.selected = models[0];
                window.SkyMusicModels.list = models || [];
                window.SkyMusicModels.map = modelMap || {};
                initMidi();
                renderPermissionUI();
            } catch (err) {
                initMidi();
                renderPermissionUI();
            }

            setTimeout(() => {
                updateLoadState('准备就绪', '欢迎使用 SkyMusic', 100);
                setTimeout(() => hideLoadingOverlay(loadingScreen), 600);
            }, 400);
        }, 200);
    }, 500);

    setTimeout(() => hideLoadingOverlay(loadingScreen), 5000);
});

// ==========================================
// ★ 左上角权限小按钮渲染逻辑
// ==========================================
function renderPermissionUI() {
    if (typeof window.AndroidBridge === 'undefined') return;
    if (document.getElementById('topPermissionGroup')) return;

    const group = document.createElement('div');
    group.id = 'topPermissionGroup';
    group.className = 'top-permission-group';

    // 胶囊按钮结构
    const btnOverlay = document.createElement('div');
    btnOverlay.className = 'top-perm-capsule';
    btnOverlay.onclick = () => { try { window.AndroidBridge.openOverlaySettings(); } catch(e){} };

    const btnA11y = document.createElement('div');
    btnA11y.className = 'top-perm-capsule';
    btnA11y.onclick = () => { try { window.AndroidBridge.openAccessibilitySettings(); } catch(e){} };

    group.appendChild(btnOverlay);
    group.appendChild(btnA11y);
    document.body.appendChild(group);

    function updateStatus() {
        let hasOverlay = false, hasA11y = false;
        try {
            hasOverlay = window.AndroidBridge.checkOverlayPermission ? window.AndroidBridge.checkOverlayPermission() : false;
            hasA11y = window.AndroidBridge.checkAccessibilityPermission ? window.AndroidBridge.checkAccessibilityPermission() : false;
        } catch (e) {}

        // ★ 使用 Unicode 字符 ✓ 和 ✕，不再使用 Emoji
        btnOverlay.innerHTML = hasOverlay ? '✓ 悬浮窗' : '✕ 悬浮窗';
        btnOverlay.className = `top-perm-capsule ${hasOverlay ? 'permitted' : 'denied'}`;

        btnA11y.innerHTML = hasA11y ? '✓ 无障碍' : '✕ 无障碍';
        btnA11y.className = `top-perm-capsule ${hasA11y ? 'permitted' : 'denied'}`;
    }

    updateStatus();
    window.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') updateStatus();
    });
}