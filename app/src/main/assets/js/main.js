import { initMidi } from './midi-parser.js';
import { initRandomBackground } from './bg.js';
import { initAutoModels } from './modelRegistry.js';
import { showToast } from './ui.js';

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
    
    // 确保进度条 DOM 存在
    if (!progressBar) {
        console.warn("未找到进度条 DOM，跳过加载动画");
        return;
    }

    window.SkyMusicModels = { selected: null, map: {}, list: [] };

    function updateLoadState(title, sub, percent) {
        if (loadStatus) loadStatus.textContent = title;
        if (loadSubStatus) loadSubStatus.textContent = sub;
        if (progressText) progressText.textContent = Math.round(percent) + '%';
        if (progressBar) progressBar.style.width = percent + '%';
    }

    // 全局错误捕获，防止卡死在 0%
    window.addEventListener('error', (e) => {
        updateLoadState('发生了一个小故障', e.message || '未知错误', 100);
        setTimeout(() => hideLoadingOverlay(loadingScreen), 1000);
    });

    window.addEventListener('unhandledrejection', (e) => {
        const reason = e.reason?.message || e.reason || '未处理的异步异常';
        updateLoadState('发生了一个小故障', reason, 100);
        setTimeout(() => hideLoadingOverlay(loadingScreen), 1000);
    });

    // 1. 初始化进度 (10%)
    updateLoadState('正在初始化核心模块...', '加载本地配置', 10);

    setTimeout(() => {
        // 2. 进度条背景 (40%)
        updateLoadState('正在生成背景光影...', '初始化本地资源', 40);
        try {
            initRandomBackground();
            const canvas = document.getElementById('bgCanvas');
            if (canvas) canvas.classList.add('loaded');
        } catch (err) {
            console.warn("背景初始化失败", err);
        }

        // 3. 加载模型 (75%)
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
                
                // 启动后渲染权限卡片 (如果存在)
                if (typeof renderPermissionUI === 'function') renderPermissionUI();
            } catch (err) {
                console.warn("[AutoModelsFallback]", err);
                initMidi();
                if (typeof renderPermissionUI === 'function') renderPermissionUI();
            }

            // 4. 完成加载 (100%)
            setTimeout(() => {
                updateLoadState('准备就绪', '欢迎使用 SkyMusic', 100);
                setTimeout(() => {
                    hideLoadingOverlay(loadingScreen);
                }, 600);
            }, 400);
        }, 200);
    }, 500);

    // 终极安全网：如果 5 秒内没加载完，强制跳过加载页
    setTimeout(() => {
        hideLoadingOverlay(loadingScreen);
    }, 5000);
});