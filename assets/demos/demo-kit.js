/* ============================================================
 * demo-kit.js · 交互动画演示框架（离线、无依赖，仅用全局 THREE）
 * 职责：注册演示、生成卡片外壳与控件、按需渲染调度、可见性/暂停、
 *       3D→2D→文字 三级回退、状态缓存、主题刷新、3D/2D 通用小工具。
 * 暴露：window.DZ_DEMOS（供 app.js 调用）与 window.DZ_KIT（供 demos-*.js 使用）
 * ============================================================ */
(function () {
  'use strict';

  var REG = Object.create(null);      // lessonId -> def
  var CACHE = Object.create(null);    // demoId -> state（仅内存，不写 localStorage）
  var active = [];                    // 当前挂载的演示实例
  var glSupport = null;
  var tweens = [];
  var tweenRaf = 0;
  var uid = 0;

  /* ---------------- 数值与格式 ---------------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function num(v, digits) {
    if (v == null || !isFinite(v)) return '—';
    if (v === 0) return '0';
    var a = Math.abs(v);
    var d = digits == null ? 3 : digits;
    if (a >= 1e6 || a < 1e-4) return v.toExponential(Math.max(0, d - 1)).replace('e+', 'e');
    var s = String(+v.toPrecision(d));
    return s;
  }
  var SI_STEPS = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  function si(v, unit, digits) {
    if (v == null || !isFinite(v)) return '—';
    var a = Math.abs(v);
    if (a === 0) return '0 ' + (unit || '');
    var step = SI_STEPS[SI_STEPS.length - 1];
    for (var i = 0; i < SI_STEPS.length; i++) {
      if (a >= SI_STEPS[i][0] * 0.9995) { step = SI_STEPS[i]; break; }
    }
    return num(v / step[0], digits == null ? 3 : digits) + ' ' + step[1] + (unit || '');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clone(o) {
    if (o == null || typeof o !== 'object') return o;
    return JSON.parse(JSON.stringify(o));
  }

  function palette() {
    var cs = getComputedStyle(document.body);
    function g(n, fb) { var v = cs.getPropertyValue(n).trim(); return v || fb; }
    return {
      bg: g('--bg', '#0a1120'), panel: g('--panel', '#111d33'), panel2: g('--panel2', '#182740'), panel3: g('--panel3', '#0d1729'),
      tx: g('--tx', '#e8eefc'), tx2: g('--tx2', '#c3d0e6'), mut: g('--mut', '#8ea3c4'),
      acc: g('--acc', '#2fd6bd'), amber: g('--amber', '#ffb454'), danger: g('--danger', '#ff6f6f'),
      ok: g('--ok', '#41d98b'), blue: g('--blue', '#6aa8ff'),
      line: g('--line', 'rgba(148,180,255,.15)'), line2: g('--line2', 'rgba(148,180,255,.26)'),
      code: g('--code-bg', '#0a1322'), light: document.body.classList.contains('light') || document.body.dataset.theme === 'light'
    };
  }

  function detectGL() {
    if (window.DZ_FORCE_2D) return false;
    if (glSupport !== null) return glSupport;
    try {
      var c = document.createElement('canvas');
      var gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
      glSupport = !!gl;
      if (gl && gl.getExtension) { var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); }
    } catch (e) { glSupport = false; }
    return glSupport;
  }

  /* ---------------- 通用 2D 绘图工具 ---------------- */
  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
    g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
    g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
    g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.closePath();
  }
  function arrow2D(g, x1, y1, x2, y2, color, lw, head) {
    var a = Math.atan2(y2 - y1, x2 - x1);
    var hd = head || 7;
    g.save(); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = lw || 1.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - Math.cos(a) * hd * 0.6, y2 - Math.sin(a) * hd * 0.6); g.stroke();
    g.beginPath(); g.moveTo(x2, y2);
    g.lineTo(x2 - hd * Math.cos(a - 0.42), y2 - hd * Math.sin(a - 0.42));
    g.lineTo(x2 - hd * Math.cos(a + 0.42), y2 - hd * Math.sin(a + 0.42));
    g.closePath(); g.fill(); g.restore();
  }
  function niceTicks(min, max, count) {
    var span = max - min;
    if (!(span > 0)) return [min];
    var step = Math.pow(10, Math.floor(Math.log10(span / Math.max(1, count))));
    var err = span / count / step;
    if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
    var out = [], v = Math.ceil(min / step - 1e-9) * step;
    for (; v <= max + step * 1e-6; v += step) out.push(+v.toFixed(10));
    return out;
  }
  function withAlpha(hex, a) {
    if (!hex) return 'rgba(128,128,128,' + a + ')';
    var h = String(hex).trim();
    if (h[0] === '#') {
      if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
      var n = parseInt(h.slice(1), 16);
      return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    var m = h.match(/rgba?\(([^)]+)\)/);
    if (m) { var p = m[1].split(',').map(function (s) { return s.trim(); }); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; }
    return h;
  }

  /* 2D 坐标图：支持多条曲线、标记点、横纵参考线、阴影区间 */
  function plot(g, o) {
    var x = o.x, y = o.y, w = o.w, h = o.h;
    var pad = o.pad || { l: 38, r: 8, t: o.ylabel ? 15 : 9, b: o.xlabel ? 26 : 18 };
    var px = x + pad.l, py = y + pad.t, pw = Math.max(10, w - pad.l - pad.r), ph = Math.max(10, h - pad.t - pad.b);
    var pal = o.pal || palette();
    var xmin = o.xmin, xmax = o.xmax, ymin = o.ymin, ymax = o.ymax;
    var logx = !!o.logx;
    var tx = function (v) { return logx ? px + (Math.log(Math.max(v, 1e-30) / xmin) / Math.log(xmax / xmin)) * pw : px + ((v - xmin) / (xmax - xmin)) * pw; };
    var ty = function (v) { return py + ph - ((v - ymin) / (ymax - ymin)) * ph; };
    var fsz = o.font || 9.5;
    var mono = o.mono ? 'var(--mono), ' : '';
    g.save();
    rr(g, x, y, w, h, 8); g.fillStyle = withAlpha(pal.panel3, 0.72); g.fill();
    g.strokeStyle = pal.line; g.lineWidth = 1; g.stroke();
    // 网格与刻度
    var xt = o.xticks || (logx ? [xmin, Math.sqrt(xmin * xmax), xmax] : niceTicks(xmin, xmax, Math.max(2, Math.floor(pw / 46))));
    var yt = o.yticks || niceTicks(ymin, ymax, Math.max(2, Math.floor(ph / 24)));
    g.font = fsz + 'px ' + mono + '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    g.textBaseline = 'middle';
    g.lineWidth = 1;
    for (var i = 0; i < yt.length; i++) {
      var yy = ty(yt[i]);
      if (yy < py - 0.5 || yy > py + ph + 0.5) continue;
      g.strokeStyle = withAlpha(pal.line2, 0.35);
      g.beginPath(); g.moveTo(px, yy); g.lineTo(px + pw, yy); g.stroke();
      g.fillStyle = pal.mut; g.textAlign = 'right';
      g.fillText(o.fmtY ? o.fmtY(yt[i]) : num(yt[i], 3), px - 4, yy);
    }
    for (var j = 0; j < xt.length; j++) {
      var xx = tx(xt[j]);
      if (xx < px - 0.5 || xx > px + pw + 0.5) continue;
      g.strokeStyle = withAlpha(pal.line2, 0.22);
      g.beginPath(); g.moveTo(xx, py); g.lineTo(xx, py + ph); g.stroke();
      g.fillStyle = pal.mut; g.textAlign = 'center';
      g.fillText(o.fmtX ? o.fmtX(xt[j]) : num(xt[j], 3), xx, py + ph + 7.5);
    }
    // 坐标轴
    g.strokeStyle = pal.line2; g.lineWidth = 1;
    g.beginPath(); g.moveTo(px, py); g.lineTo(px, py + ph); g.lineTo(px + pw, py + ph); g.stroke();
    if (o.xlabel) { g.fillStyle = pal.mut; g.font = (fsz - 0.5) + 'px ' + mono + '-apple-system, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.xlabel, px + pw / 2, py + ph + (o.pad && o.pad.b ? o.pad.b - 5 : 18)); g.font = fsz + 'px ' + mono + '-apple-system, sans-serif'; }
    if (o.ylabel) { g.fillStyle = pal.mut; g.font = (fsz - 0.5) + 'px ' + mono + '-apple-system, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(o.ylabel, px, y + 1); g.textBaseline = 'middle'; g.font = fsz + 'px ' + mono + '-apple-system, sans-serif'; }

    g.beginPath(); g.rect(px, py, pw, ph); g.clip();
    // 阴影区间
    (o.bands || []).forEach(function (b) {
      var a = clamp(tx(b.x0), px, px + pw), bx = clamp(tx(b.x1), px, px + pw);
      g.fillStyle = b.color; g.fillRect(Math.min(a, bx), py, Math.abs(bx - a), ph);
    });
    // 参考线
    (o.hlines || []).forEach(function (l) {
      var yy = ty(l.y); g.save(); g.strokeStyle = l.color || pal.mut; g.lineWidth = l.w || 1; g.setLineDash(l.dash || [3, 3]);
      g.beginPath(); g.moveTo(px, yy); g.lineTo(px + pw, yy); g.stroke(); g.restore();
      if (l.label) { g.fillStyle = l.color || pal.mut; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.font = (fsz - 0.5) + 'px ' + mono + '-apple-system, sans-serif'; g.fillText(l.label, px + 3, yy - 1); g.textBaseline = 'middle'; g.font = fsz + 'px ' + mono + '-apple-system, sans-serif'; }
    });
    (o.vlines || []).forEach(function (l) {
      var xx = tx(l.x); g.save(); g.strokeStyle = l.color || pal.mut; g.lineWidth = l.w || 1; g.setLineDash(l.dash || [3, 3]);
      g.beginPath(); g.moveTo(xx, py); g.lineTo(xx, py + ph); g.stroke(); g.restore();
      if (l.label) { g.fillStyle = l.color || pal.mut; g.textAlign = l.align || 'left'; g.textBaseline = 'top'; g.fillText(l.label, xx + (l.align === 'right' ? -3 : 3), py + 2); }
    });
    // 曲线
    (o.series || []).forEach(function (s) {
      if (!s.fn) return;
      g.save();
      g.strokeStyle = s.color || pal.acc; g.lineWidth = s.w || 1.8; g.lineJoin = 'round'; g.lineCap = 'round';
      if (s.dash) g.setLineDash(s.dash);
      g.beginPath();
      var n = s.n || 140, started = false;
      for (var k = 0; k <= n; k++) {
        var u = k / n;
        var xv = logx ? xmin * Math.pow(xmax / xmin, u) : xmin + (xmax - xmin) * u;
        var yv = s.fn(xv);
        if (yv == null || !isFinite(yv)) { started = false; continue; }
        var cx = tx(xv), cy = ty(yv);
        if (!started) { g.moveTo(cx, cy); started = true; } else g.lineTo(cx, cy);
      }
      g.stroke(); g.restore();
    });
    // 标记点
    (o.markers || []).forEach(function (m) {
      var cx = tx(m.x), cy = ty(m.y);
      g.save();
      g.fillStyle = m.color || pal.acc;
      g.beginPath(); g.arc(cx, cy, m.r || 4.2, 0, Math.PI * 2); g.fill();
      if (m.ring !== false) { g.strokeStyle = pal.panel; g.lineWidth = 1.6; g.stroke(); }
      if (m.label) {
        g.font = 'bold ' + (fsz + 0.5) + 'px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        g.textAlign = m.align || 'left'; g.textBaseline = 'middle';
        var lx = cx + (m.align === 'right' ? -(m.dx || 7) : (m.dx || 7)), ly = cy + (m.dy || 0);
        var tw = g.measureText(m.label).width;
        var bx = m.align === 'right' ? lx - tw - 4 : lx - 3;
        g.fillStyle = withAlpha(pal.panel, 0.82); rr(g, bx, ly - 8, tw + 7, 16, 5); g.fill();
        g.fillStyle = m.labelColor || m.color || pal.acc; g.fillText(m.label, lx, ly + 0.5);
      }
      g.restore();
    });
    g.restore();
    return { px: px, py: py, pw: pw, ph: ph, tx: tx, ty: ty };
  }

  /* ---------------- 3D 小工具（供 demos-*.js 使用） ---------------- */
  function makeRenderer(ctx) {
    if (!window.THREE) throw new Error('THREE missing');
    var r = new window.THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'default' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    var sz = ctx.size();
    r.setSize(sz.w, sz.h, false);
    r.outputColorSpace = window.THREE.SRGBColorSpace;
    r.setClearColor(0x000000, 0);
    if (r.domElement) {
      r.domElement.className = 'demo-gl';
      r.domElement.setAttribute('aria-hidden', 'true');
      var wave = ctx.stage.querySelector('.demo-wave');
      if (wave) ctx.stage.insertBefore(r.domElement, wave); else ctx.stage.appendChild(r.domElement);
      r.domElement.style.touchAction = '';
    }
    ctx._renderer = r;
    ctx.canvas = r.domElement;
    return r;
  }
  function disposeObject(root) {
    if (!root || !root.traverse) return;
    root.traverse(function (o) {
      if (o.geometry && o.geometry.dispose) o.geometry.dispose();
      if (o.material) {
        var ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach(function (m) {
          if (!m) return;
          if (m.map && m.map.dispose && m.map.isCanvasTexture) m.map.dispose();
          if (m.dispose) m.dispose();
        });
      }
    });
  }
  function disposeRenderer(renderer) {
    if (!renderer || renderer.__dzDisposed) return;
    renderer.__dzDisposed = true;
    try { renderer.dispose(); } catch (e) { /* ignore */ }
    try {
      var gl = renderer.getContext && renderer.getContext();
      var ext = gl && gl.getExtension && gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    } catch (e) { /* ignore */ }
    var el = renderer.domElement;
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }
  function makeOrbit(ctx, camera, target, opts) {
    opts = opts || {};
    var T = window.THREE;
    var c = new T.OrbitControls(camera, ctx.canvas);
    c.target.set(target[0], target[1], target[2]);
    c.enableDamping = false; c.enablePan = false;
    c.rotateSpeed = opts.rotateSpeed || 0.8; c.zoomSpeed = 0.8;
    c.minDistance = opts.minDistance || 2.2; c.maxDistance = opts.maxDistance || 14;
    c.minPolarAngle = opts.minPolar !== undefined ? opts.minPolar : 0.18;
    c.maxPolarAngle = opts.maxPolar !== undefined ? opts.maxPolar : Math.PI * 0.62;
    c.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_ROTATE };
    c.mouseButtons = { LEFT: T.MOUSE.ROTATE, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE };
    c.enableRotate = opts.rotate !== false;
    c.update();
    c.addEventListener('change', function () { ctx.requestRender(); });
    return c;
  }
  /* 文字标签精灵：自动按文字宽度生成 CanvasTexture；可 set() 更新 */
  function makeLabel(text, opts) {
    opts = opts || {};
    var T = window.THREE;
    var fontPx = opts.fontPx || 46;
    var cv = document.createElement('canvas');
    var g = cv.getContext('2d');
    var mat = new T.SpriteMaterial({ map: null, transparent: true, depthTest: opts.depthTest !== false, depthWrite: false });
    var sprite = new T.Sprite(mat);
    sprite.renderOrder = 10;
    var tex = null;
    function draw(t, color) {
      var f = (opts.weight || 'bold') + ' ' + fontPx + 'px -apple-system, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif';
      g.font = f;
      var tw = Math.ceil(g.measureText(t).width), padX = 16;
      cv.width = Math.max(8, tw + padX * 2); cv.height = fontPx + 20;
      g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.clearRect(0, 0, cv.width, cv.height);
      if (opts.bg) { g.fillStyle = opts.bg; rr(g, 1, 1, cv.width - 2, cv.height - 2, 12); g.fill(); }
      g.fillStyle = color || opts.color || '#e8eefc';
      g.fillText(t, cv.width / 2, cv.height / 2 + 2);
      // 重新创建 CanvasTexture，确保画布尺寸变化后一定重新上传显存
      var nt = new T.CanvasTexture(cv);
      nt.colorSpace = T.SRGBColorSpace;
      nt.minFilter = T.LinearFilter; nt.magFilter = T.LinearFilter;
      nt.generateMipmaps = false;
      var old = tex; tex = nt;
      mat.map = nt; mat.needsUpdate = true;
      if (old) old.dispose();
      var h = opts.height || 0.3;
      sprite.scale.set(h * cv.width / cv.height, h, 1);
    }
    draw(text, opts.color);
    return {
      sprite: sprite, material: mat,
      get texture() { return tex; },
      set: function (t, color) { draw(t, color || opts.color); },
      dispose: function () { if (tex) tex.dispose(); mat.dispose(); }
    };
  }
  /* 创建一个会自清理的标签，挂在 parent 下并返回标签对象 */
  function label(text, opts, parent) {
    var l = makeLabel(text, opts);
    if (parent) parent.add(l.sprite);
    return l;
  }
  /* 灯泡状光晕贴图 */
  function glowTexture() {
    var T = window.THREE;
    var cv = document.createElement('canvas'); cv.width = cv.height = 128;
    var g = cv.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,255,255,.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    var tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }
  function makeGlow(color, opacity, scale) {
    var T = window.THREE;
    var mat = new T.SpriteMaterial({ map: glowTexture(), color: color, transparent: true, opacity: opacity == null ? 0.6 : opacity, blending: T.AdditiveBlending, depthWrite: false });
    var sp = new T.Sprite(mat);
    var s = scale || 1; sp.scale.set(s, s, 1);
    return sp;
  }
  /* 沿折线/曲线按 u∈[0,1) 取点，用于 2D 电荷流动 */
  function polyPoint(pts, u) {
    // pts: [[x,y],...]  (不闭合则自动循环)
    var n = pts.length, total = 0, segs = [];
    for (var i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % n];
      var d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      segs.push(d); total += d;
    }
    var target = ((u % 1) + 1) % 1 * total;
    for (var j = 0; j < n; j++) {
      if (target <= segs[j] || j === n - 1) {
        var t = segs[j] ? target / segs[j] : 0;
        var p = pts[j], q = pts[(j + 1) % n];
        return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      }
      target -= segs[j];
    }
    return pts[0];
  }

  var KIT = {
    clamp: clamp, lerp: lerp, num: num, si: si, withAlpha: withAlpha, niceTicks: niceTicks,
    rr: rr, arrow2D: arrow2D, plot: plot, polyPoint: polyPoint,
    makeRenderer: makeRenderer, disposeObject: disposeObject, disposeRenderer: disposeRenderer,
    makeOrbit: makeOrbit, makeLabel: makeLabel, label: label, makeGlow: makeGlow, glowTexture: glowTexture,
    palette: palette
  };

  /* ---------------- 演示注册 ---------------- */
  function register(lessonId, def) {
    if (!lessonId || !def || !def.build) throw new Error('DZ_DEMOS.register: 需要 lessonId 与 def.build');
    def.lessonId = lessonId;
    def.id = def.id || (lessonId + '-demo');
    def.kind = def.kind || '3d';
    REG[lessonId] = def;
    return API;
  }

  /* ---------------- 控件 ---------------- */
  function fmtControl(c, v) {
    if (c.fmt) return c.fmt(v);
    return c.unit ? si(v, c.unit) : num(v, 4);
  }
  function slidersSync(e, c) {
    var s = e.state, el = c.__input, v = s[c.key];
    if (!el) return;
    if (c.log) {
      var lo = Math.min(c.min, v), hi = Math.max(c.max, v);
      var t = 1000 * Math.log(v / lo) / Math.log(hi / lo);
      el.value = String(clamp(isFinite(t) ? t : 0, 0, 1000));
    } else {
      var lo2 = Math.min(c.min, v), hi2 = Math.max(c.max, v);
      el.min = String(lo2); el.max = String(hi2); el.value = String(v);
    }
    if (c.__val) c.__val.textContent = fmtControl(c, v);
  }
  function controlSync(e, c) {
    var s = e.state;
    if (c.type === 'slider') slidersSync(e, c);
    else if (c.type === 'segmented' && c.__btns) {
      c.__btns.forEach(function (b) { b.classList.toggle('on', String(b.dataset.v) === String(s[c.key])); b.setAttribute('aria-checked', String(b.dataset.v) === String(s[c.key])); });
    }
  }
  function setControl(e, key, value) {
    var c = e.controlsByKey[key];
    if (!c) return;
    e.state[key] = value;
    controlSync(e, c);
  }
  function buildControls(e, def) {
    var host = e.card.querySelector('.demo-controls');
    var state = e.state;
    e.controlsByKey = Object.create(null);
    (def.controls || []).forEach(function (c) {
      var wrap = document.createElement('div');
      if (c.type === 'slider') {
        wrap.className = 'demo-ctl';
        wrap.innerHTML = '<div class="ctl-top"><label>' + esc(c.label) + '</label><span class="ctl-val"></span></div>';
        var lab = wrap.querySelector('label'); lab.htmlFor = 'dzc-' + (++uid);
        var inp = document.createElement('input');
        inp.type = 'range'; inp.id = lab.htmlFor; inp.setAttribute('aria-label', c.label);
        if (c.log) { inp.min = '0'; inp.max = '1000'; inp.step = '1'; }
        else { inp.min = String(c.min); inp.max = String(c.max); inp.step = String(c.step || ((c.max - c.min) / 100)); }
        c.__input = inp; c.__val = wrap.querySelector('.ctl-val');
        e.controlsByKey[c.key] = c;
        slidersSync(e, c);
        inp.addEventListener('input', function () {
          var v;
          if (c.log) {
            var t = +inp.value / 1000, v0 = state[c.key];
            var lo = Math.min(c.min, state[c.key]), hi = Math.max(c.max, state[c.key]); // 以当前范围为基数（预设超界时保持连续）
            v = c.min * Math.pow(c.max / c.min, t);
            v = +v.toPrecision(3);
          } else {
            v = +inp.value;
          }
          state[c.key] = v;
          if (c.__val) c.__val.textContent = fmtControl(c, v);
          onChange(e, c.key);
        });
        wrap.appendChild(inp);
      } else if (c.type === 'segmented') {
        wrap.className = 'demo-ctl demo-seg';
        wrap.innerHTML = '<span class="ctl-lab">' + esc(c.label || '') + '</span><div class="seg" role="radiogroup" aria-label="' + esc(c.label || '') + '"></div>';
        var seg = wrap.querySelector('.seg');
        c.__btns = [];
        (c.options || []).forEach(function (o) {
          var val = Array.isArray(o) ? o[0] : o.v, text = Array.isArray(o) ? o[1] : o.label;
          var b = document.createElement('button');
          b.type = 'button'; b.textContent = text; b.dataset.v = String(val);
          b.setAttribute('role', 'radio');
          b.addEventListener('click', function () {
            if (String(state[c.key]) === String(val)) return;
            state[c.key] = val; controlSync(e, c); onChange(e, c.key);
          });
          seg.appendChild(b); c.__btns.push(b);
        });
        e.controlsByKey[c.key] = c;
        controlSync(e, c);
      } else if (c.type === 'presets') {
        wrap.className = 'demo-ctl demo-presets';
        wrap.innerHTML = '<span class="ctl-lab">' + esc(c.label || '快速场景') + '</span><div class="preset-row"></div>';
        var row = wrap.querySelector('.preset-row');
        (c.options || []).forEach(function (o) {
          var text = Array.isArray(o) ? o[0] : o.label, obj = Array.isArray(o) ? o[1] : o.v;
          var b = document.createElement('button');
          b.type = 'button'; b.textContent = text;
          b.addEventListener('click', function () { applyPreset(e, obj || {}); });
          row.appendChild(b);
        });
      } else return;
      host.appendChild(wrap);
    });
  }
  function applyPreset(e, obj) {
    // 数值滑块做 260ms 补间；其它控件直接生效
    var numeric = [], immediate = [];
    Object.keys(obj).forEach(function (k) {
      var c = e.controlsByKey[k];
      if (c && c.type === 'slider' && typeof obj[k] === 'number' && typeof e.state[k] === 'number') numeric.push(k);
      else immediate.push(k);
    });
    immediate.forEach(function (k) {
      e.state[k] = clone(obj[k]);
      var c = e.controlsByKey[k]; if (c) controlSync(e, c);
      onChange(e, k);
    });
    if (numeric.length) {
      var from = {}, to = {};
      numeric.forEach(function (k) { from[k] = e.state[k]; to[k] = obj[k]; });
      tweens.push({ e: e, from: from, to: to, keys: numeric, t0: 0, dur: 280 });
      if (!tweenRaf) tweenRaf = requestAnimationFrame(tickTweens);
    }
  }
  function tickTweens(ts) {
    tweenRaf = 0;
    var live = [];
    for (var i = 0; i < tweens.length; i++) {
      var tw = tweens[i];
      if (tw.e.dead) continue;
      if (!tw.t0) tw.t0 = ts;
      var p = clamp((ts - tw.t0) / tw.dur, 0, 1);
      var k = 1 - Math.pow(1 - p, 3);
      tw.keys.forEach(function (key) {
        var c = tw.e.controlsByKey[key];
        var v = tw.from[key] + (tw.to[key] - tw.from[key]) * k;
        if (c && c.log) v = Math.exp(Math.log(tw.from[key]) + (Math.log(tw.to[key]) - Math.log(tw.from[key])) * k);
        tw.e.state[key] = p >= 1 ? tw.to[key] : v;
        if (c) controlSync(tw.e, c);
        onChange(tw.e, key);
      });
      if (p < 1) live.push(tw);
    }
    tweens = live;
    if (tweens.length) tweenRaf = requestAnimationFrame(tickTweens);
  }
  function stopTweens(e) {
    tweens = tweens.filter(function (tw) { return !e || tw.e !== e; });
  }

  /* ---------------- 调度器 ---------------- */
  function schedule(e) {
    e.want = true;
    if (e.dead || e.raf) return;
    if (!e.visible || document.hidden) return;
    e.raf = requestAnimationFrame(function (ts) { step(e, ts); });
  }
  function step(e, ts) {
    e.raf = 0;
    if (e.dead) return;
    if (!e.visible || document.hidden) { e.cont = true; return; }
    var dt = Math.min(0.05, Math.max(0, (ts - (e.last || ts)) / 1000));
    e.last = ts;
    var more = false;
    if (e.inst && e.inst.frame) {
      try { more = !!e.inst.frame(dt, ts / 1000, e.paused); }
      catch (err) { console.warn('[DZ_DEMOS] frame error:', err); more = false; }
    }
    e.cont = more;
    if (more) {
      e.raf = requestAnimationFrame(function (t) { step(e, t); });
    } else { e.last = 0; }
  }
  function onChange(e, key) {
    if (e.dead || !e.inst || !e.inst.update) return;
    try { e.inst.update(e.state, key); } catch (err) { console.warn('[DZ_DEMOS] update error:', err); }
    schedule(e);
  }
  function onVisibility() {
    active.forEach(function (e) {
      if (e.dead) return;
      if (document.hidden) { if (e.raf) { cancelAnimationFrame(e.raf); e.raf = 0; e.last = 0; } }
      else if (e.cont || e.want) { e.last = 0; schedule(e); }
    });
  }
  document.addEventListener('visibilitychange', onVisibility);

  /* ---------------- 卡片与挂载 ---------------- */
  function defaultsOf(def) {
    var s = {};
    (def.controls || []).forEach(function (c) {
      if (!c.key) return;
      if (c.type === 'slider' || c.type === 'segmented') s[c.key] = c.value;
    });
    Object.keys(def.state || {}).forEach(function (k) { if (!(k in s)) s[k] = clone(def.state[k]); });
    return s;
  }
  function loadState(def) {
    var d = defaultsOf(def), cached = CACHE[def.id];
    if (cached) Object.keys(d).forEach(function (k) { if (k in cached) d[k] = clone(cached[k]); });
    else if (def.state) Object.keys(def.state).forEach(function (k) { if (!(k in d)) d[k] = clone(def.state[k]); });
    return d;
  }
  function readoutSpecs(def) {
    return (def.readouts || []).map(function (r) {
      return typeof r === 'string' ? { k: r, label: r } : { k: r.k, label: r.label || r.k };
    });
  }
  function buildReadouts(e, def) {
    var host = e.card.querySelector('.demo-readouts');
    e.ro = Object.create(null);
    readoutSpecs(def).forEach(function (r) {
      var d = document.createElement('div');
      d.className = 'dro'; d.dataset.k = r.k;
      d.innerHTML = '<i>' + esc(r.label) + '</i><b>—</b>';
      host.appendChild(d); e.ro[r.k] = d;
    });
  }
  function setReadout(e, key, text, tone) {
    var d = e.ro && e.ro[key];
    if (!d) return;
    d.querySelector('b').textContent = text == null ? '—' : String(text);
    if (tone) d.dataset.tone = tone; else delete d.dataset.tone;
  }
  function stepsHtml(def) {
    var steps = def.steps || [];
    var html = '';
    if (steps.length) html += '<ol>' + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    if (def.text) html += def.text;
    return html || '<p>拖动下方滑块或点按预设，观察读数变化。</p>';
  }

  function build2D(e, def) {
    var T = window.THREE;
    // 只移除画布，保留角标 .demo-badge
    e.stage.querySelectorAll('canvas').forEach(function (n) { n.parentNode.removeChild(n); });
    var cv = document.createElement('canvas');
    cv.className = 'demo-cv';
    cv.setAttribute('aria-label', '交互动画画布（2D 简版）');
    e.stage.appendChild(cv);
    var g = cv.getContext('2d');
    if (!g) throw new Error('2D canvas unavailable');
    e.cv2d = cv;
    e.ctx.canvas = cv; e.ctx.ctx2d = g; e.ctx.use2D = true; e.ctx.drawWave = null; e.mode = '2d';
    e.ctx.clear2D = function () {
      var sz = e.ctx.size();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (cv.width !== Math.round(sz.w * dpr) || cv.height !== Math.round(sz.h * dpr)) { cv.width = Math.round(sz.w * dpr); cv.height = Math.round(sz.h * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, sz.w, sz.h);
      return { g: g, w: sz.w, h: sz.h, pal: e.pal };
    };
    var inst = def.build(e.ctx);
    if (!inst || typeof inst.update !== 'function') throw new Error('2D build returned invalid instance');
    return inst;
  }

  function mount(viewEl, lessonId) {
    unmountAll();
    var def = REG[lessonId];
    if (!def) return false;
    var body = viewEl.querySelector('#lessonBody');
    var foot = viewEl.querySelector('.reader-foot');
    if (!body || !foot || !foot.parentNode) return false;

    var card = document.createElement('section');
    card.className = 'demo-card'; card.dataset.demoId = def.id; card.id = 'demo-' + def.id;
    card.innerHTML =
      '<header class="demo-head"><div class="demo-title"><span aria-hidden="true">' + (def.emoji || '🧪') + '</span><span>交互动画 · ' + esc(def.title) + '</span></div>' +
      '<div class="demo-acts"><button type="button" class="demo-hbtn" data-d="reset">重置</button><button type="button" class="demo-hbtn" data-d="pause">暂停</button><button type="button" class="demo-hbtn" data-d="full">全屏</button></div></header>' +
      '<div class="demo-goal"><b>学习目标</b>' + esc(def.goal) + '</div>' +
      '<div class="demo-stage"><div class="demo-badge">3D</div></div>' +
      (def.safety ? '<div class="demo-safety">' + esc(def.safety) + '</div>' : '') +
      '<div class="demo-readouts"></div>' +
      '<div class="demo-controls"></div>' +
      (def.hint ? '<div class="demo-hint"><b>试试</b>' + esc(def.hint) + '</div>' : '') +
      '<details class="demo-text"><summary>文字版说明（不依赖 3D）</summary><div class="demo-text-body">' + stepsHtml(def) + '</div></details>';
    foot.parentNode.insertBefore(card, foot);

    // 课程标题下的锚点徽标
    var brief = viewEl.querySelector('.reader-brief');
    if (brief && brief.parentNode) {
      var anchor = document.createElement('button');
      anchor.type = 'button'; anchor.className = 'demo-anchor';
      anchor.innerHTML = '<span>🧪 本课含交互动画 · ' + esc(def.title) + '</span><span class="da-go">去看 ↓</span>';
      anchor.addEventListener('click', function () { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      brief.parentNode.insertBefore(anchor, brief.nextSibling);
    }

    var entry = {
      def: def, card: card, stage: card.querySelector('.demo-stage'), badge: card.querySelector('.demo-badge'),
      state: loadState(def), paused: false, dead: false, visible: true, raf: 0, last: 0, cont: false, want: false, pal: palette()
    };
    active.push(entry);
    if (def.height) entry.stage.style.height = Math.max(180, def.height | 0) + 'px';
    buildReadouts(entry, def);
    buildControls(entry, def);
    entry.ctx = {
      stage: entry.stage, canvas: null, ctx2d: null, use2D: false, mode: '3d',
      palette: entry.pal, def: def,
      size: function () { return { w: Math.max(1, entry.stage.clientWidth), h: Math.max(1, entry.stage.clientHeight) }; },
      setReadout: function (k, t, tone) { setReadout(entry, k, t, tone); },
      setControl: function (k, v) { setControl(entry, k, v); },
      requestRender: function () { schedule(entry); },
      isPaused: function () { return entry.paused; },
      clear2D: function () { return null; },
      drawWave: null,
      setBadge: function (text, cls) { entry.badge.textContent = text; entry.badge.className = 'demo-badge' + (cls ? ' ' + cls : ''); }
    };
    entry.state = entry.state;
    entry.controlsByKey = entry.controlsByKey || {};

    // 控件事件引用 entry
    card.querySelector('.demo-head').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-d]'); if (!b) return;
      var d = b.dataset.d;
      if (d === 'reset') resetEntry(entry);
      else if (d === 'pause') togglePause(entry, b);
      else if (d === 'full') toggleFull(entry, b);
    });
    entry.onKey = function (ev) {
      if (ev.key === 'Escape' && card.classList.contains('demo-fs')) { toggleFull(entry, card.querySelector('[data-d="full"]')); }
    };
    document.addEventListener('keydown', entry.onKey, true);

    // 主题刷新（外部可调用；app 里通过 remount 实现）
    // 尺寸监听
    entry.onResize = function () { resizeEntry(entry); };
    window.addEventListener('resize', entry.onResize);
    window.addEventListener('orientationchange', entry.onResize);
    if (window.ResizeObserver) {
      entry.resizeObs = new ResizeObserver(function () { resizeEntry(entry); });
      entry.resizeObs.observe(entry.stage);
    }

    initEntry(entry);
    return true;
  }

  function resetEntry(e) {
    stopTweens(e);
    var old = e.state;
    var fresh = defaultsOf(e.def);
    e.state = fresh;
    Object.keys(e.controlsByKey).forEach(function (k) { controlSync(e, e.controlsByKey[k]); });
    setPaused(e, false);
    if (e.inst && e.inst.update) {
      try { e.inst.update(e.state, 'reset'); } catch (err) { console.warn('[DZ_DEMOS] reset error:', err); }
    }
    schedule(e);
  }
  function setPaused(e, p) {
    e.paused = !!p;
    var btn = e.card.querySelector('[data-d="pause"]');
    if (btn) { btn.textContent = e.paused ? '继续' : '暂停'; btn.setAttribute('aria-pressed', String(e.paused)); }
    if (!e.paused) { e.last = 0; schedule(e); }
  }
  function togglePause(e, btn) { setPaused(e, !e.paused); }
  function toggleFull(e, btn) {
    var on = e.card.classList.toggle('demo-fs');
    document.body.classList.toggle('demo-fs-on', on);
    if (btn) btn.textContent = on ? '退出' : '全屏';
    setTimeout(function () { resizeEntry(e); if (e.inst && e.inst.setSize) { var s = e.ctx.size(); try { e.inst.setSize(s.w, s.h); } catch (err) { /* ignore */ } } schedule(e); }, 30);
    setTimeout(function () { resizeEntry(e); if (e.inst && e.inst.setSize) { var s = e.ctx.size(); try { e.inst.setSize(s.w, s.h); } catch (err) { /* ignore */ } } schedule(e); }, 260);
  }
  function resizeEntry(e) {
    if (e.dead) return;
    var sz = e.ctx.size();
    if (sz.w === e.lastW && sz.h === e.lastH) return;
    e.lastW = sz.w; e.lastH = sz.h;
    if (e.renderer) {
      e.renderer.setSize(sz.w, sz.h, false);
      if (e.inst && e.inst.setSize) { try { e.inst.setSize(sz.w, sz.h); } catch (err) { /* ignore */ } }
    } else if (e.cv2d) {
      // 2D 画布在 clear2D 中按需重设尺寸
    }
    schedule(e);
  }

  /* 初始化：3D → 2D → 文字 三级回退 */
  function initEntry(e) {
    var def = e.def;
    var want3D = def.kind !== '2d' && def.kind !== 'dom';
    // DOM 交互（如诊断流程），不使用画布
    if (def.kind === 'dom') {
      e.mode = 'dom'; e.ctx.mode = 'dom'; e.ctx.use2D = true;
      e.badge.textContent = def.badge || '交互'; e.badge.className = 'demo-badge is-dom';
      try {
        var idm = def.build(e.ctx);
        if (idm) { e.inst = idm; if (idm.update) idm.update(e.state, 'init'); }
      } catch (err) {
        console.warn('[DZ_DEMOS] dom build failed:', err);
        textFallback(e, err);
        return;
      }
      attachObserver(e);
      return;
    }
    // 3D 尝试（渲染器由演示在 build 中通过 K.makeRenderer(ctx) 创建并登记到 ctx._renderer）
    if (want3D && detectGL()) {
      try {
        e.mode = '3d'; e.ctx.mode = '3d'; e.ctx.use2D = false; e.ctx._renderer = null;
        e.badge.textContent = '3D'; e.badge.className = 'demo-badge is-3d';
        if (def.wave) {
          var wc = document.createElement('canvas');
          wc.className = 'demo-wave'; wc.style.height = (def.wave | 0) + 'px';
          e.stage.appendChild(wc);
          e.waveCv = wc;
          e.ctx.drawWave = function (fn) {
            var w = wc.clientWidth || 300, h = def.wave | 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
            if (wc.width !== Math.round(w * dpr) || wc.height !== Math.round(h * dpr)) { wc.width = Math.round(w * dpr); wc.height = Math.round(h * dpr); }
            var g = wc.getContext('2d'); if (!g) return;
            g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
            fn(g, w, h, e.pal);
          };
        }
        var inst = def.build(e.ctx);
        if (!inst) throw new Error('empty instance');
        if (!e.ctx._renderer) throw new Error('3D demo did not create a renderer');
        e.inst = inst;
        e.renderer = e.ctx._renderer;
        e.rendererCanvas = e.renderer.domElement;
        var sz0 = e.ctx.size(); e.lastW = sz0.w; e.lastH = sz0.h;
        if (inst.update) inst.update(e.state, 'init');
        attachObserver(e);
        schedule(e);
        return;
      } catch (err) {
        window.__dzErr = ('3D ' + e.def.id + ': ' + ((err && err.stack) || err));
        console.warn('[DZ_DEMOS] 3D init failed, fallback to 2D:', err && err.message || err);
        cleanupPartial3D(e);
      }
    }
    // 2D 尝试
    try {
      e.ctx.mode = '2d';
      var inst2 = build2D(e, def);
      e.inst = inst2; e.renderer = null;
      e.badge.textContent = def.kind === '2d' ? '2D 交互' : '2D 简版';
      e.badge.className = 'demo-badge is-2d';
      var s = e.ctx.size(); e.lastW = s.w; e.lastH = s.h;
      inst2.update(e.state, 'init');
      attachObserver(e);
      schedule(e);
    } catch (err2) {
      if (!window.__dzErr) window.__dzErr = ('2D ' + e.def.id + ': ' + ((err2 && err2.stack) || err2));
      console.warn('[DZ_DEMOS] 2D init failed, text fallback:', err2 && err2.message || err2);
      textFallback(e, err2);
    }
  }
  function cleanupPartial3D(e) {
    if (e.inst && e.inst.dispose) { try { e.inst.dispose(); } catch (err) { /* ignore */ } }
    e.inst = null;
    if (e.ctx && e.ctx._renderer) { try { disposeRenderer(e.ctx._renderer); } catch (err) { /* ignore */ } e.ctx._renderer = null; }
    if (e.renderer) { try { disposeRenderer(e.renderer); } catch (err) { /* ignore */ } e.renderer = null; }
    e.rendererCanvas = null;
    e.stage.querySelectorAll('canvas').forEach(function (n) { n.parentNode.removeChild(n); });
    e.waveCv = null;
    if (e.ctx) e.ctx.drawWave = null;
  }
  function textFallback(e, err) {
    e.mode = 'text'; e.inst = null;
    var def = e.def;
    var badge = e.badge;
    badge.textContent = '文字版'; badge.className = 'demo-badge is-text';
    e.stage.innerHTML = '';
    e.stage.appendChild(badge);
    var box = document.createElement('div');
    box.innerHTML = '<div class="demo-fallback-text"><b style="color:var(--acc)">当前设备无法运行图形演示，已切换为文字版。</b> ' +
      '请按下面步骤在纸上画图或配合正文理解：</div><div class="demo-fallback-steps">' + stepsHtml(def) + '</div>';
    while (box.firstChild) e.stage.appendChild(box.firstChild);
    e.stage.classList.add('is-text-fallback');
    if (err) console.warn('[DZ_DEMOS] fallback reason:', err && err.message || err);
  }
  function def_badgeText(e) { return '文字版'; }
  function attachObserver(e) {
    if (!window.IntersectionObserver) { e.visible = true; return; }
    e.visObs = new IntersectionObserver(function (ents) {
      var v = ents[0] && ents[0].isIntersecting;
      if (v === e.visible) return;
      e.visible = !!v;
      if (e.visible) { e.last = 0; if (e.cont || e.want) schedule(e); }
      else if (e.raf) { cancelAnimationFrame(e.raf); e.raf = 0; e.last = 0; }
    }, { threshold: 0.01 });
    e.visObs.observe(e.stage);
  }

  function teardown(e) {
    if (!e || e.dead) return;
    e.dead = true;
    if (e.raf) cancelAnimationFrame(e.raf);
    if (e.visObs) e.visObs.disconnect();
    if (e.resizeObs) e.resizeObs.disconnect();
    window.removeEventListener('resize', e.onResize);
    window.removeEventListener('orientationchange', e.onResize);
    document.removeEventListener('keydown', e.onKey, true);
    stopTweens(e);
    if (e.inst && e.inst.dispose) { try { e.inst.dispose(); } catch (err) { console.warn('[DZ_DEMOS] dispose error:', err); } }
    if (e.renderer) { try { disposeRenderer(e.renderer); } catch (err) { /* ignore */ } }
    e.renderer = null;
    if (e.ctx) e.ctx._renderer = null;
    if (e.stage) e.stage.innerHTML = '';
    if (e.card && e.card.classList.contains('demo-fs')) document.body.classList.remove('demo-fs-on');
    try { CACHE[e.def.id] = clone(e.state); } catch (err) { /* ignore */ }
  }
  function unmountAll() {
    tweens = [];
    if (tweenRaf) { cancelAnimationFrame(tweenRaf); tweenRaf = 0; }
    active.slice().forEach(teardown);
    active.length = 0;
    document.body.classList.remove('demo-fs-on');
  }
  function refreshTheme() {
    active.forEach(function (e) {
      if (e.dead) return;
      e.pal = palette(); e.ctx.palette = e.pal;
      if (e.inst && e.inst.setTheme) { try { e.inst.setTheme(e.pal); } catch (err) { /* ignore */ } }
      schedule(e);
    });
  }
  function stats() {
    return {
      active: active.length,
      mode: active[0] ? active[0].mode : null,
      badge: active[0] ? active[0].badge.textContent : null,
      cached: Object.keys(CACHE).length,
      gl: detectGL(),
      raf: active.filter(function (e) { return !!e.raf; }).length
    };
  }
  function list() {
    var out = [];
    Object.keys(REG).forEach(function (k) { out.push({ lessonId: k, id: REG[k].id, kind: REG[k].kind, title: REG[k].title }); });
    return out;
  }

  var API = {
    version: 1,
    register: register, has: function (lessonId) { return !!REG[lessonId]; },
    mount: mount, unmountAll: unmountAll, refreshTheme: refreshTheme, stats: stats, list: list,
    _reg: REG, _cache: CACHE, _active: active
  };
  window.DZ_DEMOS = API;
  window.DZ_KIT = KIT;
})();
