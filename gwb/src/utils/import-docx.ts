// ============================================================
// Word 文档导入
// 使用 mammoth 库读取 .docx 文件内容
// ============================================================

import mammoth from 'mammoth';

/** 从 .docx 文件提取纯文本 */
export async function extractTextFromDocx(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

/** 从 .txt 文件读取文本 */
export async function extractTextFromTxt(file: File): Promise<string> {
  const text = await file.text();
  return text;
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
