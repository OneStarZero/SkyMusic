export const THEMES = {
  morning: { name: '晨岛蓝', bg: '#0B1120', bgGlow: '#1E1B4B', gridLine: '#7DD3FC', noteFill: '#7DD3FC', noteFillAlt: '#A78BFA' },
  sakura: { name: '樱花粉', bg: '#1F1319', bgGlow: '#3A222D', gridLine: '#F472B6', noteFill: '#F472B6', noteFillAlt: '#FB923C' },
  forest: { name: '森林绿', bg: '#0A1713', bgGlow: '#11291F', gridLine: '#34D399', noteFill: '#34D399', noteFillAlt: '#A7F3D0' },
  ocean: { name: '深海蓝', bg: '#0A192F', bgGlow: '#172A45', gridLine: '#60A5FA', noteFill: '#60A5FA', noteFillAlt: '#818CF8' },
  sunset: { name: '晚霞橙', bg: '#1C1311', bgGlow: '#2E1C14', gridLine: '#FBBF24', noteFill: '#FBBF24', noteFillAlt: '#F87171' },
  mono: { name: '极简黑白', bg: '#111111', bgGlow: '#000000', gridLine: '#FFFFFF', noteFill: '#FFFFFF', noteFillAlt: '#AAAAAA' },
  warm: { name: '暖棕', bg: '#1A1614', bgGlow: '#2A2420', gridLine: '#E8C88A', noteFill: '#E8C88A', noteFillAlt: '#C9A96E' },
  vivid: { name: '高对比紫', bg: '#1A0B2E', bgGlow: '#090512', gridLine: '#C084FC', noteFill: '#C084FC', noteFillAlt: '#F472B6' },
  cyberpunk: { name: '赛博朋克', bg: '#09090b', bgGlow: '#18181b', gridLine: '#FDE047', noteFill: '#FDE047', noteFillAlt: '#EC4899' }
};

export const CORNER_STYLES = {
  round: { name: '圆角', gridRadius: 6, noteShape: 'square' },
  square: { name: '直角', gridRadius: 0, noteShape: 'square' },
  skystudio: { name: 'SkyStudio', gridRadius: 4, noteShape: 'skystudio' }
};

export const STYLE_DEFAULTS = {
  bg: '#0B1120', bgGlow: '#1E1B4B', gridLine: '#7DD3FC',
  noteFill: '#7DD3FC', noteFillAlt: '#A78BFA',
  titleColor: '#F8FAFC', metaColor: '#94A3B8', timeColor: '#CBD5E1',
  watermarkColor: '#7DD3FC', logoColor: '#7DD3FC', infoLabelColor: '#94A3B8',
  infoValueColor: '#E2E8F0', dividerColor: '#7DD3FC',
  cell: 22, cellGap: 4, gridRadius: 5, cols: 5, rowsPerPage: 12,
  gridGapX: 26, gridGapY: 30, pad: 40,
  titleSize: 30, metaSize: 14, timeSize: 13,
  showStars: true, showWatermark: true, showInfoPanel: true, showTime: true,
  noteShape: 'square', useRandomColors: false,
  bgPattern: 'none', decoType: 'none', gridLineAlpha: 0.2, noteStrokeAlpha: 0.6
};

export const FONT_STACK = '"PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif';
export const APP_NAME = 'SkyMusic';
export const WATERMARK_TEXT = 'Bilibili@_OneStar | UID:1283676246 | space.bilibili.com';
export const MAX_LONG_PIXELS = 20000000;

export function getThemeStyle(themeKey, cornerKey = 'round') {
  let t = THEMES[themeKey];
  let isRandom = false;
  let randomShape = null;
  let randomStars = true;
  let randomBgPattern = 'none';
  let randomDeco = 'none';
  let randomGridAlpha = 0.2;
  let randomStrokeAlpha = 0.6;
  
  if (themeKey === 'random') {
    const baseHue = Math.floor(Math.random() * 360);
    const getRandBrightColor = () => `hsl(${Math.floor(Math.random() * 360)}, ${Math.floor(Math.random() * 20 + 75)}%, ${Math.floor(Math.random() * 15 + 65)}%)`;
    
    // 极度丰富的随机按键形状
    const allShapes = ['square', 'skystudio', 'circle', 'diamond', 'pentagon', 'octagon', 'dot', 'cross'];
    const allPatterns = ['none', 'grid', 'dots', 'diagonal'];
    const allDecos = ['none', 'stars', 'snow', 'bubbles', 'geometric'];
    
    randomShape = { noteShape: allShapes[Math.floor(Math.random() * allShapes.length)], gridRadius: Math.random() > 0.5 ? 4 : 0 };
    randomStars = Math.random() > 0.6;
    randomBgPattern = allPatterns[Math.floor(Math.random() * allPatterns.length)];
    randomDeco = allDecos[Math.floor(Math.random() * allDecos.length)];
    randomGridAlpha = 0.1 + Math.random() * 0.3;
    randomStrokeAlpha = 0.3 + Math.random() * 0.7;

    t = {
      name: '随机幻彩',
      bg: `hsl(${baseHue}, ${Math.floor(Math.random() * 30 + 20)}%, ${Math.floor(Math.random() * 8 + 5)}%)`, 
      bgGlow: `hsl(${(baseHue + 30) % 360}, ${Math.floor(Math.random() * 30 + 20)}%, ${Math.floor(Math.random() * 12 + 12)}%)`,
      gridLine: getRandBrightColor(),
      noteFill: getRandBrightColor(),
      noteFillAlt: getRandBrightColor(),
      logoColor: getRandBrightColor(),
      watermarkColor: `hsl(${baseHue}, 60%, 80%)`,
      titleColor: '#FFFFFF', 
      metaColor: '#B0BEC5',
      timeColor: '#ECEFF1',
      infoLabelColor: '#90A4AE',
      infoValueColor: '#FFFFFF',
      dividerColor: `hsl(${baseHue}, 60%, 60%)`
    };
    isRandom = true;
  }
  
  if (!t) t = THEMES.morning;
  
  const activeCorner = isRandom ? randomShape : (CORNER_STYLES[cornerKey] || CORNER_STYLES.round);
  
  return Object.assign({}, STYLE_DEFAULTS, {
    bg: t.bg, bgGlow: t.bgGlow, gridLine: t.gridLine,
    noteFill: t.noteFill, noteFillAlt: t.noteFillAlt,
    logoColor: t.logoColor || STYLE_DEFAULTS.logoColor, 
    watermarkColor: t.watermarkColor || STYLE_DEFAULTS.watermarkColor,
    titleColor: t.titleColor || STYLE_DEFAULTS.titleColor,
    metaColor: t.metaColor || STYLE_DEFAULTS.metaColor,
    timeColor: t.timeColor || STYLE_DEFAULTS.timeColor,
    infoLabelColor: t.infoLabelColor || STYLE_DEFAULTS.infoLabelColor,
    infoValueColor: t.infoValueColor || STYLE_DEFAULTS.infoValueColor,
    dividerColor: t.dividerColor || STYLE_DEFAULTS.dividerColor,
    
    gridRadius: activeCorner.gridRadius,
    noteShape: activeCorner.noteShape,
    
    // 注入高级随机化
    showStars: isRandom ? randomStars : STYLE_DEFAULTS.showStars,
    useRandomColors: isRandom,
    bgPattern: isRandom ? randomBgPattern : 'none',
    decoType: isRandom ? randomDeco : 'none',
    gridLineAlpha: isRandom ? randomGridAlpha : STYLE_DEFAULTS.gridLineAlpha,
    noteStrokeAlpha: isRandom ? randomStrokeAlpha : STYLE_DEFAULTS.noteStrokeAlpha
  });
}

export function formatMs(ms) { const t = Math.max(0, Math.round(Number(ms) || 0)); return Math.floor(t / 60000) + ':' + (Math.floor((t % 60000) / 1000) < 10 ? '0' : '') + Math.floor((t % 60000) / 1000); }
export function formatDuration(ms) { const t = Math.max(0, Math.round(Number(ms) || 0)); const cs = Math.floor((t % 1000) / 10); return formatMs(t) + '.' + (cs < 10 ? '0' + cs : cs); }
export function todayStamp() { const d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
export function sanitizeFileName(name) { let s = String(name == null ? '' : name).trim(); if (!s) return '未命名乐谱'; return s.replace(/[\\/:*?"<>\r\n\t]/g, '_').replace(/\s+/g, ' ').trim(); }