// ============================================================
// Word 文档导入
// 直接读取 .docx 包内 document.xml
// 普通文字走文本通道，表格/图片走原始 XML 资源通道
// ============================================================

import JSZip from 'jszip';
import {
  extractImageParagraphs,
  extractRawTables,
  parseRelationships,
  type RawRelationship,
} from './raw-docx-assets';

export interface RawDocxAssets {
  tables: string[];
  imageParagraphs: string[];
  imageFiles: Map<string, Uint8Array>;
  relationships: RawRelationship[];
}

const rawDocxAssets: RawDocxAssets = {
  tables: [],
  imageParagraphs: [],
  imageFiles: new Map(),
  relationships: [],
};

export function resetRawDocxAssets(): void {
  rawDocxAssets.tables = [];
  rawDocxAssets.imageParagraphs = [];
  rawDocxAssets.imageFiles = new Map();
  rawDocxAssets.relationships = [];
}

export function getRawDocxAssets(): RawDocxAssets {
  return rawDocxAssets;
}

/** 从 .docx 文件提取纯文本，保留表格 */
export async function extractTextFromDocx(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  resetRawDocxAssets();
  const zip = await JSZip.loadAsync(arrayBuffer);
  await extractOriginalAssets(zip);

  const documentXml = await zip.file('word/document.xml')?.async('text');
  if (!documentXml) return '';

  let text = extractTextLinesFromDocumentXml(documentXml).join('\n');

  // 清理多余空行
  text = text.replace(/\n{3,}/g, '\n\n').trim();

  return text;
}

/** 直接从 document.xml 按正文顺序提取文字和资源引用 */
export function extractTextLinesFromDocumentXml(documentXml: string): string[] {
  const bodyMatch = documentXml.match(/<w:body\b[\s\S]*?<\/w:body>/);
  if (!bodyMatch) return [];

  const bodyXml = bodyMatch[0];
  const lines: string[] = [];
  let tableIndex = 0;
  let imageIndex = 0;
  let index = 0;

  while (index < bodyXml.length) {
    const paragraphStart = bodyXml.indexOf('<w:p', index);
    const tableStart = bodyXml.indexOf('<w:tbl', index);
    const candidates = [paragraphStart, tableStart].filter(pos => pos >= 0);
    if (candidates.length === 0) break;

    const nextStart = Math.min(...candidates);
    if (nextStart === tableStart) {
      const tableEnd = findMatchingTableEnd(bodyXml, tableStart);
      lines.push(`[TABLE_REF_${tableIndex++}]`);
      index = tableEnd;
      continue;
    }

    const paragraphEnd = bodyXml.indexOf('</w:p>', paragraphStart);
    if (paragraphEnd < 0) break;
    const paragraphXml = bodyXml.slice(paragraphStart, paragraphEnd + '</w:p>'.length);
    if (paragraphXml.includes('<w:drawing') || paragraphXml.includes('<w:pict')) {
      lines.push(`[IMAGE_REF_${imageIndex++}]`);
    } else {
      const text = extractTextFromParagraphXml(paragraphXml).trim();
      if (text) lines.push(text);
    }
    index = paragraphEnd + '</w:p>'.length;
  }

  return lines;
}

function findMatchingTableEnd(xml: string, startIndex: number): number {
  const tokenRegex = /<w:tbl\b[^>]*>|<\/w:tbl>/g;
  tokenRegex.lastIndex = startIndex;
  let depth = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(xml)) !== null) {
    if (match[0].startsWith('<w:tbl')) {
      depth++;
    } else {
      depth--;
      if (depth === 0) return match.index + match[0].length;
    }
  }
  return xml.length;
}

function extractTextFromParagraphXml(paragraphXml: string): string {
  const parts: string[] = [];
  const tokenRegex = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:tab\b[^\/]*\/>|<w:br\b[^\/]*\/>/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(paragraphXml)) !== null) {
    if (match[0].startsWith('<w:t')) {
      parts.push(decodeXmlText(match[1] || ''));
    } else if (match[0].startsWith('<w:tab')) {
      parts.push('\t');
    } else if (match[0].startsWith('<w:br')) {
      parts.push('\n');
    }
  }
  return parts.join('');
}

/** 从 .txt 文件读取文本 */
export async function extractTextFromTxt(file: File): Promise<string> {
  resetRawDocxAssets();
  const text = await file.text();
  return text;
}

/** 从原始 docx 包提取表格、图片、媒体文件和关系 */
async function extractOriginalAssets(zip: JSZip): Promise<void> {
  const documentXml = await zip.file('word/document.xml')?.async('text');
  if (documentXml) {
    rawDocxAssets.tables = extractRawTables(documentXml);
    rawDocxAssets.imageParagraphs = extractImageParagraphs(documentXml);
  }

  const relsXml = await zip.file('word/_rels/document.xml.rels')?.async('text');
  if (relsXml) {
    rawDocxAssets.relationships = parseRelationships(relsXml);
  }

  const mediaFiles = new Map<string, Uint8Array>();
  const mediaEntries = Object.keys(zip.files).filter(name => name.startsWith('word/media/') && !zip.files[name].dir);
  for (const name of mediaEntries) {
    mediaFiles.set(name, await zip.files[name].async('uint8array'));
  }
  rawDocxAssets.imageFiles = mediaFiles;
}

function decodeXmlText(value: string): string {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/** 通用导入：根据文件类型自动选择方法 */
export async function importDocument(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase();

  if (ext === 'docx') {
    return extractTextFromDocx(file);
  } else if (ext === 'txt') {
    return extractTextFromTxt(file);
  } else {
    throw new Error(`不支持的文件格式: .${ext}，请上传 .docx 或 .txt 文件`);
  }
}
