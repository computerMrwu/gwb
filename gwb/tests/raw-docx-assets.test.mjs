import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(projectRoot, 'src', 'utils', 'raw-docx-assets.ts');
const require = createRequire(import.meta.url);

function loadTsModule(filePath) {
  const source = fs.readFileSync(filePath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;

  const module = { exports: {} };
  const context = {
    module,
    exports: module.exports,
    require,
    console,
    TextEncoder,
    TextDecoder,
  };
  vm.runInNewContext(transpiled, context, { filename: filePath });
  return module.exports;
}

const {
  extractRawTables,
  extractImageParagraphs,
  replacePlaceholderParagraphs,
  remapRelationshipIds,
  buildImageContentTypeDefaults,
} = loadTsModule(sourcePath);

{
  const xml = '<w:body><w:p><w:r><w:t>前</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p/></w:tc></w:tr></w:tbl><w:p/><w:tbl><w:tr><w:tc><w:p><w:r><w:t>后</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body>';
  assert.equal(JSON.stringify(extractRawTables(xml)), JSON.stringify([
    '<w:tbl><w:tr><w:tc><w:p/></w:tc></w:tr></w:tbl>',
    '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>后</w:t></w:r></w:p></w:tc></w:tr></w:tbl>',
  ]));
}

{
  const xml = '<w:body><w:p><w:r><w:drawing><a:blip r:embed="rId5"/></w:drawing></w:r></w:p><w:p><w:r><w:t>文字</w:t></w:r></w:p><w:p><w:r><w:pict><v:imagedata r:id="rId8"/></w:pict></w:r></w:p></w:body>';
  assert.equal(JSON.stringify(extractImageParagraphs(xml)), JSON.stringify([
    '<w:p><w:r><w:drawing><a:blip r:embed="rId5"/></w:drawing></w:r></w:p>',
    '<w:p><w:r><w:pict><v:imagedata r:id="rId8"/></w:pict></w:r></w:p>',
  ]));
}

{
  const xml = '<w:body><w:p><w:r><w:t>__TBL_0__</w:t></w:r></w:p><w:p><w:r><w:t>正文</w:t></w:r></w:p><w:p><w:r><w:t>__IMG_1__</w:t></w:r></w:p></w:body>';
  const replaced = replacePlaceholderParagraphs(xml, [
    { token: '__TBL_0__', xml: '<w:tbl><w:tr/></w:tbl>' },
    { token: '__IMG_1__', xml: '<w:p><w:r><w:drawing/></w:r></w:p>' },
  ]);
  assert.equal(replaced, '<w:body><w:tbl><w:tr/></w:tbl><w:p><w:r><w:t>正文</w:t></w:r></w:p><w:p><w:r><w:drawing/></w:r></w:p></w:body>');
}

{
  const xml = '<w:p><a:blip r:embed="rId2"/><v:imagedata r:id="rId3"/></w:p>';
  const remapped = remapRelationshipIds(xml, new Map([
    ['rId2', 'rId21'],
    ['rId3', 'rId22'],
  ]));
  assert.equal(remapped, '<w:p><a:blip r:embed="rId21"/><v:imagedata r:id="rId22"/></w:p>');
}

{
  assert.equal(JSON.stringify(buildImageContentTypeDefaults(['word/media/a.png', 'word/media/b.jpeg', 'word/media/c.svg'])), JSON.stringify([
    { extension: 'png', contentType: 'image/png' },
    { extension: 'jpeg', contentType: 'image/jpeg' },
    { extension: 'svg', contentType: 'image/svg+xml' },
  ]));
}

console.log('raw-docx-assets tests passed');
