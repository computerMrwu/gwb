# 公文自动排版工具 — UI 布局优化实施方案

## 摘要

对现有 Vite+React+PWA 公文自动排版工具进行前端视觉优化，采用 **"国风雅韵"（Refined Authority）** 美学方向——以中国红为主色调、金色点缀、暖灰背景，在不修改任何功能逻辑（不动JS/React渲染）的前提下，通过 **CSS 覆盖层 + index.html 微调 + 纯前端增强 JS** 的方式，全面提升界面美观度与交互体验。

---

## 一、当前状态分析

### 项目结构

| 文件 | 说明 |
|------|------|
| `index.html` | SPA 入口，React 挂载点 |
| `index-bSAGpUb6.css` | 压缩后的 CSS（46KB，单行） |
| `index-BEQMoClW.js` | 打包后的 JS（690KB，含 React 运行时） |
| `sw.js` / `registerSW.js` | Service Worker（PWA 离线缓存） |
| `manifest.webmanifest` | PWA 清单文件 |

### 现有设计问题

- **色调偏冷**：主背景 `#fff`/`#f3f4f6`（冷白+冷灰），品牌色 `#c0392b`（红）与强调色 `#2563eb`（蓝）不协调
- **视觉层次平淡**：缺少装饰性细节、品牌记忆点弱
- **交互反馈不足**：按钮点击、弹窗进出缺少过渡动画
- **字体系统单一**：仅 `Noto Sans SC`，缺少标题装饰性字体和粗细层级
- **间距/圆角不够考究**：部分面板间距偏紧，圆角系统缺乏一致性

### 技术约束

- **不能修改** `index-BEQMoClW.js`（打包后的 React 逻辑）
- **不能用 CSS 覆盖的内联样式** 无法修改（由 React 动态计算）
- 必须保持 **PWA 离线兼容**，新增资源需加入 SW 缓存
- Google Fonts 在离线时需有优雅降级

---

## 二、审美方向

**"国风雅韵"（Refined Authority）**

| 维度 | 解读 | 设计体现 |
|------|------|---------|
| **国** | 传统公文庄重感 | 红金配色、对称均衡、克制有力 |
| **风** | 简约不简单 | 留白充分、信息层级清晰、装饰点到即止 |
| **雅** | 温润含蓄 | 降低饱和度、暖色系替代冷色系 |
| **韵** | 呼吸感与流动感 | 过渡动画、微交互相应自然 |

---

## 三、字体方案

### 加载方式（`index.html` 中添加）

```
Google Fonts: Noto Sans SC (300-800w) + Noto Serif SC (400-900w) + ZCOOL QingKe HuangYou
```

### 字体映射

| 用途 | 字体 | 权重 |
|------|------|------|
| 品牌标题/Logo | `ZCOOL QingKe HuangYou` 或 `Noto Serif SC` 900w | 900 |
| UI 正文（按钮/标签/菜单） | `Noto Sans SC` | 400/500/600 |
| 编辑器文本 | `Noto Sans SC`（保持不变） | 400 |
| 预览区文档 | 由 JS 控制，不修改 | — |

---

## 四、颜色系统

### 新颜色体系（通过 CSS 变量定义）

| 类别 | 色值 | 用途 |
|------|------|------|
| `--color-brand` | `#C41E24` | 品牌红（按钮、活动态、标题强调） |
| `--color-brand-light` | `#E85D5A` | Hover 态 |
| `--color-brand-dark` | `#9B161C` | Active 态/阴影 |
| `--color-brand-bg` | `#FEF0EF` | 浅红背景 |
| `--color-gold` | `#C8963E` | 金色点缀 |
| `--color-gold-light` | `#D4A853` | 金色渐变端点 |
| `--color-warm-bg` | `#F5F0EB` | 主背景（暖灰） |
| `--color-warm-surface` | `#FBF8F5` | 面板背景（暖白） |
| `--color-warm-border` | `#E5DDD4` | 边框色（暖褐） |
| `--color-ink` | `#2C1810` | 正文主色（墨色） |
| `--color-ink-light` | `#6B5C52` | 辅助文字（墨灰） |

### 关键替换

| 原颜色 | 替换为 | 影响对象 |
|--------|--------|---------|
| `#2563eb`（蓝） | `#C41E24`（红） | 导出按钮底色、焦点框、选中态、滚动提示 |
| `#e5e7eb`（冷灰） | `#E5DDD4`（暖褐） | 默认边框 |
| `#f3f4f6`（冷灰） | `#F0EBE5`（暖灰） | 编辑区/预览区背景 |
| `#fff` | `#FBF8F5`（暖白） | 工具栏/卡片背景 |

---

## 五、布局微调

### 间距调整

- `.editor-header` 内边距：`12px 16px` → `14px 20px`
- `.editor-textarea` 内边距：增加至 `16px 20px`
- `.toolbar` 左右内边距：增大至 `0 24px`
- `.settings-panel` 内边距：`12px` → `16px`

### 阴影系统

- 所有阴影由冷色调改为暖色调（使用 `rgba(44,24,16, x)` 替代 `rgba(0,0,0, x)`）
- 模态框阴影层次增强：`0 24px 70px rgba(44,24,16,0.16)`

### 圆角系统

- 按钮/操作项：`6px` → `4px`（更干脆）
- 面板/卡片：`8px` → `6px`
- 模态框：`12px` → `8px`（更方正）
- 预览区：`2px` → `4px`

---

## 六、动画与交互

### 页面加载骨架屏

- `index.html` 的 `#root` 内添加内联骨架屏 HTML
- React 渲染完成后通过 `MutationObserver` 检测，平滑淡出骨架屏

### CSS 过渡动画

- 面板切换：`opacity 0.3s ease, flex 0.3s ease`
- 按钮交互：`background 0.2s, box-shadow 0.2s, transform 0.15s`
- 按钮按下：`transform: scale(0.97)`
- 模态框入场：`@keyframes modal-enter`（opacity + translateY + scale）
- 叠加层淡入：`@keyframes overlay-fade-in`

### 微交互增强（`enhancements.js`）

- 字体加载完成检测 → 添加 `.fonts-loaded` class
- 按钮点击水波纹效果
- 滚动提示智能显隐
- PWA 新版本更新提示（SW `updatefound` 事件监听）

---

## 七、装饰性视觉细节

- **工具栏标题**：伪元素实现金色渐变分隔线（`linear-gradient(90deg, transparent, #C8963E, transparent)`）
- **品牌标识**：伪元素红色方形标记（类似传统公文红色印章）
- **预览页眉**：3px 品牌红色顶部分隔条
- **自定义滚动条**：`preview-scroll` 和 `editor-textarea` 使用暖色滚动条

---

## 八、文件变更清单

### 文件 1：`index.html`（修改）

| 位置 | 改动 |
|------|------|
| `<head>` | 新增 Google Fonts 加载（preconnect + stylesheet，`media="print" onload="this.media='all'"`） |
| `<head>` | 新增 `<link rel="stylesheet" href="./enhancements.css">`（放在原 CSS 之后） |
| `<head>` | 更新 `theme-color` meta 为 `#C41E24` |
| `<div id="root">` | 内部添加骨架屏 HTML（会被 React 替换） |
| `</body>` 前 | 新增 `<script defer src="./enhancements.js"></script>` |

### 文件 2：`enhancements.css`（新增，约 300-400 行）

| 模块 | 内容 |
|------|------|
| CSS 变量 | ~15 个颜色/间距变量 |
| 字体覆盖 | `html` 选择器重写 `font-family` |
| 颜色覆盖 | ~40 处红金配色替换蓝白（按钮、焦点、选中态、徽标等） |
| 背景色 | 暖灰背景替换（body、编辑器、预览区、工具栏、面板） |
| 边框色 | ~15 处暖褐边框替换 |
| 阴影 | ~8 处暖色阴影替换 |
| 圆角 | ~10 处系统性调整 |
| 间距 | ~15 处 padding/margin 微调 |
| 动画 | 骨架屏、过渡、模态框入场、叠加层淡入 |
| 装饰 | 伪元素分隔线、印章标记、渐变 |
| 滚动条 | 自定义暖色滚动条 |

**优先级策略**：使用 `html .class-name` 提升选择器优先级，避免 `!important`（仅 <5 处必要时使用）

### 文件 3：`enhancements.js`（新增，约 100-150 行）

| 功能 | 实现方式 |
|------|---------|
| 骨架屏管理 | `MutationObserver` 检测 React 渲染完成 → 淡出骨架屏 |
| 字体加载监听 | `document.fonts.ready` → 添加 `.fonts-loaded` class |
| 水波纹效果 | 点击事件添加临时 class 触发 CSS 动画 |
| 滚动提示控制 | 检测可滚动状态控制提示显隐 |
| PWA 更新提示 | 监听 SW `updatefound` 事件 |

### 文件 4：`sw.js`（修改）

| 改动 |
|------|
| `CACHE_NAME`: `'gwpb-cache-v1'` → `'gwpb-cache-v2'` |
| `ASSETS_TO_CACHE` 新增: `'./enhancements.css'`, `'./enhancements.js'` |

### 文件 5：`manifest.webmanifest`（可选修改）

| 改动 |
|------|
| `theme_color`: `"#c0392b"` → `"#C41E24"` |
| 新增 `background_color`: `"#F5F0EB"` |

---

## 九、实施顺序

```
Step 1: 修改 index.html（添加字体、CSS/JS 引用、骨架屏）
Step 2: 创建 enhancements.css（完整覆盖层样式）
Step 3: 创建 enhancements.js（增强交互逻辑）
Step 4: 更新 sw.js（缓存新资源）
Step 5: 更新 manifest.webmanifest（可选）
Step 6: 全面验证（功能 + 视觉 + PWA + 回归测试）
```

---

## 十、验证步骤

### 功能完整性
- 所有工具栏按钮（导入、导出、设置、清空）功能正常
- 编辑器输入 → 预览同步更新正常
- 导出 Word 功能正常
- 设置弹窗所有配置项可操作
- 拖拽导入文件功能正常

### 视觉验证
- 整体色调统一：暖灰背景 + 红金配色
- 字体加载完整，无 FOUT 闪烁
- 圆角/阴影一致性检查
- 按钮 hover/active/focus 状态完整

### PWA 兼容性
- SW 注册成功，缓存名 `gwpb-cache-v2`
- 缓存中包含 `enhancements.css` 和 `enhancements.js`
- 离线刷新页面正常加载
- PWA 安装提示，启动闪屏色正确

### 回归测试
- 移除新增文件引用 → 页面回退原始外观，功能不变
- 控制台无新增 JS 错误
- 移动端视口（<900px）布局无断裂
- 拖拽导入、打印等高级功能正常

---

## 十一、假设与决策

| 假设/决策 | 说明 |
|-----------|------|
| 不修改 JS 打包文件 | 这是硬约束，所有改动通过 CSS 覆盖 + 独立 JS 文件实现 |
| 骨架屏使用内联 HTML + CSS | 由 `enhancements.js` 控制显隐，不侵入 React 渲染周期 |
| Google Fonts 通过 SW 缓存 | 离线时使用已缓存的字体文件，`font-display: swap` 保证文本可读 |
| CSS 覆盖使用 `html` 选择器前缀 | 保守策略，仅在必要时使用 `!important` |
| 红金配色方案 | 选择的品牌色调与公文工具的权威性、正式性定位一致 |