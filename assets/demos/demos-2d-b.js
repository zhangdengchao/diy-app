/* ============================================================
 * demos-2d-b.js · 第二批 8 个 2D 交互演示
 * 绑定课程：p10, p11, p12, f05, f09, f12, d04, d01
 * ============================================================ */
(function () {
  'use strict';
  var D = window.DZ_DEMOS, K = window.DZ_KIT;
  if (!D || !K) return;
  var FONT = '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';

  function txt(g, s, x, y, color, size, align, bold) {
    g.save();
    g.fillStyle = color;
    g.font = (bold ? 'bold ' : '') + (size || 12) + 'px ' + FONT;
    g.textAlign = align || 'left';
    g.textBaseline = 'middle';
    g.fillText(s, x, y);
    g.restore();
  }
  function wrapText(g, s, x, y, maxW, lineH, color, size) {
    var str = String(s || ''), line = '', yy = y;
    g.save(); g.font = (size || 11) + 'px ' + FONT;
    g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'top';
    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      if (g.measureText(line + ch).width > maxW && line) { g.fillText(line, x, yy); yy += lineH; line = ch; }
      else line += ch;
    }
    if (line) g.fillText(line, x, yy);
    g.restore();
    return yy;
  }

  /* ============================================================
   * 1. p10 · 曲线锯摆幅轨迹与好面朝下
   * ============================================================ */
  D.register('p10', {
    emoji: '〰️', kind: '2d', title: '曲线锯摆幅与「好面朝下」切口对比', height: 275,
    goal: '看懂曲线锯锯条为什么一边上下动一边前后「点头」（摆幅），以及上切齿工作时为什么好面应该朝下贴住底板。',
    hint: '摆幅切到 3 档（大摆幅）看锯条前倾摆动多大、切侧面多毛糙；切换「好面朝上」看正面出现崩边红刺。',
    controls: [
      { key: 'orbital', type: 'slider', label: '摆幅档位（Orbital）', min: 0, max: 3, step: 1, value: 1, fmt: function (v) { return v === 0 ? '0 档（纯上下直动）' : v + ' 档摆幅'; } },
      { key: 'speed', type: 'slider', label: '往复频率（转速档）', min: 1, max: 10, step: 1, value: 6, fmt: function (v) { return v + ' 档速度'; } },
      { key: 'face', type: 'segmented', label: '木板哪一面朝上', value: 'down', options: [['down', '好面朝下（贴机器底板）'], ['up', '好面朝上（朝上暴露）']] }
    ],
    readouts: [
      { k: 'motion', label: '锯条运动轨迹特点' },
      { k: 'cutQ', label: '切口毛糙程度趋势' },
      { k: 'surface', label: '朝上那一面的光洁度' },
      { k: 'adv', label: '参数搭配建议' }
    ],
    build: function (ctx) {
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var orb = s.orbital || 0, speed = s.speed || 6, faceDown = s.face !== 'up';
        var t = ctx._t || 0;
        // 摆幅运动：y 正弦往复 + x 余弦摆动（前倾轨迹椭圆）
        var wHz = speed * 1.2;
        var phase = t * wHz * 2 * Math.PI;
        var swingAmp = orb * 7.5; // px 摆幅
        var bladeMoveY = Math.sin(phase) * 18;
        var bladeMoveX = Math.cos(phase) * swingAmp;

        // 机器透明壳与底座
        var baseY = h * 0.5, plateY = baseY + 24;
        g.fillStyle = K.withAlpha(pal.blue, 0.16); g.strokeStyle = pal.blue; g.lineWidth = 1.4;
        K.rr(g, 28, baseY - 80, w - 56, 56, 14); g.fill(); g.stroke();
        txt(g, '曲线锯机身（往复电机驱动）', w / 2, baseY - 52, pal.tx2, 11, 'center');
        // 底座板（放在木板底面下方？侧视：木板在机器下方被切，底座贴在木板顶面——标准拿法机器压在板顶！
        // 侧视标准构图：机器在木板上方，底板压在木板上表面，锯条穿过底板向下切进木板！
        // 因此：底板在木板顶面（woodTop），锯条从上方穿下来，锯齿朝上！
        var woodTop = baseY + 12, woodH = 48;
        // 底板（灰色金属板，紧贴 woodTop）
        g.fillStyle = '#9aa6b4'; g.fillRect(30, woodTop - 8, w - 60, 8);
        txt(g, '曲线锯金属底板（贴住木板表面）', 40, woodTop - 16, pal.mut, 10, 'left');

        // 木板剖面
        g.fillStyle = K.withAlpha(pal.amber, 0.28);
        g.fillRect(36, woodTop, w - 72, woodH);
        g.strokeStyle = pal.amber; g.strokeRect(36, woodTop, w - 72, woodH);

        // 摆幅轨迹虚线（椭圆弧轨迹）
        var cxB = w * 0.48;
        g.save(); g.strokeStyle = K.withAlpha(pal.blue, 0.55); g.setLineDash([3, 3]); g.lineWidth = 1.2;
        g.beginPath();
        for (var i = 0; i <= 40; i++) {
          var a = (i / 40) * Math.PI * 2;
          var px = cxB + Math.cos(a) * swingAmp, py = woodTop + 18 + Math.sin(a) * 20;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.stroke(); g.restore();

        // 锯条（上下运动 + 前倾摆动角度）
        var bx = cxB + bladeMoveX, by = woodTop + 20 + bladeMoveY;
        var lean = (orb * 0.06); // 摆幅使锯条前倾角变化
        g.save(); g.translate(bx, by); g.rotate(lean);
        g.fillStyle = '#d5dee9'; g.strokeStyle = '#475569'; g.lineWidth = 1.2;
        g.beginPath();
        // 画竖条，锯齿朝右（切削时向上走，锯齿口朝上）——锯齿画在左侧/右侧三角朝上
        g.moveTo(-5, -52); g.lineTo(5, -52); g.lineTo(5, 38);
        for (var k = 0; k < 14; k++) {
          var yy = 38 - k * 6;
          g.lineTo(10, yy); g.lineTo(5, yy - 4);
        }
        g.lineTo(-5, -22); g.closePath(); g.fill(); g.stroke();
        g.restore();

        // 毛刺/崩边效果：上切齿切削出口在木板「上表面」！
        // 机器压在木板上面，所以上切行程把木屑往上推 → 毛刺出现在木板上表面（与机器接触那一面）！
        var burstCount = faceDown ? 3 : 18; // 好面朝下时上表面是背面，毛刺在贴台面的那一面（被遮住）！
        // 画毛刺：若好面朝下，则上表面（可见顶面）是好面→光滑！毛刺画在底面 woodTop+woodH（背面）；若好面朝上，上表面长满毛刺红点
        if (faceDown) {
          // 背面毛刺（底部）
          g.fillStyle = pal.amber;
          for (var b = 0; b < 18; b++) {
            var xx = bx - 22 + b * 2.6;
            g.beginPath(); g.moveTo(xx, woodTop + woodH); g.lineTo(xx + 2, woodTop + woodH + 6 + (b % 3) * 3); g.lineTo(xx + 4, woodTop + woodH); g.fill();
          }
          // 顶面绿勾
          txt(g, '✓ 好面（顶面）光滑无伤', bx + 46, woodTop + 14, pal.ok, 11, 'left', true);
          txt(g, '毛刺藏在背面 ↓', bx + 46, woodTop + woodH + 14, pal.mut, 10, 'left');
        } else {
          // 顶面爆边红刺
          for (var r = 0; r < burstCount; r++) {
            var xr = bx - 40 + r * 4.4;
            g.fillStyle = pal.danger;
            g.beginPath(); g.moveTo(xr, woodTop); g.lineTo(xr + 2, woodTop - 8 - (r % 4) * 3); g.lineTo(xr + 4, woodTop); g.fill();
          }
          txt(g, '✗ 好面（顶面）被上切行程撕裂出毛刺！', bx + 56, woodTop - 18, pal.danger, 11, 'left', true);
        }

        var motionTxt = orb === 0 ? '纯垂直上下直动（切线轨迹接近直线）' : '上下往复 + 前后摆动合成椭圆形轨迹，前冲摆幅 ' + orb + ' 档';
        ctx.setReadout('motion', motionTxt);
        ctx.setReadout('cutQ', orb === 0 ? '切口最细、侧面最光洁，速度慢适合金属/薄板' : (orb === 1 ? '速度较快、切口较细腻（日常木材均衡档）' : (orb === 2 ? '切割快但切面斜纹明显（厚木板粗切）' : '去料最快但切口最粗，急弯也转不动（只切直粗料）')), orb <= 1 ? 'ok' : 'warn');
        ctx.setReadout('surface', faceDown ? '✅ 好面朝下保住光洁正面（上切锯条毛刺出在朝上的背面）' : '❌ 好面朝上直接被上切齿撕裂出毛刺——正油漆面/贴面基本毁了', faceDown ? 'ok' : 'danger');
        var adv = '锯木板日常摆幅 1~2 档；切金属或亚克力一律 0 档慢速防过热熔化；精细内弯选窄锯条并先钻穿锯工艺孔。';
        ctx.setReadout('adv', adv);
      }
      return {
        update: function (s) { ctx._s = s; render(); },
        frame: function (dt, t, paused) {
          if (!paused) { ctx._t = (ctx._t || 0) + dt; render(); }
          return !paused;
        },
        setSize: function () { render(); },
        setTheme: function () { render(); },
        dispose: function () {}
      };
    }
  });

  /* ============================================================
   * 2. p11 · 电圆锯锯深、转向与靠山平行度
   * ============================================================ */
  D.register('p11', {
    emoji: '⭕', kind: '2d', title: '电圆锯锯深露出量与靠山前后等距实验', height: 285,
    goal: '同时从「侧视看锯片切深」和「俯视看靠山间距」理解：露出板底 3~5mm 最稳妥，靠山只调一端必夹锯跑偏。',
    hint: '把锯深从 25mm（板厚 20）拉到 55mm 看锯片钻出板底多长；再拖动靠山偏差到 ±4mm 看锯缝前端宽后端窄。',
    controls: [
      { key: 'depth', type: 'slider', label: '锯片设定切深（板厚固定 20mm）', min: 10, max: 50, step: 0.5, value: 23, fmt: function (v) { return v.toFixed(1) + ' mm'; } },
      { key: 'mis', type: 'slider', label: '靠山前端间距偏差（相对后端）', min: -4, max: 4, step: 0.2, value: 0, fmt: function (v) { return (v > 0 ? '+' : '') + v.toFixed(1) + ' mm'; } }
    ],
    readouts: [
      { k: 'expose', label: '锯齿露出板底高度' },
      { k: 'sideR', label: '侧视：切深与反冲趋势' },
      { k: 'fenceR', label: '俯视：靠山间距差' },
      { k: 'act', label: '调整建议' }
    ],
    build: function (ctx) {
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var depth = s.depth || 23, mis = s.mis || 0;
        var t = ctx._t || 0;

        // 左侧/上半：侧视图（圆锯盘切进 20mm 厚木板），标题下移避开 2D 徽标
        var splitX = w * 0.5 - 8;
        txt(g, '① 侧视：切深', 80, 18, pal.tx, 11.5, 'left', true);
        var boardTop = 114, pxMm = 1.5, boardH = 20 * pxMm; // 20mm = 30px
        g.fillStyle = K.withAlpha(pal.amber, 0.32); g.fillRect(20, boardTop, splitX - 30, boardH);
        g.strokeStyle = pal.amber; g.lineWidth = 1.5; g.strokeRect(20, boardTop, splitX - 30, boardH);
        txt(g, '木板 20mm', 26, boardTop + 15, pal.tx2, 10);

        // 圆锯盘半径（相对位置中心按 depth 调整：锯片底部尖点位于 boardTop - 20*pxMm + depth*pxMm）
        var sawR = 38; // px 半径（示意）
        var bladeBottom = boardTop - 20 * pxMm + depth * pxMm;
        var sawCy = bladeBottom - sawR, sawCx = 86;
        g.save(); g.translate(sawCx, sawCy); g.rotate(t * 12); // 顺时针旋转（标准圆锯俯视顺时针，侧视往右推料时顺时针）
        g.fillStyle = '#cbd5e1'; g.strokeStyle = '#475569'; g.lineWidth = 1.5;
        g.beginPath(); g.arc(0, 0, sawR, 0, Math.PI * 2); g.fill(); g.stroke();
        g.strokeStyle = '#64748b';
        for (var i = 0; i < 8; i++) {
          var a = i * Math.PI / 4;
          g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * (sawR - 3), Math.sin(a) * (sawR - 3)); g.stroke();
        }
        g.restore();
        // 锯片罩（上半保护罩）
        g.strokeStyle = pal.blue; g.lineWidth = 6;
        g.beginPath(); g.arc(sawCx, sawCy, sawR + 4, Math.PI, 0); g.stroke();
        // 旋转方向箭头（顺时针）
        g.strokeStyle = pal.danger; g.lineWidth = 2;
        g.beginPath(); g.arc(sawCx, sawCy, sawR + 14, -0.4, 0.5); g.stroke();
        K.arrow2D(g, sawCx + Math.cos(0.5) * (sawR + 14), sawCy + Math.sin(0.5) * (sawR + 14) - 5, sawCx + Math.cos(0.5) * (sawR + 14), sawCy + Math.sin(0.5) * (sawR + 14) + 4, pal.danger, 2, 7);
        txt(g, '顺时针', sawCx, sawCy + 15, '#334155', 10, 'center', true);
        // 送料方向（相对木料向右推机器/向左推料，标注进给方向向右）
        K.arrow2D(g, 32, boardTop + boardH + 18, 92, boardTop + boardH + 18, pal.ok, 2.4, 8);
        txt(g, '推料/进给方向', 58, boardTop + boardH + 30, pal.ok, 10, 'center');

        // 露出板底齿尖高度标注
        var expMm = depth - 20;
        if (expMm > 0) {
          g.strokeStyle = pal.danger; g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(sawCx + 28, boardTop + boardH); g.lineTo(sawCx + 28, bladeBottom); g.stroke();
          txt(g, '+' + expMm.toFixed(1) + 'mm', sawCx + 32, (boardTop + boardH + bladeBottom) / 2, pal.danger, 10, 'left', true);
        }

        // 右侧：俯视图（靠山、锯片切口与前后间距）
        var fx = splitX + 16;
        txt(g, '② 俯视：靠山与切口', fx + 6, 40, pal.tx, 11.5, 'left', true);
        var topY2 = 66, botY2 = 142, fBaseX = fx + 66;
        // 靠山尺（斜的：前段在右偏 mis*2.5 px）
        var frontOff = mis * 2.2;
        g.save();
        g.strokeStyle = pal.acc; g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(fBaseX, botY2); g.lineTo(fBaseX + frontOff, topY2); g.stroke();
        // 圆锯底座板（长方块，平行于进给方向 = 竖直向上推）
        g.fillStyle = K.withAlpha(pal.blue, 0.18); g.strokeStyle = pal.blue; g.lineWidth = 1.5;
        var shoeY = (topY2 + botY2) / 2 - 22, shoeW = 28;
        g.fillRect(fBaseX + 4 + (frontOff * 0.5), shoeY, shoeW, 46);
        g.strokeRect(fBaseX + 4 + (frontOff * 0.5), shoeY, shoeW, 46);
        // 锯片线（沿进给方向直走，不随斜靠山偏！）
        var bladeX = fBaseX + 14;
        g.strokeStyle = pal.danger; g.lineWidth = 2;
        g.beginPath(); g.moveTo(bladeX, topY2 - 10); g.lineTo(bladeX, botY2 + 10); g.stroke();
        g.restore();
        K.arrow2D(g, fx + 32, botY2, fx + 32, topY2, pal.ok, 2.4, 8);
        txt(g, '进给', fx + 24, (topY2 + botY2) / 2, pal.ok, 10, 'center');
        txt(g, '靠山', fBaseX + frontOff + 18, topY2 - 20, pal.amber, 10, 'center', true);

        // 底部总结条
        K.rr(g, 16, h - 68, w - 32, 54, 10);
        g.fillStyle = K.withAlpha(pal.panel3, 0.85); g.fill();
        var expState = expMm < 2 ? '露齿太少（<3mm）：齿尖藏太浅，排屑差易夹锯' : (expMm <= 5 ? '露齿完美：刚好露出 3~5mm，咬合少、反冲小' : '露齿过多：钻出板底一大截，一旦反冲伤人更重');
        txt(g, expState, w / 2, h - 48, Math.abs(expMm - 4) <= 1 ? pal.ok : (expMm < 0 ? pal.mut : pal.danger), 12, 'center', true);
        txt(g, '前后间距差 ' + (mis > 0 ? '+' : '') + mis.toFixed(1) + 'mm：' + (Math.abs(mis) <= 0.5 ? '平行良好' : (mis > 0.5 ? '越推越紧，直接夹锯片' : '越推越松但跑偏咬锯齿')), w / 2, h - 28, Math.abs(mis) <= 0.5 ? pal.ok : pal.danger, 11, 'center');

        ctx.setReadout('expose', (expMm >= 0 ? '+' : '') + expMm.toFixed(1) + ' mm（目标 +3~+5mm）', expMm >= 3 && expMm <= 5 ? 'ok' : 'warn');
        ctx.setReadout('sideR', expMm > 8 ? '切入角更陡，虽切得快但一卡料反冲力倍增！' : (expMm < 2 ? '排屑通道不足，木屑挤在锯缝里' : '切入齿数适中、排屑顺畅'), expMm >= 3 && expMm <= 5 ? 'ok' : 'warn');
        ctx.setReadout('fenceR', '前端比后端 ' + (mis >= 0 ? '宽 +' : '窄 ') + (Math.abs(mis)).toFixed(1) + ' mm', Math.abs(mis) <= 0.5 ? 'ok' : 'danger');
        var act = [];
        if (expMm < 3 || expMm > 5) act.push('把切深调到 23~25mm（露出板底 3~5mm）');
        if (Math.abs(mis) > 0.5) act.push('松靠山锁紧旋钮，用卷尺同时量前后两端到锯片距离相等再锁死');
        ctx.setReadout('act', act.length ? act.join('；') : '两项都达标！断电调机、拉满转速再匀速推进。', act.length ? 'warn' : 'ok');
      }
      return {
        update: function (s) { ctx._s = s; render(); },
        frame: function (dt, t, paused) {
          if (!paused) { ctx._t = (ctx._t || 0) + dt; render(); }
          return !paused;
        },
        setSize: function () { render(); },
        setTheme: function () { render(); },
        dispose: function () {}
      };
    }
  });

  /* ============================================================
   * 3. p12 · 修边机逆铣 vs 顺铣（爬刀）
   * ============================================================ */
  D.register('p12', {
    emoji: '🔄', kind: '2d', title: '修边机进给方向：切点处「刀齿对冲」才是逆铣', height: 285,
    goal: '别死背东西南北：只要盯住「刀盘与木头接触的那个点上，刀齿正在往哪跑」，让进给方向与它相反就是逆铣（安全）。',
    hint: '切换「顺铣/爬刀」看刀齿方向与进给方向变成同向，机器瞬间被往前拽着冲！再观察四边箭头总结规律。',
    controls: [
      { key: 'dir', type: 'segmented', label: '进给模式', value: 'conv', options: [['conv', '逆铣（与切点刀齿反向）'], ['climb', '顺铣/爬刀（同向，危险示范）']] },
      { key: 'cutD', type: 'slider', label: '单次铣削吃刀深度', min: 1, max: 12, step: 1, value: 4, fmt: function (v) { return v + ' mm'; } },
      { key: 'play', type: 'segmented', label: '动画', value: '1', options: [['1', '运动演示'], ['0', '静止看箭头']] }
    ],
    readouts: [
      { k: 'rel', label: '切点处刀齿速度 vs 进给方向' },
      { k: 'force', label: '机器手感反馈' },
      { k: 'rule', label: '通用自检口诀' }
    ],
    build: function (ctx) {
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var conv = s.dir !== 'climb', cutD = s.cutD || 4;
        var t = ctx._t || 0;
        var cx = w * 0.36, cy = h * 0.52, R = Math.min(w * 0.25, 78);
        // 正方形木板（俯视图）
        var half = R;
        g.fillStyle = K.withAlpha(pal.amber, 0.26); g.strokeStyle = pal.amber; g.lineWidth = 2;
        g.fillRect(cx - half, cy - half, half * 2, half * 2); g.strokeRect(cx - half, cy - half, half * 2, half * 2);
        txt(g, '木板俯视图', cx, cy, pal.tx2, 12, 'center', true);

        // 刀盘沿外轮廓移动的位置 u ∈ [0,1) 绕四边走（从下边中点从左往右开始 → 逆时针绕圈）
        var u = (s.play === '0' ? 0.25 : ((t * (conv ? 0.22 : 0.55)) % 1));
        // 周长参数 s∈[0,4)：0~1 下边从左到右，1~2 右边从下到上，2~3 上边从右到左，3~4 左边从上到下
        var p4 = u * 4, side = Math.floor(p4), frac = p4 - side;
        var px, py, vx, vy; // 进给单位向量
        if (side === 0) { px = -half + frac * 2 * half; py = half; vx = 1; vy = 0; }
        else if (side === 1) { px = half; py = half - frac * 2 * half; vx = 0; vy = -1; }
        else if (side === 2) { px = half - frac * 2 * half; py = -half; vx = -1; vy = 0; }
        else { px = -half; py = -half + frac * 2 * half; vx = 0; vy = 1; }

        // 刀盘中心在轮廓外侧（外侧偏距 cutD + 刀盘半径）——按比例夸张放大偏移
        var rBit = 18;
        var offOut = rBit - cutD * 0.8; // 吃刀越深，刀盘越深入轮廓内
        // 外法向：下边 (0,+1)，右边 (+1,0)，上边 (0,-1)，左边 (-1,0)
        var nx = side === 1 ? 1 : (side === 3 ? -1 : 0);
        var ny = side === 0 ? 1 : (side === 2 ? -1 : 0);
        var bx = cx + px + nx * offOut, by = cy + py + ny * offOut;

        // 刀盘圆（顺时针旋转箭头：从上方俯视顺时针）
        g.fillStyle = K.withAlpha(pal.blue, 0.25); g.strokeStyle = pal.blue; g.lineWidth = 2.5;
        g.beginPath(); g.arc(bx, by, rBit, 0, Math.PI * 2); g.fill(); g.stroke();
        g.save(); g.translate(bx, by); g.rotate(t * 18);
        for (var i = 0; i < 6; i++) {
          var a = i * Math.PI / 3;
          K.arrow2D(g, Math.cos(a) * (rBit - 9), Math.sin(a) * (rBit - 9), Math.cos(a + 0.45) * (rBit - 4), Math.sin(a + 0.45) * (rBit - 4), pal.blue, 1.8, 5);
        }
        g.restore();

        // 进给箭头（绿色或红色）
        var feedColor = conv ? pal.ok : pal.danger;
        var fLen = conv ? 34 : 52;
        var jx = (!conv && cutD > 6) ? Math.sin(t * 60) * 3 : 0; // 顺铣爬刀抖动
        K.arrow2D(g, bx - vx * 8 + jx, by - vy * 8 + jx, bx + vx * fLen + jx, by + vy * fLen + jx, feedColor, 3.5, 11);
        txt(g, '进给方向', bx + vx * (fLen + 20) + nx * 10, by + vy * (fLen + 20), feedColor, 11, 'center', true);

        // 接触点刀齿切向速度箭头（木色/橙色）
        // 顺时针刀盘在接触点处的切向：接触点在刀盘与木接触一侧（即 -n 方向），顺时针旋转切向速度 = (-n_y, n_x) 或 (n_y, -n_x)？
        // 向量 r 从圆心指向接触点 = (-nx, -ny)。顺时针旋转角速度 ω = -1（绕 Z 负向），v = ω × r（2D 中 ω_z*( -r_y, r_x )，顺时针 ω_z=-1 → v = (r_y, -r_x)）。
        // r = (-nx, -ny) → v_knife = (r_y, -r_x) = (-ny, nx)！
        var kvx = -ny, kvy = nx;
        // 验证：下边 nx=0, ny=1 → kvx=-1（刀齿向左运动），进给 vx=+1（向右推）→ 对冲 = 逆铣 ✓（与 p12 正文完全一致！）
        K.arrow2D(g, bx - nx * 8, by - ny * 8, bx - nx * 8 + kvx * 30, by - ny * 8 + kvy * 30, pal.amber, 3, 10);
        txt(g, '刀齿切向', bx - nx * 8 + kvx * 40, by - ny * 8 + kvy * 40, pal.amber, 11, 'center', true);

        // 四边静态方向小提示（右侧面板）
        var rx = w * 0.72;
        txt(g, '外轮廓安全走法（逆铣）', rx, 38, pal.tx, 11, 'left', true);
        var lines = ['下边：从左往右 →', '右边：从下往上 ↑', '上边：从右往左 ←', '左边：从上往下 ↓', '合起来 = 俯视逆时针绕圈'];
        for (var k = 0; k < lines.length; k++) txt(g, lines[k], rx, 62 + k * 24, pal.tx2, 11, 'left');
        wrapText(g, '切内孔时方向整个反过来（内孔顺时针走），因为接触点在圆的内侧！', rx, 192, w - rx - 16, 17, pal.amber, 11);

        ctx.setReadout('rel', conv ? '方向相反（对冲）：刀齿往 ' + (kvx < -0.5 ? '左' : (kvx > 0.5 ? '右' : (kvy < 0 ? '上' : '下'))) + ' 切，机器往反方向喂料' : '方向相同（同向拖拽）：刀齿顺着进给方向往前拽！', conv ? 'ok' : 'danger');
        ctx.setReadout('force', conv ? '平稳、可操控，切削力把机器往板上压稳' : (cutD >= 7 ? '🚨 剧烈爬刀前窜！吃刀太深，机器像被钩子拽走' : '机器发飘往前抢、容易失控跑偏'), conv ? 'ok' : 'danger');
        ctx.setReadout('rule', '口诀：找接触点 → 看刀齿往哪跑 → 往它反方向喂。内轮廓与外轮廓走圈方向相反！');
      }
      return {
        update: function (s) { ctx._s = s; render(); },
        frame: function (dt, t, paused) {
          if (!paused) { ctx._t = (ctx._t || 0) + dt; render(); }
          return ctx._s ? ctx._s.play !== '0' : true;
        },
        setSize: function () { render(); },
        setTheme: function () { render(); },
        dispose: function () {}
      };
    }
  });

  /* ============================================================
   * 4. f05 · 法兰对角拧紧顺序与翘曲
   * ============================================================ */
  D.register('f05', {
    emoji: '🎡', kind: '2d', title: '六孔法兰：对角交叉紧 vs 挨圈死拧', height: 285,
    goal: '看到法兰上的 6 颗螺栓为什么必须「隔一个拧一个（对角）」分几遍加力，避免单边先锁死把结合面拉翘。',
    hint: '切「顺着一圈挨颗紧」，把「拧紧力矩程度」拉到 80% 看圆法兰盘被拧成椭圆形张口；再切回对角交叉对比。',
    controls: [
      { key: 'order', type: 'segmented', label: '拧紧顺序', value: 'diag', options: [['diag', '对角交叉顺序（推荐）'], ['seq', '顺时钟挨圈拧（错误）']] },
      { key: 'doneN', type: 'slider', label: '已拧螺丝颗数', min: 0, max: 6, step: 1, value: 0, fmt: function (v) { return '已拧 ' + v + ' / 6 颗'; } },
      { key: 'torquePct', type: 'slider', label: '单颗拧紧程度', min: 20, max: 100, step: 5, value: 70, fmt: function (v) { return v + '%'; } }
    ],
    readouts: [
      { k: 'seqTxt', label: '当前拧紧序列位置' },
      { k: 'warp', label: '结合面翘曲张口量' },
      { k: 'eval', label: '连接可靠性评估' }
    ],
    build: function (ctx) {
      // 6 孔位置：从正上方(12点)开始顺时针编号孔位 0..5，对角交叉顺序（6孔步进2）：0→2→4→1→3→5（或 0→3→1→4→2→5，这里用经典的 1-3-5-2-4-6 对角星序：索引序列 [0,3,1,4,2,5] 是 6 孔等分标准对角星形顺序！检查：[0(顶),3(底),1(右上),4(左下),2(右下),5(左上)] 每一颗都与前一颗尽量远，完美星形！
      var starOrder = [0, 3, 1, 4, 2, 5]; // 0-based 孔位
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var diag = s.order !== 'seq', doneN = s.doneN || 0, pct = (s.torquePct || 70) / 100;

        // 计算哪些孔已拧紧及其扭矩（第一遍用 30%~50%，这里简化按当前程度显示）
        var torques = [0, 0, 0, 0, 0, 0];
        if (diag) {
          for (var i = 0; i < doneN; i++) torques[starOrder[i]] = pct;
        } else {
          for (var j = 0; j < doneN; j++) torques[j] = pct;
        }

        // 计算法兰倾斜度（把扭矩投影到 Y 轴和 X 轴的不平衡）
        var sumTy = 0, sumTx = 0, sumT = 0;
        for (var k = 0; k < 6; k++) {
          var ang = -Math.PI / 2 + k * Math.PI * 2 / 6; // 孔 k 位置角
          sumTy += torques[k] * Math.sin(ang);
          sumTx += torques[k] * Math.cos(ang);
          sumT += torques[k];
        }
        var unbalance = Math.hypot(sumTx, sumTy); // 对角拧可相互抵消，挨圈拧累积极大
        var tilt = K.clamp(unbalance * 0.055, 0, 0.34); // 倾角 rad（夸张显示）
        var warpMm = tilt * 24; // 折算直径 60mm 法兰两端张口差 mm

        // 画法兰俯视（左侧大圆盘）+ 侧视截面（右侧夸张倾斜张口）
        var cx = w * 0.28, cy = h * 0.52, R = Math.min(w * 0.2, 74);
        g.fillStyle = K.withAlpha(pal.blue, 0.15); g.strokeStyle = pal.blue; g.lineWidth = 2;
        g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill(); g.stroke();
        // 中心孔
        g.beginPath(); g.arc(cx, cy, R * 0.28, 0, Math.PI * 2); g.stroke();
        for (var m = 0; m < 6; m++) {
          var a = -Math.PI / 2 + m * Math.PI * 2 / 6;
          var bx = cx + Math.cos(a) * R * 0.72, by = cy + Math.sin(a) * R * 0.72;
          var tq = torques[m];
          // 标出这颗在顺序里是第几步
          var stepLabel = String(m + 1); // 孔位编号 1~6
          var seqStep = diag ? (starOrder.indexOf(m) + 1) : (m + 1);
          g.fillStyle = tq > 0 ? (tq >= 0.9 ? pal.ok : pal.amber) : pal.panel2;
          g.strokeStyle = tq > 0 ? pal.ok : pal.mut; g.lineWidth = 1.8;
          g.beginPath(); g.arc(bx, by, 13, 0, Math.PI * 2); g.fill(); g.stroke();
          txt(g, String(seqStep), bx, by, tq > 0 ? '#1d1305' : pal.tx, 12, 'center', true);
        }
        txt(g, '圆圈内数字 = 第几颗拧', cx, cy + R + 20, pal.mut, 10, 'center');

        // 右侧：夸张侧视截面（两片法兰盘，下盘固定水平，上盘随 tilt 倾斜）
        var sx0 = w * 0.58, sx1 = w * 0.94, midY = h * 0.5;
        // 下法兰
        g.fillStyle = pal.mut; g.fillRect(sx0, midY + 4, sx1 - sx0, 14);
        // 上法兰（左端贴合，右端张口或整体斜倾）
        var leftGap = Math.max(2, 4 - tilt * 30), rightGap = 4 + tilt * 95;
        g.save();
        g.fillStyle = tilt > 0.06 ? pal.danger : pal.ok;
        g.beginPath();
        g.moveTo(sx0, midY - 4 - leftGap); g.lineTo(sx1, midY - 4 - rightGap);
        g.lineTo(sx1, midY - 16 - rightGap); g.lineTo(sx0, midY - 16 - leftGap); g.closePath(); g.fill();
        // 缝隙区域画黄色楔块
        g.fillStyle = K.withAlpha(pal.amber, 0.45);
        g.beginPath();
        g.moveTo(sx0, midY + 4); g.lineTo(sx1, midY + 4); g.lineTo(sx1, midY + 4 - rightGap); g.lineTo(sx0, midY + 4 - leftGap); g.closePath(); g.fill();
        g.restore();
        txt(g, '左端缝 ' + leftGap.toFixed(1), sx0, midY + 32, pal.tx2, 10, 'left');
        txt(g, '右端张口 ' + rightGap.toFixed(1), sx1 - 10, midY + 32, tilt > 0.06 ? pal.danger : pal.ok, 10, 'right', true);
        wrapText(g, tilt > 0.06 ? '一侧先压死，法兰像锅盖一样被撬斜了！再拧紧其它孔会把螺栓拉断或密封垫压裂。' : '两圈面平行贴合，载荷均匀分摊到每颗螺栓上。', sx0 - 10, midY + 50, (sx1 - sx0) + 20, 16, pal.tx2, 10.5);

        var seqNames = starOrder.map(function (x) { return String(x + 1); }).join(' → ');
        ctx.setReadout('seqTxt', diag ? '对角星形顺序：' + seqNames + '（当前进行到第 ' + doneN + ' 步）' : '顺时针挨圈：1 → 2 → 3 → 4 → 5 → 6（当前第 ' + doneN + ' 颗）');
        ctx.setReadout('warp', '左右两端张口差约 ' + (Math.abs(warpMm)).toFixed(1) + ' mm（示意放大值）', warpMm < 0.5 ? 'ok' : (warpMm < 2.5 ? 'warn' : 'danger'));
        var ev = diag ? (doneN === 6 ? '✅ 6 颗按对角全部落座，贴合均匀！实战还要分「预紧→半紧→全紧」三遍对角走。' : '按对角逐步加载，法兰受力平衡不跑偏。') :
          (doneN >= 3 ? '❌ 前几颗已把法兰拽斜，后面拧得越紧法兰越翘，机器震动后螺栓必松！' : '挨圈拧还没拧到一半看不出问题，等第 3~5 颗拧下去就会明显翘曲。');
        ctx.setReadout('eval', ev, diag ? 'ok' : (doneN >= 3 ? 'danger' : 'warn'));
      }
      return {
        update: function (s) { ctx._s = s; render(); },
        frame: function () { render(); return false; },
        setSize: function () { render(); },
        setTheme: function () { render(); },
        dispose: function () {}
      };
    }
  });

  /* ============================================================
   * 5. f09 · 柜门缝隙调节小游戏（三维调缝）
   * ============================================================ */
  D.register('f09', {
    emoji: '🚪', kind: '2d', title: '柜门调缝闯关：把歪门调到「四周均匀 2mm 缝」', height: 300,
    goal: '亲自动手拧三颗调节螺丝：先上下把门放平，再左右调出 2mm 均匀门缝，最后前后让门板平整贴合柜框。',
    hint: '推荐顺序：先调「上下」让顶边平齐 → 调「左右」让门缝正好 2.0mm → 调「前后」消掉弹开。顶部通关灯变绿就成功！',
    controls: [
      { key: 'updown', type: 'slider', label: '① 上下调节（松底座上下移）', min: -4, max: 4, step: 0.1, value: 1.8, fmt: function (v) { return (v > 0 ? '+' : '') + v.toFixed(1) + ' mm'; } },
      { key: 'leftright', type: 'slider', label: '② 左右调缝螺丝', min: -4, max: 4, step: 0.1, value: -2.4, fmt: function (v) { return (v > 0 ? '+' : '') + v.toFixed(1) + ' mm'; } },
      { key: 'inout', type: 'slider', label: '③ 前后调节偏心螺丝', min: -3, max: 3, step: 0.1, value: 2.1, fmt: function (v) { return (v > 0 ? '+' : '') + v.toFixed(1) + ' mm'; } },
      { key: 'preset', type: 'presets', label: '换一扇故障门', options: [
        ['综合大歪门（默认）', { updown: 1.8, leftright: -2.4, inout: 2.1 }],
        ['只歪左右缝', { updown: 0, leftright: -2.2, inout: 0 }],
        ['门顶死邻居自动弹开', { updown: 0.1, leftright: 1.6, inout: 2.4 }],
        ['高低错位+反翘', { updown: -2.8, leftright: 2.1, inout: -2.2 }]
      ] }
    ],
    readouts: [
      { k: 'seam', label: '左门与右门之间门缝（目标 2.0mm）' },
      { k: 'level', label: '顶部水平对齐' },
      { k: 'inoutState', label: '门板前后贴合状态' },
      { k: 'pass', label: '🎯 通关判定' }
    ],
    build: function (ctx) {
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var ud = s.updown || 0, lr = s.leftright || 0, io = s.inout || 0;

        // 模型基准：两门闭合时标准中缝 2.0mm，左右门各宽 400mm，门高 600mm
        // 滑块对应物理位移：updown = 右门整体上移 (+值往上) mm；leftright = 右门向右移动 mm（右移则两扇中缝变大！）；inout = 右门向外(+值往柜外鼓出) mm
        // 缝隙 seam = 2.0 + lr（mm）；右门顶边相对左门顶边高度差 = ud（+ud 表示右门偏高）
        var seamMm = 2.0 + lr;
        var diffH = ud;

        var scale = 0.32; // 1mm 门缝夸张放大视觉：用专门放大倍率画缝
        var gapPxBase = 10 + lr * 5.5; // 像素缝宽夸张显示，让 2mm 变化看得见
        gapPxBase = K.clamp(gapPxBase, 2, 46);

        var frameX = 30, frameY = 50, frameW = Math.min(w * 0.58, 220), frameH = 196;
        // 柜体外框（侧板与顶底板）
        g.fillStyle = K.withAlpha(pal.tx2, 0.2); g.fillRect(frameX - 10, frameY - 10, frameW + 20, frameH + 20);
        g.fillStyle = pal.panel3; g.fillRect(frameX, frameY, frameW, frameH);
        g.strokeStyle = pal.tx2; g.lineWidth = 1.5; g.strokeRect(frameX - 10, frameY - 10, frameW + 20, frameH + 20);

        var doorW = (frameW - gapPxBase) / 2 - 2; // 两侧各留细缝
        // 左门（固定基准，调好归位）
        var leftX = frameX + 2, leftY = frameY + 2;
        g.fillStyle = K.withAlpha(pal.blue, 0.45); g.fillRect(leftX, leftY, doorW, frameH - 4);
        g.strokeStyle = pal.blue; g.strokeRect(leftX, leftY, doorW, frameH - 4);
        txt(g, '基准门', leftX + doorW / 2, leftY + frameH / 2, pal.tx, 11, 'center');

        // 右门（可调）：左右缝 = gapPxBase；上下平移 ud*3px；前后鼓出用阴影/透视厚度偏移画出来
        var popPx = io * 3.2; // 门往外凸导致顶面错位像素
        var rightX = leftX + doorW + gapPxBase;
        var rightY = frameY + 2 - ud * 4.2;
        g.save();
        // 画门板侧面厚度表示前后偏移
        g.fillStyle = K.withAlpha(pal.amber, 0.5);
        g.beginPath();
        g.moveTo(rightX + doorW, rightY); g.lineTo(rightX + doorW + popPx * 0.8, rightY - popPx * 0.6);
        g.lineTo(rightX + doorW + popPx * 0.8, rightY + frameH - 4 - popPx * 0.6); g.lineTo(rightX + doorW, rightY + frameH - 4); g.closePath(); g.fill();
        g.fillStyle = io > 0.6 ? 'rgba(255,159,67,0.85)' : (io < -0.6 ? 'rgba(116,169,255,0.85)' : 'rgba(76,195,138,0.85)');
        g.fillRect(rightX, rightY, doorW, frameH - 4);
        g.strokeStyle = pal.tx; g.lineWidth = 1.6; g.strokeRect(rightX, rightY, doorW, frameH - 4);
        g.restore();
        txt(g, '可调右门', rightX + doorW / 2, rightY + frameH / 2 - 6, '#ffffff', 11, 'center', true);

        // 拉手小圆点
        g.fillStyle = '#2b2b2b';
        g.beginPath(); g.arc(leftX + doorW - 12, leftY + frameH * 0.45, 4, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(rightX + 12, rightY + frameH * 0.45, 4, 0, Math.PI * 2); g.fill();

        // 中缝宽度标尺与数值（双箭头）
        var midY = frameY + frameH + 28;
        var seamMidX = (leftX + doorW + rightX) / 2;
        g.strokeStyle = seamMm > 0.5 && seamMm < 3.5 ? pal.ok : pal.danger; g.lineWidth = 2;
        g.beginPath(); g.moveTo(leftX + doorW, frameY + frameH + 4); g.lineTo(leftX + doorW, midY + 4);
        g.moveTo(rightX, frameY + frameH + 4); g.lineTo(rightX, midY + 4); g.stroke();
        txt(g, '缝 ' + seamMm.toFixed(1) + 'mm', seamMidX, midY + 4, seamMm > 0.5 && seamMm < 3.5 ? pal.ok : pal.danger, 11, 'center', true);

        // 右侧：俯视前后贴合小示意图
        var tx0 = frameX + frameW + 54, ty0 = frameY + 20, tw = w - tx0 - 22;
        txt(g, '俯视：前后贴合', tx0 + tw / 2, ty0 - 6, pal.tx2, 11, 'center');
        // 柜框前沿线（水平线）
        var cabLineY = ty0 + 36;
        g.strokeStyle = pal.mut; g.lineWidth = 3;
        g.beginPath(); g.moveTo(tx0, cabLineY); g.lineTo(tx0 + tw, cabLineY); g.stroke();
        // 基准门板（平贴）
        g.fillStyle = pal.blue; g.fillRect(tx0 + 4, cabLineY - 8, tw * 0.4, 14);
        // 可调门板（按 inout 绕铰链轴微翘开：io>0 门往外弹开/顶起，io<0 压得过紧）
        g.save();
        g.translate(tx0 + tw * 0.52, cabLineY);
        g.rotate(-io * 0.05);
        g.fillStyle = io > 0.6 ? pal.danger : (Math.abs(io) <= 0.4 ? pal.ok : pal.blue);
        g.fillRect(0, -7, tw * 0.42, 13);
        g.restore();
        wrapText(g, Math.abs(io) <= 0.4 ? '门板与柜框贴合平齐，关门不反弹。' : (io > 0.4 ? '门板关不到底：前部凸出/顶着门封，松手会自己弹开一条缝！' : '压得过死：关门费劲、密封条被挤扁，久了铰链变形。'), tx0, ty0 + 74, tw, 15, pal.tx2, 10.5);

        // 判定
        var okSeam = Math.abs(seamMm - 2.0) <= 0.25;
        var okLevel = Math.abs(diffH) <= 0.25;
        var okIO = Math.abs(io) <= 0.35;
        ctx.setReadout('seam', seamMm.toFixed(2) + ' mm' + (okSeam ? '（完美！）' : (seamMm <= 0 ? '（门顶死重叠！）' : '（偏离 2.0mm 目标）')), okSeam ? 'ok' : 'danger');
        ctx.setReadout('level', Math.abs(diffH) < 0.05 ? '顶边齐平' : (diffH > 0 ? '右门偏高 +' + diffH.toFixed(1) + ' mm（调 down 方向降下）' : '右门偏低 ' + diffH.toFixed(1) + ' mm（调 up 方向抬升）'), okLevel ? 'ok' : 'warn');
        ctx.setReadout('inoutState', Math.abs(io) <= 0.35 ? '贴合平齐，闭合顺畅' : (io > 0 ? '凸出 +' + io.toFixed(1) + ' mm（关不严易自弹）' : '内陷 ' + io.toFixed(1) + ' mm（压太紧）'), okIO ? 'ok' : 'warn');
        ctx.setReadout('pass', (okSeam && okLevel && okIO) ? '🎉 恭喜通关！三向都均匀，顺手拧一遍底座防松螺丝' : '还差一点点：按「上下→左右→前后」顺序逐项把读数调进 ±0.3mm 内', (okSeam && okLevel && okIO) ? 'ok' : 'mut');
      }
      return {
        update: function (s) { ctx._s = s; render(); },
        frame: function () { render(); return false; },
        setSize: function () { render(); },
        setTheme: function () { render(); },
        dispose: function () {}
      };
    }
  });

  /* ============================================================
   * 6. f12 · 滑丝孔修复流程对比
   * ============================================================ */
  D.register('f12', {
    emoji: '🩹', kind: '2d', title: '螺丝孔滑丝了怎么办：三种修法对比', height: 285,
    goal: '直观比较「直接空转硬拧」「换更粗螺丝硬塞」「木榫/木条加胶填补后重钻底孔」三种做法的孔壁命运与最终强度。',
    hint: '分别把「进度」拉到 100%：前两种孔越撑越大螺丝照旧滑；第三种木条填实后再钻底孔，螺纹重新咬紧！',
    controls: [
      { key: 'method', type: 'segmented', label: '修复方法', value: 'glue_stick', options: [['glue_stick', '木条+白乳胶填补后重钻'], ['bigger', '硬换更粗一号螺丝'], ['spin', '不换方法继续空转硬拧']] },
      { key: 'progress', type: 'slider', label: '进度（0→100%）', min: 0, max: 100, step: 1, value: 0, fmt: function (v) { return v + '%'; } }
    ],
    readouts: [
      { k: 'phase', label: '当前工序阶段' },
      { k: 'strength', label: '恢复后的握钉强度（相对新孔）' },
      { k: 'warn', label: '失败原因 / 注意事项' }
    ],
    build: function (ctx) {
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var m = s.method || 'glue_stick', p = (s.progress || 0) / 100;

        // 画木板纵剖面（剖开看内部孔）
        var wx = w * 0.24, wy = 54, ww = w * 0.46, wh = h - 120;
        g.fillStyle = K.withAlpha(pal.amber, 0.3); g.fillRect(wx, wy, ww, wh);
        g.strokeStyle = pal.amber; g.lineWidth = 2; g.strokeRect(wx, wy, ww, wh);
        // 木纹
        g.strokeStyle = K.withAlpha(pal.amber, 0.5); g.lineWidth = 1;
        for (var i = 1; i < 10; i++) { g.beginPath(); g.moveTo(wx + i * ww / 10, wy); g.lineTo(wx + i * ww / 10, wy + wh); g.stroke(); }

        var holeCx = wx + ww * 0.5;
        var holeTopW = 18, holeBotW = 10; // 正常锥形先导孔上宽下窄
        var phaseTxt = '', strength = 100, warn = '', tone = 'ok';
        var screwR = 9, fillWoodW = 0, crackLen = 0, looseOffset = 0;

        if (m === 'spin') {
          // 越拧孔越大，螺丝原地打转
          var wear = p * 18;
          holeTopW += wear; holeBotW += wear * 0.9;
          screwR = 9 + Math.sin(p * 40) * 0.8;
          looseOffset = Math.sin(p * 50) * 3;
          // 螺丝位置：只下一点点就停住
          var scLen = wh * 0.2 + p * wh * 0.12;
          drawScrew(g, holeCx + looseOffset, wy - 26, scLen, screwR, pal, p * 30);
          phaseTxt = '正在原孔里反复空转磨损…';
          strength = Math.max(4, 18 - p * 14);
          warn = '孔里的木粉被磨成了粉末，孔壁越磨越光。光换一颗一模一样的螺丝进去，三分钟又松！';
          tone = 'danger';
          drawHole(g, holeCx, wy, wh * 0.72, holeTopW, holeBotW, pal);
          drawScrew(g, holeCx + looseOffset, wy - 26, scLen, screwR, pal, p * 30, true);
        } else if (m === 'bigger') {
          // 换更粗螺丝硬塞：孔被强行撑大并出现放射裂纹
          var grow = p * 14;
          holeTopW += grow; holeBotW += grow * 1.3;
          drawHole(g, holeCx, wy, wh * 0.72, holeTopW, holeBotW, pal);
          screwR = 9 + p * 6.5; // 更粗螺丝
          var depth2 = p * wh * 0.52;
          if (p > 0.2) crackLen = (p - 0.2) * 42;
          // 画裂纹
          if (crackLen > 2) {
            g.strokeStyle = pal.danger; g.lineWidth = 2;
            g.beginPath(); g.moveTo(holeCx - holeTopW / 2, wy + 10); g.lineTo(holeCx - holeTopW / 2 - crackLen * 0.5, wy - crackLen * 0.25); g.lineTo(holeCx - holeTopW / 2 - crackLen, wy + crackLen * 0.3); g.stroke();
            g.beginPath(); g.moveTo(holeCx + holeTopW / 2, wy + 14); g.lineTo(holeCx + holeTopW / 2 + crackLen * 0.6, wy - crackLen * 0.2); g.lineTo(holeCx + holeTopW / 2 + crackLen, wy + crackLen * 0.4); g.stroke();
          }
          drawScrew(g, holeCx, wy - 26 + (p * 12), depth2, screwR, pal, p * 20);
          phaseTxt = p < 0.2 ? '强行对准扩大孔位压入…' : (p < 0.8 ? '粗螺丝硬挤胀开原有旧孔…' : '硬拧到位（表面看拧进去了）');
          strength = 32 + Math.sin(p * 8) * 8;
          warn = '相邻孔壁已经被撑薄甚至崩裂！15~18mm 柜板用这种办法很容易正面鼓包或侧面爆边。';
          tone = 'danger';
        } else {
          // 木条+白乳胶填补后重钻：
          // p 0~0.4：把沾胶木条塞满孔（孔先被填实）；0.4~0.55：胶固化等待；0.55~0.8：重新钻出标准小先导孔；0.8~1.0：拧入原规格标准螺丝
          var oldHoleH = wh * 0.72;
          if (p < 0.4) {
            var u = p / 0.4;
            // 填塞木条从孔口向下填到 90%
            fillWoodW = holeTopW * 0.95;
            drawHole(g, holeCx, wy, oldHoleH * u, fillWoodW, holeBotW, pal);
            g.fillStyle = '#e6c48f';
            g.fillRect(holeCx - fillWoodW / 2, wy, fillWoodW, oldHoleH * u);
            // 胶水滴高光
            g.fillStyle = K.withAlpha(pal.blue, 0.6);
            g.fillRect(holeCx - fillWoodW / 2 + 2, wy, 2, oldHoleH * u);
            phaseTxt = u < 0.9 ? '① 把蘸满白乳胶的硬木条/木榫塞进滑丝孔捣实…' : '木条已填实，擦去挤出余胶';
            strength = 40; warn = '用同材质硬木条最好；碎木屑混胶不如整条木榫结实（遇水不易烂）。';
          } else if (p < 0.55) {
            var v = (p - 0.4) / 0.15;
            g.fillStyle = '#d9b278'; g.fillRect(holeCx - holeTopW / 2, wy, holeTopW, oldHoleH * 0.92);
            g.strokeStyle = pal.blue; g.setLineDash([3, 3]);
            g.beginPath(); g.moveTo(holeCx - 34, wy - 12); g.lineTo(holeCx + 34, wy - 12); g.stroke(); g.setLineDash([]);
            phaseTxt = '② 静置等待白乳胶固化（别心急！）';
            strength = 55 + v * 25;
            warn = '至少要等胶表干初固（常温约 1~2 小时以上，完全强度建议 24h），没干就拧会把木条又带出来！';
          } else if (p < 0.8) {
            var q = (p - 0.55) / 0.25;
            var newD = (holeTopW * (1 - q)) + 11 * q; // 孔缩小到标准先导孔宽度 11px
            drawHole(g, holeCx, wy, oldHoleH * (0.92 * q), newD, 9, pal);
            phaseTxt = '③ 木条已长牢，用钻头重新钻标准先导孔（软木 0.68d / 硬木 0.8d）';
            strength = 80; warn = '重新定位时要垂直！新底孔打在补好的实心木料中心，尺寸按原螺丝直径配。';
          } else {
            var r = (p - 0.8) / 0.2;
            drawHole(g, holeCx, wy, oldHoleH * 0.92, 11, 9, pal);
            drawScrew(g, holeCx, wy - 26 + r * 34, oldHoleH * 0.76, 9, pal, p * 30, false, true);
            phaseTxt = '④ 垂直拧入原规格标准螺丝，螺纹重新咬紧新木纤维！';
            strength = 85 + r * 12;
            warn = '握钉力恢复到接近新孔的 97%！注意别再往孔里加过量水状胶泡软木头。';
          }
        }

        txt(g, '下层板/侧板纵剖面', wx, wy - 14, pal.mut, 10, 'left');
        // 右侧强度进度条
        var barX = wx + ww + 26, barW = w - barX - 22;
        if (barW > 50) {
          txt(g, '握钉强度', barX, wy + 12, pal.tx2, 11, 'left', true);
          K.rr(g, barX, wy + 30, barW, 18, 9); g.fillStyle = pal.panel3; g.fill();
          K.rr(g, barX, wy + 30, barW * Math.min(1, strength / 100), 18, 9);
          g.fillStyle = tone === 'danger' ? pal.danger : (strength > 80 ? pal.ok : pal.amber); g.fill();
          txt(g, Math.round(strength) + '%', barX, wy + 62, pal.tx, 13, 'left', true);
          wrapText(g, phaseTxt, barX, wy + 88, barW, 16, pal.tx, 11);
        }

        ctx.setReadout('phase', phaseTxt);
        ctx.setReadout('strength', Math.round(strength) + '%', tone === 'danger' ? 'danger' : (strength > 80 ? 'ok' : 'warn'));
        ctx.setReadout('warn', warn, tone === 'danger' ? 'danger' : 'ok');
      }

      function drawHole(g, cx, yTop, h, topW, botW, pal) {
        g.save();
        g.fillStyle = '#23170e';
        g.beginPath(); g.moveTo(cx - topW / 2, yTop); g.lineTo(cx + topW / 2, yTop);
        g.lineTo(cx + botW / 2, yTop + h); g.lineTo(cx - botW / 2, yTop + h); g.closePath(); g.fill();
        g.restore();
      }
      function drawScrew(g, cx, headY, len, r, pal, spinA, showGhost, bite) {
        g.save();
        g.translate(cx, headY);
        g.fillStyle = '#d5dee9'; g.strokeStyle = '#475569'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(-r * 1.7, 0); g.lineTo(r * 1.7, 0); g.lineTo(r, r * 1.4); g.lineTo(-r, r * 1.4); g.closePath(); g.fill(); g.stroke();
        g.fillRect(-r, r * 1.4, r * 2, len);
        g.beginPath(); g.moveTo(-r, r * 1.4 + len); g.lineTo(r, r * 1.4 + len); g.lineTo(0, r * 1.4 + len + 8); g.closePath(); g.fill();
        // 螺纹斜线
        g.strokeStyle = bite ? pal.ok : '#64748b'; g.lineWidth = 1.4;
        for (var yy = r * 2.4; yy < r * 1.4 + len - 3; yy += 5) {
          var sh = Math.sin(spinA + yy) * 2;
          g.beginPath(); g.moveTo(-r, yy + sh); g.lineTo(r, yy - sh + 2); g.stroke();
        }
        g.restore();
      }

      return {
        update: function (s) { ctx._s = s; render(); },
        frame: function () { render(); return false; },
        setSize: function () { render(); },
        setTheme: function () { render(); },
        dispose: function () {}
      };
    }
  });

  /* ============================================================
   * 7. d04 · 湿度与木材伸缩、留缝与滑移固定
   * ============================================================ */
  D.register('d04', {
    emoji: '💧', kind: '2d', title: '湿度与木材伸缩：600mm 板宽为什么能胀出近 1cm', height: 285,
    goal: '用公式 ΔW = W × 0.0027 × ΔMC 亲眼看弦切实木板随湿度胀缩多少毫米，以及「刚性锁死拱裂」与「滑移固定自由呼吸」的区别。',
    hint: '先把板宽拉到 800mm，把含水率 MC 拉到 6%（干燥供暖季），切「四周螺丝锁死」看板子被拉裂；再切「椭圆孔滑移」看螺丝在孔里自由滑动。',
    controls: [
      { key: 'mc', type: 'slider', label: '当前环境含水率 MC（出厂基准 12%）', min: 5, max: 20, step: 0.2, value: 12, fmt: function (v) { return 'MC = ' + v.toFixed(1) + '%'; } },
      { key: 'W', type: 'slider', label: '实木板横向宽度 W', min: 200, max: 1000, step: 20, value: 600, fmt: function (v) { return v + ' mm'; } },
      { key: 'fix', type: 'segmented', label: '边框固定方式', value: 'float', options: [['float', '一端固定+另一端椭圆孔滑移'], ['rigid', '两端都用圆孔螺丝刚性锁死']] }
    ],
    readouts: [
      { k: 'dmc', label: '含水率变化 ΔMC（相对出厂 12%）' },
      { k: 'dw', label: '弦切板宽变化 ΔW（ΔW = W×0.0027×ΔMC）' },
      { k: 'fixState', label: '固定端受力状态' }
    ],
    build: function (ctx) {
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var mc = s.mc === undefined ? 12 : s.mc, W = s.W || 600, rigid = s.fix === 'rigid';
        var dmc = mc - 12;
        var dw = W * 0.0027 * dmc; // mm（弦切系数 0.0027 / 1%MC）

        // 外框（固定不动的柜框/横梁），两固定点距离为 W 对应的像素宽
        var frameCx = w * 0.5, frameY = 74, frameH = 82;
        var pxPerMm = Math.min(0.42, (w - 80) / 1100); // 800mm -> 336px 宽度适中
        var baseHalfW = W * pxPerMm / 2; // 固定螺丝安装孔间距（按出厂 12% 宽度一半）
        // 固定外框内侧边
        g.strokeStyle = pal.mut; g.lineWidth = 2;
        g.strokeRect(frameCx - baseHalfW - 18, frameY - 12, (baseHalfW + 18) * 2, frameH + 24);
        txt(g, '固定外框（几何尺寸不变）', frameCx, frameY - 26, pal.mut, 11, 'center');

        // 木板实际宽度：左端固定基准或中心对称膨胀；刚性锁死时两端螺丝间距不变，板子只能拱起或开裂！
        var actualHalfPx = baseHalfW + dw * pxPerMm / 2;
        var curveAmp = 0, crackShow = false;
        if (rigid) {
          // 刚性固定：两端螺丝位置被锁在 ±baseHalfW，膨胀量无处释放 → 向上拱成弧形（曲率半径夸张化），过度收缩则被拉裂
          if (dmc > 0) curveAmp = K.clamp(dw * 0.45, 0, 38); // 膨胀 → 起拱
          if (dmc < 0) crackShow = dw < -3.2; // 收缩超过 3mm 拉裂
        }

        // 画木板（贝塞尔拱起或平直矩形）
        g.beginPath();
        var xl = frameCx - baseHalfW, xr = frameCx + baseHalfW, midX = frameCx;
        var topBase = frameY, botBase = frameY + frameH;
        if (rigid && curveAmp > 0.5) {
          g.moveTo(xl, topBase);
          g.quadraticCurveTo(midX, topBase - curveAmp * 2, xr, topBase);
          g.lineTo(xr, botBase);
          g.quadraticCurveTo(midX, botBase - curveAmp * 2, xl, botBase);
        } else {
          // 自由伸缩或收缩状态：左端固定在 xl（一端固定），右端自由伸缩到 xl + W_curr*pxPerMm
          var curWpx = baseHalfW * 2 + (rigid ? 0 : dw * pxPerMm);
          xr = xl + curWpx;
          g.rect(xl, topBase, Math.max(8, curWpx), frameH);
        }
        g.closePath();
        g.fillStyle = K.withAlpha(pal.amber, 0.36); g.fill();
        g.strokeStyle = rigid ? (crackShow || curveAmp > 20 ? pal.danger : pal.amber) : pal.ok; g.lineWidth = 2; g.stroke();

        // 裂纹
        if (crackShow) {
          g.strokeStyle = pal.danger; g.lineWidth = 3;
          g.beginPath(); g.moveTo(midX, topBase - 2); g.lineTo(midX - 6, topBase + 25); g.lineTo(midX + 5, topBase + 52); g.lineTo(midX, botBase); g.stroke();
          txt(g, '干缩拉裂！', midX + 12, topBase + 30, pal.danger, 12, 'left', true);
        }

        // 左右滑移/固定点螺丝与椭圆孔示意（画在下方滑移轨道放大图）
        var slY = botBase + 34, slX0 = frameCx - baseHalfW, slX1 = frameCx + baseHalfW;
        for (var side = 0; side < 2; side++) {
          var px = side === 0 ? slX0 : (rigid ? slX1 : xl + (baseHalfW * 2 + dw * pxPerMm));
          var holeHalfW = (side === 0 || rigid) ? 9 : (12 + Math.abs(dw) * 0.8);
          g.fillStyle = pal.panel3; g.strokeStyle = side === 1 && !rigid ? pal.blue : pal.mut; g.lineWidth = 1.6;
          K.rr(g, px - holeHalfW, slY - 10, holeHalfW * 2, 20, 10); g.fill(); g.stroke();
          // 圆螺丝位置：左螺丝固定在中心，右螺丝滑到滑移方向一侧
          var scOff = (side === 1 && !rigid) ? K.clamp(-dw * 0.4, -holeHalfW * 0.55, holeHalfW * 0.55) : 0;
          g.fillStyle = pal.tx2; g.beginPath(); g.arc(px + scOff, slY, 7, 0, Math.PI * 2); g.fill();
          if (side === 1 && !rigid) {
            K.arrow2D(g, px - holeHalfW * 0.8, slY + 22, px + holeHalfW * 0.8, slY + 22, pal.blue, 1.5, 6);
            txt(g, '可滑移椭圆孔', px, slY + 36, pal.blue, 10, 'center');
          }
        }

        ctx.setReadout('dmc', (dmc > 0 ? '+' : '') + dmc.toFixed(1) + '%（' + (dmc >= 0 ? '吸湿膨胀' : '失水收缩') + '）', Math.abs(dmc) < 0.5 ? 'ok' : 'mut');
        ctx.setReadout('dw', (dw > 0 ? '+' : '') + dw.toFixed(2) + ' mm（板宽从 ' + W + 'mm → ' + (W + dw).toFixed(1) + 'mm）', Math.abs(dw) < 1 ? 'ok' : (Math.abs(dw) < 4 ? 'warn' : 'danger'));
        var fs = '', tone = 'ok';
        if (rigid && curveAmp > 20) { fs = '❌ 膨胀被螺丝锁死没处去，板面向上拱起大包（翘曲变形）！'; tone = 'danger'; }
        else if (crackShow) { fs = '❌ 收缩被两端螺丝硬拉住，直接跨过极限把板子拉裂！'; tone = 'danger'; }
        else if (rigid) { fs = '当前湿度变化小尚未明显变形，但一旦跨季节湿度差 5% 以上，刚性锁死必拱或裂。'; tone = 'warn'; }
        else { fs = '✅ 一端固定定位、另一端在椭圆孔/卡槽里自由滑移，木头自由呼吸不拱不裂。'; tone = 'ok'; }
        ctx.setReadout('fixState', fs, tone);
      }
      return {
        update: function (s) { ctx._s = s; render(); },
        frame: function () { render(); return false; },
        setSize: function () { render(); },
        setTheme: function () { render(); },
        dispose: function () {}
      };
    }
  });

  /* ============================================================
   * 8. d01 · 长宽高驱动三视图投影联动（第一角画法）
   * ============================================================ */
  D.register('d01', {
    emoji: '📐', kind: '2d', title: '长宽高拖动实时改三视图：长对正、高平齐、宽相等', height: 330,
    goal: '用三块尺寸滑块和圆孔直径亲手控制三视图，亲眼看「主俯视长对正、主左视高平齐、俯左视宽相等」是怎么投影出来的。',
    hint: '只改「宽度 Y（前后深）」滑块：看俯视图和左视图同时变宽，而主视图宽度纹丝不动——这就是三视图的对应铁律。',
    controls: [
      { key: 'L', type: 'slider', label: '长度 X（左右方向）', min: 50, max: 200, step: 2, value: 120, fmt: function (v) { return v + ' mm'; } },
      { key: 'W', type: 'slider', label: '宽度/深度 Y（前后方向）', min: 30, max: 140, step: 2, value: 70, fmt: function (v) { return v + ' mm'; } },
      { key: 'H', type: 'slider', label: '高度 Z（上下方向）', min: 30, max: 170, step: 2, value: 95, fmt: function (v) { return v + ' mm'; } },
      { key: 'holeD', type: 'slider', label: '正面圆孔直径（0=不开孔）', min: 0, max: 60, step: 2, value: 30, fmt: function (v) { return v === 0 ? '不开孔' : 'φ' + v + ' mm'; } }
    ],
    readouts: [
      { k: 'law1', label: '长对正（主 ↔ 俯）' },
      { k: 'law2', label: '高平齐（主 ↔ 左）' },
      { k: 'law3', label: '宽相等（俯 ↔ 左）' },
      { k: 'hidden', label: '圆孔在各视图里的表达' }
    ],
    build: function (ctx) {
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var L = s.L || 120, W = s.W || 70, H = s.H || 95, hd = s.holeD || 0;

        // 动态缩放比例：保证三视图整体放下且不互相重叠
        var maxViewW = w * 0.24;
        var pxMm = Math.min(maxViewW / L, maxViewW / W, (h * 0.26) / H, (h * 0.23) / W);
        pxMm = Math.max(0.5, pxMm);

        var frontW = L * pxMm, frontH = H * pxMm;
        var sideW = W * pxMm, sideH = H * pxMm;
        var topW = L * pxMm, topD = W * pxMm;

        // 第一角画法布局：主视图左上，俯视图在主视图正下方，左视图在主视图右方
        var fx = 52, fy = 48; // 主视图左上坐标（标题位于 y=38 避开 2D 徽标）
        var tx = fx, ty = fy + frontH + 36; // 俯视图左上（与主视图左对齐，留足投影区）
        var sx = fx + frontW + 32, sy = fy; // 左视图左上（与主视图顶对齐）

        function viewBox(x, y, bw, bh, name) {
          g.fillStyle = K.withAlpha(pal.panel2, 0.75);
          g.strokeStyle = pal.tx; g.lineWidth = 1.8;
          g.fillRect(x, y, bw, bh); g.strokeRect(x, y, bw, bh);
          txt(g, name, x, y - 10, pal.acc, 11, 'left', true);
        }

        viewBox(fx, fy, frontW, frontH, '主视图（从前向后看）');
        viewBox(tx, ty, topW, topD, '俯视图（从上往下看）');
        viewBox(sx, sy, sideW, sideH, '左视图（从左向右看）');

        // 主视图圆孔（正面圆孔）：圆在主视图正中心
        var holeR = hd * pxMm / 2;
        if (hd > 0) {
          // 主视图画可见圆
          g.strokeStyle = pal.tx; g.lineWidth = 1.8;
          g.beginPath(); g.arc(fx + frontW / 2, fy + frontH / 2, Math.min(holeR, frontW * 0.44, frontH * 0.44), 0, Math.PI * 2); g.stroke();
          // 孔在俯视与左视图中是「不可见内孔」→ 画两条竖直/水平虚线（粗实线内轮廓不可见用虚线表示）
          g.save(); g.strokeStyle = pal.danger; g.lineWidth = 1.3; g.setLineDash([4, 3]);
          var hpOff = Math.min(holeR, frontW * 0.44);
          // 俯视图：孔沿 Y（前后深）方向穿透 → 俯视图看到两条沿 Y（竖向）的虚线
          g.beginPath();
          g.moveTo(tx + topW / 2 - hpOff, ty); g.lineTo(tx + topW / 2 - hpOff, ty + topD);
          g.moveTo(tx + topW / 2 + hpOff, ty); g.lineTo(tx + topW / 2 + hpOff, ty + topD);
          g.stroke();
          // 左视图：从左向右看圆孔，看到的是高度方向两条沿 W（横向）的虚线
          g.beginPath();
          g.moveTo(sx, sy + sideH / 2 - hpOff); g.lineTo(sx + sideW, sy + sideH / 2 - hpOff);
          g.moveTo(sx, sy + sideH / 2 + hpOff); g.lineTo(sx + sideW, sy + sideH / 2 + hpOff);
          g.stroke();
          g.restore();
        }

        // 投影对应虚线（精确投影连线）
        g.save(); g.strokeStyle = K.withAlpha(pal.blue, 0.6); g.lineWidth = 1; g.setLineDash([3, 3]);
        g.beginPath();
        // 1) 长对正：外轮廓左右边 + 圆孔左右投影线，从主视图一直延伸到俯视图底
        g.moveTo(fx, fy); g.lineTo(fx, ty + topD);
        g.moveTo(fx + frontW, fy); g.lineTo(fx + frontW, ty + topD);
        if (hd > 0) {
          var hpL = Math.min(holeR, frontW * 0.44);
          g.moveTo(fx + frontW / 2 - hpL, fy + frontH / 2); g.lineTo(fx + frontW / 2 - hpL, ty + topD);
          g.moveTo(fx + frontW / 2 + hpL, fy + frontH / 2); g.lineTo(fx + frontW / 2 + hpL, ty + topD);
        }
        // 2) 高平齐：外轮廓上下边 + 圆孔上下边，从主视图水平引到左视图右边
        g.moveTo(fx + frontW, fy); g.lineTo(sx + sideW, fy);
        g.moveTo(fx + frontW, fy + frontH); g.lineTo(sx + sideW, fy + frontH);
        if (hd > 0) {
          var hpH = Math.min(holeR, frontH * 0.44);
          g.moveTo(fx + frontW, fy + frontH / 2 - hpH); g.lineTo(sx + sideW, fy + frontH / 2 - hpH);
          g.moveTo(fx + frontW, fy + frontH / 2 + hpH); g.lineTo(sx + sideW, fy + frontH / 2 + hpH);
        }
        g.stroke();

        // 3) 宽相等：45° 斜线过点 (sx, ty)，方程 x = sx + (y - ty)。俯视深度 y 转成左视横坐标 x = sx + d
        g.strokeStyle = K.withAlpha(pal.ok, 0.85); g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(sx - 10, ty - 10); g.lineTo(sx + sideW + 14, ty + sideW + 14);
        g.stroke();
        g.strokeStyle = K.withAlpha(pal.ok, 0.75); g.setLineDash([3, 3]); g.lineWidth = 1.1;
        g.beginPath();
        g.moveTo(tx + topW, ty); g.lineTo(sx, ty); g.lineTo(sx, fy + frontH);
        var yA = ty + topD, xA = sx + topD;
        g.moveTo(tx + topW, yA); g.lineTo(xA, yA); g.lineTo(xA, sy + sideH);
        g.stroke();
        g.restore();

        // 底部三口诀与尺寸汇总（统一放底部，不与投影线重叠）
        K.rr(g, 12, h - 56, w - 24, 48, 9);
        g.fillStyle = K.withAlpha(pal.panel3, 0.86); g.fill();
        txt(g, '长对正 ' + L + '=' + L + '  ｜  高平齐 ' + H + '=' + H + '  ｜  宽相等 ' + W + '=' + W, w / 2, h - 37, pal.ok, 11, 'center', true);
        txt(g, '主视图左上 · 俯视图正下方 · 左视图正右方（借 45° 线转宽）', w / 2, h - 20, pal.mut, 9.5, 'center');

        ctx.setReadout('law1', '主视图宽 ' + L + 'mm = 俯视图宽 ' + L + 'mm（左边界严格对齐）', 'ok');
        ctx.setReadout('law2', '主视图高 ' + H + 'mm = 左视图高 ' + H + 'mm（顶边与底边齐平）', 'ok');
        ctx.setReadout('law3', '俯视图深 ' + W + 'mm = 左视图宽 ' + W + 'mm（借 45° 斜线转换宽度）', 'ok');
        ctx.setReadout('hidden', hd > 0 ? '正面 φ' + hd + ' 孔：主视图为可见实线圆；俯视图和左视图因孔被挡住，画两条红色虚线（不可见轮廓线）' : '未开圆孔，三个视图都只有外轮廓实线');
      }
      return {
        update: function (s) { ctx._s = s; render(); },
        frame: function () { render(); return false; },
        setSize: function () { render(); },
        setTheme: function () { render(); },
        dispose: function () {}
      };
    }
  });
})();
