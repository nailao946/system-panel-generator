<div align="center">

# 🖥️ System Panel Generator（系统面板生成器 · System Panel Studio）

[English](README.md) | **简体中文**

一款**零依赖、单页即可运行**的浏览器画布工具，用来制作赛博/科幻风格的「系统面板」——网文、AI 短剧、AI 漫剧、小说推文视频里常见的
系统弹窗、任务卡、奖励/商城、属性面板、抽奖转盘、结算界面。
双击 `index.html` 即用，无需安装、无需服务器、无需构建，完全离线。

[![License](https://img.shields.io/badge/License-ANCL--1.0%20(非商用%20%2B%20署名)-red?style=flat-square)](LICENSE.zh-CN.md)
![Frontend](https://img.shields.io/badge/Frontend-Vanilla%20JS%20%2B%20Canvas%202D-orange?style=flat-square&logo=javascript&logoColor=black)
![Runs offline](https://img.shields.io/badge/Offline-ready-green?style=flat-square)
![Modules](https://img.shields.io/badge/Modules-21-blueviolet?style=flat-square)
![Templates](https://img.shields.io/badge/Templates-16-blue?style=flat-square)
![Themes](https://img.shields.io/badge/Themes-10%20%C3%97%20Skins%2010-9cf?style=flat-square)

**▶️ [打开 index.html](index.html)** &nbsp;·&nbsp; 📄 [许可协议](LICENSE.zh-CN.md) &nbsp;·&nbsp; 🖼️ [截图](screenshots/)

</div>

![系统面板生成器编辑器](screenshots/editor.png)

> 界面本身目前是中文；面板里设计的文字可以是任意语言。

---

## ✨ 为什么做这个工具

AI 绘图 / 视频模型擅长人物和场景，但遇到**文字密集的 HUD 面板**（几十个清晰的中文标签、进度条、物品格、价格，还要按剧情反复改字）
就很容易翻车：文字乱码、想改一个字就得整张重新生成。

本工具改用 **Canvas 2D** 来渲染这类面板：

- 🔤 **文字就是真文字**——任意导出倍率（1× / 2× / 3×）都清晰，点一下就能改，不会出现 AI 错字
- 🧱 **所有内容都是可拖拽模块**——一套版式可以复用到整部剧，只改文字
- 🎞️ **导出透明背景 PNG**——直接丢进剪映 / PR 叠在 AI 生成的视频上做特效字卡

---

## 🎨 风格参考

内置主题与模板的灵感来自这类霓虹科幻 HUD 风格（参考图）：

| 生存系统总览 | 新手任务全息界面 |
|---|---|
| ![生存系统 HUD](screenshots/survival-system-hud.png) | ![新手任务全息界面](screenshots/newbie-quest-holo.png) |

| 霓虹商城网格 | 量子线框 UI |
|---|---|
| ![霓虹商城](screenshots/neon-mall.png) | ![量子风面板](screenshots/quantum-ui-style.png) |

---

## 🧩 功能特性

- 🧩 **21 种现成模块**：系统标题、提示文本、任务卡、奖励/商城列表、属性面板、进度条、终端日志、倒计时、数据网格、徽章/标签、人物信息、星级评价、装饰分割线、大数字/伤害、选择按钮组、系统弹窗、商城网格、货币余额栏、抽奖大转盘、十连抽结果、空白面板
- ⚡ **16 套一键模板**：按 1080×1920 竖屏设计，可自适应任意画布尺寸
- 🎨 **10 套配色主题 × 10 套面板风格**：配色与形状正交组合——赛博青、冰蓝数据、矩阵绿、神级黄金、血红警戒、深渊紫电、机甲粉紫、暗夜琥珀、白金科幻、青玉灵纹 × 科技HUD、玻璃拟态、硬派方框、蜂巢斜切、漫画面板、金箔双线、复古CRT、霓虹粗描边、像素风、金属铆钉板
- ✏️ **所见即所得**：拖拽/缩放，对齐参考线与吸附，Shift 多选，双击内联改字，右键菜单（编辑/复制/置顶/置底/锁定/隐藏/删除），图层面板可显隐与锁定
- 🖼️ **素材库**：上传自己的 PNG 图标（自动压缩到 256px 内并存入工程 JSON），物品/按钮/弹窗图标可直接选用
- 💾 **工程与自动保存**：工程可存为 JSON / 重新打开，浏览器 `localStorage` 自动保存，刷新不丢
- 📤 **高清导出**：1× / 2× / 3× PNG，可导出**全透明背景**，一键「复制图片」到剪贴板
- 🌌 **背景与特效**：渐变/纯色/透明底，六边形/方格/点阵网格，整体外框、扫描线、噪点颗粒、暗角、辉光氛围
- ↩️ **撤销 / 重做**（Ctrl+Z / Ctrl+Y）、缩放适应窗口、「收拢画布」一键把跑出画布的模块拉回来
- 🔗 **URL 参数**：`?tpl=`、`?theme=`、`?skin=`、`?bg=`、`?add=`、`?doc=`、`?png=1`，方便脚本化预览与批量出图
- 🪶 **零依赖**：4 个原生 JS 文件 + 1 个 CSS + 1 个 HTML，不用 npm、不用框架、不联网

---

## 🧱 模块库（21 种）

| 类型 key | 模块 | 作用 |
|---|---|---|
| `title` | 系统标题 | 主标题 + 英文副标题，`//` 装饰与角框 |
| `text` | 提示文本 | 多行文本，`【` 开头的行自动高亮 |
| `quest` | 任务卡 | 任务类型、标题、状态徽章、目标列表（自动换行/自适应）、进度条 |
| `reward` | 奖励/商城列表 | 带稀有度颜色的条目、数量与可选购买按钮 |
| `stats` | 属性面板 | 带数值与上限的属性条 |
| `progress` | 进度条 | 标签、百分比进度条、数值与后缀 |
| `terminal` | 终端日志 | 等宽日志行 + 闪烁光标 |
| `timer` | 倒计时 | 标签 + 大号倒计时数字 |
| `datagrid` | 数据网格 | 可设列数的键值格 |
| `badge` | 徽章/标签 | 六边形/胶囊徽章 + 图标 |
| `profile` | 人物信息 | 姓名、称号、等级 |
| `stars` | 星级评价 | 实心/空心星 + 标签 |
| `divider` | 装饰分割线 | 带菱形节点的科技分割线 |
| `bignum` | 大数字/伤害 | 前缀、超大数值、副标签 |
| `choices` | 选择按钮组 | A/B/… 选项，可竖排/横排，带选中态 |
| `dialog` | 系统弹窗/信息框 | 带图标与按钮的提示/警告弹窗 |
| `shop` | 商城网格 | 图标+名称+描述+价格的商品卡片网格 |
| `wallet` | 货币/余额栏 | 货币图标 + 余额 |
| `gacha` | 抽奖大转盘 | 带奖品的转盘 |
| `gachaGrid` | 十连抽结果 | 带稀有度光效的抽卡结果网格 |
| `panel` | 空白面板 | 空的带样式面板，用作布局容器 |

---

## 🎭 模板（16）· 主题（10）· 面板风格（10）

**模板**：经典系统提示 · 任务发布 · 宿主属性面板 · 升级结算 · 高危警告弹窗 · 生存系统总览 · 签到奖励 · 战斗通报 · 系统商城 · 抽奖大转盘 · 十连抽结果 · 任务弹窗（接取/拒绝）· 横排是/否抉择 · 金属风数据面板 · 系统主界面 · 空白画布。

**主题（配色）**：`cyber` 赛博青 · `ice` 冰蓝数据 · `matrix` 矩阵绿 · `gold` 神级黄金 · `alert` 血红警戒 · `void` 深渊紫电 · `mecha` 机甲粉紫 · `amber` 暗夜琥珀 · `chrome` 白金科幻 · `jade` 青玉灵纹。

**面板风格（边框/按钮整套）**：`hud` 科技HUD · `glass` 玻璃拟态 · `hard` 硬派方框 · `hex` 蜂巢斜切 · `comic` 漫画面板 · `gold` 金箔双线 · `crt` 复古CRT · `neon` 霓虹粗描边 · `pixel` 像素风 · `plate` 金属铆钉板。

---

## 🚀 快速开始

1. 下载 / 克隆本仓库
2. 双击 **`index.html`**，用 Chrome / Edge / Firefox 打开即可

所有操作都在本地完成，页面不会上传任何内容。

可选：运行冒烟测试（需要 Node.js）：

```bash
node test-render.js
# 渲染测试完成: 7046 次渲染
# BG_RULE 规则断言 6/6 通过
# 外层异常 0 处
```

---

## ✏️ 编辑指南

1. 左侧选一套**一键模板**（或从「空白画布」开始），再调整**主题**（配色）与**面板风格**（边框/按钮）
2. 在「＋ 添加模块」里加模块；点击画布上的模块，在右侧**属性面板**里改内容
3. **双击**模块（或文字）直接内联改字
4. **拖动**移动，拖圆形手柄或方块手柄缩放；与其他模块对齐时会出现橙色参考线并吸附
5. **右键**模块：编辑 / 复制 / 置顶 / 置底 / 锁定 / 隐藏 / 删除；右侧「图层」列表同样可操作
6. **画布尺寸**：选预设（1080×1920 竖屏、1080×1440、1080×1080、1440×1080、1920×1080、2560×1080…）或直接输入宽高
7. **背景与特效**：渐变 / 纯色 / 无（无 = 全透明并自动关闭特效）；六边形/方格/点阵；外框、扫描线、噪点、暗角、辉光
8. **导出**：选择 1× / 2× / 3× 后点「导出 PNG」或「复制图片」；「存工程 / 开工程」保存为 `.json`；作品会自动保存在浏览器 `localStorage`

---

## ⌨️ 键盘快捷键

| 快捷键 | 作用 |
|---|---|
| `Ctrl + Z` / `Ctrl + Shift + Z` / `Ctrl + Y` | 撤销 / 重做 |
| `Ctrl + D` | 复制选中模块 |
| `Ctrl + A` | 全选模块 |
| `Delete` / `Backspace` | 删除选中模块 |
| `方向键` | 微移 1px（按住 `Shift` = 10px） |
| `Esc` | 取消选择 |
| `Shift + 点击` | 加选 / 减选 |
| `空格 + 拖动` | 平移画布 |
| `鼠标滚轮` | 缩放画布（5%–200%） |

---

## 🎬 导出用于 AI 视频 / 短剧流程

- 「背景底」选**无**，或勾选**透明背景**，导出带 alpha 通道的 PNG
- 用 **2× 或 3×** 导出，视频里放大推拉后依然清晰
- 典型流程：AI 视频工具生成场景片段 → 透明面板 PNG 作为叠加层导入剪映 / CapCut / PR → 用关键帧做缩放、透明度、辉光动画
- 想要「同一版式、只换文字」的连续镜头：保留工程 JSON 只改文字，或用 `?doc=` URL 参数驱动页面再配合无头浏览器截图

---

## 🔗 URL 参数（自动化与预览）

在 `index.html?…` 后追加：

| 参数 | 示例 | 含义 |
|---|---|---|
| `tpl` | `?tpl=5` | 按序号套用模板（从 0 开始，顺序同模板列表） |
| `theme` | `?theme=cyber` | 强制指定配色主题 id |
| `skin` | `?skin=hud` | 强制指定面板风格 id |
| `bg` | `?bg=none` | 背景底：`grad` / `flat` / `none`（none = 全透明） |
| `add` | `?add=title,quest,terminal` | 按类型 key 追加模块 |
| `doc` | `?doc=<encodeURIComponent(JSON)>` | 载入完整的工程 JSON |
| `png` | `?png=1` | 只在黑底页面渲染导出结果（方便无头截图） |

示例：`index.html?tpl=0&theme=ice&skin=glass&png=1`。

---

## 📁 目录结构

```
system-panel-generator/
├─ index.html          单页编辑器外壳
├─ css/app.css         编辑器界面样式
├─ js/themes.js        配色主题、字体、画布预设、稀有度与状态色
├─ js/modules.js       模块类型注册表 + Canvas 2D 渲染引擎（PANEL_RENDER）
├─ js/templates.js     16 套内置模板 + 内置物品图标路径
├─ js/app.js           编辑器状态、交互、属性面板、图层、导出、URL 参数
├─ test-render.js      无头冒烟测试（stub canvas，Node.js，无需 npm 包）
├─ screenshots/        编辑器截图与风格参考图
├─ LICENSE             Attribution-NonCommercial License 1.0（ANCL-1.0）
├─ LICENSE.zh-CN.md    许可中文版
└─ README.md / README.zh-CN.md
```

`js/modules.js` 可独立使用，暴露 `window.PANEL_RENDER.renderDoc(ctx, doc, scale, options)`，可复用进自己的页面或批处理脚本（`{ transparent: true }` 输出透明底）。

---

## 🧪 测试

`test-render.js` 在 Node `vm` 沙箱里加载真实 JS 文件、用 stub canvas 上下文渲染「全部模板 × 主题 × 面板风格」以及所有模块类型，并捕获渲染器内部 try/catch 吞掉的绘制异常：

```
渲染测试完成: 7046 次渲染
BG_RULE 规则断言 6/6 通过
外层异常 0 处
```

---

## 🔍 兼容性说明

- 在 Chromium 系浏览器（Chrome / Edge）测试通过，Firefox 同样可用
- 字体列表以 Windows 自带字体为主（微软雅黑、黑体、等线、宋体、楷体、幼圆、仿宋、Consolas）；macOS / Linux 会回退到默认中文字体，字形宽度可能略有差异
- 「复制图片」使用异步剪贴板 API，需要安全上下文（Chrome / Edge 下 `file://` 或 `http://localhost` 均可）
- 素材库与文档保存在 `localStorage`（约 5MB 上限），重要工程请用「存工程」另存为 JSON 文件

---

## 🛠️ 技术栈

![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Canvas 2D](https://img.shields.io/badge/Canvas-2D%20API-E34F26?style=flat-square&logo=html5&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-test%20only-339933?style=flat-square&logo=nodedotjs&logoColor=white)

---

## 📄 开源许可

本项目采用 **署名-非商业性使用许可 1.0（ANCL-1.0）**，详见 [LICENSE.zh-CN.md](LICENSE.zh-CN.md)（中文）与 [LICENSE](LICENSE)（英文，冲突时以英文为准）：

- ✅ **允许**：非商业目的的免费使用、修改、分享
- ✅ **转载必须注明出处**：需署名原作者 **nailao946** 并附上本仓库链接
- ✅ **二次开发必须注明来源**：说明「基于 nailao946 的 System Panel Generator 二次开发」及修改内容，并以相同许可发布、公开源代码
- ❌ **禁止商用**：出售、付费分发、带广告/赞助的产品或服务、外包项目等，均需事先取得作者书面许可

你用本工具导出、由自己撰写文字与素材生成的面板图片归你所有。

---

## 🙏 致谢

- 设计、代码与内置模板：nailao946
- 基于浏览器原生 Canvas 2D API 构建，无任何第三方库
- `screenshots/` 中的图片为本项目制作的参考图

---

⭐️ From [nailao946](https://github.com/nailao946)