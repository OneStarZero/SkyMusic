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

    // 防止重复创建
    if (document.getElementById('topPermissionGroup')) return;

    const group = document.createElement('div');
    group.id = 'topPermissionGroup';
    group.className = 'top-permission-group';

    // 1. 悬浮窗权限按钮
    const btnOverlay = document.createElement('div');
    btnOverlay.className = 'top-perm-btn';
    btnOverlay.title = "悬浮窗权限";
    btnOverlay.onclick = () => {
        try { window.AndroidBridge.openOverlaySettings(); } catch(e){}
    };

    // 2. 无障碍权限按钮
    const btnA11y = document.createElement('div');
    btnA11y.className = 'top-perm-btn';
    btnA11y.title = "无障碍权限";
    btnA11y.onclick = () => {
        try { window.AndroidBridge.openAccessibilitySettings(); } catch(e){}
    };

    group.appendChild(btnOverlay);
    group.appendChild(btnA11y);
    document.body.appendChild(group);

    // 状态检测与渲染
    function updateStatus() {
        let hasOverlay = false, hasA11y = false;
        try {
            hasOverlay = window.AndroidBridge.checkOverlayPermission ? window.AndroidBridge.checkOverlayPermission() : false;
            hasA11y = window.AndroidBridge.checkAccessibilityPermission ? window.AndroidBridge.checkAccessibilityPermission() : false;
        } catch (e) {}

        btnOverlay.textContent = hasOverlay ? '✓' : '✕';
        btnOverlay.className = `top-perm-btn ${hasOverlay ? 'permitted' : 'denied'}`;

        btnA11y.textContent = hasA11y ? '✓' : '✕';
        btnA11y.className = `top-perm-btn ${hasA11y ? 'permitted' : 'denied'}`;
    }

    // 初始化状态
    updateStatus();
    
    // 当从设置页回到 App 时，刷新状态
    window.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            updateStatus();
        }
    });
}