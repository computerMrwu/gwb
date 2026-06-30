# 表格与图片直接复制方案

## 诊断结果

### 表格
- 原始 docx 有 **12 个 `<w:tbl>` XML 片段**
- mammoth 提取出 **12 个 `[TABLE_START]...[TABLE_END]` 文本块**
- `mergeAdjacentTables` 的 `filter(r => r.trim().length > 0)` 错误丢弃了 4 个表格（它们是空单元格/模板表格，不是真正空的）
- **结论：不应合并，保持 1:1 映射**

### 图片
- mammoth 默认忽略图片（不输出任何标记）
- 原始 docx 有 **6 个图片引用、5 个含图片段落、7 个图片文件**
- **结论：需要新增图片识别通道**

---

## 核心原则

**保持现有识别解析流程不变，仅修改 export 端的表格/图片输出方式。**

- 识别：`mammoth` 提取文本 + `parser` 识别标记 → **不变**
- 输出：`docx` 库生成正文 → JSZip 后处理替换占位符为原始 XML → **新增**

---

## 数据流

```
原始.docx
    │
    ├──→ mammoth convertToHtml（配置 image converter）
    │       │
    │       ├──→ [TABLE_START]...[TABLE_END]  →  parser 识别
    │       ├──→ [IMAGE_REF_0]...[IMAGE_REF_N] → parser 识别（新增）
    │       └──→ 普通文本 → parser 正常处理
    │
    └──→ JSZip 提取（同时运行）
            │
            ├──→ 12 个 <w:tbl> XML → rawTableXmls[]
            ├──→ 5 个 含图片 <w:p> XML → rawImageXmls[]
            └──→ 7 个 word/media/* 文件 → rawImageFiles{}

parser.ts
    │
    ├──→ type:'table', content:'...', tableIndex:N  →  占位符段落（export）
    ├──→ type:'image', content:'...', imageIndex:N  →  占位符段落（export，新增）
    └──→ 其他元素 → 正常段落（export）

export-docx.ts
    │
    ├──→ Packer.toBlob → 生成含占位符的 docx
    │
    └──→ JSZip 后处理（新增）
            │
            ├──→ 替换 __TBL_N__ → rawTableXmls[N]
            ├──→ 替换 __IMG_N__ → rawImageXmls[N]
            ├──→ 复制图片文件到 word/media/
            ├──→ 合并 document.xml.rels（rId 递增分配）
            └──→ 更新 [Content_Types].xml
```

---

## 修改文件清单

### 1. import-docx.ts

**A. 移除 `mergeAdjacentTables`**

不再合并相邻表格。 mammoth 输出的 `[TABLE_START]...[TABLE_END]` 与原始 XML 的 `<w:tbl>` 一一对应。

**B. 新增：JSZip 提取原始 XML 和图片**

```typescript
let rawTableXmls: string[] = [];
let rawImageXmls: string[] = [];
let rawImageFiles = new Map<string, Uint8Array>();

export function resetRawData(): void {
  rawTableXmls = [];
  rawImageXmls = [];
  rawImageFiles.clear();
}

export function getRawTableXmls(): string[] { return rawTableXmls; }
export function getRawImageXmls(): string[] { return rawImageXmls; }
export function getRawImageFiles(): Map<string, Uint8Array> { return rawImageFiles; }
```

在 `extractTextFromDocx` 中：
1. mammoth 提取文本（不变）
2. JSZip 打开同一文件：
   - 正则提取所有 `<w:tbl>...</w:tbl>` → `rawTableXmls`
   - 正则提取所有含 `<w:drawing>` 的 `<w:p>...</w:p>` → `rawImageXmls`
   - 遍历 `word/media/*` → `rawImageFiles`
3. mammoth 配置 `convertImage`，让 `<img>` 输出 `data-ref` 属性
4. `htmlToTextWithTables` 识别 `<img data-ref="N">` → 输出 `[IMAGE_REF_N]`

**C. `[TABLE_START]...[TABLE_END]` 替换为 `[TABLE_REF_N]`**

按顺序替换，N 从 0 开始。这样 parser 中 `[TABLE_REF_N]` 被识别时，N 直接对应 `rawTableXmls[N]`。

```
原始文本: ...[TABLE_START]\nrow1\n[TABLE_END]...[TABLE_START]\nrow2\n[TABLE_END]...
替换后:   ...[TABLE_REF_0]...[TABLE_REF_1]...
```

### 2. punctuate.ts

保护 `[TABLE_REF_N]`、`[IMAGE_REF_N]` 不被方括号转换：

```typescript
// 保护表格引用和图片引用
const protectedTableRefs: string[] = [];
protectedText = protectedText.replace(/\[TABLE_REF_\d+\]/g, (match) => {
  protectedTableRefs.push(match);
  return `${TREF_TAG}${protectedTableRefs.length - 1}\x00`;
});

const protectedImageRefs: string[] = [];
protectedText = protectedText.replace(/\[IMAGE_REF_\d+\]/g, (match) => {
  protectedImageRefs.push(match);
  return `${IREF_TAG}${protectedImageRefs.length - 1}\x00`;
});
```

### 3. parser.ts

**A. 识别 `[TABLE_REF_N]`**

```typescript
const tableRefMatch = line.match(/^\[TABLE_REF_(\d+)\]$/);
if (tableRefMatch) {
  elements.push({
    type: 'table',
    content: line, // '[TABLE_REF_0]'
    tableIndex: parseInt(tableRefMatch[1], 10),
    bold: false,
  });
  continue;
}
```

**B. 识别 `[IMAGE_REF_N]`（新增 DocElementType）**

```typescript
const imageRefMatch = line.match(/^\[IMAGE_REF_(\d+)\]$/);
if (imageRefMatch) {
  elements.push({
    type: 'image',
    content: line,
    imageIndex: parseInt(imageRefMatch[1], 10),
    bold: false,
  });
  continue;
}
```

**C. types/index.ts 中新增 `image` 类型**

```typescript
export type DocElementType = 'title' | 'addressee' | 'h1' | 'h2' | 'h3' | 'h4' | 'paragraph' | 'empty' | 'table' | 'image';
```

### 4. export-docx.ts

**A. 生成阶段：占位符段落**

```typescript
case 'table': {
  const idx = element.tableIndex ?? 0;
  return new Paragraph({
    spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
    children: [new TextRun({
      text: `\x00__TBL_${idx}__\x00`,
      font: bodyFontObj,
      size: bodySize,
    })],
  });
}

case 'image': {
  const idx = element.imageIndex ?? 0;
  return new Paragraph({
    spacing: { before: 0, after: 0, line: lineSpacing, lineRule: LineRuleType.EXACT },
    children: [new TextRun({
      text: `\x00__IMG_${idx}__\x00`,
      font: bodyFontObj,
      size: bodySize,
    })],
  });
}
```

**B. 后处理阶段：JSZip 替换 + 图片复制**

在 `generateDocx` 末尾，Packer.toBlob 后：

```typescript
export async function generateDocx(...): Promise<Blob> {
  // ... 现有生成逻辑 ...
  const blob = await Packer.toBlob(document);

  // ===== 后处理：注入原始表格 XML 和图片 =====
  return await injectRawXml(blob, rawTableXmls, rawImageXmls, rawImageFiles);
}
```

`injectRawXml` 实现：
1. 用 JSZip 读取 blob
2. 读取 `word/document.xml`
3. 从后往前替换占位符：
   - 找 `\x00__TBL_N__\x00` → 向前找 `<w:p` 开始，向后找 `</w:p>` 结束 → 替换为 `rawTableXmls[N]`
   - 找 `\x00__IMG_N__\x00` → 同上 → 替换为 `rawImageXmls[N]`
4. 复制图片文件到 `word/media/`
5. 读取并修改 `word/_rels/document.xml.rels`：
   - 找到当前最大 rId（如 `rId50`）
   - 原始图片的 rId 映射到新 rId（递增）
   - 修改原始 `<w:p>` XML 中的 `r:embed` 值
6. 更新 `[Content_Types].xml`，添加缺失的图片类型 Override
7. 生成新 blob

---

## rId 合并关键逻辑

Word 图片引用链：
```
document.xml 中 <w:drawing> → r:embed="rId10"
  ↓
word/_rels/document.xml.rels 中 <Relationship Id="rId10" Target="media/image1.png"/>
  ↓
word/media/image1.png (图片文件)
```

导出 docx 后处理时：
1. 读取生成 docx 的 `document.xml.rels`，解析所有 Relationship
2. 找到当前最大 rId 数字（如 20）
3. 对原始 docx 的每个图片 Relationship：
   - 原始 rId: `rId10` → 新 rId: `rId21`（递增）
   - 在生成 docx 的 rels 中添加 `<Relationship Id="rId21" ... Target="media/image1.png"/>`
   - 在原始 `<w:p>` XML 中，将 `r:embed="rId10"` 替换为 `r:embed="rId21"`
4. 确保图片文件复制到 `word/media/` 时文件名不冲突

---

## 风险评估

| 风险 | 影响 | 缓解措施 |
|------|------|---------|
| rId 冲突 | 图片无法显示 | 递增分配新 rId，全局扫描确保不冲突 |
| [Content_Types].xml 缺失 | 文件打不开 | 检查并添加所有图片类型的 Override |
| 占位符文本出现在用户内容中 | 被误替换 | 使用 `\x00` 不可见字符包裹，概率极低 |
| mammoth 表格数 ≠ XML 表格数 | 映射错乱 | 停用 mergeAdjacentTables，强制 1:1 |
| 原始图片段落 XML 依赖样式 | 样式丢失 | 原始 `<w:p>` 包含完整样式引用，通常安全 |

---

## 备选简化（如果 rId 合并过于复杂）

如果 rId 关系合并实现困难，可采用更粗暴但可靠的方式：

**直接复制整个 `word/_rels/document.xml.rels` 和 `[Content_Types].xml`**

1. 导出时，先用 docx 库生成基础文档（不含表格/图片）
2. 后处理时：
   - 将原始 docx 的 `document.xml.rels` 中**所有图片相关 Relationship** 复制到生成 docx 的 rels 中
   - 确保 rId 不冲突（递增重命名）
   - 修改原始 XML 中的 rId 引用
   - 这种方式需要完整的 XML DOM 操作，比字符串替换更可靠

推荐使用 **正则表达式 + 字符串替换** 方案（简单直接），如果出现问题再升级为 **XML DOM 操作**。
