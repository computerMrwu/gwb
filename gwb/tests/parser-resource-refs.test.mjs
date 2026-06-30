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
  };
  vm.runInNewContext(transpiled, context, { filename: resolvedPath });
  return module.exports;
}

const { parseDocument } = loadTsModule(path.join(projectRoot, 'src', 'utils', 'parser.ts'));

{
  const doc = parseDocument('重庆市南岸区中医院需求调查简表\n·日期：年月日\n[TABLE_REF_0]');
  assert.equal(doc.title, '重庆市南岸区中医院需求调查简表·日期：年月日');
  assert.equal(doc.elements.length, 1);
  assert.equal(doc.elements[0].type, 'table');
  assert.equal(doc.elements[0].tableIndex, 0);
}

{
  const doc = parseDocument('附件1\n招标采购管理办法\n[IMAGE_REF_0]\n[TABLE_REF_1]');
  assert.equal(doc.attachments.length, 1);
  assert.ok(doc.attachments[0].includes('[ATTACH_TITLE]招标采购管理办法'));
  assert.ok(doc.attachments[0].includes('[IMAGE_REF_0]'));
  assert.ok(doc.attachments[0].includes('[TABLE_REF_1]'));
  assert.ok(!doc.attachments[0].includes('[ATTACH_TITLE]招标采购管理办法[IMAGE_REF_0]'));
}

{
  const doc = parseDocument('标题\n各科室：\n文字[TABLE_REF_7][IMAGE_REF_3]后续');
  assert.equal(doc.elements[0].content, '文字');
  assert.equal(doc.elements[1].type, 'table');
  assert.equal(doc.elements[1].tableIndex, 7);
  assert.equal(doc.elements[2].type, 'image');
  assert.equal(doc.elements[2].imageIndex, 3);
  assert.equal(doc.elements[3].content, '后续');
}

console.log('parser-resource-refs tests passed');
