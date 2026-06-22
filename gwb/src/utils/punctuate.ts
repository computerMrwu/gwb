// ============================================================
// 标点转换：英文标点 → 中文标点（半角 → 全角）
// ============================================================

const PUNCTUATION_MAP: Record<string, string> = {
  ',': '\uFF0C',
  '.': '\u3002',
  '!': '\uFF01',
  '?': '\uFF1F',
  ':': '\uFF1A',
  ';': '\uFF1B',
  '(': '\uFF08',
  ')': '\uFF09',
  '[': '\uFF3B',
  ']': '\uFF3D',
  '{': '\uFF5B',
  '}': '\uFF5D',
  '<': '\u300A',
  '>': '\u300B',
  '"': '\u201C',
  "'": '\u2018',
  '`': '\uFF40',
  '~': '\uFF5E',
  '@': '\uFF20',
  '#': '\uFF03',
  '$': '\uFF04',
  '%': '\uFF05',
  '^': '\uFF3E',
  '&': '\uFF06',
  '*': '\uFF0A',
  '-': '\uFF0D',
  '_': '\uFF3F',
  '=': '\uFF1D',
  '+': '\uFF0B',
  '\\': '\uFF3C',
  '|': '\uFF5C',
  '/': '\uFF0F',
};

/** 将文本中的英文标点转换为中文标点 */
export function convertToChinesePunctuation(text: string): string {
  let result = text;
  for (const [half, full] of Object.entries(PUNCTUATION_MAP)) {
    result = result.split(half).join(full);
  }
  return result;
}

/** 智能标点转换：保留数字和小数点中的英文标点 */
export function smartPunctuationConvert(text: string): string {
  // 先保护数字中的小数点
  const protectedNumbers: string[] = [];
  let protectedText = text.replace(/\d+\.\d+/g, (match) => {
    protectedNumbers.push(match);
    return `__NUM${protectedNumbers.length - 1}__`;
  });

  // 转换标点
  protectedText = convertToChinesePunctuation(protectedText);

  // 恢复数字
  return protectedText.replace(/__NUM(\d+)__/g, (_, index) => {
    return protectedNumbers[parseInt(index, 10)];
  });
}
