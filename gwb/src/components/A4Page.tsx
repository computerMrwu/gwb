// ============================================================
// A4 单页渲染组件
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
    padding: `${settings.page.topMargin * scale}mm ${settings.page.rightMargin * scale}mm ${settings.page.bottomMargin * scale}mm ${settings.page.leftMargin * scale}mm`,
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
        }
        .a4-element--title {
          text-align: center;
          margin-bottom: 16px;
        }
        .a4-element--addressee {
          margin-bottom: 8px;
        }
        .a4-element--h1,
        .a4-element--h2,
        .a4-element--h3,
        .a4-element--h4 {
          margin: 8px 0;
        }
        .a4-element--paragraph {
          margin: 4px 0;
        }
        .a4-element--signature {
          text-align: right;
          margin-top: 32px;
        }
        .a4-element--date {
          text-align: right;
        }
        .a4-element--attachment {
          margin-top: 16px;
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

  // 基础样式（所有元素共享）
  const baseStyle: React.CSSProperties = {
    fontFamily: settings.font.body,
    fontSize: `${bodySize}pt`,
    lineHeight: `${lineSpacingPt}pt`,
  };

  switch (element.type) {
    case 'title':
      return {
        ...baseStyle,
        fontFamily: settings.font.title,
        fontSize: `${settings.font.titleSize}pt`,
        lineHeight: `${lineSpacingPt}pt`,
        fontWeight: 'bold',
        textAlign: 'center',
      };

    case 'addressee':
      return {
        ...baseStyle,
        textAlign: 'left',
      };

    case 'h1':
      return {
        ...baseStyle,
        fontFamily: settings.heading.h1,
        fontSize: `${settings.heading.h1Size}pt`,
        lineHeight: `${lineSpacingPt}pt`,
        fontWeight: settings.special.boldH1 ? 'bold' : 'normal',
        textAlign: 'left',
      };

    case 'h2':
      return {
        ...baseStyle,
        fontFamily: settings.heading.h2,
        fontSize: `${settings.heading.h2Size}pt`,
        lineHeight: `${lineSpacingPt}pt`,
        fontWeight: (settings.special.boldH2 || element.bold) ? 'bold' : 'normal',
        textAlign: 'left',
      };

    case 'h3':
      return {
        ...baseStyle,
        fontFamily: settings.heading.h3,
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

    case 'signature':
      return {
        ...baseStyle,
        textAlign: 'right',
      };

    case 'date':
      return {
        ...baseStyle,
        textAlign: 'right',
      };

    case 'attachment':
      return {
        ...baseStyle,
        textAlign: 'left',
      };

    case 'empty':
      return {
        height: `${lineSpacingPt}pt`,
      };

    default:
      return baseStyle;
  }
}

export default A4PageComponent;
