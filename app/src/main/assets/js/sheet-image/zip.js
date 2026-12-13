/**
 * SkyMusic · 无依赖 ZIP 写入器（store 模式）
 * 这部分不需要改动，是为了长图保持兼容。
 */

const encoder = new TextEncoder();

const CRC_TABLE = (function () {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function dosTime(d) {
  const time = ((d.getHours() & 0x1F) << 11) | ((d.getMinutes() & 0x3F) << 5) | ((Math.floor(d.getSeconds() / 2)) & 0x1F);
  const date = (((d.getFullYear() - 1980) & 0x7F) << 9) | (((d.getMonth() + 1) & 0x0F) << 5) | (d.getDate() & 0x1F);
  return { time: time, date: date };
}

export function createZipWriter() {
  const chunks = [];
  const central = [];
  let offset = 0;

  function addFile(name, bytes) {
    const nameBytes = encoder.encode(name);
    const crc = crc32(bytes);
    const now = dosTime(new Date());

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true);
    lv.setUint16(10, now.time, true); lv.setUint16(12, now.date, true); lv.setUint32(14, crc, true);
    lv.setUint32(18, bytes.length, true); lv.setUint32(22, bytes.length, true);
    lv.setUint16(26, nameBytes.length, true); lv.setUint16(28, 0, true); local.set(nameBytes, 30);
    chunks.push(local, bytes);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true);
    cv.setUint16(12, now.time, true); cv.setUint16(14, now.date, true); cv.setUint32(16, crc, true);
    cv.setUint32(20, bytes.length, true); cv.setUint32(24, bytes.length, true); cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); cv.setUint16(32, 0, true); cv.setUint16(34, 0, true); cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true); cv.setUint32(42, offset, true); cd.set(nameBytes, 46);

    central.push(cd);
    offset += local.length + bytes.length;
  }

  function finish() {
    const cdStart = offset; let cdSize = 0;
    for (let i = 0; i < central.length; i++) { chunks.push(central[i]); cdSize += central[i].length; }

    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(4, 0, true); ev.setUint16(6, 0, true); ev.setUint16(8, central.length, true);
    ev.setUint16(10, central.length, true); ev.setUint32(12, cdSize, true); ev.setUint32(16, cdStart, true); ev.setUint16(20, 0, true);
    chunks.push(end);

    return new Blob(chunks, { type: 'application/zip' });
  }

  return { addFile: addFile, finish: finish };
}

export function canvasToBytes(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(function (blob) {
      if (!blob) { reject(new Error('canvas 转 PNG 失败')); return; }
      blob.arrayBuffer().then(function (buf) { resolve(new Uint8Array(buf)); }).catch(function () { reject(new Error('读取数据失败')); });
    }, 'image/png');
  });
}

/* ========================== 长图拼接（同步版） ========================== */
export function mergeCanvasesToLong(canvases, gapPx, bgColor, maxPixels) {
  if (!canvases.length) return null;
  let maxW = 0;
  for (let i = 0; i < canvases.length; i++) if (canvases[i].width > maxW) maxW = canvases[i].width;
  if (maxW <= 0) return null;

  let totalH = 0;
  for (let i = 0; i < canvases.length; i++) totalH += canvases[i].height * (maxW / canvases[i].width);
  totalH += gapPx * (canvases.length - 1);

  let scale = 1;
  if (maxW * totalH > maxPixels) scale = Math.sqrt(maxPixels / (maxW * totalH));

  const outW = Math.max(1, Math.round(maxW * scale));
  let finalH = 0;
  for (let i = 0; i < canvases.length; i++) finalH += canvases[i].height * (maxW / canvases[i].width) * scale;
  finalH += gapPx * scale * (canvases.length - 1);
  const outH = Math.max(1, Math.round(finalH));

  const out = document.createElement('canvas');
  out.width = outW; out.height = outH;
  const ctx = out.getContext('2d', { alpha: false });
  ctx.fillStyle = bgColor; ctx.fillRect(0, 0, outW, outH);
  let y = 0;
  for (let i = 0; i < canvases.length; i++) {
    const c = canvases[i];
    const pageScale = (maxW / c.width) * scale;
    const dw = c.width * pageScale, dh = c.height * pageScale;
    ctx.drawImage(c, (outW - dw) / 2, y, dw, dh);
    y += dh + gapPx * scale;
  }
  return out;
}

/* ========================== 长图分块导出 ========================== */
export async function buildLongPngBytes(canvases, gapPx, bgColor, maxPixels, onProgress) {
  if (!canvases.length) throw new Error('没有可用的页面');
  
  let maxW = 0;
  for (let i = 0; i < canvases.length; i++) if (canvases[i].width > maxW) maxW = canvases[i].width;
  let totalH = 0;
  for (let i = 0; i < canvases.length; i++) totalH += canvases[i].height * (maxW / canvases[i].width);
  totalH += gapPx * (canvases.length - 1);

  let scale = 1;
  // 如果是极度超长的图，强制压缩比例保证直接输出单张图片
  if (maxW * totalH > maxPixels) scale = Math.sqrt(maxPixels / (maxW * totalH));

  const outW = Math.max(1, Math.round(maxW * scale));
  let finalH = 0;
  for (let i = 0; i < canvases.length; i++) finalH += canvases[i].height * (maxW / canvases[i].width) * scale;
  finalH += gapPx * scale * (canvases.length - 1);
  const outH = Math.max(1, Math.round(finalH));

  const out = document.createElement('canvas');
  out.width = outW; out.height = outH;
  const ctx = out.getContext('2d', { alpha: false });
  ctx.fillStyle = bgColor; ctx.fillRect(0, 0, outW, outH);
  let y = 0;
  for (let i = 0; i < canvases.length; i++) {
    const c = canvases[i];
    const pageScale = (maxW / c.width) * scale;
    const dw = c.width * pageScale, dh = c.height * pageScale;
    ctx.drawImage(c, (outW - dw) / 2, y, dw, dh);
    y += dh + gapPx * scale;
  }
  
  if (onProgress) onProgress(90);
  await new Promise(r => setTimeout(r, 10));

  const blob = await new Promise(res => out.toBlob(b => res(b), 'image/png'));
  if (onProgress) onProgress(100);
  return [{ part: 1, total: 1, bytes: new Uint8Array(await blob.arrayBuffer()) }];
}