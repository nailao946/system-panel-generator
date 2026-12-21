/* 冒烟测试：stub canvas，跑全部主题×模板×模块渲染，抓运行时错误 */
const fs = require('fs'), vm = require('vm'), path = require('path');
const DIR = __dirname;

function ctxStub() {
  return new Proxy({}, {
    get(t, p) {
      if (p === 'measureText') return () => ({ width: 50 });
      if (p === 'createLinearGradient' || p === 'createRadialGradient') return () => ({ addColorStop() { } });
      if (p === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
      if (p === 'putImageData') return () => { };
      if (p === 'canvas') return { width: 100, height: 100 };
      if (typeof p === 'string') return (...a) => { };
      return undefined;
    },
    set() { return true; },
  });
}
const fakeCanvas = () => ({ width: 0, height: 0, getContext: () => ctxStub(), style: {} });

const drawFails = [];
const sandbox = {
  window: {},
  console: { log: () => { }, error: (...a) => drawFails.push(a.join(' ')) },
  document: { createElement: t => fakeCanvas() },
  navigator: { clipboard: {} },
  localStorage: { getItem: () => null, setItem() { } },
  requestAnimationFrame: fn => { },
  setTimeout, clearTimeout, confirm: () => false,
  URL: { createObjectURL: () => '', revokeObjectURL() { } },
  Blob: class { }, FileReader: class { },
  devicePixelRatio: 1,
  alert() { },
};
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of ['themes.js', 'modules.js', 'templates.js']) {
  vm.runInContext(fs.readFileSync(path.join(DIR, 'js', f), 'utf8'), sandbox, { filename: f });
}

const { renderDoc } = sandbox.window.PANEL_RENDER;
const THEMES = sandbox.window.THEMES, TEMPLATES = sandbox.window.TEMPLATES, MTYPES = sandbox.window.MTYPES;

let n = 0, errs = 0;
function mkMod(o, id) {
  const def = MTYPES[o.type];
  return {
    id, type: o.type, visible: true, locked: false, opacity: 1, rot: 0,
    x: o.x, y: o.y, w: o.w, h: o.h,
    props: Object.assign(JSON.parse(JSON.stringify(def.def.props)), JSON.parse(JSON.stringify(o.props || {}))),
  };
}
const SKIN_IDS = Object.keys(sandbox.window.SKINS);
for (const th of THEMES) {
  for (const tpl of TEMPLATES) {
    for (const skin of SKIN_IDS) {
      for (const S of [1, 3]) {
        const doc = {
          w: 1080, h: 1920, theme: th.id, skin, fontFamily: '"Microsoft YaHei"',
          bg: { gridType: 'hex', gridAlpha: .1, scanlines: true, scanAlpha: .5, noise: true, vignette: true, glowBlobs: true, frame: 'skin' },
          modules: tpl.mods.map((o, i) => mkMod(o, 'x' + i)),
        };
        try { renderDoc(ctxStub(), doc, S, { transparent: false }); n++; } catch (e) { errs++; console.error(`ERR theme=${th.id} tpl=${tpl.name} skin=${skin} S=${S}:`, e.message); }
        try { renderDoc(ctxStub(), doc, S, { transparent: true }); n++; } catch (e) { errs++; console.error(`ERR-TRANS theme=${th.id} tpl=${tpl.name} skin=${skin} S=${S}:`, e.message); }
      }
    }
  }
}
// 单独把每种模块类型以默认 props 渲染一遍（含极端尺寸 + 全部皮肤 + 图标图片回落）
let i = 0;
for (const [type, def] of Object.entries(MTYPES)) {
  for (const skin of SKIN_IDS) {
    for (const [w, h] of [[def.def.w, def.def.h], [60, 40], [2000, 800]]) {
      const doc = {
        w: 1080, h: 1920, theme: 'cyber', skin, fontFamily: 'SimHei',
        bg: { gridType: 'grid', gridAlpha: .2, scanlines: false, noise: false, vignette: false, glowBlobs: false, frame: 'corner' },
        modules: [{ id: 't', type, visible: true, opacity: 1, rot: i % 3 ? 0 : 15, x: 100, y: 200, w, h, props: JSON.parse(JSON.stringify(def.def.props)) }],
      };
      try { renderDoc(ctxStub(), doc, 2, {}); n++; } catch (e) { errs++; console.error(`ERR type=${type} skin=${skin} ${w}x${h}:`, e.message); }
    }
  }
  i++;
}
// 极端 props 兜底：空条目 / 空文本 / 缺字段
const EDGE = [
  { type: 'shop', props: { items: [], title: '', showBalance: false, cols: 0 } },
  { type: 'shop', props: { items: [{ name: 'A' }], cols: 9 } },
  { type: 'wallet', props: { items: [] } },
  { type: 'wallet', props: { items: [{ name: '金' }], dir: 'col' } },
  { type: 'gacha', props: { items: [] } },
  { type: 'gacha', props: { items: [{ name: '奖' }], highlight: 0, pointerAngle: 90, rotate: 45 } },
  { type: 'gachaGrid', props: { items: [] } },
  { type: 'gachaGrid', props: { items: [{ name: 'X', rarity: 'unknown' }], cols: 1 } },
  { type: 'dialog', props: { text: [], buttons: [] } },
  { type: 'dialog', props: { text: ['很长很长很长的一段正文用来测试自动换行与字号收缩是否正常工作啊啊啊啊'], dir: 'v', buttons: [{ k: '是' }, { k: '否' }, { k: '取消' }] } },
  { type: 'choices', props: { dir: 'h', items: [{ k: '是' }, { k: '否' }], selected: 1 } },
  { type: 'quest', props: { tag: '主线任务', title: '超长任务标题需要自动收缩字号来适应卡片宽度否则会溢出边框', status: '进行中', items: ['第一个目标条目写得非常长长长长长长必须自动换行才能完整显示啊', '第二目标', '第三目标', '第四目标', '第五目标', '第六目标', '第七目标', '第八目标', '第九目标'], showProgress: true, progress: 66, progressLabel: '9/12' } },
  { type: 'quest', props: { items: [], showProgress: true } },
  { type: 'quest', props: { items: ['唯一目标'], showProgress: false } },
];
// 背景底：透明 / 纯色 全链路
for (const base of ['none', 'flat']) {
  const doc = {
    w: 1080, h: 1920, theme: 'cyber', fontFamily: '"Microsoft YaHei"',
    bg: { base, baseColor: '#101820', gridType: 'hex', gridAlpha: .2, scanlines: true, noise: true, vignette: true, glowBlobs: true, frame: 'skin' },
    modules: TEMPLATES[0].mods.map((o, i2) => mkMod(o, 'b' + i2)),
  };
  try { renderDoc(ctxStub(), doc, 2, { transparent: base === 'none' }); n++; } catch (er) { errs++; console.error(`ERR-BG base=${base}:`, er.message); }
}
for (const e of EDGE) {
  const def = MTYPES[e.type];
  const doc = {
    w: 1080, h: 1920, theme: 'gold', skin: 'hex', fontFamily: '"Microsoft YaHei"',
    bg: {}, modules: [{ id: 'e', type: e.type, visible: true, opacity: 1, x: 60, y: 60, w: def.def.w, h: def.def.h, props: Object.assign({}, JSON.parse(JSON.stringify(def.def.props)), e.props) }],
  };
  try { renderDoc(ctxStub(), doc, 2, {}); n++; } catch (er) { errs++; console.error(`ERR-EDGE ${e.type}:`, er.message); }
}
console.log(`\n渲染测试完成: ${n} 次渲染`);
// BG_RULE 真值表：背景底 ↔ 透明的确定性规则
const R = sandbox.window.BG_RULE.apply;
const CASES = [
  ['none', { transparent: false, autoTrans: false }, { transparent: true, autoTrans: true }, '选无 → 强制透明'],
  ['none', { transparent: true, autoTrans: false }, { transparent: true, autoTrans: true }, '选无 → 强制透明(已透明)'],
  ['grad', { transparent: true, autoTrans: true }, { transparent: false, autoTrans: false }, '切回渐变 → 自动解除透明(原 bug)'],
  ['flat', { transparent: false, autoTrans: true }, { transparent: false, autoTrans: false }, '切回纯色 → 自动解除'],
  ['grad', { transparent: true, autoTrans: false }, { transparent: true, autoTrans: false }, '手动透明 → 切底不丢'],
  ['grad', { transparent: false, autoTrans: false }, { transparent: false, autoTrans: false }, '普通切换 → 保持不透明'],
];
let ruleFails = 0;
for (const [base, prev, want, desc] of CASES) {
  const got = R(base, prev);
  const ok = got.transparent === want.transparent && got.autoTrans === want.autoTrans;
  if (!ok) { ruleFails++; console.log(`  ✗ BG_RULE ${desc}: base=${base} prev=${JSON.stringify(prev)} → ${JSON.stringify(got)}，期望 ${JSON.stringify(want)}`); }
}
console.log(ruleFails ? `BG_RULE 规则断言失败 ${ruleFails} 条` : `BG_RULE 规则断言 ${CASES.length}/${CASES.length} 通过`);
if (drawFails.length) {
  console.log(`内部绘制异常 ${drawFails.length} 处（去重）：`);
  [...new Set(drawFails)].slice(0, 12).forEach(f => console.log('  · ' + f));
}
console.log(errs ? `外层异常 ${errs} 处` : '外层异常 0 处');
process.exit(errs || drawFails.length || ruleFails ? 1 : 0);
