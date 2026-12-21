# AGENTS.md — 给后续 AI / 维护者的必读说明

> ⚠️ **改完必须上传 GitHub。** 任何对代码、样式、模板或文档的修改，最后一步都要 `git commit` 并 `git push` 到下面的仓库，否则线上不会更新。

## 仓库信息

| 项 | 值 |
|---|---|
| GitHub 仓库 | https://github.com/nailao946/system-panel-generator |
| 默认分支 | `main` |
| 本机目录 | `C:\Users\admin\Desktop\system\系统面板生成器`（就是本目录，已初始化 git） |
| remote | `origin` → `https://github.com/nailao946/system-panel-generator.git` |
| 认证 | 本机 Git Credential Manager 已保存 `nailao946` 的 GitHub 凭据；**不要改用 SSH**（本机 SSH key 只对 ME 仓库有权限） |

## 改完后必须执行（上传 GitHub）

```powershell
git add -A
git commit -m "feat/fix/docs: 简述本次改动"
git push origin main
```

- 若 push 被拒（non-fast-forward）：先 `git pull --rebase origin main` 再 push；**禁止 force push**。
- 若凭据没自动带上：`git -c credential.helper=manager push origin main`。
- 提交前用 `git status --short` 确认没有把本地临时文件带进去；推送后确认 `git status` 干净、`git log origin/main -1` 是本次提交。
- Git 提交身份（仓库本地已配置）：`nailao946 <1499964238@qq.com>`。

## 项目速览

- 纯前端、零依赖：双击 `index.html` 即用（Chrome / Edge / Firefox），无需安装、无需服务器、不联网。编辑器界面为中文。
- 关键文件：
  - `js/modules.js`：模块类型注册表 `window.MTYPES`（21 种）+ Canvas 2D 渲染引擎 `window.PANEL_RENDER`（`renderDoc(ctx, doc, scale, options)`）
  - `js/templates.js`：16 套内置模板 + 内置物品图标
  - `js/themes.js`：10 套配色主题、字体、画布尺寸预设、稀有度/状态色
  - `js/app.js`：编辑器状态、拖拽/缩放/对齐吸附、属性面板、图层、右键菜单、导出、`localStorage` 自动保存、URL 参数（`?tpl= &theme= &skin= &bg= &add= &doc= &png=1`）
  - `css/app.css`、`index.html`：界面与外壳
  - `test-render.js`：无头冒烟测试（Node.js，stub canvas，无需 npm 包）
  - `screenshots/`：README 用截图与风格参考图
- 改完必须跑测试并保持 0 异常：

```powershell
cd "C:\Users\admin\Desktop\system\系统面板生成器"
node test-render.js
# 期望：渲染测试完成: N 次渲染 / BG_RULE 规则断言 6/6 通过 / 外层异常 0 处
```

- 新增/修改模块、模板、主题、面板风格后，同步更新两份 README 中的数量与说明（21 模块 / 16 模板 / 10 主题 / 10 风格）。

## 不要提交的本地文件

- `.gitignore` 已忽略 `node_modules/`、`*.log`、系统垃圾文件。
- 以下调试残留写在本机 `.git/info/exclude` 里（不随仓库发布，也不要 `git add -f`）：
  `chk.txt`、`chk2.txt`、`dbg.txt`、`tr2.txt`、`syntax-out.txt`、`stress-url.txt`、`shot-main.png`（其副本已是 `screenshots/editor.png`）。
- 上级目录 `C:\Users\admin\Desktop\system\` 里的 4 张 `霓虹*.png` / `系统面板风格2.png` 是原始参考图，仓库里的副本在 `screenshots/`。

## 文档规则（必须保持）

- `README.md` 是**英文默认版**，开头标签必须是 `**English** | [简体中文](README.zh-CN.md)`。
- `README.zh-CN.md` 是**简体中文版**，开头标签必须是 `[English](README.md) | **简体中文**`。
- 任何功能、模块、模板、主题、快捷键、URL 参数、目录结构变化，**两份 README 都要同步更新**。

## 许可规则（不要改动）

- 许可：**Attribution-NonCommercial License 1.0 (ANCL-1.0)** — 禁止商用；转载必须署名 `nailao946` 并附仓库链接；二次开发必须注明来源并保持相同许可。见 `LICENSE`（英文，准据）/ `LICENSE.zh-CN.md`。
- 不要删除或替换 LICENSE 文件；新增第三方素材时注明来源并确认允许非商业使用。