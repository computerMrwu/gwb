// ============================================================
// 公文文本解析器
// 将纯文本解析为结构化公文元素
// 支持动态层级分配（HeadingTracker）和附件独立成文处理
// ============================================================

import type { ParsedDocument, DocElement, DocElementType } from '../types';
import { smartPunctuationConvert } from './punctuate';

// ============================================================
// 标题模式库
// 基于GB/T 9704-2012标准及实务扩展
// ============================================================

interface HeadingPattern {
  name: string;
  regex: RegExp;
}

const HEADING_PATTERNS: HeadingPattern[] = [
  // 法规性公文最高层级
  { name: 'bian',    regex: /^第[一二三四五六七八九十百千]+编\s+/ },
  { name: 'chapter', regex: /^第[一二三四五六七八九十百千]+章\s+/ },
  // 标准层级（一、）
  { name: 'section1', regex: /^[一二三四五六七八九十]+\s*、\s*/ },
  // 法规性条款（第一条）
  { name: 'article', regex: /^第[一二三四五六七八九十百千]+条\s+/ },
  // 标准层级（一）
  { name: 'section2', regex: /^[（(][一二三四五六七八九十]+[）)]\s*/ },
  // 标准层级 1.
  { name: 'section3', regex: /^\d+\s*[\.、]\s*/ },
  // 标准层级（1）
  { name: 'section4', regex: /^[（(]\d+[）)]\s*/ },
];

// ============================================================
// 动态层级分配器
// 根据文档中标题类型出现的先后顺序动态分配层级
// ============================================================

class HeadingTracker {
  private typeToLevel = new Map<string, number>();
  private currentLevel = 0;

  /** 为标题类型分配层级 */
  assignLevel(typeName: string): number {
    if (this.typeToLevel.has(typeName)) {
      return this.typeToLevel.get(typeName)!;
    }
    this.currentLevel++;
    this.typeToLevel.set(typeName, this.currentLevel);
    return this.currentLevel;
  }

  /** 将内部层级映射到 h1-h4 */
  getHeadingLevel(internalLevel: number): number {
    return Math.min(internalLevel, 4);
  }

  /** 重置（用于附件独立成文时重新开始层级分配） */
  reset(): void {
    this.typeToLevel.clear();
    this.currentLevel = 0;
  }
}

// ============================================================
// 附件类型定义
// ============================================================

interface AttachmentBlock {
  label: string;       // 附件标签，如 "附件9" 或 "附件1："
  content: string[];   // 附件内容行
}

// ============================================================
// 结构化行检测（通用判断：一行是否具有公文结构特征）
// ============================================================

/** 判断一行是否匹配任何标题正则 */
function matchesHeadingPattern(line: string): boolean {
  return HEADING_PATTERNS.some(p => p.regex.test(line));
}

/** 判断是否为原始表格/图片资源引用 */
function isRawAssetRef(line: string): boolean {
  return /^\[(TABLE|IMAGE)_REF_\d+\]$/.test(line);
}

/** 将粘连在普通文本中的资源引用拆成独立行 */
function normalizeRawAssetRefs(text: string): string {
  return text
    .replace(/(\[(?:TABLE|IMAGE)_REF_\d+\])/g, '\n$1\n')
    .replace(/\n{3,}/g, '\n\n');
}

/** 判断一行是否为结构化元素（标题、主送机关、日期、附件标记等）
 * 注意：不包含署名检测，因为署名只出现在文档末尾，
 * 不应干扰标题/附件标题的合并逻辑
 */
function isStructuredLine(line: string): boolean {
  if (isRawAssetRef(line)) return true;
  if (matchesHeadingPattern(line)) return true;
  if (isAddressee(line)) return true;
  if (isDate(line)) return true;
  if (isAttachmentStart(line)) return true;
  if (isAttachmentNote(line)) return true;
  return false;
}

// ============================================================
// 主解析函数
// ============================================================

/** 解析公文文本 */
export function parseDocument(rawText: string): ParsedDocument {
  const text = smartPunctuationConvert(normalizeRawAssetRefs(rawText)).trim();
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

  const doc: ParsedDocument = {
    title: '',
    addressee: '',
    hasAddressee: false,
    elements: [],
    signature: '',
    date: '',
    attachments: [],
    hasHeader: false,
    hasFooter: false,
  };

  if (lines.length === 0) return doc;

  // 正文标题采用保守边界：默认取首行，只有明确多行标题证据才合并
  const { titleLines, nextIndex } = consumeDocumentTitle(lines);
  let i = nextIndex;
  doc.title = titleLines.join('');

  // === 问题2修复：检测主送机关 ===
  if (i < lines.length && isAddressee(lines[i])) {
    doc.addressee = lines[i];
    doc.hasAddressee = true;
    i++;
  }

  // 解析正文和附件
  const bodyLines: string[] = [];
  const attachmentBlocks: AttachmentBlock[] = [];
  let inAttachment = false;
  let currentAttachment: AttachmentBlock | null = null;
  let lastWasAttachmentNote = false;
  const bodyTracker = new HeadingTracker();
  const attachmentTracker = new HeadingTracker();

  while (i < lines.length) {
    const line = lines[i];

    // === 问题3修复：检测附件独立成文开始标记 ===
    // 支持 "附件1"、"附件1："、"附件1：标题内容"
    if (isAttachmentStart(line)) {
      // 保存上一个附件
      if (currentAttachment) {
        attachmentBlocks.push(currentAttachment);
      }
      inAttachment = true;
      
      // 拆分 "附件1：标题内容" 为 label 和 content
      const match = line.match(/^(附件\d+[：:])(.*)/);
      if (match && match[2].trim()) {
        // 同一行有标题内容
        currentAttachment = { label: match[1], content: [match[2].trim()] };
      } else {
        // 只有标签
        currentAttachment = { label: line, content: [] };
      }
      
      attachmentTracker.reset();
      lastWasAttachmentNote = false;
      i++;
      continue;
    }

    // 如果在附件中，收集附件内容
    if (inAttachment && currentAttachment) {
      currentAttachment.content.push(line);
      lastWasAttachmentNote = false;
      i++;
      continue;
    }

    // 表格标记处理
    if (/^\[TABLE_REF_\d+\]$/.test(line) || /^\[IMAGE_REF_\d+\]$/.test(line)) {
      bodyLines.push(line);
      lastWasAttachmentNote = false;
      i++;
      continue;
    }

    if (line.trim() === '[TABLE_START]') {
      // 收集表格内容直到 [TABLE_END]
      const tableLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== '[TABLE_END]') {
        tableLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && lines[i].trim() === '[TABLE_END]') {
        i++; // 跳过 [TABLE_END]
      }
      // 将表格内容作为特殊段落存储
      bodyLines.push('[TABLE]' + tableLines.join('\n'));
      lastWasAttachmentNote = false;
      continue;
    }

    // 正文中的附件说明（如"附件：1.xxx 2.xxx"）及其续行
    if (isAttachmentNote(line)) {
      doc.attachments.push(line);
      lastWasAttachmentNote = true;
      i++;
      continue;
    }

    // 附件说明的续行（如"2.xxx"、"3.xxx"等）
    if (lastWasAttachmentNote && /^\d+\s*[\.、].*$/.test(line)) {
      // 追加到上一个附件说明
      if (doc.attachments.length > 0) {
        doc.attachments[doc.attachments.length - 1] += '\n' + line;
      }
      i++;
      continue;
    }

    lastWasAttachmentNote = false;

    // === 问题2修复：署名通过日期前方识别 ===
    // 检测到日期时，回溯前面的非空行作为署名
    if (isDate(line) && !doc.date) {
      doc.date = line;
      // 回溯 bodyLines 找署名
      if (bodyLines.length > 0) {
        const lastBodyLine = bodyLines.pop()!;
        // 保护表格标记不被当作署名误吞
        if (lastBodyLine.startsWith('[TABLE]') || isRawAssetRef(lastBodyLine)) {
          bodyLines.push(lastBodyLine); // 表格行，放回正文
        } else if (lastBodyLine.length >= 4 && lastBodyLine.length <= 30 && !matchesHeadingPattern(lastBodyLine)) {
          doc.signature = lastBodyLine;
        } else {
          bodyLines.push(lastBodyLine); // 不符合，放回正文
        }
      }
      i++;
      continue;
    }

    bodyLines.push(line);
    i++;
  }

  // 保存最后一个附件
  if (currentAttachment) {
    attachmentBlocks.push(currentAttachment);
  }

  // 解析正文元素（使用正文tracker）
  doc.elements = parseBodyElements(bodyLines, bodyTracker);

  // 将附件块转换为附件字符串（使用附件tracker）
  for (const block of attachmentBlocks) {
    const attachmentText = serializeAttachment(block, attachmentTracker);
    doc.attachments.push(attachmentText);
  }

  return doc;
}

// ============================================================
// 正文元素解析（带动态层级）
// ============================================================

function parseBodyElements(lines: string[], tracker: HeadingTracker): DocElement[] {
  const elements: DocElement[] = [];

  for (const line of lines) {
    const tableRefMatch = line.match(/^\[TABLE_REF_(\d+)\]$/);
    if (tableRefMatch) {
      elements.push({
        type: 'table',
        content: line,
        tableIndex: parseInt(tableRefMatch[1], 10),
        bold: false,
      });
      continue;
    }

    const imageRefMatch = line.match(/^\[IMAGE_REF_(\d+)\]$/);
    if (imageRefMatch) {
      elements.push({
        type: 'image',
        content: line,
        imageIndex: parseInt(imageRefMatch[1], 10),
        bold: false,
      });
      continue;
    }

    // 表格标记处理
    if (line.startsWith('[TABLE]')) {
      elements.push({
        type: 'table',
        content: line.slice(7), // 去掉 '[TABLE]' 前缀
        bold: false,
      });
      continue;
    }

    const headingInfo = detectHeading(line, tracker);
    if (headingInfo) {
      elements.push({
        type: headingInfo.type,
        content: line,
        level: headingInfo.level,
        bold: false,
      });
    } else if (line.length === 0) {
      elements.push({ type: 'empty', content: '', bold: false });
    } else {
      elements.push({ type: 'paragraph', content: line, bold: false });
    }
  }

  return elements;
}

/** 检测标题 — 使用动态层级分配 */
function detectHeading(line: string, tracker: HeadingTracker): { type: DocElementType; level: number } | null {
  for (const pattern of HEADING_PATTERNS) {
    if (pattern.regex.test(line)) {
      const internalLevel = tracker.assignLevel(pattern.name);
      const level = tracker.getHeadingLevel(internalLevel);
      return { type: `h${level}` as DocElementType, level };
    }
  }
  return null;
}

// ============================================================
// 附件序列化（将附件块转为结构化文本）
// ============================================================

function serializeAttachment(block: AttachmentBlock, tracker: HeadingTracker): string {
  const parts: string[] = [];
  parts.push(`[ATTACH_LABEL]${block.label}`);

  const { titleLines, nextIndex } = consumeAttachmentTitle(block.content);
  let contentIdx = nextIndex;
  if (titleLines.length > 0) {
    parts.push(`[ATTACH_TITLE]${titleLines.join('')}`);
  }

  // 处理剩余内容
  for (let j = contentIdx; j < block.content.length; j++) {
    const line = block.content[j];

    if (isSubAttachmentNote(line)) {
      parts.push(`[SUB_ATTACH_NOTE]${line}`);
      continue;
    }

    if (isSubAttachmentLabel(line)) {
      parts.push(`[SUB_ATTACH_LABEL]${line}`);
      const nextLine = block.content[j + 1];
      if (nextLine && !isStructuredLine(nextLine) && !isSubAttachmentNote(nextLine)) {
        parts.push(`[SUB_ATTACH_TITLE]${nextLine}`);
        j++;
      }
      continue;
    }

    const tableRefMatch = line.match(/^\[TABLE_REF_(\d+)\]$/);
    if (tableRefMatch) {
      parts.push(line);
      continue;
    }

    const imageRefMatch = line.match(/^\[IMAGE_REF_(\d+)\]$/);
    if (imageRefMatch) {
      parts.push(line);
      continue;
    }

    // 表格标记处理：收集 [TABLE_START]...[TABLE_END] 打包为 [TABLE] 格式
    if (line.trim() === '[TABLE_START]') {
      const tableLines: string[] = [];
      j++;
      while (j < block.content.length && block.content[j].trim() !== '[TABLE_END]') {
        tableLines.push(block.content[j]);
        j++;
      }
      if (j < block.content.length) j++; // 跳过 [TABLE_END]
      if (tableLines.length > 0) {
        parts.push('[TABLE]' + tableLines.join('\n'));
      }
      j--; // 抵消 for 循环的 j++
      continue;
    }

    const headingInfo = detectHeading(line, tracker);
    if (headingInfo) {
      parts.push(`[ATTACH_H${headingInfo.level}]${line}`);
    } else if (line.length === 0) {
      parts.push('[ATTACH_EMPTY]');
    } else {
      parts.push(line);
    }
  }

  return parts.join('\n');
}

function consumeAttachmentTitle(lines: string[]): { titleLines: string[]; nextIndex: number } {
  const titleLines: string[] = [];
  if (lines.length === 0 || isStructuredLine(lines[0])) {
    return { titleLines, nextIndex: 0 };
  }

  titleLines.push(lines[0]);
  let index = 1;

  while (index < lines.length) {
    const current = lines[index];
    if (isStructuredLine(current)) break;
    if (!shouldMergeAsMultiLineAttachmentTitle(titleLines, current)) break;

    titleLines.push(current);
    index++;
  }

  return { titleLines, nextIndex: index };
}

function shouldMergeAsMultiLineAttachmentTitle(titleLines: string[], nextLine: string): boolean {
  if (titleLines.length >= 3) return false;
  if (isBracketSubtitle(nextLine)) return true;

  const firstLine = titleLines[0];
  if (titleLines.length === 1 && isOrgName(firstLine) && isDocumentName(nextLine)) {
    return true;
  }

  if (isNumberedShortTitle(firstLine) && isShortTitleLine(nextLine)) {
    return true;
  }

  const previousLine = titleLines[titleLines.length - 1];
  return isShortTitleLine(previousLine) && isShortTitleLine(nextLine) && !looksLikeSentence(nextLine);
}

function consumeDocumentTitle(lines: string[]): { titleLines: string[]; nextIndex: number } {
  const titleLines: string[] = [];
  if (lines.length === 0 || isStructuredLine(lines[0])) {
    return { titleLines, nextIndex: 0 };
  }

  titleLines.push(lines[0]);
  let index = 1;

  while (index < lines.length) {
    const current = lines[index];
    if (isStructuredLine(current)) break;
    if (!shouldMergeAsDocumentTitle(titleLines, current)) break;

    titleLines.push(current);
    index++;
  }

  return { titleLines, nextIndex: index };
}

function shouldMergeAsDocumentTitle(titleLines: string[], nextLine: string): boolean {
  if (titleLines.length >= 3) return false;
  if (isBracketSubtitle(nextLine)) return true;

  const firstLine = titleLines[0];
  if (titleLines.length === 1 && isOrgName(firstLine) && isDocumentName(nextLine)) {
    return true;
  }

  if (titleLines.length === 1 && isOrgName(firstLine) && isOfficialDocumentTitle(nextLine)) {
    return true;
  }

  const previousLine = titleLines[titleLines.length - 1];
  return isShortTitleLine(previousLine) && isShortTitleLine(nextLine) && !looksLikeSentence(nextLine);
}

// ============================================================
// 辅助判断函数
// ============================================================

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

/** 正文中的附件说明（如"附件：1.xxx 2.xxx"）— 属于正文 */
function isAttachmentNote(line: string): boolean {
  return /^附件[：:]\s*\d+/.test(line);
}

/** 附件独立成文开始标记（如"附件9"、"附件1："、"附件1：标题"） */
function isAttachmentStart(line: string): boolean {
  // 支持 "附件1"、"附件1："、"附件1：标题内容"
  return /^附件\d+[：:]?/.test(line);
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

function isBracketSubtitle(line: string): boolean {
  return /^[（(][^（）()]{1,20}[）)]$/.test(line);
}

function isOrgName(line: string): boolean {
  return line.length <= 24 && /(医院|中心|公司|学校|委员会|办公室|集团|单位|部门|科室|街道|服务中心)$/.test(line);
}

function isDocumentName(line: string): boolean {
  return line.length <= 32 && /(办法|规定|制度|方案|流程|表单|申请单|简表|清单|纪律|细则|规则|通知)([（(].{1,20}[）)])?$/.test(line);
}

function isOfficialDocumentTitle(line: string): boolean {
  return line.length <= 40 && /^关于.+(通知|请示|报告|函|批复|意见|决定)$/.test(line);
}

function isShortTitleLine(line: string): boolean {
  return line.length <= 24 && !looksLikeSentence(line);
}

function isNumberedShortTitle(line: string): boolean {
  return /^\d+[：:]/.test(line) && line.length <= 24;
}

function looksLikeSentence(line: string): boolean {
  return /[。；;，,]$/.test(line) || /[。；;，,]/.test(line) && line.length > 18;
}

function isSubAttachmentNote(line: string): boolean {
  return /^(附件|附表)[：:]\s*.+/.test(line);
}

function isSubAttachmentLabel(line: string): boolean {
  return /^(附件|附表)\d*$/.test(line);
}

/** 统计字数 */
export function countWords(text: string): number {
  const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const englishWords = (text.match(/[a-zA-Z]+/g) || []).length;
  return chineseChars + englishWords;
}
