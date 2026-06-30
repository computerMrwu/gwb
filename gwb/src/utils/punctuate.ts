// ============================================================
// 标点转换：英文标点 → 中文标点（半角 → 全角）
// 参照 gwpb100.cn 的实现，只转换中文排版中需要的标点
// ============================================================

/**
 * 智能引号转换：配对处理 "" 和 ''
 * 奇数位置 → 左引号，偶数位置 → 右引号
 */
function convertQuotes(text: string): string {
  let result = '';
  let doubleOpen = false;
  let singleOpen = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      result += doubleOpen ? '\u201D' : '\u201C'; // " → " / "
      doubleOpen = !doubleOpen;
    } else if (ch === "'") {
      result += singleOpen ? '\u2019' : '\u2018'; // ' → ' / '
      singleOpen = !singleOpen;
    } else {
      result += ch;
    }
  }
  return result;
}

/**
 * 基础标点转换（参照 gwpb100.cn）
 * 只转换中文排版中 7 种基础标点：
 * 逗号、句号（中文环境下）、冒号、分号、括号、问号、感叹号
 */
function convertBasicPunctuation(text: string): string {
  let result = text;

  // 引号配对
  result = convertQuotes(result);

  // 逗号 → 全角逗号
  result = result.split(',').join('\uFF0C');

  // 句号 → 全角句号（仅当前面是中文环境时）
  // 中文环境：中文字符、中文标点、全角字符
  result = result.replace(/([\u4e00-\u9fff\u3000-\u303f\uff00-\uffef])\./g, '$1\u3002');

  // 冒号 → 全角冒号
  result = result.split(':').join('\uFF1A');

  // 分号 → 全角分号
  result = result.split(';').join('\uFF1B');

  // 括号 → 全角括号
  result = result.split('(').join('\uFF08');
  result = result.split(')').join('\uFF09');

  // 问号 → 全角问号
  result = result.split('?').join('\uFF1F');

  // 感叹号 → 全角感叹号
  result = result.split('!').join('\uFF01');

  return result;
}

/**
 * 智能标点转换主函数
 * 在转换前先保护不应被转换的内容：
 * - 标准号格式（GB/T 9704-2012 等）
 * - 小数点（3.14 等）
 * - 序号格式（1. 2. 3.）
 * - 表格标记区域 [TABLE_START]...[TABLE_END] 内的 \t 和换行
 * - 表格、图片引用标记 [TABLE_REF_N] / [IMAGE_REF_N]
 */
export function smartPunctuationConvert(text: string): string {
  // 使用空字符作为保护标记边界（不会被标点转换影响）
  const NUM_TAG = '\x00NUM';
  const SER_TAG = '\x00SER';
  const STD_TAG = '\x00STD';
  const TABLE_TAG = '\x00TABLE';
  const REF_TAG = '\x00REF';

  // 0. 保护表格标记区域：保留 [TABLE_START]...[TABLE_END] 内的 \t 和换行结构
  const protectedTables: string[] = [];
  let protectedText = text.replace(/\[TABLE_START\][\s\S]*?\[TABLE_END\]/g, (match) => {
    protectedTables.push(match);
    return `${TABLE_TAG}${protectedTables.length - 1}\x00`;
  });

  // 0.1 保护表格、图片引用标记：避免括号被全角化
  const protectedRefs: string[] = [];
  protectedText = protectedText.replace(/\[(?:TABLE|IMAGE)_REF_\d+\]/g, (match) => {
    protectedRefs.push(match);
    return `${REF_TAG}${protectedRefs.length - 1}\x00`;
  });

  // 1. 保护标准号格式：GB/T 9704-2012、ISO 9001、HJ/T 2.2 等
  const protectedStandards: string[] = [];
  protectedText = protectedText.replace(/[A-Z]{1,6}\/T\s?\d[\d.\-]*/g, (match) => {
    protectedStandards.push(match);
    return `${STD_TAG}${protectedStandards.length - 1}\x00`;
  });

  // 2. 保护小数点：3.14、0.5 等
  const protectedNumbers: string[] = [];
  protectedText = protectedText.replace(/\d+\.\d+/g, (match) => {
    protectedNumbers.push(match);
    return `${NUM_TAG}${protectedNumbers.length - 1}\x00`;
  });

  // 3. 保护序号格式：1. 2. 3. 和 1、2、3、
  const protectedSerials: string[] = [];
  protectedText = protectedText.replace(/(\d+)[.、]/g, (match) => {
    protectedSerials.push(match);
    return `${SER_TAG}${protectedSerials.length - 1}\x00`;
  });

  // 4. 执行标点转换
  protectedText = convertBasicPunctuation(protectedText);

  // 5. 恢复保护内容（按逆序，避免标记冲突）
  protectedText = protectedText.replace(new RegExp(`${SER_TAG}(\\d+)\\x00`, 'g'), (_, index) => {
    return protectedSerials[parseInt(index, 10)];
  });

  protectedText = protectedText.replace(new RegExp(`${NUM_TAG}(\\d+)\\x00`, 'g'), (_, index) => {
    return protectedNumbers[parseInt(index, 10)];
  });

  protectedText = protectedText.replace(new RegExp(`${STD_TAG}(\\d+)\\x00`, 'g'), (_, index) => {
    return protectedStandards[parseInt(index, 10)];
  });

  // 6. 恢复表格标记区域
  protectedText = protectedText.replace(new RegExp(`${TABLE_TAG}(\\d+)\\x00`, 'g'), (_, index) => {
    return protectedTables[parseInt(index, 10)];
  });

  // 7. 恢复表格、图片引用标记
  protectedText = protectedText.replace(new RegExp(`${REF_TAG}(\\d+)\\x00`, 'g'), (_, index) => {
    return protectedRefs[parseInt(index, 10)];
  });

  // 8. 清理可能残留的空字符
  protectedText = protectedText.replace(/\x00/g, '');

  return protectedText;
}

/** 保留导出供测试使用 */
export { convertBasicPunctuation, convertQuotes };
