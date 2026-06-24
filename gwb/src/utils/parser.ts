// ============================================================
// 公文文本解析器
// 将纯文本解析为结构化公文元素
// ============================================================

import type { ParsedDocument, DocElement, DocElementType } from '../types';
import { smartPunctuationConvert } from './punctuate';

/** 解析公文文本 */
export function parseDocument(rawText: string): ParsedDocument {
  const text = smartPunctuationConvert(rawText).trim();
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

  const doc: ParsedDocument = {
    title: '',
    addressee: '',
    elements: [],
    signature: '',
    date: '',
    attachments: [],
    hasHeader: false,
    hasFooter: false,
  };

  if (lines.length === 0) return doc;

  // 第1行通常是标题
  doc.title = lines[0];
  let i = 1;

  // 检测主送机关（通常在标题后，以"："或"："结尾的行）
  if (i < lines.length && isAddressee(lines[i])) {
    doc.addressee = lines[i];
    i++;
  }

  // 解析正文
  const bodyLines: string[] = [];
  while (i < lines.length) {
    const line = lines[i];

    // 检测附件说明
    if (isAttachment(line)) {
      doc.attachments.push(line);
      i++;
      continue;
    }

    // 检测署名
    if (isSignature(line, i, lines)) {
      doc.signature = line;
      i++;
      // 下一行可能是日期
      if (i < lines.length && isDate(lines[i])) {
        doc.date = lines[i];
        i++;
      }
      continue;
    }

    // 检测日期（独立成行）
    if (isDate(line) && !doc.date) {
      doc.date = line;
      i++;
      continue;
    }

    bodyLines.push(line);
    i++;
  }

  // 解析正文元素
  doc.elements = parseBodyElements(bodyLines);

  return doc;
}

/** 判断是否为主送机关 */
function isAddressee(line: string): boolean {
  const addresseePatterns = [
    /^各.+：$/,
    /^.+单位：$/,
    /^.+部门：$/,
    /^.+局：$/,
    /^.+厅：$/,
    /^.+部：$/,
    /^.+委：$/,
    /^.+办：$/,
    /^.+室：$/,
    /^.+中心：$/,
  ];
  return addresseePatterns.some(p => p.test(line));
}

/** 判断是否为附件说明 */
function isAttachment(line: string): boolean {
  return /^附件[：:]/.test(line) || /^附[：:]/.test(line);
}

/** 判断是否为署名 */
function isSignature(line: string, index: number, lines: string[]): boolean {
  // 署名通常在文档末尾，格式如"XXX办公室"、"XXX局"等
  if (index < lines.length - 3) return false;
  const signaturePatterns = [
    /.+办公室$/,
    /.+局$/,
    /.+厅$/,
    /.+部$/,
    /.+委$/,
    /.+办$/,
    /.+中心$/,
    /.+小组$/,
    /.+委员会$/,
  ];
  return signaturePatterns.some(p => p.test(line)) && line.length < 30;
}

/** 判断是否为日期 */
function isDate(line: string): boolean {
  const datePatterns = [
    /^\d{4}年\d{1,2}月\d{1,2}日$/,
    /^\d{4}年\d{1,2}月$/,
    /^二.\d{1,2}月\d{1,2}日$/,
  ];
  return datePatterns.some(p => p.test(line));
}

/** 解析正文元素 */
function parseBodyElements(lines: string[]): DocElement[] {
  const elements: DocElement[] = [];

  for (const line of lines) {
    const type = detectElementType(line);
    elements.push({
      type,
      content: line,
      level: getHeadingLevel(type, line),
      bold: shouldBeBold(type, line),
    });
  }

  return elements;
}

/** 检测元素类型 */
function detectElementType(line: string): DocElementType {
  // 一级标题：一、二、三...
  if (/^[一二三四五六七八九十]+、/.test(line)) return 'h1';

  // 二级标题：（一）（二）... 支持全角和半角括号
  if (/^[（(][一二三四五六七八九十]+[）)]/.test(line)) return 'h2';

  // 三级标题：1. 2. 3. 或 1、2、3、
  if (/^\d+[\.、]/.test(line)) return 'h3';

  // 四级标题：（1）（2）... 支持全角和半角括号
  if (/^[（(]\d+[）)]/.test(line)) return 'h4';

  // 空行占位
  if (line.length === 0) return 'empty';

  // 默认段落
  return 'paragraph';
}

/** 获取标题层级 */
function getHeadingLevel(type: DocElementType, _line: string): number | undefined {
  switch (type) {
    case 'h1': return 1;
    case 'h2': return 2;
    case 'h3': return 3;
    case 'h4': return 4;
    default: return undefined;
  }
}

/** 判断是否应加粗 — 默认不加粗，由设置面板控制 */
function shouldBeBold(_type: DocElementType, _line: string): boolean {
  return false;
}

/** 统计字数 */
export function countWords(text: string): number {
  // 中文字符 + 英文单词
  const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const englishWords = (text.match(/[a-zA-Z]+/g) || []).length;
  return chineseChars + englishWords;
}
