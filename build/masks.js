/* artisan-room-objects.js — Cheriyal-style masks for the Artisan Room.
 * Built to artisan-room-contract.md v1. Scope: masks only (set dressing lives in
 * artisan-room-dressing.js). Registers one builder with ArtisanRoom.define.
 *
 * Every mask is a solid sculpted shell: a high-resolution front surface (brow
 * ridge, lids, eyeballs, nose ridge, nostrils, philtrum, crisp lip borders,
 * cheeks, chin), a raw carved inner surface and a rim band of real thickness.
 * Crowns are layered tiers of carved plate with their own relief, lathe-turned
 * finials, ellipsoid jewels in brass bezels, side flaps, ears and earrings.
 * Paint is layered in procedural canvas textures (washes, tonal brush strokes,
 * colour fields, crisp ink contours) — no dots, stipple, particles or noise.
 * Characters are original and generic; nothing here describes a real workshop.
 *
 * API: ArtisanRoomObjects.options.detail (1 = full, ~0.6 for phones; read at mount)
 *      ArtisanRoomObjects.register(AR)  — call if the engine loaded after this file
 *      ArtisanRoomObjects.characters    — ids of the mask-wall characters
 *      ArtisanRoomObjects.legacy        — Terra's earlier renderer-independent props
 */
(function (root) {
  'use strict';
  var PI = Math.PI, TAU = 2 * PI, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, exp = Math.exp,
    abs = Math.abs, pow = Math.pow, mx = Math.max, mn = Math.min, flo = Math.floor, atan2 = Math.atan2;
  var OPT = { detail: 1 };
  var HW = 0.12, HH = 0.15, DOME = 0.055; // face half-width, half-height, dome depth (m)

  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  function g2(dx, dy, sx, sy) { return exp(-dx * dx / (sx * sx) - dy * dy / (sy * sy)); }
  function hx(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, t) { var p = hx(a), q = hx(b); return '#' + p.map(function (v, i) { return ('0' + Math.round(v + (q[i] - v) * t).toString(16)).slice(-2); }).join(''); }
  function ext(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b || {}) o[k] = b[k]; return o; }

  var C = {
    ink: '#1b100a', verm: '#b9301c', vermD: '#7e1d10', turm: '#e3a428', leaf: '#3d7a36', leafD: '#285326',
    indigo: '#26407a', cream: '#f2e6c8', ivory: '#efe4c6', raw: '#a8764a', rawD: '#7d5230', rawL: '#c79a68',
    woodL: '#c59360', woodM: '#a87444', woodD: '#7f5230', paste: '#ede4cc', pasteD: '#ddd1b3', pasteL: '#f6f0e1',
    sketch: '#a5553a', pencil: '#4f4338', cloth: '#e6dcc4', clothD: '#cdbf9f', clothL: '#f0e8d6'
  };

  // ------------------------------------------------------------------ mesh data (renderer independent)
  function MD() { return { positions: [], uvs: [], indices: [] }; }
  function grid(m, nu, nv, f, flip) {
    var b = m.positions.length / 3, i, j, r, a, c;
    for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) { r = f(i / nu, j / nv); m.positions.push(r[0], r[1], r[2]); m.uvs.push(r[3], r[4]); }
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
      a = b + j * (nu + 1) + i; c = a + nu + 1;
      if (flip) m.indices.push(a, c, a + 1, a + 1, c, c + 1); else m.indices.push(a, a + 1, c, a + 1, c + 1, c);
    }
    return m;
  }
  // Solid shell: front surface, back surface (coarser) and a rim band joining their outlines.
  // fn(s,t) -> [x, y, zFront, zBack, u, v] over the unit patch; the patch maps orientation-preserving.
  function shell(nu, nv, fn, backDiv) {
    var bd = backDiv || 1, rim = MD(), ring = [], i, j, k, n;
    var front = grid(MD(), nu, nv, function (s, t) { var q = fn(s, t); return [q[0], q[1], q[2], q[4], q[5]]; });
    var back = grid(MD(), mx(2, Math.round(nu / bd)), mx(2, Math.round(nv / bd)), function (s, t) { var q = fn(s, t); return [q[0], q[1], q[3], q[4], q[5]]; }, true);
    for (i = 0; i < nu; i++) ring.push([i / nu, 0]);
    for (j = 0; j < nv; j++) ring.push([1, j / nv]);
    for (i = nu; i > 0; i--) ring.push([i / nu, 1]);
    for (j = nv; j > 0; j--) ring.push([0, j / nv]);
    n = ring.length;
    ring.forEach(function (st) { var q = fn(st[0], st[1]); rim.positions.push(q[0], q[1], q[2], q[0], q[1], q[3]); rim.uvs.push(q[4], q[5], q[4], q[5]); });
    for (k = 0; k < n; k++) { var p0 = 2 * k, q0 = p0 + 1, p1 = 2 * ((k + 1) % n), q1 = p1 + 1; rim.indices.push(p0, q0, p1, p1, q0, q1); }
    return { front: front, back: back, rim: rim };
  }
  // Square → rounded egg outline (non-singular at the corners, unlike a pure disc map).
  function sq(a, b) { return [a * sqrt(1 - 0.42 * b * b), b * sqrt(1 - 0.42 * a * a)]; }

  // ------------------------------------------------------------------ characters
  var BASE = {
    eye: { cx: 0.4, cy: 0.17, w: 0.26, h: 0.1, p: 0.7, tilt: 0.08, round: 0 },
    brow: { y: 0.42, arch: 0.06, flare: 0.07, knit: 0, w: 0.04, h: 1 },
    nose: { len: 1, wid: 1, hgt: 1 },
    mouth: { y: -0.56, w: 0.25, smile: 0, open: 0, full: 1, th: 1 },
    cheek: 1, chin: 1, muzzle: 0, jaw: 0.22, ears: 1, flaps: 0
  };
  var DEF = {
    hero: { face: '#e4aa32', rim: C.verm, accent: C.leaf, lip: '#c2321d', leaf: C.leaf, crownCol: C.verm, band: C.turm, gem: '#2f8a4a', halo: C.leafD, irisRing: C.turm, must: 1, mark: 'tilak', motif: 'paisley', crown: 'tall', flaps: 1 },
    serene: { face: '#4f8f40', rim: C.turm, accent: C.verm, lip: '#c2321d', leaf: C.turm, crownCol: C.turm, band: C.verm, gem: '#c0281c', irisRing: C.verm, mark: 'namam', motif: 'vine', crown: 'dome', flaps: 1, eye: { h: 0.085, tilt: 0.11, w: 0.27 }, mouth: { smile: 0.35, w: 0.22 } },
    indigo: { face: '#3b5ea6', rim: C.verm, accent: C.turm, lip: '#c2321d', leaf: C.turm, crownCol: C.turm, band: C.leaf, gem: '#c0281c', irisRing: C.turm, mark: 'flame', motif: 'vine', crown: 'fan', flaps: 1, mouth: { smile: 0.6, w: 0.22 } },
    demon: { face: '#c43a20', rim: C.leaf, accent: C.turm, lip: '#5e1208', leaf: C.turm, crownCol: '#2f5d33', band: C.turm, gem: C.turm, irisRing: C.turm, must: 1, mark: 'third', motif: 'flames', crown: 'spikes', horns: 1, fangs: 1, jaw: 0.1, eye: { round: 1, p: 0.45, h: 0.13, w: 0.24, tilt: 0.04 }, brow: { knit: 0.12, flare: 0.12, w: 0.06, arch: 0.03, h: 1.3 }, nose: { wid: 1.25, hgt: 1.1 }, mouth: { open: 0.75, w: 0.3, full: 1.1 }, cheek: 1.2 },
    queen: { face: '#f0c99c', rim: C.verm, accent: C.verm, lip: '#b7281a', leaf: C.verm, crownCol: C.turm, band: C.verm, gem: '#2f8a4a', halo: C.indigo, irisRing: C.indigo, mark: 'diamond', motif: 'petals', crown: 'queen', flaps: 2, chain: 1, noseRing: 1, jaw: 0.3, eye: { w: 0.28, h: 0.09, tilt: 0.13 }, brow: { arch: 0.085, flare: 0.03, w: 0.025 }, nose: { wid: 0.85 }, mouth: { w: 0.19, th: 0.9 } },
    sage: { face: '#eacb98', rim: C.indigo, accent: C.verm, lip: '#a8402a', leaf: C.verm, crownCol: '#e9e4d6', band: C.verm, irisRing: C.indigo, must: 4, mustCol: '#f3efe4', browCol: '#f3efe4', mark: 'lines', motif: 'none', crown: 'sage', beard: 1, bun: 1, eye: { h: 0.065, tilt: 0.02 }, brow: { w: 0.07, arch: 0.04, h: 1.3, flare: 0 }, cheek: 0.8 },
    lion: { face: '#df9628', rim: C.vermD, accent: C.verm, lip: '#7a1a0d', leaf: C.verm, crownCol: '#d88a22', band: C.verm, iris: '#2a3a18', irisRing: C.turm, mark: 'flame', motif: 'stripes', crown: 'lion', mane: 1, lionEars: 1, ears: 0, fangs: 2, eye: { round: 0.7, p: 0.5, h: 0.12, w: 0.23, tilt: 0.12 }, brow: { flare: 0.1, knit: 0.06, w: 0.05 }, nose: { wid: 1.6, hgt: 0.6, len: 0.9 }, mouth: { open: 0.55, w: 0.27, smile: -0.2 }, muzzle: 1, cheek: 1.1 },
    warrior: { face: '#2c3047', rim: C.verm, accent: C.cream, lip: '#b7281a', leaf: C.cream, crownCol: C.verm, band: C.turm, gem: C.turm, irisRing: C.verm, must: 2, mark: 'flame', motif: 'markings', crown: 'turban', plume: 1, eye: { tilt: 0.16, h: 0.1 }, brow: { knit: 0.08, flare: 0.1, w: 0.05 }, jaw: 0.15 },
    jester: { face: '#f2d7a8', rim: C.leaf, accent: C.verm, lip: '#c2321d', leaf: C.verm, crownCol: C.leaf, band: C.turm, gem: C.verm, irisRing: C.leaf, mark: 'crescent', motif: 'swirl', crown: 'jester', eye: { round: 0.4, h: 0.11, tilt: -0.02, p: 0.55 }, brow: { arch: 0.12, y: 0.45, w: 0.035 }, mouth: { smile: 1, w: 0.3, open: 0.35 }, cheek: 1.25 },
    prince: { face: '#e9bd7e', rim: C.leaf, accent: C.verm, lip: '#c2321d', leaf: C.leaf, crownCol: C.leaf, band: C.turm, gem: C.verm, irisRing: C.leaf, must: 3, mark: 'tilak', motif: 'leaf', crown: 'prince', flaps: 1 },
    sun: { face: '#f0b32e', rim: C.verm, accent: C.verm, lip: '#c2321d', leaf: C.verm, crownCol: C.verm, band: C.turm, irisRing: C.verm, mark: 'diamond', motif: 'rays', crown: 'sun', rays: 1, ears: 0, eye: { round: 0.3, h: 0.1, tilt: 0.05 }, mouth: { smile: 0.5, w: 0.23 } }
  };
  var CH = {};
  Object.keys(DEF).forEach(function (id) {
    var d = DEF[id], c = ext(BASE, d);
    ['eye', 'brow', 'nose', 'mouth'].forEach(function (k) { c[k] = ext(BASE[k], d[k]); });
    c.id = id; c.iris = d.iris || C.ink; c.browCol = d.browCol || C.ink;
    c.shade = mix(c.face, '#3a1a0a', 0.17); c.light = mix(c.face, '#fff6dc', 0.17); c.lipD = mix(c.lip, '#2a0a05', 0.25);
    c.halo = d.halo || c.band;
    CH[id] = c;
  });

  // ------------------------------------------------------------------ sculpted face relief
  function eyeUp(e, d) { return mx(0.004, e.h * pow(mx(0, 1 - d * d), e.p)); }
  function eyeQ(e, xo, y) {
    var d = (xo - e.cx) / e.w, dy = y - e.cy - e.tilt * (xo - e.cx), ad = abs(d);
    if (ad >= 0.999) return 1 + (ad - 1) * 5 + abs(dy) / e.h;
    return abs(dy) / ((dy > 0 ? 1 : 0.85) * eyeUp(e, d));
  }
  function browY(b, cc) { return b.y + b.arch * (1 - cc * cc) + b.flare * mx(0, cc) * mx(0, cc) - b.knit * mx(0, -cc); }
  function lipGeo(m, x) {
    var xn = x / m.w, k = mx(0, 1 - xn * xn), ys = m.y + m.smile * 0.06 * xn * xn, o = m.open * 0.03 * sqrt(k);
    var tu = 0.07 * m.th * pow(k, 0.6) * (1 - 0.35 * exp(-pow(x / 0.05, 2))), tl = 0.09 * m.th * pow(k, 0.5);
    return { ys: ys, ui: ys + o, uo: ys + o + tu, li: ys - o, lo: ys - o - tl };
  }
  function lips(c, x, y) {
    var m = c.mouth, xn = x / m.w, L, f, h = 0, t;
    if (abs(xn) >= 1) return 0;
    L = lipGeo(m, x); f = 1 - pow(abs(xn), 8);
    if (y > L.ui && y < L.uo) { t = (y - L.ui) / (L.uo - L.ui); h += (0.011 * (1 - pow(2 * t - 1, 4)) + 0.0016 * exp(-pow((t - 0.9) / 0.09, 2))) * m.full; }
    else if (y < L.li && y > L.lo) { t = (L.li - y) / (L.li - L.lo); h += (0.013 * (1 - pow(2 * t - 1, 4)) + 0.0016 * exp(-pow((t - 0.9) / 0.09, 2))) * m.full; }
    else if (m.open > 0 && y >= L.li && y <= L.ui) h -= 0.011;
    if (!(m.open > 0)) h -= 0.004 * exp(-pow((y - L.ys) / 0.012, 2));
    return h * f;
  }
  function segD(px, py, ax, ay, bx, by) {
    var vx = bx - ax, vy = by - ay, t = cl(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy), 0, 1), dx = px - ax - vx * t, dy = py - ay - vy * t;
    return sqrt(dx * dx + dy * dy);
  }
  // Depth (m, for a 0.30 m face) added to the dome at normalized face point (x, y) in [-1, 1].
  function rel(c, x, y) {
    var e = c.eye, b = c.brow, n = c.nose, m = c.mouth, h = 0, s, xo, q, cc, by, dy, t, tc, en, L;
    h += 0.005 * g2(x, y - 0.6, 0.35, 0.2) - 0.003 * g2(x, y - 0.33, 0.07, 0.05);
    h += 0.009 * c.chin * g2(x, y + 0.85, 0.25, 0.12) + c.muzzle * 0.022 * g2(x, y + 0.42, 0.36, 0.24);
    for (s = -1; s <= 1; s += 2) {
      xo = s * x;
      h += 0.013 * c.cheek * g2(xo - 0.5, y + 0.2, 0.28, 0.25) - 0.004 * g2(xo - 0.8, y - 0.3, 0.12, 0.2);
      cc = (xo - 0.44) / 0.34; by = browY(b, cc);
      h += 0.006 * b.h * g2(xo - 0.42, y - by + 0.04, 0.3, 0.12) + 0.008 * b.h * exp(-pow((y - by) / 0.05, 2) - pow(cc, 6));
      q = eyeQ(e, xo, y); dy = y - e.cy - e.tilt * (xo - e.cx);
      var dn = (xo - e.cx) / e.w, fe = cl(1 - dn * dn, 0, 1), fs = sqrt(fe); // fade relief into the pinched corners
      h += (dy > 0 ? 0.0048 : 0.0028) * exp(-pow((q - 1) / 0.18, 2)) * (0.25 + 0.75 * fs);
      if (dy > 0) h -= 0.0022 * exp(-pow((q - 1.55) / 0.22, 2)) * fs;
      if (q < 1) h -= 0.009 * pow(1 - q * q, 0.75) * fs;
      h += 0.0075 * (1 + e.round) * g2(xo - e.cx, dy, e.w * 0.62, e.h * 0.85);
      h += 0.008 * n.wid * g2(xo - 0.12 * n.wid, y + 0.3 * n.len, 0.06 * n.wid, 0.05) - 0.008 * g2(xo - 0.06 * n.wid, y + 0.335 * n.len, 0.028, 0.018);
      h -= 0.0025 * exp(-pow(segD(xo, y, 0.17 * n.wid, -0.27 * n.len, m.w + 0.03, m.y + 0.02 + m.smile * 0.06) / 0.03, 2));
      L = lipGeo(m, m.w * 0.98);
      h -= 0.003 * g2(xo - m.w - 0.02, y - L.ys, 0.04, 0.04);
      h += 0.0016 * g2(xo - 0.04, y + 0.42, 0.016, 0.045);
    }
    t = (0.36 - y) / (0.62 * n.len); tc = cl(t, 0, 1);
    en = t < 0 ? exp(-pow(t / 0.12, 2)) : t > 1 ? exp(-pow((t - 1) / 0.08, 2)) : 1;
    h += 0.034 * n.hgt * (0.25 + 0.75 * pow(tc, 1.4)) * exp(-abs(x) / ((0.05 + 0.06 * tc) * n.wid) * 1.3) * en;
    h += 0.012 * n.hgt * g2(x, y + 0.24 * n.len, 0.08 * n.wid, 0.07) - 0.0028 * g2(x, y + 0.42, 0.02, 0.045);
    return h + lips(c, x, y);
  }
  // Surface finish of each making stage, as real relief.
  function finishZ(f, x, y) {
    var d, k, fr;
    if (f === 'wood') { d = sqrt(x * x * 1.4 + y * y); return 0.00055 * sin(d * 62 + 1.5 * sin(atan2(y, x) * 3)); }
    if (f === 'cloth') { d = (0.8 * x + 0.6 * y) / 0.16; k = flo(d); fr = d - k; return 0.0022 + 0.0016 * fr + 0.0006 * sin((-0.6 * x + 0.8 * y) * 26 + k * 1.7) * sin(fr * PI); }
    if (f === 'primer') return 0.0048 + 0.0003 * sin(y * 120 + 2 * sin(x * 5));
    if (f === 'coat') return 0.006; // paint coat over primer (layer-section mask only)
    return 0;
  }
  function dome(x, y) { return DOME * sqrt(mx(0.04, 1 - 0.9 * x * x - 0.55 * y * y)); }
  function faceXY(c, x, y) { return [x * HW * (1 + 0.06 * y) * (y < 0 ? 1 - c.jaw * y * y : 1), y * HH]; }
  function fpos(c, x, y, dz, fin) { var P = faceXY(c, x, y); return [P[0], P[1], dome(x, y) + rel(c, x, y) * (fin === 'cloth' ? 0.9 : 1) + finishZ(fin || 'paint', x, y) + (dz || 0)]; }
  // Face shell; s0..s1 trims the patch (used for the layer-section mask); under = back offset for a coat.
  function maskShell(c, fin, res, s0, s1, under) {
    s0 = s0 || 0; s1 = s1 == null ? 1 : s1;
    var nu = mx(4, Math.round(res * (s1 - s0))), feat = fin === 'cloth' ? 0.9 : 1, coat = under != null;
    return shell(nu, res, function (s, t) {
      var q = sq((s0 + s * (s1 - s0)) * 2 - 1, t * 2 - 1), x = q[0], y = q[1], P = faceXY(c, x, y), d = dome(x, y), r = rel(c, x, y) * feat;
      return [P[0], P[1], d + r + finishZ(fin, x, y), coat ? d + r + under : 0.8 * d - 0.007, (x + 1) / 2, (y + 1) / 2];
    }, coat ? 4 : 2);
  }

  // ------------------------------------------------------------------ crowns, ears, flaps, mane, beard
  function lobes(xn, L, sharp) { var v = 0; L.forEach(function (l) { var d = abs(xn - l[0]) / l[1]; if (d < 1) v = mx(v, l[2] * (sharp ? pow(1 - d, sharp) : sqrt(1 - d * d))); }); return v; }
  var PK = {
    peaks5: [[0, 0.3, 0.7], [0.48, 0.22, 0.47], [-0.48, 0.22, 0.47], [0.84, 0.16, 0.24], [-0.84, 0.16, 0.24]],
    peaks3: [[0, 0.36, 0.62], [0.55, 0.3, 0.4], [-0.55, 0.3, 0.4]],
    spikes: [[0, 0.28, 0.72], [0.5, 0.2, 0.52], [-0.5, 0.2, 0.52], [0.86, 0.13, 0.3], [-0.86, 0.13, 0.3]]
  };
  var TOP = {
    scallop: function (x) { return 0.86 + 0.14 * abs(sin(x * PI * 4.5)); },
    jag: function (x) { var f = (x * 4.5 + 100) % 1; return 0.78 + 0.22 * (1 - abs(f * 2 - 1)); },
    peaks5: function (x) { return 0.3 + lobes(x, PK.peaks5, 0.9); },
    peaks3: function (x) { return 0.35 + lobes(x, PK.peaks3, 0.75); },
    spikes: function (x) { return 0.26 + lobes(x, PK.spikes, 1.6); },
    dome: function (x) { return 0.12 + 0.86 * pow(mx(0, 1 - x * x), 0.6); },
    fan: function (x) { return 0.4 + 0.56 * (1 - 0.35 * x * x) * pow(abs(cos(x * PI * 4.5)), 0.45); },
    turban: function (x) { return 0.2 + 0.78 * pow(mx(0, 1 - x * x), 0.45); },
    halo: function (x) { return 0.15 + 0.85 * pow(mx(0, 1 - x * x), 0.5); },
    cap: function (x) { return 0.3 + 0.7 * pow(mx(0, 1 - x * x), 0.5); }
  };
  function tierRel(T, xn, yn, tp) {
    var r = 0, P = PK[T.tn];
    if (P) P.forEach(function (p) { var hgt = 0.3 + p[2]; r += 0.0026 * g2(xn - p[0], yn - (0.3 + (hgt - 0.3) * 0.5), p[1] * 0.32, (hgt - 0.3) * 0.32); });
    if (T.tn === 'dome') r += 0.0013 * pow(cos(xn * PI * 8), 2) * cl(yn * 3, 0, 1);
    if (T.tn === 'fan') r += 0.0018 * pow(cos(xn * PI * 4.5), 2) * yn;
    if (T.tn === 'turban') r += 0.0028 * pow(sin((xn * 1.3 + yn * 1.8) * PI * 2.2), 2);
    if (T.tn === 'halo') r += 0.0011 * pow(cos(atan2(yn, xn) * 12), 2) * cl(yn * 4, 0, 1);
    if (T.tn === 'cap') r += 0.0009 * pow(sin(xn * 40 + yn * 6), 2);
    if (T.kind === 'band') r += 0.0018 * exp(-pow((yn - 0.49) / 0.17, 6));
    return r;
  }
  // z0 is lifted 7 mm so every tier stands proud of the brow mass beneath it.
  function T(kind, tn, w, y0, hgt, z0, o) { o = o || {}; return { kind: kind, tn: tn, top: TOP[tn], w: w, y0: y0, hgt: hgt, z0: z0 + 0.007, bend: o.bend || 0.048, lean: o.lean || 0.015, th: o.th || 0.007 }; }
  function tierShell(Tr, nu) {
    return shell(nu, mx(6, Math.round(nu / 4)), function (s, t) {
      var xn = s * 2 - 1, tp = Tr.top(xn), yn = t * tp, z = Tr.z0 - Tr.bend * xn * xn - Tr.lean * yn;
      var edge = 0.0022 * exp(-pow((tp - yn) * Tr.hgt * HH / 0.0035, 2)) + 0.0018 * exp(-pow(yn * Tr.hgt * HH / 0.003, 2));
      return [xn * Tr.w * HW, (Tr.y0 + yn * Tr.hgt) * HH, z + Tr.th + edge + tierRel(Tr, xn, yn, tp), z, s, yn];
    }, 2);
  }
  function tierPt(Tr, xn, yn, dz) { yn = mn(yn, Tr.top(xn)); return [xn * Tr.w * HW, (Tr.y0 + yn * Tr.hgt) * HH, Tr.z0 - Tr.bend * xn * xn - Tr.lean * yn + Tr.th + tierRel(Tr, xn, yn, 1) + (dz || 0)]; }
  function crownSpec(c) {
    var b = T('band', 'scallop', 1.07, 0.56, 0.19, 0.05);
    switch (c.crown) {
      case 'tall': return { tiers: [b, T('peaks', 'peaks5', 1.0, 0.7, 0.64, 0.044), T('halo', 'halo', 0.84, 0.92, 0.6, 0.03, { bend: 0.04, lean: 0.022 })], finial: 1 };
      case 'dome': return { tiers: [b, T('dome', 'dome', 0.94, 0.68, 0.72, 0.044)], finial: 1 };
      case 'fan': return { tiers: [b, T('fan', 'fan', 1.1, 0.68, 0.62, 0.042)] };
      case 'spikes': return { tiers: [T('band', 'jag', 1.1, 0.56, 0.2, 0.05), T('spikes', 'spikes', 1.02, 0.7, 0.7, 0.043)] };
      case 'queen': return { tiers: [T('band', 'scallop', 1.04, 0.56, 0.17, 0.05), T('peaks', 'peaks3', 0.92, 0.68, 0.6, 0.044), T('halo', 'halo', 0.82, 0.86, 0.58, 0.03, { bend: 0.04, lean: 0.022 })], finial: 1 };
      case 'prince': return { tiers: [b, T('peaks', 'peaks3', 0.98, 0.7, 0.6, 0.044)], finial: 1 };
      case 'turban': return { tiers: [b, T('turban', 'turban', 1.08, 0.66, 0.6, 0.043)], brooch: 1 };
      case 'jester': return { tiers: [T('turban', 'turban', 1.12, 0.52, 0.68, 0.047)], brooch: 1 };
      case 'sage': return { tiers: [T('hair', 'cap', 1.0, 0.5, 0.55, 0.045, { bend: 0.05 })] };
      default: return { tiers: [] };
    }
  }
  function earShell(res) {
    return shell(res, res, function (s, t) {
      var q = sq(s * 2 - 1, t * 2 - 1), r = sqrt(q[0] * q[0] + q[1] * q[1]);
      return [q[0] * 0.027, q[1] * 0.048 - 0.006 * q[0] * q[0], 0.004 + 0.006 * exp(-pow((r - 0.86) / 0.14, 2)) - 0.004 * exp(-r * r / 0.25) - 0.0025 * g2(q[0] + 0.25, q[1] - 0.1, 0.2, 0.3), -0.002, (q[0] + 1) / 2, (q[1] + 1) / 2];
    }, 2);
  }
  function flapShell(fl, fw, res) {
    return shell(mx(6, res >> 1), res, function (s, t) {
      var xn = s * 2 - 1, w = t < 0.35 ? fw * sin(PI / 2 * t / 0.35) : fw * (1 - 0.35 * (t - 0.35) / 0.65);
      var zf = 0.004 - 0.012 * xn * xn + 0.0018 * exp(-pow((abs(xn) - 0.9) / 0.1, 2)) + 0.002 * g2(xn, t - 0.42, 0.3, 0.2);
      return [xn * mx(w, 0.0004), -fl * (1 - t), zf, -0.012 * xn * xn - 0.002, s, t];
    }, 2);
  }
  function maneShell(res, R, kind) {
    return shell(res, res, function (s, t) {
      var q = sq(s * 2 - 1, t * 2 - 1), r = sqrt(q[0] * q[0] + q[1] * q[1]), a = atan2(q[1], q[0]), k;
      if (kind === 'rays') { var f = (a / TAU * 16 + 100.5) % 1; k = 1 + 0.26 * pow(1 - abs(f * 2 - 1), 1.6); }
      else k = 1 + 0.07 * sin(12 * a) + 0.03 * sin(5 * a);
      return [q[0] * HW * R * k, q[1] * HH * R * 0.92 * k + 0.008, 0.004 + 0.016 * (1 - r * r) + (kind === 'rays' ? 0.003 * pow(1 - abs(((a / TAU * 16 + 100.5) % 1) * 2 - 1), 2) * r : 0.004 * pow(cos(12 * a + r * 6), 2) * r), -0.008, (q[0] + 1) / 2, (q[1] + 1) / 2];
    }, 2);
  }
  function beardShell(res) {
    return shell(res, mx(8, res >> 1), function (s, t) {
      var xn = s * 2 - 1, wv = HW * (0.34 + 0.36 * t) * (1 - 0.15 * pow(abs(xn), 3)), yb = -0.19 + 0.012 * cos(xn * PI * 2.5), yt = -0.1 - 0.03 * xn * xn;
      var zf = 0.02 + 0.036 * t - 0.04 * xn * xn + 0.0015 * pow(sin(xn * PI * 9 + t * 2), 2);
      return [xn * wv, yb + (yt - yb) * t, zf, zf - 0.01, s, t];
    }, 2);
  }
  function torus(R, r, n) { var p = []; for (var i = 0; i <= (n || 12); i++) { var a = -PI / 2 + TAU * i / (n || 12); p.push([R + r * cos(a), r * sin(a)]); } return p; }

  // ------------------------------------------------------------------ painting helpers (P from the engine)
  function arc(f, n) { var r = []; for (var i = 0; i <= n; i++) r.push(f(i / n)); return r; }
  function ell(cx, cy, rx, ry, n, a0, a1) { a0 = a0 || 0; a1 = a1 == null ? TAU : a1; return arc(function (t) { var a = a0 + (a1 - a0) * t; return [cx + rx * cos(a), cy + ry * sin(a)]; }, n || 24); }
  function tear(cx, cy, rx, ry, rot, n) { var c = cos(rot || 0), s = sin(rot || 0); return arc(function (t) { var a = TAU * t, px = rx * sin(a) * sin(a / 2), py = ry * cos(a); return [cx + px * c - py * s, cy + px * s + py * c]; }, n || 22); }
  function rect(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
  function pen(P, f) {
    function m(p) { return p.map(f); }
    return {
      fill: function (p, c) { P.fill(m(p), c); },
      ink: function (p, w, c) { P.ink(m(p), w, c); },
      line: function (p, w, c) { P.stroke(m(p), w, c || C.ink); },
      shape: function (p, c, w) { P.fill(m(p), c); P.ink(m(p), w || 0.006); }
    };
  }
  function FACE(p) { return [(p[0] + 1) / 2, (p[1] + 1) / 2]; }
  function UV(p) { return p; }
  function sx(p, s) { return p.map(function (q) { return [q[0] * s, q[1]]; }); }
  function both(fn) { fn(function (p) { return p; }, 1); fn(function (p) { return sx(p, -1); }, -1); }
  function bound(k, n) {
    var r = [], i; n = n || 24;
    for (i = 0; i < n; i++) r.push(sq(-1 + 2 * i / n, -1));
    for (i = 0; i < n; i++) r.push(sq(1, -1 + 2 * i / n));
    for (i = 0; i < n; i++) r.push(sq(1 - 2 * i / n, 1));
    for (i = 0; i < n; i++) r.push(sq(-1, 1 - 2 * i / n));
    return r.map(function (p) { return [p[0] * k, p[1] * k]; });
  }
  function eyePts(e, n) {
    var r = [], i, d; n = n || 20;
    for (i = 0; i <= n; i++) { d = -1 + 2 * i / n; r.push([e.cx + d * e.w, e.cy + e.tilt * d * e.w + eyeUp(e, d)]); }
    for (i = n - 1; i > 0; i--) { d = -1 + 2 * i / n; r.push([e.cx + d * e.w, e.cy + e.tilt * d * e.w - 0.85 * eyeUp(e, d)]); }
    return r;
  }
  function eyeArc(e, k, off, a, b) { return arc(function (t) { var d = a + (b - a) * t; return [e.cx + d * e.w, e.cy + e.tilt * d * e.w + k * eyeUp(e, d) + off]; }, 14); }
  function browShape(b, n) {
    var top = [], bot = [], i;
    for (i = 0; i <= n; i++) {
      var cc = -1 + 2 * i / n, xo = 0.44 + 0.34 * cc, y = browY(b, cc), th = b.w * pow(sin(PI * (0.08 + 0.84 * i / n)), 0.6) * (1 - 0.35 * i / n);
      top.push([xo, y + th * 0.6]); bot.push([xo, y - th * 0.4]);
    }
    return top.concat(bot.reverse());
  }
  function lipPolys(m, n) {
    var up = [], ui = [], lo = [], li = [], i, x, L;
    for (i = 0; i <= n; i++) { x = m.w * (-0.985 + 1.97 * i / n); L = lipGeo(m, x); up.push([x, L.uo]); ui.push([x, L.ui]); lo.push([x, L.lo]); li.push([x, L.li]); }
    return { upper: up.concat(ui.slice().reverse()), lower: li.concat(lo.slice().reverse()), seam: ui, low: li, cav: ui.concat(li.slice().reverse()) };
  }
  var MUST = {
    1: [[0.02, -0.44], [0.1, -0.455], [0.19, -0.465], [0.28, -0.45], [0.35, -0.41], [0.385, -0.35], [0.37, -0.3], [0.33, -0.29], [0.31, -0.32]],
    2: [[0.02, -0.43], [0.14, -0.45], [0.27, -0.47], [0.38, -0.5], [0.47, -0.56]],
    3: [[0.03, -0.43], [0.1, -0.44], [0.18, -0.445], [0.24, -0.43]],
    4: [[0.02, -0.43], [0.15, -0.46], [0.25, -0.53], [0.3, -0.65], [0.31, -0.78]]
  };

  // Forehead marks
  function mark(F, c) {
    var k = c.mark;
    if (k === 'tilak' || k === 'namam') {
      var U = [[-0.1, 0.68], [-0.06, 0.4], [0, 0.33], [0.06, 0.4], [0.1, 0.68], [0.05, 0.68], [0.025, 0.45], [-0.025, 0.45], [-0.05, 0.68]];
      if (k === 'namam') U = U.map(function (p) { return [p[0] * 1.5, p[1]]; });
      F.shape(U, C.cream, 0.006); F.line([[0, 0.66], [0, 0.46]], 0.022, C.verm);
      if (k === 'namam') F.shape([[-0.035, 0.37], [0.035, 0.37], [0, 0.3]], C.turm, 0.004);
    } else if (k === 'crescent') {
      F.shape(ell(0, 0.55, 0.11, 0.08, 18, PI * 1.05, PI * 1.95).concat(ell(0, 0.585, 0.08, 0.05, 14, PI * 1.9, PI * 1.1)), C.cream, 0.005);
    } else if (k === 'diamond') {
      F.shape([[0, 0.66], [0.06, 0.53], [0, 0.4], [-0.06, 0.53]], C.verm, 0.006);
      F.shape([[0, 0.6], [0.025, 0.53], [0, 0.46], [-0.025, 0.53]], C.turm, 0.003);
    } else if (k === 'third') {
      var E = arc(function (t) { var a = TAU * t; return [0.05 * sin(a) * pow(abs(sin(a)), 0.4), 0.54 + 0.1 * cos(a)]; }, 28);
      F.shape(E, C.cream, 0.006); F.fill(ell(0, 0.54, 0.025, 0.045, 14), C.verm); F.fill(ell(0, 0.54, 0.012, 0.024, 10), C.ink);
    } else if (k === 'flame') {
      F.shape(tear(0, 0.53, 0.07, 0.13, 0), C.turm, 0.006); F.fill(tear(0, 0.51, 0.035, 0.07, 0), C.verm);
    } else if (k === 'lines') {
      [0.48, 0.56, 0.64].forEach(function (y) { F.line([[-0.32, y - 0.02], [0, y + 0.006], [0.32, y - 0.02]], 0.022, C.pasteL); });
      F.shape([[0, 0.6], [0.03, 0.56], [0, 0.52], [-0.03, 0.56]], C.verm, 0.003);
    }
  }
  // Cheek ornament / special face markings
  function motif(F, c) {
    var k = c.motif;
    both(function (S) {
      if (k === 'paisley' || k === 'leaf') {
        F.shape(S(tear(0.56, -0.17, 0.11, 0.12, -0.5)), c.leaf, 0.006);
        F.line(S(tear(0.56, -0.17, 0.06, 0.07, -0.5)), 0.007, C.cream);
        F.fill(S(tear(0.555, -0.19, 0.03, 0.035, -0.5)), k === 'leaf' ? C.turm : C.verm);
        if (k === 'paisley') F.line(S(arc(function (t) { return [0.64 + 0.1 * t, -0.02 + 0.16 * t + 0.03 * sin(t * PI)]; }, 6)), 0.008, c.leaf);
      } else if (k === 'vine') {
        var V = arc(function (t) { var a = 2.6 * t; return [0.78 - 0.32 * t + 0.05 * cos(a * 3), 0.12 - 0.42 * t + 0.04 * sin(a * 3)]; }, 16);
        F.line(S(V), 0.018, c.leaf); F.line(S(V), 0.004, C.ink);
        [0.25, 0.5, 0.75].forEach(function (t, i) { var p = V[Math.round(t * 16)]; F.shape(S(tear(p[0] + 0.035, p[1] + 0.01, 0.025, 0.045, -1 - i * 0.4)), c.leaf, 0.003); });
        F.line(S(ell(0.47, -0.31, 0.04, 0.04, 12, 0, PI * 1.6)), 0.01, c.accent);
      } else if (k === 'petals') {
        for (var i = 0; i < 3; i++) F.shape(S(tear(0.5 + 0.05 * cos(i * 2.1), -0.15 + 0.05 * sin(i * 2.1), 0.03, 0.05, i * 2.1 - PI / 2)), c.leaf, 0.003);
        F.fill(S(ell(0.5, -0.15, 0.02, 0.02, 10)), C.turm);
      } else if (k === 'flames') {
        F.shape(S(tear(0.6, -0.12, 0.09, 0.17, -0.25)), C.turm, 0.005);
        F.fill(S(tear(0.6, -0.14, 0.05, 0.1, -0.25)), c.leaf === C.turm ? C.verm : c.leaf);
        F.line(S(arc(function (t) { return [0.25 + 0.5 * t, 0.62 + 0.18 * t * t]; }, 8)), 0.02, C.ink);
      } else if (k === 'stripes') {
        [[0.78, 0.25], [0.84, 0.0], [0.8, -0.28]].forEach(function (p, i) { F.line(S([[p[0], p[1]], [p[0] - 0.14, p[1] - 0.02 - i * 0.02], [p[0] - 0.24, p[1] - 0.06 - i * 0.03]]), 0.03, C.ink); F.line(S([[p[0] - 0.02, p[1] + 0.05], [p[0] - 0.16, p[1] + 0.03]]), 0.012, C.verm); });
        [[0.12, 0.78], [0.3, 0.72]].forEach(function (p) { F.line(S([[p[0], p[1]], [p[0] + 0.02, p[1] - 0.14]]), 0.025, C.ink); });
        F.shape(S(ell(0.14, -0.43, 0.15, 0.11, 22)), C.cream, 0.005);
        for (var j = 0; j < 3; j++) F.line(S([[0.24, -0.4 + j * 0.04], [0.42, -0.36 + j * 0.06], [0.58, -0.36 + j * 0.09]]), 0.005, C.ink);
      } else if (k === 'markings') {
        F.line(S([[0.72, 0.05], [0.5, -0.12], [0.72, -0.3]]), 0.035, C.cream);
        F.line(S([[0.75, 0.05], [0.53, -0.12], [0.75, -0.3]]), 0.008, C.verm);
        F.line(S([[0.3, 0.72], [0.12, 0.62]]), 0.03, C.cream);
      } else if (k === 'swirl') {
        F.line(S(arc(function (t) { var a = t * TAU * 1.6, r = 0.11 * (1 - t * 0.8); return [0.52 + r * cos(a), -0.24 + r * sin(a)]; }, 30)), 0.02, c.leaf);
        F.line(S(arc(function (t) { return [0.2 + 0.08 * t, 0.3 - 0.06 * t]; }, 3)), 0.012, c.leaf);
      } else if (k === 'rays') {
        F.line(S(arc(function (t) { return [0.5 + 0.18 * cos(PI * (0.2 + t)), -0.2 + 0.18 * sin(PI * (0.2 + t))]; }, 10)), 0.016, c.leaf);
      }
    });
  }
  function rimOrnament(F, c) {
    var pts = bound(0.962, 7), n = pts.length;
    pts.forEach(function (p, i) {
      var q = pts[(i + 1) % n], a = atan2(q[1] - p[1], q[0] - p[0]) - PI / 2;
      F.shape(tear(p[0], p[1], 0.016, 0.026, a), i % 2 ? c.accent : C.cream, 0.0025);
    });
  }

  // Hand-painted face, layered: rim colour → face field → tonal modelling → ornament → features → ink.
  function facePaint(c) {
    return function (ctx, w, h, P) {
      var F = pen(P, FACE), e = c.eye, m = c.mouth, L = lipPolys(m, 28), n = c.nose;
      P.wash(c.rim, 0.04);
      F.fill(bound(0.925), c.face);
      // tonal modelling in two glazes: a wide half-tint, then a narrower full tint inside it
      function glaze(p, wd, col) { F.line(p, wd * 1.6, mix(c.face, col, 0.5)); F.line(p, wd * 0.8, col); }
      both(function (S) {
        glaze(S(arc(function (t) { return [0.62 + 0.24 * t, 0.36 - 0.98 * t]; }, 8)), 0.08, c.shade);
        glaze(S(arc(function (t) { return [0.16 + 0.62 * t, 0.31 + 0.05 * sin(PI * t)]; }, 8)), 0.035, c.shade);
        glaze(S(arc(function (t) { return [0.08 + 0.1 * t, -0.27 - 0.26 * t]; }, 5)), 0.03, c.shade);
        glaze(S(arc(function (t) { return [0.34 + 0.3 * t, -0.04 - 0.14 * t]; }, 6)), 0.055, c.light);
        glaze(S(arc(function (t) { return [0.55 + 0.2 * t, 0.62 - 0.1 * t]; }, 4)), 0.04, c.light);
      });
      glaze([[0, 0.88], [0, 0.42]], 0.06, c.light);
      glaze([[-0.25, -0.86], [0, -0.9], [0.25, -0.86]], 0.04, c.light);
      rimOrnament(F, c);
      F.line(bound(0.985, 18), 0.008, mix(c.rim, C.ink, 0.5));
      mark(F, c); motif(F, c);
      both(function (S) { // eyes
        var E = eyePts(e, 22), icx = e.cx - 0.02, icy = e.cy - 0.02 * e.tilt - 0.005, ir = e.h * (0.72 + 0.28 * e.round);
        F.fill(S(E), C.cream);
        F.line(S(eyeArc(e, 0.72, 0, -0.85, 0.85)), 0.018, mix(C.cream, c.shade, 0.45));
        F.fill(S(ell(icx, icy, ir * 0.8, ir, 24)), c.iris);
        F.line(S(ell(icx, icy, ir * 0.58, ir * 0.72, 24)), 0.007, c.irisRing);
        F.fill(S(ell(icx, icy, ir * 0.36, ir * 0.45, 16)), C.ink);
        F.line(S(arc(function (t) { var a = 1.9 + 0.9 * t; return [icx + ir * 0.52 * cos(a), icy + ir * 0.64 * sin(a)]; }, 5)), 0.006, C.cream);
        F.ink(S(E), 0.01);
        F.line(S(eyeArc(e, 1, 0.006, -1, 1)), 0.017);
        F.line(S([[e.cx + e.w * 0.95, e.cy + e.tilt * e.w * 0.95 + 0.005], [e.cx + e.w * 1.25, e.cy + e.tilt * e.w + 0.04], [e.cx + e.w * 1.55, e.cy + e.tilt * e.w + 0.1]]), 0.018);
        F.line(S(eyeArc(e, -0.85, -0.024, -0.85, 0.85)), 0.007, c.accent);
        F.line(S(eyeArc(e, 1.5, 0.03, -0.9, 0.9)), 0.005);
      });
      both(function (S) { // brows
        var B = browShape(c.brow, 20);
        F.fill(S(B), c.browCol);
        if (c.browCol !== C.ink) { F.ink(S(B), 0.004, mix(c.browCol, C.ink, 0.45)); for (var i = 0; i < 7; i++) { var cc = -0.9 + 0.3 * i, xo = 0.44 + 0.34 * cc, y = browY(c.brow, cc); F.line(S([[xo - 0.03, y - 0.02], [xo + 0.04, y + 0.03]]), 0.006, '#b8b0a0'); } }
        F.line(S(arc(function (t) { var cc = -0.9 + 1.8 * t; return [0.44 + 0.34 * cc, browY(c.brow, cc) + c.brow.w * 0.6 + 0.03]; }, 12)), 0.009, c.accent);
      });
      both(function (S) { // nose
        F.line(S(arc(function (t) { return [0.04 * n.wid + 0.035 * n.wid * t, 0.33 - 0.55 * n.len * t]; }, 6)), 0.007);
        F.line(S(arc(function (t) { var a = 1.9 - 3.4 * t; return [0.12 * n.wid + 0.06 * n.wid * cos(a), -0.3 * n.len + 0.05 * sin(a)]; }, 10)), 0.009);
        F.fill(S(ell(0.06 * n.wid, -0.335 * n.len, 0.03, 0.017, 12)), mix(c.shade, C.ink, 0.65));
      });
      F.line([[0, 0.14], [0, -0.17 * n.len]], 0.013, mix(c.light, '#ffffff', 0.3));
      if (m.open > 0) { // mouth interior and teeth
        F.fill(L.cav, '#3a0c07');
        F.fill(L.seam.concat(L.seam.slice().reverse().map(function (p) { return [p[0], p[1] - 0.022]; })), C.ivory);
        F.fill(L.low.concat(L.low.slice().reverse().map(function (p) { return [p[0], p[1] + 0.016]; })), C.ivory);
        F.line(arc(function (t) { return [m.w * (-0.5 + t), lipGeo(m, m.w * (-0.5 + t)).li + 0.025]; }, 8), 0.03, '#8e2a1c');
      }
      F.fill(L.upper, c.lipD); F.fill(L.lower, c.lip);
      F.line(arc(function (t) { var x = m.w * (-0.55 + 1.1 * t); return [x, lipGeo(m, x).lo + 0.035]; }, 8), 0.013, mix(c.lip, '#ffffff', 0.35));
      F.line(arc(function (t) { var x = m.w * (-0.5 + t); return [x, lipGeo(m, x).uo - 0.018]; }, 8), 0.006, mix(c.lipD, '#ffffff', 0.25));
      F.ink(L.upper, 0.007); F.ink(L.lower, 0.007);
      F.line(L.seam, m.open > 0 ? 0.006 : 0.011);
      if (c.must) both(function (S) { F.line(S(MUST[c.must]), c.must === 3 ? 0.02 : 0.034, c.mustCol || C.ink); });
      F.line(arc(function (t) { var a = PI * (1.15 + 0.7 * t); return [0.17 * cos(a), -0.8 + 0.07 * sin(a)]; }, 10), 0.022, c.leaf);
      F.ink(bound(0.925), 0.008);
    };
  }
  // Making-stage surfaces (same character, earlier states)
  function sketchLines(F, c, col, w, side) {
    var e = c.eye, L = lipPolys(c.mouth, 20);
    var S = side ? function (p) { return p; } : null;
    (side ? [S] : [function (p) { return p; }, function (p) { return sx(p, -1); }]).forEach(function (S) {
      F.ink(S(eyePts(e, 16)), w, col);
      F.ink(S(ell(e.cx - 0.02, e.cy, e.h * 0.55, e.h * 0.7, 14)), w * 0.8, col);
      F.line(S(browShape(c.brow, 12).slice(0, 13)), w, col);
      F.line(S(arc(function (t) { var a = 1.9 - 3.4 * t; return [0.12 * c.nose.wid + 0.06 * cos(a), -0.3 * c.nose.len + 0.05 * sin(a)]; }, 8)), w, col);
      if (c.must) F.line(S(MUST[c.must]), w, col);
      F.ink(S(tear(0.56, -0.17, 0.11, 0.12, -0.5)), w * 0.8, col);
    });
    if (!side) { F.ink(L.upper, w, col); F.ink(L.lower, w, col); F.ink(bound(0.925), w, col); }
  }
  function stagePaint(c, fin, flat) {
    return function (ctx, w, h, P) {
      var F = pen(P, flat ? UV : FACE), i, k;
      if (fin === 'wood') {
        P.wash(C.woodL, 0.08);
        if (flat) { for (i = 0; i < 12; i++) F.line(arc(function (t) { return [t, (i + 0.5) / 12 + 0.02 * sin(t * 5 + i)]; }, 8), 0.006, i % 2 ? C.woodM : '#d2a46f'); return; }
        for (i = 0; i < 12; i++) F.line(ell(0.02, -0.06, 0.06 + i * 0.085, 0.16 + i * 0.15, 56), 0.006 + (i % 3) * 0.003, i % 2 ? C.woodM : '#d6a873');
        for (i = 0; i < 6; i++) both(function (S) { F.line(S(arc(function (t) { return [0.74 + 0.045 * i + 0.02 * sin(t * 7 + i), -1 + 2 * t]; }, 10)), 0.004, C.woodM); });
        F.line(bound(0.97, 18), 0.012, C.woodD);
        sketchLines(F, c, C.pencil, 0.003);
      } else if (fin === 'cloth') {
        P.wash(C.cloth, 0.05);
        var a = [0.8, 0.6], tg = [-0.6, 0.8], W = flat ? 0.08 : 0.16, cv = function (p) { return p; };
        for (k = -20; k <= 20; k++) {
          var o0 = k * W, o1 = (k + 1) * W, Q = [[a[0] * o0 - 3 * tg[0], a[1] * o0 - 3 * tg[1]], [a[0] * o0 + 3 * tg[0], a[1] * o0 + 3 * tg[1]], [a[0] * o1 + 3 * tg[0], a[1] * o1 + 3 * tg[1]], [a[0] * o1 - 3 * tg[0], a[1] * o1 - 3 * tg[1]]].map(cv);
          F.fill(Q, [C.clothL, C.cloth, '#e9dcc0'][(k + 30) % 3]);
          for (i = 1; i < 4; i++) { var oo = o0 + W * i / 4; F.line([[a[0] * oo - 3 * tg[0], a[1] * oo - 3 * tg[1]], [a[0] * oo + 3 * tg[0], a[1] * oo + 3 * tg[1]]], 0.0022, '#ddd0b2'); }
          F.line([[a[0] * o0 - 3 * tg[0], a[1] * o0 - 3 * tg[1]], [a[0] * o0 + 3 * tg[0], a[1] * o0 + 3 * tg[1]]], 0.007, '#b5a47e');
          F.line([[a[0] * (o0 + 0.012) - 3 * tg[0], a[1] * (o0 + 0.012) - 3 * tg[1]], [a[0] * (o0 + 0.012) + 3 * tg[0], a[1] * (o0 + 0.012) + 3 * tg[1]]], 0.004, '#f7f1e3');
        }
        for (i = 0; i < 5; i++) F.line(arc(function (t) { return [-0.7 + 0.35 * i + 0.1 * t, 0.6 - 0.3 * i + 0.25 * sin(t * 3)]; }, 5), 0.05, '#d9caa3');
      } else { // primer: chalky tamarind-seed paste coat + red-ochre underdrawing
        P.wash(C.paste, 0.04);
        for (i = 0; i < 16; i++) F.line(arc(function (t) { return [-1 + 2 * t, -0.95 + i * 0.125 + 0.05 * sin(PI * t + i)]; }, 8), 0.06, i % 3 === 0 ? C.pasteD : i % 3 === 1 ? C.pasteL : '#e7dcc1');
        if (flat) { F.line(arc(function (t) { return [t, 0.5 + 0.2 * sin(t * PI * 5)]; }, 20), 0.004, C.sketch); return; }
        sketchLines(F, c, C.sketch, 0.0035);
        mark(pen({ fill: function () { }, ink: function (p, wd) { P.ink(p, 0.003, C.sketch); }, stroke: function (p) { P.stroke(p, 0.003, C.sketch); } }, FACE), c);
      }
    };
  }
  // Half-painted: left of the face finished, right still primed with underdrawing and colour trials.
  function halfPaint(c) {
    var full = facePaint(c);
    return function (ctx, w, h, P) {
      var F = pen(P, FACE), i;
      full(ctx, w, h, P);
      F.fill(rect(0.13, -1.2, 1.2, 1.2), C.paste);
      for (i = 0; i < 13; i++) F.line([[0.13, -1 + i * 0.16], [0.165 + 0.02 * sin(i * 2.3), -0.94 + i * 0.16], [0.135, -0.88 + i * 0.16]], 0.03, C.paste);
      for (i = 0; i < 13; i++) F.line(arc(function (t) { return [0.18 + 0.8 * t, -0.95 + i * 0.15 + 0.04 * sin(PI * t + i)]; }, 6), 0.05, i % 2 ? C.pasteD : C.pasteL);
      sketchLines(F, c, C.sketch, 0.0035, 1);
      F.line(arc(function (t) { return [0.4 + 0.25 * t, 0.62 - 0.08 * t]; }, 5), 0.05, c.face);
      F.line(arc(function (t) { return [0.5 + 0.12 * t, -0.07 - 0.2 * t]; }, 5), 0.06, c.face);
      F.fill(tear(0.56, -0.17, 0.06, 0.065, -0.5), c.leaf);
      F.line([[0.14, -0.52], [0.22, -0.54]], 0.03, c.lip);
      F.line(bound(0.925).filter(function (p) { return p[0] > 0.2; }), 0.004, C.sketch);
    };
  }
  function backPaint(ctx, w, h, P) {
    var F = pen(P, FACE), i;
    P.wash(C.raw, 0.06);
    for (i = 0; i < 11; i++) F.line(ell(0, -0.02, 0.08 + 0.085 * i, 0.1 + 0.088 * i, 48, 0.2 + i * 0.4, 0.2 + i * 0.4 + 5.2), 0.03, i % 2 ? C.rawD : C.rawL);
    F.line(bound(0.97, 18), 0.03, C.rawD);
  }
  function tierPaint(c, Tr) {
    return function (ctx, w, h, P) {
      var F = pen(P, UV), top = Tr.top, i, n, k = Tr.kind;
      var inset = function (d) { return arc(function (t) { return [t, mx(0.02, top(2 * t - 1) - d)]; }, 90); };
      if (k === 'band') {
        P.wash(c.band, 0.05);
        F.fill(rect(0, 0.3, 1, 0.68), c.crownCol);
        for (i = 0; i < 18; i++) F.line(arc(function (t) { return [(i + t) / 18, 0.12 + 0.12 * sin(PI * t)]; }, 6), 0.006, c.crownCol);
        n = 9; for (i = 0; i < n; i++) { var u = (i + 0.5) / n; F.shape([[u - 0.028, 0.49], [u, 0.64], [u + 0.028, 0.49], [u, 0.34]], i % 2 ? C.cream : c.gem || c.leaf, 0.0035); }
        F.line([[0, 0.3], [1, 0.3]], 0.008); F.line([[0, 0.68], [1, 0.68]], 0.008);
        F.line(inset(0.1), 0.007, C.cream);
        F.line([[0, 0.05], [1, 0.05]], 0.012);
      } else if (k === 'peaks' || k === 'spikes') {
        P.wash(k === 'spikes' ? C.vermD : c.crownCol, 0.05);
        F.fill(rect(0, 0, 1, 0.24), c.band);
        for (i = 0; i < 12; i++) F.line(arc(function (t) { return [(i + t) / 12, 0.04 + 0.14 * sin(PI * t)]; }, 6), 0.006, k === 'spikes' ? C.verm : c.crownCol);
        F.line([[0, 0.24], [1, 0.24]], 0.008);
        PK[Tr.tn].forEach(function (p, j) {
          var hgt = 0.3 + p[2], cx = (p[0] + 1) / 2, cy = 0.3 + (hgt - 0.3) * 0.5, rx = p[1] * 0.26, ry = (hgt - 0.3) * 0.34;
          F.shape(tear(cx, cy, rx, ry, 0), k === 'spikes' ? C.turm : j % 2 ? c.leaf : c.band, 0.004);
          F.line(tear(cx, cy - ry * 0.05, rx * 0.55, ry * 0.6, 0), 0.006, k === 'spikes' ? C.verm : C.cream);
          F.fill(tear(cx, cy - ry * 0.12, rx * 0.25, ry * 0.3, 0), k === 'spikes' ? c.crownCol : C.verm);
        });
        F.line(inset(0.06), 0.007, C.cream);
      } else if (k === 'halo') {
        P.wash(c.halo, 0.05);
        for (i = 0; i < 25; i++) { var a = PI * (i + 0.5) / 25; F.line([[0.5 + 0.08 * cos(a), 0.1 * sin(a)], [0.5 + 0.5 * cos(a), 0.95 * sin(a)]], 0.012, i % 2 ? c.band : C.cream); }
        F.line(inset(0.08), 0.01, c.band);
      } else if (k === 'dome') {
        P.wash(c.crownCol, 0.05);
        for (i = 0; i <= 16; i++) F.line([[i / 16, 0.05], [i / 16, top(2 * i / 16 - 1) - 0.05]], 0.009, i % 2 ? c.band : C.cream);
        F.fill(rect(0, 0.22, 1, 0.3), c.band); F.line([[0, 0.22], [1, 0.22]], 0.006); F.line([[0, 0.3], [1, 0.3]], 0.006);
        F.fill(rect(0, 0.55, 1, 0.6), C.leaf); F.line([[0, 0.55], [1, 0.55]], 0.005); F.line([[0, 0.6], [1, 0.6]], 0.005);
        for (i = 0; i < 7; i++) F.shape(tear(0.5 + 0.1 * cos(PI * (i + 0.5) / 7), 0.8 + 0.12 * sin(PI * (i + 0.5) / 7), 0.03, 0.08, PI * (i + 0.5) / 7 - PI / 2), c.band, 0.003);
      } else if (k === 'fan') {
        P.wash(c.crownCol, 0.05);
        for (i = -4; i <= 4; i++) { var u2 = (i * 2 / 9 + 1) / 2; F.line([[u2, 0.32], [u2, top(i * 2 / 9) - 0.08]], 0.06, [C.verm, C.leaf, C.indigo][(i + 9) % 3]); F.line([[u2, 0.36], [u2, top(i * 2 / 9) - 0.12]], 0.006, C.cream); F.ink(ell(u2, top(i * 2 / 9) - 0.12, 0.018, 0.05, 12), 0.004); }
        F.fill(rect(0, 0, 1, 0.3), c.band); F.line([[0, 0.3], [1, 0.3]], 0.008);
      } else if (k === 'turban') {
        P.wash(c.crownCol, 0.05);
        // wrap stripes follow the relief ridges: xn*1.3 + yn*1.8 = const  (xn = 2u-1)
        var wrap = function (k0, wd, col) { var x0 = ((k0 / 2.2) / 1.3 + 1) / 2; F.line([[x0, 0], [x0 - 1.8 / 2.6 * 1.1, 1.1]], wd, col); };
        for (i = -6; i < 12; i++) { wrap(i, 0.035, i % 2 ? c.band : mix(c.crownCol, '#ffffff', 0.18)); wrap(i + 0.5, 0.004, mix(c.crownCol, C.ink, 0.5)); }
        F.fill(rect(0, 0, 1, 0.14), c.band); F.line([[0, 0.14], [1, 0.14]], 0.007);
      } else if (k === 'hair') {
        P.wash(c.crownCol, 0.04);
        for (i = 0; i < 26; i++) { var u3 = i / 25; F.line([[0.5 + (u3 - 0.5) * 0.15, top(0) - 0.02], [0.5 + (u3 - 0.5) * 0.7, 0.6], [u3, 0.03]], 0.006, i % 2 ? '#bdb6a6' : '#d6d0c2'); }
      }
      F.line(inset(0.014), 0.022);
      F.line([[0.004, 0], [0.004, top(-1)]], 0.02); F.line([[0.996, 0], [0.996, top(1)]], 0.02);
    };
  }
  function earPaint(c, inner) {
    return function (ctx, w, h, P) {
      var F = pen(P, FACE);
      P.wash(c.face, 0.04);
      F.fill(bound(0.72), inner || c.shade);
      F.line(arc(function (t) { var a = 1.4 + 3.6 * t, r = 0.5 - 0.25 * t; return [r * cos(a) + 0.1, r * sin(a)]; }, 12), 0.04, c.accent);
      F.ink(bound(0.72), 0.02); F.ink(bound(0.96), 0.04);
    };
  }
  function flapPaint(c) {
    return function (ctx, w, h, P) {
      var F = pen(P, UV);
      P.wash(c.band, 0.04);
      F.shape(tear(0.5, 0.45, 0.32, 0.34, 0), c.crownCol, 0.012);
      F.shape(tear(0.5, 0.42, 0.15, 0.18, 0), c.leaf, 0.008);
      F.line(tear(0.5, 0.44, 0.24, 0.27, 0), 0.01, C.cream);
      for (var i = 0; i < 6; i++) F.line([[0.08, 0.12 + i * 0.15], [0.16, 0.18 + i * 0.15]], 0.02, c.crownCol);
      F.line([[0.02, 0], [0.02, 1]], 0.06); F.line([[0.98, 0], [0.98, 1]], 0.06); F.line([[0, 0.985], [1, 0.985]], 0.04);
    };
  }
  function manePaint(c, kind) {
    return function (ctx, w, h, P) {
      var F = pen(P, FACE), i;
      P.wash(kind === 'rays' ? C.turm : c.crownCol, 0.05);
      for (i = 0; i < 48; i++) {
        var a = TAU * i / 48, r0 = 0.6, r1 = 1.02;
        if (kind === 'rays') { if (i % 3) continue; F.shape([[r0 * cos(a - 0.09), r0 * sin(a - 0.09)], [r1 * cos(a + 0.065), r1 * sin(a + 0.065)], [r0 * cos(a + 0.2), r0 * sin(a + 0.2)]], (i / 3) % 2 ? C.verm : C.cream, 0.004); }
        else F.line([[r0 * cos(a), r0 * sin(a)], [0.82 * cos(a + 0.06), 0.82 * sin(a + 0.06)], [r1 * cos(a + 0.02), r1 * sin(a + 0.02)]], 0.022, i % 2 ? '#a85c14' : '#efb24a');
      }
      F.line(ell(0, 0, 0.66, 0.66, 48), 0.02, kind === 'rays' ? C.verm : C.vermD);
    };
  }
  function beardPaint(ctx, w, h, P) {
    var F = pen(P, UV), i;
    P.wash('#efe9dc', 0.04);
    for (i = 0; i < 30; i++) { var u = (i + 0.5) / 30; F.line([[u, 1], [u + 0.03 * sin(i), 0.6], [u + 0.05 * sin(i * 1.7), 0.1]], 0.008, i % 2 ? '#c9c2b2' : '#fbf8f0'); }
    F.line([[0.01, 0], [0.01, 1]], 0.03); F.line([[0.99, 0], [0.99, 1]], 0.03); F.line([[0, 0.01], [1, 0.01]], 0.03);
  }

  // ------------------------------------------------------------------ scene builder
  function build(A) {
    var MC = {}, G = {}, det = cl(OPT.detail || 1, 0.3, 1.5), made = [];
    function M(key, o) { return MC[key] || (MC[key] = A.mat(o)); }
    function ts(n) { return mx(128, Math.round(n * (det < 0.8 ? 0.5 : 1))); }
    var K = {
      back: function () { return M('back', { color: '#ffffff', rough: 0.88, outline: 0.0022, texSize: ts(512), paint: backPaint }); },
      brass: function () { return M('brass', { color: '#c49a45', rough: 0.3, metal: 0.85, outline: 0.0012 }); },
      ivory: function () { return M('ivory', { color: C.ivory, rough: 0.35, outline: 0.0015 }); },
      gem: function (col) { return M('gem' + col, { color: col, rough: 0.16, outline: 0.001 }); },
      wood: function () { return M('stand', { color: '#ffffff', rough: 0.7, outline: 0.003, paint: function (cx, w, h, P) { P.wash('#7b4f2c', 0.05); for (var i = 0; i < 10; i++) P.stroke([[0, (i + 0.5) / 10], [0.5, (i + 0.4) / 10], [1, (i + 0.6) / 10]], 0.003, '#5a361b'); } }); },
      cord: function () { return M('cord', { color: '#8a6a44', rough: 0.9, outline: 0 }); }
    };
    // small shared lathe / ellipsoid parts
    var FACT = {
      ring: function () { return A.lathe(torus(0.011, 0.0026, 10), 20, { caps: false }); },
      drop: function () { return A.lathe([[0, 0], [0.004, 0.004], [0.0055, 0.011], [0.003, 0.018], [0, 0.021]], 12); },
      bead: function () { return A.ellipsoid(0.0042, 0.0042, 0.0042, 10); },
      gemBig: function () { return A.ellipsoid(0.0085, 0.0095, 0.0045, 14); },
      gemSmall: function () { return A.ellipsoid(0.006, 0.0068, 0.0035, 12); },
      bezel: function () { return A.lathe(torus(0.0105, 0.0017, 8), 22, { caps: false }); },
      fgem: function () { return A.ellipsoid(0.005, 0.007, 0.003, 10); },
      finial: function () { return A.lathe([[0, 0], [0.008, 0.002], [0.012, 0.008], [0.011, 0.016], [0.006, 0.02], [0.009, 0.024], [0.009, 0.027], [0.004, 0.03], [0.0065, 0.036], [0.0035, 0.046], [0, 0.054]], 18); },
      fing: function () { return A.ellipsoid(0.0045, 0.0055, 0.0045, 10); },
      tuft: function () { return A.ellipsoid(0.012, 0.03, 0.005, 14); },
      fang: function () { return A.cyl(0.0004, 0.0045, 0.02, 10); },
      nring: function () { return A.lathe(torus(0.012, 0.0014, 8), 24, { caps: false }); },
      bun: function () { return A.lathe([[0, 0], [0.03, 0.004], [0.036, 0.018], [0.03, 0.03], [0.016, 0.038], [0, 0.04]], 20); },
      pendant: function () { return A.ellipsoid(0.0055, 0.009, 0.0032, 12); }
    };
    function part(name) { return G['p:' + name] || (G['p:' + name] = FACT[name]()); }
    function finRough(fin) { return fin === 'wood' ? 0.72 : fin === 'cloth' ? 0.95 : fin === 'primer' ? 1 : 0.3; }
    function faceMat(c, fin, size) {
      var f = fin === 'coat' ? 'paint' : fin;
      return M('f:' + c.id + ':' + f, { color: '#ffffff', rough: finRough(f), outline: 0.0022, texSize: ts(size || 1024),
        paint: f === 'paint' ? facePaint(c) : f === 'half' ? halfPaint(c) : stagePaint(c, f) });
    }
    function partMat(c, fin, key, paint, size) {
      var f = fin === 'half' ? 'paint' : fin;
      return M(key + ':' + c.id + ':' + f, { color: '#ffffff', rough: f === 'paint' ? 0.34 : finRough(f), outline: 0.0018, texSize: ts(size),
        paint: f === 'paint' ? paint : stagePaint(c, f, true) });
    }
    function geo(key, f) { if (!G[key]) { var s = f(); G[key] = { front: A.mesh(s.front), back: A.mesh(s.back), rim: A.mesh(s.rim) }; } return G[key]; }
    function solid(S, mat, back, parent, pos, rot, scale) {
      var o = { parent: parent, pos: pos, rot: rot, scale: scale, static: true };
      A.add(S.front, mat, o); A.add(S.rim, mat, o); A.add(S.back, back || mat, o);
    }
    function add(g, m, parent, pos, rot, scale) { return A.add(g, m, { parent: parent, pos: pos, rot: rot, scale: scale, static: true }); }

    // One complete mask. o: { c, fin: paint|half|wood|cloth|primer, res, at, parent, pos, rot, scale, bare, name, tex }
    function mask(o) {
      var c = o.c, fin = o.fin || 'paint', sf = fin === 'half' ? 'paint' : fin, painted = sf === 'paint';
      var res = mx(20, Math.round((o.res || 64) * det)), lr = mx(12, Math.round(res * 0.4));
      var g = A.group({ at: o.at, parent: o.parent, pos: o.pos, rot: o.rot, scale: o.scale, name: o.name, static: true });
      made.push(o.name || c.id);
      solid(geo('face:' + c.id + ':' + sf + ':' + res, function () { return maskShell(c, sf, res); }), faceMat(c, fin, o.tex), K.back(), g);
      if (o.bare) return g;
      var pt = res >= 96 ? 1024 : 512, lift = finishZ(sf, 0, 0.6);
      var spec = crownSpec(c), band = spec.tiers[0], gemCol = c.gem || C.verm;
      spec.tiers.forEach(function (Tr, i) {
        solid(geo('tier:' + c.id + ':' + i + ':' + lr, function () { return tierShell(Tr, lr); }), partMat(c, fin, 'tier' + i, tierPaint(c, Tr), pt), K.back(), g, [0, 0, lift]);
      });
      // on the half-painted mask the viewer-right side is still primer: no paint or jewellery there yet
      function sideFin(s) { return fin === 'half' && s > 0 ? 'primer' : fin; }
      if (c.ears) [-1, 1].forEach(function (s) { // ears with earrings
        var eg = A.group({ parent: g, pos: [s * HW * 0.985, -0.012, 0.012 + lift], rot: [0, s * 62, s * -6], static: true });
        solid(geo('ear:' + (lr >> 1), function () { return earShell(mx(10, lr >> 1)); }), partMat(c, sideFin(s), 'ear', earPaint(c), 256), K.back(), eg);
        if (painted && sideFin(s) === fin) {
          add(part('ring'), K.brass(), eg, [0, -0.058, 0.004], [90, 0, 0]);
          add(part('bead'), K.brass(), eg, [0, -0.068, 0.004]);
          add(part('drop'), K.gem(gemCol), eg, [0, -0.09, 0.004]);
        }
      });
      if (c.flaps && band) [-1, 1].forEach(function (s) { // side flaps hanging from the crown band
        var fl = c.flaps === 2 ? 0.17 : 0.11, fy = (band.y0 + 0.5 * band.hgt) * HH;
        solid(geo('flap:' + c.flaps + ':' + lr, function () { return flapShell(fl, 0.024, mx(12, lr >> 1)); }), partMat(c, sideFin(s), 'flap', flapPaint(c), 256), K.back(), g,
          [s * HW * band.w * 0.99, fy, -0.006 + lift], [0, s * 72, 0]);
        if (painted && sideFin(s) === fin) add(part('fgem'), K.gem(gemCol), g, [s * (HW * band.w + 0.006), fy - fl * 0.55, 0.004 + lift], [0, s * 72, 0]);
      });
      if (painted) spec.tiers.forEach(function (Tr) { // jewels set into the crown tiers
        if (Tr.kind === 'band') [-0.44, 0, 0.44].forEach(function (xn) {
          var p = tierPt(Tr, xn, 0.49, 0.002);
          add(part(xn === 0 ? 'gemBig' : 'gemSmall'), K.gem(gemCol), g, p);
          if (xn === 0) add(part('bezel'), K.brass(), g, p, [90, 0, 0]);
        });
        if (PK[Tr.tn]) PK[Tr.tn].forEach(function (pk) {
          var hgt = 0.3 + pk[2], p = tierPt(Tr, pk[0], 0.3 + (hgt - 0.3) * 0.48, 0.0035), r = pk[1] * 0.0032 / 0.3, key = 'tg' + r.toFixed(4);
          if (!G[key]) G[key] = A.ellipsoid(r * 1.1 + 0.002, r * 1.9 + 0.003, 0.0032, 12);
          add(G[key], K.gem(Tr.kind === 'spikes' ? C.cream : gemCol), g, p);
        });
      });
      if (spec.finial) {
        var ft = spec.tiers[1], fp = tierPt(ft, 0, ft.top(0), -0.006 + lift);
        add(part('finial'), painted ? K.brass() : partMat(c, fin, 'tier1', null, pt), g, [fp[0], fp[1] - 0.004, fp[2] - 0.004]);
        if (painted) add(part('fing'), K.gem(gemCol), g, [fp[0], fp[1] + 0.012, fp[2] + 0.002]);
      }
      if (painted && spec.brooch) { // turban brooch with plume or knot tail
        var bt = spec.tiers[spec.tiers.length - 1], bp = tierPt(bt, 0, 0.3, 0.004);
        add(part('gemBig'), K.gem(gemCol), g, bp); add(part('bezel'), K.brass(), g, bp, [90, 0, 0]);
        var tip = c.plume ? [[0, 0.03, 0.006], [0.008, 0.07, 0.0], [0.03, 0.11, -0.02], [0.06, 0.125, -0.05], [0.09, 0.12, -0.075]] : [[0, 0.012, 0.004], [0.012, 0.03, 0.0], [0.03, 0.035, -0.01], [0.042, 0.022, -0.016]];
        add(A.tube(tip.map(function (q) { return [bp[0] + q[0], bp[1] + q[1], bp[2] + q[2]]; }), function (t) { return (c.plume ? 0.0065 : 0.004) * (1 - t) + 0.0015; }, 10), K.gem(c.plume ? C.cream : c.band), g);
        if (c.plume) add(part('tuft'), K.gem(C.verm), g, [bp[0] + 0.095, bp[1] + 0.13, bp[2] - 0.085], [0, 0, -60]);
      }
      if (c.horns) [-1, 1].forEach(function (s) {
        var path = [[s * 0.075, 0.13, 0.035], [s * 0.12, 0.19, 0.03], [s * 0.15, 0.25, 0.015], [s * 0.14, 0.3, 0.0], [s * 0.115, 0.33, -0.01]];
        if (!G['horn' + s]) { G['horn' + s] = A.tube(path, function (t) { return 0.014 * (1 - t) + 0.0015; }, 14); G['hornT' + s] = A.tube(path.slice(3), function (t) { return 0.0052 * (1 - t) + 0.0019; }, 12); }
        add(G['horn' + s], painted ? K.ivory() : partMat(c, fin, 'tier1', null, pt), g, [0, 0, lift]);
        if (painted) add(G['hornT' + s], K.gem(C.ink), g, [0, 0, lift]);
      });
      if (c.mane || c.rays) solid(geo('mane:' + c.id + ':' + lr, function () { return maneShell(lr, c.rays ? 1.5 : 1.45, c.rays ? 'rays' : 'mane'); }), partMat(c, fin, 'mane', manePaint(c, c.rays ? 'rays' : 'mane'), pt), K.back(), g);
      if (c.lionEars) [-1, 1].forEach(function (s) {
        var eg = A.group({ parent: g, pos: [s * 0.088, 0.152, 0.004], rot: [0, 0, -s * 24], scale: 1.25, static: true });
        solid(geo('ear:' + (lr >> 1), function () { return earShell(mx(10, lr >> 1)); }), partMat(c, fin, 'lear', earPaint(c, C.verm), 256), K.back(), eg);
      });
      if (c.beard) solid(geo('beard:' + lr, function () { return beardShell(lr); }), partMat(c, fin, 'beard', beardPaint, 512), K.back(), g, [0, 0, lift]);
      if (c.bun) add(part('bun'), partMat(c, fin, 'bun', tierPaint(c, spec.tiers[0]), 256), g, [0, 0.148, 0.012 + lift], [-28, 0, 0]);
      if (c.fangs && painted) [-0.55, 0.55].forEach(function (xn) {
        var x = xn * c.mouth.w, L = lipGeo(c.mouth, x);
        add(part('fang'), K.ivory(), g, fpos(c, x, L.ui, -0.004), [180, 0, xn * -12]);
        if (c.fangs === 2) add(part('fang'), K.ivory(), g, fpos(c, x * 1.15, L.li, -0.004), [0, 0, xn * 10], 0.8);
      });
      if (c.noseRing && painted) {
        var nr = fpos(c, 0.13, -0.34, 0.002);
        add(part('nring'), K.brass(), g, [nr[0] + 0.004, nr[1] - 0.008, nr[2]], [90, 0, 20]);
        add(part('bead'), K.gem(gemCol), g, [nr[0] + 0.012, nr[1] - 0.02, nr[2] + 0.002]);
      }
      if (c.chain && painted) {
        add(A.tube([[-0.62, 0.58], [-0.3, 0.47], [0, 0.43], [0.3, 0.47], [0.62, 0.58]].map(function (q) { return fpos(c, q[0], q[1], 0.003); }), 0.0016, 6), K.brass(), g);
        add(part('pendant'), K.gem(gemCol), g, fpos(c, 0, 0.37, 0.006));
      }
      return g;
    }
    // Layer-section mask: carved wood → cloth wrap → primer → paint, each coat stopping short
    // so the stepped edges show the thickness of every layer.
    function layerSection(o) {
      var c = o.c, res = mx(24, Math.round(60 * det)), g = A.group({ pos: o.pos, rot: o.rot, scale: o.scale, name: o.name, static: true });
      made.push(o.name);
      solid(geo('ls:wood:' + res, function () { return maskShell(c, 'wood', res); }), faceMat(c, 'wood'), K.back(), g);
      [['cloth', 0.79, 0], ['primer', 0.6, 0.0037], ['coat', 0.4, 0.0049]].forEach(function (L) {
        solid(geo('ls:' + L[0] + ':' + res, function () { return maskShell(c, L[0], res, 0, L[1], L[2]); }), faceMat(c, L[0]), faceMat(c, L[0]), g);
      });
      return g;
    }
    // Minimal carpentry the masks rest on (furniture and props belong to the dressing module).
    function cradle(pos, yaw) {
      var g = A.group({ pos: pos, rot: [0, yaw || 0, 0], name: 'mask-cradle', static: true }), w = K.wood();
      add(A.box(0.32, 0.02, 0.34), w, g, [0, 0, -0.04]);
      add(A.box(0.3, 0.36, 0.012), w, g, [0, 0.02, 0.1], [-55, 0, 0]);
      add(A.box(0.3, 0.022, 0.016), w, g, [0, 0.02, 0.112]);
      add(A.box(0.26, 0.2, 0.024), w, g, [0, 0.02, -0.19]);
      return g;
    }
    function stand(pos, yaw, h) {
      var g = A.group({ pos: pos, rot: [0, yaw || 0, 0], name: 'mask-stand', static: true }), w = K.wood();
      add(A.lathe([[0, 0], [0.1, 0], [0.1, 0.018], [0.07, 0.03], [0, 0.034]], 28), w, g);
      add(A.cyl(0.013, 0.016, h, 14), w, g, [0, 0.03, 0]);
      add(A.box(0.09, 0.05, 0.02), w, g, [0, h - 0.02, -0.03]);
      return g;
    }
    function easel(at, pos, sc) { // small slanted back-board a shelf mask leans on
      var g = A.group({ at: at, pos: pos, static: true }), w = K.wood();
      add(A.box(0.16 * sc, 0.3 * sc, 0.012), w, g, [0, 0, -0.045 * sc - 0.012], [-12, 0, 0]);
      add(A.box(0.2 * sc, 0.018, 0.05), w, g, [0, 0, -0.02 * sc]);
      return g;
    }
    function surf(n, fb) { var p = A.on && A.on(n, 0, 0); return p || fb; }

    // ---------------------------------------------------------------- placements
    // Mask wall (s05): 11 characters on the engine's peg rail. Frame: +z out of the wall,
    // x along the wall (pegs at x −0.9…0.9 step 0.45, y = batten + 0.05).
    [['serene', -0.9, 2.05], ['indigo', -0.45, 2.05], ['sun', 0, 2.05], ['queen', 0.45, 2.05], ['prince', 0.9, 2.05],
      ['demon', -0.45, 1.5], ['hero', 0, 1.5], ['warrior', 0.45, 1.5],
      ['sage', -0.45, 0.95], ['lion', 0, 0.95], ['jester', 0.45, 0.95]].forEach(function (w) {
      var hero = w[0] === 'hero', sc = hero ? 1.12 : 0.9, peg = w[2] + 0.3, top = w[2] + 0.2 * sc;
      mask({ c: CH[w[0]], at: 'maskwall', pos: [w[1], w[2], 0.045], rot: [3, 0, 0], scale: sc, res: hero ? 96 : 36, tex: hero ? 2048 : 1024, name: hero ? 'hero-mask' : 'wall-mask-' + w[0] });
      A.add(A.tube([[w[1] - 0.035, top, 0.05], [w[1], peg + 0.004, 0.095], [w[1] + 0.035, top, 0.05]], 0.0017, 5, { smooth: false }), K.cord(), { at: 'maskwall', static: true });
    });
    // Worktable, s04 painting zone: the hero on a cradle, left half finished, right half primed.
    var wt = surf('worktable', [-0.9, 0.78, 2.6]);
    var cr = cradle([wt[0] - 0.35, wt[1], wt[2] + 0.02], 8);
    mask({ c: CH.hero, fin: 'half', parent: cr, pos: [0, 0.145, -0.031], rot: [-55, 0, 0], scale: 0.92, res: 80, tex: 2048, name: 'mask-half-painted' });
    // Worktable, s02: layer-section mask lying on its back.
    layerSection({ c: CH.prince, pos: [wt[0] - 0.1, wt[1], wt[2] + 0.28], rot: [-84, 24, 0], scale: 0.8, name: 'mask-layer-section' });
    // Shelves (s09; shelf frame +z toward the room, x along the shelf).
    var sy = function (n) { return surf(n, [3.28, { shelf1: 0.85, shelf2: 1.3, shelf3: 1.75 }[n], -1.6])[1]; };
    function shelfMask(o, shelf, x, sc) {
      easel('shelves', [x, sy(shelf), 0.02], sc);
      o.at = 'shelves'; o.pos = [x, sy(shelf) + 0.15 * sc + 0.004, 0.02]; o.rot = [-10, 0, 0]; o.scale = sc;
      return mask(o);
    }
    ['indigo', 'demon', 'queen', 'lion', 'serene'].forEach(function (id, i) { shelfMask({ c: CH[id], res: 24, tex: 512, name: 'mini-' + id }, 'shelf3', -0.84 + i * 0.42, 0.48); });
    ['wood', 'cloth', 'primer', 'paint'].forEach(function (fin, i) { shelfMask({ c: CH.prince, fin: fin, res: 32, tex: 1024, name: 'stage-' + fin }, 'shelf2', -0.69 + i * 0.46, 0.62); });
    ['sage', 'jester'].forEach(function (id, i) { shelfMask({ c: CH[id], res: 24, tex: 512, name: 'mini-' + id }, 'shelf1', 0.2 + i * 0.42, 0.5); });
    // a carved blank turned to the wall to dry: shows the raw gouged inside and the rim thickness
    mask({ c: CH.prince, fin: 'wood', at: 'shelves', pos: [-0.98, sy('shelf1') + 0.15 * 0.62 + 0.004, -0.06], rot: [10, 180, 0], scale: 0.62, res: 32, tex: 1024, name: 'blank-reversed' });
    var stk = A.group({ at: 'shelves', pos: [-0.55, sy('shelf1'), 0.0], rot: [0, 15, 0], static: true, name: 'mask-stack-shelf' });
    ['wood', 'wood', 'cloth', 'primer'].forEach(function (fin, i) {
      mask({ c: CH.prince, fin: fin, parent: stk, pos: [0.004 * i, 0.004 + i * 0.036, 0.006 * i], rot: [-90, i * 7 - 10, 0], scale: 0.62, res: 24, tex: 512, bare: true });
    });
    // Storyteller stage (s03): a mask on a turned stand at the back of the platform.
    var st = surf('stage', [-1.8, 0.32, -4.2]);
    mask({ c: CH.demon, parent: stand([st[0] - 0.2, st[1], st[2] - 0.45], 10, 0.72), pos: [0, 0.86, -0.01], rot: [4, 0, 0], scale: 0.95, res: 64, tex: 1024, name: 'stage-mask' });
    // Under-stage store (s07): finished masks stored face up in a fanned stack near the open front,
    // the top one half pulled out (the store sits behind the stage skirt, so deeper items are unseen).
    ['queen', 'serene', 'warrior'].forEach(function (id, i) {
      mask({ c: CH[id], pos: [st[0] + 0.86 + i * 0.012, 0.004 + i * 0.038, st[2] + 0.4 + i * 0.08], rot: [-90, i * 11 - 10, 0], scale: 0.8, res: 40, tex: 512, bare: true, name: 'stored-' + id });
    });
    api.placed = made;
  }

  // ------------------------------------------------------------------ registration
  var api = root.ArtisanRoomObjects = root.ArtisanRoomObjects || {};
  api.options = OPT; api.characters = Object.keys(DEF); api.build = build; api.version = 'masks-1';
  api.register = function (AR) { AR = AR || root.ArtisanRoom; if (AR && AR.define && !api._registered) { api._registered = true; AR.define(build); return true; } return false; };
  api._internal = { CH: CH, rel: rel, maskShell: maskShell, crownSpec: crownSpec, tierShell: tierShell };
  if (!api.register()) (root.__artisanRoomQueue = root.__artisanRoomQueue || []).push(function (A) { if (!api._registered) { api._registered = true; build(A); } });
})(typeof window !== 'undefined' ? window : globalThis);

/* ---------------------------------------------------------------------------
 * Legacy (Terra): renderer-independent props written before the contract existed.
 * Kept in place as requested; set dressing is now owned by artisan-room-dressing.js.
 * ArtisanRoomObjects.legacy.build(name) returns {name, meshes:[{positions, normals, indices, color}]}.
 * ------------------------------------------------------------------------- */
(function (root) {
  'use strict';
  var C = {
    ink:[.095,.057,.04], vermilion:[.70,.14,.09], darkred:[.39,.07,.045],
    cream:[.94,.86,.66], gold:[.87,.57,.14], highlight:[.98,.80,.34],
    green:[.17,.37,.22], indigo:[.10,.20,.36], clay:[.62,.34,.21],
    wood:[.43,.23,.12], ferrule:[.61,.56,.43], black:[.055,.04,.03],
    white:[.96,.91,.77], paper:[.88,.78,.57], thread:[.83,.67,.35]
  };
  function normalize(v) { var l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]; }
  function cross(a,b) { return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
  function sub(a,b) { return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]; }
  function mesh(name, color, p, ix) {
    var n=new Array(p.length).fill(0);
    for(var i=0;i<ix.length;i+=3) {
      var a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;
      var v=cross([p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]]);
      [a,b,c].forEach(function(k){n[k]+=v[0];n[k+1]+=v[1];n[k+2]+=v[2];});
    }
    for(var j=0;j<n.length;j+=3) {var q=normalize([n[j],n[j+1],n[j+2]]);n[j]=q[0];n[j+1]=q[1];n[j+2]=q[2];}
    return {name:name,positions:p,normals:n,indices:ix,color:color.slice()};
  }
  function grid(name,color,rows,cols,fn) {
    var p=[],ix=[];
    for(var y=0;y<=rows;y++)for(var x=0;x<=cols;x++)p.push.apply(p,fn(x/cols,y/rows));
    for(y=0;y<rows;y++)for(x=0;x<cols;x++){var a=y*(cols+1)+x,b=a+cols+1;ix.push(a,b,a+1,a+1,b,b+1);}
    return mesh(name,color,p,ix);
  }
  function lathe(name,color,profile,segments,center) {
    center=center||[0,0,0];segments=segments||28;
    var p=[],ix=[];
    profile.forEach(function(v){for(var j=0;j<=segments;j++){
      var a=j*Math.PI*2/segments;p.push(center[0]+v[0]*Math.cos(a),center[1]+v[1],center[2]+v[0]*Math.sin(a));
    }});
    for(var i=0;i<profile.length-1;i++)for(var k=0;k<segments;k++){
      var a=i*(segments+1)+k,b=a+segments+1;ix.push(a,a+1,b,a+1,b+1,b);
    }
    return mesh(name,color,p,ix);
  }
  function tube(name,color,points,r,seg) {
    var p=[],ix=[];seg=seg||8;
    for(var i=0;i<points.length;i++) {
      var t=normalize(sub(points[Math.min(i+1,points.length-1)],points[Math.max(i-1,0)]));
      var ref=Math.abs(t[1])>.90?[1,0,0]:[0,1,0], b=normalize(cross(t,ref)),n=normalize(cross(b,t));
      for(var j=0;j<=seg;j++){var a=j*2*Math.PI/seg,rr=typeof r==='function'?r(i/(points.length-1)):r;
        p.push(points[i][0]+rr*(Math.cos(a)*b[0]+Math.sin(a)*n[0]),points[i][1]+rr*(Math.cos(a)*b[1]+Math.sin(a)*n[1]),points[i][2]+rr*(Math.cos(a)*b[2]+Math.sin(a)*n[2]));}
    }
    for(i=0;i<points.length-1;i++)for(j=0;j<seg;j++){var q=i*(seg+1)+j,s=q+seg+1;ix.push(q,q+1,s,q+1,s+1,s);}
    return mesh(name,color,p,ix);
  }
  function curve(fn,n) {var a=[];for(var i=0;i<=n;i++)a.push(fn(i/n));return a;}
  function jar(color) {
    var a=[], pigment=C[color]||C.vermilion;
    a.push(lathe('jar-body',C.clay,[[0,.005],[.052,.005],[.061,.018],[.065,.055],[.057,.088],[.046,.102],[.046,.111],[.038,.111],[.038,.098],[.045,.083],[.050,.056],[.047,.025],[0,.022]],32));
    a.push(lathe('paint-surface',pigment,[[0,.083],[.044,.083]],32));
    a.push(lathe('jar-ink-rim',C.ink,[[.037,.105],[.046,.105],[.046,.112],[.037,.112]],32));
    a.push(lathe('pigment-streak',pigment,[[.056,.046],[.061,.046],[.061,.058],[.056,.058]],32));
    return {name:'paint-jar-'+color,meshes:a};
  }
  function brush() {
    var a=[];
    a.push(lathe('wooden-brush-handle',C.wood,[[.006,0],[.007,.02],[.010,.20],[.009,.24],[.006,.25]],20));
    a.push(lathe('metal-ferrule',C.ferrule,[[.009,.245],[.011,.245],[.011,.282],[.008,.282]],20));
    a.push(lathe('bristle-bundle',C.cream,[[.008,.282],[.009,.303],[.006,.33],[.002,.349],[0,.355]],20));
    a.push(lathe('pigment-tip',C.vermilion,[[.003,.339],[.002,.350],[0,.355]],20));
    return {name:'brush',meshes:a};
  }
  function scroll() {
    var a=[];
    a.push(grid('unrolled-scroll',C.paper,26,22,function(u,v){
      var x=(u-.5)*.42,y=(v-.5)*.62,z=.018*Math.sin(v*Math.PI*2)+.007*Math.sin(u*Math.PI);
      return [x,y,z];
    }));
    [-1,1].forEach(function(s) {
      a.push(tube('scroll-roller',C.wood,[[-.25,s*.32,.012],[.25,s*.32,.012]],.017,16));
      a.push(tube('scroll-border',C.vermilion,[[-.205,s*.28,.025],[.205,s*.28,.025]],.007,8));
    });
    a.push(tube('scroll-ink-register',C.ink,curve(function(t){return [-.18+t*.36,-.17,.02+.007*Math.sin(t*Math.PI)];},16),.0025));
    return {name:'scroll',meshes:a};
  }
  function fabric() {
    var a=[];
    a.push(grid('hanging-woven-cloth',C.vermilion,32,28,function(u,v){
      var x=(u-.5)*.75,y=.65-v*.82,z=.035*Math.sin(u*Math.PI*6)*(.3+.7*v)+.012*Math.sin(v*Math.PI);
      return [x,y,z];
    }));
    a.push(tube('fabric-border',C.gold,curve(function(t){return [-.36,.65-.82*t,.035*Math.sin(.02*Math.PI*6)*(.3+.7*t)+.014];},32),.008));
    a.push(tube('fabric-rod',C.wood,[[-.42,.67,0],[.42,.67,0]],.018,16));
    return {name:'fabric',meshes:a};
  }
  function reel() {
    var a=[];
    a.push(lathe('thread-reel-core',C.wood,[[.045,0],[.045,.012],[.023,.012],[.023,.13],[.045,.13],[.045,.142]],24));
    a.push(lathe('wound-thread',C.thread,[[.024,.017],[.038,.025],[.038,.118],[.024,.128]],32));
    return {name:'thread-reel',meshes:a};
  }
  var factories={jar:jar,brush:brush,scroll:scroll,fabric:fabric,reel:reel};
  function build(name,options){var f=factories[name];return f?f(options&&options.color):null;}
  var api = root.ArtisanRoomObjects = root.ArtisanRoomObjects || {};
  api.legacy = {build:build,names:Object.keys(factories)};
})(typeof window!=='undefined'?window:globalThis);
