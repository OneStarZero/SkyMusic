import { formatMs, formatDuration, todayStamp } from './style.js';

export function gridColsFor(rows) { return rows === 9 ? 3 : 5; }
export function gridRowsFor() { return 3; }

export function collectNotes(data, rows) {
  if (Array.isArray(data)) data = data[0] || {};
  const src = (data && (data.songNotes || data.notes)) || [];
  const out = [];
  for (let i = 0; i < src.length; i++) {
    const n = src[i];
    if (!n) continue;
    const m = /^1Key(-?\d+)$/.exec(String(n.key).trim());
    if (m) {
      const idx = parseInt(m[1], 10);
      if (idx >= 0 && idx < rows) out.push({ t: Number(n.time) || 0, r: idx });
    }
  }
  return out;
}

export function buildLayout(notes, rows, toleranceMs) {
  const tol = Number.isFinite(toleranceMs) && toleranceMs >= 0 ? toleranceMs : 25;
  const sorted = notes.slice().sort((a, b) => (a.t - b.t) || (a.r - b.r));
  const columns = [];
  let cur = null;
  for (let i = 0; i < sorted.length; i++) {
    const n = sorted[i];
    if (cur && n.t - cur.t <= tol) { if (cur.rows.indexOf(n.r) < 0) cur.rows.push(n.r); }
    else { cur = { t: n.t, rows: [n.r] }; columns.push(cur); }
  }
  for (let i = 0; i < columns.length; i++) columns[i].rows.sort((a, b) => a - b);
  return { rows, columns };
}

export function buildPages(layout, st, rowsPerPage, cols) {
  const c = layout.columns;
  const rpp = rowsPerPage || st.rowsPerPage || 12;
  const cc = cols || st.cols || 5;
  const perPage = Math.max(1, Math.round(cc) * Math.round(rpp));
  const pages = [];
  for (let start = 0; start < c.length; start += perPage) pages.push({ columns: c.slice(start, start + perPage) });
  if (pages.length === 0) pages.push({ columns: [] });
  return pages;
}

export function measurePage(rows, st, infoItemCount, rowsPerPage, cols) {
  const rpp = rowsPerPage || st.rowsPerPage || 12;
  const cc = cols || st.cols || 5;
  const gCols = gridColsFor(rows), gRows = gridRowsFor();
  
  const gridW = gCols * st.cell + (gCols - 1) * st.cellGap;
  const gridH = gRows * st.cell + (gRows - 1) * st.cellGap;
  const timeH = st.timeSize * 2.2;
  
  // 头部固定高度
  const headerH = st.titleSize * 1.4 + 10 + st.metaSize * 1.8 + 16; 
  let infoH = 0;
  if (st.showInfoPanel && infoItemCount > 0) {
    infoH = Math.ceil(infoItemCount / 2) * (st.infoSize * 2.2) + 20; 
  }
  
  // 底部固定高度
  const footerH = st.watermarkSize * 4.5; 
  
  const bodyW = cc * gridW + (cc - 1) * st.gridGapX;
  const bodyH = rpp * (gridH + timeH) + (rpp - 1) * st.gridGapY;
  
  return { 
    headerH, infoH, footerH, bodyW, bodyH, gridW, gridH, timeH, gCols, gRows, 
    width: Math.max(100, st.pad * 2 + bodyW), 
    height: Math.max(100, st.pad * 2 + headerH + infoH + bodyH + footerH) 
  };
}

export function computeInfo(layout, rows, tol) {
  const cols = layout.columns; let noteCount = 0, chordCount = 0, maxChord = 0;
  const keyUsage = new Array(rows).fill(0);
  for (const c of cols) { noteCount += c.rows.length; if (c.rows.length > 1) chordCount++; if (c.rows.length > maxChord) maxChord = c.rows.length; for (const r of c.rows) if (r >= 0 && r < rows) keyUsage[r]++; }
  const firstMs = cols.length ? cols[0].t : 0; const lastMs = cols.length ? cols[cols.length - 1].t : 0; const durationMs = Math.max(0, lastMs - firstMs);
  const density = durationMs > 0 ? (cols.length / (durationMs / 1000)) : 0;
  let topKey = -1, topCount = 0;
  for (let r = 0; r < rows; r++) if (keyUsage[r] > topCount) { topCount = keyUsage[r]; topKey = r; }
  return { noteCount, columnCount: cols.length, durationMs, firstMs, lastMs, chordCount, maxChord, keyUsage, density, topKey, topCount, tol };
}

export function buildInfoItems(info, rows, bpm, model, author, transcriber) {
  return [
    { label: '键位', value: rows + ' 键' }, { label: 'BPM', value: bpm ? String(Math.round(bpm)) : '—' },
    { label: '音符总数', value: String(info.noteCount) }, { label: '时间点', value: String(info.columnCount) },
    { label: '和弦数', value: String(info.chordCount) }, { label: '最大和弦', value: info.maxChord + ' 音' },
    { label: '时长', value: formatDuration(info.durationMs) }, { label: '起始', value: formatMs(info.firstMs) },
    { label: '结束', value: formatMs(info.lastMs) }, { label: '密度', value: info.density.toFixed(2) + ' 列/秒' },
    { label: '作者', value: author || '—' }, { label: '制谱', value: transcriber || '—' },
    { label: '模型', value: model || '—' }, { label: '生成日期', value: todayStamp() }
  ];
}