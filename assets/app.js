/* ============ 家居工具DIY随身学 · 应用逻辑 ============ */
(function () {
  'use strict';

  /* ---------------- 基础工具 ---------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const escapeHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const KEY = 'diy_state_v1';
  const DEFAULT_STATE = { theme: 'dark', done: {}, marks: {}, wrong: {}, stat: { qt: 0, qr: 0 }, days: {}, last: '', xp: 0, started: '', guideOff: 0 };

  function loadState() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && typeof s === 'object') return Object.assign({}, JSON.parse(JSON.stringify(DEFAULT_STATE)), s);
      }
    } catch (e) { /* ignore */ }
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
  let S = loadState();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function dayRec() {
    const t = todayStr();
    if (!S.days[t]) S.days[t] = { l: 0, q: 0 };
    return S.days[t];
  }
  function activeOn(k) {
    const r = S.days[k];
    return !!(r && ((r.l || 0) > 0 || (r.q || 0) > 0));
  }
  function streak() {
    let n = 0; const d = new Date();
    if (!activeOn(todayStr(d))) d.setDate(d.getDate() - 1);
    while (activeOn(todayStr(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function addXp(n) { S.xp = (S.xp || 0) + n; }

  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
  }

  /* ---------------- 图标 ---------------- */
  const IC = {
    logo: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 15.5 15.5 4l3.5 3.5L7.5 19z" fill="#231506"/><path d="M13 3h7v4h-7z" fill="#231506" transform="rotate(45 16 5)"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h12a1 1 0 0 1 1 1v15H6a2 2 0 0 0-2 2V5z"/><path d="M6 17h13"/></svg>',
    tools: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 7h8M8 12h2M12 12h2M16 12h.01M8 16h2M12 16h2M16 16h.01"/></svg>',
    quiz: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.6 2.6L16.2 9"/></svg>',
    me: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.5 20c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6"/></svg>'
  };

  /* ---------------- 内容索引 ---------------- */
  const TRACK_ORDER = ['tools', 'power', 'furniture', 'diy'];
  const TRACKS = TRACK_ORDER.map(id => (window.DZ_CONTENT || {})[id]).filter(Boolean);
  const LESSON = {};
  TRACKS.forEach(t => {
    t.lessons = [];
    t.parts.forEach(p => { p.lessons.forEach(l => { l.partTitle = p.title; t.lessons.push(l); }); });
    t.total = t.lessons.length;
    t.lessons.forEach((l, i) => {
      LESSON[l.id] = { lesson: l, track: t, idx: i };
      l._txt = (l.title + ' ' + l.brief + ' ' + l.body).replace(/<[^>]+>/g, ' ').toLowerCase();
    });
  });

  function trackDone(t) { return t.lessons.filter(l => S.done[l.id]).length; }
  function totalDone() { return TRACKS.reduce((a, t) => a + trackDone(t), 0); }
  function totalLessons() { return TRACKS.reduce((a, t) => a + t.total, 0); }
  function nextLesson() {
    for (const t of TRACKS) for (const l of t.lessons) if (!S.done[l.id]) return l;
    return null;
  }

  /* ---------------- 单位格式化 ---------------- */
  function eng(x, unit, digits) {
    if (x === null || x === undefined || !isFinite(x)) return '—';
    const s = x < 0 ? '-' : ''; const ax = Math.abs(x);
    if (ax === 0) return '0 ' + unit;
    const P = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'μ'], [1e-9, 'n'], [1e-12, 'p']];
    let f = P[P.length - 1];
    for (let i = 0; i < P.length; i++) { if (ax >= P[i][0] * 0.9999) { f = P[i]; break; } }
    const val = ax / f[0];
    let str;
    if (val >= 100) str = val.toFixed(1).replace(/\.0$/, '');
    else if (val >= 10) str = val.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    else str = val.toPrecision(digits || 3).replace(/0+$/, '').replace(/\.$/, '');
    return s + str + ' ' + f[1] + unit;
  }
  function num(x, d) {
    if (x === null || x === undefined || !isFinite(x)) return '—';
    const ax = Math.abs(x);
    if (ax !== 0 && (ax >= 1e6 || ax < 1e-4)) return x.toExponential(3);
    const p = Math.max(0, (d || 3) - Math.floor(Math.log10(ax || 1)) - 1);
    return String(+(x.toFixed(Math.min(p, 6))));
  }
  const E24 = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
  function e24(r) {
    if (!(r > 0)) return null;
    const e = Math.floor(Math.log10(r)); const base = Math.pow(10, e);
    let best = null;
    const cands = [];
    E24.forEach(m => { cands.push(m * base); cands.push(m * base * 10); });
    cands.push(E24[0] * base / 10 * 10); // 1.0*base 已含
    for (const c of cands) {
      if (c >= r * (1 - 1e-9)) { if (best === null || c < best) best = c; }
    }
    return best;
  }

  /* ---------------- 计算器 ---------------- */
  const CALC_STATE = {};
  function f1(x) { return (+x).toFixed(1).replace(/\.0$/, ''); }
  function f2(x) { return (+x).toFixed(2).replace(/0+$/, '').replace(/\.$/, ''); }

  const CALCS = [
    {
      id: 'screwlen', em: '📏', name: '螺丝长度怎么选', desc: '输入被压板厚与固定基层，推荐螺丝总长与有效拧入深度',
      fields: [
        { k: 't1', l: '被压住的板/件厚度 t1', u: 'mm', def: 18 },
        { k: 'mode', l: '固定方式', type: 'select', def: 'wood', opts: [
          { v: 'wood', label: '拧入实木 / 多层板（木螺丝/自攻）' },
          { v: 'mdf', label: '拧入颗粒板 / 密度板' },
          { v: 'thin', label: '两块金属/薄板对拧（需配螺母）' },
          { v: 'anchor', label: '配塑料膨胀管入墙（按螺栓长度）' }
        ] },
        { k: 't2', l: '基层可拧入厚度（膨胀管给深度）', u: 'mm', def: 40 }
      ],
      calc: function (v) {
        if (!(v.t1 > 0) || !(v.t2 > 0)) return { err: '两个厚度都需大于 0' };
        if (v.mode === 'thin') {
          var L = v.t1 + v.t2 + 3;
          return { rows: [
            { k: '螺杆穿过总厚度', v: f1(v.t1 + v.t2) + ' mm' },
            { k: '螺栓杆部建议长度（不含头）', v: '≈ ' + f1(L + 4) + ' ~ ' + f1(L + 8) + ' mm' },
            { k: '露出螺母的最少丝扣', v: '拧出螺母后再露 2~3 牙（约 ' + f1(Math.max(2, v.t2 * 0.05)) + ' mm 以上）' }
          ], note: '对拧铁螺栓要量“杆部长度”（沉头螺丝从头顶算总长，盘头螺丝从头下算杆长）。孔径要比螺杆大 0.5~1 mm。' };
        }
        var penMin = v.mode === 'mdf' ? Math.max(15, v.t1 * 0.8) : Math.max(20, v.t1 * 1.1);
        var penMax = v.mode === 'mdf' ? Math.min(v.t2 * 0.85, v.t1 * 1.3) : Math.min(v.t2 * 0.85, v.t1 * 1.8);
        if (v.mode === 'anchor') {
          var tip = v.t1 + v.t2;
          return { rows: [
            { k: '穿透被压件后的深度', v: f1(v.t2) + ' mm（入墙深度）' },
            { k: '锚栓建议总长', v: '≥ ' + f1(tip + 8) + ' mm（含垫圈/挂架余量）' },
            { k: '注意', v: '石膏板等空心墙不要用普通自攻螺丝挂重物' }
          ], note: '膨胀管标称长度 L_管，打孔深度取 L_管 + 10 mm；螺丝旋入后应顶到管底并把管撑开，不要拧到顶坏墙面。' };
        }
        var totalMin = v.t1 + penMin, totalMax = v.t1 + penMax;
        var stock = [20, 25, 30, 35, 40, 45, 50, 60, 70, 80].filter(function (x) { return x >= totalMin - 1 && x <= totalMax + 12; });
        return { rows: [
          { k: '有效拧入深度建议', v: f1(penMin) + ' ~ ' + f1(penMax) + ' mm' },
          { k: '螺丝总长范围（沉头含头）', v: f1(totalMin) + ' ~ ' + f1(totalMax) + ' mm' },
          { k: '五金店好买的规格', v: stock.length ? stock.map(function (x) { return x + ' mm'; }).join(' / ') : '按上面总长就近取整' }
        ], note: '拧入软木/硬木至少进入基层厚度的 1~1.5 倍才够稳，但距离背板/桌面只剩 5 mm 时要防钻穿；颗粒板握钉力差，尽量进入 ≥ 15 mm 并控制扭矩。' };
      }
    },
    {
      id: 'pilot', em: '🕳️', name: '先导孔与沉头孔', desc: '按螺丝直径与材料选钻头，防劈裂又不滑丝',
      fields: [
        { k: 'd', l: '螺丝公称直径（如 4mm 螺丝填 4）', u: 'mm', def: 4 },
        { k: 'mode', l: '材料', type: 'select', def: 'wood', opts: [
          { v: 'wood', label: '软木 / 普通松木 / 多层板' },
          { v: 'hard', label: '硬木（橡木、胡桃木、竹材）' },
          { v: 'metal', label: '薄铁板 / 铝材（配自攻或机丝）' },
          { v: 'plastic', label: '塑料板' }
        ] }
      ],
      calc: function (v) {
        if (!(v.d > 0.5)) return { err: '螺丝直径需大于 0.5 mm' };
        var k = v.mode === 'hard' ? 0.8 : v.mode === 'metal' ? 0.85 : v.mode === 'plastic' ? 0.8 : 0.68;
        var pd = v.d * k;
        var clear = v.d + 0.6;
        return { rows: [
          { k: '推荐先导孔钻头', v: f2(Math.round(pd * 2) / 2) + ' mm（计算值 ' + f2(pd) + '）' },
          { k: '被压板过孔钻头（不咬丝）', v: f2(clear) + ' mm' },
          { k: '沉头孔直径（平头螺丝）', v: f1(v.d * 2.0) + ' ~ ' + f1(v.d * 2.2) + ' mm，沉深以头平齐板面为准' }
        ], note: '口诀：硬木先导孔≈0.8d、软木≈0.6~0.7d。孔打好后螺丝能用手拧前两圈、再靠钻机低扭力拧紧。金属上自攻螺丝别硬钻穿厚板，容易断螺丝。' };
      }
    },
    {
      id: 'hinge', em: '🚪', name: '杯式铰链杯孔定位', desc: '算 35mm 杯孔中心离板边距离、杯深与门板间隙',
      fields: [
        { k: 'cup', l: '铰链杯直径', type: 'select', def: '35', opts: [
          { v: '35', label: '35 mm 标准杯（家用绝大多数）' }, { v: '26', label: '26 mm 小杯（薄窄门）' }
        ] },
        { k: 'k', l: '边距 K（铰链包装标注）', u: 'mm', def: 5 },
        { k: 't', l: '门板厚度', u: 'mm', def: 18 }
      ],
      calc: function (v) {
        if (!(v.k >= 0) || !(v.t > 0)) return { err: '请输入有效数值' };
        var cup = Number(v.cup);
        var center = cup / 2 + Number(v.k);
        var rim = center - cup / 2;
        var depth = cup === 35 ? 12.5 : 11;
        var backNeed = depth + 2;
        return { rows: [
          { k: '杯孔中心距板边（K + 杯半径）', v: f1(center) + ' mm' },
          { k: '杯孔外缘离板边净距', v: f1(rim) + ' mm' },
          { k: '建议开孔深度', v: '约 ' + depth + ' mm（板材剩厚 ' + f1(v.t - depth) + ' mm）' },
          { k: '安全提醒', v: v.t - backNeed < 6 ? '门板偏薄！剩余厚度偏少，选浅杯铰链并小心钻孔' : '剩余厚度充足（留 ≥ 6 mm 更安全）' }
        ], note: '标准 35mm 铰链杯深约 12~13 mm，定位线先画“杯中心距边”再画十字，用限位开孔器打孔更准。全盖/半盖/内嵌不由 K 值决定，而由铰链臂型号决定。' };
      }
    },
    {
      id: 'drawer', em: '🗄️', name: '抽屉滑轨间隙计算', desc: '三节钢珠轨抽屉外宽、安装高度与面板缝隙',
      fields: [
        { k: 'W', l: '柜体内净宽（两侧板内侧之间）', u: 'mm', def: 400 },
        { k: 'D', l: '柜体内净深（扣除背板）', u: 'mm', def: 460 },
        { k: 't', l: '抽屉板厚', u: 'mm', def: 15 }
      ],
      calc: function (v) {
        if (!(v.W > 50) || !(v.D > 80) || !(v.t > 3)) return { err: '请输入合理尺寸' };
        var dw = v.W - 25.4;
        var Ls = [250, 300, 350, 400, 450, 500];
        var avail = v.D - 5;
        var Lbest = 0;
        Ls.forEach(function (L) { if (L <= avail) Lbest = L; });
        return { rows: [
          { k: '三节侧装轨：抽屉盒外宽', v: f1(dw) + ' mm（每侧留 ' + (12.7) + ' mm 滑轨位）' },
          { k: '抽屉内净宽（板厚 ' + f1(v.t) + 'mm）', v: f1(dw - 2 * v.t) + ' mm' },
          { k: '可选滑轨标称长度', v: Lbest ? Lbest + ' mm（柜深 ' + f1(v.D) + ' mm 可容纳）' : '柜深太浅，最短也要 250mm' },
          { k: '面板四周留缝', v: '左右各 1~2 mm，上下各 2 mm（留调缝余量）' }
        ], note: '滑轨标称长度（如 400mm）指轨身长度，不是抽屉深度。抽屉盒深 = 滑轨长度（前缘齐柜内口，避免拉不出来撞柜框）。不同品牌每侧间隙多为 12.5~13 mm，以说明书为准。' };
      }
    },
    {
      id: 'shelf', em: '📚', name: '层板承重与下弯估算', desc: '估算书架层板放满书后的中间下垂量',
      fields: [
        { k: 'L', l: '层板净跨度（两支撑之间）', u: 'mm', def: 800 },
        { k: 'b', l: '层板进深', u: 'mm', def: 300 },
        { k: 'h', l: '层板厚度', u: 'mm', def: 18 },
        { k: 'q', l: '满载重量（含书/杂物）', u: 'kg', def: 20 },
        { k: 'mat', l: '板材', type: 'select', def: 'particle', opts: [
          { v: 'solid', label: '实木指接板/松木板（E≈9.5 GPa）' },
          { v: 'ply', label: '多层胶合板（E≈7 GPa）' },
          { v: 'particle', label: '颗粒板 / 密度板（E≈3.2 GPa）' },
          { v: 'osb', label: '欧松板 OSB（E≈4.5 GPa）' }
        ] }
      ],
      calc: function (v) {
        if (!(v.L > 0) || !(v.b > 0) || !(v.h > 0) || !(v.q >= 0)) return { err: '尺寸需大于 0' };
        var E = { solid: 9500, ply: 7000, particle: 3200, osb: 4500 }[v.mat] || 3200; // N/mm²
        var w = v.q * 9.81 / v.L; // N/mm 线荷载（简支、忽略自重，自重另加约 15%）
        w = w * 1.15;
        var I = v.b * Math.pow(v.h, 3) / 12; // mm^4
        var d = 5 * w * Math.pow(v.L, 4) / (384 * E * I);
        var ratio = v.L / (d || 1e-6);
        var verdict = d < v.L / 300 ? '很稳（下垂很小，肉眼难察觉）' : d < v.L / 200 ? '正常偏软（可接受，重物靠后放）' : '明显下垂！建议中间加立撑、换厚板或缩短跨度';
        return { rows: [
          { k: '满载跨中理论下垂量', v: f2(d) + ' mm' },
          { k: '下垂/跨度比', v: '1 : ' + Math.round(ratio) },
          { k: '判断', v: verdict }
        ], note: '模型为两端简支、均布荷载估算，仅作相对比较用；托架本身与膨胀螺丝的强度上限另算，墙面置物架一定要看墙体锚栓承载力。把重物放在靠近支撑的位置最省力。' };
      }
    },
    {
      id: 'anchor', em: '🧱', name: '墙体打孔与膨胀锚栓选型', desc: '看墙材质推荐钻头直径、孔深与挂重物注意事项',
      fields: [
        { k: 'wall', l: '墙体类型（不确定先看瓷砖/敲击/截面）', type: 'select', def: 'concrete', opts: [
          { v: 'concrete', label: '钢筋混凝土 / 实心水泥墙' },
          { v: 'brick', label: '实心红砖墙' },
          { v: 'hollow', label: '多孔砖 / 空心砖墙' },
          { v: 'aac', label: '加气混凝土砌块（轻体砖，发灰偏软）' },
          { v: 'gypsum', label: '石膏板隔断墙（手指敲有空鼓声）' }
        ] },
        { k: 'm', l: '螺丝规格', type: 'select', def: '6', opts: [
          { v: '4', label: 'M4（小挂画/轻物）' }, { v: '6', label: 'M6（搁板/灯具，常用）' },
          { v: '8', label: 'M8（置物架/电视挂架辅助）' }, { v: '10', label: 'M10（较重挂架）' }
        ] },
        { k: 'wt', l: '挂载物总重量', u: 'kg', def: 10 }
      ],
      calc: function (v) {
        var m = Number(v.m);
        var drill = m + 2;
        var emb = m * 6 + 10;
        var cap = 0;
        if (v.wall === 'concrete') { cap = { 4: 15, 6: 30, 8: 55, 10: 80 }[m]; }
        else if (v.wall === 'brick') { cap = { 4: 10, 6: 20, 8: 35, 10: 50 }[m]; drill = m + 2; }
        else if (v.wall === 'hollow') { cap = { 4: 4, 6: 6, 8: 8, 10: 10 }[m]; drill = m + 2; }
        else if (v.wall === 'aac') { cap = { 4: 3, 6: 5, 8: 8, 10: 12 }[m]; }
        else { cap = { 4: 3, 6: 5, 8: 6, 10: 6 }[m]; drill = m + 2; }
        var n = Math.max(2, Math.ceil((v.wt * 4) / Math.max(1, cap)));
        var notes = {
          concrete: '混凝土打孔要开电锤模式；孔深 = 膨胀管长 + 10 mm 清粉余量，钻完用毛刷/气筒清孔灰，否则螺丝吃不进膨胀管。',
          brick: '红砖用冲击钻普通模式即可，别用太猛的电锤震碎砖边；距砖缝边缘至少 5 cm，尽量避开砖缝。',
          hollow: '多孔砖里是普通塑料膨胀管的“死穴”——管爪会卡进空洞打折扣！请用“多孔砖专用金属胀栓”或“尼龙伞形胀栓”，承重力按较保守值算。',
          aac: '加气块很酥，普通自攻膨胀管会整圈拔出来。要用“加气块专用尼龙锚栓（回拧锁紧式）”，宁多打两颗不要加深硬拧。',
          gypsum: '石膏板不要指望普通膨胀管挂重柜！轻物用尼龙膨胀管，置物架请用“飞机膨胀栓/蝴蝶栓”或“找木龙骨钉入”，重物最好打在龙骨或实心墙上。'
        };
        var tileNote = '若墙面贴瓷砖：先瓷砖钻头低速定点开孔（不敲不震）穿透瓷砖层，再换电锤模式打墙，防瓷砖崩边裂纹。';
        return { rows: [
          { k: '建议钻头直径（塑料膨胀管按外径）', v: drill + ' mm（以膨胀管包装为准）' },
          { k: '建议打孔深度（≥ 埋入深度 + 清粉）', v: emb + ' mm' },
          { k: '单颗保守工作载荷参考', v: '约 ' + cap + ' kg（静态垂直向下受剪）' },
          { k: '挂载 ' + v.wt + ' kg 建议锚栓数', v: '至少 ' + n + ' 颗并均匀分布（已含约 4 倍安全系数）' }
        ], note: notes[v.wall] + ' ' + tileNote };
      }
    },
    {
      id: 'angle', em: '📐', name: '斜切角与多边形拼框', desc: '做相框、六边形/八边形花盆架：算斜切锯表盘角度',
      fields: [
        { k: 'mode', l: '给法', type: 'select', def: 'n', opts: [
          { v: 'n', label: '按正多边形边数 n（正方形框 n=4）' },
          { v: 'a', label: '按转角处两块板的内夹角 α' }
        ] },
        { k: 'n', l: '边数 n', u: '边', def: 4 },
        { k: 'a', l: '内夹角 α（非多边形时用）', u: '°', def: 90 }
      ],
      calc: function (v) {
        var alpha = v.mode === 'n' ? (v.n >= 3 ? 180 * (v.n - 2) / v.n : 0) : v.a;
        if (!(alpha > 10 && alpha < 170)) return { err: '内夹角需在 10°~170° 之间（正多边形 n≥3）' };
        var theta = (180 - alpha) / 2;
        var endA = alpha / 2;
        return { rows: [
          { k: '转角内夹角 α', v: f1(alpha) + '°' },
          { k: '斜切锯表盘设定角', v: f2(theta) + '°（从 0° 基准往里调 ' + f2(theta) + '°）' },
          { k: '切后每块板端面夹角', v: f1(endA) + '°' },
          { k: '手锯/台锯辅助角', v: '板材端面余角 = ' + f1(90 - endA) + '°' }
        ], note: '例：4 块板相框 → 表盘 45°；6 边形置物架 → 表盘 30°；8 边形 → 表盘 22.5°。第一刀先切废料试拼，确认角度后再动好料。' };
      }
    },
    {
      id: 'square', em: '📏', name: '对角线找方正（3-4-5 法则）', desc: '装柜框、画底座、贴砖前检查四角是不是真 90°',
      fields: [
        { k: 'a', l: '一边长度 a', u: 'mm', def: 600 },
        { k: 'b', l: '另一边长度 b', u: 'mm', def: 400 }
      ],
      calc: function (v) {
        if (!(v.a > 0) || !(v.b > 0)) return { err: '边长需大于 0' };
        var d = Math.sqrt(v.a * v.a + v.b * v.b);
        // 3-4-5 整数比
        var ratio = v.a / v.b;
        var base = 3 / 4;
        var k = v.b * 4 / 3 <= 6000 ? v.b : v.a / 3;
        var f = [v.a / 3, v.b / 4].sort(function (x, y) { return x - y; });
        // 推荐测量刻度
        var unit = Math.min(v.a, v.b) / 5;
        var u3 = Math.floor(unit * 3 / 10) * 10, u4 = Math.floor(unit * 4 / 10) * 10, u5 = Math.floor(unit * 5 / 10) * 10;
        return { rows: [
          { k: '方正时的两条对角线长', v: f1(d) + ' mm（两条相等即 90°）' },
          { k: '3-4-5 勾股检验（按比例）', v: '3 边 ≈ ' + f1(unit * 3) + ' mm，4 边 ≈ ' + f1(unit * 4) + ' mm，斜边应 = ' + f1(unit * 5) + ' mm' },
          { k: '对角线差 1mm 对应角度误差', v: '约 ' + f2(57.3 * 1.414 * 0.5 * (v.a + v.b) / (v.a * v.b)) + '°（相对越小越敏感）' }
        ], note: '做法：先拉对角线量出 d，把两条对角线调成一样长，矩形的四个角就全是直角（注意两条边本身也要先用卷尺调成一样长）。' };
      }
    },
    {
      id: 'board', em: '🪵', name: '板式下料与封边估算', desc: '给一个外尺寸柜框，算出层板/立板净尺寸与封边长度',
      fields: [
        { k: 'W', l: '柜体外宽', u: 'mm', def: 600 },
        { k: 'D', l: '柜体进深', u: 'mm', def: 350 },
        { k: 'H', l: '柜体外高', u: 'mm', def: 800 },
        { k: 't', l: '板材厚度（常见 18 / 16 / 15mm）', u: 'mm', def: 18 },
        { k: 'ns', l: '内部活动层板数量（不计顶底板）', def: 2 }
      ],
      calc: function (v) {
        if (!(v.W > 0) || !(v.D > 0) || !(v.H > 0) || !(v.t > 3) || !(v.ns >= 0)) return { err: '尺寸需合理且层板数 ≥ 0' };
        var t = v.t;
        var innerW = v.W - 2 * t;
        var innerH = v.H - 2 * t;
        // 顶底板各1块全宽，立板2块（夹在顶底板之间，高 H-2t），层板 ns 块宽 innerW-1（留锯缝/装配余量1mm）
        var shelfW = innerW - 1;
        var edgeM = (2 * v.W + 2 * innerH + 2 * v.H + 2 * v.D * 3 + v.ns * (shelfW + 2 * v.D)) / 1000;
        // 一张大板面积 2.98 m²，考虑裁切损耗按 0.72 利用率
        var area = (2 * v.W * v.D + 2 * (v.H - 2 * t) * v.D + (v.ns + 2) * innerW * v.D) / 1e6;
        return { rows: [
          { k: '顶板 / 底板（各 1 块）', v: f1(v.W) + ' × ' + f1(v.D) + ' mm' },
          { k: '左右立板（各 1 块，夹顶底间）', v: f1(innerH) + ' × ' + f1(v.D) + ' mm' },
          { k: '内部层板（' + v.ns + ' 块）', v: f1(shelfW) + ' × ' + f1(v.D - 2) + ' mm（内净宽 ' + f1(innerW) + '）' },
          { k: '展开面积估算 / 张板折算', v: '约 ' + f2(area) + ' m²（2440×1220 板约 2.98 m²，按利用率 72% 算）' },
          { k: '封边条粗略需求（仅外露边）', v: '约 ' + f1(edgeM) + ' 米（建议多备 15% 损耗）' }
        ], note: '这是“侧板夹在顶底板之间”的常见结构。若说明书/设计是立板顶到顶，则立板高度为 H、顶底板宽 W−2t，画下料单前一定先定谁压谁！' };
      }
    },
    {
      id: 'woodmove', em: '💧', name: '木材伸缩与留缝估算', desc: '湿度变化时木头会变宽还是变长，板端该留多少缝',
      fields: [
        { k: 'W', l: '木板横纹方向的宽度', u: 'mm', def: 600 },
        { k: 'dm', l: '预计含水率变化幅度（冬夏差，通常 4%~8%）', u: '%', def: 6 },
        { k: 'cut', l: '切法', type: 'select', def: 'tang', opts: [
          { v: 'tang', label: '弦切板（宽面看年轮呈抛物线/山形纹，最常见）' },
          { v: 'rad', label: '径切/直纹板（纹理平行板宽方向）' }
        ] }
      ],
      calc: function (v) {
        if (!(v.W > 0) || !(v.dm > 0)) return { err: '请输入大于 0 的数值' };
        var rate = v.cut === 'tang' ? 0.0027 : 0.0013; // 每 1% 含水率变化的尺寸比例（经验近似）
        var dW = v.W * rate * v.dm;
        return { rows: [
          { k: '宽度方向伸缩变化 ΔW', v: '约 ±' + f1(dW / 2) + ' mm，总变化约 ' + f1(dW) + ' mm' },
          { k: '顺纹长度方向变化', v: '不到 0.1%，可忽略（木头纵向几乎不缩胀）' },
          { k: '靠墙固定处单侧建议预留缝', v: Math.max(2, Math.ceil(dW / 2) + 1) + ' mm（不用玻璃胶封死）' }
        ], note: '松木、实木拼板桌面常见“冬天缩出缝、夏天胀得卡框”。正确做法：桌面一端固定死，另一端用可滑动的燕尾/椭圆孔连接件，给横向往两侧留自由伸缩空间。' };
      }
    }
  ];
  const CALC_MAP = {};
  CALCS.forEach(c => { CALC_MAP[c.id] = c; });

  /* ---------------- 术语词典 / 错题回链 ---------------- */
  let GL_MAP = null;
  function glAll() {
    if (GL_MAP) return GL_MAP;
    GL_MAP = {};
    (window.DZ_GLOSSARY || []).forEach(g => { if (g && g.t) GL_MAP[g.t] = g; });
    return GL_MAP;
  }
  function glFind(name) {
    if (!name) return null;
    const map = glAll();
    if (map[name]) return map[name];
    const key = String(name).toLowerCase();
    let hit = null;
    (window.DZ_GLOSSARY || []).some(g => {
      if (g.t.toLowerCase() === key) { hit = g; return true; }
      if (g.a && g.a.some(x => x.toLowerCase() === key)) { hit = g; return true; }
      return false;
    });
    return hit;
  }
  let GL_TERMS = null;
  function glTermList() {
    const out = [], seen = {};
    (window.DZ_GLOSSARY || []).forEach(g => {
      if (!g || !g.t) return;
      const add = (name) => {
        if (!name || name.length < 2) return;
        const k = String(name).toLowerCase();
        if (seen[k]) return; seen[k] = 1;
        out.push({ name: name, key: g.t, ascii: /^[\x00-\x7f]+$/.test(name) });
      };
      add(g.t);
      (g.a || []).forEach(add);
    });
    return out.sort((a, b) => b.name.length - a.name.length);
  }
  function annotateGlossary(root) {
    if (!root || !window.DZ_GLOSSARY) return 0;
    if (!GL_TERMS) GL_TERMS = glTermList();
    const used = {}; let count = 0; const MAX = 16;
    const SKIP = { A: 1, CODE: 1, PRE: 1, SCRIPT: 1, STYLE: 1, BUTTON: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, TABLE: 1, INPUT: 1, TEXTAREA: 1, SELECT: 1, svg: 1, SVG: 1, text: 1, TEXT: 1, tspan: 1, TSPAN: 1, FIGCAPTION: 1 };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || node.nodeValue.trim().length < 2) return NodeFilter.FILTER_REJECT;
        let p = node.parentNode;
        while (p && p !== root) {
          if (SKIP[p.tagName]) return NodeFilter.FILTER_REJECT;
          if (p.classList && (p.classList.contains('gl') || p.classList.contains('no-gl') || p.classList.contains('keypoints') || p.classList.contains('demo-card'))) return NodeFilter.FILTER_REJECT;
          p = p.parentNode;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (let ni = 0; ni < nodes.length && count < MAX; ni++) {
      const node = nodes[ni]; const text = node.nodeValue;
      const cands = [];
      for (let i = 0; i < GL_TERMS.length; i++) {
        const tm = GL_TERMS[i];
        if (used[tm.key.toLowerCase()]) continue;
        let from = 0, pos;
        while ((pos = text.indexOf(tm.name, from)) >= 0) {
          if (tm.ascii) {
            const before = pos > 0 ? text.charAt(pos - 1) : '';
            const after = text.charAt(pos + tm.name.length);
            if (/[A-Za-z0-9_]/.test(before) || /[A-Za-z0-9_]/.test(after)) { from = pos + 1; continue; }
          }
          cands.push({ pos: pos, len: tm.name.length, key: tm.key, name: tm.name });
          break;
        }
      }
      if (!cands.length) continue;
      cands.sort((a, b) => (a.pos - b.pos) || (b.len - a.len));
      const picked = []; let lastEnd = 0;
      for (let i = 0; i < cands.length; i++) {
        if (cands[i].pos < lastEnd) continue;
        picked.push(cands[i]); lastEnd = cands[i].pos + cands[i].len;
        used[cands[i].key.toLowerCase()] = 1; count++;
        if (picked.length >= 3 || count >= MAX) break;
      }
      if (!picked.length) continue;
      const frag = document.createDocumentFragment();
      let cur = 0;
      picked.forEach(m => {
        if (m.pos > cur) frag.appendChild(document.createTextNode(text.slice(cur, m.pos)));
        const sp = document.createElement('span');
        sp.className = 'gl'; sp.setAttribute('data-g', m.key); sp.setAttribute('role', 'button'); sp.setAttribute('tabindex', '0');
        sp.textContent = text.slice(m.pos, m.pos + m.len);
        frag.appendChild(sp);
        cur = m.pos + m.len;
      });
      if (cur < text.length) frag.appendChild(document.createTextNode(text.slice(cur)));
      node.parentNode.replaceChild(frag, node);
    }
    return count;
  }
  function closeGloss() { const m = document.getElementById('glMask'); if (m && m.parentNode) m.parentNode.removeChild(m); }
  function openGloss(name) {
    const g = glFind(name); if (!g) return;
    closeGloss();
    const info = g.see && LESSON[g.see] ? LESSON[g.see] : null;
    const title = info ? (info.lesson.title.length > 13 ? info.lesson.title.slice(0, 12) + '…' : info.lesson.title) : '';
    const mask = document.createElement('div');
    mask.className = 'gl-mask'; mask.id = 'glMask';
    mask.innerHTML = '<div class="gl-card" role="dialog" aria-modal="true" aria-label="术语解释">' +
      '<div class="glc-top"><div class="glc-name"><b>' + escapeHtml(g.t) + '</b>' + (g.e ? '<i>' + escapeHtml(g.e) + '</i>' : '') + '</div>' +
      '<span class="glc-cat c-' + escapeHtml(g.c) + '">' + escapeHtml(g.c) + '</span></div>' +
      '<p class="glc-def">' + escapeHtml(g.d) + '</p>' +
      '<div class="glc-foot">' +
      (info ? '<a class="btn sm soft" href="#/lesson/' + g.see + '" data-gl-close>📖 相关课程：' + escapeHtml(title) + ' ›</a>' : '') +
      '<a class="btn sm ghost" href="#/glossary" data-gl-close>📚 全部术语</a>' +
      '<button class="btn sm ghost" data-gl-close>关闭</button>' +
      '</div></div>';
    document.body.appendChild(mask);
  }
  let GL_CAT = '全部';
  function renderGlossaryList() {
    const box = $('#glList'); if (!box) return;
    const kw = ($('#glSearch') ? $('#glSearch').value : '').trim().toLowerCase();
    const keys = kw.split(/\s+/).filter(Boolean);
    const list = (window.DZ_GLOSSARY || []).filter(g => {
      if (GL_CAT !== '全部' && g.c !== GL_CAT) return false;
      if (!keys.length) return true;
      const hay = (g.t + ' ' + (g.e || '') + ' ' + (g.a || []).join(' ') + ' ' + g.d).toLowerCase();
      return keys.every(k => hay.indexOf(k) >= 0);
    });
    if (!list.length) { box.innerHTML = '<div class="empty">没有找到相关术语。<br>换个更短的关键词，或切到「全部」看看。</div>'; return; }
    box.innerHTML = '<p class="calc-desc" style="margin:2px 2px 8px">共 ' + list.length + ' 条 · 点任意一条看详解</p>' + list.map(g =>
      '<button class="gl-item" data-g="' + escapeHtml(g.t) + '">' +
      '<span class="gli-top"><b>' + escapeHtml(g.t) + '</b>' + (g.e ? '<i>' + escapeHtml(g.e) + '</i>' : '') + '<span class="glc-cat c-' + escapeHtml(g.c) + '">' + escapeHtml(g.c) + '</span></span>' +
      '<span class="gli-d">' + escapeHtml(g.d) + '</span></button>'
    ).join('');
  }
  function pageGlossary() {
    const cats = ['全部'].concat(Array.from(new Set((window.DZ_GLOSSARY || []).map(g => g.c))));
    const total = (window.DZ_GLOSSARY || []).length;
    return '<div class="pg-head"><a class="back" href="#/tools">' + IC.back + ' 工具箱</a></div>' +
      '<div style="display:flex;align-items:center;gap:10px;margin-top:6px"><span style="font-size:26px">📚</span><h2 style="margin:0;font-size:20px">术语词典</h2><span class="tiny muted" style="margin-left:auto">' + total + ' 条</span></div>' +
      '<p class="calc-desc">读课遇到不认识的名词？在这里搜一下；正文里带虚线的词也可以直接点，都会弹出解释和相关课程。</p>' +
      '<div class="searchbox">' + IC.search + '<input id="glSearch" type="search" placeholder="搜索术语，如：扭矩、先导孔、膨胀管、铰链" autocomplete="off" spellcheck="false"></div>' +
      '<div class="gl-cats">' + cats.map(c => '<button class="gl-cat' + (c === GL_CAT ? ' on' : '') + '" data-gcat="' + c + '">' + c + '</button>').join('') + '</div>' +
      '<div id="glList" class="gl-list"></div>';
  }
  // 错题 → 课程 反查
  let Q2L = null;
  function lessonsForQuiz(qid) {
    if (!Q2L) {
      Q2L = {};
      const map = window.DZ_QUIZ_LESSON || {};
      Object.keys(map).forEach(lid => {
        (map[lid] || []).forEach(id => {
          if (!Q2L[id]) Q2L[id] = [];
          if (Q2L[id].indexOf(lid) < 0) Q2L[id].push(lid);
        });
      });
    }
    return (Q2L[qid] || []).filter(id => !!LESSON[id]);
  }
  function quizLessonLink(qid, max) {
    const ids = lessonsForQuiz(qid).slice(0, max || 1);
    return ids.map(id => {
      const t = LESSON[id].lesson.title;
      return '<a class="ql-link" href="#/lesson/' + id + '">📖 回看这一课：' + escapeHtml(t.length > 15 ? t.slice(0, 14) + '…' : t) + ' ›</a>';
    }).join('');
  }

  /* ---------------- 测验 session ---------------- */
  let Q = null;

  /* ---------------- 路由 ---------------- */
  function parseHash() {
    const h = (location.hash || '').replace(/^#\/?/, '');
    const parts = h.split('/');
    return { p: parts[0] || 'home', a: parts[1] || '', b: parts[2] || '' };
  }

  /* ---------------- 渲染：顶栏与底栏 ---------------- */
  function renderChrome(r) {
    const reading = r.p === 'lesson';
    $('#app').classList.toggle('reading', reading);
    const top = $('#topbar');
    top.innerHTML =
      '<div class="brand"><span class="logo">' + IC.logo + '</span><div><h1>家居工具DIY</h1><div class="sub">从认识工具到动手做作品</div></div></div>' +
      '<a class="icon-btn" href="#/search" aria-label="搜索">' + IC.search + '</a>' +
      '<button class="icon-btn" data-act="theme" aria-label="切换主题">' + (S.theme === 'dark' ? IC.sun : IC.moon) + '</button>';
    const tabs = [
      { id: 'home', label: '学习', icon: IC.book, href: '#/home', match: ['home', 'track', 'lesson', 'plan'] },
      { id: 'tools', label: '工具', icon: IC.tools, href: '#/tools', match: ['tools', 'calc', 'ref', 'glossary', 'videos'] },
      { id: 'quiz', label: '测验', icon: IC.quiz, href: '#/quiz', match: ['quiz'] },
      { id: 'me', label: '我的', icon: IC.me, href: '#/me', match: ['me', 'search', 'wrong'] }
    ];
    $('#tabbar').innerHTML = tabs.map(t =>
      '<a class="tab' + (t.match.indexOf(r.p) >= 0 ? ' on' : '') + '" href="' + t.href + '">' + t.icon + '<span>' + t.label + '</span></a>'
    ).join('');
  }

  /* ---------------- 页面：首页 ---------------- */
  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return '夜深了';
    if (h < 9) return '早上好';
    if (h < 12) return '上午好';
    if (h < 14) return '中午好';
    if (h < 18) return '下午好';
    return '晚上好';
  }
  function currentWeek() {
    if (!S.started) return 1;
    const a = new Date(S.started + 'T00:00:00'), b = new Date(todayStr() + 'T00:00:00');
    const d = Math.floor((b - a) / 86400000);
    return Math.max(1, Math.min((window.DZ_PLAN || []).length || 12, Math.floor(d / 7) + 1));
  }
  function pageHome() {
    const done = totalDone(), total = totalLessons();
    const td = dayRec(); const st = streak();
    const goalSteps = (td.l > 0 ? 1 : 0) + (td.q > 0 ? 1 : 0);
    const pct = Math.round(goalSteps / 2 * 100);
    const last = S.last && LESSON[S.last] ? LESSON[S.last] : null;
    const nx = nextLesson();
    let resume = '';
    if (last) {
      resume = '<div class="sec-h"><h2>继续学习</h2></div>' +
        '<a class="resume" href="#/lesson/' + last.lesson.id + '"><span class="ico">' + last.track.icon + '</span>' +
        '<span class="txt"><b>' + escapeHtml(last.lesson.title) + '</b><span>' + escapeHtml(last.track.name) + ' · 上次学到 · ' + last.lesson.mins + ' 分钟</span></span>' +
        '<span class="go">继续 ›</span></a>';
    } else if (nx) {
      resume = '<div class="sec-h"><h2>从这里开始</h2></div>' +
        '<a class="resume" href="#/lesson/' + nx.id + '"><span class="ico">' + LESSON[nx.id].track.icon + '</span>' +
        '<span class="txt"><b>' + escapeHtml(nx.title) + '</b><span>' + escapeHtml(LESSON[nx.id].track.name) + ' · 第 1 课 · ' + nx.mins + ' 分钟</span></span>' +
        '<span class="go">开始 ›</span></a>';
    }
    const guide = (!S.guideOff && done < 3) ? '<div class="guide">' +
      '<div class="g-top"><b>👋 第一次学？按这 3 步走</b><button class="g-x" data-act="guide-off" aria-label="不再显示">×</button></div>' +
      '<ol>' +
      '<li><b>顺着第 1 课往下学</b>：每天 10~15 分钟、1~2 课，先打基础再进阶，别跳着看。</li>' +
      '<li><b>先看图解再动手玩演示</b>：正文里的图点一下能全屏放大；🧪 交互动画可以拖滑块、转视角，看清结构怎么配合。</li>' +
      ' <li><b>学完点「完成本课」，顺手做「本课小测」</b>：答错的题会进错题本。每课底部还有「在线视频」按钮，连 Wi-Fi 可跳到视频平台看实操。</li>' +
      '</ol>' +
      '<div class="g-acts"><a class="btn sm" href="#/lesson/t01">从第 1 课开始 ›</a><a class="btn sm ghost" href="#/plan">看 16 周计划</a></div>' +
      '</div>' : '';
    const d = new Date();
    const weekNames = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const dateStr = (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + weekNames[d.getDay()];

    const cards = TRACKS.map(t => {
      const dn = trackDone(t); const p = Math.round(dn / t.total * 100);
      return '<a class="track" href="#/track/' + t.id + '" style="--tc:' + t.color + '">' +
        '<span class="glow"></span><div class="top"><div class="badge">' + t.icon + '</div>' +
        '<div class="tt"><b>' + escapeHtml(t.name) + ' <i>' + escapeHtml(t.tag) + '</i></b><p>' + escapeHtml(t.desc) + '</p></div>' +
        '<span class="arrow">›</span></div>' +
        '<div class="foot"><div class="pbar"><i style="width:' + p + '%"></i></div><span class="num">' + dn + '/' + t.total + ' 课</span></div></a>';
    }).join('');

    const w = currentWeek(); const plan = (window.DZ_PLAN || []).find(x => x.w === w);
    const planCard = plan ? '<a class="resume" href="#/plan" style="--acc:#ffb454"><span class="ico">🗓️</span>' +
      '<span class="txt"><b>第 ' + plan.w + ' 周 · ' + escapeHtml(plan.title) + '</b><span>' + escapeHtml(plan.desc) + '</span></span>' +
      '<span class="go">计划 ›</span></a>' : '';

    return '<section class="hero fadein">' +
      '<div class="hello">' + dateStr + ' · ' + greeting() + '</div>' +
      '<div class="headline">从认识工具到 <em>亲手造物</em></div>' +
      '<div class="streak"><span class="chip hot">🔥 连续学习 ' + st + ' 天</span><span class="chip">📘 已学 ' + done + ' / ' + total + ' 课</span><span class="chip">⭐ ' + (S.xp || 0) + ' XP</span></div>' +
      '<div class="goal"><div class="goal-row"><span>今日目标：学 1 课 + 完成 1 组测验</span><span>课程 ' + td.l + ' · 测验 ' + td.q + '</span></div><div class="goal-bar"><i style="width:' + pct + '%"></i></div></div>' +
      '</section>' + guide + resume +
      '<div class="sec-h"><h2>学习路线</h2><small>4 条主线 · ' + total + ' 课</small></div>' + cards +
      '<div class="sec-h"><h2>本周计划</h2><small>共 ' + ((window.DZ_PLAN || []).length || 12) + ' 周</small></div>' + planCard + pwaTipHtml() +
      '<div class="sec-h"><h2>快捷入口</h2></div>' +
      '<div class="tool-grid">' +
      '<a class="tool" href="#/tools"><span class="ti">📐</span><b>实用计算器</b><span>螺丝长度、先导孔、杯孔距、滑轨间隙、斜切角…</span></a>' +
      '<a class="tool" href="#/quiz"><span class="ti">✅</span><b>每日测验</b><span>' + (window.DZ_QUIZ || []).length + ' 题题库，答错自动进错题本</span></a>' +
      '<a class="tool" href="#/ref/safety"><span class="ti">🦺</span><b>安全红线卡</b><span>护具、电钻、角磨机与家庭用电的红线</span></a>' +
      '<a class="tool" href="#/ref/fault"><span class="ti">🛠️</span><b>维修故障索引</b><span>门板歪、抽屉卡、螺丝滑丝 → 修法速查</span></a>' +
      '<a class="tool" href="#/glossary"><span class="ti">📚</span><b>五金与工具词典</b><span>' + (window.DZ_GLOSSARY || []).length + ' 条名词解释，生词随手查</span></a>' + '<a class="tool" href="#/videos"><span class="ti">🎬</span><b>在线视频库</b><span>全部课程的实操视频关键词，一键直达</span></a>' +
      '</div>';
  }

  /* ---------------- 页面：路线 ---------------- */
  function pageTrack(id) {
    const t = (window.DZ_CONTENT || {})[id];
    if (!t) return '<div class="empty">没有找到这条学习路线。<br><a href="#/home">返回首页</a></div>';
    const dn = trackDone(t); const p = Math.round(dn / t.total * 100);
    let html = '<div class="pg-head"><a class="back" href="#/home">' + IC.back + ' 全部路线</a></div>' +
      '<div class="banner fadein" style="--tc:' + t.color + '"><div class="row"><div class="badge">' + t.icon + '</div>' +
      '<div><h2>' + escapeHtml(t.name) + '</h2><p>' + escapeHtml(t.desc) + '</p></div></div>' +
      '<div class="foot"><div class="pbar" style="--tc:' + t.color + '"><i style="width:' + p + '%"></i></div><span class="num" style="font-size:12px;color:var(--mut)">' + dn + ' / ' + t.total + ' 课</span></div></div>';
    let no = 0;
    t.parts.forEach(part => {
      html += '<div class="part-h"><span>' + escapeHtml(part.title) + '</span><span>· ' + part.lessons.length + ' 课</span></div>';
      part.lessons.forEach(l => {
        no++;
        const isDone = !!S.done[l.id];
        html += '<a class="lrow' + (isDone ? ' done' : '') + '" href="#/lesson/' + l.id + '">' +
          '<span class="no">' + (isDone ? '✓' : no) + '</span>' +
          '<span class="lt"><b>' + escapeHtml(l.title) + '</b><span>' + escapeHtml(l.brief) + '</span></span>' +
          (S.marks[l.id] ? '<span class="star">★</span>' : '') +
          '<span class="mins">' + l.mins + ' 分</span></a>';
      });
    });
    html += '<div style="height:10px"></div>';
    return html;
  }

  /* ---------------- 页面：课程阅读 ---------------- */
  function pageLesson(id) {
    const info = LESSON[id];
    if (!info) return '<div class="empty">没有找到这一课。<br><a href="#/home">返回首页</a></div>';
    const l = info.lesson, t = info.track;
    const prev = info.idx > 0 ? t.lessons[info.idx - 1] : null;
    const next = info.idx < t.lessons.length - 1 ? t.lessons[info.idx + 1] : null;
    const isDone = !!S.done[id];
    const marked = !!S.marks[id];
    const qids = lessonQuizIds(id);
    const quizBlock = '<div class="lesson-quiz" id="lessonQuiz">' +
      '<span class="lq-ico">📝</span>' +
      '<div class="lq-tx"><b>' + (qids.length ? '本课小测 · ' + qids.length + ' 题' : '检验一下本课') + '</b>' +
      '<span>' + (qids.length ? '读完马上测，约 1 分钟；答错自动进错题本，之后能重做' : '本课暂无专属小测，先去做路线测验') + '</span></div>' +
      (qids.length
        ? '<button class="btn sm" data-act="quiz-lesson" data-id="' + id + '">开始 ›</button>'
        : '<a class="btn sm ghost" href="#/quiz">去测验 ›</a>') +
      '</div>';
    const kps = (window.DZ_KEYPOINTS && window.DZ_KEYPOINTS[id]) || [];
    const kpBlock = kps.length ? '<div class="keypoints"><div class="kp-head"><span class="kp-ico">💡</span><b>本课要点</b><span>30 秒先抓住结论，再往下读</span></div><ol>' +
      kps.map(x => '<li>' + escapeHtml(x) + '</li>').join('') + '</ol></div>' : '';
    let html = '<div class="reader-head">' +
      '<button class="back" data-act="lesson-back" data-track="' + t.id + '" style="padding:7px 10px 7px 6px">' + IC.back + '</button>' +
      '<div class="tt">' + escapeHtml(t.name) + '</div>' +
      '<button class="icon-btn" data-act="mark" data-id="' + id + '" aria-label="收藏" style="width:34px;height:34px;color:' + (marked ? 'var(--amber)' : 'inherit') + '">' + (marked ? '★' : '☆') + '</button>' +
      '</div>' +
      '<div class="reader-meta"><span>' + t.icon + ' ' + escapeHtml(t.name) + '</span><span>·</span><span>' + escapeHtml(l.partTitle) + '</span><span>·</span><span>第 ' + (info.idx + 1) + ' / ' + t.total + ' 课</span><span>·</span><span>约 ' + l.mins + ' 分钟</span></div>' +
      '<h1 class="reader-title">' + escapeHtml(l.title) + '</h1>' +
      '<p class="reader-brief">' + escapeHtml(l.brief) + '</p>' +
      kpBlock +
      '<div class="read-bar"><i id="readBar" style="width:0%"></i></div>' +
      '<article class="ls" id="lessonBody">' + l.body + '</article>' +
      videoBlock(l) +
      quizBlock +
      '<div class="reader-foot">' +
      (isDone
        ? '<div class="done-stamp">✓ 已完成本课（' + new Date(S.done[id]).toLocaleDateString('zh-CN') + '）' + '</div>'
        : '<button class="btn block" data-act="mark-done" data-id="' + id + '">✓ 完成本课（+' + 10 + ' XP）</button>') +
      '<div class="row">' +
      (prev ? '<a class="btn ghost prev-btn" href="#/lesson/' + prev.id + '">‹ 上一课</a>' : '') +
      (next ? '<a class="btn soft next-btn" href="#/lesson/' + next.id + '">下一课：' + escapeHtml(next.title.length > 11 ? next.title.slice(0, 10) + '…' : next.title) + ' ›</a>' : '<a class="btn soft" href="#/track/' + t.id + '">完成路线 ›</a>') +
      '</div></div>';
    return html;
  }
  function updateReadBar() {
    const bar = $('#readBar'); if (!bar) return;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(100, Math.max(0, window.scrollY / max * 100)) : 0;
    bar.style.width = p.toFixed(1) + '%';
  }

  /* ---------------- 页面：工具 ---------------- */
  function pageTools() {
    const calcs = CALCS.map(c =>
      '<a class="tool" href="#/calc/' + c.id + '"><span class="ti">' + c.em + '</span><b>' + escapeHtml(c.name) + '</b><span>' + escapeHtml(c.desc) + '</span></a>'
    ).join('');
    const refs = (window.DZ_REFS || []).map(r =>
      '<a class="lrow" href="#/ref/' + r.id + '"><span class="no">' + r.em + '</span><span class="lt"><b>' + escapeHtml(r.title) + '</b><span>离线速查</span></span><span class="arrow" style="color:var(--mut)">›</span></a>'
    ).join('');
    return '<div class="sec-h" style="margin-top:12px"><h2>实用计算器</h2><small>' + CALCS.length + ' 个</small></div><div class="tool-grid">' + calcs + '</div>' +
      '<div class="sec-h"><h2>速查手册</h2><small>' + (window.DZ_REFS || []).length + ' 张表</small></div>' + refs +
      '<div class="sec-h"><h2>术语词典</h2><small>' + (window.DZ_GLOSSARY || []).length + ' 条</small></div>' +
      '<a class="resume" href="#/glossary" style="--acc:#8b9cff"><span class="ico">📚</span><span class="txt"><b>五金与工具词典</b><span>零基础也能看懂的名词解释，读课遇到生词随手查</span></span><span class="go">打开 ›</span></a>' +
      '<div class="sec-h"><h2>学习计划</h2></div>' +
      '<a class="resume" href="#/plan" style="--acc:#ffb454"><span class="ico">🗓️</span><span class="txt"><b>' + ((window.DZ_PLAN || []).length || 12) + ' 周学习路线图</b><span>每周 4 课，按节奏从认识工具走到独立做作品</span></span><span class="go">查看 ›</span></a>';
  }

  function pageCalc(id) {
    const c = CALC_MAP[id];
    if (!c) return '<div class="empty">没有找到这个计算器。<br><a href="#/tools">返回工具箱</a></div>';
    const fields = typeof c.fields === 'function' ? c.fields() : c.fields;
    const form = fields.map(f => {
      let ctl;
      if (f.type === 'select') {
        ctl = '<select data-k="' + f.k + '"' + (f.rerender ? ' data-rerender="1"' : '') + '>' +
          f.opts.map(o => '<option value="' + escapeHtml(o.v) + '"' + (String(o.v) === String(f.def) ? ' selected' : '') + '>' + escapeHtml(o.label) + '</option>').join('') + '</select>';
      } else if (f.type === 'text') {
        ctl = '<input type="text" data-k="' + f.k + '" value="' + escapeHtml(f.def || '') + '" autocomplete="off" spellcheck="false"' + (f.u ? ' style="width:150px;font-size:14px"' : '') + '>';
      } else {
        ctl = '<input type="text" inputmode="decimal" data-k="' + f.k + '" value="' + escapeHtml(f.def || '') + '" autocomplete="off" spellcheck="false" placeholder="留空">';
      }
      return '<div class="field"><label>' + escapeHtml(f.l) + (f.u ? '<small>单位：' + escapeHtml(f.u) + '</small>' : '') + '</label>' + ctl + '</div>';
    }).join('');
    return '<div class="pg-head"><a class="back" href="#/tools">' + IC.back + ' 工具箱</a></div>' +
      '<div style="display:flex;align-items:center;gap:10px;margin-top:6px"><span style="font-size:26px">' + c.em + '</span><h2 style="margin:0;font-size:20px">' + escapeHtml(c.name) + '</h2></div>' +
      '<p class="calc-desc">' + escapeHtml(c.desc) + '</p>' +
      '<div class="calc-form" id="calcForm">' + form + '</div>' +
      '<div class="result" id="calcOut"></div>';
  }
  function collectCalc(c) {
    const fields = typeof c.fields === 'function' ? c.fields() : c.fields;
    const v = {};
    fields.forEach(f => {
      const el = $('[data-k="' + f.k + '"]');
      const raw = el ? el.value : f.def;
      if (f.type === 'select' || f.type === 'text') v[f.k] = raw;
      else {
        const s = String(raw == null ? '' : raw).trim().replace(/，/g, ',').replace(/,/g, '');
        if (s === '') v[f.k] = null;
        else { const n = parseFloat(s); v[f.k] = isNaN(n) ? null : n; }
      }
    });
    return v;
  }
  function updateCalc() {
    const r = parseHash(); if (r.p !== 'calc') return;
    const c = CALC_MAP[r.a]; const out = $('#calcOut'); if (!c || !out) return;
    const v = collectCalc(c);
    let res;
    try { res = c.calc(v); } catch (e) { res = { err: '计算出错：' + e.message }; }
    if (!res || res.err) {
      out.innerHTML = '<div class="err">' + escapeHtml((res && res.err) || '输入有误，请检查数值') + '</div>';
      return;
    }
    out.innerHTML = res.rows.map(row =>
      '<div class="rrow"><span class="rk">' + escapeHtml(row.k) + '</span><span class="rv">' + escapeHtml(row.v) + '</span></div>'
    ).join('') + (res.note ? '<div class="note">' + escapeHtml(res.note) + '</div>' : '');
  }

  /* ---------------- 页面：速查表 ---------------- */
  function pageRef(id) {
    const r = (window.DZ_REFS || []).find(x => x.id === id);
    if (!r) return '<div class="empty">没有找到这份速查表。<br><a href="#/tools">返回工具箱</a></div>';
    return '<div class="pg-head"><a class="back" href="#/tools">' + IC.back + ' 工具箱</a></div>' +
      '<div style="display:flex;align-items:center;gap:10px;margin-top:6px"><span style="font-size:26px">' + r.em + '</span><h2 style="margin:0;font-size:20px">' + escapeHtml(r.title) + '</h2></div>' +
      '<div class="acc open" style="margin-top:12px"><div class="body" style="padding:14px 15px 6px">' + r.html + '</div></div>' +
      '<div style="margin-top:16px"><a class="btn ghost block" href="#/tools">‹ 返回工具箱</a></div>';
  }

  /* ---------------- 页面：12 周计划 ---------------- */
  function pagePlan() {
    const w = currentWeek();
    const list = (window.DZ_PLAN || []).map(p => {
      const t = (window.DZ_CONTENT || {})[p.track];
      const cur = p.w === w;
      const ids = planLessonIds(p.desc);
      const dn = ids.filter(id => !!S.done[id]).length;
      const chips = ids.map(id => {
        const info = LESSON[id]; if (!info) return '';
        const dl = !!S.done[id];
        const tt = info.lesson.title.length > 13 ? info.lesson.title.slice(0, 12) + '…' : info.lesson.title;
        return '<a class="pl-chip' + (dl ? ' done' : '') + '" href="#/lesson/' + id + '">' + (dl ? '<i>✓</i>' : '<i>' + id + '</i>') + escapeHtml(tt) + '</a>';
      }).join('');
      return '<div class="card plan-week' + (cur ? ' cur' : '') + '">' +
        '<div class="pw-top"><span class="pw-no">第 ' + p.w + ' 周</span><b>' + escapeHtml(p.title) + '</b>' +
        (cur ? '<span class="chip pw-now">本周</span>' : '') +
        (ids.length ? '<span class="pw-prog">已学 ' + dn + '/' + ids.length + '</span>' : '') +
        '</div><p class="pw-desc">' + escapeHtml(p.desc) + '</p>' +
        (chips ? '<div class="pl-chips">' + chips + '</div>' : '') +
        (!chips && t ? '<div style="margin-top:8px"><a class="btn sm soft" href="#/track/' + t.id + '">' + t.icon + ' ' + escapeHtml(t.name) + ' ›</a></div>' : '') +
        '</div>';
    }).join('');
    return '<div class="pg-head"><a class="back" href="#/home">' + IC.back + ' 首页</a></div>' +
      '<h2 style="margin:8px 2px 4px;font-size:20px">' + ((window.DZ_PLAN || []).length || 12) + ' 周学习路线图</h2>' +
      '<p class="calc-desc">按“先安全与工具基本功、再电动工具、然后家具组装与维修、最后动手做作品”的顺序安排，每周 4 课、约 2~3 小时，可快可慢。下面每一周的课程都可以直接点进去学：学完自动打勾，绿色为已学。</p>' + list;
  }

  /* ---------------- 页面：搜索 ---------------- */
  function pageSearch() {
    return '<div class="pg-head"><a class="back" href="#/home">' + IC.back + ' 首页</a></div>' +
      '<h2 style="margin:8px 2px 2px;font-size:19px">搜索课程与知识点</h2>' +
      '<div class="searchbox">' + IC.search + '<input id="searchInput" type="search" placeholder="如：手电钻、批头、铰链、膨胀管、砂纸目数…" autocomplete="off" autofocus></div>' +
      '<div id="searchResults" class="sr-list"><p class="calc-desc">输入关键词，搜索全部 ' + totalLessons() + ' 课的内容。</p></div>';
  }
  function doSearch(q) {
    const box = $('#searchResults'); if (!box) return;
    const kw = String(q || '').trim().toLowerCase();
    if (!kw) { box.innerHTML = '<p class="calc-desc">输入关键词，搜索全部 ' + totalLessons() + ' 课的内容。</p>'; return; }
    const keys = kw.split(/\s+/).filter(Boolean);
    const hits = [];
    TRACKS.forEach(t => t.lessons.forEach(l => {
      const txt = l._txt;
      if (keys.every(k => txt.indexOf(k) >= 0)) {
        let score = 0;
        keys.forEach(k => { if (l.title.toLowerCase().indexOf(k) >= 0) score += 10; if ((l.brief || '').toLowerCase().indexOf(k) >= 0) score += 3; });
        hits.push({ l, t, score });
      }
    }));
    hits.sort((a, b) => b.score - a.score);
    const glHits = (window.DZ_GLOSSARY || []).filter(g => {
      const hay = (g.t + ' ' + (g.e || '') + ' ' + (g.a || []).join(' ') + ' ' + g.d).toLowerCase();
      return keys.every(k => hay.indexOf(k) >= 0);
    }).sort((a, b) => (b.t.toLowerCase().indexOf(keys[0]) >= 0 ? 1 : 0) - (a.t.toLowerCase().indexOf(keys[0]) >= 0 ? 1 : 0)).slice(0, 8);
    const glHtml = glHits.length ? '<p class="calc-desc" style="margin-top:16px">术语词典找到 ' + glHits.length + ' 条（点一下看解释）</p>' + glHits.map(g =>
      '<button class="sr gl-sr" data-g="' + escapeHtml(g.t) + '"><b>' + escapeHtml(g.t) + (g.e ? ' <i>' + escapeHtml(g.e) + '</i>' : '') + '</b><span>' + escapeHtml(g.d) + '</span></button>'
    ).join('') : '';
    if (!hits.length && !glHits.length) { box.innerHTML = '<div class="empty">没有找到相关课程或术语。<br>换个更短的关键词试试，例如“电钻”“螺丝”“滑轨”。</div>'; return; }
    box.innerHTML = (hits.length ? '<p class="calc-desc">找到 ' + hits.length + ' 课</p>' + hits.map(h =>
      '<a class="sr" href="#/lesson/' + h.l.id + '"><b>' + escapeHtml(h.l.title) + '</b><span>' + h.t.icon + ' ' + escapeHtml(h.t.name) + ' · ' + escapeHtml(h.l.brief) + '</span></a>'
    ).join('') : '<p class="calc-desc">课程里没有直接命中，看看下面的术语：</p>') + glHtml;
  }

  /* ---------------- 本课小测 / 错题重做 / 周计划课程解析 ---------------- */
  function lessonQuizIds(lessonId) {
    const map = window.DZ_QUIZ_LESSON || {};
    return (map[lessonId] || []).filter(id => !!findQuiz(id));
  }
  function startQuizIds(ids, opt) {
    opt = opt || {};
    const valid = (ids || []).filter(id => !!findQuiz(id));
    if (!valid.length) { toast('暂时没有可做的题目'); return; }
    Q = { track: opt.track || 'all', mode: 'ids', label: opt.label || '专项练习', ids: shuffle(valid).slice(0, opt.max || 20),
      i: 0, picked: null, right: 0, wrongIds: [], done: false, fromLesson: opt.fromLesson || '', back: opt.back || '' };
    if (parseHash().p !== 'quiz') { location.hash = '#/quiz'; return; }
    render();
  }
  function planLessonIds(desc) {
    const out = [];
    String(desc || '').split(/[、，,;；]/).forEach(seg => {
      const m = seg.match(/([tpfd])(\d{2})\s*[~～至]\s*(?:[tpfd])?(\d{2})/);
      if (m) {
        const a = parseInt(m[2], 10), b = parseInt(m[3], 10);
        for (let i = a; i <= b; i++) out.push(m[1] + String(i).padStart(2, '0'));
      } else {
        const re = /[tpfd]\d{2}/g; let m2;
        while ((m2 = re.exec(seg))) out.push(m2[0]);
      }
    });
    return Array.from(new Set(out)).filter(id => !!LESSON[id]);
  }

  /* ---------------- 页面：测验 ---------------- */
  function quizPool(track) {
    const all = window.DZ_QUIZ || [];
    return track && track !== 'all' ? all.filter(q => q.track === track) : all.slice();
  }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function startQuiz(track) {
    const pool = shuffle(quizPool(track)).slice(0, 10);
    Q = { track: track || 'all', mode: 'track', label: '', ids: pool.map(q => q.id), i: 0, picked: null, right: 0, wrongIds: [], done: false, fromLesson: '', back: '' };
    render();
  }
  function pageQuiz() {
    if (!Q) {
      const qn = (window.DZ_QUIZ || []).length;
      const acc = S.stat.qt > 0 ? Math.round(S.stat.qr / S.stat.qt * 100) : 0;
      const wrongN = Object.keys(S.wrong || {}).length;
      const opts = [{ id: 'all', label: '🎯 混合（全部路线）', n: qn }].concat(TRACKS.map(t => {
        const n = quizPool(t.id).length;
        return { id: t.id, label: t.icon + ' ' + t.name, n: n };
      }));
      return '<div class="sec-h" style="margin-top:12px"><h2>每日测验</h2><small>每组 10 题</small></div>' +
        '<div class="card" style="display:flex;gap:0;padding:14px 6px;text-align:center">' +
        '<div style="flex:1"><b style="display:block;font-size:20px;font-family:var(--mono)">' + S.stat.qt + '</b><span class="tiny muted">累计答题</span></div>' +
        '<div style="flex:1;border-left:1px solid var(--line)"><b style="display:block;font-size:20px;font-family:var(--mono);color:var(--acc)">' + acc + '%</b><span class="tiny muted">正确率</span></div>' +
        '<div style="flex:1;border-left:1px solid var(--line)"><b style="display:block;font-size:20px;font-family:var(--mono);color:var(--danger)">' + wrongN + '</b><span class="tiny muted">错题待复习</span></div></div>' +
        '<div class="sec-h"><h2>选择范围</h2></div>' +
        opts.map(o => '<button class="lrow" style="width:100%;text-align:left" data-act="start-quiz" data-track="' + o.id + '">' +
          '<span class="no">▶</span><span class="lt"><b>' + escapeHtml(o.label) + '</b><span>题库 ' + o.n + ' 题，随机抽 10 题</span></span><span class="arrow" style="color:var(--mut)">›</span></button>').join('') +
        (wrongN ? '<div class="quiz-quick"><button class="btn" data-act="quiz-wrong">🔁 重做 ' + wrongN + ' 道错题</button><a class="btn ghost" href="#/wrong">错题本</a></div>' : '') +
        '<p class="calc-desc" style="margin-top:14px">学完一课后，课程页底部的「本课小测」可以直接测这一课；答错的题会收进错题本，这里可以随时重做。</p>';
    }
    if (Q.done) {
      const n = Q.ids.length; const right = Q.right; const pct = Math.round(right / n * 100);
      const title = pct >= 90 ? '太棒了，掌握得很牢！' : pct >= 70 ? '不错，再把错题过一遍就稳了' : pct >= 50 ? '基础还不够牢，回去看看相关课程' : '别灰心，错题本会帮你补上';
      const btns = [];
      if (Q.fromLesson) {
        btns.push('<a class="btn" href="#/lesson/' + Q.fromLesson + '">‹ 返回本课</a>');
        btns.push('<button class="btn ghost" data-act="quiz-lesson" data-id="' + Q.fromLesson + '">再测一次</button>');
        btns.push('<a class="btn ghost" href="#/quiz" data-act="quiz-exit">返回测验</a>');
      } else if (Q.back) {
        btns.push('<a class="btn" href="' + Q.back + '">查看错题本</a>');
        btns.push('<a class="btn ghost" href="#/quiz" data-act="quiz-exit">返回测验</a>');
      } else {
        btns.push('<button class="btn narrow" data-act="quiz-again" data-track="' + Q.track + '">再来一组</button>');
        btns.push('<a class="btn ghost narrow" href="#/quiz" data-act="quiz-exit">返回测验</a>');
      }
      if (Q.wrongIds.length) btns.push('<button class="btn soft" data-act="quiz-redo-wrong">重做这 ' + Q.wrongIds.length + ' 道错题</button>');
      const lessonTip = Q.fromLesson ? '<p class="calc-desc" style="margin-top:10px">回到本课点「完成本课」记下进度；答错的题已进错题本，之后可以在「测验 → 重做错题」里再练。</p>' : '';
      let html = '<div class="quiz-card score-card fadein"><div class="quiz-top"><span>📝 ' + escapeHtml(Q.label || '测验') + '</span><span>共 ' + n + ' 题</span></div>' +
        '<div class="score-num">' + right + ' / ' + n + '</div><p>答对 ' + right + ' 题 · 正确率 ' + pct + '%</p>' +
        '<p style="color:var(--tx);font-weight:650;margin-top:10px">' + title + '</p>' + lessonTip +
        '<div class="quiz-foot wrap">' + btns.join('') + '</div></div>';
      return html;
    }
    const q = (window.DZ_QUIZ || []).find(x => x.id === Q.ids[Q.i]);
    if (!q) { Q = null; return pageQuiz(); }
    const t = (window.DZ_CONTENT || {})[q.track];
    const picked = Q.picked;
    const opts = q.opts.map((o, idx) => {
      let cls = 'opt';
      if (picked !== null) {
        if (idx === q.a) cls += ' right';
        else if (idx === picked) cls += ' wrong';
        else cls += ' dim';
      }
      return '<button class="' + cls + '" data-act="pick" data-i="' + idx + '"><span class="k">' + 'ABCD'[idx] + '</span><span>' + escapeHtml(o) + '</span></button>';
    }).join('');
    const isLast = Q.i === Q.ids.length - 1;
    let exp = '';
    if (picked !== null) {
      const ok = picked === q.a;
      const ql = quizLessonLink(q.id);
      exp = '<div class="quiz-exp ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? '✓ 回答正确' : '✗ 正确答案：' + 'ABCD'[q.a] + '. ' + escapeHtml(q.opts[q.a])) + '</b><br>' + escapeHtml(q.exp) + (ql ? '<div class="ql-row">' + ql + '</div>' : '') + '</div>';
    }
    return '<div class="quiz-card fadein">' +
      '<div class="quiz-top"><span>' + (Q.mode === 'ids' ? '📝 ' + escapeHtml(Q.label) : (t ? t.icon + ' ' + escapeHtml(t.name) : '')) + '</span><span>第 ' + (Q.i + 1) + ' / ' + Q.ids.length + ' 题 · 已对 ' + Q.right + '</span></div>' +
      '<div class="quiz-q">' + escapeHtml(q.q) + '</div>' +
      '<div class="quiz-opts">' + opts + '</div>' + exp +
      '<div class="quiz-foot">' +
      (picked === null ? '<button class="btn ghost" data-act="quiz-exit">退出本组</button>' : '') +
      (picked !== null ? '<button class="btn" data-act="quiz-next">' + (isLast ? '查看结果' : '下一题') + ' ›</button>' : '') +
      '</div></div>' +
      '<p class="calc-desc" style="text-align:center">答错的题会自动收进「我的 → 错题本」，答对同一题会自动移出。</p>';
  }

  /* ---------------- 页面：我的 ---------------- */
  function pageMe() {
    const done = totalDone(), total = totalLessons();
    const acc = S.stat.qt > 0 ? Math.round(S.stat.qr / S.stat.qt * 100) + '%' : '—';
    const st = streak();
    const cells = [];
    const d = new Date();
    for (let i = 27; i >= 0; i--) {
      const dd = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i);
      const k = todayStr(dd);
      cells.push('<i class="' + (activeOn(k) ? 'on' : '') + (i === 0 ? ' today' : '') + '" title="' + k + '"></i>');
    }
    const wrongIds = Object.keys(S.wrong || {});
    const wrongHtml = wrongIds.length ? wrongIds.map(id => {
      const q = (window.DZ_QUIZ || []).find(x => x.id === id); if (!q) return '';
      return '<div class="wrong-item"><div class="wq">' + escapeHtml(q.q) + '</div>' +
        '<div class="wa">✓ ' + 'ABCD'[q.a] + '. ' + escapeHtml(q.opts[q.a]) + '</div>' +
        '<div class="we">' + escapeHtml(q.exp) + '</div>' +
        '<div class="wrong-acts">' + quizLessonLink(id) + '<button class="btn sm ghost" data-act="del-wrong" data-id="' + id + '">移出错题本</button></div></div>';
    }).join('') : '<div class="empty">暂无错题。<br>做测验时答错的题会自动出现在这里。</div>';

    const marks = Object.keys(S.marks || {}).filter(id => LESSON[id]);
    const marksHtml = marks.length ? marks.map(id => {
      const info = LESSON[id];
      return '<a class="lrow" href="#/lesson/' + id + '"><span class="no">' + info.track.icon + '</span><span class="lt"><b>' + escapeHtml(info.lesson.title) + '</b><span>' + escapeHtml(info.track.name) + '</span></span><span class="star">★</span></a>';
    }).join('') : '<div class="empty">还没有收藏课程。<br>阅读时点右上角 ☆ 可以收藏重点课程。</div>';

    return '<div class="sec-h" style="margin-top:12px"><h2>学习档案</h2></div>' +
      '<div class="card"><div class="stat-grid" style="margin-top:0">' +
      '<div class="stat"><b>' + done + '</b><span>已学课程（共 ' + total + '）</span></div>' +
      '<div class="stat"><b>' + st + '</b><span>连续天数</span></div>' +
      '<div class="stat"><b>' + acc + '</b><span>答题正确率</span></div>' +
      '<div class="stat"><b>' + (S.xp || 0) + '</b><span>经验值 XP</span></div>' +
      '</div>' +
      '<div class="tiny muted" style="margin-top:14px">最近 28 天打卡（绿色为学习日，黄框为今天）</div>' +
      '<div class="heat">' + cells.join('') + '</div></div>' +

      '<div class="sec-h"><h2>错题本</h2><small>' + wrongIds.length + ' 题</small></div>' +
      (wrongIds.length ? '<button class="btn block" data-act="quiz-wrong" style="margin-bottom:10px">🔁 重做全部错题（' + wrongIds.length + ' 题）</button>' : '') + wrongHtml +
      '<div class="sec-h"><h2>我的收藏</h2><small>' + marks.length + ' 课</small></div>' + marksHtml +
      '<div class="sec-h"><h2>数据备份</h2><small>防浏览器缓存被清理</small></div>' +
      '<div class="card" style="padding:12px"><p style="margin:0 0 10px;font-size:13px;color:var(--tx2);line-height:1.6">iPhone 的主屏幕应用有独立存储空间。建议定期把进度导出到文件或备忘录；换设备/清缓存后可用备份恢复。</p><div class="row"><button class="btn sm soft" data-act="export-backup">导出备份</button><button class="btn sm ghost" data-act="import-backup">导入恢复</button></div></div>' +
      '<div class="sec-h"><h2>设置与说明</h2></div>' +
      '<button class="set-row" style="width:100%;text-align:left" data-act="pwa-help"><div>怎么装到 iPhone 主屏幕<small>Safari 添加到主屏幕 · 全屏离线用法</small></div><span style="color:var(--mut)">›</span></button>' +
      '<div class="set-row"><div>外观主题<small>深色护眼 / 浅色清爽</small></div><button class="btn sm ghost" data-act="theme">' + (S.theme === 'dark' ? '切换到浅色' : '切换到深色') + '</button></div>' +
      '<button class="set-row" style="width:100%;text-align:left" data-act="about"><div>关于与离线使用说明<small>如何装到手机桌面 · 数据保存在本机</small></div><span style="color:var(--mut)">›</span></button>' +
      '<div class="set-row"><div>重置学习进度<small>清除打卡、进度、收藏和错题</small></div><button class="btn sm danger" data-act="reset">重置</button></div>' +
      '<p class="calc-desc" style="text-align:center;margin-top:16px">家居工具DIY随身学 · 内容仅供学习参考；强电维修、拆燃气/煤气器具、承重结构改造请找持证专业人员。</p>';
  }

  /* ---------------- 页面：错题本（独立页） ---------------- */
  function pageWrong() {
    const wrongIds = Object.keys(S.wrong || {});
    const wrongHtml = wrongIds.length ? wrongIds.map(id => {
      const q = (window.DZ_QUIZ || []).find(x => x.id === id); if (!q) return '';
      return '<div class="wrong-item"><div class="wq">' + escapeHtml(q.q) + '</div>' +
        '<div class="wa">✓ ' + 'ABCD'[q.a] + '. ' + escapeHtml(q.opts[q.a]) + '</div>' +
        '<div class="we">' + escapeHtml(q.exp) + '</div>' +
        '<div class="wrong-acts">' + quizLessonLink(id) + '<button class="btn sm ghost" data-act="del-wrong" data-id="' + id + '">移出错题本</button></div></div>';
    }).join('') : '<div class="empty">暂无错题。<br>做测验时答错的题会自动出现在这里。</div>';
    return '<div class="pg-head"><a class="back" href="#/quiz">' + IC.back + ' 测验</a></div>' +
      '<h2 style="margin:8px 2px 4px;font-size:20px">错题本</h2><p class="calc-desc">答错的题会留在这里；重做并答对后自动移出。</p>' +
      (wrongIds.length ? '<button class="btn block" data-act="quiz-wrong" style="margin:6px 0 12px">🔁 重做全部错题（' + wrongIds.length + ' 题）</button>' : '') + wrongHtml;
  }

  /* ---------------- 主渲染 ---------------- */
  let currentRoute = { p: 'home', a: '', b: '' };
  function render() {
    if (window.DZ_DEMOS && window.DZ_DEMOS.unmountAll) window.DZ_DEMOS.unmountAll();
    const r = parseHash();
    currentRoute = r;
    if (Q && Q.done && r.p !== 'quiz') Q = null; // 已完成的小测/测验：离开后再进「测验」回到起始页
    if (S.theme !== 'dark' && S.theme !== 'light') S.theme = 'dark';
    document.body.dataset.theme = S.theme;
    document.body.classList.toggle('light', S.theme === 'light');
    if (window.DZNative && window.DZNative.setTheme) { try { window.DZNative.setTheme(S.theme); } catch (e) { /* ignore */ } }
    renderChrome(r);
    const view = $('#view');
    let html = '';
    switch (r.p) {
      case 'home': html = pageHome(); break;
      case 'track': html = pageTrack(r.a); break;
      case 'lesson': html = pageLesson(r.a); break;
      case 'tools': html = pageTools(); break;
      case 'glossary': html = pageGlossary(); break;
      case 'calc': html = pageCalc(r.a); break;
      case 'ref': html = pageRef(r.a); break;
      case 'plan': html = pagePlan(); break;
      case 'search': html = pageSearch(); break;
      case 'quiz': html = pageQuiz(); break;
      case 'wrong': html = pageWrong(); break;
      case 'me': html = pageMe(); break;
      case 'videos': html = pageVideos(); break;
      default: html = '<div class="empty">页面不存在。<br><a href="#/home">回到首页</a></div>';
    }
    view.innerHTML = html;
    view.classList.remove('fadein'); void view.offsetWidth; view.classList.add('fadein');
    window.scrollTo(0, 0);
    if (r.p === 'lesson') {
      S.last = r.a; save();
      updateReadBar();
      if (window.DZ_DEMOS && window.DZ_DEMOS.mount) window.DZ_DEMOS.mount(view, r.a);
      const qb = view.querySelector('#lessonQuiz'); const footEl = view.querySelector('.reader-foot');
      if (qb && footEl) footEl.parentNode.insertBefore(qb, footEl); // 小测放在演示卡片之后
      const vb = view.querySelector('#lessonVideos');
      if (vb && footEl) footEl.parentNode.insertBefore(vb, footEl); // 视频卡片放在小测之后、完成按钮之前
      updateVidsNet();
      annotateGlossary(view.querySelector('#lessonBody'));
    }
    if (r.p === 'glossary') {
      renderGlossaryList();
      if (r.a) { try { openGloss(decodeURIComponent(r.a)); } catch (e) { openGloss(r.a); } }
    }
    if (r.p === 'calc') updateCalc();
    if (r.p === 'search') { const inp = $('#searchInput'); if (inp) inp.focus(); }
    if (r.p === 'videos') { const vi = $('#videoSearch'); if (vi) { vi.addEventListener('input', function () { filterVideos(vi.value); }); } }
    updateVidsNet();
    if (r.p === 'quiz' && Q && !Q.done) {
      // 若当前题不匹配（比如直接进入页面），保持会话
    }
    if (!S.started) { S.started = todayStr(); save(); }
  }

  /* ---------------- 事件 ---------------- */
  function findQuiz(id) { return (window.DZ_QUIZ || []).find(x => x.id === id); }

  document.addEventListener('click', function (e) {
    const glEl = e.target.closest('.gl[data-g], [data-g]');
    if (glEl && glEl.dataset && glEl.dataset.g && !e.target.closest('[data-act]')) { openGloss(glEl.dataset.g); return; }
    if (e.target.closest('[data-gl-close]')) { closeGloss(); return; }
    if (e.target.id === 'glMask') { closeGloss(); return; }
    const gcat = e.target.closest('[data-gcat]');
    if (gcat) {
      GL_CAT = gcat.dataset.gcat || '全部';
      $$('[data-gcat]').forEach(b => b.classList.toggle('on', b === gcat));
      renderGlossaryList(); return;
    }
    const el = e.target.closest('[data-act]');
    if (el) {
      const act = el.dataset.act;
      if (act === 'theme') {
        S.theme = S.theme === 'dark' ? 'light' : 'dark'; save();
        const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', S.theme === 'dark' ? '#161210' : '#faf7f2');
        render(); updateReadBar();
        return;
      }
      if (act === 'lesson-back') { location.hash = '#/track/' + el.dataset.track; return; }
      if (act === 'mark') {
        const id = el.dataset.id;
        if (S.marks[id]) { delete S.marks[id]; toast('已取消收藏'); } else { S.marks[id] = Date.now(); toast('已收藏到「我的」'); }
        save(); render(); return;
      }
      if (act === 'mark-done') {
        const id = el.dataset.id;
        if (!S.done[id]) {
          S.done[id] = Date.now(); addXp(10);
          const td = dayRec(); td.l = (td.l || 0) + 1;
          const wasToday = S.days[todayStr()] && S.days[todayStr()].l === 1;
          save();
          toast('✓ 完成本课  +10 XP' + (wasToday ? ' · 今日已打卡' : ''));
        }
        render(); return;
      }
      if (act === 'start-quiz') { startQuiz(el.dataset.track); return; }
      if (act === 'quiz-lesson') {
        const lid = el.dataset.id; const info = LESSON[lid];
        startQuizIds(lessonQuizIds(lid), { label: '本课小测 · ' + (info ? info.lesson.title : lid), track: info ? info.track.id : 'all', fromLesson: lid, max: 10 });
        return;
      }
      if (act === 'quiz-wrong') {
        startQuizIds(Object.keys(S.wrong || {}), { label: '错题重做', back: '#/wrong', max: 20 });
        return;
      }
      if (act === 'quiz-redo-wrong') {
        if (!Q || !Q.wrongIds || !Q.wrongIds.length) return;
        startQuizIds(Q.wrongIds.slice(), { label: '错题重做' + (Q.fromLesson ? '（本课小测）' : ''), track: Q.track, back: Q.back || '', fromLesson: Q.fromLesson || '', max: 20 });
        return;
      }
      if (act === 'guide-off') { S.guideOff = 1; save(); render(); toast('已收起新手引导，可在「我的 → 重置」里恢复'); return; }
      if (act === 'quiz-again') { startQuiz(el.dataset.track); return; }
      if (act === 'quiz-exit') { Q = null; if (parseHash().p !== 'quiz') { location.hash = '#/quiz'; return; } render(); return; }
      if (act === 'pick') {
        if (!Q || Q.picked !== null || Q.done) return;
        const idx = parseInt(el.dataset.i, 10);
        const q = findQuiz(Q.ids[Q.i]); if (!q) return;
        Q.picked = idx;
        const ok = idx === q.a;
        if (ok) {
          Q.right++;
          if (S.wrong[q.id]) { delete S.wrong[q.id]; }
        } else {
          Q.wrongIds.push(q.id);
          S.wrong[q.id] = Date.now();
        }
        save(); render(); return;
      }
      if (act === 'quiz-next') {
        if (!Q || Q.picked === null) return;
        const q = findQuiz(Q.ids[Q.i]);
        if (Q.i >= Q.ids.length - 1) {
          Q.done = true;
          S.stat.qt = (S.stat.qt || 0) + Q.ids.length;
          S.stat.qr = (S.stat.qr || 0) + Q.right;
          addXp(Q.right * 2);
          const td = dayRec(); td.q = (td.q || 0) + 1;
          save(); render();
          toast('本组完成：答对 ' + Q.right + ' / ' + Q.ids.length + ' · +' + (Q.right * 2) + ' XP');
        } else {
          Q.i++; Q.picked = null; render();
        }
        return;
      }
      if (act === 'del-wrong') {
        delete S.wrong[el.dataset.id]; save(); render(); toast('已移出错题本'); return;
      }
      if (act === 'reset') {
        openModal({
          title: '重置学习进度？', text: '将清空所有打卡、已学课程、收藏和错题记录，且无法恢复。', ok: '确认重置', danger: true, onOk() {
            const theme = S.theme;
            S = JSON.parse(JSON.stringify(DEFAULT_STATE)); S.theme = theme; S.started = todayStr();
            Q = null; save(); render(); toast('已重置');
          }
        });
        return;
      }
      if (act === 'fig-zoom') { openFigModal(el); return; }
      if (act === 'pwa-help') { openPwaHelp(); return; }
      if (act === 'pwa-dismiss') { S.pwaTipOff = 1; save(); render(); toast('已收起提示，可在「我的 → 装到 iPhone 主屏幕」再看'); return; }
      if (act === 'export-backup') { openExportModal(); return; }
      if (act === 'pick-import-file') { const fi = document.getElementById('importFile'); if (fi) fi.click(); return; }
      if (act === 'import-backup') { openImportModal(); return; }
      if (act === 'do-import') {
        const ta = document.getElementById('importText');
        const raw = ta ? ta.value : '';
        if (!applyBackupText(raw)) { toast('备份内容格式不对，请检查是否完整粘贴'); }
        return;
      }
      if (act === 'copy-backup') {
        const ta = document.getElementById('exportText');
        if (ta) { ta.select(); try { document.execCommand('copy'); } catch (err) {} }
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(ta ? ta.value : '').then(() => toast('已复制备份文本'), () => toast('已选中文本，可长按复制')); }
        else toast('已选中，可长按复制');
        return;
      }
      if (act === 'about') {
        openModal({
          title: '关于本应用', ok: '知道了', cancel: false,
          text: '『家居工具DIY随身学』面向零基础学习者：' + totalLessons() + ' 节图文课程（工具识别与基本功、电动工具与钻孔切割、家具组装与简易维修、动手做作品）、大量离线矢量图解与 3D/2D 交互演示、' + CALCS.length + ' 个实用计算器、' + (window.DZ_REFS || []).length + ' 张速查表、' + (window.DZ_QUIZ || []).length + ' 道测验题，配 ' + (window.DZ_GLOSSARY || []).length + ' 条五金工具术语与 16 周学习计划。' + '\n\n离线说明：课程、图解、计算器、测验与演示全部离线可用。只有「在线视频」按钮需要联网，会跳转到视频平台的搜索结果页。\n\n装到 iPhone：用 Safari 打开网页 → 分享 → 添加到主屏幕，保持「以 Web 应用打开」。\n\n安全提醒：角磨机、电圆锯、电锤属高风险工具；涉及 220V 插座线路、燃气器具的维修请找持证专业人员。'
        });
        return;
      }
    }
    // 折叠面板
    const accBtn = e.target.closest('.acc > button');
    if (accBtn) { accBtn.parentElement.classList.toggle('open'); }
  });

  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'importFile') {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = function () { const ta = document.getElementById('importText'); if (ta) ta.value = String(rd.result || ''); toast('已读入文件，点「恢复」生效'); };
      rd.readAsText(f);
    }
  });

  // 输入事件：搜索、计算器
  document.addEventListener('input', function (e) {
    const t = e.target;
    if (t.id === 'searchInput') { doSearch(t.value); return; }
    if (t.id === 'glSearch') { renderGlossaryList(); return; }
    if (currentRoute.p === 'calc' && t.closest('#calcForm')) { updateCalc(); }
  });
  document.addEventListener('change', function (e) {
    const t = e.target;
    if (currentRoute.p === 'calc' && t.closest('#calcForm')) {
      if (t.dataset.rerender) {
        CALC_STATE[t.dataset.k] = t.value;
        render(); return;
      }
      updateCalc();
    }
  });

  // 滚动：顶栏边框 + 阅读进度
  window.addEventListener('scroll', function () {
    const top = $('#topbar');
    if (top) top.classList.toggle('scrolled', window.scrollY > 6);
    if (currentRoute.p === 'lesson') updateReadBar();
  }, { passive: true });

  // 弹窗
  function openModal(opt) {
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><h3>' + escapeHtml(opt.title) + '</h3>' +
      '<p style="white-space:pre-line">' + escapeHtml(opt.text || '') + '</p>' + (opt.htmlExtra || '') + '<div class="row">' +
      (opt.cancel === false ? '' : '<button class="btn ghost" data-m="cancel">' + escapeHtml(opt.cancelText || '取消') + '</button>') +
      '<button class="btn' + (opt.danger ? ' danger' : '') + '" data-m="ok">' + escapeHtml(opt.ok || '确定') + '</button></div></div>';
    document.body.appendChild(mask);
    window.__closeModal = () => { if (mask.parentNode) mask.parentNode.removeChild(mask); };
    const close = window.__closeModal;
    mask.addEventListener('click', function (ev) {
      if (ev.target === mask && opt.cancel !== false) { close(); return; }
      const b = ev.target.closest('[data-m]');
      if (!b) return;
      if (b.dataset.m === 'cancel') { close(); return; }
      const r = opt.onOk ? opt.onOk() : undefined;
      if (r !== false) close();
    });
  }

  // 快捷键：Esc 关闭弹窗
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeFigModal(); closeGloss(); const m = $('.modal-mask'); if (m) m.parentNode.removeChild(m); return; }
    if (e.key === 'Enter' || e.key === ' ') {
      const gk = e.target && e.target.closest ? e.target.closest('.gl[data-g]') : null;
      if (gk) { e.preventDefault(); openGloss(gk.dataset.g); }
    }
  });

  // 启动
  if (!location.hash) location.replace('#/home');
  window.addEventListener('hashchange', function () {
    if (parseHash().p !== 'quiz') { /* 离开测验页时保留未完成会话不渲染 */ }
    render();
  });
  if (!S.started) { S.started = todayStr(); save(); }
  render();

  // 离线缓存（PWA）：仅在 http/https 下生效，file:// 直接打开时单文件本身已离线可用
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !window.DZNative) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* ignore */ });
    });
  }

  /* ---------------- 看图放大、视频卡片、备份、PWA 工具 ---------------- */
  function openFigModal(figEl) {
    const svg = figEl.querySelector('svg');
    if (!svg) return;
    const cap = figEl.querySelector('.fig-cap');
    closeFigModal();
    const m = document.createElement('div');
    m.className = 'fig-mask';
    m.id = 'figMask';
    m.innerHTML = '<div class="fm-bar"><span>' + escapeHtml(cap ? cap.textContent.replace('点击放大', '').trim() : '图解放大') + '</span>' +
      '<div><button class="fm-close" data-fz="toggle" style="margin-right:8px">适应宽度</button><button class="fm-close" data-fz="close">关闭</button></div></div>' +
      '<div class="fm-scroll" id="figScroll"></div>';
    const holder = document.createElement('div');
    holder.innerHTML = svg.outerHTML;
    const svgClone = holder.firstElementChild;
    svgClone.removeAttribute('width'); svgClone.removeAttribute('height');
    m.querySelector('#figScroll').appendChild(svgClone);
    m.addEventListener('click', function (ev) {
      if (ev.target === m || ev.target.closest('[data-fz="close"]')) { closeFigModal(); return; }
      const t = ev.target.closest('[data-fz="toggle"]');
      if (t) {
        const sc = m.querySelector('#figScroll');
        const wide = sc.dataset.wide === '1';
        sc.dataset.wide = wide ? '0' : '1';
        sc.querySelector('svg').style.width = wide ? 'min(180vw,960px)' : '100%';
        t.textContent = wide ? '放大看细节' : '适应宽度';
      }
    });
    document.body.appendChild(m);
    document.body.style.overflow = 'hidden';
  }
  function closeFigModal() {
    const m = document.getElementById('figMask');
    if (m && m.parentNode) { m.parentNode.removeChild(m); document.body.style.overflow = ''; }
  }

  function kwUrls(kw) {
    const q = encodeURIComponent(kw);
    return {
      bili: 'https://search.bilibili.com/all?keyword=' + q,
      dy: 'https://www.douyin.com/search/' + q,
      yt: 'https://www.youtube.com/results?search_query=' + q
    };
  }
  function kwBtnsHtml(kw) {
    const u = kwUrls(kw);
    return '<a class="vbtn bili" href="' + u.bili + '" target="_blank" rel="noopener noreferrer" data-vlink="1">B站 ▶</a>' +
      '<a class="vbtn dy" href="' + u.dy + '" target="_blank" rel="noopener noreferrer" data-vlink="1">抖音 ▶</a>' +
      '<a class="vbtn yt" href="' + u.yt + '" target="_blank" rel="noopener noreferrer" data-vlink="1">YouTube ▶</a>';
  }
  function videoBlock(l) {
    const vids = (l && l.videos) || [];
    if (!vids.length) return '';
    return '<section class="vids" id="lessonVideos"><div class="vids-h"><b>📺 在线视频实操</b><span class="vids-tag">需联网打开</span></div>' +
      '<div class="vids-tip">为免链接失效或搬运失真，下面按钮直接跳到各平台<strong>按精选关键词搜索的结果页</strong>，优先挑「播放量大、近两年发布、有完整实操过程」的视频对照本课看。</div>' +
      vids.map(function (kw) {
        return '<div class="vkw-row"><div class="vkw">🔍 ' + escapeHtml(kw) + '</div><div class="vbtns">' + kwBtnsHtml(kw) + '</div></div>';
      }).join('') +
      '<div class="vids-off">当前似乎处于离线状态，请连上网后再点视频链接。图文和演示不受网络影响。</div></section>';
  }
  function updateVidsNet() {
    const off = (typeof navigator.onLine === 'boolean' && !navigator.onLine);
    $$('.vids').forEach(function (el) { el.classList.toggle('no-net', off); });
  }
  window.addEventListener('online', updateVidsNet);
  window.addEventListener('offline', updateVidsNet);
  document.addEventListener('click', function (e) {
    const v = e.target.closest('[data-vlink]');
    if (v && typeof navigator.onLine === 'boolean' && !navigator.onLine) {
      e.preventDefault(); e.stopPropagation();
      toast('当前离线，在线视频需联网后观看');
      return;
    }
    const figSvg = e.target.closest('.ls .fig svg');
    if (figSvg && !e.target.closest('[data-act]')) {
      openFigModal(figSvg.closest('.fig'));
    }
  });

  function pageVideos() {
    const totalKw = TRACKS.reduce(function (s, t) {
      return s + t.lessons.reduce(function (a, l) { return a + ((l.videos || []).length); }, 0);
    }, 0);
    let html = '<div class="pg-head"><a class="back" href="#/home">' + IC.back + ' 返回</a></div>' +
      '<h2 style="margin:6px 0 4px;font-size:20px">🎬 在线视频专题库</h2>' +
      '<p class="calc-desc">共 ' + totalKw + ' 个实操搜索主题，覆盖全部 ' + totalLessons() + ' 课。点按钮跳到 B站 / 抖音 / YouTube 对应搜索结果（需联网），离线时正文与动画照常可用。</p>' +
      '<div class="field" style="margin-bottom:8px"><input type="text" id="videoSearch" placeholder="搜工具或主题，如：电钻、铰链、打孔、打磨…" autocomplete="off" style="width:100%;padding:11px 13px;border-radius:12px;border:1px solid var(--line);background:var(--panel);color:var(--tx);font-size:15px"></div>' +
      '<div id="videoList">' + TRACKS.map(function (t) {
        return '<div class="part-h"><span>' + t.icon + ' ' + escapeHtml(t.name) + '</span><span>· ' + t.lessons.length + ' 课</span></div>' +
          t.lessons.map(function (l) {
            const vids = l.videos || [];
            if (!vids.length) return '';
            const hay = (l.title + ' ' + vids.join(' ')).toLowerCase();
            return '<div class="vids vitem" data-hay="' + escapeHtml(hay) + '" style="margin:10px 0">' +
              '<div class="vids-h"><b>' + escapeHtml(l.title) + '</b><a href="#/lesson/' + l.id + '" style="font-size:12px;color:var(--acc);text-decoration:none">看图文 ›</a></div>' +
              vids.map(function (kw) {
                return '<div class="vkw-row"><div class="vkw">🔍 ' + escapeHtml(kw) + '</div><div class="vbtns">' + kwBtnsHtml(kw) + '</div></div>';
              }).join('') + '</div>';
          }).join('');
      }).join('') + '</div>';
    return html;
  }
  function filterVideos(q) {
    q = String(q || '').trim().toLowerCase();
    $$('#videoList .vitem').forEach(function (el) {
      el.style.display = (!q || (el.dataset.hay || '').indexOf(q) >= 0) ? '' : 'none';
    });
  }

  function isStandalone() {
    return (window.navigator.standalone === true) || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  }
  function pwaTipHtml() {
    if (isStandalone() || S.pwaTipOff) return '';
    const ua = navigator.userAgent || '';
    const isIos = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (!isIos && location.protocol !== 'https:' && location.hostname !== '127.0.0.1' && location.hostname !== 'localhost') return '';
    const msg = isIos
      ? '用 Safari 点底部「分享」→「添加到主屏幕」（保持「以 Web 应用打开」），图标会出现在桌面，断网也能学。'
      : '用浏览器菜单选择「添加到主屏幕 / 安装应用」，即可像普通 App 一样全屏打开。';
    return '<div class="pwa-tip"><b>📲 装到手机桌面，像普通 App 一样点开</b><p>' + msg + '</p><div class="row"><button class="btn sm soft" data-act="pwa-help">查看图文步骤</button><button class="btn sm ghost" data-act="pwa-dismiss">知道了</button></div></div>';
  }
  function openPwaHelp() {
    openModal({
      title: '怎么装到 iPhone 主屏幕？', ok: '我知道了', cancel: false,
      text: '1. 用 iPhone 自带 Safari 打开本应用所在的 https:// 网址（不要用微信内置浏览器直接装）。\n2. 等页面加载完，点屏幕底部的「分享」按钮（方框向上箭头）。\n3. 在弹出的列表里往下划，找到「添加到主屏幕」（没看到就点「编辑操作」把它加出来）。\n4. 保持「以 Web 应用打开」开启，点右上角「添加」。\n\n之后桌面会出现「家居DIY」图标：\n· 点图标直接全屏打开，没有浏览器地址栏；\n· 首次缓存完成后，没网也能看全部课程、图解和交互动画；\n· 只有「在线视频」按钮需要联网，会自动跳去 Safari 打开视频平台。\n\n注意：主屏幕图标和 Safari 浏览器里的学习进度是分开存储的，建议添加完图标后一直从图标进入。进度可到「我的 → 数据备份」里导出备份。\n\n安卓手机：用 Chrome 打开网址 → 右上角菜单 →「安装应用 / 添加到主屏幕」。'
    });
  }

  function makeBackup() {
    return JSON.stringify({ app: 'diy-tools-xuetang', v: 1, at: new Date().toISOString(), state: S }, null, 2);
  }
  function openExportModal() {
    const json = makeBackup();
    openModal({
      title: '导出学习进度备份', ok: '保存/分享文件', cancelText: '关闭',
      text: '点「保存/分享文件」在 iPhone 上会调出系统分享面板，可存到「文件」或发给自己；也可直接复制备份文本粘贴到备忘录/微信文件传输助手。',
      htmlExtra: '<textarea id="exportText" readonly style="width:100%;height:130px;margin:8px 0;border-radius:10px;background:var(--panel2);color:var(--tx);border:1px solid var(--line);font-size:12px;padding:8px">' + escapeHtml(json) + '</textarea><div class="row" style="margin-bottom:6px"><button class="btn sm ghost" data-act="copy-backup">复制备份文本</button></div>',
      onOk: function () {
        try {
          const blob = new Blob([json], { type: 'application/json' });
          const file = new File([blob], 'diy-backup-' + todayStr() + '.json', { type: 'application/json' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], title: '家居DIY学习备份' }).catch(function () {});
          } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = 'diy-backup-' + todayStr() + '.json';
            document.body.appendChild(a); a.click(); document.body.removeChild(a);
            setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
          }
          toast('已生成备份文件');
        } catch (e) { toast('当前环境不支持直接下载，请用「复制备份文本」'); }
      }
    });
  }
  function applyBackupText(raw) {
    try {
      const obj = JSON.parse(String(raw || '').trim());
      const st = obj && obj.state ? obj.state : obj;
      if (!st || typeof st !== 'object' || !st.done) return false;
      S = Object.assign({}, JSON.parse(JSON.stringify(DEFAULT_STATE)), st);
      S.theme = S.theme === 'light' ? 'light' : 'dark';
      save(); render();
      toast('✓ 已从备份恢复学习进度');
      return true;
    } catch (e) { return false; }
  }
  function openImportModal() {
    openModal({
      title: '从备份恢复进度', ok: '恢复', danger: true, cancelText: '取消',
      text: '把之前导出的备份文字完整粘贴到下面框里，或点「选文件」读取 .json 备份。恢复会覆盖当前进度，建议先导出一次当前进度。',
      htmlExtra: '<textarea id="importText" placeholder="粘贴备份 JSON 文本…" style="width:100%;height:130px;margin:8px 0;border-radius:10px;background:var(--panel2);color:var(--tx);border:1px solid var(--line);font-size:12px;padding:8px"></textarea><input type="file" id="importFile" accept=".json,application/json,text/plain" style="display:none"><button class="btn sm ghost" data-act="pick-import-file" type="button" style="margin-bottom:6px">从手机文件里选备份文件</button>',
      onOk: function () {
        const ta = document.getElementById('importText');
        if (!applyBackupText(ta ? ta.value : '')) { toast('备份内容格式不对，请检查是否完整粘贴'); return false; }
        return true;
      }
    });
  }

  // 申请持久化存储（iOS 对主屏 Web App 有较高概率批准），降低数据被清理概率
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(function () {});
  }

  // 暴露给调试
  window.__DZ = { get state() { return S; }, CALCS: CALCS, render: render };
})();
