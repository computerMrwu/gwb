// ============================================================
// Word 文档导出
// 使用 docx 库生成符合公文标准的 .docx 文件
// 参照 gwpb100.cn 实现方式，根据设置面板的值进行排版
// ============================================================

import {
  Document, Paragraph, TextRun, AlignmentType,
  Packer, convertInchesToTwip, Footer, PageNumber, LineRuleType,
  Table, TableRow, TableCell, WidthType, BorderStyle,
} from 'docx';
import JSZip from 'jszip';
import type { ParsedDocument, AppSettings, DocElement } from '../types';
import { getRawDocxAssets } from './import-docx';
import {
  appendRelationships,
  buildImageContentTypeDefaults,
  collectRelationshipIds,
  ensureContentTypeDefaults,
  findUnresolvedPlaceholders,
  getMaxRelationshipId,
  remapRelationshipIds,
  replacePlaceholderParagraphs,
  type PlaceholderReplacement,
  type RawRelationship,
} from './raw-docx-assets';


/** 将毫米转换为 twips */
function mmToTwip(mm: number): number {
  return convertInchesToTwip(mm / 25.4);
}

/** 计算行间距（twips，固定 pt 值） */
function lineSpacingToTwips(ptValue: number): number {
  return Math.round(ptValue * 20);
}

/** 计算首行缩进 twips 值（用于回退） */
function indentToTwips(chars: number, fontSizePt: number): number {
  return Math.round(chars * fontSizePt * 20);
}

/** 计算单字符宽度 twips（用于缩进计算） */
function charWidthTwips(settings: AppSettings): number {
  const bodySizePt = settings.font.bodySize;
  const contentWidthTwips = mmToTwip(210) - mmToTwip(settings.page.leftMargin) - mmToTwip(settings.page.rightMargin);
  // 参照 gwpb100.cn：基于28字符基准计算字符间距
  const baseChars = 28;
  const charsPerLine = Math.max(1, baseChars - 1);
  const extraSpacing = Math.floor((contentWidthTwips - bodySizePt * 20 * baseChars) / charsPerLine);
  return bodySizePt * 20 + extraSpacing;
}

/** 创建后处理占位符段落，后续会被原始表格/图片 XML 整段替换 */
function createPlaceholderParagraph(token: string, settings: AppSettings): Paragraph {
  const bodyFontObj = makeFontObj(settings.font.body, settings.font.bodyEnFont);
  const bodySize = settings.font.bodySize * 2;
  const lineSpacing = lineSpacingToTwips(settings.paragraph.lineSpacing);
  return new Paragraph({
    spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
    children: [
      new TextRun({
        text: token,
        font: bodyFontObj,
        size: bodySize,
      }),
    ],
  });
}

/** 生成 Word 文档 — 不手动分页，让 Word 自动分页 */
export async function generateDocx(doc: ParsedDocument, settings: AppSettings): Promise<Blob> {
  const children: (Paragraph | Table)[] = [];
  const rawAssets = getRawDocxAssets();

  // === 红头（版头） ===
  if (settings.header.enabled) {
    buildHeader(children, settings);
  }

  // === 标题 ===
  if (doc.title) {
    children.push(createParagraph({ type: 'title', content: doc.title }, settings));
  }

  // === 主送机关（无首行缩进） ===
  if (doc.addressee) {
    children.push(createParagraph({ type: 'addressee', content: doc.addressee }, settings));
  }

  // === 正文元素 ===
  for (let i = 0; i < doc.elements.length; i++) {
    const el = doc.elements[i];
    // 一级标题前空一行
    if (el.type === 'h1' && i > 0) {
      children.push(createParagraph({ type: 'empty', content: '' }, settings));
    }
    if (el.type === 'table') {
      const tableIndex = el.tableIndex;
      if (typeof tableIndex === 'number' && rawAssets.tables[tableIndex]) {
        children.push(createPlaceholderParagraph(`__TBL_${tableIndex}__`, settings));
      } else {
        children.push(createTableFromContent(el.content, settings));
      }
    } else if (el.type === 'image') {
      const imageIndex = el.imageIndex;
      if (typeof imageIndex === 'number' && rawAssets.imageParagraphs[imageIndex]) {
        children.push(createPlaceholderParagraph(`__IMG_${imageIndex}__`, settings));
      } else {
        children.push(createParagraph({ type: 'paragraph', content: '[图片]' }, settings));
      }
    } else {
      children.push(createParagraph(el, settings));
    }
  }

  // === 分离正文附件说明和独立附件 ===
  // 正确顺序：正文 → 空两行 → 附件说明 → 空3行 → 署名 → 日期 → 独立附件
  const bodyAttachmentNotes: string[] = [];
  const independentAttachments: string[] = [];
  for (const att of doc.attachments) {
    if (att.includes('[ATTACH_LABEL]')) {
      independentAttachments.push(att);
    } else {
      bodyAttachmentNotes.push(att);
    }
  }

  // === 正文附件说明：正文后空两行，再输出 ===
  if (bodyAttachmentNotes.length > 0) {
    children.push(createParagraph({ type: 'empty', content: '' }, settings));
    children.push(createParagraph({ type: 'empty', content: '' }, settings));
    for (const att of bodyAttachmentNotes) {
      const lines = att.split('\n');
      for (let li = 0; li < lines.length; li++) {
        const notePara = createAttachmentNoteParagraph(lines[li], settings);
        children.push(notePara || createParagraph({ type: 'paragraph', content: lines[li] }, settings));
      }
    }
  }

  // === 署名前空3行 ===
  if (doc.signature) {
    children.push(createParagraph({ type: 'empty', content: '' }, settings));
    children.push(createParagraph({ type: 'empty', content: '' }, settings));
    children.push(createParagraph({ type: 'empty', content: '' }, settings));
    children.push(createParagraph({ type: 'signature', content: doc.signature }, settings));
  }

  // === 日期 ===
  if (doc.date) {
    children.push(createParagraph({ type: 'date', content: doc.date }, settings));
  }

  // === 独立附件（分页输出）===
  for (const att of independentAttachments) {
    children.push(...buildAttachmentParagraphs(att, settings));
  }

  // === 版记（footer） ===
  if (settings.footer.enabled) {
    buildFooterNote(children, settings);
  }

  // === 页脚（页码） ===
  const footers = buildFooters(settings);

  // === 奇偶页设置 ===
  const hasOddEven = settings.special.addPageNumber && settings.special.pageNumberStyle === 'odd-right-even-left';

  const document = new Document({
    evenAndOddHeaderAndFooters: hasOddEven,
    sections: [{
      properties: {
        page: {
          margin: {
            top: mmToTwip(settings.page.topMargin),
            bottom: mmToTwip(settings.page.bottomMargin),
            left: mmToTwip(settings.page.leftMargin),
            right: mmToTwip(settings.page.rightMargin),
          },
        },
      },
      children,
      footers,
    }],
  });

  const blob = await Packer.toBlob(document);
  return await injectRawAssets(blob);
}

/** 将导出 docx 中的表格/图片占位符替换为原始 XML 和媒体资源 */
async function injectRawAssets(blob: Blob): Promise<Blob> {
  const rawAssets = getRawDocxAssets();
  if (rawAssets.tables.length === 0 && rawAssets.imageParagraphs.length === 0) {
    return blob;
  }

  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  let documentXml = await zip.file('word/document.xml')?.async('text');
  if (!documentXml) return blob;

  let relsXml = await zip.file('word/_rels/document.xml.rels')?.async('text');
  if (!relsXml) {
    relsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
  }

  const relationshipsToAdd: RawRelationship[] = [];
  const copiedMediaPaths: string[] = [];
  let nextRelationshipId = getMaxRelationshipId(relsXml) + 1;
  let copiedImageIndex = 0;

  const remapAssetXml = (assetXml: string): string => {
    const idMap = new Map<string, string>();
    for (const oldId of collectRelationshipIds(assetXml)) {
      const originalRel = rawAssets.relationships.find(rel => rel.id === oldId);
      if (!originalRel || !originalRel.type.includes('/image')) continue;

      const originalPath = relationshipTargetToZipPath(originalRel.target);
      const imageData = rawAssets.imageFiles.get(originalPath);
      if (!imageData) continue;

      const newFileName = makeCopiedMediaFileName(originalRel.target, copiedImageIndex++);
      const newZipPath = `word/media/${newFileName}`;
      const newTarget = `media/${newFileName}`;
      const newId = `rId${nextRelationshipId++}`;

      zip.file(newZipPath, imageData);
      copiedMediaPaths.push(newZipPath);
      relationshipsToAdd.push({
        id: newId,
        type: originalRel.type,
        target: newTarget,
        targetMode: originalRel.targetMode,
      });
      idMap.set(oldId, newId);
    }
    return remapRelationshipIds(assetXml, idMap);
  };

  const replacements: PlaceholderReplacement[] = [];
  rawAssets.tables.forEach((tableXml, index) => {
    replacements.push({ token: `__TBL_${index}__`, xml: remapAssetXml(tableXml) });
  });

  rawAssets.imageParagraphs.forEach((paragraphXml, index) => {
    replacements.push({
      token: `__IMG_${index}__`,
      xml: remapAssetXml(paragraphXml),
    });
  });

  documentXml = replacePlaceholderParagraphs(documentXml, replacements);
  const unresolved = findUnresolvedPlaceholders(documentXml);
  if (unresolved.length > 0) {
    throw new Error(`导出后仍有未替换的资源占位符：${unresolved.join('、')}`);
  }
  zip.file('word/document.xml', documentXml);

  relsXml = appendRelationships(relsXml, relationshipsToAdd);
  zip.file('word/_rels/document.xml.rels', relsXml);

  const contentTypesXml = await zip.file('[Content_Types].xml')?.async('text');
  if (contentTypesXml) {
    const updatedContentTypes = ensureContentTypeDefaults(
      contentTypesXml,
      buildImageContentTypeDefaults(copiedMediaPaths),
    );
    zip.file('[Content_Types].xml', updatedContentTypes);
  }

  return await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

function relationshipTargetToZipPath(target: string): string {
  const normalized = target.replace(/\\/g, '/').replace(/^\/+/, '');
  if (normalized.startsWith('word/')) return normalized;
  if (normalized.startsWith('media/')) return `word/${normalized}`;
  return `word/${normalized}`;
}

function makeCopiedMediaFileName(target: string, index: number): string {
  const normalized = target.replace(/\\/g, '/');
  const originalName = normalized.split('/').pop() || `image${index}.bin`;
  return `rawcopy_${index}_${originalName.replace(/[^\w.\-]/g, '_')}`;
}

// ============================================================
// 红头（版头）实现
// ============================================================

function buildHeader(children: (Paragraph | Table)[], settings: AppSettings): void {
  const bodyFontObj = makeFontObj(settings.font.body, settings.font.bodyEnFont);
  const bodySize = settings.font.bodySize * 2;
  const lineSpacing = lineSpacingToTwips(settings.paragraph.lineSpacing);

  // 1. 机构名称：居中，方正小标宋，30pt，红色
  if (settings.header.orgName) {
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 0, line: lineSpacingToTwips(settings.paragraph.lineSpacing), lineRule: LineRuleType.EXACT },
      children: [
        new TextRun({
          text: settings.header.orgName,
          font: makeFontObj(settings.font.title, settings.font.bodyEnFont),
          size: 30 * 2, // 30pt
          color: 'E00000',
        }),
      ],
    }));
  }

  // 2. 两个空行
  for (let i = 0; i < 2; i++) {
    children.push(new Paragraph({
      spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
      children: [new TextRun({ text: '', font: bodyFontObj, size: bodySize })],
    }));
  }

  // 3. 发文字号和签发人
  if (settings.header.signer && settings.header.docNumber) {
    children.push(new Paragraph({
      spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
      children: [
        new TextRun({ text: settings.header.docNumber, font: bodyFontObj, size: bodySize }),
      ],
    }));
    children.push(new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
      children: [
        new TextRun({ text: `签发人：${settings.header.signer}`, font: bodyFontObj, size: bodySize }),
      ],
    }));
  } else if (settings.header.docNumber) {
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
      children: [
        new TextRun({ text: settings.header.docNumber, font: bodyFontObj, size: bodySize }),
      ],
    }));
  }

  // 4. 红线（使用段落底部边框模拟）
  children.push(new Paragraph({
    spacing: { before: 80, after: 0 },
    border: {
      bottom: { style: 'single' as any, size: 15, color: 'E00000', space: 1 },
    },
    children: [],
  }));
}

// ============================================================
// 版记（footer）实现
// ============================================================

function buildFooterNote(children: (Paragraph | Table)[], settings: AppSettings): void {
  const bodyFontObj = makeFontObj(settings.font.body, settings.font.bodyEnFont);
  const bodySize = settings.font.bodySize * 2;
  const lineSpacing = lineSpacingToTwips(settings.paragraph.lineSpacing);

  // 空行分隔
  children.push(new Paragraph({
    spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
    children: [new TextRun({ text: '', font: bodyFontObj, size: bodySize })],
  }));

  // 版记用横线分隔
  children.push(new Paragraph({
    spacing: { before: 0, after: 0 },
    border: {
      top: { style: 'single' as any, size: 6, color: '000000', space: 1 },
    },
    children: [],
  }));

  // 抄送机关
  if (settings.footer.cc) {
    children.push(new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
      children: [
        new TextRun({ text: `抄送：${settings.footer.cc}`, font: bodyFontObj, size: bodySize }),
      ],
    }));
  }

  // 印发机关和印发日期
  if (settings.footer.publisher || settings.footer.publishDate) {
    const pubText = settings.footer.publisher
      ? `${settings.footer.publisher}${settings.footer.publishDate ? ' ' + settings.footer.publishDate : ''}`
      : settings.footer.publishDate || '';
    children.push(new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
      children: [
        new TextRun({ text: pubText, font: bodyFontObj, size: bodySize }),
      ],
    }));
  }
}

// ============================================================
// 页脚（页码）实现 — 格式：— 1 —
// ============================================================

function buildFooters(settings: AppSettings): Record<string, Footer> | undefined {
  if (!settings.special.addPageNumber) return undefined;

  const { pageNumberStyle, pageNumberFont } = settings.special;
  const fontSize = settings.special.pageNumberSize * 2;
  const pageIndent = mmToTwip(7); // 页码缩进 0.7cm
  const dash = '\u2014'; // 破折号 —

  if (pageNumberStyle === 'odd-right-even-left') {
    return {
      default: new Footer({
        children: [createPageNumberParagraph(AlignmentType.RIGHT, { right: pageIndent }, pageNumberFont, fontSize, dash)],
      }),
      even: new Footer({
        children: [createPageNumberParagraph(AlignmentType.LEFT, { left: pageIndent }, pageNumberFont, fontSize, dash)],
      }),
    };
  }

  if (pageNumberStyle === 'single-right') {
    return {
      default: new Footer({
        children: [createPageNumberParagraph(AlignmentType.RIGHT, { right: pageIndent }, pageNumberFont, fontSize, dash)],
      }),
    };
  }

  if (pageNumberStyle === 'single-left') {
    return {
      default: new Footer({
        children: [createPageNumberParagraph(AlignmentType.LEFT, { left: pageIndent }, pageNumberFont, fontSize, dash)],
      }),
    };
  }

  // center（默认）
  return {
    default: new Footer({
      children: [createPageNumberParagraph(AlignmentType.CENTER, {}, pageNumberFont, fontSize, dash)],
    }),
  };
}

function createPageNumberParagraph(
  alignment: typeof AlignmentType.CENTER | typeof AlignmentType.RIGHT | typeof AlignmentType.LEFT,
  indent: { left?: number; right?: number },
  font: string,
  size: number,
  dash: string
): Paragraph {
  return new Paragraph({
    alignment,
    indent,
    children: [
      new TextRun({ text: `${dash} `, font, size }),
      new TextRun({ children: [PageNumber.CURRENT], font, size }),
      new TextRun({ text: ` ${dash}`, font, size }),
    ],
  });
}

// ============================================================
// 段落创建
// ============================================================

function createParagraph(element: DocElement, settings: AppSettings): Paragraph {
  const { type, content, bold } = element;
  const bodyFont = settings.font.body;
  const bodySize = settings.font.bodySize * 2;
  const lineSpacing = lineSpacingToTwips(settings.paragraph.lineSpacing);
  const bodyFontObj = makeFontObj(bodyFont, settings.font.bodyEnFont);
  const charW = charWidthTwips(settings);
  const titleLineSpacing = lineSpacingToTwips(settings.titleLine.lineSpacing);

  // 首行缩进（字符数方式）
  const charIndent = settings.paragraph.firstLineIndent;
  const charIndentProps = {
    firstLineChars: charIndent * 100, // docx 字符缩进单位（100 = 1字符）
    firstLine: indentToTwips(charIndent, settings.font.bodySize), // twip 回退值
  };

  // 字符间距
  const charSpacing = calcCharSpacing(settings);

  switch (type) {
    case 'title': {
      // 标题含冒号拆分处理
      const colonIdx = content.indexOf('\uFF1A'); // 全角冒号 ：
      if (colonIdx !== -1 && colonIdx < content.length - 1) {
        const titlePart = content.slice(0, colonIdx + 1);
        const bodyPart = content.slice(colonIdx + 1);
        return new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: lineSpacing, line: titleLineSpacing, lineRule: LineRuleType.EXACT },
          children: [
            new TextRun({
              text: titlePart,
              bold: false,
              font: makeFontObj(settings.font.title, settings.font.bodyEnFont),
              size: settings.font.titleSize * 2,
              characterSpacing: charSpacing,
            }),
            new TextRun({
              text: bodyPart,
              font: bodyFontObj,
              size: bodySize,
              characterSpacing: charSpacing,
            }),
          ],
        });
      }

      return new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: lineSpacing, line: titleLineSpacing, lineRule: LineRuleType.EXACT },
        children: [
          new TextRun({
            text: content,
            bold: false,
            font: makeFontObj(settings.font.title, settings.font.bodyEnFont),
            size: settings.font.titleSize * 2,
            characterSpacing: charSpacing,
          }),
        ],
      });
    }

    // 主送机关不应用首行缩进
    case 'addressee':
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
        indent: { firstLine: 0, firstLineChars: 0 }, // 显式设置无缩进
        children: [
          new TextRun({
            text: content,
            font: bodyFontObj,
            size: bodySize,
            characterSpacing: charSpacing,
          }),
        ],
      });

    case 'h1': {
      const h1FontObj = makeFontObj(settings.heading.h1, settings.heading.h1EnFont);
      const h1Size = settings.heading.h1Size * 2;
      // 首句标题格式：序号部分用标题字体，剩余内容用正文字体
      if (!settings.heading.h1FullLine) {
        const { clause, rest } = splitHeadingContent(content);
        if (rest) {
          return new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
            indent: charIndentProps,
            children: [
              new TextRun({
                text: clause,
                bold: settings.special.boldH1,
                font: h1FontObj,
                size: h1Size,
                characterSpacing: charSpacing,
              }),
              new TextRun({
                text: rest,
                font: bodyFontObj,
                size: bodySize,
                characterSpacing: charSpacing,
              }),
            ],
          });
        }
      }
      // 整行标题格式（或无可拆分内容）：整行使用标题字体
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
        indent: charIndentProps,
        children: [
          new TextRun({
            text: content,
            bold: settings.special.boldH1,
            font: h1FontObj,
            size: h1Size,
            characterSpacing: charSpacing,
          }),
        ],
      });
    }

    case 'h2': {
      const h2FontObj = makeFontObj(settings.heading.h2, settings.heading.h2EnFont);
      const h2Size = settings.heading.h2Size * 2;
      // 首句标题格式
      if (!settings.heading.h2FullLine) {
        const { clause, rest } = splitHeadingContent(content);
        if (rest) {
          return new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
            indent: charIndentProps,
            children: [
              new TextRun({
                text: clause,
                bold: settings.special.boldH2 || bold || false,
                font: h2FontObj,
                size: h2Size,
                characterSpacing: charSpacing,
              }),
              new TextRun({
                text: rest,
                font: bodyFontObj,
                size: bodySize,
                characterSpacing: charSpacing,
              }),
            ],
          });
        }
      }
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
        indent: charIndentProps,
        children: [
          new TextRun({
            text: content,
            bold: settings.special.boldH2 || bold || false,
            font: h2FontObj,
            size: h2Size,
            characterSpacing: charSpacing,
          }),
        ],
      });
    }

    case 'h3': {
      const h3FontObj = makeFontObj(settings.heading.h3, settings.heading.h3EnFont);
      const h3Size = settings.heading.h3Size * 2;
      // 首句标题格式
      if (!settings.heading.h3FullLine) {
        const { clause, rest } = splitHeadingContent(content);
        if (rest) {
          return new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
            indent: charIndentProps,
            children: [
              new TextRun({
                text: clause,
                bold: settings.special.boldH3,
                font: h3FontObj,
                size: h3Size,
                characterSpacing: charSpacing,
              }),
              new TextRun({
                text: rest,
                font: bodyFontObj,
                size: bodySize,
                characterSpacing: charSpacing,
              }),
            ],
          });
        }
      }
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
        indent: charIndentProps,
        children: [
          new TextRun({
            text: content,
            bold: settings.special.boldH3,
            font: h3FontObj,
            size: h3Size,
            characterSpacing: charSpacing,
          }),
        ],
      });
    }

    case 'h4':
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
        indent: charIndentProps,
        children: [
          new TextRun({
            text: content,
            font: bodyFontObj,
            size: bodySize,
            characterSpacing: charSpacing,
          }),
        ],
      });

    case 'signature': {
      // 右缩进：有印章 4 字符，无印章 2 字符
      const rightChars = settings.special.addSeal ? 4 : 2;
      return new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
        indent: { right: charW * rightChars },
        children: [
          new TextRun({
            text: content,
            font: bodyFontObj,
            size: bodySize,
            characterSpacing: charSpacing,
          }),
        ],
      });
    }

    case 'date': {
      const rightChars = settings.special.addSeal ? 4 : 2;
      return new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
        indent: { right: charW * rightChars },
        children: [
          new TextRun({
            text: content,
            font: bodyFontObj,
            size: bodySize,
            characterSpacing: charSpacing,
          }),
        ],
      });
    }

    case 'table':
      // table 类型已在 generateDocx 主循环中通过 createTableFromContent 处理
      // 此处保留后备处理
      return new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { before: lineSpacing, after: lineSpacing, line: lineSpacing, lineRule: LineRuleType.EXACT },
        indent: charIndentProps,
        children: [new TextRun({ text: content, font: bodyFontObj, size: bodySize, characterSpacing: charSpacing })],
      });

    case 'empty':
      return new Paragraph({
        spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
        children: [new TextRun({ text: '' })],
      });

    default: // paragraph
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
        indent: charIndentProps,
        children: buildParagraphRuns(content, bodyFontObj, bodySize, settings.special.boldFirstSentence, charSpacing),
      });
  }
}

/** 根据表格内容创建 docx Table — 按 \n 拆分行、\t 或2个以上空格拆分单元格 */
function createTableFromContent(content: string, settings: AppSettings): Table {
  const bodyFontObj = makeFontObj(settings.font.body, settings.font.bodyEnFont);
  const bodySize = settings.font.bodySize * 2;
  const lineSpacing = lineSpacingToTwips(settings.paragraph.lineSpacing);
  const charSpacing = calcCharSpacing(settings);

  const rows = content.split('\n').filter(r => r.trim().length > 0);

  // 先将 \t 还原（smartPunctuationConvert 可能将 \t 替换为空格）
  // 检测单元格分隔符：优先用 \t，否则用2个以上连续空格
  const parsedRows = rows.map(rowText => {
    if (rowText.includes('\t')) {
      return rowText.split('\t').map(c => c.trim());
    }
    // 用2个以上连续空格作为分隔符
    return rowText.split(/\s{2,}/).map(c => c.trim()).filter(c => c.length > 0);
  });

  // 计算最大列数，为每行补齐空单元格（docx 9.x 要求每行列数一致）
  const maxCols = Math.max(1, ...parsedRows.map(r => r.length));

  const tableRows = parsedRows.map(cells => {
    const paddedCells = [...cells];
    while (paddedCells.length < maxCols) {
      paddedCells.push('');
    }
    return new TableRow({
      children: paddedCells.map(cellText => new TableCell({
        width: { size: 100 / maxCols, type: WidthType.PERCENTAGE },
        children: [
          new Paragraph({
            spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
            children: [
              new TextRun({
                text: cellText,
                font: bodyFontObj,
                size: bodySize,
                characterSpacing: charSpacing,
              }),
            ],
          }),
        ],
      })),
    });
  });

  return new Table({
    rows: tableRows,
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: Array(maxCols).fill(100 / maxCols),
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
      left: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
      right: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
      insideVertical: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
    },
  });
}

/** 附件标记前缀常量 */
const ATTACH_LABEL_PREFIX = '[ATTACH_LABEL]';
const ATTACH_TITLE_PREFIX = '[ATTACH_TITLE]';
const ATTACH_H1_PREFIX = '[ATTACH_H1]';
const ATTACH_H2_PREFIX = '[ATTACH_H2]';
const ATTACH_H3_PREFIX = '[ATTACH_H3]';
const ATTACH_H4_PREFIX = '[ATTACH_H4]';
const ATTACH_EMPTY_PREFIX = '[ATTACH_EMPTY]';
const SUB_ATTACH_NOTE_PREFIX = '[SUB_ATTACH_NOTE]';
const SUB_ATTACH_LABEL_PREFIX = '[SUB_ATTACH_LABEL]';
const SUB_ATTACH_TITLE_PREFIX = '[SUB_ATTACH_TITLE]';

/** 从附件行中提取标记类型和实际文本 */
function parseAttachLine(line: string): { marker: string; text: string } {
  const prefixes = [
    ATTACH_LABEL_PREFIX, ATTACH_TITLE_PREFIX,
    SUB_ATTACH_NOTE_PREFIX, SUB_ATTACH_LABEL_PREFIX, SUB_ATTACH_TITLE_PREFIX,
    ATTACH_H1_PREFIX, ATTACH_H2_PREFIX, ATTACH_H3_PREFIX, ATTACH_H4_PREFIX,
    ATTACH_EMPTY_PREFIX, '[TABLE]',
  ];
  for (const prefix of prefixes) {
    if (line.startsWith(prefix)) {
      return { marker: prefix, text: line.slice(prefix.length) };
    }
  }
  return { marker: '', text: line };
}

/**
 * 拆分标题内容为"序号部分"和"剩余内容"
 * 用于首句标题格式（firstClause mode）
 * 匹配规则：
 *   - "第一章 " / "第二章 " 等
 *   - "一、" / "二、" 等
 *   - "（一）" / "（二）" 等
 *   - "1." / "2." 等
 */
function splitHeadingContent(content: string): { clause: string; rest: string } {
  const match = content.match(/^(第[一二三四五六七八九十百千]+[编章条款节]\s*|(?:[一二三四五六七八九十]+)\s*、\s*|[（(][一二三四五六七八九十]+[）)]\s*|\d+\s*[\.、]\s*)(.*)/);
  if (match && match[2]) {
    return { clause: match[1], rest: match[2] };
  }
  return { clause: content, rest: '' };
}

/** 判断是否为日期（复用 parser 逻辑） */
function isDateStr(line: string): boolean {
  return /^\d{4}年\d{1,2}月\d{1,2}日$/.test(line)
    || /^\d{4}年\d{1,2}月$/.test(line)
    || /^二.\d{1,2}月\d{1,2}日$/.test(line);
}

/**
 * 构建附件段落 — 每个独立附件前插入分页符
 * 附件内部结构化处理：
 *   附件正文 → 空两行 → 附件/附表说明 → 空3行 → 署名 → 日期 → 独立附件/附表
 */
function buildAttachmentParagraphs(att: string, settings: AppSettings): (Paragraph | Table)[] {
  const lines = att.split('\n');
  const result: (Paragraph | Table)[] = [];

  // 状态追踪
  let hasBodyContent = false;   // 是否已输出过正文内容（标题、段落、标题等）
  let hasNoteStarted = false;   // 是否已进入附件/附表说明列表
  let noteJustEnded = false;    // 附件说明列表是否刚结束

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];

    const tableRefMatch = line.match(/^\[TABLE_REF_(\d+)\]$/);
    if (tableRefMatch) {
      result.push(createPlaceholderParagraph(`__TBL_${tableRefMatch[1]}__`, settings));
      hasBodyContent = true;
      continue;
    }

    const imageRefMatch = line.match(/^\[IMAGE_REF_(\d+)\]$/);
    if (imageRefMatch) {
      result.push(createPlaceholderParagraph(`__IMG_${imageRefMatch[1]}__`, settings));
      hasBodyContent = true;
      continue;
    }

    const { marker, text } = parseAttachLine(line);

    // 空行标记
    if (marker === ATTACH_EMPTY_PREFIX) {
      result.push(createParagraph({ type: 'empty', content: '' }, settings));
      continue;
    }

    // 附件标签（分页 + 标签段落）
    if (marker === ATTACH_LABEL_PREFIX) {
      result.push(new Paragraph({ pageBreakBefore: true, children: [] }));
      result.push(createAttachLabelParagraph(text, settings));
      continue;
    }

    // 附件标题
    if (marker === ATTACH_TITLE_PREFIX) {
      result.push(createParagraph({ type: 'title', content: text }, settings));
      hasBodyContent = true;
      continue;
    }

    // 二级附件/附表说明：参照正文后附件说明格式
    if (marker === SUB_ATTACH_NOTE_PREFIX) {
      if (hasBodyContent && !hasNoteStarted) {
        result.push(createParagraph({ type: 'empty', content: '' }, settings));
        result.push(createParagraph({ type: 'empty', content: '' }, settings));
      }
      hasNoteStarted = true;
      noteJustEnded = false;
      const para = createAttachmentNoteParagraph(text, settings);
      result.push(para || createParagraph({ type: 'paragraph', content: text }, settings));
      continue;
    }

    // 二级附件/附表标签：参照独立附件内容格式
    if (marker === SUB_ATTACH_LABEL_PREFIX) {
      result.push(new Paragraph({ pageBreakBefore: true, children: [] }));
      result.push(createAttachLabelParagraph(text, settings));
      hasNoteStarted = false;
      noteJustEnded = false;
      continue;
    }

    // 二级附件/附表标题：参照附件标题格式
    if (marker === SUB_ATTACH_TITLE_PREFIX) {
      result.push(createParagraph({ type: 'title', content: text }, settings));
      hasBodyContent = true;
      continue;
    }

    // 表格（独立附表/表格）
    if (marker === '[TABLE]') {
      // 如果前面有附件说明，表格前分页
      if (noteJustEnded || hasNoteStarted) {
        result.push(new Paragraph({ pageBreakBefore: true, children: [] }));
        hasNoteStarted = false;
        noteJustEnded = false;
      }
      result.push(createTableFromContent(text, settings));
      hasBodyContent = true;
      continue;
    }

    // 标题段落
    if (marker === ATTACH_H1_PREFIX) {
      result.push(createParagraph({ type: 'h1', content: text }, settings));
      hasBodyContent = true;
      continue;
    }
    if (marker === ATTACH_H2_PREFIX) {
      result.push(createParagraph({ type: 'h2', content: text }, settings));
      hasBodyContent = true;
      continue;
    }
    if (marker === ATTACH_H3_PREFIX) {
      result.push(createParagraph({ type: 'h3', content: text }, settings));
      hasBodyContent = true;
      continue;
    }
    if (marker === ATTACH_H4_PREFIX) {
      result.push(createParagraph({ type: 'h4', content: text }, settings));
      hasBodyContent = true;
      continue;
    }

    // === 检测日期（附件内部落款）===
    if (isDateStr(text)) {
      // 日期前空3行
      result.push(createParagraph({ type: 'empty', content: '' }, settings));
      result.push(createParagraph({ type: 'empty', content: '' }, settings));
      result.push(createParagraph({ type: 'empty', content: '' }, settings));

      // 回溯前一行作为署名（如果前一行是普通段落且长度合适）
      if (result.length > 0) {
        const prevLine = lines[idx - 1];
        if (prevLine) {
          const prevParsed = parseAttachLine(prevLine);
          // 前一行不是标记行、不是空行、长度4-30字符
          if (!prevParsed.marker && prevLine.length >= 4 && prevLine.length <= 30 && !isDateStr(prevLine)) {
            // 移除最后一个普通段落（它将被作为署名重新插入）
            // 检查 result 最后一个元素是否是 Paragraph
            const lastEl = result[result.length - 1];
            if (lastEl instanceof Paragraph) {
              result.pop();
              result.push(createParagraph({ type: 'signature', content: prevLine }, settings));
            }
          }
        }
      }

      result.push(createParagraph({ type: 'date', content: text }, settings));
      hasNoteStarted = false;
      noteJustEnded = false;
      continue;
    }

    // === 检测附件/附表说明（第一行）===
    const noteMatch = text.match(/^((?:附件|附表)[：:]\s*)(\d+\s*[\.、]\s*)(.*)/);
    if (noteMatch) {
      // 前面有正文内容时，附表说明前空两行
      if (hasBodyContent && !hasNoteStarted) {
        result.push(createParagraph({ type: 'empty', content: '' }, settings));
        result.push(createParagraph({ type: 'empty', content: '' }, settings));
      }
      hasNoteStarted = true;
      noteJustEnded = false;
      const para = createAttachmentNoteParagraph(text, settings);
      result.push(para || createParagraph({ type: 'paragraph', content: text }, settings));
      continue;
    }

    // === 检测附件/附表说明后续行（2.xxx、3.xxx）===
    const listMatch = text.match(/^(\d+\s*[\.、])\s*(.*)/);
    if (listMatch && hasNoteStarted) {
      const para = createAttachmentNoteParagraph(text, settings);
      result.push(para || createParagraph({ type: 'paragraph', content: text }, settings));
      continue;
    }

    // 附件说明列表结束标记
    if (hasNoteStarted && !text.match(/^\d+\s*[\.、]/)) {
      noteJustEnded = true;
      hasNoteStarted = false;
    }

    // 普通正文段落
    result.push(createParagraph({ type: 'paragraph', content: text }, settings));
    hasBodyContent = true;
  }

  return result;
}

/** 创建附件标签段落 — 使用附件标签专用字体，无缩进 */
function createAttachLabelParagraph(text: string, settings: AppSettings): Paragraph {
  const lineSpacing = lineSpacingToTwips(settings.paragraph.lineSpacing);
  const charSpacing = calcCharSpacing(settings);
  const labelFont = makeFontObj(
    settings.special.attachmentLabelFont,
    settings.special.attachmentLabelEnFont,
  );
  const labelSize = settings.special.attachmentLabelSize * 2;

  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
    // 不设置 indent，附件标签无缩进
    children: [
      new TextRun({
        text,
        font: labelFont,
        size: labelSize,
        characterSpacing: charSpacing,
      }),
    ],
  });
}

/** 创建附件/附表说明段落 — 数字对齐
 *  匹配 "附件：1.xxx" / "附表：1.xxx" 及后续行 "2.xxx"
 *  返回 Paragraph 或 null（不匹配时由调用方回退到普通段落）
 */
function createAttachmentNoteParagraph(line: string, settings: AppSettings): Paragraph | null {
  const noteFontObj = makeFontObj(settings.font.body, settings.font.bodyEnFont);
  const noteSize = settings.font.bodySize * 2;
  const lineSpacing = lineSpacingToTwips(settings.paragraph.lineSpacing);
  const charSpacing = calcCharSpacing(settings);
  const charW = charWidthTwips(settings);

  // 检测是否是 "附件：1.xxx" 或 "附表：1.xxx" 格式（第一行）
  const attachPrefixMatch = line.match(/^((?:附件|附表)[：:]\s*)(\d+\s*[\.、]\s*)(.*)/);
  if (attachPrefixMatch) {
    const prefix = attachPrefixMatch[1];  // "附件：" 或 "附表："
    const numPart = attachPrefixMatch[2];  // "1."
    const textPart = attachPrefixMatch[3]; // "xxx"

    return new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
      indent: { firstLineChars: 200, firstLine: indentToTwips(2, settings.font.bodySize) },
      children: [
        new TextRun({ text: prefix, font: noteFontObj, size: noteSize, characterSpacing: charSpacing }),
        new TextRun({ text: numPart, font: noteFontObj, size: noteSize, characterSpacing: charSpacing }),
        new TextRun({ text: textPart, font: noteFontObj, size: noteSize, characterSpacing: charSpacing }),
      ],
    });
  }

  // 检测是否是 "附件：xxx" 或 "附表：xxx" 格式（无编号说明行）
  const plainAttachPrefixMatch = line.match(/^((?:附件|附表)[：:]\s*)(.+)/);
  if (plainAttachPrefixMatch) {
    const prefix = plainAttachPrefixMatch[1];
    const textPart = plainAttachPrefixMatch[2];

    return new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
      indent: { firstLineChars: 200, firstLine: indentToTwips(2, settings.font.bodySize) },
      children: [
        new TextRun({ text: prefix, font: noteFontObj, size: noteSize, characterSpacing: charSpacing }),
        new TextRun({ text: textPart, font: noteFontObj, size: noteSize, characterSpacing: charSpacing }),
      ],
    });
  }

  // 检测是否是列表格式（如"2.xxx"、"3.xxx"）— 后续行
  const listMatch = line.match(/^(\d+\s*[\.、])\s*(.*)/);
  if (listMatch) {
    const numPart = listMatch[1];  // "2."
    const textPart = listMatch[2]; // "xxx"

    // 左缩进 = 前缀宽度（如"附件："3字符）+ 首行缩进，使"2."与"1."对齐
    const leftIndent = charW * (3 + settings.paragraph.firstLineIndent);

    return new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
      indent: { left: leftIndent },
      children: [
        new TextRun({ text: numPart, font: noteFontObj, size: noteSize, characterSpacing: charSpacing }),
        new TextRun({ text: textPart, font: noteFontObj, size: noteSize, characterSpacing: charSpacing }),
      ],
    });
  }

  // 不匹配附件/附表说明格式
  return null;
}

/** 构建字体对象
 *  ascii: 英文字体（用于 ASCII 范围字符：英文、数字）
 *  hAnsi: 中文字体（用于 Unicode 标点，如 U+201C/U+201D 中文引号，
 *          确保中文引号显示为弯引号而非英文直引号）
 *  eastAsia: 中文字体
 */
function makeFontObj(zh: string, en?: string) {
  return { ascii: en || zh, hAnsi: zh, eastAsia: zh };
}

/** 计算字符间距（twips）— 参照 gwpb100.cn */
function calcCharSpacing(settings: AppSettings): number {
  const bodySizePt = settings.font.bodySize;
  const contentWidthTwips = mmToTwip(210) - mmToTwip(settings.page.leftMargin) - mmToTwip(settings.page.rightMargin);
  const baseChars = 28;
  const charsPerLine = Math.max(1, baseChars - 1);
  return Math.floor((contentWidthTwips - bodySizePt * 20 * baseChars) / charsPerLine);
}

/** 构建正文段落 Runs（支持首句加粗） */
function buildParagraphRuns(
  content: string,
  font: { ascii: string; hAnsi: string; eastAsia: string },
  size: number,
  boldFirstSentence: boolean,
  charSpacing?: number
): TextRun[] {
  if (!boldFirstSentence) {
    return [new TextRun({ text: content, font, size, characterSpacing: charSpacing })];
  }

  const sentenceEnd = content.search(/[。！？；.!?;]/);
  if (sentenceEnd === -1) {
    return [new TextRun({ text: content, font, size, characterSpacing: charSpacing })];
  }

  const firstSentence = content.slice(0, sentenceEnd + 1);
  const rest = content.slice(sentenceEnd + 1);

  const runs: TextRun[] = [
    new TextRun({ text: firstSentence, font, size, bold: true, characterSpacing: charSpacing }),
  ];
  if (rest) {
    runs.push(new TextRun({ text: rest, font, size, characterSpacing: charSpacing }));
  }
  return runs;
}

/** 下载文件 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
