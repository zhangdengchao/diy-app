/* ============================================================
 * demos-3d-a.js · 第一批 7 个 3D 交互动画演示
 * 绑定课程：t09, t10, t07, p01, p07, p09, f02
 * 说明：只使用本地 three.bundle.min.js 中导出的基础几何体类；
 *       若设备无 WebGL 或 3D 初始化失败，自动走内部 2D 原理简图回退。
 * ============================================================ */
(function () {
  'use strict';
  var D = window.DZ_DEMOS, K = window.DZ_KIT;
  if (!D || !K) return;
  var T = window.THREE;
  var C_WARN = '#ff7474', C_OK = '#4ad48f', C_ACC = '#ff9f43', C_BLUE = '#74a9ff', C_MUT = '#a89786';

  /* ---------- 通用 3D 小工具 ---------- */
  function mat(color, opts) {
    var o = { color: color, roughness: 0.55, metalness: 0.2 };
    if (opts) for (var k in opts) o[k] = opts[k];
    return new T.MeshStandardMaterial(o);
  }
  function box(w, h, d, color, x, y, z, parent) {
    var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(color));
    if (x !== undefined) m.position.set(x, y, z);
    (parent || null) && parent.add(m);
    return m;
  }
  function cyl(rt, rb, h, color, seg, x, y, z, parent) {
    var m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 32), mat(color, { metalness: 0.35, roughness: 0.4 }));
    if (x !== undefined) m.position.set(x, y, z);
    (parent || null) && parent.add(m);
    return m;
  }
  function edgesOf(mesh, color, opacity) {
    var eg = new T.EdgesGeometry(mesh.geometry);
    var el = new T.LineSegments(eg, new T.LineBasicMaterial({ color: color || 0x000000, transparent: true, opacity: opacity || 0.28 }));
    mesh.add(el);
    return el;
  }
  function addArrow(parent, color, ox, oy, oz, dx, dy, dz, len, r) {
    var g = new T.Group();
    var L = len || 1, rad = r || 0.045;
    var shaftLen = Math.max(0.05, L * 0.72);
    var s = new T.Mesh(new T.CylinderGeometry(rad, rad, shaftLen, 12), mat(color, { metalness: 0.05 }));
    s.position.y = shaftLen / 2; g.add(s);
    var hd = new T.Mesh(new T.ConeGeometry(rad * 2.6, Math.max(0.1, L - shaftLen), 16), mat(color, { metalness: 0.05 }));
    hd.position.y = shaftLen + (L - shaftLen) / 2; g.add(hd);
    setArrow(g, ox, oy, oz, dx, dy, dz, L);
    parent.add(g);
    return g;
  }
  var UP = null;
  function setArrow(g, ox, oy, oz, dx, dy, dz, L) {
    if (!UP) UP = new T.Vector3(0, 1, 0);
    var d = new T.Vector3(dx, dy, dz);
    var dl = d.length() || 1;
    d.divideScalar(dl);
    g.position.set(ox, oy, oz);
    g.quaternion.setFromUnitVectors(UP, d);
    g.visible = L > 0.02;
    g.scale.set(1, Math.max(0.02, L) / 1, 1);
  }
  function setArrowVec(g, ox, oy, oz, dx, dy, dz, len, r) {
    if (!UP) UP = new T.Vector3(0, 1, 0);
    var d = new T.Vector3(dx, dy, dz);
    var dl = d.length() || 1;
    d.divideScalar(dl);
    g.position.set(ox, oy, oz);
    g.quaternion.setFromUnitVectors(UP, d);
    g.visible = len > 0.02;
    // 修改子网格长度：轴占 0.72，头占剩余
    var L = Math.max(0.05, len);
    var s = g.children[0], hd = g.children[1];
    var shaftLen = L * 0.72;
    s.scale.set(1, shaftLen / s.geometry.parameters.height, 1);
    s.position.y = shaftLen / 2;
    var hLen = L - shaftLen;
    hd.scale.set(1, Math.max(0.06, hLen) / hd.geometry.parameters.height, 1);
    hd.position.y = shaftLen + hLen / 2;
  }
  function label(parent, text, x, y, z, opts) {
    opts = opts || {};
    if (opts.color === undefined) opts.color = '#f4ece2';
    if (opts.bg === undefined) opts.bg = 'rgba(24,19,15,.85)';
    if (opts.height === undefined) opts.height = 0.26;
    var l = K.label(text, opts, parent);
    l.sprite.position.set(x, y, z);
    return l;
  }
  function basicScene(ctx, camPos, target) {
    var r = K.makeRenderer(ctx);
    var scene = new T.Scene();
    var sz = ctx.size();
    var camera = new T.PerspectiveCamera(38, sz.w / sz.h, 0.05, 80);
    camera.position.set(camPos[0], camPos[1], camPos[2]);
    var hemi = new T.HemisphereLight(0xffffff, 0x3a2f24, 1.15);
    scene.add(hemi);
    var dir = new T.DirectionalLight(0xfff2df, 1.5);
    dir.position.set(5, 9, 6);
    scene.add(dir);
    var dir2 = new T.DirectionalLight(0x9fc4ff, 0.55);
    dir2.position.set(-6, 3, -4);
    scene.add(dir2);
    var orbit = K.makeOrbit(ctx, camera, target || [0, 0, 0], { minDistance: 2.2, maxDistance: 18 });
    // 简洁地面参考网格（用 LineSegments 自制，兼容任意子集）
    var pts = [];
    var span = 8, step = 1;
    for (var i = -span; i <= span; i += step) {
      pts.push(-span, -2.2, i, span, -2.2, i);
      pts.push(i, -2.2, -span, i, -2.2, span);
    }
    var bg = new T.BufferGeometry();
    bg.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    var floorLines = new T.LineSegments(bg, new T.LineBasicMaterial({ color: 0x8a7a66, transparent: true, opacity: 0.14 }));
    floorLines.position.y = (target && target[1] !== undefined) ? (target[1] - 2.2) : 0;
    scene.add(floorLines);
    return { r: r, scene: scene, camera: camera, orbit: orbit, labels: [] };
  }
  function finish3D(b, updateFn, frameFn, extraDispose) {
    var labels = b.labels || [];
    return {
      update: function (s, key) {
        updateFn(s, key);
        b.r.render(b.scene, b.camera);
      },
      frame: function (dt, t, paused) {
        var more = frameFn ? frameFn(dt, t, paused) : false;
        b.r.render(b.scene, b.camera);
        return !!more && !paused;
      },
      setSize: function (w, h) {
        b.camera.aspect = w / Math.max(1, h);
        b.camera.updateProjectionMatrix();
        b.r.setSize(w, h, false);
        b.r.render(b.scene, b.camera);
      },
      setTheme: function () { b.r.render(b.scene, b.camera); },
      dispose: function () {
        try { b.orbit.dispose(); } catch (e) {}
        labels.forEach(function (l) { try { l.dispose(); } catch (e) {} });
        K.disposeObject(b.scene);
        if (extraDispose) { try { extraDispose(); } catch (e) {} }
      }
    };
  }

  /* 2D 原理简图回退（供无 WebGL 环境使用） */
  function fallback2D(ctx, title, drawFn) {
    function render() {
      var o = ctx.clear2D(); if (!o) return;
      var g = o.g, w = o.w, h = o.h, pal = o.pal;
      K.rr(g, 14, 12, w - 28, h - 24, 12);
      g.fillStyle = K.withAlpha(pal.panel, 0.9); g.fill();
      g.strokeStyle = pal.line2; g.stroke();
      g.fillStyle = pal.acc; g.font = 'bold 13px -apple-system, "PingFang SC", sans-serif';
      g.textAlign = 'left'; g.textBaseline = 'top';
      g.fillText('原理示意（2D 回退）：' + title, 24, 22);
      drawFn(g, w, h, pal, ctx._lastState || {});
    }
    return {
      update: function (s) { ctx._lastState = s; if (ctx._upd2D) ctx._upd2D(s); render(); },
      frame: function () { render(); return false; },
      setSize: function () { render(); },
      setTheme: function () { render(); },
      dispose: function () {}
    };
  }

  /* ============================================================
   * 1. t09 · 批头槽型匹配与 cam-out
   * ============================================================ */
  D.register('t09', {
    emoji: '🔩', kind: '3d', title: '批头槽型匹配与打滑（cam-out）', height: 290,
    goal: '分清 PH（十字）、PZ（米字）、内六角与梅花批头的几何差异，理解为什么型号错配会瞬间顶出来打滑。',
    hint: '把「批头槽型」与「螺丝槽型」选成不同（如 PH 批头拧 PZ 米字螺丝），或把尺寸号数拉开，观察批头被顶起打滑。',
    safety: '演示为原理放大模型；实际拧螺丝请戴护目镜，打滑飞出的金属屑同样伤眼。',
    controls: [
      { key: 'bitType', type: 'segmented', label: '批头槽型', value: 'ph', options: [['ph', '十字 PH'], ['pz', '米字 PZ'], ['hex', '内六角 H'], ['torx', '梅花 T']] },
      { key: 'screwType', type: 'segmented', label: '螺丝槽型', value: 'pz', options: [['ph', 'PH 十字螺丝'], ['pz', 'PZ 米字螺丝'], ['hex', 'H 内六角螺丝'], ['torx', 'T 梅花螺丝']] },
      { key: 'size', type: 'slider', label: '批头号数 vs 螺丝号数比例', min: 1, max: 3, step: 1, value: 2, fmt: function (v) { return '批头号 ' + v + ' 号'; } }
    ],
    readouts: [
      { k: 'match', label: '槽型匹配结果' },
      { k: 'seat', label: '插入深度状态' },
      { k: 'area', label: '有效接触面积（估算）' },
      { k: 'risk', label: '打滑（cam-out）风险' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '批头与螺丝槽底接触示意', function (g, w, h, pal, s) {
          var cx = w * 0.5, cy = h * 0.56;
          g.save();
          g.strokeStyle = pal.tx2; g.lineWidth = 16;
          g.beginPath(); g.arc(cx, cy, 46, 0, Math.PI * 2); g.stroke();
          // 画十字槽
          g.strokeStyle = pal.panel3; g.lineWidth = 12;
          g.beginPath(); g.moveTo(cx - 38, cy); g.lineTo(cx + 38, cy); g.moveTo(cx, cy - 38); g.lineTo(cx, cy + 38); g.stroke();
          if (s.screwType === 'pz' || (s.screwType === undefined && s.bitType === 'pz')) {
            g.strokeStyle = pal.tx2; g.lineWidth = 5;
            for (var i = 0; i < 4; i++) {
              var a = Math.PI / 4 + i * Math.PI / 2;
              g.beginPath(); g.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14); g.lineTo(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42); g.stroke();
            }
          }
          g.restore();
          g.fillStyle = pal.tx; g.font = '13px sans-serif'; g.textAlign = 'center';
          g.fillText('批头 ' + (s.bitType || 'ph').toUpperCase() + ' → 螺丝 ' + (s.screwType || 'ph').toUpperCase(), cx, h - 36);
        });
      }
      var b = basicScene(ctx, [3.6, 4.2, 5.4], [0, 0.4, 0]);
      b.labels = [];
      var root = new T.Group(); b.scene.add(root);
      b.labels.push(label(root, '批头（上方）', -1.6, 2.1, 0));
      b.labels.push(label(root, '螺丝头（下方）', -1.6, -0.7, 0));

      // 螺丝主体与头
      var screwGroup = new T.Group(); root.add(screwGroup);
      cyl(0.55, 0.55, 0.55, '#b8c4d0', 32, 0, -0.65, 0, screwGroup);
      cyl(0.32, 0.32, 1.3, '#8c99a8', 24, 0, -1.5, 0, screwGroup);
      var slotsGroup = new T.Group(); screwGroup.add(slotsGroup);
      var slotMat = mat('#232a33', { metalness: 0.1, roughness: 0.9 });

      // 批头组
      var bitGroup = new T.Group(); root.add(bitGroup);
      var bitHolder = new T.Group(); bitGroup.add(bitHolder);
      cyl(0.24, 0.24, 1.6, '#cfd8e3', 6, 0, 1.65, 0, bitGroup); // 六角柄
      cyl(0.31, 0.31, 0.35, '#d99a3b', 24, 0, 1.05, 0, bitGroup); // 磁吸颈环
      var tipGroup = new T.Group(); bitGroup.add(tipGroup);
      var tipMat = mat('#9fb0c2', { metalness: 0.65, roughness: 0.3 });

      // 发光告警环
      var glow = K.makeGlow(0xff5252, 0.85, 2.0);
      glow.position.set(0, 0, 0); glow.visible = false; root.add(glow);

      var cur = { type: 'ph', size: 2 }, tgt = { type: 'ph', size: 2, screw: 'ph' };

      function clearGroup(g) {
        while (g.children.length) {
          var ch = g.children.pop();
          K.disposeObject(ch);
        }
      }
      function buildCross(g, barW, armLen, y, matUse, extra45) {
        for (var i = 0; i < 2; i++) {
          var m = new T.Mesh(new T.BoxGeometry(armLen, 0.5, barW), matUse);
          m.position.y = y; m.rotation.y = i * Math.PI / 2;
          g.add(m);
        }
        if (extra45) {
          for (var j = 0; j < 4; j++) {
            var a = Math.PI / 4 + j * Math.PI / 2;
            var r = new T.Mesh(new T.BoxGeometry(armLen * 0.82, 0.32, barW * 0.42), matUse);
            r.position.set(Math.cos(a) * armLen * 0.22, y + 0.02, Math.sin(a) * armLen * 0.22);
            r.rotation.y = -a;
            g.add(r);
          }
        }
      }
      function rebuildGeometry() {
        clearGroup(slotsGroup);
        clearGroup(tipGroup);
        // 螺丝槽（深色凹槽置于头表面）
        var st = tgt.screw;
        var dark = slotMat;
        if (st === 'ph') {
          buildCross(slotsGroup, 0.17, 0.92, -0.38, dark, false);
        } else if (st === 'pz') {
          buildCross(slotsGroup, 0.16, 0.92, -0.38, dark, true);
        } else if (st === 'hex') {
          var hex = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.08, 6), dark);
          hex.position.y = -0.365; slotsGroup.add(hex);
        } else {
          buildCross(slotsGroup, 0.14, 0.82, -0.38, dark, false);
          var r45 = new T.Mesh(new T.BoxGeometry(0.72, 0.08, 0.12), dark);
          r45.position.y = -0.38; r45.rotation.y = Math.PI / 4; slotsGroup.add(r45);
          var r45b = r45.clone(); r45b.rotation.y = -Math.PI / 4; slotsGroup.add(r45b);
        }
        // 批头尖端
        var bt = cur.type;
        if (bt === 'ph') {
          buildCross(tipGroup, 0.145, 0.80, -0.2, tipMat, false);
          var cone = new T.Mesh(new T.ConeGeometry(0.30, 0.5, 24), tipMat);
          cone.rotation.x = Math.PI; cone.position.y = 0.06; tipGroup.add(cone);
        } else if (bt === 'pz') {
          buildCross(tipGroup, 0.135, 0.80, -0.2, tipMat, true);
          var cone2 = new T.Mesh(new T.ConeGeometry(0.30, 0.46, 24), tipMat);
          cone2.rotation.x = Math.PI; cone2.position.y = 0.08; tipGroup.add(cone2);
        } else if (bt === 'hex') {
          var hh = new T.Mesh(new T.CylinderGeometry(0.31, 0.31, 0.62, 6), tipMat);
          hh.position.y = -0.12; tipGroup.add(hh);
        } else {
          buildCross(tipGroup, 0.13, 0.76, -0.18, tipMat, false);
          var s1 = new T.Mesh(new T.BoxGeometry(0.66, 0.46, 0.11), tipMat);
          s1.position.y = -0.18; s1.rotation.y = Math.PI / 3; tipGroup.add(s1);
          var s2 = s1.clone(); s2.rotation.y = -Math.PI / 3; tipGroup.add(s2);
        }
      }

      var smoothY = 0.3, shake = 0;
      function update(s, key) {
        var st = s.screwType || 'ph';
        var bt = s.bitType || 'ph';
        var sz = s.size || 2;
        if (bt !== cur.type || st !== tgt.screw) {
          cur.type = bt; tgt.screw = st; tgt.size = sz;
          rebuildGeometry();
        }
        tgt.size = sz;
        var typeOK = bt === st;
        var screwScale = sz === 1 ? 0.72 : (sz === 2 ? 1.0 : 1.32);
        screwGroup.scale.set(screwScale, 1, screwScale);
        // 理想落座位置：bitGroup 中心下移使 tip 插入槽内
        var tipLen = 0.62 * (sz === 1 ? 0.72 : 1);
        var seatY = -0.42 + tipLen * 0.5; // 槽中心对应批头尖端组中心
        // bitGroup 原点即 bit 旋转中心，tipGroup 原点在 y=0 附近，调整让尖端落入槽底
        var baseY = 0.42;
        if (!typeOK) baseY = 0.88;
        else if (sz !== st_sizeRef(st)) baseY = 0.66; // 由下面尺寸差替代
        // 尺寸匹配度：批头号与螺丝号固定映射（PH2 配 M4~M5 近似 2 号最匹配）
        var sizeDiff = Math.abs(sz - (st === 'ph' || st === 'pz' ? 2 : 2));
        if (typeOK && sizeDiff === 1) baseY = 0.62;
        if (typeOK && sizeDiff >= 2) baseY = 0.86;
        var perfect = typeOK && sizeDiff === 0;
        var mLabel, seatTxt, area, risk, tone1, toneRisk;
        if (perfect) {
          mLabel = '✅ 槽型 + 尺寸完全匹配'; seatTxt = '插到底，贴合紧密';
          area = bt === 'torx' ? '约 92%（6 面咬合）' : (bt === 'hex' ? '约 90%（6 面）' : (bt === 'pz' ? '约 88%（8 棱面）' : '约 80%（4 棱面）'));
          risk = '低 · 正常传递扭矩'; tone1 = 'ok'; toneRisk = 'ok';
        } else if (typeOK && sizeDiff === 1) {
          mLabel = '⚠️ 类型对、号数偏小/偏大'; seatTxt = '插不到底，只咬上半截';
          area = '约 35%（边缘硬撑）'; risk = '中偏高 · 批头尖易崩角'; tone1 = 'warn'; toneRisk = 'warn';
        } else {
          var nameMap = { ph: 'PH 十字', pz: 'PZ 米字', hex: 'H 内六角', torx: 'T 梅花' };
          mLabel = '❌ 槽型错配：' + nameMap[bt] + ' 拧 ' + nameMap[st];
          seatTxt = '架空被顶在槽口上'; area = st === 'pz' || bt === 'pz' ? '不足 15%' : '不足 20%';
          risk = '极高 · 一用力就 cam-out 顶飞'; tone1 = 'danger'; toneRisk = 'danger';
        }
        ctx.setReadout('match', mLabel, tone1);
        ctx.setReadout('seat', seatTxt, perfect ? 'ok' : 'warn');
        ctx.setReadout('area', area);
        ctx.setReadout('risk', risk, toneRisk);
        ctx._perfect = perfect;
        ctx._baseY = baseY;
      }
      function st_sizeRef() { return 2; }

      return finish3D(b, update, function (dt, t, paused) {
        var targetY = ctx._baseY || 0.6;
        smoothY += (targetY - smoothY) * Math.min(1, dt * 12);
        if (!ctx._perfect && !paused) {
          shake = Math.sin(t * 34) * 0.075 + Math.cos(t * 21) * 0.035;
          bitGroup.rotation.z = Math.sin(t * 27) * 0.14;
          bitGroup.rotation.y += dt * 3.2; // 打滑空转
          glow.visible = Math.sin(t * 18) > 0;
        } else {
          shake = 0; bitGroup.rotation.z *= 0.85; glow.visible = false;
        }
        bitGroup.position.set(shake, smoothY, 0);
        return true;
      });
    }
  });

  /* ============================================================
   * 2. t10 · 扳手力矩臂与螺母对边
   * ============================================================ */
  D.register('t10', {
    emoji: '🔧', kind: '3d', title: '扳手力矩臂与螺母对边匹配', height: 290,
    goal: '直观看到扭矩 T = 力 F × 力臂 L，理解为什么螺母对边 s 差一点就会拧圆角，而接长套管会成倍放大扭矩。',
    hint: '固定手推力不变，把力臂从 100mm 拉到 450mm 看扭矩翻几倍；再看对边 13mm 的螺母被 14mm 扳手口套上有多松。',
    controls: [
      { key: 'arm', type: 'slider', label: '扳手有效力臂 L', min: 100, max: 450, step: 10, value: 200, fmt: function (v) { return v + ' mm'; } },
      { key: 'force', type: 'slider', label: '手上推力 F', min: 10, max: 300, step: 5, value: 80, fmt: function (v) { return v + ' N'; } },
      { key: 'wsize', type: 'slider', label: '扳手开口尺寸（对螺母对边）', min: 8, max: 24, step: 1, value: 13, fmt: function (v) { return v + ' mm 口'; } },
      { key: 'turn', type: 'slider', label: '扳转角度演示', min: -60, max: 60, step: 5, value: 0, fmt: function (v) { return v + '°'; } }
    ],
    readouts: [
      { k: 'af', label: '螺母对边 s（M8 为 13mm）' },
      { k: 'fit', label: '扳手与螺母配合' },
      { k: 'torque', label: '施加扭矩 T = F×L' },
      { k: 'preload', label: '螺杆预紧力（粗估）' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '力臂越长越省力（T=F×L）', function (g, w, h, pal, s) {
          var px = 50, py = h * 0.65;
          g.strokeStyle = pal.tx2; g.lineWidth = 10; g.lineCap = 'round';
          g.beginPath(); g.moveTo(px, py); g.lineTo(w - 50, py); g.stroke();
          g.fillStyle = pal.amber; g.beginPath(); g.arc(px, py, 18, 0, Math.PI * 2); g.fill();
          K.arrow2D(g, w - 50, py - 70, w - 50, py - 10, pal.danger, 3);
          g.fillStyle = pal.tx; g.font = '12px sans-serif';
          g.fillText('L = ' + (s.arm || 200) + ' mm', w * 0.45, py + 22);
        });
      }
      var b = basicScene(ctx, [0, 6.2, 7.5], [0.6, -0.2, 0]);
      b.labels = [];
      var root = new T.Group(); b.scene.add(root);
      // 被固定的工件底板
      var basePlate = box(5.6, 0.25, 4.2, '#4b3a2a', 0, -0.7, 0, root); edgesOf(basePlate, 0xff9f43, 0.35);
      // 螺栓杆与六角螺母
      var boltGroup = new T.Group(); root.add(boltGroup);
      cyl(0.32, 0.32, 1.5, '#8e9aa8', 20, 0, -0.1, 0, boltGroup);
      var nut = cyl(0.85, 0.85, 0.5, '#c4cedb', 6, 0, 0.25, 0, boltGroup);
      var washer = cyl(1.05, 1.05, 0.06, '#9aa6b4', 32, 0, -0.52, 0, boltGroup);

      // 扳手组（原点在螺母中心）
      var wrenchGroup = new T.Group(); root.add(wrenchGroup);
      var handle = box(3.4, 0.14, 0.34, '#d5dee9', 1.95, 0.32, 0, wrenchGroup); edgesOf(handle, 0x333333, 0.4);
      // 开口钳头（用三块围成 U 口，右侧开口朝 +X 或螺母中心？扳手开口套住螺母：U 形开口从手柄方向套入螺母）
      var headGroup = new T.Group(); wrenchGroup.add(headGroup);
      var topJaw = box(0.85, 0.18, 0.3, '#d5dee9', 0, 0.32, 0, headGroup);
      var botJaw = box(0.85, 0.18, 0.3, '#d5dee9', 0, 0.32, 0, headGroup);
      var backWeb = box(0.25, 0.18, 1.4, '#d5dee9', 0.5, 0.32, 0, headGroup);
      var fArrow = addArrow(root, 0xff5252, 0, 0, 0, 0, -1, 0, 1.4, 0.06);
      b.labels.push(label(root, '推力 F（垂直于力臂）', 0, 0, 0, { height: 0.24, color: '#ff8484' }));
      var lblTorque = label(root, '', 1.5, -0.35, 1.6, { height: 0.28, color: '#ffb454' });
      b.labels.push(lblTorque);

      function update(s) {
        var armScale = s.arm / 100; // 100mm -> 1.1 场景单位
        var armLen = 1.05 * armScale;
        var sNut = 13; // 以 M8 (13mm 对边) 为基准模型螺母
        var hexR = 0.85; // 外接圆半径
        // 六角螺母对边 = sqrt(3)*R，按 wsize/13 缩放六角螺母对边演示更直观：固定螺母 s=13，改变扳手口
        var gap = (s.wsize - sNut) / 13; // 相对旷量比例
        var halfIn = (hexR * Math.sqrt(3) / 2) * (1 + gap * 2.2); // 视觉夸张展示旷量
        var halfOut = halfIn + 0.3;
        // 钳头沿 X 方向包住螺母：手柄从 +X 伸出来，所以扳手头在螺母右侧开口朝左(-X)套入
        handle.scale.x = armLen / 3.4;
        handle.position.set(0.75 + armLen / 2, 0.32, 0);
        topJaw.position.set(0.45, 0.32, halfOut);
        topJaw.scale.z = 0.34 / 0.3;
        botJaw.position.set(0.45, 0.32, -halfOut);
        // 修正 Z 宽
        topJaw.scale.set(1, 1, 0.36 / 0.3); topJaw.position.z = halfOut + 0.12;
        botJaw.scale.set(1, 1, 0.36 / 0.3); botJaw.position.z = -halfOut - 0.12;
        backWeb.position.set(0.78 + Math.max(0, gap) * 1.2, 0.32, 0);
        backWeb.scale.z = (2 * halfOut + 0.6) / 1.4;
        wrenchGroup.rotation.y = -s.turn * Math.PI / 180;
        // 螺母跟着转一点点（模拟正在拧紧）
        nut.rotation.y = -s.turn * Math.PI / 180 * 0.5;

        var Tq = s.force * s.arm / 1000; // N·m
        var dNom = 0.008; // M8 螺杆直径 8mm = 0.008m
        var preK = Tq / (0.2 * dNom) / 1000; // kN
        var diff = s.wsize - sNut;
        var fitTxt, fitTone;
        if (diff === 0) { fitTxt = '零旷量贴合（最佳）'; fitTone = 'ok'; }
        else if (diff > 0 && diff <= 1) { fitTxt = '大 1mm · 有明显间隙易伤棱角'; fitTone = 'warn'; }
        else if (diff > 1) { fitTxt = '过大 ' + diff + 'mm · 极易拧圆螺母'; fitTone = 'danger'; }
        else { fitTxt = '小了 ' + (-diff) + 'mm · 根本套不进去'; fitTone = 'danger'; }

        ctx.setReadout('af', '13 mm（模型基准螺母 M8）');
        ctx.setReadout('fit', fitTxt, fitTone);
        ctx.setReadout('torque', Tq.toFixed(1) + ' N·m（手推力 × 力臂）', Tq > 45 ? 'warn' : 'ok');
        ctx.setReadout('preload', '约 ' + preK.toFixed(1) + ' kN（' + Math.round(preK * 100) + ' kgf）', preK > 45 ? 'danger' : 'ok');

        // 力箭头位置（手柄末端，垂直向下压）
        var endX = 0.75 + armLen;
        var ax = Math.cos(wrenchGroup.rotation.y) * endX;
        var az = -Math.sin(wrenchGroup.rotation.y) * endX;
        setArrowVec(fArrow, ax, 0.35, az, 0, -1, 0, 0.6 + s.force / 300 * 1.2, 0.06);
        var fl = b.labels[b.labels.length - 2];
        fl.sprite.position.set(ax, 0.55, az);
        lblTorque.set('T = ' + Tq.toFixed(1) + ' N·m', Tq > 45 ? '#ff7474' : '#ffb454');
      }

      return finish3D(b, update, null, null);
    }
  });

  /* ============================================================
   * 3. t07 · 水平泡居中与激光自调平/锁定
   * ============================================================ */
  D.register('t07', {
    emoji: '📐', kind: '3d', title: '水平泡居中和激光仪自调平/锁定打斜线', height: 290,
    goal: '理解水准泡「重心最低」原理，分清激光投线仪自调平模式（保持水平）与锁定模式（打斜线）的区别，并看懂超范围报警。',
    hint: '在「自调平」模式倾斜 ±3° 以内看激光线保持水平；切到「手动锁定」激光线跟着歪；超过 ±4° 看自调平闪烁报警。',
    controls: [
      { key: 'tilt', type: 'slider', label: '机身前后倾角 α', min: -6, max: 6, step: 0.1, value: 1.4, fmt: function (v) { return (v > 0 ? '+' : '') + v.toFixed(1) + '°'; } },
      { key: 'roll', type: 'slider', label: '机身左右倾角 β', min: -6, max: 6, step: 0.1, value: -0.8, fmt: function (v) { return (v > 0 ? '+' : '') + v.toFixed(1) + '°'; } },
      { key: 'mode', type: 'segmented', label: '激光仪工作模式', value: 'self', options: [['self', '自调平模式'], ['lock', '手动锁定（打斜线）'], ['spirit', '传统酒精水平尺']] }
    ],
    readouts: [
      { k: 'bubble', label: '水准泡位置' },
      { k: 'laser', label: '激光线状态' },
      { k: 'action', label: '调平操作建议' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '气泡永远往最高处跑', function (g, w, h, pal, s) {
          var cx = w / 2, cy = h * 0.45;
          g.save(); g.translate(cx, cy); g.rotate((s.tilt || 0) * Math.PI / 180);
          g.strokeStyle = pal.acc; g.lineWidth = 4; K.rr(g, -w * 0.3, -18, w * 0.6, 36, 18); g.stroke();
          g.fillStyle = pal.ok; g.beginPath(); g.arc(-(s.tilt || 0) * 18, 0, 12, 0, Math.PI * 2); g.fill();
          g.restore();
          g.fillStyle = pal.tx; g.font = '12px sans-serif'; g.textAlign = 'center';
          g.fillText('倾角 ' + (s.tilt || 0).toFixed(1) + '°（泡向高的一侧偏移）', cx, h - 40);
        });
      }
      var b = basicScene(ctx, [5.2, 4.6, 7.8], [0, 0.4, 0]);
      b.labels = [];
      // 背景墙面
      var wall = box(8.5, 6.2, 0.2, '#e7dfd2', 0, 1.0, -2.6, b.scene);
      wall.material.opacity = 0.92; wall.material.transparent = true;
      b.labels.push(label(b.scene, '被测墙面', -3.0, 3.6, -2.3));

      // 可倾斜仪器平台组
      var rig = new T.Group(); rig.position.set(0, 0.3, 0); b.scene.add(rig);
      // 水准尺尺身（长 4.8）
      var bar = box(4.8, 0.52, 0.32, '#f2b824', 0, 0, 0, rig); edgesOf(bar, 0x553300, 0.4);
      // 水准泡视窗 + 玻璃管 + 气泡
      var vialFrame = new T.Mesh(new T.TorusGeometry(0.24, 0.04, 12, 32), mat('#5c6b73', { metalness: 0.7 }));
      vialFrame.position.set(0, 0, 0.19); rig.add(vialFrame);
      var vialBg = cyl(0.23, 0.23, 0.05, '#2d6a4f', 32, 0, 0, 0.17, rig); vialBg.rotation.x = Math.PI / 2;
      // 水准液环与泡
      var bubble = new T.Mesh(new T.SphereGeometry(0.11, 20, 16), mat('#f7fff2', { emissive: '#d8ffd0', emissiveIntensity: 0.5 }));
      bubble.scale.set(1.4, 0.9, 0.5); bubble.position.set(0, 0, 0.24); rig.add(bubble);
      // 零位刻线
      for (var k = -1; k <= 1; k += 2) {
        var tick = box(0.022, 0.36, 0.02, '#111111', k * 0.09, 0, 0.25, rig);
      }

      // 激光器盒（左侧放置或随 rig）
      var laserBox = box(1.0, 0.95, 0.9, '#2e7d32', 0, 0.75, 0, rig); edgesOf(laserBox, 0xa5d6a7, 0.5);
      var turret = cyl(0.28, 0.32, 0.28, '#1b5e20', 24, 0, 1.32, 0, rig);
      var laserLens = cyl(0.1, 0.1, 0.1, '#ff1744', 20, 0, 1.32, 0.45, rig); laserLens.rotation.x = Math.PI / 2;

      // 激光水平线/斜线（用细长发光面片表示，朝向墙面）
      var laserBeam = new T.Mesh(new T.PlaneGeometry(7.6, 0.045), new T.MeshBasicMaterial({ color: 0xff1744, transparent: true, opacity: 0.92, side: T.DoubleSide }));
      laserBeam.position.set(0, 1.3, -2.46); b.scene.add(laserBeam);
      var laserGlow = K.makeGlow(0xff1744, 0.75, 1.2); b.scene.add(laserGlow);

      b.labels.push(label(rig, '水准泡（放大视窗）', 0, -0.55, 0.4, { height: 0.22 }));
      var lblLaser = label(b.scene, '', 0.6, 2.55, -2.2, { height: 0.23 });
      b.labels.push(lblLaser);

      function update(s) {
        var tilt = s.tilt || 0, roll = s.roll || 0, mode = s.mode || 'self';
        var total = Math.hypot(tilt, roll);
        rig.rotation.z = -tilt * Math.PI / 180;
        rig.rotation.x = roll * Math.PI / 180 * 0.4;

        // 水准泡位置：往高的一侧移动（rig 绕 z 转 -tilt，左端高度变化 -x*sin(rz)）
        var bOffset = Math.max(-0.85, Math.min(0.85, (tilt - roll * 0.4) * 0.12));
        bubble.position.x = bOffset;
        var bubbleTxt = Math.abs(bOffset) < 0.06 ? '居中（在两条零位刻线内）' : (bOffset > 0 ? '向右偏（右侧偏高）' : '向左偏（左侧偏低）');
        ctx.setReadout('bubble', bubbleTxt + '，偏量 ' + Math.abs(bOffset * 100).toFixed(0) + '% 格', Math.abs(bOffset) < 0.06 ? 'ok' : 'warn');

        var laserTilt = 0, stateTxt, warn = false;
        if (mode === 'self') {
          if (total <= 4.0) {
            laserTilt = 0;
            stateTxt = '自动补偿为水平线（0°）· 正常发射';
          } else {
            warn = true;
            laserTilt = -tilt * Math.PI / 180 * 0.3; // 报警摆动示意
            stateTxt = '超出 ±4° 自调平范围！蜂鸣报警并闪烁';
          }
        } else if (mode === 'lock') {
          laserTilt = -tilt * Math.PI / 180;
          stateTxt = Math.abs(tilt) < 0.2 ? '锁定模式 · 当前近水平' : '锁定打斜线模式 · 激光随机身倾斜 ' + (-tilt).toFixed(1) + '°';
        } else {
          laserTilt = -tilt * Math.PI / 180;
          stateTxt = '未开启激光 · 仅靠水准泡人工找平';
        }
        ctx.setReadout('laser', stateTxt, warn ? 'danger' : (mode === 'self' ? 'ok' : 'warn'));
        laserBeam.rotation.z = laserTilt;
        laserBeam.position.y = 0.3 + 0.75 + Math.sin(laserTilt) * 0; // 简化为绕中心旋转

        var action = '已水平：可放心沿尺边画水平线';
        if (mode === 'self' && total > 4) action = '先调整三脚架/垫片把机身摆正到气泡附近，自调平才会解锁';
        else if (Math.abs(bOffset) >= 0.06) action = (bOffset > 0 ? '右侧偏高：把尺的右端往下压，或在左端垫薄纸片' : '左侧偏高：把尺的左端往下压，或在右端垫薄纸片');
        if (mode === 'lock' && Math.abs(tilt) >= 0.2) action = '正在打斜线（如楼梯扶手坡度线），切勿误当水平线施工！';
        ctx.setReadout('action', action);
        ctx._laserBaseY = laserBeam.position.y;
        ctx._warn = warn;
        lblLaser.set(mode === 'spirit' ? '酒精水准泡指示' : stateTxt, warn ? '#ff5252' : '#ff6b81');
        laserBeam.visible = mode !== 'spirit';
      }

      return finish3D(b, update, function (dt, t, paused) {
        if (ctx._warn) {
          var on = Math.sin(t * 14) > 0;
          laserBeam.visible = on; laserGlow.visible = on;
          if (laserBeam.visible) laserGlow.position.set(0, ctx._laserBaseY, -2.4);
        } else {
          laserBeam.visible = true; laserGlow.visible = false;
        }
        laserGlow.position.set(0, laserBeam.position.y, -2.4);
        return true;
      });
    }
  });

  /* ============================================================
   * 4. p01 · 三爪夹头开合与同心夹持
   * ============================================================ */
  D.register('p01', {
    emoji: '🌀', kind: '3d', title: '三爪夹头开合与钻头同心夹持', height: 290,
    goal: '看清三个卡爪同步沿径向靠拢夹紧圆柱柄，理解细钻头插太浅、卡在爪缝或超出夹持范围会怎样。',
    hint: '选 φ3mm 细钻头并把夹头开度拉大，看钻头完全没被夹住；切到「卡在爪缝」再通电旋转，看钻头甩动。',
    controls: [
      { key: 'open', type: 'slider', label: '夹爪张开程度', min: 0, max: 100, step: 1, value: 38, fmt: function (v) { return v + '% 开度'; } },
      { key: 'bitD', type: 'segmented', label: '插入钻头直径', value: '6', options: [['2', 'φ2mm 细钻'], ['6', 'φ6mm 标准'], ['10', 'φ10mm 粗钻'], ['14', 'φ14mm 超范围']] },
      { key: 'pos', type: 'segmented', label: '钻头插入位置', value: 'center', options: [['center', '居中对准三爪中心'], ['gap', '偏心卡在爪缝处']] },
      { key: 'spin', type: 'segmented', label: '电钻开关', value: '1', options: [['0', '停止'], ['1', '通电旋转']] }
    ],
    readouts: [
      { k: 'jawD', label: '三爪内孔直径（折算 mm）' },
      { k: 'grip', label: '夹持状态' },
      { k: 'concentric', label: '旋转同心度表现' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '三爪径向同步夹紧', function (g, w, h, pal, s) {
          var cx = w / 2, cy = h / 2 + 10;
          g.strokeStyle = pal.acc; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 70, 0, Math.PI * 2); g.stroke();
          var rr = 20 + (s.open || 0) * 0.45;
          for (var i = 0; i < 3; i++) {
            var a = i * Math.PI * 2 / 3;
            g.fillStyle = pal.blue;
            g.beginPath();
            g.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 13, 0, Math.PI * 2); g.fill();
          }
          g.fillStyle = pal.ok; g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.fill();
        });
      }
      var b = basicScene(ctx, [3.4, 5.4, 6.8], [0, 0.3, 0]);
      b.labels = [];
      var chuckGroup = new T.Group(); b.scene.add(chuckGroup);
      // 电钻输出轴套筒外壳（透明上半剖面方便看爪）
      var sleeve = new T.Mesh(new T.CylinderGeometry(1.55, 1.35, 1.5, 32, 1, true), new T.MeshPhongMaterial({ color: 0x5a6573, transparent: true, opacity: 0.32, side: T.DoubleSide }));
      sleeve.position.y = 0.9; chuckGroup.add(sleeve);
      cyl(1.58, 1.58, 0.35, '#3b434f', 32, 0, 1.72, 0, chuckGroup); // 调节扭力环段
      var noseRing = cyl(1.36, 1.5, 0.18, '#8d99a6', 32, 0, 0.2, 0, chuckGroup); edgesOf(noseRing, 0x222222, 0.3);

      var jaws = [];
      for (var i = 0; i < 3; i++) {
        var pivot = new T.Group();
        pivot.rotation.y = i * Math.PI * 2 / 3;
        chuckGroup.add(pivot);
        // 卡爪做成阶梯块，内侧平面朝向轴心
        var jaw = box(0.38, 1.15, 0.44, '#c8d3df', 0, 0.85, 0, pivot); edgesOf(jaw, 0x333333, 0.45);
        // 阶梯齿纹小条
        for (var s = 0; s < 4; s++) {
          box(0.04, 0.06, 0.4, '#5c6875', -0.2, 0.5 + s * 0.2, 0, jaw);
        }
        jaws.push({ pivot: pivot, jaw: jaw });
      }

      // 钻头组（不随外壳旋转的参考或跟转）
      var bitSpin = new T.Group(); b.scene.add(bitSpin);
      var drillMesh = cyl(0.35, 0.35, 2.4, '#9fb2c8', 24, 0, 1.1, 0, bitSpin);
      // 螺旋槽示意：斜环圈
      for (var k = 0; k < 7; k++) {
        var ring = new T.Mesh(new T.TorusGeometry(0.355, 0.035, 8, 24), mat('#475569', { metalness: 0.7 }));
        ring.rotation.x = Math.PI / 2 + 0.25; ring.position.y = -0.1 + k * 0.26; bitSpin.add(ring);
      }
      var tip = new T.Mesh(new T.ConeGeometry(0.35, 0.42, 24), mat('#7d90a6', { metalness: 0.7 }));
      tip.rotation.x = Math.PI; tip.position.y = -0.32; bitSpin.add(tip);

      b.labels.push(label(chuckGroup, '三爪卡盘', -2.3, 1.7, 0));
      var lblBit = label(b.scene, '', 2.1, 0.3, 0, { height: 0.24 });
      b.labels.push(lblBit);

      var rotAngle = 0;
      function update(s) {
        var d = parseFloat(s.bitD || '6');
        // 内孔直径映射：开度 0% -> 0.5mm，100% -> 15mm（夹头常见夹持范围 0.8~10/13mm）
        var jawInnerMm = 0.5 + (s.open / 100) * 15.0;
        var jawR = jawInnerMm * 0.14; // 场景半径比例：15mm -> 2.1 半径偏大，缩小
        jawR = 0.25 + (jawInnerMm / 16) * 1.25; // jawInnerMm=0.5 -> 0.29, 15.5 -> 1.46
        jaws.forEach(function (j) {
          // 在 pivot 局部坐标里，jaw 沿局部 +X 方向移动
          j.jaw.position.x = jawR + 0.19;
        });

        // 钻头视觉半径：1mm -> 0.045 场景半径（6mm -> 0.27）
        var br = Math.max(0.05, d * 0.043);
        drillMesh.scale.set(br / 0.35, 1, br / 0.35);
        tip.scale.set(br / 0.35, 1, br / 0.35);
        bitSpin.position.x = s.pos === 'gap' ? jawR * 0.95 : 0;
        bitSpin.position.z = 0;

        var gripped = (s.pos === 'center') && (jawInnerMm >= d - 0.05) && (jawInnerMm <= d + 0.35);
        var tooLoose = (s.pos === 'center') && (jawInnerMm > d + 0.35);
        var oversized = jawInnerMm < d - 0.35 && s.pos === 'center';
        var gripTxt, tone;
        if (gripped) {
          gripTxt = '✅ 三爪均匀抱紧钻头圆柱柄'; tone = 'ok';
        } else if (s.pos === 'gap') {
          gripTxt = '❌ 钻头卡在爪缝上 · 受力偏心'; tone = 'danger';
        } else if (oversized) {
          gripTxt = '⚠️ 夹爪未张开够大，钻头塞不进爪心（或干涉）'; tone = 'danger';
        } else {
          gripTxt = '❌ 爪孔比钻头粗太多 · 空套未夹紧'; tone = 'danger';
        }
        ctx.setReadout('jawD', jawInnerMm.toFixed(1) + ' mm', gripped ? 'ok' : 'mut');
        ctx.setReadout('grip', gripTxt, tone);
        ctx.setReadout('concentric', gripped ? '高速旋转不摆头（同心度好）' : (oversized ? '干涉卡滞 · 不可强行锁死' : '转动时钻头画圈甩动 / 打滑空转'), gripped ? 'ok' : 'danger');
        ctx._gripped = gripped;
        ctx._br = br;
        ctx._lastS = s;
        lblBit.set('钻头 φ' + d + 'mm（插入深度要过爪尖）', gripped ? '#4ad48f' : '#ff7474');
      }

      return finish3D(b, function (s, k) {
        update(s, k);
        bitSpin.children.forEach(function (c) {
          if (c.geometry && c.geometry.type === 'TorusGeometry') c.scale.set(ctx._br / 0.35, ctx._br / 0.35, 1);
        });
      }, function (dt, t, paused) {
        if (paused || !ctx._lastS) return false;
        var spinOn = ctx._lastS.spin !== '0';
        if (spinOn) {
          var speed = ctx._gripped ? 10 : 2.2;
          rotAngle += dt * speed;
          chuckGroup.rotation.y = rotAngle;
          if (ctx._gripped) bitSpin.rotation.y = rotAngle;
          else bitSpin.rotation.y += dt * 0.4;
          var d = parseFloat(ctx._lastS.bitD || '6');
          var jawInnerMm = 0.5 + (ctx._lastS.open / 100) * 15.0;
          var wob = !ctx._gripped ? (0.04 + Math.abs(jawInnerMm - d) * 0.003) : 0;
          if (ctx._lastS.pos === 'gap') bitSpin.rotation.z = Math.sin(rotAngle * 2) * 0.25;
          else bitSpin.rotation.z = Math.sin(rotAngle * 2) * wob;
        } else {
          bitSpin.rotation.z *= 0.9;
        }
        return spinOn;
      });
    }
  });

  /* ============================================================
   * 5. p07 · 冲击钻波纹盘 vs 电锤气垫活塞入墙剖面
   * ============================================================ */
  D.register('p07', {
    emoji: '🧱', kind: '3d', title: '冲击钻 vs 电锤：机械摩擦冲击与气垫锤击', height: 300,
    goal: '剖开看内部：冲击钻靠两组波形齿盘轴向摩擦碰撞产生高频低能小冲击；电锤靠活塞压缩空气推动撞锤产生低频高能量冲击。',
    hint: '切到「空心砖墙」并保持冲击模式：冲击能量越大，墙面崩裂喇叭口越夸张——空心砖应该关冲击慢慢钻！',
    controls: [
      { key: 'mode', type: 'segmented', label: '工具/档位', value: 'hammer', options: [['rot', '手电钻·纯旋转'], ['hammer', '冲击钻·波纹盘'], ['rotary', '电锤·气垫活塞']] },
      { key: 'wall', type: 'segmented', label: '墙面材质', value: 'brick', options: [['brick', '实心砖'], ['concrete', '混凝土'], ['hollow', '空心砖（腔体）']] },
      { key: 'press', type: 'slider', label: '轴向推进压力', min: 5, max: 100, step: 5, value: 35, fmt: function (v) { return v + ' N'; } }
    ],
    readouts: [
      { k: 'freq', label: '冲击频率' },
      { k: 'energy', label: '单次冲击能量（量级）' },
      { k: 'progress', label: '钻进效率评估' },
      { k: 'warn', label: '孔壁完整性与风险' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '钻头轴向脉冲钻进剖面', function (g, w, h, pal, s) {
          g.fillStyle = pal.amber; g.fillRect(w * 0.55, 40, w * 0.3, h - 80);
          g.fillStyle = pal.tx2; g.fillRect(30, h * 0.5 - 8, w * 0.45, 16);
          g.fillStyle = pal.tx; g.font = '12px sans-serif';
          g.fillText(s.mode === 'rotary' ? '电锤：活塞气垫锤击' : (s.mode === 'rot' ? '纯旋转切削' : '冲击钻：双波纹盘摩擦'), 30, h - 22);
        });
      }
      var b = basicScene(ctx, [5.5, 4.5, 8.5], [0.6, 0.2, 0]);
      b.labels = [];
      // 机身（半透明壳）
      var body = new T.Mesh(new T.CylinderGeometry(0.85, 0.85, 2.4, 24), new T.MeshPhongMaterial({ color: 0x2f7d4f, transparent: true, opacity: 0.28, side: T.DoubleSide }));
      body.rotation.z = Math.PI / 2; body.position.set(-3.3, 0.2, 0); b.scene.add(body);
      box(0.6, 1.5, 0.7, '#234c34', -4.1, -0.6, 0, b.scene); // 手柄

      // 内部机构组
      var mech = new T.Group(); b.scene.add(mech);
      var motorRotor = cyl(0.38, 0.38, 1.3, '#d99a3b', 16, -4.0, 0.2, 0, mech); motorRotor.rotation.z = Math.PI / 2;
      // 波纹盘（后固定盘 + 前旋转盘）用波浪环替代：用带凸齿的圆盘表示
      var discBack = new T.Group(); discBack.position.set(-2.55, 0.2, 0); mech.add(discBack);
      var d1 = cyl(0.62, 0.62, 0.12, '#a8b6c8', 32, 0, 0, 0, discBack); d1.rotation.z = Math.PI / 2;
      for (var i = 0; i < 12; i++) {
        var a = i * Math.PI * 2 / 12;
        var tooth = box(0.12, 0.1, 0.16, '#e8eef5', 0.07, Math.cos(a) * 0.54, Math.sin(a) * 0.54, discBack);
        tooth.rotation.x = -a;
      }
      var discFront = discBack.clone(); discFront.position.set(-2.38, 0.2, 0); mech.add(discFront);
      // 活塞气缸与撞锤（电锤）
      var pistonGroup = new T.Group(); pistonGroup.position.set(-2.6, 0.2, 0); mech.add(pistonGroup);
      var cylTube = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.95, 20, 1, true), new T.MeshPhongMaterial({ color: 0x74a9ff, transparent: true, opacity: 0.35, side: T.DoubleSide }));
      cylTube.rotation.z = Math.PI / 2; pistonGroup.add(cylTube);
      var pistonHead = cyl(0.38, 0.38, 0.22, '#74a9ff', 20, -0.25, 0, 0, pistonGroup); pistonHead.rotation.z = Math.PI / 2;
      var hammerMass = cyl(0.32, 0.32, 0.36, '#ffb454', 20, 0.25, 0, 0, pistonGroup); hammerMass.rotation.z = Math.PI / 2;

      // 冲击钻往复运动架（含夹头与钻头）
      var movingHead = new T.Group(); b.scene.add(movingHead);
      var chuck = cyl(0.48, 0.55, 0.7, '#3b4350', 24, -1.55, 0.2, 0, movingHead); chuck.rotation.z = Math.PI / 2;
      var bitShaft = cyl(0.13, 0.13, 3.3, '#c4cedb', 16, 0.35, 0.2, 0, movingHead); bitShaft.rotation.z = Math.PI / 2;
      // 硬质合金刀头（T 字扁头）
      box(0.2, 0.36, 0.1, '#e3b34c', 1.95, 0.2, 0, movingHead);

      // 墙体（实心块或带空腔的空心砖剖面）
      var wallGroup = new T.Group(); wallGroup.position.set(2.65, 0, 0); b.scene.add(wallGroup);
      var wallSolid = box(2.4, 4.4, 4.4, '#b85c3e', 0, 0, 0, wallGroup); edgesOf(wallSolid, 0x4a1c10, 0.4);
      // 空心腔体（放在墙前半透明显示）
      var hollowCav = new T.Mesh(new T.BoxGeometry(2.0, 1.3, 1.3), new T.MeshBasicMaterial({ color: 0x161210, transparent: true, opacity: 0.88 }));
      hollowCav.position.set(0, 0.2, 0); wallGroup.add(hollowCav);
      var hollowCav2 = new T.Mesh(new T.BoxGeometry(2.0, 1.0, 1.0), new T.MeshBasicMaterial({ color: 0x161210, transparent: true, opacity: 0.85 }));
      hollowCav2.position.set(0, -1.1, 0); wallGroup.add(hollowCav2);
      // 钻孔孔洞视觉（黑色圆筒嵌在墙表面左侧）
      var holeMesh = cyl(0.24, 0.24, 1.2, '#1e1611', 20, -1.05, 0.2, 0, wallGroup); holeMesh.rotation.z = Math.PI / 2;
      // 喇叭口崩裂锥（空心砖开强冲击时放大）
      var coneBreak = new T.Mesh(new T.ConeGeometry(0.95, 0.75, 24, 1, true), mat('#8a3b24', { side: T.DoubleSide }));
      coneBreak.rotation.z = -Math.PI / 2; coneBreak.position.set(-1.15, 0.2, 0); wallGroup.add(coneBreak);

      // 粉尘粒子
      var dustGeo = new T.BufferGeometry();
      var N = 60, dPos = new Float32Array(N * 3);
      dustGeo.setAttribute('position', new T.Float32BufferAttribute(dPos, 3));
      var dustMat = new T.PointsMaterial({ color: 0xd8cbbd, size: 0.1, transparent: true, opacity: 0.8 });
      var dust = new T.Points(dustGeo, dustMat); b.scene.add(dust);

      b.labels.push(label(mech, '内部传动机构（透视外壳）', -2.8, 1.55, 0, { height: 0.24 }));
      b.labels.push(label(wallGroup, '墙面剖面', 0, 2.55, 0, { height: 0.26 }));
      var lblImp = label(b.scene, '', -1.7, -1.55, 0.6, { height: 0.24, color: '#ffb454' }); b.labels.push(lblImp);

      var phase = 0, drillDepth = 0.5, rotA = 0;
      function update(s) {
        var mode = s.mode || 'hammer', wall = s.wall || 'brick', press = s.press || 35;
        discBack.visible = discFront.visible = mode === 'hammer';
        pistonGroup.visible = mode === 'rotary';
        hollowCav.visible = hollowCav2.visible = wall === 'hollow';
        var hammerOn = mode !== 'rot';
        var freqTxt = mode === 'rot' ? '0 次/分（纯旋转切削）' : (mode === 'hammer' ? '约 24,000 ~ 40,000 次/分（高频小脉冲）' : '约 2,800 ~ 5,400 次/分（低频重锤）');
        var eTxt = mode === 'rot' ? '0 J（全靠螺旋刃切削）' : (mode === 'hammer' ? '约 0.3 ~ 0.8 J（弹簧/齿盘摩擦碰撞）' : '约 1.5 ~ 3.5 J（气压驱动撞锤重击）');
        ctx.setReadout('freq', freqTxt);
        ctx.setReadout('energy', eTxt, mode === 'rotary' ? 'warn' : 'ok');

        var eff, effTone, warnTxt, warnTone = 'ok';
        if (wall === 'concrete' && mode === 'rot') {
          eff = '极低 · 混凝土里光磨不进尺，还容易烧钻头'; effTone = 'danger';
        } else if (wall === 'concrete' && mode === 'hammer') {
          eff = '偏慢 · 混凝土骨料硬，建议换电锤（电锤配 SD 四坑钻）'; effTone = 'warn';
        } else if (wall === 'hollow' && hammerOn) {
          eff = '看似快，但把孔周围震酥了'; effTone = 'danger';
          warnTxt = '❌ 强冲击把空心砖薄壁打崩出大喇叭口，膨胀管无法可靠锚固！应关冲击纯旋转干钻。'; warnTone = 'danger';
        } else if (wall === 'hollow' && mode === 'rot') {
          eff = '合适 · 纯旋转慢速轻压保护孔壁'; effTone = 'ok';
          warnTxt = '✅ 关冲击慢速钻，保住空心砖内腔结构，后续配空心砖专用锚栓。';
        } else {
          eff = mode === 'hammer' ? '良好 · 旋转切削 + 高频冲击剥落碎屑' : '偏低 · 缺冲击破岩辅助';
          effTone = mode === 'hammer' ? 'ok' : 'warn';
          warnTxt = press < 20 ? '⚠️ 下压力太小，钻头容易在墙面打滑跑偏' : (press > 85 ? '⚠️ 下压力过猛，堵转发热且容易卡钻扭手腕' : '保持垂直均匀推进，每 1~2cm 退钻排屑一次。');
          warnTone = (press < 20 || press > 85) ? 'warn' : 'ok';
        }
        ctx.setReadout('progress', eff, effTone);
        ctx.setReadout('warn', warnTxt, warnTone);
        ctx._wall = wall; ctx._hammerOn = hammerOn; ctx._mode = mode;
        coneBreak.visible = wall === 'hollow' && hammerOn;
        holeMesh.scale.set(wall === 'concrete' && mode === 'rot' ? 0.15 : 1, 1, 1);
        lblImp.set(mode === 'rot' ? '纯旋转：只转不冲' : (mode === 'hammer' ? '波纹盘离合 → 轴向弹跳冲击' : '活塞气压 → 撞锤重击钻头尾部'));
      }

      return finish3D(b, update, function (dt, t, paused) {
        if (paused) return false;
        phase += dt * (ctx._mode === 'rotary' ? 14 : 55);
        rotA += dt * 16;
        var stroke = ctx._mode === 'rot' ? 0 : (ctx._mode === 'hammer' ? 0.055 : 0.14);
        var axial = Math.max(0, Math.sin(phase)) * stroke;
        movingHead.position.x = axial;
        movingHead.rotation.x = rotA * 0.2; // 视觉转纹用子件旋转
        bitShaft.rotation.y = rotA * 0.2;
        discFront.position.x = -2.38 + axial;
        discFront.rotation.x = rotA;
        pistonHead.position.x = -0.25 - axial * 2.2;
        hammerMass.position.x = 0.25 + Math.sin(phase) * 0.16;

        // 粉尘从孔口飞出
        var pos = dustGeo.attributes.position.array;
        for (var i = 0; i < 60; i++) {
          var life = ((t * 0.8 + i / 60) % 1);
          var ang = i * 2.39996;
          var spread = 0.2 + life * 0.9;
          pos[i * 3] = 1.45 - life * (ctx._wall === 'hollow' ? 1.2 : 2.0);
          pos[i * 3 + 1] = 0.2 + Math.cos(ang) * spread + life * life * 0.4;
          pos[i * 3 + 2] = Math.sin(ang) * spread;
        }
        dustGeo.attributes.position.needsUpdate = true;
        return true;
      });
    }
  });

  /* ============================================================
   * 6. p09 · 角磨机火花切向、护罩与反冲（安全强化）
   * ============================================================ */
  D.register('p09', {
    emoji: '⚠️', kind: '3d', title: '角磨机砂轮旋转方向、火花切向与反冲危险', height: 300,
    goal: '看懂砂轮片高速旋转时的切向线速度有多快、火花为什么沿切线飞出，以及侧向掰片/卡料/禁装木锯片带来的灾难性反冲。',
    hint: '保持「树脂切割片」拖动侧向偏斜角到 ±15° 以上看红色反冲箭头暴涨；千万别在真机上装木锯片！',
    safety: '⚠️ 安全红线：角磨机严禁安装木工圆锯片！严禁拆切割护罩作业！砂轮片侧面严禁当砂轮磨削（非角向砂轮片）。本模型含夸张演示，切勿模仿危险动作。',
    controls: [
      { key: 'blade', type: 'segmented', label: '安装的盘片（教学警示）', value: 'cut', options: [['cut', '树脂砂轮切割片（正确）'], ['wood', '木工锯片（绝对禁止）']] },
      { key: 'skew', type: 'slider', label: '砂轮侧向偏斜角（掰片角度）', min: -20, max: 20, step: 1, value: 0, fmt: function (v) { return (v > 0 ? '+' : '') + v + '°'; } },
      { key: 'press', type: 'slider', label: '下压进给力', min: 0, max: 100, step: 5, value: 30, fmt: function (v) { return v + '%'; } },
      { key: 'guard', type: 'segmented', label: '切割护罩', value: '1', options: [['1', '装有护罩'], ['0', '拆除护罩（严禁）']] }
    ],
    readouts: [
      { k: 'surface', label: '砂轮外圆线速度（11000rpm）' },
      { k: 'spark', label: '火花飞溅方向' },
      { k: 'kick', label: '反冲与碎裂风险' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '火花沿切线飞出，反冲沿切线反向推回', function (g, w, h, pal, s) {
          var cx = w * 0.45, cy = h * 0.42;
          g.strokeStyle = s.blade === 'wood' ? pal.danger : pal.acc; g.lineWidth = 6;
          g.beginPath(); g.arc(cx, cy, 48, 0, Math.PI * 2); g.stroke();
          for (var i = 0; i < 12; i++) {
            K.arrow2D(g, cx, cy + 48, cx - 40 - i * 4, cy + 50 + i * 3, pal.amber, 1.5);
          }
          if (s.blade === 'wood') { g.fillStyle = pal.danger; g.font = 'bold 14px sans-serif'; g.fillText('严禁装木锯片！', 20, 70); }
        });
      }
      var b = basicScene(ctx, [5.6, 4.8, 7.8], [0, -0.3, 0]);
      b.labels = [];
      var machine = new T.Group(); machine.position.set(0, 0.9, 0); b.scene.add(machine);
      // 机身与手柄
      var motor = cyl(0.56, 0.62, 2.6, '#2b3442', 24, -1.8, 0.55, 0.4, machine); motor.rotation.z = Math.PI / 2; motor.rotation.y = 0.2;
      box(1.6, 0.32, 0.32, '#1d232c', -0.2, 0.55, 0.3, machine); // 传动颈
      box(0.28, 1.4, 0.28, '#1f2937', -1.5, 1.3, 0.45, machine); // 侧手柄（与盘平面垂直偏上）

      // 砂轮盘组（盘面在 XY 平面，竖直向下切向 Z 轴工件）
      var discGroup = new T.Group(); discGroup.position.set(0.65, 0, 0); machine.add(discGroup);
      var discMat = mat('#3d424d', { metalness: 0.3, roughness: 0.8 });
      var disc = new T.Mesh(new T.CylinderGeometry(1.35, 1.35, 0.06, 48), discMat);
      disc.rotation.x = Math.PI / 2; discGroup.add(disc);
      // 砂轮辐条标记方便看旋转
      for (var i = 0; i < 6; i++) {
        var a = i * Math.PI / 3;
        var mark = box(0.05, 0.95, 0.07, '#6f7887', Math.cos(a) * 0.65, Math.sin(a) * 0.65, 0, discGroup);
        mark.rotation.z = a - Math.PI / 2;
      }
      // 齿（只有 wood 显示）
      var teethGroup = new T.Group(); discGroup.add(teethGroup);
      for (var t = 0; t < 24; t++) {
        var ta = t * Math.PI * 2 / 24;
        var th = new T.Mesh(new T.ConeGeometry(0.1, 0.22, 4), mat('#c4cedb', { metalness: 0.7 }));
        th.position.set(Math.cos(ta) * 1.44, Math.sin(ta) * 1.44, 0);
        th.rotation.z = ta - Math.PI / 2 - 0.4;
        teethGroup.add(th);
      }
      // 中心法兰螺母
      var flange = cyl(0.26, 0.26, 0.14, '#aeb8c4', 6, 0, 0, 0.07, discGroup); flange.rotation.x = Math.PI / 2;

      // 护罩（半圆环壳，遮住上半圆）
      var guard = new T.Mesh(new T.RingGeometry(0.5, 1.52, 32, 1, Math.PI * 0.15, Math.PI * 0.85), new T.MeshPhongMaterial({ color: 0x2f6fb2, side: T.DoubleSide, transparent: true, opacity: 0.85 }));
      guard.position.set(0.65, 0, 0.12); machine.add(guard);
      // 把护罩旋转到挡住朝向操作者一侧（上方半圆）
      guard.rotation.z = Math.PI * 0.02;

      // 被切钢条（方管/角铁）
      var steelBar = box(5.2, 0.45, 0.65, '#7f8b99', 0.65, -1.05, 0, b.scene); edgesOf(steelBar, 0xd5dee9, 0.5);
      box(5.2, 0.12, 1.2, '#5e6975', 0.65, -1.33, 0, b.scene); // 工作台压铁

      // 火花粒子
      var NS = 160;
      var sGeo = new T.BufferGeometry();
      var sPos = new Float32Array(NS * 3);
      sGeo.setAttribute('position', new T.Float32BufferAttribute(sPos, 3));
      var sMat = new T.PointsMaterial({ color: 0xffb340, size: 0.11, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false });
      var sparks = new T.Points(sGeo, sMat); b.scene.add(sparks);

      // 反冲红色箭头
      var kickArrow = addArrow(b.scene, 0xff3b3b, 0, 0, 0, 1, 0, 0, 2, 0.1);
      var lblDir = label(b.scene, '', 0, -1.8, 1.2, { height: 0.26 }); b.labels.push(lblDir);
      b.labels.push(label(b.scene, '旋转：俯视顺时针盘（切点处向右下运动）', 2.5, 1.8, 0.5, { height: 0.22, color: '#ffb454' }));

      var spinA = 0;
      function update(s) {
        var isWood = s.blade === 'wood';
        teethGroup.visible = isWood;
        disc.material.color.set(isWood ? '#b89058' : '#3d424d');
        guard.visible = s.guard !== '0';
        machine.rotation.y = (s.skew || 0) * Math.PI / 180 * 0.6;
        machine.position.y = 0.9 - (s.press || 0) * 0.004; // 下压机身略沉

        // 线速度：D=0.125m, n=11000rpm -> v = π*D*n/60
        var v = Math.PI * 0.125 * 11000 / 60; // ≈72.0 m/s
        ctx.setReadout('surface', v.toFixed(1) + ' m/s（约 ' + Math.round(v * 3.6) + ' km/h！）');

        var absSkew = Math.abs(s.skew || 0), press = s.press || 0;
        ctx.setReadout('spark', '沿砂轮接触点切线朝前下方喷射（不是上下乱飞，操作时要避开切线延长线）');

        var riskScore = (isWood ? 100 : 0) + absSkew * 2.6 + (s.guard === '0' ? 25 : 0) + (press > 75 ? 15 : 0);
        var kickTxt, tone;
        if (isWood) {
          kickTxt = '🔴 极高致命危险：锯齿无切割砂轮片防护结构，一旦咬木料立刻暴力反弹直飞人体！立即停手严禁使用。'; tone = 'danger';
        } else if (absSkew >= 12) {
          kickTxt = '🔴 侧向掰片风险极高：超薄切割片侧向抗弯极弱，容易碎裂飞片！砂轮只能垂直推进切削。'; tone = 'danger';
        } else if (s.guard === '0') {
          kickTxt = '⚠️ 拆除护罩失去挡护，一旦反冲或碎裂没有任何遮挡！'; tone = 'danger';
        } else if (riskScore > 35 || press > 70) {
          kickTxt = '⚠️ 下压过猛/轻微别片：感到机器拽手反推要立刻松开关。'; tone = 'warn';
        } else {
          kickTxt = '✅ 切割片垂直进给、护罩完好，风险受控（仍需戴面罩护目耳罩）。'; tone = 'ok';
        }
        ctx.setReadout('kick', kickTxt, tone);

        var kLen = Math.min(3.8, 0.25 + riskScore * 0.032);
        kickArrow.position.set(0.65, -1.05, 0);
        kickArrow.visible = true;
        kickArrow.scale.set(1, 1, 1);
        setArrowVec(kickArrow, 0.65 - kLen * 0.5, -0.55, 0.35, -1, 0.35, 0, kLen, 0.09);
        lblDir.set(isWood ? '🚫 木锯片反冲！危险！' : (kLen > 1.4 ? '⚠️ 反冲推力增大！' : '正常切向反力（小）'), riskScore > 40 ? '#ff5252' : '#4ad48f');
        lblDir.sprite.position.set(0.65 - kLen * 0.45, -0.1 + kLen * 0.12, 0.6);
        ctx._press = press; ctx._risk = riskScore;
      }

      return finish3D(b, update, function (dt, t, paused) {
        if (!paused) spinA -= dt * 32; // 高速旋转
        discGroup.rotation.z = spinA;
        // 火花从接触点 (0.65, -0.45, 0) 沿切向朝 -X 飞
        var pos = sGeo.attributes.position.array;
        var active = ctx._press === undefined ? 0.3 : (ctx._press / 100);
        sGeo.setDrawRange(0, Math.max(8, Math.floor(NS * Math.min(1, active + 0.1))));
        for (var i = 0; i < NS; i++) {
          var u = (t * 2.4 + i * 0.618034) % 1;
          var r1 = ((i * 73) % 97) / 97 - 0.5, r2 = ((i * 41) % 89) / 89 - 0.5;
          var vx = -(3.2 + u * 2.5), vy = 0.9 - u * 4.2;
          var grav = u * u * 3.4;
          var px = 0.65 + vx * u * 1.3;
          var py = -0.42 + vy * u * 1.1 - grav;
          if (py < -1.32) py = -1.32 + (-1.32 - py) * 0.25; // 简易弹地
          pos[i * 3] = px; pos[i * 3 + 1] = py; pos[i * 3 + 2] = r1 * (0.12 + u * 0.5) + r2 * 0.2;
        }
        sGeo.attributes.position.needsUpdate = true;
        return !paused;
      });
    }
  });

  /* ============================================================
   * 7. f02 · 三合一连接件 0→100% 装配
   * ============================================================ */
  D.register('f02', {
    emoji: '🧩', kind: '3d', title: '三合一偏心连接件：从预插到锁紧 0→100%', height: 300,
    goal: '透视板材内部，看清预埋螺母、连接螺杆和偏心轮三件套如何配合，理解「偏心轮箭头必须先对准螺杆孔」。',
    hint: '先把滑块拖到 40%~55% 看螺杆对准预埋螺母；再拖到 85%~100% 看偏心轮旋转拉紧。切换「箭头没对准孔」看卡死后果。',
    controls: [
      { key: 'step', type: 'slider', label: '装配进度', min: 0, max: 100, step: 1, value: 0, fmt: function (v) { return v + '%'; } },
      { key: 'arrowOK', type: 'segmented', label: '装入偏心轮时箭头方向', value: 'yes', options: [['yes', '箭头对准螺杆孔（正确）'], ['no', '箭头没对孔就硬转（错误示范）']] }
    ],
    readouts: [
      { k: 'stage', label: '当前装配阶段' },
      { k: 'gap', label: '两板接缝间隙' },
      { k: 'camAng', label: '偏心轮转角' },
      { k: 'result', label: '锁紧状态判断' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '螺杆插入偏心轮轨道，偏心凸轮拉紧', function (g, w, h, pal, s) {
          var p = (s.step || 0) / 100;
          g.fillStyle = pal.acc; g.globalAlpha = 0.35; g.fillRect(w * 0.5, 40, 30, h - 80);
          g.fillRect(w * 0.2 + p * w * 0.2, h * 0.5 - 40, w * 0.3, 50); g.globalAlpha = 1;
          g.fillStyle = pal.tx; g.font = '12px sans-serif';
          g.fillText('进度 ' + Math.round(p * 100) + '%', 30, h - 22);
        });
      }
      var b = basicScene(ctx, [5.2, 4.8, 7.2], [0.2, 0.2, 0]);
      b.labels = [];
      var root = new T.Group(); b.scene.add(root);

      // 固定立板（右侧立板，厚 0.6 代表 18mm 板，半透明便于看内部预埋螺母）
      var sideMat = mat('#d4a76a', { transparent: true, opacity: 0.38, roughness: 0.8, depthWrite: false });
      var sidePanel = new T.Mesh(new T.BoxGeometry(0.6, 4.4, 3.6), sideMat);
      sidePanel.position.set(0.9, 0.2, 0); root.add(sidePanel);
      edgesOf(sidePanel, 0xd4a76a, 0.85);

      // 活动层板（左方插入，内部有横孔与偏心轮孔）
      var shelfGroup = new T.Group(); root.add(shelfGroup);
      var shelfMat = mat('#e8c48c', { transparent: true, opacity: 0.32, roughness: 0.8, depthWrite: false });
      var shelf = new T.Mesh(new T.BoxGeometry(3.8, 0.6, 3.6), shelfMat);
      shelfGroup.add(shelf);
      edgesOf(shelf, 0xffc069, 0.9);

      // 预埋螺母（埋在立板内）
      var dowelNut = cyl(0.18, 0.18, 0.55, '#aeb8c4', 6, 0.9, 0.2, 0, root); dowelNut.rotation.z = Math.PI / 2;
      // 连接螺杆（与层板一起移动，并在插入段旋转前进）
      var boltGroup = new T.Group(); shelfGroup.add(boltGroup);
      var boltShaft = cyl(0.075, 0.075, 2.4, '#cfd8e3', 16, 0.75, 0.2, 0, boltGroup); boltShaft.rotation.z = Math.PI / 2;
      // 螺纹示意环
      for (var i = 0; i < 18; i++) {
        var ring = new T.Mesh(new T.TorusGeometry(0.085, 0.016, 6, 16), mat('#7d8896', { metalness: 0.7 }));
        ring.rotation.y = Math.PI / 2; ring.position.set(-0.2 + i * 0.11, 0.2, 0); boltGroup.add(ring);
      }
      var boltHead = cyl(0.14, 0.14, 0.16, '#8e9aa8', 6, -0.48, 0.2, 0, boltGroup); boltHead.rotation.z = Math.PI / 2;

      // 偏心轮组件（从层板顶部插入）
      var camGroup = new T.Group(); shelfGroup.add(camGroup);
      var camDisc = cyl(0.46, 0.46, 0.34, '#cfd8e3', 32, 0, 0, 0, camGroup); camDisc.rotation.x = Math.PI / 2;
      // 偏心轮截面内弧槽可视化：偏置小圆柱示意凸轮偏距 e
      var camCore = cyl(0.18, 0.18, 0.38, '#ff9f43', 20, 0.08, 0, 0, camGroup);
      // 十字槽与红色方向箭头（在偏心轮正面）
      var cross1 = box(0.55, 0.06, 0.04, '#3b4350', 0, 0, 0.2, camGroup);
      var cross2 = box(0.06, 0.55, 0.04, '#3b4350', 0, 0, 0.2, camGroup);
      var arrowCone = new T.Mesh(new T.ConeGeometry(0.1, 0.22, 12), mat('#ff3b3b'));
      arrowCone.rotation.x = Math.PI / 2; arrowCone.rotation.z = -Math.PI / 2;
      var arrowMark = new T.Group(); camGroup.add(arrowMark);
      arrowMark.add(arrowCone);
      var arrowBar = box(0.22, 0.045, 0.04, '#ff3b3b', -0.12, 0, 0, arrowMark);
      arrowCone.position.set(0.05, 0, 0); arrowBar.position.set(-0.14, 0, 0);
      arrowMark.position.set(0, 0.28, 0.2);

      // 标注
      b.labels.push(label(root, '立板（内置预埋螺母）', 1.7, 2.7, 0));
      b.labels.push(label(shelfGroup, '层板（半透明透视内部）', -1.55, -0.95, 0.3, { depthTest: false }));
      var lblCam = label(shelfGroup, '偏心轮（红箭头朝孔方向）', -0.6, 1.05, 0.6, { height: 0.22, color: '#ffb454' });
      b.labels.push(lblCam);
      var lblBolt = label(shelfGroup, '连接螺杆', 1.35, -0.6, 0.5, { height: 0.2, color: '#74a9ff', depthTest: false }); b.labels.push(lblBolt);

      function update(s) {
        var p = (s.step || 0) / 100;
        var ok = s.arrowOK !== 'no';
        var xOff, camDrop, camAng = 0, stage, res, tone;
        // 阶段拆解：
        // 0~25%：螺杆拧入层板预埋位（p 0->0.25），层板整体在远处 x=-2.6
        // 25~55%：层板从 x=-2.6 平移靠拢到接缝贴合位置（理想贴合时 shelf 右端 x=-0.4，side 左端 x=0.6 → 留 1mm 缝 0.03）
        // 55~70%：偏心轮从上方落入孔位
        // 70~100%：偏心轮旋转锁紧（箭头OK则 0→180° 并拉紧缝隙，NO 则只转 35° 卡死）
        var seamGap = 0.03;
        if (p <= 0.25) {
          var u = p / 0.25;
          xOff = -2.7;
          camDrop = 1.6;
          stage = '① 预装连接螺杆（偏心轮先不装或箭头先对孔）';
          res = '螺杆与层板预埋孔旋紧固定，露出杆头长度要按说明书，别拧穿板面。';
        } else if (p <= 0.55) {
          var u2 = (p - 0.25) / 0.30;
          xOff = -2.7 + u2 * (2.3 - seamGap); // shelf 中心 -2.7 -> -0.4
          camDrop = 1.6 - u2 * 1.0;
          stage = '② 对孔合拢：把螺杆杆头水平插入立板对应孔';
          res = '垂直平推靠紧，不要斜着硬砸——否则预埋螺母会被拉松或孔口崩边。';
        } else if (p <= 0.70) {
          var u3 = (p - 0.55) / 0.15;
          xOff = -0.4 - seamGap;
          camDrop = 0.6 * (1 - u3) + 0.12;
          stage = '③ 垂直放入偏心轮，先确认箭头对准螺杆孔！';
          res = ok ? '红色箭头指向螺杆方向（侧面进杆孔），此时偏心轮内凹槽与螺杆圆环卡位对齐。' : '❌ 当前箭头没对准进杆孔：内部轨道没有和螺杆对齐，直接转会把螺杆头卡住！';
        } else {
          var u4 = (p - 0.70) / 0.30;
          camDrop = 0.12;
          if (ok) {
            camAng = u4 * 180;
            seamGap = 0.03 * (1 - u4) + 0.004;
            xOff = -0.4 - seamGap;
            stage = '④ 顺时针旋转偏心轮约 180°（对准锁紧图标）';
            res = '✅ 偏心凸轮带动弧形槽拉紧螺杆，两块板严丝合缝贴合。';
            tone = 'ok';
          } else {
            camAng = Math.min(35, u4 * 35);
            seamGap = 0.03 + u4 * 0.18; // 越拧越被顶开！
            xOff = -0.4 - seamGap;
            stage = '④ ❌ 未对孔硬拧偏心轮';
            res = '❌ 凸轮边缘直接顶在螺杆头上：越拧板缝反而被顶开，用力猛了还会掰裂偏心轮！';
            tone = 'danger';
          }
        }
        shelfGroup.position.x = xOff;
        camGroup.position.set(-1.05, camDrop, 0);
        camGroup.rotation.z = -camAng * Math.PI / 180;
        boltGroup.rotation.x = p <= 0.25 ? (p / 0.25) * Math.PI * 6 : 0;

        ctx.setReadout('stage', stage, tone || 'ok');
        ctx.setReadout('gap', (seamGap / 0.6 * 18).toFixed(2) + ' mm', seamGap < 0.012 ? 'ok' : (seamGap > 0.1 ? 'danger' : 'warn'));
        ctx.setReadout('camAng', Math.round(camAng) + '°' + (camAng > 190 ? '（过拧！）' : ''));
        ctx.setReadout('result', res, tone || (p < 0.7 ? 'warn' : 'ok'));
        lblCam.set(ok ? '箭头对孔 → 可顺畅锁紧' : '箭头未对孔 → 卡死', ok ? '#ffb454' : '#ff5252');
      }

      return finish3D(b, update, null, null);
    }
  });
})();
