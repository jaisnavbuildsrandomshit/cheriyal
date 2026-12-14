/* Artisan Room — dressing: small props, cloth and scrolls.
 * Authored against artisan-room-contract.md v1. Metres, +Y up, back wall at -Z.
 * Every object is a real mesh (lathe / tube / relief / extrude / sheet / custom).
 * No point sprites, noise, speckle or view-facing cards: painted detail lives in
 * A.mat({paint}) textures as brush strokes and ink contours.
 * Static props are merged per material (geometry reused, transforms varied) to
 * keep draw calls low. Only the hanging scrolls, diya flame and scales stay live.
 * Keeps the aisle x -0.3..+1.3 clear, leaves the worktable centre (s04 painting
 * zone dx -0.6..0.05) and the mask wall to the mask builder, and leaves shelves
 * 1..3 for the miniature crafts. */
(function () {
  'use strict';
  function define(fn) {
    if (typeof ArtisanRoom !== 'undefined' && ArtisanRoom.define) ArtisanRoom.define(fn);
    else (window.__artisanRoomQueue = window.__artisanRoomQueue || []).push(fn);
  }

  define(function (A) {
    var PI = Math.PI, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, abs = Math.abs, max = Math.max, min = Math.min;
    var INK = '#1d120c', RED = '#b3291b', GOLD = '#dca634', CREAM = '#efe2c2', PRIMED = '#eadab4';
    var FLIPV = false; // set true if the engine's texture v runs bottom-up
    function hash(n) { var x = sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
    function R(yaw, pitch, roll) { return [pitch || 0, yaw || 0, roll || 0]; } // node rot is [rx, ry, rz]
    function ring(r, y, n) { var a = []; for (var i = 0; i <= n; i++) { var t = i / n * 2 * PI; a.push([r * cos(t), y, r * sin(t)]); } return a; }

    // ---------- placement: A.on() with world-axis offsets (robust to surface frame) ----------
    var basis = {};
    function onW(surf, dx, dz, dy) {
      var b = basis[surf];
      if (!b) {
        var c = A.on(surf, 0, 0), pu = A.on(surf, 0.05, 0), pv = A.on(surf, 0, 0.05);
        var a = (pu[0] - c[0]) / 0.05, bb = (pv[0] - c[0]) / 0.05, cc = (pu[2] - c[2]) / 0.05, d = (pv[2] - c[2]) / 0.05;
        var det = a * d - bb * cc || 1;
        b = basis[surf] = [d / det, -bb / det, -cc / det, a / det];
      }
      var p = A.on(surf, b[0] * dx + b[1] * dz, b[2] * dx + b[3] * dz);
      return [p[0], p[1] + (dy || 0), p[2]];
    }

    // ---------- static batching ----------
    function T(pos, rot, scale) { return { p: pos || [0, 0, 0], r: rot || [0, 0, 0], s: scale == null ? 1 : scale }; }
    function xf(g, t) {
      var s = t.s;
      if (typeof s === 'number') { if (s !== 1) g.scale(s, s, s); } else { g.scale(s[0], s[1], s[2]); }
      if (t.r[0] || t.r[1] || t.r[2]) g.rotate(t.r[0], t.r[1], t.r[2]);
      g.translate(t.p[0], t.p[1], t.p[2]);
      return g;
    }
    var batches = [];
    function put(g, mat, shadow) { // put(geom, mat, shadow, T1, T2, …) innermost transform first
      var c = g.clone();
      for (var i = 3; i < arguments.length; i++) xf(c, arguments[i]);
      var sh = shadow !== false, bk = null;
      for (var j = 0; j < batches.length; j++) if (batches[j].mat === mat && batches[j].sh === sh) { bk = batches[j]; break; }
      if (!bk) batches.push(bk = { mat: mat, sh: sh, list: [] });
      bk.list.push(c);
    }
    function flush() {
      batches.forEach(function (b, i) {
        for (var k = 0; k < b.list.length; k += 24) {
          var part = b.list.slice(k, k + 24);
          A.add(part.length === 1 ? part[0] : A.merge(part), b.mat, { shadow: b.sh, static: true, name: 'dress-batch-' + i + '-' + k });
        }
      });
    }
    // nodes that never move are static (engine batches them); children of moving parents are not
    function live(g, m, o) {
      o = o || {}; if (o.shadow === undefined) o.shadow = true;
      if (o.static === undefined) o.static = !o.parent;
      return A.add(g, m, o);
    }

    // ---------- materials ----------
    var mats = {};
    // the engine multiplies colour by texture, so painted materials take a white base
    function M(key, o) { if (o.paint) o.color = '#ffffff'; return mats[key] || (mats[key] = A.mat(o)); }
    var m = {
      terracotta: M('tc', { color: '#a4553a', rough: 0.85, outline: 0.003 }),
      tcDark: M('tcd', { color: '#7a3b28', rough: 0.85, outline: 0.003 }),
      tcPale: M('tcp', { color: '#c07a52', rough: 0.85, outline: 0.003 }),
      glazeCream: M('gc', { color: '#d8c9a2', rough: 0.35, outline: 0.003 }),
      glazeBlack: M('gb', { color: '#2b231e', rough: 0.3, outline: 0.003 }),
      glazeBlue: M('gbl', { color: '#3d5d74', rough: 0.35, outline: 0.003 }),
      glazeGreen: M('ggr', { color: '#5d6e3a', rough: 0.35, outline: 0.003 }),
      shell: M('sh', { color: '#4a2d1b', rough: 0.6, outline: 0.003 }),
      brass: M('br', { color: '#b98b3c', rough: 0.32, metal: 0.9, outline: 0.002 }),
      brassOld: M('bro', { color: '#8f6f3a', rough: 0.5, metal: 0.8, outline: 0.002 }),
      copper: M('cu', { color: '#a6593a', rough: 0.35, metal: 0.9, outline: 0.002 }),
      steel: M('st', { color: '#8c9094', rough: 0.3, metal: 0.85, outline: 0.0015 }),
      steelD: M('stD', { color: '#8c9094', rough: 0.3, metal: 0.85, outline: 0.0015, side: 'double' }),
      woodL: M('wl', { color: '#a77744', rough: 0.6, outline: 0.002 }),
      woodM: M('wm', { color: '#86552e', rough: 0.6, outline: 0.002 }),
      woodD: M('wd', { color: '#5b3620', rough: 0.55, outline: 0.002 }),
      bamboo: M('bm', { color: '#c9aa6a', rough: 0.45, outline: 0.002 }),
      lacRed: M('lr', { color: '#9b2317', rough: 0.3, outline: 0.002 }),
      lacBlack: M('lb', { color: '#1e1814', rough: 0.25, outline: 0.002 }),
      lacGreen: M('lg', { color: '#2f5a2c', rough: 0.3, outline: 0.002 }),
      quill: M('ql', { color: '#e6dcc0', rough: 0.4, outline: 0.0015 }),
      threadWrap: M('tw', { color: '#cfa64e', rough: 0.7, outline: 0.0015 }),
      hairDark: M('hd', { color: '#2c2219', rough: 0.7, outline: 0.001 }),
      hairPale: M('hp', { color: '#d4c29a', rough: 0.7, outline: 0.001 }),
      tamarind: M('tm', { color: '#5b2d13', rough: 0.4, outline: 0 }),
      thread: M('th', { color: '#c0422a', rough: 0.75, outline: 0.0015 }),
      threadFine: M('tf', { color: '#c0422a', rough: 0.75, outline: 0 }),
      oil: M('oil', { color: '#7a5a1c', rough: 0.15, outline: 0 }),
      water: M('wa', { color: '#3a4a45', rough: 0.05, outline: 0 }),
      flame: M('fl', { color: '#ffd27a', emissive: '#ffb347', emissiveStrength: 2.4, rough: 1, outline: 0 }),
      wick: M('wk', { color: '#2a1d14', rough: 0.9, outline: 0 }),
      paper: M('pp', { color: '#b88a58', rough: 0.85, outline: 0.002 }),
      paper2: M('pp2', { color: '#9c7a52', rough: 0.85, outline: 0.002 }),
      twine: M('tn', { color: '#d9c08a', rough: 0.8, outline: 0 }),
      cord: M('cd', { color: '#8f2a1c', rough: 0.8, outline: 0 })
    };
    var PIG = {
      vermilion: M('p1', { color: '#cf3a1d', rough: 0.3, outline: 0 }),
      turmeric: M('p2', { color: '#e2a21b', rough: 0.35, outline: 0 }),
      indigo: M('p3', { color: '#233670', rough: 0.3, outline: 0 }),
      green: M('p4', { color: '#3f7d2c', rough: 0.35, outline: 0 }),
      cream: M('p5', { color: '#efe4c8', rough: 0.4, outline: 0 }),
      black: M('p6', { color: '#17110e', rough: 0.45, outline: 0 }),
      ochre: M('p7', { color: '#9a4a22', rough: 0.4, outline: 0 }),
      sky: M('p8', { color: '#4f78b0', rough: 0.35, outline: 0 })
    };
    var PN = ['vermilion', 'turmeric', 'indigo', 'green', 'cream', 'black', 'ochre', 'sky'];

    // ---------- canvas painting kit (metre space, ink contours) ----------
    function K(ctx) {
      var k = {
        inkOnly: false,
        poly: function (pts, fill, lw) {
          ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
          for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.closePath(); if (fill && !k.inkOnly) { ctx.fillStyle = fill; ctx.fill(); }
          if (lw !== 0) { ctx.strokeStyle = INK; ctx.lineWidth = k.inkOnly ? 0.0018 : (lw || 0.003); ctx.lineJoin = 'round'; ctx.stroke(); }
        },
        ell: function (x, y, rx, ry, fill, rot, lw) {
          ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, 2 * PI);
          if (fill && !k.inkOnly) { ctx.fillStyle = fill; ctx.fill(); }
          if (lw !== 0 || k.inkOnly) { ctx.strokeStyle = INK; ctx.lineWidth = k.inkOnly ? 0.0016 : (lw || 0.0026); ctx.stroke(); }
        },
        line: function (pts, w, col, cap) {
          if (k.inkOnly && col && col !== INK) { w = min(w * 0.25, 0.0014); col = INK; }
          ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
          if (pts.length === 3) ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
          else for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.strokeStyle = col || INK; ctx.lineWidth = w; ctx.lineCap = cap || 'round'; ctx.lineJoin = 'round'; ctx.stroke();
        },
        limb: function (pts, w, col) {
          var io = k.inkOnly; k.inkOnly = false;
          k.line(pts, w * (io ? 1.35 : 1.58), INK); k.line(pts, w, io ? PRIMED : col);
          k.inkOnly = io;
        }
      };
      return k;
    }
    var SKIN = ['#e9b77a', '#3f5fa8', '#f0d9a8', '#d98b4a', '#4f8a4a'];
    var GARM = ['#e2b23a', '#2f7d3b', '#efe2c2', '#233670', '#d8742a', '#8a1f16'];
    function figure(k, x, base, s, skin, garm, dir, crown, raise) {
      var top = base - s, hy = top + 0.1 * s, sh = top + 0.21 * s, wa = base - 0.5 * s, hem = base - 0.1 * s;
      k.limb([[x - 0.045 * s, hem], [x - 0.05 * s, base - 0.015 * s]], 0.035 * s, skin);
      k.limb([[x + 0.045 * s, hem], [x + 0.05 * s, base - 0.015 * s]], 0.035 * s, skin);
      k.ell(x - 0.05 * s + dir * 0.02 * s, base - 0.012 * s, 0.035 * s, 0.014 * s, skin, 0, 0.0018);
      k.ell(x + 0.05 * s + dir * 0.02 * s, base - 0.012 * s, 0.035 * s, 0.014 * s, skin, 0, 0.0018);
      k.poly([[x - 0.1 * s, wa], [x + 0.1 * s, wa], [x + 0.17 * s, hem], [x - 0.17 * s, hem]], garm);
      k.line([[x - 0.16 * s, hem - 0.02 * s], [x + 0.16 * s, hem - 0.02 * s]], 0.012 * s, RED, 'butt');
      k.line([[x, wa + 0.02 * s], [x + dir * 0.03 * s, hem - 0.03 * s]], 0.006 * s, INK);
      k.poly([[x - 0.14 * s, sh], [x + 0.14 * s, sh], [x + 0.095 * s, wa], [x - 0.095 * s, wa]], skin);
      k.line([[x - 0.1 * s, wa - 0.01 * s], [x + 0.1 * s, wa - 0.01 * s]], 0.018 * s, garm, 'butt');
      k.line([[x - 0.07 * s, sh + 0.02 * s], [x, sh + 0.08 * s], [x + 0.07 * s, sh + 0.02 * s]], 0.008 * s, GOLD);
      if (raise) k.limb([[x + dir * 0.13 * s, sh + 0.02 * s], [x + dir * 0.2 * s, sh + 0.12 * s], [x + dir * 0.24 * s, top + 0.02 * s]], 0.03 * s, skin);
      else k.limb([[x + dir * 0.13 * s, sh + 0.02 * s], [x + dir * 0.2 * s, sh + 0.17 * s], [x + dir * 0.26 * s, sh + 0.12 * s]], 0.03 * s, skin);
      k.limb([[x - dir * 0.13 * s, sh + 0.02 * s], [x - dir * 0.18 * s, sh + 0.16 * s], [x - dir * 0.1 * s, wa]], 0.03 * s, skin);
      k.ell(x + dir * 0.01 * s, hy, 0.072 * s, 0.088 * s, skin);
      k.line([[x + dir * 0.075 * s, hy - 0.01 * s], [x + dir * 0.095 * s, hy + 0.02 * s], [x + dir * 0.07 * s, hy + 0.03 * s]], 0.006 * s, INK);
      k.ell(x + dir * 0.035 * s, hy - 0.012 * s, 0.03 * s, 0.013 * s, '#f7f1df', 0, 0.002);
      k.ell(x + dir * 0.04 * s, hy - 0.012 * s, 0.009 * s, 0.011 * s, INK, 0, 0);
      k.line([[x + dir * 0.005 * s, hy - 0.035 * s], [x + dir * 0.04 * s, hy - 0.045 * s], [x + dir * 0.07 * s, hy - 0.033 * s]], 0.006 * s, INK);
      k.line([[x + dir * 0.03 * s, hy + 0.05 * s], [x + dir * 0.06 * s, hy + 0.048 * s]], 0.007 * s, '#8a1f16');
      if (crown) k.poly([[x - 0.07 * s, hy - 0.06 * s], [x - 0.06 * s, top - 0.06 * s], [x - 0.025 * s, top - 0.02 * s], [x, top - 0.1 * s], [x + 0.025 * s, top - 0.02 * s], [x + 0.06 * s, top - 0.06 * s], [x + 0.07 * s, hy - 0.06 * s]], GOLD);
      else k.ell(x - dir * 0.05 * s, hy - 0.05 * s, 0.045 * s, 0.035 * s, INK, 0, 0);
    }
    function tree(k, x, base, s, seed) {
      k.poly([[x - 0.025 * s, base], [x + 0.025 * s, base], [x + 0.012 * s, base - 0.55 * s], [x - 0.012 * s, base - 0.55 * s]], '#6b3a1f');
      for (var i = 0; i < 7; i++) {
        var a = -PI / 2 + (i - 3) * 0.42, r = 0.2 * s, lx = x + cos(a) * r, ly = base - 0.62 * s + sin(a) * r * 0.9;
        k.ell(lx, ly, 0.1 * s, 0.05 * s, i % 2 ? '#2f7d3b' : '#4f9a3a', a, 0.002);
        k.line([[lx - cos(a) * 0.08 * s, ly - sin(a) * 0.04 * s], [lx + cos(a) * 0.08 * s, ly + sin(a) * 0.04 * s]], 0.004 * s, INK);
      }
      for (var j = 0; j < 3; j++) k.ell(x + (j - 1) * 0.12 * s, base - (0.62 + 0.12 * hash(seed + j)) * s, 0.03 * s, 0.03 * s, '#e2b23a', 0, 0.0015);
    }
    function horse(k, x, base, s, dir, col) {
      var by = base - 0.45 * s;
      [-0.14, -0.08, 0.1, 0.16].forEach(function (o) { k.limb([[x + o * s, by + 0.05 * s], [x + (o + dir * 0.02) * s, base - 0.01 * s]], 0.03 * s, col); });
      k.line([[x - dir * 0.2 * s, by - 0.02 * s], [x - dir * 0.3 * s, by + 0.08 * s], [x - dir * 0.27 * s, by + 0.2 * s]], 0.03 * s, INK);
      k.ell(x, by, 0.23 * s, 0.12 * s, col);
      k.poly([[x + dir * 0.13 * s, by - 0.08 * s], [x + dir * 0.24 * s, by - 0.3 * s], [x + dir * 0.3 * s, by - 0.24 * s], [x + dir * 0.2 * s, by + 0.02 * s]], col);
      k.ell(x + dir * 0.31 * s, by - 0.28 * s, 0.08 * s, 0.045 * s, col, dir * 0.5);
      k.ell(x + dir * 0.32 * s, by - 0.29 * s, 0.012 * s, 0.01 * s, INK, 0, 0);
      k.poly([[x - 0.1 * s, by - 0.12 * s], [x + 0.08 * s, by - 0.12 * s], [x + 0.1 * s, by + 0.04 * s], [x - 0.12 * s, by + 0.04 * s]], RED);
      k.line([[x - 0.1 * s, by - 0.04 * s], [x + 0.09 * s, by - 0.04 * s]], 0.012 * s, GOLD, 'butt');
    }
    function divider(k, W, y, h) {
      k.poly([[0, y], [W, y], [W, y + h], [0, y + h]], GOLD, 0.002);
      var n = Math.round(W / (h * 1.2));
      for (var i = 0; i < n; i++) { var x0 = i * W / n; k.poly([[x0, y + h * 0.82], [x0 + W / n / 2, y + h * 0.18], [x0 + W / n, y + h * 0.82]], i % 2 ? '#2f7d3b' : CREAM, 0.0015); }
    }
    function creeper(k, x, y0, y1, w) {
      k.poly([[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], [x - w / 2, y1]], '#2f7d3b', 0.002);
      var pts = [], n = max(6, Math.round((y1 - y0) / 0.012));
      for (var i = 0; i <= n; i++) pts.push([x + sin(i * 1.3) * w * 0.25, y0 + (y1 - y0) * i / n]);
      k.line(pts, w * 0.12, GOLD);
      for (var j = 0; j < n; j += 2) k.ell(pts[j][0] + (j % 4 ? 1 : -1) * w * 0.2, pts[j][1], w * 0.16, w * 0.08, CREAM, j % 4 ? 0.5 : -0.5, 0.0012);
    }
    // Cheriyal-style painted panel: red ground, register bands, ink-outlined figures.
    // o.half (0..1): rows after that fraction are primed cloth with ink underdrawing only.
    function panel(o) {
      return function (ctx, w, h, P) {
        P.wash(RED, 0.05);
        ctx.save();
        if (FLIPV) ctx.setTransform(w / o.W, 0, 0, -h / o.H, 0, h); else ctx.setTransform(w / o.W, 0, 0, h / o.H, 0, 0);
        var k = K(ctx), W = o.W, H = o.H, b = min(0.035, W * 0.05), seed = o.seed || 1;
        var x0 = b * 1.3, x1 = W - b * 1.3, top = b, bot = H - b;
        if (o.mode === 'tree') {
          creeper(k, b / 2, 0, H, b); creeper(k, W - b / 2, 0, H, b); divider(k, W, 0, b * 0.8); divider(k, W, H - b * 0.8, b * 0.8);
          var r0 = top + min(0.42, H * 0.22);
          k.line([[W * 0.3, r0 - 0.01], [W * 0.5, top - 0.03], [W * 0.7, r0 - 0.01]], 0.012, GOLD);
          figure(k, W / 2, r0 - 0.02, (r0 - top) * 0.78, SKIN[1], GARM[0], 1, true, true);
          figure(k, W * 0.22, r0 - 0.02, (r0 - top) * 0.5, SKIN[0], GARM[1], 1, false, true);
          figure(k, W * 0.78, r0 - 0.02, (r0 - top) * 0.5, SKIN[3], GARM[3], -1, false, true);
          divider(k, W, r0, 0.03);
          var rows = [1, 2, 3, 4], rh = (bot - r0 - 0.03) / rows.length, prev = [W / 2];
          rows.forEach(function (n, ri) {
            var yT = r0 + 0.03 + ri * rh, yB = yT + rh - 0.02, s = min(rh * 0.72, (x1 - x0) / n * 0.62), xs = [];
            for (var i = 0; i < n; i++) xs.push(x0 + (x1 - x0) * (i + 0.5) / n);
            var bar = yT + rh * 0.12;
            k.line([[xs[0], bar], [xs[n - 1], bar]], 0.004, GOLD); k.line([[xs[0], bar], [xs[n - 1], bar]], 0.0015, INK);
            prev.forEach(function (px) { k.line([[px, yT - 0.035], [px, bar]], 0.003, INK); });
            xs.forEach(function (cx, i) {
              k.line([[cx, bar], [cx, yB - s - 0.01]], 0.003, INK);
              figure(k, cx - s * 0.2, yB, s, SKIN[(i + ri) % 5 === 1 ? 0 : (i + ri) % 5], GARM[(i * 2 + ri) % 6], 1, ri === 0, false);
              figure(k, cx + s * 0.2, yB, s * 0.94, SKIN[(i + ri + 2) % 5 === 1 ? 2 : (i + ri + 2) % 5], GARM[(i * 2 + ri + 3) % 6], -1, false, false);
            });
            if (ri < rows.length - 1) divider(k, W, yT + rh - 0.012, 0.012);
            prev = xs;
          });
          ctx.restore(); return;
        }
        var nr = o.rows || max(2, Math.round((bot - top) / 0.34)), rH = (bot - top) / nr;
        var pr = o.half == null ? nr + 1 : Math.floor(nr * o.half), xCut = x0 + (x1 - x0) * 0.55;
        if (o.half != null) {
          // unpainted primed cloth below the working row, a ragged brushed edge where the red stops
          ctx.fillStyle = PRIMED; ctx.fillRect(0, top + (pr + 1) * rH, W, H);
          var yA = top + pr * rH, yB2 = top + (pr + 1) * rH;
          ctx.beginPath(); ctx.moveTo(xCut, yA);
          for (var e = 0; e <= 10; e++) ctx.lineTo(xCut + 0.02 * sin(e * 2.1 + seed) + 0.01 * sin(e * 5.3), yA + (yB2 - yA) * e / 10);
          ctx.lineTo(W, yB2); ctx.lineTo(W, yA); ctx.closePath(); ctx.fill();
          for (e = 0; e < 4; e++) k.line([[xCut - 0.01, yA + (e + 0.6) * rH / 4.5], [xCut + 0.035 + 0.02 * hash(seed + e), yA + (e + 0.8) * rH / 4.5]], 0.012, RED);
        }
        if (o.border !== false) {
          creeper(k, b / 2, 0, o.half != null ? top + (pr + 1) * rH : H, b); creeper(k, W - b / 2, 0, o.half != null ? top + pr * rH : H, b);
          divider(k, W, 0, b * 0.8); if (o.half == null) divider(k, W, H - b * 0.8, b * 0.8);
        }
        for (var r = 0; r < nr; r++) {
          var yb = top + (r + 1) * rH - 0.03, sc = rH * 0.78, seq = [], q = seed * 7 + r * 3;
          var count = max(2, Math.round((x1 - x0) / (sc * 0.42)));
          for (var i = 0; i < count; i++) seq.push(hash(q + i) < 0.18 ? 't' : hash(q + i + 50) < 0.2 ? 'h' : 'f');
          if (seq.indexOf('f') < 0) seq[0] = 'f';
          var dir = hash(q) < 0.5 ? 1 : -1;
          seq.forEach(function (t, i) {
            var cx = x0 + (x1 - x0) * (i + 0.5) / seq.length;
            k.inkOnly = r > pr || (r === pr && cx > xCut);
            if (t === 't') tree(k, cx, yb, sc, q + i);
            else if (t === 'h') horse(k, cx, yb, sc * 0.8, dir, hash(q + i + 9) < 0.5 ? CREAM : '#e9c46a');
            else figure(k, cx, yb, sc, SKIN[Math.floor(hash(q + i + 3) * 5)], GARM[Math.floor(hash(q + i + 4) * 6)], dir, hash(q + i + 5) < 0.3, hash(q + i + 6) < 0.5);
          });
          k.inkOnly = r >= pr;
          if (r < nr - 1) divider(k, W, top + (r + 1) * rH - 0.015, 0.024);
        }
        ctx.restore();
      };
    }

    // ---------- geometry builders ----------
    function lathe(profile, seg) { return A.lathe(profile, seg || 24); }
    // Hollow vessel: outer radius R(y) up to a rolled lip, inner wall back down to a floor.
    function vessel(H, Rf, wall, n) {
      n = n || 10; var p = [[0, 0], [Rf(0) * 0.92, 0]], i, y;
      for (i = 0; i <= n; i++) { y = H * i / n; p.push([Rf(y), y]); }
      p.push([Rf(H) - wall * 0.5, H + wall * 0.45]);
      for (i = n; i >= 1; i--) { y = max(H * i / n, wall * 1.6); p.push([Rf(y) - wall, y]); }
      p.push([0, wall * 1.6]);
      return A.lathe(p, 32);
    }
    function fillDisc(H, Rf, wall, frac, men) {
      var y = H * frac, r = Rf(y) - wall - 0.0004;
      return A.lathe([[r, y + (men || 0.002)], [r * 0.6, y + 0.0006], [0, y]], 32);
    }
    function rolledScroll(len, r0, Rr, turns) {
      var N = Math.round(turns * 28), pos = [], uv = [], idx = [], tmax = turns * 2 * PI;
      for (var i = 0; i <= N; i++) {
        var t = tmax * i / N, r = r0 + (Rr - r0) * t / tmax;
        for (var j = 0; j < 2; j++) { pos.push((j - 0.5) * len, Rr + r * sin(t), r * cos(t)); uv.push(i / N, j); }
      }
      for (i = 0; i < N; i++) { var a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      return A.mesh({ positions: pos, indices: idx, uvs: uv });
    }
    function loopX(r, cy, n, rad) { // a tied cord ring around an x-axis roll
      var a = []; for (var k = 0; k <= n; k++) { var t = k / n * 2 * PI; a.push([0, cy + r * sin(t), r * cos(t)]); }
      return A.tube(a, rad, 5, { closed: true });
    }
    // Cloth lying on a surface then falling over its edge with real folds.
    // Local: edge at x=0 (surface top y=0), flat part along +X, falls toward -X.
    function drape(o) {
      var W = o.width, L = o.flat + PI * o.r / 2 + o.drop, sd = o.seed || 0;
      return A.sheet(W, L, 22, 40).deform(function (p, uv) {
        var u = p[0] / W + 0.5, v = -p[1] / L;
        var s = v * L, z = (u - 0.5) * W, X, Y;
        var f = 0.5 + 0.35 * sin(z * 2 * PI / 0.12 + sd) + 0.15 * sin(z * 2 * PI / 0.05 + sd * 2.3);
        if (s < o.flat) { X = o.flat - s; Y = 0.0015 + 0.005 * Math.pow(max(0, sin(z * 2 * PI / 0.14 + sd + s * 9)), 2) * (X / o.flat); }
        else if (s < o.flat + PI * o.r / 2) { var a = (s - o.flat) / o.r; X = -o.r * sin(a); Y = -o.r + o.r * cos(a) + 0.0015; }
        else {
          var d = s - o.flat - PI * o.r / 2, q = d / o.drop;
          X = -o.r - 0.0015 - o.amp * Math.pow(q, 0.8) * f; Y = -o.r - d + o.amp * 0.35 * q * q * f; z *= 1 - 0.06 * q;
        }
        p[0] = X; p[1] = Y; p[2] = z;
      }).normals(true);
    }
    // A loose offcut lying crumpled on a surface: soft ridges and one corner turned over.
    function offcut(w, d, sd) {
      return A.sheet(w, d, 14, 14).deform(function (p, uv) {
        var u = p[0] / w + 0.5, v = -p[1] / d;
        var X = (u - 0.5) * w, Z = (v - 0.5) * d;
        var Y = 0.0012 + 0.007 * Math.pow(max(0, sin(u * 6.5 + v * 2 + sd)), 3) + 0.004 * Math.pow(max(0, sin(v * 9 - u * 3 + sd * 2)), 2);
        var c = u + v - 1.45;
        if (c > 0) { var a = min(PI * 0.85, c * 6); var rr = c * w * 0.5; X -= rr * (1 - cos(a)) * 0.7; Z -= rr * (1 - cos(a)) * 0.7; Y += rr * sin(a) * 0.9; }
        p[0] = X; p[1] = Y; p[2] = Z;
      }).normals(true);
    }
    function stripeCloth(ground, a, b, key) {
      return M(key, {
        color: ground, rough: 0.85, side: 'double', outline: 0, texSize: 512,
        paint: function (ctx, w, h, P) {
          P.wash(ground, 0.05);
          [0.04, 0.09, 0.91, 0.96].forEach(function (v, i) { P.stroke([[0, v], [1, v]], i % 3 ? 0.012 : 0.03, i % 3 ? b : a); });
          [0.02, 0.98].forEach(function (u) { P.stroke([[u, 0], [u, 1]], 0.012, a); });
          for (var i = 1; i < 6; i++) P.stroke([[i / 6, 0.15], [i / 6, 0.85]], 0.004, b);
        }
      });
    }
    var CL = {
      indigo: stripeCloth('#2b3f78', '#b8321e', '#e9d9b0', 'clA'), madder: stripeCloth('#9b2317', '#e2b23a', '#233670', 'clB'),
      turmeric: stripeCloth('#d9a52b', '#8a1f16', '#2f7d3b', 'clC'), leaf: stripeCloth('#2f6b3a', '#d9a52b', '#efe2c2', 'clD'),
      unbleached: stripeCloth('#e6d6b2', '#b3291b', '#233670', 'clE'), maroon: stripeCloth('#8a1f16', '#d9a52b', '#2b3f78', 'clF')
    };

    // ---------- jars: 7 shapes, geometry cached, transforms and materials varied ----------
    var SH = [
      { H: 0.062, R: function (y) { return 0.034 + 0.011 * sin(PI * y / 0.062 * 0.85); }, wall: 0.004, f: 0.72 },
      { H: 0.072, R: function (y) { return 0.03 + 0.002 * y / 0.072; }, wall: 0.0035, f: 0.66, lid: true },
      { H: 0.042, R: function (y) { return 0.022 + 0.026 * sin(PI / 2 * y / 0.042); }, wall: 0.004, f: 0.55 },
      { H: 0.07, R: function (y) { return y < 0.056 ? 0.026 + 0.012 * sin(PI * y / 0.056) : 0.024 + 0.006 * (y - 0.056) / 0.014; }, wall: 0.0035, f: 0.6, lid: true },
      { H: 0.03, R: function (y) { return 0.03 + 0.014 * y / 0.03; }, wall: 0.0025, f: 0.55 },
      { H: 0.058, R: function (y) { return 0.031 + 0.007 * sin(PI * y / 0.058); }, wall: 0.004, f: 0.7, lid: true },
      { H: 0.034, R: function (y) { return 0.019 + 0.005 * y / 0.034; }, wall: 0.0025, f: 0.62 }
    ];
    SH.forEach(function (s) {
      var Rf = s.R, yf = s.H * s.f;
      s.body = vessel(s.H, Rf, s.wall);
      s.fill = fillDisc(s.H, Rf, s.wall, s.f);
      // pigment ring left on the inner wall above the current level
      s.ring = A.lathe([[Rf(yf + 0.004) - s.wall - 0.0003, yf + 0.004], [Rf(yf + 0.009) - s.wall - 0.0003, yf + 0.009]], 32, { caps: false });
      // a drip running from the lip down the outer wall, swelling toward its end
      var dp = []; for (var i = 0; i <= 8; i++) { var y = s.H - s.H * 0.5 * i / 8; dp.push([Rf(y) + 0.0011, y, 0]); }
      s.drip = A.tube(dp, function (t) { return 0.0009 + 0.0011 * t * t; }, 6);
      // flat stain ring on the surface where the jar was set down wet
      var r0 = Rf(0) * 0.95; s.stain = A.lathe([[r0 + 0.005, 0.0006], [r0 + 0.002, 0.0007], [r0, 0.0006]], 32, { caps: false });
      if (s.lid) { var lr = Rf(s.H) + 0.003; s.lidG = lathe([[0, 0], [lr, 0], [lr, 0.008], [lr * 0.6, 0.014], [0.006, 0.016], [0.007, 0.024], [0, 0.026]], 24); }
    });
    var jarCount = 0;
    function jar(si, body, pig, pos, sc, yaw, o) {
      o = o || {}; var s = SH[si], t = T(pos, R(yaw), sc);
      put(s.body, body, true, t);
      put(s.fill, PIG[pig], false, t);
      if (o.ring !== false) put(s.ring, PIG[pig], false, t);
      if (o.drip) put(s.drip, PIG[pig], false, t);
      if (o.drip2) put(s.drip, PIG[pig], false, T([0, 0, 0], R(o.drip2)), t);
      if (o.stain) put(s.stain, PIG[pig], false, T(pos, R(yaw), [typeof sc === 'number' ? sc : sc[0], 1, typeof sc === 'number' ? sc : sc[2]]));
      if (o.lid && s.lidG) { // lid lies upturned beside the jar
        var lp = [pos[0] + o.lid[0], pos[1] + 0.026 * (typeof sc === 'number' ? sc : sc[1]), pos[2] + o.lid[1]];
        put(s.lidG, body, true, T(lp, R(yaw * 2, 180 + (o.lid[2] || 0), 0), sc));
      }
      jarCount++;
    }

    // ---------- brushes: 8 kinds, geometry cached, scale and pose varied ----------
    var BR = [
      { len: 0.17, r: 0.0042, handle: 'taper', hm: m.lacBlack, ferrule: 'metal', fm: m.brass, fLen: 0.022, fR: 0.0035, hairLen: 0.022, tip: 'round', hair: m.hairDark, pig: 'vermilion' },
      { len: 0.19, r: 0.0045, handle: 'bamboo', hm: m.bamboo, ferrule: 'thread', fm: m.threadWrap, fLen: 0.016, fR: 0.0042, hairLen: 0.026, tip: 'round', hair: m.hairPale, pig: 'indigo' },
      { len: 0.16, r: 0.005, handle: 'taper', hm: m.lacRed, ferrule: 'metal', fm: m.steel, fLen: 0.02, fR: 0.0045, hairLen: 0.018, tip: 'flat', hair: m.hairPale, pig: 'turmeric' },
      { len: 0.12, r: 0.007, handle: 'turned', hm: m.woodL, ferrule: 'metal', fm: m.copper, fLen: 0.016, fR: 0.0065, hairLen: 0.02, tip: 'blunt', hair: m.hairDark, pig: 'green' },
      { len: 0.16, r: 0.0028, handle: 'taper', hm: m.woodD, ferrule: 'quill', fm: m.quill, fLen: 0.018, fR: 0.0022, hairLen: 0.03, tip: 'round', hair: m.hairDark, pig: 'black' },
      { len: 0.15, r: 0.0035, handle: 'bamboo', hm: m.bamboo, ferrule: 'metal', fm: m.brassOld, fLen: 0.014, fR: 0.003, hairLen: 0.016, tip: 'round', hair: m.hairPale, pig: 'cream' },
      { len: 0.21, r: 0.0032, handle: 'taper', hm: m.lacGreen, ferrule: 'thread', fm: m.threadWrap, fLen: 0.014, fR: 0.0026, hairLen: 0.034, tip: 'round', hair: m.hairDark, pig: 'ochre' },
      { len: 0.11, r: 0.0065, handle: 'turned', hm: m.woodM, ferrule: 'metal', fm: m.brass, fLen: 0.018, fR: 0.0075, hairLen: 0.016, tip: 'flat', hair: m.hairPale, pig: 'sky' }
    ];
    BR.forEach(function (sp) {
      var L = sp.len, r = sp.r, prof = [[0, 0]], i, y, rr;
      for (i = 0; i <= 14; i++) {
        y = L * i / 14;
        if (sp.handle === 'bamboo') rr = r * (0.88 + 0.14 * (Math.exp(-Math.pow((y - L * 0.3) / 0.003, 2)) + Math.exp(-Math.pow((y - L * 0.68) / 0.003, 2))));
        else if (sp.handle === 'turned') rr = r * (0.75 + 0.25 * y / L + 0.3 * Math.exp(-Math.pow((y - 0.018) / 0.006, 2)));
        else rr = r * (0.55 + 0.45 * min(1, y / (L * 0.6)));
        prof.push([i === 0 ? rr * 0.6 : rr, y]);
      }
      sp.g = [lathe(prof, 14)];
      var fl = sp.fLen, fr = sp.fR, fp = [];
      if (sp.ferrule === 'thread') { for (i = 0; i <= 12; i++) fp.push([fr * (1 + 0.05 * abs(sin(i * PI / 2))), L - 0.004 + fl * i / 12]); }
      else fp = [[fr * 0.95, L - 0.006], [fr, L - 0.004], [fr * (sp.ferrule === 'quill' ? 0.82 : 1), L + fl - 0.002], [fr * 0.8, L + fl]];
      var fg = lathe(fp, 14), hy = L + fl - 0.002, hl = sp.hairLen, hp = [], tp = [];
      for (i = 0; i <= 8; i++) {
        var t = i / 8, hr = fr * 0.85 * (sp.tip === 'blunt' ? (1 + 0.15 * sin(t * PI)) * (1 - Math.pow(t, 4) * 0.7) : (1 + 0.25 * sin(t * PI * 0.8)) * (1 - Math.pow(t, 1.4)));
        var pt = [max(hr, 0.0002), hy + hl * t];
        if (t <= 0.6) hp.push(pt); if (t >= 0.5) tp.push([pt[0] + 0.0003, pt[1]]);
      }
      tp.push([0, hy + hl]);
      var hg = lathe(hp, 14), tg = lathe(tp, 14);
      if (sp.tip === 'flat') [fg, hg, tg].forEach(function (q) { q.scale(1.7, 1, 0.45).normals(true); });
      sp.g.push(fg, hg, tg); sp.m = [sp.hm, sp.fm, sp.hair, PIG[sp.pig]];
      sp.lift = max(r * (sp.handle === 'turned' ? 1.3 : 1), sp.tip === 'flat' ? fr * 0.45 : fr);
    });
    var brushCount = 0;
    function brush(i, s /* T chain */) {
      var sp = BR[i % BR.length], chain = Array.prototype.slice.call(arguments, 1);
      sp.g.forEach(function (g, j) { put.apply(null, [g, sp.m[j], j < 2].concat(chain)); });
      brushCount++;
    }
    function brushLying(i, dx, dz, yaw, sc, surf) {
      var sp = BR[i % BR.length];
      brush(i, T([0, 0, 0], [0, 0, 0], sc), T(onW(surf || 'worktable', dx, dz, sp.lift * sc), R(yaw, 0, 90)));
    }

    // ---------- carving tools ----------
    var TOOL = {};
    TOOL.handle = lathe([[0, 0], [0.0075, 0.001], [0.0105, 0.02], [0.0115, 0.055], [0.0085, 0.088], [0.0075, 0.1]], 14);
    TOOL.collar = A.cyl(0.0078, 0.0078, 0.007, 14).translate(0, 0.097, 0);
    TOOL.shank = A.cyl(0.0028, 0.0032, 0.045, 10).translate(0, 0.104, 0);
    TOOL.chisel = A.box(0.009, 0.038, 0.0028).deform(function (p) { p[2] *= 1 - 0.75 * max(0, p[1]) / 0.038; }).normals(true).translate(0, 0.147, 0);
    TOOL.gouge = A.lathe([[0.0048, 0], [0.0052, 0.034]], 12, { phi0: 0, phi: 180, caps: false }).translate(0, 0.147, 0);
    TOOL.knife = A.extrude([[-0.0035, 0], [0.0035, 0], [0.0045, 0.028], [-0.005, 0.042], [-0.004, 0.018]], 0.0016).translate(0, 0.147, -0.0008);
    function tool(kind, hm, chain) {
      var c = Array.prototype.slice.call(arguments, 2);
      put.apply(null, [TOOL.handle, hm, true].concat(c));
      put.apply(null, [TOOL.collar, m.brass, true].concat(c));
      put.apply(null, [TOOL.shank, m.steel, true].concat(c));
      var blade = kind === 'wide' ? TOOL.chisel.clone().scale(1.9, 1, 1) : kind === 'narrow' ? TOOL.chisel.clone().scale(0.5, 1.1, 1) : TOOL[kind];
      put.apply(null, [blade, kind === 'gouge' ? m.steelD : m.steel, true].concat(c));
    }

    // =====================================================================
    // WORKTABLE (top y .78, centre (-0.9, 2.6)); keep dx -0.6..0.05, dz -0.25..0.45 clear (s04)
    // =====================================================================
    var W = 'worktable';
    // back row: seven jars of different makes, lids off, drips and set-down rings
    var jp0 = onW(W, -0.565, -0.275);
    jar(0, m.terracotta, 'vermilion', jp0, 1.0, 10, { drip: true, drip2: 140, stain: true });
    jar(1, m.glazeCream, 'turmeric', onW(W, -0.475, -0.255), 0.95, 70, { drip: true, lid: [0.02, 0.08, 0] });
    jar(2, m.shell, 'indigo', onW(W, -0.39, -0.28), [1.05, 0.95, 0.98], 200, { stain: true });
    jar(3, m.glazeBlack, 'green', onW(W, -0.305, -0.25), 1.0, 300, { drip: true });
    jar(4, m.brass, 'cream', onW(W, -0.215, -0.285), 0.88, 20, { ring: false });
    var jp5 = onW(W, -0.125, -0.26);
    jar(5, m.tcDark, 'black', jp5, 1.0, 160, { drip: true, stain: true, lid: [0.035, 0.05, 15] });
    jar(1, m.glazeBlue, 'ochre', onW(W, -0.03, -0.29), 0.78, 240, { drip2: 60 });
    // small chips in the glaze at the rim, exposing the raw clay underneath
    var chipMat = M('rimChip', { color: '#8a5c3c', rough: 0.9, outline: 0 });
    function chip(pos, r, yaw) { put(A.box(r, r * 0.4, r * 0.7).deform(function (p) { p[1] -= r * 0.2 * max(0, 1 - abs(p[0]) / (r * 0.5)); }).normals(true), chipMat, false, T(pos, R(yaw))); }
    chip([jp0[0] + 0.031 * cos(0.3), jp0[1] + 0.059, jp0[2] + 0.031 * sin(0.3)], 0.005, 20);
    chip([jp5[0] + 0.026 * cos(2.1), jp5[1] + 0.055, jp5[2] + 0.026 * sin(2.1)], 0.004, 160);
    // brush resting in the turmeric jar and one across the vermilion jar's rim
    brush(2, T([0, 0, 0], R(30, 0, -24), 1), T(onW(W, -0.475, -0.255, 0.012)));
    brush(0, T([0, 0, 0], R(-70, 0, 84), 0.95), T(onW(W, -0.565, -0.275, 0.064)));
    // a tray of six small cups, a pigment for each
    var tray = onW(W, 0.33, -0.1);
    put(A.box(0.22, 0.008, 0.145), m.woodM, true, T(tray));
    [[0, -0.0685, 0.22, 0.008], [0, 0.0685, 0.22, 0.008], [-0.106, 0, 0.008, 0.129], [0.106, 0, 0.008, 0.129]].forEach(function (b) {
      put(A.box(b[2], 0.014, b[3]), m.woodD, true, T([tray[0] + b[0], tray[1] + 0.008, tray[2] + b[1]]));
    });
    ['vermilion', 'indigo', 'turmeric', 'green', 'black', 'sky'].forEach(function (p, i) {
      var cx = (i % 3 - 1) * 0.066 + (hash(i) - 0.5) * 0.008, cz = (Math.floor(i / 3) - 0.5) * 0.062;
      jar(6, [m.glazeCream, m.terracotta, m.tcPale, m.glazeGreen, m.glazeCream, m.shell][i], p, [tray[0] + cx, tray[1] + 0.008, tray[2] + cz], 0.9 + 0.2 * hash(i + 4), i * 47, { drip: i % 2 === 0 });
    });
    // mixing palette with three pigment pools and a liner resting across it
    var pal = onW(W, 0.13, -0.15);
    put(lathe([[0, 0], [0.06, 0], [0.078, 0.012], [0.082, 0.016], [0.076, 0.015], [0.06, 0.006], [0, 0.005]], 32), m.glazeCream, true, T(pal, R(15)));
    [['vermilion', 0.03, 0.01], ['turmeric', -0.02, 0.027], ['indigo', -0.025, -0.025], ['green', 0.012, -0.035]].forEach(function (d, i) {
      put(A.lathe([[0.016 + i * 0.002, 0.0055], [0.011, 0.0075], [0, 0.0082]], 20), PIG[d[0]], false, T([pal[0] + d[1], pal[1], pal[2] + d[2]], R(i * 50), [1, 1, 0.7 + 0.1 * i]));
    });
    brush(4, T([0, 0, 0], R(0, 0, 90), 1), T([pal[0] - 0.08, pal[1] + 0.016, pal[2] + 0.01], R(-12, 0, -4)));
    // brass water pot and two brush pots, eight standing brushes
    var lotaR = function (y) { return y < 0.07 ? 0.03 + 0.024 * sin(PI * min(1, y / 0.07)) : 0.026 + 0.012 * Math.pow((y - 0.07) / 0.03, 1.5); };
    var lp = onW(W, 0.27, -0.27);
    put(vessel(0.1, lotaR, 0.0025, 16), m.brass, true, T(lp));
    put(fillDisc(0.1, lotaR, 0.0025, 0.82), m.water, false, T(lp));
    var potR = function (y) { return 0.031 + 0.004 * y / 0.11; }, potG = vessel(0.11, potR, 0.004);
    [[0.53, -0.37, m.glazeBlue, 1, 0], [0.465, -0.265, m.tcPale, 0.82, 3]].forEach(function (pp, pi) {
      var pc = onW(W, pp[0], pp[1]);
      put(potG, pp[2], true, T(pc, R(pi * 90), [1, pp[3], 1]));
      [[0.012, 0.006, -9, 20], [-0.011, 0.009, 7, 140], [0.002, -0.013, 10, 260], [-0.006, -0.004, -4, 320]].forEach(function (b, j) {
        brush(pp[4] + j + pi, T([0, 0, 0], R(b[3], 0, b[2]), 0.9 + 0.15 * hash(j + pi * 7)), T([pc[0] + b[0], pc[1] + 0.007, pc[2] + b[1]]));
      });
    });
    // brushes standing in the engine's slotted rack (slots between dividers, holder top y .83)
    [[1, 6, -3], [3, 1, 4], [4, 7, -6], [6, 2, 2], [8, 5, 5], [10, 0, -2]].forEach(function (b, j) {
      var x = -0.9 - 0.15 - 0.54 + b[0] * 0.09 + 0.045;
      brush(b[1], T([0, 0, 0], R(j * 61, -6 + (j % 3) * 4, b[2]), 0.95 + 0.12 * hash(j + 40)), T([x, 0.80, 2.6 - 0.37]));
    });
    // brushes laid beside the work
    [[0.09, 0.08, 90, 1, 1], [0.14, 0.4, -84, 3, 1.05], [0.19, 0.1, 96, 5, 0.95], [0.245, 0.42, -96, 6, 1], [0.3, 0.12, 86, 7, 1.1]].forEach(function (b) { brushLying(b[3], b[0], b[1], b[2], b[4]); });
    // carving-tool roll: canvas spread flat, sleeves over the handles, the unrolled end coiled
    var tr = onW(W, 0.44, 0.04);
    put(A.box(0.21, 0.0018, 0.33), CL.unbleached, true, T([tr[0], tr[1], tr[2] + 0.165]));
    put(rolledScroll(0.21, 0.006, 0.016, 2.5), CL.unbleached, true, T([tr[0], tr[1], tr[2] - 0.012]));
    put(A.tube([[0.105, 0.012, -0.01], [0.13, 0.004, 0.02], [0.15, 0.0015, 0.08], [0.14, 0.0015, 0.16]], 0.0018, 5), m.cord, false, T(tr));
    var arch = [], aa = function (i) { return -0.9 + (PI + 1.8) * i / 10; };
    for (var ai = 0; ai <= 10; ai++) arch.push([0.0145 * cos(aa(ai)), 0.0145 * sin(aa(ai))]);
    for (ai = 10; ai >= 0; ai--) arch.push([0.0125 * cos(aa(ai)), 0.0125 * sin(aa(ai))]);
    var sleeve = A.extrude(arch, 0.07);
    ['wide', 'chisel', 'gouge', 'narrow', 'knife'].forEach(function (k, i) {
      var x = tr[0] - 0.08 + i * 0.04, y = tr[1] + 0.0018 + 0.0115, z = tr[2] + 0.03 + (i % 2) * 0.008;
      tool(k, i % 2 ? m.woodM : m.woodD, T([0, 0, 0], [0, 0, 0], 0.95 + 0.1 * hash(i + 20)), T([x, y, z], R(90 + (hash(i) - 0.5) * 3, 0, 90)));
      put(sleeve, CL.unbleached, true, T([x, y, z + 0.02]));
    });
    // mallet at the west end
    var mp = onW(W, -0.75, -0.15, 0.031);
    put(A.cyl(0.031, 0.029, 0.085, 20).translate(0, -0.0425, 0).rotate(90, 0, 0), m.woodL, true, T([0.08, 0, 0]), T(mp, R(8)));
    put(A.cyl(0.009, 0.011, 0.16, 12).rotate(0, 0, 90), m.woodD, true, T([0.06, -0.012, 0]), T(mp, R(8)));
    // a small worn stone block beside the mallet, a surface to beat seams and offcuts against
    var stoneMat = M('stone', { color: '#5e5852', rough: 0.92, outline: 0.0025 });
    put(A.box(0.085, 0.05, 0.07).deform(function (p) {
      var ex = max(0, abs(p[0]) / 0.0425 - 0.6), ez = max(0, abs(p[2]) / 0.035 - 0.6);
      p[1] -= 0.012 * (ex * ex + ez * ez) * (p[1] > 0 ? 1 : 0);
      p[1] += 0.004 * sin(p[0] * 70) * max(0, p[1]) / 0.025;
    }).normals(true), stoneMat, true, T(onW(W, -0.83, -0.08, 0.025), R(12)));
    // tamarind-seed paste bowl with a wooden spatula across its rim
    var tR = function (y) { return 0.03 + 0.028 * sqrt(y / 0.045); }, tb = onW(W, -0.77, -0.32);
    put(vessel(0.045, tR, 0.005, 12), m.woodL, true, T(tb));
    put(lathe([[tR(0.03) - 0.005, 0.03], [0.04, 0.034], [0.022, 0.04], [0, 0.043]], 28), m.tamarind, false, T(tb));
    put(A.extrude([[-0.012, 0], [0.012, 0], [0.01, 0.05], [0.004, 0.07], [0.004, 0.15], [-0.004, 0.15], [-0.004, 0.07], [-0.01, 0.05]], 0.003).rotate(90, 0, 0), m.woodL, true, T([-0.01, 0.049, -0.05], R(8, -30, 0)), T(tb));
    // draped cotton over the west end; thread reel standing on it; an offcut on the floor below
    live(drape({ flat: 0.28, drop: 0.42, width: 0.52, r: 0.018, amp: 0.035, seed: 1.3 }), CL.indigo, { pos: onW(W, -0.9, 0.15), name: 'dress-cloth-table' });
    var rp = onW(W, -0.74, 0.27, 0.0025);
    put(lathe([[0, 0], [0.034, 0], [0.036, 0.004], [0.034, 0.009], [0.02, 0.01], [0.02, 0.085], [0.034, 0.086], [0.036, 0.09], [0.034, 0.095], [0, 0.095]], 28), m.woodL, true, T(rp));
    put(lathe([[0.02, 0.011], [0.028, 0.013], [0.0305, 0.03], [0.031, 0.05], [0.0305, 0.07], [0.028, 0.083], [0.02, 0.084]], 32), m.thread, true, T(rp));
    put(A.tube([[0.0305, 0.055, 0], [0.045, 0.05, 0.01], [0.06, 0.02, 0.03], [0.07, 0.002, 0.06], [0.1, 0.0015, 0.08], [0.13, 0.0015, 0.07], [0.15, 0.0015, 0.1]], 0.0009, 6), m.threadFine, false, T(rp));
    put(lathe([[0, 0], [0.016, 0], [0.017, 0.004], [0.01, 0.005], [0.01, 0.04], [0.016, 0.041], [0.017, 0.045], [0, 0.045]], 20), m.woodM, true, T(onW(W, -0.66, 0.36, 0.0025), R(0, 0, 90)), T([0, 0.017, 0]));
    put(lathe([[0.01, 0.006], [0.0145, 0.009], [0.0145, 0.036], [0.01, 0.039]], 20), m.threadWrap, true, T(onW(W, -0.66, 0.36, 0.0025), R(0, 0, 90)), T([0, 0.017, 0]));
    live(offcut(0.26, 0.2, 0.7), CL.madder, { pos: [-1.35, 0.0, 2.35], rot: R(25), name: 'dress-offcut-floor' });
    // a dried pigment spill on the floorboards, splashed from a dropped jar
    function spill(r, sd) {
      return A.lathe([[0, 0.0003], [r * 0.55, 0.0007], [r * 0.9, 0.0008], [r, 0.0005], [r * 0.97, 0.0002], [0, 0]], 28).deform(function (p) {
        var a = Math.atan2(p[2], p[0]), k = 1 + 0.16 * sin(a * 5 + sd) + 0.07 * sin(a * 9 + sd * 2.3);
        p[0] *= k; p[2] *= k;
      }).normals(true);
    }
    put(spill(0.1, 3.4), M('spill', { color: '#8c2614', rough: 0.3, outline: 0 }), false, T([-1.55, 0.0008, 2.08], R(-15)));
    put(spill(0.028, 7.1), M('spill2', { color: '#7a8a34', rough: 0.3, outline: 0 }), false, T([-1.49, 0.0008, 2.2], R(60)));
    live(offcut(0.16, 0.12, 2.1), CL.turmeric, { pos: onW(W, -0.82, 0.02, 0.0005), rot: R(-15), name: 'dress-offcut-table' });

    // =====================================================================
    // DISPATCH COUNTER (top y .95, centre (2.0, 4.4)); viewer on -z; dx > -0.62 keeps the aisle clear
    // =====================================================================
    var C = 'counter';
    function tag(text, p, yaw) {
      var t = M('tag-' + text, { color: '#efe2c2', rough: 0.9, outline: 0.001, texSize: 128, paint: function (ctx, w, h, P) { P.wash('#efe2c2', 0.03); P.text(text, 0.5, 0.55, 0.3, '#1d120c'); } });
      put(A.box(0.045, 0.0015, 0.026, { uv: 'face' }), t, true, T([p[0], p[1] + 0.0008, p[2]], R(yaw)));
    }
    // masklets: small painted relief faces for keychains and coasters
    var mkGeo = A.relief(0.034, 0.044, 18, function (u, v) {
      var x = (u - 0.5) * 2, y = (v - 0.5) * 2, r = x * x + y * y;
      return 0.004 * max(0, 1 - r) + 0.002 * Math.exp(-(x * x * 30 + Math.pow(y + 0.05, 2) * 8));
    }, { thickness: 0.004 }).deform(function (p) {
      var x = p[0] / 0.017, y = (p[1] - 0.022) / 0.022, e = x * x + y * y;
      if (e > 1) { var s = 1 / sqrt(e); p[0] *= s; p[1] = 0.022 + (p[1] - 0.022) * s; }
    }).normals(true);
    var mkMats = [['#3f7d2c', '#e2a21b'], ['#d9a52b', '#9b2317'], ['#b3291b', '#e2a21b'], ['#efe2c2', '#3f7d2c'], ['#2b3f78', '#e2a21b']].map(function (c, i) {
      return M('mk' + i, {
        color: c[0], rough: 0.4, outline: 0.0012, texSize: 128, paint: function (ctx, w, h, P) {
          P.wash(c[0], 0.04);
          P.fill([[0.2, 0.75], [0.5, 0.95], [0.8, 0.75], [0.8, 0.68], [0.2, 0.68]], c[1]); P.ink([[0.2, 0.75], [0.5, 0.95], [0.8, 0.75]], 0.02);
          [[0.33, 0.52], [0.67, 0.52]].forEach(function (e) {
            var q = [[e[0] - 0.11, e[1]], [e[0], e[1] + 0.05], [e[0] + 0.11, e[1]], [e[0], e[1] - 0.05]];
            P.fill(q, '#f7f1df'); P.ink(q.concat([q[0]]), 0.015); P.stroke([[e[0] - 0.02, e[1]], [e[0] + 0.02, e[1]]], 0.04, INK);
          });
          P.stroke([[0.25, 0.62], [0.4, 0.65]], 0.025, INK); P.stroke([[0.6, 0.65], [0.75, 0.62]], 0.025, INK);
          P.stroke([[0.5, 0.5], [0.47, 0.36], [0.53, 0.34]], 0.02, INK);
          P.fill([[0.38, 0.24], [0.5, 0.2], [0.62, 0.24], [0.5, 0.28]], '#9b2317');
        }
      });
    });
    var ringG = A.tube(ring(0.0085, 0, 20).map(function (p) { return [p[0], p[2], 0]; }), 0.0011, 6, { closed: true });
    var linkG = A.tube(ring(1, 0, 14).map(function (p) { return [p[0] * 0.0028, p[2] * 0.0045, 0]; }), 0.0007, 5, { closed: true });
    // keychain stand (faces the room: yaw 180) with four hanging masklets
    var ks = onW(C, -0.46, 0.08), KS = T(ks, R(180));
    put(A.box(0.2, 0.014, 0.07), m.woodD, true, KS);
    put(A.cyl(0.006, 0.007, 0.2, 12), m.woodD, true, T([0, 0.014, 0]), KS);
    put(A.cyl(0.005, 0.005, 0.2, 12).translate(0, -0.1, 0).rotate(0, 0, 90), m.woodD, true, T([0, 0.205, 0]), KS);
    [-0.075, -0.025, 0.025, 0.075].forEach(function (x, i) {
      var H = T([x, 0.2, 0], R(0, 0, (hash(i) - 0.5) * 4));
      put(A.tube([[0, 0.005, 0], [0, -0.003, 0.004], [0, -0.008, 0]], 0.001, 6), m.brass, false, H, KS);
      put(ringG, m.steel, false, T([0, -0.016, 0], R(90 * (i % 2))), H, KS);
      for (var k = 0; k < 3; k++) put(linkG, m.steel, false, T([0, -0.028 - k * 0.0075, 0], R(k % 2 ? 90 : 0)), H, KS);
      put(mkGeo, mkMats[i], true, T([0, -0.094, 0.001]), H, KS);
    });
    // loose keychains lying face up
    [[-0.32, -0.2, 20, 4], [-0.25, -0.22, -35, 1], [-0.28, -0.12, 75, 3]].forEach(function (d) {
      var L = T(onW(C, d[0], d[1], 0.004), R(d[2], -90, 0));
      put(mkGeo, mkMats[d[3]], true, L);
      put(ringG, m.steel, false, T([0, 0.055, -0.003]), L);
    });
    tag('Rs 80', onW(C, -0.4, -0.24), 8);
    // diya on a brass plate
    var dy = onW(C, -0.14, -0.12), DY = T(dy, R(-60));
    put(lathe([[0, 0], [0.05, 0], [0.055, 0.004], [0.05, 0.006], [0, 0.0045]], 32), m.brass, true, DY);
    put(lathe([[0, 0], [0.018, 0], [0.03, 0.008], [0.037, 0.021], [0.034, 0.024], [0.028, 0.013], [0, 0.011]], 32).deform(function (p) {
      var a = Math.atan2(p[2], p[0]), k = Math.pow(max(0, cos(a)), 8), q = p[1] / 0.024;
      p[0] += k * 0.02 * q; p[1] += k * 0.004 * q; p[2] *= 1 - 0.5 * k * q;
    }).normals(true), m.terracotta, true, T([0, 0.006, 0]), DY);
    put(fillDisc(0.024, function (y) { return 0.028 + 0.009 * (y - 0.013) / 0.011; }, 0.0005, 0.72, 0.0008), m.oil, false, T([0, 0.006, 0]), DY);
    put(A.tube([[0.018, 0.024, 0], [0.034, 0.029, 0], [0.045, 0.036, 0]], 0.0016, 6), m.wick, false, DY);
    // a faint soot ring scorched into the plate beside the long-burning wick
    put(A.lathe([[0.03, 0.0004], [0.041, 0.0006], [0.05, 0.0003]], 24, { caps: false }), M('soot', { color: '#241e18', rough: 0.95, outline: 0 }), false, T([0.046 * cos(PI / 3), 0.0048, 0.046 * sin(PI / 3)]), DY);
    var flame = live(lathe([[0, 0], [0.004, 0.004], [0.0052, 0.009], [0.0035, 0.017], [0, 0.026]], 16), m.flame, {
      pos: [dy[0] + 0.046 * cos(PI / 3), dy[1] + 0.035, dy[2] + 0.046 * sin(PI / 3)], shadow: false, static: false, name: 'dress-diya-flame'
    });
    tag('Rs 60', onW(C, -0.05, -0.22), -12);
    // pen holder with pens and a brush
    var phMat = M('penHolder', {
      color: RED, rough: 0.45, outline: 0.003, texSize: 256, paint: function (ctx, w, h, P) {
        // lathe v runs along the profile: the outer wall is v 0.11..0.50
        P.wash(RED, 0.04);
        function V(v) { return 0.11 + v * 0.39; }
        [0.06, 0.94].forEach(function (v) { P.stroke([[0, V(v)], [1, V(v)]], 0.05, '#d9a52b'); P.stroke([[0, V(v)], [1, V(v)]], 0.008, INK); });
        for (var i = 0; i < 6; i++) {
          var u = (i + 0.5) / 6, a = [[u - 0.035, V(0.22)], [u + 0.035, V(0.22)], [u + 0.025, V(0.62)], [u - 0.025, V(0.62)]], b = [[u - 0.02, V(0.65)], [u + 0.02, V(0.65)], [u + 0.02, V(0.8)], [u - 0.02, V(0.8)]];
          P.fill(a, i % 2 ? '#3f7d2c' : '#e2a21b'); P.ink(a, 0.006); P.fill(b, '#e9b77a'); P.ink(b, 0.006);
          P.stroke([[u - 0.03, V(0.14)], [u, V(0.22)], [u + 0.03, V(0.14)]], 0.012, INK);
        }
      }
    });
    var phR = function () { return 0.034; }, phG = vessel(0.105, phR, 0.0035, 4);
    var ph = onW(C, 0.06, -0.06), PH = T(ph, R(15));
    put(phG, phMat, true, PH);
    [[0.01, 0.008, 8, 0, '#22356e', 0.15], [-0.012, 0.004, -6, 70, '#1e1814', 0.14], [0.002, -0.012, 5, 150, '#9b2317', 0.13]].forEach(function (p, i) {
      var pm = M('pen' + i, { color: p[4], rough: 0.3, outline: 0.0015 }), PG = T([p[0], 0.006, p[1]], R(p[3], 0, p[2]));
      put(A.cyl(0.0045, 0.004, p[5], 12), pm, true, PG, PH);
      put(A.cyl(0.0052, 0.0052, 0.05, 12), pm, true, T([0, p[5] - 0.035, 0]), PG, PH);
      put(A.cyl(0.0008, 0.0008, 0.035, 6), m.brass, true, T([0.005, p[5] - 0.03, 0]), PG, PH);
    });
    brush(1, T([0, 0, 0], R(200, 0, -8), 1), T([-0.004, 0.006, 0.014]), PH);
    tag('Rs 150', onW(C, 0.07, -0.16), 5);
    // painted plates: one leaning on a stand toward the room, a stack of four, coasters
    var plateMat = M('plate', {
      color: RED, rough: 0.4, outline: 0.002, texSize: 1024, paint: function (ctx, w, h, P) {
        P.wash('#d9a52b', 0.03);
        var k = K(ctx); ctx.save(); ctx.setTransform(w, 0, 0, h, 0, 0);
        k.ell(0.5, 0.5, 0.47, 0.47, '#2f7d3b', 0, 0.004); k.ell(0.5, 0.5, 0.42, 0.42, RED, 0, 0.004);
        for (var i = 0; i < 16; i++) { var a = i * PI / 8; k.ell(0.5 + 0.445 * cos(a), 0.5 + 0.445 * sin(a), 0.03, 0.014, CREAM, a + PI / 2, 0.002); }
        for (i = 0; i < 8; i++) { a = i * PI / 4 + PI / 8; k.ell(0.5 + 0.2 * cos(a), 0.5 + 0.2 * sin(a), 0.13, 0.05, i % 2 ? GOLD : '#efe2c2', a, 0.004); }
        k.ell(0.5, 0.5, 0.11, 0.11, '#233670', 0, 0.004); k.ell(0.5, 0.5, 0.06, 0.06, GOLD, 0, 0.003);
        for (i = 0; i < 8; i++) { a = i * PI / 4; k.line([[0.5 + 0.065 * cos(a), 0.5 + 0.065 * sin(a)], [0.5 + 0.1 * cos(a), 0.5 + 0.1 * sin(a)]], 0.008, CREAM); }
        ctx.restore();
      }
    });
    var plateG = A.relief(0.2, 0.2, 36, function (u, v) {
      var r = Math.hypot(u - 0.5, v - 0.5) * 2;
      return 0.003 + 0.009 * max(0, min(1, (r - 0.72) / 0.2)) - 0.006 * max(0, (r - 0.96) / 0.04);
    }, { thickness: 0.004 }).deform(function (p) {
      var x = p[0] / 0.1, y = (p[1] - 0.1) / 0.1, e = Math.hypot(x, y);
      if (e > 1) { p[0] /= e; p[1] = 0.1 + (p[1] - 0.1) / e; }
    }).normals(true);
    var PS = T(onW(C, 0.22, 0.16), R(180));
    put(plateG, plateMat, true, T([0, 0.005, 0.0], R(0, -14, 0)), PS);
    put(A.tube([[-0.06, 0.003, 0.02], [-0.04, 0.004, -0.01], [0, 0.003, -0.03], [0.04, 0.004, -0.01], [0.06, 0.003, 0.02]], 0.0018, 6), m.woodD, true, PS);
    put(A.tube([[0, 0.003, -0.03], [0, 0.06, -0.035], [0, 0.11, -0.03]], 0.002, 6), m.woodD, true, PS);
    put(A.box(0.12, 0.012, 0.006), m.woodD, true, T([0, 0, 0.012]), PS);
    tag('Rs 450', onW(C, 0.2, -0.04), -6);
    for (var pi = 0; pi < 4; pi++) put(plateG, plateMat, true, T([0, -0.1, 0]), T(onW(C, 0.8 + 0.004 * sin(pi * 2), 0.17 + 0.004 * cos(pi * 3), 0.004 + pi * 0.0102), R(pi * 41, -90, 0)));
    for (pi = 0; pi < 6; pi++) put(plateG, plateMat, true, T([0, -0.1, 0]), T(onW(C, -0.05 + 0.002 * sin(pi), 0.17, 0.0028 + pi * 0.0058), R(pi * 67, -90, 0), [0.45, 0.45, 0.7]));
    for (pi = 0; pi < 5; pi++) put(mkGeo, mkMats[pi], true, T([0, -0.022, 0]), T(onW(C, 0.05 + 0.003 * cos(pi), 0.18, 0.004 + pi * 0.0082), R(pi * 31 + 10, -90, 0)));
    tag('Rs 40', onW(C, 0.0, 0.06), 12);
    // wooden dolls in a row: turned body, painted skirt, head and crown
    var dollBody = lathe([[0, 0], [0.022, 0], [0.021, 0.006], [0.016, 0.04], [0.011, 0.06], [0.012, 0.066], [0, 0.07]], 18);
    var dollHead = A.ellipsoid(0.0115, 0.014, 0.011, 16).translate(0, 0.082, 0);
    var dollCrown = lathe([[0.006, 0], [0.011, 0.002], [0.009, 0.012], [0.004, 0.016], [0, 0.02]], 12).translate(0, 0.092, 0);
    [['#2f7d3b', '#e9b77a'], ['#b3291b', '#3f5fa8'], ['#d9a52b', '#e9b77a'], ['#233670', '#d98b4a']].forEach(function (c, i) {
      var D = T(onW(C, 0.16 + i * 0.045, -0.17 + (i % 2) * 0.02), R(170 + i * 9), 0.9 + 0.15 * hash(i + 30));
      put(dollBody, M('doll' + i, { color: c[0], rough: 0.4, outline: 0.0015 }), true, D);
      put(dollHead, M('dollH' + i, { color: c[1], rough: 0.45, outline: 0.0015 }), true, D);
      put(dollCrown, m.brass, true, D);
    });
    tag('Rs 220', onW(C, 0.24, -0.25), 3);
    // parcels for dispatch: two paper-wrapped boxes tied with twine, a wrapping offcut
    [[-0.24, 0.17, 12, 0.16, 0.07, 0.11, m.paper, 0], [-0.235, 0.165, -8, 0.13, 0.055, 0.09, m.paper2, 0.07]].forEach(function (b) {
      var Pc = T(onW(C, b[0], b[1], b[7]), R(b[2]));
      put(A.box(b[3], b[4], b[5]), b[6], true, Pc);
      var hx = b[3] / 2 + 0.0015, hz = b[5] / 2 + 0.0015, hy = b[4] + 0.0015;
      put(A.tube([[-hx, 0, 0], [-hx, hy, 0], [hx, hy, 0], [hx, 0, 0]], 0.0015, 5), m.twine, false, Pc);
      put(A.tube([[0, 0, -hz], [0, hy, -hz], [0, hy, hz], [0, 0, hz]], 0.0015, 5), m.twine, false, Pc);
      put(A.tube([[0, hy, 0], [-0.015, hy + 0.004, -0.01], [-0.022, hy + 0.001, 0.008], [0, hy, 0], [0.018, hy + 0.005, 0.01], [0.024, hy + 0.001, -0.006], [0, hy, 0]], 0.0016, 5, { closed: true }), m.twine, false, Pc);
    });
    live(offcut(0.2, 0.15, 3.3), CL.unbleached, { pos: onW(C, -0.5, -0.17, 0.0005), rot: R(30), name: 'dress-offcut-counter' });
    // balance scales: pillar, pivoting beam and two hanging pans (settle level at s11)
    var scP = onW(C, 0.56, 0.02), SC = T(scP);
    put(A.box(0.17, 0.018, 0.09), m.woodD, true, SC);
    put(A.cyl(0.006, 0.009, 0.25, 14), m.brass, true, T([0, 0.018, 0]), SC);
    put(A.lathe([[0, 0], [0.012, 0], [0.006, 0.02], [0, 0.03]], 12), m.brass, true, T([0, 0.268, 0]), SC);
    var beam = live(A.box(0.3, 0.008, 0.008).translate(0, -0.004, 0), m.brass, { pos: [scP[0], scP[1] + 0.262, scP[2]], static: false, name: 'dress-scales-beam' });
    var pans = [-1, 1].map(function (s) {
      var pg = A.group({ pos: [scP[0] + s * 0.145, scP[1] + 0.258, scP[2]], static: false, name: 'dress-scales-pan' });
      [0, 120, 240].forEach(function (a) { var r = a * PI / 180; live(A.tube([[0, 0, 0], [0.05 * cos(r), -0.17, 0.05 * sin(r)]], 0.0007, 4), m.steel, { parent: pg, shadow: false }); });
      live(A.lathe([[0, 0], [0.04, 0.003], [0.058, 0.014], [0.06, 0.016], [0.055, 0.015], [0.038, 0.005], [0, 0.003]], 28), m.brass, { parent: pg, pos: [0, -0.186, 0] });
      return pg;
    });
    live(mkGeo, mkMats[2], { parent: pans[0], pos: [0, -0.177, -0.022], rot: R(0, -90, 0) });

    // =====================================================================
    // STORYTELLER STAGE (top y .32, centre (-1.8, -4.2)) and its under-store (y 0..0.3)
    // =====================================================================
    var S = 'stage';
    put(A.ellipsoid(0.24, 0.045, 0.22, 24).deform(function (p) {
      p[0] = Math.sign(p[0]) * 0.24 * Math.pow(abs(p[0]) / 0.24, 0.55);
      p[2] = Math.sign(p[2]) * 0.22 * Math.pow(abs(p[2]) / 0.22, 0.55);
    }).normals(true), CL.maroon, true, T(onW(S, -0.65, -0.15, 0.042), R(6)));
    // a scroll partly unrolled toward the audience: the near panels still bare cloth with underdrawing
    var unW = 0.5, unL = 0.78;
    var unMat = M('unrolled', { color: RED, rough: 0.8, outline: 0, texSize: 1024, side: 'double', paint: panel({ W: unW, H: unL, rows: 3, seed: 5, half: 0.5 }) });
    var rollMat = M('roll', {
      color: CREAM, rough: 0.85, side: 'double', outline: 0, texSize: 256, paint: function (ctx, w, h, P) {
        P.wash(RED, 0.05); P.fill([[0.72, 0], [1, 0], [1, 1], [0.72, 1]], '#e6d6b2');
        P.stroke([[0.72, 0.03], [1, 0.03]], 0.03, '#d9a52b'); P.stroke([[0.72, 0.97], [1, 0.97]], 0.03, '#d9a52b');
      }
    });
    var sr = onW(S, 0.3, -0.44);
    live(A.sheet(unW, unL, 10, 16).deform(function (p, uv) { var v = -p[1] / unL; p[2] = 0.0015 + 0.004 * sin(v * PI * 3) * (1 - v) * 0.3; }), unMat,
      { pos: [sr[0], sr[1] + 0.0, sr[2] + 0.03], rot: R(0, -90, 0), name: 'dress-stage-scroll-open' });
    put(rolledScroll(unW, 0.012, 0.03, 4), rollMat, true, T(sr));
    [-1, 1].forEach(function (s) { put(lathe([[0.007, 0], [0.016, 0.008], [0.012, 0.022], [0, 0.026]], 14).rotate(0, 0, s * -90), m.woodD, true, T([sr[0] + s * (unW / 2 + 0.002), sr[1] + 0.03, sr[2]])); });
    // jars the storyteller-painter keeps by the scroll, a brush laid across
    jar(4, m.brassOld, 'vermilion', onW(S, 0.68, 0.12), 0.9, 30, { drip: true });
    jar(6, m.tcPale, 'turmeric', onW(S, 0.62, 0.22), 1.1, 80, { stain: true });
    brushLying(4, 0.56, 0.05, 20, 1, S);
    brushLying(6, 0.6, 0.3, -160, 0.95, S);
    // folded textiles at the platform's east end; offcut by the cushion
    function folded(w, d, t, mat, p, yaw) {
      var prof = [], i, rr = t / 2;
      for (i = 0; i <= 8; i++) { var a = -PI / 2 + PI * i / 8; prof.push([w / 2 - rr + rr * cos(a), rr + rr * sin(a)]); }
      prof.push([-w / 2 + 0.004, t * 0.97], [-w / 2, t * 0.5], [-w / 2 + 0.004, 0.0]);
      put(A.extrude(prof, d).translate(0, 0, -d / 2), mat, true, T(p, R(yaw)));
    }
    folded(0.3, 0.22, 0.028, CL.turmeric, onW(S, 0.9, -0.32), 4);
    folded(0.28, 0.2, 0.024, CL.leaf, onW(S, 0.9, -0.32, 0.028), -5);
    folded(0.27, 0.2, 0.022, CL.madder, onW(S, 0.9, -0.32, 0.052), 9);
    live(offcut(0.22, 0.17, 4.4), CL.leaf, { pos: onW(S, -0.35, 0.25, 0.0005), rot: R(-40), name: 'dress-offcut-stage' });
    // under-store: rolled scrolls stacked like logs, a tied pair and a cloth bundle
    var rollMats = [0, 1, 2].map(function (i) {
      return M('rollU' + i, {
        color: CREAM, rough: 0.85, side: 'double', outline: 0, texSize: 128, paint: function (ctx, w, h, P) {
          P.wash(['#e6d6b2', '#d8c49a', '#cdb78e'][i], 0.05); P.fill([[0, 0], [0.7, 0], [0.7, 1], [0, 1]], RED);
          var c = i === 1 ? '#2f7d3b' : '#d9a52b'; P.stroke([[0.7, 0.05], [1, 0.05]], 0.05, c); P.stroke([[0.7, 0.95], [1, 0.95]], 0.05, c);
        }
      });
    });
    var under = A.on(S, 0, 0), uy = 0.011;
    var stack = [[-0.2, 0.4, 0, 0.72, 0.046], [-0.2, 0.3, 0, 0.66, 0.044], [-0.2, 0.2, 0, 0.7, 0.047], [-0.2, 0.1, 0, 0.62, 0.043],
      [-0.17, 0.35, 1, 0.6, 0.042], [-0.23, 0.25, 1, 0.68, 0.044], [-0.18, 0.15, 1, 0.64, 0.042], [-0.19, 0.3, 2, 0.55, 0.04], [-0.21, 0.2, 2, 0.58, 0.041]];
    var rowY = [0, 0.078, 0.15];
    stack.forEach(function (s, i) {
      var p = [under[0] + s[0], uy + rowY[s[2]], under[2] + s[1]];
      put(rolledScroll(s[3], 0.012, s[4], 3 + (i % 3)), rollMats[i % 3], true, T(p, R(i % 2 ? 3 : -2)));
      put(loopX(s[4] + 0.0015, s[4], 18, 0.0018), m.cord, false, T([p[0] + (i % 2 ? 0.18 : -0.2), p[1], p[2]]));
    });
    var TP = T([under[0] + 0.62, uy, under[2] + 0.12], R(70));
    [-0.042, 0.042].forEach(function (z, i) { put(rolledScroll(0.6, 0.01, 0.04, 3), rollMats[(i + 1) % 3], true, T([0, 0, z]), TP); });
    [-0.18, 0.18].forEach(function (x) { put(A.tube((function () { var a = []; for (var k = 0; k <= 24; k++) { var t = k / 24 * 2 * PI; a.push([0, 0.04 + 0.042 * sin(t), 0.084 * cos(t)]); } return a; })(), 0.002, 5, { closed: true }), m.cord, false, T([x, 0, 0]), TP); });
    var BD = T([under[0] - 0.78, uy, under[2] + 0.25], R(25));
    put(A.ellipsoid(0.2, 0.09, 0.16, 24).deform(function (p) { p[1] = max(p[1], -0.07) + 0.07; p[0] *= 1 + 0.08 * sin(p[2] * 40); }).normals(true), CL.maroon, true, BD);
    put(lathe([[0, 0], [0.03, 0.005], [0.028, 0.03], [0.012, 0.045], [0, 0.05]], 14).scale(1, 1, 0.7), CL.maroon, true, T([0, 0.155, 0]), BD);
    live(offcut(0.24, 0.18, 5.2), CL.unbleached, { pos: [-3.0, 0.0, -3.3], rot: R(60), name: 'dress-offcut-floor-2' });

    // =====================================================================
    // CHEST (top y .5, centre (-2.6, -1.6), faces +x): folded stack, a drape, two jars,
    // and a board with a half-painted panel leaning on its front
    // =====================================================================
    var CH = 'chest';
    folded(0.34, 0.26, 0.03, CL.unbleached, onW(CH, -0.04, -0.2), 93);
    folded(0.32, 0.25, 0.026, CL.leaf, onW(CH, -0.04, -0.2, 0.03), 86);
    folded(0.3, 0.24, 0.026, CL.turmeric, onW(CH, -0.04, -0.2, 0.056), 96);
    folded(0.29, 0.23, 0.022, CL.indigo, onW(CH, -0.04, -0.2, 0.082), 88);
    live(drape({ flat: 0.14, drop: 0.36, width: 0.38, r: 0.012, amp: 0.028, seed: 2.2 }), CL.madder, { pos: onW(CH, 0, 0.45), rot: R(90), name: 'dress-cloth-chest' });
    jar(2, m.shell, 'green', onW(CH, -0.1, 0.12), 0.9, 40, { stain: true });
    jar(0, m.tcPale, 'sky', onW(CH, 0.12, 0.16), 0.85, 210, { drip: true, drip2: 90 });
    var lean = 19.8, bp = [-2.15, 0, -1.6], BRD = T(bp, R(90, -lean, 0));
    put(A.box(0.5, 0.64, 0.018).translate(0, 0, -0.009), m.woodM, true, BRD);
    put(A.box(0.5, 0.014, 0.03).translate(0, 0, 0.0), m.woodD, true, T([0, 0, 0.012]), BRD);
    var halfMat = M('halfPanel', { color: RED, rough: 0.8, outline: 0, texSize: 1024, side: 'double', paint: panel({ W: 0.44, H: 0.58, rows: 2, seed: 23, half: 0.5 }) });
    var bt = lean * PI / 180;
    live(A.sheet(0.44, 0.58, 8, 10), halfMat,
      { pos: [bp[0] - 0.62 * sin(bt) + 0.0025 * cos(bt), 0.62 * cos(bt) + 0.0025 * sin(bt), bp[2]], rot: R(90, -lean, 0), name: 'dress-half-panel' });
    // a woven storage basket on the floor by the chest, with an offcut tucked in it
    var basketMat = M('basket', {
      color: '#ffffff', rough: 0.78, outline: 0.0022, texSize: 256, paint: function (ctx, w, h, P) {
        P.wash('#b98a4e', 0.04);
        for (var i = 0; i < 14; i++) P.stroke([[0, (i + 0.5) / 14], [1, (i + 0.5) / 14]], 0.032, i % 2 ? '#8a6230' : '#caa268');
        for (i = 0; i < 9; i++) P.stroke([[(i + 0.5) / 9, 0], [(i + 0.5) / 9, 1]], 0.006, '#6b4a22');
      }
    });
    var basketR = function (y) { return 0.09 - 0.014 * y / 0.1; }, bskP = [-2.88, 0, -1.18];
    put(vessel(0.1, basketR, 0.006, 10), basketMat, true, T(bskP, R(25)));
    put(A.lathe([[basketR(0.1) - 0.004, 0.097], [basketR(0.1) + 0.003, 0.1], [basketR(0.1) - 0.004, 0.102]], 20, { caps: false }), basketMat, true, T(bskP));
    put(A.tube([[-0.065, 0.095, 0], [-0.03, 0.17, 0], [0.03, 0.17, 0], [0.065, 0.095, 0]], 0.005, 10), basketMat, true, T(bskP, R(25)));
    live(offcut(0.1, 0.09, 9.1), CL.leaf, { pos: [bskP[0] + 0.01, bskP[1] + 0.082, bskP[2] - 0.01], rot: R(8), name: 'dress-basket-cloth' });
    // a cloth line on the clear wall behind the chest: a sagging cord with two hung rags
    function ragHang(w, h, sd) {
      return A.sheet(w, h, 8, 14).deform(function (p, uv) {
        var u = p[0] / w + 0.5, v = -p[1] / h;
        p[2] = 0.005 * sin(u * PI * 3 + sd) + 0.012 * v * v * sin(u * PI * 2 + sd * 1.7);
        p[0] += 0.007 * sin(v * PI * 2 + sd) * (1 - v);
      }).normals(true);
    }
    var clX = -3.465, clY = 1.58, clZ0 = -1.85, clZ1 = -2.3;
    put(A.cyl(0.006, 0.006, 0.03, 8).rotate(90, 0, 0), m.woodD, true, T([clX, clY, clZ0]));
    put(A.cyl(0.006, 0.006, 0.03, 8).rotate(90, 0, 0), m.woodD, true, T([clX, clY, clZ1]));
    put(A.tube([[clX + 0.025, clY, clZ0], [clX + 0.03, clY - 0.05, (clZ0 + clZ1) / 2], [clX + 0.025, clY, clZ1]], 0.0016, 6), m.twine, false, T([0, 0, 0]));
    live(ragHang(0.22, 0.3, 1.1), CL.unbleached, { pos: [clX + 0.028, clY - 0.01, (clZ0 + clZ1) / 2 + 0.11], rot: R(90), name: 'dress-rag-a' });
    live(ragHang(0.18, 0.24, 2.6), CL.turmeric, { pos: [clX + 0.027, clY - 0.025, (clZ0 + clZ1) / 2 - 0.1], rot: R(90), name: 'dress-rag-b' });

    // =====================================================================
    // SHELF 0 (y .40): pigment storage — lidded jars, open jars, nested bowls
    // =====================================================================
    [['#7a3b28', 0.13, -0.9], ['#3d5d74', 0.16, -0.72], ['#a4553a', 0.11, -0.55]].forEach(function (j, i) {
      var Rf = function (y) { return 0.045 + 0.02 * sin(PI * min(1, y / (j[1] * 0.9))) - (y > j[1] * 0.85 ? 0.012 : 0); };
      var G = T(onW('shelf0', 0, j[2]), R(i * 40)), mt = M('sj' + i, { color: j[0], rough: 0.5, outline: 0.003 });
      put(vessel(j[1], Rf, 0.005, 12), mt, true, G);
      put(lathe([[0, 0], [Rf(j[1]) + 0.006, 0], [Rf(j[1]) + 0.006, 0.008], [0.02, 0.014], [0.012, 0.022], [0.012, 0.032], [0, 0.034]], 24), mt, true, T([0, j[1] - 0.002, 0]), G);
      put(A.tube(ring(Rf(j[1] * 0.86) + 0.001, j[1] * 0.86, 20), 0.0018, 5, { closed: true }), m.cord, false, G);
      jarCount++;
    });
    jar(0, m.terracotta, 'ochre', onW('shelf0', -0.03, -0.35), 1.15, 15, { drip: true });
    jar(3, m.glazeGreen, 'indigo', onW('shelf0', 0.04, -0.2), 1.1, 95, { lid: [-0.06, 0.02, 0] });
    jar(5, m.glazeCream, 'vermilion', onW('shelf0', 0.0, -0.02), 1.2, 200, { drip: true, stain: true });
    jar(1, m.tcDark, 'cream', onW('shelf0', 0.03, 0.15), 1.05, 300, {});
    jar(2, m.shell, 'black', onW('shelf0', -0.04, 0.3), 1.1, 60, { stain: true });
    [0, 1, 2, 3].forEach(function (i) {
      var Rf = function (y) { return 0.05 - i * 0.004 + 0.035 * sqrt(y / 0.045); };
      put(vessel(0.045, Rf, 0.004, 8), i % 2 ? m.terracotta : m.tcDark, true, T(onW('shelf0', 0, 0.6, i * 0.012), R(i * 25)));
    });

    // =====================================================================
    // MAP BOARD (s08) on the engine's mapwall frame: raised relief built from the deck's
    // s08 SVG (viewBox 600x640: .land / .lanka outlines, arcs from Cheriyal to Hyderabad,
    // Nagpur, Delhi, Bangalore). Anchor-local: x along the wall (viewer's right), +z out.
    // =====================================================================
    var MAPD = {
      land: 'bq 22d cl 22z dj 23w ea 258 fd 268 gc 26y hb 27l ib 27p j6 27n kc 273 lq 26s m9 277 ln 284 kq 296 jj 29y ho 29v ft 29h f7 2ao fv 2bt gx 2de i5 2e9 jc 2fd ki 2he lt 2il ng 2jg oy 2jt r1 2iz t4 2i4 u5 2hm ut 2g9 v2 2ea ve 2co vy 2bl x8 2bd xo 2ce x3 2e5 xd 2ft xo 2i2 xv 2k0 y1 2ly xw 2pa xv 2s2 xs 2u0 y4 2vp yf 2xh yi 2zb za 31o zq 34x zw 37f 10e 3a7 11v 3d1 12v 3f0 13o 3h8 15c 3k6 161 3mu 16h 3pc 174 3s0 17u 3u2 18y 3wu 19u 3xl 1ar 3zn 1by 412 1cj 43n 1dk 46a 1ee 486 1eq 4ap 1fc 4cm 1g0 4e4 1gn 4ex 1i0 4g7 1in 4h7 1jw 4ib 1l7 4ik 1mn 4hx 1o5 4h0 1om 4eo 1pu 4d2 1rd 4c9 1t0 4bz 1ud 4c3 1vl 4cp 1un 4bg 1tk 49j 1u4 486 1vd 46n 1xx 46j 1xx 43z 1xu 42z 1xi 3yl 1xu 3xl 1yr 3vu 1zt 3tt 20c 3r6 20i 3pe 203 3nl 1zj 3kj 1z0 3hs 1z0 3dx 20l 3c5 237 3by 24s 3a6 27n 39g 2ar 37g 2an 35t 2d2 344 2fv 31k 2gm 30f 2jf 2xv 2lx 2vb 2nx 2sn 2qf 2qr 2sl 2pk 2ty 2oy 2wu 2mm 2xu 2jt 2y9 2hk 2yg 2g6 30y 2f4 33q 2f0 34r 2fc 368 2ef 37z 2ds 388 2c3 37g 2ar 377 28j 377 26v 36a 25j 358 24r 34o 23e 343 21r 33h 1zb 32z 1xe 349 1uu 36y 1uf 35m 1su 34b 1qy 34p 1p0 36e 1on 37v 1ou 39e 1pr 3b6 1qb 3cx 1qr 3fd 1ul 3i3 1uh 3kb 1uf 3m5 1u5 3nv 1vk 3oj 1xq 3mm 1yp 3ky 1zx 3jb 21f 3io 235 3jt 25a 3ke 26n 3m2 255 3oa 24p 3oe 27h 3p3 2a7 3qb 2bi 3sg 29y 3sj 26b 3th 23r 3ti 20p 3wm 1z1 3xs 1y4 3yn 1wd 3z5 1tu 3z7 1rm 40r 1pj 419 1mq 40y 1jf 447 1hg 463 1gq 48u 1es 4at 1co 4ay 1bj 48e 1af 45b 18j 442 15m 40q 167 3y7 17j 3un 18e 3se 1ai 3pn 1cn 3nb 1dx 3l7 1f6 3jk 1g4 3ka 1j3 3k6 1l1 3i0 1lq 3f1 1ld 3bm 1ll 397 1m0 36z 1lu 361 1jf 35q 1ge 347 1f4 32b 1gb 31y 1is 32b 1l9 32n 1ng 32g 1og 2zj 1op 2vu 1ol 2s4 1ns 2oo 1n6 2mg 1lv 2jp 1k0 2hr 1js 2fj 1ja 2bw 1is 29f 1hg 26z 1fk 23k 1ck 21n 1cb 1z8 1bh 1zp 1a4 215 17d 20f 15h 231 13t 23o 14d 1zp 12q 1ya 10u 1vw 10k 1ti 100 1su vx 1sv t7 1tt rl 1vp r2 1wv ow 1yr mr 205 ji 205 fr 1yr d3 1vj ay 1ru bq 1oq by 1mb b4 1jt 9h 1i8 7l 1gf 68 1ef 4b 1bx 3g 1bh 3c 19n 3j 17c 4d 152 44 12b 4f 11q 6t 11f 8x 12h at 148 da 153 fh 13v gr 14h ix 15b ln 158 nt 16u p8 18g pj 19c rh 1ax tf 1b5 ua 197 w2 18u zv 163 132 15j 157 12j 18n zz 1c4 xg 1er ug 1gj qi 1h6 nc 1hj mq 1jp m9 1nj mi 1rp lr 1vt j3 1yz ij 1zs g1 1zw ek 1zi d1 209 by 21a',
      lanka: '1x4 4d3 1y7 4dn 1z0 49a 204 496 234 4c5 25c 4fs 270 4hy 284 4ko 290 4p9 27n 4rp 24v 4t9 223 4uc 1zv 4tr 1yh 4r7 1xx 4ow 1xt 4ls 1xn 4j3 1y7 4gd'
    };
    function dec(s) {
      var a = s.split(' ').map(function (t) { return parseInt(t, 36) / 10; }), o = [];
      for (var i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]);
      var f = o[0], l = o[o.length - 1]; if (abs(f[0] - l[0]) < 0.05 && abs(f[1] - l[1]) < 0.05) o.pop();
      return o;
    }
    function bbox(pts) { var b = [1e9, 1e9, -1e9, -1e9]; pts.forEach(function (p) { b[0] = min(b[0], p[0]); b[1] = min(b[1], p[1]); b[2] = max(b[2], p[0]); b[3] = max(b[3], p[1]); }); return b; }
    function pip(pts, x, y) {
      var c = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        var a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
      } return c;
    }
    // the simplified outline has a small bow-tie (crossing edges); drop the crossed vertices so it triangulates cleanly
    function untangle(p) {
      function o(a, b, c) { return Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); }
      for (var guard = 0; guard < 20; guard++) {
        var n = p.length, hit = null;
        for (var i = 0; i < n && !hit; i++) for (var j = i + 2; j < min(n, i + 6); j++) {
          var a = p[i], b = p[(i + 1) % n], c = p[j % n], e = p[(j + 1) % n];
          if (o(a, b, c) * o(a, b, e) < 0 && o(c, e, a) * o(c, e, b) < 0) { hit = [i, j]; break; }
        }
        if (!hit) break;
        p.splice(hit[0] + 1, hit[1] - hit[0]);
      }
      return p;
    }
    var land = untangle(dec(MAPD.land)), lanka = dec(MAPD.lanka), lb = bbox(land);
    var MS = 1.34 / 640, MY0 = 1.04, SEA_Z = 0.0125, SEA_D = 0.004, LAND_Z = SEA_Z + SEA_D, LAND_D = 0.012, LT = LAND_Z + LAND_D;
    function mx(sx) { return (sx - 300) * MS; } function my(sy) { return MY0 + (640 - sy) * MS; }
    function mo(pos, rot, o) { o = o || {}; o.at = 'mapwall'; o.pos = pos; o.rot = rot || [0, 0, 0]; o.static = true; if (o.shadow === undefined) o.shadow = true; return o; }
    var CHER = [235.5, 390.3];
    var DEST = [
      { name: 'Hyderabad', p: [226.4, 401], c: [211.1, 378.8], tag: [-46, 16, 5] },
      { name: 'Nagpur', p: [238, 326], c: [201.4, 356.8], tag: [48, -4, 3] },
      { name: 'Delhi', p: [206.1, 177.2], c: [178.2, 289.6], tag: [48, -10, -3] },
      { name: 'Bangalore', p: [208.3, 488.8], c: [251.5, 447.7], tag: [-50, 8, 4] }
    ];
    function quad(a, c, b, t) { var u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; }
    // sea panel: painted indigo with wave strokes, edge bands and a compass
    var SW = 1.66, SH = 1.44, SY0 = 0.985;
    live(A.box(SW, SH, SEA_D, { uv: 'face', bevel: 0.001 }), M('mapSea', {
      rough: 0.75, outline: 0, texSize: [1024, 896], paint: function (ctx, w, h, P) {
        P.wash('#24386c', 0.04);
        for (var r = 0, v = 0.04; v < 0.97; v += 0.055, r++) for (var u = 0.04 + (r % 2) * 0.045; u < 0.97; u += 0.09) P.stroke([[u - 0.024, v], [u, v + 0.009], [u + 0.024, v]], 0.0035, '#3a5594');
        [[0.012, '#d9a52b'], [0.026, '#efe2c2']].forEach(function (b) { var e = b[0]; P.ink([[e, e], [1 - e, e], [1 - e, 1 - e], [e, 1 - e]], 0.006, b[1]); });
        var cu = (mx(520) + SW / 2) / SW, cv = (my(565) - SY0) / SH, R0 = 0.05, pts = [];
        for (var i = 0; i < 16; i++) { var a = i * PI / 8, rr = i % 2 ? R0 * 0.32 : (i % 4 ? R0 * 0.62 : R0); pts.push([cu + rr * sin(a) * h / w, cv + rr * cos(a)]); }
        P.fill(pts, '#d9a52b'); P.ink(pts, 0.003);
        P.text('N', cu, cv + R0 + 0.03, 0.035, '#efe2c2');
      }
    }), mo([0, SY0, SEA_Z + SEA_D / 2]));
    // land slab: the deck's outline extruded 12 mm, painted terrain on its face
    var landPoly = land.map(function (p) { return [mx(p[0]), my(p[1])]; });
    live(A.extrude(landPoly, LAND_D), M('mapLand', {
      rough: 0.8, outline: 0.002, texSize: 1024, paint: function (ctx, w, h, P) {
        var rx = lb[2] - lb[0], ry = lb[3] - lb[1], k = K(ctx);
        ctx.save(); ctx.setTransform(w / rx, 0, 0, h / ry, -lb[0] * w / rx, -lb[1] * h / ry);
        ctx.fillStyle = '#d6b06a'; ctx.fillRect(lb[0] - 5, lb[1] - 5, rx + 10, ry + 10);
        function path(pts) { ctx.beginPath(); pts.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); }
        path(land); ctx.save(); ctx.clip();
        ctx.globalAlpha = 0.5;
        [['#c4924c', 230, 110, 150, 60], ['#9fae5a', 330, 250, 120, 80], ['#a9b862', 170, 470, 60, 100], ['#c9a35e', 270, 300, 120, 90], ['#8fa452', 440, 240, 70, 40], ['#b88a4a', 300, 440, 70, 60]].forEach(function (e) { k.ell(e[1], e[2], e[3], e[4], e[0], 0, 0); });
        ctx.globalAlpha = 1;
        for (var gy = 70, row = 0; gy < 620; gy += 24, row++) for (var gx = 30 + (row % 2) * 15; gx < 570; gx += 30) {
          if (!pip(land, gx, gy) || hash(gx * 3.1 + gy) > 0.42) continue;
          var nearRoute = DEST.some(function (d) { for (var t = 0; t <= 1; t += 0.1) { var q = quad(CHER, d.c, d.p, t); if (Math.hypot(q[0] - gx, q[1] - gy) < 16) return true; } return false; });
          if (nearRoute) continue;
          if (hash(gx + gy * 7.7) < 0.6) k.poly([[gx - 7, gy + 4], [gx - 1, gy - 6], [gx + 2, gy - 2], [gx + 5, gy - 7], [gx + 9, gy + 4]], '#a8793f', 1.1);
          else { k.line([[gx, gy + 5], [gx, gy - 2]], 1.6, '#6b3a1f'); k.ell(gx, gy - 5, 5, 4, '#4f8a3a', 0, 1); }
        }
        ctx.globalAlpha = 0.4; k.ell(231, 395, 30, 27, '#d2452a', 0, 0); ctx.globalAlpha = 1;
        k.ell(231, 395, 30, 27, null, 0, 1.4);
        ctx.restore();
        path(land); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.restore();
      }
    }), mo([0, 0, LAND_Z]));
    live(A.extrude(lanka.map(function (p) { return [mx(p[0]), my(p[1])]; }), LAND_D), M('mapLanka', { color: '#c9a660', rough: 0.8, outline: 0.002 }), mo([0, 0, LAND_Z]));
    // ink coastline: a fine black cord laid along the slab's top edge
    [land, lanka].forEach(function (pts) {
      var c = pts.map(function (p) { return [mx(p[0]), my(p[1]), LT + 0.0004]; }); c.push(c[0]);
      live(A.tube(c, 0.0017, 5, { smooth: false, closed: true }), M('inkCord', { color: INK, rough: 0.6, outline: 0 }), mo([0, 0, 0], null, { shadow: false }));
    });
    // terrain mounds: low painted domes clear of the routes and tags
    var avoid = [CHER].concat(DEST.map(function (d) { return d.p; }), DEST.map(function (d) { return [d.p[0] + d.tag[0], d.p[1] + d.tag[1]]; }));
    DEST.forEach(function (d) { for (var t = 0.1; t < 1; t += 0.1) avoid.push(quad(CHER, d.c, d.p, t)); });
    var mound = A.ellipsoid(1, 1, 1, 20, { y0: 0 });
    [[160, 100, 22, 8], [205, 92, 26, 9], [255, 112, 24, 8], [300, 140, 20, 7], [345, 160, 18, 6], [130, 150, 16, 6], [150, 420, 12, 6], [160, 455, 13, 6], [172, 505, 12, 6], [185, 545, 11, 5], [305, 432, 14, 5], [330, 400, 13, 5], [365, 370, 12, 5], [430, 230, 15, 6], [470, 205, 13, 5]].forEach(function (h, i) {
      if (!pip(land, h[0], h[1]) || avoid.some(function (a) { return Math.hypot(a[0] - h[0], a[1] - h[1]) < h[2] + 12; })) return;
      live(mound, i % 3 ? M('mound1', { color: '#b88a4a', rough: 0.8, outline: 0.0018 }) : M('mound2', { color: '#7f9a48', rough: 0.8, outline: 0.0018 }),
        mo([mx(h[0]), my(h[1]), LT - 0.001], [90, 0, 0], { scale: [h[2] * MS, 0.004 + h[3] * 0.0007, h[2] * MS * 0.6] }));
    });
    // brass pins, red route thread, place tags
    var pinG = A.merge([A.cyl(0.0011, 0.0011, 0.024, 8), A.ellipsoid(0.0045, 0.0045, 0.0045, 14).translate(0, 0.024, 0)]).rotate(90, 0, 0);
    var pinZ = LT - 0.008, threadM = M('routeThread', { color: '#e03a1e', rough: 0.6, outline: 0 });
    function pin(sx, sy, mat, sc) { live(pinG, mat || m.brass, mo([mx(sx), my(sy), pinZ], null, { scale: sc || 1 })); }
    live(A.lathe([[0, 0], [0.011, 0], [0.011, 0.002], [0, 0.0025]], 24).rotate(90, 0, 0), m.brass, mo([mx(CHER[0]), my(CHER[1]), LT]));
    pin(CHER[0], CHER[1], m.lacRed, 1.35);
    DEST.forEach(function (d, di) {
      var pts = [];
      for (var i = 0; i <= 24; i++) { var t = i / 24, q = quad(CHER, d.c, d.p, t); pts.push([mx(q[0]), my(q[1]), LT + 0.0025 + 0.005 * Math.pow(cos(2 * PI * t), 2)]); }
      live(A.tube(pts, 0.0019, 6), threadM, mo([0, 0, 0], null, { shadow: false }));
      pin(d.p[0], d.p[1]);
      if (di > 0) { var q = quad(CHER, d.c, d.p, 0.5); pin(q[0], q[1]); }
      var tx = d.p[0] + d.tag[0], ty = d.p[1] + d.tag[1];
      live(A.box(0.078, 0.027, 0.0016, { uv: 'face', bevel: 0.0005 }), M('mapTag-' + d.name, {
        rough: 0.9, outline: 0.001, texSize: [256, 90], paint: function (ctx, w, h, P) {
          P.wash('#efe2c2', 0.03); P.ink([[0.03, 0.08], [0.97, 0.08], [0.97, 0.92], [0.03, 0.92]], 0.01); P.text(d.name, 0.5, 0.5, 0.52, INK);
        }
      }), mo([mx(tx), my(ty) - 0.0135, LT + 0.006], [0, 0, d.tag[2]]));
      pin(tx + (d.tag[0] > 0 ? -15 : 15), ty);
    });
    live(A.box(0.078, 0.027, 0.0016, { uv: 'face', bevel: 0.0005 }), M('mapTag-Cheriyal', {
      rough: 0.9, outline: 0.001, texSize: [256, 90], paint: function (ctx, w, h, P) { P.wash('#f3d9a0', 0.03); P.ink([[0.03, 0.08], [0.97, 0.08], [0.97, 0.92], [0.03, 0.92]], 0.014, '#9b2317'); P.text('Cheriyal', 0.5, 0.5, 0.54, '#9b2317'); }
    }), mo([mx(CHER[0] + 48), my(CHER[1] - 8) - 0.0135, LT + 0.006], [0, 0, -4]));
    pin(CHER[0] + 33, CHER[1] - 8);
    // title card and caption card pinned on the sea
    [['Cheriyal to Hyderabad and beyond', 0.34, 0.056, 82, 566, 0.3, '#efe2c2', 'mapTitle'], ['Map simplified; not to scale for borders', 0.34, 0.03, 82, 602, 0.4, '#e6d6b2', 'mapCap']].forEach(function (c) {
      live(A.box(c[1], c[2], 0.0016, { uv: 'face', bevel: 0.0005 }), M(c[7], {
        rough: 0.9, outline: 0.001, texSize: [1024, Math.round(1024 * c[2] / c[1])], paint: function (ctx, w, h, P) { P.wash(c[6], 0.03); P.ink([[0.01, 0.08], [0.99, 0.08], [0.99, 0.92], [0.01, 0.92]], 0.004); P.text(c[0], 0.5, 0.5, c[5], INK); }
      }), mo([mx(c[3]), my(c[4]) - c[2] / 2, LAND_Z + 0.001]));
      pin(c[3] - 74, c[4]); pin(c[3] + 74, c[4]);
    });

    // =====================================================================
    // HANGING SCROLLS on the back wall (z -5.95, rail y 3.0)
    // =====================================================================
    var hung = [];
    var finA = lathe([[0.006, 0], [0.016, 0.007], [0.012, 0.02], [0.006, 0.026], [0, 0.03]], 14), finB = lathe([[0.007, 0], [0.019, 0.006], [0.015, 0.018], [0, 0.024]], 14);
    function hangScroll(x, Wd, L, o, name) {
      var root = A.group({ pos: [x, 3.0, -5.9], static: false, name: name });
      var rodY = -0.15, ends = Wd / 2 + 0.035;
      live(A.tube([[0, 0.012, 0], [0, -0.004, 0.01], [0, -0.016, 0]], 0.0025, 6), m.brass, { parent: root, shadow: false });
      live(A.tube([[-Wd * 0.42, rodY + 0.012, 0], [0, -0.016, 0], [Wd * 0.42, rodY + 0.012, 0]], 0.0016, 5, { smooth: false }), m.cord, { parent: root, shadow: false });
      live(A.tube([[-ends, rodY, 0], [ends, rodY, 0]], 0.011, 12), m.woodD, { parent: root });
      [-1, 1].forEach(function (s) { live(finA, m.lacRed, { parent: root, pos: [s * ends, rodY, 0], rot: R(0, 0, s * -90) }); });
      var mat = M('scroll-' + name, { color: RED, rough: 0.8, side: 'double', outline: 0, texSize: o.tex || 1024, paint: panel({ W: Wd, H: L, mode: o.mode, seed: o.seed, rows: o.rows, half: o.half }) });
      var ph = o.seed * 1.7;
      live(A.sheet(Wd, L, 16, 40).deform(function (p, uv) {
        var u = p[0] / Wd + 0.5, v = -p[1] / L;
        p[2] = 0.004 * sin(u * PI * 5 + ph) * v + 0.012 * v * v + 0.003 * sin(PI * u) * (1 - v);
      }).normals(true), mat, { parent: root, pos: [0, rodY - 0.011, 0.012], name: name + '-cloth' });
      var by = rodY - 0.011 - L;
      live(A.cyl(0.017, 0.017, Wd + 0.01, 18).translate(0, -(Wd + 0.01) / 2, 0).rotate(0, 0, 90), rollMat, { parent: root, pos: [0, by, 0.041] });
      [-1, 1].forEach(function (s) { live(finB, m.lacRed, { parent: root, pos: [s * (Wd / 2 + 0.005), by, 0.041], rot: R(0, 0, s * -90) }); });
      hung.push({ node: root, ph: ph });
    }
    hangScroll(-1.45, 0.9, 2.05, { mode: 'tree', seed: 11, tex: 2048 }, 'dress-scroll-lineage');
    hangScroll(0.05, 0.7, 1.86, { seed: 3, rows: 5 }, 'dress-scroll-panorama-a');
    hangScroll(0.95, 0.76, 2.1, { seed: 7, rows: 6 }, 'dress-scroll-panorama-b');
    hangScroll(1.85, 0.7, 1.74, { seed: 13, rows: 5 }, 'dress-scroll-panorama-c');
    hangScroll(2.7, 0.6, 1.5, { seed: 19, rows: 4, half: 0.5 }, 'dress-scroll-panorama-d');

    function batchTriangles() {
      return batches.reduce(function (sum, b) {
        return sum + b.list.reduce(function (n, g) { return n + g.idx.length / 3; }, 0);
      }, 0);
    }
    var upgradeStartTriangles = batchTriangles();
    // Quiet architectural wear: irregular lime repairs sit just proud of the
    // uneven wall, away from the mask display, window and niche openings.
    var limeRepair = M('limeRepair', { color: '#d3bd93', rough: 0.98, outline: 0 });
    var limeEdge = M('limeEdge', { color: '#b69a70', rough: 0.98, outline: 0 });
    var repairShape = [[-0.19,0.02],[-0.16,0.10],[-0.07,0.13],[-0.03,0.19],
      [0.08,0.17],[0.12,0.12],[0.20,0.09],[0.17,0.01],[0.08,-0.02],
      [-0.02,0.00],[-0.10,-0.03]];
    var repairG = A.extrude(repairShape, 0.003);
    [[2.48,1.30,0.85], [3.68,2.32,0.72], [5.35,1.52,0.60],
      [-2.75,2.35,0.65]].forEach(function (p, i) {
      put(repairG, i === 1 ? limeEdge : limeRepair, false,
        T([-3.481,p[1],p[0]], R(90,0,(i-1)*7), p[2]));
    });
    // A dark contact line on each beam and joist gives depth without adding
    // shadow-map casters or relying on screen-space effects.
    var timberShade = M('timberContact', { color: '#49301f', rough: 0.94, outline: 0 });
    for (var bz = -5.25; bz < 6; bz += 1.5) {
      put(A.box(6.96,0.035,0.012), timberShade, false, T([0,3.075,bz+0.092]));
    }
    for (var jx = -3.15; jx < 3.3; jx += 0.45) {
      put(A.box(0.012,0.035,11.9), timberShade, false, T([jx+0.037,3.25,0]));
    }
    // Offerings at the existing left-wall shrine: a small ledge, flower dish,
    // incense holder and a pair of rolled votive cloths, all on the sill.
    put(A.box(0.15,0.025,0.56), m.woodD, false, T([-3.43,1.19,4.5]));
    put(A.lathe([[0,0],[0.045,0],[0.052,0.01],[0.045,0.015],[0,0.012]],16),
      m.brassOld, false, T([-3.40,1.22,4.34]));
    [[4.32,0.006],[4.35,0.01],[4.37,0.007]].forEach(function (f,i) {
      put(A.ellipsoid(0.012,0.006,0.01,8), i === 1 ? PIG.vermilion : PIG.turmeric,
        false, T([-3.40,1.235,f[0]]));
    });
    put(A.lathe([[0,0],[0.024,0],[0.025,0.03],[0.02,0.036],[0,0.036]],12),
      m.tcDark, false, T([-3.40,1.22,4.68]));
    [-0.012,0,0.012].forEach(function (z,i) {
      put(A.cyl(0.0015,0.0015,0.10+i*0.015,6), m.woodD, false,
        T([-3.40,1.25,4.68+z], R(0,0,(i-1)*7)));
    });
    // Two spare scrolls on the bench's west end and a small tied rag bundle.
    var spare = onW(W, -0.72, 0.40, 0.006);
    [0,1].forEach(function (i) {
      var q = [spare[0]+i*0.06, spare[1]+i*0.004, spare[2]+i*0.025];
      put(rolledScroll(0.24,0.006,0.018,2.5), rollMats[i], false, T(q,R(84+i*7)));
      put(loopX(0.019,0.018,12,0.0013), m.cord, false,
        T([0,0,0]), T(q,R(84+i*7)));
    });
    // Small hand-rubbed marks, aligned with the floorboards rather than noise.
    var floorScuff = M('floorScuff', { color: '#a7784c', rough: 0.86, outline: 0 });
    [[-1.6,3.55,0.30],[-1.48,3.71,0.21],[-0.12,5.35,0.28],
      [0.43,4.84,0.18],[0.62,2.12,0.22],[-1.1,-3.18,0.27]].forEach(function (s,i) {
      put(A.box(0.012,0.002,s[2]), floorScuff, false,
        T([s[0],0.006,s[1]],R((i%3-1)*3)));
    });

    var upgradeTriangles = batchTriangles() - upgradeStartTriangles;
    flush();
    if (typeof window !== 'undefined') window.__dressingStats = { jars: jarCount, brushes: brushCount, batches: batches.length, upgradeTriangles: upgradeTriangles };

    // ---------- subtle, deterministic life ----------
    function setScale(n, v) { if (Array.isArray(n.scale)) { n.scale[0] = v[0]; n.scale[1] = v[1]; n.scale[2] = v[2]; } else n.scale = v; }
    A.onFrame(function (St) {
      var t = St.time || 0;
      hung.forEach(function (h) { h.node.rot[2] = 0.14 * sin(t * 0.31 + h.ph) + 0.05 * sin(t * 0.73 + h.ph * 2); });
      var f = 1 + 0.07 * sin(t * 7.3) + 0.04 * sin(t * 12.9 + 1), g = 1 / sqrt(f);
      setScale(flame, [g, f, g]); flame.rot[2] = 3 * sin(t * 2.1);
      var w = St.at ? St.at('s11').w : 0, tilt = 7 * (1 - min(1, w)) + 0.4 * sin(t * 0.9) * min(1, w);
      beam.rot[2] = tilt;
      var a = tilt * PI / 180;
      pans[0].pos[0] = scP[0] - 0.145 * cos(a); pans[0].pos[1] = scP[1] + 0.258 - 0.145 * sin(a);
      pans[1].pos[0] = scP[0] + 0.145 * cos(a); pans[1].pos[1] = scP[1] + 0.258 + 0.145 * sin(a);
    });
  });
})();
