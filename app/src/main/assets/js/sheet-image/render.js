import { formatMs, FONT_STACK, WATERMARK_TEXT, APP_NAME } from './style.js';
import { gridColsFor, gridRowsFor, measurePage } from './layout.js';

const WATERMARK_UID_TEXT = 'Bilibili UID: 1283676246';
const keyNames15 = ['C','D','E','F','G','A','B','C','D','E','F','G','A','B','C'];
const keyNames9 = ['C','D','E','F','G','A','B','C','D'];

// 水印文案池
const WATERMARK_POOL = [
  'SkyMusic',
  'OneStar',
  'Bilibili@__OneStar',
  'UID: 1283676246',
  'github.com/OneStarZero',
  '仅供学习交流',
  '严禁倒卖',
  '光遇 SkyStudio',
  'https://b23.tv/Tq6qaGs',
  'Do Not Resell'
];

function safeNum(val, def) {
  return (typeof val === 'number' && !isNaN(val) && isFinite(val)) ? val : def;
}

function getSafeStyle(st) {
  return {
    ...st,
    cell: safeNum(st.cell, 22), cellGap: safeNum(st.cellGap, 4),
    gridGapX: safeNum(st.gridGapX, 26), gridGapY: safeNum(st.gridGapY, 30),
    pad: safeNum(st.pad, 40), titleSize: safeNum(st.titleSize, 30),
    metaSize: safeNum(st.metaSize, 14), timeSize: safeNum(st.timeSize, 13),
    infoSize: safeNum(st.infoSize, 12), logoSize: safeNum(st.logoSize, 15),
    watermarkSize: safeNum(st.watermarkSize, 13), gridRadius: safeNum(st.gridRadius, 5)
  };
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
  if (shape === 'circle') { ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2); }
  else if (shape === 'hexagon') {
    const cx = x + w / 2, cy = y + h / 2, rad = w / 2; ctx.beginPath();
    for (let i = 0; i < 6; i++) { const ang = (Math.PI / 3) * i - Math.PI / 6; const px = cx + rad * Math.cos(ang), py = cy + rad * Math.sin(ang); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.closePath();
  } else if (shape === 'diamond') {
    const cx = x + w / 2, cy = y + h / 2; ctx.beginPath(); ctx.moveTo(cx, cy - h / 2); ctx.lineTo(cx + w / 2, cy); ctx.lineTo(cx, cy + h / 2); ctx.lineTo(cx - w / 2, cy); ctx.closePath();
  } else { const rr = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr); ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr); ctx.closePath(); }
}

/**
 * 极度严实的散弹式水印（打破行感，绝对防重叠）
 */
function drawTiledWatermark(ctx, width, height, st) {
  if (!st.showWatermark) return;
  const fontSize = Math.max(11, st.watermarkSize);
  
  // 1. 整张图统一倾斜角度（-30度）
  const angle = -30 * (Math.PI / 180);
  
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(angle);
  ctx.font = '400 ' + fontSize + 'px ' + FONT_STACK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  const color = st.watermarkColor || '#7DD3FC';
  
  // 2. 计算对角线，确保边角全覆盖
  const diag = Math.sqrt(width * width + height * height);
  const halfW = diag / 2;
  const halfH = diag / 2;

  // 3. 设置极度紧凑的间距（打破行感）
  // 确保水平绝对不重叠的安全宽度，大概取 fontSize * 9
  const stepX = fontSize * 10; 
  // 垂直极度压缩到 fontSize * 3.5，配合较大的垂直抖动，看起来就像满天星
  const stepY = fontSize * 4.5;  

  // 4. 双层循环遍历
  let rowIndex = 0;
  for (let y = -halfH; y <= halfH; y += stepY) {
    // 奇偶行交错错位，彻底粉碎垂直线
    const offset = (rowIndex % 2 === 0) ? 0 : stepX / 2;

    let colIndex = 0;
    for (let x = -halfW; x <= halfW; x += stepX) {
      
      // ★ 极致随机抖动：X轴最多偏移 1.5倍字宽，Y轴最多偏移 1.5倍字高
      // 因为 stepX 是字宽的3倍以上，这样抖动绝不可能让文字碰到一起，但视觉上会被完全打乱
      const jitterX = (Math.random() - 0.5) * (fontSize * 3);
      const jitterY = (Math.random() - 0.5) * (fontSize * 2);
      
      const posX = x + offset + jitterX;
      const posY = y + jitterY;

      // 随机抽取一个文案
      const text = WATERMARK_POOL[Math.floor(Math.random() * WATERMARK_POOL.length)];
      
      // 透明度稍微给高一点点，显得密密麻麻
      const alpha = 0.04 + Math.random() * 0.04;
      
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillText(text, posX, posY);
      
      colIndex++;
    }
    rowIndex++;
  }
  
  ctx.restore();
  ctx.textBaseline = 'top';
}

export function drawPageToCanvas(canvas, page, pageIndex, globalStartIndex, pageCount, meta, st, scale) {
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
  const w = Math.max(1, Math.round(m.width * px));
  const h = Math.max(1, Math.round(m.height * px));

  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(px, 0, 0, px, 0, 0);
  ctx.clearRect(0, 0, m.width, m.height);
  ctx.textBaseline = 'top';

  const bgGrad = ctx.createLinearGradient(0, 0, 0, m.height);
  bgGrad.addColorStop(0, safeSt.bg || '#0B1120'); 
  bgGrad.addColorStop(1, safeSt.bgGlow || '#1E1B4B');
  ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, m.width, m.height);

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
  const keyNames = rows === 9 ? keyNames9 : keyNames15;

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
            if (isActive) {
              ctx.fillStyle = safeSt.noteFill || '#7DD3FC'; ctx.fill();
              ctx.strokeStyle = safeSt.noteFill || '#7DD3FC'; ctx.lineWidth = 1.5; ctx.stroke();
            } else {
              ctx.strokeStyle = safeSt.gridLine || '#7DD3FC'; ctx.globalAlpha = 0.4; ctx.lineWidth = 1.2; ctx.stroke();
            }
            
            const cx = bx + cell / 2, cy = by + cell / 2;
            const dw = cell * 0.38;
            ctx.beginPath();
            ctx.moveTo(cx, cy - dw); ctx.lineTo(cx + dw, cy); ctx.lineTo(cx, cy + dw); ctx.lineTo(cx - dw, cy);
            ctx.closePath();
            
            if (isActive) {
              ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.5; ctx.stroke();
            } else {
              ctx.strokeStyle = safeSt.gridLine || '#7DD3FC'; ctx.globalAlpha = 0.8; ctx.lineWidth = 1; ctx.stroke();
            }
            
            ctx.font = 'bold ' + Math.max(8, cell * 0.38) + 'px ' + FONT_STACK;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = isActive ? '#1A1614' : (safeSt.gridLine || '#7DD3FC');
            ctx.globalAlpha = isActive ? 0.9 : 0.5;
            ctx.fillText(keyNames[cellIndex] || '', cx, cy);
            ctx.globalAlpha = 1;
          } else {
            drawShape(ctx, bx, by, cell, cell, safeSt.gridRadius, safeSt.noteShape);
            if (isActive) {
              let fillColor = safeSt.noteFill || '#7DD3FC';
              if (safeSt.useRandomColors) fillColor = `hsl(${(r * 45 + pageIndex * 10) % 360}, 85%, 65%)`;
              ctx.fillStyle = fillColor; ctx.fill();
              ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; ctx.stroke();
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

  const footY = m.height - safeSt.pad - (m.footerH / 2) + 10; 
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; 
  ctx.font = '600 ' + (safeSt.logoSize * 1.2) + 'px ' + FONT_STACK; 
  ctx.fillStyle = safeSt.logoColor || '#7DD3FC';
  ctx.fillText('✨ SkyMusic', m.width / 2, footY);
}

export function previewScaleFor(rows, st, infoItemCount, rowsPerPage, cols) {
  const safeSt = getSafeStyle(st);
  const m = measurePage(rows, safeSt, infoItemCount, rowsPerPage, cols);
  let s = Math.min(window.devicePixelRatio || 1, 2);
  const px = m.width * m.height * s * s;
  if (px > 24000000) s = Math.sqrt(24000000 / (m.width * m.height));
  return Math.max(0.35, s);
}