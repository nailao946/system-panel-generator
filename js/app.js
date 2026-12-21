/* ============ 主程序：状态 / 交互 / UI / 导出 ============ */
(function () {
  const { renderDoc } = window.PANEL_RENDER;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const uid = (() => { let i = 1; return () => 'm' + (i++); })();
  const clone = o => JSON.parse(JSON.stringify(o));

  let doc, sel = [], view = { zoom: .3, fit: true };
  let history = [], hIndex = -1, drag = null, guides = [];

  // ---------- 工具 ----------
  function getVal(o, path) { return path.split('.').reduce((a, k) => a == null ? a : a[k], o); }
  function setVal(o, path, v) {
    const ks = path.split('.'); let t = o;
    for (let i = 0; i < ks.length - 1; i++) { if (t[ks[i]] == null) t[ks[i]] = {}; t = t[ks[i]]; }
    t[ks.at(-1)] = v;
  }
  function toast(msg, ok) {
    const t = $('#toast');
    t.textContent = msg; t.className = 'show' + (ok === false ? ' err' : '');
    clearTimeout(t._h); t._h = setTimeout(() => t.className = '', 2200);
  }
  function selMods() { return sel.map(id => doc.modules.find(m => m.id === id)).filter(Boolean); }
  function topGroup() { // 单选时返回包含该模块的面板组（近似：无分组，直接返回模块）
    return selMods();
  }

  // ---------- 历史 / 保存 ----------
  function snapshot() { return JSON.stringify({ doc, sel }); }
  function historyPush() {
    history = history.slice(0, hIndex + 1);
    history.push(snapshot());
    if (history.length > 60) history.shift();
    hIndex = history.length - 1;
  }
  function undo() { if (hIndex > 0) { hIndex--; restore(history[hIndex]); } }
  function redo() { if (hIndex < history.length - 1) { hIndex++; restore(history[hIndex]); } }
  function restore(s) {
    const o = JSON.parse(s); doc = o.doc; sel = o.sel || [];
    if (!doc.assets) doc.assets = {};
    registerAssets();
    syncDocUI(); buildProps(); buildLayers(); render(); save();
  }
  let saveT;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => { try { localStorage.setItem('syspanel-doc', JSON.stringify(doc)); } catch (e) { } }, 300);
  }
  function commit() { historyPush(); save(); render(); }

  // ---------- 视图 ----------
  function fitZoom() {
    const vp = $('#viewport');
    view.zoom = clamp(Math.min((vp.clientWidth - 70) / doc.w, (vp.clientHeight - 70) / doc.h), .04, 2);
    applyZoom();
  }
  function applyZoom() {
    const wrap = $('#canvasWrap');
    wrap.style.width = doc.w * view.zoom + 'px';
    wrap.style.height = doc.h * view.zoom + 'px';
    const cv = $('#cv'), ov = $('#ov'), dpr = devicePixelRatio || 1;
    cv.style.width = doc.w * view.zoom + 'px'; cv.style.height = doc.h * view.zoom + 'px';
    ov.width = Math.round(doc.w * view.zoom * dpr); ov.height = Math.round(doc.h * view.zoom * dpr);
    ov.style.width = '100%'; ov.style.height = '100%';
    $('#zoomLabel').textContent = Math.round(view.zoom * 100) + '%';
    render();
  }

  const cv = $('#cv'), ov = $('#ov');
  function render() {
    if (cv.width !== doc.w || cv.height !== doc.h) { cv.width = doc.w; cv.height = doc.h; }
    const ctx = cv.getContext('2d');
    renderDoc(ctx, doc, 1, { transparent: !!doc.transparent });
    $('#canvasWrap').classList.toggle('trans', !!doc.transparent);
    renderOverlay();
  }
  function renderOverlay() {
    const c = ov.getContext('2d'), dpr = devicePixelRatio || 1, z = view.zoom;
    c.setTransform(dpr * z, 0, 0, dpr * z, 0, 0);
    c.clearRect(0, 0, doc.w, doc.h);
    const mods = selMods();
    for (const m of mods) {
      c.strokeStyle = '#38bdf8'; c.lineWidth = 1.4 / z;
      c.setLineDash([6 / z, 4 / z]);
      c.strokeRect(m.x, m.y, m.w, m.h);
      c.setLineDash([]);
    }
    if (mods.length === 1) {
      const m = mods[0];
      const hs = 9 / z;
      c.fillStyle = '#38bdf8'; c.strokeStyle = '#fff'; c.lineWidth = 1.5 / z;
      for (const [hx, hy] of handlePts(m)) {
        c.beginPath(); c.rect(hx - hs / 2, hy - hs / 2, hs, hs); c.fill(); c.stroke();
      }
      // 右上角删除按钮（可点击）
      const [dx, dy] = delBtnPos(m), dr = 14 / z;
      c.beginPath(); c.arc(dx, dy, dr, 0, 7);
      c.fillStyle = '#ef4444'; c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 1.6 / z; c.stroke();
      c.beginPath();
      const k = dr * .42;
      c.moveTo(dx - k, dy - k); c.lineTo(dx + k, dy + k);
      c.moveTo(dx + k, dy - k); c.lineTo(dx - k, dy + k);
      c.strokeStyle = '#fff'; c.lineWidth = 2.2 / z; c.stroke();
    }
    // 对齐参考线
    if (guides.length) {
      c.strokeStyle = '#f472b6'; c.lineWidth = 1 / z;
      for (const g of guides) {
        c.beginPath();
        if (g.v) { c.moveTo(g.v, 0); c.lineTo(g.v, doc.h); }
        else { c.moveTo(0, g.h); c.lineTo(doc.w, g.h); }
        c.stroke();
      }
    }
  }
  function handlePts(m) {
    const { x, y, w, h } = m;
    return [[x, y], [x + w / 2, y], [x + w, y], [x + w, y + h / 2], [x + w, y + h], [x + w / 2, y + h], [x, y + h], [x, y + h / 2]];
  }
  function hitHandle(px, py) {
    if (sel.length !== 1) return null;
    const m = selMods()[0], hs = 10 / view.zoom;
    const names = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
    const pts = handlePts(m);
    for (let i = 0; i < 8; i++) {
      if (Math.abs(px - pts[i][0]) <= hs && Math.abs(py - pts[i][1]) <= hs) return { m, dir: names[i] };
    }
    return null;
  }
  function delBtnPos(m) { return [m.x + m.w, m.y]; }
  function hitDelBtn(px, py) {
    if (sel.length !== 1) return null;
    const m = selMods()[0];
    if (!m) return null;
    const [dx, dy] = delBtnPos(m), r = 16 / view.zoom;
    return Math.abs(px - dx) <= r && Math.abs(py - dy) <= r ? m : null;
  }
  function hitModule(px, py) {
    for (let i = doc.modules.length - 1; i >= 0; i--) {
      const m = doc.modules[i];
      if (m.visible === false || m.locked) continue;
      let lx = px, ly = py;
      if (m.rot) {
        const cx = m.x + m.w / 2, cy = m.y + m.h / 2, a = -m.rot * Math.PI / 180;
        const dx = px - cx, dy = py - cy;
        lx = cx + dx * Math.cos(a) - dy * Math.sin(a);
        ly = cy + dx * Math.sin(a) + dy * Math.cos(a);
      }
      if (lx >= m.x && lx <= m.x + m.w && ly >= m.y && ly <= m.y + m.h) return m;
    }
    return null;
  }

  // ---------- 鼠标交互 ----------
  function docPos(e) {
    const r = ov.getBoundingClientRect();
    return [(e.clientX - r.left) / view.zoom, (e.clientY - r.top) / view.zoom];
  }
  ov.addEventListener('mousedown', e => {
    if (e.button === 2) return; // 右键交给菜单
    if (e.button === 1 || spaceDown) { startPan(e); return; }
    const [px, py] = docPos(e);
    if (hitDelBtn(px, py)) { deleteSel(); return; }
    const hh = hitHandle(px, py);
    if (hh) {
      drag = { kind: 'resize', ...hh, start: [px, py], orig: { x: hh.m.x, y: hh.m.y, w: hh.m.w, h: hh.m.h }, moved: false };
      return;
    }
    const m = hitModule(px, py);
    if (m) {
      if (e.shiftKey) {
        sel.includes(m.id) ? sel = sel.filter(i => i !== m.id) : sel.push(m.id);
      } else if (!sel.includes(m.id)) {
        sel = [m.id];
      }
      const mods = selMods();
      drag = {
        kind: 'move',
        start: [px, py],
        orig: mods.map(mm => ({ m: mm, x: mm.x, y: mm.y })),
        moved: false,
      };
      buildProps(); buildLayers(); render();
    } else {
      sel = []; buildProps(); buildLayers(); render();
    }
  });
  window.addEventListener('mousemove', e => {
    if (!drag || drag.kind === 'pan') return;
    const [px, py] = docPos(e);
    const dx = px - drag.start[0], dy = py - drag.start[1];
    if (Math.abs(dx) + Math.abs(dy) > 2) drag.moved = true;
    if (drag.kind === 'move') {
      guides = [];
      const thr = 8 / view.zoom;
      const others = doc.modules.filter(m => !drag.orig.find(o => o.m === m));
      drag.orig.forEach((o, i) => {
        let nx = o.x + dx, ny = o.y + dy;
        if (e.altKey) { o.m.x = nx; o.m.y = ny; return; }
        // 吸附（仅第一个模块计算，整体平移）
        if (i === 0) {
          const cand = { xs: [0, doc.w / 2, doc.w], ys: [0, doc.h / 2, doc.h] };
          others.forEach(om => { cand.xs.push(om.x, om.x + om.w / 2, om.x + om.w); cand.ys.push(om.y, om.y + om.h / 2, om.y + om.h); });
          let bx = null, bd = 1e9, by = null, bd2 = 1e9;
          for (const gx of cand.xs) for (const ex of [nx, nx + o.m.w / 2, nx + o.m.w]) {
            const d = Math.abs(gx - ex); if (d < thr && d < bd) { bd = d; bx = gx - (ex - nx); if (gx === ex) guides.push({ v: gx }); }
          }
          for (const gy of cand.ys) for (const ey of [ny, ny + o.m.h / 2, ny + o.m.h]) {
            const d = Math.abs(gy - ey); if (d < thr && d < bd2) { bd2 = d; by = gy - (ey - ny); if (gy === ey) guides.push({ h: gy }); }
          }
          nx = bx == null ? nx : bx; ny = by == null ? ny : by;
        }
        const ddx = nx - o.x, ddy = ny - o.y;
        o.m.x = o.x + ddx; o.m.y = o.y + ddy;
        // 保底：模块至少留 40px 在画布内，避免拖丢后彻底够不着
        const keep = 40;
        o.m.x = clamp(o.m.x, -o.m.w + keep, doc.w - keep);
        o.m.y = clamp(o.m.y, -o.m.h + keep, doc.h - keep);
      });
      guides = guides.slice(0, 4);
      render();
    } else if (drag.kind === 'resize') {
      const m = drag.m, o = drag.orig, d = drag.dir;
      let x = o.x, y = o.y, w = o.w, h = o.h;
      if (d.includes('e')) w = o.w + dx;
      if (d.includes('s')) h = o.h + dy;
      if (d.includes('w')) { w = o.w - dx; x = o.x + dx; }
      if (d.includes('n')) { h = o.h - dy; y = o.y + dy; }
      m.w = Math.max(30, w); m.h = Math.max(24, h);
      m.x = x; m.y = y;
      render();
    }
  });
  window.addEventListener('mouseup', () => {
    if (drag && drag.moved) commit(); else render();
    guides = []; drag = null;
  });
  // 滚轮缩放
  $('#viewport').addEventListener('wheel', e => {
    e.preventDefault();
    const f = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    view.zoom = clamp(view.zoom * f, .05, 2);
    applyZoom();
  }, { passive: false });
  // 平移
  let pan = null, spaceDown = false;
  function startPan(e) { pan = { x: e.clientX, y: e.clientY, sl: $('#viewport').scrollLeft, st: $('#viewport').scrollTop }; drag = { kind: 'pan' }; }
  window.addEventListener('mousemove', e => {
    if (pan) { $('#viewport').scrollLeft = pan.sl - (e.clientX - pan.x); $('#viewport').scrollTop = pan.st - (e.clientY - pan.y); }
  });
  window.addEventListener('mouseup', () => pan = null);

  // ---------- 内联文字编辑 ----------
  ov.addEventListener('dblclick', e => {
    const [px, py] = docPos(e);
    const m = hitModule(px, py);
    if (!m) return;
    const key = (window.MTYPES[m.type] || {}).editText;
    if (!key) { toast('该模块请在右侧属性面板编辑'); return; }
    openInline(m, key);
  });
  function openInline(m, key) {
    const ta = $('#inlineEdit');
    const isLines = key === 'props.lines';
    const val = getVal(m, key);
    ta.value = isLines ? (val || []).join('\n') : (val == null ? '' : String(val));
    ta.hidden = false;
    const z = view.zoom;
    ta.style.left = m.x * z + 'px';
    ta.style.top = m.y * z + 'px';
    ta.style.width = m.w * z + 'px';
    ta.style.height = m.h * z + 'px';
    ta.style.fontSize = clamp(26 * z, 12, 40) + 'px';
    ta.focus(); ta.select();
    ta.onblur = () => {
      ta.hidden = true;
      const v = ta.value;
      setVal(m, key, isLines ? v.split('\n').filter(s => s.trim()) : v);
      commit(); buildProps();
    };
    ta.onkeydown = ev => {
      if (ev.key === 'Escape') { ta.onblur = null; ta.hidden = true; }
      if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ta.blur(); }
      ev.stopPropagation();
    };
  }

  // ---------- 键盘 ----------
  window.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select'].includes(tag)) return;
    if (e.code === 'Space') { spaceDown = true; e.preventDefault(); }
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key === 'z') { e.shiftKey ? redo() : undo(); e.preventDefault(); return; }
    if (ctrl && e.key === 'y') { redo(); e.preventDefault(); return; }
    if (ctrl && e.key === 'd') { e.preventDefault(); duplicateSel(); return; }
    if (ctrl && e.key === 'a') { e.preventDefault(); sel = doc.modules.map(m => m.id); buildProps(); buildLayers(); render(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { deleteSel(); return; }
    if (e.key === 'Escape') { sel = []; buildProps(); buildLayers(); render(); return; }
    const step = e.shiftKey ? 10 : 1;
    const nudge = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (nudge && sel.length) {
      e.preventDefault();
      selMods().forEach(m => { m.x += nudge[0]; m.y += nudge[1]; });
      commit();
    }
  });
  window.addEventListener('keyup', e => { if (e.code === 'Space') spaceDown = false; });

  // ---------- 模块操作 ----------
  // 视口中心换算到「画布坐标系」（必须减去画布的居中偏移，否则新模块会落到画布外）
  function viewCenterDoc() {
    const vp = $('#viewport'), wr = $('#canvasWrap').getBoundingClientRect();
    const vr = vp.getBoundingClientRect();
    return [
      (vr.left + vr.width / 2 - wr.left) / view.zoom,
      (vr.top + vr.height / 2 - wr.top) / view.zoom,
    ];
  }
  // 把模块夹进画布范围（模块比画布还大时贴左上角）
  function fitInCanvas(m) {
    m.x = Math.round(clamp(m.x, 0, Math.max(0, doc.w - m.w)));
    m.y = Math.round(clamp(m.y, 0, Math.max(0, doc.h - m.h)));
    return m;
  }
  function addModule(type) {
    const def = window.MTYPES[type];
    if (!def) return;
    const [cx, cy] = viewCenterDoc();
    const m = fitInCanvas({
      id: uid(), type, visible: true, locked: false, opacity: 1, rot: 0,
      x: Math.round(cx - def.def.w / 2), y: Math.round(cy - def.def.h / 2),
      w: def.def.w, h: def.def.h, props: clone(def.def.props),
    });
    doc.modules.push(m); sel = [m.id];
    commit(); buildProps(); buildLayers();
    toast('已添加：' + def.name);
  }
  function gatherModules(quiet) {
    if (!Array.isArray(doc.modules)) return 0;
    let n = 0;
    doc.modules.forEach(m => {
      const x = Math.round(clamp(m.x, 0, Math.max(0, doc.w - m.w)));
      const y = Math.round(clamp(m.y, 0, Math.max(0, doc.h - m.h)));
      if (x !== m.x || y !== m.y) { m.x = x; m.y = y; n++; }
    });
    if (n) { commit(); buildLayers(); if (!quiet) toast(`已收拢 ${n} 个出界模块`); }
    else if (!quiet) toast('所有模块都在画布内');
    return n;
  }
  function duplicateSel() {
    const mods = selMods(); if (!mods.length) return;
    const news = mods.map(m => {
      const n = clone(m); n.id = uid(); n.x += 24; n.y += 24; return fitInCanvas(n);
    });
    doc.modules.push(...news); sel = news.map(n => n.id);
    commit(); buildProps(); buildLayers(); toast('已复制');
  }
  function deleteSel() {
    if (!sel.length) return;
    doc.modules = doc.modules.filter(m => !sel.includes(m.id));
    sel = []; commit(); buildProps(); buildLayers(); toast('已删除');
  }
  function layerMove(dir) {
    const mods = selMods(); if (!mods.length) return;
    const idxs = mods.map(m => doc.modules.indexOf(m));
    idxs.sort((a, b) => dir > 0 ? b - a : a - b);
    for (const i of idxs) {
      const j = i + dir;
      if (j < 0 || j >= doc.modules.length) continue;
      [doc.modules[i], doc.modules[j]] = [doc.modules[j], doc.modules[i]];
    }
    commit(); buildLayers();
  }
  function layerTop() {
    const mods = selMods(); if (!mods.length) return;
    doc.modules = doc.modules.filter(m => !mods.includes(m)).concat(mods);
    commit(); buildLayers(); render();
  }
  function layerBottom() {
    const mods = selMods(); if (!mods.length) return;
    doc.modules = mods.concat(doc.modules.filter(m => !mods.includes(m)));
    commit(); buildLayers(); render();
  }

  // ---------- 右键菜单 ----------
  let ctxMenuEl = null;
  ov.addEventListener('contextmenu', e => {
    e.preventDefault();
    const [px, py] = docPos(e);
    const m = hitModule(px, py);
    if (m) sel = [m.id];
    if (!sel.length) return;
    buildProps(); buildLayers(); render();
    const items = [
      ['✏️ 编辑文字', () => { const key = (window.MTYPES[selMods()[0].type] || {}).editText; key ? openInline(selMods()[0], key) : toast('该模块请在右侧属性面板编辑'); }],
      ['⧉ 复制', duplicateSel],
      ['⬆ 置于顶层', layerTop],
      ['⬇ 置于底层', layerBottom],
      [selMods()[0].locked ? '🔓 解锁' : '🔒 锁定', () => { selMods().forEach(m => m.locked = !m.locked); commit(); buildLayers(); }],
      [selMods()[0].visible === false ? '👁 显示' : '🚫 隐藏', () => { selMods().forEach(m => m.visible = m.visible === false); commit(); buildLayers(); render(); }],
      ['🗑 删除', deleteSel, 1],
    ];
    showCtxMenu(e.clientX, e.clientY, items);
  });
  function showCtxMenu(x, y, items) {
    closeCtxMenu();
    ctxMenuEl = el('div', 'ctx-menu');
    items.forEach(([label, fn, danger]) => {
      const it = el('div', 'ctx-item' + (danger ? ' danger' : ''), label);
      it.onclick = () => { closeCtxMenu(); fn(); };
      ctxMenuEl.appendChild(it);
    });
    document.body.appendChild(ctxMenuEl);
    const r = ctxMenuEl.getBoundingClientRect();
    ctxMenuEl.style.left = Math.min(x, innerWidth - r.width - 8) + 'px';
    ctxMenuEl.style.top = Math.min(y, innerHeight - r.height - 8) + 'px';
  }
  function closeCtxMenu() { if (ctxMenuEl) { ctxMenuEl.remove(); ctxMenuEl = null; } }
  window.addEventListener('mousedown', e => { if (ctxMenuEl && !ctxMenuEl.contains(e.target)) closeCtxMenu(); }, true);
  window.addEventListener('blur', closeCtxMenu);

  // ---------- 左侧面板 ----------
  function buildLeft() {
    // 模块库
    const mg = $('#moduleGrid');
    mg.innerHTML = '';
    Object.entries(window.MTYPES).forEach(([type, def]) => {
      const b = document.createElement('button');
      b.className = 'mod-btn'; b.innerHTML = `<span class="ico">${def.icon}</span>${def.name}`;
      b.onclick = () => addModule(type);
      mg.appendChild(b);
    });
    // 模板
    const tg = $('#tplGrid');
    tg.innerHTML = '';
    window.TEMPLATES.forEach((t, i) => {
      const b = document.createElement('button');
      b.className = 'tpl-btn'; b.textContent = t.name;
      b.onclick = () => applyTemplate(i);
      tg.appendChild(b);
    });
    // 主题
    const th = $('#themeGrid');
    th.innerHTML = '';
    window.THEMES.forEach(t => {
      const b = document.createElement('button');
      b.className = 'theme-btn'; b.title = t.name;
      b.style.background = `linear-gradient(135deg, ${t.bgTop}, ${t.main})`;
      b.innerHTML = `<span>${t.name}</span>`;
      b.onclick = () => { doc.theme = t.id; commit(); syncDocUI(); };
      th.appendChild(b);
    });
    // 字体
    const fs = $('#fontSel');
    fs.innerHTML = window.FONTS.map(f => `<option value="${f.v}">${f.n}</option>`).join('');
    fs.onchange = () => { doc.fontFamily = fs.value; commit(); };
    // 尺寸
    const ss = $('#sizeSel');
    ss.innerHTML = '<option value="">— 自定义 —</option>' + window.SIZES.map((s, i) => `<option value="${i}">${s.n}</option>`).join('');
    ss.onchange = () => {
      const p = window.SIZES[ss.value];
      if (p) { doc.w = p.w; doc.h = p.h; $('#wIn').value = p.w; $('#hIn').value = p.h; fitZoom(); commit(); }
    };
    $('#wIn').onchange = () => { doc.w = clamp(+$('#wIn').value || 1080, 200, 4096); fitZoom(); commit(); };
    $('#hIn').onchange = () => { doc.h = clamp(+$('#hIn').value || 1920, 200, 4096); fitZoom(); commit(); };
    // 导出
    $('#scaleSel').onchange = () => { doc.exportScale = +$('#scaleSel').value; save(); };
    $('#nameIn').onchange = () => { doc.fileName = $('#nameIn').value; save(); };
    $('#transChk').onchange = () => { doc.transparent = $('#transChk').checked; doc.autoTrans = false; commit(); };
    // 背景特效
    const bgSel = $('#bgSel');
    bgSel.onchange = () => { doc.bg.gridType = bgSel.value; commit(); };
    const bgBase = $('#bgBaseSel');
    bgBase.onchange = () => {
      const v = bgBase.value, r = window.BG_RULE.apply(v, { transparent: doc.transparent, autoTrans: doc.autoTrans });
      doc.bg.base = v; doc.transparent = r.transparent; doc.autoTrans = r.autoTrans;
      commit(); syncDocUI();
    };
    $('#bgColor').oninput = () => { doc.bg.baseColor = $('#bgColor').value; render(); };
    $('#bgColor').onchange = commit;
    $('#gridAlpha').oninput = () => { doc.bg.gridAlpha = +$('#gridAlpha').value; render(); };
    $('#gridAlpha').onchange = commit;
    $('#scanChk').onchange = () => { doc.bg.scanlines = $('#scanChk').checked; commit(); };
    $('#scanAlpha').oninput = () => { doc.bg.scanAlpha = +$('#scanAlpha').value; render(); };
    $('#scanAlpha').onchange = commit;
    $('#noiseChk').onchange = () => { doc.bg.noise = $('#noiseChk').checked; commit(); };
    $('#vigChk').onchange = () => { doc.bg.vignette = $('#vigChk').checked; commit(); };
    $('#blobChk').onchange = () => { doc.bg.glowBlobs = $('#blobChk').checked; commit(); };
    $('#frameSel').onchange = () => { doc.bg.frame = $('#frameSel').value; commit(); };
    buildSkins();
    buildAssets();
    $('#upBtn').onclick = () => $('#assetFile').click();
    $('#assetFile').onchange = e => { if (e.target.files.length) addAssets(e.target.files); e.target.value = ''; };
    $('#clrBtn').onclick = () => {
      if (!confirm('清空全部素材？已使用这些图片的模块会退回矢量图标。')) return;
      doc.assets = {}; window.ASSETS.clear(); buildAssets(); commit();
    };
  }
  // ---------- 素材库 ----------
  const VEC_ICONS = ['none', 'diamond', 'warn', 'check', 'doc', 'coin', 'gear', 'shield', 'bolt', 'star', 'target', 'bag', 'db', 'skull'];
  function assetList() { return Object.entries(doc.assets || {}).map(([id, a]) => ({ id, name: a.name, data: a.data })); }
  function registerAssets() {
    window.ASSETS.clear();
    Object.entries(doc.assets || {}).forEach(([id, a]) => window.ASSETS.set(id, a.data));
  }
  function addAssets(files) {
    [...files].forEach(f => {
      const r = new FileReader();
      r.onload = () => {
        const im = new Image();
        im.onload = () => {
          const max = 256, sc = Math.min(1, max / Math.max(im.width, im.height));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.width * sc)); c.height = Math.max(1, Math.round(im.height * sc));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          let data;
          try { data = c.toDataURL('image/png'); } catch (e) { toast('该图片无法处理', false); return; }
          const id = 'a' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
          doc.assets = doc.assets || {};
          doc.assets[id] = { name: f.name.replace(/\.[^.]+$/, ''), data };
          window.ASSETS.set(id, data);
          buildAssets(); commit();
          toast('已添加素材：' + f.name);
        };
        im.onerror = () => toast('图片读取失败：' + f.name, false);
        im.src = r.result;
      };
      r.readAsDataURL(f);
    });
  }
  function buildAssets() {
    const g = $('#assetGrid'); if (!g) return;
    g.innerHTML = '';
    const list = assetList();
    if (!list.length) { g.innerHTML = '<div class="hint" style="font-size:11px">暂无素材，点上方按钮上传</div>'; return; }
    list.forEach(a => {
      const d = el('div', 'asset-item');
      const im = el('img'); im.src = a.data; d.appendChild(im);
      d.appendChild(el('span', '', a.name || a.id));
      const x = el('button', '', '×');
      x.title = '删除该素材';
      x.onclick = () => {
        delete doc.assets[a.id]; window.ASSETS.del(a.id);
        doc.modules.forEach(m => { if (m.props.img === a.id) m.props.img = ''; (m.props.items || []).forEach(it => { if (it && it.img === a.id) it.img = ''; }); });
        buildAssets(); commit(); buildProps();
      };
      d.appendChild(x);
      g.appendChild(d);
    });
  }
  // ---------- 面板风格 ----------
  const SKIN_PREVIEW = {
    hud: { r: '2px', clip: 'polygon(16% 0,100% 0,100% 84%,84% 100%,0 100%,0 16%)', bw: '2px' },
    glass: { r: '10px', bw: '1px', bg: 'linear-gradient(160deg, rgba(255,255,255,.30), rgba(255,255,255,.06))' },
    hard: { r: '0', bw: '3px' },
    hex: { r: '0', clip: 'polygon(26% 0,100% 0,100% 74%,74% 100%,0 100%,0 26%)', bw: '2px' },
    comic: { r: '5px', bw: '5px', shadow: '4px 4px 0 #000' },
    gold: { r: '0', clip: 'polygon(10% 0,100% 0,100% 90%,90% 100%,0 100%,0 10%)', bw: '3px' },
    crt: { r: '9px', bw: '3px', bg: 'linear-gradient(180deg, rgba(255,255,255,.25), rgba(0,0,0,.3) 6px, rgba(0,0,0,0) 7px)' },
    neon: { r: '2px', clip: 'polygon(9% 0,100% 0,100% 91%,91% 100%,0 100%,0 9%)', bw: '5px', shadow: '0 0 8px currentColor' },
    pixel: { r: '0', clip: 'polygon(0 22%,22% 22%,22% 0,78% 0,78% 22%,100% 22%,100% 78%,78% 78%,78% 100%,22% 100%,22% 78%,0 78%)', bw: '3px' },
    plate: { r: '0', bw: '2px', shadow: 'inset 0 0 0 4px rgba(255,255,255,.14)' },
  };
  function buildSkins() {
    const g = $('#skinGrid'); if (!g) return;
    g.innerHTML = '';
    Object.entries(window.SKINS).forEach(([id, sk]) => {
      const p = SKIN_PREVIEW[id] || {};
      const b = el('button', 'skin-btn' + ((doc.skin || 'hud') === id ? ' active' : ''));
      const i = el('i');
      i.style.borderRadius = p.r || '0';
      if (p.clip) i.style.clipPath = p.clip;
      i.style.borderWidth = p.bw || '2px';
      if (p.bg) i.style.background = p.bg;
      if (p.shadow) i.style.boxShadow = p.shadow;
      b.appendChild(i);
      b.appendChild(el('b', '', sk.name));
      b.onclick = () => {
        doc.skin = id;
        if (doc.bg.frame === 'full' && sk.round) doc.bg.frame = 'skin';
        buildSkins(); syncDocUI(); commit();
      };
      g.appendChild(b);
    });
  }
  function syncDocUI() {
    $('#fontSel').value = doc.fontFamily;
    $('#wIn').value = doc.w; $('#hIn').value = doc.h;
    $('#sizeSel').value = '';
    $('#scaleSel').value = doc.exportScale || 2;
    $('#nameIn').value = doc.fileName || '';
    $('#transChk').checked = !!doc.transparent;
    $('#bgSel').value = doc.bg.gridType;
    $('#gridAlpha').value = doc.bg.gridAlpha == null ? .1 : doc.bg.gridAlpha;
    $('#scanChk').checked = doc.bg.scanlines !== false;
    $('#scanAlpha').value = doc.bg.scanAlpha == null ? .5 : doc.bg.scanAlpha;
    $('#noiseChk').checked = !!doc.bg.noise;
    $('#vigChk').checked = doc.bg.vignette !== false;
    $('#blobChk').checked = doc.bg.glowBlobs !== false;
    $('#frameSel').value = doc.bg.frame == null ? 'skin' : doc.bg.frame;
    const base = doc.bg.base || 'grad';
    $('#bgBaseSel').value = base;
    $('#bgColor').value = doc.bg.baseColor || '#0a1420';
    $('#bgColorFld').style.display = base === 'flat' ? '' : 'none';
    $('#transHint').hidden = base !== 'none';
    // 背景无 → 底/特效/外框全部失效，把控件与透明勾选一并锁死，防止误调
    const off = base === 'none';
    ['bgSel', 'gridAlpha', 'frameSel', 'scanChk', 'scanAlpha', 'noiseChk', 'vigChk', 'blobChk'].forEach(id => { $('#' + id).disabled = off; });
    $('#transChk').disabled = off;
    $('#transChk').checked = off ? true : !!doc.transparent;
  }

  // ---------- 模板 ----------
  function applyTemplate(i) {
    const t = window.TEMPLATES[i];
    if (!t) return;
    doc.theme = t.theme;
    if (t.skin) doc.skin = t.skin;
    if (t.frame) doc.bg.frame = t.frame;
    doc.modules = t.mods.filter(o => window.MTYPES[o.type]).map(o => {
      const def = window.MTYPES[o.type];
      return {
        id: uid(), type: o.type, visible: true, locked: false, opacity: 1, rot: 0,
        x: Math.round(o.x * doc.w / 1080), y: Math.round(o.y * doc.h / 1920),
        w: Math.round(o.w * doc.w / 1080), h: Math.round(o.h * doc.h / 1920),
        props: Object.assign(clone(def.def.props), clone(o.props || {})),
      };
    });
    sel = [];
    fitZoom(); commit(); buildProps(); buildLayers(); buildSkins(); syncDocUI();
    toast('已套用模板：' + t.name);
  }

  // ---------- 右侧属性 ----------
  function buildProps() {
    const box = $('#props');
    box.innerHTML = '';
    const mods = selMods();
    if (!mods.length) {
      box.innerHTML = '<div class="hint">点击画布中的模块进行编辑<br>双击模块可直接改文字<br>拖动移动 · 拖角缩放 · Shift多选<br>Alt拖动关闭吸附 · 空格拖动画布</div>';
      return;
    }
    if (mods.length > 1) {
      box.appendChild(el('div', 'sec-title', `已选 ${mods.length} 个模块`));
      const row = el('div', 'row');
      [['左对齐', 'l'], ['水平居中', 'cx'], ['右对齐', 'r'], ['顶对齐', 't'], ['垂直居中', 'cy'], ['底对齐', 'b']].forEach(([n, a]) => {
        const b = el('button', 'mini-btn', n);
        b.onclick = () => alignSel(a);
        row.appendChild(b);
      });
      box.appendChild(row);
      const row2 = el('div', 'row');
      const del = el('button', 'mini-btn danger', '删除所选');
      del.onclick = deleteSel; row2.appendChild(del);
      box.appendChild(row2);
      return;
    }
    const m = mods[0], def = window.MTYPES[m.type] || { fields: [] };
    box.appendChild(el('div', 'sec-title', def.name + ' 属性'));

    // 变换
    const tr = el('div', 'grid2');
    [['x', 'X'], ['y', 'Y'], ['w', '宽'], ['h', '高']].forEach(([k, n]) => {
      tr.appendChild(numField(n, m[k], v => { m[k] = Math.round(v); render(); }, true));
    });
    tr.appendChild(numField('不透明度', m.opacity == null ? 1 : m.opacity, v => { m.opacity = clamp(v, 0, 1); render(); }, true));
    tr.appendChild(numField('旋转°', m.rot || 0, v => { m.rot = v; render(); }, true));
    box.appendChild(tr);
    box.appendChild(actionRow(m));

    // 类型字段
    for (const f of def.fields) box.appendChild(fieldEditor(m, f));

    // 通用样式
    box.appendChild(el('div', 'sec-title', '通用样式'));
    const gs = el('div', 'grid2');
    gs.appendChild(selectField('面板风格', m.props.skin || '', [{ v: '', n: '跟随全局' }].concat(Object.entries(window.SKINS).map(([k, s]) => ({ v: k, n: s.name }))), v => { m.props.skin = v; render(); }));
    gs.appendChild(selectField('形状微调', m.props.shape || 'skin', [{ v: 'skin', n: '跟随风格' }, { v: 'notch', n: '缺角' }, { v: 'round', n: '圆角' }, { v: 'square', n: '直角' }], v => { m.props.shape = v; render(); }));
    gs.appendChild(colorField('主色覆盖', m.props.color, v => { m.props.color = v; render(); }));
    box.appendChild(gs);
  }
  function actionRow(m) {
    const row = el('div', 'row');
    const mk = (n, fn) => { const b = el('button', 'mini-btn', n); b.onclick = fn; row.appendChild(b); };
    mk('上移层', () => layerMove(1));
    mk('下移层', () => layerMove(-1));
    mk('置顶', layerTop);
    mk('置底', layerBottom);
    mk('复制', duplicateSel);
    mk('删除', deleteSel);
    return row;
  }
  function alignSel(a) {
    const mods = selMods(); if (mods.length < 2) return;
    if (a === 'l') { const v = Math.min(...mods.map(m => m.x)); mods.forEach(m => m.x = v); }
    if (a === 'r') { const v = Math.max(...mods.map(m => m.x + m.w)); mods.forEach(m => m.x = v - m.w); }
    if (a === 'cx') { const v = Math.min(...mods.map(m => m.x)) + Math.max(...mods.map(m => m.x + m.w)); mods.forEach(m => m.x = (v - m.w) / 2); }
    if (a === 't') { const v = Math.min(...mods.map(m => m.y)); mods.forEach(m => m.y = v); }
    if (a === 'b') { const v = Math.max(...mods.map(m => m.y + m.h)); mods.forEach(m => m.y = v - m.h); }
    if (a === 'cy') { const v = Math.min(...mods.map(m => m.y)) + Math.max(...mods.map(m => m.y + m.h)); mods.forEach(m => m.y = (v - m.h) / 2); }
    commit(); render();
  }
  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function label(lb) { return el('label', 'fld-label', lb); }
  function numField(name, val, on, commitOn) {
    const w = el('div', 'fld');
    w.appendChild(label(name));
    const i = el('input'); i.type = 'number'; i.value = val; i.step = 'any';
    i.oninput = () => on(+i.value);
    if (commitOn) i.onchange = commit;
    w.appendChild(i);
    return w;
  }
  function iconSelect(value) {
    const s = el('select');
    s.innerHTML = VEC_ICONS.map(n => `<option value="v:${n}">矢量·${n}</option>`).join('')
      + assetList().map(a => `<option value="i:${a.id}">图片·${(a.name || a.id)}</option>`).join('');
    s.value = value || 'v:none';
    if (!s.value) s.value = 'v:none';
    return s;
  }
  const RARITY_OPTS = () => Object.entries(window.RARITY).map(([v, r]) => ({ v, n: r.n }));
  function iconField(m, f) {
    const w = el('div', 'fld');
    w.appendChild(label((f.l || '图标') + '（可选上传的图片）'));
    const row = el('div', 'color-row');
    const sel = iconSelect(m.props.img ? 'i:' + m.props.img : 'v:' + (m.props.icon || 'none'));
    sel.onchange = () => {
      const [t, id] = sel.value.split(':');
      if (t === 'i') { m.props.img = id; m.props.icon = ''; } else { m.props.icon = id; m.props.img = ''; }
      commit(); buildProps(); render();
    };
    const up = el('button', 'mini-btn', '上传');
    up.onclick = () => $('#assetFile').click();
    row.append(sel, up);
    w.appendChild(row);
    const pv = el('div', 'icon-preview');
    if (m.props.img && doc.assets && doc.assets[m.props.img]) {
      const im = el('img'); im.src = doc.assets[m.props.img].data; pv.appendChild(im);
    }
    w.appendChild(pv);
    return w;
  }
  function listInput(it, s, after) {
    if (s.t === 'check') {
      const box = el('label', 'chk-inline');
      const i = el('input'); i.type = 'checkbox'; i.checked = !!it[s.k];
      i.onchange = () => { it[s.k] = i.checked; after(); };
      box.append(i, el('span', '', s.l));
      return box;
    }
    if (s.t === 'select') {
      const i = el('select');
      (s.o || []).forEach(o => {
        const op = el('option');
        op.value = o.v != null ? o.v : o;
        op.textContent = o.n != null ? o.n : o;
        i.appendChild(op);
      });
      i.value = it[s.k] == null ? '' : it[s.k];
      i.onchange = () => { it[s.k] = i.value; after(); };
      return i;
    }
    if (s.t === 'icon') {
      const i = iconSelect(it.img ? 'i:' + it.img : 'v:' + (it.icon || 'none'));
      i.onchange = () => {
        const [t, id] = i.value.split(':');
        if (t === 'i') { it.img = id; it.icon = ''; } else { it.icon = id; it.img = ''; }
        after();
      };
      return i;
    }
    if (s.t === 'color') {
      const wrap = el('div', 'color-row');
      const i = el('input'); i.type = 'text'; i.value = it[s.k] == null ? '' : it[s.k];
      i.placeholder = s.l || '空=主题色';
      i.oninput = () => { it[s.k] = i.value; render(); };
      i.onchange = () => commit();
      wrap.appendChild(i);
      return wrap;
    }
    const i = el('input');
    i.type = s.t === 'num' ? 'number' : 'text';
    i.value = it[s.k] == null ? '' : it[s.k];
    i.placeholder = s.l || '';
    i.oninput = () => { it[s.k] = s.t === 'num' ? (+i.value || 0) : i.value; render(); };
    i.onchange = () => commit();
    return i;
  }
  function listField(m, f, spec, tpl) {
    const v = getVal(m, f.k) || [];
    const w = el('div', 'fld');
    w.appendChild(label(f.l));
    const list = el('div', 'list-ed');
    v.forEach((it, i) => {
      const row = el('div', 'list-row' + (spec.length > 3 ? ' wide' : ''));
      spec.forEach(s => {
        const cell = el('div', 'cell' + (s.w === 2 ? ' w2' : ''));
        cell.appendChild(listInput(it, s, () => render()));
        row.appendChild(cell);
      });
      const del = el('button', 'mini-btn danger', '×');
      del.onclick = () => { v.splice(i, 1); commit(); buildProps(); render(); };
      row.appendChild(del);
      list.appendChild(row);
    });
    const add = el('button', 'mini-btn', '+ 添加条目');
    add.onclick = () => { v.push(clone(tpl)); commit(); buildProps(); render(); };
    list.appendChild(add);
    w.appendChild(list);
    return w;
  }
  function selectField(name, val, opts, on) {
    const w = el('div', 'fld');
    w.appendChild(label(name));
    const i = el('select');
    opts.forEach(o => {
      const op = el('option');
      op.value = o && o.v != null ? o.v : o;
      op.textContent = o && o.n != null ? o.n : o;
      i.appendChild(op);
    });
    i.value = val == null ? '' : val;
    i.onchange = () => { on(i.value); commit(); };
    w.appendChild(i);
    return w;
  }
  function colorField(name, val, on) {
    const w = el('div', 'fld');
    w.appendChild(label(name + '（空=主题色）'));
    const row = el('div', 'color-row');
    const t = el('input'); t.type = 'text'; t.value = val || ''; t.placeholder = '主题默认';
    const c = el('input'); c.type = 'color'; c.value = val || '#ffffff';
    t.oninput = () => { on(t.value.trim()); try { c.value = t.value; } catch (e) { } };
    t.onchange = commit;
    c.oninput = () => { on(c.value); t.value = c.value; };
    c.onchange = commit;
    const x = el('button', 'mini-btn', '×');
    x.title = '恢复主题默认';
    x.onclick = () => { on(''); t.value = ''; commit(); };
    row.append(t, c, x);
    w.appendChild(row);
    return w;
  }
  function textArea(name, val, on) {
    const w = el('div', 'fld');
    w.appendChild(label(name));
    const t = el('textarea'); t.rows = 4; t.value = val;
    t.oninput = () => on(t.value);
    t.onchange = commit;
    w.appendChild(t);
    return w;
  }
  function fieldEditor(m, f) {
    const v = getVal(m, f.k);
    switch (f.t) {
      case 'text': {
        const w = el('div', 'fld');
        w.appendChild(label(f.l));
        const i = el('input'); i.type = 'text'; i.value = v == null ? '' : v;
        i.oninput = () => setVal(m, f.k, i.value);
        i.onchange = () => { commit(); render(); };
        w.appendChild(i); return w;
      }
      case 'lines':
        return textArea(f.l, (v || []).join('\n'), s => setVal(m, f.k, s.split('\n').filter(x => x.trim())));
      case 'num': {
        const w = numField(f.l, v || 0, x => setVal(m, f.k, x), true);
        return w;
      }
      case 'slider': {
        const w = el('div', 'fld');
        w.appendChild(label(f.l));
        const i = el('input'); i.type = 'range'; i.min = f.min; i.max = f.max; i.value = v == null ? 0 : v;
        const sp = el('span', 'slider-v', i.value);
        i.oninput = () => { setVal(m, f.k, +i.value); sp.textContent = i.value; render(); };
        i.onchange = commit;
        w.appendChild(i); w.appendChild(sp);
        return w;
      }
      case 'check': {
        const w = el('div', 'fld fld-check');
        const i = el('input'); i.type = 'checkbox'; i.checked = !!v;
        i.onchange = () => { setVal(m, f.k, i.checked); commit(); render(); };
        w.appendChild(i); w.appendChild(label(f.l));
        return w;
      }
      case 'select':
        return selectField(f.l, v || f.o[0], f.o, x => setVal(m, f.k, x));
      case 'color':
        return colorField(f.l, v, x => setVal(m, f.k, x));
      case 'icon':
        return iconField(m, f);
      case 'shopItems':
        return listField(m, f, [
          { k: 'name', l: '商品名' }, { k: 'price', l: '价格' },
          { k: 'icon', l: '图标', t: 'icon' },
          { k: 'rarity', l: '稀有度', t: 'select', o: RARITY_OPTS() },
          { k: 'desc', l: '描述', w: 2 }, { k: 'tag', l: '角标(限时/限购)' },
          { k: 'soldOut', l: '已售罄', t: 'check' },
        ], { name: '新商品', desc: '描述', price: '100', icon: 'diamond', rarity: 'common', tag: '', soldOut: false });
      case 'wallet':
        return listField(m, f, [
          { k: 'name', l: '货币名' }, { k: 'amount', l: '余额' }, { k: 'delta', l: '增减(+500 / -50)' },
          { k: 'icon', l: '图标', t: 'icon' }, { k: 'color', l: '颜色', t: 'color' },
        ], { name: '新货币', amount: '0', delta: '', icon: 'coin', color: '' });
      case 'gacha':
        return listField(m, f, [
          { k: 'name', l: '奖品名' }, { k: 'rarity', l: '稀有度', t: 'select', o: RARITY_OPTS() },
          { k: 'icon', l: '图标', t: 'icon' },
        ], { name: '新奖品', rarity: 'common', icon: 'star' });
      case 'gachaCard':
        return listField(m, f, [
          { k: 'name', l: '名称' }, { k: 'rarity', l: '稀有度', t: 'select', o: RARITY_OPTS() },
          { k: 'icon', l: '图标', t: 'icon' }, { k: 'isNew', l: 'NEW', t: 'check' },
        ], { name: '新物品', rarity: 'rare', icon: 'diamond', isNew: true });
      case 'items': {
        const w = el('div', 'fld');
        w.appendChild(label(f.l));
        const list = el('div', 'list-ed');
        const isChoice = m.type === 'choices';
        const isReward = m.type === 'reward';
        (v || []).forEach((it, i) => {
          const row = el('div', 'list-row');
          const inp = (key, ph) => {
            const ii = el('input'); ii.type = 'text'; ii.value = it[key] == null ? '' : it[key]; ii.placeholder = ph;
            ii.oninput = () => { it[key] = ii.value; render(); };
            ii.onchange = commit;
            return ii;
          };
          if (isChoice) { row.append(inp('k', 'A'), inp('v', '内容')); }
          else if (isReward) {
            row.append(inp('name', '名称'), inp('amount', '+100'));
            const rs = el('select');
            Object.entries(window.RARITY).forEach(([k, r]) => {
              const op = el('option'); op.value = k; op.textContent = r.n; rs.appendChild(op);
            });
            rs.value = it.rarity || 'common';
            rs.onchange = () => { it.rarity = rs.value; render(); };
            row.appendChild(rs);
            const d = inp('desc', '描述(商城)');
            d.style.gridColumn = '1 / -1';
            row.appendChild(d);
          }
          const del = el('button', 'mini-btn danger', '×');
          del.onclick = () => { v.splice(i, 1); commit(); buildProps(); render(); };
          row.appendChild(del);
          list.appendChild(row);
        });
        const add = el('button', 'mini-btn', '+ 添加条目');
        add.onclick = () => {
          v.push(isChoice ? { k: '', v: '' } : { name: '', amount: '', rarity: 'common', desc: '' });
          commit(); buildProps();
        };
        list.appendChild(add);
        w.appendChild(list);
        return w;
      }
      case 'kv': {
        const w = el('div', 'fld');
        w.appendChild(label(f.l));
        const list = el('div', 'list-ed');
        (v || []).forEach((it, i) => {
          const row = el('div', 'list-row');
          [['k', '键'], ['v', '值']].forEach(([key, ph]) => {
            const ii = el('input'); ii.type = 'text'; ii.value = it[key] == null ? '' : it[key]; ii.placeholder = ph;
            ii.oninput = () => { it[key] = ii.value; render(); };
            ii.onchange = commit;
            row.appendChild(ii);
          });
          const del = el('button', 'mini-btn danger', '×');
          del.onclick = () => { v.splice(i, 1); commit(); buildProps(); render(); };
          row.appendChild(del);
          list.appendChild(row);
        });
        const add = el('button', 'mini-btn', '+ 添加');
        add.onclick = () => { v.push({ k: '', v: '' }); commit(); buildProps(); };
        list.appendChild(add);
        w.appendChild(list);
        return w;
      }
      case 'stats': {
        const w = el('div', 'fld');
        w.appendChild(label(f.l));
        const list = el('div', 'list-ed');
        (v || []).forEach((it, i) => {
          const row = el('div', 'list-row');
          [['k', '名称'], ['v', '数值'], ['max', '上限']].forEach(([key, ph]) => {
            const ii = el('input'); ii.type = 'text'; ii.value = it[key] == null ? '' : it[key]; ii.placeholder = ph;
            ii.oninput = () => { it[key] = key === 'k' ? ii.value : +ii.value || 0; render(); };
            ii.onchange = commit;
            row.appendChild(ii);
          });
          const del = el('button', 'mini-btn danger', '×');
          del.onclick = () => { v.splice(i, 1); commit(); buildProps(); render(); };
          row.appendChild(del);
          list.appendChild(row);
        });
        const add = el('button', 'mini-btn', '+ 添加属性');
        add.onclick = () => { v.push({ k: '新属性', v: 50, max: 100 }); commit(); buildProps(); };
        list.appendChild(add);
        w.appendChild(list);
        return w;
      }
    }
    return el('div');
  }

  // ---------- 图层 ----------
  function buildLayers() {
    const box = $('#layers');
    box.innerHTML = '';
    const list = [...doc.modules].reverse();
    if (!list.length) { box.innerHTML = '<div class="hint">画布为空，从左侧添加模块</div>'; return; }
    list.forEach(m => {
      const row = el('div', 'layer-row' + (sel.includes(m.id) ? ' active' : ''));
      const def = window.MTYPES[m.type] || {};
      const name = el('span', 'layer-name', def.name || m.type);
      name.onclick = () => { sel = [m.id]; buildProps(); buildLayers(); render(); };
      row.appendChild(name);
      const btn = (txt, fn, cls) => { const b = el('button', 'icon-btn ' + (cls || ''), txt); b.onclick = e => { e.stopPropagation(); fn(); }; row.appendChild(b); };
      btn(m.visible === false ? '🚫' : '👁', () => { m.visible = m.visible === false; commit(); buildLayers(); });
      btn(m.locked ? '🔒' : '🔓', () => { m.locked = !m.locked; commit(); buildLayers(); });
      btn('▲', () => { sel = [m.id]; layerMove(1); });
      btn('▼', () => { sel = [m.id]; layerMove(-1); });
      btn('⧉', () => { sel = [m.id]; duplicateSel(); });
      btn('✕', () => { sel = [m.id]; deleteSel(); }, 'danger');
      box.appendChild(row);
    });
  }

  // ---------- 导出 ----------
  function renderExport(ex) {
    const c = document.createElement('canvas');
    c.width = Math.round(doc.w * ex); c.height = Math.round(doc.h * ex);
    const ctx = c.getContext('2d');
    ctx.setTransform(ex, 0, 0, ex, 0, 0);
    renderDoc(ctx, doc, ex, { transparent: !!doc.transparent });
    return c;
  }
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function exportPNG() {
    const ex = doc.exportScale || 2;
    const c = renderExport(ex);
    c.toBlob(b => {
      download(b, `${doc.fileName || '系统面板'}_${doc.w * ex}x${doc.h * ex}.png`);
      toast(`已导出 ${doc.w * ex}×${doc.h * ex} PNG`);
    }, 'image/png');
  }
  async function copyPNG() {
    try {
      const c = renderExport(doc.exportScale || 2);
      const blob = await new Promise(r => c.toBlob(r, 'image/png'));
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      toast('已复制到剪贴板，可直接粘贴');
    } catch (e) {
      toast('复制失败（浏览器限制），请用导出PNG', false);
    }
  }
  function exportJSON() {
    download(new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }), (doc.fileName || '面板') + '.json');
    toast('已导出工程文件');
  }
  function importJSON(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        doc = JSON.parse(r.result);
        if (!doc.assets) doc.assets = {};
        if (!doc.skin) doc.skin = 'hud';
        if (!doc.bg) doc.bg = {};
        if (!Array.isArray(doc.modules)) doc.modules = [];
        registerAssets();
        const stray = gatherModules(true);
        sel = []; fitZoom(); commit(); syncDocUI(); buildProps(); buildLayers(); buildAssets(); buildSkins();
        toast(stray ? `工程已导入，并收拢 ${stray} 个出界模块` : '工程已导入');
      } catch (e) { toast('文件解析失败', false); }
    };
    r.readAsText(file);
  }

  // ---------- 顶栏 ----------
  function buildTop() {
    $('#undoBtn').onclick = undo;
    $('#redoBtn').onclick = redo;
    $('#zoomOut').onclick = () => { view.zoom = clamp(view.zoom / 1.2, .05, 2); applyZoom(); };
    $('#zoomIn').onclick = () => { view.zoom = clamp(view.zoom * 1.2, .05, 2); applyZoom(); };
    $('#fitBtn').onclick = fitZoom;
    $('#gatherBtn').onclick = () => gatherModules();
    $('#exportBtn').onclick = exportPNG;
    $('#copyBtn').onclick = copyPNG;
    $('#saveJson').onclick = exportJSON;
    $('#openJson').onclick = () => $('#jsonFile').click();
    $('#jsonFile').onchange = e => { if (e.target.files[0]) importJSON(e.target.files[0]); e.target.value = ''; };
    $('#resetBtn').onclick = () => { if (confirm('清空画布恢复初始模板？素材库会一并清空。')) { doc = defaultDoc(); window.ASSETS.clear(); sel = []; fitZoom(); commit(); syncDocUI(); buildProps(); buildLayers(); buildAssets(); buildSkins(); } };
  }

  // ---------- 初始化 ----------
  function defaultDoc() {
    return {
      w: 1080, h: 1920, theme: 'cyber', skin: 'hud', fontFamily: '"Microsoft YaHei"',
      exportScale: 2, transparent: false, fileName: '系统面板', assets: {},
      bg: { base: 'grad', baseColor: '#0a1420', gridType: 'hex', gridAlpha: .1, scanlines: true, scanAlpha: .5, noise: true, vignette: true, glowBlobs: true, frame: 'skin', glow: 1 },
      modules: [],
    };
  }
  function init() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('syspanel-doc')); } catch (e) { }
    doc = saved || defaultDoc();
    if (!doc.assets) doc.assets = {};
    if (!doc.skin) doc.skin = 'hud';
    // 修复历史版本可能残留在画布外的模块（旧版添加坐标算错）
    const stray = gatherModules(true);
    registerAssets();
    window.__redraw = () => render();
    buildLeft(); buildTop();
    syncDocUI(); buildProps(); buildLayers();
    requestAnimationFrame(() => { fitZoom(); if (!saved) applyTemplate(0); });
    if (stray) setTimeout(() => toast(`已自动收拢 ${stray} 个跑到画布外的模块`), 400);
    // 调试/演示参数：?tpl=索引&theme=主题id&png=1(预览导出结果)
    const qp = new URLSearchParams(location.search);
    if (qp.has('tpl') || qp.has('theme') || qp.has('skin')) {
      setTimeout(() => {
        if (qp.has('theme')) doc.theme = qp.get('theme');
        if (qp.has('skin')) doc.skin = qp.get('skin');
        if (qp.has('bg')) {
          const v = qp.get('bg'), r = window.BG_RULE.apply(v, { transparent: doc.transparent, autoTrans: doc.autoTrans });
          doc.bg.base = v; doc.transparent = r.transparent; doc.autoTrans = r.autoTrans;
        }
        if (qp.has('tpl')) applyTemplate(+qp.get('tpl'));
        else { commit(); syncDocUI(); buildSkins(); }
      }, 0);
    }
    if (qp.has('add')) {
      setTimeout(() => { qp.get('add').split(',').forEach(t => { const k = t.trim(); if (window.MTYPES[k]) addModule(k); }); }, 0);
    }
    if (qp.has('doc')) {
      setTimeout(() => {
        try {
          const d = JSON.parse(decodeURIComponent(qp.get('doc')));
          doc = Object.assign(doc, d);
          if (!doc.assets) doc.assets = {};
          if (!doc.bg) doc.bg = {};
          registerAssets(); sel = []; fitZoom(); commit(); syncDocUI(); buildProps(); buildLayers(); buildSkins();
        } catch (e) { toast('doc 参数解析失败', false); }
      }, 0);
    }
    if (qp.has('png')) {
      setTimeout(() => {
        const c = renderExport(doc.exportScale || 2);
        document.body.innerHTML = '';
        document.body.style.margin = '0';
        document.body.style.background = '#000';
        c.style.maxWidth = '100vw'; c.style.maxHeight = '100vh';
        document.body.appendChild(c);
      }, 120);
    }
    window.addEventListener('resize', () => { if (view.fit) fitZoom(); });
  }
  init();
})();
