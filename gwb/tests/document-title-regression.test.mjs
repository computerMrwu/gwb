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

function loadTsModule(filePath) {
  const resolvedPath = filePath.endsWith('.ts') ? filePath : `${filePath}.ts`;
  if (moduleCache.has(resolvedPath)) return moduleCache.get(resolvedPath).exports;

  const source = fs.readFileSync(resolvedPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;

  const module = { exports: {} };
  moduleCache.set(resolvedPath, module);

  const localRequire = (specifier) => {
    if (specifier.startsWith('.')) {
      return loadTsModule(path.resolve(path.dirname(resolvedPath), specifier));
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
    TextDecoder,
    TextEncoder,
  };
  vm.runInNewContext(transpiled, context, { filename: resolvedPath });
  return module.exports;
}

const { parseDocument } = loadTsModule(path.join(projectRoot, 'src', 'utils', 'parser.ts'));

{
  const doc = parseDocument([
    '重庆市南岸区中医院关于印发招标采购管理制度的通知',
    '为进一步规范医院招标采购管理工作，现将制度印发给你们，请遵照执行。',
  ].join('\n'));
  assert.equal(doc.title, '重庆市南岸区中医院关于印发招标采购管理制度的通知');
  assert.equal(doc.elements[0].content, '为进一步规范医院招标采购管理工作，现将制度印发给你们，请遵照执行。');
}

{
  const doc = parseDocument([
    '重庆市南岸区中医院关于印发招标采购管理制度的通知',
    '各科室：',
    '请遵照执行。',
  ].join('\n'));
  assert.equal(doc.title, '重庆市南岸区中医院关于印发招标采购管理制度的通知');
  assert.equal(doc.addressee, '各科室：');
}

{
  const doc = parseDocument([
    '重庆市南岸区中医院',
    '关于印发招标采购管理制度的通知',
    '各科室：',
  ].join('\n'));
  assert.equal(doc.title, '重庆市南岸区中医院关于印发招标采购管理制度的通知');
}

{
  const doc = parseDocument([
    '采购需求管理办法',
    '（2025年版）',
    '第一章  总则',
  ].join('\n'));
  assert.equal(doc.title, '采购需求管理办法（2025年版）');
  assert.equal(doc.elements[0].type, 'h1');
}

{
  const doc = parseDocument([
    '重庆市南岸区中医院需求调查简表',
    '[TABLE_REF_0]',
  ].join('\n'));
  assert.equal(doc.title, '重庆市南岸区中医院需求调查简表');
  assert.equal(doc.elements[0].type, 'table');
  assert.equal(doc.elements[0].tableIndex, 0);
}

console.log('document-title-regression tests passed');
