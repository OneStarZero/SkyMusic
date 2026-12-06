import { THEMES, CORNER_STYLES, getThemeStyle } from './style.js';

export const themeState = { themeKey: 'morning', cornerKey: 'round', isRandom: false };

export function buildThemeLists(view) {
  if (!view.themeList || !view.cornerList) return;
  
  // 1. 渲染主题颜色
  view.themeList.innerHTML = '';
  Object.keys(THEMES).forEach(key => {
    const t = THEMES[key];
    const item = document.createElement('div');
    item.className = 'smsi-theme-item' + (themeState.themeKey === key && !themeState.isRandom ? ' smsi-selected' : '');
    item.dataset.role = 'theme-item';
    item.dataset.key = key;
    item.innerHTML = `
      <div class="smsi-theme-swatch">
        <span class="smsi-swatch-dot smsi-swatch-bg" style="background:${t.bg}"></span>
        <span class="smsi-swatch-dot smsi-swatch-fill" style="background:${t.noteFill}"></span>
        <span class="smsi-swatch-dot smsi-swatch-alt" style="background:${t.noteFillAlt}"></span>
      </div>
      <span>${t.name}</span>
    `;
    view.themeList.appendChild(item);
  });

  // 2. 渲染按键样式（修复 SkyStudio SVG 图标）
  view.cornerList.innerHTML = '';
  Object.keys(CORNER_STYLES).forEach(key => {
    const c = CORNER_STYLES[key];
    const item = document.createElement('div');
    item.className = 'smsi-corner-item' + (themeState.cornerKey === key ? ' smsi-selected' : '');
    item.dataset.role = 'corner-item';
    item.dataset.key = key;
    
    // 根据不同的按键样式，画不同的预览图
    let iconHtml = '';
    if (key === 'skystudio') {
      iconHtml = `<svg viewBox="0 0 32 32" width="36" height="36">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="none" stroke="currentColor" stroke-width="2"/>
          <polygon points="16,8 24,16 16,24 8,16" fill="none" stroke="currentColor" stroke-width="2"/>
          <text x="16" y="19.5" text-anchor="middle" font-size="9" font-weight="bold" fill="currentColor" font-family="sans-serif">C</text>
      </svg>`;
    } else {
      // 圆角 / 直角
      const borderRadius = c.gridRadius > 0 ? '8px' : '0px';
      iconHtml = `<div style="width:32px; height:32px; background:rgba(125,211,252,0.15); border:2px solid currentColor; border-radius:${borderRadius};"></div>`;
    }

    item.innerHTML = `
      <div class="smsi-corner-preview">${iconHtml}</div>
      <span>${c.name}</span>
    `;
    view.cornerList.appendChild(item);
  });
}

export function applyTheme(view, key, showToast) {
  themeState.themeKey = key;
  themeState.isRandom = false;
  view.style = getThemeStyle(key, themeState.cornerKey);
  buildThemeLists(view);
  showToast('已切换主题：' + THEMES[key].name);
  return true; 
}

export function applyCorner(view, key, showToast) {
  themeState.cornerKey = key;
  const c = CORNER_STYLES[key];
  view.style = Object.assign({}, view.style, { gridRadius: c.gridRadius, noteShape: c.noteShape });
  buildThemeLists(view);
  showToast('已切换样式：' + c.name);
  return true;
}

export function applyRandom(view, showToast) {
  themeState.isRandom = true;
  view.style = getThemeStyle('random', themeState.cornerKey);
  buildThemeLists(view);
  showToast('已应用随机主题');
  return true;
}