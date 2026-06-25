const mammoth = require('mammoth');
const fs = require('fs');
const { Document, Paragraph, TextRun, AlignmentType, Packer, convertInchesToTwip, Footer, PageNumber, LineRuleType, Table, TableRow, TableCell, WidthType, BorderStyle } = require('docx');

const file1 = 'c:/Users/admin/.trae-cn/attachments/6a33626aa48814786a696b55/0cc24d69-3b87-4613-b1e5-5996a66bdd6e_a2a36873-3e8e-4988-975d-1a8f5875a227_附件1.docx';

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
        if (nextTrimmed === '') {
          emptyLinesBetween++;
          i++;
        } else if (nextTrimmed === '[TABLE_START]') {
          i++;
          while (i < lines.length && lines[i].trim() !== '[TABLE_END]') {
            tableContents.push(lines[i]);
            i++;
          }
          if (i < lines.length) i++;
          emptyLinesBetween = 0;
        } else {
          i -= emptyLinesBetween;
          break;
        }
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

function htmlToTextWithTables(html) {
  const { JSDOM } = require('jsdom');
  const doc = new JSDOM(html).window.document;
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
  let r = '';
  for (let i = 0; i < doc.body.childNodes.length; i++) r += processNode(doc.body.childNodes[i]);
  return r;
}

async function testExport() {
  const arrayBuffer = fs.readFileSync(file1);
  const htmlResult = await mammoth.convertToHtml({ buffer: arrayBuffer });
  let text = htmlToTextWithTables(htmlResult.value);
  text = mergeAdjacentTables(text);
  text = text.replace(/\n{3,}/g, '\n\n').trim();

  // 提取表格内容
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  let tableContent = '';
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === '[TABLE_START]') {
      const tableLines = [];
      i++;
      while (i < lines.length && lines[i] !== '[TABLE_END]') {
        tableLines.push(lines[i]);
        i++;
      }
      tableContent = tableLines.join('\n');
      break;
    }
  }

  console.log('表格内容长度:', tableContent.length);
  console.log('表格内容:');
  console.log(tableContent);
  console.log('\n按 \\n 拆分的行数:', tableContent.split('\n').filter(r => r.trim().length > 0).length);

  // 使用 docx 库生成表格
  const rows = tableContent.split('\n').filter(r => r.trim().length > 0);
  const tableRows = rows.map(rowText => {
    const cells = rowText.split('\t');
    return new TableRow({
      children: cells.map(cellText => new TableCell({
        children: [new Paragraph({ children: [new TextRun({ text: cellText })] })],
      })),
    });
  });

  const table = new Table({
    rows: tableRows,
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
      left: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
      right: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
      insideVertical: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
    },
  });

  // 生成 docx
  const doc = new Document({
    sections: [{
      properties: {
        page: {
          margin: {
            top: convertInchesToTwip(37 / 25.4),
            bottom: convertInchesToTwip(35 / 25.4),
            left: convertInchesToTwip(28 / 25.4),
            right: convertInchesToTwip(26 / 25.4),
          },
        },
      },
      children: [table],
    }],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync('c:/Users/admin/.trae-cn/work/6a33626aa48814786a696b55/test-output.docx', buffer);
  console.log('\n已生成测试文件: test-output.docx');

  // 用 mammoth 检查生成的文件
  const result = await mammoth.convertToHtml({ buffer });
  const dom = new (require('jsdom').JSDOM)(result.value);
  const tables = dom.window.document.querySelectorAll('table');
  console.log('生成的 docx 中表格数量:', tables.length);
  tables.forEach((t, i) => {
    const trs = t.querySelectorAll('tr');
    console.log(`表格${i+1}: ${trs.length}行`);
    trs.forEach((tr, ri) => {
      const cells = [];
      tr.querySelectorAll('td, th').forEach(td => cells.push(td.textContent.trim()));
      console.log(`  行${ri+1}: ${cells.join(' | ').substring(0, 120)}`);
    });
  });
}

testExport().catch(console.error);
