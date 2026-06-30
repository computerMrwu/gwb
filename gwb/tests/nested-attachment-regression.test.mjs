import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const moduleCache = new Map();
const JSZip = require('jszip');

function loadTsModule(filePath) {
  const resolvedPath = filePath.endsWith('.ts') || filePath.endsWith('.tsx') ? filePath : `${filePath}.ts`;
  if (moduleCache.has(resolvedPath)) return moduleCache.get(resolvedPath).exports;

  const source = fs.readFileSync(resolvedPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;

  const module = { exports: {} };
  moduleCache.set(resolvedPath, module);

  const localRequire = (specifier) => {
    if (specifier.startsWith('.')) {
      const base = path.resolve(path.dirname(resolvedPath), specifier);
      if (fs.existsSync(`${base}.ts`)) return loadTsModule(`${base}.ts`);
      if (fs.existsSync(`${base}.tsx`)) return loadTsModule(`${base}.tsx`);
      return loadTsModule(base);
    }
    return require(specifier);
  };

  const context = {
    module,
    exports: module.exports,
    require: localRequire,
    console,
    Blob,
    File,
    URL,
    TextDecoder,
    TextEncoder,
    setTimeout,
    clearTimeout,
  };
  vm.runInNewContext(transpiled, context, { filename: resolvedPath });
  return module.exports;
}

const { parseDocument } = loadTsModule(path.join(projectRoot, 'src', 'utils', 'parser.ts'));
const { generateDocx } = loadTsModule(path.join(projectRoot, 'src', 'utils', 'export-docx.ts'));

const settings = {
  page: { topMargin: 37, bottomMargin: 35, leftMargin: 28, rightMargin: 26 },
  font: { title: '方正小标宋_GBK', titleSize: 22, body: '方正仿宋_GBK', bodySize: 16, bodyEnFont: 'Times New Roman' },
  heading: {
    h1: '黑体', h1EnFont: 'Times New Roman', h1Size: 16, h1FullLine: false,
    h2: '楷体_GB2312', h2EnFont: 'Times New Roman', h2Size: 16, h2FullLine: false,
    h3: '仿宋_GB2312', h3EnFont: 'Times New Roman', h3Size: 16, h3FullLine: false,
  },
  special: {
    boldFirstSentence: false, boldH1: false, boldH2: false, boldH3: true,
    addSeal: false, addPageNumber: true, pageNumberFont: '宋体', pageNumberSize: 14, pageNumberStyle: 'center',
    attachmentLabelFont: '方正黑体_GBK', attachmentLabelEnFont: 'Times New Roman', attachmentLabelSize: 16,
    attachmentListFont: '方正黑体_GBK', attachmentListEnFont: 'Times New Roman', attachmentListSize: 16,
  },
  paragraph: { lineSpacing: 28, firstLineIndent: 2 },
  header: { enabled: false, orgName: '', docNumber: '', signer: '' },
  footer: { enabled: false, cc: '', publisher: '', publishDate: '' },
  titleLine: { lineSpacing: 30 },
};

function paragraphContaining(documentXml, text) {
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const paragraphs = documentXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
  return paragraphs.find(p => new RegExp(escaped.split('').join('[\\s\\S]*?')).test(p)) || '';
}

function paragraphsContaining(documentXml, text) {
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const paragraphs = documentXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
  return paragraphs.filter(p => new RegExp(escaped.split('').join('[\\s\\S]*?')).test(p));
}

{
  const rawText = [
    '主文标题',
    '附件2',
    '重庆市南岸区中医院采购需求管理办法（2025年版）',
    '第一章  总则',
    '正文内容。',
    '附表：重庆市南岸区中医院需求调查简表',
    '附表',
    '重庆市南岸区中医院需求调查简表',
    '[TABLE_REF_0]',
  ].join('\n');

  const parsed = parseDocument(rawText);
  const attachment = parsed.attachments[0];
  assert.ok(attachment.includes('[SUB_ATTACH_NOTE]附表：重庆市南岸区中医院需求调查简表'));
  assert.ok(attachment.includes('[SUB_ATTACH_LABEL]附表'));
  assert.ok(attachment.includes('[SUB_ATTACH_TITLE]重庆市南岸区中医院需求调查简表'));
  assert.ok(attachment.includes('[TABLE_REF_0]'));
}

{
  const rawText = [
    '主文标题',
    '附件2',
    '重庆市南岸区中医院采购需求管理办法（2025年版）',
    '正文内容。',
    '附表：重庆市南岸区中医院需求调查简表',
    '附表',
    '重庆市南岸区中医院需求调查简表',
  ].join('\n');

  const parsed = parseDocument(rawText);
  const blob = await generateDocx(parsed, settings);
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const documentXml = await zip.file('word/document.xml').async('text');

  assert.ok(!documentXml.includes('[SUB_ATTACH_'));
  const noteParagraph = paragraphContaining(documentXml, '附表：重庆市南岸区中医院需求调查简表');
  assert.ok(noteParagraph.includes('方正仿宋_GBK'));
  assert.ok(!noteParagraph.includes('方正黑体_GBK'));
  assert.ok(paragraphsContaining(documentXml, '附表').some(p =>
    !p.includes('附表：') && p.includes('方正黑体_GBK')
  ));
  assert.ok(paragraphsContaining(documentXml, '重庆市南岸区中医院需求调查简表').some(p =>
    !p.includes('附表：') && p.includes('方正小标宋_GBK')
  ));
}

console.log('nested-attachment-regression tests passed');
