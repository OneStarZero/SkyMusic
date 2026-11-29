import { THEMES, CORNER_STYLES, getThemeStyle } from './style.js';

export const themeState = { themeKey: 'morning', cornerKey: 'round', isRandom: false };

export function buildThemeLists(view) {
  if (!view.themeList || !view.cornerList) return;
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

  view.cornerList.innerHTML = '';
  Object.keys(CORNER_STYLES).forEach(key => {
    const c = CORNER_STYLES[key];
    const item = document.createElement('div');
    item.className = 'smsi-corner-item' + (themeState.cornerKey === key && !themeState.isRandom ? ' smsi-selected' : '');
    item.dataset.role = 'corner-item';
    item.dataset.key = key;
    item.innerHTML = `
      <div class="smsi-corner-preview" style="border-radius:${c.gridRadius}px;"></div>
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
  themeState.isRandom = false; // 切换形状时退出全随机，保留当前颜色
  view.style = Object.assign({}, view.style, { 
    gridRadius: CORNER_STYLES[key].gridRadius, 
    noteShape: CORNER_STYLES[key].noteShape 
  });
  buildThemeLists(view);
  showToast('已切换样式：' + CORNER_STYLES[key].name);
  return true;
}

export function applyRandom(view, showToast) {
  themeState.isRandom = true;
  view.style = getThemeStyle('random', themeState.cornerKey);
  buildThemeLists(view);
  showToast('已应用全随机幻彩');
  return true;
}