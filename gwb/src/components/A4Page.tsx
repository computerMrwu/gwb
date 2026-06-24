// ============================================================
// A4 单页渲染组件
// 参照 gwpb100.cn 实现方式，所有参数来自设置面板
// ============================================================

import React from 'react';
import type { A4Page, AppSettings } from '../types';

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
        {page.elements.map((element, index) => (
          <div
            key={index}
            className={`a4-element a4-element--${element.type}`}
            style={getElementStyle(element, settings)}
          >
            {element.content}
          </div>
        ))}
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
          margin: 0 !important;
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
        .a4-element--h1,
        .a4-element--h2,
        .a4-element--h3,
        .a4-element--h4 {
          text-align: justify;
        }
        .a4-element--signature {
          text-align: right;
        }
        .a4-element--date {
          text-align: right;
        }
        .a4-element--attachment {
          text-align: justify;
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
      };

    case 'addressee':
      return {
        ...baseStyle,
        textAlign: 'justify',
      };

    case 'h1':
      return {
        ...baseStyle,
        fontFamily: `'${settings.heading.h1}', '${settings.heading.h1EnFont}'`,
        fontSize: `${settings.heading.h1Size}pt`,
        lineHeight: `${lineSpacingPt}pt`,
        fontWeight: settings.special.boldH1 ? 'bold' : 'normal',
        textAlign: 'justify',
        textIndent: `${settings.paragraph.firstLineIndent}em`,
      };

    case 'h2':
      return {
        ...baseStyle,
        fontFamily: `'${settings.heading.h2}', '${settings.heading.h2EnFont}'`,
        fontSize: `${settings.heading.h2Size}pt`,
        lineHeight: `${lineSpacingPt}pt`,
        fontWeight: settings.special.boldH2 ? 'bold' : 'normal',
        textAlign: 'justify',
        textIndent: `${settings.paragraph.firstLineIndent}em`,
      };

    case 'h3':
      return {
        ...baseStyle,
        fontFamily: `'${settings.heading.h3}', '${settings.heading.h3EnFont}'`,
        fontSize: `${settings.heading.h3Size}pt`,
        lineHeight: `${lineSpacingPt}pt`,
        fontWeight: settings.special.boldH3 ? 'bold' : 'normal',
        textAlign: 'justify',
        textIndent: `${settings.paragraph.firstLineIndent}em`,
      };

    case 'h4':
      return {
        ...baseStyle,
        fontSize: `${bodySize}pt`,
        lineHeight: `${lineSpacingPt}pt`,
        textAlign: 'justify',
        textIndent: `${settings.paragraph.firstLineIndent}em`,
      };

    case 'paragraph':
      return {
        ...baseStyle,
        textIndent: `${settings.paragraph.firstLineIndent}em`,
        textAlign: 'justify',
      };

    case 'signature': {
      const rightIndent = settings.special.addSeal ? '4em' : '2em';
      return {
        ...baseStyle,
        textAlign: 'right',
        paddingRight: rightIndent,
      };
    }

    case 'date': {
      const rightIndent = settings.special.addSeal ? '4em' : '2em';
      return {
        ...baseStyle,
        textAlign: 'right',
        paddingRight: rightIndent,
      };
    }

    case 'attachment':
      return {
        ...baseStyle,
        textAlign: 'justify',
        paddingLeft: '2em',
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
