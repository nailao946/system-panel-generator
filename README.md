<div align="center">

# 🖥️ System Panel Generator

**English** | [简体中文](README.zh-CN.md)

A **zero-dependency, single-page browser tool** for designing cyberpunk "System" HUD panels (系统面板) —
status windows, quest pop-ups, shops, gacha wheels, attribute screens and reward summaries seen in
**web novels, AI short dramas, comic-drama videos and novel-promo clips**.
Open `index.html` by double-click and start designing — no installation, no server, no build step, works fully offline.

[![License](https://img.shields.io/badge/License-ANCL--1.0%20(Non--Commercial)%20%2B%20Attribution-red?style=flat-square)](LICENSE)
![Frontend](https://img.shields.io/badge/Frontend-Vanilla%20JS%20%2B%20Canvas%202D-orange?style=flat-square&logo=javascript&logoColor=black)
![Runs offline](https://img.shields.io/badge/Offline-ready-green?style=flat-square)
![Modules](https://img.shields.io/badge/Modules-21-blueviolet?style=flat-square)
![Templates](https://img.shields.io/badge/Templates-16-blue?style=flat-square)
![Themes](https://img.shields.io/badge/Themes-10%20%C3%97%20Skins%2010-9cf?style=flat-square)

**▶️ [Open index.html](index.html)** &nbsp;·&nbsp; 📄 [License](LICENSE) &nbsp;·&nbsp; 🖼️ [Screenshots](screenshots/)

</div>

![System Panel Studio editor](screenshots/editor.png)

> The editor UI is currently in Chinese. All text inside the panels you design can be any language, and issues in English are welcome.

---

## ✨ Why this tool

AI image and video generators are great at characters and scenes, but **text-heavy HUD panels** (dozens of crisp labels, progress bars, item grids and prices that must be edited again and again for every scene) are exactly where they struggle — text gets garbled and every change means regenerating the whole picture.

This tool renders those panels with the **Canvas 2D API** instead:

- 🔤 **Text is real text** — crisp at any export scale (1× / 2× / 3×), editable in one click, no AI typos.
- 🧱 **Everything is a draggable module** — re-use one style across a whole series, change only the words.
- 🎞️ **Transparent PNG export** — drop it straight onto AI-generated video in CapCut / Jianying / Premiere as an overlay.

---

## 🎨 Style references

The built-in themes and templates are inspired by this kind of neon sci-fi HUD look (concept references):

| Survival system overview | Newbie quest hologram |
|---|---|
| ![Survival system HUD](screenshots/survival-system-hud.png) | ![Newbie quest hologram](screenshots/newbie-quest-holo.png) |

| Neon mall / shop grid | Quantum wireframe UI |
|---|---|
| ![Neon mall](screenshots/neon-mall.png) | ![Quantum UI](screenshots/quantum-ui-style.png) |

---

## 🧩 Features

- 🧩 **21 ready-made modules** — titles, text, quest cards, reward/shop lists, stat bars, progress bars, terminals, countdown timers, data grids, badges, character profiles, star ratings, dividers, big numbers, choice buttons, system dialogs, shop grids, wallet bars, gacha wheels, 10-pull result screens, blank panels.
- ⚡ **16 one-click templates** — 1080×1920 vertical-first layouts, auto-scaled to any canvas size.
- 🎨 **10 colour themes × 10 panel skins** — colour and shape are independent: pick a palette (cyber cyan, ice blue, matrix green, divine gold, blood alert, abyss violet, mecha pink, night amber, chrome white, jade) and a skin (tech HUD, glassmorphism, hard frame, hex bevel, comic panel, gold foil, retro CRT, neon outline, pixel, riveted metal plate).
- ✏️ **Direct manipulation** — drag / resize with 8 handles, alignment guides & snapping, Shift multi-select, inline text editing by double-click, right-click context menu (edit / duplicate / bring to front / send to back / lock / hide / delete), layer panel with visibility & lock toggles.
- 🖼️ **Asset library** — upload your own PNG icons (auto-compressed to ≤ 256 px, stored in the project JSON), usable as item / button / dialog icons.
- 💾 **Project files & auto-save** — save / open project as JSON, plus `localStorage` auto-save so a refresh never loses work.
- 📤 **High-quality PNG export** — 1× / 2× / 3×, optional **fully transparent background** for video compositing, one-click "copy image" to clipboard.
- 🌌 **Background & effects** — gradient / flat / transparent background, hex / grid / dot patterns, outer frame, scanlines, film grain, vignette, ambient glow.
- ↩️ **Undo / redo** (Ctrl+Z / Ctrl+Y), zoom & fit, "gather canvas" button that pulls stray modules back inside the canvas.
- 🔗 **URL parameters** for scripted previews and batch rendering (`?tpl=`, `?theme=`, `?skin=`, `?png=1`, `?doc=`, …).
- 🪶 **Zero dependencies** — four vanilla JS files, one CSS file, one HTML file. No npm, no framework, no network.

---

## 🧱 Module library (21)

| Key | Module | What it renders |
|---|---|---|
| `title` | System title | Main title + English subtitle, `//` slashes and corner-bracket decorations |
| `text` | Hint text | Multi-line text; lines starting with `【` are highlighted automatically |
| `quest` | Quest card | Tag, title, status badge, objective list with auto-fit, progress bar |
| `reward` | Reward / shop list | Item rows with rarity colours, amounts and an optional buy button |
| `stats` | Attribute panel | Labelled attribute bars with values and max |
| `progress` | Progress bar | Label, percentage bar, value & suffix |
| `terminal` | Terminal log | Monospace log lines with blinking cursor |
| `timer` | Countdown | Label + big digital countdown text |
| `datagrid` | Data grid | Key/value cells in a configurable column grid |
| `badge` | Badge / tag | Hex / pill badge with icon |
| `profile` | Character profile | Name, title, level |
| `stars` | Star rating | Filled / empty stars with label |
| `divider` | Decorative divider | Tech line with diamond marker |
| `bignum` | Big number | Prefix, huge value, sub-label (damage / total EXP) |
| `choices` | Choice buttons | A/B/… option list, vertical or horizontal, with a selected state |
| `dialog` | System dialog | Information / warning pop-up with icon and buttons |
| `shop` | Shop grid | Grid of item cards with icon, name, description, price |
| `wallet` | Currency bar | Currency icon + balance chips |
| `gacha` | Gacha wheel | Spinning prize wheel with prize entries |
| `gachaGrid` | 10-pull results | Grid of pulled items with rarity glow |
| `panel` | Blank panel | Empty styled panel as a layout container |

---

## 🎭 Templates (16) · Themes (10) · Skins (10)

**Templates:** Classic system prompt · Mission issued · Host status panel · Level-up settlement · High-risk warning pop-up · Survival system overview · Daily check-in · Battle report · System shop · Lucky draw wheel · 10-pull results · Quest pop-up (accept / decline) · Horizontal yes / no choice · Metal data panel · System main screen · Blank canvas.

**Themes (colour):** `cyber` 赛博青 · `ice` 冰蓝数据 · `matrix` 矩阵绿 · `gold` 神级黄金 · `alert` 血红警戒 · `void` 深渊紫电 · `mecha` 机甲粉紫 · `amber` 暗夜琥珀 · `chrome` 白金科幻 · `jade` 青玉灵纹.

**Skins (shape & decorations):** `hud` 科技HUD · `glass` 玻璃拟态 · `hard` 硬派方框 · `hex` 蜂巢斜切 · `comic` 漫画面板 · `gold` 金箔双线 · `crt` 复古CRT · `neon` 霓虹粗描边 · `pixel` 像素风 · `plate` 金属铆钉板.

---

## 🚀 Quick start

1. Download / clone this repository.
2. Double-click **`index.html`** — it opens in Chrome, Edge or Firefox. That's it.

Everything runs locally; the page never uploads anything.

To run the smoke tests (optional, needs Node.js):

```bash
node test-render.js
# 渲染测试完成: 7046 次渲染
# BG_RULE 规则断言 6/6 通过
# 外层异常 0 处
```

---

## ✏️ Editing guide

1. **Pick a template** on the left (or start from *Blank canvas*), then adjust **theme** (colours) and **skin** (borders/buttons).
2. **Add modules** from *＋ 添加模块*; click a module on the canvas to edit its fields in the right-hand **properties panel**.
3. **Double-click** a module (or its text) to edit the text inline.
4. **Drag** to move, drag the round handle or square handles to resize; orange guides appear when edges / centres align with other modules.
5. **Right-click** a module for edit / duplicate / bring to front / send to back / lock / hide / delete. The **Layers** list on the right offers the same controls.
6. **Canvas size**: choose a preset (1080×1920 vertical, 1080×1440, 1080×1080, 1440×1080, 1920×1080, 2560×1080 …) or type any width / height.
7. **Background & effects**: gradient / flat / none (none = fully transparent and turns off effects), hex / grid / dot pattern, outer frame, scanlines, grain, vignette, glow.
8. **Export**: pick 1× / 2× / 3× and click **Export PNG**, or **Copy image**. Use **Save project / Open project** for `.json` files. Your work is auto-saved in the browser (`localStorage`).

---

## ⌨️ Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + Z` / `Ctrl + Shift + Z` / `Ctrl + Y` | Undo / redo |
| `Ctrl + D` | Duplicate selected module(s) |
| `Ctrl + A` | Select all modules |
| `Delete` / `Backspace` | Delete selected module(s) |
| `Arrow keys` | Nudge selected module(s) by 1 px (`Shift` = 10 px) |
| `Esc` | Clear selection |
| `Shift + click` | Add / remove from selection |
| `Space + drag` | Pan the canvas |
| `Mouse wheel` over the canvas | Zoom (5 % – 200 %) |

---

## 🎬 Exporting for AI video / short-drama workflows

- Choose **background → none (无)** or tick **transparent background** to export a PNG with an alpha channel.
- Export at **2× or 3×** so the panel stays sharp after zooming / panning in the video editor.
- Typical workflow: generate a scene clip with an AI video tool → import the transparent panel PNG as an overlay layer in Jianying / CapCut / Premiere → animate scale / opacity / glow with keyframes.
- To make a sequence of panels with identical layout but different text, keep the project JSON and only edit the text fields (or drive the page with `?doc=` URL parameters and screenshot it in headless Edge/Chrome).

---

## 🔗 URL parameters (automation & previews)

Append parameters to `index.html?…`:

| Parameter | Example | Meaning |
|---|---|---|
| `tpl` | `?tpl=5` | Apply template by index (0-based, same order as the template list) |
| `theme` | `?theme=cyber` | Force a colour theme id |
| `skin` | `?skin=hud` | Force a panel skin id |
| `bg` | `?bg=none` | Background base: `grad` / `flat` / `none` (none = transparent) |
| `add` | `?add=title,quest,terminal` | Append modules by type key |
| `doc` | `?doc=<encodeURIComponent(JSON)>` | Load a complete panel document JSON |
| `png` | `?png=1` | Render only the exported PNG result on a black page (for headless screenshots) |

Example: `index.html?tpl=0&theme=ice&skin=glass&png=1`.

---

## 📁 Project structure

```
system-panel-generator/
├─ index.html          Single-page editor shell
├─ css/app.css         Editor UI styles
├─ js/themes.js        Colour themes, fonts, canvas presets, rarity & status colours
├─ js/modules.js       Module type registry + Canvas 2D rendering engine (PANEL_RENDER)
├─ js/templates.js     16 built-in templates + built-in item icon paths
├─ js/app.js           Editor state, interactions, properties panel, layers, export, URL params
├─ test-render.js      Headless smoke test (stubbed canvas, Node.js, no npm packages)
├─ screenshots/        Editor screenshot and style references
├─ LICENSE             Attribution-NonCommercial License 1.0 (ANCL-1.0)
├─ LICENSE.zh-CN.md    Chinese version of the license
└─ README.md / README.zh-CN.md
```

`js/modules.js` is self-contained and exposes `window.PANEL_RENDER.renderDoc(ctx, doc, scale, options)` — you can reuse the renderer in your own page or batch script (pass `{ transparent: true }` for an alpha background).

---

## 🧪 Testing

`test-render.js` loads the real JS files in a Node `vm` sandbox with a stub canvas context and renders every template × theme × skin combination plus every module type, catching exceptions swallowed inside the renderer:

```
渲染测试完成: 7046 次渲染
BG_RULE 规则断言 6/6 通过
外层异常 0 处
```

---

## 🔍 Compatibility notes

- Tested in Chromium-based browsers (Chrome / Edge); Firefox works as well.
- The font list focuses on fonts shipped with Windows (Microsoft YaHei, SimHei, DengXian, SimSun, KaiTi, YouYuan, FangSong, Consolas). On macOS / Linux the browser falls back to a default CJK font — you can still change any text's colour/size, just expect slightly different glyph metrics.
- "Copy image" uses the async Clipboard API, which requires a secure context (`file://` or `http://localhost` works in Chrome/Edge).
- Large asset libraries and very large documents are limited by `localStorage` (~5 MB); use **Save project** to keep important work as a JSON file.

---

## 🛠️ Tech Stack

![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Canvas 2D](https://img.shields.io/badge/Canvas-2D%20API-E34F26?style=flat-square&logo=html5&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-test%20only-339933?style=flat-square&logo=nodedotjs&logoColor=white)

---

## 📄 License

This project is **source-available for non-commercial use** under the
**Attribution-NonCommercial License 1.0 (ANCL-1.0)** — see [LICENSE](LICENSE) (English) and [LICENSE.zh-CN.md](LICENSE.zh-CN.md) (中文).

You are free to use, modify and share it for **non-commercial** purposes, provided that:

- ✅ **Credit the source** — any repost / redistribution must credit **nailao946** and link back to this repository;
- ✅ **Derivatives must credit the source** — clearly state "based on System Panel Generator by nailao946", note your changes, and keep the same license;
- ❌ **No commercial use** — selling, paid distribution, ad-supported products, client work, paid services, etc. require prior written permission from the author.

Panels you export from your own text and materials are yours to use.

---

## 🙏 Credits

- Design, code and built-in templates: nailao946.
- Built with the browser's native Canvas 2D API — no third-party libraries.
- Screenshots in `screenshots/` are reference images created for this project.

---

⭐️ From [nailao946](https://github.com/nailao946)