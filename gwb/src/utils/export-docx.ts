// ============================================================
// Word 文档导出
// 使用 docx 库生成符合公文标准的 .docx 文件
// ============================================================

import {
  Document, Paragraph, TextRun, AlignmentType,
  Packer, convertInchesToTwip, Footer, PageNumber
} from 'docx';
import type { ParsedDocument, AppSettings, DocElement } from '../types';
import { paginate } from './paginate';

/** 将毫米转换为 twips */
function mmToTwip(mm: number): number {
  return convertInchesToTwip(mm / 25.4);
}

/** 计算行间距（twips，固定 pt 值 → twips） */
function lineSpacingToTwips(ptValue: number): number {
  // 1pt = 20 twips
  return Math.round(ptValue * 20);
}

/** 计算首行缩进（twips，1字符 ≈ 210 twips @ 三号字） */
function indentToTwips(chars: number, fontSizePt: number): number {
  return Math.round(chars * fontSizePt * 20);
}

/** 生成 Word 文档 */
export async function generateDocx(doc: ParsedDocument, settings: AppSettings): Promise<Blob> {
  const pages = paginate(doc, settings);

  const children: Paragraph[] = [];

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];

    for (const element of page.elements) {
      const paragraph = createParagraph(element, settings);
      children.push(paragraph);
    }

    if (i < pages.length - 1) {
      children.push(new Paragraph({ pageBreakBefore: true }));
    }
  }

  // 构建页脚
  const footer = buildFooter(settings);

  const document = new Document({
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
      footers: footer ? { default: footer } : undefined,
    }],
  });

  return await Packer.toBlob(document);
}

/** 构建页脚（页码） */
function buildFooter(settings: AppSettings): Footer | undefined {
  if (!settings.special.addPageNumber) return undefined;

  const { pageNumberStyle, pageNumberFont } = settings.special;
  const fontSize = settings.special.pageNumberSize * 2;

  const alignment: typeof AlignmentType.CENTER | typeof AlignmentType.RIGHT | typeof AlignmentType.LEFT =
    pageNumberStyle === 'single-right' || pageNumberStyle === 'odd-right-even-left'
      ? AlignmentType.RIGHT
      : pageNumberStyle === 'single-left'
        ? AlignmentType.LEFT
        : AlignmentType.CENTER;

  return new Footer({
    children: [
      new Paragraph({
        alignment,
        children: [
          new TextRun({
            children: [PageNumber.CURRENT],
            font: pageNumberFont,
            size: fontSize,
          }),
        ],
      }),
    ],
  });
}

/** 创建段落 */
function createParagraph(element: DocElement, settings: AppSettings): Paragraph {
  const { type, content, bold } = element;
  const bodyFont = settings.font.body;
  const bodySize = settings.font.bodySize * 2; // half-points
  const lineSpacing = lineSpacingToTwips(settings.paragraph.lineSpacing);
  const firstLineIndent = indentToTwips(settings.paragraph.firstLineIndent, settings.font.bodySize);

  switch (type) {
    case 'title':
      return new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: content,
            bold: true,
            font: settings.font.title,
            size: settings.font.titleSize * 2,
          }),
        ],
      });

    case 'addressee':
      return new Paragraph({
        spacing: { before: 100, after: 100, line: lineSpacing },
        children: [
          new TextRun({
            text: content,
            font: bodyFont,
            size: bodySize,
          }),
        ],
      });

    case 'h1':
      return new Paragraph({
        spacing: { before: 100, after: 100, line: lineSpacing },
        children: [
          new TextRun({
            text: content,
            bold: settings.special.boldH1,
            font: settings.heading.h1,
            size: settings.heading.h1Size * 2,
          }),
        ],
      });

    case 'h2':
      return new Paragraph({
        spacing: { before: 100, after: 100, line: lineSpacing },
        children: [
          new TextRun({
            text: content,
            bold: settings.special.boldH2 || bold || false,
            font: settings.heading.h2,
            size: settings.heading.h2Size * 2,
          }),
        ],
      });

    case 'h3':
      return new Paragraph({
        spacing: { before: 100, after: 100, line: lineSpacing },
        children: [
          new TextRun({
            text: content,
            bold: settings.special.boldH3,
            font: settings.heading.h3,
            size: settings.heading.h3Size * 2,
          }),
        ],
      });

    case 'h4':
      return new Paragraph({
        spacing: { before: 100, after: 100, line: lineSpacing },
        children: [
          new TextRun({
            text: content,
            font: bodyFont,
            size: bodySize,
          }),
        ],
      });

    case 'signature':
      return new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 200, line: lineSpacing },
        children: [
          new TextRun({
            text: content,
            font: bodyFont,
            size: bodySize,
          }),
        ],
      });

    case 'date':
      return new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { after: 100, line: lineSpacing },
        children: [
          new TextRun({
            text: content,
            font: bodyFont,
            size: bodySize,
          }),
        ],
      });

    case 'attachment':
      return new Paragraph({
        spacing: { before: 100, after: 100, line: lineSpacing },
        children: [
          new TextRun({
            text: content,
            font: bodyFont,
            size: bodySize,
          }),
        ],
      });

    case 'empty':
      return new Paragraph({
        spacing: { before: 0, after: 0, line: lineSpacing },
        children: [new TextRun({ text: '' })],
      });

    default: // paragraph
      return new Paragraph({
        spacing: { line: lineSpacing },
        indent: { firstLine: firstLineIndent },
        children: buildParagraphRuns(content, bodyFont, bodySize, settings.special.boldFirstSentence),
      });
  }
}

/** 构建正文段落 Runs（支持首句加粗） */
function buildParagraphRuns(content: string, font: string, size: number, boldFirstSentence: boolean): TextRun[] {
  if (!boldFirstSentence) {
    return [new TextRun({ text: content, font, size })];
  }

  // 找到第一个句子的结束位置
  const sentenceEnd = content.search(/[。！？；.!?;]/);
  if (sentenceEnd === -1) {
    return [new TextRun({ text: content, font, size })];
  }

  const firstSentence = content.slice(0, sentenceEnd + 1);
  const rest = content.slice(sentenceEnd + 1);

  const runs: TextRun[] = [
    new TextRun({ text: firstSentence, font, size, bold: true }),
  ];
  if (rest) {
    runs.push(new TextRun({ text: rest, font, size }));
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
