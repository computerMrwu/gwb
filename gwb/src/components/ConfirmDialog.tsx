// ============================================================
// 确认对话框组件
// 替换浏览器原生 window.confirm
// ============================================================

import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmText = '确定',
  cancelText = '取消',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="confirm-overlay" onClick={onCancel}>
      <style>{confirmCSS}</style>
      <div className="confirm-content" onClick={e => e.stopPropagation()}>
        <div className="confirm-icon">
          <AlertTriangle size={32} />
        </div>
        <h3 className="confirm-title">{title}</h3>
        <p className="confirm-message">{message}</p>
        <div className="confirm-actions">
          <button className="confirm-btn confirm-btn--cancel" onClick={onCancel}>
            {cancelText}
          </button>
          <button className="confirm-btn confirm-btn--confirm" onClick={onConfirm}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

const confirmCSS = `
  .confirm-overlay {
    position: fixed;
    inset: 0;
    background: rgba(30, 20, 15, 0.55);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2000;
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    animation: confirmFadeIn 0.2s ease;
    padding: 20px;
  }
  .confirm-content {
    background: #FFFFFF;
    border-radius: 12px;
    width: 100%;
    max-width: 400px;
    padding: 32px 28px 24px;
    box-shadow: 0 24px 70px rgba(44, 24, 16, 0.2);
    animation: confirmSlideUp 0.25s ease;
    border: 1px solid #E0D8D0;
    text-align: center;
  }
  .confirm-icon {
    color: var(--color-brand);
    margin-bottom: 16px;
    display: flex;
    justify-content: center;
  }
  .confirm-title {
    font-size: 17px;
    font-weight: 600;
    color: #1A1210;
    margin: 0 0 8px;
  }
  .confirm-message {
    font-size: 14px;
    color: #5A4A40;
    line-height: 1.6;
    margin: 0 0 24px;
  }
  .confirm-actions {
    display: flex;
    gap: 12px;
    justify-content: center;
  }
  .confirm-btn {
    padding: 10px 24px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
    border: none;
    font-family: var(--font-body);
  }
  .confirm-btn--cancel {
    background: #F0EBE6;
    color: #5A4A40;
  }
  .confirm-btn--cancel:hover {
    background: #E5DDD4;
  }
  .confirm-btn--confirm {
    background: var(--color-brand);
    color: #FFFFFF;
  }
  .confirm-btn--confirm:hover {
    background: var(--color-brand-dark);
  }
  @keyframes confirmFadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes confirmSlideUp {
    from { opacity: 0; transform: translateY(12px) scale(0.97); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
`;

export default ConfirmDialog;
