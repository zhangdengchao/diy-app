/* ============================================================
 * demos-3d-b.js · 第二批 7 个 3D 交互动画演示
 * 绑定课程：f04, f08, f10, d03, d06, d05, p05
 * ============================================================ */
(function () {
  'use strict';
  var D = window.DZ_DEMOS, K = window.DZ_KIT;
  if (!D || !K) return;
  var T = window.THREE;

  function mat(color, opts) {
    var o = { color: color, roughness: 0.55, metalness: 0.2 };
    if (opts) for (var k in opts) o[k] = opts[k];
    return new T.MeshStandardMaterial(o);
  }
  function box(w, h, d, color, x, y, z, parent) {
    var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(color));
    if (x !== undefined) m.position.set(x, y, z);
    if (parent) parent.add(m);
    return m;
  }
  function cyl(rt, rb, h, color, seg, x, y, z, parent) {
    var m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 32), mat(color, { metalness: 0.35, roughness: 0.4 }));
    if (x !== undefined) m.position.set(x, y, z);
    if (parent) parent.add(m);
    return m;
  }
  function edgesOf(mesh, color, opacity) {
    var el = new T.LineSegments(new T.EdgesGeometry(mesh.geometry), new T.LineBasicMaterial({ color: color || 0x000000, transparent: true, opacity: opacity || 0.3 }));
    mesh.add(el);
    return el;
  }
  function basicScene(ctx, camPos, target) {
    var r = K.makeRenderer(ctx);
    var scene = new T.Scene();
    var sz = ctx.size();
    var camera = new T.PerspectiveCamera(38, sz.w / sz.h, 0.05, 90);
    camera.position.set(camPos[0], camPos[1], camPos[2]);
    scene.add(new T.HemisphereLight(0xffffff, 0x3a2f24, 1.15));
    var dir = new T.DirectionalLight(0xfff2df, 1.45); dir.position.set(5, 9, 6); scene.add(dir);
    var dir2 = new T.DirectionalLight(0x9fc4ff, 0.5); dir2.position.set(-6, 3, -4); scene.add(dir2);
    var orbit = K.makeOrbit(ctx, camera, target || [0, 0, 0], { minDistance: 2, maxDistance: 20 });
    return { r: r, scene: scene, camera: camera, orbit: orbit, labels: [] };
  }
  function label(parent, text, x, y, z, opts) {
    opts = opts || {};
    if (opts.color === undefined) opts.color = '#f4ece2';
    if (opts.bg === undefined) opts.bg = 'rgba(24,19,15,.85)';
    if (opts.height === undefined) opts.height = 0.25;
    var l = K.label(text, opts, parent);
    l.sprite.position.set(x, y, z);
    return l;
  }
  function finish3D(b, updateFn, frameFn) {
    var labels = b.labels || [];
    return {
      update: function (s, key) { updateFn(s, key); b.r.render(b.scene, b.camera); },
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
      }
    };
  }
  // 把一根单位长度（沿 +Y）的杆件放到 p1->p2 之间
  var _UP = null;
  function placeBar(mesh, x1, y1, z1, x2, y2, z2, thickScale) {
    if (!_UP) _UP = new T.Vector3(0, 1, 0);
    var dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
    var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
    mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    mesh.quaternion.setFromUnitVectors(_UP, new T.Vector3(dx / len, dy / len, dz / len));
    mesh.scale.set(thickScale || 1, len, thickScale || 1);
  }
  // 由 XZ 平面 4 点多边形沿 Y 挤出高度 h 的棱柱（用于精确斜切梯形木板）
  function prism4(pts, h, color) {
    var pos = [], y0 = -h / 2, y1 = h / 2;
    function tri(ax, ay, az, bx, by, bz, cx, cy, cz) { pos.push(ax, ay, az, bx, by, bz, cx, cy, cz); }
    // 扇形三角化四边形 (0,1,2) (0,2,3)
    function quadY(a, b, c, d, y, flip) {
      if (!flip) { tri(a[0], y, a[1], c[0], y, c[1], b[0], y, b[1]); tri(a[0], y, a[1], d[0], y, d[1], c[0], y, c[1]); }
      else { tri(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1]); tri(a[0], y, a[1], c[0], y, c[1], d[0], y, d[1]); }
    }
    quadY(pts[0], pts[1], pts[2], pts[3], y1, false);
    quadY(pts[0], pts[1], pts[2], pts[3], y0, true);
    for (var j = 0; j < 4; j++) {
      var q0 = pts[j], q1 = pts[(j + 1) % 4];
      tri(q0[0], y0, q0[1], q1[0], y0, q1[1], q1[0], y1, q1[1]);
      tri(q0[0], y0, q0[1], q1[0], y1, q1[1], q0[0], y1, q0[1]);
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    var m = new T.Mesh(g, mat(color, { roughness: 0.75 }));
    m.material.side = T.DoubleSide;
    return m;
  }
  function fallback2D(ctx, title, drawFn) {
    function render() {
      var o = ctx.clear2D(); if (!o) return;
      var g = o.g, w = o.w, h = o.h, pal = o.pal;
      K.rr(g, 14, 12, w - 28, h - 24, 12);
      g.fillStyle = K.withAlpha(pal.panel, 0.9); g.fill(); g.strokeStyle = pal.line2; g.stroke();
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
   * 1. f04 · 膨胀管/膨胀螺栓/蝶形锚栓孔内胀开
   * ============================================================ */
  D.register('f04', {
    emoji: '🧱', kind: '3d', title: '膨胀锚栓在墙孔里如何「胀开咬合」', height: 290,
    goal: '透视墙体内部看普通尼龙胀管、金属膨胀螺栓与蝶形空腔锚栓的展开方式，理解为什么墙面材质选错锚栓会拉脱。',
    hint: '切到「空心墙/石膏板夹层」再分别切换三种锚栓：普通楔形胀管在空腔里抓不住墙，而蝶形两翼能大面积托住背板。',
    controls: [
      { key: 'type', type: 'segmented', label: '锚栓类型', value: 'nylon', options: [['nylon', '尼龙楔形膨胀管'], ['metal', '金属膨胀螺栓'], ['butterfly', '蝶形空腔锚栓']] },
      { key: 'wall', type: 'segmented', label: '墙体内部环境', value: 'solid', options: [['solid', '实心混凝土/砖墙'], ['cavity', '空心腔体（石膏板/空心砖）']] },
      { key: 'screwIn', type: 'slider', label: '螺丝拧入深度', min: 0, max: 100, step: 1, value: 0, fmt: function (v) { return v + '%'; } }
    ],
    readouts: [
      { k: 'spread', label: '锚固展开尺寸（折算 mm）' },
      { k: 'hold', label: '锚固有效性与抓力' },
      { k: 'pull', label: '抗拉拔承载估算' },
      { k: 'tip', label: '安装要点提示' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '锚栓径向展开示意', function (g, w, h, pal, s) {
          var cx = w * 0.55, cy = h * 0.5;
          g.fillStyle = pal.amber; g.globalAlpha = 0.3;
          g.fillRect(cx - 30, 40, 60, h - 80); g.globalAlpha = 1;
          var spread = 8 + (s.screwIn || 0) * 0.5;
          g.fillStyle = pal.ok;
          g.fillRect(cx - spread, cy - 12, spread * 2, 24);
          g.fillStyle = pal.tx2; g.fillRect(20, cy - 5, w * 0.6, 10);
        });
      }
      var b = basicScene(ctx, [3.4, 4.2, 7.6], [0.2, 0.2, 0]);
      b.labels = [];
      // 墙体做成前半透明盖 + 后半实体，方便看孔内锚栓
      var wallBack = box(2.6, 4.8, 1.4, '#b65a3c', 0.8, 0, -0.95, b.scene); edgesOf(wallBack, 0x4a1c10, 0.35);
      var wallFront = new T.Mesh(new T.BoxGeometry(2.6, 4.8, 1.1), new T.MeshPhongMaterial({ color: 0xc96a48, transparent: true, opacity: 0.2, side: T.DoubleSide }));
      wallFront.position.set(0.8, 0, 0.3); b.scene.add(wallFront);
      // 空心腔体示意框（空心墙模式下隐藏前腔薄壁并露出大空腔）
      var cavityBox = new T.Mesh(new T.BoxGeometry(2.2, 4.2, 1.9), new T.MeshBasicMaterial({ color: 0x15100c, transparent: true, opacity: 0.9 }));
      cavityBox.position.set(0.8, 0, -0.3); b.scene.add(cavityBox);
      var plateBoard = box(0.22, 4.8, 2.8, '#d8d2c8', -0.5, 0, 0, b.scene); edgesOf(plateBoard, 0x666666, 0.4); // 石膏板外层薄板
      // 挂架铁片（墙外左侧）
      var bracket = box(0.14, 3.4, 2.4, '#5c6b7a', -0.78, 0, 0, b.scene); edgesOf(bracket, 0xaabbcc, 0.5);

      // 通用螺杆组（从左侧 x 负方向穿入）
      var screwGroup = new T.Group(); b.scene.add(screwGroup);
      var sh = cyl(0.13, 0.13, 3.0, '#cfd8e3', 16, -0.2, 0, 0, screwGroup); sh.rotation.z = Math.PI / 2;
      var hd = cyl(0.28, 0.28, 0.16, '#8e9aa8', 6, -1.75, 0, 0, screwGroup); hd.rotation.z = Math.PI / 2;

      // 尼龙胀管 4 瓣（围绕中心，外扩张开）
      var petals = [];
      for (var i = 0; i < 4; i++) {
        var pg = new T.Group(); b.scene.add(pg);
        var pm = box(1.25, 0.22, 0.45, '#4aa3df', 0, 0, 0, pg); edgesOf(pm, 0x1a4e75, 0.5);
        petals.push(pg);
      }
      // 内锥形胀芯（随螺杆深入把瓣向外顶）
      var coneCore = new T.Mesh(new T.ConeGeometry(0.45, 0.7, 20), mat('#ffb454', { metalness: 0.4 }));
      coneCore.rotation.z = -Math.PI / 2; b.scene.add(coneCore);

      // 金属膨胀外管（左右两半圆筒壳，胀开）
      var shells = [];
      for (var s = 0; s < 2; s++) {
        var sm = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 1.5, 20, 1, true, s === 0 ? 0 : Math.PI, Math.PI), new T.MeshPhongMaterial({ color: 0xb8c4d0, metalness: 0.65, side: T.DoubleSide }));
        sm.rotation.z = Math.PI / 2; b.scene.add(sm);
        shells.push(sm);
      }

      // 蝶形两翼（铰接在管体上，旋转展开）
      var wingL = new T.Group(), wingR = new T.Group();
      wingL.position.set(0.25, 0.28, 0); wingR.position.set(0.25, -0.28, 0);
      b.scene.add(wingL, wingR);
      var wlm = box(0.2, 0.9, 0.55, '#ffb454', 0, 0.42, 0, wingL); edgesOf(wlm, 0x7a4a00, 0.5);
      var wrm = box(0.2, 0.9, 0.55, '#ffb454', 0, -0.42, 0, wingR); edgesOf(wrm, 0x7a4a00, 0.5);
      var neck = cyl(0.26, 0.26, 0.95, '#4aa3df', 20, 0.25, 0, 0, b.scene); neck.rotation.z = Math.PI / 2;

      b.labels.push(label(b.scene, '外层墙体/石膏板（半透明透视）', -1.0, 2.65, 0));
      b.labels.push(label(b.scene, '挂架', -1.8, 1.4, 0, { height: 0.22 }));

      function update(st) {
        var t = st.type || 'nylon', wall = st.wall || 'solid', p = (st.screwIn || 0) / 100;
        var isCav = wall === 'cavity';
        cavityBox.visible = isCav;
        plateBoard.visible = isCav;
        // 实心墙时腔体黑盒隐藏，墙前片与后片合并视觉；给膨胀构件位置留出空间
        wallBack.position.x = isCav ? 1.55 : 0.8;
        wallBack.scale.x = isCav ? 0.55 : 1; // 空腔时后退加厚墙体衬底示意背衬

        var spreadScale = Math.sin(p * Math.PI * 0.5); // 0..1 渐进展开
        var spreadMm = 0, holdTxt = '', holdTone = '', pullKg = 0, tipTxt = '';

        // 隐藏全部再按类型显示
        petals.forEach(function (g) { g.visible = t === 'nylon'; });
        coneCore.visible = t === 'nylon';
        shells.forEach(function (m) { m.visible = t === 'metal'; });
        wingL.visible = wingR.visible = neck.visible = t === 'butterfly';

        if (t === 'nylon') {
          var r = 0.26 + spreadScale * 0.44; // 径向偏移
          for (var i = 0; i < 4; i++) {
            var a = i * Math.PI / 2 + Math.PI / 4;
            petals[i].position.set(0.35, Math.cos(a) * r, Math.sin(a) * r);
            petals[i].rotation.x = -a + Math.PI / 2;
            petals[i].rotation.z = -0.18 * spreadScale;
          }
          coneCore.position.set(-0.1 + p * 0.85, 0, 0);
          screwGroup.position.x = (1 - p) * 1.1 - p * 0.4;
          spreadMm = 8 + spreadScale * (8.5 * 2); // 直径近似
          if (p < 0.2) {
            pullKg = 5; holdTxt = '尚未拧紧：胀管未胀开，挂架能被直接拉出'; holdTone = 'danger';
            tipTxt = '先把挂架贴墙套入敲齐，再拧入螺丝到完全胀开。';
          } else if (isCav) {
            pullKg = 6 + spreadScale * 8; holdTxt = '❌ 在空腔里膨胀段悬空张开，周围没有实心壁可压紧！'; holdTone = 'danger';
            tipTxt = '空腔墙请换「蝶形/飞机锚栓」或加长跨腔锚栓，不能单靠普通尼龙楔形胀管。';
          } else {
            pullKg = 18 + spreadScale * 62; holdTxt = p > 0.9 ? '✅ 四瓣充分胀开，锥面紧压实心孔壁摩擦锁死' : '胀开中 · 继续拧至贴合紧固'; holdTone = p > 0.9 ? 'ok' : 'warn';
            tipTxt = '孔深 = 管长 + 10mm；钻孔灰粉吹-刷-吹清干净，握力才不打折。';
          }
        } else if (t === 'metal') {
          var rr = 0.3 + spreadScale * 0.48;
          shells[0].position.set(0.4, rr, 0); shells[1].position.set(0.4, -rr, 0);
          shells[0].scale.set(1, 1, 1 + spreadScale * 0.2); shells[1].scale.copy(shells[0].scale);
          screwGroup.position.x = (1 - p) * 1.3 - p * 0.35;
          spreadMm = 10 + spreadScale * 10;
          if (p < 0.25) {
            pullKg = 8; holdTxt = '锥头未进入管尾 · 外管尚未张开'; holdTone = 'warn';
            tipTxt = '金属膨胀螺栓先敲入孔底，拧螺母/螺杆把锥头拉进管内撑开管壁。';
          } else if (isCav) {
            pullKg = 12 + spreadScale * 12; holdTxt = '❌ 空腔内金属管膨胀尺度仍填不满大空腔，受力容易拉出'; holdTone = 'danger';
            tipTxt = '金属重型膨胀螺栓是给实心混凝土/实心砖用的，别硬塞进石膏板腔体。';
          } else {
            pullKg = 40 + spreadScale * 140; holdTxt = '✅ 高强度钢外管压紧孔壁，适合重型挂架锚固'; holdTone = 'ok';
            tipTxt = '混凝土钻孔需清孔到位；边距离墙边缘太近可能把边缘撑裂。';
          }
        } else {
          // 蝶形两翼：未拧时垂直收拢（wing 旋转 ±75°），拧紧时旋转至水平展开托住背板
          var ang = (1 - spreadScale) * 1.25; // rad: 1.25 rad ≈ 72° 收拢
          wingL.rotation.z = -ang; // 上翼从竖直倾向外张开成水平
          wingR.rotation.z = -ang;
          wingL.position.set(0.0, 0.28, 0); wingR.position.set(0.0, -0.28, 0);
          screwGroup.position.x = (1 - p) * 0.9;
          spreadMm = 8 + spreadScale * 32; // 翼展约 40mm
          if (isCav) {
            pullKg = 10 + spreadScale * 35;
            holdTxt = p > 0.85 ? '✅ 两翼在背板内侧完全展开成「伞面」，大面积托住薄板背面' : '两翼正在背板后方展开…';
            holdTone = p > 0.85 ? 'ok' : 'warn';
            tipTxt = '蝶形/飞机锚栓的杀手锏就是「背面展开大伞」，专为空心腔体而生。';
          } else {
            pullKg = 8 + spreadScale * 10;
            holdTxt = p > 0.85 ? '实心墙里两翼顶在孔底硬展开，容易把管身别弯——选错锚栓类型' : '实心墙钻孔空间不足，蝶形翼难以完全水平展开';
            holdTone = 'warn';
            tipTxt = '实心墙直接用尼龙楔形胀管或金属膨胀螺栓即可，不必用蝶形空腔锚栓。';
          }
        }
        neck.position.x = 0.25;
        ctx.setReadout('spread', '约 φ' + spreadMm.toFixed(0) + ' mm（展开外径/翼展）');
        ctx.setReadout('hold', holdTxt, holdTone);
        ctx.setReadout('pull', '约 ' + Math.round(pullKg) + ' kgf（示意估算值）', holdTone);
        ctx.setReadout('tip', tipTxt);
      }

      return finish3D(b, update, null);
    }
  });

  /* ============================================================
   * 2. f08 · 35mm 铰链开合 + K 值 + 盖位 + 左右调缝
   * ============================================================ */
  D.register('f08', {
    emoji: '🚪', kind: '3d', title: '35mm 杯式铰链开合与盖位几何（俯视剖面）', height: 300,
    goal: '从俯视剖面看清柜侧板、底座、铰链臂、35mm 杯孔与门板之间的联动，理解全盖/半盖/内嵌差别与杯边距 K 的意义。',
    hint: '拖动「开门角度」从 0° 到 110° 看门板绕杯孔铰接轴转出；切换盖位观察门板盖住立板侧棱的比例变化。',
    controls: [
      { key: 'angle', type: 'slider', label: '开门角度', min: 0, max: 110, step: 1, value: 20, fmt: function (v) { return v + '°'; } },
      { key: 'cover', type: 'segmented', label: '门板盖位（与立板关系）', value: 'full', options: [['full', '全盖·直臂'], ['half', '半盖·中弯'], ['inset', '内嵌·大弯']] },
      { key: 'k', type: 'slider', label: '杯边距 K（杯外壁距门边）', min: 3, max: 8, step: 0.5, value: 5, fmt: function (v) { return v.toFixed(1) + ' mm'; } },
      { key: 'sideAdj', type: 'slider', label: '左右缝隙调节（底座移动）', min: -3, max: 3, step: 0.2, value: 0, fmt: function (v) { return (v > 0 ? '+' : '') + v.toFixed(1) + ' mm'; } }
    ],
    readouts: [
      { k: 'cupPos', label: '杯孔中心距门边' },
      { k: 'coverInfo', label: '当前盖位说明' },
      { k: 'gapInfo', label: '与相邻门板/立板间隙' },
      { k: 'fit', label: '几何配合检查' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '杯式铰链开门轨迹（俯视）', function (g, w, h, pal, s) {
          var hx = w * 0.3, hy = h * 0.55, a = (s.angle || 0) * Math.PI / 180;
          g.fillStyle = pal.acc; g.fillRect(hx - 10, hy - 70, 14, 80);
          g.save(); g.translate(hx, hy); g.rotate(a);
          g.fillStyle = pal.ok; g.fillRect(0, -8, w * 0.42, 14);
          g.restore();
          g.fillStyle = pal.tx; g.font = '12px sans-serif'; g.fillText('门开启角 ' + (s.angle || 0) + '°', 24, h - 26);
        });
      }
      var b = basicScene(ctx, [2.2, 12.2, 11.2], [-0.5, -0.2, -0.8]);
      b.labels = [];
      var scale = 0.028; // 1mm -> 0.028 单位（杯径35mm -> 0.98 单位）
      var thickMm = 18;
      var doorT = thickMm * scale; // 门板厚 0.504
      var sideT = thickMm * scale; // 立板厚 0.504

      // 柜体立板：沿 +Z 延伸（前缘 z=0，往后 z=4.2），X ∈ [-sideT/2, +sideT/2]
      var sideBoard = box(sideT, 3.8, 4.4, '#c99a5b', 0, -1.3, 2.2, b.scene);
      edgesOf(sideBoard, 0x5c3a12, 0.7);
      // 半透明矮化立板方便俯视看杯孔
      sideBoard.material.transparent = true; sideBoard.material.opacity = 0.85;
      b.labels.push(label(b.scene, '柜体立板（俯视断面）', 1.6, 0.9, 2.6, { height: 0.24 }));

      // 底座固定板（装在立板内/外侧，调节时沿 Z 移动代表前后调缝，沿 X 移动代表左右门缝）
      var basePlate = box(0.12, 0.2, 1.4, '#8e9aa8', -sideT / 2 - 0.06, 0, 0.6, b.scene);
      edgesOf(basePlate, 0x222222, 0.5);

      // 门组：doorPivot 是绕杯孔中心/铰接点旋转的轴心组
      var doorPivot = new T.Group(); b.scene.add(doorPivot);
      var doorMesh = box(doorT, 3.8, 6.0, '#e3be85', 0, -1.3, 0, doorPivot);
      edgesOf(doorMesh, 0x5c3a12, 0.75);
      // 门扇把手提示条
      box(0.08, 0.9, 0.12, '#4b5563', -doorT / 2 - 0.05, -1.0, -5.2, doorPivot);

      // 杯体（圆筒沉在门内面）+ 法兰圈 + 杯中心十字线（挂在 doorPivot 上）
      var cupGroup = new T.Group(); doorPivot.add(cupGroup);
      var cupBody = cyl(0.48, 0.48, 0.32, '#b8c4d0', 32, 0, 0, 0, cupGroup);
      var cupFlange = new T.Mesh(new T.TorusGeometry(0.53, 0.045, 10, 32), mat('#dce4ee', { metalness: 0.7 }));
      cupFlange.rotation.x = Math.PI / 2; cupGroup.add(cupFlange);
      box(0.7, 0.03, 0.03, '#ff5252', 0, 0.24, 0, cupGroup);
      box(0.03, 0.03, 0.7, '#ff5252', 0, 0.24, 0, cupGroup);

      // 活动铰链臂（单位长沿 Y，连接底座前端与杯体连杆点，只缩放不重建）
      var arm = box(0.34, 1.0, 0.22, '#b8c4d0', 0, 0, 0, b.scene); edgesOf(arm, 0x222222, 0.5);
      var armJoint = new T.Mesh(new T.SphereGeometry(0.15, 16, 12), mat('#74a9ff', { metalness: 0.5 }));
      b.scene.add(armJoint);

      var lblCup = label(cupGroup, '', 0, 0.95, 0, { height: 0.22, color: '#74a9ff', depthTest: false }); b.labels.push(lblCup);

      function update(st) {
        var Kmm = st.k || 5;
        var cupCenterFromEdgeMm = 17.5 + Kmm; // 35/2 + K
        // 立板外侧（左侧 x = -sideT/2）为参考面。门板合拢时立在立板前缘（z=0 向左为外、z<0 为柜前空间）。
        // 全盖：门板盖住立板厚度的全部（从俯视断面看门板沿 X 覆盖立板外侧棱）；为清晰展示门板与立板平面关系，门板关闭时位于柜前 z ∈ [-6, 0]，沿 X 位置按盖位微调：
        // 定义门板内侧贴合面（全盖贴在立板外侧棱平面上）：innerX
        var sideAdjScene = (st.sideAdj || 0) * scale;
        var innerX, doorZOffset;
        if (st.cover === 'inset') {
          // 内嵌：门扇收进立板内侧 X>0 区域，且门板前表面与立板前缘齐平（门板跨 z ∈ [0,6]）
          innerX = sideT / 2 + 0.18 + sideAdjScene; // 距立板内侧面留缝
          doorZOffset = 3.05; // door 局部中心相对旋转中心偏移（下面整体设定）
        } else if (st.cover === 'half') {
          innerX = -sideT / 2 - doorT * 0.5 + sideAdjScene;
          doorZOffset = -3.0;
        } else {
          innerX = -sideT / 2 - doorT + 0.02 + sideAdjScene; // 盖满立板外侧棱（约留 0.7mm 缝）
          doorZOffset = -3.0;
        }

        // 门局部坐标系（未旋转时）：门内侧面位于局部 x = -doorT/2 或 +doorT/2？
        // 设门体局部中心为 (0,0,0)，厚 doorT（沿局部 X），长 6.0（沿局部 Z），靠杯孔一端局部 Z 在 -doorZOffset 计算：
        // 杯孔在门上的局部位置：距「铰侧门边」cupCenterFromEdgeMm。
        // 对 full/half：铰侧门边在门 Z 局部 +3.0 端（靠立板前缘），门向局部 -Z 延伸。
        // 杯体嵌在门内侧面：full 门内侧面朝向 +X（朝向立板外侧 x=-sideT/2）→ 局部 +X 面为内面！
        // 检查：doorPivot 放在杯孔铰接点世界坐标，cupGroup 放局部 (0,0,0)，doorMesh 相对 cupGroup 偏移使得杯中心落在门内。
        // 杯中心距门内面深度：杯深约 12.5mm，杯心约在板厚中间偏内 → 沿 X 偏移 cupOffsetX = doorT/2 - 0.17
        var cupOffX;
        if (st.cover === 'inset') {
          // 内嵌门在立板内侧 x>0，门朝向立板内侧面（局部 -X 面为内面）
          cupOffX = -doorT / 2 + 0.17;
        } else {
          cupOffX = doorT / 2 - 0.17;
        }
        // 杯孔中心局部 Z 距铰侧门边 cupCenterFromEdgeMm*scale，在门上沿 Z 位置：
        var cupFromHingeScene = cupCenterFromEdgeMm * scale; // ≈0.63 单位
        // 旋转轴心放在立板前缘外侧铰接销位置（杯中心附近）：简单且物理近似——让 doorPivot 轴心位于杯中心与立板交界的铰接销位置：
        var pivotX = (st.cover === 'inset' ? (sideT / 2 + sideAdjScene) : (-sideT / 2 - 0.08 + sideAdjScene));
        var pivotZ = st.cover === 'inset' ? (0.35) : (-0.32);
        doorPivot.position.set(pivotX, 0, pivotZ);

        // 旋转角：门打开向柜外（-X）转
        var openRad = (st.angle || 0) * Math.PI / 180;
        doorPivot.rotation.y = st.cover === 'inset' ? openRad : openRad;

        // 计算门体相对 doorPivot 的局部偏移，使 angle=0 时门正好位于目标位置：
        // 目标杯中心世界位置（angle=0 时）：
        var cupWorldX0 = innerX + (st.cover === 'inset' ? 0.17 : -0.17);
        var cupWorldZ0 = st.cover === 'inset' ? (cupFromHingeScene) : (-cupFromHingeScene);
        // doorPivot 旋转 R 后，cupGroup 局部位置 c_local 满足 R*c_local + pivot = cupWorld0（在 angle=0 即 R=I 时）→ c_local = cupWorld0 - pivot
        cupGroup.position.set(cupWorldX0 - pivotX, 0, cupWorldZ0 - pivotZ);
        // doorMesh 相对 cupGroup：杯中心在门内，沿 Z 方向距铰侧门边 cupFromHingeScene → 门中心距杯中心再沿 -Z 走 (3.0 - cupFromHingeScene)
        doorMesh.position.set(st.cover === 'inset' ? 0.17 - doorT / 2 : -0.17 + doorT / 2, -1.3, st.cover === 'inset' ? (3.0 - cupFromHingeScene) : -(3.0 - cupFromHingeScene));
        doorMesh.position.x = (cupWorldX0 - innerX); // doorMesh 中心在 X 上相对杯中心微调
        // 重新精确设定 doorMesh 相对 doorPivot 的位置：
        // 目标 door 中心世界 X0：full 为 innerX + doorT/2，half 同公式 innerX 为内侧面 X，inset 内侧面在 X 正向内侧（innerX 是门中心偏内？统一 innerX 为「门靠柜一侧的表面 X」）
        var surfX = (st.cover === 'inset') ? innerX : innerX;
        var doorCenterX0 = st.cover === 'inset' ? (surfX + doorT / 2) : (surfX - doorT / 2);
        doorMesh.position.set(doorCenterX0 - pivotX, -1.3, (st.cover === 'inset' ? (cupFromHingeScene + (3.0 - cupFromHingeScene)) : -(cupFromHingeScene + (3.0 - cupFromHingeScene))));
        // Z 中心：门铰侧门边在 Z = 0（inset 门嵌入后铰侧门边在 z=0.05），门往 -Z（或 inset +Z）延伸 6.0
        var hingeEdgeZ0 = st.cover === 'inset' ? 0.05 : 0.0;
        var doorCenterZ0 = hingeEdgeZ0 + (st.cover === 'inset' ? 3.0 : -3.0);
        doorMesh.position.z = doorCenterZ0 - pivotZ;
        cupGroup.position.z = (hingeEdgeZ0 + (st.cover === 'inset' ? cupFromHingeScene : -cupFromHingeScene)) - pivotZ;
        cupGroup.position.x = doorCenterX0 - pivotX + (st.cover === 'inset' ? (-doorT / 2 + 0.16) : (doorT / 2 - 0.16));
        // 杯体圆柱默认沿 Y 轴，旋转成沿 X 轴嵌在门侧
        cupBody.rotation.z = Math.PI / 2;
        cupFlange.rotation.z = Math.PI / 2; cupFlange.rotation.y = Math.PI / 2;

        // 底座位置与铰链臂连接
        basePlate.position.set(-sideT / 2 - 0.05, 0, 0.65);
        // 取杯世界坐标与底座世界坐标画铰链臂
        doorPivot.updateMatrixWorld(true);
        var cupW = new T.Vector3(); cupGroup.getWorldPosition(cupW);
        placeBar(arm, -sideT / 2 - 0.02, 0, 0.62, cupW.x, 0, cupW.z, 1);
        armJoint.position.set(cupW.x, 0.22, cupW.z);

        ctx.setReadout('cupPos', (17.5 + Kmm).toFixed(1) + ' mm（= 35/2 + K=' + Kmm.toFixed(1) + '）');
        var coverTxt = st.cover === 'full' ? '全盖（直臂）：门板盖住整块立板外侧棱，常见于无中立板单门或两扇门各盖各自外侧立板。' :
          (st.cover === 'half' ? '半盖（中弯）：两扇门各盖同一块中立板的一半（约 8~9mm）。' : '内嵌（大弯）：门板藏进柜框开口内侧，外表面与柜框前缘齐平。');
        ctx.setReadout('coverInfo', coverTxt);

        var gapMm = (st.cover === 'inset' ? (0.18 / scale) : 1.5) + (st.sideAdj || 0);
        ctx.setReadout('gapInfo', '门板侧向偏调折合缝量 ' + gapMm.toFixed(1) + ' mm（目标约 2mm）', Math.abs(gapMm - 2) < 1 ? 'ok' : 'warn');
        var fitTxt = '杯孔距门边合理，门板开合顺畅不刮立板。';
        var fitTone = 'ok';
        if (Kmm < 3.5) { fitTxt = 'K 偏小（接近 3mm）：杯孔离门边很近，硬木易裂且门边易顶底座，需确认铰链臂弯度匹配。'; fitTone = 'warn'; }
        if (Kmm > 7 && st.cover === 'full') { fitTxt = 'K 偏大（8mm）：杯中心离门边远，同一直臂下门关拢后外表面会往外错台或压紧侧板，注意用对应底座补偿。'; fitTone = 'warn'; }
        ctx.setReadout('fit', fitTxt, fitTone);
        lblCup.set('杯心距门边 ' + (17.5 + Kmm).toFixed(1) + ' mm', '#74a9ff');
      }

      return finish3D(b, update, null);
    }
  });

  /* ============================================================
   * 3. f10 · 三节滑轨逐段伸出 + 防八字平行度
   * ============================================================ */
  D.register('f10', {
    emoji: '📥', kind: '3d', title: '三节滑轨逐段伸出原理与「八字滑轨」自弹实验', height: 290,
    goal: '看清三节轨的「外轨固定、中轨走半程、内轨随抽屉走全程」，并实验左右轨不平行（外八字/内八字）为什么会让抽屉自己滑出或卡死。',
    hint: '拉出 100% 再切「按住释放拨片」看内外轨完全分离脱钩；把「前端间距偏差」拉到 3mm 看抽屉外八字自滑。',
    controls: [
      { key: 'ext', type: 'slider', label: '抽屉拉出比例', min: 0, max: 100, step: 1, value: 0, fmt: function (v) { return v + '%'; } },
      { key: 'para', type: 'slider', label: '左右轨前端间距偏差（八字程度）', min: -3, max: 3, step: 0.2, value: 0, fmt: function (v) { return (v > 0 ? '+' : '') + v.toFixed(1) + ' mm'; } },
      { key: 'unlatch', type: 'segmented', label: '释放拨片（脱钩）', value: '0', options: [['0', '正常锁合'], ['1', '按住释放拨片']] }
    ],
    readouts: [
      { k: 'innerExt', label: '内轨（随抽屉）伸出量' },
      { k: 'midExt', label: '中轨伸出量' },
      { k: 'paraState', label: '平行度判断（目标 ≤1mm）' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '三节轨速度比 0 : 1/2 : 1', function (g, w, h, pal, s) {
          var ext = (s.ext || 0) * 1.6;
          g.strokeStyle = pal.mut; g.lineWidth = 8; g.beginPath(); g.moveTo(w * 0.3, h * 0.35); g.lineTo(w * 0.75, h * 0.35); g.stroke();
          g.strokeStyle = pal.blue; g.lineWidth = 6; g.beginPath(); g.moveTo(w * 0.3, h * 0.5); g.lineTo(w * 0.6 + ext * 0.5, h * 0.5); g.stroke();
          g.strokeStyle = pal.ok; g.lineWidth = 6; g.beginPath(); g.moveTo(w * 0.3, h * 0.65); g.lineTo(w * 0.6 + ext, h * 0.65); g.stroke();
        });
      }
      var b = basicScene(ctx, [5.2, 6.8, 8.6], [0.8, 0, 0]);
      b.labels = [];
      var root = new T.Group(); b.scene.add(root);

      // 柜体左右内壁（浅透明框）
      var cabMat = mat('#b58b55', { transparent: true, opacity: 0.22, depthWrite: false });
      var cabL = new T.Mesh(new T.BoxGeometry(5.6, 2.4, 0.18), cabMat); cabL.position.set(0.5, 0, -2.1); root.add(cabL);
      var cabR = cabL.clone(); cabR.position.z = 2.1; root.add(cabR);
      b.labels.push(label(root, '柜体内侧（透明示意）', -1.2, 1.6, -2.1));

      // 滑轨对组（两组：左 z<0，右 z>0，随 para 产生角度偏斜）
      var slideL = new T.Group(), slideR = new T.Group();
      slideL.position.z = -1.65; slideR.position.z = 1.65;
      root.add(slideL, slideR);

      function buildRailSet(parent) {
        // 外轨（固定在柜体）
        var outer = box(4.2, 0.34, 0.12, '#7d8b99', 0, 0, 0, parent); edgesOf(outer, 0x222222, 0.5);
        // 中轨
        var mid = box(4.2, 0.24, 0.14, '#aeb8c4', 0, 0, 0.08, parent); edgesOf(mid, 0x222222, 0.4);
        // 内轨（装在抽屉侧板上）
        var inner = box(4.2, 0.16, 0.16, '#ff9f43', 0, 0, 0.16, parent); edgesOf(inner, 0x553300, 0.5);
        // 滚珠保持架小珠串
        var beads = new T.Group(); parent.add(beads);
        for (var i = 0; i < 14; i++) {
          var s = new T.Mesh(new T.SphereGeometry(0.055, 8, 8), mat('#e5edf7', { metalness: 0.8, roughness: 0.2 }));
          s.position.set(-1.8 + i * 0.28, 0.08, 0.12); beads.add(s);
        }
        return { outer: outer, mid: mid, inner: inner, beads: beads };
      }
      var rl = buildRailSet(slideL), rr = buildRailSet(slideR);

      // 抽屉盒（挂在两侧内轨上，由 root 下的 drawerGroup 带动）
      var drawerGroup = new T.Group(); root.add(drawerGroup);
      var dwBottom = box(4.2, 0.08, 3.1, '#e6c896', 0, -0.22, 0, drawerGroup); edgesOf(dwBottom, 0x6b4c24, 0.4);
      var dwSideL = box(4.2, 1.15, 0.12, '#e6c896', 0, 0.35, -1.55, drawerGroup); edgesOf(dwSideL, 0x6b4c24, 0.4);
      var dwSideR = dwSideL.clone(); dwSideR.position.z = 1.55; drawerGroup.add(dwSideR);
      var dwBack = box(0.12, 1.15, 3.1, '#d4b07a', -2.05, 0.35, 0, drawerGroup); edgesOf(dwBack, 0x6b4c24, 0.4);
      var dwFront = box(0.16, 1.55, 3.5, '#c98f4e', 2.2, 0.48, 0, drawerGroup); edgesOf(dwFront, 0x5c3a12, 0.6);
      var lblInner = label(drawerGroup, '内轨（橙色）随抽屉走', 0, 1.3, 0, { height: 0.23, color: '#ffb454' }); b.labels.push(lblInner);
      b.labels.push(label(slideL, '中轨（银色）走半程', -0.4, -0.55, -0.2, { height: 0.2, color: '#a9c5ff' }));

      // 自滑位移累积
      var autoSlide = 0;
      var lastState = null;
      function applyDraw(extRatio, para, unlatch, extraAuto) {
        var maxTravelScene = 4.2 * 0.85; // 普通三节轨拉出约 85% 限位；按住释放可拉到 ~100%
        var basePull = extRatio * maxTravelScene + extraAuto;
        var pull = unlatch ? Math.min(maxTravelScene * 1.25, Math.max(basePull, maxTravelScene * 1.15)) : Math.min(maxTravelScene, basePull);
        var midPull = pull * 0.5;

        slideL.rotation.y = para * 0.008; // 前端（+X 拉出方向）间距变化产生小转角
        slideR.rotation.y = -para * 0.008;
        slideL.position.z = -1.65 - para * 0.03;
        slideR.position.z = 1.65 + para * 0.03;

        [rl, rr].forEach(function (r) {
          r.mid.position.x = midPull;
          r.beads.position.x = midPull;
          r.inner.position.x = pull;
        });
        // 抽屉与内轨绑定：抽屉整体前移 pull，并在八字时带轻微 yaw
        drawerGroup.position.x = pull;
        drawerGroup.rotation.y = -para * 0.006;
        return pull;
      }

      function update(s) {
        lastState = s;
        autoSlide = 0; // 用户拖动参数时重置自滑增量，方便看清设定值
        var unlatch = s.unlatch === '1';
        var pull = applyDraw(s.ext / 100, s.para || 0, unlatch, 0);
        var mmPerScene = 350 / 4.2; // 4.2 单位 = 350mm 滑轨
        ctx.setReadout('innerExt', Math.round(pull * mmPerScene) + ' mm（中轨一半、内轨全程）');
        ctx.setReadout('midExt', Math.round(pull * 0.5 * mmPerScene) + ' mm（中轨 = 抽屉行程 × 1/2）');

        var para = s.para || 0;
        var pTxt, pTone;
        if (Math.abs(para) <= 1.0) {
          pTxt = '✅ 前后间距差 ' + para.toFixed(1) + ' mm（≤1mm 合格），推拉顺畅不自动溜车'; pTone = 'ok';
        } else if (para > 1.0) {
          pTxt = '⚠️ 前端比后端宽（外八字 +' + para.toFixed(1) + 'mm）：抽屉关到头松手又自己弹出来！'; pTone = 'danger';
        } else {
          pTxt = '⚠️ 前端比后端窄（内八字 ' + para.toFixed(1) + 'mm）：越往里推越卡，拉出来也涩。'; pTone = 'danger';
        }
        ctx.setReadout('paraState', pTxt, pTone);
      }

      return finish3D(b, update, function (dt, t, paused) {
        if (paused || !lastState) return false;
        var para = lastState.para || 0;
        var s = lastState;
        if (Math.abs(para) > 1.0 && s.unlatch !== '1') {
          // 外八字（para>0）自弹拉出，内八字（para<0）缓慢往里溜
          var dir = para > 0 ? 1 : -1;
          autoSlide += dir * dt * 0.9;
          autoSlide = K.clamp(autoSlide, -s.ext * 0.035, 1.6);
          var maxPull = s.ext / 100 * (4.2 * 0.85);
          var pull = applyDraw(s.ext / 100, para, false, autoSlide);
          var mmPerScene = 350 / 4.2;
          ctx.setReadout('innerExt', Math.round(Math.max(0, pull) * mmPerScene) + ' mm（' + (para > 0 ? '⚠️ 外八字正在自动滑出！' : '内八字往里卡滞') + '）', 'danger');
        }
        return true;
      });
    }
  });

  /* ============================================================
   * 4. d03 · 矩形框架 vs 斜撑/背板三角稳定
   * ============================================================ */
  D.register('d03', {
    emoji: '📐', kind: '3d', title: '矩形框架为什么会晃：三角形几何稳定性实验', height: 300,
    goal: '对比四根木条钉成的矩形框（可变成平行四边形）与加斜撑、三角角码、整块背板后的抗侧推能力。',
    hint: '先把「连接方式」设为「单颗螺丝铰接」，推力拉到 160N 看矩形框歪掉；再依次切换斜撑、三角角码、整块背板加固看侧移被压小。',
    controls: [
      { key: 'push', type: 'slider', label: '侧向推力 F（模拟晃柜子）', min: 0, max: 200, step: 5, value: 90, fmt: function (v) { return v + ' N'; } },
      { key: 'brace', type: 'segmented', label: '抗侧力加固方案', value: 'none', options: [['none', '无加固裸框'], ['diag', '对角木斜撑（成三角）'], ['gusset', '内角三角角码'], ['back', '整块背板（剪力蒙皮）']] },
      { key: 'joint', type: 'segmented', label: '四角连接方式', value: 'butt', options: [['butt', '平接单螺丝（近似铰接）'], ['dowel', '双圆木榫+白乳胶']] }
    ],
    readouts: [
      { k: 'angle', label: '角部角度偏离 90°' },
      { k: 'disp', label: '顶部侧移位移' },
      { k: 'diag', label: '两条对角线长度差' },
      { k: 'verdict', label: '结构刚度判断' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '平行四边形变形 vs 三角形稳定', function (g, w, h, pal, s) {
          var sh = (s.brace && s.brace !== 'none' ? 6 : 32) * (s.push || 0) / 150;
          var x0 = w * 0.28, y0 = h * 0.78, bw = w * 0.4, bh = h * 0.5;
          g.strokeStyle = pal.acc; g.lineWidth = 5;
          g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + sh, y0 - bh); g.lineTo(x0 + sh + bw, y0 - bh); g.lineTo(x0 + bw, y0); g.closePath(); g.stroke();
          if (s.brace === 'diag') { g.strokeStyle = pal.ok; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + sh + bw, y0 - bh); g.stroke(); }
        });
      }
      var b = basicScene(ctx, [4.2, 3.2, 9.6], [0.5, 0.2, 0]);
      b.labels = [];
      var W = 4.4, H = 3.8, th = 0.22;
      // 底板（地面）
      var floor = box(7.5, 0.2, 3.4, '#4c3d2e', 0, -2.05, 0, b.scene); edgesOf(floor, 0xff9f43, 0.4);

      var root = new T.Group(); b.scene.add(root);
      // 四根框条：每根用单位长（Y 方向）薄板条，placeBar 定位
      function makeStick(color) {
        var m = new T.Mesh(new T.BoxGeometry(th, 1, th * 1.8), mat(color, { roughness: 0.7 }));
        root.add(m); return m;
      }
      var botStick = makeStick('#d4a56b'), topStick = makeStick('#d4a56b'), leftStick = makeStick('#c49258'), rightStick = makeStick('#c49258');
      // 螺丝圆帽（节点）
      var jointDots = [];
      for (var i = 0; i < 4; i++) {
        var s = new T.Mesh(new T.SphereGeometry(0.15, 14, 10), mat(i < 4 ? '#8e9aa8' : '#fff'));
        root.add(s); jointDots.push(s);
      }

      // 斜撑杆（连接左下与右上）
      var diagStick = new T.Mesh(new T.BoxGeometry(0.16, 1, 0.18), mat('#4cc38a', { roughness: 0.7 }));
      root.add(diagStick);
      // 三角角码块（用三角形棱柱 cone 3 边近似或直接绿色扁三棱锥）
      var gussets = [];
      for (var g = 0; g < 4; g++) {
        var gm = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.12, 3), mat('#4cc38a', { metalness: 0.4 }));
        gm.rotation.x = Math.PI / 2; root.add(gm); gussets.push(gm);
      }
      // 背板
      var backPanel = new T.Mesh(new T.BoxGeometry(1, 1, 0.08), mat('#74a9ff', { transparent: true, opacity: 0.38, depthWrite: false }));
      root.add(backPanel); edgesOf(backPanel, 0x74a9ff, 0.9);

      // 推力箭头
      var pushArrow = new T.Group(); b.scene.add(pushArrow);
      var ps = cyl(0.06, 0.06, 0.7, '#ff5252', 12, 0.35, 0, 0, pushArrow); ps.rotation.z = -Math.PI / 2;
      var ph = new T.Mesh(new T.ConeGeometry(0.2, 0.42, 16), mat('#ff5252'));
      ph.rotation.z = -Math.PI / 2; ph.position.x = 0.9; pushArrow.add(ph);

      b.labels.push(label(b.scene, '侧向推力 F（左右晃柜子）', -0.4, 3.35, 0.4, { height: 0.23, color: '#ff8484' }));
      var lblA = label(b.scene, '', 0, -2.6, 0.5, { height: 0.25, color: '#ffb454' }); b.labels.push(lblA);

      function update(s) {
        var push = s.push || 0;
        var stiff = 1;
        if (s.brace === 'diag') stiff = 0.035;
        else if (s.brace === 'gusset') stiff = (s.joint === 'butt' ? 0.11 : 0.06);
        else if (s.brace === 'back') stiff = 0.04;
        if (s.joint === 'dowel') stiff *= 0.28; // 双榫+胶本身也是刚性节点
        if (s.joint === 'dowel' && s.brace === 'none') stiff = 0.22;

        var gamma = (push / 200) * 0.42 * stiff; // 剪切角（弧度，未加固 200N 时约 0.42 rad = 24°）
        var dx = Math.sin(gamma) * H;
        var topY = -1.8 + H * Math.cos(gamma);
        // 四角坐标（z=0 平面）
        var BL = { x: -W / 2, y: -1.8 }, BR = { x: W / 2, y: -1.8 };
        var TL = { x: -W / 2 + dx, y: topY }, TR = { x: W / 2 + dx, y: topY };

        placeBar(botStick, BL.x, BL.y, 0, BR.x, BR.y, 0);
        placeBar(topStick, TL.x, TL.y, 0, TR.x, TR.y, 0);
        placeBar(leftStick, BL.x, BL.y, 0, TL.x, TL.y, 0);
        placeBar(rightStick, BR.x, BR.y, 0, TR.x, TR.y, 0);

        jointDots[0].position.set(BL.x, BL.y, 0.25);
        jointDots[1].position.set(BR.x, BR.y, 0.25);
        jointDots[2].position.set(TL.x, TL.y, 0.25);
        jointDots[3].position.set(TR.x, TR.y, 0.25);

        diagStick.visible = s.brace === 'diag';
        if (diagStick.visible) placeBar(diagStick, BL.x, BL.y, -0.05, TR.x, TR.y, -0.05);

        gussets.forEach(function (gm, idx) {
          gm.visible = s.brace === 'gusset';
          var pts = [BL, BR, TR, TL][idx];
          var sx = idx === 0 || idx === 3 ? 1 : -1;
          var sy = idx < 2 ? 1 : -1;
          gm.position.set(pts.x + sx * 0.42, pts.y + sy * 0.42, 0.2);
          gm.rotation.z = idx * Math.PI / 2 + Math.PI / 6;
        });

        backPanel.visible = s.brace === 'back';
          if (backPanel.visible) {
          backPanel.position.set(dx * 0.5, (-1.8 + topY) / 2, -0.25);
          backPanel.rotation.z = -gamma;
          backPanel.scale.set(W, topY - (-1.8), 1);
        }

        // 推力箭头跟着顶部左侧走
        pushArrow.position.set(TL.x - 2.2 - push * 0.002, TL.y, 0.4);
        pushArrow.scale.set(0.4 + push / 200 * 1.1, 1, 1);

        // 读数换算（把模型 W=4.4 视为实物 600mm 柜宽 → 136.4 mm/单位）
        var mmPerU = 600 / W;
        var degOff = gamma * 180 / Math.PI;
        // 两条对角线差：cos(γ)=cos(90°-α) 公式：d1^2 = W^2+H^2+2*W*dx, d2^2 = W^2+H^2-2*W*dx
        var baseD2 = W * W + (topY - (-1.8)) * (topY - (-1.8));
        var d1 = Math.sqrt(baseD2 + 2 * W * dx), d2 = Math.sqrt(Math.max(0.1, baseD2 - 2 * W * dx));
        var diagDiffMm = (d1 - d2) * mmPerU;
        ctx.setReadout('angle', degOff.toFixed(2) + '°（即内角变成 ' + (90 - degOff).toFixed(2) + '° / ' + (90 + degOff).toFixed(2) + '°）', degOff < 1 ? 'ok' : (degOff < 4 ? 'warn' : 'danger'));
        ctx.setReadout('disp', (dx * mmPerU).toFixed(1) + ' mm（顶部相对底部横移）', dx * mmPerU < 5 ? 'ok' : (dx * mmPerU < 20 ? 'warn' : 'danger'));
        ctx.setReadout('diag', diagDiffMm.toFixed(1) + ' mm（装修框体校核应 <2mm）', diagDiffMm < 2 ? 'ok' : (diagDiffMm < 10 ? 'warn' : 'danger'));

        var verdict, tone;
        if (degOff < 0.6) { verdict = '✅ 节点与抗剪足够稳，用力摇基本纹丝不动。'; tone = 'ok'; }
        else if (degOff < 2.5) { verdict = '△ 有轻微弹性变形，日常静态承重可用，但放背板/加斜撑会更扎实。'; tone = 'warn'; }
        else { verdict = '❌ 平行四边形失稳！矩形四角只是铰接时会自由转动，必须靠「三角形分割」或「背板蒙皮剪力」锁住角度。'; tone = 'danger'; }
        ctx.setReadout('verdict', verdict, tone);
        lblA.set('夹角偏离 90°：' + degOff.toFixed(1) + '° ｜ 侧移 ' + (dx * mmPerU).toFixed(0) + ' mm', degOff < 1 ? '#4ad48f' : (degOff < 4 ? '#ffb454' : '#ff5252'));
      }

      return finish3D(b, update, null);
    }
  });

  /* ============================================================
   * 5. d06 · 先导孔大小与木材劈裂对比
   * ============================================================ */
  D.register('d06', {
    emoji: '🪵', kind: '3d', title: '先导孔太小劈裂、太大滑丝：螺钉旋入剖面实验', height: 300,
    goal: '透视木板剖面看自攻螺丝螺纹如何在孔壁纤维里咬合，直观看到先导孔不足导致木材劈裂、过大导致握钉力归零。',
    hint: '选「不钻先导孔」或「靠近板边」，把「拧入进度」推到 80%~100%，看木块两侧裂开大红缝；再换成合适先导孔对比。',
    controls: [
      { key: 'ratio', type: 'segmented', label: '先导孔直径（螺丝外径 d=4mm）', value: '0.7', options: [['0', '不钻先导孔'], ['0.45', '太小 0.45d（φ1.8）'], ['0.7', '合适 0.7d（φ2.8）'], ['0.98', '过大 0.98d（≈外径）']] },
      { key: 'where', type: 'segmented', label: '拧入位置与木材', value: 'mid', options: [['mid', '软木·板面中央'], ['hard', '硬木·板面中央'], ['edge', '软木·紧贴板边 8mm']] },
      { key: 'depth', type: 'slider', label: '拧入进度', min: 0, max: 100, step: 1, value: 45, fmt: function (v) { return v + '%'; } }
    ],
    readouts: [
      { k: 'holeD', label: '先导孔直径 vs 螺丝外径' },
      { k: 'split', label: '木材劈裂缝宽度' },
      { k: 'bite', label: '螺纹有效咬合状态' },
      { k: 'hold', label: '预计抗拔力与操作评价' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '先导孔过小木纤维被撑裂', function (g, w, h, pal, s) {
          var r = parseFloat(s.ratio || '0.7'), p = (s.depth || 0) / 100;
          var gap = r < 0.6 ? p * 40 : 0;
          g.fillStyle = pal.amber; g.fillRect(w / 2 - 70 - gap, 50, 70, h - 90); g.fillRect(w / 2 + gap, 50, 70, h - 90);
          g.fillStyle = pal.tx2; g.fillRect(w / 2 - 6, 40 - (1 - p) * 50, 12, 120);
        });
      }
      var b = basicScene(ctx, [4.6, 3.6, 7.2], [0, 0.1, 0]);
      b.labels = [];
      // 木块切成左、右两半（沿 X=0 分开），中间留出先导孔；随劈裂把两块向外拉开并在中间露出楔形裂缝
      var woodL = box(2.2, 3.4, 3.2, '#d8ab70', -1.1, -1.1, 0, b.scene); edgesOf(woodL, 0x5e3c16, 0.4);
      var woodR = box(2.2, 3.4, 3.2, '#d8ab70', 1.1, -1.1, 0, b.scene); edgesOf(woodR, 0x5e3c16, 0.4);
      woodL.material.transparent = woodR.material.transparent = true;
      woodL.material.opacity = woodR.material.opacity = 0.78;

      // 木纹线条（贴在木块顶面）
      var grainGroup = new T.Group(); b.scene.add(grainGroup);
      for (var i = 0; i < 10; i++) {
        var gl = box(0.018, 0.01, 3.0, '#a67a44', -2.0 + i * 0.44, 0.61, 0, grainGroup);
      }

      // 先导孔示意管（孔径视觉随 ratio 变化）
      var holeMesh = cyl(0.2, 0.2, 3.2, '#2a1b10', 20, 0, -1.0, 0, b.scene);

      // 螺丝组：沉头 + 螺杆 + 螺纹环 + 尖端
      var screw = new T.Group(); b.scene.add(screw);
      var head = new T.Mesh(new T.CylinderGeometry(0.5, 0.2, 0.36, 24), mat('#d5dee9', { metalness: 0.75, roughness: 0.3 }));
      head.position.y = 0.3; screw.add(head);
      var shaft = cyl(0.2, 0.2, 2.4, '#b8c4d0', 20, 0, -1.0, 0, screw);
      var tip = new T.Mesh(new T.ConeGeometry(0.2, 0.5, 20), mat('#b8c4d0', { metalness: 0.7 }));
      tip.rotation.x = Math.PI; tip.position.y = -2.45; screw.add(tip);
      for (var k = 0; k < 16; k++) {
        var th = new T.Mesh(new T.TorusGeometry(0.21, 0.028, 6, 20), mat('#f1f5f9', { metalness: 0.8 }));
        th.rotation.x = Math.PI / 2; th.position.y = -0.25 - k * 0.135; screw.add(th);
      }

      // 劈裂红色裂缝高亮片（两块之间竖直发光带）
      var crackGlow = box(0.1, 2.8, 2.7, '#ff2e2e', 0, -0.8, 0, b.scene);
      crackGlow.material.emissive = new T.Color('#ff1e1e'); crackGlow.material.emissiveIntensity = 0.7;

      b.labels.push(label(b.scene, '木块（半透明透视螺杆咬合）', -2.8, 1.5, 0, { height: 0.22 }));
      var lblScrew = label(screw, '', 1.5, 0.2, 0, { height: 0.24, color: '#ffb454' }); b.labels.push(lblScrew);

      function update(s) {
        var r = parseFloat(s.ratio || '0'), where = s.where || 'mid', p = (s.depth || 0) / 100;
        // 螺丝旋入深度：从 0% 尖刚触木面（y 顶端 head 在 y=0.65 上方）到 100% 沉入
        var spinTurns = p * 22;
        screw.rotation.y = spinTurns * Math.PI * 2 * 0.2;
        // 过大孔时螺纹咬不住，拧转但下降量只有正常的一半！
        var effP = r >= 0.9 ? p * 0.42 : p;
        var screwY = 2.35 - effP * 2.45;
        // 靠近板边时把螺丝向 -X 偏移（靠近左边缘 x=-2.2，留 8mm 边距示意偏移到 -1.65）
        var sx = where === 'edge' ? -1.55 : 0;
        screw.position.set(sx, screwY, 0);
        holeMesh.position.x = sx;

        // 劈裂量计算
        var splitFactor = 0;
        if (r === 0) splitFactor = (where === 'hard' ? 1.35 : 1.0);
        else if (r < 0.6) splitFactor = 0.65;
        if (where === 'edge' && splitFactor > 0) splitFactor *= 2.1;
        else if (where === 'hard' && r < 0.6 && r > 0) splitFactor *= 1.35; // 硬木更脆更易裂

        var crackMm = 0;
        if (p > 0.15) {
          crackMm = Math.max(0, (p - 0.15) * 18 * splitFactor); // 最大 ~20mm 夸张裂开便于观察
        }
        var halfScene = (r === 0 ? 0.045 : (r === 0.45 ? 0.022 : (r === 0.7 ? 0.045 : 0.062)));
        holeMesh.scale.set(halfScene / 0.2, 1, halfScene / 0.2);
        // 孔位移动导致 woodL/woodR 也要跟着分开缝隙（以孔心为中心左右对称分开）
        var spreadScene = Math.min(0.75, crackMm * 0.035);
        // 左块右边缘在 x=0，右块左边缘在 x=0（以 sx=0 为模型中心；edge 时也围绕 sx 拉开）
        var baseLx = -1.1, baseRx = 1.1;
        var shiftCenter = sx;
        woodL.position.x = baseLx - spreadScene + shiftCenter * (1 - Math.min(1, spreadScene));
        woodR.position.x = baseRx + spreadScene + shiftCenter * (1 - Math.min(1, spreadScene));
        // 简化：让木块平移基于原中心向两侧分开，孔留在中间位置足够清晰
        woodL.position.x = baseLx - spreadScene;
        woodR.position.x = baseRx + spreadScene;
        grainGroup.position.x = 0;
        crackGlow.visible = crackMm > 0.4;
        crackGlow.scale.x = Math.max(0.05, spreadScene * 2 / 0.1);
        crackGlow.position.x = 0;

        ctx.setReadout('holeD', 'φ' + (r * 4).toFixed(1) + ' mm vs 螺丝外径 φ4.0 mm（' + Math.round(r * 100) + '%d）', r >= 0.65 && r <= 0.8 ? 'ok' : (r === 0.98 ? 'danger' : 'warn'));
        ctx.setReadout('split', crackMm < 0.3 ? '无劈裂（木纤维受压未撕裂）' : crackMm.toFixed(1) + ' mm（木材纤维被撑裂！）', crackMm < 0.3 ? 'ok' : (crackMm < 4 ? 'warn' : 'danger'));

        var biteTxt, biteTone, holdTxt, holdTone;
        if (r >= 0.9) {
          biteTxt = '❌ 螺纹悬空：孔径≈外径，牙纹切不进木纤维，光转不进！';
          holdTxt = '抗拔力不足正常值的 20% · 一拉就脱（俗称「滑丝空转」）'; holdTone = 'danger';
          biteTone = 'danger';
        } else if (r === 0 || r < 0.6) {
          biteTxt = '螺纹硬挤开木纤维：扭矩大、入木费力，扭矩过大易拧断螺丝';
          holdTxt = crackMm > 4 ? '虽然刚拧入时紧，但木材已劈裂伤筋动骨，受潮后很快松脱' : '勉强咬住但潜藏内裂应力（硬木/板边随时劈开）'; holdTone = crackMm > 4 ? 'danger' : 'warn';
          biteTone = 'warn';
        } else {
          biteTxt = '✅ 钻尖在孔壁内切削出螺纹槽，木纤维不撕裂地包住牙纹';
          holdTxt = '抗拔力达正常峰值（约 100%）· 入木深度建议 ≥ 螺丝直径的 4~8 倍'; holdTone = 'ok';
          biteTone = 'ok';
        }
        ctx.setReadout('bite', biteTxt, biteTone);
        ctx.setReadout('hold', holdTxt, holdTone);
        lblScrew.set(r >= 0.9 ? '打滑空转（只转不沉）' : '旋入深度 ' + Math.round(effP * 32) + ' mm', holdTone === 'ok' ? '#4ad48f' : '#ffb454');
      }

      return finish3D(b, update, null);
    }
  });

  /* ============================================================
   * 6. d05 · 正 n 边形斜切拼框（θ = 180°/n）
   * ============================================================ */
  D.register('d05', {
    emoji: '📐', kind: '3d', title: '正 n 边形相框斜切：表盘偏 1°，拼缝差 2°', height: 300,
    goal: '验证公式：正 n 边形斜切锯表盘设定角 θ = 180°/n。观察表盘微小误差如何在两板接缝处叠加放大成 2 倍角度误差。',
    hint: '选 4 边形（θ=45°）把误差调到 2°，切「闭合拼框」看四角同时张开大缝；切「两板接缝放大」看 2δ 原理。',
    controls: [
      { key: 'n', type: 'slider', label: '正多边形边数 n', min: 3, max: 8, step: 1, value: 4, fmt: function (v) { return '正 ' + v + ' 边形'; } },
      { key: 'err', type: 'slider', label: '斜切表盘设定误差 δ', min: -8, max: 8, step: 0.5, value: 0, fmt: function (v) { return (v > 0 ? '+' : '') + v.toFixed(1) + '°'; } },
      { key: 'view', type: 'segmented', label: '观察视角', value: 'frame', options: [['frame', '闭合拼框整体'], ['open', '展开平铺看切口'], ['joint', '两板接缝放大']] }
    ],
    readouts: [
      { k: 'ideal', label: '理论表盘设定角 θ=180°/n' },
      { k: 'actual', label: '当前表盘设定角' },
      { k: 'seam', label: '单个接缝误差与缝隙' },
      { k: 'note', label: '实战下料提醒' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '斜切角 θ=180°/n', function (g, w, h, pal, s) {
          var n = Math.round(s.n || 4), r = Math.min(w, h) * 0.28, cx = w / 2, cy = h * 0.54;
          g.strokeStyle = pal.acc; g.lineWidth = 14; g.lineJoin = 'miter';
          g.beginPath();
          for (var i = 0; i <= n; i++) {
            var a = i * Math.PI * 2 / n - Math.PI / 2;
            if (i === 0) g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
            else g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          }
          g.stroke();
          g.fillStyle = pal.tx; g.font = '12px sans-serif'; g.textAlign = 'center';
          g.fillText('n=' + n + '，θ=' + (180 / n).toFixed(1) + '°', cx, h - 22);
        });
      }
      var b = basicScene(ctx, [0, 10.5, 7.8], [0, 0, 0.4]);
      b.labels = [];
      var frameGroup = new T.Group(); b.scene.add(frameGroup);
      var jointGroup = new T.Group(); b.scene.add(jointGroup);

      // 清组辅助
      function clearGroup(g) {
        while (g.children.length) {
          var ch = g.children[0];
          g.remove(ch);
          K.disposeObject(ch);
        }
      }
      // 由内侧/外侧半长构造梯形木板：内缘 z=+w/2，外缘 z=-w/2，左端切口 x = z*tan(θ_actual)
      function makeBoard(Lmid, t, h, thetaRad, color) {
        var tt = Math.tan(thetaRad);
        var xOut = -(t / 2) * tt, xIn = +(t / 2) * tt; // 局部左端切口
        var xOutR = Lmid + (t / 2) * tt, xInR = Lmid - (t / 2) * tt;
        // 四点多边形顺序：外左 -> 外右 -> 内右 -> 内左
        var pts = [[xOut, -t / 2], [xOutR, -t / 2], [xInR, t / 2], [xIn, t / 2]];
        var m = prism4(pts, h, color);
        edgesOf(m, 0x5e3c16, 0.65);
        return m;
      }

      // 两板放大组永久固定两块板，按需重建
      var jl = label(b.scene, '', 0, 3.4, 0, { height: 0.26 }); b.labels.push(jl);
      var currentKey = '';

      function update(s) {
        var n = Math.round(s.n || 4), err = s.err || 0, view = s.view || 'frame';
        var thetaIdealDeg = 180 / n;
        var thetaIdeal = thetaIdealDeg * Math.PI / 180;
        var thetaAct = (thetaIdealDeg + err) * Math.PI / 180;

        ctx.setReadout('ideal', thetaIdealDeg.toFixed(thetaIdealDeg % 1 ? 2 : 1) + '°（内角 α=' + (180 * (n - 2) / n).toFixed(1) + '°）');
        ctx.setReadout('actual', (thetaIdealDeg + err).toFixed(1) + '°' + (Math.abs(err) < 0.01 ? '（精准无误差）' : '（偏差 ' + (err > 0 ? '+' : '') + err.toFixed(1) + '°）'), Math.abs(err) < 0.01 ? 'ok' : 'warn');

        // 两切口拼在一起后的总内角误差 = 2δ，缝隙大小估算（缝宽 ≈ 板宽 × sin(2δ)）
        var seamAngleErr = 2 * err;
        var seamGapMm = Math.abs(Math.sin(seamAngleErr * Math.PI / 180)) * 45; // 以 45mm 板宽计
        ctx.setReadout('seam', '接缝角度差 ' + (Math.abs(seamAngleErr)).toFixed(1) + '°，45mm 宽板端缝约 ' + seamGapMm.toFixed(2) + ' mm', seamGapMm < 0.15 ? 'ok' : (seamGapMm < 1.2 ? 'warn' : 'danger'));

        var note = '记忆口诀：锯台刻度偏 δ，两条边拼起来就偏 2δ。切好第一根后先试拼相邻两根，外角严丝合缝再批量锯！';
        if (thetaIdealDeg > 45) note = '注意：n=3（正三角形）表盘设定角是 60°，很多斜切锯刻度最大只到 45°~50°，超量程需用角度尺手工画线配手锯/导板。';
        if (n === 3) note += ' 正三角形内角只有 60°，本身做成相框很尖，三个内角都是 60°。';
        ctx.setReadout('note', note, thetaIdealDeg > 45 ? 'warn' : 'ok');

        // 仅在参数或视图变化时重建几何（轻量）
        var key = n + '|' + err.toFixed(2) + '|' + view;
        if (key !== currentKey) {
          currentKey = key;
          clearGroup(frameGroup);
          clearGroup(jointGroup);

          var t = 0.55, h = 0.34;
          // 计算正 n 边形边长：外接圆或内切圆 —— 取每根板中心线长度 Lmid，使其端部顶点构成半径 R 正 n 边形
          var Rmid = 2.35; // 中心线多边形外接圆半径
          var Lmid = 2 * Rmid * Math.sin(Math.PI / n);

          if (view === 'frame') {
            for (var i = 0; i < n; i++) {
              var board = makeBoard(Lmid, t, h, thetaAct, '#d9ab70');
              // 该板对应的边方向：把板从局部左端顶点移到多边形顶点 i
              var ang0 = i * Math.PI * 2 / n - Math.PI / 2; // 顶点角度
              var sideAng = ang0 + Math.PI / 2 + Math.PI / n; // 沿切线方向（内法向朝圆心）
              // 让板内缘（z=+t/2）朝向圆心：法向 (+Z 局部) 旋转 yaw 后方向 (-sin yaw, 0, cos yaw)? Three Y 旋转：局部 +Z (0,0,1) -> (sin yaw, 0, cos yaw)
              // 圆心方向从边中点指向圆心：边中点位于角度 angMid = ang0 + π/n，外法向 e_r = (cos angMid, sin angMid)，内法向 = (-cos angMid, -sin angMid)（XZ 平面）
              var angMid = (i + 0.5) * Math.PI * 2 / n - Math.PI / 2;
              var inwardX = -Math.cos(angMid), inwardZ = -Math.sin(angMid);
              // 局部 +Z 映射到 (inwardX, inwardZ)：sin yaw = inwardX, cos yaw = inwardZ
              var yaw = Math.atan2(inwardX, inwardZ);
              // 局部 X 方向应沿边（从顶点 i 指向顶点 i+1）：顶点半径向量角度 ang0 与 ang0+2π/n
              // 直接用「顶点位置 + 边单位向量」确定局部 +X 映射，保证不镜像：
              var vx0 = Rmid * Math.cos(ang0), vz0 = Rmid * Math.sin(ang0);
              var vx1 = Rmid * Math.cos(ang0 + Math.PI * 2 / n), vz1 = Rmid * Math.sin(ang0 + Math.PI * 2 / n);
              var dirX = (vx1 - vx0) / Lmid, dirZ = (vz1 - vz0) / Lmid;
              // 要求 local X -> (dirX, 0, dirZ)，即 Three Y 旋转 yaw：local (1,0,0) -> (cos yaw, 0, -sin yaw)
              // cos yaw = dirX, -sin yaw = dirZ → yaw = atan2(-dirZ, dirX)
              var yawExact = Math.atan2(-dirZ, dirX);
              // 对应局部 +Z -> (sin yawExact, 0, cos yawExact) = (-dirZ, 0, dirX)，验证它指向圆心：
              var jzX = -dirZ, jzZ = dirX;
              var dotIn = jzX * inwardX + jzZ * inwardZ;
              if (dotIn < 0) {
                // 翻转多边形顺序让内法向朝圆心：取反方向顺序
                // 简单处理：将板内缘定义在 -Z（改 makeBoard 的 t 方向？此处直接旋转板绕 X 180° 翻转法向会上下颠倒不影响梯形对称！）
                // 更稳妥：计算需要的 yaw 使 local +Z 指向内法向，再让 local X 自动满足右手系（此时 Lmid 起点对应顶点顺序反一下）
              }
              // 简化而精确：按 local +X = (dirX, 0, dirZ) 放置，板中点 = 边中点；梯形左右对称（两端角度相同），所以 Lmid 中心线两端对称！
              var boardWrap = new T.Group();
              boardWrap.add(board);
              board.position.set(-Lmid / 2, 0, 0); // makeBoard 的 x 从 0 开始，左端在局部 x=0，故把左端点放 -Lmid/2
              // 确保局部 +Z 朝向圆心：若 (-dirZ, dirX) 指向外，则绕局部 Y 翻 180° 不影响对称梯形几何！
              if (jzX * inwardX + jzZ * inwardZ < 0) {
                board.rotation.y = Math.PI;
              }
              boardWrap.rotation.y = yawExact;
              boardWrap.position.set((vx0 + vx1) / 2, 0, (vz0 + vz1) / 2);
              frameGroup.add(boardWrap);
            }
          } else if (view === 'open') {
            // 平铺展开看每根板两端斜切角
            var cols = Math.min(n, 4);
            for (var j = 0; j < n; j++) {
              var bd = makeBoard(Lmid, t, h, thetaAct, '#d9ab70');
              bd.position.x = -Lmid / 2;
              var wrap = new T.Group();
              wrap.add(bd);
              wrap.position.set((j % cols - (cols - 1) / 2) * (Lmid + 0.9) * 0.85, 0, (Math.floor(j / cols) - (n > 4 ? 0.5 : 0)) * 1.6);
              frameGroup.add(wrap);
            }
          } else {
            // 两板接缝放大：内角为 alpha=180*(n-2)/n，两板从顶点沿两侧边方向延伸 L=5.5，切口角 = θ_actual 相对垂直线
            var L = 5.2, tt = 0.65, hh = 0.4;
            var alpha = (180 * (n - 2) / n) * Math.PI / 180;
            // 顶点放在 (0,0,-0.9)，两板分别沿局部方向旋转 ±alpha/2（对称于 +Z 或 -Z）
            // 简化：在 XZ 平面内，左板沿方向角 φ1 = -α/2 从顶点向外延伸，右板沿 φ2 = +α/2（以 +Z 为 0 参考）
            // 每块板局部 +X 沿边方向，内侧面（靠近角平分线内侧）应朝向角内。
            // 顶点 V=(0,0,-1.0)；左板方向 u1 = (-sin(α/2), cos(α/2))（朝左上方），右板 u2 = (sin(α/2), cos(α/2))（朝右上方）
            var u1 = [-Math.sin(alpha / 2), Math.cos(alpha / 2)];
            var u2 = [Math.sin(alpha / 2), Math.cos(alpha / 2)];
            // 左板切口：左端在局部 x=0，左板内侧面在 z=-t/2 还是 +t/2？只要两板「内角侧」的 x 偏移对称即可。
            // 直接构造左板多边形（世界坐标局部组内）：端点线通过 (0,0)，与边方向 u1 垂直线成 θ_actual 角。
            // 用一般参数：内端点 P_in = V_inner + L*u，其中端切线在起点处偏移量 dx_local = ±t/2*tanθ
            // 显式计算左板与右板内角端点：
            // 左板边方向 u1=(-sin(α/2), cos(α/2))，内法向指向角平分线内侧（即 +X 侧）：n_in1 = (cos(α/2), sin(α/2))
            var n1 = [Math.cos(alpha / 2), Math.sin(alpha / 2)];
            // 右板边方向 u2=(sin(α/2), cos(α/2))，内法向指向 -X 侧：n_in2 = (-cos(α/2), sin(α/2))
            var n2 = [-Math.cos(alpha / 2), Math.sin(alpha / 2)];
            function sideBoard(Vx, Vz, u, n, Lb, tb, th, col) {
              // 内边线 P_in(a) = V + (tb/2)*n + a*u；切口线方向 d = sinθ*u + cosθ*n（cosθ>0）
              // n 方向系数相等：tb/2 = s*cosθ → s = (tb/2)/cosθ → a_in = s*sinθ = (tb/2)*tanθ
              var aIn = (tb / 2) * Math.tan(th), aOut = -aIn;
              function pt(signN, a) { return [Vx + signN * (tb / 2) * n[0] + a * u[0], Vz + signN * (tb / 2) * n[1] + a * u[1]]; }
              var m = prism4([pt(1, aIn), pt(1, aIn + Lb), pt(-1, aOut + Lb), pt(-1, aOut)], hh, col);
              m.material.side = T.DoubleSide;
              edgesOf(m, 0xffe0a3, 0.8);
              return m;
            }
            jointGroup.add(sideBoard(0, -0.6, u1, n1, 4.6, tt, thetaAct, '#d9ab70'));
            jointGroup.add(sideBoard(0, -0.6, u2, n2, 4.6, tt, thetaAct, '#e8c48c'));
            // 标注内角平分线
          }
          jointGroup.visible = view === 'joint';
          frameGroup.visible = view !== 'joint';
        }
        jl.set(view === 'joint' ? '两板接缝特写：每块切偏 ' + Math.abs(err).toFixed(1) + '°，合计张开/重叠 ' + Math.abs(2 * err).toFixed(1) + '°' :
          (view === 'open' ? '平铺看斜切口：表盘角 θ = ' + (thetaIdealDeg + err).toFixed(1) + '°（理论 ' + thetaIdealDeg.toFixed(1) + '°）' :
            '正 ' + n + ' 边形闭合框：内角 ' + (180 * (n - 2) / n).toFixed(0) + '°，设定角 θ=' + (thetaIdealDeg + err).toFixed(1) + '°'), err === 0 ? '#4ad48f' : '#ffb454');
        jl.sprite.position.set(0, 3.6, 0);
      }

      return finish3D(b, update, null);
    }
  });

  /* ============================================================
   * 7. p05 · 钻孔垂直度与钻头弯矩
   * ============================================================ */
  D.register('p05', {
    emoji: '🎯', kind: '3d', title: '钻孔歪了多少：垂直度偏差与断钻弯矩实验', height: 290,
    goal: '量化「看着差不多垂直」到底偏了多少：孔底横向偏移随板厚放大，斜着下压还会给钻头施加侧向弯矩导致扭断细钻头。',
    hint: '把板厚感知换成孔底偏移看：倾角 10° 在 40mm 厚板上底部就偏 7mm！再提高下压力看侧向弯矩超线。',
    controls: [
      { key: 'pitch', type: 'slider', label: '前后倾角（偏离铅垂）', min: -15, max: 15, step: 0.5, value: 5, fmt: function (v) { return (v > 0 ? '+' : '') + v.toFixed(1) + '°'; } },
      { key: 'roll', type: 'slider', label: '左右倾角（偏离铅垂）', min: -15, max: 15, step: 0.5, value: -4, fmt: function (v) { return (v > 0 ? '+' : '') + v.toFixed(1) + '°'; } },
      { key: 'press', type: 'slider', label: '下压力 F', min: 10, max: 120, step: 5, value: 50, fmt: function (v) { return v + ' N'; } }
    ],
    readouts: [
      { k: 'tilt', label: '合成倾斜角' },
      { k: 'offset', label: '40mm 厚板底面孔心偏移' },
      { k: 'bend', label: '钻头侧向弯折分力' },
      { k: 'verdict', label: '斜孔与断钻风险评估' }
    ],
    build: function (ctx) {
      if (ctx.use2D) {
        return fallback2D(ctx, '斜钻孔底横向偏移', function (g, w, h, pal, s) {
          var a = Math.hypot(s.pitch || 0, s.roll || 0) * Math.PI / 180;
          var off = Math.tan(a) * 120;
          g.fillStyle = pal.amber; g.globalAlpha = 0.5; g.fillRect(w * 0.3, h * 0.4, w * 0.4, 90); g.globalAlpha = 1;
          g.strokeStyle = pal.ok; g.setLineDash([4, 4]); g.lineWidth = 2;
          g.beginPath(); g.moveTo(w / 2, h * 0.4); g.lineTo(w / 2, h * 0.4 + 90); g.stroke(); g.setLineDash([]);
          g.strokeStyle = pal.danger; g.lineWidth = 5;
          g.beginPath(); g.moveTo(w / 2, h * 0.4); g.lineTo(w / 2 + off, h * 0.4 + 90); g.stroke();
        });
      }
      var b = basicScene(ctx, [5.8, 4.2, 8.2], [0, 0.3, 0]);
      b.labels = [];
      // 40mm 厚木块（半透明看内部斜孔）：比例 1 单位 = 20mm → 厚 2.0 单位
      var wood = new T.Mesh(new T.BoxGeometry(5.0, 2.0, 4.0), new T.MeshPhongMaterial({ color: 0xd8ab70, transparent: true, opacity: 0.38, side: T.DoubleSide }));
      wood.position.set(0, -1.0, 0); b.scene.add(wood);
      edgesOf(wood, 0x6b4c24, 0.8);
      // 顶面十字中心标线
      var crossMat = new T.LineBasicMaterial({ color: 0x4ad48f, linewidth: 2 });
      var cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute([-1.2, 0.01, 0, 1.2, 0.01, 0, 0, 0.01, -1.2, 0, 0.01, 1.2], 3));
      b.scene.add(new T.LineSegments(cg, crossMat));
      // 铅垂参考线（绿色虚线）
      var rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute([0, 3.4, 0, 0, -2.3, 0], 3));
      var rline = new T.Line(rg, new T.LineDashedMaterial({ color: 0x4ad48f, dashSize: 0.18, gapSize: 0.12 }));
      rline.computeLineDistances(); b.scene.add(rline);

      // 斜孔内孔洞（黑圆柱随倾角倾斜）+ 底部偏移圆点
      var holeInWood = cyl(0.18, 0.18, 2.2, '#1c120a', 20, 0, -1.0, 0, b.scene);
      var botDot = cyl(0.2, 0.2, 0.05, '#ff5252', 20, 0, -2.04, 0, b.scene);

      // 电钻组（绕孔口上表面接触点 (0,0.2,0) 倾斜）
      var drillPivot = new T.Group(); drillPivot.position.set(0, 0.15, 0); b.scene.add(drillPivot);
      var bit = cyl(0.14, 0.14, 2.4, '#c4cedb', 16, 0, -0.4, 0, drillPivot);
      var tip = new T.Mesh(new T.ConeGeometry(0.14, 0.3, 16), mat('#8e9aa8', { metalness: 0.7 }));
      tip.rotation.x = Math.PI; tip.position.y = -1.75; drillPivot.add(tip);
      var chuck = cyl(0.42, 0.5, 0.8, '#3b4350', 24, 0, 1.2, 0, drillPivot);
      var body = cyl(0.68, 0.72, 2.1, '#2c6e49', 24, 0, 2.6, 0, drillPivot);
      box(1.1, 0.9, 0.75, '#223b2d', 0, 3.75, 0, drillPivot); // 电池包

      // 弯矩警示红环
      var bendGlow = K.makeGlow(0xff3b3b, 0.9, 1.8); bendGlow.position.set(0, -0.1, 0); b.scene.add(bendGlow);

      b.labels.push(label(b.scene, '绿色虚线 = 理想铅垂 90° 基准', 2.4, 2.6, 0, { height: 0.22, color: '#4ad48f' }));
      var lblOff = label(b.scene, '', 0, -2.6, 0, { height: 0.24, color: '#ff8484' }); b.labels.push(lblOff);

      function update(s) {
        var pRad = (s.pitch || 0) * Math.PI / 180, rRad = (s.roll || 0) * Math.PI / 180;
        // 绕 X 转 roll、绕 Z 转 pitch
        drillPivot.rotation.set(rRad, 0, -pRad);
        holeInWood.rotation.copy(drillPivot.rotation);
        // 倾斜后孔底中心位置：孔深方向沿旋转后的 -Y 轴，在板厚 2.0 处偏移
        var dirDown = new T.Vector3(0, -2.0, 0).applyEuler(drillPivot.rotation);
        holeInWood.position.set(dirDown.x * 0.5, -0.85, dirDown.z * 0.5);
        botDot.position.set(dirDown.x, -2.03, dirDown.z);

        var tiltDeg = Math.acos(Math.cos(pRad) * Math.cos(rRad)) * 180 / Math.PI;
        var offsetMm = 40 * Math.tan(tiltDeg * Math.PI / 180); // 40mm 厚板偏移
        var fLat = (s.press || 0) * Math.sin(tiltDeg * Math.PI / 180); // 侧向分力 N

        ctx.setReadout('tilt', tiltDeg.toFixed(1) + '°（偏离 90° 垂直线）', tiltDeg < 1 ? 'ok' : (tiltDeg < 3 ? 'warn' : 'danger'));
        ctx.setReadout('offset', offsetMm.toFixed(1) + ' mm（板背面对应偏差）', offsetMm < 0.8 ? 'ok' : (offsetMm < 2.5 ? 'warn' : 'danger'));
        ctx.setReadout('bend', fLat.toFixed(1) + ' N（= 下压力 F × sin 倾角）', fLat < 6 ? 'ok' : (fLat < 14 ? 'warn' : 'danger'));

        var vTxt, vTone;
        if (tiltDeg < 1) { vTxt = '✅ 双向垂直检查合格：正面看一条线、侧面看也是一条线，孔壁圆滑不扩大。'; vTone = 'ok'; }
        else if (fLat >= 14) { vTxt = '❌ 高倾角 + 大力猛压：侧向弯折力把细钻头别断在木头里，还会把入口钻成椭圆喇叭孔！'; vTone = 'danger'; }
        else { vTxt = '⚠️ 肉眼看着正其实已经斜了：拧入的螺丝也跟着斜，外观与受力都吃亏。先开低速用钻尖在十字交叉点定窝再加速。'; vTone = 'warn'; }
        ctx.setReadout('verdict', vTxt, vTone);
        bendGlow.visible = fLat >= 10;
        lblOff.set('孔底偏移 ' + offsetMm.toFixed(1) + ' mm', offsetMm < 1 ? '#4ad48f' : '#ff5252');
      }

      return finish3D(b, update, null);
    }
  });
})();
