import React from 'react';
import { FileText, Shield, Sparkles } from 'lucide-react';

interface FirstVisitNoticeProps {
  isOpen: boolean;
  onClose: () => void;
  onDontShowAgain: () => void;
}

const FirstVisitNotice: React.FC<FirstVisitNoticeProps> = ({ isOpen, onClose, onDontShowAgain }) => {
  if (!isOpen) return null;

  return (
    <div className="notice-overlay">
      <style>{`
        .notice-overlay {
          position: fixed;
          inset: 0;
          background: rgba(30, 20, 15, 0.75);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1100;
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          animation: fadeIn 0.3s ease;
          padding: 20px;
        }
        .notice-content {
          background: #FFFFFF;
          border-radius: var(--radius-xl);
          width: 100%;
          max-width: 520px;
          max-height: 90vh;
          overflow: hidden;
          box-shadow: 0 24px 70px rgba(44, 24, 16, 0.25);
          animation: scaleIn 0.3s ease;
          border: 1px solid #E0D8D0;
          position: relative;
        }
        .notice-header {
          background: linear-gradient(135deg, var(--primary) 0%, #9B1B1F 100%);
          padding: 32px 28px 24px;
          text-align: center;
          color: white;
          position: relative;
        }
        .notice-header::after {
          content: '';
          position: absolute;
          bottom: -20px;
          left: 0;
          right: 0;
          height: 40px;
          background: #FFFFFF;
          border-radius: 50% 50% 0 0;
        }
        .notice-icon {
          width: 64px;
          height: 64px;
          background: rgba(255,255,255,0.2);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 16px;
          backdrop-filter: blur(4px);
        }
        .notice-header h2 {
          font-size: 22px;
          font-weight: 700;
          margin: 0 0 8px;
          font-family: 'ZCOOL QingKe HuangYou', 'Noto Serif SC', serif;
          letter-spacing: 2px;
        }
        .notice-header p {
          font-size: 14px;
          opacity: 0.9;
          margin: 0;
        }
        .notice-body {
          padding: 32px 28px 24px;
        }
        .feature-list {
          list-style: none;
          padding: 0;
          margin: 0 0 24px;
        }
        .feature-item {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          padding: 12px 0;
          border-bottom: 1px solid var(--border);
        }
        .feature-item:last-child {
          border-bottom: none;
        }
        .feature-icon {
          width: 36px;
          height: 36px;
          background: linear-gradient(135deg, var(--primary) 0%, #9B1B1F 100%);
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          flex-shrink: 0;
          margin-top: 2px;
        }
        .feature-text h4 {
          font-size: 15px;
          font-weight: 600;
          color: #1A1210;
          margin: 0 0 4px;
        }
        .feature-text p {
          font-size: 13px;
          color: #5A4A40;
          margin: 0;
          line-height: 1.6;
        }
        .notice-tip {
          background: #FFFBF5;
          border: 1px solid #E8D5B8;
          border-radius: var(--radius-lg);
          padding: 14px 16px;
          margin-bottom: 20px;
        }
        .notice-tip-title {
          font-size: 13px;
          font-weight: 600;
          color: #A07830;
          margin-bottom: 6px;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .notice-tip ul {
          margin: 0;
          padding-left: 18px;
          font-size: 13px;
          color: #5A4A40;
          line-height: 1.8;
        }
        .notice-footer {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 0 28px 28px;
        }
        .notice-btn {
          width: 100%;
          padding: 12px;
          border-radius: var(--radius-lg);
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        .notice-btn-primary {
          background: linear-gradient(135deg, var(--primary) 0%, #9B1B1F 100%);
          color: white;
          box-shadow: 0 4px 12px rgba(196, 30, 36, 0.3);
        }
        .notice-btn-primary:hover {
          transform: translateY(-1px);
          box-shadow: 0 6px 16px rgba(196, 30, 36, 0.4);
        }
        .notice-btn-secondary {
          background: transparent;
          color: #8A7A6E;
          font-size: 13px;
          padding: 8px;
        }
        .notice-btn-secondary:hover {
          color: #5A4A40;
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>

      <div className="notice-content">
        <div className="notice-header">
          <div className="notice-icon">
            <Sparkles size={32} />
          </div>
          <h2>国文宝 · 公文排版</h2>
          <p>专业、高效、符合国标的公文自动排版工具</p>
        </div>

        <div className="notice-body">
          <ul className="feature-list">
            <li className="feature-item">
              <div className="feature-icon">
                <FileText size={18} />
              </div>
              <div className="feature-text">
                <h4>智能识别公文结构</h4>
                <p>自动识别标题、主送机关、正文、附件说明等公文要素</p>
              </div>
            </li>
            <li className="feature-item">
              <div className="feature-icon">
                <Shield size={18} />
              </div>
              <div className="feature-text">
                <h4>符合 GB/T 9704-2012 标准</h4>
                <p>严格遵循党政机关公文格式国家标准</p>
              </div>
            </li>
            <li className="feature-item">
              <div className="feature-icon">
                <Sparkles size={18} />
              </div>
              <div className="feature-text">
                <h4>智能标点转换</h4>
                <p>自动将半角标点转换为全角标点，符合中文排版规范</p>
              </div>
            </li>
          </ul>

          <div className="notice-tip">
            <div className="notice-tip-title">
              <Sparkles size={14} />
              使用提示
            </div>
            <ul>
              <li>支持直接粘贴文本或拖拽导入 Word/txt 文件</li>
              <li>左侧编辑，右侧实时预览 A4 排版效果</li>
              <li>可导出为标准 Word 文档（.docx）</li>
              <li>点击右上角设置可自定义字体和页边距</li>
            </ul>
          </div>
        </div>

        <div className="notice-footer">
          <button className="notice-btn notice-btn-primary" onClick={onClose}>
            <Sparkles size={18} />
            开始使用
          </button>
          <button className="notice-btn notice-btn-secondary" onClick={onDontShowAgain}>
            不再显示
          </button>
        </div>
      </div>
    </div>
  );
};

export default FirstVisitNotice;
