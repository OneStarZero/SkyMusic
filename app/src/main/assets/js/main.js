import { initMidi } from './midi-parser.js';
import { initRandomBackground } from './bg.js';
import { initAutoModels } from './modelRegistry.js';
import { initUpdater } from './updater.js';

// 全局 Loading 隐藏函数
function hideLoadingOverlay(loadingScreen) {
    if (!loadingScreen) return;
    loadingScreen.classList.add('hidden');
    loadingScreen.style.transition = 'opacity 0.5s ease, visibility 0.5s';
    loadingScreen.style.opacity = '0';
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

    // 初始化模型注册表挂载点
    window.SkyMusicModels = {
        selected: null,
        map: {},
        list: []
    };

    // 🌟 状态更新函数
    function updateLoadState(title, sub, percent) {
        if (loadStatus) loadStatus.textContent = title;
        if (loadSubStatus) loadSubStatus.textContent = sub;
        if (progressText) progressText.textContent = Math.round(percent) + '%';
        if (progressBar) progressBar.style.width = percent + '%';
        if (progressGlow) progressGlow.style.left = `calc(${percent}% - 5px)`;
    }

    // 全局错误捕获
    window.addEventListener('error', (e) => {
        updateLoadState("发生了一点小意外", `脚本错误: ${e.message || '未知错误'}`, 100);
        console.error('[GlobalError]', e.error || e.message);
        setTimeout(() => hideLoadingOverlay(loadingScreen), 1000);
    });

    window.addEventListener('unhandledrejection', (e) => {
        const reason = e.reason?.message || e.reason || '未处理的异步异常';
        updateLoadState("发生了一点小意外", `异步错误: ${reason}`, 100);
        console.error('[UnhandledRejection]', e.reason);
        setTimeout(() => hideLoadingOverlay(loadingScreen), 1000);
    });

    // 1. 本地初始化进度 (10%)
    updateLoadState("正在初始化核心模块...", "加载本地配置", 10);
    initMidi();

    // 🌟 启动后台静默检查更新（不阻塞主流程）
    initUpdater();

    // 2. 渲染背景 (40%)
    setTimeout(() => {
        updateLoadState("正在生成背景光影...", "初始化本地渲染", 40);
        initRandomBackground();
        const canvas = document.getElementById('bgCanvas');
        if (canvas) canvas.classList.add('loaded');

        // 3. 加载模型 (75%)
        setTimeout(async () => {
            updateLoadState("正在加载 MIDI 解析引擎...", "初始化本地模型", 75);

            try {
                const { models, modelMap } = await initAutoModels({
                    containerId: 'modelContainer',
                    onSelect: (modelItem) => {
                        window.SkyMusicModels.selected = modelItem;
                    },
                    logFn: (msg) => console.log(msg)
                });
                window.SkyMusicModels.list = models || [];
                window.SkyMusicModels.map = modelMap || {};
            } catch (err) {
                console.warn('[AutoModelsFallback]', err);
            }

            // 4. 完成加载 (100%)
            setTimeout(() => {
                updateLoadState("准备就绪", "欢迎使用 SkyMusic", 100);
                setTimeout(() => {
                    hideLoadingOverlay(loadingScreen);
                }, 600);
            }, 400);
        }, 400);
    }, 200);

    // 最终安全兜底
    setTimeout(() => {
        hideLoadingOverlay(loadingScreen);
    }, 6000);
});