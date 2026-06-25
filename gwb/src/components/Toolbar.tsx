// ============================================================
// 顶部工具栏
// ============================================================

import React, { useState } from 'react';
import { Settings, Upload, Download, Trash2, Shield, Info, Share2, Check } from 'lucide-react';

interface ToolbarProps {
  onSettings: () => void;
  onImport: () => void;
  onExport: () => void;
  onClear: () => void;
  onShowNotice: () => void;
  canExport: boolean;
  wordCount: number;
  pageCount: number;
}

const Toolbar: React.FC<ToolbarProps> = ({
  onSettings,
  onImport,
  onExport,
  onClear,
  onShowNotice,
  canExport,
  wordCount,
  pageCount,
}) => {
  const [shareCopied, setShareCopied] = useState(false);

  const handleShare = async () => {
    const shareText = `分享一个：公文自动排版工具，导入文稿、全自动规范化排版、无需手动调整格式，亲测好用！一键导入公文文稿、全自动规范化排版、无需手动调整格式，离线处理保护隐私，符合最新格式标准，亲测好用！
官网：https://www.test.cn/ （完全免费使用）`;
    
    try {
      await navigator.clipboard.writeText(shareText);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // 降级方案
      const textarea = document.createElement('textarea');
      textarea.value = shareText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    }
  };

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
        {/* 网站简介和分享按钮 — 放在设置按钮左侧 */}
        <button className="toolbar-btn toolbar-btn--text" onClick={onShowNotice} title="网站简介">
          <Info size={14} />
          <span>网站简介</span>
        </button>
        <button 
          className={`toolbar-btn toolbar-btn--text ${shareCopied ? 'toolbar-btn--copied' : ''}`} 
          onClick={handleShare} 
          title="分享"
        >
          {shareCopied ? <Check size={14} /> : <Share2 size={14} />}
          <span>{shareCopied ? '已复制' : '分享'}</span>
        </button>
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

      {/* 分享提示弹窗 */}
      {shareCopied && (
        <div className="share-toast">
          <Check size={16} />
          已复制本站网址+分享文案，可直接粘贴分享给朋友！~
        </div>
      )}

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
          gap: 10px;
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
          cursor: pointer;
          background: transparent;
          transition: all 0.2s;
        }
        .toolbar-btn:hover {
          transform: translateY(-1px);
          box-shadow: var(--shadow-sm);
        }
        .toolbar-btn--text {
          color: var(--color-ink-soft);
          border-color: var(--color-warm-border);
          padding: 6px 10px;
          font-size: 12px;
        }
        .toolbar-btn--text:hover {
          color: var(--color-brand);
          border-color: var(--color-brand-light);
          background: var(--color-brand-bg);
        }
        .toolbar-btn--copied {
          color: #2E7D32;
          border-color: #2E7D32;
          background: rgba(46, 125, 50, 0.08);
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
        .share-toast {
          position: absolute;
          top: 72px;
          left: 50%;
          transform: translateX(-50%);
          background: #2E7D32;
          color: white;
          padding: 10px 20px;
          border-radius: 8px;
          font-size: 13px;
          display: flex;
          align-items: center;
          gap: 8px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          animation: slideDown 0.2s ease;
          z-index: 100;
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateX(-50%) translateY(-8px); }
          to { opacity: 1; transform: translateX(-50%) translateY(0); }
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
