# ClassiFile — 产品需求文档（PRD）

> **版本**：2.0  
> **日期**：2026-05-29  
> **状态**：待评审  
> **变更说明**：架构从 customtkinter 迁移至 PyWebView + Vue 3 + Tailwind CSS（Web 前端 + Python 后端）

---

## 一、产品概述

### 1.1 产品定位

ClassiFile 是一款面向 Windows 用户的综合性文件管理工具，提供批量重命名、按文件名分类、按扩展名分类、按时间归档四大核心功能。通过简洁精致的图形界面（GUI），让非技术用户也能高效整理杂乱的文件目录。

### 1.2 目标用户

- 办公人员：需要整理下载文件夹、归档文档
- 摄影爱好者：需要按日期归档照片、批量重命名
- 通用用户：希望一键整理桌面/下载目录中的杂乱文件

### 1.3 核心价值

- **零学习成本**：图形界面操作，无需命令行知识
- **安全可控**：预览模式确保操作可预见，撤销功能防止误操作
- **轻量便携**：单文件 exe，无需安装，即开即用

---

## 二、功能需求

### 2.1 按扩展名分类（Tab 1）

**描述**：扫描指定目录中的文件，根据文件扩展名将文件移动到对应的分类文件夹中。

**功能点**：

| 编号 | 功能 | 优先级 | 说明 |
|------|------|--------|------|
| E-01 | 扫描指定目录 | P0 | 支持递归/非递归扫描 |
| E-02 | 扩展名分类 | P0 | 根据配置的扩展名映射规则分类 |
| E-03 | 自动创建分类文件夹 | P0 | 目标文件夹不存在时自动创建 |
| E-04 | 文件名冲突处理 | P0 | 添加后缀（`_1`、`_2`…）、跳过、覆盖三种策略 |
| E-05 | 自定义分类规则 | P1 | 通过 JSON 配置文件自定义扩展名映射 |
| E-06 | 未匹配文件处理 | P1 | 可选择移入"未分类"文件夹或保持原处 |

**默认分类规则**：

```json
{
  "图片": [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".svg", ".ico", ".tiff", ".tif"],
  "文档": [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".csv", ".rtf", ".odt"],
  "视频": [".mp4", ".avi", ".mkv", ".mov", ".wmv", ".flv", ".webm", ".m4v"],
  "音乐": [".mp3", ".wav", ".flac", ".aac", ".ogg", ".wma", ".m4a"],
  "压缩包": [".zip", ".rar", ".7z", ".tar", ".gz", ".bz2", ".xz"],
  "程序": [".exe", ".msi", ".dmg", ".deb", ".rpm"],
  "代码": [".py", ".js", ".ts", ".html", ".css", ".java", ".cpp", ".c", ".go", ".rs"]
}
```

### 2.2 按文件名关键词分类（Tab 2）

**描述**：根据文件名中包含的关键词或正则表达式，将文件移动到对应的分类文件夹。

**功能点**：

| 编号 | 功能 | 优先级 | 说明 |
|------|------|--------|------|
| N-01 | 关键词匹配 | P0 | 文件名包含指定关键词即匹配 |
| N-02 | 正则表达式匹配 | P1 | 支持使用正则表达式进行高级匹配 |
| N-03 | 关键词-文件夹映射 | P0 | GUI 中可添加/编辑/删除映射规则 |
| N-04 | 匹配优先级 | P1 | 多条规则匹配时，按列表顺序取第一条 |
| N-05 | 未匹配文件处理 | P1 | 可选择移入"未分类"文件夹或保持原处 |
| N-06 | 正则测试 | P2 | 提供测试按钮，输入文件名预览匹配结果 |

**映射规则示例**：

```json
{
  "rules": [
    {"pattern": "发票", "folder": "财务", "is_regex": false},
    {"pattern": "report|周报|月报", "folder": "报告", "is_regex": true},
    {"pattern": "合同|协议", "folder": "法务", "is_regex": false}
  ],
  "unmatched_action": "move_to_unclassified"
}
```

### 2.3 批量文件重命名（Tab 3）

**描述**：对指定目录中的文件进行批量重命名操作。

**功能点**：

| 编号 | 功能 | 优先级 | 说明 |
|------|------|--------|------|
| R-01 | 替换文本 | P0 | 将文件名中的指定文本替换为另一文本 |
| R-02 | 添加前缀/后缀 | P0 | 在文件名（扩展名前）添加前缀或后缀 |
| R-03 | 按序号重命名 | P0 | 使用序号模式重命名，如 `photo_001.jpg` |
| R-04 | 大小写转换 | P1 | 全部大写、全部小写、首字母大写 |
| R-05 | 删除文本 | P1 | 删除文件名中匹配的文本 |
| R-06 | 元数据重命名 | P2 | 使用 EXIF 拍摄日期/音频标题重命名（可选功能，依赖检测） |
| R-07 | 预览模式 | P0 | 显示重命名前后的文件名对比，不实际执行 |
| R-08 | 撤销功能 | P0 | 记录操作日志，支持一键撤销上次操作 |
| R-09 | 文件筛选 | P1 | 支持按扩展名筛选要重命名的文件 |

**序号重命名格式**：
- 模板字符串：`{name}_{index:03d}{ext}` → `photo_001.jpg`
- 可自定义起始序号、步长、位数

**元数据重命名（可选）**：
- 图片 EXIF 日期：格式如 `20260529_143025.jpg`（需 Pillow 或轻量 exif 库）
- 音频标题：使用音频文件内嵌标题命名（需 mutagen）
- 运行时检测依赖可用性，不可用时该选项灰显并提示

### 2.4 按时间归档（Tab 4）

**描述**：根据文件的修改时间（或创建时间）将文件归档到按时间命名的子文件夹中。

**功能点**：

| 编号 | 功能 | 优先级 | 说明 |
|------|------|--------|------|
| A-01 | 按年归档 | P0 | 归档到 `2026/` 子文件夹 |
| A-02 | 按年月归档 | P0 | 归档到 `2026/05/` 子文件夹 |
| A-03 | 按年月日归档 | P1 | 归档到 `2026/05/29/` 子文件夹 |
| A-04 | 时间属性选择 | P1 | 可选择按修改时间（mtime）或创建时间（ctime） |
| A-05 | 指定目标目录 | P0 | 归档来源目录和目标目录可不同 |
| A-06 | 压缩打包 | P1 | 归档后按时间周期生成 .zip 文件（使用标准库 zipfile） |
| A-07 | 归档后清理 | P2 | 可选归档后删除源文件（默认为移动，非复制） |

---

## 三、通用功能需求

### 3.1 预览模式（Dry-Run）

- 所有操作均支持预览，预览结果以列表形式展示"操作前 → 操作后"
- 预览模式下不修改任何文件
- GUI 中"执行"按钮前必须先"预览"

### 3.2 操作日志与撤销

**日志记录**：
- 每次操作记录：时间戳、操作类型、源路径、目标路径、操作结果
- 日志存储位置：`%APPDATA%/ClassiFile/operations.json`
- 日志格式：

```json
{
  "id": "op_20260529_143025",
  "timestamp": "2026-05-29T14:30:25",
  "type": "ext_classify",
  "operations": [
    {"src": "C:/Downloads/photo.jpg", "dst": "C:/Downloads/图片/photo.jpg", "status": "success"},
    {"src": "C:/Downloads/report.pdf", "dst": "C:/Downloads/文档/report.pdf", "status": "conflict_resolved", "actual_dst": "C:/Downloads/文档/report_1.pdf"}
  ]
}
```

**撤销机制**：
- 保留最近 20 次操作日志
- GUI 提供"撤销上次操作"按钮，按逆序还原所有文件移动/重命名
- 撤销操作本身也可被撤销（即重做）
- 撤销时若目标路径已存在文件，使用冲突处理策略

### 3.3 异常处理

| 异常场景 | 处理策略 |
|----------|----------|
| 权限不足 | 跳过该文件，记录错误日志，GUI 状态栏提示 |
| 文件被占用 | 跳过该文件，记录错误日志，GUI 状态栏提示 |
| 跨设备移动 | 自动 fallback 为 copy + delete，记录日志 |
| 目标磁盘空间不足 | 中止操作，提示用户，已执行的操作可撤销 |
| 路径过长（Windows 260字符限制） | 尝试使用长路径前缀 `\\?\`，失败则跳过并提示 |
| 符号链接/快捷方式 | 默认跳过，可选跟随 |

### 3.4 性能要求

- 使用生成器（`yield`）逐步扫描和处理文件，避免一次性加载所有文件到内存
- 处理大量文件（>10,000）时，GUI 保持响应（文件操作在后台线程执行）
- 进度条显示当前处理进度（已处理/总数）

---

## 四、界面设计

### 4.1 技术选型

采用 **Web 前端 + Python 后端** 分离架构：

| 层级 | 技术 | 说明 |
|------|------|------|
| 窗口容器 | PyWebView | 使用系统 WebView2（Edge 内核）渲染前端页面，提供 JS ↔ Python 双向通信桥 |
| 前端框架 | Vue 3（CDN 模式） | 响应式数据绑定、组件化开发，无需构建工具链 |
| 样式 | Tailwind CSS | 原子化 CSS，快速实现精美 UI，支持暗色主题 |
| 后端 | Python（现有模块） | 文件操作逻辑不变，通过 `api.py` 暴露接口给前端 |

**选型理由**：

- **UI 自由度**：Web 前端（HTML/CSS/JS）的 UI 表现力远超 Qt/tkinter，动画、布局、主题切换均可轻松实现
- **体积优势**：PyWebView 依赖约 2MB，远小于 PySide6（~80MB），打包后 exe 体积大幅缩减
- **开发效率**：Vue 响应式绑定免去手动 DOM 操作，Tailwind 原子化 CSS 快速出样式
- **零构建**：Vue 和 Tailwind 均通过 CDN 引入，开发时改文件即刷新生效，无需 Node.js/Webpack
- **后端复用**：现有 Python 文件操作模块（ext_classifier、renamer 等）完全不变，仅新增 `api.py` 桥接层

### 4.2 整体布局

```
┌──────────────────────────────────────────────────────────┐
│  ClassiFile                                    [─][□][×]  │  ← PyWebView 原生窗口
├──────────────────────────────────────────────────────────┤
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐    │
│  │扩展名分类 │ │关键词分类 │ │批量重命名 │ │ 时间归档  │    │  ← Tab 导航栏
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘    │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ┌─ 目录选择 ────────────────────────────────────────┐   │
│  │ 来源目录  [____________________________] [浏览]    │   │  ← 卡片式分组
│  │ 目标目录  [____________________________] [浏览]    │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  ┌─ 选项 ────────────────────────────────────────────┐   │
│  │ ☑ 递归扫描    冲突策略: [添加后缀 ▾]   未匹配: [移入未分类 ▾] │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  ┌─ 预览结果 ────────────────────────────────────────┐   │
│  │ 📦 将操作 45 个 | ⏭ 跳过 3 个 | ⚠️ 冲突 2 个       │   │  ← 统计摘要
│  │ ───────────────────────────────────────────────── │   │
│  │  photo.jpg   →   图片/photo.jpg                   │   │  ← 可滚动列表
│  │  report.pdf  →   文档/report.pdf                  │   │     行颜色区分
│  │  music.mp3   →   音乐/music.mp3                   │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  [████████████░░░░░░░░] 45%  (45/100)                    │  ← 进度条 + 百分比
│                                                          │
│  [ 🔍 预览 ]   [ ▶ 执行 ]   [ ↩ 撤销 ]                  │  ← 操作按钮
│                                                          │
├──────────────────────────────────────────────────────────┤
│  ✅ 就绪 | 已处理 45 个文件，跳过 3 个                     │  ← 底部状态栏
└──────────────────────────────────────────────────────────┘
```

### 4.3 各 Tab 页详细设计

#### Tab 1：扩展名分类

- 来源目录选择（必填，点击"浏览"调用 `pywebview.api.select_folder()`）
- 目标目录选择（可选，默认与来源目录相同）
- 递归扫描复选框
- 冲突策略下拉框（添加后缀 / 跳过 / 覆盖）
- 未匹配文件处理（移入"未分类" / 保持原处）
- 分类规则编辑按钮（打开规则编辑模态框）
- 预览/执行/撤销按钮

#### Tab 2：关键词分类

- 来源目录选择（必填）
- 目标目录选择（可选，默认为来源目录）
- 递归扫描复选框
- 映射规则列表（动态增删，Vue `v-for` 渲染）：
  - 每条规则：关键词输入框 → 文件夹名输入框 + 正则开关
  - 底部"添加规则"按钮
- 未匹配文件处理（移入"未分类" / 保持原处）
- 正则测试按钮
- 预览/执行/撤销按钮

#### Tab 3：批量重命名

- 目录选择（必填）
- 递归扫描复选框
- 重命名规则区域（单选互斥，Vue `v-if` 条件渲染对应参数面板）：
  - ○ 替换文本：查找 [___] 替换为 [___]
  - ○ 添加前缀/后缀：前缀 [___] 后缀 [___]
  - ○ 按序号重命名：模板 [___] 起始序号 [___] 位数 [___]
  - ○ 大小写转换：[全部大写 ▾]
  - ○ 删除文本：[___]
  - ○ 元数据重命名：[EXIF日期 ▾]（依赖可用时启用，否则 `disabled` + 提示）
- 文件筛选：扩展名过滤（如仅 `.jpg,.png`）
- 预览/执行/撤销按钮

#### Tab 4：时间归档

- 来源目录选择（必填）
- 目标目录选择（必填，可与来源不同）
- 递归扫描复选框
- 归档周期：年 / 年月 / 年月日（单选）
- 时间属性：修改时间 / 创建时间（单选）
- ☐ 归档后压缩为 zip
- ☐ 归档后删除源文件（默认关闭，需二次确认弹窗）
- 预览/执行/撤销按钮

### 4.4 主题与外观

- **主题切换**：通过 CSS 变量实现亮色/暗色主题，默认跟随系统 `prefers-color-scheme`
- **手动切换**：顶部导航栏提供主题切换按钮（太阳/月亮图标）
- **配色方案**：
  - 主色：`#6C5CE7`（紫色系品牌色）
  - 成功：`#00B894`
  - 警告：`#FDCB6E`
  - 错误：`#E17055`
  - 亮色背景：`#F8F9FA`
  - 暗色背景：`#1A1A2E`
- **卡片式分组**：每个功能区用圆角卡片（`rounded-xl shadow-sm border`）包裹
- **预览区行颜色区分**：移动=蓝色、跳过=灰色、冲突=橙色
- **窗口尺寸**：最小 800×550，默认 1080×720
- **字体**：主界面使用系统字体栈（`"Microsoft YaHei", "Segoe UI", sans-serif`），预览区等宽字体（`"Cascadia Code", "Consolas", monospace`）

### 4.5 交互规范

| 交互 | 实现 |
|------|------|
| 目录选择 | 点击"浏览"→ 调用 `pywebview.api.select_folder()` → 返回路径填入输入框 |
| 预览 | 点击"预览"→ 前端调用 `pywebview.api.xxx_preview()` → 结果渲染到预览列表 |
| 执行 | 点击"执行"→ 弹出确认对话框 → 确认后调用 `pywebview.api.xxx_execute()` |
| 撤销 | 点击"撤销"→ 弹出确认对话框 → 确认后调用 `pywebview.api.undo_last()` |
| 进度推送 | Python 端通过 `window.evaluate_js()` 主动推送进度到前端 |
| 操作反馈 | 成功/失败均使用 Toast 通知（右上角滑入，自动消失） |
| 执行前校验 | 目录为空或不存在时，输入框标红 + 提示文字，按钮禁用 |

---

## 五、技术规格

### 5.1 技术栈

| 类别 | 选型 | 说明 |
|------|------|------|
| 语言 | Python 3.10+ | 使用 match-case、类型提示等新特性 |
| 窗口容器 | PyWebView | 轻量 Web 视图容器，使用系统 WebView2（Edge 内核） |
| 前端框架 | Vue 3（CDN 模式） | 响应式数据绑定、组件化，零构建 |
| 样式 | Tailwind CSS（CDN） | 原子化 CSS，暗色主题支持 |
| 配置 | JSON（标准库 json） | 零额外依赖 |
| 压缩 | zipfile（标准库） | 归档压缩，零额外依赖 |
| 打包 | PyInstaller + UPX | 单文件 exe，压缩体积 |

### 5.2 依赖清单

**必选依赖**：

| 库 | 用途 | 体积影响 |
|----|------|----------|
| pywebview | Web 视图容器，提供 JS ↔ Python 桥 | ~2MB |

**可选依赖**：

| 库 | 用途 | 体积影响 | 加载策略 |
|----|------|----------|----------|
| Pillow | EXIF 日期重命名 | +15-25MB | 运行时检测，不可用时灰显 |
| mutagen | 音频元数据重命名 | +3MB | 运行时检测，不可用时灰显 |
| exif | 轻量 EXIF 读取（Pillow 替代） | +0.03MB | 优先使用，Pillow 作为 fallback |

**前端资源（打包时本地化）**：

| 资源 | 用途 | 体积 |
|------|------|------|
| vue.global.prod.js | Vue 3 运行时 | ~40KB |
| tailwind.min.css | Tailwind CSS（按需裁剪） | ~30-100KB |

### 5.3 项目结构

```
classifile/
├── classifile/
│   ├── __init__.py           # 包初始化，版本号
│   ├── __main__.py           # python -m classifile 入口，启动 PyWebView
│   ├── api.py                # 🆕 暴露给前端的 Python API 桥接层
│   ├── config.py             # 配置加载、合并、默认规则
│   ├── organizer.py          # 核心协调器，调度各功能模块
│   ├── ext_classifier.py     # 扩展名分类器
│   ├── name_classifier.py    # 文件名关键词分类器
│   ├── renamer.py            # 重命名功能（文本规则、序号、大小写）
│   ├── metadata_renamer.py   # 元数据重命名（可选，lazy import）
│   ├── archiver.py           # 时间归档与 zipfile 压缩
│   ├── utils.py              # 冲突处理、日志、dry-run、文件扫描
│   └── web/                  # 🆕 前端资源目录
│       ├── index.html        # 主页面
│       ├── app.js            # Vue 应用入口与路由
│       ├── components/       # Vue 组件
│       │   ├── ext-classify.js     # 扩展名分类组件
│       │   ├── name-classify.js    # 关键词分类组件
│       │   ├── rename.js           # 批量重命名组件
│       │   └── archive.js          # 时间归档组件
│       ├── styles/
│       │   └── main.css            # Tailwind 自定义样式 + CSS 变量
│       └── vendor/                 # 本地化的 CDN 库（打包用）
│           ├── vue.global.prod.js
│           └── tailwind.min.css
├── default_config.json       # 默认配置文件
├── build.spec                # PyInstaller 打包配置
└── pyproject.toml            # 项目元数据与依赖声明
```

### 5.4 打包配置

- **打包工具**：PyInstaller
- **输出模式**：单文件 exe（`--onefile`）
- **UPX 压缩**：启用（减小 30-40% 体积）
- **控制台窗口**：隐藏（`--noconsole` / `--windowed`）
- **图标**：`favicon.ico`
- **前端资源**：`classifile/web/` 目录整体打包进 exe（PyInstaller `--add-data`）
- **排除模块**：PySide6、tkinter.test、idlelib、unittest 等不需要的模块
- **目标体积**：不含可选依赖 ≤ 15MB；含 Pillow ≤ 35MB

### 5.5 配置系统

**配置加载顺序**（后者覆盖前者）：
1. 内置默认配置（硬编码在 `config.py` 中）
2. 程序目录下的 `default_config.json`
3. 用户配置文件 `%APPDATA%/ClassiFile/config.json`

**合并策略**：
- 字典类型：递归合并，用户配置的键覆盖默认配置的键
- 数组类型：用户配置**替换**默认数组，不追加
- 标量类型：用户配置覆盖默认值

### 5.6 关键接口设计

#### Python 文件操作接口（不变）

```python
def resolve_conflict(dest: Path, strategy: str = "suffix") -> Path:
    """解决文件名冲突，返回不冲突的目标路径。

    Args:
        dest: 目标路径
        strategy: 冲突策略，"suffix"添加后缀 | "skip"返回None | "overwrite"返回原路径

    Returns:
        不冲突的目标路径，strategy="skip"且冲突时返回 None
    """

def execute_operation(src: Path, dst: Path, dry_run: bool = False) -> bool:
    """统一的文件操作执行接口。

    根据 dry_run 决定是实际执行还是仅打印。
    同时记录操作日志用于撤销。

    Returns:
        操作是否成功
    """

def scan_files(directory: Path, recursive: bool = False, extensions: list[str] | None = None) -> Generator[Path, None, None]:
    """扫描目录中的文件（生成器）。

    Args:
        directory: 扫描目录
        recursive: 是否递归
        extensions: 扩展名过滤列表，None 表示不过滤

    Yields:
        文件路径
    """
```

#### JS ↔ Python 桥接接口（api.py）

```python
class Api:
    """暴露给前端的 Python API，通过 pywebview 的 js_api 机制自动注册。
    
    前端调用方式：await pywebview.api.方法名(参数)
    所有方法返回值自动序列化为 JSON。
    """

    # --- 通用 ---
    def select_folder(self) -> str | None:
        """打开系统文件夹选择对话框，返回选中路径"""

    def get_config(self) -> dict:
        """获取当前配置"""

    def save_config(self, config: dict) -> bool:
        """保存用户配置"""

    def check_metadata_available(self) -> dict:
        """检测元数据重命名依赖是否可用"""

    # --- 扩展名分类 ---
    def ext_classify_preview(self, src: str, dst: str | None,
                              recursive: bool, conflict: str, unmatched: str) -> list[dict]:
        """扩展名分类预览"""

    def ext_classify_execute(self, src: str, dst: str | None,
                              recursive: bool, conflict: str, unmatched: str) -> list[dict]:
        """扩展名分类执行"""

    # --- 关键词分类 ---
    def name_classify_preview(self, src: str, dst: str | None,
                               recursive: bool, rules: list[dict], unmatched: str) -> list[dict]:
        """关键词分类预览"""

    def name_classify_execute(self, src: str, dst: str | None,
                               recursive: bool, rules: list[dict], unmatched: str) -> list[dict]:
        """关键词分类执行"""

    # --- 批量重命名 ---
    def rename_preview(self, src: str, mode: str, params: dict,
                        recursive: bool, ext_filter: list[str] | None) -> list[dict]:
        """重命名预览"""

    def rename_execute(self, src: str, mode: str, params: dict,
                        recursive: bool, ext_filter: list[str] | None) -> list[dict]:
        """重命名执行"""

    # --- 时间归档 ---
    def archive_preview(self, src: str, dst: str, recursive: bool,
                         period: str, time_attr: str, compress: bool) -> list[dict]:
        """时间归档预览"""

    def archive_execute(self, src: str, dst: str, recursive: bool,
                         period: str, time_attr: str, compress: bool) -> list[dict]:
        """时间归档执行"""

    # --- 撤销 ---
    def undo_last(self) -> list[dict]:
        """撤销上次操作"""

    # --- 进度推送 ---
    # Python 端通过 webview.windows[0].evaluate_js()
    # 调用前端 JS 函数推送进度：
    #   evaluate_js("window.updateProgress(45, 100)")
```

#### 前端调用约定

```javascript
// 所有 API 调用均为异步，使用 await
const results = await pywebview.api.ext_classify_preview(
    srcDir, dstDir, recursive, conflictStrategy, unmatchedAction
);

// 进度回调：Python 端通过 evaluate_js 推送
window.updateProgress = function(current, total) {
    app.progress = Math.round(current / total * 100);
};

// 错误处理：API 抛异常时前端 catch
try {
    await pywebview.api.ext_classify_execute(...);
} catch (e) {
    showToast('error', e.message);
}
```

---

## 六、非功能需求

### 6.1 性能

| 指标 | 要求 |
|------|------|
| 启动时间 | ≤ 3 秒（冷启动，含 WebView2 初始化） |
| 扫描 10,000 文件 | ≤ 5 秒 |
| GUI 响应 | 文件操作期间界面不卡顿（Python 端在后台线程执行，通过 evaluate_js 推送进度） |
| 内存占用 | 空闲 ≤ 50MB，处理中 ≤ 200MB |
| 前端渲染 | 预览列表 1000 行内滚动流畅（虚拟滚动可选） |

### 6.2 兼容性

- **操作系统**：Windows 10 / 11（64 位）
- **Python**：3.10+（开发环境）
- **打包产物**：独立 exe，无需安装 Python

### 6.3 安全性

- 不修改系统文件或程序文件目录
- 覆盖操作需二次确认
- 操作日志不可篡改（仅追加）

---

## 七、里程碑计划

| 阶段 | 内容 | 交付物 |
|------|------|--------|
| M1 | 核心框架 + 扩展名分类 | 可运行的 GUI + ext_classifier |
| M2 | 关键词分类 + 批量重命名 | name_classifier + renamer |
| M3 | 时间归档 + 撤销功能 | archiver + 撤销机制 |
| M4 | 元数据重命名（可选） | metadata_renamer + 依赖检测 |
| M5 | 打包与优化 | exe 产物 + 体积优化 |

---

## 八、风险与缓解

| 风险 | 影响 | 缓解措施 |
|------|------|----------|
| Windows 10 早期版本未预装 WebView2 | 应用无法启动 | 首次启动检测 WebView2 可用性，缺失时自动下载安装 bootstrapper |
| PyWebView JS Bridge 异步调用延迟 | 大量文件预览时前端等待 | 后台线程处理 + `evaluate_js` 分批推送结果 |
| PyInstaller 单文件模式启动慢 | 用户体验差 | 考虑 `--onedir` 模式作为备选 |
| 文件操作中断（断电/崩溃） | 数据不一致 | 操作日志支持恢复检测，下次启动提示 |
| Windows 长路径限制 | 部分文件无法处理 | 使用 `\\?\` 前缀 + 注册表长路径支持检测 |
| 前端资源加载失败（CDN 不可用） | 开发模式下页面空白 | 开发时使用 CDN，打包时使用本地 vendor 目录 |
| Vue 3 CDN 版本无 SFC 编译器 | 无法使用 `.vue` 单文件组件 | 使用 `defineComponent` + 模板字符串或内联模板，功能等价 |

---

## 九、验收标准

1. 四大核心功能（扩展名分类、关键词分类、批量重命名、时间归档）均可正常使用
2. 所有操作均支持预览模式，预览结果与实际执行结果一致
3. 撤销功能可正确还原上次操作
4. GUI 在文件操作期间保持响应，进度条正常更新
5. 异常场景（权限不足、文件占用等）有明确提示，不崩溃
6. 打包后的 exe 可在 Windows 10/11 上独立运行
7. 不含可选依赖时 exe 体积 ≤ 15MB
