// ============================================================
// Word 文档导入
// 使用 mammoth 库读取 .docx 文件内容
// 保留表格内容，以文本形式输出到对应位置
// ============================================================

import mammoth from 'mammoth';

/** 从 .docx 文件提取纯文本，保留表格 */
export async function extractTextFromDocx(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  
  // 使用 mammoth 的 convertToHtml 获取表格结构
  const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
  const html = htmlResult.value;
  
  // 将 HTML 中的表格转换为文本格式
  let text = htmlToTextWithTables(html);

  // 合并相邻的表格标记：mammoth 可能将一个大表格拆分为多个 <table>
  text = mergeAdjacentTables(text);

  // 清理多余空行
  text = text.replace(/\n{3,}/g, '\n\n').trim();

  return text;
}

/** 将 HTML 转换为文本，保留表格结构 */
function htmlToTextWithTables(html: string): string {
  // 临时创建一个 DOM 解析器
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  let result = '';
  
  // 遍历所有顶级元素
  const body = doc.body;
  for (let i = 0; i < body.childNodes.length; i++) {
    const node = body.childNodes[i];
    result += processNode(node);
  }
  
  return result;
}

/** 递归处理 DOM 节点 */
function processNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent || '';
  }
  
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }
  
  const element = node as Element;
  const tagName = element.tagName.toLowerCase();
  
  // 处理表格
  if (tagName === 'table') {
    return processTable(element);
  }
  
  // 处理段落
  if (tagName === 'p') {
    const text = processChildren(element);
    return text ? text + '\n' : '\n';
  }
  
  // 处理 div
  if (tagName === 'div') {
    return processChildren(element) + '\n';
  }
  
  // 处理换行
  if (tagName === 'br') {
    return '\n';
  }
  
  // 处理标题
  if (/^h[1-6]$/.test(tagName)) {
    return processChildren(element) + '\n';
  }
  
  // 其他元素递归处理子节点
  return processChildren(element);
}

/** 处理表格元素 */
function processTable(table: Element): string {
  const rows: string[] = [];
  const trs = table.querySelectorAll('tr');
  
  for (const tr of trs) {
    const cells: string[] = [];
    const tds = tr.querySelectorAll('td, th');
    
    for (const td of tds) {
      const cellText = processChildren(td).trim();
      cells.push(cellText);
    }
    
    if (cells.length > 0) {
      rows.push(cells.join('\t'));
    }
  }
  
  // 表格用 [TABLE] 标记包裹
  if (rows.length === 0) return '';
  
  return '\n[TABLE_START]\n' + rows.join('\n') + '\n[TABLE_END]\n';
}

/** 处理子节点 */
function processChildren(element: Element): string {
  let text = '';
  for (let i = 0; i < element.childNodes.length; i++) {
    text += processNode(element.childNodes[i]);
  }
  return text;
}

/** 从 .txt 文件读取文本 */
export async function extractTextFromTxt(file: File): Promise<string> {
  const text = await file.text();
  return text;
}

/**
 * 合并相邻的表格标记
 * mammoth 对某些 Word 表格可能输出多个相邻的 <table>，需要合并为一个完整表格
 * 同时清理没有内容的空表格标记
 */
function mergeAdjacentTables(text: string): string {
  const lines = text.split('\n');
  const result: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (trimmed === '[TABLE_START]') {
      const tableContents: string[] = [];
      i++; // 跳过 [TABLE_START]

      // 收集当前表格内容
      while (i < lines.length && lines[i].trim() !== '[TABLE_END]') {
        tableContents.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++; // 跳过 [TABLE_END]

      // 检查后面是否紧跟着另一个 [TABLE_START]（中间最多允许2个空行）
      let emptyLinesBetween = 0;
      while (i < lines.length && emptyLinesBetween <= 2) {
        const nextTrimmed = lines[i].trim();
        if (nextTrimmed === '') {
          emptyLinesBetween++;
          i++;
        } else if (nextTrimmed === '[TABLE_START]') {
          // 发现相邻表格，合并内容
          i++; // 跳过下一个 [TABLE_START]
          while (i < lines.length && lines[i].trim() !== '[TABLE_END]') {
            tableContents.push(lines[i]);
            i++;
          }
          if (i < lines.length) i++; // 跳过 [TABLE_END]
          emptyLinesBetween = 0; // 重置计数，继续检查下一个
        } else {
          // 不是空行也不是表格开始，回退
          i -= emptyLinesBetween;
          break;
        }
      }

      // 过滤掉空内容行，只保留有实质内容的行
      const validRows = tableContents.filter(row => row.trim().length > 0);
      if (validRows.length > 0) {
        result.push('[TABLE_START]');
        result.push(...validRows);
        result.push('[TABLE_END]');
      }
    } else {
      result.push(lines[i]);
      i++;
    }
  }

  return result.join('\n');
}

/** 通用导入：根据文件类型自动选择方法 */
export async function importDocument(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase();

  if (ext === 'docx') {
    return extractTextFromDocx(file);
  } else if (ext === 'txt') {
    return extractTextFromTxt(file);
  } else {
    throw new Error(`不支持的文件格式: .${ext}，请上传 .docx 或 .txt 文件`);
  }
}
