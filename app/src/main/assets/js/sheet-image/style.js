// 1. 主题定义（纯净光遇风格命名，色差拉满）
export const THEMES = {
  morning: { name: '晨岛·初光', bg: '#0B1120', bgGlow: '#1E1B4B', gridLine: '#7DD3FC', noteFill: '#7DD3FC', noteFillAlt: '#A78BFA' },
  prairie: { name: '云野·白云', bg: '#0F2A1F', bgGlow: '#1A4333', gridLine: '#6EE7B7', noteFill: '#6EE7B7', noteFillAlt: '#A7F3D0' },
  forest: { name: '雨林·密林', bg: '#061710', bgGlow: '#0D2B1F', gridLine: '#34D399', noteFill: '#34D399', noteFillAlt: '#A7F3D0' },
  valley: { name: '霞谷·冰场', bg: '#0C1929', bgGlow: '#162A45', gridLine: '#93C5FD', noteFill: '#93C5FD', noteFillAlt: '#BFDBFE' },
  wasteland: { name: '暮土·沉沙', bg: '#1C160B', bgGlow: '#332811', gridLine: '#FCD34D', noteFill: '#FCD34D', noteFillAlt: '#FDE68A' },
  vault: { name: '禁阁·星轨', bg: '#0B0914', bgGlow: '#1A1033', gridLine: '#A78BFA', noteFill: '#A78BFA', noteFillAlt: '#C4B5FD' },
  eden: { name: '伊甸·红石', bg: '#140505', bgGlow: '#260B0B', gridLine: '#EF4444', noteFill: '#EF4444', noteFillAlt: '#F87171' },
  
  starlight: { name: '星光沙漠', bg: '#0F1026', bgGlow: '#1E204A', gridLine: '#818CF8', noteFill: '#818CF8', noteFillAlt: '#A5B4FC' },
  ark: { name: '遗忘方舟', bg: '#11161B', bgGlow: '#1F2A33', gridLine: '#2DD4BF', noteFill: '#2DD4BF', noteFillAlt: '#5EEAD4' },
  sanctuary: { name: '圣岛·浮空', bg: '#0B1A1A', bgGlow: '#132B2B', gridLine: '#22D3EE', noteFill: '#22D3EE', noteFillAlt: '#67E8F9' },
  village: { name: '隐士山谷', bg: '#1A1C14', bgGlow: '#2D311F', gridLine: '#BEF264', noteFill: '#BEF264', noteFillAlt: '#D9F99D' },
  treehouse: { name: '树屋·萤火', bg: '#121A10', bgGlow: '#20301B', gridLine: '#4ADE80', noteFill: '#4ADE80', noteFillAlt: '#86EFAC' },
  windPaths: { name: '风行网道', bg: '#0C1520', bgGlow: '#16283B', gridLine: '#BAE6FD', noteFill: '#BAE6FD', noteFillAlt: '#E0F2FE' },
  littlePrince: { name: '小王子星', bg: '#1C1524', bgGlow: '#322445', gridLine: '#FDE047', noteFill: '#FDE047', noteFillAlt: '#FCD34D' },
  
  abyss: { name: '深渊季·海', bg: '#050C14', bgGlow: '#0A1929', gridLine: '#0EA5E9', noteFill: '#0EA5E9', noteFillAlt: '#38BDF8' },
  performance: { name: '表演季·台', bg: '#1C1014', bgGlow: '#331D24', gridLine: '#FB7185', noteFill: '#FB7185', noteFillAlt: '#FDA4AF' },
  aurora: { name: '极光季·穹', bg: '#081A14', bgGlow: '#0F3025', gridLine: '#34D399', noteFill: '#34D399', noteFillAlt: '#6EE7B7' },
  remembrance: { name: '缅怀季·霜', bg: '#121014', bgGlow: '#211E24', gridLine: '#C084FC', noteFill: '#C084FC', noteFillAlt: '#D8B4FE' },
  passage: { name: '归巢季·巢', bg: '#1A1512', bgGlow: '#2D241F', gridLine: '#FBBF24', noteFill: '#FBBF24', noteFillAlt: '#FDE68A' },
  nine: { name: '九色鹿·幻', bg: '#14111A', bgGlow: '#251F30', gridLine: '#FDE047', noteFill: '#FDE047', noteFillAlt: '#A78BFA' },
  
  // 新增的高饱和、差异化光遇配色
  dawn: { name: '晨岛·破晓', bg: '#0C1A24', bgGlow: '#142D3A', gridLine: '#67E8F9', noteFill: '#67E8F9', noteFillAlt: '#CFFAFE' },
  cave: { name: '晨岛·山洞', bg: '#1A1A1A', bgGlow: '#2B2B2B', gridLine: '#D4D4D8', noteFill: '#D4D4D8', noteFillAlt: '#F4F4F5' },
  butterfly: { name: '云野·蝴蝶', bg: '#1B1A2E', bgGlow: '#2C2A4A', gridLine: '#D8B4FE', noteFill: '#D8B4FE', noteFillAlt: '#FBCFE8' },
  rainRuins: { name: '雨林·遗迹', bg: '#121410', bgGlow: '#20261C', gridLine: '#A3E635', noteFill: '#A3E635', noteFillAlt: '#D9F99D' },
  sunset: { name: '霞谷·落日', bg: '#2A1010', bgGlow: '#451B1B', gridLine: '#F87171', noteFill: '#F87171', noteFillAlt: '#FCA5A5' },
  race: { name: '霞谷·竞速', bg: '#1A1010', bgGlow: '#301A1A', gridLine: '#FB923C', noteFill: '#FB923C', noteFillAlt: '#FDBA74' },
  ship: { name: '暮土·沉船', bg: '#111317', bgGlow: '#1F232B', gridLine: '#64748B', noteFill: '#64748B', noteFillAlt: '#94A3B8' },
  krill: { name: '暮土·冥龙', bg: '#0A0508', bgGlow: '#1A0B12', gridLine: '#F43F5E', noteFill: '#F43F5E', noteFillAlt: '#FDA4AF' },
  library: { name: '禁阁·藏书', bg: '#14110E', bgGlow: '#241F19', gridLine: '#D97706', noteFill: '#D97706', noteFillAlt: '#F59E0B' },
  ascend: { name: '禁阁·升天', bg: '#0A0F1A', bgGlow: '#111D33', gridLine: '#38BDF8', noteFill: '#38BDF8', noteFillAlt: '#7DD3FC' },
  stormEye: { name: '伊甸·暴风', bg: '#080A0F', bgGlow: '#111622', gridLine: '#94A3B8', noteFill: '#94A3B8', noteFillAlt: '#CBD5E1' },
  rebirth: { name: '伊甸·重生', bg: '#1A1814', bgGlow: '#332F26', gridLine: '#FDE047', noteFill: '#FDE047', noteFillAlt: '#FEF08A' },
  mono: { name: '极简黑白', bg: '#111111', bgGlow: '#000000', gridLine: '#FFFFFF', noteFill: '#FFFFFF', noteFillAlt: '#AAAAAA' },
  cyberpunk: { name: '赛博朋克', bg: '#09090b', bgGlow: '#18181b', gridLine: '#FDE047', noteFill: '#FDE047', noteFillAlt: '#EC4899' },
  galaxy: { name: '浩瀚银河', bg: '#0B0914', bgGlow: '#1A1033', gridLine: '#D946EF', noteFill: '#D946EF', noteFillAlt: '#E879F9' }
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

// 核心引擎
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
    showStars: isRandom ? randomStars : STYLE_DEFAULTS.showStars,
    useRandomColors: isRandom,
    bgPattern: isRandom ? randomBgPattern : 'none',
    decoType: isRandom ? randomDeco : 'none',
    gridLineAlpha: isRandom ? randomGridAlpha : STYLE_DEFAULTS.gridLineAlpha,
    noteStrokeAlpha: isRandom ? randomStrokeAlpha : STYLE_DEFAULTS.noteStrokeAlpha
  });
}

// 基础工具函数
export function formatMs(ms) { const t = Math.max(0, Math.round(Number(ms) || 0)); return Math.floor(t / 60000) + ':' + (Math.floor((t % 60000) / 1000) < 10 ? '0' : '') + Math.floor((t % 60000) / 1000); }
export function formatDuration(ms) { const t = Math.max(0, Math.round(Number(ms) || 0)); const cs = Math.floor((t % 1000) / 10); return formatMs(t) + '.' + (cs < 10 ? '0' + cs : cs); }
export function todayStamp() { const d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
export function sanitizeFileName(name) { let s = String(name == null ? '' : name).trim(); if (!s) return '未命名乐谱'; return s.replace(/[\\/:*?"<>\r\n\t]/g, '_').replace(/\s+/g, ' ').trim(); }