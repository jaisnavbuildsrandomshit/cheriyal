/* artisan-room-engine.js â€” dependency-free WebGL2 mesh renderer + walkable artisan
 * workshop for the Cheriyal deck. Contract: temp/artisan-room-contract.md (v1).
 *   ArtisanRoom.define(fn(A))      register a scene builder (props, motion, stop overrides)
 *   ArtisanRoom.mount({canvas, inset?, reduced?, onFallback?, dpr?, life?})
 *     â†’ { seek(id, step, animate), pause, resume, resize, destroy, check(), stats(), fallback }
 * Units metres, +Y up, +Z toward the entrance, +X east. Angles in degrees, order YÂ·XÂ·Z.
 */
(function (root) {
  'use strict';
  var D2R = Math.PI / 180;
  var INK = '#261710';
  var STEPS = { s01: 3, s01z: 0, s02: 4, s04: 5, s05: 3, s05z: 0, s03: 3, s06: 3, s07: 3, s07z: 0, s08: 4, s09: 4, s10: 4, s11: 4, s11z: 0, s13: 7, s14: 0 };
  var STOPS = [
    ['s01', [0, 1.62, 10.0], [0, 1.35, 0], 38],
    ['s01z', [0, 1.60, 6.9], [-0.3, 1.2, 1.0], 50],
    ['s02', [0.5, 1.55, 4.2], [-0.9, 0.85, 2.6], 42],
    ['s04', [-0.6, 1.45, 3.7], [-1.2, 0.80, 2.55], 40],
    ['s05', [-1.3, 1.60, 1.6], [-3.5, 1.65, 0.5], 40],
    ['s05z', [0.3, 1.60, 0.4], [-1.0, 1.30, -4.5], 50],
    ['s03', [-0.6, 1.55, -1.8], [-1.8, 1.30, -5.0], 44],
    ['s06', [-1.2, 1.50, -3.0], [-1.4, 1.80, -5.95], 40],
    ['s07', [-0.4, 0.95, -2.4], [-1.8, 0.25, -4.2], 44],
    ['s07z', [0.6, 1.60, -2.0], [3.4, 1.5, -3.6], 48],
    ['s08', [1.4, 1.60, -3.2], [3.45, 1.6, -4.3], 42],
    ['s09', [1.2, 1.50, -0.6], [3.4, 1.15, -1.6], 42],
    ['s10', [0.6, 1.60, 2.6], [2.0, 1.0, 4.4], 44],
    ['s11', [1.6, 1.45, 3.2], [2.5, 1.05, 4.4], 38],
    ['s11z', [0.4, 1.65, 3.5], [0.3, 1.5, -5.0], 52],
    ['s13', [0.6, 1.60, -2.6], [0.6, 1.7, -6.0], 46],
    ['s14', [2.6, 2.20, -5.2], [-0.3, 1.0, 4.0], 52]
  ];
  var VIAS = { s01z: [[0, 1.6, 5.4]], s04: [[0.45, 1.55, 2.4]] }; // after stop id
  var ROOM = { x0: -3.5, x1: 3.5, z0: -6, z1: 6, h: 3.4, beamY: 3.1, door: { x0: -0.55, x1: 0.55, h: 2.2 }, window: { z0: 0.5, z1: 1.9, sill: 0.9, head: 2.3 } };
  var ANCHORS = {
    door: [0, 0, 6, 0], worktable: [-0.9, 0, 2.6, 0], stool: [-0.9, 0, 3.45, 0], maskwall: [-3.48, 0, 0.5, 90],
    stage: [-1.8, 0, -4.2, 0], scrollwall: [0, 0, -5.95, 0], mapwall: [3.45, 0, -4.2, -90], shelves: [3.28, 0, -1.6, -90],
    counter: [2.0, 0, 4.4, 180], chest: [-2.6, 0, -1.6, 90]
  };
  var SURFACES = { worktable: ['worktable', 0.78], counter: ['counter', 0.95], shelf0: ['shelves', 0.40], shelf1: ['shelves', 0.85], shelf2: ['shelves', 1.30], shelf3: ['shelves', 1.75], stage: ['stage', 0.32], chest: ['chest', 0.5] };

  // ------------------------------------------------------------------ math
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function v3lerp(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function scl(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function len(a) { return Math.sqrt(dot(a, a)); }
  function norm(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function m4() { var m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; }
  function mul(a, b, o) {
    var r = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var j = 0; j < 4; j++)
      r[c * 4 + j] = a[j] * b[c * 4] + a[4 + j] * b[c * 4 + 1] + a[8 + j] * b[c * 4 + 2] + a[12 + j] * b[c * 4 + 3];
    if (o) { o.set(r); return o; } return r;
  }
  function rot3(r) { // R = RyÂ·RxÂ·Rz, row-major 3x3
    var x = (r[0] || 0) * D2R, y = (r[1] || 0) * D2R, z = (r[2] || 0) * D2R;
    var cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
    // Ry*Rx
    var a = [cy, sy * sx, sy * cx, 0, cx, -sx, -sy, cy * sx, cy * cx];
    var Rz = [cz, -sz, 0, sz, cz, 0, 0, 0, 1], o = [];
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * Rz[j] + a[i * 3 + 1] * Rz[3 + j] + a[i * 3 + 2] * Rz[6 + j];
    return o;
  }
  function compose(p, r, s) {
    var R = rot3(r), m = new Float32Array(16), sx, sy, sz;
    if (typeof s === 'number') sx = sy = sz = s; else { sx = s ? s[0] : 1; sy = s ? s[1] : 1; sz = s ? s[2] : 1; }
    m[0] = R[0] * sx; m[1] = R[3] * sx; m[2] = R[6] * sx;
    m[4] = R[1] * sy; m[5] = R[4] * sy; m[6] = R[7] * sy;
    m[8] = R[2] * sz; m[9] = R[5] * sz; m[10] = R[8] * sz;
    m[12] = p ? p[0] : 0; m[13] = p ? p[1] : 0; m[14] = p ? p[2] : 0; m[15] = 1;
    return m;
  }
  function xform(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; }
  function normalMat(m) { // inverse-transpose of upper 3x3 â†’ column-major mat3
    var a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10];
    var A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C || 1e-9;
    var inv = [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), C, -(a * h - b * g), a * e - b * d];
    // inv is row-major inverse; transpose â†’ column-major of inverse-transpose == row-major inverse read as columns
    return new Float32Array([inv[0] / det, inv[1] / det, inv[2] / det, inv[3] / det, inv[4] / det, inv[5] / det, inv[6] / det, inv[7] / det, inv[8] / det]);
  }
  function perspective(fovy, asp, n, f) {
    var t = 1 / Math.tan(fovy / 2), m = new Float32Array(16);
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m;
  }
  function ortho(l, r, b, t, n, f) {
    var m = m4(); m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n);
    m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n); return m;
  }
  function lookAt(e, t, up) {
    var z = norm(sub(e, t)), x = norm(cross(up || [0, 1, 0], z)), y = cross(z, x), m = m4();
    m[0] = x[0]; m[4] = x[1]; m[8] = x[2]; m[1] = y[0]; m[5] = y[1]; m[9] = y[2]; m[2] = z[0]; m[6] = z[1]; m[10] = z[2];
    m[12] = -dot(x, e); m[13] = -dot(y, e); m[14] = -dot(z, e); return m;
  }
  function hex(c) {
    if (Array.isArray(c)) return c.slice(0, 3);
    c = String(c || '#ffffff').replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&');
    var n = parseInt(c, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  function lin(c) { return hex(c).map(function (v) { return Math.pow(v, 2.2); }); }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ------------------------------------------------------------------ geometry
  function Geom(p, n, uv, idx) { this.p = p; this.n = n || []; this.uv = uv || []; this.idx = idx; this.ver = 0; }
  Geom.prototype.vcount = function () { return this.p.length / 3; };
  Geom.prototype.translate = function (x, y, z) { for (var i = 0; i < this.p.length; i += 3) { this.p[i] += x; this.p[i + 1] += y || 0; this.p[i + 2] += z || 0; } this.ver++; return this; };
  Geom.prototype.rotate = function (rx, ry, rz) {
    var R = rot3([rx, ry, rz]);
    function ap(a) { for (var i = 0; i < a.length; i += 3) { var x = a[i], y = a[i + 1], z = a[i + 2]; a[i] = R[0] * x + R[1] * y + R[2] * z; a[i + 1] = R[3] * x + R[4] * y + R[5] * z; a[i + 2] = R[6] * x + R[7] * y + R[8] * z; } }
    ap(this.p); ap(this.n); this.ver++; return this;
  };
  Geom.prototype.scale = function (x, y, z) {
    if (y == null) y = x; if (z == null) z = x;
    for (var i = 0; i < this.p.length; i += 3) {
      this.p[i] *= x; this.p[i + 1] *= y; this.p[i + 2] *= z;
      var nx = this.n[i] / x, ny = this.n[i + 1] / y, nz = this.n[i + 2] / z, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      this.n[i] = nx / l; this.n[i + 1] = ny / l; this.n[i + 2] = nz / l;
    }
    this.ver++; return this;
  };
  Geom.prototype.deform = function (fn) {
    var q = [0, 0, 0];
    for (var i = 0, k = 0; i < this.p.length; i += 3, k += 2) {
      q[0] = this.p[i]; q[1] = this.p[i + 1]; q[2] = this.p[i + 2];
      fn(q, [this.uv[k] || 0, this.uv[k + 1] || 0]);
      this.p[i] = q[0]; this.p[i + 1] = q[1]; this.p[i + 2] = q[2];
    }
    return this.normals(true);
  };
  Geom.prototype.normals = function (smoothN) {
    var p = this.p, idx = this.idx, i;
    if (smoothN === false) { // de-index â†’ flat
      var P = [], U = [], I = [];
      for (i = 0; i < idx.length; i++) { var v = idx[i]; P.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); U.push(this.uv[v * 2] || 0, this.uv[v * 2 + 1] || 0); I.push(i); }
      this.p = P; this.uv = U; this.idx = I; p = P; idx = I;
    }
    var n = new Array(p.length).fill(0);
    for (i = 0; i < idx.length; i += 3) {
      var a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
      var e1 = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], e2 = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]], f = cross(e1, e2);
      for (var k = 0; k < 3; k++) { n[a + k] += f[k]; n[b + k] += f[k]; n[c + k] += f[k]; }
    }
    for (i = 0; i < n.length; i += 3) { var l = Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
    this.n = n; this.ver++; return this;
  };
  Geom.prototype.clone = function () { var g = new Geom(this.p.slice(), this.n.slice(), this.uv.slice(), this.idx.slice()); g.fn = this.fn; g.base = this.base && this.base.slice(); return g; };
  Geom.prototype.bounds = function () {
    var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (var i = 0; i < this.p.length; i += 3) for (var k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], this.p[i + k]); mx[k] = Math.max(mx[k], this.p[i + k]); }
    var c = scl(add(mn, mx), 0.5); return { c: c, r: len(sub(mx, c)) };
  };
  function merge(list) {
    var P = [], N = [], U = [], I = [];
    list.forEach(function (g) {
      var o = P.length / 3;
      Array.prototype.push.apply(P, g.p); Array.prototype.push.apply(N, g.n);
      for (var i = 0; i < g.p.length / 3; i++) U.push(g.uv[i * 2] || 0, g.uv[i * 2 + 1] || 0);
      for (var j = 0; j < g.idx.length; j++) I.push(g.idx[j] + o);
    });
    return new Geom(P, N, U, I);
  }

  // Bevelled box (chamfered edges + corner facets), base-origin. bevel defaults to
  // min(8mm, 15% of the smallest side); bevel:0 gives a sharp box.
  function box(w, h, d, o) {
    o = o || {};
    var b = o.bevel == null ? Math.min(0.008, 0.15 * Math.min(w, h, d)) : Math.min(o.bevel, 0.45 * Math.min(w, h, d));
    if (!(b > 1e-5)) return boxSharp(w, h, d, o);
    var hx = w / 2, hy = h / 2, hz = d / 2, P = [], N = [], U = [], I = [], world = o.uv === 'world';
    function A(sx, sy, sz, ax) { // corner sub-vertex pushed out along axis ax
      return [sx * (ax === 0 ? hx : hx - b), sy * (ax === 1 ? hy : hy - b), sz * (ax === 2 ? hz : hz - b)];
    }
    function poly(pts) {
      var c = [0, 0, 0]; pts.forEach(function (p) { c = add(c, p); }); c = scl(c, 1 / pts.length);
      var n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
      if (dot(n, c) < 0) { pts = pts.slice().reverse(); n = scl(n, -1); }
      var ax = Math.abs(n[0]) > Math.abs(n[1]) ? (Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2) : (Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2);
      var ua = ax === 0 ? 2 : 0, va = ax === 1 ? 2 : 1, size = [w, h, d], base = P.length / 3;
      pts.forEach(function (p) {
        P.push(p[0], p[1] + hy, p[2]); N.push(n[0], n[1], n[2]);
        var uu = p[ua] / size[ua] + 0.5, vv = p[va] / size[va] + 0.5;
        if (ax === 0 && n[0] > 0) uu = 1 - uu; if (ax === 2 && n[2] < 0) uu = 1 - uu; if (ax === 1 && n[1] > 0) vv = 1 - vv;
        U.push(world ? uu * size[ua] : uu, world ? vv * size[va] : vv);
      });
      for (var k = 1; k < pts.length - 1; k++) I.push(base, base + k, base + k + 1);
    }
    var s = [-1, 1];
    // 6 main faces
    s.forEach(function (sx) { poly([A(sx, -1, -1, 0), A(sx, 1, -1, 0), A(sx, 1, 1, 0), A(sx, -1, 1, 0)]); });
    s.forEach(function (sy) { poly([A(-1, sy, -1, 1), A(1, sy, -1, 1), A(1, sy, 1, 1), A(-1, sy, 1, 1)]); });
    s.forEach(function (sz) { poly([A(-1, -1, sz, 2), A(1, -1, sz, 2), A(1, 1, sz, 2), A(-1, 1, sz, 2)]); });
    // 12 edge chamfers
    s.forEach(function (sx) { s.forEach(function (sy) { poly([A(sx, sy, -1, 0), A(sx, sy, -1, 1), A(sx, sy, 1, 1), A(sx, sy, 1, 0)]); }); });
    s.forEach(function (sx) { s.forEach(function (sz) { poly([A(sx, -1, sz, 0), A(sx, -1, sz, 2), A(sx, 1, sz, 2), A(sx, 1, sz, 0)]); }); });
    s.forEach(function (sy) { s.forEach(function (sz) { poly([A(-1, sy, sz, 1), A(-1, sy, sz, 2), A(1, sy, sz, 2), A(1, sy, sz, 1)]); }); });
    // 8 corner facets
    s.forEach(function (sx) { s.forEach(function (sy) { s.forEach(function (sz) { poly([A(sx, sy, sz, 0), A(sx, sy, sz, 1), A(sx, sy, sz, 2)]); }); }); });
    return new Geom(P, N, U, I);
  }
  function boxSharp(w, h, d, o) {
    o = o || {}; var x = w / 2, z = d / 2, world = o.uv === 'world', P = [], N = [], U = [], I = [];
    var faces = [ // normal, u axis, v axis, size u, size v
      [[1, 0, 0], [0, 0, -1], [0, 1, 0], d, h], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], d, h],
      [[0, 1, 0], [1, 0, 0], [0, 0, -1], w, d], [[0, -1, 0], [1, 0, 0], [0, 0, 1], w, d],
      [[0, 0, 1], [1, 0, 0], [0, 1, 0], w, h], [[0, 0, -1], [-1, 0, 0], [0, 1, 0], w, h]];
    var half = [x, h / 2, z], c = [0, h / 2, 0];
    faces.forEach(function (f) {
      var n = f[0], u = f[1], v = f[2], b = P.length / 3;
      var corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      corners.forEach(function (cc) {
        var p = [0, 0, 0];
        for (var k = 0; k < 3; k++) p[k] = c[k] + (n[k] + u[k] * cc[0] + v[k] * cc[1]) * half[k];
        P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]);
        var uu = (cc[0] + 1) / 2, vv = (cc[1] + 1) / 2;
        U.push(world ? uu * f[3] : uu, world ? vv * f[4] : vv);
      });
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    return new Geom(P, N, U, I);
  }
  function lathe(prof, seg, o) {
    o = o || {}; seg = seg || 32;
    var phi0 = (o.phi0 || 0) * D2R, phi = (o.phi == null ? 360 : o.phi) * D2R, full = Math.abs(phi - 2 * Math.PI) < 1e-6;
    var m = prof.length, P = [], N = [], U = [], I = [], segN = [], L = [0], i, j;
    for (i = 0; i < m - 1; i++) {
      var dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.sqrt(dr * dr + dy * dy);
      segN.push(l < 1e-7 ? [0, 0] : [dy / l, -dr / l]); L.push(L[i] + l);
    }
    var total = L[m - 1] || 1;
    for (j = 0; j < m; j++) {
      var a = j > 0 ? segN[j - 1] : [0, 0], b = j < m - 1 ? segN[j] : [0, 0];
      if (j > 0 && j < m - 1 && segN[j - 1][0] === 0 && segN[j - 1][1] === 0) a = [0, 0];
      var nr = a[0] + b[0], ny = a[1] + b[1], nl = Math.sqrt(nr * nr + ny * ny) || 1; nr /= nl; ny /= nl;
      for (i = 0; i <= seg; i++) {
        var t = phi0 + phi * i / seg, c = Math.cos(t), s = Math.sin(t);
        P.push(prof[j][0] * s, prof[j][1], prof[j][0] * c); N.push(nr * s, ny, nr * c); U.push(i / seg, L[j] / total);
      }
    }
    for (j = 0; j < m - 1; j++) for (i = 0; i < seg; i++) {
      var A = j * (seg + 1) + i, B = A + seg + 1;
      I.push(A, A + 1, B + 1, A, B + 1, B);
    }
    var g = new Geom(P, N, U, I);
    if (o.caps !== false && full) {
      var caps = [];
      if (prof[0][0] > 1e-6) caps.push(disk(prof[0][0], seg, prof[0][1], -1));
      if (prof[m - 1][0] > 1e-6) caps.push(disk(prof[m - 1][0], seg, prof[m - 1][1], 1));
      if (caps.length) g = merge([g].concat(caps));
    }
    return g;
  }
  function disk(r, seg, y, dir) {
    var P = [0, y, 0], N = [0, dir, 0], U = [0.5, 0.5], I = [];
    for (var i = 0; i <= seg; i++) { var t = 2 * Math.PI * i / seg; P.push(r * Math.sin(t), y, r * Math.cos(t)); N.push(0, dir, 0); U.push(0.5 + 0.5 * Math.sin(t), 0.5 + 0.5 * Math.cos(t)); }
    for (i = 1; i <= seg; i++) dir > 0 ? I.push(0, i, i + 1) : I.push(0, i + 1, i);
    return new Geom(P, N, U, I);
  }
  function cyl(rt, rb, h, seg, o) { o = o || {}; return lathe([[rb, 0], [rb, 0], [rt, h], [rt, h]].filter(function (p, i) { return i === 1 || i === 2; }), seg || 24, { caps: o.open ? false : o.caps !== false }); }
  function ellipsoid(rx, ry, rz, seg, o) {
    o = o || {}; seg = seg || 24;
    var y0 = o.y0 == null ? -1 : o.y0, y1 = o.y1 == null ? 1 : o.y1, rings = Math.max(4, Math.round(seg / 2)), P = [], N = [], U = [], I = [], i, j;
    var th0 = Math.acos(clamp(y1, -1, 1)), th1 = Math.acos(clamp(y0, -1, 1));
    for (j = 0; j <= rings; j++) {
      var th = lerp(th0, th1, j / rings), st = Math.sin(th), ct = Math.cos(th);
      for (i = 0; i <= seg; i++) {
        var ph = 2 * Math.PI * i / seg, x = st * Math.sin(ph), z = st * Math.cos(ph);
        P.push(rx * x, ry * ct, rz * z); var n = norm([x / rx, ct / ry, z / rz]); N.push(n[0], n[1], n[2]); U.push(i / seg, 1 - j / rings);
      }
    }
    for (j = 0; j < rings; j++) for (i = 0; i < seg; i++) { var A = j * (seg + 1) + i, B = A + seg + 1; I.push(A, B, B + 1, A, B + 1, A + 1); }
    return new Geom(P, N, U, I);
  }
  function catmull(pts, sub) {
    if (pts.length < 3) return pts.slice();
    var out = [], n = pts.length;
    for (var i = 0; i < n - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      for (var s = 0; s < sub; s++) {
        var t = s / sub, t2 = t * t, t3 = t2 * t, q = [];
        for (var k = 0; k < 3; k++) q[k] = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
        out.push(q);
      }
    }
    out.push(pts[n - 1].slice()); return out;
  }
  function tube(pts, radius, seg, o) {
    o = o || {}; seg = seg || 10;
    var path = o.smooth === false ? pts : catmull(pts, 8), m = path.length, P = [], N = [], U = [], I = [], i, j;
    var rf = typeof radius === 'function' ? radius : function () { return radius; };
    var T = path.map(function (p, i) { return norm(sub(path[Math.min(m - 1, i + 1)], path[Math.max(0, i - 1)])); });
    var up = Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], Nn = norm(cross(cross(T[0], up), T[0])), frames = [];
    for (i = 0; i < m; i++) {
      if (i > 0) Nn = norm(sub(Nn, scl(T[i], dot(Nn, T[i]))));
      frames.push([Nn, cross(T[i], Nn)]);
    }
    for (i = 0; i < m; i++) {
      var r = rf(i / (m - 1)), F = frames[i];
      for (j = 0; j <= seg; j++) {
        var a = 2 * Math.PI * j / seg, d = add(scl(F[0], Math.cos(a)), scl(F[1], Math.sin(a)));
        P.push(path[i][0] + d[0] * r, path[i][1] + d[1] * r, path[i][2] + d[2] * r); N.push(d[0], d[1], d[2]); U.push(j / seg, i / (m - 1));
      }
    }
    for (i = 0; i < m - 1; i++) for (j = 0; j < seg; j++) { var A = i * (seg + 1) + j, B = A + seg + 1; I.push(A, B, B + 1, A, B + 1, A + 1); }
    var g = new Geom(P, N, U, I);
    if (o.caps !== false && !o.closed) {
      [[0, -1], [m - 1, 1]].forEach(function (e) {
        var c = path[e[0]], t = scl(T[e[0]], e[1]), F = frames[e[0]], r = rf(e[0] / (m - 1));
        if (r <= 1e-6) return;
        var CP = [c[0], c[1], c[2]], CN = [t[0], t[1], t[2]], CU = [0.5, 0.5], CI = [];
        for (j = 0; j <= seg; j++) { var a = 2 * Math.PI * j / seg, d = add(scl(F[0], Math.cos(a)), scl(F[1], Math.sin(a))); CP.push(c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r); CN.push(t[0], t[1], t[2]); CU.push(0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)); }
        for (j = 1; j <= seg; j++) e[1] > 0 ? CI.push(0, j, j + 1) : CI.push(0, j + 1, j);
        g = merge([g, new Geom(CP, CN, CU, CI)]);
      });
    }
    return g;
  }
  function earclip(poly) {
    var n = poly.length, idx = [], area = 0, i;
    for (i = 0; i < n; i++) { var a = poly[i], b = poly[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    var V = []; for (i = 0; i < n; i++) V.push(area > 0 ? i : n - 1 - i);
    function inside(p, a, b, c) {
      function s(p1, p2, p3) { return (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]); }
      var d1 = s(p, a, b), d2 = s(p, b, c), d3 = s(p, c, a);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    }
    var guard = 0;
    while (V.length > 3 && guard++ < 10000) {
      var cut = false;
      for (i = 0; i < V.length; i++) {
        var i0 = V[(i + V.length - 1) % V.length], i1 = V[i], i2 = V[(i + 1) % V.length], A = poly[i0], B = poly[i1], C = poly[i2];
        if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) <= 0) continue;
        var ok = true;
        for (var k = 0; k < V.length; k++) { var q = V[k]; if (q !== i0 && q !== i1 && q !== i2 && inside(poly[q], A, B, C)) { ok = false; break; } }
        if (!ok) continue;
        idx.push(i0, i1, i2); V.splice(i, 1); cut = true; break;
      }
      if (!cut) break;
    }
    if (V.length === 3) idx.push(V[0], V[1], V[2]);
    return { idx: idx, ccw: area > 0 };
  }
  function extrude(poly, depth) {
    var t = earclip(poly), n = poly.length, mn = [1e9, 1e9], mx = [-1e9, -1e9];
    poly.forEach(function (p) { mn[0] = Math.min(mn[0], p[0]); mn[1] = Math.min(mn[1], p[1]); mx[0] = Math.max(mx[0], p[0]); mx[1] = Math.max(mx[1], p[1]); });
    var P = [], N = [], U = [], I = [], i;
    function cap(z, dir) {
      var b = P.length / 3;
      poly.forEach(function (p) { P.push(p[0], p[1], z); N.push(0, 0, dir); U.push((p[0] - mn[0]) / (mx[0] - mn[0] || 1), (p[1] - mn[1]) / (mx[1] - mn[1] || 1)); });
      for (var k = 0; k < t.idx.length; k += 3) dir > 0 ? I.push(b + t.idx[k], b + t.idx[k + 1], b + t.idx[k + 2]) : I.push(b + t.idx[k], b + t.idx[k + 2], b + t.idx[k + 1]);
    }
    cap(depth, 1); cap(0, -1);
    var per = 0; for (i = 0; i < n; i++) per += Math.hypot(poly[(i + 1) % n][0] - poly[i][0], poly[(i + 1) % n][1] - poly[i][1]);
    var acc = 0;
    for (i = 0; i < n; i++) {
      var a = poly[i], c = poly[(i + 1) % n], e = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(e[0], e[1]) || 1;
      var nn = t.ccw ? [e[1] / l, -e[0] / l] : [-e[1] / l, e[0] / l], b = P.length / 3;
      P.push(a[0], a[1], 0, c[0], c[1], 0, c[0], c[1], depth, a[0], a[1], depth);
      for (var k = 0; k < 4; k++) N.push(nn[0], nn[1], 0);
      U.push(acc / per, 0, (acc + l) / per, 0, (acc + l) / per, 1, acc / per, 1); acc += l;
      t.ccw ? I.push(b, b + 1, b + 2, b, b + 2, b + 3) : I.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
    return new Geom(P, N, U, I);
  }
  function grid(rx, ry, f) { // f(u,v) â†’ [x,y,z]
    var P = [], U = [], I = [];
    for (var j = 0; j <= ry; j++) for (var i = 0; i <= rx; i++) { var u = i / rx, v = j / ry, q = f(u, v); P.push(q[0], q[1], q[2]); U.push(u, v); }
    for (j = 0; j < ry; j++) for (i = 0; i < rx; i++) { var a = j * (rx + 1) + i, b = a + rx + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
    return new Geom(P, [], U, I);
  }
  function relief(w, h, res, fn, o) {
    o = o || {}; res = res || 48; var th = o.thickness == null ? 0.01 : o.thickness;
    var front = grid(res, res, function (u, v) { return [(u - 0.5) * w, v * h, fn(u, v)]; }).normals(true);
    var back = grid(1, 1, function (u, v) { return [(0.5 - u) * w, v * h, -th]; }).normals(true);
    var P = [], U = [], I = [], edge = [];
    for (var i = 0; i <= res; i++) edge.push([i / res, 0]);
    for (i = 1; i <= res; i++) edge.push([1, i / res]);
    for (i = res - 1; i >= 0; i--) edge.push([i / res, 1]);
    for (i = res - 1; i >= 1; i--) edge.push([0, i / res]);
    edge.push([0, 0]);
    for (i = 0; i < edge.length - 1; i++) {
      var a = edge[i], b = edge[i + 1], k = P.length / 3;
      P.push((a[0] - .5) * w, a[1] * h, fn(a[0], a[1]), (b[0] - .5) * w, b[1] * h, fn(b[0], b[1]), (b[0] - .5) * w, b[1] * h, -th, (a[0] - .5) * w, a[1] * h, -th);
      U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(k, k + 3, k + 2, k, k + 2, k + 1);
    }
    var side = new Geom(P, [], U, I).normals(false);
    return merge([front, back, side]);
  }
  function sheet(w, h, rx, ry, fn) {
    rx = rx || 16; ry = ry || 24;
    var g = grid(rx, ry, function (u, v) { return [(u - 0.5) * w, -v * h, 0]; });
    for (var i = 1; i < g.uv.length; i += 2) g.uv[i] = 1 - g.uv[i];
    g.base = g.p.slice(); g.dims = [rx, ry];
    if (fn) { g.fn = fn; g.dynamic = fn.length >= 3; g.update(0); } else g.normals(true);
    return g;
  }
  Geom.prototype.update = function (t) {
    if (!this.fn || !this.base) return this;
    var rx = this.dims[0], ry = this.dims[1], k = 0;
    for (var j = 0; j <= ry; j++) for (var i = 0; i <= rx; i++, k += 3) {
      var d = this.fn(i / rx, j / ry, t || 0) || [0, 0, 0];
      this.p[k] = this.base[k] + d[0]; this.p[k + 1] = this.base[k + 1] + d[1]; this.p[k + 2] = this.base[k + 2] + d[2];
    }
    return this.normals(true);
  };
  function mesh(o) { var g = new Geom(Array.from(o.positions), o.normals ? Array.from(o.normals) : [], o.uvs ? Array.from(o.uvs) : [], Array.from(o.indices)); return o.normals ? g : g.normals(true); }

  // ------------------------------------------------------------------ painting
  var matSeed = 1;
  function paintKit(ctx, w, h, seed) {
    var R = rng(seed);
    function X(u) { return u * w; } function Y(v) { return (1 - v) * h; }
    function css(c) { var q = hex(c); return 'rgb(' + Math.round(q[0] * 255) + ',' + Math.round(q[1] * 255) + ',' + Math.round(q[2] * 255) + ')'; }
    var P = {
      wash: function (color, vary) {
        vary = vary == null ? 0.06 : vary; ctx.fillStyle = css(color); ctx.fillRect(0, 0, w, h);
        var q = hex(color), bands = 14;
        for (var i = 0; i < bands; i++) {
          var dv = (R() - 0.5) * 2 * vary, y = R() * h, bh = h * (0.04 + R() * 0.12);
          ctx.fillStyle = 'rgba(' + Math.round(clamp(q[0] + dv, 0, 1) * 255) + ',' + Math.round(clamp(q[1] + dv, 0, 1) * 255) + ',' + Math.round(clamp(q[2] + dv * 0.8, 0, 1) * 255) + ',0.5)';
          ctx.beginPath(); ctx.moveTo(0, y);
          for (var x = 0; x <= w; x += w / 8) ctx.lineTo(x, y + Math.sin(x / w * 6 + i) * bh * 0.15);
          for (x = w; x >= 0; x -= w / 8) ctx.lineTo(x, y + bh + Math.sin(x / w * 5 + i * 2) * bh * 0.15);
          ctx.closePath(); ctx.fill();
        }
      },
      stroke: function (pts, width, color) {
        ctx.strokeStyle = css(color || INK); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        var path = pts.length > 2 ? catmull(pts.map(function (p) { return [p[0], p[1], 0]; }), 6) : pts.map(function (p) { return [p[0], p[1], 0]; });
        for (var i = 0; i < path.length - 1; i++) {
          var t = (i + 0.5) / (path.length - 1); ctx.lineWidth = Math.max(0.6, width * w * (0.35 + 0.65 * Math.sin(Math.PI * t)));
          ctx.beginPath(); ctx.moveTo(X(path[i][0]), Y(path[i][1])); ctx.lineTo(X(path[i + 1][0]), Y(path[i + 1][1])); ctx.stroke();
        }
      },
      fill: function (poly, color) { ctx.fillStyle = css(color); ctx.beginPath(); poly.forEach(function (p, i) { i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])); }); ctx.closePath(); ctx.fill(); },
      ink: function (poly, width, color) { ctx.strokeStyle = css(color || INK); ctx.lineWidth = (width || 0.008) * w; ctx.lineJoin = 'round'; ctx.beginPath(); poly.forEach(function (p, i) { i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])); }); ctx.closePath(); ctx.stroke(); },
      text: function (s, u, v, size, color) { ctx.fillStyle = css(color || INK); ctx.font = '600 ' + Math.round(size * h) + 'px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, X(u), Y(v)); },
      ctx: ctx, w: w, h: h, rand: R
    };
    return P;
  }
  function makeMat(o) {
    o = o || {};
    var m = {
      id: matSeed++, color: lin(o.color || '#ffffff'), rough: o.rough == null ? 0.7 : o.rough, metal: o.metal || 0,
      emissive: o.emissive ? scl(lin(o.emissive), o.emissiveStrength == null ? 1 : o.emissiveStrength) : [0, 0, 0],
      outline: o.outline == null ? 0.004 : o.outline, side: o.side || 'front', alphaTest: o.alphaTest || 0, repeat: o.repeat === 'x' || o.repeat === 'y' ? o.repeat : !!o.repeat, tex: null
    };
    if (o.map) m.tex = o.map;
    else if (o.paint && root.document) {
      var ts = o.texSize || 512, tw = Array.isArray(ts) ? ts[0] : ts, th = Array.isArray(ts) ? ts[1] : ts, cv = root.document.createElement('canvas'); cv.width = tw; cv.height = th;
      var ctx = cv.getContext('2d');
      try { o.paint(ctx, tw, th, paintKit(ctx, tw, th, m.id * 7919)); } catch (e) { console.warn('[ArtisanRoom] paint failed', e); }
      m.tex = cv;
    }
    return m;
  }

  // ------------------------------------------------------------------ scene graph
  function Scene() { this.nodes = []; this.frames = []; this.stopOv = {}; this.named = {}; this.anchors = {}; this.batches = []; this.batchDirty = true; }
  function mkNode(sc, geom, mat, o) {
    o = o || {};
    var parent = o.parent || null;
    if (o.at) { parent = sc.anchors[o.at]; if (!parent) console.warn('[ArtisanRoom] unknown anchor', o.at); }
    var n = {
      geom: geom, mat: mat, pos: (o.pos || [0, 0, 0]).slice(), rot: (o.rot || [0, 0, 0]).slice(),
      scale: o.scale == null ? 1 : (Array.isArray(o.scale) ? o.scale.slice() : o.scale), parent: parent || null,
      visible: o.visible !== false, shadow: o.shadow !== false, name: o.name || '', world: m4(), nm: null, removed: false,
      static: o.static != null ? !!o.static : !!sc.staticDefault, topShadow: o.topShadow !== false,
      update: function (t) { if (geom && geom.fn) geom.update(t); return n; }
    };
    if (n.name) sc.named[n.name] = n;
    if (n.static) sc.batchDirty = true;
    sc.nodes.push(n); return n;
  }
  function makeAPI(sc) {
    var A = {
      room: ROOM, STOPS: STOPS.map(function (s) { return s[0]; }),
      box: box, cyl: cyl, lathe: lathe, ellipsoid: ellipsoid, tube: tube, extrude: extrude, relief: relief, sheet: sheet, mesh: mesh, merge: merge,
      mat: makeMat,
      add: function (g, m, o) { return mkNode(sc, g, m, o); },
      group: function (o) { return mkNode(sc, null, null, o); },
      anchor: function (name) { var a = ANCHORS[name]; return a ? { pos: [a[0], a[1], a[2]], yaw: a[3] } : null; },
      on: function (name, u, v) {
        var s = SURFACES[name]; if (!s) return null; var a = ANCHORS[s[0]];
        var c = Math.cos(a[3] * D2R), sn = Math.sin(a[3] * D2R); u = u || 0; v = v || 0;
        return [a[0] + u * c + v * sn, s[1], a[2] - u * sn + v * c];
      },
      hide: function (name) { var n = sc.named[name]; if (n) { n.visible = false; n.removed = true; sc.batchDirty = true; } },
      get: function (name) { return sc.named[name] || null; },
      onFrame: function (fn) { sc.frames.push(fn); },
      stop: function (id, o) { sc.stopOv[id] = o; }
    };
    return A;
  }

  // ------------------------------------------------------------------ built-in shell & furniture
  function planarUV(g, fu, fv) {
    for (var i = 0, k = 0; i < g.p.length; i += 3, k += 2) {
      g.uv[k] = fu(g.p[i], g.p[i + 1], g.p[i + 2], g.n[i], g.n[i + 1], g.n[i + 2]);
      g.uv[k + 1] = fv(g.p[i], g.p[i + 1], g.p[i + 2], g.n[i], g.n[i + 1], g.n[i + 2]);
    }
    return g;
  }
  function plasterPaint(H, dado) {
    return function (c, w, h, P) {
      function v(m) { return m / H; }
      function band(m0, m1, col) { P.fill([[0, v(m0)], [1, v(m0)], [1, v(m1)], [0, v(m1)]], col); }
      function line(m, wd, col) { P.stroke([[0, v(m)], [0.5, v(m)], [1, v(m)]], wd, col || INK); }
      P.wash('#ede1c4', 0.025);
      for (var i = 0; i < 9; i++) { // uneven lime coats: broad soft vertical gradients
        var u0 = P.rand() * w, bw = w * (0.12 + P.rand() * 0.2), g = c.createLinearGradient(u0 - bw, 0, u0 + bw, 0);
        g.addColorStop(0, 'rgba(206,188,150,0)'); g.addColorStop(0.5, 'rgba(206,188,150,' + (0.07 + P.rand() * 0.07).toFixed(3) + ')'); g.addColorStop(1, 'rgba(206,188,150,0)');
        c.fillStyle = g; c.fillRect(u0 - bw, 0, bw * 2, h);
      }
      band(0, 0.85, dado || '#9a3a22');
      for (i = 0; i < 6; i++) { var y = 0.08 + i * 0.12; P.stroke([[0, v(y)], [0.3, v(y + 0.02)], [0.7, v(y - 0.015)], [1, v(y)]], 0.01, '#8a321d'); }
      band(0.85, 1.06, '#e2ac43'); line(0.85, 0.004); line(1.06, 0.004); line(0.875, 0.002, '#b62f20'); line(1.035, 0.002, '#b62f20');
      for (i = 0; i < 8; i++) { // lotus frieze, 8 motifs per 2 m tile
        var cx = (i + 0.5) / 8, base = v(0.885), top = v(1.03), mid = (base + top) / 2, pw = 0.028;
        var petal = function (dx, tilt) { return [[cx + dx, base], [cx + dx - pw * 0.7 + tilt, mid], [cx + dx + tilt * 2, top], [cx + dx + pw * 0.7 + tilt, mid]]; };
        [[-0.03, -0.012], [0.03, 0.012], [0, 0]].forEach(function (q) { var pp = petal(q[0], q[1]); P.fill(pp, '#b62f20'); P.ink(pp, 0.0022); });
        var lf = [[cx + 0.0625 - 0.02, mid], [cx + 0.0625, mid + (top - base) * 0.3], [cx + 0.0625 + 0.02, mid], [cx + 0.0625, mid - (top - base) * 0.3]];
        P.fill(lf, '#2f5a46'); P.ink(lf, 0.002);
      }
      band(3.02, 3.22, '#b62f20'); line(3.02, 0.004); line(3.22, 0.004);
      for (i = 0; i < 16; i++) { var a = i / 16, b = (i + 1) / 16, tri = [[a, v(3.04)], [(a + b) / 2, v(3.2)], [b, v(3.04)]]; P.fill(tri, i % 2 ? '#e2ac43' : '#284b60'); P.ink(tri, 0.0018); }
      if (H > 3.5) { band(3.4, H, '#e2ac43'); line(3.4, 0.004); }
    };
  }
  function lintelDepth(u, v) {
    if (v < 0.09 || v > 0.91) return 0.026;
    var d = 0.01, best = 0, nearR = false;
    [0.17, 0.5, 0.83].forEach(function (cx) {
      var dx = (u - cx) * 1.6, dy = (v - 0.5) * 0.34, r = Math.sqrt(dx * dx + dy * dy), th = Math.atan2(dy, dx), R = 0.12;
      if (r < R + 0.02) nearR = true;
      if (r < R) { var pet = Math.max(0, Math.cos(th * 8)); best = Math.max(best, 0.016 * (1 - r * r / (R * R)) * (0.35 + 0.65 * pet) + (r < 0.032 ? 0.012 * (1 - r / 0.032) + 0.006 : 0)); }
    });
    if (!nearR) { var wv = 0.5 + 0.2 * Math.sin(u * Math.PI * 12), dv = Math.abs(v - wv); if (dv < 0.06) best = Math.max(best, 0.009 * (1 - dv / 0.06)); }
    return d + best;
  }

  function buildShell(A, sc) {
    sc.staticDefault = true;
    var R = ROOM, T = 0.2, W = R.window, Dd = R.door, fh = R.h + 0.4, ext = R.x1 + T, rnd = rng(1234), i, k;
    // ---------- materials
    var plaster = A.mat({ color: '#ffffff', rough: 0.93, outline: 0, texSize: [1024, 2048], repeat: 'x', paint: plasterPaint(R.h) });
    var facade = A.mat({ color: '#ffffff', rough: 0.93, outline: 0, texSize: [1024, 2048], repeat: 'x', paint: plasterPaint(fh, '#a8452a') });
    var earth = A.mat({ color: '#ffffff', rough: 0.96, outline: 0, repeat: true, paint: function (c, w, h, P) { P.wash('#b98d5c', 0.05); for (var i = 0; i < 10; i++) P.stroke([[P.rand(), P.rand()], [P.rand(), P.rand()]], 0.01, '#a77c4e'); } });
    var stone = A.mat({ color: '#ffffff', rough: 0.8, outline: 0.004, paint: function (c, w, h, P) { P.wash('#9b958a', 0.06); } });
    function grainPaint(base, dark, n, stains) {
      return function (c, w, h, P) {
        P.wash(base, 0.045);
        for (var i = 0; i < n; i++) { var y = i / n + P.rand() * 0.6 / n; P.stroke([[0, y], [0.33, y + (P.rand() - 0.5) * 0.02], [0.66, y + (P.rand() - 0.5) * 0.02], [1, y]], 0.0016 + P.rand() * 0.0025, dark); }
        if (P.rand() < 0.5) { var kx = 0.2 + P.rand() * 0.6, ky = P.rand(); c.strokeStyle = dark; c.lineWidth = 2; for (var r = 1; r < 4; r++) { c.beginPath(); c.ellipse(kx * w, (1 - ky) * h, r * 5, r * 2.2, 0, 0, 6.3); c.stroke(); } }
        if (stains) stains(c, w, h, P);
      };
    }
    var wood = A.mat({ color: '#ffffff', rough: 0.72, outline: 0.0045, paint: grainPaint('#8a5a33', '#5e3b20', 16) });
    var timber = A.mat({ color: '#ffffff', rough: 0.8, outline: 0.006, paint: grainPaint('#5f3b21', '#3f2614', 12) });
    var top = A.mat({ color: '#ffffff', rough: 0.6, outline: 0.006, texSize: 1024, paint: grainPaint('#a06d3e', '#6b4424', 26, function (c, w, h, P) {
      var pig = ['#b62f20', '#e2ac43', '#2f5a46', '#284b60', '#261710', '#d8c7a0'];
      for (var i = 0; i < 9; i++) { // jar rings
        var x = 0.1 + P.rand() * 0.8, y = 0.15 + P.rand() * 0.7, r = 10 + P.rand() * 14; c.strokeStyle = P.rand() < 0.5 ? 'rgba(80,40,20,0.45)' : pig[i % pig.length]; c.globalAlpha = 0.55; c.lineWidth = 2 + P.rand() * 2;
        c.beginPath(); c.arc(x * w, (1 - y) * h, r, P.rand() * 2, P.rand() * 2 + 4.2); c.stroke(); c.globalAlpha = 1;
      }
      for (i = 0; i < 14; i++) { var x0 = P.rand(), y0 = P.rand(), d = 0.03 + P.rand() * 0.08; c.globalAlpha = 0.75; P.stroke([[x0, y0], [x0 + d, y0 + (P.rand() - 0.5) * 0.04], [x0 + d * 1.6, y0 + (P.rand() - 0.5) * 0.03]], 0.006 + P.rand() * 0.008, pig[i % 5]); c.globalAlpha = 1; }
      for (i = 0; i < 4; i++) { var bx = 0.15 + P.rand() * 0.7, by = 0.2 + P.rand() * 0.6, pts = []; for (var a = 0; a < 9; a++) { var ang = a / 9 * 6.283, rr = 0.012 + P.rand() * 0.014; pts.push([bx + Math.cos(ang) * rr, by + Math.sin(ang) * rr * 2]); } c.globalAlpha = 0.6; P.fill(pts, pig[(i * 2) % 5]); c.globalAlpha = 1; }
    }) });
    var dark = A.mat({ color: '#2a1b11', rough: 0.95, outline: 0 });
    var ceil = A.mat({ color: '#ffffff', rough: 0.95, outline: 0, repeat: true, paint: function (c, w, h, P) { P.wash('#b89c72', 0.04); for (var i = 1; i < 6; i++) P.stroke([[i / 6, 0], [i / 6, 1]], 0.004, '#6b5034'); } });
    function panelPaint(c, w, h, P) {
      P.wash('#b62f20', 0.04);
      var o = [[0.05, 0.1], [0.95, 0.1], [0.95, 0.9], [0.05, 0.9]]; P.fill(o, '#e2ac43'); P.ink(o, 0.008);
      var q = [[0.1, 0.2], [0.9, 0.2], [0.9, 0.8], [0.1, 0.8]]; P.fill(q, '#2f5a46'); P.ink(q, 0.006);
      for (var i = 0; i < 5; i++) { var cx = 0.18 + i * 0.16; var pp = [[cx, 0.3], [cx - 0.045, 0.5], [cx, 0.7], [cx + 0.045, 0.5]]; P.fill(pp, '#b62f20'); P.ink(pp, 0.004); }
    }
    var panel = A.mat({ color: '#ffffff', rough: 0.7, outline: 0.004, paint: panelPaint });
    var skirt = A.mat({ color: '#ffffff', rough: 0.7, outline: 0.004, texSize: [1024, 128], paint: function (c, w, h, P) {
      P.wash('#b62f20', 0.03); for (var i = 0; i < 24; i++) { var a = i / 24, b = (i + 1) / 24, t = [[a, 0.15], [(a + b) / 2, 0.85], [b, 0.15]]; P.fill(t, i % 2 ? '#e2ac43' : '#2f5a46'); P.ink(t, 0.0015); }
    } });
    var iron = A.mat({ color: '#38312c', rough: 0.42, metal: 0.65, outline: 0.0015 });
    var brass = A.mat({ color: '#b8913f', rough: 0.35, metal: 0.8, outline: 0.0015 });
    var lampMat = A.mat({ color: '#d79b3a', rough: 0.45, metal: 0.3, outline: 0.003 });
    var bulb = A.mat({ color: '#fff4d6', emissive: '#ffd89a', emissiveStrength: 2.2, outline: 0 });
    var lintelMat = A.mat({ color: '#ffffff', rough: 0.7, outline: 0.005, texSize: [1024, 256], paint: function (c, w, h, P) {
      P.wash('#2f5a46', 0.03);
      P.fill([[0, 0], [1, 0], [1, 0.09], [0, 0.09]], '#e2ac43'); P.fill([[0, 0.91], [1, 0.91], [1, 1], [0, 1]], '#e2ac43');
      for (var s = 0; s < 120; s++) { var u0 = s / 120, wv = 0.5 + 0.2 * Math.sin(u0 * Math.PI * 12), u1 = (s + 1) / 120, wv1 = 0.5 + 0.2 * Math.sin(u1 * Math.PI * 12); c.strokeStyle = '#e2ac43'; c.lineWidth = 7; c.beginPath(); c.moveTo(u0 * w, (1 - wv) * h); c.lineTo(u1 * w, (1 - wv1) * h); c.stroke(); }
      [0.17, 0.5, 0.83].forEach(function (cx) {
        var rx = 0.12 / 1.6 * w, ry = 0.12 / 0.34 * h; c.fillStyle = '#2f5a46'; c.beginPath(); c.ellipse(cx * w, h / 2, rx * 1.1, ry * 1.1, 0, 0, 6.3); c.fill();
        for (var p = 0; p < 8; p++) { var a = p / 8 * 6.283; c.save(); c.translate(cx * w + Math.cos(a) * rx * 0.55, h / 2 - Math.sin(a) * ry * 0.55); c.scale(1, ry / rx); c.rotate(-a); c.fillStyle = '#b62f20'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, 0, rx * 0.45, rx * 0.2, 0, 0, 6.3); c.fill(); c.stroke(); c.restore(); }
        c.fillStyle = '#e2ac43'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.ellipse(cx * w, h / 2, 0.032 / 1.6 * w, 0.032 / 0.34 * h, 0, 0, 6.3); c.fill(); c.stroke();
      });
      c.strokeStyle = INK; c.lineWidth = 3; [0.09, 0.91].forEach(function (v) { c.beginPath(); c.moveTo(0, (1 - v) * h); c.lineTo(w, (1 - v) * h); c.stroke(); });
    } });

    function wallUV(g, H) { return planarUV(g, function (x, y, z, nx, ny, nz) { return Math.abs(nx) > Math.abs(nz) ? -z / 2 : x / 2; }, function (x, y) { return y / H; }); }
    function wall(name, x0, x1, y0, y1, z0, z1, mat, H) {
      var g = box(x1 - x0, y1 - y0, z1 - z0, { bevel: 0 }).translate((x0 + x1) / 2, y0, (z0 + z1) / 2);
      return A.add(wallUV(g, H || R.h), mat || plaster, { name: name });
    }

    // ---------- floor: individual boards, staggered joints, worn traffic paths in the paint
    var boards = [], x = R.x0;
    while (x < R.x1 - 0.05) {
      var bw = Math.min(0.17 + rnd() * 0.06, R.x1 - x), z = R.z0, first = true;
      while (z < R.z1 - 0.05) {
        var bl = first ? 0.5 + rnd() * 2.4 : 1.8 + rnd() * 1.4; first = false; bl = Math.min(bl, R.z1 - z);
        boards.push([x, z, bw, bl, rnd()]); z += bl;
      }
      x += bw;
    }
    var floorMat = A.mat({ color: '#ffffff', rough: 0.55, outline: 0, texSize: [1024, 2048], paint: function (c, w, h, P) {
      var tints = ['#7b4b2b', '#84532f', '#704328', '#8a5833', '#7e4f2e'];
      function U(x) { return (x - R.x0) / (R.x1 - R.x0) * w; } function V(z) { return (1 - (z - R.z0) / (R.z1 - R.z0)) * h; }
      boards.forEach(function (b, i) {
        var x0 = U(b[0]), x1 = U(b[0] + b[2]), y0 = V(b[1] + b[3]), y1 = V(b[1]);
        c.fillStyle = tints[Math.floor(b[4] * tints.length)]; c.fillRect(x0, y0, x1 - x0, y1 - y0);
        c.strokeStyle = 'rgba(52,30,16,0.4)'; c.lineWidth = 1.2;
        for (var g = 0; g < 5; g++) { var gx = x0 + (x1 - x0) * (0.12 + g * 0.19 + (P.rand() - 0.5) * 0.06); c.beginPath(); c.moveTo(gx, y0); c.bezierCurveTo(gx + (P.rand() - 0.5) * 6, y0 + (y1 - y0) * 0.33, gx + (P.rand() - 0.5) * 6, y0 + (y1 - y0) * 0.66, gx + (P.rand() - 0.5) * 4, y1); c.stroke(); }
        if (b[4] < 0.22) { var kx = (x0 + x1) / 2, ky = y0 + (y1 - y0) * (0.2 + b[4] * 3); for (var r = 1; r < 4; r++) { c.beginPath(); c.ellipse(kx, ky, r * 2.4, r * 6, 0, 0, 6.3); c.stroke(); } }
        c.strokeStyle = 'rgba(30,16,8,0.75)'; c.lineWidth = 2; c.strokeRect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2);
      });
      function wear(cx, cz, rx, rz, a) {
        var g = c.createRadialGradient(U(cx), V(cz), 0, U(cx), V(cz), 1); g.addColorStop(0, 'rgba(214,178,128,' + a + ')'); g.addColorStop(1, 'rgba(214,178,128,0)');
        c.save(); c.translate(U(cx), V(cz)); c.scale(rx / (R.x1 - R.x0) * w, rz / (R.z1 - R.z0) * h); c.translate(-U(cx), -V(cz)); c.fillStyle = g; c.beginPath(); c.arc(U(cx), V(cz), 1, 0, 6.3); c.fill(); c.restore();
      }
      for (var zz = -5.5; zz <= 5.8; zz += 0.6) wear(0.5, zz, 0.9, 0.7, 0.2);
      wear(-0.9, 3.45, 1.2, 0.6, 0.3); wear(2.0, 3.8, 1.1, 0.45, 0.28); wear(-1.0, -3.2, 1.3, 0.5, 0.22); wear(1.4, -1.0, 0.7, 1.2, 0.16); wear(0, 5.6, 0.7, 0.5, 0.32);
    } });
    var floorG = merge(boards.map(function (b) {
      return box(b[2] - 0.004, 0.03, b[3] - 0.004, { bevel: 0.0035 }).translate(b[0] + b[2] / 2, -0.03 + (b[4] - 0.5) * 0.0024, b[1] + b[3] / 2);
    }));
    planarUV(floorG, function (x) { return (x - R.x0) / (R.x1 - R.x0); }, function (x, y, z) { return (z - R.z0) / (R.z1 - R.z0); });
    A.add(floorG, floorMat, { name: 'floor' });
    A.add(box(R.x1 - R.x0 + 2 * T, 0.1, R.z1 - R.z0 + 2 * T, { bevel: 0 }), dark, { pos: [0, -0.14, 0], name: 'subfloor' });
    // courtyard, threshold stone, step
    var cy = box(12, 0.1, 6, { uv: 'world', bevel: 0 }); for (i = 0; i < cy.uv.length; i++) cy.uv[i] /= 1.5;
    A.add(cy, earth, { pos: [0, -0.12, R.z1 + 3 + T], name: 'courtyard' });
    A.add(box(1.5, 0.05, 0.42, { bevel: 0.01 }), stone, { pos: [0, -0.03, R.z1 + T / 2 + 0.05], name: 'threshold' });
    A.add(box(1.7, 0.1, 0.45, { bevel: 0.015 }), stone, { pos: [0, -0.1, R.z1 + T + 0.4], name: 'step' });
    wall('court-wall-l', -6, -5.7, 0, 1.3, R.z1 + T, R.z1 + 6, facade, fh); wall('court-wall-r', 5.7, 6, 0, 1.3, R.z1 + T, R.z1 + 6, facade, fh);
    A.add(box(0.42, 0.08, 6, { bevel: 0.015 }), stone, { pos: [-5.85, 1.3, R.z1 + 3.1] }); A.add(box(0.42, 0.08, 6, { bevel: 0.015 }), stone, { pos: [5.85, 1.3, R.z1 + 3.1] });

    // ---------- walls
    wall('wall-back', R.x0 - T, R.x1 + T, 0, R.h, R.z0 - T, R.z0);
    wall('wall-left', R.x0 - T, R.x0, 0, R.h, R.z0, R.z1);
    wall('wall-right-a', R.x1, ext, 0, R.h, R.z0, W.z0); wall('wall-right-b', R.x1, ext, 0, R.h, W.z1, R.z1);
    wall('wall-right-sill', R.x1, ext, 0, W.sill, W.z0, W.z1); wall('wall-right-head', R.x1, ext, W.head, R.h, W.z0, W.z1);
    wall('wall-front-l', R.x0 - T, Dd.x0 - 0.12, 0, fh, R.z1, R.z1 + T, facade, fh); wall('wall-front-r', Dd.x1 + 0.12, R.x1 + T, 0, fh, R.z1, R.z1 + T, facade, fh);
    wall('wall-front-head', Dd.x0 - 0.12, Dd.x1 + 0.12, Dd.h + 0.1, fh, R.z1, R.z1 + T, facade, fh);
    A.add(box(R.x1 - R.x0 + 2 * T + 0.1, 0.1, T + 0.12, { bevel: 0.015 }), stone, { pos: [0, fh, R.z1 + T / 2], name: 'parapet-coping' });

    // ---------- roof: slab, beams, wall plates, purlins (cast sun shadows, not sky-AO)
    var noTop = { topShadow: false };
    A.add(box(R.x1 - R.x0 + 2 * T, 0.2, R.z1 - R.z0 + 2 * T, { bevel: 0 }), ceil, { pos: [0, R.h, 0], name: 'roof', topShadow: false });
    for (z = R.z0 + 0.75; z < R.z1; z += 1.5) A.add(box(7.0, 0.22, 0.18, { bevel: 0.012 }), timber, { pos: [0, R.beamY - 0.04, z], name: 'beam', topShadow: false });
    [R.x0 + 0.08, R.x1 - 0.08].forEach(function (px) { A.add(box(0.16, 0.16, 12, { bevel: 0.012 }), timber, { pos: [px, R.beamY - 0.06, 0], topShadow: false }); });
    for (x = R.x0 + 0.35; x < R.x1 - 0.2; x += 0.45) A.add(box(0.07, 0.07, 12, { bevel: 0.006 }), timber, { pos: [x, R.beamY + 0.18, 0], topShadow: false });

    // ---------- door: jambs, carved lintel (relief), interior lintel, plank leaves with battens and hinges
    A.add(box(0.14, Dd.h + 0.1, T + 0.08, { bevel: 0.01 }), timber, { pos: [Dd.x0 - 0.06, 0, R.z1 + T / 2], name: 'door-jamb-l' });
    A.add(box(0.14, Dd.h + 0.1, T + 0.08, { bevel: 0.01 }), timber, { pos: [Dd.x1 + 0.06, 0, R.z1 + T / 2], name: 'door-jamb-r' });
    A.add(box(1.5, 0.12, T + 0.1, { bevel: 0.012 }), timber, { pos: [0, Dd.h, R.z1 + T / 2], name: 'door-head' });
    var lin = relief(1.6, 0.34, 72, lintelDepth, { thickness: 0.03 });
    A.add(lin, lintelMat, { pos: [0, Dd.h + 0.14, R.z1 + T + 0.03], name: 'door-lintel-carved' });
    A.add(box(1.7, 0.04, 0.09, { bevel: 0.008 }), timber, { pos: [0, Dd.h + 0.48, R.z1 + T + 0.04] });
    A.add(box(1.4, 0.14, 0.08, { bevel: 0.01 }), timber, { pos: [0, Dd.h + 0.02, R.z1 - 0.04], name: 'door-lintel-in' });
    [-1, 1].forEach(function (s) {
      var hg = A.group({ pos: [s * 0.53, 0.02, R.z1 - 0.01], rot: [0, s * -100, 0], name: s < 0 ? 'door-leaf-l' : 'door-leaf-r' });
      for (var p = 0; p < 3; p++) A.add(box(0.163, 2.1, 0.04, { bevel: 0.005 }).translate(-s * (0.085 + p * 0.166), 0, -0.02), wood, { parent: hg });
      [0.25, 1.05, 1.85].forEach(function (y) { A.add(box(0.46, 0.08, 0.025, { bevel: 0.005 }).translate(-s * 0.25, y, -0.052), wood, { parent: hg }); });
      [0.3, 1.8].forEach(function (y) { A.add(box(0.3, 0.035, 0.006, { bevel: 0.002 }).translate(-s * 0.15, y, 0.003), iron, { parent: hg }); A.add(cyl(0.012, 0.012, 0.12, 12).translate(0, y - 0.04, 0), iron, { parent: hg }); });
      A.add(tube(Array.from({ length: 17 }, function (_, q) { var a = q / 16 * 6.283; return [-s * 0.42 + Math.cos(a) * 0.045, 1.05 + Math.sin(a) * 0.045, -0.08]; }), 0.006, 8, { closed: true, caps: false }), iron, { parent: hg });
    });

    // ---------- window: frame, sill, turned bars, louvred shutters with strap hinges
    var wz = (W.z0 + W.z1) / 2, wh = W.head - W.sill;
    A.add(box(0.32, 0.05, W.z1 - W.z0 + 0.24, { bevel: 0.008 }), wood, { pos: [R.x1 + 0.06, W.sill - 0.05, wz], name: 'window-sill' });
    A.add(box(0.26, 0.1, W.z1 - W.z0 + 0.2, { bevel: 0.01 }), timber, { pos: [R.x1 + 0.1, W.head, wz] });
    [W.z0, W.z1].forEach(function (zz) { A.add(box(0.22, wh, 0.06, { bevel: 0.008 }), timber, { pos: [R.x1 + 0.1, W.sill, zz + (zz === W.z0 ? 0.03 : -0.03)] }); });
    var bar = lathe([[0, 0], [0.03, 0], [0.03, 0.05], [0.021, 0.075], [0.019, 0.4], [0.03, 0.62], [0.021, 0.7], [0.03, 0.78], [0.019, 1.0], [0.021, 1.32], [0.03, 1.35], [0.03, wh], [0, wh]], 16);
    for (i = 1; i <= 5; i++) A.add(bar.clone(), wood, { pos: [R.x1 + 0.1, W.sill, W.z0 + (W.z1 - W.z0) * i / 6], name: 'window-bar' });
    var shutters = [];
    [[W.z0 + 0.06, 1], [W.z1 - 0.06, -1]].forEach(function (e) {
      var hg = A.group({ pos: [R.x1 - 0.02, W.sill + 0.02, e[0]], rot: [0, e[1] * -108, 0], name: e[1] > 0 ? 'shutter-s' : 'shutter-n', static: false });
      var lw = (W.z1 - W.z0) / 2 - 0.07, lh = wh - 0.06, sgn = e[1];
      [0.025, lw - 0.025].forEach(function (zc) { A.add(box(0.03, lh, 0.05, { bevel: 0.004 }).translate(-0.02, 0, sgn * zc), wood, { parent: hg }); });
      [0, lh - 0.06].forEach(function (y) { A.add(box(0.03, 0.06, lw - 0.06, { bevel: 0.004 }).translate(-0.02, y, sgn * lw / 2), wood, { parent: hg }); });
      for (var s = 0; s < 15; s++) A.add(box(0.008, 0.07, lw - 0.1, { bevel: 0.002 }).rotate(0, 0, 0).translate(0, -0.035, 0).rotate(0, 0, 38).translate(-0.02, 0.1 + s * 0.083, sgn * lw / 2), wood, { parent: hg });
      [0.12, lh - 0.12].forEach(function (y) {
        A.add(box(0.005, 0.028, 0.2, { bevel: 0.0015 }).translate(-0.04, y, sgn * 0.1), iron, { parent: hg });
        A.add(cyl(0.009, 0.009, 0.07, 10).translate(-0.02, y - 0.02, 0), iron, { parent: hg });
      });
      A.add(cyl(0.012, 0.012, 0.03, 12).rotate(0, 0, 90).translate(-0.05, lh / 2, sgn * (lw - 0.04)), brass, { parent: hg });
      hg.base = hg.rot[1]; shutters.push(hg);
    });

    // ---------- worktable (anchor-local)
    var wt = A.group({ at: 'worktable', name: 'worktable' });
    A.add(box(1.8, 0.05, 0.9, { bevel: 0.008 }), top, { parent: wt, pos: [0, 0.73, 0], name: 'worktable-top' });
    [[-0.82, -0.37], [0.82, -0.37], [-0.82, 0.37], [0.82, 0.37]].forEach(function (q) {
      A.add(box(0.075, 0.73, 0.075, { bevel: 0.008 }), wood, { parent: wt, pos: [q[0], 0, q[1]] });
      A.add(box(0.03, 0.05, 0.032, { bevel: 0.004 }), wood, { parent: wt, pos: [q[0] + Math.sign(q[0]) * 0.052, 0.6, q[1]] });
      A.add(box(0.03, 0.04, 0.032, { bevel: 0.004 }), wood, { parent: wt, pos: [q[0] + Math.sign(q[0]) * 0.052, 0.11, q[1]] });
      A.add(cyl(0.008, 0.008, 0.012, 10).rotate(90, 0, 0), timber, { parent: wt, pos: [q[0], 0.67, q[1] + Math.sign(q[1]) * 0.043] });
      A.add(cyl(0.008, 0.008, 0.012, 10).rotate(90, 0, 0), timber, { parent: wt, pos: [q[0], 0.15, q[1] + Math.sign(q[1]) * 0.043] });
    });
    A.add(box(1.57, 0.1, 0.03, { bevel: 0.005 }), wood, { parent: wt, pos: [0, 0.62, -0.37] }); A.add(box(1.57, 0.1, 0.03, { bevel: 0.005 }), wood, { parent: wt, pos: [0, 0.62, 0.37] });
    A.add(box(0.03, 0.1, 0.67, { bevel: 0.005 }), wood, { parent: wt, pos: [-0.82, 0.62, 0] }); A.add(box(0.03, 0.1, 0.67, { bevel: 0.005 }), wood, { parent: wt, pos: [0.82, 0.62, 0] });
    A.add(box(0.05, 0.05, 0.67, { bevel: 0.005 }), wood, { parent: wt, pos: [-0.82, 0.11, 0] }); A.add(box(0.05, 0.05, 0.67, { bevel: 0.005 }), wood, { parent: wt, pos: [0.82, 0.11, 0] });
    A.add(box(1.57, 0.05, 0.05, { bevel: 0.005 }), wood, { parent: wt, pos: [0, 0.11, -0.37] });
    for (i = 0; i < 6; i++) A.add(box(1.56, 0.018, 0.1, { bevel: 0.003 }), wood, { parent: wt, pos: [0, 0.16, -0.3 + i * 0.12], name: i ? '' : 'worktable-lowshelf' });
    // tool rack along the back edge: slotted holder + peg board
    var rk = A.group({ parent: wt, pos: [-0.15, 0.78, -0.37], name: 'tool-rack' });
    A.add(box(1.1, 0.05, 0.07, { bevel: 0.005 }), wood, { parent: rk });
    for (i = 0; i <= 12; i++) A.add(box(0.012, 0.03, 0.07, { bevel: 0.002 }), timber, { parent: rk, pos: [-0.54 + i * 0.09, 0.05, 0] });
    A.add(box(0.035, 0.36, 0.035, { bevel: 0.005 }), wood, { parent: rk, pos: [-0.56, 0, -0.045] }); A.add(box(0.035, 0.36, 0.035, { bevel: 0.005 }), wood, { parent: rk, pos: [0.56, 0, -0.045] });
    A.add(box(1.16, 0.12, 0.018, { bevel: 0.004 }), wood, { parent: rk, pos: [0, 0.22, -0.045] });
    for (i = 0; i < 9; i++) A.add(cyl(0.006, 0.007, 0.06, 8).rotate(90, 0, 0).translate(0, 0, 0.0), timber, { parent: rk, pos: [-0.48 + i * 0.12, 0.27, -0.035] });
    // bench vise at the right end
    var vs = A.group({ parent: wt, pos: [0.86, 0.63, 0.42], name: 'vise' });
    A.add(box(0.07, 0.14, 0.3, { bevel: 0.006 }), wood, { parent: vs, pos: [0.06, 0, 0] });
    A.add(cyl(0.016, 0.016, 0.22, 14).rotate(0, 0, 90).translate(0.2, 0.07, 0), wood, { parent: vs });
    A.add(tube([[0.2, 0.07, -0.13], [0.2, 0.07, 0.13]], 0.009, 8, { smooth: false }), wood, { parent: vs });
    // stools
    function stool(o, hgt) {
      var g = A.group(o);
      A.add(lathe([[0, hgt - 0.045], [0.155, hgt - 0.045], [0.17, hgt - 0.03], [0.17, hgt - 0.012], [0.155, hgt], [0, hgt]], 28), top, { parent: g });
      var feet = [];
      for (var k = 0; k < 3; k++) { var a = (k * 120 + (o.twist || 0)) * D2R; feet.push([Math.sin(a), Math.cos(a)]); A.add(tube([[Math.sin(a) * 0.1, hgt - 0.04, Math.cos(a) * 0.1], [Math.sin(a) * 0.18, 0, Math.cos(a) * 0.18]], function (t) { return 0.02 - 0.006 * t; }, 10, { smooth: false }), wood, { parent: g }); }
      var rh = hgt * 0.35, rr = 0.1 + 0.08 * (1 - rh / hgt) * 0.98;
      for (k = 0; k < 3; k++) { var f0 = feet[k], f1 = feet[(k + 1) % 3]; A.add(tube([[f0[0] * rr, rh, f0[1] * rr], [f1[0] * rr, rh, f1[1] * rr]], 0.009, 8, { smooth: false }), wood, { parent: g }); }
      return g;
    }
    stool({ at: 'stool', name: 'stool' }, 0.45);
    stool({ pos: [-0.45, 0, -3.25], name: 'stool-2', twist: 40 }, 0.34);

    // ---------- shelves (local x along wall, +z toward room, wall at z=-0.2)
    var sh = A.group({ at: 'shelves', name: 'shelves' });
    [-1.2, 1.2].forEach(function (sx) { A.add(box(0.03, 2.0, 0.4, { bevel: 0.006 }), wood, { parent: sh, pos: [sx, 0, 0] }); });
    A.add(box(2.46, 0.035, 0.43, { bevel: 0.008 }), wood, { parent: sh, pos: [0, 2.0, 0] });
    A.add(box(2.37, 1.95, 0.012, { bevel: 0.002 }), wood, { parent: sh, pos: [0, 0.05, -0.19], name: 'shelves-back' });
    var brk = extrude([[0, 0], [0.19, 0], [0.19, -0.03], [0.05, -0.16], [0, -0.16]], 0.025).translate(0, 0, -0.0125).rotate(0, -90, 0);
    [0.40, 0.85, 1.30, 1.75].forEach(function (y, si) {
      A.add(box(2.37, 0.025, 0.38, { bevel: 0.004 }), wood, { parent: sh, pos: [0, y - 0.025, 0], name: 'shelf' + si });
      A.add(box(2.37, 0.04, 0.02, { bevel: 0.004 }), timber, { parent: sh, pos: [0, y - 0.04, 0.19] });
      [-0.6, 0.6].forEach(function (bx) { A.add(brk.clone(), timber, { parent: sh, pos: [bx, y - 0.025, -0.19] }); });
    });
    A.add(box(2.37, 0.08, 0.02, { bevel: 0.004 }), timber, { parent: sh, pos: [0, 0, 0.18] });

    // ---------- storyteller stage
    var sg = A.group({ at: 'stage', name: 'stage' });
    var deck = A.mat({ color: '#ffffff', rough: 0.66, outline: 0.005, paint: grainPaint('#a3713f', '#6e4626', 18) });
    for (i = 0; i < 8; i++) A.add(box(0.298, 0.04, 1.2, { bevel: 0.005 }), deck, { parent: sg, pos: [-1.05 + i * 0.3, 0.28, 0] });
    A.add(box(2.36, 0.01, 1.16, { bevel: 0 }), dark, { parent: sg, pos: [0, 0.005, 0] });
    [-1.15, 0, 1.15].forEach(function (x) { [-0.55, 0.55].forEach(function (z) { A.add(box(0.07, 0.28, 0.07, { bevel: 0.006 }), wood, { parent: sg, pos: [x, 0, z] }); }); });
    A.add(box(2.4, 0.28, 0.025, { bevel: 0.004 }), wood, { parent: sg, pos: [0, 0, -0.59] });
    A.add(box(0.025, 0.28, 1.2, { bevel: 0.004 }), wood, { parent: sg, pos: [-1.19, 0, 0] }); A.add(box(0.025, 0.28, 1.2, { bevel: 0.004 }), wood, { parent: sg, pos: [1.19, 0, 0] });
    A.add(box(2.42, 0.07, 0.03, { bevel: 0.005 }), skirt, { parent: sg, pos: [0, 0.21, 0.61], name: 'stage-skirt' });
    A.add(box(0.5, 0.14, 0.3, { bevel: 0.01 }), wood, { parent: sg, pos: [0.6, 0, 0.78], name: 'stage-step' });
    [-1.1, 1.1].forEach(function (x) { A.add(lathe([[0, 0], [0.045, 0], [0.045, 0.06], [0.032, 0.09], [0.03, 2.2], [0.04, 2.25], [0.04, 2.3], [0, 2.3]], 16), wood, { parent: sg, pos: [x, 0.32, -0.5] }); });
    A.add(tube([[-1.15, 2.55, -0.5], [1.15, 2.55, -0.5]], 0.024, 12, { smooth: false }), wood, { parent: sg, name: 'stage-rail' });

    // ---------- back-wall scroll rail, map board, mask battens
    var sw = A.group({ at: 'scrollwall', name: 'scrollwall' });
    A.add(tube([[-3.2, 3.0, 0.1], [3.2, 3.0, 0.1]], 0.022, 12, { smooth: false }), wood, { parent: sw, name: 'scroll-rail' });
    [-3.0, -1.0, 1.0, 3.0].forEach(function (x) { A.add(box(0.035, 0.05, 0.12, { bevel: 0.004 }), iron, { parent: sw, pos: [x, 2.96, 0.06] }); A.add(tube(Array.from({ length: 13 }, function (_, q) { var a = q / 12 * 6.283; return [x, 3.0 + Math.sin(a) * 0.03, 0.1 + Math.cos(a) * 0.03]; }), 0.005, 6, { closed: true, caps: false }), iron, { parent: sw }); });
    var mw = A.group({ at: 'mapwall', name: 'mapwall' });
    A.add(box(1.7, 1.5, 0.025, { bevel: 0.004 }), wood, { parent: mw, pos: [0, 0.95, 0] });
    [[0, 0.93, 1.78, 0.05], [0, 2.43, 1.78, 0.05]].forEach(function (f) { A.add(box(f[2], f[3], 0.05, { bevel: 0.006 }), timber, { parent: mw, pos: [f[0], f[1], 0.012] }); });
    [-0.88, 0.88].forEach(function (x) { A.add(box(0.05, 1.55, 0.05, { bevel: 0.006 }), timber, { parent: mw, pos: [x, 0.93, 0.012] }); });
    var mk = A.group({ at: 'maskwall', name: 'maskwall' });
    [1.2, 1.75, 2.3].forEach(function (y) {
      A.add(box(2.2, 0.06, 0.03, { bevel: 0.005 }), wood, { parent: mk, pos: [0, y - 0.03, 0.02] });
      for (var px = -0.9; px <= 0.91; px += 0.45) A.add(lathe([[0, 0], [0.013, 0], [0.011, 0.06], [0.018, 0.07], [0, 0.075]], 12).rotate(90, 0, 0), timber, { parent: mk, pos: [px, y + 0.05, 0.035] });
    });

    // ---------- dispatch counter (local +z faces the room)
    var ct = A.group({ at: 'counter', name: 'counter' });
    A.add(box(1.7, 0.86, 0.52, { bevel: 0.008 }), wood, { parent: ct, pos: [0, 0.06, 0] });
    A.add(box(1.72, 0.06, 0.5, { bevel: 0.006 }), dark, { parent: ct, pos: [0, 0, 0] });
    A.add(box(1.84, 0.05, 0.62, { bevel: 0.01 }), top, { parent: ct, pos: [0, 0.9, 0], name: 'counter-top' });
    [-0.56, 0, 0.56].forEach(function (px) {
      A.add(box(0.5, 0.44, 0.02, { bevel: 0.006 }), panel, { parent: ct, pos: [px, 0.14, 0.265] });
      A.add(box(0.5, 0.17, 0.025, { bevel: 0.006 }), wood, { parent: ct, pos: [px, 0.66, 0.268] });
      A.add(lathe([[0, 0], [0.012, 0], [0.016, 0.012], [0.01, 0.022], [0, 0.024]], 12).rotate(90, 0, 0), brass, { parent: ct, pos: [px, 0.745, 0.28] });
    });
    // chest
    var ch = A.group({ at: 'chest', name: 'chest' });
    A.add(box(0.9, 0.44, 0.5, { bevel: 0.008 }), wood, { parent: ch });
    A.add(box(0.94, 0.06, 0.54, { bevel: 0.008 }), top, { parent: ch, pos: [0, 0.44, 0], name: 'chest-lid' });
    [-0.3, 0.3].forEach(function (px) { A.add(box(0.04, 0.505, 0.545, { bevel: 0.002 }), iron, { parent: ch, pos: [px, -0.001, 0] }); });
    A.add(box(0.06, 0.1, 0.012, { bevel: 0.002 }), iron, { parent: ch, pos: [0, 0.36, 0.26] });
    [-0.46, 0.46].forEach(function (px) { A.add(tube([[px, 0.28, -0.07], [px + Math.sign(px) * 0.04, 0.3, 0], [px, 0.28, 0.07]], 0.007, 8), iron, { parent: ch }); });

    // ---------- hanging lamp over the worktable
    var lp = A.group({ pos: [-0.9, 0, 2.6], name: 'lamp' });
    A.add(tube([[0, R.h, 0], [0, 2.32, 0]], 0.005, 6, { smooth: false }), iron, { parent: lp });
    A.add(lathe([[0.02, 0.18], [0.06, 0.15], [0.16, 0.02], [0.17, 0], [0.165, 0], [0.155, 0.02], [0.05, 0.15], [0.015, 0.17]], 32, { caps: false }), lampMat, { parent: lp, pos: [0, 2.16, 0] });
    A.add(ellipsoid(0.035, 0.045, 0.035, 14), bulb, { parent: lp, pos: [0, 2.17, 0], shadow: false });

    sc.staticDefault = false;
    A.onFrame(function (S) { shutters.forEach(function (h, i) { h.rot[1] = h.base + (S.reduced ? 0 : 1.4 * Math.sin(S.time * 0.35 + i * 1.7)); }); });
  }

  // ------------------------------------------------------------------ registry
  var DEFINES = [], MOUNTS = [];
  function define(fn) { DEFINES.push(fn); MOUNTS.forEach(function (m) { m._runDefine(fn); }); }

  // ------------------------------------------------------------------ shaders
  var VS = '#version 300 es\nlayout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec2 aUV;layout(location=3) in vec3 aHull;\n' +
    'uniform mat4 uModel,uVP;uniform mat3 uNM;uniform float uOutline;out vec3 vW;out vec3 vN;out vec2 vUV;\n' +
    'void main(){vec4 w=uModel*vec4(aPos,1.);vec3 hn=normalize(uNM*aHull);w.xyz+=hn*uOutline;vW=w.xyz;vN=normalize(uNM*aNor);vUV=aUV;gl_Position=uVP*w;}';
  var FS = '#version 300 es\nprecision highp float;precision highp sampler2DShadow;\nin vec3 vW;in vec3 vN;in vec2 vUV;out vec4 o;\n' +
    'uniform vec3 uColor,uEmissive,uInk,uSunDir,uTopDir,uSunCol,uTopCol,uSkyCol,uGndCol,uLampPos,uLampCol,uFillPos,uFillCol,uCam,uRoomMin,uRoomMax;uniform float uRough,uMetal,uAlphaTest,uExposure,uSunTx,uTopTx,uShaft;uniform int uMode,uSteps;\n' +
    'uniform sampler2D uMap;uniform sampler2DShadow uSunSM,uTopSM;uniform mat4 uSunVP,uTopVP;\n' +
    'const vec2 PD[12]=vec2[](vec2(-.326,-.406),vec2(-.840,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.480),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));\n' +
    'float shad(sampler2DShadow s,mat4 vp,vec3 n,vec3 L,float tx,float soft,float bias){float c=max(dot(n,L),0.);vec3 p=vW+n*(0.004+0.025*(1.-c));vec4 q4=vp*vec4(p,1.);vec3 q=q4.xyz/q4.w*.5+.5;\n' +
    ' if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.)return 1.;float r=0.;for(int i=0;i<12;i++)r+=texture(s,vec3(q.xy+PD[i]*tx*soft,q.z-bias));return r/12.;}\n' +
    'float shadT(vec3 n){vec3 p=vW+n*.02;vec4 q4=uTopVP*vec4(p,1.);vec3 q=q4.xyz/q4.w*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.)return 1.;float r=0.;for(int i=0;i<12;i+=2)r+=texture(uTopSM,vec3(q.xy+PD[i]*uTopTx*3.2,q.z-.0012));return r/6.;}\n' +
    'float roomAO(vec3 p,vec3 n){if(any(lessThan(p,uRoomMin-.06))||any(greaterThan(p,uRoomMax+.06)))return 1.;vec3 a=p-uRoomMin,b=uRoomMax-p,m=1.-abs(n);\n' +
    ' float ao=1.;ao*=1.-.42*(1.-smoothstep(0.,.75,a.x))*m.x;ao*=1.-.42*(1.-smoothstep(0.,.75,b.x))*m.x;ao*=1.-.42*(1.-smoothstep(0.,.75,a.z))*m.z;ao*=1.-.42*(1.-smoothstep(0.,.75,b.z))*m.z;\n' +
    ' ao*=1.-.45*(1.-smoothstep(0.,.55,a.y))*m.y;ao*=1.-.35*(1.-smoothstep(0.,.7,b.y))*m.y;return ao;}\n' +
    'float bayer(vec2 f){ivec2 q=ivec2(mod(f,4.));int i=q.x+q.y*4;int B[16]=int[](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(B[i])+.5)/16.;}\n' +
    'float shafts(){if(uSteps<=0)return 0.;vec3 ro=uCam,rd=vW-uCam;float L=length(rd);rd/=L;vec3 iv=1./rd,t0=(uRoomMin-ro)*iv,t1=(uRoomMax-ro)*iv,tn=min(t0,t1),tf=max(t0,t1);\n' +
    ' float a=max(max(tn.x,tn.y),max(tn.z,0.)),b=min(min(tf.x,tf.y),min(tf.z,L));if(b<=a)return 0.;float dt=(b-a)/float(uSteps),j=.5,s=0.;\n' +
    ' for(int i=0;i<32;i++){if(i>=uSteps)break;vec3 p=ro+rd*(a+(float(i)+j)*dt);vec4 q4=uSunVP*vec4(p,1.);vec3 q=q4.xyz*.5+.5;s+=texture(uSunSM,vec3(q.xy,q.z-.002));}\n' +
    ' float ph=.25+1.6*pow(max(dot(rd,uSunDir),0.),5.)+.25*pow(max(-dot(rd,uSunDir),0.),2.);return s*dt*ph;}\n' +
    'vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}\n' +
    'void main(){if(uMode==1){o=vec4(uInk,1.);return;}vec4 t=texture(uMap,vUV);if(t.a<uAlphaTest)discard;\n' +
    ' vec3 alb=uColor*pow(t.rgb,vec3(2.2));vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(uCam-vW);\n' +
    ' float sS=shad(uSunSM,uSunVP,n,uSunDir,uSunTx,1.6,0.0006);float sT=shadT(n);\n' +
    ' float rao=roomAO(vW,n);vec3 hemi=mix(uGndCol,uSkyCol,n.y*.5+.5);float ao=mix(.5,1.,sT)*rao;\n' +
    ' vec3 lv=uLampPos-vW;float ld=length(lv);vec3 ll=lv/ld;\n' +
    ' vec3 diff=hemi*ao+uSunCol*max(dot(n,uSunDir),0.)*sS+uTopCol*max(dot(n,uTopDir),0.)*sT*rao+uLampCol*max(dot(n,ll),0.)/(1.+ld*ld*1.4)*rao;\n' +
    ' vec3 fv=uFillPos-vW;float fd=length(fv);diff+=uFillCol*(max(dot(n,fv/fd),0.)*.8+.2)/(1.+fd*fd*.22)*rao*mix(.6,1.,sT);\n' +
    ' vec3 h=normalize(uSunDir+v);float shin=mix(90.,6.,uRough);float sp=pow(max(dot(n,h),0.),shin)*(1.-uRough)*.6*sS;\n' +
    ' vec3 h2=normalize(ll+v);float sp2=pow(max(dot(n,h2),0.),shin)*(1.-uRough)*.4/(1.+ld*ld);\n' +
    ' vec3 F0=mix(vec3(.04),alb,uMetal);vec3 col=alb*(1.-uMetal*.7)*diff+(uSunCol*sp+uLampCol*sp2)*F0*4.+uEmissive;\n' +
    ' col+=uSunCol*vec3(1.,.93,.8)*shafts()*uShaft;\n' +
    ' col=aces(col*uExposure);o=vec4(pow(col,vec3(1./2.2)),1.);}';
  var SVS = '#version 300 es\nlayout(location=0) in vec3 aPos;uniform mat4 uModel,uVP;void main(){gl_Position=uVP*uModel*vec4(aPos,1.);}';
  var SFS = '#version 300 es\nprecision mediump float;void main(){}';

  // ------------------------------------------------------------------ mount
  function mount(opts) {
    opts = opts || {};
    var canvas = opts.canvas, doc = root.document;
    if (!canvas) throw new Error('ArtisanRoom: canvas required');
    var mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
    function isReduced() { if (typeof opts.reduced === 'function') return !!opts.reduced(); if (typeof opts.reduced === 'boolean') return opts.reduced; return !!(mq && mq.matches); }
    var gl = null;
    try { gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) { gl = null; }
    if (!gl) {
      if (opts.onFallback) try { opts.onFallback('webgl2-unavailable'); } catch (e) { }
      var noop = function () { return api0; }, api0 = { fallback: true, seek: noop, pause: noop, resume: noop, resize: noop, destroy: noop, check: function () { return []; }, stats: function () { return null; } };
      return api0;
    }

    // ---- scene
    var sc = new Scene(), A = makeAPI(sc);
    Object.keys(ANCHORS).forEach(function (k) { var a = ANCHORS[k]; sc.anchors[k] = mkNode(sc, null, null, { pos: [a[0], a[1], a[2]], rot: [0, a[3], 0], name: '@' + k, static: true }); });
    buildShell(A, sc);
    function runDefine(fn) { try { fn(A); } catch (e) { console.warn('[ArtisanRoom] define failed', e); } dirty = true; schedule(); }

    // ---- route
    var info = STOPS.map(function (s) {
      var el = doc && doc.getElementById(s[0]), n = el ? parseInt(el.getAttribute('data-steps'), 10) : NaN;
      return { id: s[0], eye: s[1], tgt: s[2], fov: s[3], n: isNaN(n) ? STEPS[s[0]] : n };
    });
    var SPAN = 0.5, NS = info.length;
    function span(i) { return info[i].n > 0 ? SPAN : 0; }
    function gMax() { return NS - 1 + span(NS - 1); }
    function gOf(i, k) { var n = info[i].n; return i + (n ? span(i) * clamp(k, 0, n) / n : 0); }
    function locate(G) {
      G = clamp(G, 0, gMax()); var i = Math.min(Math.floor(G), NS - 1), sp = span(i), u = G - i, n = info[i].n;
      if (u <= sp + 1e-9 || i === NS - 1) return { i: i, k: n ? clamp(u / (sp || 1), 0, 1) * n : 0, t: 0 };
      return { i: i, k: n, t: (u - sp) / (1 - sp) };
    }
    function shot(i, k) {
      var s = info[i], ov = sc.stopOv[s.id] || {}, eye = ov.eye || s.eye, tgt = ov.target || s.tgt, fov = ov.fov || s.fov, n = s.n;
      function one(kk) {
        var st = ov.steps && ov.steps[kk];
        if (st) return { eye: st.eye || eye, tgt: st.target || tgt, fov: st.fov || fov };
        var f = n ? kk / n : 0, e = v3lerp(eye, tgt, 0.16 * f); e[1] += 0.04 * f;
        return { eye: e, tgt: tgt, fov: fov };
      }
      if (!n) return one(0);
      var k0 = Math.floor(clamp(k, 0, n)), k1 = Math.min(n, k0 + 1), e = smooth(k - k0), a = one(k0), b = one(k1);
      return { eye: v3lerp(a.eye, b.eye, e), tgt: v3lerp(a.tgt, b.tgt, e), fov: lerp(a.fov, b.fov, e) };
    }
    function angles(eye, tgt) { var d = sub(tgt, eye), l = len(d); return { yaw: Math.atan2(d[0], -d[2]), pitch: Math.asin(clamp(d[1] / (l || 1), -1, 1)), dist: l }; }
    function camAt(G) {
      var L = locate(G), A0 = shot(L.i, L.k);
      if (L.t <= 0) return { eye: A0.eye, tgt: A0.tgt, fov: A0.fov, loc: L };
      var B0 = shot(L.i + 1, 0), vias = VIAS[info[L.i].id] || [], pts = [A0.eye].concat(vias, [B0.eye]);
      var t = lerp(L.t, smooth(L.t), 0.6);
      // arc-length param over polyline, Catmull-Rom position
      var seg = [], tot = 0; for (var j = 0; j < pts.length - 1; j++) { var l = len(sub(pts[j + 1], pts[j])); seg.push(l); tot += l; }
      var dd = t * tot, s = 0; while (s < seg.length - 1 && dd > seg[s]) { dd -= seg[s]; s++; }
      var lt = seg[s] ? dd / seg[s] : 0, p0 = pts[Math.max(0, s - 1)], p1 = pts[s], p2 = pts[s + 1], p3 = pts[Math.min(pts.length - 1, s + 2)];
      if (s === 0) p0 = sub(scl(p1, 2), p2); if (s + 2 > pts.length - 1) p3 = sub(scl(p2, 2), p1);
      var t2 = lt * lt, t3 = t2 * lt, eye = [];
      for (var k = 0; k < 3; k++) eye[k] = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * lt + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      // view direction: interpolate yaw/pitch (shortest), with a walking glance along travel
      var a = angles(A0.eye, A0.tgt), b = angles(B0.eye, B0.tgt), dy = b.yaw - a.yaw;
      while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
      var es = smooth(L.t), yaw = a.yaw + dy * es, pitch = lerp(a.pitch, b.pitch, es), dist = lerp(a.dist, b.dist, es);
      var mv = sub(B0.eye, A0.eye); mv[1] = 0;
      if (len(mv) > 0.8) {
        var hy = Math.atan2(mv[0], -mv[2]), dh = hy - yaw; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
        var gw = 0.3 * Math.sin(Math.PI * L.t); if (Math.abs(dh) < 2.2) { yaw += dh * gw; pitch = lerp(pitch, -0.08, gw); }
      }
      if (!reduced) eye[1] += 0.012 * Math.sin(t * tot / 0.38 * Math.PI) * Math.sin(Math.PI * L.t); // footfall
      var dir = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
      return { eye: eye, tgt: add(eye, scl(dir, dist)), fov: lerp(A0.fov, B0.fov, es), loc: L };
    }
    function stateFor(G, time) {
      var L = locate(G), near = L.t > 0.5 ? L.i + 1 : L.i;
      return {
        time: time, G: G, id: info[near].id, step: near === L.i ? Math.round(L.k) : 0, reduced: reduced, loc: L,
        at: function (id) {
          var j = -1; for (var q = 0; q < NS; q++) if (info[q].id === id) j = q;
          if (j < 0) return { w: 0, k: 0 };
          if (j === L.i) return { w: L.t > 0 ? 1 - smooth(L.t) : 1, k: L.k };
          if (j === L.i + 1 && L.t > 0) return { w: smooth(L.t), k: 0 };
          return { w: 0, k: j < L.i ? info[j].n : 0 };
        }
      };
    }

    // ---- GL resources
    var nav = root.navigator || {}, scr = root.screen || { width: 1920, height: 1080 };
    var vwMin = Math.min(root.innerWidth || scr.width, root.innerHeight || scr.height);
    var low = opts.quality === 'low' || (opts.quality !== 'high' && (vwMin < 600 || /Mobi|Android|iPhone|iPad/i.test(nav.userAgent || '')));
    var gen = 0, prog, sprog, uni = {}, suni = {}, white, sunFB, topFB, sunTex, topTex, lost = false;
    var SUN_RES = low ? 1024 : 2048, TOP_RES = low ? 512 : 1024, SHAFT_STEPS = low ? 8 : 16, DPR_CAP = low ? 1.5 : 1.75;
    function compile(vs, fs) {
      function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; }
      var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
      return p;
    }
    function locs(p, names, o) { names.forEach(function (n) { o[n] = gl.getUniformLocation(p, n); }); }
    function shadowTarget(res) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, res, res);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      var fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
      gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return [fb, t];
    }
    function initGL() {
      gen++;
      prog = compile(VS, FS); sprog = compile(SVS, SFS);
      locs(prog, ['uModel', 'uVP', 'uNM', 'uOutline', 'uColor', 'uEmissive', 'uInk', 'uSunDir', 'uTopDir', 'uSunCol', 'uTopCol', 'uSkyCol', 'uGndCol', 'uLampPos', 'uLampCol', 'uCam', 'uRough', 'uMetal', 'uAlphaTest', 'uExposure', 'uSunTx', 'uTopTx', 'uMode', 'uMap', 'uSunSM', 'uTopSM', 'uSunVP', 'uTopVP', 'uRoomMin', 'uRoomMax', 'uShaft', 'uSteps', 'uFillPos', 'uFillCol'], uni);
      locs(sprog, ['uModel', 'uVP'], suni);
      white = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, white);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
      var s = shadowTarget(SUN_RES); sunFB = s[0]; sunTex = s[1]; s = shadowTarget(TOP_RES); topFB = s[0]; topTex = s[1];
    }
    function hullNormals(g) {
      var map = {}, out = new Float32Array(g.p.length), i, k;
      for (i = 0; i < g.p.length; i += 3) {
        k = Math.round(g.p[i] * 1e4) + ',' + Math.round(g.p[i + 1] * 1e4) + ',' + Math.round(g.p[i + 2] * 1e4);
        var a = map[k] || (map[k] = [0, 0, 0]); a[0] += g.n[i]; a[1] += g.n[i + 1]; a[2] += g.n[i + 2];
      }
      for (i = 0; i < g.p.length; i += 3) {
        k = Math.round(g.p[i] * 1e4) + ',' + Math.round(g.p[i + 1] * 1e4) + ',' + Math.round(g.p[i + 2] * 1e4);
        var v = norm(map[k]); out[i] = v[0]; out[i + 1] = v[1]; out[i + 2] = v[2];
      }
      return out;
    }
    function gpuGeom(g) {
      var G = g._gpu;
      if (G && G.gen === gen && G.ver === g.ver) return G;
      if (G && G.gen === gen) { // update in place (dynamic cloth)
        gl.bindBuffer(gl.ARRAY_BUFFER, G.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(g.p));
        gl.bindBuffer(gl.ARRAY_BUFFER, G.nb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(g.n));
        gl.bindBuffer(gl.ARRAY_BUFFER, G.hb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, hullNormals(g));
        G.ver = g.ver; return G;
      }
      if (!g.n.length) g.normals(true);
      var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      function buf(data, loc, size, usage) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); return b; }
      var usage = g.dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW, uv = g.uv.length === g.p.length / 3 * 2 ? g.uv : new Array(g.p.length / 3 * 2).fill(0);
      var pb = buf(new Float32Array(g.p), 0, 3, usage), nb = buf(new Float32Array(g.n), 1, 3, usage), ub = buf(new Float32Array(uv), 2, 2, gl.STATIC_DRAW), hb = buf(hullNormals(g), 3, 3, usage);
      var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(g.idx), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      var bd = g.bounds();
      g._gpu = G = { gen: gen, ver: g.ver, vao: vao, pb: pb, nb: nb, ub: ub, hb: hb, ib: ib, count: g.idx.length, c: bd.c, r: bd.r };
      return G;
    }
    function gpuTex(m) {
      if (!m.tex) return white;
      if (m._gpu && m._gpu.gen === gen) return m._gpu.t;
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      var rs = m.repeat === true || m.repeat === 'x', rt = m.repeat === true || m.repeat === 'y';
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rs ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, rt ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      var af = gl.getExtension('EXT_texture_filter_anisotropic'); if (af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      m._gpu = { gen: gen, t: t }; return t;
    }
    function freeGL() {
      if (gl.isContextLost()) return;
      sc.batches.forEach(function (b) { freeGeom(b.geom); });
      sc.nodes.forEach(function (n) {
        var G = n.geom && n.geom._gpu; if (G && G.gen === gen) { gl.deleteVertexArray(G.vao); [G.pb, G.nb, G.ub, G.hb, G.ib].forEach(function (b) { gl.deleteBuffer(b); }); n.geom._gpu = null; }
        var T = n.mat && n.mat._gpu; if (T && T.gen === gen) { gl.deleteTexture(T.t); n.mat._gpu = null; }
      });
      [sunTex, topTex, white].forEach(function (t) { gl.deleteTexture(t); }); [sunFB, topFB].forEach(function (f) { gl.deleteFramebuffer(f); });
      gl.deleteProgram(prog); gl.deleteProgram(sprog);
    }
    initGL();

    // ---- lighting
    var SUN0 = norm([0.72, 0.55, 0.42]), TOP = norm([0.12, 1, 0.18]);
    var LIGHT = {
      sunCol: scl([1.0, 0.84, 0.64], 3.4), topCol: scl([0.85, 0.9, 1.0], 0.55), sky: scl([0.62, 0.66, 0.74], 0.62), gnd: scl([0.55, 0.38, 0.25], 0.5),
      fillPos: [1.3, 0.7, 1.4], fillCol: scl([1.0, 0.78, 0.55], 0.9),
      lampPos: [-0.9, 2.12, 2.6], lampCol: scl([1.0, 0.68, 0.38], 1.3), exposure: 1.05, ink: hex(INK), shaft: 0.045
    };
    var BOX = [[-6.2, -0.2, -6.4], [6.2, 3.8, 11.2]];
    function lightVP(dir, res) {
      var c = scl(add(BOX[0], BOX[1]), 0.5), eye = add(c, scl(dir, 25)), up = Math.abs(dir[1]) > 0.95 ? [0, 0, -1] : [0, 1, 0], V = lookAt(eye, c, up);
      var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      for (var i = 0; i < 8; i++) { var p = xform(V, [BOX[i & 1][0], BOX[i >> 1 & 1][1], BOX[i >> 2 & 1][2]]); for (var k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); } }
      return mul(ortho(mn[0], mx[0], mn[1], mx[1], -mx[2] - 0.5, -mn[2] + 0.5), V);
    }

    // ---- frame state
    var reduced = isReduced(), cur = 0, target = 0, vel = 0, tw = null, raf = 0, dead = false, paused = false, onScreen = true, dirty = true;
    var t0 = root.performance ? root.performance.now() : Date.now(), lastLife = 0, W = 1, H = 1, frameMs = [], gapMs = [], lastFrameAt = 0;
    var life = opts.life !== false;

    function size() {
      var dpr = Math.min(opts.dpr || root.devicePixelRatio || 1, DPR_CAP), cw = canvas.clientWidth || root.innerWidth, ch = canvas.clientHeight || root.innerHeight;
      var px = cw * ch * dpr * dpr; if (px > 3.4e6) dpr *= Math.sqrt(3.4e6 / px);
      dpr *= resScale;
      W = Math.max(1, Math.round(cw * dpr)); H = Math.max(1, Math.round(ch * dpr));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      return [cw, ch];
    }
    function freeRect(cw, ch) {
      var portrait = cw / ch < 0.8, ins = opts.inset;
      if (typeof ins === 'function') ins = ins(cw, ch, portrait);
      if (!ins) ins = portrait ? { bottom: 0.45 } : cw / ch > 1.15 ? { right: 0.42 } : {};
      function px(v, d) { v = +v || 0; return v > 0 && v < 1 ? v * d : v; }
      var l = px(ins.left, cw), r = px(ins.right, cw), t = px(ins.top, ch), b = px(ins.bottom, ch);
      return { x: l, y: t, w: Math.max(1, cw - l - r), h: Math.max(1, ch - t - b), cw: cw, ch: ch };
    }
    function projFor(fov, fr) {
      var h0 = Math.tan(fov * D2R / 2), sw = 1.15 * h0, sh = h0;
      var k = Math.min(fr.w / (2 * sw), fr.h / (2 * sh)), halfT = (fr.ch / 2) / k, fovy = clamp(2 * Math.atan(halfT), 10 * D2R, 82 * D2R);
      var P = perspective(fovy, fr.cw / fr.ch, 0.05, 40);
      var sx = ((fr.x + fr.w / 2) / fr.cw) * 2 - 1, sy = 1 - ((fr.y + fr.h / 2) / fr.ch) * 2;
      for (var c = 0; c < 4; c++) { P[c * 4] += sx * P[c * 4 + 3]; P[c * 4 + 1] += sy * P[c * 4 + 3]; }
      return P;
    }
    function updateWorld(n) {
      if (n._f === frameNo) return n.world; n._f = frameNo;
      var L = compose(n.pos, n.rot, n.scale);
      n.world = n.parent ? mul(updateWorld(n.parent), L) : L;
      n.vis = n.visible && (!n.parent || n.parent.vis !== false && isVis(n.parent));
      return n.world;
    }
    function isVis(n) { while (n) { if (!n.visible) return false; n = n.parent; } return true; }
    var frameNo = 0;
    function planes(m) {
      var p = [], r = function (i) { return [m[i], m[4 + i], m[8 + i], m[12 + i]]; }, r3 = r(3);
      [r(0), r(1), r(2)].forEach(function (q) { p.push(q.map(function (v, i) { return r3[i] + v; })); p.push(q.map(function (v, i) { return r3[i] - v; })); });
      return p.map(function (q) { var l = Math.hypot(q[0], q[1], q[2]); return q.map(function (v) { return v / l; }); });
    }
    function staticChain(n) { while (n) { if (!n.static) return false; n = n.parent; } return true; }
    function freeGeom(g) { var G = g && g._gpu; if (G && G.gen === gen && !gl.isContextLost()) { gl.deleteVertexArray(G.vao); [G.pb, G.nb, G.ub, G.hb, G.ib].forEach(function (b) { gl.deleteBuffer(b); }); } if (g) g._gpu = null; }
    function buildBatches() { // merge static geometry per material → few draw calls
      sc.batches.forEach(function (b) { freeGeom(b.geom); });
      var groups = {}, keys = [];
      sc.batches = [];
      sc.nodes.forEach(function (n) {
        n.batched = false;
        if (!n.geom || n.geom.dynamic || !staticChain(n)) return;
        n.batched = true; if (!n.vis) return;
        var key = n.mat.id + '|' + (n.shadow ? 1 : 0) + '|' + (n.topShadow ? 1 : 0);
        if (!groups[key]) { groups[key] = { mat: n.mat, shadow: n.shadow, topShadow: n.topShadow, list: [] }; keys.push(key); }
        groups[key].list.push(n);
      });
      keys.forEach(function (key) {
        var g = groups[key], parts = g.list.map(function (n) {
          var src = n.geom, M = n.world, NM = normalMat(M), P = [], N = [];
          for (var i = 0; i < src.p.length; i += 3) {
            var q = xform(M, [src.p[i], src.p[i + 1], src.p[i + 2]]); P.push(q[0], q[1], q[2]);
            var a = src.n[i] || 0, b = src.n[i + 1] || 0, c = src.n[i + 2] || 0, nn = norm([NM[0] * a + NM[3] * b + NM[6] * c, NM[1] * a + NM[4] * b + NM[7] * c, NM[2] * a + NM[5] * b + NM[8] * c]);
            N.push(nn[0], nn[1], nn[2]);
          }
          return new Geom(P, N, src.uv, src.idx);
        });
        sc.batches.push({ geom: merge(parts), mat: g.mat, shadow: g.shadow, topShadow: g.topShadow, world: m4(), vis: true, batch: true });
      });
      sc.batchDirty = false;
    }
    function drawList(vp, mode) { // mode: 'sun'|'top'|'main'|'ink'
      var pl = mode === 'main' || mode === 'ink' ? planes(vp) : null, all = sc.batches.concat(sc.nodes);
      for (var i = 0; i < all.length; i++) {
        var n = all[i]; if (!n.geom || !n.vis || n.batched) continue;
        if ((mode === 'sun' || mode === 'top') && n.shadow === false) continue;
        if (mode === 'top' && n.topShadow === false) continue;
        if (mode === 'ink' && !(n.mat.outline > 0) ) continue;
        var G = gpuGeom(n.geom);
        if (mode === 'ink' && !n.batch && camEye) { // contours fade below a pixel beyond ~9 m
          var wc = xform(n.world, G.c); if (len(sub(wc, camEye)) - G.r > 9) continue;
        }
        if (pl) {
          var c = xform(n.world, G.c), s = Math.max(Math.hypot(n.world[0], n.world[1], n.world[2]), Math.hypot(n.world[4], n.world[5], n.world[6]), Math.hypot(n.world[8], n.world[9], n.world[10])), r = G.r * s + 0.05, out = false;
          for (var q = 0; q < 6; q++) if (pl[q][0] * c[0] + pl[q][1] * c[1] + pl[q][2] * c[2] + pl[q][3] < -r) { out = true; break; }
          if (out) continue;
        }
        if (mode === 'sun' || mode === 'top') { gl.uniformMatrix4fv(suni.uModel, false, n.world); }
        else {
          gl.uniformMatrix4fv(uni.uModel, false, n.world); gl.uniformMatrix3fv(uni.uNM, false, normalMat(n.world));
          if (mode === 'main') {
            var m = n.mat; gl.uniform3fv(uni.uColor, m.color); gl.uniform3fv(uni.uEmissive, m.emissive); gl.uniform1f(uni.uRough, m.rough); gl.uniform1f(uni.uMetal, m.metal); gl.uniform1f(uni.uAlphaTest, m.alphaTest);
            gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gpuTex(m));
            if (m.side === 'double') gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE);
          } else gl.uniform1f(uni.uOutline, n.mat.outline);
        }
        gl.bindVertexArray(G.vao); gl.drawElements(gl.TRIANGLES, G.count, gl.UNSIGNED_INT, 0);
      }
      gl.bindVertexArray(null);
    }
    var lastCam = null;
    var tuneShadows = true, tuneInk = true, camEye = null, resScale = 1;
    var shadowsAt = -99, tq = gl.getExtension('EXT_disjoint_timer_query_webgl2'), queries = [], gpuMs = [];
    function pollQueries() {
      while (queries.length) {
        var q = queries[0];
        if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
        if (!gl.getParameter(tq.GPU_DISJOINT_EXT)) { gpuMs.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); if (gpuMs.length > 240) gpuMs.shift(); }
        gl.deleteQuery(q); queries.shift();
      }
    }
    function render(now, full) {
      if (lost || dead) return;
      var c0 = root.performance ? root.performance.now() : Date.now(), qq = null;
      if (tq && queries.length < 6) { qq = gl.createQuery(); gl.beginQuery(tq.TIME_ELAPSED_EXT, qq); }
      frameNo++;
      var time = reduced ? 0 : ((now || c0) - t0) / 1000, S = stateFor(cur, time);
      for (var f = 0; f < sc.frames.length; f++) try { sc.frames[f](S); } catch (e) { console.warn('[ArtisanRoom] onFrame', e); sc.frames.splice(f--, 1); }
      sc.nodes.forEach(function (n) { if (n.geom && n.geom.dynamic && !reduced) n.geom.update(time); });
      sc.nodes.forEach(updateWorld);
      if (sc.batchDirty) { buildBatches(); full = true; }
      if (full === undefined) full = true;
      var dims = size(), fr = freeRect(dims[0], dims[1]), cam = camAt(cur); lastCam = cam; camEye = cam.eye;
      var sway = reduced ? 0 : 0.012 * Math.sin(time * 0.05), SUN = norm([SUN0[0] + sway, SUN0[1] + sway * 0.5, SUN0[2] - sway]);
      var sunI = reduced ? 1 : 0.97 + 0.03 * Math.sin(time * 0.11);
      var sunVP = lightVP(SUN, SUN_RES), topVP = lightVP(TOP, TOP_RES);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      // shadow passes
      // shadow passes: every frame while moving; while idle (gentle life) the sun map every
      // 2nd frame and the sky-AO map every 12th
      gl.useProgram(sprog); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2.0, 3.0); gl.disable(gl.CULL_FACE);
      if (tuneShadows && (full || frameNo % 2 === 0)) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, sunFB); gl.viewport(0, 0, SUN_RES, SUN_RES); gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(suni.uVP, false, sunVP); drawList(sunVP, 'sun');
      }
      if (tuneShadows && (full || frameNo - shadowsAt >= (tw ? 4 : 12))) {
        shadowsAt = frameNo;
        gl.bindFramebuffer(gl.FRAMEBUFFER, topFB); gl.viewport(0, 0, TOP_RES, TOP_RES); gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(suni.uVP, false, topVP); drawList(topVP, 'top');
      }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.CULL_FACE);
      // main pass
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
      var sky = hex('#d6dfe0'); gl.clearColor(sky[0], sky[1], sky[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var VP = mul(projFor(cam.fov, fr), lookAt(cam.eye, cam.tgt));
      gl.useProgram(prog);
      gl.uniformMatrix4fv(uni.uVP, false, VP); gl.uniform1f(uni.uOutline, 0); gl.uniform1i(uni.uMode, 0);
      gl.uniform3fv(uni.uSunDir, SUN); gl.uniform3fv(uni.uTopDir, TOP); gl.uniform3fv(uni.uSunCol, scl(LIGHT.sunCol, sunI)); gl.uniform3fv(uni.uTopCol, LIGHT.topCol);
      gl.uniform3fv(uni.uSkyCol, LIGHT.sky); gl.uniform3fv(uni.uGndCol, LIGHT.gnd); gl.uniform3fv(uni.uLampPos, LIGHT.lampPos); gl.uniform3fv(uni.uLampCol, LIGHT.lampCol);
      gl.uniform3fv(uni.uCam, cam.eye); gl.uniform1f(uni.uExposure, LIGHT.exposure); gl.uniform3fv(uni.uInk, LIGHT.ink);
      gl.uniform1f(uni.uSunTx, 1 / SUN_RES); gl.uniform1f(uni.uTopTx, 1 / TOP_RES);
      gl.uniform3fv(uni.uRoomMin, [ROOM.x0, 0, ROOM.z0]); gl.uniform3fv(uni.uRoomMax, [ROOM.x1, ROOM.h, ROOM.z1]);
      gl.uniform1i(uni.uSteps, SHAFT_STEPS); gl.uniform1f(uni.uShaft, LIGHT.shaft);
      gl.uniform3fv(uni.uFillPos, LIGHT.fillPos); gl.uniform3fv(uni.uFillCol, scl(LIGHT.fillCol, sunI));
      gl.uniformMatrix4fv(uni.uSunVP, false, sunVP); gl.uniformMatrix4fv(uni.uTopVP, false, topVP);
      gl.uniform1i(uni.uMap, 0); gl.uniform1i(uni.uSunSM, 1); gl.uniform1i(uni.uTopSM, 2);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sunTex); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, topTex);
      drawList(VP, 'main');
      // ink contours: inverted hull
      gl.uniform1i(uni.uMode, 1); gl.cullFace(gl.FRONT); gl.enable(gl.CULL_FACE);
      if (tuneInk) drawList(VP, 'ink');
      gl.cullFace(gl.BACK); gl.uniform1f(uni.uOutline, 0); gl.uniform1i(uni.uMode, 0);
      if (qq) { gl.endQuery(tq.TIME_ELAPSED_EXT); queries.push(qq); } if (tq) pollQueries();
      // adaptive resolution: hold ~60 fps on weak GPUs (min 0.7× pixels per axis)
      if (opts.adaptive !== false && frameNo % 30 === 0) {
        var recent = (tq ? gpuMs : gapMs).slice(-20), avg = recent.length ? recent.reduce(function (a, b) { return a + b; }, 0) / recent.length : 0;
        var hi = tq ? 13.5 : 19, lo = tq ? 8.5 : 15;
        if (recent.length >= 10 && avg > hi && resScale > 0.7) { resScale = Math.max(0.7, resScale - 0.1); gpuMs.length = 0; gapMs.length = 0; }
        else if (recent.length >= 10 && avg < lo && resScale < 1) { resScale = Math.min(1, resScale + 0.05); gpuMs.length = 0; gapMs.length = 0; }
      }
      var c1 = root.performance ? root.performance.now() : Date.now();
      frameMs.push(c1 - c0); if (frameMs.length > 240) frameMs.shift();
      if (lastFrameAt) { gapMs.push(c1 - lastFrameAt); if (gapMs.length > 240) gapMs.shift(); } lastFrameAt = c1;
      canvas.setAttribute('data-room-stop', S.id); canvas.setAttribute('data-room-g', cur.toFixed(3));
    }

    // ---- scheduling
    function canRun() { return !dead && !lost && !paused && !(doc && doc.hidden) && onScreen; }
    function schedule() { if (!raf && canRun()) raf = root.requestAnimationFrame(tick); }
    function advance(now) {
      if (!tw) return false;
      var t = clamp((now - tw.t0) / tw.T, 0, 1), t2 = t * t, t3 = t2 * t;
      cur = clamp((2 * t3 - 3 * t2 + 1) * tw.p0 + (t3 - 2 * t2 + t) * tw.T * tw.v0 + (-2 * t3 + 3 * t2) * tw.p1, 0, gMax());
      vel = ((6 * t2 - 6 * t) * tw.p0 + (3 * t2 - 4 * t + 1) * tw.T * tw.v0 + (-6 * t2 + 6 * t) * tw.p1) / tw.T;
      if (t >= 1) { cur = tw.p1; vel = 0; tw = null; dirty = true; }
      return true;
    }
    function tick(now) {
      raf = 0; if (!canRun()) { lastFrameAt = 0; return; }
      var moving = advance(now), lifeOn = life && !reduced, draw = moving || dirty || (lifeOn && now - lastLife >= 33);
      if (draw) { var full = dirty; /* shadow maps are camera-independent: walking doesn't force them */ if (lifeOn) lastLife = now; dirty = false; render(now, full); }
      if (moving || tw || lifeOn || dirty) raf = root.requestAnimationFrame(tick); else lastFrameAt = 0;
    }
    function duration(a, b) {
      var lo = Math.min(a, b), hi = Math.max(a, b), ms = 0, x = lo;
      while (x < hi - 1e-9) {
        var i = Math.floor(x), sp = span(i), s1 = i + sp, e;
        if (x < s1) { e = Math.min(hi, s1); ms += (e - x) / (sp / Math.max(1, info[i].n)) * 900; }
        else {
          e = Math.min(hi, i + 1);
          var walk = i + 1 < NS ? len(sub(info[i + 1].eye, info[i].eye)) : 1;
          ms += (e - x) / (1 - sp) * clamp(900 + walk * 380, 1100, 3200);
        }
        x = e;
      }
      return clamp(ms + 120, 450, 4200);
    }
    function go(G, animate) {
      target = G;
      if (!animate || reduced || Math.abs(G - cur) < 1e-4) { tw = null; cur = G; vel = 0; dirty = true; schedule(); return; }
      if (Math.abs(G - cur) > 2.05) { var dir = G > cur ? 1 : -1; cur = clamp(G - dir * 0.45, 0, gMax()); vel = 0; tw = null; }
      var v0 = tw ? vel : 0; if (v0 * (G - cur) < 0) v0 *= 0.3;
      tw = { p0: cur, p1: G, v0: v0, T: duration(cur, G), t0: root.performance ? root.performance.now() : Date.now() };
      schedule();
    }
    function idx(id) { for (var i = 0; i < NS; i++) if (info[i].id === id) return i; return -1; }
    function seek(id, step, animate) {
      if (dead) return api; var i = idx(id); if (i < 0) return api;
      go(gOf(i, clamp(Math.round(+step || 0), 0, info[i].n)), !!animate);
      return api;
    }

    // ---- observers
    function onResize() { dirty = true; schedule(); }
    var ro = root.ResizeObserver ? new root.ResizeObserver(onResize) : null; if (ro) ro.observe(canvas); else root.addEventListener('resize', onResize);
    var io = root.IntersectionObserver ? new root.IntersectionObserver(function (es) { onScreen = es[es.length - 1].isIntersecting; if (onScreen) { dirty = true; schedule(); } }) : null; if (io) io.observe(canvas);
    function onVis() { if (doc.hidden) { if (raf) root.cancelAnimationFrame(raf); raf = 0; if (tw) { cur = tw.p1; tw = null; } } else { dirty = true; schedule(); } }
    if (doc) doc.addEventListener('visibilitychange', onVis);
    function onMQ() { reduced = isReduced(); if (reduced && tw) { cur = tw.p1; tw = null; } dirty = true; schedule(); }
    if (mq) { if (mq.addEventListener) mq.addEventListener('change', onMQ); else if (mq.addListener) mq.addListener(onMQ); }
    function onLost(e) { e.preventDefault(); lost = true; if (raf) root.cancelAnimationFrame(raf); raf = 0; }
    function onRestored() { lost = false; try { initGL(); dirty = true; schedule(); } catch (e) { console.warn('[ArtisanRoom] restore failed', e); if (opts.onFallback) opts.onFallback('context-restore-failed'); } }
    canvas.addEventListener('webglcontextlost', onLost, false); canvas.addEventListener('webglcontextrestored', onRestored, false);

    function readStats() {
      function pct(a, p) { if (!a.length) return 0; var s = a.slice().sort(function (x, y) { return x - y; }); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; }
      var avg = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; };
      return { frames: frameMs.length, cpuAvg: avg(frameMs), cpuP95: pct(frameMs, 0.95), gpuAvg: gpuMs.length ? avg(gpuMs) : null, gpuP95: gpuMs.length ? pct(gpuMs, 0.95) : null, gapAvg: avg(gapMs), gapP95: pct(gapMs, 0.95), nodes: sc.nodes.length, batches: sc.batches.length, quality: low ? 'low' : 'high', resScale: resScale, W: W, H: H };
    }
    function check() {
      var res = [], keep = cur, keepTw = tw; tw = null;
      for (var i = 0; i < NS; i++) {
        var ks = info[i].n ? [0, info[i].n] : [0];
        for (var j = 0; j < ks.length; j++) {
          cur = gOf(i, ks[j]); render();
          var fr = freeRect(canvas.clientWidth || W, canvas.clientHeight || H), sx = W / fr.cw;
          var w = Math.min(W, Math.round(fr.w * sx * 0.6)), h = Math.min(H, Math.round(fr.h * sx * 0.6)), px = new Uint8Array(w * h * 4);
          var cx = Math.round((fr.x + fr.w / 2) * sx), cyy = H - Math.round((fr.y + fr.h / 2) * sx);
          gl.readPixels(clamp(cx - (w >> 1), 0, W - w), clamp(cyy - (h >> 1), 0, H - h), w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
          var s = 0, s2 = 0, n = 0;
          for (var q = 0; q < px.length; q += 4 * 7) { var l = (0.2126 * px[q] + 0.7152 * px[q + 1] + 0.0722 * px[q + 2]) / 255; s += l; s2 += l * l; n++; }
          var m = s / n, v = s2 / n - m * m;
          res.push({ id: info[i].id, step: ks[j], ok: m > 0.04 && m < 0.97 && v > 0.0008, lum: +m.toFixed(3), var: +v.toFixed(4) });
        }
      }
      cur = keep; tw = keepTw; dirty = true; schedule();
      return res;
    }
    function destroy() {
      if (dead) return; dead = true; if (raf) root.cancelAnimationFrame(raf); raf = 0;
      if (ro) ro.disconnect(); else root.removeEventListener('resize', onResize); if (io) io.disconnect();
      if (doc) doc.removeEventListener('visibilitychange', onVis);
      if (mq) { if (mq.removeEventListener) mq.removeEventListener('change', onMQ); else if (mq.removeListener) mq.removeListener(onMQ); }
      canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onRestored);
      try { freeGL(); } catch (e) { }
      var k = MOUNTS.indexOf(api); if (k >= 0) MOUNTS.splice(k, 1);
    }
    var api = {
      fallback: false, seek: seek, destroy: destroy, check: check, stats: readStats,
      pause: function () { paused = true; if (raf) root.cancelAnimationFrame(raf); raf = 0; return api; },
      resume: function () { paused = false; dirty = true; schedule(); return api; },
      resize: function () { onResize(); return api; },
      settle: function () { if (tw) { cur = tw.p1; tw = null; dirty = true; schedule(); } return api; },
      get position() { return cur; }, get target() { return target; }, get camera() { return lastCam; },
      scene: A, _runDefine: runDefine,
      _tune: function (o) { if (o.steps != null) SHAFT_STEPS = o.steps; if (o.shadows != null) tuneShadows = o.shadows; if (o.ink != null) tuneInk = o.ink; gpuMs.length = 0; frameMs.length = 0; return readStats(); },
      _tris: function () { var t = 0; sc.batches.concat(sc.nodes).forEach(function (n) { if (n.geom && n.vis && !n.batched) t += n.geom.idx.length / 3; }); return t; }, _renderAt: function (G) { cur = clamp(G, 0, gMax()); tw = null; render(); }
    };
    MOUNTS.push(api);
    DEFINES.forEach(runDefine);
    var i0 = idx(opts.initial || 's01'); cur = target = gOf(Math.max(0, i0), 0);
    schedule();
    return api;
  }

  root.ArtisanRoom = { define: define, mount: mount, STOPS: STOPS.map(function (s) { return { id: s[0], eye: s[1], target: s[2], fov: s[3], steps: STEPS[s[0]] }; }), ROOM: ROOM, ANCHORS: ANCHORS, version: 1 };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ArtisanRoom;
})(typeof window !== 'undefined' ? window : globalThis);
