// 最简测试：用项目代码实际跑一遍完整流程
const mammoth = require('mammoth');
const fs = require('fs');

const file1 = 'c:/Users/admin/.trae-cn/attachments/6a33626aa48814786a696b55/0cc24d69-3b87-4613-b1e5-5996a66bdd6e_a2a36873-3e8e-4988-975d-1a8f5875a227_附件1.docx';

async function test() {
  // 1. 模拟 extractTextFromDocx
  const arrayBuffer = fs.readFileSync(file1);
  const htmlResult = await mammoth.convertToHtml({ buffer: arrayBuffer });
  const html = htmlResult.value;
  
  // 使用浏览器环境完全一致的 DOMParser
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM(html);
  const doc = dom.window.document;
  
  function processNode(node) {
    if (node.nodeType === 3) return node.textContent || '';
    if (node.nodeType !== 1) return '';
    const tag = node.tagName.toLowerCase();
    if (tag === 'table') return processTable(node);
    if (tag === 'p') { const t = processChildren(node); return t ? t + '\n' : '\n'; }
    if (tag === 'div') return processChildren(node) + '\n';
    if (tag === 'br') return '\n';
    if (/^h[1-6]$/.test(tag)) return processChildren(node) + '\n';
    return processChildren(node);
  }
  function processChildren(el) {
    let t = '';
    for (let i = 0; i < el.childNodes.length; i++) t += processNode(el.childNodes[i]);
    return t;
  }
  function processTable(table) {
    const rows = [];
    for (const tr of table.querySelectorAll('tr')) {
      const cells = [];
      for (const td of tr.querySelectorAll('td, th')) {
        cells.push(processChildren(td).trim());
      }
      if (cells.length > 0) rows.push(cells.join('\t'));
    }
    if (rows.length === 0) return '';
    return '\n[TABLE_START]\n' + rows.join('\n') + '\n[TABLE_END]\n';
  }
  
  let text = '';
  for (let i = 0; i < doc.body.childNodes.length; i++) {
    text += processNode(doc.body.childNodes[i]);
  }

  // 2. mergeAdjacentTables
  function mergeAdjacentTables(text) {
    const lines = text.split('\n');
    const result = [];
    let i = 0;
    while (i < lines.length) {
      const trimmed = lines[i].trim();
      if (trimmed === '[TABLE_START]') {
        const tableContents = [];
        i++;
        while (i < lines.length && lines[i].trim() !== '[TABLE_END]') {
          tableContents.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++;
        let emptyLinesBetween = 0;
        while (i < lines.length && emptyLinesBetween <= 2) {
          const nextTrimmed = lines[i].trim();
          if (nextTrimmed === '') { emptyLinesBetween++; i++; }
          else if (nextTrimmed === '[TABLE_START]') {
            i++;
            while (i < lines.length && lines[i].trim() !== '[TABLE_END]') { tableContents.push(lines[i]); i++; }
            if (i < lines.length) i++;
            emptyLinesBetween = 0;
          } else { i -= emptyLinesBetween; break; }
        }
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
  
  text = mergeAdjacentTables(text);
  text = text.replace(/\n{3,}/g, '\n\n').trim();

  console.log('导入后文本长度:', text.length);
  console.log('包含 [TABLE_START]:', text.includes('[TABLE_START]'));
  console.log('包含 [TABLE_END]:', text.includes('[TABLE_END]'));

  // 3. smartPunctuationConvert - 检查保护正则是否匹配
  const TABLE_TAG = '\x00TABLE';
  const protectedTables = [];
  let result = text;
  
  // 这是 punctuate.ts 中的正则
  const beforeReplace = result;
  result = result.replace(/\[TABLE_START\][\s\S]*?\[TABLE_END\]/g, (match) => {
    protectedTables.push(match);
    return `${TABLE_TAG}${protectedTables.length - 1}\x00`;
  });
  
  console.log('\n=== smartPunctuationConvert 表格保护 ===');
  console.log('替换前长度:', beforeReplace.length);
  console.log('替换后长度:', result.length);
  console.log('保护的表格数量:', protectedTables.length);
  console.log('替换后包含 [TABLE_START]:', result.includes('[TABLE_START]'));
  console.log('替换后包含 \\x00TABLE:', result.includes('\x00TABLE'));
  
  if (protectedTables.length > 0) {
    console.log('\n保护的表格内容（前300字符）:');
    console.log(protectedTables[0].substring(0, 300));
    
    // 检查 \t 数量
    console.log('表格内 \\t 数量:', (protectedTables[0].match(/\t/g) || []).length);
  } else {
    console.log('\n!!! 警告：没有表格被保护 !!!');
    // 手动检查 [TABLE_START] 在文本中的位置
    const startIdx = text.indexOf('[TABLE_START]');
    const endIdx = text.indexOf('[TABLE_END]');
    console.log('[TABLE_START] 位置:', startIdx);
    console.log('[TABLE_END] 位置:', endIdx);
    if (startIdx >= 0 && endIdx >= 0) {
      console.log('中间内容:', text.substring(startIdx, endIdx + 12).substring(0, 200));
    }
  }
  
  // 4. parseDocument 模拟
  const converted = smartPunctuationConvertFull(text);
  const lines = converted.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  
  const bodyLines = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '[TABLE_START]') {
      const tableLines = [];
      i++;
      while (i < lines.length && lines[i].trim() !== '[TABLE_END]') {
        tableLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && lines[i].trim() === '[TABLE_END]') i++;
      bodyLines.push('[TABLE]' + tableLines.join('\n'));
      continue;
    }
    bodyLines.push(line);
    i++;
  }
  
  console.log('\n=== parseDocument 后 ===');
  const tableElements = bodyLines.filter(l => l.startsWith('[TABLE]'));
  console.log('[TABLE] 元素数量:', tableElements.length);
  tableElements.forEach((el, idx) => {
    const content = el.slice(7);
    const rows = content.split('\n').filter(r => r.trim().length > 0);
    console.log(`[TABLE] ${idx+1}: ${rows.length}行, 含\\t: ${content.includes('\t')}`);
  });

  // 如果没有 [TABLE] 元素，输出所有 bodyLines 供排查
  if (tableElements.length === 0) {
    console.log('\n!!! 没有 [TABLE] 元素，bodyLines 内容如下:');
    bodyLines.forEach((l, i) => console.log(`  ${i}: ${l.substring(0, 100)}`));
  }
}

function smartPunctuationConvertFull(text) {
  const TABLE_TAG = '\x00TABLE';
  const NUM_TAG = '\x00NUM';
  const SER_TAG = '\x00SER';
  const STD_TAG = '\x00STD';

  const protectedTables = [];
  const protectedStandards = [];
  const protectedNumbers = [];
  const protectedSerials = [];

  let result = text;
  
  result = result.replace(/\[TABLE_START\][\s\S]*?\[TABLE_END\]/g, (match) => {
    protectedTables.push(match);
    return `${TABLE_TAG}${protectedTables.length - 1}\x00`;
  });

  result = result.replace(/[A-Z]{1,6}\/T\s?\d[\d.\-]*/g, (match) => {
    protectedStandards.push(match);
    return `${STD_TAG}${protectedStandards.length - 1}\x00`;
  });

  result = result.replace(/\d+\.\d+/g, (match) => {
    protectedNumbers.push(match);
    return `${NUM_TAG}${protectedNumbers.length - 1}\x00`;
  });

  result = result.replace(/(\d+)[.、]/g, (match) => {
    protectedSerials.push(match);
    return `${SER_TAG}${protectedSerials.length - 1}\x00`;
  });

  // 基础标点转换
  result = result.replace(/,/g, '\uFF0C');
  result = result.replace(/:([^\/])/g, '\uFF1A$1');
  result = result.replace(/;/g, '\uFF1B');
  result = result.replace(/\(/g, '\uFF08');
  result = result.replace(/\)/g, '\uFF09');
  result = result.replace(/\?/g, '\uFF1F');
  result = result.replace(/!/g, '\uFF01');

  // 恢复
  result = result.replace(new RegExp(`${SER_TAG}(\\d+)\\x00`, 'g'), (_, idx) => protectedSerials[parseInt(idx, 10)]);
  result = result.replace(new RegExp(`${NUM_TAG}(\\d+)\\x00`, 'g'), (_, idx) => protectedNumbers[parseInt(idx, 10)]);
  result = result.replace(new RegExp(`${STD_TAG}(\\d+)\\x00`, 'g'), (_, idx) => protectedStandards[parseInt(idx, 10)]);
  result = result.replace(new RegExp(`${TABLE_TAG}(\\d+)\\x00`, 'g'), (_, idx) => protectedTables[parseInt(idx, 10)]);
  result = result.replace(/\x00/g, '');

  return result;
}

test().catch(console.error);
