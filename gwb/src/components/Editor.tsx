// ============================================================
// 左侧编辑区
// ============================================================

import React, { useCallback } from 'react';
import { FileText } from 'lucide-react';

interface EditorProps {
  value: string;
  onChange: (text: string) => void;
  onImport: (file: File) => void;
  placeholder?: string;
}

const Editor: React.FC<EditorProps> = ({ value, onChange, onImport, placeholder }) => {
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      onImport(files[0]);
    }
  }, [onImport]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onImport(files[0]);
    }
  }, [onImport]);

  return (
    <div className="editor-container">
      <div className="editor-header">
        <div className="editor-header-left">
          <span className="editor-label-mark" />
          <span className="editor-label">编辑区</span>
        </div>
        <span className="editor-hint">支持拖拽导入 .docx / .txt 文件</span>
      </div>
      <div className="editor-body" onDrop={handleDrop} onDragOver={handleDragOver}>
        <textarea
          className="editor-textarea"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          spellCheck={false}
        />
        <input
          type="file"
          accept=".docx,.txt"
          onChange={handleFileInput}
          className="editor-file-input"
          id="editor-file-input"
        />
        <label htmlFor="editor-file-input" className="editor-drop-zone">
          <FileText size={24} />
          <span>点击或拖拽文件到此处导入</span>
        </label>
      </div>

      <style>{`
        .editor-container {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-width: 0;
          background: var(--color-warm-surface-alt);
          overflow: hidden;
          min-height: 0;
        }
        .editor-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 20px;
          background: var(--color-warm-surface);
          border-bottom: 1px solid var(--color-warm-border);
          flex-shrink: 0;
        }
        .editor-header-left {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .editor-label-mark {
          width: 3px;
          height: 14px;
          background: var(--color-brand);
          border-radius: 2px;
        }
        .editor-label {
          font-weight: 600;
          color: var(--color-brand);
          font-size: 14px;
          letter-spacing: 0.04em;
        }
        .editor-hint {
          color: var(--color-ink-light);
          font-size: 12px;
        }
        .editor-body {
          flex: 1;
          position: relative;
          display: flex;
          flex-direction: column;
          padding: 16px;
          min-height: 0;
          overflow: hidden;
        }
        .editor-textarea {
          flex: 1;
          width: 100%;
          resize: none;
          border: 1px solid var(--color-warm-border);
          border-radius: var(--radius-sm);
          padding: 16px 20px;
          font-size: 14px;
          line-height: 1.7;
          background: var(--color-warm-surface);
          color: var(--color-ink);
          font-family: var(--font-body);
          overflow-y: auto;
        }
        .editor-textarea::placeholder {
          color: var(--color-ink-light);
        }
        .editor-file-input {
          display: none;
        }
        .editor-drop-zone {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 20px;
          margin-top: 12px;
          border: 2px dashed var(--color-warm-border);
          border-radius: var(--radius-sm);
          color: var(--color-ink-light);
          font-size: 13px;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .editor-drop-zone:hover {
          border-color: var(--color-brand-light);
          color: var(--color-brand);
          background: var(--color-brand-bg);
        }
        @media (max-width: 900px) {
          .editor-header {
            padding: 12px 14px;
          }
          .editor-body {
            padding: 12px;
          }
          .editor-textarea {
            padding: 12px 14px;
          }
        }
      `}</style>
    </div>
  );
};

export default Editor;
