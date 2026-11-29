import { drawPageToCanvas } from './render.js';

export function renderPageToCanvas(view, index, canvas) {
  if (!canvas || !view.pages || !view.pages[index]) return;

  try {
    // 1. 创建一个隐藏的后台画布
    const offscreen = document.createElement('canvas');

    const page = view.pages[index];
    let globalStart = 0;
    for (let i = 0; i < index; i++) globalStart += view.pages[i].columns.length;

    const meta = { rows: view.rows, title: view.title, infoItems: view.infoItems, rowsPerPage: view.customRows, cols: view.customCols };
    const style = Object.assign({}, view.style);

    // 2. 在后台画出完整图像
    drawPageToCanvas(offscreen, page, index, globalStart, view.pages.length, meta, style, 1.0);

    // 3. 将真实画布尺寸和后台画布对齐，并复制图像（每次都强制重绘，不留旧图）
    canvas.width = offscreen.width;
    canvas.height = offscreen.height;
    
    const ctx = canvas.getContext('2d');
    ctx.drawImage(offscreen, 0, 0, offscreen.width, offscreen.height, 0, 0, canvas.width, canvas.height);
    
  } catch (e) {
    console.error('[sheet-image] 渲染失败', e);
  }
}
