# 表格图片占位符复制实现计划

> **面向 AI 代理的工作者：** 必需子技能：使用 superpowers:executing-plans 执行此计划。步骤使用复选框（`- [ ]`）语法来跟踪进度。

**目标：** 在不改变现有公文识别、解析、导出主流程的前提下，仅对导入文档中的表格和图片使用占位符，并在导出阶段复制原始表格和图片片段。

**架构：** 导入阶段继续用 mammoth 产生文本，同时用 JSZip 建立原始 docx 资源缓存。解析阶段只把 `[TABLE_REF_N]` 和 `[IMAGE_REF_N]` 识别为结构元素。导出阶段先生成带占位符的 docx，再后处理 `word/document.xml`、`word/_rels/document.xml.rels`、`word/media/*` 和 `[Content_Types].xml`。

**技术栈：** React、TypeScript、mammoth、docx、JSZip、Vite。

---

## 文件结构

- 修改：`src/types/index.ts`，扩展 `DocElement` 支持 `image`、`tableIndex`、`imageIndex`。
- 修改：`src/utils/import-docx.ts`，导入时提取原始表格 XML、图片段落 XML、图片关系和媒体文件，文本中输出引用占位符。
- 修改：`src/utils/punctuate.ts`，保护 `[TABLE_REF_N]` 和 `[IMAGE_REF_N]`。
- 修改：`src/utils/parser.ts`，识别引用占位符。
- 修改：`src/utils/export-docx.ts`，表格和图片输出占位符并在打包后替换为原始 XML。
- 创建：`tests/raw-docx-assets.test.mjs`，验证 XML 提取、占位符替换和图片关系改写。

## 任务

### 任务 1：测试原始资源助手

- [ ] 编写失败测试：`tests/raw-docx-assets.test.mjs` 覆盖表格 XML 提取、图片段落提取、占位符段落替换。
- [ ] 运行：`node tests/raw-docx-assets.test.mjs`，预期因模块缺失失败。
- [ ] 创建 `src/utils/raw-docx-assets.ts`，实现纯字符串/XML 处理助手。
- [ ] 运行：`node tests/raw-docx-assets.test.mjs`，预期通过。

### 任务 2：导入端建立资源缓存

- [ ] 修改 `import-docx.ts`，导入 docx 时重置并填充资源缓存。
- [ ] 表格在文本中输出 `[TABLE_REF_N]`。
- [ ] 图片通过 mammoth image converter 输出 `<img data-image-ref="N">`，文本中输出 `[IMAGE_REF_N]`。
- [ ] 停止调用 `mergeAdjacentTables`，保持表格顺序一一映射。

### 任务 3：解析和标点保护

- [ ] 修改 `types/index.ts`，增加 `image` 和索引字段。
- [ ] 修改 `punctuate.ts`，保护新引用标记。
- [ ] 修改 `parser.ts`，正文和附件中都识别表格、图片引用。

### 任务 4：导出端占位符替换

- [ ] 修改 `export-docx.ts`，正文和附件中的表格、图片输出占位符段落。
- [ ] 在 `Packer.toBlob` 后调用资源注入逻辑。
- [ ] 注入时替换表格 XML、图片 XML，复制媒体文件，重写图片 rId，补齐内容类型。

### 任务 5：验证和启动

- [ ] 运行 `node tests/raw-docx-assets.test.mjs`。
- [ ] 运行 `npm run build`。
- [ ] 启动 `npm run dev -- --host 0.0.0.0`。
- [ ] 把访问地址发给用户，等待用户验证反馈。
