/* ============================================================
 * demos-2d-a.js · 第一批 8 个 2D 交互演示
 * 绑定课程：t05, t06, t11, t13, t14, p02, p04, p06
 * ============================================================ */
(function () {
  'use strict';
  var D = window.DZ_DEMOS, K = window.DZ_KIT;
  if (!D || !K) return;

  var FONT = '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';

  function make2D(drawFn, stepFn, initialAnim) {
    return function build(ctx) {
      var st = {};
      var animT = 0;
      function render() {
        var o = ctx.clear2D();
        if (!o) return;
        drawFn(o.g, o.w, o.h, o.pal, st, animT);
      }
      return {
        update: function (s, key) {
          st = s || {};
          render();
        },
        frame: function (dt, t, paused) {
          if (!paused && st.play !== '0') {
            animT += dt;
            if (stepFn) stepFn(dt, animT, st);
          }
          render();
          return st.play !== '0' && (initialAnim || !!stepFn);
        },
        setSize: function () { render(); },
        setTheme: function () { render(); },
        dispose: function () {}
      };
    };
  }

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
    g.save();
    g.font = (size || 11) + 'px ' + FONT;
    g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'top';
    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      if (g.measureText(line + ch).width > maxW && line) {
        g.fillText(line, x, yy); yy += lineH; line = ch;
      } else line += ch;
    }
    if (line) g.fillText(line, x, yy);
    g.restore();
    return yy;
  }

  /* ============================================================
   * 1. t05 · 卷尺钢钩游动与读数补偿
   * ============================================================ */
  D.register('t05', {
    emoji: '📏', kind: '2d', title: '卷尺钢钩为什么会「晃」：1mm 游动补偿实验', height: 260,
    goal: '看清卷尺头那块松动铁片不是坏了！它前后 1mm 的游动恰好等于铁片自身厚度，保证顶着量、勾着量读数都一样准。',
    hint: '保持测量长度不变，切换「顶着推压」「勾住拉紧」「拆掉钢钩补偿」，看尺子上的 0 刻度线怎么平移而真实读数不变（拆掉补偿除外）。',
    controls: [
      { key: 'realLen', type: 'slider', label: '被测木板真实长度', min: 20, max: 110, step: 0.5, value: 62.5, fmt: function (v) { return v.toFixed(1) + ' mm'; } },
      { key: 'mode', type: 'segmented', label: '测量方式', value: 'pull', options: [['push', '顶着内壁推压'], ['pull', '勾住端面拉紧'], ['noComp', '钢钩焊死（不补偿）']] },
      { key: 'play', type: 'segmented', label: '钢钩晃动演示', value: '0', options: [['0', '静态查看'], ['1', '往复推拉尺带']] }
    ],
    readouts: [
      { k: 'zeroShift', label: '尺带 0 刻度相对物端偏移' },
      { k: 'readVal', label: '读出的刻度值' },
      { k: 'err', label: '测量误差' },
      { k: 'tip', label: '结论' }
    ],
    build: function (ctx) {
      var animT = 0;
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var realLen = s.realLen === undefined ? 62.5 : s.realLen;
        var mode = s.mode || 'pull';
        var hookT = 1.0; // 钢钩厚 1mm
        // 动态演示时游动量 δ 在 -1..0（勾拉）或 0..+1（推压）摆动
        var dyn = (s.play === '1') ? (mode === 'push' ? (Math.sin(animT * 3) * 0.5 + 0.5) : (-(Math.sin(animT * 3) * 0.5 + 0.5))) : 0;
        var hookGap = mode === 'noComp' ? 0 : (mode === 'push' ? 0.6 + dyn * 0.4 : -0.6 + dyn * 0.4);
        // 被测物左端固定在 pxX0，右端在 pxX1
        var padL = 36, spanW = w - padL - 30;
        var pxPerMm = spanW / 125; // 120mm 满量程映射到画布宽
        var xLeft = padL, xRight = xLeft + realLen * pxPerMm;

        // 背景被测木块
        g.fillStyle = pal.amber; K.withAlpha(pal.amber, 0.18);
        g.save(); g.globalAlpha = 0.22; g.fillStyle = pal.amber;
        K.rr(g, xLeft, 52, realLen * pxPerMm, 66, 4); g.fill(); g.restore();
        g.strokeStyle = pal.amber; g.lineWidth = 2; g.strokeRect(xLeft, 52, realLen * pxPerMm, 66);
        txt(g, '被测木块（真实长度 ' + realLen.toFixed(1) + ' mm）', (xLeft + xRight) / 2, 40, pal.tx, 12, 'center', true);

        // 核心原理：有补偿时无论推还是拉，尺带「0 刻度线」最终都落在接触基准面 xLeft 上；
        // 无补偿（焊死）时 0 线固定偏后 1mm 钩厚，勾拉测量就会把 1mm 算进去。
        var zeroX = mode === 'noComp' ? (xLeft - 1.0 * pxPerMm) : xLeft;
        var tapeStart = zeroX - 2;
        g.fillStyle = '#f6c945';
        g.fillRect(tapeStart, 124, Math.max(20, xRight - tapeStart + 36), 38);
        g.strokeStyle = '#8a6d10'; g.lineWidth = 1; g.strokeRect(tapeStart, 124, Math.max(20, xRight - tapeStart + 36), 38);

        for (var mm = 0; mm <= 125; mm += 1) {
          var xx = zeroX + mm * pxPerMm;
          if (xx < tapeStart - 1 || xx > w - 18) continue;
          var is10 = mm % 10 === 0, is5 = mm % 5 === 0;
          var lenTick = is10 ? 16 : (is5 ? 11 : 6);
          g.strokeStyle = '#332700'; g.lineWidth = is10 ? 1.4 : 0.8;
          g.beginPath(); g.moveTo(xx, 124); g.lineTo(xx, 124 + lenTick); g.stroke();
          if (is10 && mm > 0) txt(g, String(mm / 10), xx, 150, '#332700', 10, 'center', true);
        }

        // 钢钩铁片（L 形：游动间隙表现为铁片相对尺带末端的微小位置差，动态时摆动）
        g.fillStyle = '#c7d2df'; g.strokeStyle = '#5a6573'; g.lineWidth = 1.2;
        var hookW = Math.max(4, hookT * pxPerMm);
        var slideVis = (mode === 'noComp' ? 0 : (mode === 'push' ? (0.5 + Math.sin(animT * 4) * 0.5) : -(0.5 + Math.sin(animT * 4) * 0.5)) * (s.play === '1' ? 4 : 0));
        var hx = xLeft - hookW + slideVis;
        g.fillRect(hx, 118, hookW, 52);
        g.fillRect(hx, 118, hookW * 2.2, 10);
        g.strokeRect(hx, 118, hookW, 52);
        txt(g, '钢钩(厚1mm)', hx - 4, 208, pal.mut, 10, 'center');

        // 0 刻度线高亮
        g.strokeStyle = pal.ok; g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(zeroX, 120); g.lineTo(zeroX, 164); g.stroke();
        txt(g, '尺带 0 线', zeroX, 186, pal.ok, 11, 'center', true);

        // 读数标线
        g.strokeStyle = pal.danger; g.lineWidth = 2;
        g.setLineDash([4, 3]);
        g.beginPath(); g.moveTo(xRight, 40); g.lineTo(xRight, 172); g.stroke();
        g.setLineDash([]);

        // 底部读数放大镜框
        var shown = mode === 'noComp' ? (realLen - 1.0) : realLen; // 钩厚 1mm，焊死少算 1mm
        K.rr(g, 16, h - 72, w - 32, 58, 10);
        g.fillStyle = K.withAlpha(pal.panel3, 0.85); g.fill();
        txt(g, '尺带末端对准刻度：' + (shown / 10).toFixed(2) + ' cm（即 ' + shown.toFixed(1) + ' mm）', 28, h - 52, pal.acc, 13, 'left', true);
        txt(g, mode === 'noComp' ? '焊死钢钩：拉紧测量时把 1mm 钩厚算进了长度里！' : '钢钩游动 1mm = 钢钩厚度 1mm，自动抵消内外测量差', 28, h - 30, pal.mut, 11);

        var readoutShift = (mode === 'noComp' ? -1.0 : 0);
        ctx.setReadout('zeroShift', mode === 'noComp' ? '0 线偏离接触基准 1.0 mm' : '0 线始终紧贴接触基准面（偏移 0.0 mm）', mode === 'noComp' ? 'danger' : 'ok');
        ctx.setReadout('readVal', shown.toFixed(1) + ' mm');
        ctx.setReadout('err', readoutShift === 0 ? '0.0 mm（内外测量一致）' : (readoutShift.toFixed(1) + ' mm（少算了钢钩厚度）'), readoutShift === 0 ? 'ok' : 'danger');
        ctx.setReadout('tip', '那块松松的铁片是精密设计，千万别拿胶水把它粘死！');
      }
      return {
        update: function (s) { ctx._s = s; render(); },
        frame: function (dt, t, paused) {
          if (!paused && ctx._s && ctx._s.play === '1') { animT += dt; render(); return true; }
          render(); return false;
        },
        setSize: function () { render(); },
        setTheme: function () { render(); },
        dispose: function () {}
      };
    }
  });

  /* ============================================================
   * 2. t06 · 游标卡尺读数
   * ============================================================ */
  D.register('t06', {
    emoji: '🔍', kind: '2d', title: '游标卡尺读数：主尺 + 哪条游标线对齐？', height: 270,
    goal: '看懂游标卡尺不用算小数乘法：先读游标 0 线左边的主尺整毫米，再找游标上与主尺「完全对齐」的那条刻线。',
    hint: '慢慢拖动被测尺寸滑块，看高亮的「对齐刻线」如何在游标上跳动，下方公式会实时分解读数。',
    controls: [
      { key: 'val', type: 'slider', label: '被测外径尺寸', min: 4, max: 58, step: 0.02, value: 23.64, fmt: function (v) { return v.toFixed(2) + ' mm'; } },
      { key: 'prec', type: 'segmented', label: '卡尺分度值', value: '0.05', options: [['0.1', '10 分度（0.1mm）'], ['0.05', '20 分度（0.05mm）'], ['0.02', '50 分度（0.02mm）']] }
    ],
    readouts: [
      { k: 'mainR', label: '主尺整数部分（游标 0 左侧）' },
      { k: 'vernierR', label: '游标对齐刻线贡献值' },
      { k: 'total', label: '最终读数 = 主尺 + 游标' },
      { k: 'explain', label: '对齐原理一句话' }
    ],
    build: function (ctx) {
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var val = s.val === undefined ? 23.64 : s.val;
        var prec = parseFloat(s.prec || '0.05');
        var nDiv = Math.round(1 / prec); // 10 / 20 / 50

        // 像素比例：1mm = pxMm，让 0..68mm 占满宽度
        var padL = 30;
        var pxMm = Math.min(7.2, (w - 56) / 68);
        var yMain = 78, mainH = 46;

        // 固定主尺尺身
        g.fillStyle = pal.panel2; K.rr(g, padL - 12, yMain, 72 * pxMm + 24, mainH, 6); g.fill();
        g.strokeStyle = pal.line2; g.stroke();
        for (var mm = 0; mm <= 70; mm += 1) {
          var xx = padL + mm * pxMm;
          var hTick = mm % 10 === 0 ? 22 : (mm % 5 === 0 ? 15 : 9);
          g.strokeStyle = pal.tx2; g.lineWidth = mm % 10 === 0 ? 1.4 : 0.8;
          g.beginPath(); g.moveTo(xx, yMain + mainH); g.lineTo(xx, yMain + mainH - hTick); g.stroke();
          if (mm % 10 === 0) txt(g, String(mm / 10), xx, yMain + 9, pal.tx2, 10, 'center');
        }
        txt(g, '主尺 (cm)', padL, yMain - 14, pal.mut, 11, 'left');

        // 游标尺框位置：游标 0 线放在 val 对应的位置（px = padL + val*pxMm）
        var zeroVern = padL + val * pxMm;
        var vernW = nDiv * (pxMm * (1 - prec)); // 游标总长：10分度为 9mm，20分度为 19mm，50分度为 49mm！标准公式
        // 标准游标：n 个分度总长 = (n-1)mm 或 2n-1 mm 等；最常见简版是游标 n 格总长 = (n-1)mm，每格 (n-1)/n mm
        // 使用最常见制式：10分度 9mm(每格0.9)，20分度 19mm? 通用标准：20分度总长39mm(每格1.95mm)！为清晰直观，采用统一经典式「n格总长(n-1)mm」对20/50分度也成立（游标每格长 (n-1)/n mm，差值 1/n = 精度）。这是常见教材游标公式！
        var vStep = (nDiv - 1) / nDiv; // 0.9 / 0.95 / 0.98 mm
        vernW = nDiv * vStep * pxMm;
        var vTop = yMain + mainH - 2, vH = 54;
        var vx0 = zeroVern - 16; // 游标左边缘在 0 线左侧 16px

        // 游标左、右测量爪示意
        g.fillStyle = K.withAlpha(pal.blue, 0.22); g.strokeStyle = pal.blue; g.lineWidth = 1.5;
        K.rr(g, vx0 - 10, yMain - 18, vernW + 26, mainH + vH + 10, 8); g.fill(); g.stroke();
        // 量爪夹住圆柱工件（视觉放在左侧固定外测量爪与游标内测量爪之间，示意）
        txt(g, '活动游标尺框', vx0 + vernW / 2, vTop + vH + 20, pal.blue, 11, 'center');

        // 计算游标第 k 条线位置：px_k = zeroVern + k * vStep * pxMm
        // 它与主尺 mm 刻线对齐条件：游标第 k 条线读数 = mainInt + k*prec，对应物理位置 val + (k*prec - 修正)...
        // 游标 0 位于 val：第 k 线位置（按真实尺寸） = val + k*vStep mm。主尺刻线在整数 mm。
        // 对齐 ⇔ val + k*(1 - 1/nDiv) 是整数 ⇔ k = round((ceil(val) - val) / prec)（当对齐差小于半精度内）
        var mainInt = Math.floor(val + 1e-6);
        var frac = val - mainInt;
        var kRaw = Math.round(frac / prec);
        var kAlign = kRaw % nDiv;
        if (kRaw >= nDiv) mainInt += 1; // 四舍五入到下一整毫米（如 23.99 → 24.00）
        var readMain = mainInt;
        var readVern = kAlign * prec;
        var total = readMain + readVern;

        for (var k = 0; k <= nDiv; k++) {
          var xk = zeroVern + k * vStep * pxMm;
          var aligned = (k === kAlign);
          // 主尺上对应的刻线（mainInt + k 或取整后的 mm 刻线）：k*prec 对应距离 = k*vStep，则对齐的那条主尺刻线位于 mainInt + k（当 k 较大超出主尺范围也画在尺上）
          var xm = padL + (mainInt + k) * pxMm;
          if (k <= nDiv) {
            // 画对齐高亮虚线把游标 k 线与主尺对应 mm 线连起来（仅对齐那条连线在同一直线上！）
            if (aligned) {
              g.strokeStyle = pal.ok; g.lineWidth = 2.2;
              g.beginPath(); g.moveTo(xk, vTop + 3); g.lineTo(xk, vTop + 26); g.stroke();
              // 高亮对齐的主尺刻线位置（不是 mainInt+k，而是主尺上离 xk 最近的整数 mm 线）
              var xmNearest = padL + Math.round(val + k * vStep) * pxMm;
              g.strokeStyle = K.withAlpha(pal.ok, 0.85); g.lineWidth = 2.2;
              g.beginPath(); g.moveTo(xmNearest, yMain + mainH - 22); g.lineTo(xmNearest, vTop + 26); g.stroke();
              g.fillStyle = K.withAlpha(pal.ok, 0.2);
              g.beginPath(); g.arc(xk, vTop + 14, 7, 0, Math.PI * 2); g.fill();
            } else {
              g.strokeStyle = pal.tx; g.lineWidth = 1;
              var tk = (k % 5 === 0 || k === nDiv) ? 20 : 12;
              g.beginPath(); g.moveTo(xk, vTop); g.lineTo(xk, vTop + tk); g.stroke();
            }
            // 游标标注 0 与末尾数字
            if (k === 0 || k === nDiv || (nDiv >= 20 && k === nDiv / 2) || (nDiv === 10 && k === 5)) {
              txt(g, k === nDiv ? '10' : (k === nDiv / 2 && nDiv !== 20 ? '5' : String(k)), xk, vTop + 34, aligned ? pal.ok : pal.tx2, 10, 'center', aligned);
            }
          }
        }
        // 游标 0 线高亮红
        g.strokeStyle = pal.danger; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(zeroVern, vTop - 4); g.lineTo(zeroVern, vTop + 24); g.stroke();
        txt(g, '游标0', zeroVern, vTop - 8, pal.danger, 10, 'center');

        // 底部结论卡（两行短句，窄屏也不超宽）
        K.rr(g, 12, h - 76, w - 24, 64, 10);
        g.fillStyle = K.withAlpha(pal.panel3, 0.88); g.fill();
        txt(g, '第 ' + kAlign + ' 条游标刻线与主尺刻线对齐（绿圈处）', w / 2, h - 56, pal.ok, 11.5, 'center', true);
        txt(g, '读数 = ' + readMain + ' + ' + kAlign + '×' + prec + ' = ' + total.toFixed(2) + ' mm', w / 2, h - 33, pal.tx, 12.5, 'center', true);

        ctx.setReadout('mainR', readMain + ' mm');
        ctx.setReadout('vernierR', '第 ' + kAlign + ' 格 × ' + prec + ' = ' + readVern.toFixed(2) + ' mm');
        ctx.setReadout('total', total.toFixed(2) + ' mm', 'ok');
        ctx.setReadout('explain', '分度值 = 1/' + nDiv + ' = ' + prec + 'mm；游标每格比主尺 1mm 短 ' + prec + 'mm，所以差多少就第几格对齐。');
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
   * 3. t11 · 钳子杠杆倍率
   * ============================================================ */
  D.register('t11', {
    emoji: '🔧', kind: '2d', title: '钳子的省力杠杆：支点、动力臂与阻力臂', height: 260,
    goal: '看清钳子是「双杠杆组合」：手离支点越远（动力臂 a 大）、被夹物离支点越近（阻力臂 b 小），钳口夹力放大越夸张。',
    hint: '固定手力 120N 不变，把「被夹物到支点距离 b」从 10mm 拉到 55mm，看钳口夹力掉多少；用它想想为什么不能用尖嘴钳去夹粗铁丝。',
    controls: [
      { key: 'handF', type: 'slider', label: '单手合拢力 F', min: 20, max: 300, step: 5, value: 120, fmt: function (v) { return v + ' N'; } },
      { key: 'b', type: 'slider', label: '阻力臂 b（被夹物离支点）', min: 5, max: 60, step: 1, value: 20, fmt: function (v) { return v + ' mm'; } }
    ],
    readouts: [
      { k: 'ratio', label: '杠杆放大倍率 a / b' },
      { k: 'jawF', label: '单侧钳口夹持力' },
      { k: 'tip', label: '使用建议' }
    ],
    build: function (ctx) {
      var A_ARM = 110; // 动力臂固定 110mm
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var handF = s.handF || 120, bMm = s.b || 20;
        var ratio = A_ARM / bMm;
        var jawF = handF * ratio; // 理想杠杆（不计效率损失），实际约 0.85 效率
        var effF = jawF * 0.85;

        var px = w * 0.5, py = h * 0.56; // 支点位置
        var scaleB = 3.2; // mm -> px
        var openHalf = 0.16 + Math.min(0.16, bMm * 0.0025); // 张角（rad）

        // 画左半钳（上钳头向左上？横着画：支点在左 px=w*0.26，手柄向右延伸，钳头向左？经典老虎钳：手柄在下，钳头在上，支点中间）
        // 画横置剖面：支点 px，手柄向右长 120px，钳头向左长 60px，上下两片对称
        var px0 = w * 0.42, py0 = h * 0.52;
        var handleLen = Math.min(w * 0.42, A_ARM * 1.65); // 像素
        for (var side = -1; side <= 1; side += 2) {
          g.save();
          g.translate(px0, py0);
          g.rotate(side * openHalf);
          // 手柄（向右）
          g.fillStyle = side === -1 ? '#d9534f' : '#c9302c';
          K.rr(g, 12, side * 8 - 6, handleLen, 12, 6); g.fill();
          // 钳体钢段（向左伸出）
          g.fillStyle = '#aeb8c4'; g.strokeStyle = '#4b5563'; g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(14, -9); g.lineTo(-58, -12); g.lineTo(-70, -4); g.lineTo(-70, 4); g.lineTo(-58, 12); g.lineTo(14, 9);
          g.closePath(); g.fill(); g.stroke();
          g.restore();

          // 动力 F 箭头（手柄尾端向内夹）
          var hx = px0 + handleLen + 4, hy = py0 + side * (8 + (handleLen * Math.sin(openHalf))) + side * 20;
          K.arrow2D(g, hx, hy, hx - 4, py0 + side * (8 + handleLen * Math.sin(openHalf)) - side * 12, pal.acc, 2.6, 8);
          txt(g, 'F=' + handF + 'N', hx + 8, hy - 10, pal.acc, 11, 'left', true);
        }

        // 支点圆
        g.fillStyle = pal.tx; g.beginPath(); g.arc(px0, py0, 8, 0, Math.PI * 2); g.fill();
        txt(g, '支点 O', px0 + 12, py0 - 20, pal.tx, 11, 'left', true);

        // 被夹圆柱物（在钳口内侧距支点 bMm 处）
        var bx = px0 - bMm * 1.05; // 示意比例
        g.fillStyle = pal.blue; g.beginPath(); g.arc(bx, py0, Math.max(6, bMm * 0.32), 0, Math.PI * 2); g.fill();
        txt(g, '被夹物', bx, py0 + 42, pal.blue, 10, 'center');

        // 力臂标注线（底部）
        var by = h - 42;
        g.strokeStyle = pal.amber; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(px0, by); g.lineTo(px0 + handleLen * 0.85, by); g.stroke();
        K.arrow2D(g, px0 + 6, by, px0, by, pal.amber, 1.4, 6);
        K.arrow2D(g, px0 + handleLen * 0.85 - 6, by, px0 + handleLen * 0.85, by, pal.amber, 1.4, 6);
        txt(g, '动力臂 a ≈ 110mm', px0 + handleLen * 0.42, by - 12, pal.amber, 11, 'center');

        g.strokeStyle = pal.blue; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(px0 - bMm * 1.05, by); g.lineTo(px0, by); g.stroke();
        txt(g, 'b=' + bMm + 'mm', px0 - bMm * 0.52, by + 12, pal.blue, 10, 'center');

        ctx.setReadout('ratio', (A_ARM / bMm).toFixed(2) + ' 倍（理想值）');
        ctx.setReadout('jawF', (Math.round(effF)) + ' N（约 ' + (effF / 9.8).toFixed(1) + ' kgf，计 85% 机械效率）', effF > 1200 ? 'ok' : 'mut');
        ctx.setReadout('tip', bMm > 40 ? '把工件夹得太靠钳尖（b 大），同样手劲夹力大幅缩水还容易滑脱！尽量往靠近支点的根部夹。' :
          (handF > 240 ? '手力很大时注意别让尖嘴钳剪超过直径的铁丝，斜口钳崩口都是这么来的。' : '杠杆倍率正常；钳子是用来夹与剪的，拧螺母请换扳手。'), bMm > 40 ? 'warn' : 'ok');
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
   * 4. t13 · 手锯锯齿方向与推拉切削
   * ============================================================ */
  D.register('t13', {
    emoji: '🪚', kind: '2d', title: '手锯推程切削 vs 回程切削与锯齿类型', height: 265,
    goal: '看清锯齿「只在单向行程咬木切削」：西式推锯向前推切木头，日式拉锯往回拉切木头；横截齿与纵剖齿分工不同。',
    hint: '切换西式推锯与日式拉锯，观察木屑只在哪个方向掉、回程锯条是否轻抬省力。',
    controls: [
      { key: 'style', type: 'segmented', label: '锯型（切削行程）', value: 'push', options: [['push', '西式推锯（推程切削）'], ['pull', '日式拉锯（回程切削）']] },
      { key: 'teeth', type: 'segmented', label: '齿型用途', value: 'cross', options: [['cross', '横截齿（切断横纹纤维）'], ['rip', '纵剖齿（顺木纹开槽剔屑）']] },
      { key: 'play', type: 'segmented', label: '动画', value: '1', options: [['1', '连续推拉'], ['0', '静止查看']] }
    ],
    readouts: [
      { k: 'stroke', label: '当前动作阶段' },
      { k: 'toothAct', label: '锯齿切削方式' },
      { k: 'tip', label: '省力与锯直要领' }
    ],
    build: function (ctx) {
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var isPull = s.style === 'pull', isCross = (s.teeth || 'cross') === 'cross';
        var t = ctx._t || 0;
        // 相位 0..1：0~0.5 向前推（右移），0.5~1 向后拉（左移）
        var phase = (t * 0.85) % 1;
        var triWave = phase < 0.5 ? (phase * 2) : (1 - (phase - 0.5) * 2); // 0→1→0
        var offsetX = (triWave - 0.5) * 54; // 锯片左右位移
        var isCuttingNow = s.play === '0' ? true : (isPull ? phase >= 0.5 : phase < 0.5);

        // 木板剖面（锯切方向沿左右）
        var bx = w * 0.16, by = h * 0.48, bw = w * 0.68, bh = 62;
        g.fillStyle = K.withAlpha(pal.amber, 0.22); K.rr(g, bx, by, bw, bh, 4); g.fill();
        g.strokeStyle = pal.amber; g.lineWidth = 1.8; g.stroke();
        // 纤维线：横截演示横向切纤维（竖直短线代表竖向纤维被水平锯路截断），纵剖画顺向长纤维
        g.strokeStyle = K.withAlpha(pal.amber, 0.65); g.lineWidth = 1;
        for (var i = 0; i < 28; i++) {
          var lx = bx + 8 + i * (bw - 16) / 28;
          g.beginPath();
          if (isCross) { g.moveTo(lx, by + 3); g.lineTo(lx, by + bh - 3); }
          else { g.moveTo(lx - 4, by + 12 + (i % 3) * 14); g.lineTo(lx + 8, by + 12 + (i % 3) * 14); }
          g.stroke();
        }
        // 锯缝
        var cutX = w * 0.52;
        g.strokeStyle = pal.danger; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(cutX, by); g.lineTo(cutX, by + 24 + triWave * 16); g.stroke();

        // 锯片（贴在木料上方倾斜一点角度）
        var sy = by - 14, sx = cutX + offsetX;
        g.save();
        g.translate(sx, sy);
        g.rotate(isPull ? -0.06 : 0.06);
        var bladeL = w * 0.52;
        g.fillStyle = '#cbd5e1'; g.strokeStyle = '#475569'; g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(-bladeL / 2, -16); g.lineTo(bladeL / 2, -16); g.lineTo(bladeL / 2, 0);
        // 锯齿：一排小三角（朝右或朝左尖）
        var nT = 24, stepT = bladeL / nT;
        for (var k = 0; k < nT; k++) {
          var xx0 = bladeL / 2 - k * stepT;
          g.lineTo(xx0 - stepT * 0.5, 5.5);
          g.lineTo(xx0 - stepT, 0);
        }
        g.closePath(); g.fill(); g.stroke();
        // 手柄
        g.fillStyle = '#7c4a24'; K.rr(g, bladeL / 2 - 2, -28, 36, 30, 7); g.fill();
        // 切削高亮带（当前切削行程在锯刃上画一条亮色）
        if (isCuttingNow) {
          g.strokeStyle = pal.ok; g.lineWidth = 2.6;
          g.beginPath(); g.moveTo(-bladeL / 2 + 6, 5.5); g.lineTo(bladeL / 2 - 6, 5.5); g.stroke();
        }
        g.restore();

        // 运动方向箭头（随当前行程方向显示）
        var dir = isCuttingNow ? (isPull ? -1 : 1) : (isPull ? 1 : -1);
        K.arrow2D(g, cutX - dir * 42, by - 48, cutX + dir * 42, by - 48, isCuttingNow ? pal.ok : pal.mut, 3, 11);
        txt(g, isCuttingNow ? '切削行程（均匀下力）' : '回程退刀（轻抬不带压）', cutX, by - 66, isCuttingNow ? pal.ok : pal.mut, 12, 'center', true);

        // 木屑粒子（仅切削行程时显示飞屑）
        if (isCuttingNow) {
          g.fillStyle = pal.amber;
          for (var p = 0; p < 16; p++) {
            var u = ((t * 3 + p / 16) % 1);
            var px = cutX + (isPull ? -1 : 1) * u * 38 + ((p * 17) % 11) - 5;
            var py = by + 12 + u * 34;
            g.fillRect(px, py, 3, 2);
          }
        }
        txt(g, isCross ? '横截齿：左右成排错开的「小刀齿」横向削断竖立木纤维' : '纵剖齿：大前角「小凿子」，顺着木纹铲出长刨花', w / 2, h - 16, pal.tx2, 11, 'center');

        ctx.setReadout('stroke', isCuttingNow ? (isPull ? '向后拉（拉回行程）· 正在吃料切削' : '向前推（推走行程）· 正在吃料切削') : (isPull ? '向前推（空回行程）· 别下压力' : '向后拉（回程退刀）· 松压轻带回'));
        ctx.setReadout('toothAct', isCross ? '两侧交错斜磨刃口，像两把小刀刮掉两侧木纤维（锯路宽防夹锯）' : '平直大前角铲刃，顺着木纹把纤维一条条铲断成屑槽');
        ctx.setReadout('tip', '起锯用拇指指甲靠住锯条导槽，轻拉两三下开出浅缝再正式拉推；锯条保持直线别扭锯片。');
      }
      return {
        update: function (s) { ctx._s = s; render(); },
        frame: function (dt, t, paused) {
          if (!paused) ctx._t = (ctx._t || 0) + dt;
          render();
          return ctx._s ? ctx._s.play !== '0' : true;
        },
        setSize: function () { render(); },
        setTheme: function () { render(); },
        dispose: function () {}
      };
    }
  });

  /* ============================================================
   * 5. t14 · 砂纸目数与磨痕消除过程
   * ============================================================ */
  D.register('t14', {
    emoji: '📄', kind: '2d', title: '砂纸目数台阶：为什么细砂纸磨不动粗划痕', height: 275,
    goal: '理解打磨的本质是「用新的小划痕替换旧的大划痕」。跨度太大直接上细砂纸，旧深沟永远留在表面，上油上漆后全显形！',
    hint: '初始基底选「80 目留下的粗痕」，然后直接用 320 目打磨 30 遍看深沟还剩多少；再换 120 目磨 20 遍对比效率。',
    controls: [
      { key: 'grit', type: 'segmented', label: '当前砂纸目数', value: '120', options: [['80', '80目'], ['120', '120目'], ['180', '180目'], ['240', '240目'], ['320', '320目']] },
      { key: 'base', type: 'segmented', label: '打磨前木面基底', value: '80', options: [['saw', '原板深锯痕'], ['80', '80目磨过'], ['180', '180目磨过']] },
      { key: 'passes', type: 'slider', label: '当前目数已打磨遍数', min: 0, max: 40, step: 1, value: 0, fmt: function (v) { return v + ' 遍'; } }
    ],
    readouts: [
      { k: 'depth', label: '表面残留最大划痕深度' },
      { k: 'pace', label: '当前打磨去除速率' },
      { k: 'advice', label: '工序建议' }
    ],
    build: function (ctx) {
      var G = { '80': 38, '120': 24, '180': 15, '240': 9.5, '320': 6.0 };
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var grit = s.grit || '120', base = s.base || '80', passes = s.passes || 0;
        var baseDepth = base === 'saw' ? 95 : (base === '80' ? 38 : 15); // μm 初始深沟深度
        var targetFloor = G[grit] || 24; // 当前目数自身能磨出的最小划痕深度（μm）
        // 去除率：目标砂粒越粗（目数小）去料越快；当前目数相对旧划痕比例越小越难去
        var gritNum = parseInt(grit, 10);
        var ratio = targetFloor / Math.max(1, baseDepth); // 越接近 1 说明颗粒比划痕小很多
        var eff = 0.22 * Math.pow(80 / gritNum, 0.85); // 80目磨一遍衰减速率 ~0.22，320目 ~0.056
        var decay = Math.pow(1 - eff, passes);
        var depthNow = Math.max(targetFloor, baseDepth * decay + (targetFloor * (1 - decay)));
        // 实际公式：划痕由「旧深沟残留」和「本目数新磨痕」混合，遍数增加旧痕指数衰减、新痕趋近 targetFloor
        depthNow = targetFloor + (baseDepth - targetFloor) * Math.pow(1 - eff, passes);

        // 画表面微观轮廓放大图
        var gx = 24, gy = 64, gw = w - 48, gh = 80;
        K.rr(g, gx - 6, gy - 30, gw + 12, gh + 50, 10);
        g.fillStyle = K.withAlpha(pal.panel3, 0.8); g.fill();
        txt(g, '木材表面微观剖面放大（起伏夸张显示）', gx, gy - 16, pal.mut, 11);

        g.beginPath();
        var N = 160;
        for (var i = 0; i <= N; i++) {
          var u = i / N;
          var xx = gx + u * gw;
          // 旧深沟用宽周期低频波，新细痕用高频波
          var oldW = Math.sin(u * Math.PI * 5.2) * 0.8 + Math.sin(u * Math.PI * 11.7) * 0.3;
          var oldAmp = Math.max(0, baseDepth * Math.pow(1 - eff, passes) - targetFloor) / 95;
          var newAmp = (targetFloor / 38) * 0.22;
          var profile = oldW * Math.min(1.2, oldAmp * 1.8) + Math.sin(u * Math.PI * 52) * newAmp * 1.5 + Math.sin(u * Math.PI * 31) * newAmp;
          var yy = gy + gh * 0.42 - profile * 24;
          if (i === 0) g.moveTo(xx, yy); else g.lineTo(xx, yy);
        }
        // 下延封闭成木块
        g.lineTo(gx + gw, gy + gh + 12); g.lineTo(gx, gy + gh + 12); g.closePath();
        g.fillStyle = K.withAlpha(pal.amber, 0.3); g.fill();
        g.strokeStyle = pal.acc; g.lineWidth = 2;
        g.beginPath();
        for (i = 0; i <= N; i++) {
          u = i / N;
          xx = gx + u * gw;
          oldW = Math.sin(u * Math.PI * 5.2) * 0.8 + Math.sin(u * Math.PI * 11.7) * 0.3;
          oldAmp = Math.max(0, baseDepth * Math.pow(1 - eff, passes) - targetFloor) / 95;
          newAmp = (targetFloor / 38) * 0.22;
          profile = oldW * Math.min(1.2, oldAmp * 1.8) + Math.sin(u * Math.PI * 52) * newAmp * 1.5 + Math.sin(u * Math.PI * 31) * newAmp;
          yy = gy + gh * 0.42 - profile * 24;
          if (i === 0) g.moveTo(xx, yy); else g.lineTo(xx, yy);
        }
        g.stroke();

        // 下方并排画砂纸颗粒放大图（目数越高颗粒越密越小）
        var px = gx, py = gy + gh + 36, pw = gw * 0.52, ph = h - py - 16;
        if (ph > 28) {
          K.rr(g, px, py, pw, ph, 8);
          g.fillStyle = '#2f3540'; g.fill(); g.strokeStyle = pal.line2; g.stroke();
          var stepP = Math.max(4, 18 * Math.sqrt(80 / gritNum));
          g.fillStyle = '#9aa6b4';
          for (var yy2 = py + 5; yy2 < py + ph - 4; yy2 += stepP) {
            for (var xx2 = px + 5 + ((Math.round(yy2) % 2) * 2); xx2 < px + pw - 4; xx2 += stepP) {
              g.fillRect(xx2, yy2, Math.max(1.8, stepP * 0.42), Math.max(1.8, stepP * 0.42));
            }
          }
          txt(g, grit + '目砂粒放大', px + pw + 12, py + 16, pal.tx, 12, 'left', true);
          wrapText(g, '颗粒间距小、单颗吃刀浅。当前细度每遍只刮掉约 ' + (eff * 100).toFixed(0) + '% 的旧深沟深度。', px + pw + 12, py + 32, Math.max(60, w - (px + pw + 12) - 24), 17, pal.mut, 11);
        }

        ctx.setReadout('depth', depthNow.toFixed(1) + ' μm（起始基底约 ' + baseDepth + ' μm）', depthNow <= targetFloor + 2 ? 'ok' : (depthNow < 35 ? 'warn' : 'danger'));
        var paceTxt = (eff * 100).toFixed(1) + '% / 遍';
        if (ratio < 0.25) paceTxt += '（细砂磨粗痕，事倍功半！）';
        ctx.setReadout('pace', paceTxt, ratio < 0.25 ? 'danger' : 'ok');
        var advice = '目数衔接合理（与基底深沟差距 ≤2 倍内），磨 15~25 遍可去掉上一道划痕，换下一道更细砂纸。';
        if (ratio < 0.25) advice = '当前砂纸比旧划痕细太多！深沟根本没磨掉，直接上油/上深色漆后纹路全显出来。建议退回去用 ' + (base === 'saw' ? '80' : (base === '80' ? '100~120' : '150')) + ' 目先找平。';
        if (passes > 30 && ratio >= 0.25) advice = '已经磨得很充分了，继续死磨同目数收益变小，该升级目数进入下一步骤。';
        ctx.setReadout('advice', advice, ratio < 0.25 ? 'warn' : 'ok');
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
   * 6. p02 · 扭力离合器打滑原理
   * ============================================================ */
  D.register('p02', {
    emoji: '⚙️', kind: '2d', title: '扭力离合器：阻力大于设定值时为什么「咔咔咔」', height: 270,
    goal: '看懂扭力环数字本质是「弹簧压紧力」。当拧螺丝的阻力矩超过弹簧压紧力，内部摩擦片/钢珠就脱扣打滑，防止螺丝拧断或板子拧裂。',
    hint: '打开「按住扳机运转」，慢慢调高「螺丝阻力矩」，一旦超过扭力环设定扭矩，看前轴狂转、后轴卡住、中间弹簧压缩打滑！',
    controls: [
      { key: 'torqueGear', type: 'slider', label: '扭力环档位（1~20）', min: 1, max: 20, step: 1, value: 10, fmt: function (v) { return '第 ' + v + ' 档'; } },
      { key: 'load', type: 'slider', label: '螺丝当前阻力矩', min: 1, max: 32, step: 0.5, value: 18, fmt: function (v) { return v.toFixed(1) + ' N·m'; } },
      { key: 'run', type: 'segmented', label: '扳机状态', value: '1', options: [['1', '按住扳机给电'], ['0', '松开扳机断电']] }
    ],
    readouts: [
      { k: 'setT', label: '当前扭力环设定扭矩' },
      { k: 'state', label: '离合器工作状态' },
      { k: 'adv', label: '实操调节建议' }
    ],
    build: function (ctx) {
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var gear = s.torqueGear || 10, load = s.load || 18;
        var setT = +(1.5 + (gear - 1) * 1.35).toFixed(1); // 1档 1.5N·m -> 20档 27.2N·m（模拟家用电钻离合器范围）
        var run = s.run !== '0';
        var slipping = run && load > setT;
        var t = ctx._t || 0;

        // 三段轴：电机输入轴（左）→ 扭力离合器弹簧压盘（中）→ 批头输出轴（右）
        var cy = h * 0.52;
        var lx0 = 24, lw = w * 0.28;
        // 左段（输入轴始终随电机转）
        g.fillStyle = pal.blue; K.rr(g, lx0, cy - 12, lw, 24, 4); g.fill();
        txt(g, '电机输入轴', lx0 + lw / 2, cy - 28, pal.tx2, 11, 'center');
        // 输入轴旋转指示线
        var spinA = run ? t * 22 : 0;
        for (var i = 0; i < 3; i++) {
          var xx = lx0 + 22 + i * (lw - 40) / 2;
          g.strokeStyle = '#ffffff'; g.lineWidth = 2;
          g.beginPath(); g.moveTo(xx + Math.sin(spinA) * 8, cy - 9); g.lineTo(xx - Math.sin(spinA) * 8, cy + 9); g.stroke();
        }

        // 离合器圆盘与弹簧（中间）
        var clX = lx0 + lw + 28, clW = 76;
        var vib = slipping ? Math.sin(t * 90) * 3 : 0;
        g.fillStyle = slipping ? pal.danger : pal.amber;
        K.rr(g, clX - 8 + vib, cy - 42, 16, 84, 4); g.fill(); // 后压盘
        K.rr(g, clX + 48 - vib * 0.3, cy - 42, 16, 84, 4); g.fill(); // 前压盘
        // 压紧弹簧（锯齿折线）
        g.strokeStyle = slipping ? pal.danger : pal.amber; g.lineWidth = 2.5;
        g.beginPath();
        var comp = slipping ? 10 : 4; // 打滑时跳开间隙变大
        for (var k = 0; k <= 8; k++) {
          var sy = cy - 24 + k * 6;
          var sx = clX + 10 + ((k % 2 === 0) ? 0 : 36 + comp);
          if (k === 0) g.moveTo(sx, sy); else g.lineTo(sx, sy);
        }
        g.stroke();
        txt(g, '扭力弹簧压盘', clX + 28, cy - 56, pal.amber, 11, 'center');

        // 右段输出轴（打滑时抖动/停转，正常时跟转）
        var outX = clX + 64 + comp;
        g.fillStyle = slipping ? pal.mut : pal.ok; K.rr(g, outX, cy - 10, w - outX - 24, 20, 4); g.fill();
        txt(g, '批头输出轴', (outX + w - 24) / 2, cy - 28, pal.tx2, 11, 'center');
        // 螺丝示意（拧入木块）
        var scX = w - 52;
        g.fillStyle = pal.amber; g.globalAlpha = 0.25;
        g.fillRect(scX + 22, cy - 42, 34, 84); g.globalAlpha = 1;
        g.fillStyle = '#d5dee9'; g.fillRect(scX + 8, cy - 22, 10, 44); g.fillRect(scX + 14, cy - 4, 30, 8);

        // 打滑火花特效
        if (slipping) {
          for (var p = 0; p < 14; p++) {
            var a = (p / 14) * Math.PI * 2 + t * 7;
            var r1 = 36, r2 = 50 + ((p * 13) % 14);
            g.strokeStyle = pal.amber; g.lineWidth = 2;
            g.beginPath(); g.moveTo(clX + 24 + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(clX + 24 + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.stroke();
          }
          txt(g, '咔！咔！咔！（脱扣打滑）', clX + 26, cy + 64, pal.danger, 12, 'center', true);
        }

        txt(g, run ? '输入轴扭矩 ' + (slipping ? setT.toFixed(1) + ' N·m（被离合器限制住）' : load.toFixed(1) + ' N·m') : '电机未通电 · 静止', w / 2, h - 16, pal.tx, 12, 'center', true);

        ctx.setReadout('setT', setT.toFixed(1) + ' N·m（第 ' + gear + ' 档弹簧压紧力）');
        if (!run) ctx.setReadout('state', '已停机（未按扳机）', 'mut');
        else if (slipping) ctx.setReadout('state', '离合器脱扣打滑：电机在转但批头卡住，扭矩被限制在设定值', 'warn');
        else ctx.setReadout('state', '正常啮合传递动力：输入扭矩足以克服阻力矩', 'ok');

        var adv = '正常';
        if (slipping) adv = '这是保护不是坏了！如果螺丝其实还没拧到底就咔咔响，说明扭力档调小了，顺时针调大一档再试；千万别直接拧到最大档硬来。';
        else if (load < setT * 0.4 && gear > 4) adv = '设定扭矩比当前阻力高很多，继续深拧容易把螺丝头拧断或拧穿薄板，建议调低 2~3 档用「刚好能拧紧」的档位。';
        else adv = '扭矩匹配刚刚好：既能拧紧螺丝，又保留恰到好处的过载保护余量。';
        ctx.setReadout('adv', adv, slipping ? 'warn' : 'ok');
      }
      return {
        update: function (s) { ctx._s = s; render(); },
        frame: function (dt, t, paused) {
          if (!paused) ctx._t = (ctx._t || 0) + dt;
          render();
          return !!(ctx._s && ctx._s.run !== '0');
        },
        setSize: function () { render(); },
        setTheme: function () { render(); },
        dispose: function () {}
      };
    }
  });

  /* ============================================================
   * 7. p04 · 螺丝长度与拧入深度区间
   * ============================================================ */
  D.register('p04', {
    emoji: '🪛', kind: '2d', title: '螺丝买多长：拧入深度 4d~8d 与露头/打穿边界', height: 280,
    goal: '把「上层板厚 + 入木深度」和螺丝长度量法放在一张图上。拧太短不吃力，拧太长从背面戳出来扎人！',
    hint: '把「螺丝长度 L」从 40mm 拉到 80mm，看螺丝尖何时从下层底板穿出来变红报警；再切沉头/盘头看头顶露出差多少。',
    controls: [
      { key: 'L', type: 'slider', label: '螺丝标称长度 L', min: 12, max: 80, step: 1, value: 40, fmt: function (v) { return v + ' mm'; } },
      { key: 'topT', type: 'slider', label: '被固定上层板厚度', min: 4, max: 40, step: 1, value: 18, fmt: function (v) { return v + ' mm'; } },
      { key: 'd', type: 'slider', label: '螺丝直径 d', min: 3, max: 6, step: 0.5, value: 4, fmt: function (v) { return 'φ' + v.toFixed(1) + ' mm'; } },
      { key: 'head', type: 'segmented', label: '螺丝头型（量法不同）', value: 'flat', options: [['flat', '沉头（长度含头）'], ['pan', '盘头（头下量起）']] }
    ],
    readouts: [
      { k: 'inWood', label: '拧入下层木的深度' },
      { k: 'mult', label: '入木深度 ÷ 直径 d' },
      { k: 'bottom', label: '底板穿透检查（下层厚 40mm）' },
      { k: 'verdict', label: '长度是否选对了' }
    ],
    build: function (ctx) {
      var BASE_T = 40; // 下层木板厚度固定 40mm
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var L = s.L || 40, topT = s.topT || 18, d = s.d || 4, head = s.head || 'flat';
        var isFlat = head === 'flat';
        var headMm = isFlat ? 0 : d * 1.2; // 盘头头高露在表面之上

        // 比例尺：让总可用高度 = topT + BASE_T + 25mm 余量 映射到画布高度
        var availMm = topT + BASE_T + 26;
        var pxMm = Math.min(2.6, (h - 72) / availMm);
        var topY = 56; // 上层板顶面 Y
        var seamY = topY + topT * pxMm; // 上下层分界线
        var botY = seamY + BASE_T * pxMm; // 底板底面 Y

        // 上层板与下层板
        g.fillStyle = K.withAlpha(pal.amber, 0.16); g.fillRect(40, topY, w - 80, topT * pxMm);
        g.strokeStyle = pal.amber; g.lineWidth = 1.2; g.strokeRect(40, topY, w - 80, topT * pxMm);
        g.fillStyle = K.withAlpha(pal.amber, 0.3); g.fillRect(40, seamY, w - 80, BASE_T * pxMm);
        g.strokeRect(40, seamY, w - 80, BASE_T * pxMm);
        txt(g, '上层板 ' + topT + 'mm', 46, topY + topT * pxMm / 2, pal.tx, 11);
        txt(g, '下层承重木（厚 40mm）', 46, seamY + 16, pal.tx2, 11);

        // 螺丝绘制
        var cx = w * 0.56;
        var swPx = Math.max(5, d * pxMm * 1.3);
        var inWoodMm = L - topT; // 两种头型拧入下层深度都是 L - topT！区别是螺丝全长占的位置（含头或不含头）
        // 实际头顶位置：
        // 沉头：头顶与上层板顶面齐平（略低 0.5mm），螺丝尖 = topY + L*pxMm
        // 盘头：头下贴合面与上层板顶面齐平，头在上方 headMm*pxMm，螺丝尖 = topY + L*pxMm（杆长也是 L）
        // 妙处：两者螺丝尖世界坐标都是 topY + L*pxMm！只是盘头的头在板面上方凸出 headMm！
        var tipY = topY + L * pxMm;
        var headTopY = isFlat ? (topY - 0.5 * pxMm) : (topY - headMm * pxMm);

        // 杆与螺纹
        g.fillStyle = '#cbd5e1';
        g.fillRect(cx - swPx / 2, headTopY + (isFlat ? swPx * 0.7 : 0), swPx, tipY - headTopY - (isFlat ? swPx * 0.7 : 0));
        g.strokeStyle = '#64748b'; g.lineWidth = 1;
        for (var yy = headTopY + swPx; yy < tipY - 3; yy += 4) {
          g.beginPath(); g.moveTo(cx - swPx / 2 - 1.5, yy); g.lineTo(cx + swPx / 2 + 1.5, yy + 2); g.stroke();
        }
        // 头部
        g.beginPath();
        if (isFlat) {
          g.moveTo(cx - swPx * 1.25, headTopY); g.lineTo(cx + swPx * 1.25, headTopY);
          g.lineTo(cx + swPx / 2, headTopY + swPx * 1.4); g.lineTo(cx - swPx / 2, headTopY + swPx * 1.4);
        } else {
          g.arc(cx, topY, swPx * 1.15, Math.PI, 0);
        }
        g.closePath(); g.fillStyle = '#e2e8f0'; g.fill(); g.stroke();
        // 尖端三角
        g.beginPath(); g.moveTo(cx - swPx / 2, tipY - 4); g.lineTo(cx + swPx / 2, tipY - 4); g.lineTo(cx, tipY + 6); g.closePath();
        g.fillStyle = tipY > botY ? pal.danger : '#cbd5e1'; g.fill();

        // 打穿红光警示
        if (tipY > botY) {
          g.fillStyle = pal.danger;
          txt(g, '⚠️ 打穿底板！', cx + 22, botY + 8, pal.danger, 12, 'left', true);
        }

        // 尺寸标注：L（右侧）与入木深度（左侧）
        var dimX = w - 46;
        g.strokeStyle = pal.blue; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(dimX, headTopY); g.lineTo(dimX, tipY); g.stroke();
        K.arrow2D(g, dimX, headTopY + 8, dimX, headTopY, pal.blue, 1.4, 6);
        K.arrow2D(g, dimX, tipY - 8, dimX, tipY, pal.blue, 1.4, 6);
        txt(g, 'L=' + L + 'mm', dimX - 4, (headTopY + tipY) / 2, pal.blue, 11, 'right', true);

        var ix = 46 + Math.max(0, topT * pxMm * 0.35) + 68;
        // 在左侧画入木深度括号
        var bx = 72;
        g.strokeStyle = pal.ok; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(bx, seamY); g.lineTo(bx, tipY); g.stroke();
        txt(g, '入木\n', bx + 6, (seamY + tipY) / 2, pal.ok, 11, 'left', true);
        txt(g, inWoodMm.toFixed(0) + 'mm', bx + 6, (seamY + tipY) / 2 + 16, pal.ok, 11, 'left', true);

        // 4d~8d 参考条（右下角文字）
        txt(g, '参考区间：4d=' + (4 * d).toFixed(0) + 'mm，8d=' + (8 * d).toFixed(0) + 'mm', 40, h - 16, pal.mut, 11);

        var mult = inWoodMm / d;
        ctx.setReadout('inWood', inWoodMm.toFixed(0) + ' mm（= L ' + L + ' − 上层板 ' + topT + '）');
        ctx.setReadout('mult', mult.toFixed(1) + ' 倍 d', mult < 4 ? 'warn' : (mult <= 8.5 ? 'ok' : 'mut'));
        ctx.setReadout('bottom', inWoodMm > BASE_T ? '❌ 超出下层板厚，螺丝尖穿出底板 ' + (inWoodMm - BASE_T).toFixed(0) + ' mm！' : '安全 · 距底板底面还剩 ' + (BASE_T - inWoodMm).toFixed(0) + ' mm', inWoodMm > BASE_T ? 'danger' : 'ok');
        var vTxt, vTone;
        if (inWoodMm <= 0) { vTxt = '螺丝太短，根本够不到下层板！'; vTone = 'danger'; }
        else if (inWoodMm > BASE_T) { vTxt = '坚决换短一档：打穿背面不仅难看，翘起的尖锐螺丝尖极易划伤手或地板。'; vTone = 'danger'; }
        else if (mult < 4) { vTxt = '入木偏浅（<4d）：非承重定位凑合，挂重物容易拔钉脱落。建议入木达到 4d~8d。'; vTone = 'warn'; }
        else if (mult <= 8.5) { vTxt = '✅ 长度刚好：咬合深度落在推荐区间，背面又不会露头。'; vTone = 'ok'; }
        else { vTxt = '入木很深但偏过剩（仍须确保背面没穿）：如果只是挂轻物不必买这么长，注意沉头孔深要够。'; vTone = 'mut'; }
        ctx.setReadout('verdict', vTxt, vTone);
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
   * 8. p06 · 冲击起子脉冲扭矩波形
   * ============================================================ */
  D.register('p06', {
    emoji: '💥', kind: '2d', title: '冲击起子「周向脉冲」：为什么手腕不被反扭', height: 285,
    goal: '对比普通电钻的「连续扭矩」（阻力大就一直反扭手腕）与冲击起子的「高频脉冲扭矩」（内部锤块转起来猛撞一下，脉冲极短，大部分能量拧螺丝而不是拧手腕）。',
    hint: '调高「螺丝阻力矩」，看曲线上脉冲尖峰越来越高、间隔越来越密（冲击频率自动随负载增加！）。',
    controls: [
      { key: 'resist', type: 'slider', label: '螺丝阻力矩（越拧越紧会上升）', min: 5, max: 80, step: 1, value: 35, fmt: function (v) { return v + ' N·m'; } },
      { key: 'gear', type: 'segmented', label: '冲击起子档位', value: '2', options: [['1', '1 档（柔和 60N·m 级）'], ['2', '2 档（中力 130N·m 级）'], ['3', '3 档（强力 180N·m 级）']] },
      { key: 'mode', type: 'segmented', label: '对比模式', value: 'impact', options: [['impact', '冲击起子（脉冲）'], ['drill', '普通电钻直驱（连续）']] }
    ],
    readouts: [
      { k: 'peak', label: '峰值扭矩（尖峰高度）' },
      { k: 'rate', label: '冲击频率（随阻力增大）' },
      { k: 'feel', label: '手腕受到的持续反扭矩' },
      { k: 'vs', label: '与普通电钻对比' }
    ],
    build: function (ctx) {
      var buf = [], lastSample = 0, impactCount = 0, simTime = 0;
      function render() {
        var o = ctx.clear2D(); if (!o) return;
        var g = o.g, w = o.w, h = o.h, pal = o.pal, s = ctx._s || {};
        var resist = s.resist || 35, gear = parseInt(s.gear || '2', 10), isImp = s.mode !== 'drill';
        var gearMax = gear === 1 ? 60 : (gear === 2 ? 130 : 180);
        var windowSec = 0.5; // 显示最近 0.5 秒波形

        // 上半：扭矩波形图（下移避开左上角 2D 徽标）
        K.plot(g, {
          x: 12, y: 36, w: w - 24, h: h * 0.49,
          pad: { l: 34, r: 8, t: 17, b: 25 },
          xmin: -windowSec, xmax: 0, ymin: 0, ymax: Math.max(80, gearMax * 1.12),
          pal: pal, xlabel: '时间 → 现在（右边缘）', ylabel: '扭矩 N·m',
          fmtX: function (v) { return v.toFixed(1) + 's'; },
          series: [{
            color: isImp ? pal.acc : pal.blue, w: 2.2, n: 240,
            fn: function (xSec) {
              // xSec ∈ [-0.5, 0]，相对当前时间 simTime 回溯 uSec = simTime + xSec
              var tAbs = simTime + xSec;
              if (!isImp) {
                // 普通电钻：扭矩直接跟随阻力矩，连续顶住手腕
                return Math.min(gearMax * 0.45, resist);
              }
              // 冲击起子：若阻力小于持续拖动扭矩则近似平稳，否则产生周期冲击尖峰
              var baseT = 8 + resist * 0.12;
              var interval = 60 / rateHz(resist);
              // 每个周期前 15% 时间发生撞击脉冲
              var ph = ((tAbs % interval) + interval) % interval;
              if (ph < interval * 0.13) {
                var u = ph / (interval * 0.13);
                var peak = Math.min(gearMax, 35 + resist * 2.2);
                return baseT + (peak - baseT) * Math.sin(u * Math.PI);
              }
              return baseT;
            }
          }],
          hlines: [{ y: Math.min(gearMax, 35 + resist * 2.2), color: K.withAlpha(pal.danger, 0.6), label: '峰值扭矩' }]
        });

        // 下半：左侧机构示意 + 右侧折行说明（互不重叠）
        var cy = h - 56, cx = 50, r = 24;
        g.save(); g.translate(cx, cy); g.rotate(simTime * 16);
        g.fillStyle = '#9aa6b4'; g.strokeStyle = '#475569'; g.lineWidth = 2;
        g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = pal.amber; g.fillRect(-6, -r - 9, 12, 12); g.fillRect(-6, r - 3, 12, 12);
        g.restore();
        var anvilX = cx + 40;
        g.fillStyle = '#cbd5e1'; K.rr(g, anvilX - 13, cy - 11, 26, 22, 4); g.fill();
        txt(g, '锤块蓄能 → 撞击砧座', 64, h - 12, pal.mut, 10, 'center');

        var txX = 116, fsz = 10.5;
        var lines = isImp
          ? ['锤块只在撞击一瞬间传力，', '其余时间在内部自由加速。', '脉冲持续仅毫秒级，反扭还没', '传到手腕冲击就已经结束了。']
          : ['电机到批头硬连接：螺丝拧多', '紧，手就得反顶住多大的力。', '持续反扭矩长期作用手腕，大', '螺丝必须双手握辅助手柄拧。'];
        for (var li = 0; li < lines.length; li++) {
          txt(g, lines[li], txX, cy - 27 + li * 18, li === 0 ? (isImp ? pal.ok : pal.danger) : pal.tx2, fsz, 'left', li === 0);
        }

        function rateHz(res) { return K.clamp(22 + (res - 20) * 0.42, 16, 48); }
        var curHz = rateHz(resist);
        ctx.setReadout('peak', isImp ? Math.min(gearMax, Math.round(35 + resist * 2.2)) + ' N·m（窄尖峰）' : resist + ' N·m（平顶持续）', isImp ? 'ok' : 'warn');
        ctx.setReadout('rate', isImp ? '约 ' + Math.round(curHz * 60) + ' 次/分' : '0 次/分（连续）');
        ctx.setReadout('feel', isImp ? '很小·仅轻微振动' : (resist > 35 ? '大·强烈反扭手腕' : '中等·持续对抗'), isImp ? 'ok' : (resist > 35 ? 'danger' : 'warn'));
        ctx.setReadout('vs', isImp ? '冲击模式不易反扭手腕，但精密小螺丝易拧断' : '适合精密小扭力；大阻力全靠手与离合器硬扛');
      }
      return {
        update: function (s) { ctx._s = s; render(); },
        frame: function (dt, t, paused) {
          if (!paused) { simTime += dt; render(); }
          return !paused;
        },
        setSize: function () { render(); },
        setTheme: function () { render(); },
        dispose: function () {}
      };
    }
  });
})();
