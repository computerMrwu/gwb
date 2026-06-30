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

const { extractTextFromDocx } = loadTsModule(path.join(projectRoot, 'src', 'utils', 'import-docx.ts'));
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
    attachmentLabelFont: '黑体', attachmentLabelEnFont: 'Times New Roman', attachmentLabelSize: 16,
    attachmentListFont: '方正黑体_GBK', attachmentListEnFont: 'Times New Roman', attachmentListSize: 16,
  },
  paragraph: { lineSpacing: 28, firstLineIndent: 2 },
  header: { enabled: false, orgName: '', docNumber: '', signer: '' },
  footer: { enabled: false, cc: '', publisher: '', publishDate: '' },
  titleLine: { lineSpacing: 30 },
};

async function importParseGenerate(filePath) {
  const buffer = fs.readFileSync(filePath);
  const file = new File([buffer], path.basename(filePath), {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  const rawText = await extractTextFromDocx(file);
  const parsed = parseDocument(rawText);
  const blob = await generateDocx(parsed, settings);
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const documentXml = await zip.file('word/document.xml').async('text');
  const relsXml = await zip.file('word/_rels/document.xml.rels')?.async('text') || '';
  return { rawText, parsed, documentXml, relsXml, zip };
}

const attachmentsDir = 'c:\\Users\\admin\\.trae-cn\\attachments\\6a432456eec4c9733aac892b';
const attachmentFile = path.join(attachmentsDir, 'bef54e26-fa9c-4a72-893c-a887d49bb6b3_caa4f298-4f87-48fc-be90-5192c0adcddd_附件1.docx');
const complexFile = path.join(attachmentsDir, '7d57bbaa-6048-4473-851e-b24b8fe94168_bda5e97d-7c69-48ac-968b-347228949bb0_测试.docx');

{
  const result = await importParseGenerate(attachmentFile);
  assert.equal(result.parsed.title, '重庆市南岸区中医院需求调查简表·日期：年月日');
  assert.ok(!result.parsed.title.includes('[TABLE_REF_0]'));
  assert.equal(result.parsed.elements[0].type, 'table');
  assert.ok(result.documentXml.includes('<w:tbl'));
  assert.ok(!/\[(TABLE|IMAGE)_REF_\d+\]|__(TBL|IMG)_\d+__/.test(result.documentXml));
}

{
  const result = await importParseGenerate(complexFile);
  assert.ok(result.rawText.includes('[TABLE_REF_0]'));
  assert.ok(result.rawText.includes('[IMAGE_REF_0]'));
  assert.ok(result.documentXml.includes('<w:tbl'));
  assert.ok(result.relsXml.includes('/image'));
  assert.ok(!/\[(TABLE|IMAGE)_REF_\d+\]|__(TBL|IMG)_\d+__/.test(result.documentXml));
}

console.log('uploaded-docx-regression tests passed');
