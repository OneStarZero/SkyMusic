import { formatMs, FONT_STACK, WATERMARK_TEXT, APP_NAME } from './style.js';
import { gridColsFor, gridRowsFor, measurePage } from './layout.js';

const WATERMARK_UID_TEXT = 'Bilibili UID: 1283676246';
const keyNames15 = ['C','D','E','F','G','A','B','C','D','E','F','G','A','B','C'];
const keyNames9 = ['C','D','E','F','G','A','B','C','D'];

function safeNum(val, def) {
  return (typeof val === 'number' && !isNaN(val) && isFinite(val)) ? val : def;
}

function getSafeStyle(st) {
  if (!st) st = {};
  return Object.assign({}, st, {
    cell: safeNum(st.cell, 22), cellGap: safeNum(st.cellGap, 4),
    gridGapX: safeNum(st.gridGapX, 26), gridGapY: safeNum(st.gridGapY, 30),
    pad: safeNum(st.pad, 40), titleSize: safeNum(st.titleSize, 30),
    metaSize: safeNum(st.metaSize, 14), timeSize: safeNum(st.timeSize, 13),
    infoSize: safeNum(st.infoSize, 12), logoSize: safeNum(st.logoSize, 15),
    watermarkSize: safeNum(st.watermarkSize, 13), gridRadius: safeNum(st.gridRadius, 5)
  });
}

function drawEllipsisText(ctx, text, x, y, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) { ctx.fillText(text, x, y); return; }
  let ellipsis = '...', left = 0, right = text.length;
  while (left < right) {
    let mid = Math.floor((left + right) / 2);
    if (ctx.measureText(text.substring(0, mid) + ellipsis).width <= maxWidth) left = mid + 1;
    else right = mid;
  }
  ctx.fillText(text.substring(0, left - 1) + ellipsis, x, y);
}

function drawShape(ctx, x, y, w, h, r, shape) {
  const cx = x + w / 2, cy = y + h / 2;
  if (shape === 'circle' || shape === 'dot') { ctx.beginPath(); ctx.arc(cx, cy, w / 2, 0, Math.PI * 2); }
  else if (shape === 'diamond') { ctx.beginPath(); ctx.moveTo(cx, cy - h / 2); ctx.lineTo(cx + w / 2, cy); ctx.lineTo(cx, cy + h / 2); ctx.lineTo(cx - w / 2, cy); ctx.closePath(); }
  else if (shape === 'pentagon') {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) { const a = (Math.PI * 2 / 5) * i - Math.PI / 2; const px = cx + (w / 2) * Math.cos(a), py = cy + (h / 2) * Math.sin(a); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.closePath();
  }
  else if (shape === 'octagon') {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = (Math.PI * 2 / 8) * i + Math.PI / 8; const px = cx + (w / 2) * Math.cos(a), py = cy + (h / 2) * Math.sin(a); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.closePath();
  }
  else if (shape === 'cross') {
    const arm = w * 0.3; const len = w / 2;
    ctx.beginPath();
    ctx.moveTo(cx - arm, cy - len); ctx.lineTo(cx + arm, cy - len); ctx.lineTo(cx + arm, cy - arm);
    ctx.lineTo(cx + len, cy - arm); ctx.lineTo(cx + len, cy + arm); ctx.lineTo(cx + arm, cy + arm);
    ctx.lineTo(cx + arm, cy + len); ctx.lineTo(cx - arm, cy + len); ctx.lineTo(cx - arm, cy + arm);
    ctx.lineTo(cx - len, cy + arm); ctx.lineTo(cx - len, cy - arm); ctx.lineTo(cx - arm, cy - arm);
    ctx.closePath();
  }
  else { const rr = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr); ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr); ctx.closePath(); }
}

function drawTiledWatermark(ctx, width, height, st) {
  if (!st.showWatermark) return;
  const fontSize = Math.max(11, st.watermarkSize);
  const stepX = fontSize * 11, stepY = fontSize * 7;
  ctx.save(); ctx.translate(width / 2, height / 2); ctx.rotate(-Math.PI / 6);
  ctx.font = '400 ' + fontSize + 'px ' + FONT_STACK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const diag = Math.sqrt(width * width + height * height);
  const halfW = diag / 2 + stepX, halfH = diag / 2 + stepY;
  const color = st.watermarkColor || '#7DD3FC';
  let rowIndex = 0;
  for (let y = -halfH; y <= halfH; y += stepY) {
    const offset = (rowIndex % 2 === 0) ? 0 : stepX / 2;
    let colIndex = 0;
    for (let x = -halfW + offset; x <= halfW; x += stepX) {
      const idx = (rowIndex * 7 + colIndex) % 3;
      let text, alpha;
      if (idx === 0) { text = APP_NAME; alpha = 0.06; }
      else if (idx === 1) { text = WATERMARK_TEXT; alpha = 0.05; }
      else { text = WATERMARK_UID_TEXT; alpha = 0.045; }
      ctx.globalAlpha = alpha; ctx.fillStyle = color;
      ctx.fillText(text, x, y);
      colIndex++;
    }
    rowIndex++;
  }
  ctx.globalAlpha = 1; ctx.restore(); ctx.textBaseline = 'top';
}

export function drawPageToCanvas(canvas, page, pageIndex, globalStartIndex, pageCount, meta, st, scale) {
  if (!canvas || typeof canvas.getContext !== 'function') return;

  const safeSt = getSafeStyle(st);
  const rows = meta.rows || 15;
  const infoItems = meta.infoItems || [];
  const rpp = meta.rowsPerPage || safeSt.rowsPerPage || 12;
  const cc = meta.cols || safeSt.cols || 5;
  
  let m = measurePage(rows, safeSt, infoItems.length, rpp, cc);
  if (!m || !m.width || !m.height || isNaN(m.width) || isNaN(m.height) || m.width <= 0) {
    m = { width: 800, height: 1200, headerH: 100, infoH: 100, bodyW: 600, bodyH: 800, gridW: 100, gridH: 100, timeH: 20, gCols: 5, gRows: 3, footerH: 100 };
  }

  const px = Math.max(0.35, Number(scale) || 1);
  let w = Math.max(1, Math.round(m.width * px));
  let h = Math.max(1, Math.round(m.height * px));

  // 🌟 核心修复 1：限制最大画布尺寸，防止 Android WebView OOM 崩溃 (最大 4000x4000)
  if (w > 4000 || h > 4000) {
      const ratio = Math.min(4000 / w, 4000 / h);
      w = Math.floor(w * ratio);
      h = Math.floor(h * ratio);
  }

  canvas.width = w; 
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  
  // 重新计算 transform 保证比例正常
  const finalPx = w / m.width;
  ctx.setTransform(finalPx, 0, 0, finalPx, 0, 0);
  ctx.clearRect(0, 0, m.width, m.height);
  ctx.textBaseline = 'top';

  const bgGrad = ctx.createLinearGradient(0, 0, 0, m.height);
  bgGrad.addColorStop(0, safeSt.bg || '#0B1120'); bgGrad.addColorStop(1, safeSt.bgGlow || '#1E1B4B');
  ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, m.width, m.height);

  // 随机背景纹理
  if (safeSt.bgPattern === 'grid' || safeSt.bgPattern === 'dots' || safeSt.bgPattern === 'diagonal') {
    ctx.save(); ctx.globalAlpha = safeSt.gridLineAlpha || 0.2; ctx.strokeStyle = safeSt.gridLine; ctx.fillStyle = safeSt.gridLine;
    if (safeSt.bgPattern === 'grid') {
      for(let i=0; i<m.width; i+=40) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,m.height); ctx.stroke(); }
      for(let i=0; i<m.height; i+=40) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(m.width,i); ctx.stroke(); }
    } else if (safeSt.bgPattern === 'dots') {
      for(let i=0; i<m.width; i+=40) for(let j=0; j<m.height; j+=40) { ctx.beginPath(); ctx.arc(i,j,1.5,0,Math.PI*2); ctx.fill(); }
    } else {
      for(let i=-m.height; i<m.width; i+=40) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i+m.height,m.height); ctx.stroke(); }
    }
    ctx.restore();
  }

  drawTiledWatermark(ctx, m.width, m.height, safeSt);

  ctx.textAlign = 'center'; ctx.font = '700 ' + safeSt.titleSize + 'px ' + FONT_STACK; ctx.fillStyle = safeSt.titleColor || '#FFF';
  drawEllipsisText(ctx, meta.title || '', m.width / 2, safeSt.pad, m.width - safeSt.pad * 2);

  const pageY = safeSt.pad + safeSt.titleSize * 1.4 + 10; ctx.textAlign = 'right'; ctx.font = '400 ' + safeSt.metaSize + 'px ' + FONT_STACK; ctx.fillStyle = safeSt.metaColor || '#94A3B8';
  ctx.fillText((pageIndex + 1) + ' / ' + pageCount, m.width - safeSt.pad, pageY);

  const infoTop = pageY + safeSt.metaSize * 1.8 + 16;
  if (safeSt.showInfoPanel && infoItems.length) {
    ctx.textBaseline = 'middle';
    const colCount = 2, rowCount = Math.ceil(infoItems.length / colCount);
    const colW = m.bodyW / colCount, rowH = safeSt.infoSize * 2.2;
    for (let i = 0; i < infoItems.length; i++) {
      const item = infoItems[i], col = i % colCount, row = Math.floor(i / colCount);
      const ix = safeSt.pad + col * colW, iy = infoTop + row * rowH + rowH / 2;
      ctx.textAlign = 'left'; ctx.font = '400 ' + safeSt.infoSize + 'px ' + FONT_STACK; ctx.fillStyle = safeSt.infoLabelColor || '#94A3B8';
      ctx.fillText(item.label, ix, iy);
      const labelW = ctx.measureText(item.label).width;
      ctx.font = '600 ' + safeSt.infoSize + 'px ' + FONT_STACK; ctx.fillStyle = safeSt.infoValueColor || '#E2E8F0';
      ctx.fillText(item.value, ix + labelW + 12, iy);
    }
    const lineY = infoTop + rowCount * rowH + 10;
    ctx.strokeStyle = safeSt.dividerColor || '#7DD3FC'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(safeSt.pad, lineY); ctx.lineTo(m.width - safeSt.pad, lineY); ctx.stroke();
    ctx.textBaseline = 'top';
  }

  const bodyTop = infoTop + m.infoH + 20;
  const gCols = gridColsFor(rows), gRows = gridRowsFor();
  const cell = safeSt.cell, gap = safeSt.cellGap;

  // 🌟 核心修复 2：防止 page.columns 为空导致的报错
  if (page && page.columns) {
    for (let i = 0; i < page.columns.length; i++) {
      const col = page.columns[i];
      const gx = safeSt.pad + (i % cc) * (m.gridW + safeSt.gridGapX);
      const gy = bodyTop + Math.floor(i / cc) * (m.gridH + m.timeH + safeSt.gridGapY);
      
      const activeCells = [];
      for (let k = 0; k < col.rows.length; k++) {
        const r = col.rows[k];
        if (r < 0 || r >= rows) continue;
        const gridRow = Math.floor(r / gCols), gridCol = r % gCols;
        if (gridRow < gRows) activeCells.push(gridRow * gCols + gridCol);
      }

      for (let r = 0; r < gRows; r++) {
        for (let c = 0; c < gCols; c++) {
          const bx = gx + c * (cell + gap), by = gy + r * (cell + gap);
          const cellIndex = r * gCols + c;
          const isActive = activeCells.indexOf(cellIndex) >= 0;

          if (safeSt.noteShape === 'skystudio') {
            drawShape(ctx, bx, by, cell, cell, safeSt.gridRadius, 'square');
            if (isActive) { ctx.fillStyle = safeSt.noteFill || '#7DD3FC'; ctx.fill(); ctx.strokeStyle = safeSt.noteFill || '#7DD3FC'; ctx.lineWidth = 1.5; ctx.stroke(); }
            else { ctx.strokeStyle = safeSt.gridLine || '#7DD3FC'; ctx.globalAlpha = 0.4; ctx.lineWidth = 1.2; ctx.stroke(); }
            const cx = bx + cell / 2, cy = by + cell / 2, dw = cell * 0.38;
            ctx.beginPath(); ctx.moveTo(cx, cy - dw); ctx.lineTo(cx + dw, cy); ctx.lineTo(cx, cy + dw); ctx.lineTo(cx - dw, cy); ctx.closePath();
            if (isActive) { ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.5; ctx.stroke(); }
            else { ctx.strokeStyle = safeSt.gridLine || '#7DD3FC'; ctx.globalAlpha = 0.2; ctx.lineWidth = 1; ctx.stroke(); }
            ctx.font = 'bold ' + Math.max(8, cell * 0.38) + 'px ' + FONT_STACK;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = isActive ? '#1A1614' : (safeSt.gridLine || '#7DD3FC');
            ctx.globalAlpha = isActive ? 0.9 : 0.5;
            ctx.fillText(keyNames15[cellIndex] || '', cx, cy); ctx.globalAlpha = 1;
          } else {
            drawShape(ctx, bx, by, cell, cell, safeSt.gridRadius, safeSt.noteShape);
            if (isActive) {
              let fillColor = safeSt.noteFill || '#7DD3FC';
              if (safeSt.useRandomColors) fillColor = `hsl(${(r * 45 + c * 20 + pageIndex * 15) % 360}, 85%, 65%)`;
              ctx.fillStyle = fillColor; ctx.fill();
              ctx.strokeStyle = 'rgba(255,255,255,' + (safeSt.noteStrokeAlpha||0.6) + ')'; ctx.lineWidth = 1; ctx.stroke();
            } else {
              ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1; ctx.stroke();
            }
          }
        }
      }

      if (safeSt.showTime) {
        const globalCol = globalStartIndex + i + 1;
        ctx.textAlign = 'center'; ctx.font = '400 ' + safeSt.timeSize + 'px ' + FONT_STACK; ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillText('#' + globalCol + ' ' + formatMs(col.t), gx + m.gridW / 2, gy + m.gridH + 8);
      }
    }
  }

  // 随机装饰特效
  if (safeSt.decoType !== 'none') {
    ctx.save(); ctx.fillStyle = safeSt.gridLine; ctx.strokeStyle = safeSt.gridLine; ctx.globalAlpha = safeSt.gridLineAlpha || 0.2;
    for (let i = 0; i < 60; i++) {
      const dx = Math.random() * m.width, dy = Math.random() * m.height;
      if (safeSt.decoType === 'stars') { ctx.beginPath(); ctx.arc(dx, dy, Math.random()*2+0.5, 0, Math.PI*2); ctx.fill(); }
      else if (safeSt.decoType === 'snow') { ctx.beginPath(); ctx.moveTo(dx-4,dy); ctx.lineTo(dx+4,dy); ctx.moveTo(dx,dy-4); ctx.lineTo(dx,dy+4); ctx.stroke(); }
      else if (safeSt.decoType === 'bubbles') { ctx.beginPath(); ctx.arc(dx, dy, Math.random()*10+4, 0, Math.PI*2); ctx.stroke(); }
      else if (safeSt.decoType === 'geometric') { ctx.beginPath(); ctx.arc(dx, dy, Math.random()*10+4, 0, Math.PI*2); ctx.stroke(); }
    }
    ctx.restore();
  }

  const footY = m.height - safeSt.pad - (m.footerH / 2) + 10; 
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; 
  ctx.font = '600 ' + (safeSt.logoSize * 1.2) + 'px ' + FONT_STACK; 
  ctx.fillStyle = safeSt.logoColor || '#7DD3FC';
  ctx.fillText('✨ SkyMusic', m.width / 2, footY);
}

export function previewScaleFor(rows, st, infoItemCount, rowsPerPage, cols) {
  const safeSt = getSafeStyle(st);
  const m = measurePage(rows, safeSt, infoItemCount, rowsPerPage, cols);
  if (!m || !m.width || !m.height) return 1;
  
  let s = Math.min(window.devicePixelRatio || 1, 2);
  const px = m.width * m.height * s * s;
  // 为了预览不卡死，限制在 1200 万像素以内
  if (px > 12000000) s = Math.sqrt(12000000 / (m.width * m.height));
  return Math.max(0.35, s);
}