/* ============ 主题 / 字体 / 尺寸 预设 ============ */
(function () {
  function mk(id, name, h, o = {}) {
    const H = (s, l, a) => a == null ? `hsl(${h} ${s}% ${l}%)` : `hsla(${h} ${s}% ${l}% / ${a})`;
    return {
      id, name, hue: h,
      main: o.main || H(95, 62),
      accent: o.accent || H(100, 76),
      text: o.text || H(40, 94),
      sub: o.sub || H(45, 66),
      bgTop: o.bgTop || H(65, 8),
      bgBot: o.bgBot || H(75, 4),
      panelTop: o.panelTop || H(75, 34, .40),
      panelBot: o.panelBot || H(80, 13, .74),
      stroke: o.stroke || H(95, 62, .9),
      strokeSoft: o.strokeSoft || H(90, 60, .30),
      glow: o.glow || H(95, 55),
      chip: o.chip || H(90, 55, .16),
      warn: o.warn || 'hsl(38 95% 60%)',
      good: o.good || 'hsl(145 70% 55%)',
      bad: o.bad || 'hsl(356 90% 62%)',
    };
  }
  window.THEMES = [
    mk('cyber', '赛博青', 190),
    mk('ice', '冰蓝数据', 208),
    mk('matrix', '矩阵绿', 140),
    mk('gold', '神级黄金', 45, { bad: 'hsl(356 90% 62%)' }),
    mk('alert', '血红警戒', 352, { warn: 'hsl(30 95% 60%)' }),
    mk('void', '深渊紫电', 268),
    mk('mecha', '机甲粉紫', 322),
    mk('amber', '暗夜琥珀', 28),
    mk('chrome', '白金科幻', 210, {
      main: 'hsl(210 30% 86%)', accent: 'hsl(210 20% 96%)', text: 'hsl(210 25% 95%)',
      sub: 'hsl(210 15% 62%)', bgTop: 'hsl(220 25% 10%)', bgBot: 'hsl(220 30% 5%)',
      panelTop: 'hsla(210 30% 70% / .22)', panelBot: 'hsla(210 35% 25% / .78)',
      stroke: 'hsla(210 35% 85% / .85)', strokeSoft: 'hsla(210 30% 80% / .28)',
      glow: 'hsl(205 60% 75%)', chip: 'hsla(210 40% 70% / .14)',
    }),
    mk('jade', '青玉灵纹', 165),
  ];

  window.FONTS = [
    { n: '微软雅黑', v: '"Microsoft YaHei"' },
    { n: '黑体', v: 'SimHei' },
    { n: '等线', v: 'DengXian' },
    { n: '宋体', v: 'SimSun' },
    { n: '楷体', v: 'KaiTi' },
    { n: '幼圆', v: 'YouYuan' },
    { n: '仿宋', v: 'FangSong' },
    { n: '等宽 Consolas', v: 'Consolas' },
    { n: '方正粗黑(本机)', v: '"Microsoft YaHei"' },
  ];
  window.MONO = 'Consolas,"Courier New",monospace';

  window.SIZES = [
    { n: '抖音竖屏 1080×1920', w: 1080, h: 1920 },
    { n: '快竖屏 720×1280', w: 720, h: 1280 },
    { n: '3:4 竖图 1080×1440', w: 1080, h: 1440 },
    { n: '方图 1080×1080', w: 1080, h: 1080 },
    { n: '4:3 横图 1440×1080', w: 1440, h: 1080 },
    { n: '横屏 1920×1080', w: 1920, h: 1080 },
    { n: '超宽 2560×1080', w: 2560, h: 1080 },
  ];

  window.RARITY = {
    common: { c: '#9aa3ad', n: '普通' },
    rare: { c: '#3d8bff', n: '稀有' },
    epic: { c: '#b45cff', n: '史诗' },
    legend: { c: '#ffb62e', n: '传说' },
    ssr: { c: '#ff4d5e', n: 'SSR' },
  };
  window.STATUS_COLOR = {
    '进行中': 'accent', '已完成': 'good', '未完成': 'sub', '高危': 'bad',
    '失败': 'bad', '紧急': 'warn', '已激活': 'good', '已锁定': 'sub',
  };
})();
