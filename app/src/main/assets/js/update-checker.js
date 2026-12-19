// ==========================================
// SkyMusic 更新检测模块（独立脚本）
// 只检测正式版（过滤测试版），做严格的版本号比对
// ==========================================

const REPO_OWNER = 'OneStarZero';
const REPO_NAME = 'SkyMusic';

// 解析版本号为数字数组比较：v0.2.2 -> [0, 2, 2]
function parseVersion(versionStr) {
    if (!versionStr) return [0, 0, 0];
    const cleanStr = versionStr.replace(/^v/i, '').split('-')[0];
    return cleanStr.split('.').map(n => parseInt(n, 10) || 0);
}

// 判断远端是否比当前版本新
function isNewerVersion(current, remote) {
    const currArr = parseVersion(current);
    const remoteArr = parseVersion(remote);
    const maxLen = Math.max(currArr.length, remoteArr.length);

    for (let i = 0; i < maxLen; i++) {
        const c = currArr[i] || 0;
        const r = remoteArr[i] || 0;
        if (r > c) return true;
        if (r < c) return false;
    }
    return false; // 版本相同
}

function openExternalLink(url) {
    if (window.AndroidBridge && typeof window.AndroidBridge.openExternalUrl === 'function') {
        window.AndroidBridge.openExternalUrl(url);
    } else {
        window.open(url, '_blank') || (location.href = url);
    }
}

export async function checkForUpdates(onStatusChange) {
    const currentVersion = window.APP_VERSION || "0.0.0";
    if (typeof onStatusChange === 'function') onStatusChange("检测中...");

    try {
        // 获取 Releases 列表，以便过滤测试版
        const res = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases`);
        if (!res.ok) throw new Error('网络请求失败');
        const releases = await res.json();

        // 寻找最新的、非草稿、非测试版
        const latestRelease = releases.find(r => r.prerelease === false && r.draft === false);

        if (!latestRelease) {
            if (typeof onStatusChange === 'function') onStatusChange("点击检测");
            alert("暂时没有找到正式版本发行。");
            return;
        }

        const latestVersion = latestRelease.tag_name; // 比如 v0.2.2
        const downloadUrl = latestRelease.html_url;
        
        if (isNewerVersion(currentVersion, latestVersion)) {
            const confirmUpdate = confirm(` 发现新版本：${latestVersion}\n当前版本：v${currentVersion}\n\n是否前往 GitHub 下载更新？`);
            if (confirmUpdate) {
                openExternalLink(downloadUrl);
            }
        } else {
            alert(`✦ 当前已是最新版本 (v${currentVersion})`);
        }
    } catch (err) {
        console.error('[UpdateChecker]', err);
        alert("检测更新失败，请检查网络连接。");
    } finally {
        if (typeof onStatusChange === 'function') onStatusChange("点击检测");
    }
}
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
