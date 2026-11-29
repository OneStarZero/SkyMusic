import { drawPageToCanvas } from './render.js';
import { STYLE_DEFAULTS } from './style.js';

export function renderPageToCanvas(view, index, canvas) {
  try {
    const page = view.pages[index];
    if (!page || !canvas) return;

    const meta = {
      rows: view.rows, title: view.title, infoItems: view.infoItems,
      rowsPerPage: view.customRows, cols: view.customCols
    };

    let globalStart = 0;
    for (let i = 0; i < index; i++) globalStart += view.pages[i].columns.length;

    const finalStyle = Object.assign({}, STYLE_DEFAULTS, view.style);
    finalStyle.showWatermark = view.showWatermark;
    finalStyle.showInfoPanel = view.showInfoPanel;
    finalStyle.showTime = view.showTime;

    let scale = Math.min(window.devicePixelRatio || 1.5, 2);
    drawPageToCanvas(canvas, page, index, globalStart, view.pages.length, meta, finalStyle, scale);
  } catch (err) {
    console.error('[sheet-image] 渲染单页失败', err);
  }
}