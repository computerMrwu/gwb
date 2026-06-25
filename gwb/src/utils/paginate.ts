// ============================================================
// A4 分页算法
// 基于页面尺寸和字体参数计算分页
//
// 重要：此模块仅用于预览区展示分页效果。
// Word导出时由docx库自动分页，不使用此模块的分页结果。
// 因此预览分页与Word实际分页可能存在微小差异，
// 但不会出现跳页问题（因为Word自己会正确处理分页）。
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

/** 计算分页 — 仅用于预览，Word导出时不使用 */
export function paginate(doc: ParsedDocument, settings: AppSettings): A4Page[] {
  const pages: A4Page[] = [];

  // 计算可用内容区域（设置值单位为 mm）
  const contentWidth = A4_WIDTH_MM - settings.page.leftMargin - settings.page.rightMargin;
  const contentHeight = A4_HEIGHT_MM - settings.page.topMargin - settings.page.bottomMargin;

  const contentWidthPx = mmToPx(contentWidth);
  const contentHeightPx = mmToPx(contentHeight);

  // 收集所有需要渲染的元素
  const allElements: DocElement[] = [];

  // 标题
  if (doc.title) {
    allElements.push({ type: 'title', content: doc.title, bold: true });
  }

  // 主送机关
  if (doc.addressee) {
    allElements.push({ type: 'addressee', content: doc.addressee });
  }

  // 正文元素（包含表格）
  for (let i = 0; i < doc.elements.length; i++) {
    const el = doc.elements[i];
    if (el.type === 'h1' && i > 0) {
      allElements.push({ type: 'empty', content: '' });
    }
    allElements.push(el);
  }

  // 空行 + 署名（3个空行）
  if (doc.signature) {
    allElements.push({ type: 'empty', content: '' });
    allElements.push({ type: 'empty', content: '' });
    allElements.push({ type: 'empty', content: '' });
    allElements.push({ type: 'signature', content: doc.signature });
  }

  // 日期
  if (doc.date) {
    allElements.push({ type: 'date', content: doc.date });
  }

  // 附件
  if (doc.attachments.length > 0) {
    allElements.push({ type: 'empty', content: '' });
    for (const att of doc.attachments) {
      allElements.push({ type: 'attachment', content: att });
    }
  }

  // 分页逻辑 — 使用保守估算，宁可少放也不要多放
  let currentPageElements: DocElement[] = [];
  let currentHeight = 0;

  for (const element of allElements) {
    const elementHeight = estimateElementHeight(element, settings, contentWidthPx);

    // 安全余量：预留 5% 的页高作为安全余量
    const safeContentHeight = contentHeightPx * 0.95;

    if (currentHeight + elementHeight > safeContentHeight && currentPageElements.length > 0) {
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

/** 估算元素高度（像素）— 保守估算，宁可高估也不低估 */
function estimateElementHeight(element: DocElement, settings: AppSettings, contentWidthPx: number): number {
  const bodySize = settings.font.bodySize;
  const bodyLineHeight = settings.paragraph.lineSpacing;

  switch (element.type) {
    case 'title': {
      const fontSizePx = ptToPx(settings.font.titleSize);
      const lineHeightPx = ptToPx(settings.titleLine.lineSpacing);
      const lines = estimateLines(element.content, contentWidthPx, fontSizePx);
      // 标题段后间距
      const afterSpacingPx = ptToPx(settings.paragraph.lineSpacing);
      return lines * lineHeightPx + afterSpacingPx;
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

/** 估算文本行数
 * 保守估算：宁可高估行数也不低估
 * 中文字符宽度 ≈ fontSizePx
 * 英文/数字/半角标点宽度 ≈ fontSizePx * 0.7（Word中半角字符实际较宽）
 * 全角标点宽度 ≈ fontSizePx
 */
function estimateLines(text: string, widthPx: number, fontSizePx: number): number {
  if (!text || text.length === 0) return 1;

  let totalWidth = 0;
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    // 中文字符（CJK）和全角字符
    if (code >= 0x4e00 && code <= 0x9fff) {
      totalWidth += fontSizePx;
    }
    // 全角标点
    else if (code >= 0x3000 && code <= 0x303f) {
      totalWidth += fontSizePx;
    }
    // 全角字母/数字
    else if (code >= 0xff00 && code <= 0xffef) {
      totalWidth += fontSizePx;
    }
    // 半角字符（英文、数字、半角标点）— 保守估算用 0.7
    else {
      totalWidth += fontSizePx * 0.7;
    }
  }

  const charsPerLine = Math.floor(widthPx / fontSizePx);
  if (charsPerLine <= 0) return 1;

  // 按实际字符宽度总和估算行数，加 10% 安全余量
  const estimatedLines = (totalWidth / widthPx) * 1.1;
  return Math.max(1, Math.ceil(estimatedLines));
}

/** 计算总页数 */
export function calculatePageCount(doc: ParsedDocument, settings: AppSettings): number {
  return paginate(doc, settings).length;
}
