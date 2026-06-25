// ============================================================
// 右侧预览区
// ============================================================

import React from 'react';
import { Eye, Printer, ZoomIn, ZoomOut } from 'lucide-react';
import type { A4Page, AppSettings } from '../types';
import A4PageComponent from './A4Page';

interface PreviewProps {
  pages: A4Page[];
  settings: AppSettings;
  pageCount: number;
}

const Preview: React.FC<PreviewProps> = ({ pages, settings }) => {
  const [scale, setScale] = React.useState(1);

  const handleZoomIn = () => setScale(s => Math.min(s + 0.1, 1.5));
  const handleZoomOut = () => setScale(s => Math.max(s - 0.1, 0.5));

  return (
    <div className="preview-container">
      <div className="preview-header">
        <div className="preview-header-left">
          <span className="preview-label-mark" />
          <span className="preview-label">预览</span>
        </div>
        <div className="preview-actions">
          <button className="preview-action-btn" onClick={handleZoomOut} title="缩小">
            <ZoomOut size={16} />
          </button>
          <span className="preview-scale">{Math.round(scale * 100)}%</span>
          <button className="preview-action-btn" onClick={handleZoomIn} title="放大">
            <ZoomIn size={16} />
          </button>
          <button className="preview-action-btn" onClick={() => window.print()} title="打印">
            <Printer size={16} />
          </button>
        </div>
      </div>
      <div className="preview-body">
        <div className="preview-scroll">
          {pages.length === 0 ? (
            <div className="preview-empty">
              <Eye size={48} />
              <p>在左侧编辑区输入内容，此处将实时预览排版效果</p>
            </div>
          ) : (
            pages.map(page => (
              <A4PageComponent
                key={page.pageNumber}
                page={page}
                settings={settings}
                scale={scale}
              />
            ))
          )}
        </div>
      </div>

      <style>{`
        .preview-container {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-width: 0;
          background: var(--color-warm-bg);
          overflow: hidden;
          min-height: 0;
        }
        .preview-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 20px;
          background: var(--color-warm-surface);
          border-bottom: 1px solid var(--color-warm-border);
          border-top: 3px solid var(--color-brand);
          flex-shrink: 0;
        }
        .preview-header-left {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .preview-label-mark {
          width: 3px;
          height: 14px;
          background: var(--color-brand);
          border-radius: 2px;
        }
        .preview-label {
          font-weight: 600;
          color: var(--color-brand);
          font-size: 14px;
          letter-spacing: 0.04em;
        }
        .preview-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .preview-action-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: var(--radius-sm);
          color: var(--color-ink-soft);
          border: 1px solid var(--color-warm-border);
          background: transparent;
        }
        .preview-action-btn:hover {
          background: var(--color-brand-bg);
          color: var(--color-brand);
          border-color: var(--color-brand-light);
        }
        .preview-scale {
          font-size: 12px;
          color: var(--color-ink-light);
          min-width: 40px;
          text-align: center;
        }
        .preview-body {
          flex: 1;
          overflow-y: auto;
          padding: 20px;
          min-height: 0;
        }
        .preview-scroll {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
          min-width: 0;
        }
        .preview-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          padding: 60px 20px;
          color: var(--color-ink-light);
          text-align: center;
        }
        .preview-empty p {
          font-size: 14px;
          max-width: 280px;
        }
        @media (max-width: 900px) {
          .preview-header {
            padding: 10px 14px;
          }
          .preview-body {
            padding: 12px;
          }
        }
      `}</style>
    </div>
  );
};

export default Preview;
