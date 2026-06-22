// ============================================================
// 公文自动排版工具 — 类型定义
// ============================================================

/** 公文结构元素类型 */
export type DocElementType =
  | 'title'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'paragraph'
  | 'addressee'
  | 'signature'
  | 'date'
  | 'attachment'
  | 'empty'
  | 'header'
  | 'footer';

/** 公文元素 */
export interface DocElement {
  type: DocElementType;
  content: string;
  level?: number;
  bold?: boolean;
}

/** 结构化公文 */
export interface ParsedDocument {
  title: string;
  addressee: string;
  elements: DocElement[];
  signature: string;
  date: string;
  attachments: string[];
  hasHeader: boolean;
  hasFooter: boolean;
}

/** A4 单页内容 */
export interface A4Page {
  elements: DocElement[];
  pageNumber: number;
}

/** 页面设置 */
export interface PageSettings {
  topMargin: number;
  bottomMargin: number;
  leftMargin: number;
  rightMargin: number;
}

/** 字体设置 */
export interface FontSettings {
  font: string;
  size: number;
  lineHeight: number;
}

/** 标题字体设置 */
export interface HeadingSettings {
  h1: string;
  h1Size: number;
  h2: string;
  h2Size: number;
  h3: string;
  h3Size: number;
}

/** 特殊选项设置 */
export interface SpecialOptions {
  boldFirstSentence: boolean;
  boldH1: boolean;
  boldH2: boolean;
  boldH3: boolean;
  addSeal: boolean;
  addPageNumber: boolean;
  pageNumberFont: string;
  pageNumberSize: number;
  pageNumberStyle: 'single-right' | 'single-left' | 'odd-right-even-left' | 'center';
}

/** 段落设置 */
export interface ParagraphSettings {
  lineSpacing: number;      // 行间距（pt，固定值）
  firstLineIndent: number;  // 首行缩进字符数
}

/** 完整设置配置 */
export interface AppSettings {
  page: PageSettings;
  font: {
    title: string;
    titleSize: number;
    body: string;
    bodySize: number;
  };
  heading: HeadingSettings;
  special: SpecialOptions;
  paragraph: ParagraphSettings;
}

/** 应用状态 */
export interface AppState {
  rawText: string;
  settings: AppSettings;
  showSettings: boolean;
  showNotice: boolean;
  isProcessing: boolean;
}

/** 导出限制信息 */
export interface ExportLimit {
  maxPages: number;
  currentPages: number;
}
