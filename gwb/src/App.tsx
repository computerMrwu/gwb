import { useState, useEffect, useCallback, useRef } from 'react';
import Toolbar from './components/Toolbar';
import Editor from './components/Editor';
import Preview from './components/Preview';
import SettingsModal from './components/SettingsModal';
import FirstVisitNotice from './components/FirstVisitNotice';
import ConfirmDialog from './components/ConfirmDialog';
import { parseDocument } from './utils/parser';
import { smartPunctuationConvert } from './utils/punctuate';
import { paginate } from './utils/paginate';
import { generateDocx, downloadBlob } from './utils/export-docx';
import { importDocument } from './utils/import-docx';
import type { AppSettings, AppState, ParsedDocument, A4Page as A4PageType } from './types';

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

const STORAGE_KEY_SETTINGS = 'gwb_settings';
const STORAGE_KEY_NOTICE = 'gwb_notice_dismissed';

/** 深度合并对象，用 defaults 补全 parsed 中缺失的字段 */
function deepMerge(defaults: Record<string, any>, parsed: Record<string, any>): Record<string, any> {
  const result = { ...defaults };
  for (const key of Object.keys(defaults)) {
    const dVal = defaults[key];
    const pVal = parsed[key];
    if (pVal === undefined) continue;
    if (typeof dVal === 'object' && dVal !== null && !Array.isArray(dVal)) {
      result[key] = deepMerge(dVal, pVal);
    } else {
      result[key] = pVal;
    }
  }
  return result;
}

const sampleText = `关于进一步加强公文格式规范管理的通知

各科室、各部门：

为进一步规范公文格式，提高公文质量，根据《党政机关公文处理工作条例》和《党政机关公文格式》（GB/T 9704-2012）要求，现就有关事项通知如下：

一、公文用纸及排版要求

（一）公文用纸一般采用国际标准A4型（210mm×297mm），左侧装订。

（二）排版规格：正文使用3号仿宋体字，一般每面排22行，每行排28个字，并撑满版心。特定情况可以作适当调整。

二、公文格式要素

（一）版头部分

版头包括份号、密级和保密期限、紧急程度、发文机关标志、发文字号、签发人等要素。

（二）主体部分

主体包括标题、主送机关、正文、附件说明、发文机关署名、成文日期、印章、附注、附件等要素。

（三）版记部分

版记包括抄送机关、印发机关和印发日期等要素。

三、其他要求

（一）标题一般用2号小标宋体字，编排于红色分隔线下空二行位置，分一行或多行居中排布。

（二）主送机关编排于标题下空一行位置，居左顶格，回行时仍顶格，最后一个机关名称后标全角冒号。

（三）正文结构层次序数依次可以用"一、""（一）""1.""（1）"标注。

附件：1.公文格式示例
　　　2.排版规范说明

XX办公室
2024年1月15日`;

function App() {
  const [state, setState] = useState<AppState>({
    rawText: sampleText,
    settings: defaultSettings,
    showSettings: false,
    showNotice: false,
    isProcessing: false,
  });

  const [parsedDoc, setParsedDoc] = useState<ParsedDocument | null>(null);
  const [pages, setPages] = useState<A4PageType[]>([]);
  const [wordCount, setWordCount] = useState(0);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleToolbarImport = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  // Load settings and notice state from localStorage
  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (savedSettings) {
        // 深度合并：确保旧版 localStorage 数据补全缺失字段
        const parsed = JSON.parse(savedSettings);
        const merged = deepMerge(defaultSettings, parsed) as AppSettings;
        setState(prev => ({ ...prev, settings: merged }));
      }
      const noticeDismissed = localStorage.getItem(STORAGE_KEY_NOTICE);
      if (!noticeDismissed) {
        setState(prev => ({ ...prev, showNotice: true }));
      }
    } catch {
      // ignore
    }
  }, []);

  // Parse and paginate when text or settings change
  useEffect(() => {
    const converted = smartPunctuationConvert(state.rawText);
    const doc = parseDocument(converted);
    setParsedDoc(doc);
    setWordCount(converted.replace(/\s/g, '').length);

    const paginated = paginate(doc, state.settings);
    setPages(paginated);
  }, [state.rawText, state.settings]);

  const handleTextChange = useCallback((text: string) => {
    setState(prev => ({ ...prev, rawText: text }));
  }, []);

  const handleSettingsSave = useCallback((settings: AppSettings) => {
    setState(prev => ({ ...prev, settings }));
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  }, []);

  const handleImport = useCallback(async (file: File) => {
    setState(prev => ({ ...prev, isProcessing: true }));
    try {
      const text = await importDocument(file);
      setState(prev => ({ ...prev, rawText: text, isProcessing: false }));
    } catch (err) {
      alert('导入失败：' + (err instanceof Error ? err.message : '未知错误'));
      setState(prev => ({ ...prev, isProcessing: false }));
    }
  }, []);

  const handleExport = useCallback(async () => {
    if (!parsedDoc) return;
    setState(prev => ({ ...prev, isProcessing: true }));
    try {
      const blob = await generateDocx(parsedDoc, state.settings);
      // 使用文档标题作为导出文件名，剔除非法字符
      const fileName = (parsedDoc.title || '公文')
        .replace(/\[(?:TABLE|IMAGE)_REF_\d+\]/g, '')
        .replace(/[\\/:*?"<>|]/g, '')
        .trim()
        .substring(0, 100) + '.docx';
      downloadBlob(blob, fileName);
    } catch (err) {
      alert('导出失败：' + (err instanceof Error ? err.message : '未知错误'));
    } finally {
      setState(prev => ({ ...prev, isProcessing: false }));
    }
  }, [parsedDoc, state.settings]);

  const handleClear = useCallback(() => {
    setShowClearConfirm(true);
  }, []);

  const handleConfirmClear = useCallback(() => {
    setState(prev => ({ ...prev, rawText: '' }));
    setShowClearConfirm(false);
  }, []);

  const handleCancelClear = useCallback(() => {
    setShowClearConfirm(false);
  }, []);

  const handleCloseNotice = useCallback(() => {
    setState(prev => ({ ...prev, showNotice: false }));
  }, []);

  const handleDontShowAgain = useCallback(() => {
    localStorage.setItem(STORAGE_KEY_NOTICE, 'true');
    setState(prev => ({ ...prev, showNotice: false }));
  }, []);

  return (
    <div className="app">
      <style>{`
        .app {
          height: 100vh;
          display: flex;
          flex-direction: column;
          background: var(--bg);
          overflow: hidden;
        }
        .app-main {
          flex: 1;
          display: flex;
          overflow: hidden;
          height: calc(100vh - 64px);
        }
        .app-editor-panel {
          width: 45%;
          min-width: 360px;
          max-width: 600px;
          display: flex;
          flex-direction: column;
          border-right: 1px solid var(--border);
          background: var(--surface);
        }
        .app-preview-panel {
          flex: 1;
          display: flex;
          flex-direction: column;
          background: var(--bg);
          overflow: hidden;
        }
        .processing-overlay {
          position: fixed;
          inset: 0;
          background: rgba(255,255,255,0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2000;
          backdrop-filter: blur(4px);
        }
        .processing-spinner {
          width: 48px;
          height: 48px;
          border: 3px solid var(--border);
          border-top-color: var(--primary);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        .processing-text {
          margin-top: 16px;
          color: var(--text-secondary);
          font-size: 14px;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @media (max-width: 900px) {
          .app-main {
            flex-direction: column;
            height: auto;
          }
          .app-editor-panel {
            width: 100%;
            max-width: none;
            min-width: auto;
            border-right: none;
            border-bottom: 1px solid var(--border);
            height: 50vh;
          }
          .app-preview-panel {
            height: 50vh;
          }
        }
      `}</style>

      <Toolbar
        onSettings={() => setState(prev => ({ ...prev, showSettings: true }))}
        onImport={handleToolbarImport}
        onExport={handleExport}
        onClear={handleClear}
        onShowNotice={() => setState(prev => ({ ...prev, showNotice: true }))}
        canExport={!!state.rawText.trim()}
        wordCount={wordCount}
        pageCount={pages.length}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".docx,.doc,.txt"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleImport(file);
          e.target.value = '';
        }}
      />

      <main className="app-main">
        <div className="app-editor-panel">
          <Editor
            value={state.rawText}
            onChange={handleTextChange}
            onImport={handleImport}
            placeholder="在此输入或粘贴公文内容，支持直接拖拽 Word/txt 文件到此处..."
          />
        </div>
        <div className="app-preview-panel">
          <Preview
            pages={pages}
            settings={state.settings}
            pageCount={pages.length}
          />
        </div>
      </main>

      <SettingsModal
        isOpen={state.showSettings}
        settings={state.settings}
        onSave={handleSettingsSave}
        onClose={() => setState(prev => ({ ...prev, showSettings: false }))}
      />

      <FirstVisitNotice
        isOpen={state.showNotice}
        onClose={handleCloseNotice}
        onDontShowAgain={handleDontShowAgain}
      />

      <ConfirmDialog
        isOpen={showClearConfirm}
        title="清空确认"
        message="确定要清空所有内容吗？此操作不可撤销。"
        confirmText="确定清空"
        cancelText="取消"
        onConfirm={handleConfirmClear}
        onCancel={handleCancelClear}
      />

      {state.isProcessing && (
        <div className="processing-overlay">
          <div style={{ textAlign: 'center' }}>
            <div className="processing-spinner" />
            <div className="processing-text">处理中...</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
