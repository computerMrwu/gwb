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

const { extractTextFromDocx } = loadTsModule(path.join(projectRoot, 'src', 'utils', 'import-docx.ts'));
const { parseDocument } = loadTsModule(path.join(projectRoot, 'src', 'utils', 'parser.ts'));

function attachmentTitles(parsed) {
  return parsed.attachments
    .filter(text => text.includes('[ATTACH_LABEL]'))
    .map(text => {
      const titleLine = text.split('\n').find(line => line.startsWith('[ATTACH_TITLE]'));
      return titleLine?.replace('[ATTACH_TITLE]', '') || '';
    });
}

function assertExpectedAttachmentTitles(parsed) {
  assert.equal(JSON.stringify(attachmentTitles(parsed)), JSON.stringify([
    '重庆市南岸区中医院招标采购管理办法（2025修订版）',
    '重庆市南岸区中医院采购需求管理办法（2025年版）',
    '重庆市南岸区中医院院内采购管理办法',
    '应急采购管理办法（试行）',
    '招标采购评审专家管理及抽选办法（试行）',
    '重庆市南岸区中医院采购代理机构管理考核办法',
    '采购工作质疑和投诉管理办法（试行）',
    '招标采购工作纪律（试行）',
    '重庆市南岸区中医院供应商诚信管理办法',
    '1：重庆市南岸区中医院（南坪街道社区卫生服务中心）经济项目申请单',
  ]));
}

{
  const rawText = [
    '主文标题',
    '附件1',
    '重庆市南岸区中医院',
    '招标采购管理办法（2025修订版）',
    '第一章  总则',
    '第一条  正文。',
    '附件4',
    '应急采购管理办法（试行）',
    '为提高医院采购工作效率，规范应急采购行为，防范风险，参照有关规定，结合医院实际，制定以下管理规定。',
    '第一条  适用范围。',
    '附件5',
    '招标采购评审专家管理及抽选办法',
    '（试行）',
    '第一条  为加强管理。',
    '附件7',
    '采购工作质疑和投诉管理办法（试行）',
    '为了规范医院采购工作质疑和投诉行为，保护参加采购工作活动当事人的合法权益。',
    '一、适用范围',
    '采购工作质疑的提出和答复、投诉的提起和处理。',
    '附件10',
    '1：重庆市南岸区中医院',
    '（南坪街道社区卫生服务中心）',
    '经济项目申请单',
    '[TABLE_REF_7]',
  ].join('\n');

  const parsed = parseDocument(rawText);
  assert.equal(JSON.stringify(attachmentTitles(parsed)), JSON.stringify([
    '重庆市南岸区中医院招标采购管理办法（2025修订版）',
    '应急采购管理办法（试行）',
    '招标采购评审专家管理及抽选办法（试行）',
    '采购工作质疑和投诉管理办法（试行）',
    '1：重庆市南岸区中医院（南坪街道社区卫生服务中心）经济项目申请单',
  ]));
}

{
  const filePath = 'c:\\Users\\admin\\.trae-cn\\attachments\\6a432456eec4c9733aac892b\\7d57bbaa-6048-4473-851e-b24b8fe94168_bda5e97d-7c69-48ac-968b-347228949bb0_测试.docx';
  const buffer = fs.readFileSync(filePath);
  const file = new File([buffer], path.basename(filePath), {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  const rawText = await extractTextFromDocx(file);
  const parsed = parseDocument(rawText);
  assertExpectedAttachmentTitles(parsed);
}

console.log('full-attachment-title-regression tests passed');
