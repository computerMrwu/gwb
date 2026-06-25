// ============================================================
// A4 单页渲染组件
// ============================================================

import React from 'react';
import type { A4Page, AppSettings, DocElementType } from '../types';

/** 附件标记前缀常量 */
const ATTACH_MARKERS = [
  '[ATTACH_LABEL]',
  '[ATTACH_TITLE]',
  '[ATTACH_H1]', '[ATTACH_H2]', '[ATTACH_H3]', '[ATTACH_H4]',
  '[ATTACH_EMPTY]',
] as const;

/** 从附件内容行中提取标记和实际文本 */
function parseAttachMarker(line: string): { marker: string; text: string } {
  for (const prefix of ATTACH_MARKERS) {
    if (line.startsWith(prefix)) {
      return { marker: prefix, text: line.slice(prefix.length) };
    }
  }
  return { marker: '', text: line };
}

/** 将附件标记映射为元素类型，用于样式计算 */
function attachMarkerToType(marker: string): DocElementType {
  switch (marker) {
    case '[ATTACH_LABEL]': return 'attach-label' as DocElementType;
    case '[ATTACH_TITLE]': return 'title';
    case '[ATTACH_H1]': return 'h1';
    case '[ATTACH_H2]': return 'h2';
    case '[ATTACH_H3]': return 'h3';
    case '[ATTACH_H4]': return 'h4';
    case '[ATTACH_EMPTY]': return 'empty';
    default: return 'paragraph';
  }
}

interface A4PageProps {
  page: A4Page;
  settings: AppSettings;
  scale?: number;
}

const A4PageComponent: React.FC<A4PageProps> = ({ page, settings, scale = 1 }) => {
  const pageStyle: React.CSSProperties = {
    width: `${210 * scale}mm`,
    minHeight: `${297 * scale}mm`,
    padding: `${(settings.page.topMargin / 10) * scale}cm ${(settings.page.rightMargin / 10) * scale}cm ${(settings.page.bottomMargin / 10) * scale}cm ${(settings.page.leftMargin / 10) * scale}cm`,
    transform: `scale(${scale})`,
    transformOrigin: 'top center',
  };

  return (
    <div className="a4-page-wrapper" style={{ width: `${210 * scale}mm` }}>
      <div className="a4-page" style={pageStyle}>
        {page.elements.map((element, index) => {
          // 附件元素：解析附件标记，提取实际文本和样式类型
          let displayContent = element.content;
          let styleType: DocElementType = element.type;
          if (element.type === 'attachment') {
            const { marker, text } = parseAttachMarker(element.content);
            displayContent = text;
            styleType = attachMarkerToType(marker);
          }
          return (
            <div
              key={index}
              className={`a4-element a4-element--${styleType}`}
              style={getElementStyle({ type: styleType, bold: element.bold }, settings)}
            >
              {displayContent}
            </div>
          );
        })}
      </div>

      <style>{`
        .a4-page-wrapper {
          margin: 0 auto;
        }
        .a4-page {
          background: #fff;
          box-shadow: 0 2px 12px rgba(44, 24, 16, 0.08);
          border-radius: 2px;
          position: relative;
          color: #1A1210;
          box-sizing: border-box;
        }
        .a4-element {
          word-break: break-all;
          white-space: pre-wrap;
          margin-top: 0;
          margin-left: 0;
          margin-right: 0;
        }
        .a4-element--title {
          text-align: center;
        }
        .a4-element--addressee {
          text-align: justify;
        }
        .a4-element--paragraph {
          text-align: justify;
        }
        .a4-element--signature {
          text-align: right;
        }
        .a4-element--date {
          text-align: right;
        }
        .a4-element--empty {
          height: 1em;
        }
      `}</style>
    </div>
  );
};

function getElementStyle(element: { type: string; bold?: boolean }, settings: AppSettings): React.CSSProperties {
  const bodySize = settings.font.bodySize;
  const lineSpacingPt = settings.paragraph.lineSpacing;
  const titleLineSpacingPt = settings.titleLine.lineSpacing;
  const bodyFontStack = `'${settings.font.body}', '${settings.font.bodyEnFont}'`;

  // 基础样式（所有元素共享）
  const baseStyle: React.CSSProperties = {
    fontFamily: bodyFontStack,
    fontSize: `${bodySize}pt`,
    lineHeight: `${lineSpacingPt}pt`,
  };

  switch (element.type) {
    case 'title':
      return {
        ...baseStyle,
        fontFamily: `'${settings.font.title}', '${settings.font.bodyEnFont}'`,
        fontSize: `${settings.font.titleSize}pt`,
        lineHeight: `${titleLineSpacingPt}pt`,
        fontWeight: 'normal',
        textAlign: 'center',
        marginBottom: `${lineSpacingPt}pt`,
      };

    case 'addressee':
      return {
        ...baseStyle,
        textAlign: 'justify',
        // 主送机关不缩进
      };

    case 'h1':
      return {
        ...baseStyle,
        fontFamily: `'${settings.heading.h1}', '${settings.heading.h1EnFont}'`,
        fontSize: `${settings.heading.h1Size}pt`,
        lineHeight: `${lineSpacingPt}pt`,
        fontWeight: settings.special.boldH1 ? 'bold' : 'normal',
        textAlign: 'left',
      };

    case 'h2':
      return {
        ...baseStyle,
        fontFamily: `'${settings.heading.h2}', '${settings.heading.h2EnFont}'`,
        fontSize: `${settings.heading.h2Size}pt`,
        lineHeight: `${lineSpacingPt}pt`,
        fontWeight: (settings.special.boldH2 || element.bold) ? 'bold' : 'normal',
        textAlign: 'left',
      };

    case 'table':
      return {
        ...baseStyle,
        fontFamily: `'Courier New', '${settings.font.body}'`,
        whiteSpace: 'pre-wrap',
        textAlign: 'left',
        marginTop: `${lineSpacingPt}pt`,
        marginBottom: `${lineSpacingPt}pt`,
      };

    case 'h3':
      return {
        ...baseStyle,
        fontFamily: `'${settings.heading.h3}', '${settings.heading.h3EnFont}'`,
        fontSize: `${settings.heading.h3Size}pt`,
        lineHeight: `${lineSpacingPt}pt`,
        fontWeight: settings.special.boldH3 ? 'bold' : 'normal',
        textAlign: 'left',
      };

    case 'h4':
      return {
        ...baseStyle,
        fontSize: `${bodySize}pt`,
        lineHeight: `${lineSpacingPt}pt`,
        textAlign: 'left',
      };

    case 'paragraph':
      return {
        ...baseStyle,
        textIndent: `${settings.paragraph.firstLineIndent}em`,
        textAlign: 'justify',
      };

    case 'signature': {
      const rightChars = settings.special.addSeal ? 4 : 2;
      return {
        ...baseStyle,
        textAlign: 'right',
        paddingRight: `${rightChars}em`,
      };
    }

    case 'date': {
      const rightChars = settings.special.addSeal ? 4 : 2;
      return {
        ...baseStyle,
        textAlign: 'right',
        paddingRight: `${rightChars}em`,
      };
    }

    case 'attach-label':
      return {
        ...baseStyle,
        fontFamily: `'${settings.special.attachmentLabelFont}', '${settings.special.attachmentLabelEnFont}'`,
        fontSize: `${settings.special.attachmentLabelSize}pt`,
        lineHeight: `${lineSpacingPt}pt`,
        textAlign: 'justify',
        paddingLeft: `${settings.paragraph.firstLineIndent}em`,
      };

    case 'attachment':
      return {
        ...baseStyle,
        textAlign: 'justify',
        paddingLeft: `${settings.paragraph.firstLineIndent}em`,
      };

    case 'empty':
      return {
        fontFamily: bodyFontStack,
        fontSize: `${bodySize}pt`,
        lineHeight: `${lineSpacingPt}pt`,
        height: `${lineSpacingPt}pt`,
      };

    default:
      return baseStyle;
  }
}

export default A4PageComponent;
