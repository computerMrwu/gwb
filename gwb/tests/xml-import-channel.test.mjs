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
    TextDecoder,
    TextEncoder,
  };
  vm.runInNewContext(transpiled, context, { filename: resolvedPath });
  return module.exports;
}

const { extractTextLinesFromDocumentXml } = loadTsModule(path.join(projectRoot, 'src', 'utils', 'import-docx.ts'));

const documentXml = `
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
            xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
  <w:body>
    <w:p><w:r><w:t>重庆市南岸区中医院需求调查简表</w:t></w:r></w:p>
    <w:p><w:r><w:t>·日期：年月日</w:t></w:r></w:p>
    <w:tbl><w:tr><w:tc><w:p><w:r><w:t>外层</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>内层</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:tc></w:tr></w:tbl>
    <w:p><w:r><w:drawing><a:blip r:embed="rId5"/></w:drawing></w:r></w:p>
    <w:p><w:r><w:t>结束</w:t></w:r></w:p>
  </w:body>
</w:document>`;

assert.equal(JSON.stringify(extractTextLinesFromDocumentXml(documentXml)), JSON.stringify([
  '重庆市南岸区中医院需求调查简表',
  '·日期：年月日',
  '[TABLE_REF_0]',
  '[IMAGE_REF_0]',
  '结束',
]));

console.log('xml-import-channel tests passed');
