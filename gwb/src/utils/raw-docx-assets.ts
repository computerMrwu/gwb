// ============================================================
// Word 原始表格/图片资源处理助手
// 只处理表格、图片占位符替换，不参与普通公文文本解析
// ============================================================

export interface RawRelationship {
  id: string;
  type: string;
  target: string;
  targetMode?: string;
}

export interface PlaceholderReplacement {
  token: string;
  xml: string;
}

export interface ContentTypeDefault {
  extension: string;
  contentType: string;
}

const IMAGE_CONTENT_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  bmp: 'image/bmp',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  emf: 'image/x-emf',
  wmf: 'image/x-wmf',
  tif: 'image/tiff',
  tiff: 'image/tiff',
};

/** 提取 document.xml 中的原始表格 XML，保持出现顺序 */
export function extractRawTables(documentXml: string): string[] {
  const tables: string[] = [];
  const tokenRegex = /<w:tbl\b[^>]*>|<\/w:tbl>/g;
  let depth = 0;
  let start = -1;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(documentXml)) !== null) {
    const token = match[0];
    if (token.startsWith('<w:tbl')) {
      if (depth === 0) start = match.index;
      depth++;
    } else {
      depth--;
      if (depth === 0 && start >= 0) {
        tables.push(documentXml.slice(start, match.index + token.length));
        start = -1;
      }
    }
  }

  return tables;
}

/** 提取包含图片的段落 XML，支持 DrawingML 和旧版 VML 图片 */
export function extractImageParagraphs(documentXml: string): string[] {
  const paragraphs = extractTopLevelParagraphs(documentXml);
  return paragraphs.filter(p => p.includes('<w:drawing') || p.includes('<w:pict'));
}

/** 将占位符所在的整段 <w:p> 替换为目标 XML */
export function replacePlaceholderParagraphs(documentXml: string, replacements: PlaceholderReplacement[]): string {
  let result = documentXml;
  for (const replacement of replacements) {
    const paragraphs = result.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
    const targetParagraph = paragraphs.find(p => p.includes(replacement.token) || extractParagraphText(p).includes(replacement.token));
    if (targetParagraph) {
      result = result.replace(targetParagraph, replacement.xml);
    }
  }
  return result;
}

/** 替换图片 XML 中的关系 ID */
export function remapRelationshipIds(xml: string, idMap: Map<string, string>): string {
  let result = xml;
  for (const [oldId, newId] of idMap) {
    const escaped = oldId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result = result.replace(new RegExp(`(r:(?:embed|id|link)=["'])${escaped}(["'])`, 'g'), `$1${newId}$2`);
  }
  return result;
}

/** 解析 rels XML 中的 Relationship */
export function parseRelationships(relsXml: string): RawRelationship[] {
  const relationships: RawRelationship[] = [];
  const regex = /<Relationship\b([^>]*?)\/>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(relsXml)) !== null) {
    const attrs = match[1];
    const id = getXmlAttr(attrs, 'Id');
    const type = getXmlAttr(attrs, 'Type');
    const target = getXmlAttr(attrs, 'Target');
    const targetMode = getXmlAttr(attrs, 'TargetMode');
    if (id && type && target) {
      relationships.push({ id, type, target, targetMode: targetMode || undefined });
    }
  }
  return relationships;
}

/** 找到 rels 中最大的 rId 数字 */
export function getMaxRelationshipId(relsXml: string): number {
  const ids = [...relsXml.matchAll(/\bId=["']rId(\d+)["']/g)].map(m => Number(m[1]));
  return ids.length > 0 ? Math.max(...ids) : 0;
}

/** 向 rels XML 追加 Relationship */
export function appendRelationships(relsXml: string, relationships: RawRelationship[]): string {
  if (relationships.length === 0) return relsXml;
  const insertion = relationships.map(rel => {
    const targetMode = rel.targetMode ? ` TargetMode="${escapeXmlAttr(rel.targetMode)}"` : '';
    return `<Relationship Id="${escapeXmlAttr(rel.id)}" Type="${escapeXmlAttr(rel.type)}" Target="${escapeXmlAttr(rel.target)}"${targetMode}/>`;
  }).join('');
  return relsXml.replace('</Relationships>', `${insertion}</Relationships>`);
}

/** 根据媒体文件路径生成图片 Content Type 默认项 */
export function buildImageContentTypeDefaults(mediaPaths: string[]): ContentTypeDefault[] {
  const seen = new Set<string>();
  const defaults: ContentTypeDefault[] = [];
  for (const mediaPath of mediaPaths) {
    const extension = mediaPath.split('.').pop()?.toLowerCase();
    if (!extension || seen.has(extension)) continue;
    const contentType = IMAGE_CONTENT_TYPES[extension];
    if (!contentType) continue;
    seen.add(extension);
    defaults.push({ extension, contentType });
  }
  return defaults;
}

/** 补齐 [Content_Types].xml 中的图片 Default */
export function ensureContentTypeDefaults(contentTypesXml: string, defaults: ContentTypeDefault[]): string {
  let result = contentTypesXml;
  for (const item of defaults) {
    const exists = new RegExp(`<Default\\b[^>]*Extension=["']${item.extension}["']`, 'i').test(result);
    if (!exists) {
      result = result.replace('</Types>', `<Default Extension="${escapeXmlAttr(item.extension)}" ContentType="${escapeXmlAttr(item.contentType)}"/></Types>`);
    }
  }
  return result;
}

/** 提取 XML 片段中的 rId */
export function collectRelationshipIds(xml: string): string[] {
  const ids = new Set<string>();
  for (const match of xml.matchAll(/\br:(?:embed|id|link)=["']([^"']+)["']/g)) {
    ids.add(match[1]);
  }
  return [...ids];
}

/** 扫描 document.xml 中仍未替换的占位符 */
export function findUnresolvedPlaceholders(documentXml: string): string[] {
  const matches = [
    ...documentXml.matchAll(/\[(?:TABLE|IMAGE)_REF_\d+\]/g),
    ...documentXml.matchAll(/__(?:TBL|IMG)_\d+__/g),
  ].map(m => m[0]);
  return [...new Set(matches)];
}

function extractTopLevelParagraphs(documentXml: string): string[] {
  const bodyMatch = documentXml.match(/<w:body\b[\s\S]*?<\/w:body>/);
  if (!bodyMatch) return documentXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];

  const bodyXml = bodyMatch[0];
  const paragraphs: string[] = [];
  let index = 0;
  while (index < bodyXml.length) {
    const paragraphStart = bodyXml.indexOf('<w:p', index);
    const tableStart = bodyXml.indexOf('<w:tbl', index);
    if (paragraphStart < 0) break;
    if (tableStart >= 0 && tableStart < paragraphStart) {
      index = findMatchingTableEnd(bodyXml, tableStart);
      continue;
    }
    const paragraphEnd = bodyXml.indexOf('</w:p>', paragraphStart);
    if (paragraphEnd < 0) break;
    paragraphs.push(bodyXml.slice(paragraphStart, paragraphEnd + '</w:p>'.length));
    index = paragraphEnd + '</w:p>'.length;
  }
  return paragraphs;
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

function extractParagraphText(paragraphXml: string): string {
  return [...paragraphXml.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)]
    .map(match => decodeXmlText(match[1]))
    .join('');
}

function getXmlAttr(attrs: string, name: string): string {
  const match = attrs.match(new RegExp(`\\b${name}=["']([^"']*)["']`));
  return match?.[1] || '';
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function decodeXmlText(value: string): string {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}
