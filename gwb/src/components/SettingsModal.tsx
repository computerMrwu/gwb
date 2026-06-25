import React, { useState, useEffect } from 'react';
import { X, RotateCcw, HelpCircle, ChevronDown, ChevronRight, Info } from 'lucide-react';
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
    title: '方正小标宋_GBK',
    titleSize: 22,
    body: '方正仿宋_GBK',
    bodySize: 16,
    bodyEnFont: 'Times New Roman',
  },
  heading: {
    h1: '黑体',
    h1EnFont: 'Times New Roman',
    h1Size: 16,
    h1FullLine: false,
    h2: '楷体_GB2312',
    h2EnFont: 'Times New Roman',
    h2Size: 16,
    h2FullLine: false,
    h3: '仿宋_GB2312',
    h3EnFont: 'Times New Roman',
    h3Size: 16,
    h3FullLine: false,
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
    pageNumberStyle: 'center',
    attachmentLabelFont: '黑体',
    attachmentLabelEnFont: 'Times New Roman',
    attachmentLabelSize: 16,
    attachmentListFont: '方正黑体_GBK',
    attachmentListEnFont: 'Times New Roman',
    attachmentListSize: 16,
  },
  paragraph: {
    lineSpacing: 28,
    firstLineIndent: 2,
  },
  header: {
    enabled: false,
    orgName: '',
    docNumber: '',
    signer: '',
  },
  footer: {
    enabled: false,
    cc: '',
    publisher: '',
    publishDate: '',
  },
  titleLine: {
    lineSpacing: 30,
  },
};

/** 字号下拉选项 */

const fontOptions = [
  '方正仿宋_GBK',
  '仿宋_GB2312',
  '仿宋',
  '宋体',
  '方正小标宋_GBK',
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

/** 英数字体选项 */
const enFontOptions = [
  'Times New Roman',
  'Arial',
  'Calibri',
  'Cambria',
  'Georgia',
  'Verdana',
];

const pageNumberStyleOptions = [
  { value: 'single-right', label: '单右' },
  { value: 'single-left', label: '单左' },
  { value: 'odd-right-even-left', label: '单右双左（国标）' },
  { value: 'center', label: '全居中' },
];

/** 字号与中文字号对照表 */
const fontSizeSizeLabels: Record<number, string> = {
  42: '初号', 36: '小初', 26: '一号', 24: '小一',
  22: '二号', 18: '小二', 16: '三号', 15: '小三',
  14: '四号', 12: '小四', 10.5: '五号', 9: '小五',
};

function getSizeHint(value: number): string {
  const label = fontSizeSizeLabels[value];
  return label ? `（${label}）` : '';
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, settings, onSave, onClose }) => {
  const [localSettings, setLocalSettings] = useState<AppSettings>(settings);
  const [advancedOpen, setAdvancedOpen] = useState(false);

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

  const updateHeading = (key: keyof AppSettings['heading'], value: string | number | boolean) => {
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

  const updateHeader = (key: keyof AppSettings['header'], value: boolean | string) => {
    setLocalSettings(prev => ({
      ...prev,
      header: { ...prev.header, [key]: value },
    }));
  };

  const updateFooter = (key: keyof AppSettings['footer'], value: boolean | string) => {
    setLocalSettings(prev => ({
      ...prev,
      footer: { ...prev.footer, [key]: value },
    }));
  };

  const updateTitleLine = (key: keyof AppSettings['titleLine'], value: number) => {
    setLocalSettings(prev => ({
      ...prev,
      titleLine: { ...prev.titleLine, [key]: value },
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <style>{modalCSS}</style>

      <div className="modal-content" onClick={e => e.stopPropagation()}>
        {/* 标题栏 */}
        <div className="modal-header">
          <h2>设置</h2>
          <button className="modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* ====== 版头与版记 ====== */}
          <div className="settings-section">
            <div className="dual-card-row">
              {/* 版头 */}
              <div className="card">
                <div className="card-header">
                  <label className="card-checkbox">
                    <input
                      type="checkbox"
                      checked={localSettings.header.enabled}
                      onChange={e => updateHeader('enabled', e.target.checked)}
                    />
                    <span>启用版头</span>
                  </label>
                </div>
                {localSettings.header.enabled && (
                <div className="card-body">
                  <div className="form-group">
                    <label className="form-label">发文机关标志</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="如：国务院办公厅"
                      value={localSettings.header.orgName}
                      onChange={e => updateHeader('orgName', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">发文字号</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="如：国办发〔2024〕1号"
                      value={localSettings.header.docNumber}
                      onChange={e => updateHeader('docNumber', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">签发人</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="选填，上行文使用"
                      value={localSettings.header.signer}
                      onChange={e => updateHeader('signer', e.target.value)}
                    />
                  </div>
                </div>
                )}
              </div>

              {/* 版记 */}
              <div className="card">
                <div className="card-header">
                  <label className="card-checkbox">
                    <input
                      type="checkbox"
                      checked={localSettings.footer.enabled}
                      onChange={e => updateFooter('enabled', e.target.checked)}
                    />
                    <span>启用版记</span>
                  </label>
                </div>
                {localSettings.footer.enabled && (
                <div className="card-body">
                  <div className="form-group">
                    <label className="form-label">抄送</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="抄送机关"
                      value={localSettings.footer.cc}
                      onChange={e => updateFooter('cc', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">印发机关</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="如：国务院办公厅"
                      value={localSettings.footer.publisher}
                      onChange={e => updateFooter('publisher', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">印发日期</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="如：2024年1月1日"
                      value={localSettings.footer.publishDate}
                      onChange={e => updateFooter('publishDate', e.target.value)}
                    />
                  </div>
                </div>
                )}
              </div>
            </div>
          </div>

          {/* ====== 页面边距 ====== */}
          <div className="settings-section">
            <div className="section-title">页面边距</div>
            <div className="margin-row">
              <div className="form-group">
                <label className="form-label">上边距</label>
                <div className="input-with-unit">
                  <input
                    type="number"
                    className="form-input"
                    value={localSettings.page.topMargin}
                    onChange={e => updatePage('topMargin', Number(e.target.value))}
                    min={10}
                    max={50}
                    step={1}
                  />
                  <span className="input-unit">mm</span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">下边距</label>
                <div className="input-with-unit">
                  <input
                    type="number"
                    className="form-input"
                    value={localSettings.page.bottomMargin}
                    onChange={e => updatePage('bottomMargin', Number(e.target.value))}
                    min={10}
                    max={50}
                    step={1}
                  />
                  <span className="input-unit">mm</span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">左边距</label>
                <div className="input-with-unit">
                  <input
                    type="number"
                    className="form-input"
                    value={localSettings.page.leftMargin}
                    onChange={e => updatePage('leftMargin', Number(e.target.value))}
                    min={10}
                    max={50}
                    step={1}
                  />
                  <span className="input-unit">mm</span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">右边距</label>
                <div className="input-with-unit">
                  <input
                    type="number"
                    className="form-input"
                    value={localSettings.page.rightMargin}
                    onChange={e => updatePage('rightMargin', Number(e.target.value))}
                    min={10}
                    max={50}
                    step={1}
                  />
                  <span className="input-unit">mm</span>
                </div>
              </div>
            </div>
          </div>

          {/* ====== 公文标题 ====== */}
          <div className="settings-section">
            <div className="section-title">
              公文标题
              <Info size={14} className="info-icon" />
            </div>
            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label">字体</label>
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
                <label className="form-label">字号</label>
                <div className="font-size-input-wrap">
                  <input
                    type="number"
                    className="form-input"
                    value={localSettings.font.titleSize}
                    onChange={e => updateFont('titleSize', Number(e.target.value))}
                    min={8}
                    max={72}
                    step={0.5}
                  />
                  <span className="size-hint">{getSizeHint(localSettings.font.titleSize)}</span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">行距</label>
                <div className="input-with-unit">
                  <input
                    type="number"
                    className="form-input"
                    value={localSettings.titleLine.lineSpacing}
                    onChange={e => updateTitleLine('lineSpacing', Number(e.target.value))}
                    min={12}
                    max={60}
                    step={1}
                  />
                  <span className="input-unit">磅</span>
                </div>
              </div>
            </div>
          </div>

          {/* ====== 正文格式 ====== */}
          <div className="settings-section">
            <div className="section-title">正文格式</div>
            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label">行距（固定值）</label>
                <div className="input-with-unit">
                  <input
                    type="number"
                    className="form-input"
                    value={localSettings.paragraph.lineSpacing}
                    onChange={e => updateParagraph('lineSpacing', Number(e.target.value))}
                    min={12}
                    max={60}
                    step={1}
                  />
                  <span className="input-unit">磅</span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">首行缩进</label>
                <div className="input-with-unit">
                  <input
                    type="number"
                    className="form-input"
                    value={localSettings.paragraph.firstLineIndent}
                    onChange={e => updateParagraph('firstLineIndent', Number(e.target.value))}
                    min={0}
                    max={8}
                    step={1}
                  />
                  <span className="input-unit">字符</span>
                </div>
              </div>
            </div>
            <p className="form-hint">正文行距和首行缩进同时应用于一级标题、二级标题、三级标题、四级标题、附件说明和成文日期</p>
          </div>

          {/* ====== 特殊选项 ====== */}
          <div className="settings-section">
            <div className="section-title">特殊选项</div>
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
                  <div className="font-size-input-wrap">
                    <input
                      type="number"
                      className="form-input"
                      value={localSettings.special.pageNumberSize}
                      onChange={e => updateSpecial('pageNumberSize', Number(e.target.value))}
                      min={6}
                      max={36}
                      step={0.5}
                    />
                    <span className="size-hint">{getSizeHint(localSettings.special.pageNumberSize)}</span>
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

          {/* ====== 高级设置（可折叠） ====== */}
          <div className="settings-section">
            <div className="collapsible-header" onClick={() => setAdvancedOpen(!advancedOpen)}>
              <span className="section-title" style={{ border: 'none', padding: 0, marginBottom: 0 }}>
                高级设置
              </span>
              {advancedOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </div>
            <p className="form-hint" style={{ marginTop: '4px', marginBottom: '12px' }}>
              正文、一级、二级、三级标题统一在此配置中文字体、英数字体和字号
            </p>

            {advancedOpen && (
              <div className="advanced-content">
                {/* 正文 */}
                <div className="heading-config-block">
                  <div className="heading-config-title">正文</div>
                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">中文字体</label>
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
                      <label className="form-label">英数字体</label>
                      <select
                        className="form-select"
                        value={localSettings.font.bodyEnFont}
                        onChange={e => updateFont('bodyEnFont', e.target.value)}
                      >
                        {enFontOptions.map(f => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">字号</label>
                      <div className="font-size-input-wrap">
                        <input
                          type="number"
                          className="form-input"
                          value={localSettings.font.bodySize}
                          onChange={e => updateFont('bodySize', Number(e.target.value))}
                          min={8}
                          max={72}
                          step={0.5}
                        />
                        <span className="size-hint">{getSizeHint(localSettings.font.bodySize)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 一级标题 */}
                <div className="heading-config-block">
                  <div className="heading-config-title">一级标题</div>
                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">中文字体</label>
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
                      <label className="form-label">英数字体</label>
                      <select
                        className="form-select"
                        value={localSettings.heading.h1EnFont}
                        onChange={e => updateHeading('h1EnFont', e.target.value)}
                      >
                        {enFontOptions.map(f => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">字号</label>
                      <div className="font-size-input-wrap">
                        <input
                          type="number"
                          className="form-input"
                          value={localSettings.heading.h1Size}
                          onChange={e => updateHeading('h1Size', Number(e.target.value))}
                          min={8}
                          max={72}
                          step={0.5}
                        />
                        <span className="size-hint">{getSizeHint(localSettings.heading.h1Size)}</span>
                      </div>
                      <label className="heading-inline-checkbox">
                        <input
                          type="checkbox"
                          className="special-checkbox"
                          checked={localSettings.heading.h1FullLine}
                          onChange={e => updateHeading('h1FullLine', e.target.checked)}
                        />
                        <span className="special-label">整行标题格式</span>
                        <span title="勾选后整行使用标题字体排版；不勾选则仅序号部分使用标题字体"><HelpCircle size={14} className="help-icon" /></span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* 二级标题 */}
                <div className="heading-config-block">
                  <div className="heading-config-title">二级标题</div>
                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">中文字体</label>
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
                      <label className="form-label">英数字体</label>
                      <select
                        className="form-select"
                        value={localSettings.heading.h2EnFont}
                        onChange={e => updateHeading('h2EnFont', e.target.value)}
                      >
                        {enFontOptions.map(f => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">字号</label>
                      <div className="font-size-input-wrap">
                        <input
                          type="number"
                          className="form-input"
                          value={localSettings.heading.h2Size}
                          onChange={e => updateHeading('h2Size', Number(e.target.value))}
                          min={8}
                          max={72}
                          step={0.5}
                        />
                        <span className="size-hint">{getSizeHint(localSettings.heading.h2Size)}</span>
                      </div>
                      <label className="heading-inline-checkbox">
                        <input
                          type="checkbox"
                          className="special-checkbox"
                          checked={localSettings.heading.h2FullLine}
                          onChange={e => updateHeading('h2FullLine', e.target.checked)}
                        />
                        <span className="special-label">整行标题格式</span>
                        <span title="勾选后整行使用标题字体排版；不勾选则仅序号部分使用标题字体"><HelpCircle size={14} className="help-icon" /></span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* 三级标题 */}
                <div className="heading-config-block">
                  <div className="heading-config-title">三级标题</div>
                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">中文字体</label>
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
                      <label className="form-label">英数字体</label>
                      <select
                        className="form-select"
                        value={localSettings.heading.h3EnFont}
                        onChange={e => updateHeading('h3EnFont', e.target.value)}
                      >
                        {enFontOptions.map(f => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">字号</label>
                      <div className="font-size-input-wrap">
                        <input
                          type="number"
                          className="form-input"
                          value={localSettings.heading.h3Size}
                          onChange={e => updateHeading('h3Size', Number(e.target.value))}
                          min={8}
                          max={72}
                          step={0.5}
                        />
                        <span className="size-hint">{getSizeHint(localSettings.heading.h3Size)}</span>
                      </div>
                      <label className="heading-inline-checkbox">
                        <input
                          type="checkbox"
                          className="special-checkbox"
                          checked={localSettings.heading.h3FullLine}
                          onChange={e => updateHeading('h3FullLine', e.target.checked)}
                        />
                        <span className="special-label">整行标题格式</span>
                        <span title="勾选后整行使用标题字体排版；不勾选则仅序号部分使用标题字体"><HelpCircle size={14} className="help-icon" /></span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* 附件列表字体 */}
                <div className="heading-config-block">
                  <div className="heading-config-title">附件列表字体（正文中的附件1.2.3.）</div>
                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">中文字体</label>
                      <select
                        className="form-select"
                        value={localSettings.special.attachmentListFont}
                        onChange={e => updateSpecial('attachmentListFont', e.target.value)}
                      >
                        {fontOptions.map(f => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">英数字体</label>
                      <select
                        className="form-select"
                        value={localSettings.special.attachmentListEnFont}
                        onChange={e => updateSpecial('attachmentListEnFont', e.target.value)}
                      >
                        {enFontOptions.map(f => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">字号</label>
                      <div className="font-size-input-wrap">
                        <input
                          type="number"
                          className="form-input"
                          value={localSettings.special.attachmentListSize}
                          onChange={e => updateSpecial('attachmentListSize', Number(e.target.value))}
                          min={8}
                          max={72}
                          step={0.5}
                        />
                        <span className="size-hint">{getSizeHint(localSettings.special.attachmentListSize)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 底部按钮 */}
        <div className="modal-footer">
          <button className="btn btn-danger" onClick={handleReset}>
            <RotateCcw size={14} />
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

const modalCSS = `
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
    border-radius: 12px;
    width: 90%;
    max-width: 760px;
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
    padding: 16px 24px;
    border-bottom: 1px solid #E5DDD4;
    background: #FFFFFF;
    flex-shrink: 0;
  }
  .modal-header h2 {
    font-size: 17px;
    font-weight: 600;
    color: #1A1210;
    margin: 0;
  }
  .modal-close {
    background: none;
    border: none;
    color: #8A7A6E;
    cursor: pointer;
    padding: 4px;
    border-radius: 6px;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .modal-close:hover {
    background: #F0EBE6;
    color: #1A1210;
  }
  .modal-body {
    padding: 20px 24px;
    overflow-y: auto;
    flex: 1;
  }
  .modal-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 24px;
    border-top: 1px solid #E5DDD4;
    background: #FAFAF8;
    flex-shrink: 0;
  }

  /* 设置区块 */
  .settings-section {
    margin-bottom: 24px;
  }
  .settings-section:last-child {
    margin-bottom: 0;
  }
  .section-title {
    font-size: 14px;
    font-weight: 600;
    color: #1A1210;
    margin-bottom: 14px;
    display: flex;
    align-items: center;
    gap: 6px;
    padding-bottom: 8px;
    border-bottom: 1px solid #E8E2DA;
  }
  .info-icon {
    color: #8A7A6E;
    cursor: help;
  }

  /* 双卡片行（版头 & 版记） */
  .dual-card-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  .card {
    background: #F8F6F3;
    border: 1px solid #E8E2DA;
    border-radius: 8px;
    overflow: hidden;
  }
  .card-header {
    padding: 10px 14px;
    background: #F0ECE7;
    border-bottom: 1px solid #E8E2DA;
  }
  .card-checkbox {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 500;
    color: #2C1810;
    cursor: pointer;
  }
  .card-checkbox input[type="checkbox"] {
    width: 16px;
    height: 16px;
    accent-color: #C41E24;
    cursor: pointer;
  }
  .card-body {
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  /* 表单 */
  .form-group {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .form-label {
    font-size: 13px;
    font-weight: 500;
    color: #5A4A40;
  }
  .form-input, .form-select {
    padding: 7px 10px;
    border: 1px solid #D4C9B8;
    border-radius: 6px;
    font-size: 13px;
    background: #FFFFFF;
    color: #1A1210;
    transition: border-color 0.2s, box-shadow 0.2s;
    width: 100%;
  }
  .form-input:focus, .form-select:focus {
    outline: none;
    border-color: #C41E24;
    box-shadow: 0 0 0 2px rgba(196, 30, 36, 0.1);
  }
  .form-input:disabled, .form-select:disabled {
    background: #F0ECE7;
    color: #8A7A6E;
    cursor: not-allowed;
  }
  .form-select {
    cursor: pointer;
  }
  .form-hint {
    font-size: 12px;
    color: #8A7A6E;
    margin-top: 6px;
  }

  /* 输入框带单位 */
  .input-with-unit {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .input-with-unit .form-input {
    flex: 1;
  }
  .input-unit {
    font-size: 12px;
    color: #8A7A6E;
    white-space: nowrap;
    flex-shrink: 0;
  }

  /* 三列表单行 */
  .form-row-3 {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 12px;
  }

  /* 页面边距四列 */
  .margin-row {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr 1fr;
    gap: 12px;
  }

  /* 特殊选项网格 */
  .special-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .special-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 12px;
    background: #F8F6F3;
    border-radius: 6px;
    border: 1px solid #E8E2DA;
    cursor: pointer;
    transition: background 0.15s;
  }
  .special-item:hover {
    background: #F2EDE8;
  }
  .special-checkbox {
    width: 16px;
    height: 16px;
    cursor: pointer;
    accent-color: #C41E24;
    flex-shrink: 0;
  }
  .special-label {
    font-size: 13px;
    color: #2C1810;
    cursor: pointer;
    user-select: none;
    flex: 1;
  }
  .help-icon {
    color: #8A7A6E;
    cursor: help;
    margin-left: 2px;
    flex-shrink: 0;
  }
  .special-sub-options {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 12px;
    padding: 12px;
    background: #FFFBF5;
    border-radius: 8px;
    border: 1px solid #E8D5B8;
  }

  /* 可折叠面板 */
  .collapsible-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    user-select: none;
    padding: 2px 0;
    color: #5A4A40;
  }
  .collapsible-header:hover {
    color: #1A1210;
  }
  .advanced-content {
    margin-top: 12px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 16px;
    background: #F8F6F3;
    border: 1px solid #E8E2DA;
    border-radius: 8px;
  }
  .heading-config-block {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .heading-config-title {
    font-size: 13px;
    font-weight: 600;
    color: #2C1810;
    padding-bottom: 4px;
    border-bottom: 1px dashed #D4C9B8;
  }
  .heading-inline-checkbox {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 4px;
    cursor: pointer;
    font-size: 12px;
    color: #2C1810;
  }
  .heading-inline-checkbox .special-label {
    color: #2C1810;
  }

  /* 字号输入框 */
  .font-size-input-wrap {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .font-size-input-wrap .form-input {
    flex: 1;
    min-width: 0;
  }
  .size-hint {
    font-size: 12px;
    color: #8A7A6E;
    white-space: nowrap;
    flex-shrink: 0;
    min-width: 48px;
  }

  /* 按钮 */
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 16px;
    border-radius: 6px;
    font-size: 13px;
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
    background: #C41E24;
    color: white;
    border-color: #C41E24;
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
    background: rgba(196, 30, 36, 0.08);
  }

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes slideUp {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @media (max-width: 700px) {
    .dual-card-row {
      grid-template-columns: 1fr;
    }
    .form-row-3 {
      grid-template-columns: 1fr;
    }
    .margin-row {
      grid-template-columns: 1fr 1fr;
    }
  }
`;

export default SettingsModal;
