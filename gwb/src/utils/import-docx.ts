// ============================================================
// Word 文档导入
// 使用 mammoth 库读取 .docx 文件内容
// 普通内容保持原方式，表格/图片输出引用占位符并缓存原始 XML
// ============================================================

import mammoth from 'mammoth';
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
  await extractOriginalAssets(arrayBuffer);
  
  let imageRefIndex = 0;
  const convertImage = (mammoth as any).images.imgElement(async () => {
    const index = imageRefIndex++;
    return {
      src: `data:image/gif;base64,R0lGODlhAQABAAAAACw=`,
      'data-image-ref': String(index),
    };
  });

  // 使用 mammoth 的 convertToHtml 获取表格结构，并为图片输出引用属性
  const htmlResult = await mammoth.convertToHtml({ arrayBuffer }, { convertImage });
  const html = htmlResult.value;
  
  // 将 HTML 中的表格/图片转换为引用占位符
  let text = htmlToTextWithTables(html);

  // 清理多余空行
  text = text.replace(/\n{3,}/g, '\n\n').trim();

  return text;
}

/** 将 HTML 转换为文本，保留表格结构 */
function htmlToTextWithTables(html: string): string {
  // 临时创建一个 DOM 解析器
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  const context = { tableIndex: 0 };
  let result = '';
  
  // 遍历所有顶级元素
  const body = doc.body;
  for (let i = 0; i < body.childNodes.length; i++) {
    const node = body.childNodes[i];
    result += processNode(node, context);
  }
  
  return result;
}

/** 递归处理 DOM 节点 */
function processNode(node: Node, context: { tableIndex: number }): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent || '';
  }
  
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }
  
  const element = node as Element;
  const tagName = element.tagName.toLowerCase();
  
  // 处理表格
  if (tagName === 'table') {
    return processTable(context);
  }

  // 处理图片
  if (tagName === 'img') {
    const imageRef = element.getAttribute('data-image-ref');
    return imageRef !== null ? `\n[IMAGE_REF_${imageRef}]\n` : '';
  }
  
  // 处理段落
  if (tagName === 'p') {
    const text = processChildren(element, context);
    return text ? text + '\n' : '\n';
  }
  
  // 处理 div
  if (tagName === 'div') {
    return processChildren(element, context) + '\n';
  }
  
  // 处理换行
  if (tagName === 'br') {
    return '\n';
  }
  
  // 处理标题
  if (/^h[1-6]$/.test(tagName)) {
    return processChildren(element, context) + '\n';
  }
  
  // 其他元素递归处理子节点
  return processChildren(element, context);
}

/** 处理表格元素：只输出引用，原始表格 XML 由 JSZip 缓存 */
function processTable(context: { tableIndex: number }): string {
  const index = context.tableIndex++;
  return `\n[TABLE_REF_${index}]\n`;
}

/** 处理子节点 */
function processChildren(element: Element, context: { tableIndex: number }): string {
  let text = '';
  for (let i = 0; i < element.childNodes.length; i++) {
    text += processNode(element.childNodes[i], context);
  }
  return text;
}

/** 从 .txt 文件读取文本 */
export async function extractTextFromTxt(file: File): Promise<string> {
  resetRawDocxAssets();
  const text = await file.text();
  return text;
}

/** 从原始 docx 包提取表格、图片、媒体文件和关系 */
async function extractOriginalAssets(arrayBuffer: ArrayBuffer): Promise<void> {
  const zip = await JSZip.loadAsync(arrayBuffer);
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
