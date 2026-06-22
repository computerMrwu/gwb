import React, { useState, useEffect } from 'react';
import { X, RotateCcw, Type, FileText, Palette, Sparkles, HelpCircle } from 'lucide-react';
import type { AppSettings } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onSave: (settings: AppSettings) => void;
  onClose: () => void;
}

const defaultSettings: AppSettings = {
  page: {
    topMargin: 37,
    bottomMargin: 35,
    leftMargin: 28,
    rightMargin: 26,
  },
  font: {
    title: '方正小标宋简体',
    titleSize: 22,
    body: '仿宋_GB2312',
    bodySize: 16,
  },
  heading: {
    h1: '黑体',
    h1Size: 16,
    h2: '楷体_GB2312',
    h2Size: 16,
    h3: '仿宋_GB2312',
    h3Size: 16,
  },
  special: {
    boldFirstSentence: false,
    boldH1: false,
    boldH2: false,
    boldH3: true,
    addSeal: false,
    addPageNumber: true,
    pageNumberFont: '宋体',
    pageNumberSize: 14,
    pageNumberStyle: 'odd-right-even-left',
  },
  paragraph: {
    lineSpacing: 28,
    firstLineIndent: 2,
  },
};

/** 字号映射：磅值 → 中文号数 */
const FONT_SIZE_MAP: Record<number, string> = {
  42: '初号', 36: '小初', 26: '一号', 24: '小一',
  22: '二号', 18: '小二', 16: '三号', 15: '小三',
  14: '四号', 12: '小四', 10.5: '五号', 9: '小五',
  7.5: '六号', 6.5: '小六', 5.5: '七号', 5: '八号',
};

/** 根据磅值获取中文号数 */
function getFontSizeLabel(pt: number): string {
  return FONT_SIZE_MAP[pt] || '';
}

const fontOptions = [
  '仿宋_GB2312',
  '方正仿宋GBK',
  '仿宋',
  '宋体',
  '方正小标宋',
  '方正小标宋简体',
  '黑体',
  '方正黑体_GBK',
  '楷体_GB2312',
  '方正楷体_GBK',
  '楷体',
  '微软雅黑',
  'PingFang SC',
  'Noto Sans SC',
  'Times New Roman',
];

const pageNumberStyleOptions = [
  { value: 'single-right', label: '单右' },
  { value: 'single-left', label: '单左' },
  { value: 'odd-right-even-left', label: '单右双左（国标）' },
  { value: 'center', label: '居中' },
];

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, settings, onSave, onClose }) => {
  const [localSettings, setLocalSettings] = useState<AppSettings>(settings);

  useEffect(() => {
    if (isOpen) {
      setLocalSettings(settings);
    }
  }, [isOpen, settings]);

  const handleReset = () => {
    setLocalSettings(defaultSettings);
  };

  const handleSave = () => {
    onSave(localSettings);
    onClose();
  };

  const updatePage = (key: keyof AppSettings['page'], value: number) => {
    setLocalSettings(prev => ({
      ...prev,
      page: { ...prev.page, [key]: value },
    }));
  };

  const updateFont = (key: keyof AppSettings['font'], value: string | number) => {
    setLocalSettings(prev => ({
      ...prev,
      font: { ...prev.font, [key]: value },
    }));
  };

  const updateHeading = (key: keyof AppSettings['heading'], value: string | number) => {
    setLocalSettings(prev => ({
      ...prev,
      heading: { ...prev.heading, [key]: value },
    }));
  };

  const updateSpecial = (key: keyof AppSettings['special'], value: boolean | string | number) => {
    setLocalSettings(prev => ({
      ...prev,
      special: { ...prev.special, [key]: value },
    }));
  };

  const updateParagraph = (key: keyof AppSettings['paragraph'], value: number) => {
    setLocalSettings(prev => ({
      ...prev,
      paragraph: { ...prev.paragraph, [key]: value },
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <style>{`
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(30, 20, 15, 0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          animation: fadeIn 0.2s ease;
          padding: 20px;
        }
        .modal-content {
          background: #FFFFFF;
          border-radius: var(--radius-lg);
          width: 90%;
          max-width: 720px;
          max-height: 90vh;
          overflow: hidden;
          box-shadow: 0 24px 70px rgba(44, 24, 16, 0.25);
          animation: slideUp 0.3s ease;
          border: 1px solid #E0D8D0;
          display: flex;
          flex-direction: column;
        }
        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 24px;
          border-bottom: 1px solid #E5DDD4;
          background: linear-gradient(135deg, var(--primary) 0%, #9B1B1F 100%);
          color: white;
          flex-shrink: 0;
        }
        .modal-header h2 {
          font-size: 18px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 0;
        }
        .modal-close {
          background: none;
          border: none;
          color: white;
          cursor: pointer;
          padding: 4px;
          border-radius: var(--radius-sm);
          transition: background 0.2s;
        }
        .modal-close:hover {
          background: rgba(255,255,255,0.2);
        }
        .modal-body {
          padding: 24px;
          overflow-y: auto;
          flex: 1;
        }
        .settings-section {
          margin-bottom: 28px;
        }
        .settings-section:last-child {
          margin-bottom: 0;
        }
        .section-title {
          font-size: 15px;
          font-weight: 600;
          color: #1A1210;
          margin-bottom: 16px;
          display: flex;
          align-items: center;
          gap: 8px;
          padding-bottom: 8px;
          border-bottom: 2px solid var(--primary);
        }
        .section-title svg {
          color: var(--primary);
        }
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 12px;
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .form-group.full-width {
          grid-column: 1 / -1;
        }
        .form-label {
          font-size: 14px;
          font-weight: 500;
          color: #2C1810;
        }
        .form-input, .form-select {
          padding: 8px 12px;
          border: 1px solid #D4C9B8;
          border-radius: var(--radius-md);
          font-size: 14px;
          background: #FFFFFF;
          color: #1A1210;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .form-input:focus, .form-select:focus {
          outline: none;
          border-color: var(--primary);
          box-shadow: 0 0 0 3px rgba(196, 30, 36, 0.1);
        }
        .form-select {
          cursor: pointer;
        }
        .form-hint {
          font-size: 13px;
          color: #5A4A40;
          margin-top: 4px;
        }
        .special-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        .special-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          background: #F8F5F1;
          border-radius: var(--radius-md);
          border: 1px solid #E5DDD4;
        }
        .special-item.full-width {
          grid-column: 1 / -1;
        }
        .special-checkbox {
          width: 18px;
          height: 18px;
          cursor: pointer;
          accent-color: var(--primary);
        }
        .special-label {
          font-size: 14px;
          color: #2C1810;
          cursor: pointer;
          user-select: none;
          flex: 1;
        }
        .special-sub-options {
          grid-column: 1 / -1;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          padding: 12px;
          background: #FFFBF5;
          border-radius: var(--radius-md);
          border: 1px solid #E8D5B8;
        }
        .help-icon {
          color: #8A7A6E;
          cursor: help;
          margin-left: 4px;
        }
        .modal-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 24px;
          border-top: 1px solid #E5DDD4;
          background: #F8F5F1;
          flex-shrink: 0;
        }
        .btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          border-radius: var(--radius-md);
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          border: 1px solid transparent;
        }
        .btn-secondary {
          background: #FFFFFF;
          color: #5A4A40;
          border-color: #D4C9B8;
        }
        .btn-secondary:hover {
          background: #F8F5F1;
        }
        .btn-primary {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }
        .btn-primary:hover {
          background: #9B1B1F;
        }
        .btn-danger {
          background: transparent;
          color: #C41E24;
          border-color: #C41E24;
        }
        .btn-danger:hover {
          background: rgba(196, 30, 36, 0.1);
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <Palette size={20} />
            排版设置
          </h2>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {/* 页面设置 */}
          <div className="settings-section">
            <div className="section-title">
              <FileText size={18} />
              页面边距（毫米）
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">上边距</label>
                <input
                  type="number"
                  className="form-input"
                  value={localSettings.page.topMargin}
                  onChange={e => updatePage('topMargin', Number(e.target.value))}
                  min={10}
                  max={60}
                />
              </div>
              <div className="form-group">
                <label className="form-label">下边距</label>
                <input
                  type="number"
                  className="form-input"
                  value={localSettings.page.bottomMargin}
                  onChange={e => updatePage('bottomMargin', Number(e.target.value))}
                  min={10}
                  max={60}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">左边距</label>
                <input
                  type="number"
                  className="form-input"
                  value={localSettings.page.leftMargin}
                  onChange={e => updatePage('leftMargin', Number(e.target.value))}
                  min={15}
                  max={50}
                />
              </div>
              <div className="form-group">
                <label className="form-label">右边距</label>
                <input
                  type="number"
                  className="form-input"
                  value={localSettings.page.rightMargin}
                  onChange={e => updatePage('rightMargin', Number(e.target.value))}
                  min={15}
                  max={50}
                />
              </div>
            </div>
            <p className="form-hint">推荐：上37mm 下35mm 左28mm 右26mm（GB/T 9704-2012 标准）</p>
          </div>

          {/* 字体设置 */}
          <div className="settings-section">
            <div className="section-title">
              <Type size={18} />
              字体设置
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">标题字体</label>
                <select
                  className="form-select"
                  value={localSettings.font.title}
                  onChange={e => updateFont('title', e.target.value)}
                >
                  {fontOptions.map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">标题字号</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number"
                    className="form-input"
                    style={{ width: '70px' }}
                    value={localSettings.font.titleSize}
                    onChange={e => updateFont('titleSize', Number(e.target.value))}
                    min={5}
                    max={72}
                  />
                  <span style={{ fontSize: '13px', color: '#5A4A40', whiteSpace: 'nowrap' }}>
                    {getFontSizeLabel(localSettings.font.titleSize)}
                  </span>
                </div>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">正文字体</label>
                <select
                  className="form-select"
                  value={localSettings.font.body}
                  onChange={e => updateFont('body', e.target.value)}
                >
                  {fontOptions.map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">正文字号</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number"
                    className="form-input"
                    style={{ width: '70px' }}
                    value={localSettings.font.bodySize}
                    onChange={e => updateFont('bodySize', Number(e.target.value))}
                    min={5}
                    max={72}
                  />
                  <span style={{ fontSize: '13px', color: '#5A4A40', whiteSpace: 'nowrap' }}>
                    {getFontSizeLabel(localSettings.font.bodySize)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 标题设置 */}
          <div className="settings-section">
            <div className="section-title">
              <Type size={18} />
              各级标题字体
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">一级标题字体</label>
                <select
                  className="form-select"
                  value={localSettings.heading.h1}
                  onChange={e => updateHeading('h1', e.target.value)}
                >
                  {fontOptions.map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">一级标题字号</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number"
                    className="form-input"
                    style={{ width: '70px' }}
                    value={localSettings.heading.h1Size}
                    onChange={e => updateHeading('h1Size', Number(e.target.value))}
                    min={5}
                    max={72}
                  />
                  <span style={{ fontSize: '13px', color: '#5A4A40', whiteSpace: 'nowrap' }}>
                    {getFontSizeLabel(localSettings.heading.h1Size)}
                  </span>
                </div>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">二级标题字体</label>
                <select
                  className="form-select"
                  value={localSettings.heading.h2}
                  onChange={e => updateHeading('h2', e.target.value)}
                >
                  {fontOptions.map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">二级标题字号</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number"
                    className="form-input"
                    style={{ width: '70px' }}
                    value={localSettings.heading.h2Size}
                    onChange={e => updateHeading('h2Size', Number(e.target.value))}
                    min={5}
                    max={72}
                  />
                  <span style={{ fontSize: '13px', color: '#5A4A40', whiteSpace: 'nowrap' }}>
                    {getFontSizeLabel(localSettings.heading.h2Size)}
                  </span>
                </div>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">三级标题字体</label>
                <select
                  className="form-select"
                  value={localSettings.heading.h3}
                  onChange={e => updateHeading('h3', e.target.value)}
                >
                  {fontOptions.map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">三级标题字号</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number"
                    className="form-input"
                    style={{ width: '70px' }}
                    value={localSettings.heading.h3Size}
                    onChange={e => updateHeading('h3Size', Number(e.target.value))}
                    min={5}
                    max={72}
                  />
                  <span style={{ fontSize: '13px', color: '#5A4A40', whiteSpace: 'nowrap' }}>
                    {getFontSizeLabel(localSettings.heading.h3Size)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 段落设置 */}
          <div className="settings-section">
            <div className="section-title">
              <FileText size={18} />
              段落设置
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">行间距（pt）</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number"
                    className="form-input"
                    style={{ width: '80px' }}
                    value={localSettings.paragraph.lineSpacing}
                    onChange={e => updateParagraph('lineSpacing', Number(e.target.value))}
                    min={12}
                    max={60}
                    step={1}
                  />
                  <span style={{ fontSize: '13px', color: '#5A4A40' }}>pt</span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">首行缩进（字符）</label>
                <select
                  className="form-select"
                  value={localSettings.paragraph.firstLineIndent}
                  onChange={e => updateParagraph('firstLineIndent', Number(e.target.value))}
                >
                  <option value={0}>不缩进</option>
                  <option value={2}>2 字符（推荐）</option>
                  <option value={4}>4 字符</option>
                </select>
              </div>
            </div>
          </div>

          {/* 特殊选项 */}
          <div className="settings-section">
            <div className="section-title">
              <Sparkles size={18} />
              特殊选项
            </div>
            <div className="special-grid">
              <label className="special-item">
                <input
                  type="checkbox"
                  className="special-checkbox"
                  checked={localSettings.special.boldFirstSentence}
                  onChange={e => updateSpecial('boldFirstSentence', e.target.checked)}
                />
                <span className="special-label">正文段落首句加粗</span>
              </label>
              <label className="special-item">
                <input
                  type="checkbox"
                  className="special-checkbox"
                  checked={localSettings.special.boldH1}
                  onChange={e => updateSpecial('boldH1', e.target.checked)}
                />
                <span className="special-label">一级标题加粗</span>
              </label>
              <label className="special-item">
                <input
                  type="checkbox"
                  className="special-checkbox"
                  checked={localSettings.special.boldH2}
                  onChange={e => updateSpecial('boldH2', e.target.checked)}
                />
                <span className="special-label">二级标题加粗</span>
              </label>
              <label className="special-item">
                <input
                  type="checkbox"
                  className="special-checkbox"
                  checked={localSettings.special.boldH3}
                  onChange={e => updateSpecial('boldH3', e.target.checked)}
                />
                <span className="special-label">三级标题加粗</span>
              </label>
              <label className="special-item">
                <input
                  type="checkbox"
                  className="special-checkbox"
                  checked={localSettings.special.addSeal}
                  onChange={e => updateSpecial('addSeal', e.target.checked)}
                />
                <span className="special-label">加盖印章</span>
                <span title="在文末署名处添加电子印章效果"><HelpCircle size={14} className="help-icon" /></span>
              </label>
              <label className="special-item">
                <input
                  type="checkbox"
                  className="special-checkbox"
                  checked={localSettings.special.addPageNumber}
                  onChange={e => updateSpecial('addPageNumber', e.target.checked)}
                />
                <span className="special-label">添加页码</span>
              </label>
            </div>

            {localSettings.special.addPageNumber && (
              <div className="special-sub-options" style={{ marginTop: '12px' }}>
                <div className="form-group">
                  <label className="form-label">页码字体</label>
                  <select
                    className="form-select"
                    value={localSettings.special.pageNumberFont}
                    onChange={e => updateSpecial('pageNumberFont', e.target.value)}
                  >
                    {fontOptions.map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">页码字号</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="number"
                      className="form-input"
                      style={{ width: '70px' }}
                      value={localSettings.special.pageNumberSize}
                      onChange={e => updateSpecial('pageNumberSize', Number(e.target.value))}
                      min={5}
                      max={72}
                    />
                    <span style={{ fontSize: '13px', color: '#5A4A40', whiteSpace: 'nowrap' }}>
                      {getFontSizeLabel(localSettings.special.pageNumberSize)}
                    </span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">页码样式</label>
                  <select
                    className="form-select"
                    value={localSettings.special.pageNumberStyle}
                    onChange={e => updateSpecial('pageNumberStyle', e.target.value)}
                  >
                    {pageNumberStyleOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-danger" onClick={handleReset}>
            <RotateCcw size={16} />
            恢复默认
          </button>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={onClose}>
              取消
            </button>
            <button className="btn btn-primary" onClick={handleSave}>
              保存设置
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
