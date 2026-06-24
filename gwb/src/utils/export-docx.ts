// ============================================================
// Word 文档导出
// 参照 gwpb100.cn 实现方式，所有参数来自设置面板
// 关键原则：Word 导出时不进行分页计算，直接输出所有段落，
// 让 Word 自行处理分页，避免跳页问题
// ============================================================

import {
  Document, Paragraph, TextRun, AlignmentType,
  Packer, convertInchesToTwip, Footer, PageNumber, LineRuleType
} from 'docx';
import type { ParsedDocument, AppSettings, DocElement } from '../types';

/** 将毫米转换为 twips */
function mmToTwip(mm: number): number {
  return convertInchesToTwip(mm / 25.4);
}

/** 将厘米转换为 twips（参考网站使用 cm） */
function cmToTwip(cm: number): number {
  return convertInchesToTwip(cm / 2.54);
}

/** 计算行间距（twips，固定 pt 值） */
function lineSpacingToTwips(ptValue: number): number {
  return Math.round(ptValue * 20);
}

/** 计算字符宽度（twips）= 字号(半磅) + 额外间距 */
function charWidth(settings: AppSettings): number {
  const pageWidthTwips = 11906; // A4 宽度 twips
  const leftMarginTwips = mmToTwip(settings.page.leftMargin);
  const rightMarginTwips = mmToTwip(settings.page.rightMargin);
  const contentWidthTwips = pageWidthTwips - leftMarginTwips - rightMarginTwips;
  const bodyFontSizeHalfPoints = settings.font.bodySize * 2; // 半磅
  const charsPerLine = 28; // 公文标准：每行 28 字
  const extraSpacing = Math.floor((contentWidthTwips - bodyFontSizeHalfPoints * charsPerLine) / Math.max(1, charsPerLine - 1));
  return bodyFontSizeHalfPoints + extraSpacing;
}

/** 计算首行缩进（twips） */
function firstLineIndentTwips(settings: AppSettings): number {
  return Math.round(charWidth(settings) * settings.paragraph.firstLineIndent);
}

/** 字体构造函数（参照参考网站 Fs 函数） */
function makeFont(zhFont: string, enFont: string = 'Times New Roman') {
  return {
    ascii: enFont,
    hAnsi: enFont,
    eastAsia: zhFont,
    cs: enFont,
  };
}

/** 生成 Word 文档 */
export async function generateDocx(doc: ParsedDocument, settings: AppSettings): Promise<Blob> {
  const children: Paragraph[] = [];

  // 正文行距和首行缩进（统一计算）
  const bodyLineSpacing = lineSpacingToTwips(settings.paragraph.lineSpacing);
  const indentTwips = firstLineIndentTwips(settings);
  const charWidthTwips = charWidth(settings);
  const bodySize = settings.font.bodySize * 2; // 半磅
  const bodyFontObj = makeFont(settings.font.body, settings.font.bodyEnFont);

  // 基础段落间距配置
  const bodySpacing = {
    line: bodyLineSpacing,
    lineRule: LineRuleType.EXACT,
    before: 0,
    after: 0,
  };

  // 标题行距
  const titleLineSpacing = lineSpacingToTwips(settings.titleLine.lineSpacing);

  // 通用段落配置
  const cfg: ParagraphConfig = {
    bodyLineSpacing,
    indentTwips,
    charWidthTwips,
    bodySize,
    bodyFontObj,
    bodySpacing,
    titleLineSpacing,
  };

  // ========== 标题 ==========
  if (doc.title) {
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {
        line: titleLineSpacing,
        lineRule: LineRuleType.EXACT,
        before: 0,
        after: bodyLineSpacing, // 标题后空一行（参考网站）
      },
      children: [
        new TextRun({
          text: doc.title,
          bold: false,
          font: makeFont(settings.font.title, settings.font.bodyEnFont),
          size: settings.font.titleSize * 2,
        }),
      ],
    }));
  }

  // ========== 主送机关 ==========
  if (doc.addressee) {
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: bodySpacing,
      indent: { left: 0 },
      children: [
        new TextRun({
          text: doc.addressee,
          font: bodyFontObj,
          size: bodySize,
        }),
      ],
    }));
  }

  // ========== 正文元素 ==========
  for (let i = 0; i < doc.elements.length; i++) {
    const el = doc.elements[i];

    // 一级标题前空一行（参考网站逻辑）
    if (el.type === 'h1' && i > 0) {
      children.push(new Paragraph({
        spacing: bodySpacing,
        children: [new TextRun({ text: '', font: bodyFontObj, size: bodySize })],
      }));
    }

    children.push(createParagraph(el, settings, cfg));
  }

  // ========== 署名前空两行 ==========
  if (doc.signature) {
    children.push(new Paragraph({
      spacing: bodySpacing,
      children: [new TextRun({ text: '', font: bodyFontObj, size: bodySize })],
    }));
    children.push(new Paragraph({
      spacing: bodySpacing,
      children: [new TextRun({ text: '', font: bodyFontObj, size: bodySize })],
    }));

    // 右缩进 2 字符（有印章 4 字符）
    const rightIndent = (settings.special.addSeal ? 4 : 2) * charWidthTwips;
    children.push(new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: bodySpacing,
      indent: { right: rightIndent },
      children: [
        new TextRun({
          text: doc.signature,
          font: bodyFontObj,
          size: bodySize,
        }),
      ],
    }));
  }

  // ========== 日期 ==========
  if (doc.date) {
    const rightIndent = (settings.special.addSeal ? 4 : 2) * charWidthTwips;
    children.push(new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: bodySpacing,
      indent: { right: rightIndent },
      children: [
        new TextRun({
          text: doc.date,
          font: bodyFontObj,
          size: bodySize,
        }),
      ],
    }));
  }

  // ========== 附件 ==========
  if (doc.attachments.length > 0) {
    // 附件前空一行
    children.push(new Paragraph({
      spacing: bodySpacing,
      children: [new TextRun({ text: '', font: bodyFontObj, size: bodySize })],
    }));

    for (const att of doc.attachments) {
      children.push(new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: bodySpacing,
        indent: { left: 2 * charWidthTwips }, // 左缩进 2 字符
        children: [
          new TextRun({
            text: att,
            font: bodyFontObj,
            size: bodySize,
          }),
        ],
      }));
    }
  }

  // 构建页脚
  const footer = buildFooter(settings);

  const document = new Document({
    sections: [{
      properties: {
        page: {
          size: { width: 11906, height: 16838 }, // A4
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

/** 段落创建辅助参数 */
interface ParagraphConfig {
  bodyLineSpacing: number;
  indentTwips: number;
  charWidthTwips: number;
  bodySize: number;
  bodyFontObj: { ascii: string; hAnsi: string; eastAsia: string; cs: string };
  bodySpacing: { line: number; lineRule: typeof LineRuleType.EXACT; before: number; after: number };
  titleLineSpacing: number;
}

/** 创建段落 */
function createParagraph(
  element: DocElement,
  settings: AppSettings,
  cfg: ParagraphConfig
): Paragraph {
  const { type, content } = element;
  const { bodyLineSpacing, indentTwips, charWidthTwips, bodySize, bodyFontObj, bodySpacing, titleLineSpacing } = cfg;

  switch (type) {
    case 'title':
      return new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: {
          line: titleLineSpacing,
          lineRule: LineRuleType.EXACT,
          before: 0,
          after: bodyLineSpacing,
        },
        children: [
          new TextRun({
            text: content,
            bold: false,
            font: makeFont(settings.font.title, settings.font.bodyEnFont),
            size: settings.font.titleSize * 2,
          }),
        ],
      });

    case 'addressee':
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: bodySpacing,
        indent: { left: 0 },
        children: [
          new TextRun({
            text: content,
            font: bodyFontObj,
            size: bodySize,
          }),
        ],
      });

    case 'h1':
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: bodySpacing,
        indent: { firstLine: indentTwips },
        children: [
          new TextRun({
            text: content,
            bold: settings.special.boldH1,
            font: makeFont(settings.heading.h1, settings.heading.h1EnFont),
            size: settings.heading.h1Size * 2,
          }),
        ],
      });

    case 'h2':
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: bodySpacing,
        indent: { firstLine: indentTwips },
        children: [
          new TextRun({
            text: content,
            bold: settings.special.boldH2,
            font: makeFont(settings.heading.h2, settings.heading.h2EnFont),
            size: settings.heading.h2Size * 2,
          }),
        ],
      });

    case 'h3':
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: bodySpacing,
        indent: { firstLine: indentTwips },
        children: [
          new TextRun({
            text: content,
            bold: settings.special.boldH3,
            font: makeFont(settings.heading.h3, settings.heading.h3EnFont),
            size: settings.heading.h3Size * 2,
          }),
        ],
      });

    case 'h4':
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: bodySpacing,
        indent: { firstLine: indentTwips },
        children: [
          new TextRun({
            text: content,
            font: bodyFontObj,
            size: bodySize,
          }),
        ],
      });

    case 'signature': {
      const rightIndent = (settings.special.addSeal ? 4 : 2) * charWidthTwips;
      return new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: bodySpacing,
        indent: { right: rightIndent },
        children: [
          new TextRun({
            text: content,
            font: bodyFontObj,
            size: bodySize,
          }),
        ],
      });
    }

    case 'date': {
      const rightIndent = (settings.special.addSeal ? 4 : 2) * charWidthTwips;
      return new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: bodySpacing,
        indent: { right: rightIndent },
        children: [
          new TextRun({
            text: content,
            font: bodyFontObj,
            size: bodySize,
          }),
        ],
      });
    }

    case 'attachment':
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { ...bodySpacing, before: bodyLineSpacing },
        indent: { left: 2 * charWidthTwips },
        children: [
          new TextRun({
            text: content,
            font: bodyFontObj,
            size: bodySize,
          }),
        ],
      });

    case 'empty':
      return new Paragraph({
        spacing: bodySpacing,
        children: [new TextRun({ text: '', font: bodyFontObj, size: bodySize })],
      });

    default: // paragraph
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: bodySpacing,
        indent: { firstLine: indentTwips },
        children: buildParagraphRuns(content, bodyFontObj, bodySize, settings.special.boldFirstSentence),
      });
  }
}

/** 构建正文段落 Runs（支持首句加粗） */
function buildParagraphRuns(
  content: string,
  font: { ascii: string; hAnsi: string; eastAsia: string; cs: string },
  size: number,
  boldFirstSentence: boolean
): TextRun[] {
  if (!boldFirstSentence) {
    return [new TextRun({ text: content, font, size })];
  }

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

/** 构建页脚（页码）— 参照参考网站：— 1 — 格式 */
function buildFooter(settings: AppSettings): Footer | undefined {
  if (!settings.special.addPageNumber) return undefined;

  const { pageNumberStyle, pageNumberFont, pageNumberSize } = settings.special;
  const fontSize = pageNumberSize * 2; // 半磅
  const fontObj = makeFont(pageNumberFont, 'Times New Roman');
  const dash = '\u2014'; // 破折号 —

  // 页码前间距 0.7cm
  const beforeSpacing = cmToTwip(0.7);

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
        spacing: { before: beforeSpacing },
        children: [
          new TextRun({
            text: dash + ' ',
            font: fontObj,
            size: fontSize,
          }),
          new TextRun({
            children: [PageNumber.CURRENT],
            font: fontObj,
            size: fontSize,
          }),
          new TextRun({
            text: ' ' + dash,
            font: fontObj,
            size: fontSize,
          }),
        ],
      }),
    ],
  });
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
