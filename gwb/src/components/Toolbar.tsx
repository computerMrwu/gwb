// ============================================================
// 顶部工具栏
// ============================================================

import React from 'react';
import { Settings, Upload, Download, Trash2, Shield } from 'lucide-react';

interface ToolbarProps {
  onSettings: () => void;
  onImport: () => void;
  onExport: () => void;
  onClear: () => void;
  canExport: boolean;
  wordCount: number;
  pageCount: number;
}

const Toolbar: React.FC<ToolbarProps> = ({
  onSettings,
  onImport,
  onExport,
  onClear,
  canExport,
  wordCount,
  pageCount,
}) => {
  return (
    <header className="toolbar">
      <div className="toolbar-left">
        <div className="toolbar-brand">
          <span className="toolbar-brand-mark" />
          <h1 className="toolbar-title">
            <span className="toolbar-title-prefix">公文</span>
            <span className="toolbar-title-main">自动排版工具</span>
          </h1>
        </div>
        <span className="toolbar-version">v2.0</span>
      </div>

      <div className="toolbar-center">
        <div className="toolbar-stats">
          <span className="toolbar-stat">
            <Shield size={14} />
            已开启本地离线化处理
          </span>
          {wordCount > 0 && (
            <span className="toolbar-stat">
              {wordCount} 字
            </span>
          )}
          {pageCount > 0 && (
            <span className="toolbar-stat">
              {pageCount} 页
            </span>
          )}
        </div>
      </div>

      <div className="toolbar-right">
        <button className="toolbar-btn toolbar-btn--settings" onClick={onSettings} title="设置">
          <Settings size={16} />
          <span>设置</span>
        </button>
        <button className="toolbar-btn toolbar-btn--import" onClick={onImport} title="导入文档">
          <Upload size={16} />
          <span>导入</span>
        </button>
        <button className="toolbar-btn toolbar-btn--clear" onClick={onClear} title="清空">
          <Trash2 size={16} />
          <span>清空</span>
        </button>
        <button
          className="toolbar-btn toolbar-btn--export"
          onClick={onExport}
          disabled={!canExport}
          title="导出 Word"
        >
          <Download size={16} />
          <span>导出 Word</span>
        </button>
      </div>

      <style>{`
        .toolbar {
          height: 66px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 24px;
          background: var(--color-warm-surface);
          border-bottom: 1px solid var(--color-warm-border-strong);
          position: relative;
          flex-shrink: 0;
        }
        .toolbar::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 10%;
          right: 10%;
          height: 2px;
          background: linear-gradient(90deg, transparent, var(--color-gold), transparent);
          opacity: 0.5;
          pointer-events: none;
        }
        .toolbar-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .toolbar-brand {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .toolbar-brand-mark {
          width: 8px;
          height: 8px;
          background: var(--color-brand);
          border-radius: 1px;
          box-shadow: 0 0 0 2px rgba(196, 30, 36, 0.12);
        }
        .toolbar-title {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 18px;
          margin: 0;
        }
        .toolbar-title-prefix {
          font-family: var(--font-serif);
          color: var(--color-ink-soft);
          font-weight: 400;
        }
        .toolbar-title-main {
          font-family: var(--font-display);
          font-weight: 700;
          color: var(--color-brand);
          letter-spacing: 0.02em;
        }
        .toolbar-version {
          color: var(--color-gold);
          font-family: var(--font-serif);
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.06em;
        }
        .toolbar-center {
          flex: 1;
          display: flex;
          justify-content: center;
        }
        .toolbar-stats {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .toolbar-stat {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          color: var(--color-ink-light);
        }
        .toolbar-right {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .toolbar-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          border-radius: var(--radius-sm);
          font-size: 13px;
          font-weight: 500;
          border: 1px solid transparent;
        }
        .toolbar-btn:hover {
          transform: translateY(-1px);
          box-shadow: var(--shadow-sm);
        }
        .toolbar-btn--settings {
          color: var(--color-ink-soft);
          border-color: var(--color-warm-border);
        }
        .toolbar-btn--settings:hover {
          color: var(--color-brand);
          border-color: var(--color-brand-light);
          background: var(--color-brand-bg);
        }
        .toolbar-btn--import {
          color: var(--color-brand);
          border-color: var(--color-brand);
        }
        .toolbar-btn--import:hover {
          background: var(--color-brand-bg);
          border-color: var(--color-brand-dark);
        }
        .toolbar-btn--clear {
          color: var(--color-ink-soft);
          border-color: var(--color-warm-border);
        }
        .toolbar-btn--clear:hover {
          color: var(--color-brand);
          border-color: var(--color-brand-light);
          background: var(--color-brand-bg);
        }
        .toolbar-btn--export {
          background: var(--color-brand);
          border-color: var(--color-brand-dark);
          color: #fff;
        }
        .toolbar-btn--export:hover {
          background: var(--color-brand-dark);
          box-shadow: 0 2px 8px rgba(196, 30, 36, 0.3);
        }
        .toolbar-btn--export:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          transform: none;
          box-shadow: none;
        }
        @media (max-width: 900px) {
          .toolbar {
            padding: 0 14px;
            height: 56px;
          }
          .toolbar-title {
            font-size: 15px;
          }
          .toolbar-stats {
            display: none;
          }
          .toolbar-btn span {
            display: none;
          }
        }
      `}</style>
    </header>
  );
};

export default Toolbar;
