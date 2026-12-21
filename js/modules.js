/* ============ 模块类型定义 + Canvas 渲染引擎 ============ */
(function () {
  const MONO = window.MONO;
  // ---------- 通用工具 ----------
  function fnt(doc, size, weight, mono) {
    return `${weight || 400} ${size}px ${mono ? MONO : (doc.fontFamily || '"Microsoft YaHei"')}`;
  }
  function setLS(ctx, v) { try { ctx.letterSpacing = v ? v + 'px' : '0px'; } catch (e) { } }
  function wrap(ctx, text, maxW) {
    const out = [];
    for (const seg of String(text).split('\n')) {
      let line = '';
      for (const ch of seg) {
        if (ctx.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; }
        else line += ch;
      }
      out.push(line);
    }
    return out;
  }
  function fitSize(ctx, text, base, maxW, weight, doc, mono) {
    let s = base;
    ctx.font = fnt(doc, s, weight, mono);
    while (s > 8 && ctx.measureText(text).width > maxW) {
      s -= 1; ctx.font = fnt(doc, s, weight, mono);
    }
    return s;
  }
  function roundPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function notchPath(ctx, x, y, w, h, c, n) {
    n = n || [1, 0, 1, 1]; c = Math.min(c, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + (n[0] ? c : 0), y);
    ctx.lineTo(x + w - (n[1] ? c : 0), y);
    if (n[1]) ctx.lineTo(x + w, y + c); else ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - (n[2] ? c : 0));
    if (n[2]) ctx.lineTo(x + w - c, y + h); else ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + (n[3] ? c : 0), y + h);
    if (n[3]) ctx.lineTo(x, y + h - c); else ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + (n[0] ? c : 0));
    if (n[0]) ctx.lineTo(x + c, y);
    ctx.closePath();
  }
  function modPath(ctx, m) {
    skinPath(ctx, m.x, m.y, m.w, m.h, skBase(m));
  }
  function ticks(ctx, x, y, w, h, len, lw, color) {
    const c = [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]];
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'square';
    for (const [cx, cy, sx, sy] of c) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * len); ctx.lineTo(cx, cy); ctx.lineTo(cx + sx * len, cy);
      ctx.stroke();
    }
  }
  // ---------- 图片素材（用户上传 PNG 图标等） ----------
  const IMGS = {};
  window.ASSETS = {
    set(id, dataUrl) {
      const im = new Image();
      IMGS[id] = { im, ok: false };
      im.onload = () => { IMGS[id].ok = true; if (window.__redraw) window.__redraw(); };
      im.src = dataUrl;
    },
    get(id) { const a = IMGS[id]; return a && a.ok ? a.im : null; },
    del(id) { delete IMGS[id]; },
    clear() { for (const k in IMGS) delete IMGS[k]; },
  };

  // ---------- 皮肤（整套边框 / 按钮 / 装饰风格） ----------
  const SKINS = {
    hud: { name: '科技HUD', cut: 16, notches: [1, 0, 1, 1], strokeW: 2, glow: 18, decor: 'ticks' },
    glass: { name: '玻璃拟态', round: true, radius: 20, strokeW: 1.6, glow: 12, decor: 'none', topLight: true },
    hard: { name: '硬派方框', cut: 0, strokeW: 3, glow: 6, decor: 'cornerBlock', double: true, bevel: true },
    hex: { name: '蜂巢斜切', cut: 30, notches: [1, 1, 0, 0], strokeW: 2, glow: 16, decor: 'ticks' },
    comic: { name: '漫画面板', round: true, radius: 8, strokeW: 5, glow: 0, decor: 'none', shadowOff: 10 },
    gold: { name: '金箔双线', cut: 14, notches: [1, 0, 1, 1], strokeW: 3, glow: 22, decor: 'diamond', double: true },
    crt: { name: '复古CRT', round: true, radius: 16, strokeW: 3, glow: 24, decor: 'none', scanOverlay: true },
    neon: { name: '霓虹粗描边', cut: 10, notches: [1, 0, 1, 1], strokeW: 5, glow: 34, decor: 'none' },
    pixel: { name: '像素风', cut: 10, pixel: true, strokeW: 4, glow: 0, decor: 'pixelCorner', shadowOff: 6 },
    plate: { name: '金属铆钉板', cut: 0, strokeW: 2, glow: 4, decor: 'rivets', double: true, bevel: true },
  };
  window.SKINS = SKINS;
  let curSkin = 'hud', curDoc = null;
  function skBase(m) {
    const id = (m && m.props && m.props.skin) || curSkin || 'hud';
    const base = Object.assign({}, SKINS[id] || SKINS.hud);
    const ov = m && m.props && m.props.shape;
    if (ov === 'round') { base.round = true; base.cut = 0; base.radius = base.radius || 16; base.pixel = false; }
    else if (ov === 'square') { base.round = false; base.radius = 0; base.cut = 0; base.pixel = false; }
    else if (ov === 'notch') { base.round = false; base.radius = 0; base.pixel = false; if (!base.cut) base.cut = 16; }
    return base;
  }
  // 子控件（按钮/卡片）用的简化皮肤
  function subSkin(sk) {
    return {
      cut: sk.round ? 0 : Math.min(10, (sk.cut || 10) * .55),
      radius: sk.round ? Math.min(12, sk.radius || 10) : 0,
      pixel: !!sk.pixel, notches: sk.notches, strokeW: Math.max(1.2, (sk.strokeW || 2) * .7),
      glow: 0, decor: 'none', shadowOff: 0,
    };
  }
  function pxPath(ctx, x, y, w, h, s) {
    ctx.beginPath();
    ctx.moveTo(x + s, y); ctx.lineTo(x + w - s, y); ctx.lineTo(x + w, y + s); ctx.lineTo(x + w, y + h - s);
    ctx.lineTo(x + w - s, y + h); ctx.lineTo(x + s, y + h); ctx.lineTo(x, y + h - s); ctx.lineTo(x, y + s); ctx.closePath();
  }
  function skinPath(ctx, x, y, w, h, sk) {
    if (sk.pixel) { pxPath(ctx, x, y, w, h, Math.min(sk.cut || 8, w / 3, h / 3)); return; }
    if (sk.round) { roundPath(ctx, x, y, w, h, sk.radius || 12); return; }
    if (sk.cut) { notchPath(ctx, x, y, w, h, Math.min(sk.cut, w / 2, h / 2), sk.notches); return; }
    ctx.beginPath(); ctx.rect(x, y, w, h);
  }
  // 面板主体：填充 + 描边 + 皮肤装饰
  function skinPanel(ctx, x, y, w, h, sk, T, S, o = {}) {
    ctx.save();
    if (sk.shadowOff) {
      ctx.save(); ctx.translate(sk.shadowOff, sk.shadowOff);
      skinPath(ctx, x, y, w, h, sk); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fill();
      ctx.restore();
    }
    skinPath(ctx, x, y, w, h, sk);
    if (o.solid) {
      ctx.fillStyle = o.solid;
    } else {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, T.panelTop); g.addColorStop(1, T.panelBot);
      ctx.fillStyle = g;
    }
    if (!o.noGlow) { ctx.shadowColor = T.glow; ctx.shadowBlur = (o.glow == null ? sk.glow : o.glow) * S; }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = o.stroke || T.stroke; ctx.lineWidth = sk.strokeW || 2; ctx.stroke();
    if (sk.double) {
      const d = (sk.strokeW || 2) + 4;
      ctx.globalAlpha = .5; ctx.strokeStyle = T.accent; ctx.lineWidth = 1;
      skinPath(ctx, x + d, y + d, w - d * 2, h - d * 2, Object.assign({}, sk, { cut: (sk.cut || 0) * .7, radius: (sk.radius || 0) * .8, pixel: sk.pixel }));
      ctx.stroke(); ctx.globalAlpha = 1;
    } else if (o.inner !== false) {
      ctx.globalAlpha = .26; ctx.strokeStyle = T.accent; ctx.lineWidth = 1;
      const d = 6;
      skinPath(ctx, x + d, y + d, w - d * 2, h - d * 2, Object.assign({}, sk, { cut: (sk.cut || 0) * .7, radius: (sk.radius || 0) * .8, pixel: sk.pixel }));
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (sk.topLight) {
      ctx.globalAlpha = .13;
      const tg = ctx.createLinearGradient(0, y, 0, y + h * .5);
      tg.addColorStop(0, '#fff'); tg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = tg; skinPath(ctx, x, y, w, h, sk); ctx.fill(); ctx.globalAlpha = 1;
    }
    if (sk.bevel) {
      ctx.globalAlpha = .35; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 3, y + h - 6); ctx.lineTo(x + 3, y + 3); ctx.lineTo(x + w - 6, y + 3); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,.5)';
      ctx.beginPath(); ctx.moveTo(x + w - 3, y + 6); ctx.lineTo(x + w - 3, y + h - 3); ctx.lineTo(x + 6, y + h - 3); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (sk.scanOverlay) {
      ctx.globalAlpha = .18; ctx.fillStyle = '#000';
      for (let yy = y + 2; yy < y + h; yy += 5) ctx.fillRect(x, yy, w, 1.6);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  function skinDecorate(ctx, x, y, w, h, sk, T, S) {
    const len = Math.min(28, w / 5, h / 5);
    ctx.save();
    switch (sk.decor) {
      case 'ticks':
        ticks(ctx, x, y, w, h, len, 3, T.accent); break;
      case 'cornerBlock': {
        const s = Math.min(14, w / 8, h / 8);
        ctx.fillStyle = T.accent;
        ctx.fillRect(x, y, s, 5); ctx.fillRect(x, y, 5, s);
        ctx.fillRect(x + w - s, y, s, 5); ctx.fillRect(x + w - 5, y, 5, s);
        ctx.fillRect(x, y + h - 5, s, 5); ctx.fillRect(x, y + h - s, 5, s);
        ctx.fillRect(x + w - s, y + h - 5, s, 5); ctx.fillRect(x + w - 5, y + h - s, 5, s);
        break;
      }
      case 'diamond': {
        const d = 9;
        ctx.fillStyle = T.accent;
        [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].forEach(([cx, cy]) => {
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4); ctx.fillRect(-d / 2, -d / 2, d, d); ctx.restore();
        });
        break;
      }
      case 'rivets': {
        const r = Math.min(6, w / 20, h / 20);
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        [[x + 12, y + 12], [x + w - 12, y + 12], [x + w - 12, y + h - 12], [x + 12, y + h - 12]].forEach(([cx, cy]) => {
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1; ctx.stroke();
        });
        break;
      }
      case 'pixelCorner': {
        const s = Math.min(16, w / 8, h / 8);
        ctx.fillStyle = T.accent;
        ctx.fillRect(x, y, s, 4); ctx.fillRect(x, y, 4, s);
        ctx.fillRect(x + w - s, y + h - 4, s, 4); ctx.fillRect(x + w - 4, y + h - s, 4, s);
        break;
      }
    }
    ctx.restore();
  }
  // 面板底框（模块统一入口）
  function frame(ctx, m, S, T, o = {}) {
    if (m.props.fill === 'none') return;
    const sk = skBase(m);
    skinPanel(ctx, m.x, m.y, m.w, m.h, sk, T, S, o);
    skinDecorate(ctx, m.x, m.y, m.w, m.h, sk, T, S);
  }
  // 子控件：按钮 / 卡片 / 小槽
  function chipBox(ctx, x, y, w, h, T, o = {}) {
    const sk = subSkin(o.sk || skBase(o.m || { props: {} }));
    if (o.topLight) sk.radius = Math.min(w, h) / 2;
    skinPath(ctx, x, y, w, h, sk);
    ctx.fillStyle = o.fill == null ? T.chip : o.fill; ctx.fill();
    ctx.strokeStyle = o.stroke || T.strokeSoft; ctx.lineWidth = o.lw || sk.strokeW; ctx.stroke();
  }
  // 小图标位：支持矢量图标 或 用户上传图片
  function iconSlot(ctx, spec, cx, cy, size, T, S, fallbackColor) {
    const col = (spec && spec.color) || fallbackColor || T.accent;
    const img = spec && spec.img && window.ASSETS.get(spec.img);
    if (img) {
      const r = Math.min(size / img.width, size / img.height);
      const w = img.width * r, h = img.height * r;
      ctx.save();
      ctx.shadowColor = T.glow; ctx.shadowBlur = 8 * S;
      ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
      ctx.restore();
      return;
    }
    glyph(ctx, (spec && spec.icon) || 'diamond', cx, cy, size * .42, col);
  }

  function statusColor(T, s) {
    const k = (window.STATUS_COLOR || {})[s] || 'accent';
    return T[k] || T.accent;
  }
  // ---------- 矢量小图标 ----------
  function glyph(ctx, name, cx, cy, s, color, lw) {
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = color; ctx.strokeStyle = color;
    ctx.lineWidth = lw || Math.max(1.5, s * .16); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    switch (name) {
      case 'diamond':
        ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * .8, 0); ctx.lineTo(0, s); ctx.lineTo(-s * .8, 0); ctx.closePath(); ctx.fill(); break;
      case 'warn':
        ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s, s * .85); ctx.lineTo(-s, s * .85); ctx.closePath(); ctx.stroke();
        ctx.fillRect(-s * .09, -s * .35, s * .18, s * .75); ctx.fillRect(-s * .09, s * .5, s * .18, s * .2); break;
      case 'check':
        ctx.beginPath(); ctx.arc(0, 0, s * .9, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-s * .45, .05 * s); ctx.lineTo(-s * .1, s * .4); ctx.lineTo(s * .5, -s * .35); ctx.stroke(); break;
      case 'doc':
        ctx.beginPath(); ctx.rect(-s * .65, -s * .85, s * 1.3, s * 1.7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-s * .35, -s * .4); ctx.lineTo(s * .35, -s * .4);
        ctx.moveTo(-s * .35, 0); ctx.lineTo(s * .35, 0); ctx.moveTo(-s * .35, s * .4); ctx.lineTo(s * .1, s * .4); ctx.stroke(); break;
      case 'coin':
        ctx.beginPath(); ctx.arc(0, 0, s * .9, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, s * .5, 0, 7); ctx.fill(); break;
      case 'gear': {
        ctx.beginPath(); ctx.arc(0, 0, s * .55, 0, 7); ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = Math.PI / 4 * i;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * s * .6, Math.sin(a) * s * .6);
          ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s); ctx.stroke();
        } break;
      }
      case 'shield':
        ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * .8, -s * .55); ctx.lineTo(s * .8, s * .2);
        ctx.quadraticCurveTo(s * .8, s * .8, 0, s); ctx.quadraticCurveTo(-s * .8, s * .8, -s * .8, s * .2);
        ctx.lineTo(-s * .8, -s * .55); ctx.closePath(); ctx.stroke(); break;
      case 'bolt':
        ctx.beginPath(); ctx.moveTo(s * .3, -s); ctx.lineTo(-s * .55, s * .15); ctx.lineTo(-s * .02, s * .15);
        ctx.lineTo(-s * .3, s); ctx.lineTo(s * .55, -s * .15); ctx.lineTo(0, -s * .15); ctx.closePath(); ctx.fill(); break;
      case 'star':
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + Math.PI / 5 * i, r = i % 2 ? s * .45 : s;
          ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
        } ctx.closePath(); ctx.fill(); break;
      case 'target':
        ctx.beginPath(); ctx.arc(0, 0, s * .9, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, s * .35, 0, 7); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.2); ctx.lineTo(0, -s * .6); ctx.moveTo(0, s * .6); ctx.lineTo(0, s * 1.2);
        ctx.moveTo(-s * 1.2, 0); ctx.lineTo(-s * .6, 0); ctx.moveTo(s * .6, 0); ctx.lineTo(s * 1.2, 0); ctx.stroke(); break;
      case 'bag':
        ctx.beginPath(); ctx.rect(-s * .8, -s * .4, s * 1.6, s * 1.3); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -s * .4, s * .45, Math.PI, 0); ctx.stroke(); break;
      case 'db':
        ctx.beginPath(); ctx.ellipse(0, -s * .55, s * .8, s * .35, 0, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-s * .8, -s * .55); ctx.lineTo(-s * .8, s * .55);
        ctx.moveTo(s * .8, -s * .55); ctx.lineTo(s * .8, s * .55);
        ctx.moveTo(-s * .8, s * .55); ctx.ellipse(0, s * .55, s * .8, s * .35, 0, Math.PI, 0, true); ctx.stroke(); break;
      case 'skull':
        ctx.beginPath(); ctx.arc(0, -s * .15, s * .75, Math.PI * .95, Math.PI * .05); ctx.lineTo(s * .45, s * .55);
        ctx.lineTo(-s * .45, s * .55); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.arc(-s * .28, -s * .1, s * .17, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(s * .28, -s * .1, s * .17, 0, 7); ctx.fill(); break;
    }
    ctx.restore();
  }
  function barTrack(ctx, x, y, w, h, T, ratio, seg) {
    roundPath(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill();
    ctx.strokeStyle = T.strokeSoft; ctx.lineWidth = 1; ctx.stroke();
    if (ratio > 0) {
      ctx.save();
      roundPath(ctx, x, y, w, h, h / 2); ctx.clip();
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, T.main); g.addColorStop(1, T.accent);
      ctx.shadowColor = T.glow; ctx.shadowBlur = 10;
      ctx.fillStyle = g;
      ctx.fillRect(x, y, Math.max(h, w * Math.min(1, ratio)), h);
      ctx.restore();
    }
    if (seg !== false) {
      ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.5;
      for (let i = 1; i < 10; i++) {
        const px = x + w * i / 10;
        ctx.beginPath(); ctx.moveTo(px, y + 1); ctx.lineTo(px, y + h - 1); ctx.stroke();
      }
    }
  }
  function ellipsis(ctx, text, maxW) {
    text = String(text == null ? '' : text);
    if (ctx.measureText(text).width <= maxW) return text;
    let s = text;
    while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s + '…';
  }
  // 大按钮（选择按钮横排 / 弹窗按钮）
  function bigBtn(ctx, bx, by, bw, bh, it, sel, T, S, doc, m) {
    const sk = subSkin(skBase(m || {}));
    ctx.save();
    skinPath(ctx, bx, by, bw, bh, sk);
    if (sel) {
      ctx.fillStyle = T.accent; ctx.globalAlpha = .94; ctx.fill(); ctx.globalAlpha = 1;
      ctx.shadowColor = T.glow; ctx.shadowBlur = 16 * S;
      ctx.strokeStyle = T.accent; ctx.lineWidth = 2.5;
    } else {
      ctx.fillStyle = T.chip; ctx.fill();
      ctx.strokeStyle = T.strokeSoft; ctx.lineWidth = 1.6;
    }
    ctx.stroke(); ctx.shadowBlur = 0;
    const hasSub = !!it.v;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = fnt(doc, Math.max(13, Math.min(26, bh * (hasSub ? .36 : .44))), sel ? 700 : 500);
    ctx.fillStyle = sel ? 'rgba(3,12,18,.94)' : T.text;
    ctx.fillText(ellipsis(ctx, it.k || '', bw - 20), bx + bw / 2, by + bh * (hasSub ? .36 : .5));
    if (hasSub) {
      ctx.font = fnt(doc, Math.max(11, Math.min(16, bh * .24)), 400);
      ctx.fillStyle = sel ? 'rgba(3,12,18,.75)' : T.sub;
      ctx.fillText(ellipsis(ctx, it.v, bw - 20), bx + bw / 2, by + bh * .7);
    }
    ctx.restore();
  }
  function buttonGroup(ctx, x, y, w, h, items, dir, selected, T, S, doc, m) {
    const n = items.length || 1;
    if (dir === 'h') {
      const gap = Math.min(18, w * .04);
      const bw = (w - gap * (n - 1)) / n, bh = Math.min(h, 100);
      items.forEach((it, i) => bigBtn(ctx, x + i * (bw + gap), y + (h - bh) / 2, bw, bh, it, selected === i, T, S, doc, m));
    } else {
      const gap = Math.min(14, h * .05);
      const bh = Math.min((h - gap * (n - 1)) / n, 110);
      items.forEach((it, i) => bigBtn(ctx, x, y + i * (bh + gap), w, bh, it, selected === i, T, S, doc, m));
    }
  }
  // ---------- 各类型渲染 ----------
  const DRAW = {
    title(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, cx = x + w / 2;
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const main = p.main || '', sub = p.sub || '';
      let ms = p.size || Math.round(h * .52);
      ms = fitSize(ctx, main, ms, w - 140, 700, doc);
      if (p.slashes) {
        ctx.fillStyle = T.accent; ctx.font = fnt(doc, ms * .9, 700, true);
        ctx.shadowColor = T.glow; ctx.shadowBlur = 12 * S;
        ctx.textAlign = 'left';
        ctx.fillText('//', x + 26, y + h * .45);
        ctx.textAlign = 'center';
      }
      ctx.font = fnt(doc, ms, 700);
      ctx.fillStyle = p.color || T.text;
      ctx.shadowColor = T.glow; ctx.shadowBlur = 16 * S;
      ctx.fillText(main, cx, y + h * (sub ? .40 : .5));
      ctx.shadowBlur = 0;
      if (sub) {
        setLS(ctx, 6);
        ctx.font = fnt(doc, Math.max(11, ms * .26), 400, true);
        ctx.fillStyle = T.sub;
        ctx.fillText(sub, cx, y + h * .78);
        setLS(ctx, 0);
      }
      if (p.deco !== 'none') {
        ctx.strokeStyle = T.accent; ctx.lineWidth = 3;
        const len = 22, off = 6;
        [[x + off, y + off, 1, 1], [x + w - off, y + off, -1, 1], [x + off, y + h - off, 1, -1], [x + w - off, y + h - off, -1, -1]].forEach(([tx, ty, sx, sy]) => {
          ctx.beginPath(); ctx.moveTo(tx, ty + sy * len); ctx.lineTo(tx, ty); ctx.lineTo(tx + sx * len, ty); ctx.stroke();
        });
      }
      ctx.restore();
    },
    text(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, pad = p.pad == null ? 22 : p.pad;
      ctx.save();
      const lines = (p.lines || []).slice();
      const big = p.big ? 1.28 : 1;
      let fs = p.size || Math.max(10, Math.round((h - pad * 2) / ((Math.max(1, lines.length) - 1 + big) * 1.7 + .7)));
      if (!p.size) {
        for (let k = 0; k < 6; k++) {
          ctx.font = fnt(doc, fs, 400);
          let units = (p.big ? 1.05 : 1.0);
          lines.forEach(ln => { units += wrap(ctx, ln, w - pad * 2).length * 1.7; });
          const need = units * fs + pad * 2;
          if (need <= h) break;
          fs = Math.max(10, Math.floor(fs * (h - pad * 2) / (need - pad * 2 || 1)));
        }
      }
      ctx.textBaseline = 'middle';
      let ty = y + pad + fs * (p.big ? 1.05 : 1.0);
      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i];
        const emph = ln.startsWith('【') || ln.startsWith('!');
        const isBig = i === 0 && p.big;
        ctx.font = fnt(doc, fs * (isBig ? big : 1), isBig ? 700 : 400);
        ctx.fillStyle = emph ? (p.emphColor || T.accent) : (p.color || T.text);
        if (emph) { ctx.shadowColor = T.glow; ctx.shadowBlur = 10 * S; }
        ctx.textAlign = p.align || 'left';
        const tx = p.align === 'center' ? x + w / 2 : (p.align === 'right' ? x + w - pad : x + pad);
        for (const wl of wrap(ctx, ln, w - pad * 2)) {
          ctx.fillText(wl, tx, ty);
          ty += fs * 1.7;
        }
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    },
    quest(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, pad = 24;
      frame(ctx, m, S, T);
      ctx.save(); ctx.textBaseline = 'middle';
      // 头部（标签 / 状态）
      const hy = y + pad + 16;
      const tagW = (p.tag ? p.tag.length * 17 + 34 : 0);
      if (p.tag) {
        roundPath(ctx, x + pad, hy - 16, tagW, 32, 4);
        ctx.fillStyle = T.accent; ctx.globalAlpha = .92; ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(0,0,0,.8)'; ctx.font = fnt(doc, 17, 700);
        ctx.textAlign = 'center'; ctx.fillText(p.tag, x + pad + tagW / 2, hy);
      }
      if (p.status) {
        const sc = statusColor(T, p.status);
        ctx.font = fnt(doc, 16, 700);
        const sw = ctx.measureText(p.status).width + 30;
        roundPath(ctx, x + w - pad - sw, hy - 16, sw, 32, 4);
        ctx.fillStyle = sc + '26'; ctx.fill();
        ctx.strokeStyle = sc; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = sc; ctx.textAlign = 'center';
        ctx.fillText(p.status, x + w - pad - sw / 2, hy);
      }
      // 底部进度条预留
      const progTop = p.showProgress ? (y + h - pad - 24) : (y + h - pad);
      const bottom = progTop - 12;
      let ty = hy + 30;
      // 标题（高度随可用空间收缩）
      if (p.title) {
        const tfs = fitSize(ctx, p.title, Math.max(22, Math.min(46, h * .11)), w - pad * 2 - 20, 700, doc);
        ctx.font = fnt(doc, tfs, 700); ctx.fillStyle = T.text; ctx.textAlign = 'left';
        ctx.shadowColor = T.glow; ctx.shadowBlur = 8 * S;
        ctx.fillText(p.title, x + pad, ty + tfs * .62); ctx.shadowBlur = 0;
        ty += tfs * 1.35 + 8;
      }
      // 目标列表：自动换行 + 字号自适应；装不下时截断并提示剩余数量
      const items = (p.items || []).map(String).filter(s => s.trim() !== '');
      if (items.length) {
        const itemW = w - pad * 2 - 40;
        let ifs = Math.max(12, Math.min(20, Math.floor((bottom - ty) / Math.max(1, items.length) / 1.9)));
        let wrapped;
        for (;; ifs--) {
          ctx.font = fnt(doc, ifs, 400);
          wrapped = items.map(it => wrap(ctx, it, itemW));
          const need = wrapped.reduce((a, l) => a + l.length, 0) * ifs * 1.6 + (items.length - 1) * 8;
          if (need <= bottom - ty || ifs <= 11) break;
        }
        ifs = Math.max(11, ifs);
        ctx.font = fnt(doc, ifs, 400);
        wrapped = items.map(it => wrap(ctx, it, itemW));
        const lh = ifs * 1.6, gap = 8, avail = bottom - ty;
        let shown = [], used = 0, drop = 0;
        for (let idx = 0; idx < wrapped.length; idx++) {
          const need = wrapped[idx].length * lh + (shown.length ? gap : 0);
          if (used + need > avail) { drop = wrapped.length - idx; break; }
          shown.push(wrapped[idx]); used += need;
        }
        if (!shown.length && wrapped.length) { shown = [ellipsis(ctx, wrapped[0][0] || '', itemW)]; drop = wrapped.length - 1; }
        let iy = ty + lh / 2;
        for (const lines of shown) {
          for (let li = 0; li < lines.length; li++) {
            if (li === 0) glyph(ctx, 'diamond', x + pad + 11, iy, 9, T.accent);
            ctx.font = fnt(doc, ifs, 400);
            ctx.fillStyle = li === 0 ? T.text : T.sub; ctx.textAlign = 'left';
            ctx.fillText(lines[li], x + pad + 34, iy);
            iy += lh;
          }
          iy += gap;
        }
        if (drop > 0) {
          ctx.font = fnt(doc, Math.max(12, ifs), 700);
          ctx.fillStyle = T.sub; ctx.textAlign = 'left';
          ctx.fillText(`…还有 ${drop} 项目标`, x + pad + 34, Math.min(iy, bottom - lh / 2));
        }
      }
      if (p.showProgress) {
        const py = progTop;
        barTrack(ctx, x + pad, py, w - pad * 2 - 74, 14, T, (p.progress || 0) / 100);
        ctx.font = fnt(doc, 16, 700, true); ctx.fillStyle = T.accent; ctx.textAlign = 'right';
        ctx.fillText(p.progressLabel || (p.progress || 0) + '%', x + w - pad, py + 7);
      }
      ctx.restore();
    },
    reward(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, pad = 24;
      frame(ctx, m, S, T);
      ctx.save(); ctx.textBaseline = 'middle';
      let ty = y + pad + 16;
      if (p.title) {
        glyph(ctx, p.mode === 'shop' ? 'bag' : 'star', x + pad + 15, ty, 14, T.accent);
        ctx.font = fnt(doc, 24, 700); ctx.fillStyle = T.text; ctx.textAlign = 'left';
        ctx.fillText(p.title, x + pad + 42, ty);
        ctx.strokeStyle = T.strokeSoft; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + pad, ty + 24); ctx.lineTo(x + w - pad, ty + 24); ctx.stroke();
        ty += 52;
      }
      const items = p.items || [];
      const ih = items.length ? (y + h - pad - ty) / items.length : 0;
      items.forEach((it, i) => {
        const cy = ty + ih * i + ih / 2;
        const rc = (window.RARITY || {})[it.rarity] || RARITY.common;
        ctx.fillStyle = rc.c;
        ctx.globalAlpha = .9;
        ctx.fillRect(x + pad, cy - ih * .34, 3.5, ih * .68);
        ctx.globalAlpha = 1;
        iconSlot(ctx, it, x + pad + 24, cy, ih * .3, T, S, rc.c);
        ctx.textAlign = 'left';
        if (p.mode === 'shop') {
          ctx.font = fnt(doc, 20, 700); ctx.fillStyle = T.text;
          ctx.fillText(it.name, x + pad + 44, cy - 13);
          ctx.font = fnt(doc, 15, 400); ctx.fillStyle = T.sub;
          ctx.fillText(it.desc || '', x + pad + 44, cy + 13);
        } else {
          ctx.font = fnt(doc, 20, 400); ctx.fillStyle = T.text;
          ctx.fillText(it.name, x + pad + 44, cy);
        }
        if (p.mode === 'shop') {
          const bw = 66, bx = x + w - pad - bw;
          ctx.font = fnt(doc, 19, 700, true);
          const tw = ctx.measureText(it.amount || '').width;
          glyph(ctx, 'coin', bx - tw - 30, cy, 10, T.accent);
          ctx.fillStyle = T.accent; ctx.textAlign = 'left';
          ctx.fillText(it.amount || '', bx - tw - 12, cy);
          roundPath(ctx, bx, cy - 16, bw, 32, 4);
          ctx.fillStyle = T.chip; ctx.fill();
          ctx.strokeStyle = T.stroke; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = T.accent; ctx.font = fnt(doc, 16, 700); ctx.textAlign = 'center';
          ctx.fillText(p.button || '购买', bx + bw / 2, cy);
        } else {
          ctx.font = fnt(doc, 21, 700, true); ctx.fillStyle = rc.c; ctx.textAlign = 'right';
          ctx.shadowColor = rc.c; ctx.shadowBlur = 8 * S;
          ctx.fillText(it.amount || '', x + w - pad, cy);
          ctx.shadowBlur = 0;
        }
      });
      ctx.restore();
    },
    stats(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, pad = 24;
      frame(ctx, m, S, T);
      ctx.save(); ctx.textBaseline = 'middle';
      let ty = y + pad + 16;
      if (p.title) {
        glyph(ctx, 'gear', x + pad + 14, ty, 13, T.accent);
        ctx.font = fnt(doc, 23, 700); ctx.fillStyle = T.text; ctx.textAlign = 'left';
        ctx.fillText(p.title, x + pad + 40, ty);
        ctx.strokeStyle = T.strokeSoft; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + pad, ty + 24); ctx.lineTo(x + w - pad, ty + 24); ctx.stroke();
        ty += 50;
      }
      const rows = p.rows || [];
      const rh = rows.length ? (y + h - pad - ty) / rows.length : 0;
      rows.forEach((r, i) => {
        const cy = ty + rh * i + rh / 2;
        const hasBar = !!(r.max || r.pct);
        const ratio = r.max ? Math.min(1, r.v / r.max) : (r.pct || 0) / 100;
        ctx.font = fnt(doc, 19, 400); ctx.fillStyle = T.sub; ctx.textAlign = 'left';
        ctx.fillText(r.k, x + pad, cy);
        if (hasBar) {
          const bx = x + pad + 118, bw = w - pad * 2 - 118 - 92;
          barTrack(ctx, bx, cy - 8, bw, 16, T, ratio);
        }
        ctx.font = fnt(doc, 20, 700, true);
        ctx.fillStyle = hasBar && ratio < .3 ? T.bad : T.accent;
        ctx.textAlign = 'right';
        ctx.fillText(r.max ? `${r.v}/${r.max}` : (r.v + (r.unit || '')), x + w - pad, cy);
      });
      ctx.restore();
    },
    progress(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, pad = 20;
      frame(ctx, m, S, T);
      ctx.save(); ctx.textBaseline = 'middle';
      const cy = y + h / 2;
      ctx.font = fnt(doc, 21, 700); ctx.fillStyle = T.text; ctx.textAlign = 'left';
      ctx.fillText(p.label || '', x + pad, cy - 20);
      barTrack(ctx, x + pad, cy + 2, w - pad * 2 - 110, 16, T, (p.value || 0) / 100);
      ctx.font = fnt(doc, 34, 700, true); ctx.fillStyle = T.accent; ctx.textAlign = 'right';
      ctx.shadowColor = T.glow; ctx.shadowBlur = 10 * S;
      ctx.fillText((p.value || 0) + (p.suffix == null ? '%' : p.suffix), x + w - pad, cy + 4);
      ctx.restore();
    },
    terminal(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, pad = 20;
      ctx.save();
      modPath(ctx, m);
      ctx.fillStyle = 'rgba(0,0,0,.62)'; ctx.fill();
      ctx.strokeStyle = T.stroke; ctx.lineWidth = 2; ctx.stroke();
      ticks(ctx, x, y, w, h, 14, 2, T.accent);
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      const lines = p.lines || [];
      const fs = p.size || Math.max(13, Math.min(19, (h - pad * 2) / Math.max(1, lines.length) / 1.55));
      let ty = y + pad + fs;
      lines.forEach((ln, i) => {
        ctx.font = fnt(doc, fs, 400, true);
        const isLast = i === lines.length - 1;
        ctx.fillStyle = i === 0 ? T.accent : (ln.includes('FAIL') || ln.includes('错误') ? T.bad : T.text);
        ctx.fillText((p.prefix == null ? '> ' : p.prefix) + ln, x + pad, ty);
        if (isLast && p.cursor) {
          const cwid = ctx.measureText((p.prefix == null ? '> ' : p.prefix) + ln).width;
          ctx.fillStyle = T.accent;
          ctx.fillRect(x + pad + cwid + 8, ty - fs * .55, fs * .6, fs * 1.1);
        }
        ty += fs * 1.55;
      });
      ctx.restore();
    },
    timer(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, cx = x + w / 2;
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (p.label) {
        setLS(ctx, 8);
        ctx.font = fnt(doc, Math.max(13, h * .13), 400);
        ctx.fillStyle = T.sub; ctx.fillText(p.label, cx, y + h * .18);
        setLS(ctx, 0);
      }
      const vs = fitSize(ctx, p.value || '00:00', p.size || Math.round(h * .52), w - 40, 700, doc, true);
      ctx.font = fnt(doc, vs, 700, true);
      ctx.fillStyle = p.color || T.accent;
      ctx.shadowColor = T.glow; ctx.shadowBlur = 22 * S;
      ctx.fillText(p.value || '00:00', cx, y + h * (p.label ? .60 : .52));
      if (p.suffix) {
        ctx.font = fnt(doc, vs * .3, 400); ctx.fillStyle = T.sub;
        ctx.fillText(p.suffix, cx, y + h * .88);
      }
      ctx.restore();
    },
    datagrid(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, pad = 18;
      frame(ctx, m, S, T);
      const items = p.items || [];
      const cols = p.cols || 2;
      const rows = Math.ceil(items.length / cols) || 1;
      const cw = (w - pad * 2 - (cols - 1) * 12) / cols;
      const chh = (h - pad * 2 - (rows - 1) * 12) / rows;
      ctx.save(); ctx.textBaseline = 'middle';
      items.forEach((it, i) => {
        const cxx = x + pad + (i % cols) * (cw + 12);
        const cyy = y + pad + Math.floor(i / cols) * (chh + 12);
        roundPath(ctx, cxx, cyy, cw, chh, 6);
        ctx.fillStyle = T.chip; ctx.fill();
        ctx.strokeStyle = T.strokeSoft; ctx.lineWidth = 1; ctx.stroke();
        ctx.textAlign = 'left';
        ctx.font = fnt(doc, Math.max(13, chh * .2), 400); ctx.fillStyle = T.sub;
        ctx.fillText(it.k, cxx + 14, cyy + chh * .32);
        ctx.font = fnt(doc, Math.max(16, chh * .34), 700, true);
        ctx.fillStyle = T.accent;
        ctx.shadowColor = T.glow; ctx.shadowBlur = 8 * S;
        ctx.fillText(it.v, cxx + 14, cyy + chh * .68);
        ctx.shadowBlur = 0;
      });
      ctx.restore();
    },
    badge(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, cx = x + w / 2, cy = y + h / 2;
      ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      ctx.shadowColor = T.glow; ctx.shadowBlur = 14 * S;
      ctx.beginPath();
      if (p.shape === 'hex') {
        const c = Math.min(h * .45, w * .2);
        notchPath(ctx, x, y, w, h, c, [1, 1, 1, 1]);
      } else if (p.shape === 'tag') {
        notchPath(ctx, x, y, w, h, Math.min(h * .5, 18), [1, 0, 0, 1]);
      } else {
        roundPath(ctx, x, y, w, h, h / 2);
      }
      ctx.fillStyle = p.fill || T.chip; ctx.fill();
      ctx.strokeStyle = p.stroke || T.accent; ctx.lineWidth = 2; ctx.stroke();
      ctx.shadowBlur = 0;
      const txt = p.text || '';
      ctx.font = fnt(doc, p.size || Math.round(h * .42), 700);
      const tw = ctx.measureText(txt).width;
      const hasIcon = p.icon && p.icon !== 'none';
      const total = tw + (hasIcon ? h * .5 + 12 : 0);
      let tx = cx - total / 2;
      if (hasIcon) { glyph(ctx, p.icon, tx + h * .25, cy, h * .16, p.iconColor || T.accent); tx += h * .5 + 12; }
      ctx.fillStyle = p.color || T.accent;
      ctx.shadowColor = T.glow; ctx.shadowBlur = 8 * S;
      ctx.fillText(txt, tx + tw / 2, cy + 1);
      ctx.restore();
    },
    profile(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, pad = 20;
      frame(ctx, m, S, T);
      ctx.save(); ctx.textBaseline = 'middle';
      const as = h - pad * 2, ax = x + pad, ay = y + pad;
      roundPath(ctx, ax, ay, as, as, 10);
      ctx.fillStyle = T.chip; ctx.fill();
      ctx.strokeStyle = T.accent; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = fnt(doc, as * .52, 700); ctx.fillStyle = T.accent; ctx.textAlign = 'center';
      ctx.shadowColor = T.glow; ctx.shadowBlur = 10 * S;
      ctx.fillText((p.name || '?').slice(0, 1), ax + as / 2, ay + as / 2);
      ctx.shadowBlur = 0;
      const tx = ax + as + 24;
      ctx.textAlign = 'left';
      ctx.font = fnt(doc, Math.min(30, h * .3), 700); ctx.fillStyle = T.text;
      ctx.fillText(p.name || '', tx, y + h * .35);
      ctx.font = fnt(doc, Math.max(13, h * .16), 400); ctx.fillStyle = T.sub;
      ctx.fillText(p.title || '', tx, y + h * .68);
      if (p.level) {
        ctx.font = fnt(doc, 17, 700, true);
        const lw = ctx.measureText(p.level).width + 26;
        roundPath(ctx, x + w - pad - lw, y + pad, lw, 32, 4);
        ctx.fillStyle = T.accent; ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.85)'; ctx.textAlign = 'center';
        ctx.fillText(p.level, x + w - pad - lw / 2, y + pad + 17);
      }
      ctx.restore();
    },
    stars(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m;
      ctx.save(); ctx.textBaseline = 'middle';
      let tx = x + 16;
      if (p.label) {
        ctx.font = fnt(doc, Math.max(14, h * .3), 400); ctx.fillStyle = T.sub; ctx.textAlign = 'left';
        ctx.fillText(p.label, tx, y + h / 2);
        tx += ctx.measureText(p.label).width + 18;
      }
      const n = p.of || 5, filled = p.stars || 0;
      const ss = Math.min(h * .36, (w - tx + x - 16) / (n + 1) * .95);
      for (let i = 0; i < n; i++) {
        if (i < filled) {
          ctx.shadowColor = T.glow; ctx.shadowBlur = 12 * S;
          glyph(ctx, 'star', tx + ss * (i + .5), y + h / 2, ss * .58, p.color || T.accent);
          ctx.shadowBlur = 0;
        } else {
          glyph(ctx, 'star', tx + ss * (i + .5), y + h / 2, ss * .58, 'rgba(255,255,255,.14)');
        }
      }
      if (p.showRatio) {
        ctx.font = fnt(doc, ss * .5, 700, true); ctx.fillStyle = T.sub; ctx.textAlign = 'left';
        ctx.fillText(`${filled}/${n}`, tx + ss * n + 14, y + h / 2);
      }
      ctx.restore();
    },
    divider(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, cy = y + h / 2;
      ctx.save();
      const g1 = ctx.createLinearGradient(x, 0, x + w / 2 - 16, 0);
      g1.addColorStop(0, 'rgba(0,0,0,0)'); g1.addColorStop(1, T.main);
      const g2 = ctx.createLinearGradient(x + w / 2 + 16, 0, x + w, 0);
      g2.addColorStop(0, T.main); g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = g1; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x + w / 2 - 16, cy); ctx.stroke();
      ctx.strokeStyle = g2;
      ctx.beginPath(); ctx.moveTo(x + w / 2 + 16, cy); ctx.lineTo(x + w, cy); ctx.stroke();
      ctx.save(); ctx.translate(x + w / 2, cy); ctx.rotate(Math.PI / 4);
      ctx.shadowColor = T.glow; ctx.shadowBlur = 10 * S;
      ctx.fillStyle = T.accent; ctx.fillRect(-7, -7, 14, 14);
      ctx.restore();
      ctx.restore();
    },
    bignum(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, cx = x + w / 2;
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (p.prefix) {
        ctx.font = fnt(doc, Math.max(14, h * .16), 400); ctx.fillStyle = T.sub;
        setLS(ctx, 4); ctx.fillText(p.prefix, cx, y + h * .14); setLS(ctx, 0);
      }
      const vs = fitSize(ctx, p.value || '0', p.size || Math.round(h * .55), w - 30, 700, doc, true);
      const g = ctx.createLinearGradient(0, y + h * .2, 0, y + h * .85);
      g.addColorStop(0, p.color || T.accent); g.addColorStop(1, T.main);
      ctx.font = fnt(doc, vs, 700, true);
      ctx.fillStyle = g;
      ctx.shadowColor = p.glowColor || T.glow; ctx.shadowBlur = 26 * S;
      ctx.fillText(p.value || '0', cx, y + h * (p.prefix ? .52 : .45));
      ctx.shadowBlur = 0;
      if (p.sub) {
        ctx.font = fnt(doc, Math.max(12, h * .14), 700, true); ctx.fillStyle = T.sub;
        setLS(ctx, 6); ctx.fillText(p.sub, cx, y + h * .88); setLS(ctx, 0);
      }
      ctx.restore();
    },
    choices(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, pad = 18;
      const items = p.items || [];
      if ((p.dir || 'v') === 'h') {
        frame(ctx, m, S, T);
        buttonGroup(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, items, 'h', p.selected, T, S, doc, m);
        return;
      }
      frame(ctx, m, S, T);
      const ih = items.length ? (h - pad * 2 - (items.length - 1) * 12) / items.length : 0;
      ctx.save(); ctx.textBaseline = 'middle';
      items.forEach((it, i) => {
        const ry = y + pad + i * (ih + 12);
        const sel = p.selected === i;
        chipBox(ctx, x + pad, ry, w - pad * 2, ih, T, { fill: sel ? T.accent : T.chip, stroke: sel ? T.accent : T.strokeSoft, lw: sel ? 2 : 1.2, m });
        if (sel) { ctx.save(); ctx.shadowColor = T.glow; ctx.shadowBlur = 14 * S; skinPath(ctx, x + pad, ry, w - pad * 2, ih, subSkin(skBase(m))); ctx.strokeStyle = T.accent; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore(); }
        const cs = Math.min(ih - 12, 40);
        chipBox(ctx, x + pad + 14, ry + ih / 2 - cs / 2, cs, cs, T, { fill: sel ? 'rgba(0,0,0,.75)' : T.accent, stroke: 'rgba(0,0,0,.25)', m });
        ctx.font = fnt(doc, cs * .55, 700, true);
        ctx.fillStyle = sel ? T.accent : 'rgba(0,0,0,.85)'; ctx.textAlign = 'center';
        ctx.fillText(it.k || 'ABC'[i] || i + 1, x + pad + 14 + cs / 2, ry + ih / 2 + 1);
        ctx.font = fnt(doc, Math.min(22, ih * .34), sel ? 700 : 400);
        ctx.fillStyle = sel ? '#02121a' : T.text; ctx.textAlign = 'left';
        const vt = it.v || '';
        ctx.fillText(wrap(ctx, vt, w - pad * 2 - cs - 60)[0] || '', x + pad + cs + 34, ry + ih / 2);
      });
      ctx.restore();
    },
    shop(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, pad = 22;
      frame(ctx, m, S, T);
      ctx.save(); ctx.textBaseline = 'middle';
      let ty = y + pad;
      const hasHead = !!(p.title || p.showBalance);
      if (p.title) {
        glyph(ctx, 'bag', x + pad + 15, ty + 16, 14, T.accent);
        ctx.font = fnt(doc, Math.min(26, h * .07), 700); ctx.fillStyle = T.text; ctx.textAlign = 'left';
        ctx.fillText(p.title, x + pad + 42, ty + 16);
      }
      if (p.showBalance) {
        ctx.font = fnt(doc, Math.min(24, h * .062), 700, true);
        const bw = ctx.measureText(p.balance || '0').width;
        const tot = bw + 46;
        chipBox(ctx, x + w - pad - tot, ty, tot, 34, T, { m, stroke: T.accent, fill: 'rgba(0,0,0,.35)' });
        iconSlot(ctx, p, x + w - pad - tot + 20, ty + 17, 22, T, S, T.accent);
        ctx.fillStyle = T.accent; ctx.textAlign = 'left';
        ctx.fillText(p.balance || '0', x + w - pad - tot + 36, ty + 18);
      }
      if (hasHead) {
        ty += 44;
        ctx.strokeStyle = T.strokeSoft; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + pad, ty); ctx.lineTo(x + w - pad, ty); ctx.stroke();
        ty += 16;
      }
      const items = p.items || [], cols = Math.max(1, Math.min(6, p.cols || 2));
      const rows = Math.max(1, Math.ceil(items.length / cols)), gap = p.gap == null ? 14 : p.gap;
      const cw = (w - pad * 2 - (cols - 1) * gap) / cols;
      const chh = (y + h - pad - ty - (rows - 1) * gap) / rows;
      items.forEach((it, i) => {
        const cx = x + pad + (i % cols) * (cw + gap), cy = ty + Math.floor(i / cols) * (chh + gap);
        const rc = (window.RARITY || {})[it.rarity] || RARITY.common;
        chipBox(ctx, cx, cy, cw, chh, T, { m, fill: 'rgba(0,0,0,.3)', stroke: rc.c + '99', lw: 1.8 });
        ctx.save();
        skinPath(ctx, cx, cy, cw, chh, subSkin(skBase(m))); ctx.clip();
        const tg = ctx.createLinearGradient(0, cy, 0, cy + chh);
        tg.addColorStop(0, rc.c + '3a'); tg.addColorStop(.6, 'rgba(0,0,0,0)');
        ctx.fillStyle = tg; ctx.fillRect(cx, cy, cw, chh);
        ctx.restore();
        const isz = Math.min(chh * .44, cw * .42);
        const iy = cy + chh * .33;
        chipBox(ctx, cx + cw / 2 - isz / 2 - 8, iy - isz / 2 - 8, isz + 16, isz + 16, T, { m, fill: 'rgba(0,0,0,.5)', stroke: rc.c, lw: 1.6 });
        iconSlot(ctx, it, cx + cw / 2, iy, isz, T, S, rc.c);
        ctx.textAlign = 'center';
        ctx.font = fnt(doc, Math.max(12, Math.min(20, chh * .15)), 700); ctx.fillStyle = T.text;
        ctx.fillText(ellipsis(ctx, it.name || '', cw - 16), cx + cw / 2, cy + chh * .66);
        if (it.desc) {
          ctx.font = fnt(doc, Math.max(10, Math.min(15, chh * .115)), 400); ctx.fillStyle = T.sub;
          ctx.fillText(ellipsis(ctx, it.desc, cw - 16), cx + cw / 2, cy + chh * .78);
        }
        const py = cy + chh * .91;
        ctx.font = fnt(doc, Math.max(12, Math.min(19, chh * .145)), 700, true);
        const ptxt = String(it.price == null ? '' : it.price);
        const pw = ctx.measureText(ptxt).width;
        ctx.fillStyle = T.accent; ctx.textAlign = 'left';
        ctx.fillText(ptxt, cx + cw / 2 - pw / 2 + 12, py);
        iconSlot(ctx, { img: p.img, icon: p.icon || 'coin' }, cx + cw / 2 - pw / 2 - 4, py, 18, T, S, T.accent);
        if (it.tag) {
          ctx.font = fnt(doc, Math.max(11, Math.min(15, chh * .1)), 700);
          const tw = ctx.measureText(it.tag).width + 16;
          chipBox(ctx, cx + 6, cy + 6, tw, 22, T, { m, fill: T.bad, stroke: 'rgba(0,0,0,.4)', lw: 1 });
          ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
          ctx.fillText(it.tag, cx + 6 + tw / 2, cy + 18);
        }
        if (it.soldOut) {
          ctx.save();
          ctx.globalAlpha = .62; ctx.fillStyle = '#05070a';
          skinPath(ctx, cx, cy, cw, chh, subSkin(skBase(m))); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.translate(cx + cw / 2, cy + chh / 2); ctx.rotate(-Math.PI / 9);
          chipBox(ctx, -cw * .34, -15, cw * .68, 30, T, { m, fill: 'rgba(0,0,0,.85)', stroke: T.sub, lw: 1.4 });
          ctx.fillStyle = T.sub; ctx.font = fnt(doc, Math.min(20, chh * .14), 700); ctx.textAlign = 'center';
          ctx.fillText('已售罄', 0, 1);
          ctx.restore();
        }
      });
      ctx.restore();
    },
    wallet(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, pad = 18;
      frame(ctx, m, S, T);
      const items = p.items || [];
      ctx.save(); ctx.textBaseline = 'middle';
      if ((p.dir || 'row') === 'row') {
        const gap = 12, n = Math.max(1, items.length);
        const cw = (w - pad * 2 - (n - 1) * gap) / n;
        items.forEach((it, i) => {
          const cx = x + pad + i * (cw + gap), cy = y + pad * .7, chh = h - pad * 1.4;
          chipBox(ctx, cx, cy, cw, chh, T, { m, fill: 'rgba(0,0,0,.32)', stroke: it.color || T.strokeSoft, lw: 1.6 });
          iconSlot(ctx, it, cx + 32, cy + chh / 2, Math.min(36, chh * .5), T, S, it.color || T.accent);
          ctx.textAlign = 'left';
          ctx.font = fnt(doc, Math.min(15, chh * .16), 400); ctx.fillStyle = T.sub;
          ctx.fillText(ellipsis(ctx, it.name || '', cw - 70), cx + 58, cy + chh / 2 - chh * .18);
          ctx.font = fnt(doc, Math.min(28, chh * .3), 700, true); ctx.fillStyle = it.color || T.accent;
          ctx.shadowColor = T.glow; ctx.shadowBlur = 8 * S;
          ctx.fillText(ellipsis(ctx, it.amount || '0', cw - 70), cx + 58, cy + chh / 2 + chh * .18);
          ctx.shadowBlur = 0;
          if (p.showDelta && it.delta) {
            ctx.font = fnt(doc, Math.min(15, chh * .17), 700, true);
            ctx.fillStyle = String(it.delta).startsWith('-') ? T.bad : T.good;
            ctx.textAlign = 'right';
            ctx.fillText(it.delta, cx + cw - 12, cy + 16);
          }
        });
      } else {
        const gap = 10, n = Math.max(1, items.length);
        const rh = (h - pad * 2 - (n - 1) * gap) / n;
        items.forEach((it, i) => {
          const cy = y + pad + i * (rh + gap);
          chipBox(ctx, x + pad, cy, w - pad * 2, rh, T, { m, fill: 'rgba(0,0,0,.3)', stroke: it.color || T.strokeSoft, lw: 1.5 });
          iconSlot(ctx, it, x + pad + 26, cy + rh / 2, Math.min(30, rh * .55), T, S, it.color || T.accent);
          ctx.textAlign = 'left';
          ctx.font = fnt(doc, Math.min(18, rh * .34), 400); ctx.fillStyle = T.text;
          ctx.fillText(ellipsis(ctx, it.name || '', w - 240), x + pad + 50, cy + rh / 2);
          ctx.textAlign = 'right';
          ctx.font = fnt(doc, Math.min(24, rh * .42), 700, true); ctx.fillStyle = it.color || T.accent;
          ctx.fillText((it.delta ? it.delta + '  ' : '') + (it.amount || '0'), x + w - pad - 16, cy + rh / 2);
        });
      }
      ctx.restore();
    },
    gacha(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m;
      frame(ctx, m, S, T);
      const items = p.items || [], n = Math.max(1, items.length);
      ctx.save();
      const infoH = p.infoBar === false ? 0 : 46;
      let top = y + 16;
      if (p.title) { ctx.textAlign = 'center'; ctx.font = fnt(doc, Math.min(30, h * .075), 700); ctx.fillStyle = T.text; ctx.textBaseline = 'middle'; ctx.fillText(p.title, x + w / 2, top + 14); top += 42; }
      const R = Math.min((w - 60) / 2, (y + h - infoH - 20 - top) / 2);
      const cx = x + w / 2, cy = top + R + 18;
      // 外圈
      ctx.beginPath(); ctx.arc(cx, cy, R + 15, 0, 7);
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill();
      ctx.strokeStyle = T.stroke; ctx.lineWidth = 3;
      ctx.shadowColor = T.glow; ctx.shadowBlur = 18 * S; ctx.stroke(); ctx.shadowBlur = 0;
      // 灯珠
      for (let i = 0; i < n * 2; i++) {
        const a = -Math.PI / 2 + i * 2 * Math.PI / (n * 2);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * (R + 15), cy + Math.sin(a) * (R + 15), Math.max(2, R * .018), 0, 7);
        ctx.fillStyle = i % 2 ? T.accent : T.main; ctx.fill();
      }
      const start = -Math.PI / 2 + (p.rotate || 0) * Math.PI / 180;
      for (let i = 0; i < n; i++) {
        const a0 = start + i * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n;
        const pit = items[i] || { name: '', rarity: 'common' };
        const rc = (window.RARITY || {})[pit.rarity] || RARITY.common;
        const hl = p.highlight === i;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a1); ctx.closePath();
        ctx.fillStyle = hl ? 'rgba(255,255,255,.20)' : (i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.38)');
        if (hl) { ctx.shadowColor = rc.c; ctx.shadowBlur = 22 * S; }
        ctx.fill(); ctx.shadowBlur = 0;
        if (hl) { ctx.save(); ctx.globalAlpha = .3; ctx.fillStyle = rc.c; ctx.fill(); ctx.restore(); }
        ctx.strokeStyle = rc.c + '88'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.save();
        ctx.translate(cx, cy); ctx.rotate(a0 + (a1 - a0) / 2);
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.font = fnt(doc, Math.max(11, Math.min(19, R * .105)), hl ? 700 : 400);
        ctx.fillStyle = hl ? '#fff' : T.text;
        ctx.fillText(ellipsis(ctx, pit.name || '', R * .74), R * .9, 0);
        ctx.restore();
      }
      // 中心按钮
      const br = Math.max(30, Math.min(R * .3, 66));
      ctx.beginPath(); ctx.arc(cx, cy, br, 0, 7);
      const bg = ctx.createLinearGradient(0, cy - br, 0, cy + br);
      bg.addColorStop(0, T.accent); bg.addColorStop(1, T.main);
      ctx.fillStyle = bg; ctx.shadowColor = T.glow; ctx.shadowBlur = 22 * S; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(3,12,18,.9)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = fnt(doc, br * .42, 700);
      ctx.fillText(ellipsis(ctx, p.button || '抽奖', br * 1.7), cx, cy + 1);
      // 指针
      const pa = ((p.pointerAngle == null ? -90 : p.pointerAngle)) * Math.PI / 180;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(pa + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -R - 26); ctx.lineTo(-R * .07 - 8, -R + 10); ctx.lineTo(R * .07 + 8, -R + 10); ctx.closePath();
      ctx.fillStyle = T.accent; ctx.shadowColor = T.glow; ctx.shadowBlur = 16 * S; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
      // 底部信息
      if (infoH) {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = fnt(doc, Math.min(20, h * .05), 400); ctx.fillStyle = T.sub;
        const info = p.info || '';
        ctx.fillText(info, x + w / 2, y + h - 26);
        if (p.cost) {
          ctx.font = fnt(doc, Math.min(20, h * .05), 700, true);
          const cw2 = ctx.measureText(p.cost).width;
          const bx = x + w / 2 + (info ? ctx.measureText(info).width / 2 + 26 : -cw2 / 2);
          iconSlot(ctx, { img: p.img, icon: p.costIcon || p.icon || 'coin' }, bx + 9, y + h - 26, 18, T, S, T.accent);
          ctx.fillStyle = T.accent; ctx.textAlign = 'left';
          ctx.fillText(p.cost, bx + 22, y + h - 25);
        }
      }
      ctx.restore();
    },
    gachaGrid(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, pad = 18;
      frame(ctx, m, S, T);
      ctx.save(); ctx.textBaseline = 'middle';
      let ty = y + pad;
      if (p.title) {
        ctx.font = fnt(doc, Math.min(26, h * .08), 700); ctx.fillStyle = T.text; ctx.textAlign = 'left';
        glyph(ctx, 'star', x + pad + 14, ty + 15, 13, T.accent);
        ctx.fillText(p.title, x + pad + 38, ty + 16);
        ty += 42;
      }
      const items = p.items || [], cols = Math.max(1, Math.min(8, p.cols || 5));
      const rows = Math.max(1, Math.ceil(items.length / cols)), gap = 10;
      const cw = (w - pad * 2 - (cols - 1) * gap) / cols;
      const chh = Math.min(cw * 1.3, (y + h - pad - ty - (rows - 1) * gap) / rows);
      items.forEach((it, i) => {
        const cx = x + pad + (i % cols) * (cw + gap), cy = ty + Math.floor(i / cols) * (chh + gap);
        const rc = (window.RARITY || {})[it.rarity] || RARITY.common;
        chipBox(ctx, cx, cy, cw, chh, T, { m, fill: 'rgba(0,0,0,.42)', stroke: rc.c, lw: 2 });
        ctx.save();
        skinPath(ctx, cx, cy, cw, chh, subSkin(skBase(m))); ctx.clip();
        const tg = ctx.createLinearGradient(0, cy, 0, cy + chh * .8);
        tg.addColorStop(0, rc.c + '55'); tg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = tg; ctx.fillRect(cx, cy, cw, chh);
        ctx.globalAlpha = .35;
        const rg = ctx.createRadialGradient(cx + cw / 2, cy + chh * .38, 0, cx + cw / 2, cy + chh * .38, cw * .7);
        rg.addColorStop(0, rc.c); rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg; ctx.fillRect(cx, cy, cw, chh);
        ctx.restore();
        iconSlot(ctx, it, cx + cw / 2, cy + chh * .38, Math.min(cw * .58, chh * .44), T, S, rc.c);
        ctx.textAlign = 'center';
        ctx.font = fnt(doc, Math.max(11, Math.min(17, cw * .19)), 700);
        ctx.fillStyle = T.text;
        ctx.fillText(ellipsis(ctx, it.name || '', cw - 12), cx + cw / 2, cy + chh * .72);
        ctx.fillStyle = rc.c; ctx.fillRect(cx + 8, cy + chh - 14, cw - 16, 3);
        ctx.font = fnt(doc, Math.max(9, Math.min(13, cw * .13)), 400); ctx.fillStyle = T.sub;
        ctx.fillText(rc.n, cx + cw / 2, cy + chh * .84);
        if (it.isNew) {
          chipBox(ctx, cx + cw - 40, cy + 4, 36, 18, T, { m, fill: T.bad, stroke: 'rgba(0,0,0,.4)', lw: 1 });
          ctx.fillStyle = '#fff'; ctx.font = fnt(doc, 11, 700); ctx.textAlign = 'center';
          ctx.fillText('NEW', cx + cw - 22, cy + 13);
        }
      });
      ctx.restore();
    },
    dialog(ctx, m, S, T, doc) {
      const p = m.props, { x, y, w, h } = m, pad = 22;
      frame(ctx, m, S, T);
      ctx.save(); ctx.textBaseline = 'middle';
      let ty = y + pad + 14;
      const buttons = p.buttons || [];
      const bdir = p.dir || 'h';
      const btnAreaH = buttons.length ? (bdir === 'h' ? Math.min(96, h * .22) : Math.min(buttons.length * 86, h * .5)) : 0;
      const bodyBottom = y + h - pad - (btnAreaH ? btnAreaH + 18 : 0);
      if (p.showTitle !== false && p.title) {
        iconSlot(ctx, p, x + pad + 16, ty, 26, T, S, T.accent);
        ctx.font = fnt(doc, Math.min(26, h * .07), 700); ctx.fillStyle = T.text; ctx.textAlign = 'left';
        ctx.fillText(ellipsis(ctx, p.title, w - pad * 3 - 40), x + pad + 40, ty + 2);
        ctx.strokeStyle = T.strokeSoft; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + pad, ty + 26); ctx.lineTo(x + w - pad, ty + 26); ctx.stroke();
        if (p.showClose) {
          ctx.strokeStyle = T.sub; ctx.lineWidth = 2.4;
          const cxp = x + w - pad - 12, cyp = ty;
          ctx.beginPath(); ctx.moveTo(cxp - 8, cyp - 8); ctx.lineTo(cxp + 8, cyp + 8);
          ctx.moveTo(cxp + 8, cyp - 8); ctx.lineTo(cxp - 8, cyp + 8); ctx.stroke();
        }
        ty += 48;
      }
      const lines = (p.text || []).map(String);
      const iconSize = p.bigIcon === false ? 0 : Math.min(72, (bodyBottom - ty) * .3);
      let by = ty + 6;
      if (iconSize) { iconSlot(ctx, p, x + w / 2, by + iconSize * .5, iconSize, T, S, T.accent); by += iconSize + 10; }
      let fs = Math.max(12, Math.min(p.size || 999, (bodyBottom - by) / ((Math.max(1, lines.length) - 1 + (p.big ? 1.28 : 1)) * 1.7 + .7)));
      if (!p.size) {
        for (let k = 0; k < 6; k++) {
          ctx.font = fnt(doc, fs, 400);
          let units = (p.big ? 1.05 : 1.0);
          lines.forEach(ln => { units += wrap(ctx, ln, w - pad * 2.4).length * 1.7; });
          const need = units * fs + 8;
          const avail = bodyBottom - by;
          if (need <= avail) break;
          fs = Math.max(11, Math.floor(fs * avail / (need || 1)));
        }
      }
      ctx.textAlign = 'center';
      for (let i = 0; i < lines.length; i++) {
        const isBig = i === 0 && p.big;
        ctx.font = fnt(doc, fs * (isBig ? 1.28 : 1), isBig ? 700 : 400);
        const emph = lines[i].startsWith('【');
        ctx.fillStyle = emph ? (p.emphColor || T.accent) : (p.color || T.text);
        if (emph) { ctx.shadowColor = T.glow; ctx.shadowBlur = 10 * S; }
        for (const wl of wrap(ctx, lines[i], w - pad * 2.4)) {
          ctx.fillText(wl, x + w / 2, by + fs * .9);
          by += fs * 1.7;
        }
        ctx.shadowBlur = 0;
      }
      if (buttons.length) {
        buttonGroup(ctx, x + pad, y + h - pad - btnAreaH, w - pad * 2, btnAreaH, buttons, bdir, p.selected, T, S, doc, m);
      }
      if (p.tip) {
        ctx.font = fnt(doc, Math.max(11, Math.min(15, h * .032)), 400);
        ctx.fillStyle = T.sub; ctx.textAlign = 'center';
        ctx.fillText(p.tip, x + w / 2, y + h - 10);
      }
      ctx.restore();
    },
    panel(ctx, m, S, T, doc) {
      const p = m.props;
      frame(ctx, m, S, T);
      if (p.title) {
        ctx.save(); ctx.textBaseline = 'middle';
        ctx.font = fnt(doc, 18, 700);
        const tw = ctx.measureText(p.title).width + 30;
        notchPath(ctx, m.x + 18, m.y - 14, tw, 28, 8, [1, 0, 1, 0]);
        ctx.fillStyle = T.chip; ctx.fill();
        ctx.strokeStyle = T.stroke; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = T.accent; ctx.textAlign = 'left';
        ctx.fillText(p.title, m.x + 34, m.y);
        ctx.restore();
      }
    },
  };

  // ---------- 文档渲染 ----------
  let noiseCv = null;
  function noise() {
    if (noiseCv) return noiseCv;
    noiseCv = document.createElement('canvas');
    noiseCv.width = noiseCv.height = 120;
    const c = noiseCv.getContext('2d');
    const d = c.createImageData(120, 120);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() * 255 | 0;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 26;
    }
    c.putImageData(d, 0, 0);
    return noiseCv;
  }
  function hexGridDraw(ctx, w, h, step, color, alpha) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = 1;
    const r = step, dx = r * Math.sqrt(3), dy = r * 1.5;
    for (let row = -1; row * dy < h + dy; row++) {
      for (let col = -1; col * dx < w + dx; col++) {
        const cx = col * dx + (row % 2 ? dx / 2 : 0), cy = row * dy;
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) {
          const a = Math.PI / 3 * i + Math.PI / 6;
          ctx[i ? 'lineTo' : 'moveTo'](cx + r * .92 * Math.cos(a), cy + r * .92 * Math.sin(a));
        }
        ctx.closePath(); ctx.stroke();
      }
    }
    ctx.restore();
  }
  function gridDraw(ctx, w, h, step, color, alpha) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 0; y <= h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke(); ctx.restore();
  }
  // 外框跟随面板风格
  function globalFrameBySkin(ctx, w, h, T, S) {
    const pad = 26;
    const m = { x: pad, y: pad, w: w - pad * 2, h: h - pad * 2, props: { skin: curSkin } };
    const sk = skBase(m);
    skinPanel(ctx, m.x, m.y, m.w, m.h, sk, T, S);
    skinDecorate(ctx, m.x, m.y, m.w, m.h, sk, T, S);
    if (!sk.round && !sk.pixel) {
      ctx.save();
      ctx.fillStyle = T.accent;
      for (let i = 0; i < 4; i++) {
        ctx.save(); ctx.translate(pad + 34 + i * 16, pad + 22); ctx.transform(1, 0, -.45, 1, 0, 0);
        ctx.fillRect(0, 0, 7, 22); ctx.restore();
      }
      ctx.strokeStyle = T.strokeSoft; ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const bx = w / 2 - 130 + i * 24;
        ctx.beginPath(); ctx.moveTo(bx, h - pad - 4); ctx.lineTo(bx, h - pad - (i % 3 ? 8 : 14)); ctx.stroke();
      }
      ctx.restore();
    }
  }
  function globalFrame(ctx, w, h, T, S) {
    const pad = 26, c = 34;
    ctx.save();
    notchPath(ctx, pad, pad, w - pad * 2, h - pad * 2, c, [1, 0, 1, 1]);
    ctx.strokeStyle = T.stroke; ctx.lineWidth = 3;
    ctx.shadowColor = T.glow; ctx.shadowBlur = 18 * S; ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = .5;
    notchPath(ctx, pad + 8, pad + 8, w - pad * 2 - 16, h - pad * 2 - 16, c * .8, [1, 0, 1, 1]);
    ctx.strokeStyle = T.accent; ctx.lineWidth = 1; ctx.stroke();
    ctx.globalAlpha = 1;
    // 顶部左侧斜纹块
    ctx.fillStyle = T.accent;
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.translate(pad + 34 + i * 16, pad + 22); ctx.transform(1, 0, -.45, 1, 0, 0);
      ctx.fillRect(0, 0, 7, 22); ctx.restore();
    }
    // 底部刻度
    ctx.strokeStyle = T.strokeSoft; ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const bx = w / 2 - 130 + i * 24;
      ctx.beginPath(); ctx.moveTo(bx, h - pad - 4); ctx.lineTo(bx, h - pad - (i % 3 ? 8 : 14)); ctx.stroke();
    }
    ctx.restore();
  }
  function renderDoc(ctx, doc, S, o = {}) {
    const W = doc.w, H = doc.h;
    const T = (window.THEMES || []).find(t => t.id === doc.theme) || THEMES[0];
    curDoc = doc; curSkin = doc.skin || 'hud';
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    const bg = doc.bg || {};
    // 背景底：grad 渐变 | flat 纯色 | none 全透明（不画任何底与特效，导出即透明）
    const base = bg.base || 'grad';
    const trans = !!o.transparent || base === 'none';
    if (!trans) {
      if (base === 'flat') {
        ctx.fillStyle = bg.baseColor || '#0a1420'; ctx.fillRect(0, 0, W, H);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, T.bgTop); g.addColorStop(1, T.bgBot);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      const step = Math.max(26, Math.round(W / 26));
      if (bg.gridType === 'hex') hexGridDraw(ctx, W, H, step, T.main, bg.gridAlpha == null ? .10 : bg.gridAlpha);
      else if (bg.gridType === 'grid') gridDraw(ctx, W, H, step * .6, T.main, bg.gridAlpha == null ? .10 : bg.gridAlpha);
      else if (bg.gridType === 'dots') {
        ctx.save(); ctx.globalAlpha = bg.gridAlpha == null ? .18 : bg.gridAlpha; ctx.fillStyle = T.main;
        for (let x = step * .5; x < W; x += step * .6) for (let y = step * .5; y < H; y += step * .6) {
          ctx.beginPath(); ctx.arc(x, y, 1.4, 0, 7); ctx.fill();
        }
        ctx.restore();
      }
      if (bg.glowBlobs !== false) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const [px, py, r, a] of [[W * .2, H * .12, W * .45, .10], [W * .85, H * .45, W * .4, .08], [W * .3, H * .9, W * .5, .09]]) {
          const rg = ctx.createRadialGradient(px, py, 0, px, py, r);
          rg.addColorStop(0, T.glow); rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = a * (bg.glow == null ? 1 : bg.glow);
          ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
        }
        ctx.restore();
      }
      const fr = bg.frame == null ? 'skin' : bg.frame;
      if (fr === 'skin') globalFrameBySkin(ctx, W, H, T, S);
      else if (fr === 'full') globalFrame(ctx, W, H, T, S);
      else if (fr === 'corner') {
        ctx.save(); ctx.strokeStyle = T.accent; ctx.lineWidth = 4;
        const L = Math.min(W, H) * .08, m2 = 20;
        [[m2, m2, 1, 1], [W - m2, m2, -1, 1], [W - m2, H - m2, -1, -1], [m2, H - m2, 1, -1]].forEach(([x, y, sx, sy]) => {
          ctx.beginPath(); ctx.moveTo(x, y + sy * L); ctx.lineTo(x, y); ctx.lineTo(x + sx * L, y); ctx.stroke();
        });
        ctx.restore();
      }
    }
    // 模块
    for (const m of doc.modules) {
      if (m.visible === false) continue;
      ctx.save();
      ctx.globalAlpha = m.opacity == null ? 1 : m.opacity;
      if (m.rot) {
        ctx.translate(m.x + m.w / 2, m.y + m.h / 2);
        ctx.rotate(m.rot * Math.PI / 180);
        ctx.translate(-(m.x + m.w / 2), -(m.y + m.h / 2));
      }
      const MT = MTYPES[m.type];
      try { (DRAW[m.type] || DRAW.panel)(ctx, m, S, T, doc); }
      catch (e) { console.error('draw fail', m.type, e); }
      ctx.restore();
    }
    if (!trans) {
      if (bg.scanlines !== false) {
        ctx.save(); ctx.globalAlpha = (bg.scanAlpha == null ? .5 : bg.scanAlpha) * .12;
        ctx.fillStyle = '#000';
        for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1.6);
        ctx.restore();
      }
      if (bg.noise) {
        ctx.save(); ctx.globalAlpha = .5;
        const n = noise();
        for (let x = 0; x < W; x += 120) for (let y = 0; y < H; y += 120) ctx.drawImage(n, x, y);
        ctx.restore();
      }
      if (bg.vignette !== false) {
        const rg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75);
        rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,.5)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      }
    }
    ctx.restore();
  }

  // ---------- 类型注册表 ----------
  const L = (n) => ({ n });
  window.MTYPES = {
    title: {
      name: '系统标题', icon: 'T', editText: 'main',
      def: { w: 840, h: 130, props: { main: '神级选择系统', sub: 'GODLIKE CHOICE SYSTEM', slashes: true, deco: 'bracket', shape: 'none' } },
      fields: [
        { k: 'props.main', t: 'text', l: '主标题' },
        { k: 'props.sub', t: 'text', l: '英文副标题' },
        { k: 'props.size', t: 'num', l: '字号(0=自动)' },
        { k: 'props.slashes', t: 'check', l: '// 装饰' },
        { k: 'props.deco', t: 'select', l: '角框', o: ['bracket', 'none'] },
        { k: 'props.color', t: 'color', l: '文字颜色' },
      ],
    },
    text: {
      name: '提示文本', icon: '¶', editText: 'lines',
      def: { w: 780, h: 170, props: { lines: ['【叮！检测到宿主濒死】', '是否接受系统改造？改造后力量+10，但将失去痛觉。'], align: 'left', big: true } },
      fields: [
        { k: 'props.lines', t: 'lines', l: '文本内容(每行一条，【开头自动高亮)' },
        { k: 'props.align', t: 'select', l: '对齐', o: ['left', 'center', 'right'] },
        { k: 'props.size', t: 'num', l: '字号(0=自动)' },
        { k: 'props.big', t: 'check', l: '首行加大' },
        { k: 'props.color', t: 'color', l: '文字颜色' },
        { k: 'props.emphColor', t: 'color', l: '高亮颜色' },
      ],
    },
    quest: {
      name: '任务卡', icon: '☑', editText: 'title',
      def: {
        w: 880, h: 380, props: {
          tag: '主线任务', title: '猎杀变异丧尸', status: '进行中',
          items: ['击杀变异体 0/10', '30分钟内完成', '不得离开红色区域'],
          showProgress: true, progress: 60, progressLabel: '6/10',
        }
      },
      fields: [
        { k: 'props.tag', t: 'text', l: '任务类型' },
        { k: 'props.title', t: 'text', l: '任务标题' },
        { k: 'props.items', t: 'lines', l: '目标列表(每行一条)' },
        { k: 'props.status', t: 'select', l: '状态', o: ['进行中', '已完成', '未完成', '高危', '失败', '紧急', '已激活', '已锁定'] },
        { k: 'props.showProgress', t: 'check', l: '显示进度条' },
        { k: 'props.progress', t: 'slider', l: '进度%', min: 0, max: 100 },
        { k: 'props.progressLabel', t: 'text', l: '进度文本' },
      ],
    },
    reward: {
      name: '奖励/商城列表', icon: '◆', editText: 'title',
      def: {
        w: 780, h: 360, props: {
          title: '任务奖励', mode: 'reward',
          items: [
            { name: '经验值', amount: '+5,000', rarity: 'rare' },
            { name: '进化点', amount: '+120', rarity: 'epic' },
            { name: 'SSR级武器箱', amount: '×1', rarity: 'ssr' },
          ]
        }
      },
      fields: [
        { k: 'props.title', t: 'text', l: '标题' },
        { k: 'props.mode', t: 'select', l: '模式', o: ['reward', 'shop'] },
        { k: 'props.button', t: 'text', l: '按钮文字(商城模式)' },
        { k: 'props.items', t: 'items', l: '条目' },
      ],
    },
    stats: {
      name: '属性面板', icon: '≡',
      def: {
        w: 780, h: 400, props: {
          title: '宿主属性',
          rows: [
            { k: '力量', v: 35, max: 100 }, { k: '敏捷', v: 52, max: 100 },
            { k: '体质', v: 28, max: 100 }, { k: '精神', v: 88, max: 100 },
            { k: '异能', v: 12, max: 100 },
          ]
        }
      },
      fields: [
        { k: 'props.title', t: 'text', l: '标题' },
        { k: 'props.rows', t: 'stats', l: '属性行' },
      ],
    },
    progress: {
      name: '进度条', icon: '▮',
      def: { w: 640, h: 110, props: { label: '能量', value: 78, suffix: '%' } },
      fields: [
        { k: 'props.label', t: 'text', l: '标签' },
        { k: 'props.value', t: 'slider', l: '数值', min: 0, max: 100 },
        { k: 'props.suffix', t: 'text', l: '后缀' },
      ],
    },
    terminal: {
      name: '终端日志', icon: '>_', editText: 'lines',
      def: {
        w: 720, h: 240, props: {
          lines: ['系统核心加载… OK', '扫描周边威胁… 3 个目标', '激活隐匿协议… 就绪'], cursor: true
        }
      },
      fields: [
        { k: 'props.lines', t: 'lines', l: '日志(每行一条)' },
        { k: 'props.prefix', t: 'text', l: '行前缀' },
        { k: 'props.cursor', t: 'check', l: '显示光标' },
        { k: 'props.size', t: 'num', l: '字号(0=自动)' },
      ],
    },
    timer: {
      name: '倒计时', icon: '⏱', editText: 'value',
      def: { w: 560, h: 190, props: { label: 'SYSTEM COUNTDOWN', value: '00:10:23', suffix: '' } },
      fields: [
        { k: 'props.label', t: 'text', l: '上方小字' },
        { k: 'props.value', t: 'text', l: '时间' },
        { k: 'props.suffix', t: 'text', l: '下方小字' },
        { k: 'props.size', t: 'num', l: '字号(0=自动)' },
      ],
    },
    datagrid: {
      name: '数据网格', icon: '▦',
      def: {
        w: 720, h: 220, props: {
          cols: 3,
          items: [{ k: '能量', v: '78%' }, { k: '安全值', v: '96%' }, { k: '连接', v: '稳定' }]
        }
      },
      fields: [
        { k: 'props.cols', t: 'num', l: '列数' },
        { k: 'props.items', t: 'kv', l: '数据项' },
      ],
    },
    badge: {
      name: '徽章/标签', icon: '◈', editText: 'text',
      def: { w: 260, h: 72, props: { text: '高危预警', shape: 'pill', icon: 'warn' } },
      fields: [
        { k: 'props.text', t: 'text', l: '文字' },
        { k: 'props.shape', t: 'select', l: '形状', o: ['pill', 'hex', 'tag'] },
        { k: 'props.icon', t: 'select', l: '图标', o: ['none', 'warn', 'check', 'diamond', 'bolt', 'shield', 'star', 'target', 'skull'] },
        { k: 'props.size', t: 'num', l: '字号(0=自动)' },
        { k: 'props.color', t: 'color', l: '文字颜色' },
        { k: 'props.fill', t: 'color', l: '底色' },
      ],
    },
    profile: {
      name: '人物信息', icon: '☺', editText: 'name',
      def: { w: 620, h: 160, props: { name: '林绝', title: '称号：末日行者 · 异能：雷电支配', level: 'LV.23' } },
      fields: [
        { k: 'props.name', t: 'text', l: '姓名' },
        { k: 'props.title', t: 'text', l: '称号/描述' },
        { k: 'props.level', t: 'text', l: '等级' },
      ],
    },
    stars: {
      name: '星级评价', icon: '★',
      def: { w: 460, h: 90, props: { label: '评价', stars: 5, of: 5, showRatio: false } },
      fields: [
        { k: 'props.label', t: 'text', l: '标签' },
        { k: 'props.stars', t: 'slider', l: '点亮星数', min: 0, max: 10 },
        { k: 'props.of', t: 'num', l: '总星数' },
        { k: 'props.showRatio', t: 'check', l: '显示比例' },
      ],
    },
    divider: {
      name: '装饰分割线', icon: '—',
      def: { w: 700, h: 40, props: {} },
      fields: [],
    },
    bignum: {
      name: '大数字/伤害', icon: '#', editText: 'value',
      def: { w: 620, h: 200, props: { prefix: 'DAMAGE', value: '87,462', sub: 'CRITICAL HIT!' } },
      fields: [
        { k: 'props.prefix', t: 'text', l: '上方小字' },
        { k: 'props.value', t: 'text', l: '数字' },
        { k: 'props.sub', t: 'text', l: '下方小字' },
        { k: 'props.size', t: 'num', l: '字号(0=自动)' },
        { k: 'props.color', t: 'color', l: '颜色' },
        { k: 'props.glowColor', t: 'color', l: '辉光颜色' },
      ],
    },
    choices: {
      name: '选择按钮组', icon: '⇅', editText: null,
      def: {
        w: 780, h: 220, props: {
          selected: 0,
          items: [{ k: 'A', v: '立刻逃跑（生存经验+500）' }, { k: 'B', v: '正面硬刚（力量+5，风险极高）' }]
        }
      },
      fields: [
        { k: 'props.selected', t: 'slider', l: '高亮选项(-1无)', min: -1, max: 5 },
        { k: 'props.dir', t: 'select', l: '排列方向', o: ['v', 'h'] },
        { k: 'props.items', t: 'items', l: '选项' },
      ],
    },
    dialog: {
      name: '系统弹窗/信息框', icon: '🗨', editText: 'title',
      def: {
        w: 760, h: 460, props: {
          title: '任务提示', icon: 'doc', showClose: true, bigIcon: false, big: true,
          text: ['【叮！】检测到可接取任务', '是否接取「清理感染区」？'],
          dir: 'h', selected: 0, tip: '',
          buttons: [{ k: '是', v: '接取任务' }, { k: '否', v: '稍后再说' }],
        }
      },
      fields: [
        { k: 'props.title', t: 'text', l: '标题' },
        { k: 'props', t: 'icon', l: '标题/大图标' },
        { k: 'props.text', t: 'lines', l: '正文(每行一条)' },
        { k: 'props.big', t: 'check', l: '首行加大' },
        { k: 'props.bigIcon', t: 'check', l: '正文上方显示大图标' },
        { k: 'props.showClose', t: 'check', l: '显示关闭按钮' },
        { k: 'props.dir', t: 'select', l: '按钮排列', o: ['h', 'v'] },
        { k: 'props.selected', t: 'slider', l: '高亮按钮(-1无)', min: -1, max: 5 },
        { k: 'props.tip', t: 'text', l: '底部小字提示' },
        { k: 'props.buttons', t: 'items', l: '按钮(主文字 / 副文字)' },
      ],
    },
    shop: {
      name: '商城网格', icon: '🛒',
      def: {
        w: 880, h: 700, props: {
          title: '系统商城', showBalance: true, balance: '12,800', curIcon: 'coin', cols: 3, gap: 14,
          items: [
            { name: '医疗包', desc: '恢复30%生命', price: '500', icon: 'coin', rarity: 'rare', tag: '', soldOut: false },
            { name: '净水器', desc: '提纯饮用水', price: '200', icon: 'db', rarity: 'common', tag: '', soldOut: false },
            { name: '弹药补给', desc: '弹药×50', price: '300', icon: 'bolt', rarity: 'rare', tag: '限购', soldOut: false },
            { name: '强化芯片', desc: '属性+5', price: '1,200', icon: 'gear', rarity: 'epic', tag: '', soldOut: false },
            { name: 'SSR武器箱', desc: '随机SSR武器', price: '8,800', icon: 'bag', rarity: 'ssr', tag: '限时', soldOut: false },
            { name: '通用补给', desc: '综合物资', price: '900', icon: 'diamond', rarity: 'common', tag: '', soldOut: true },
          ]
        }
      },
      fields: [
        { k: 'props.title', t: 'text', l: '标题' },
        { k: 'props.cols', t: 'num', l: '列数' },
        { k: 'props.gap', t: 'num', l: '卡片间距' },
        { k: 'props.showBalance', t: 'check', l: '显示余额' },
        { k: 'props.balance', t: 'text', l: '余额数字' },
        { k: 'props', t: 'icon', l: '余额货币图标' },
        { k: 'props.items', t: 'shopItems', l: '商品' },
      ],
    },
    wallet: {
      name: '货币/余额栏', icon: '💰',
      def: {
        w: 760, h: 120, props: {
          dir: 'row', showDelta: true,
          items: [
            { name: '金币', amount: '12,800', delta: '+500', icon: 'coin' },
            { name: '钻石', amount: '320', delta: '-50', icon: 'diamond' },
            { name: '系统积分', amount: '3,680', delta: '', icon: 'star' },
          ]
        }
      },
      fields: [
        { k: 'props.dir', t: 'select', l: '排列', o: ['row', 'col'] },
        { k: 'props.showDelta', t: 'check', l: '显示增减' },
        { k: 'props.items', t: 'wallet', l: '货币项' },
      ],
    },
    gacha: {
      name: '抽奖大转盘', icon: '◎',
      def: {
        w: 760, h: 760, props: {
          title: '幸运转盘', button: '抽奖', cost: '100', info: '剩余次数 5/10', pointerAngle: -90, rotate: 0, highlight: -1,
          items: [
            { name: '金币×500', rarity: 'common' }, { name: '净水器', rarity: 'common' },
            { name: '医疗包', rarity: 'rare' }, { name: '强化芯片', rarity: 'epic' },
            { name: '谢谢参与', rarity: 'common' }, { name: 'SSR武器箱', rarity: 'ssr' },
            { name: '系统积分×200', rarity: 'rare' }, { name: '再来一次', rarity: 'common' },
          ]
        }
      },
      fields: [
        { k: 'props.title', t: 'text', l: '标题' },
        { k: 'props.button', t: 'text', l: '中心按钮文字' },
        { k: 'props.info', t: 'text', l: '底部信息' },
        { k: 'props.cost', t: 'text', l: '消耗数字' },
        { k: 'props.pointerAngle', t: 'slider', l: '指针角度', min: -180, max: 180 },
        { k: 'props.rotate', t: 'slider', l: '转盘旋转°', min: -180, max: 180 },
        { k: 'props.highlight', t: 'slider', l: '高亮中奖格(-1无)', min: -1, max: 11 },
        { k: 'props.items', t: 'gacha', l: '奖品(名称 / 稀有度)' },
      ],
    },
    gachaGrid: {
      name: '十连抽结果', icon: '▩',
      def: {
        w: 900, h: 480, props: {
          title: '十连抽结果', cols: 5,
          items: [
            { name: '金币×500', icon: 'coin', rarity: 'common', isNew: false },
            { name: '医疗包', icon: 'db', rarity: 'rare', isNew: true },
            { name: '强化芯片', icon: 'gear', rarity: 'epic', isNew: true },
            { name: 'SSR武器箱', icon: 'bag', rarity: 'ssr', isNew: true },
            { name: '谢谢参与', icon: 'diamond', rarity: 'common', isNew: false },
            { name: '系统积分', icon: 'star', rarity: 'rare', isNew: false },
            { name: '能量核心', icon: 'bolt', rarity: 'epic', isNew: false },
            { name: '护盾模块', icon: 'shield', rarity: 'rare', isNew: true },
            { name: '图纸碎片', icon: 'doc', rarity: 'common', isNew: false },
            { name: '传说装备', icon: 'star', rarity: 'legend', isNew: true },
          ]
        }
      },
      fields: [
        { k: 'props.title', t: 'text', l: '标题' },
        { k: 'props.cols', t: 'num', l: '每行列数' },
        { k: 'props.items', t: 'gachaCard', l: '抽奖结果卡片' },
      ],
    },
    panel: {
      name: '空白面板', icon: '□', editText: 'title',
      def: { w: 640, h: 320, props: { title: '', shape: 'skin' } },
      fields: [
        { k: 'props.title', t: 'text', l: '左上标签' },
      ],
    },
  };

  window.PANEL_RENDER = { renderDoc, DRAW, frame, modPath, skinPath, skinPanel, skBase, subSkin, iconSlot, RARITY: window.RARITY };
  // 背景底 ↔ 透明 的确定性规则（纯函数，UI 与单测共用）
  // 语义：选「无」→ 强制透明并标记为自动；切回有底 → 仅当「自动」过才解除，用户手动勾的透明保留
  window.BG_RULE = {
    apply(base, prev) {
      const p = prev || {};
      if (base === 'none') return { transparent: true, autoTrans: true };
      if (p.autoTrans) return { transparent: false, autoTrans: false };
      return { transparent: !!p.transparent, autoTrans: false };
    },
  };
})();
