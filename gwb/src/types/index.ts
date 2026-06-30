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
  | 'table'
  | 'image'
  | 'empty'
  | 'header'
  | 'footer';

/** 公文元素 */
export interface DocElement {
  type: DocElementType;
  content: string;
  level?: number;
  bold?: boolean;
  tableIndex?: number;
  imageIndex?: number;
}

/** 结构化公文 */
export interface ParsedDocument {
  title: string;
  addressee: string;
  hasAddressee: boolean;    // 是否存在主送机关（控制首段缩进）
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
  h1EnFont: string;
  h1Size: number;
  h1FullLine: boolean;       // 一级标题整行标题格式（true = 整行，false = 首句标题格式）
  h2: string;
  h2EnFont: string;
  h2Size: number;
  h2FullLine: boolean;       // 二级标题整行标题格式
  h3: string;
  h3EnFont: string;
  h3Size: number;
  h3FullLine: boolean;       // 三级标题整行标题格式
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
  attachmentLabelFont: string;      // 附件标签字体，默认 '黑体'
  attachmentLabelEnFont: string;   // 附件标签英文字体，默认 'Times New Roman'
  attachmentLabelSize: number;      // 附件标签字号，默认 16（三号）
  attachmentListFont: string;       // 附件列表字体，默认 '方正黑体_GBK'
  attachmentListEnFont: string;    // 附件列表英文字体，默认 'Times New Roman'
  attachmentListSize: number;       // 附件列表字号，默认 16（三号）
}

/** 段落设置 */
export interface ParagraphSettings {
  lineSpacing: number;      // 行间距（pt，固定值）
  firstLineIndent: number;  // 首行缩进字符数
}

/** 版头设置 */
export interface HeaderSettings {
  enabled: boolean;
  orgName: string;       // 发文机关标志
  docNumber: string;     // 发文字号
  signer: string;        // 签发人
}

/** 版记设置 */
export interface FooterSettings {
  enabled: boolean;
  cc: string;            // 抄送机关
  publisher: string;     // 印发机关
  publishDate: string;   // 印发日期
}

/** 标题行距设置 */
export interface TitleLineSettings {
  lineSpacing: number;   // 标题行距（磅）
}

/** 完整设置配置 */
export interface AppSettings {
  page: PageSettings;
  font: {
    title: string;
    titleSize: number;
    body: string;
    bodySize: number;
    bodyEnFont: string;
  };
  heading: HeadingSettings;
  special: SpecialOptions;
  paragraph: ParagraphSettings;
  header: HeaderSettings;
  footer: FooterSettings;
  titleLine: TitleLineSettings;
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
