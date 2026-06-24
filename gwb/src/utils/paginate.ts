// ============================================================
// A4 分页算法
// 基于页面尺寸和字体参数计算分页
// ============================================================

import type { ParsedDocument, DocElement, A4Page, AppSettings } from '../types';

/** A4 页面尺寸（毫米） */
const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;

/** 每毫米像素数（96 DPI） */
const PX_PER_MM = 3.779527559;

/** 将毫米转换为像素 */
function mmToPx(mm: number): number {
  return mm * PX_PER_MM;
}

/** 将磅转换为像素 */
function ptToPx(pt: number): number {
  return pt * 1.333333;
}

/** 计算分页 */
export function paginate(doc: ParsedDocument, settings: AppSettings): A4Page[] {
  const pages: A4Page[] = [];

  // 计算可用内容区域（设置值单位为 mm）
  const contentWidth = A4_WIDTH_MM - settings.page.leftMargin - settings.page.rightMargin;
  const contentHeight = A4_HEIGHT_MM - settings.page.topMargin - settings.page.bottomMargin;

  const contentWidthPx = mmToPx(contentWidth);
  const contentHeightPx = mmToPx(contentHeight);

  // 收集所有需要渲染的元素
  const allElements: DocElement[] = [];

  // 标题（GB/T 9704-2012：标题后空二行）
  if (doc.title) {
    allElements.push({ type: 'title', content: doc.title, bold: true });
    allElements.push({ type: 'empty', content: '' });
    allElements.push({ type: 'empty', content: '' });
  }

  // 主送机关（标题下空一行位置）
  if (doc.addressee) {
    allElements.push({ type: 'addressee', content: doc.addressee });
  }

  // 正文元素（一级标题前空一行）
  for (let i = 0; i < doc.elements.length; i++) {
    const el = doc.elements[i];
    if (el.type === 'h1' && i > 0) {
      allElements.push({ type: 'empty', content: '' });
    }
    allElements.push(el);
  }

  // 空行 + 署名
  if (doc.signature) {
    allElements.push({ type: 'empty', content: '' });
    allElements.push({ type: 'empty', content: '' });
    allElements.push({ type: 'signature', content: doc.signature });
  }

  // 日期
  if (doc.date) {
    allElements.push({ type: 'date', content: doc.date });
  }

  // 附件（附件前空一行）
  if (doc.attachments.length > 0) {
    allElements.push({ type: 'empty', content: '' });
    for (const att of doc.attachments) {
      allElements.push({ type: 'attachment', content: att });
    }
  }

  // 分页逻辑
  let currentPageElements: DocElement[] = [];
  let currentHeight = 0;

  for (const element of allElements) {
    const elementHeight = estimateElementHeight(element, settings, contentWidthPx);

    if (currentHeight + elementHeight > contentHeightPx && currentPageElements.length > 0) {
      pages.push({
        elements: currentPageElements,
        pageNumber: pages.length + 1,
      });
      currentPageElements = [element];
      currentHeight = elementHeight;
    } else {
      currentPageElements.push(element);
      currentHeight += elementHeight;
    }
  }

  if (currentPageElements.length > 0) {
    pages.push({
      elements: currentPageElements,
      pageNumber: pages.length + 1,
    });
  }

  return pages;
}

/** 估算元素高度（像素） */
function estimateElementHeight(element: DocElement, settings: AppSettings, contentWidthPx: number): number {
  const bodySize = settings.font.bodySize;
  const bodyLineHeight = settings.paragraph.lineSpacing; // 行间距为固定 pt 值

  switch (element.type) {
    case 'title': {
      const fontSizePx = ptToPx(settings.font.titleSize);
      const lineHeightPx = ptToPx(settings.titleLine.lineSpacing);
      const lines = estimateLines(element.content, contentWidthPx, fontSizePx);
      return lines * lineHeightPx;
    }
    case 'empty':
      return ptToPx(bodyLineHeight);
    case 'h1': {
      const fontSizePx = ptToPx(settings.heading.h1Size);
      const lineHeightPx = ptToPx(bodyLineHeight);
      const lines = estimateLines(element.content, contentWidthPx, fontSizePx);
      return lines * lineHeightPx;
    }
    case 'h2': {
      const fontSizePx = ptToPx(settings.heading.h2Size);
      const lineHeightPx = ptToPx(bodyLineHeight);
      const lines = estimateLines(element.content, contentWidthPx, fontSizePx);
      return lines * lineHeightPx;
    }
    case 'h3': {
      const fontSizePx = ptToPx(settings.heading.h3Size);
      const lineHeightPx = ptToPx(bodyLineHeight);
      const lines = estimateLines(element.content, contentWidthPx, fontSizePx);
      return lines * lineHeightPx;
    }
    case 'h4': {
      const fontSizePx = ptToPx(bodySize);
      const lineHeightPx = ptToPx(bodyLineHeight);
      const lines = estimateLines(element.content, contentWidthPx, fontSizePx);
      return lines * lineHeightPx;
    }
    default: {
      const fontSizePx = ptToPx(bodySize);
      const lineHeightPx = ptToPx(bodyLineHeight);
      const indentPx = element.type === 'paragraph' ? fontSizePx * settings.paragraph.firstLineIndent : 0;
      const lines = estimateLines(element.content, contentWidthPx - indentPx, fontSizePx);
      return lines * lineHeightPx;
    }
  }
}

/** 估算文本行数 */
function estimateLines(text: string, widthPx: number, fontSizePx: number): number {
  const charWidth = fontSizePx;
  const charsPerLine = Math.floor(widthPx / charWidth);
  if (charsPerLine <= 0) return 1;
  return Math.ceil(text.length / charsPerLine);
}

/** 计算总页数 */
export function calculatePageCount(doc: ParsedDocument, settings: AppSettings): number {
  return paginate(doc, settings).length;
}
