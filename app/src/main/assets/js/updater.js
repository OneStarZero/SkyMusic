const CURRENT_VERSION = "0.2.0";
// 利用国内极速的 jsDelivr 节点获取版本信息
const VERSION_URL = "https://cdn.jsdelivr.net/gh/OneStarZero/SkyMusic@main/version.json";

export function initUpdater() {
    // 2秒超时防卡死
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);

    fetch(VERSION_URL, { signal: controller.signal })
        .then(res => {
            if (!res.ok) throw new Error("网络错误");
            return res.json();
        })
        .then(data => {
            clearTimeout(timeoutId);
            const latestTag = data.version;
            if (!latestTag) return;

            // 版本比对
            if (isNewerVersion(latestTag, CURRENT_VERSION)) {
                // 默认拉取 GitHub，如果打不开，用户可以用提示的加速链接
                const downloadUrl = data.downloadUrl || "https://github.com/OneStarZero/SkyMusic/releases/latest";
                showForceUpdateUI(latestTag, downloadUrl);
            }
        })
        .catch(err => {
            clearTimeout(timeoutId);
            console.log("[Updater] 检查更新跳过:", err.message);
        });
}

function isNewerVersion(latest, current) {
    const l = latest.split('.').map(Number);
    const c = current.split('.').map(Number);
    for (let i = 0; i < 3; i++) {
        if ((l[i] || 0) > (c[i] || 0)) return true;
        if ((l[i] || 0) < (c[i] || 0)) return false;
    }
    return false;
}

function showForceUpdateUI(newVersion, downloadUrl) {
    if (document.getElementById('force-update-mask')) return;

    const mask = document.createElement('div');
    mask.id = 'force-update-mask';
    mask.innerHTML = `
        <div class="fu-content">
            <div class="fu-icon">🚀</div>
            <div class="fu-title">发现新版本 v${newVersion}</div>
            <div class="fu-desc">SkyMusic 已经升级，为了提供更好的体验，<br>请更新后继续使用。</div>
            
            <button id="fu-btn-direct" class="fu-btn" style="margin-bottom: 12px;">立即更新</button>
            
            <div class="fu-hint" style="font-size: 12px; color: #94A3B8; margin-top: 10px;">
                国内网络打不开？<br>
                <a href="https://ghproxy.net/${downloadUrl}" id="fu-btn-proxy" style="color: #7DD3FC; margin-top: 4px; display: inline-block; text-decoration: underline;">点击这里使用加速下载</a>
            </div>
        </div>
    `;
    document.body.appendChild(mask);

    // 直连 GitHub
    document.getElementById('fu-btn-direct').addEventListener('click', () => {
        window.location.href = downloadUrl;
    });
    
    // 国内加速代理 (ghproxy.net 目前免费且稳定)
    document.getElementById('fu-btn-proxy').addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = `https://ghproxy.net/${downloadUrl}`;
    });
}
