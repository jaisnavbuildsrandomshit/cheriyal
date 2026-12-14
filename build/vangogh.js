/* vangogh.js — the visiting painter: body, rig, hero hand, pose library,
   mask-lift and pointing animation, impasto materials.
   Owner: Opus. Loads after exterior.js, before airtype.js. See BUILD-BRIEF.md.

   An original, stylised painter in the manner of the 1880s self-portraits (built from
   reference, no photograph or painting is mapped onto him; not a historical reconstruction).
   He is the only impasto figure in the room: every surface is painted with directional
   brush strokes whose ridges are also sculpted into the mesh, so light catches them.
   No ink outline, a cool emissive lift, and cobalt / chrome yellow that nothing else uses.

   Construction: articulated rigid pieces. Organic forms (head, palms) are signed-distance sculptures
   ray-cast onto a spherical grid; fingers, limbs and the bentwood chair are swept tubes; the
   torso is a lathe with per-angle profiles. Joints are hidden by cloth overlap (shoulder caps,
   ball elbows inside folded sleeves, turned cuffs, a short work-jacket hem over the hips, rounded
   knees inside loose trousers, the hem over the boot). The right hand, wrist and forearm are one
   rigid sculpted piece. Lower body: pelvis, thighs, shins and boots are separate nodes solved each
   frame by two-bone leg IK from a root-driven, planted-foot gait (see "locomotion"); the chair is a
   static piece that stays at the bench.

   API (window.VanGogh): pose(name, opts) · point(feature) · anchor(feature) · state() · talk(on) · gesture(name, target) ·
   shot() · guide(cmd) · body() · ready. Poses: work | lift | hold | present (alias rotate) | point |
   lower | rest | free. guide({path, yaw, point, look}) walks him (getting up first);
   guide({seat, path}) brings him back to his chair; seated poses wait until he is seated. */
(function (root) {
  'use strict';
  var PI = Math.PI, TAU = 2 * PI, D2R = PI / 180, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, abs = Math.abs,
    mn = Math.min, mx = Math.max, exp = Math.exp, pow = Math.pow, atan2 = Math.atan2, flo = Math.floor, acos = Math.acos, asin = Math.asin;
  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  function sat(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(a, b, x) { var t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function ease(t) { t = sat(t); return t * t * t * (t * (6 * t - 15) + 10); }
  function bump(x, c, w) { var d = (x - c) / w; return d * d < 1 ? (1 - d * d) * (1 - d * d) : 0; }

  // ------------------------------------------------------------------ vectors, quaternions, rigid transforms
  function vadd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function vsub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function vscl(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function vmad(a, b, s) { return [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]; }
  function vdot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function vcross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function vlen(a) { return sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
  function vnorm(a) { var l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function vlerp(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function vperp(a, n) { return vsub(a, vscl(n, vdot(a, n))); }
  function qmul(a, b) {
    return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  }
  function qaxis(ax, deg) { var a = vnorm(ax), h = deg * D2R / 2, s = sin(h); return [a[0] * s, a[1] * s, a[2] * s, cos(h)]; }
  function qconj(q) { return [-q[0], -q[1], -q[2], q[3]]; }
  function qrot(q, v) { var t = vscl(vcross(q, v), 2); return vadd(vadd(v, vscl(t, q[3])), vcross(q, t)); }
  function qnorm(q) { var l = sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; }
  function qslerp(a, b, t) {
    var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1;
    if (d < 0) { d = -d; s = -1; }
    if (d > 0.9995) return qnorm([lerp(a[0], s * b[0], t), lerp(a[1], s * b[1], t), lerp(a[2], s * b[2], t), lerp(a[3], s * b[3], t)]);
    var th = acos(d), sa = sin(th), k0 = sin((1 - t) * th) / sa, k1 = s * sin(t * th) / sa;
    return [a[0] * k0 + b[0] * k1, a[1] * k0 + b[1] * k1, a[2] * k0 + b[2] * k1, a[3] * k0 + b[3] * k1];
  }
  // engine convention: R = Ry·Rx·Rz (degrees), so q = qy ⊗ qx ⊗ qz
  function qeul(e) { return qmul(qmul(qaxis([0, 1, 0], e[1] || 0), qaxis([1, 0, 0], e[0] || 0)), qaxis([0, 0, 1], e[2] || 0)); }
  function m3(q) {
    var x = q[0], y = q[1], z = q[2], w = q[3];
    return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
  }
  function eulq(q) { var M = m3(q); return [asin(cl(-M[5], -1, 1)) / D2R, atan2(M[2], M[8]) / D2R, atan2(M[3], M[4]) / D2R]; }
  function qbasis(X, Y, Z) { // columns → quaternion
    var m00 = X[0], m11 = Y[1], m22 = Z[2], tr = m00 + m11 + m22, s;
    if (tr > 0) { s = sqrt(tr + 1) * 2; return qnorm([(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, 0.25 * s]); }
    if (m00 > m11 && m00 > m22) { s = sqrt(1 + m00 - m11 - m22) * 2; return qnorm([0.25 * s, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s]); }
    if (m11 > m22) { s = sqrt(1 + m11 - m00 - m22) * 2; return qnorm([(Y[0] + X[1]) / s, 0.25 * s, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s]); }
    s = sqrt(1 + m22 - m00 - m11) * 2; return qnorm([(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, 0.25 * s, (X[1] - Y[0]) / s]);
  }
  // frame whose local axis `la` maps to world dir d, and local `lb` leans toward hint h
  function qaim(la, d, lb, h) {
    var Z = vnorm(d), Y = vnorm(vperp(h, Z)), X = vcross(Y, Z);
    var Lz = vnorm(la), Ly = vnorm(vperp(lb, Lz)), Lx = vcross(Ly, Lz);
    return qmul(qbasis(X, Y, Z), qconj(qbasis(Lx, Ly, Lz)));
  }
  function T(p, q) { return { p: p || [0, 0, 0], q: q || [0, 0, 0, 1] }; }
  function tmul(a, b) { return { p: vadd(a.p, qrot(a.q, b.p)), q: qnorm(qmul(a.q, b.q)) }; }
  function tinv(a) { var qi = qconj(a.q); return { p: vscl(qrot(qi, a.p), -1), q: qi }; }
  function tapp(a, p) { return vadd(a.p, qrot(a.q, p)); }
  function tlerp(a, b, t) { return { p: vlerp(a.p, b.p, t), q: qslerp(a.q, b.q, t) }; }
  function rng(seed) { var s = seed | 0; return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hx(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mixc(a, b, t) { var p = hx(a), q = hx(b); return '#' + p.map(function (v, i) { return ('0' + Math.round(v + (q[i] - v) * t).toString(16)).slice(-2); }).join(''); }
  function rgba(c, a) { var p = hx(c); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + (a == null ? 1 : a) + ')'; }

  // ------------------------------------------------------------------ palette (tight: nothing here is used elsewhere in the room)
  var K = {
    ochre: '#b98a3e', straw: '#e3c77a', umber: '#5a3f26', cobalt: '#2a4fa8', viridian: '#2f7a62', chrome: '#f2c21b',
    white: '#efe9d6', black: '#16171d', cobaltD: '#1b2f66', cobaltL: '#5f86c9', orange: '#c8662c', rust: '#9c4a22'
  };

  // ------------------------------------------------------------------ grid surfaces
  // grid(nu, nv, F) evaluates F(u,v) → [x,y,z] on a (nu+1)(nv+1) lattice. o.wrap closes u.
  // Normals are central differences on the lattice (seam-welded, pole-averaged), oriented away
  // from o.ref (default: centroid). finish() applies a displacement and emits A.mesh data.
  function grid(nu, nv, F, o) {
    o = o || {};
    var W = nu + 1, n = W * (nv + 1), P = new Float64Array(n * 3), i, j, k, q;
    for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) {
      k = (j * W + i) * 3;
      if (o.wrap && i === nu) { P[k] = P[k - nu * 3]; P[k + 1] = P[k - nu * 3 + 1]; P[k + 2] = P[k - nu * 3 + 2]; continue; }
      q = F(i / nu, j / nv); P[k] = q[0]; P[k + 1] = q[1]; P[k + 2] = q[2];
    }
    var g = { nu: nu, nv: nv, P: P, wrap: !!o.wrap, rect: o.rect || [0, 0, 1, 1], sign: 1, keep: o.keep || null, ref: o.ref };
    g.N = normalsOf(g, P);
    if (o.sign) g.sign = o.sign;
    else {
      var c = o.ref || centroid(P), s = 0;
      for (k = 0; k < P.length; k += 3) s += g.N[k] * (P[k] - c[0]) + g.N[k + 1] * (P[k + 1] - c[1]) + g.N[k + 2] * (P[k + 2] - c[2]);
      g.sign = s < 0 ? -1 : 1;
    }
    if (g.sign < 0) for (k = 0; k < g.N.length; k++) g.N[k] = -g.N[k];
    return g;
  }
  function centroid(P) { var c = [0, 0, 0], n = P.length / 3; for (var k = 0; k < P.length; k += 3) { c[0] += P[k]; c[1] += P[k + 1]; c[2] += P[k + 2]; } return [c[0] / n, c[1] / n, c[2] / n]; }
  function normalsOf(g, P) {
    var nu = g.nu, nv = g.nv, W = nu + 1, N = new Float64Array(P.length), i, j;
    function at(i, j) { if (g.wrap) i = (i % nu + nu) % nu; else i = cl(i, 0, nu); return (cl(j, 0, nv) * W + i) * 3; }
    for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) {
      var a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), d = at(i, j - 1), k = (j * W + i) * 3;
      var ux = P[a] - P[b], uy = P[a + 1] - P[b + 1], uz = P[a + 2] - P[b + 2], vx = P[c] - P[d], vy = P[c + 1] - P[d + 1], vz = P[c + 2] - P[d + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = sqrt(nx * nx + ny * ny + nz * nz);
      if (l > 1e-14) { N[k] = nx / l; N[k + 1] = ny / l; N[k + 2] = nz / l; } else { N[k] = N[k + 1] = N[k + 2] = 0; }
    }
    // poles / degenerate rows: average the neighbouring row
    for (j = 0; j <= nv; j++) {
      var k0 = j * W * 3, deg = true;
      for (i = 1; i <= nu && deg; i++) { var kk = (j * W + i) * 3; if (abs(P[kk] - P[k0]) + abs(P[kk + 1] - P[k0 + 1]) + abs(P[kk + 2] - P[k0 + 2]) > 1e-7) deg = false; }
      if (!deg) continue;
      var jn = j === 0 ? 1 : j === nv ? nv - 1 : j + 1, s = [0, 0, 0];
      for (i = 0; i < nu; i++) { var kn = (jn * W + i) * 3; s[0] += N[kn]; s[1] += N[kn + 1]; s[2] += N[kn + 2]; }
      s = vnorm(s);
      for (i = 0; i <= nu; i++) { var kp = (j * W + i) * 3; N[kp] = s[0]; N[kp + 1] = s[1]; N[kp + 2] = s[2]; }
    }
    // fill any zero normal from a neighbour
    for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) {
      var kz = (j * W + i) * 3; if (N[kz] || N[kz + 1] || N[kz + 2]) continue;
      var kq = (cl(j + (j < nv ? 1 : -1), 0, nv) * W + i) * 3; N[kz] = N[kq]; N[kz + 1] = N[kq + 1]; N[kz + 2] = N[kq + 2];
    }
    return N;
  }
  // bilinear sample of a lattice array at (u,v)
  function gsamp(g, A, u, v) {
    var x = sat(u) * g.nu, y = sat(v) * g.nv, i = mn(g.nu - 1, flo(x)), j = mn(g.nv - 1, flo(y)), fx = x - i, fy = y - j, W = g.nu + 1;
    var a = (j * W + i) * 3, b = a + 3, c = a + W * 3, d = c + 3, r = [];
    for (var k = 0; k < 3; k++) r.push((A[a + k] * (1 - fx) + A[b + k] * fx) * (1 - fy) + (A[c + k] * (1 - fx) + A[d + k] * fx) * fy);
    return r;
  }
  // metres per unit u and v at (u,v)
  function gmetric(g, u, v) {
    var e = 0.5 / g.nu, f = 0.5 / g.nv;
    var pu = vlen(vsub(gsamp(g, g.P, mn(1, u + e), v), gsamp(g, g.P, mx(0, u - e), v))) / (mn(1, u + e) - mx(0, u - e));
    var pv = vlen(vsub(gsamp(g, g.P, u, mn(1, v + f)), gsamp(g, g.P, u, mx(0, v - f)))) / (mn(1, v + f) - mx(0, v - f));
    return [mx(pu, 1e-5), mx(pv, 1e-5)];
  }
  // displace along the normal by H(u,v) metres (H may be null) and emit mesh data
  function finish(g, H, out) {
    var nu = g.nu, nv = g.nv, W = nu + 1, P = g.P, N = g.N, i, j, k, r = g.rect;
    if (H) {
      P = new Float64Array(g.P);
      for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) { k = (j * W + i) * 3; var h = H(i / nu, j / nv); P[k] += N[k] * h; P[k + 1] += N[k + 1] * h; P[k + 2] += N[k + 2] * h; }
      N = normalsOf(g, P); if (g.sign < 0) for (k = 0; k < N.length; k++) N[k] = -N[k];
    }
    out = out || { positions: [], normals: [], uvs: [], indices: [] };
    var base = out.positions.length / 3;
    for (k = 0; k < P.length; k++) { out.positions.push(P[k]); out.normals.push(N[k]); }
    for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) out.uvs.push(r[0] + (r[2] - r[0]) * i / nu, r[1] + (r[3] - r[1]) * j / nv);
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
      if (g.keep && !g.keep((i + 0.5) / nu, (j + 0.5) / nv)) continue;
      var a = base + j * W + i, b = a + 1, c = a + W, d = c + 1;
      if (g.sign > 0) out.indices.push(a, b, d, a, d, c); else out.indices.push(a, d, b, a, c, d);
    }
    return out;
  }
  // transform mesh data in place (for baking sub-parts into one rigid piece)
  function xformMesh(m, t, from) {
    for (var k = (from || 0) * 3; k < m.positions.length; k += 3) {
      var p = tapp(t, [m.positions[k], m.positions[k + 1], m.positions[k + 2]]), n = qrot(t.q, [m.normals[k], m.normals[k + 1], m.normals[k + 2]]);
      m.positions[k] = p[0]; m.positions[k + 1] = p[1]; m.positions[k + 2] = p[2]; m.normals[k] = n[0]; m.normals[k + 1] = n[1]; m.normals[k + 2] = n[2];
    }
    return m;
  }
  function mirrorMesh(m) { // x → −x, flip winding
    for (var k = 0; k < m.positions.length; k += 3) { m.positions[k] = -m.positions[k]; m.normals[k] = -m.normals[k]; }
    for (k = 0; k < m.indices.length; k += 3) { var t = m.indices[k + 1]; m.indices[k + 1] = m.indices[k + 2]; m.indices[k + 2] = t; }
    return m;
  }
  function tris(m) { return m.indices.length / 3; }

  // ------------------------------------------------------------------ signed distance sculpting
  function sph(x, y, z, cx, cy, cz, r) { x -= cx; y -= cy; z -= cz; return sqrt(x * x + y * y + z * z) - r; }
  function ell(x, y, z, cx, cy, cz, rx, ry, rz) {
    x = (x - cx); y = (y - cy); z = (z - cz);
    var k0 = sqrt(x * x / (rx * rx) + y * y / (ry * ry) + z * z / (rz * rz)), k1 = sqrt(x * x / (rx * rx * rx * rx) + y * y / (ry * ry * ry * ry) + z * z / (rz * rz * rz * rz));
    return k1 < 1e-9 ? -mn(rx, ry, rz) : k0 * (k0 - 1) / k1;
  }
  function cap(x, y, z, a, b, ra, rb) { // round cone (capsule with linearly varying radius)
    var bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
    var t = sat((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)), dx = px - bx * t, dy = py - by * t, dz = pz - bz * t;
    return sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t);
  }
  function smin(a, b, k) { var h = sat(0.5 + 0.5 * (b - a) / k); return b + (a - b) * h - k * h * (1 - h); }
  function smax(a, b, k) { return -smin(-a, -b, k); }
  // march inward along a ray from c in direction d; first crossing from outside
  function rayHit(f, c, d, rMax) {
    var r = rMax, v = f(c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r), prev = r, it;
    for (it = 0; it < 120 && v > 2e-5; it++) {
      prev = r; r -= mx(v * 0.7, 2e-4);
      if (r < 0.002) return 0.002;
      v = f(c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r);
    }
    if (v < -2e-5) { var lo = r, hi = prev; for (it = 0; it < 14; it++) { var m = (lo + hi) / 2; if (f(c[0] + d[0] * m, c[1] + d[1] * m, c[2] + d[2] * m) > 0) hi = m; else lo = m; } r = (lo + hi) / 2; }
    return r;
  }
  // spherical lattice: λ (longitude, 0 = +z, +λ toward +x) and β (latitude); w* warp u,v → angle
  function sdir(l, b) { var cb = cos(b); return [cb * sin(l), sin(b), cb * cos(l)]; }
  function warpF(a0, a1, k) { // denser samples near the middle of [a0,a1] when k < 1
    return function (u) { var x = 2 * u - 1, y = x * (k + (1 - k) * x * x); return a0 + (a1 - a0) * (y + 1) / 2; };
  }
  function radial(o) {
    var c = o.c, L = o.lam, B = o.bet;
    return grid(o.nu, o.nv, function (u, v) {
      var d = sdir(L(u), B(v)), r = rayHit(o.sdf, c, d, o.rMax);
      if (o.shell) { var p = vmad(c, d, r); r += o.shell(p, d, u, v); }
      return vmad(c, d, r);
    }, { wrap: o.wrap, rect: o.rect, keep: o.keep, ref: c });
  }

  // ------------------------------------------------------------------ swept tubes
  // pts: spine; rad(t, th) → radius (or [rN, rB]); o: { up, capA, capB (fractions of v), seg }
  function spine(pts, n) {
    var P = [], i, k, s;
    for (i = 0; i < pts.length - 1; i++) {
      var p0 = pts[mx(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[mn(pts.length - 1, i + 2)];
      for (s = 0; s < 12; s++) {
        var t = s / 12, t2 = t * t, t3 = t2 * t, q = [];
        for (k = 0; k < 3; k++) q[k] = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
        P.push(q);
      }
    }
    P.push(pts[pts.length - 1].slice());
    var L = [0]; for (i = 1; i < P.length; i++) L.push(L[i - 1] + vlen(vsub(P[i], P[i - 1])));
    var tot = L[L.length - 1], out = [], j = 0;
    for (i = 0; i <= n; i++) { var want = tot * i / n; while (j < L.length - 2 && L[j + 1] < want) j++; var f = (want - L[j]) / ((L[j + 1] - L[j]) || 1); out.push(vlerp(P[j], P[j + 1], sat(f))); }
    return { pts: out, len: tot };
  }
  function frames(pts, up) {
    var n = pts.length, Tn = [], Nn = [], Bn = [], i;
    for (i = 0; i < n; i++) Tn.push(vnorm(vsub(pts[mn(n - 1, i + 1)], pts[mx(0, i - 1)])));
    var N0 = vnorm(vperp(up || [0, 1, 0], Tn[0])); if (vlen(vperp(up || [0, 1, 0], Tn[0])) < 1e-4) N0 = vnorm(vperp([1, 0, 0], Tn[0]));
    for (i = 0; i < n; i++) { if (i) N0 = vnorm(vperp(Nn[i - 1], Tn[i])); Nn.push(N0); Bn.push(vcross(Tn[i], N0)); }
    return { T: Tn, N: Nn, B: Bn };
  }
  function tubeF(pts, rad, o) {
    o = o || {};
    if (typeof rad === 'number') { var r0c = rad; rad = function () { return r0c; }; }
    var S = spine(pts, o.samples || 96), F = frames(S.pts, o.up), n = S.pts.length - 1, ca = o.capA || 0, cb = o.capB || 0;
    function at(t) { var x = sat(t) * n, i = mn(n - 1, flo(x)), f = x - i; return { p: vlerp(S.pts[i], S.pts[i + 1], f), N: vnorm(vlerp(F.N[i], F.N[i + 1], f)), B: vnorm(vlerp(F.B[i], F.B[i + 1], f)), T: vnorm(vlerp(F.T[i], F.T[i + 1], f)) }; }
    function R(t, th) { var r = rad(t, th); return typeof r === 'number' ? [r, r] : r; }
    var fn = function (u, v) {
      var th = TAU * u, t, k = 1, off = 0, fr;
      if (ca && v < ca) { var a = (1 - v / ca) * PI / 2; t = 0; fr = at(0); var r0 = R(0, th); k = cos(a); off = -sin(a) * mn(r0[0], r0[1]) * (o.capK || 1); }
      else if (cb && v > 1 - cb) { var b = (v - (1 - cb)) / cb * PI / 2; t = 1; fr = at(1); var r1 = R(1, th); k = cos(b); off = sin(b) * mn(r1[0], r1[1]) * (o.capK || 1); }
      else { t = (v - ca) / (1 - ca - cb); fr = at(t); }
      var r = R(t, th), c = cos(th) * r[0] * k, s = sin(th) * r[1] * k;
      return [fr.p[0] + fr.N[0] * c + fr.B[0] * s + fr.T[0] * off, fr.p[1] + fr.N[1] * c + fr.B[1] * s + fr.T[1] * off, fr.p[2] + fr.N[2] * c + fr.B[2] * s + fr.T[2] * off];
    };
    fn.len = S.len; fn.at = at;
    return fn;
  }
  function tube(pts, rad, nu, nv, o) { o = o || {}; var F = tubeF(pts, rad, o); var g = grid(nu, nv, F, { wrap: true, rect: o.rect, ref: o.ref, sign: o.sign }); g.len = F.len; g.at = F.at; return g; }

  // ------------------------------------------------------------------ impasto painter
  // One Job per material. Parts are lattices with an atlas rect. Strokes ("marks") are laid on
  // the surface in metres through the lattice metric, follow a flow field, take their colour from
  // a value ramp under a baked painterly light, and are drawn as ridged marks (shadow edge, body,
  // bristle tracks, lit edge). The same marks are rasterised into a height map that displaces
  // the mesh, so the real lights catch the ridges too. Static texture: nothing animates.
  // height maps only need the mesh's resolution (vertices are 4–10 mm apart): 256 px is plenty
  function Job(size, seed) { this.size = size; this.parts = []; this.marks = []; this.R = rng(seed || 7); this.H = null; this.hs = mn(256, size >> 1); }
  // p.extra(ctx, S, job) paints straight onto the canvas after the marks; p.pre(job) adds marks
  // (details, seams, stains) and runs once before the height map, so they are drawn and sculpted.
  Job.prototype.part = function (g, o) { o = o || {}; var p = { g: g, base: o.base || K.ochre, extra: o.extra || null, pre: o.pre || null, id: this.parts.length, light: vnorm(o.light || [0.45, 0.75, 0.5]) }; this.parts.push(p); g.part = p; return p; };
  Job.prototype.prep = function () { var self = this; this.parts.forEach(function (p) { if (p.pre) { var f = p.pre; p.pre = null; f(self); } }); };
  // texture uv of part uv
  Job.prototype.tuv = function (p, u, v) { var r = p.g.rect; return [r[0] + (r[2] - r[0]) * u, r[1] + (r[3] - r[1]) * v]; };
  // add a mark from part-uv points; w in metres
  Job.prototype.mark = function (p, pts, w, col, o) {
    o = o || {}; if (pts.length < 2) return;
    var g = p.g, r = g.rect, mid = pts[pts.length >> 1], m = gmetric(g, sat(mid[0]), sat(mid[1]));
    // narrower of the two axes: near a lattice pole one axis is squeezed and would give a giant blot
    var wpx = mn(w / m[0] * (r[2] - r[0]), w / m[1] * (r[3] - r[1])) * 1.1 * this.size, self = this;
    var tp = pts.map(function (q) { return self.tuv(p, q[0], q[1]); }), u0 = 9, u1 = -9, pad = wpx / this.size;
    tp.forEach(function (q) { u0 = mn(u0, q[0]); u1 = mx(u1, q[0]); });
    // o.soft: skin. Same sculpted ridge, but the painted lit/shadow edges sit close to the body colour
    var kh = o.soft ? 0.05 : 0.16, kl = o.soft ? 0.06 : 0.18;
    this.marks.push({ p: p, pts: tp, w: wpx, col: col, hi: o.hi || mixc(col, K.white, kh), lo: o.lo || mixc(col, K.black, kl),
      h: o.h == null ? 1 : o.h, br: o.soft ? 0 : o.br == null ? 1 : o.br, flat: !!o.flat, late: !!o.late, seam: u0 - pad < r[0] || u1 + pad > r[2] });
  };
  // walk a stroke through the flow field (metres) from part-uv (u,v)
  // clip(u, v, P): optional; the stroke ends where it would leave its region (crisp boundaries)
  Job.prototype.walk = function (p, u, v, len, flow, steps, clip) {
    var g = p.g, pts = [[u, v]], s = len / steps, i;
    for (i = 0; i < steps; i++) {
      var m = gmetric(g, sat(u), sat(v)), P = gsamp(g, g.P, sat(u), sat(v)), N = gsamp(g, g.N, sat(u), sat(v)), d = flow(u, v, P, N);
      var dl = sqrt(d[0] * d[0] + d[1] * d[1]) || 1;
      u += d[0] / dl * s / m[0]; v += d[1] / dl * s / m[1];
      if (!g.wrap && (u < -0.02 || u > 1.02)) break;
      if (v < -0.02 || v > 1.02) break;
      if (clip && !clip(u, v, gsamp(g, g.P, g.wrap ? ((u % 1) + 1) % 1 : sat(u), sat(v)))) break;
      pts.push([u, v]);
    }
    return pts;
  };
  // lay a pass of strokes over a part. o: { dens (marks per m²), len:[a,b], wid:[a,b], flow, color(P,N,L,r,u,v)→hex|null, steps, h, br, region(u,v,P,N) }
  // stratified by surface area: every lattice cell gets its share of strokes, then the paint
  // order is shuffled so no direction of the lattice ends up layered on top
  Job.prototype.pass = function (p, o) {
    var g = p.g, R = this.R, cells = 40, acc = R(), seeds = [], i, j;
    for (j = 0; j < cells; j++) for (i = 0; i < cells; i++) {
      var m = gmetric(g, (i + 0.5) / cells, (j + 0.5) / cells);
      acc += m[0] * m[1] / (cells * cells) * o.dens;
      while (acc >= 1) { acc -= 1; seeds.push([(i + R()) / cells, (j + R()) / cells]); }
    }
    for (i = seeds.length - 1; i > 0; i--) { j = flo(R() * (i + 1)); var t = seeds[i]; seeds[i] = seeds[j]; seeds[j] = t; }
    for (i = 0; i < seeds.length; i++) {
      var u = seeds[i][0], v = seeds[i][1], P = gsamp(g, g.P, u, v), N = vnorm(gsamp(g, g.N, u, v));
      if (o.region && !o.region(u, v, P, N)) continue;
      var L = vdot(N, p.light), col = o.color(P, N, L, R, u, v);
      if (!col) continue;
      var len = lerp(o.len[0], o.len[1], R()), w = lerp(o.wid[0], o.wid[1], R()), hs = mx(1, ((o.steps || 4) + 1) >> 1);
      var fw = this.walk(p, u, v, len / 2, o.flow, hs, o.clip), bw = this.walk(p, u, v, len / 2, back, hs, o.clip);
      var path = bw.reverse().concat(fw.slice(1));
      if (path.length < 2) path = [[u, v], [u + 1e-4, v + 1e-4]];
      this.mark(p, path, o.clip ? mn(w, 0.75 * len) : w, col, { h: o.h, br: o.br, late: o.late, soft: o.soft });
    }
    function back(u, v, P, N) { var d = o.flow(u, v, P, N); return [-d[0], -d[1]]; }
  };
  function pxPath(ctx, pts, S, du, ox, oy, a0, a1) {
    var n = pts.length, i0 = Math.round(a0 * (n - 1)), i1 = Math.round(a1 * (n - 1));
    ctx.beginPath();
    for (var i = i0; i <= i1; i++) { var x = (pts[i][0] + du) * S + ox[i], y = (1 - pts[i][1]) * S + oy[i]; if (i === i0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
  }
  Job.prototype.drawMark = function (ctx, mk, S, du, hmap) {
    var pts = mk.pts, n = pts.length, ox = [], oy = [], nx = [], ny = [], i, w = mk.w;
    for (i = 0; i < n; i++) {
      var a = pts[mx(0, i - 1)], b = pts[mn(n - 1, i + 1)], tx = (b[0] - a[0]) * S, ty = -(b[1] - a[1]) * S, l = sqrt(tx * tx + ty * ty) || 1;
      var px = -ty / l, py = tx / l; if (py > 0) { px = -px; py = -py; } // perpendicular toward the top of the texture = lit side
      nx.push(px); ny.push(py); ox.push(0); oy.push(0);
    }
    function off(k) { for (var q = 0; q < n; q++) { ox[q] = nx[q] * k; oy[q] = ny[q] * k; } }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (hmap) {
      [1, 0.62, 0.3].forEach(function (f) { ctx.lineWidth = mx(0.6, w * f); off(0); pxPath(ctx, pts, S, du, ox, oy, 0, 1); });
      return;
    }
    if (!mk.flat) { ctx.strokeStyle = mk.lo; ctx.lineWidth = w * 0.5; off(-w * 0.3); pxPath(ctx, pts, S, du, ox, oy, 0.05, 1); }
    ctx.strokeStyle = mk.col; ctx.lineWidth = w * 0.72; off(0); pxPath(ctx, pts, S, du, ox, oy, 0, 1);
    ctx.lineWidth = w; pxPath(ctx, pts, S, du, ox, oy, 0.15, 0.85);
    if (mk.br && w > 3) {
      ctx.lineWidth = mx(0.7, w * 0.1);
      ctx.strokeStyle = mixc(mk.col, mk.lo, 0.55); off(-w * 0.16); pxPath(ctx, pts, S, du, ox, oy, 0.1, 1);
      ctx.strokeStyle = mixc(mk.col, mk.hi, 0.6); off(w * 0.08); pxPath(ctx, pts, S, du, ox, oy, 0, 0.9);
    }
    if (!mk.flat) { ctx.strokeStyle = mk.hi; ctx.lineWidth = mx(0.8, w * 0.17); off(w * 0.33); pxPath(ctx, pts, S, du, ox, oy, 0, 0.8); }
  };
  Job.prototype.render = function (ctx, S, hmap) {
    var self = this;
    this.parts.forEach(function (p) {
      var r = p.g.rect, x0 = r[0] * S, y0 = (1 - r[3]) * S, w = (r[2] - r[0]) * S, h = (r[3] - r[1]) * S;
      ctx.save(); ctx.beginPath(); ctx.rect(x0 - 1, y0 - 1, w + 2, h + 2); ctx.clip();
      if (!hmap) { ctx.fillStyle = p.base; ctx.fillRect(x0 - 2, y0 - 2, w + 4, h + 4); }
      self.marks.forEach(function (mk) {
        if (mk.p !== p) return;
        if (hmap) { if (!(mk.h > 0)) return; ctx.strokeStyle = 'rgba(255,255,255,' + (0.2 * mk.h).toFixed(3) + ')'; }
        else if (mk.late) return;             // drawn by the part's extra(), over its own fill

        self.drawMark(ctx, mk, S, 0, hmap);
        if (p.g.wrap && mk.seam) { var span = r[2] - r[0]; self.drawMark(ctx, mk, S, span, hmap); self.drawMark(ctx, mk, S, -span, hmap); }
      });
      if (p.extra && !hmap) p.extra(ctx, S, self);
      ctx.restore();
    });
  };
  // rasterise the marks into a height field; returns sampler(U,V) in texture uv → 0..1
  Job.prototype.heights = function () {
    var doc = root.document; if (!doc) return function () { return 0; };
    var S = this.hs, cv = doc.createElement('canvas'); cv.width = cv.height = S;
    var ctx = cv.getContext('2d');   // GPU canvas: many strokes, one readback
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S); ctx.globalCompositeOperation = 'lighter';
    var self = this, sc = S / this.size;
    this.marks.forEach(function (mk) { mk.w0 = mk.w; mk.w = mk.w * sc; });
    this.render(ctx, S, true);
    this.marks.forEach(function (mk) { mk.w = mk.w0; });
    ctx.globalCompositeOperation = 'source-over';
    var img = ctx.getImageData(0, 0, S, S).data, H = new Float32Array(S * S);
    for (var i = 0; i < S * S; i++) H[i] = mn(1, img[i * 4] / 255);
    // one box blur to round the ridge profile
    var B = new Float32Array(S * S);
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      var s = 0, c = 0;
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= S || yy >= S) continue; s += H[yy * S + xx]; c++; }
      B[y * S + x] = s / c;
    }
    this.H = B;
    return function (U, V) {
      var fx = sat(U) * (S - 1), fy = (1 - sat(V)) * (S - 1), i0 = flo(fx), j0 = flo(fy), i1 = mn(S - 1, i0 + 1), j1 = mn(S - 1, j0 + 1), ax = fx - i0, ay = fy - j0;
      return (B[j0 * S + i0] * (1 - ax) + B[j0 * S + i1] * ax) * (1 - ay) + (B[j1 * S + i0] * (1 - ax) + B[j1 * S + i1] * ax) * ay;
    };
  };
  // displacement function for a part: amp metres × height, optional mask(u,v)
  function dispOf(job, hs, p, amp, mask) { return function (u, v) { var t = job.tuv(p, u, v); return amp * hs(t[0], t[1]) * (mask ? mask(u, v) : 1); }; }
  // value ramp: pick a palette stop from light L (−1..1) with a small deterministic offset
  function ramp(stops, L, r, spread) { var x = sat((L + 1) / 2 + (r() - 0.5) * (spread || 0.25)), i = mn(stops.length - 1, flo(x * stops.length)); return stops[i]; }

  // ------------------------------------------------------------------ head (head-local: origin between the ear canals, +z face, +x his left)
  // Authored at real adult male proportions (metres, no post-scale): vertex +0.126, menton −0.111
  // (head height 0.237 ≈ 1/7.4 of 1.75 m), breadth 0.147, bizygomatic 0.140, bigonial ≈ 0.12,
  // glabella z +0.100, corneal apex z +0.084, nose tip z +0.117, ear canal at the origin.
  var EYE = [0.0315, 0.0065, 0.0702], EYER = 0.0118, HRMAX = 0.26;
  // cross-sections of the face and jaw: [y, front z, back z, widest z, half-width, front squareness]
  var LOFT = [[-0.13, 0.05, 0.034, 0.044, 0.012, 2.0], [-0.112, 0.081, 0.022, 0.043, 0.031, 2.2], [-0.099, 0.0905, 0.012, 0.039, 0.043, 2.4],
    [-0.086, 0.0858, 0.001, 0.028, 0.0515, 2.35], [-0.070, 0.089, -0.009, 0.021, 0.0572, 2.25], [-0.052, 0.0915, -0.030, 0.017, 0.0610, 2.25],
    [-0.032, 0.0902, -0.050, 0.012, 0.0652, 2.35], [-0.012, 0.0872, -0.065, 0.006, 0.0688, 2.5], [0.008, 0.0855, -0.080, 0.0, 0.0692, 2.55],
    [0.030, 0.0915, -0.095, -0.004, 0.0705, 2.45], [0.055, 0.0880, -0.100, -0.008, 0.0712, 2.35], [0.08, 0.074, -0.095, -0.01, 0.066, 2.2]];
  var LT = (function () { // Catmull-Rom resample at 1 mm so the silhouette has no steps
    var y0 = -0.13, n = 210, t = [];
    for (var i = 0; i <= n; i++) {
      var y = y0 + i * 0.001, j = 0; while (j < LOFT.length - 2 && LOFT[j + 1][0] < y) j++;
      var a = LOFT[mx(0, j - 1)], b = LOFT[j], c = LOFT[j + 1], d = LOFT[mn(LOFT.length - 1, j + 2)], f = sat((y - b[0]) / (c[0] - b[0])), row = [];
      for (var k = 1; k < 6; k++) {
        var m0 = (c[k] - a[k]) / (c[0] - a[0]) * (c[0] - b[0]), m1 = (d[k] - b[k]) / (d[0] - b[0]) * (c[0] - b[0]), f2 = f * f, f3 = f2 * f;
        row.push((2 * f3 - 3 * f2 + 1) * b[k] + (f3 - 2 * f2 + f) * m0 + (-2 * f3 + 3 * f2) * c[k] + (f3 - f2) * m1);
      }
      t.push(row);
    }
    return t;
  })();
  function loftSDF(x, y, z) {
    var q = cl((y + 0.13) * 1000, 0, 209.999), i = flo(q), f = q - i, a = LT[i], b = LT[i + 1];
    var zf = lerp(a[0], b[0], f), zb = lerp(a[1], b[1], f), zc = lerp(a[2], b[2], f), w = lerp(a[3], b[3], f);
    var dz = z - zc, front = dz >= 0, e = front ? lerp(a[4], b[4], f) : 2.15, D = front ? zf - zc : zc - zb;
    var r = pow(pow(abs(x) / w, e) + pow(abs(dz) / D, e), 1 / e);
    return r < 0.05 ? -mn(w, D) : (1 - 1 / r) * sqrt(x * x + dz * dz);
  }
  function headSDF(x, y, z) {
    var ax = abs(x), d, f;
    d = loftSDF(x, y, z);
    // lower border of the jaw: level under the chin, rising to the angle below the ear
    var yb = lerp(-0.116, -0.074, sat((0.074 - z) / 0.074)) + 2.2 * mx(0, ax - 0.02) * mx(0, ax - 0.02);
    d = smax(d, yb - y, 0.009);
    d = smax(d, y - 0.052, 0.022);
    d = smin(d, ell(x, y, z, 0, 0.034, -0.014, 0.0738, 0.092, 0.099), 0.018);         // cranium
    d = smin(d, ell(x, y, z, 0, 0.05, 0.03, 0.06, 0.056, 0.058), 0.02);               // frontal bone
    d = smin(d, ell(ax, y, z, 0.055, -0.008, 0.028, 0.0135, 0.0095, 0.028), 0.012);   // zygomatic arch
    d = smin(d, cap(ax, y, z, [0.05, -0.02, -0.01], [0.047, -0.069, 0.004], 0.0105, 0.0115), 0.012);    // ramus
    d = smin(d, cap(ax, y, z, [0.047, -0.069, 0.004], [0.017, -0.101, 0.07], 0.0095, 0.0095), 0.012);   // mandible body
    d = smin(d, ell(ax, y, z, 0.009, -0.1, 0.077, 0.0125, 0.012, 0.012), 0.009);      // chin, two tubercles
    d = smin(d, cap(x, y, z, [0, -0.045, -0.015], [0, -0.2, -0.004], 0.052, 0.061), 0.02);  // neck
    d = smin(d, cap(ax, y, z, [0.047, -0.03, -0.018], [0.016, -0.155, 0.042], 0.0115, 0.0095), 0.015); // sternomastoid
    d = smin(d, ell(x, y, z, 0, -0.14, 0.05, 0.008, 0.012, 0.007), 0.009);            // larynx
    d = smax(d, -sph(ax, y, z, 0.083, 0.032, 0.048, 0.0185), 0.016);                  // temple
    d = mx(d, -(y + 0.2));                                                              // neck cut (inside the collar)
    if (z < 0.02 || y > 0.07 || y < -0.14) return d;
    // brow ridge and glabella (his left brow sits a little higher)
    var by = y - (x > 0 ? 0.0014 * sat(ax / 0.03) : 0);
    // a heavy, low brow: the eyes sit deep under it
    f = cap(ax, by, z, [0, 0.0242, 0.0892], [0.026, 0.0286, 0.0862], 0.0081, 0.0077);
    f = smin(f, cap(ax, by, z, [0.026, 0.0286, 0.0862], [0.048, 0.0238, 0.0696], 0.0077, 0.006), 0.006);
    d = smin(d, f, 0.012);
    // gaunt planes: high, sharp cheekbones over a real hollow, muzzle over the teeth
    d = smin(d, ell(ax, y, z, 0.0455, -0.0105, 0.0622, 0.0178, 0.0108, 0.0162), 0.011);
    d = smax(d, -ell(ax, y, z, 0.0575, -0.05, 0.0628, 0.0128, 0.0205, 0.0098), 0.022);
    d = smin(d, ell(x, y, z, 0, -0.056, 0.0685, 0.026, 0.022, 0.023), 0.012);
    // eye socket, then lids hugging the eyeball with an almond opening
    if (sph(ax, y, z, EYE[0], EYE[1], EYE[2] + 0.01, 0.04) < 0) {
      d = smax(d, -sph(ax, y, z, EYE[0], EYE[1] + 0.0016, EYE[2] + 0.0104, 0.0171), 0.0085);
      var lid = sph(ax, y, z, EYE[0], EYE[1], EYE[2], EYER + 0.0019);
      lid = smin(lid, ell(ax, y, z, EYE[0] + 0.0014, EYE[1] + 0.0082, EYE[2] + 0.0028, 0.0156, 0.0041, 0.0098), 0.0055); // upper fold, heavy: hooded
      lid = smin(lid, ell(ax, y, z, EYE[0], EYE[1] - 0.01, EYE[2] + 0.0044, 0.012, 0.0024, 0.0064), 0.0055);          // lower lid
      var ex = ax - EYE[0], ey = y - EYE[1] - 0.07 * ex, a = 0.0144, h = ey > 0 ? 0.0049 : 0.0041;
      var q = sqrt(ex * ex / (a * a) + ey * ey / (h * h)) - 1;
      var slot = mx(q, 0) * mn(a, h) + mn(0, q) * h;
      slot = mx(slot, EYE[2] - z);
      lid = smax(lid, -slot, 0.0011);
      d = smin(d, lid, 0.0036);
    }
    // nose: bony bridge with a slight hump and side walls, firm tip, alae, columella, nostrils
    if (z > 0.07 && y < 0.032 && y > -0.055 && ax < 0.034) {
      var nx = x - 0.0009 * sat((-y - 0.004) / 0.02);                                  // a hair off true
      f = cap(nx, y, z, [0, 0.012, 0.087], [0, -0.025, 0.108], 0.0054, 0.0074);
      f = smin(f, sph(nx, y, z, 0, -0.006, 0.0992, 0.0064), 0.006);
      f = smin(f, sph(nx, y, z, 0, -0.029, 0.1072, 0.0089), 0.006);
      f = smin(f, cap(abs(nx), y, z, [0.0038, 0.002, 0.0866], [0.0092, -0.029, 0.0958], 0.0042, 0.0064), 0.006);
      f = smin(f, ell(abs(nx), y, z, 0.0122, -0.0334, 0.0972, 0.0072, 0.0064, 0.0086), 0.0035);
      f = smin(f, cap(nx, y, z, [0, -0.033, 0.1085], [0, -0.0405, 0.0945], 0.0032, 0.0034), 0.003);
      d = smin(d, f, 0.0064);
      d = smax(d, -ell(abs(nx), y, z, 0.0069, -0.0384, 0.1012, 0.0038, 0.0025, 0.0056), 0.0015);
      d = smax(d, -cap(abs(nx), y, z, [0.0205, -0.031, 0.097], [0.0285, -0.058, 0.0925], 0.0014, 0.001), 0.005); // nasolabial fold
      d = smax(d, -cap(x, y, z, [0, -0.043, 0.0962], [0, -0.052, 0.0975], 0.0014, 0.0014), 0.003);              // philtrum
    }
    // lips (largely under the moustache), mouth seam, corners, mental crease
    if (z > 0.075 && y < -0.042 && y > -0.085 && ax < 0.032) {
      var my = y + (x < 0 ? 0.0009 * sat(ax / 0.022) : 0);
      f = ell(x, my, z, 0, -0.0562, 0.0892, 0.0168, 0.0033, 0.0041);
      f = smin(f, sph(x, my, z, 0, -0.0578, 0.0906, 0.0024), 0.002);
      f = smin(f, ell(x, my, z, 0, -0.0655, 0.088, 0.0142, 0.0044, 0.0048), 0.0025);
      d = smin(d, f, 0.0055);
      d = smax(d, -mx(abs(my + 0.0606) - 0.0004, ax - 0.022), 0.001);
      d = smax(d, -sph(ax, my, z, 0.0234, -0.0606, 0.0866, 0.0023), 0.0018);
      d = smax(d, -ell(x, y, z, 0, -0.0765, 0.0905, 0.012, 0.0026, 0.0038), 0.004);
    }
    return d;
  }
  var HW_L = warpF(-PI, PI, 0.5), HW_B = warpF(-PI / 2 + 0.002, PI / 2, 0.72);
  function invW(Wf, a) { var lo = 0, hi = 1; for (var i = 0; i < 30; i++) { var m = (lo + hi) / 2; if (Wf(m) < a) lo = m; else hi = m; } return (lo + hi) / 2; }
  function headUV(p) { var r = vlen(p); return [invW(HW_L, atan2(p[0], p[2])), invW(HW_B, asin(cl(p[1] / r, -1, 1)))]; }
  // surface point of the skin along the ray through p
  function skinAt(p) { var d = vnorm(p); return vscl(d, rayHit(headSDF, [0, 0, 0], d, HRMAX)); }
  // SDF ambient occlusion: how much of the open half-space above P (normal N) the form fills
  function sdfAO(f, P, N, h0) {
    var o = 0, w = 1, s = 0;
    for (var i = 1; i <= 4; i++) { var h = h0 * i * i * 0.6, q = f(P[0] + N[0] * h, P[1] + N[1] * h, P[2] + N[2] * h); o += w * mx(0, h - q) / h; s += w; w *= 0.7; }
    return sat(1 - 1.25 * o / s);
  }

  // ears: a sculpted slab (helix rim, antihelix, concha, tragus, lobe) with a back and a rim
  function earFront(s, t) {
    var a = 2 * s - 1, b = 2 * t - 1, q0 = a * sqrt(1 - 0.42 * b * b), q1 = b * sqrt(1 - 0.42 * a * a), r = sqrt(q0 * q0 + q1 * q1), th = atan2(q1, q0);
    var X = q0 * 0.0155 * (1 + 0.16 * q1) - 0.002 * q1 * q1, Y = q1 * 0.03;
    var back = sat(0.5 - 0.5 * cos(th - 0.15)) , frontLow = q0 > 0.2 && q1 < 0.35 ? 1 : 0;
    var z = 0.0024 + 0.0045 * exp(-pow((r - 0.86) / 0.11, 2)) * (1 - 0.85 * frontLow * sat((0.35 - q1) * 2))
      + 0.0026 * exp(-pow((r - 0.52) / 0.1, 2)) * sat(1.2 - q0 * 1.6) * sat(q1 + 0.75)
      - 0.0042 * exp(-((q0 - 0.15) * (q0 - 0.15) + (q1 + 0.08) * (q1 + 0.08)) / 0.09)
      + 0.0024 * exp(-((q0 - 0.92) * (q0 - 0.92) / 0.02 + (q1 + 0.12) * (q1 + 0.12) / 0.03))
      + 0.0022 * sat(-q1 - 0.55) * (1 - r * 0.4);
    return [X, Y, z * (0.35 + 0.65 * sat((1 - r) * 6 + 0.3)) + back * 0];
  }
  function earBack(s, t) { var f = earFront(s, t), a = 2 * s - 1, b = 2 * t - 1; return [f[0], f[1], -0.0012 - 0.0028 * (1 - a * a) * (1 - b * b)]; }
  function slab(nu, nv, Ff, Fb, rect) {
    var gF = grid(nu, nv, Ff, { rect: rect, sign: 1 }), gB = grid(nu, nv, Fb, { rect: rect, sign: -1 });
    var per = function (u) { var k = u * 4, e = flo(mn(3.999, k)), f = k - e; return e === 0 ? [f, 0] : e === 1 ? [1, f] : e === 2 ? [1 - f, 1] : [0, 1 - f]; };
    var gR = grid(nu * 4, 1, function (u, v) { var q = per(u); return v < 0.5 ? Ff(q[0], q[1]) : Fb(q[0], q[1]); }, { wrap: true, rect: [rect[0], rect[1], rect[0] + 0.01, rect[1] + 0.01], ref: [0, 0, 0] });
    return { front: gF, back: gB, rim: gR };
  }

  // upper eyelid: a thin shell just under the skin fold that rotates about the eye centre to follow
  // the gaze (lid-local: margin at elevation 0, +z forward). Its margin rolls under onto the eyeball.
  var LID = { rc: 0.01285, rho: 0.0005 };
  function lidGrid(rect) {
    return grid(32, 14, function (u, v) {
      var lon = lerp(-1.28, 1.28, u), m = -0.34 * pow(lon / 1.28, 2), r, lat;
      if (v < 0.78) { r = LID.rc + LID.rho; lat = lerp(0.92, m, v / 0.78); }
      else { var ph = (v - 0.78) / 0.22 * PI; r = LID.rc + LID.rho * cos(ph); lat = m - LID.rho / LID.rc * sin(ph); }
      return [r * cos(lat) * sin(lon), r * sin(lat), r * cos(lat) * cos(lon)];
    }, { rect: rect, ref: [0, 0, 0] });
  }
  // eyeball: lattice with its pole on +z so the iris is a band at v≈0
  function eyeGrid(rect) {
    return grid(36, 22, function (u, v) { var th = v * PI, ph = u * TAU; return [EYER * sin(th) * cos(ph), EYER * sin(th) * sin(ph), EYER * cos(th) + 0.0009 * exp(-th * th / 0.12)]; }, { wrap: true, rect: rect, ref: [0, 0, 0] });
  }

  // hair: swept-back clumps over the scalp; meridians of atan2(x, y) run front to back
  // Short cropped hair, receding at the temples, combed back; the coverage edge is a real hairline:
  // forehead → receded temple corners → sideburn in front of the ear → over the ear → nape.
  function hairEdge(p) {
    var x = p[0], y = p[1], z = p[2], ax = abs(x);
    // an irregular edge (three incommensurate wobbles, slightly asymmetric) receding at the temples,
    // and a wide thinning band so the hair mass tapers to nothing instead of ending in a lip
    var n = 0.0024 * sin(x * 70 + 0.6) + 0.0015 * sin(x * 170 + 1.7) + 0.0011 * sin(x * 410 + y * 90);
    var zhl = 0.079 - 0.03 * sstep(0.002, 0.047, ax) - 0.008 * sstep(0.05, 0.066, ax) + n + 0.003 * (x > 0 ? 1 : 0) * sstep(0.015, 0.04, ax);
    var front = sstep(zhl + 0.013, zhl - 0.011, z);
    var yb = lerp(-0.068, 0.03, sstep(-0.05, -0.034, z));          // nape → above the ear
    yb = lerp(yb, -0.03, sstep(-0.002, 0.008, z));                 // sideburn in front of the ear
    yb = lerp(-0.068, yb, sstep(0.028, 0.054, ax)) + 0.002 * sin(z * 260 + x * 40);
    return front * sstep(yb - 0.005, yb + 0.006, y);
  }
  function hairT(p) {
    var x = p[0], y = p[1], z = p[2], cov = hairEdge(p);
    var top = sstep(0.0, 0.1, y), thick = 0.0022 + 0.0024 * top + 0.0012 * exp(-pow((z - 0.045) / 0.03, 2)) * top;
    var m = atan2(x + 0.01 * sstep(-0.03, 0.07, z), y + 0.03), cl2 = pow(0.5 + 0.5 * cos(m * 46 + 0.5 * sin(z * 30)), 1.3);
    return cov <= 0.02 ? -0.0016 : thick * pow(cov, 1.7) * (0.84 + 0.24 * cl2) - 0.0016 * (1 - cov);
  }
  // beard and moustache: a short, trimmed beard that follows the jaw; clumps down the meridians of atan2(x, z)
  function beardEdge(p) {
    var x = p[0], y = p[1], z = p[2], ax = abs(x);
    var line = -0.026 - 0.36 * mx(0, z - 0.012) + 0.003 * sin(z * 140) + 0.0018 * sin(z * 330 + y * 150);  // cheek line: sideburn → mouth corner
    var cov = sstep(line + 0.007, line - 0.006, y) * sstep(-0.012, 0.004, z);
    cov *= mx(sstep(0.0, 0.03, z), sstep(-0.11, -0.085, y));          // not down the back of the neck
    cov *= sstep(-0.128 + 0.003 * sin(x * 180), -0.112, y);           // just under the jaw line (ragged), the throat stays bare
    cov *= 1 - sstep(-0.106, -0.118, y) * sstep(0.062, 0.045, z);      // no beard hanging down the front of the neck
    var lip = sstep(0.021, 0.012, ax) * sstep(-0.0728, -0.0685, y) * sstep(-0.058, -0.063, y) * sstep(0.079, 0.087, z); // a narrow bare lower lip
    cov *= 1 - lip;
    var must = sstep(0.031, 0.022, ax + 0.45 * mx(0, -0.056 - y)) * sstep(-0.0605, -0.0565, y) * sstep(-0.0405, -0.047, y) * sstep(0.084, 0.094, z);
    return { cov: cov, must: must };
  }
  function beardT(p) {
    var x = p[0], y = p[1], z = p[2], e = beardEdge(p), cov = e.cov, must = e.must;
    // close-cropped: thin, clumped, tapering at every edge, so the jaw line reads through it
    var m = atan2(x, z + 0.02), clm = pow(0.5 + 0.5 * cos(m * 38 + 2.2 * sin(y * 70)), 1.5) * (0.75 + 0.25 * sin(y * 190 + m * 9));
    var t = (0.0031 + 0.0016 * sstep(-0.078, -0.105, y) * sstep(0.04, 0.075, z)) * (0.7 + 0.4 * clm);
    t = mx(t * pow(cov, 1.2), 0.0056 * pow(must, 1.2) * (0.82 + 0.22 * pow(0.5 + 0.5 * cos(x * 300), 2)));
    var c = mx(cov, must);
    return c <= 0.02 ? -0.0016 : t - 0.0016 * (1 - c);
  }
  function shellGrid(fT, lam, bet, nu, nv, rect) {
    var vals = new Float32Array((nu + 1) * (nv + 1));
    var g = grid(nu, nv, function (u, v) {
      var d = sdir(lam(u), bet(v)), r = rayHit(headSDF, [0, 0, 0], d, HRMAX), p = vscl(d, r), t = fT(p), e = 0.0006;
      vals[Math.round(v * nv) * (nu + 1) + Math.round(u * nu)] = t;
      var n = vnorm([headSDF(p[0] + e, p[1], p[2]) - headSDF(p[0] - e, p[1], p[2]), headSDF(p[0], p[1] + e, p[2]) - headSDF(p[0], p[1] - e, p[2]), headSDF(p[0], p[1], p[2] + e) - headSDF(p[0], p[1], p[2] - e)]);
      if (vdot(n, d) < 0.25) n = vnorm(vadd(n, vscl(d, 0.25 - vdot(n, d))));   // keep the lattice from folding where the ray grazes
      return vmad(p, n, t);
    }, { wrap: lam(0) <= -PI + 1e-6 && lam(1) >= PI - 1e-6, rect: rect, ref: [0, 0, 0] });
    g.keep = function (u, v) { var i = flo(u * nu), j = flo(v * nv), W = nu + 1; return mx(vals[j * W + i], vals[j * W + i + 1], vals[(j + 1) * W + i], vals[(j + 1) * W + i + 1]) > 0.0004; };
    g.vals = vals;
    return g;
  }

  // ------------------------------------------------------------------ hands (hand-local: origin at the wrist, +z to the fingers, +y back of the hand, +x thumb side of a RIGHT hand)
  // Scaled hand length (wrist crease → middle tip) 0.178 m ≈ 0.10 of stature; palm breadth ≈ 0.08 m.
  var HAND_SCALE = 0.9;
  var MCP = { i: [0.035, 0.004, 0.092], m: [0.012, 0.006, 0.097], r: [-0.0112, 0.005, 0.0935], l: [-0.0325, 0.002, 0.0855] };
  var FLEN = { i: [0.045, 0.026, 0.02], m: [0.05, 0.03, 0.021], r: [0.047, 0.029, 0.021], l: [0.037, 0.021, 0.019] };
  var FRAD = { i: 0.0102, m: 0.0105, r: 0.0098, l: 0.0088 };
  var HANDS = {
    // tripod pen grip: index laid along the brush, middle finger under it, ring and little curled in a cascade
    grip: { sp: { i: 5, m: 0, r: -5, l: -11 }, fl: { i: [18, 14, 9], m: [38, 52, 24], r: [50, 62, 28], l: [58, 68, 30] }, thumb: [[0.024, -0.007, 0.026], [0.05, -0.017, 0.055], [0.055, -0.031, 0.082], [0.046, -0.035, 0.103]] },
    // relaxed C: rests on the bench, holds a mask rim between thumb and fingers
    cup: { sp: { i: 4, m: 0, r: -5, l: -10 }, fl: { i: [24, 30, 16], m: [28, 36, 18], r: [32, 40, 20], l: [38, 44, 22] }, thumb: [[0.024, -0.007, 0.026], [0.05, -0.019, 0.054], [0.053, -0.035, 0.079], [0.043, -0.045, 0.097]] },
    // left hand round the mask's lower rim: thumb pad on the face, fingers laid along the back of the
    // shell, palm against the edge (angles fitted to the real shell; see GRIP in the rig)
    hold: { stub: true, sp: { i: 6, m: 0, r: -5, l: -9 }, fl: { i: [18, 30, 13], m: [27, 35, 23], r: [36, 35, 28], l: [43, 74, 25] }, thumb: [[0.024, -0.007, 0.026], [0.0494, -0.0145, 0.053], [0.0444, -0.0387, 0.0701], [0.0406, -0.0428, 0.0924]] }
  };
  function fdir(sp, a) { a *= D2R; sp *= D2R; return [sin(sp) * cos(a), -sin(a), cos(sp) * cos(a)]; }
  function fingerOf(k, pose) {
    var B = MCP[k], L = FLEN[k], sp = pose.sp[k], fl = pose.fl[k], a1 = fl[0], a2 = a1 + fl[1], a3 = a2 + fl[2];
    var J1 = vmad(B, fdir(sp, a1), L[0]), J2 = vmad(J1, fdir(sp, a2), L[1]), J3 = vmad(J2, fdir(sp, a3), L[2]);
    var pts = [vmad(B, fdir(sp, a1), -0.011), vmad(B, fdir(sp, a1), L[0] * 0.5), J1, vmad(J1, fdir(sp, a2), L[1] * 0.5), J2, vmad(J2, fdir(sp, a3), L[2] * 0.5), J3];
    var tot = 0.011 + L[0] + L[1] + L[2], r = FRAD[k];
    return { pts: pts, J: [B, J1, J2, J3], r: r, t1: (0.011 + L[0]) / tot, t2: (0.011 + L[0] + L[1]) / tot, d3: fdir(sp, a3), pad: fdir(sp, a3 + 90),
      tip: vmad(J3, fdir(sp, a3), r * 0.78 * 0.9) };
  }
  function fingerGrid(f, rect, thumb) {
    var r = f.r;
    var t1 = f.t1, t2 = f.t2, nl0 = t2 + 0.38 * (1 - t2);
    return tube(f.pts, function (t, th) {
      var c = cos(th), dors = mx(0, c), palm = mx(0, -c);
      // continuous taper per phalanx, gentle swelling over each joint
      var tp = t < t1 ? lerp(1, 0.91, t / t1) : t < t2 ? lerp(0.91, 0.85, (t - t1) / (t2 - t1)) : lerp(0.85, 0.79, (t - t2) / (1 - t2));
      var base = r * tp * (1 + 0.075 * bump(t, t1, 0.075) + 0.06 * bump(t, t2, 0.065));
      var knk = 0.0013 * (bump(t, t1, 0.05) + 0.8 * bump(t, t2, 0.045)) * dors * dors;
      // fleshy palmar pads with creases at the joints
      var pad = 0.0012 * palm * (bump(t, t1 * 0.55, t1 * 0.38) + bump(t, (t1 + t2) / 2, (t2 - t1) * 0.4) + 1.25 * bump(t, t2 + (1 - t2) * 0.55, (1 - t2) * 0.45));
      var crease = -0.0007 * palm * palm * (bump(t, t1, 0.022) + bump(t, t2, 0.02));
      // nail plate: a flat, slightly raised shield with a cuticle groove
      var nail = t > nl0 - 0.04 ? (0.0005 * sstep(nl0 - 0.005, nl0 + 0.02, t) - 0.00035 * bump(t, nl0 - 0.012, 0.012)) * sstep(0.5, 0.82, c) : 0;
      return [base * (thumb ? 0.94 : 0.87) + knk + pad + crease + nail, base + 0.25 * knk];
    }, 20, 36, { up: [0, 1, 0], capB: 0.12, capK: 0.9, rect: rect });
  }
  function palmSDF(pose, fingers) {
    var th = pose.thumb;
    return function (x, y, z) {
      var d = ell(x, y, z, 0.002, -0.002, 0.055, 0.043, 0.0132, 0.05);
      d = smax(d, -ell(x, y, z, 0.002, -0.026, 0.052, 0.026, 0.0125, 0.032), 0.008);           // hollow of the palm
      // wrist; a separate hand node bends at the cuff, so its stub is kept short enough to stay inside it
      d = smin(d, pose.stub ? ell(x, y, z, 0, -0.002, -0.004, 0.029, 0.019, 0.028) : ell(x, y, z, 0, -0.002, -0.022, 0.031, 0.021, 0.045), 0.02);
      d = smin(d, cap(x, y, z, [0.017, -0.012, 0.012], [0.042, -0.016, 0.05], 0.0135, 0.0112), 0.01); // thenar
      d = smin(d, ell(x, y, z, -0.03, -0.009, 0.048, 0.013, 0.0105, 0.031), 0.01);               // hypothenar
      d = smin(d, cap(x, y, z, th[0], th[1], 0.0132, 0.0118), 0.008);                             // thumb metacarpal
      for (var i = 0; i < fingers.length; i++) {
        var f = fingers[i], B = f.J[0], e = vmad(B, vnorm(vsub(f.J[1], B)), 0.012);
        d = smin(d, cap(x, y, z, vmad(B, vnorm(vsub(f.J[1], B)), -0.004), e, f.r * 1.02, f.r), 0.008);
        d = smin(d, sph(x, y, z, B[0], B[1] + 0.003, B[2], 0.0085), 0.006);                         // knuckle
        d = smin(d, cap(x, y, z, [B[0] * 0.45, 0.0095, 0.012], [B[0], B[1] + 0.006, B[2] - 0.01], 0.0021, 0.0024), 0.003); // tendon
      }
      return d;
    };
  }
  // full hand: palm lattice + four fingers + thumb; atlas region r = [u0,v0,u1,v1]
  function buildHand(pose, R0) {
    var w = R0[2] - R0[0], h = R0[3] - R0[1];
    function sub(a, b, c, d) { return [R0[0] + w * a, R0[1] + h * b, R0[0] + w * c, R0[1] + h * d]; }
    var keys = ['i', 'm', 'r', 'l'], F = keys.map(function (k) { return fingerOf(k, pose); });
    var palm = radial({ c: [0, -0.002, 0.048], sdf: palmSDF(pose, F), lam: warpF(-PI, PI, 0.85), bet: warpF(-PI / 2 + 0.01, PI / 2 - 0.01, 0.6), nu: 72, nv: 48, rMax: 0.13, wrap: true, rect: sub(0, 0.5, 1, 1) });
    var grids = [palm], fg = {};
    keys.forEach(function (k, i) { fg[k] = fingerGrid(F[i], sub(i * 0.2, 0, i * 0.2 + 0.2, 0.5)); grids.push(fg[k]); });
    var th = pose.thumb, tf = { pts: [vlerp(th[0], th[1], 0.55), th[1], vlerp(th[1], th[2], 0.5), th[2], vlerp(th[2], th[3], 0.55), th[3]], r: 0.0118, t1: 0.3, t2: 0.62 };
    fg.t = fingerGrid(tf, sub(0.8, 0, 1, 0.5), true); grids.push(fg.t);
    var td = vnorm(vsub(th[3], th[2]));
    return { grids: grids, palm: palm, fingers: fg, F: F, tip: F[0].tip, thumbTip: vmad(th[3], td, 0.0085), idx: F[0], mid: F[1] };
  }
  // brush pose inside the grip: pinched by thumb tip and index pad, resting on the middle finger
  function brushInHand(H) {
    var ip = vmad(vlerp(H.idx.J[2], H.idx.J[3], 0.45), H.idx.pad, H.idx.r * 0.95), pinch = vlerp(ip, H.thumbTip, 0.5);
    var web = vscl([0.03, 0.02, 0.058], HAND_SCALE), dir = vnorm(vsub(pinch, web));
    return T(vmad(pinch, dir, -0.012), qaim([0, 0, 1], dir, [0, 1, 0], [0, 1, 0]));
  }
  // the painter's own brush (long handle, nickel ferrule, filbert bristles loaded with chrome yellow); local +z to the tip
  var BR = { back: -0.2, fer0: 0.018, fer1: 0.044, tip: 0.076 };
  function brushGrids(R0) {
    var w = R0[2] - R0[0];
    function sub(a, c) { return [R0[0] + w * a, R0[1], R0[0] + w * c, R0[3]]; }
    var handle = grid(16, 40, function (u, v) {
      var z = lerp(BR.back, BR.fer0 + 0.002, v), r = 0.0026 + 0.0019 * sin(PI * sat((z - BR.back) / 0.16)) * (z < -0.04 ? 1 : 0) + 0.0017 * sstep(-0.12, -0.04, z) * (1 - sstep(-0.04, 0.02, z) * 0.4);
      r = v < 0.02 ? r * sqrt(v / 0.02) : r; var a = TAU * u; return [r * cos(a), r * sin(a), z];
    }, { wrap: true, rect: sub(0, 0.5), ref: [0, 0, -0.05] });
    var fer = grid(16, 8, function (u, v) { var z = lerp(BR.fer0, BR.fer1, v), a = TAU * u, f = sstep(0.4, 1, v); return [0.0037 * cos(a) * (1 + 0.45 * f), 0.0037 * sin(a) * (1 - 0.35 * f), z]; }, { wrap: true, rect: sub(0.5, 0.7), ref: [0, 0, 0.03] });
    var bri = grid(16, 14, function (u, v) {
      var z = lerp(BR.fer1 - 0.002, BR.tip, v), a = TAU * u, k = v < 0.6 ? 1 + 0.15 * v : (1.09) * sqrt(mx(0, 1 - pow((v - 0.6) / 0.4, 2))) + 0.0001;
      return [0.0054 * cos(a) * k, 0.0021 * sin(a) * mn(1, k * 1.2), z - 0.004 * pow(sat((v - 0.6) / 0.4), 2) * 0];
    }, { wrap: true, rect: sub(0.7, 1), ref: [0, 0, 0.06] });
    return [handle, fer, bri];
  }

  // ------------------------------------------------------------------ body, coat and chair (root-local: chair centre on the floor, +z forward, +x his left)
  // Stature ≈ 1.75 m: shoulder joints 0.35 m apart (coat shoulders ≈ 0.45 m), ear canal 0.19 m above them.
  var SEAT = 0.45, LUMBAR = [0, 0.62, -0.04], NECK = [0, 0.5, 0.024], HOFF = [0, 0.092, 0.004], SHO = [0.168, 0.388, 0.0];
  var UA = 0.305, FA = 0.262;               // upper arm, forearm (elbow → wrist)
  function knots(K, y) { // smooth piecewise interpolation through [[y, value]…]
    if (y <= K[0][0]) return K[0][1];
    for (var i = 0; i < K.length - 1; i++) if (y <= K[i + 1][0]) { var t = (y - K[i][0]) / (K[i + 1][0] - K[i][0]); return lerp(K[i][1], K[i + 1][1], t * t * (3 - 2 * t)); }
    return K[K.length - 1][1];
  }
  function supR(a, b, th, n) { var c = abs(cos(th)) / b, s = abs(sin(th)) / a; return 1 / pow(pow(c, n) + pow(s, n), 1 / n); }
  // chest piece (chest-local = lumbar pivot): coat with lapels, V of shirt, rounded working back
  var TA = [[-0.09, 0.15], [0.05, 0.14], [0.2, 0.152], [0.33, 0.17], [0.415, 0.18]], TB = [[-0.09, 0.112], [0.05, 0.104], [0.2, 0.117], [0.33, 0.114], [0.415, 0.094]];
  function vEdge(y) { return 0.045 + 0.4 * sat((y - 0.2) / 0.24); }
  function lapelH(th, y) {
    if (y < 0.19) return 0;
    var at = abs(th), e = vEdge(y), w = 0.2 + 0.1 * sat((y - 0.2) / 0.2), k = sstep(0.19, 0.24, y);
    var lap = at > e ? (0.0055 * (1 - sstep(e + w * 0.6, e + w, at)) + 0.0018 * exp(-pow((at - e - 0.012) / 0.01, 2))) * k : 0;
    var shirt = at < e ? -0.008 * k * sstep(0, 0.02, e - at) : 0;
    return lap + shirt;
  }
  var CHW = warpF(-PI, PI, 0.62);
  function torsoF(u, v) {
    var th = CHW(u), y, R, zc;
    if (v <= 0.82) {
      y = lerp(-0.09, 0.415, v / 0.82);
      R = supR(knots(TA, y), knots(TB, y), th, 2.5);
      R += 0.013 * bump(y, 0.27, 0.2) * pow(mx(0, -cos(th)), 2);          // rounded, stooped back
      R += 0.006 * bump(y, 0.28, 0.12) * pow(mx(0, cos(th)), 3);           // chest
      // Broad, low-amplitude cloth pulls rather than a round lathed pipe.
      var side = pow(abs(sin(th)), 2), back = pow(mx(0, -cos(th)), 2);
      R -= 0.008 * bump(y, 0.16, 0.12) * side;
      R += 0.0045 * sin(th * 3 + y * 14) * bump(y, 0.17, 0.18) * (0.3 + 0.7 * back);
      R += 0.004 * bump(y, 0.34, 0.08) * pow(mx(0, cos(th)), 2);
      R += lapelH(th, y);
      var front = mx(0, cos(th)), ath = abs(th);
      R += 0.0042 * bump(y - 0.012 * ath, 0.386, 0.03) * bump(ath, 0.85, 0.6);                       // clavicle through the cloth
      R += 0.0046 * sin(y * 74 + th * 1.7) * bump(y, 0.075, 0.1) * front;                              // lap creases from sitting
      R += 0.0036 * sin((y + 0.07 * ath) * 88) * bump(ath, 1.15, 0.6) * bump(y, 0.27, 0.11);          // drag folds from the armpit
      R -= 0.0012 * (exp(-pow((abs(th) - PI / 2) / 0.03, 2)) + exp(-pow((abs(th) - PI) / 0.025, 2)));  // side and back seams
      zc = 0.008 * sstep(0.1, 0.3, y);
    } else {
      var s = (v - 0.82) / 0.18, Rs = supR(knots(TA, 0.415), knots(TB, 0.415), th, 2.5) + lapelH(th, 0.415), Rn = supR(0.072, 0.066, th, 2);
      R = Rn + (Rs - Rn) * cos(s * PI / 2); y = 0.415 + 0.058 * sin(s * PI / 2) - 0.012 * pow(abs(sin(th)), 4) * (1 - s);
      zc = 0.008 + 0.014 * s;
    }
    return [R * sin(th), y, R * cos(th) + zc];
  }
  function torsoGrid(rect) { return grid(96, 64, torsoF, { wrap: true, rect: rect, ref: [0, 0.2, 0] }); }
  function torsoPt(th, y) { var u = invW(CHW, th), v = (y + 0.09) / 0.505 * 0.82; return { p: torsoF(u, v), u: u, v: v }; }
  // ---- articulated lower body. Pelvis-local: origin midway between the hip joints, +z forward, +x his left.
  // Seated on the chair the hip centre sits at HIPC (root-local); the lumbar pivot is LUMB above it, so the
  // seated chest frame is exactly the old LUMBAR one.
  var HIPW = 0.09, THIGH = 0.44, SHIN = 0.43, ANKH = 0.08, LMAX = (THIGH + SHIN) * 0.997, HIPC = [0, 0.507, -0.02], LUMB = [0, 0.113, -0.02];
  var HSTAND = 0.945, FOOTW = 0.105, TOEOUT = 7, SEATFOOT = [0.115, 0.31];
  // trousers: a short seat piece; the coat ends just below the hips (a short work jacket), so it hangs
  // clear of the thighs both seated and walking
  function pelvisGrid(rect) {
    return grid(48, 20, function (u, v) {
      var th = TAU * u, y = lerp(-0.056, 0.19, v), R = supR(lerp(0.152, 0.14, v), lerp(0.11, 0.1, v), th, 2.6);
      if (v < 0.14) R *= sqrt(v / 0.14) * 0.3 + 0.7;
      return [R * sin(th), y, R * cos(th)];
    }, { wrap: true, rect: rect, ref: [0, 0.07, 0] });
  }
  function skirtGrid(rect) {
    var g = grid(64, 18, function (u, v) {
      var th = TAU * u - PI, ye = -0.04 + 0.11 * pow(mx(0, cos(th)), 1.5), y = lerp(0.185, ye, v);
      var R = supR(lerp(0.139, 0.156, v), lerp(0.103, 0.119, v), th, 2.6) + 0.004 + 0.016 * v * v * (1 - 0.6 * mx(0, cos(th))) + 0.002 * sin(th * 9 + v * 2) * v;
      return [R * sin(th), y, R * cos(th) - 0.004];
    }, { wrap: true, rect: rect, ref: [0, 0.09, 0] });
    g.keep = function (u, v) { var th = TAU * u - PI, y = lerp(0.185, -0.01, v), open = 0.08 + 0.5 * sstep(0.15, 0.02, y); return abs(th) > open; };
    return g;
  }
  // sleeves: limb-local, +z along the bone from the joint, +y the side the joint folds toward
  function upperSleeve(rect) {
    // sleeve head (deltoid under cloth) → biceps → elbow; drag folds on the inside of the bend
    return tube([[0, 0, -0.03], [0, 0.004, UA * 0.43], [0, 0, UA + 0.012]], function (t, th) {
      var c = cos(th), s = sin(th), r = lerp(0.052, 0.0435, t) + 0.003 * bump(t, 0.14, 0.16) + 0.003 * bump(t, 0.45, 0.25)
        + 0.003 * bump(t, 0.86, 0.15) * mx(0, c) * (0.6 + 0.4 * sin(th * 5 + t * 23))
        + 0.0022 * bump(t, 0.6, 0.3) * sin(th * 2 + t * 11);
      return [r * 1.02, r * 0.96];
    }, 24, 32, { up: [0, 1, 0], capA: 0.16, capB: 0.14, rect: rect });
  }
  function foreSleeve(rect) {
    return tube([[0, 0, -0.05], [0, 0, 0.09], [0, 0, FA - 0.04]], function (t, th) {
      var c = cos(th), r = lerp(0.047, 0.0385, t) + 0.0045 * mx(0, c) * bump(t, 0.1, 0.14) * (0.7 + 0.3 * sin(th * 6))
        + 0.0025 * bump(t, 0.3, 0.24) * sin(th * 2 - t * 19) + 0.002 * bump(t, 0.965, 0.04) - 0.0012 * bump(t, 0.78, 0.12);
      return [r * 0.98, r * 1.02];
    }, 24, 32, { up: [0, 1, 0], capA: 0.16, capB: 0.06, capK: 0.25, rect: rect });
  }
  function shirtCuff(rect) {
    return tube([[0, 0, FA - 0.09], [0, 0, FA + 0.006]], function (t) { return 0.0315 + 0.0022 * bump(t, 0.88, 0.14) + 0.0015 * bump(t, 0.45, 0.1); }, 20, 10, { up: [0, 1, 0], capB: 0.06, capK: 0.3, rect: rect });
  }
  function collarGrid(rect) { // turned-down shirt collar round the neck, points at the front
    var g = grid(64, 10, function (u, v) {
      var th = TAU * u - PI, pt = bump(abs(th), 0.42, 0.34), yb = 0.458 - 0.04 * pt, yt = 0.494 - 0.014 * bump(th, 0, 0.6);
      var y = lerp(yb, yt, v), R = lerp(0.081 + 0.016 * pt, 0.066, pow(v, 0.8)) + 0.002 * sin(v * PI);
      return [R * sin(th), y, R * cos(th) + 0.022];
    }, { wrap: true, rect: rect, ref: [0, 0.48, 0.02] });
    g.keep = function (u) { return abs(TAU * u - PI) > 0.2; };
    return g;
  }
  // legs, limb-local: +z along the bone from the joint, +y to the front of the leg (the kneecap side).
  // Loose work trousers: the cloth hides the joints (round hip inside the seat piece, rounded knee caps
  // overlapping, the hem falling over the boot shaft).
  function thighGrid(rect) {
    return tube([[0, 0, -0.05], [0, 0.004, THIGH * 0.5], [0, 0, THIGH + 0.014]], function (t, th) {
      var c = cos(th), r = lerp(0.075, 0.054, t);
      var front = 0.004 * bump(t, 0.38, 0.4) * mx(0, c);
      var crease = 0.0028 * bump(t, 0.22 + 0.05 * sin(th * 3), 0.2) * sin(th * 6 + t * 9) + 0.0024 * bump(t, 0.9, 0.1) * mx(0, -c) * sin(th * 5);
      return [r * (c < 0 ? 0.95 : 1.0) + front + crease, r * 0.97 + crease];
    }, 26, 30, { up: [0, 1, 0], capA: 0.12, capB: 0.12, rect: rect });
  }
  function shinGrid(rect) {
    return tube([[0, 0, -0.04], [0, 0.002, SHIN * 0.5], [0, 0, SHIN + 0.004]], function (t, th) {
      var c = cos(th), r = lerp(0.052, 0.049, t) + 0.006 * sstep(0.82, 1, t);
      r += 0.0035 * bump(t, 0.06, 0.08) * mx(0, c);
      r += 0.0026 * bump(t, 0.55, 0.3) * sin(th * 5 + t * 7) + 0.002 * bump(t, 0.92, 0.08) * (0.5 + 0.5 * sin(th * 7 + 1));
      return [r, r * 1.02];
    }, 24, 28, { up: [0, 1, 0], capA: 0.14, capB: 0.05, capK: 0.25, rect: rect });
  }
  function bootSDF(x, y, z) {
    // a worn leather work boot on a real last: heel, instep, a low toe box, welt and sole (length ≈ 0.29 m)
    var d = cap(x, y, z, [0, 0.06, -0.006], [0, 0.17, -0.01], 0.043, 0.041);                 // shaft (under the trouser)
    d = smin(d, ell(x, y, z, 0, 0.045, -0.034, 0.036, 0.044, 0.04), 0.02);                  // heel counter
    d = smin(d, cap(x, y, z, [0, 0.085, 0.0], [0.003, 0.05, 0.1], 0.04, 0.034), 0.022);     // instep → vamp
    d = smin(d, ell(x, y, z, 0.004, 0.029, 0.15, 0.04, 0.026, 0.066), 0.018);               // toe box
    d = smin(d, ell(x, y, z, 0.006, 0.03, 0.095, 0.046, 0.028, 0.05), 0.02);               // ball of the foot
    d = smin(d, cap(x, y, z, [0, 0.112, 0.022], [0.002, 0.07, 0.112], 0.0055, 0.004), 0.005); // lacing
    // welt and sole: a flat slab in the outline of the last, so the foot visibly stands on the floor
    var tz = sat((z + 0.04) / 0.2), sx = x - 0.004 * tz, sz = z - (-0.04 + 0.2 * tz);
    var sole = mx(sqrt(sx * sx + sz * sz) - lerp(0.04, 0.043, tz), abs(y - 0.012) - 0.012);
    d = smin(d, sole, 0.002);
        return mx(d, -y);
  }
  function bootGrid(rect) { return radial({ c: [0, 0.06, 0.06], sdf: bootSDF, lam: warpF(-PI, PI, 0.8), bet: warpF(-PI / 2, PI / 2, 0.8), nu: 64, nv: 40, rMax: 0.22, wrap: true, rect: rect }); }
  // the bentwood chair: steam-bent hoops, a dark round seat; seat top at SEAT
  function chairGrids(R0) {
    var w = R0[2] - R0[0], h = R0[3] - R0[1], cells = [];
    for (var j = 0; j < 2; j++) for (var i = 0; i < 4; i++) cells.push([R0[0] + w * i / 4, R0[1] + h * j / 2, R0[0] + w * (i + 1) / 4, R0[1] + h * (j + 1) / 2]);
    var gs = [];
    gs.push(grid(40, 6, function (u, v) { var a = TAU * u, r = 0.198 * (v < 0.5 ? sqrt(v * 2) : 1), y = v < 0.5 ? SEAT : lerp(SEAT, SEAT - 0.02, (v - 0.5) * 2); if (v >= 0.5) r = 0.198 - 0.004 * (v - 0.5) * 2; return [r * sin(a), y - 0.003 * (1 - r / 0.2), r * cos(a)]; }, { wrap: true, rect: cells[0], ref: [0, SEAT - 0.01, 0] }));
    var ring = []; for (var k = 0; k <= 24; k++) { var a = TAU * k / 24; ring.push([0.2 * sin(a), SEAT - 0.012, 0.2 * cos(a)]); }
    gs.push(tube(ring, 0.0135, 12, 48, { rect: cells[1] }));
    [-1, 1].forEach(function (s, i) { gs.push(tube([[s * 0.134, SEAT - 0.02, 0.15], [s * 0.15, 0.25, 0.175], [s * 0.172, 0, 0.205]], function (t) { return lerp(0.0142, 0.011, t); }, 12, 18, { capA: 0.05, capB: 0.05, rect: cells[2 + i] })); });
    var back = [[0.172, 0, -0.25], [0.152, 0.22, -0.205], [0.142, SEAT - 0.02, -0.165], [0.148, 0.62, -0.19], [0.158, 0.78, -0.232], [0.122, 0.885, -0.254], [0.045, 0.922, -0.262]];
    gs.push(tube(back.concat(back.slice().reverse().map(function (q) { return [-q[0], q[1], q[2]]; })), 0.0142, 10, 90, { capA: 0.01, capB: 0.01, rect: cells[4] }));
    var inner = [[0.094, SEAT - 0.012, -0.188], [0.1, 0.6, -0.212], [0.078, 0.72, -0.232], [0.0, 0.752, -0.238]];
    gs.push(tube(inner.concat(inner.slice(0, 3).reverse().map(function (q) { return [-q[0], q[1], q[2]]; })), 0.0108, 10, 60, { rect: cells[5] }));
    var lr = []; for (k = 0; k <= 32; k++) { var b = TAU * k / 32; lr.push([0.238 * sin(b), 0.2, -0.016 + 0.238 * cos(b)]); }
    gs.push(tube(lr, 0.0092, 10, 64, { rect: cells[6] }));
    return gs;
  }

  // ------------------------------------------------------------------ painting recipes
  function rampCol(stops, acc, bias, spread) {
    return function (P, N, L, r) {
      var a = r();
      for (var i = 0; i < acc.length; i++) { if (a < acc[i][0]) return acc[i][1]; a -= acc[i][0]; }
      return ramp(stops, L * 1.15 + (bias || 0), r, spread);
    };
  }
  function flow3(g, D3) {
    return function (u, v, P, N) {
      var e = 0.6 / g.nu, f = 0.6 / g.nv, uu = sat(u), vv = sat(v);
      var tu = vnorm(vsub(gsamp(g, g.P, mn(1, uu + e), vv), gsamp(g, g.P, mx(0, uu - e), vv))), tv = vnorm(vsub(gsamp(g, g.P, uu, mn(1, vv + f)), gsamp(g, g.P, uu, mx(0, vv - f))));
      var D = D3(P, N, u, v); return [vdot(D, tu), vdot(D, tv)];
    };
  }
  function along(tw) { return function (u, v) { return [(tw || 0) * sin(u * 9 + v * 4), 1]; }; }
  function around() { return function (u, v) { return [1, 0.15 * sin(u * 11 + v * 7)]; }; }
  var PAL = {
    // flesh in the 1887 manner: orange-ochre lights over umber, with green-grey in the turning planes
    skin: ['#4c3224', '#5f3e2b', '#744c33', '#88593c', '#996646', '#a77250', '#b27d59', '#bb8862'],
    // hands: deliberately deeper and rosier than they should look on screen. The room's sun and tone
    // curve lift a mid tan to cream (the mask's own value), so living skin has to start this low.
    // No mask colour (chrome, vermilion, white) and no straw or cuff white anywhere on the hands.
    hand: ['#765044', '#7f584a', '#886051', '#906757', '#986e5d', '#a07563'],
    // copper-auburn, cut short; broken colour (a few olive and ochre strokes) as in the self-portraits
    hair: ['#0c1020', '#15182c', '#22243b', '#303451', '#464c67', '#595e7d'],
    beard: ['#0c1020', '#15182c', '#22243b', '#303451', '#464c67', '#595e7d'],
    must: ['#0c1020', '#15182c', '#22243b', '#303451', '#464c67', '#595e7d'],
    coat: [K.black, mixc(K.black, K.cobaltD, 0.5), mixc(K.black, K.cobaltD, 0.8), K.cobaltD, mixc(K.cobaltD, K.cobalt, 0.45), K.cobalt],
    shirt: ['#77879e', '#8b98a8', '#a3a9a8', '#b7b6a8', '#c4c0ae'],
    trou: [K.black, mixc(K.black, K.umber, 0.5), mixc(K.umber, K.cobaltD, 0.45), K.umber, mixc(K.umber, K.ochre, 0.35)],
    boot: [K.black, mixc(K.black, K.umber, 0.35), mixc(K.black, K.umber, 0.6), K.umber, mixc(K.umber, K.ochre, 0.3)],
    chair: [K.black, mixc(K.black, K.umber, 0.6), K.umber, mixc(K.umber, K.rust, 0.45), mixc(K.umber, K.ochre, 0.5)]
  };
  // Skin: value from the baked light and SDF occlusion; warm (vermilion-ochre) on cheeks, nose and
  // ears, cool green-grey in the temples and under the cheekbones, violet-grey in the orbits.
  function headColor(P, N, L, r) {
    var x = P[0], y = P[1], z = P[2], ax = abs(x), a = r();
    if (hairEdge(P) > 0.55) return a < 0.5 ? '#4f2412' : '#5e2d16';                                   // under the hair
    var be = beardEdge(P); if (mx(be.cov, be.must) > (y < -0.062 && ax < 0.03 ? 0.08 : 0.6)) return a < 0.6 ? '#242638' : '#19192b';          // under the beard: beard-coloured, so gaps never read as holes
    var ao = sdfAO(headSDF, P, N, 0.002);
    var warm = exp(-pow((ax - 0.045) / 0.017, 2) - pow((y + 0.014) / 0.016, 2)) + 1.2 * exp(-(x * x) / 0.00018 - pow((y + 0.024) / 0.011, 2)) * (z > 0.1 ? 1 : 0)
      + 0.5 * exp(-pow((y - 0.02) / 0.01, 2) - x * x / 0.0004) * (z > 0.085 ? 1 : 0);
    var cool = exp(-pow((ax - 0.066) / 0.012, 2) - pow((y - 0.032) / 0.025, 2)) + 0.8 * exp(-pow((ax - 0.052) / 0.014, 2) - pow((y + 0.045) / 0.014, 2));
    var orb = exp(-pow((ax - EYE[0]) / 0.016, 2) - pow((y - EYE[1]) / 0.013, 2)) * (z > 0.06 ? 1 : 0);
    var lift = exp(-x * x / 0.0016 - pow((y - 0.05) / 0.02, 2)) * (z > 0.07 ? 1 : 0) + 0.8 * exp(-x * x / 0.00002 - pow((y + 0.004) / 0.016, 2)) * (z > 0.1 ? 1 : 0);
    // a narrower value range and lighter occlusion: form reads from planes, not from dark creases
    var Lv = L * 0.52 + 0.14 - 0.95 * (1 - ao) - 0.2 * orb - 0.2 * (y < -0.115 ? 1 : 0);
    // lower lip: a muted rose-umber graded by light, painted with the skin strokes (no flat band)
    if (ax < 0.022 && y < -0.0612 && y > -0.0742 && z > 0.079) return ramp(['#5c2c24', '#6a342a', '#763c30', '#824537', '#8c4e3f'], Lv + 0.1, r, 0.06);
    // directional broken colour: vermilion-ochre on cheek, nose and ear; green-grey where the planes turn
    // away (temples, under the cheekbones, jaw); violet-grey in the orbits; chrome-ochre on the lit ridges
    if (a < 0.11 * warm) return Lv > 0 ? '#b5694a' : '#94523a';
    a -= 0.11 * warm;
    if (a < 0.09 * cool) return Lv > 0.1 ? '#8a8a62' : '#6c6f50';
    a -= 0.09 * cool;
    if (a < 0.03 * (1 - sat(Lv + 0.6)) && y < 0.04) return '#6f7452';
    a -= 0.03 * (1 - sat(Lv + 0.6));
    if (a < 0.07 * orb) return Lv > -0.2 ? '#80676a' : '#634f57';
    a -= 0.07 * orb;
    if (a < 0.12 * lift && Lv > -0.1) return mixc('#c99a62', '#d3a96b', r());
    return ramp(PAL.skin, Lv, r, 0.05);
  }
  // thinning band at the hairline: long, fine, combed-back strokes whose density follows the hair
  // coverage, so the mass fades into scalp instead of ending at an edge
  function thinColor(P, N, L, r) {
    var c = hairEdge(P); if (c < 0.3 || c > 0.9 || r() > 0.55 * c) return null;
    return ramp(PAL.hair.slice(1, 5), L * 0.6 - 0.1, r, 0.08);
  }
  var beardRamp = rampCol(PAL.beard, [[0.03, '#6d6a2b'], [0.035, '#c27d36']], -0.08, 0.1), mustRamp = rampCol(PAL.must, [[0.03, '#c98a3e']], 0.05, 0.1);
  function beardColor(P, N, L, r) { return beardEdge(P).must > 0.45 ? mustRamp(P, N, L, r) : beardRamp(P, N, L, r); }
  function headFlow(P, N) {
    var x = P[0], y = P[1], z = P[2], ax = abs(x), s = x < 0 ? -1 : 1;
    var hor = vnorm(vcross([0, 1, 0], N)), dwn = vnorm(vperp([0, -1, 0], N));
    var e = [s * EYE[0], EYE[1], EYE[2]], de = vsub(P, e), re = vlen(de), swirl = vnorm(vcross(N, de));
    var diag = vnorm(vperp([-s * 0.55, -1, 0.3], N));
    var wE = 1 - sstep(0.017, 0.028, re), wF = sstep(0.034, 0.055, y), wN = z > 0.085 && ax < 0.017 && y < 0.024 && y > -0.04 ? 1 : 0;
    var wC = (1 - wF) * (1 - wE) * (1 - wN) * (y < 0.025 ? 1 : 0);
    var D = vscl(hor, wF + 0.15);
    D = vadd(D, vscl(swirl, wE * 1.6)); D = vadd(D, vscl(dwn, wN * 1.6 + (y < -0.1 ? 1.2 : 0.1))); D = vadd(D, vscl(diag, wC));
    return vnorm(D);
  }
  function hairFlow(P, N) { return vnorm(vperp([P[0] * 0.8, sstep(0.02, 0.06, P[2]) * 0.9 - 0.2 - 1.5 * sstep(0.04, -0.02, P[1]), -1], N)); }
  function beardFlow(P, N) {
    if (P[2] > 0.086 && P[1] > -0.059 && P[1] < -0.034) return vnorm(vperp([P[0] * 45, -1, 0], N));   // moustache: parted, out and down
    return vnorm(vperp([P[0] * 2.5 * sstep(-0.05, -0.065, P[1]), -1, -0.2], N));
  }

  // ------------------------------------------------------------------ build: geometry → paint → displace → nodes
  function build(A) {
    var t0 = (root.performance || Date).now(), stats = { tris: 0, tex: 0, parts: 0 };
    var stool = A.anchor && A.anchor('stool'), sp = stool ? stool.pos : [-0.9, 0, 3.45];
    // He sits a little left of the old stool, so the cradle mask lies just right of his centre line:
    // the natural place for right-handed brush work, and it opens his face to the aisle side (s02).
    var ROOT = T([sp[0] - 0.47, 0, sp[2] - 0.15], qeul([0, 183, 0]));
    if (A.get && A.get('stool')) A.hide('stool');                    // he brings his own chair
    var J = {
      // 1984 rather than 2048: with the engine's 16 px atlas gutters a 2048 tile needs a page row to
      // itself, while 1984 tiles pack beside other tiles (no extra 4096² atlas layers)
      skin: new Job(1984, 11), hand: new Job(1984, 13), eye: new Job(512, 17), hair: new Job(1024, 19), coat: new Job(1024, 23),
      sleeve: new Job(1024, 29), shirt: new Job(512, 31), trou: new Job(1024, 37), chair: new Job(512, 41), brush: new Job(256, 43)
    };
    var G = {};
    // ---- head, ears, eyes, hair, beard
    G.head = radial({ c: [0, 0, 0], sdf: headSDF, lam: HW_L, bet: HW_B, nu: 176, nv: 150, rMax: HRMAX, wrap: true, rect: [0, 0.125, 1, 1] });
    G.ear = slab(18, 24, earFront, earBack, [0, 0, 0.25, 0.125]);
    G.eye = eyeGrid([0, 0, 1, 1]); G.lid = lidGrid([0.26, 0.005, 0.5, 0.12]);
    G.hair = shellGrid(hairT, warpF(-PI, PI, 0.9), warpF(-1.05, PI / 2, 0.85), 112, 64, [0, 0.5, 1, 1]);
    G.beard = shellGrid(beardT, warpF(-2.1, 2.1, 0.8), warpF(-1.4, 0.32, 0.85), 104, 68, [0, 0, 1, 0.5]);
    // ---- hands
    G.hR = buildHand(HANDS.grip, [0, 0, 0.5, 1]); G.hL = buildHand(HANDS.hold, [0.5, 0, 1, 1]);
    // ---- body
    G.torso = torsoGrid([0, 0.35, 1, 1]); G.skirt = skirtGrid([0, 0.04, 0.74, 0.35]); G.btn = grid(12, 5, function (u, v) { var a = TAU * u, r = 0.0092 * (v < 0.6 ? 1 : sqrt(mx(0, 1 - pow((v - 0.6) / 0.4, 2)))); return [r * cos(a), r * sin(a), 0.0034 * sat(v / 0.6) + 0.001 * (1 - r / 0.0092)]; }, { wrap: true, rect: [0.76, 0.04, 1, 0.35], ref: [0, 0, -0.01] });
    G.knot = radial({ c: [0, 0, 0], sdf: function (x, y, z) { return smin(ell(x, y, z, 0, 0, 0, 0.0135, 0.011, 0.008), cap(x, y, z, [0, -0.004, 0.001], [0.004, -0.05, -0.006], 0.008, 0.011), 0.004); }, lam: warpF(-PI, PI, 1), bet: warpF(-PI / 2, PI / 2, 1), nu: 20, nv: 14, rMax: 0.08, wrap: true, rect: [0.76, 0.04, 1, 0.35] });
    G.upS = upperSleeve([0, 0.5, 1, 1]); G.foS = foreSleeve([0, 0, 1, 0.5]);
    G.collar = collarGrid([0, 0.5, 1, 1]); G.cuff = shirtCuff([0, 0, 1, 0.5]);
    G.pelvis = pelvisGrid([0, 0, 0.5, 0.25]); G.thigh = thighGrid([0, 0.5, 1, 1]); G.shin = shinGrid([0, 0.25, 0.5, 0.5]); G.boot = bootGrid([0.5, 0, 1, 0.25]);
    G.chair = chairGrids([0, 0, 1, 1]); G.brush = brushGrids([0, 0, 1, 1]);

    var clk = function () { return (root.performance || Date).now(); }, ph = {}, tq = clk(); ph.geometry = Math.round(tq - t0);
    // ---- paint
    var skin = J.skin.part(G.head, { base: '#a47d61', light: [-0.55, 0.62, 0.6] });
    // skin: fewer, broader, lower-contrast strokes that still follow the planes and keep their relief
    J.skin.pass(skin, { dens: 15000, len: [0.013, 0.022], wid: [0.0045, 0.0066], steps: 4, h: 0.75, soft: true, flow: flow3(G.head, headFlow), color: headColor });
    J.skin.pass(skin, { dens: 14000, len: [0.008, 0.014], wid: [0.003, 0.0044], steps: 3, h: 0.6, soft: true, flow: flow3(G.head, headFlow), color: headColor, region: function (u, v, P) { return P[2] > 0.03 && P[1] > -0.12 && P[1] < 0.09; } });
    J.skin.pass(skin, { dens: 30000, len: [0.008, 0.014], wid: [0.0007, 0.001], steps: 4, h: 0.35, flow: flow3(G.head, hairFlow), color: thinColor,
      clip: function (u, v, P) { return hairEdge(P) > 0.03; }, region: function (u, v, P) { return P[1] > 0.0 && P[2] > -0.02; } });
    skin.pre = function (job) { headFeatures(job, skin); };
    var ear = J.skin.part(G.ear.front, { base: '#a3765a', light: [0.2, 0.7, 0.7] });
    J.skin.pass(ear, { dens: 42000, len: [0.003, 0.006], wid: [0.0014, 0.002], h: 0.3, soft: true, flow: around(), color: rampCol(PAL.skin.slice(2, 6), [[0.08, '#a56a55']], -0.1, 0.05) });
    var lidP = J.skin.part(G.lid, { base: '#98725a', light: [0, 0.8, 0.6] });
    J.skin.pass(lidP, { dens: 50000, len: [0.003, 0.006], wid: [0.0013, 0.0019], steps: 2, soft: true, flow: around(), color: rampCol(PAL.skin.slice(2, 5), [], -0.05, 0.04) });
    lidP.pre = function (job) {
            job.mark(lidP, [[0.0, 0.8], [0.25, 0.81], [0.5, 0.815], [0.75, 0.81], [1.0, 0.8]], 0.0011, mixc(K.black, K.umber, 0.45), { h: 0, flat: true }); // lash line
    };
    var eye = J.eye.part(G.eye, { base: '#c9bfae' });
    eye.extra = function (ctx, S) { paintEye(ctx, S); };
    var hair = J.hair.part(G.hair, { base: K.rust, light: [-0.5, 0.8, 0.4] }), beard = J.hair.part(G.beard, { base: K.rust, light: [-0.5, 0.6, 0.6] });
    [[0.024, 0.046, 0.0055, 0.0085, 2600, 7], [0.014, 0.03, 0.0036, 0.0055, 4200, 6]].forEach(function (q) {
      J.hair.pass(hair, { dens: q[4] * 1.7, len: [q[0], q[1]], wid: [q[2] * 0.5, q[3] * 0.5], steps: q[5], flow: flow3(G.hair, hairFlow), color: rampCol(PAL.hair, [[0.035, '#6a6526'], [0.03, '#c4823a']], -0.12, 0.09), region: function (u, v, P, N) { return hairT(vsub(P, vscl(N, 0.004))) > -0.001; } });
      J.hair.pass(beard, { dens: q[4] * 3.4, len: [q[0] * 0.5, q[1] * 0.5], wid: [q[2] * 0.38, q[3] * 0.38], steps: q[5] - 1, flow: flow3(G.beard, beardFlow), color: beardColor, region: function (u, v, P, N) { return beardT(vsub(P, vscl(N, 0.004))) > -0.001; } });
    });
    // hands: strokes run along the fingers and across the back of the hand
    [G.hR, G.hL].forEach(function (H) {
      H.grids.forEach(function (g, gi) {
        var p = J.hand.part(g, { base: PAL.hand[2], light: [0.3, 0.85, 0.4] });
        var col = rampCol(PAL.hand, [[0.05, '#8c4e45']], 0.0, 0.08);   // a few ruddy flecks: blood under the skin
        // soft strokes: directional relief without the white-lit, black-shadowed edges that read as grain
        if (gi === 0) J.hand.pass(p, { dens: 30000, len: [0.008, 0.016], wid: [0.0028, 0.0044], steps: 3, h: 0.28, soft: true, flow: flow3(g, function (P, N) { return vnorm(vperp(P[1] > 0 ? [0.2, 0, 1] : [1, 0, 0.3], N)); }), color: col });
        else J.hand.pass(p, { dens: 52000, len: [0.006, 0.012], wid: [0.0024, 0.0036], steps: 3, h: 0.28, soft: true, flow: along(0.15), color: col });
        p.pre = function (job) { handDetails(job, p, gi); };
      });
    });
    function cloth(job, g, pal, o) {
      var p = job.part(g, { base: o.base || pal[2], light: o.light || [-0.4, 0.75, 0.55] });
      job.pass(p, { dens: o.dens || 2400, len: o.len || [0.035, 0.065], wid: o.wid || [0.011, 0.017], steps: 4, flow: o.flow || along(0.2), clip: o.clip, color: o.color || rampCol(pal, o.acc || [], o.bias || 0.1, 0.3) });
      job.pass(p, { dens: (o.dens || 2400) * 1.6, len: [(o.len || [0.035])[0] * 0.6, (o.len || [0, 0.065])[1] * 0.6], wid: [(o.wid || [0.011])[0] * 0.65, (o.wid || [0, 0.017])[1] * 0.65], steps: 3, flow: o.flow || along(0.2), clip: o.clip, color: o.color || rampCol(pal, o.acc || [], o.bias || 0.1, 0.35) });
      if (o.extra) p.extra = o.extra;
      return p;
    }
    var coatAcc = [[0.015, mixc(K.cobaltL, K.cobaltD, 0.4)], [0.012, mixc(K.viridian, K.cobaltD, 0.55)], [0.003, mixc(K.orange, K.ochre, 0.4)], [0.001, K.chrome]];
    var torsoP = cloth(J.coat, G.torso, PAL.coat, { acc: coatAcc, light: [-0.45, 0.7, 0.55], flow: flow3(G.torso, function (P, N) {
      var th = atan2(P[0], P[2] - 0.008), e = vEdge(P[1]);
      if (P[1] > 0.19 && abs(th) < e + 0.3) return vnorm(vperp([Math.sign(th) * 0.45, 1, 0], N));  // along the lapel roll
      return vnorm(vperp([0.25 * sin(th * 3), 1, 0], N));
    }), color: function (P, N, L, r) {
      var th = atan2(P[0], P[2] - 0.008);
      if (P[1] > 0.19 && abs(th) < vEdge(P[1]) + 0.05) return null;          // the shirt V is painted on its own below
      var a = r(); if (a < 0.015) return mixc(K.cobaltL, K.cobaltD, 0.4); if (a < 0.027) return mixc(K.viridian, K.cobaltD, 0.55); if (a < 0.03) return mixc(K.orange, K.ochre, 0.4); if (a < 0.031) return K.chrome;
      return ramp(PAL.coat, L * 1.1 - 0.05, r, 0.3);
    }, clip: function (u, v, P) { return !(P[1] > 0.19 && abs(atan2(P[0], P[2] - 0.008)) < vEdge(P[1]) + 0.004); } });
    // coat cloth right up to the lapel edge (short strokes), then the shirt front inside the V
    function inV(P, m) { return P[1] > 0.185 && abs(atan2(P[0], P[2] - 0.008)) < vEdge(P[1]) + m; }
    J.coat.pass(torsoP, { dens: 9000, len: [0.012, 0.022], wid: [0.005, 0.008], steps: 3, flow: flow3(G.torso, function (P, N) { var th = atan2(P[0], P[2] - 0.008); return vnorm(vperp([Math.sign(th) * 0.45, 1, 0], N)); }),
      region: function (u, v, P) { return !inV(P, 0.008) && inV(P, 0.07); }, clip: function (u, v, P) { return !inV(P, 0.004); },
      color: function (P, N, L, r) { return ramp(PAL.coat, L * 1.1 - 0.05, r, 0.3); } });
    J.coat.pass(torsoP, { dens: 16000, len: [0.012, 0.024], wid: [0.0045, 0.007], steps: 3, flow: flow3(G.torso, function (P, N) { return vnorm(vperp([0, 1, 0], N)); }),
      region: function (u, v, P) { return inV(P, -0.006); }, clip: function (u, v, P) { return inV(P, -0.003); }, late: true,
      color: function (P, N, L, r) { return ramp(PAL.shirt, L + 0.2, r, 0.3); } });
    torsoP.base = K.cobaltD;
    torsoP.pre = function (job) { coatSeams(job, torsoP); };
    // the shirt front: a clean V cut into the coat paint, then its own short vertical strokes
    torsoP.extra = function (ctx, S, job) {
      var r = G.torso.rect, L = [], R = [], y;
      function px(q) { return [(r[0] + (r[2] - r[0]) * q.u) * S, (1 - (r[1] + (r[3] - r[1]) * q.v)) * S]; }
      for (y = 0.186; y <= 0.4125; y += 0.0075) { L.push(px(torsoPt(-vEdge(y), y))); R.push(px(torsoPt(vEdge(y), y))); }
      var poly = L.concat(R.reverse());
      ctx.fillStyle = mixc(K.white, K.cobaltL, 0.18); ctx.beginPath();
      poly.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.clip();                    // shirt strokes stay inside the V
      job.marks.forEach(function (mk) { if (mk.p === torsoP && mk.late) job.drawMark(ctx, mk, S, 0, false); });
      ctx.restore();
      // lapel edges: a dark turn line just outside the V and a lit roll on top of it
      [L, R].forEach(function (side) {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = mixc(K.cobaltD, K.black, 0.35); ctx.lineWidth = S * 0.004; ctx.beginPath(); side.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke();
      });
    };
    cloth(J.coat, G.skirt, PAL.coat, { acc: coatAcc, flow: along(0.3), bias: -0.05 });
    var btnP = J.coat.part(G.btn, { base: K.black });
    btnP.pre = function (job) { for (var i = 0; i < 14; i++) job.mark(btnP, [[0, 0.1 + i * 0.065], [1, 0.12 + i * 0.065]], 0.002, i % 3 ? mixc(K.black, K.cobaltD, 0.5) : K.cobaltL, { h: 0 }); };
    J.coat.part(G.knot, { base: K.black });
    cloth(J.sleeve, G.upS, PAL.coat, { acc: coatAcc, flow: along(0.35), bias: -0.05 });
    cloth(J.sleeve, G.foS, PAL.coat, { acc: coatAcc, flow: along(0.35), bias: -0.05 });
    J.sleeve.parts[1].pre = function (job) { cuffWear(job, J.sleeve.parts[1]); };
    cloth(J.shirt, G.collar, PAL.shirt, { base: K.white, len: [0.02, 0.035], wid: [0.007, 0.011], dens: 9000, flow: around(), bias: 0.3 });
    cloth(J.shirt, G.cuff, PAL.shirt, { base: K.white, len: [0.015, 0.03], wid: [0.006, 0.009], dens: 12000, flow: around(), bias: 0.3 });
    cloth(J.trou, G.pelvis, PAL.trou, { acc: [[0.03, K.cobaltD], [0.02, K.viridian]] });
    cloth(J.trou, G.thigh, PAL.trou, { acc: [[0.03, K.cobaltD], [0.02, K.viridian], [0.01, K.chrome]], flow: along(0.25) });
    cloth(J.trou, G.shin, PAL.trou, { acc: [[0.03, K.cobaltD], [0.02, K.viridian]], flow: along(0.25) });
    cloth(J.trou, G.boot, PAL.boot, { dens: 9000, len: [0.015, 0.03], wid: [0.005, 0.008], color: function (P, N, L, r) { return P[1] < 0.026 ? (r() < 0.5 ? '#14100e' : '#211813') : ramp(PAL.boot, L * 0.9 + 0.1, r, 0.16); }, flow: flow3(G.boot, function (P, N) { return vnorm(vperp([0, 0.1, 1], N)); }) });
    G.chair.forEach(function (g, i) { cloth(J.chair, g, PAL.chair, { dens: i === 0 ? 9000 : 16000, len: [0.03, 0.06], wid: [0.006, 0.01], flow: i === 0 ? around() : along(0.1), bias: 0.15 }); });
    var bp = G.brush;
    J.brush.part(bp[0], { base: K.rust, pre: function (job) { var p = J.brush.parts[0]; for (var i = 0; i < 40; i++) job.mark(p, [[i / 40, 0], [i / 40 + 0.02, 1]], 0.002, i % 7 === 0 ? K.chrome : i % 5 === 0 ? K.cobalt : i % 2 ? mixc(K.rust, K.umber, 0.4) : mixc(K.rust, K.orange, 0.3), { h: 0 }); } });
    J.brush.part(bp[1], { base: mixc(K.cobaltL, K.white, 0.4) });
    J.brush.part(bp[2], { base: K.chrome, pre: function (job) { var p = J.brush.parts[2]; for (var i = 0; i < 24; i++) job.mark(p, [[i / 24, 0], [i / 24, 1]], 0.0012, i % 3 ? K.chrome : mixc(K.chrome, K.white, 0.5), { h: 0 }); } });

    // ---- heights, displacement, meshes
    ph.strokes = Math.round(clk() - tq); tq = clk();
    var HS = {}; Object.keys(J).forEach(function (k) { J[k].prep(); HS[k] = J[k].heights(); });
    ph.heights = Math.round(clk() - tq); tq = clk();
    function fin(job, g, amp, out, mask) { return finish(g, amp ? dispOf(J[job], HS[job], g.part, amp, mask) : null, out); }
    function mk() { return { positions: [], normals: [], uvs: [], indices: [] }; }
    var M = {};
    // head node: skin (head + both ears) and hair (scalp + beard + moustache); baked with HOFF
    M.skin = fin('skin', G.head, 0.00024, mk());
    // ears: top level with the brow, lobe level with the nose base, set behind the jaw and tilted back
    var earT = T([-0.0685, -0.0055, -0.012], qmul(qmul(qaxis([0, 1, 0], 14), qaxis([1, 0, 0], -14)), qbasis([0, 0, 1], [0, 1, 0], [-1, 0, 0])));
    [-1, 1].forEach(function (s) {
      var e = mk(); fin('skin', G.ear.front, 0.0002, e); finish(G.ear.back, null, e); finish(G.ear.rim, null, e); xformMesh(e, earT);
      if (s > 0) mirrorMesh(e); appendMesh(M.skin, e);
    });
    // the head is sculpted at true scale: no post-scale, so the planes keep their real proportions
    xformMesh(M.skin, T(HOFF));
    M.hair = fin('hair', G.hair, 0.0011, mk()); fin('hair', G.beard, 0.0008, M.hair); xformMesh(M.hair, T(HOFF));
    M.eye = finish(G.eye, null, mk());
    M.lid = finish(G.lid, null, mk());
    // hands: the hero hand is baked into the right forearm piece (one rigid piece with sleeve and cuff)
    M.handR = mk(); G.hR.grids.forEach(function (g) { fin('hand', g, 0.00028, M.handR); });
    M.handL = mk(); G.hL.grids.forEach(function (g) { fin('hand', g, 0.00028, M.handL); }); mirrorMesh(M.handL);
    // The geometry, grip, brush and IK landmarks share the same hand scale.
    [M.handR, M.handL].forEach(function (m) {
      for (var k = 0; k < m.positions.length; k++) m.positions[k] *= HAND_SCALE;
    });
    [G.hR, G.hL].forEach(function (h) {
      h.tip = vscl(h.tip, HAND_SCALE); h.thumbTip = vscl(h.thumbTip, HAND_SCALE);
      h.F.forEach(function (f) {
        f.J = f.J.map(function (p) { return vscl(p, HAND_SCALE); });
        f.tip = vscl(f.tip, HAND_SCALE); f.r *= HAND_SCALE;
      });
    });
    var WR = T([0, 0, FA], qaxis([1, 0, 0], -4));                     // hero wrist: near neutral, fixed
    xformMesh(M.handR, WR);
    M.upS = fin('sleeve', G.upS, 0.0014, mk()); M.foS = fin('sleeve', G.foS, 0.0013, mk());
    M.cuff = fin('shirt', G.cuff, 0.0006, mk());
    M.coat = fin('coat', G.torso, 0.0016, mk());
    [0.165, 0.09, 0.015].forEach(function (y) {
      var tp = torsoPt(0.06, y), n = vnorm(gsamp(G.torso, G.torso.N, tp.u, tp.v)), b = finish(G.btn, null, mk());
      xformMesh(b, T(vmad(tp.p, n, 0.0012), qaim([0, 0, 1], n, [0, 1, 0], [0, 1, 0]))); appendMesh(M.coat, b);
    });
    var kn = finish(G.knot, null, mk()); xformMesh(kn, T([0, 0.452, 0.096], qaxis([1, 0, 0], -12))); appendMesh(M.coat, kn);
    M.collar = fin('shirt', G.collar, 0.0006, mk());
    // articulated lower body: pelvis piece (trouser seat + coat hem), thighs, shins, boots (boot origin = ankle joint)
    M.pelvis = fin('trou', G.pelvis, 0.001, mk());
    M.thigh = fin('trou', G.thigh, 0.0012, mk()); M.shin = fin('trou', G.shin, 0.0011, mk());
    M.boot = xformMesh(fin('trou', G.boot, 0.0005, mk()), T([0, -ANKH, 0]));
    M.skirt = fin('coat', G.skirt, 0.0014, mk());
    M.chair = mk(); G.chair.forEach(function (g) { fin('chair', g, 0.0006, M.chair); });
    M.brush = mk(); bp.forEach(function (g) { finish(g, null, M.brush); });

    ph.meshes = Math.round(clk() - tq); tq = clk();
    // ---- materials (no ink outline; a faint cool emissive keeps him in his own, cooler light)
    var cool = '#1d3348';
    function mat(job, rough, o) {
      o = o || {}; stats.tex += job.size * job.size * 4 * 4 / 3;
      return A.mat({ color: o.color || '#ffffff', rough: rough, metal: 0, outline: 0, texSize: job.size, side: o.side || 'front', emissive: o.em || cool, emissiveStrength: o.es == null ? 0.4 : o.es,
        paint: function (ctx, w) { job.render(ctx, w); } });
    }
    var MAT = {
      // hands: matte, with a warm (not the body's cool) lift so their shadows stay blood-warm
      skin: mat(J.skin, 0.58, { es: 0.12 }), hand: mat(J.hand, 0.74, { em: '#4a241e', es: 0.46 }), eye: mat(J.eye, 0.16, { es: 0.3 }), hair: mat(J.hair, 0.55), coat: mat(J.coat, 0.55, { side: 'double' }),
      sleeve: mat(J.sleeve, 0.55), shirt: mat(J.shirt, 0.65, { side: 'double' }), trou: mat(J.trou, 0.62), chair: mat(J.chair, 0.38, { es: 0.4 }), brush: mat(J.brush, 0.35)
    };
    ph.paint = Math.round(clk() - tq); stats.phase = ph;
    function geo(m) { stats.tris += tris(m); return A.mesh(m); }
    var world = function (m) { return xformMesh(m, ROOT); };
    // the chair stays at the bench: a static world piece (he gets up from it, it does not travel with him)
    A.add(geo(world(M.chair)), MAT.chair, { static: true, shadow: true, name: 'vg-chair' });
    // live pieces: world transforms are written every frame by the rig
    // children are static under a moving root: the engine merges each piece into one rigid draw per material side.
    // `focus`: the engine gives these their own tight shadow maps (fine contact shadows that follow him).
    function live(name, list) { var g = A.group({ name: name, static: false, focus: true }); list.forEach(function (q) { A.add(geo(q[0]), q[1], { parent: g, static: true, shadow: true, name: name + '-' + q[2] }); }); return g; }
    if (A.keepOut) { var c0 = tapp(ROOT, [0, 0, 0.05]); A.keepOut('painter', [c0[0] - 0.36, 0, c0[2] - 0.36], [c0[0] + 0.36, 1.45, c0[2] + 0.4]); }
    var N = {
      chest: live('vg-chest', [[M.coat, MAT.coat, 'coat'], [M.collar, MAT.shirt, 'collar']]),
      head: live('vg-head', [[M.skin, MAT.skin, 'skin'], [M.hair, MAT.hair, 'hair']]),
      eyeL: live('vg-eye-l', [[M.eye, MAT.eye, 'ball']]), eyeR: live('vg-eye-r', [[cloneMesh(M.eye), MAT.eye, 'ball']]),
      lidL: live('vg-lid-l', [[M.lid, MAT.skin, 'lid']]), lidR: live('vg-lid-r', [[cloneMesh(M.lid), MAT.skin, 'lid']]),
      upR: live('vg-upper-r', [[M.upS, MAT.sleeve, 'sleeve']]), upL: live('vg-upper-l', [[mirrorMesh(cloneMesh(M.upS)), MAT.sleeve, 'sleeve']]),
      foR: live('vg-fore-r', [[M.foS, MAT.sleeve, 'sleeve'], [M.cuff, MAT.shirt, 'cuff'], [M.handR, MAT.hand, 'hand']]),
      foL: live('vg-fore-l', [[mirrorMesh(cloneMesh(M.foS)), MAT.sleeve, 'sleeve'], [mirrorMesh(cloneMesh(M.cuff)), MAT.shirt, 'cuff']]),
      handL: live('vg-hand-l', [[M.handL, MAT.hand, 'hand']]),
      brush: live('vg-brush', [[M.brush, MAT.brush, 'brush']]),
      pelvis: live('vg-pelvis', [[M.pelvis, MAT.trou, 'trou'], [M.skirt, MAT.coat, 'skirt']]),
      thighR: live('vg-thigh-r', [[M.thigh, MAT.trou, 'trou']]), thighL: live('vg-thigh-l', [[mirrorMesh(cloneMesh(M.thigh)), MAT.trou, 'trou']]),
      shinR: live('vg-shin-r', [[M.shin, MAT.trou, 'trou']]), shinL: live('vg-shin-l', [[mirrorMesh(cloneMesh(M.shin)), MAT.trou, 'trou']]),
      bootR: live('vg-boot-r', [[M.boot, MAT.trou, 'boot']]), bootL: live('vg-boot-l', [[mirrorMesh(cloneMesh(M.boot)), MAT.trou, 'boot']])
    };
    // talk layer: a dark mouth opening that rides under the moustache. Closed, it sits inside the head;
    // while he talks the rig pushes it out through the lips and drops it a few millimetres (see makeRig).
    N.jaw = A.group({ name: 'vg-jaw', static: false, focus: true });
    A.add(A.ellipsoid(0.0125, 0.0046, 0.012, 14), A.mat({ color: '#2a0c08', rough: 0.9, outline: 0 }), { parent: N.jaw, static: true, shadow: false, name: 'vg-jaw-mouth' });
    stats.ms = Math.round((root.performance || Date).now() - t0);
    stats.tex = Math.round(stats.tex / 1048576 * 10) / 10;
    return { ROOT: ROOT, N: N, G: G, stats: stats, WR: WR, hR: G.hR, hL: G.hL, brushT: brushInHand(G.hR),
      tipR: tapp(WR, G.hR.tip), tipH: G.hR.tip };
  }
  function appendMesh(a, b) { var o = a.positions.length / 3; Array.prototype.push.apply(a.positions, b.positions); Array.prototype.push.apply(a.normals, b.normals); Array.prototype.push.apply(a.uvs, b.uvs); for (var i = 0; i < b.indices.length; i++) a.indices.push(b.indices[i] + o); return a; }
  function cloneMesh(m) { return { positions: m.positions.slice(), normals: m.normals.slice(), uvs: m.uvs.slice(), indices: m.indices.slice() }; }

  // ------------------------------------------------------------------ painted details
  function headFeatures(job, p) {
    var R = rng(5);
    function at(x, y, z) { return headUV(skinAt([x, y, z])); }
    // `s` is his side (+1 his left). Marks are deliberately asymmetric: the face of a man of
    // thirty-odd who squints at work: a deeper fold and crow's feet on his right, a raised left brow.
    [-1, 1].forEach(function (s) {
      var i, ex = EYE[0], ey = EYE[1], k = s < 0 ? 1 : 0.7;
      // brows: short slanted rust and orange hairs along the ridge, lifting toward the outer end
      // brows: many fine hairs of muted rust and umber, jittered, lifting toward the outer end
      for (i = 0; i < 44; i++) {
        var f = i / 43, bx = s * (0.009 + 0.041 * f) + (R() - 0.5) * 0.0016, by = 0.0235 + (s > 0 ? 0.0012 : 0) + 0.0045 * sin(PI * mn(1, f * 1.15)) - 0.003 * f + (R() - 0.5) * 0.0018;
        var dy = 0.0042 * (0.7 + 0.5 * R()) * (1 - 0.5 * f);
        job.mark(p, [at(bx - s * 0.0016, by - dy * 0.45, 0.1), at(bx + s * 0.003, by + dy * 0.55, 0.1)], 0.0013 + 0.0006 * R(), ['#7a3a18', '#5c2a14', '#8c4520', '#6a3015'][i % 4], { h: 0.2, soft: true });
      }
      // lid crease, lid margin, lower lid line, a little shadow under the brow: all close in value to the skin
      var up = [], cr = [], lo = [], sh = [];
      for (i = 0; i <= 8; i++) {
        var c = -1 + 2 * i / 8, X = s * (ex + 0.0146 * c), dxo = (X - s * ex) * s, H = 0.0052 * pow(1 - c * c, 0.7);
        up.push(at(X, ey + H + 0.07 * dxo, 0.1)); cr.push(at(X * 1.02, ey + H + 0.0064 + 0.07 * dxo, 0.1));
        lo.push(at(X, ey - 0.0041 * pow(1 - c * c, 0.7) - 0.0011 + 0.07 * dxo, 0.1)); sh.push(at(X * 1.03, ey + 0.0124 + 0.0015 * (1 - c * c), 0.1));
      }
      job.mark(p, sh, 0.003, '#836552', { h: 0.1, soft: true });
      job.mark(p, cr, 0.001, '#7b5a47', { h: 0.08, flat: true });
      job.mark(p, up, 0.001, '#553c30', { h: 0.03, flat: true });
      job.mark(p, lo, 0.0008, '#8d6450', { h: 0.03, flat: true });
      // a faint under-eye line and fine crow's feet (his right squints a little more)
      job.mark(p, [at(s * (ex - 0.007), ey - 0.0098, 0.1), at(s * ex, ey - 0.011, 0.1), at(s * (ex + 0.01), ey - 0.0086, 0.1)], 0.0008 * k, '#8f6d58', { h: 0.05, flat: true });
      for (i = 0; i < (s < 0 ? 2 : 1); i++) job.mark(p, [at(s * (ex + 0.0168), ey + 0.002 - i * 0.0035, 0.09), at(s * (ex + 0.023), ey + 0.0035 - i * 0.005, 0.09)], 0.0006, '#8c6752', { h: 0.05, flat: true });
      // nostril, alar crease, nasolabial fold (a soft plane change, a touch stronger on his right), cheekbone light
      job.mark(p, [at(s * 0.0048, -0.0388, 0.12), at(s * 0.009, -0.0386, 0.12)], 0.0017, '#4a2f25', { h: 0, flat: true });
      job.mark(p, [at(s * 0.0185, -0.028, 0.11), at(s * 0.0203, -0.034, 0.11), at(s * 0.0165, -0.0398, 0.11)], 0.001, '#7c5846', { h: 0.08, flat: true });
      job.mark(p, [at(s * 0.021, -0.034, 0.12), at(s * 0.026, -0.046, 0.12), at(s * 0.029, -0.058, 0.12)], 0.0016 * k, '#83624e', { h: 0.1, soft: true });
      for (i = 0; i < 3; i++) job.mark(p, [at(s * (0.039 + 0.005 * i), -0.003 - 0.002 * i, 0.1), at(s * (0.051 + 0.005 * i), -0.011 - 0.002 * i, 0.1)], 0.0024, i % 2 ? '#bd8457' : '#b07a52', { h: 0.4, soft: true });
    });
    // one faint forehead line, nose ridge light, a warm tip, the mouth seam and a lit lower-lip edge
    job.mark(p, [at(-0.02, 0.0505, 0.1), at(-0.006, 0.0494, 0.1), at(0.01, 0.0502, 0.1), at(0.022, 0.0518, 0.1)], 0.0006, '#a07c66', { h: 0.04, flat: true });
    job.mark(p, [at(0, 0.006, 0.13), at(0, -0.008, 0.13), at(0.0008, -0.021, 0.13)], 0.0018, '#c08d60', { h: 0.35, soft: true });
    job.mark(p, [at(-0.003, -0.027, 0.14), at(0.004, -0.029, 0.14)], 0.003, '#aa7560', { h: 0.25, soft: true });
    job.mark(p, [at(-0.02, -0.0604, 0.11), at(0, -0.061, 0.11), at(0.02, -0.0604, 0.11)], 0.0009, '#57392f', { h: 0, flat: true });
    job.mark(p, [at(-0.006, -0.0668, 0.11), at(0.005, -0.067, 0.11)], 0.001, '#b48770', { h: 0.08, flat: true });
  }
  function paintEye(ctx, S) {
    function Y(v) { return (1 - v) * S; }
    // a warm, slightly yellowed white and a green-grey iris (no blue cast)
    ctx.fillStyle = '#b6aa95'; ctx.fillRect(0, 0, S, S);
    for (var i = 0; i < 18; i++) { ctx.fillStyle = rgba(i % 2 ? K.viridian : K.umber, 0.1); ctx.fillRect(0, Y(0.3 + i * 0.04), S, -S * 0.04); }
    ctx.fillStyle = '#4b5a45'; ctx.fillRect(0, Y(0.168), S, S * 0.168);
    ctx.lineCap = 'round';
    for (i = 0; i < 64; i++) {
      var u = (i + 0.5) / 64, c = ['#4f6149', '#5a6a4f', '#465545', '#637052', '#53604f'][i % 5];
      ctx.strokeStyle = c; ctx.lineWidth = S / 64 * 1.3; ctx.beginPath(); ctx.moveTo(u * S, Y(0.06)); ctx.lineTo((u + 0.004) * S, Y(0.16)); ctx.stroke();
    }
    ctx.fillStyle = '#8a7440'; ctx.fillRect(0, Y(0.075), S, S * 0.015);
    ctx.fillStyle = '#2c3329'; ctx.fillRect(0, Y(0.172), S, S * 0.014);
    ctx.fillStyle = mixc(K.black, K.cobaltD, 0.3); ctx.fillRect(0, 0, S, S * 0.0) ; ctx.fillRect(0, Y(0.062), S, S * 0.062);
  }
  function handDetails(job, p, gi) {
    if (gi === 0) { // palm lattice: faint tendon lights running to the knuckles
      for (var i = 0; i < 4; i++) job.mark(p, [[0.42 + i * 0.05, 0.62], [0.43 + i * 0.05, 0.72]], 0.0022, '#a87666', { h: 0.3, soft: true });
      return;
    }
    // fingers: flushed tip, knuckle creases, a rose nail with a dark cuticle (no paint stains: they
    // read as more mask)
    for (var j = 0; j < 4; j++) job.mark(p, [[0.1 + j * 0.25, 0.9], [0.14 + j * 0.25, 0.97]], 0.0045, '#94554c', { h: 0.1, soft: true });
    [0.33, 0.62].forEach(function (t) { for (var k = 0; k < 3; k++) job.mark(p, [[0.9 + k * 0.03, t * 0.88 + k * 0.006], [1.1 + k * 0.03, t * 0.88 + k * 0.006]], 0.0011, '#5a352c', { h: 0.1, flat: true }); });
    job.mark(p, [[0.9, 0.8], [0.97, 0.845], [1.03, 0.845], [1.1, 0.8]], 0.005, '#aa7a70', { h: 0.2, soft: true });
    job.mark(p, [[0.87, 0.785], [0.91, 0.865], [1.09, 0.865], [1.13, 0.785]], 0.0009, '#5f382f', { h: 0, flat: true });
  }
  function coatSeams(job, p) {
    function tv(th, y) { var q = torsoPt(th, y); return [q.u, q.v]; }
    var seam = mixc(K.black, K.cobaltD, 0.3), i;
    [PI / 2, -PI / 2, PI - 0.001].forEach(function (th) { var pts = []; for (i = 0; i <= 8; i++) pts.push(tv(th, -0.08 + i * 0.06)); job.mark(p, pts, 0.0035, seam, { h: 0, flat: true }); });
    [-1, 1].forEach(function (s) {
      var lp = [], ar = []; for (i = 0; i <= 10; i++) { var y = 0.2 + i * 0.022; lp.push(tv(s * (vEdge(y) + 0.004), y)); }
      job.mark(p, lp, 0.004, K.cobaltL, { h: 0.6 });
      for (i = 0; i <= 10; i++) { var a = -0.6 + 1.2 * i / 10; ar.push(tv(s * (PI / 2 + a * 0.6), 0.33 + 0.06 * cos(a * 2.2))); }
      job.mark(p, ar, 0.003, seam, { h: 0, flat: true });
      job.mark(p, [tv(s * 0.55, 0.3), tv(s * 0.95, 0.31)], 0.006, mixc(K.cobaltD, K.black, 0.4), { h: 0.8 });   // breast pocket welt
    });
    for (i = 0; i < 3; i++) job.mark(p, [tv(-0.12, 0.165 - i * 0.075), tv(-0.035, 0.165 - i * 0.075)], 0.0028, mixc(K.black, K.cobaltD, 0.4), { h: 0, flat: true }); // buttonholes
  }
  function cuffWear(job, p) { // worn, turned cuff edge: frayed light strokes round the end of the sleeve
    for (var i = 0; i < 26; i++) { var u = i / 26; job.mark(p, [[u, 0.9 + (i % 3) * 0.008], [u + 0.01, 0.95 + (i % 4) * 0.006]], 0.0026, i % 4 ? mixc(K.cobaltL, K.cobaltD, 0.3) : mixc(K.straw, K.cobaltL, 0.5), { h: 0.7 }); }
  }

  // ------------------------------------------------------------------ the hero mask (masks.js owns it; we only move its node)
  var MHW = 0.12, MHH = 0.15;
  function maskZ(x, y) {
    var I = root.ArtisanRoomObjects && root.ArtisanRoomObjects._internal, d = 0.055 * sqrt(mx(0.04, 1 - 0.9 * x * x - 0.55 * y * y));
    try { if (I && I.rel && I.CH && I.CH.hero) return d + I.rel(I.CH.hero, x, y); } catch (e) { }
    return d + 0.01;
  }
  function maskPt(x, y) { return [x * MHW * (1 + 0.06 * y) * (y < 0 ? 1 - 0.22 * y * y : 1), y * MHH, maskZ(x, y)]; }
  function maskN(x, y) { var e = 0.02, a = maskPt(x + e, y), b = maskPt(x - e, y), c = maskPt(x, y + e), d = maskPt(x, y - e); return vnorm(vcross(vsub(a, b), vsub(c, d))); }
  // Match masks.js's rounded-square boundary on the unobstructed lower rim.
  function lowerRim(a, scale) { return [scale * a * sqrt(0.58), -scale * sqrt(1 - 0.42 * a * a)]; }
  // features, mask-local (unscaled). 'left'/'right' are the mask's own sides (its left = viewer's right).
  var FEAT = {
    // `away` / `palm` roll the pointing hand about its index (`pole` swings the elbow) so the curled
    // fingers clear the mask and do not hide the index;
    // `touch` stands the fingertip off raised jewellery. None of them moves anchor().
    'eye.left': { f: [0.4, 0.17], turn: -8, away: 0.5 }, 'eye.right': { f: [-0.4, 0.17], turn: 8 }, brow: { f: [-0.44, 0.47], turn: 6 },
    nose: { f: [0, -0.22], turn: -14 }, mouth: { f: [0, -0.56], turn: 0 },
    ground: { f: lowerRim(-0.50, 0.944), turn: 6 },
    dots: { f: lowerRim(-0.30, 0.962), lift: 0.002, turn: 6 },
    // crown: the elbow goes out and up, so the forearm reaches across at crown height from his right
    // side and never crosses the painted face; palm down, index laid onto the crown's top
    crown: { p: [0, 0.168, 0.056], n: [0, 0.35, 1], turn: 8, palm: [0, -1, 0.35], pole: [-0.35, 0.7, -1], touch: 0.005 }
  };
  // The old ceremony names remain supported and now point to the intended details.
  FEAT.cheek = FEAT.ground; FEAT.ear = FEAT.dots;
  function featLocal(k) {
    var F = FEAT[k] || FEAT.nose;
    if (F.f) {
      var n = maskN(F.f[0], F.f[1]);
      return { p: vmad(maskPt(F.f[0], F.f[1]), n, F.lift || 0), n: n };
    }
    return { p: F.p, n: vnorm(F.n) };
  }
  // stroke paths on the primed (viewer-right) half, face coords
  var STROKES = [
    [[0.2, 0.5], [0.34, 0.54], [0.5, 0.555], [0.64, 0.53]],
    [[0.46, 0.1], [0.53, -0.02], [0.56, -0.16], [0.52, -0.3]],
    [[0.18, 0.09], [0.32, 0.075], [0.46, 0.085], [0.6, 0.12]]
  ];
  function pathAt(P, t) { var n = P.length - 1, x = sat(t) * n, i = mn(n - 1, flo(x)), f = x - i; return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)]; }

  // ------------------------------------------------------------------ locomotion
  // A root-driven walker. The root (x, z, heading) follows a path with limited speed, acceleration and
  // turn rate (it stops and turns on the spot for sharp corners). Feet are planted in the world: a foot
  // only moves during its own swing (one at a time, with a double-support pause), lands ahead of the hip
  // where the root will be, rolls heel→flat, and peels off toe-first when the leg would over-reach.
  // The pelvis height is the lower of the standing height and what the planted legs can reach, so the
  // body rises and falls over each stance. Getting up: swivel on the chair (seated steps) toward the
  // aisle, lean forward, rise over the feet. Sitting is the same in reverse. The chair never moves.
  var GAIT = { vmax: 1.15, acc: 1.1, dec: 0.85, wmax: 1.5, wacc: 5.5, look: 0.45, tds: 0.1, tsw0: 0.5, tsw1: 0.41, lift: 0.07, rise: 1.35 };
  var HEELZ = -0.055, BALLZ = 0.15;
  function wrapA(a) { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; }
  function fwdOf(y) { return [sin(y), 0, cos(y)]; }
  function sideOf(y) { return [cos(y), 0, -sin(y)]; }       // his left (+x local)
  function qyaw(y) { return qaxis([0, 1, 0], y / D2R); }
  function approach(v, t, d) { return v < t ? mn(t, v + d) : mx(t, v - d); }
  function makeBody(R0) {
    var f0 = qrot(R0.q, [0, 0, 1]), PSI0 = atan2(f0[0], f0[2]), C0 = [R0.p[0], 0, R0.p[2]];
    var OUT = wrapA(PSI0 - 113 * D2R);    // he swings his legs out to his right, toward the aisle and clear of the bench
    function seatFoot(s, sw) { var f = fwdOf(sw), l = sideOf(sw); return { p: [C0[0] + l[0] * s * SEATFOOT[0] + f[0] * SEATFOOT[1], C0[2] + l[2] * s * SEATFOOT[0] + f[2] * SEATFOOT[1]], yaw: sw + s * TOEOUT * D2R }; }
    var STAND = [C0[0] + fwdOf(OUT)[0] * SEATFOOT[1], C0[2] + fwdOf(OUT)[2] * SEATFOOT[1]], LEAVE = [STAND[0] + fwdOf(OUT)[0] * 0.5, STAND[1] + fwdOf(OUT)[2] * 0.5];
    function foot(s) { var q = seatFoot(s, PSI0); return { s: s, p: q.p, yaw: q.yaw, pitch: 0, nat: 0, h: 0, sw: null, ankle: null, q: null }; }
    var S = { mode: 'seated', x: STAND[0], z: STAND[1], yaw: OUT, v: 0, w: 0, sw: PSI0, swT: PSI0, swV: 0, u: 0, pelY: HIPC[1], sway: 0, rotP: 0,
      feet: [foot(1), foot(-1)], last: -1, lastLand: -9, path: null, seg: 0, face: null, arrived: true, want: 'stay', free: false, pending: null,
      t: 0, lean: 8, pitchP: 0, twist: 0, arm: 0, yawP: PSI0, pel: null, legs: null, trace: [], steps: [], reachMax: 0, reachLog: [], jumps: [], lastSet: '', riseFrom: STAND.slice(), still: true };
    function feetMid() { return [(S.feet[0].p[0] + S.feet[1].p[0]) / 2, (S.feet[0].p[1] + S.feet[1].p[1]) / 2]; }
    // ---- path following
    function segLen(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
    function setPath(P, face) {
      S.path = [[S.x, S.z]].concat(P.map(function (q) { return q.slice(); })); S.seg = 0; S.face = face; S.arrived = false;
      for (var i = S.path.length - 1; i > 0; i--) if (segLen(S.path[i], S.path[i - 1]) < 0.01) S.path.splice(i, 1);
      if (S.path.length < 2) S.arrived = true;
    }
    function turn(e, h, v) { var wm = lerp(GAIT.wmax, 1.0, sat(v / GAIT.vmax)), wt = cl(e * 3.2, -wm, wm); S.w = approach(S.w, wt, GAIT.wacc * h); if (abs(e) < 0.004 && abs(S.w) < 0.03) S.w = 0; S.yaw = wrapA(S.yaw + S.w * h); }
    function drive(h) {
      var P = S.path, vt = 0;
      if (P && !S.arrived) {
        var best = 1e9, bi = S.seg, bt = 0, i;
        for (i = S.seg; i < mn(P.length - 1, S.seg + 4); i++) {
          var a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9, t = sat(((S.x - a[0]) * dx + (S.z - a[1]) * dz) / L2);
          var d = Math.hypot(a[0] + dx * t - S.x, a[1] + dz * t - S.z);
          if (d < best - 1e-6) { best = d; bi = i; bt = t; }
        }
        S.seg = bi;
        var rem = segLen(P[bi], P[bi + 1]) * (1 - bt) + best, la = GAIT.look, k = bi, tt = bt, tx = P[P.length - 1][0], tz = P[P.length - 1][1];
        for (i = bi + 1; i < P.length - 1; i++) rem += segLen(P[i], P[i + 1]);
        // look-ahead point along the path
        while (k < P.length - 1) { var sl = segLen(P[k], P[k + 1]) * (1 - tt); if (sl >= la) { var f = 1 - (sl - la) / segLen(P[k], P[k + 1]); tx = lerp(P[k][0], P[k + 1][0], f); tz = lerp(P[k][1], P[k + 1][1], f); break; } la -= sl; k++; tt = 0; }
        S.rem = rem;
        if (rem < 0.08 && S.v < 0.08) S.arrived = true;
        else {
          var e = wrapA(atan2(tx - S.x, tz - S.z) - S.yaw);
          vt = GAIT.vmax * cl((0.95 - abs(e)) / 0.6, 0, 1) * (1 - 0.35 * mn(1, abs(S.w)));   // slow into a turn
          vt = mn(vt, sqrt(2 * GAIT.dec * mx(0, rem - 0.03)));
          turn(e, h, S.v);
        }
      }
      if (S.arrived || !P) {
        turn(S.face != null ? wrapA(S.face - S.yaw) : 0, h, 0);
        if (P) { var g = P[P.length - 1], rx = g[0] - S.x, rz = g[1] - S.z, rl = Math.hypot(rx, rz); if (rl > 1e-4) { var kk = mn(rl, 0.12 * h); S.x += rx / rl * kk; S.z += rz / rl * kk; } }
      }
      S.v = vt > S.v ? mn(vt, S.v + GAIT.acc * h) : mx(vt, S.v - GAIT.dec * 1.4 * h);
      S.x += S.v * sin(S.yaw) * h; S.z += S.v * cos(S.yaw) * h;
    }
    // ---- feet
    function swingT(mode) { return mode === 'seated' ? 0.36 : S.v < 0.1 ? 0.5 : lerp(GAIT.tsw0, GAIT.tsw1, sat(S.v / GAIT.vmax)); }
    function targetOf(f, mode, tRem) {
      if (mode === 'seated') return seatFoot(f.s, S.sw + S.swV * tRem * 0.5);
      var yP = S.yaw + S.w * tRem, ym = S.yaw + S.w * tRem / 2, x = S.x + S.v * sin(ym) * tRem, z = S.z + S.v * cos(ym) * tRem;
      var lead = mn(0.35, S.v * (swingT('walk') + 2 * GAIT.tds) / 2), fw = fwdOf(yP), sd = sideOf(yP);
      var p = [x + fw[0] * lead + sd[0] * f.s * FOOTW, z + fw[2] * lead + sd[2] * f.s * FOOTW];
      // never cross over, or reach past, the standing foot
      var o = S.feet[f.s > 0 ? 1 : 0], os = sideOf(o.yaw), of = fwdOf(o.yaw), rx = p[0] - o.p[0], rz = p[1] - o.p[1];
      var lat = (rx * os[0] + rz * os[2]) * f.s, lon = rx * of[0] + rz * of[2];
      if (lat < 0.13) { p[0] += os[0] * f.s * (0.13 - lat); p[1] += os[2] * f.s * (0.13 - lat); }
      if (lon > 0.62) { p[0] -= of[0] * (lon - 0.62); p[1] -= of[2] * (lon - 0.62); }
      return { p: p, yaw: yP + f.s * TOEOUT * D2R };
    }
    function errOf(f, q) { return Math.hypot(q.p[0] - f.p[0], q.p[1] - f.p[1]) + 0.12 * abs(wrapA(q.yaw - f.yaw)); }
    // the swing starts from the ankle exactly where toe-off left it and ends in the heel-strike pose
    function startSwing(f, t, mode) { var T0 = swingT(mode); f.sw = { from: f.p.slice(), fy: f.yaw, to: f.p.slice(), ty: f.yaw, t0: t, T: T0, p0: f.pitch, a0: (f.ankle || [f.p[0], ANKH, f.p[1]]).slice(), mode: mode, kv: sat(S.v / 0.5), u: 0 }; }
    function swingUpdate(f, t) {
      var s = f.sw, u = sat((t - s.t0) / s.T);
      if (u < 0.72) { var q = targetOf(f, s.mode, s.T * (1 - u)); s.to = q.p; s.ty = q.yaw; }
      var e = u * u * (3 - 2 * u); s.u = u; s.e = e;
      f.p = [lerp(s.from[0], s.to[0], e), lerp(s.from[1], s.to[1], e)]; f.yaw = s.fy + wrapA(s.ty - s.fy) * e;
      f.h = (s.mode === 'seated' ? 0.035 : GAIT.lift * (0.6 + 0.4 * s.kv)) * pow(sin(PI * u), 0.85);
      s.pl = -0.24 * s.kv;
      f.pitch = lerp(s.p0, s.pl, sstep(0.25, 1, u)) - 0.06 * bump(u, 0.55, 0.3);
      if (u >= 1) {
        f.p = s.to.slice(); f.yaw = s.ty; f.h = 0; f.pitch = s.pl; f.sw = null; f.nat = 0; S.last = f.s; S.lastLand = t;
        S.steps.push({ t: +t.toFixed(3), s: f.s, x: +f.p[0].toFixed(3), z: +f.p[1].toFixed(3), yaw: +(f.yaw / D2R).toFixed(1), len: +Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]).toFixed(3) });
        if (S.steps.length > 400) S.steps.shift();
      }
    }
    function stepFeet(h, t, mode) {
      var F = S.feet;
      for (var i = 0; i < 2; i++) { var f = F[i]; if (f.sw) swingUpdate(f, t); else if (f.pitch < 0) f.pitch = mn(0, f.pitch + h * 1.8); }
      if (F[0].sw || F[1].sw) return;
      // a foot that has fallen far behind the hip steps now (shorter double support), so the leg never runs out of reach
      var trail = -1;
      if (mode === 'walk') for (var k = 0; k < 2; k++) { var hx = S.x + sideOf(S.yaw)[0] * F[k].s * HIPW, hz = S.z + sideOf(S.yaw)[2] * F[k].s * HIPW; if (Math.hypot(F[k].p[0] - hx, F[k].p[1] - hz) > 0.46 && S.last !== F[k].s) trail = k; }
      if (trail < 0 && t - S.lastLand < (mode === 'seated' ? 0.07 : GAIT.tds)) return;
      if (trail >= 0 && t - S.lastLand < 0.04) return;
      var moving = mode === 'seated' ? abs(S.swV) > 0.08 : (S.v > 0.04 || abs(S.w) > 0.12);
      var e = [errOf(F[0], targetOf(F[0], mode, swingT(mode))), errOf(F[1], targetOf(F[1], mode, swingT(mode)))];
      var pick = trail >= 0 ? trail : moving ? (S.last === F[0].s ? 1 : 0) : (e[0] > e[1] ? 0 : 1);
      if (moving && e[pick] < 0.015 && e[1 - pick] > e[pick] + 0.04) pick = 1 - pick;
      if (e[pick] < (moving ? 0.015 : 0.035)) return;
      startSwing(F[pick], t, mode);
    }
    function settled() { return !S.feet[0].sw && !S.feet[1].sw && S.v < 0.02 && abs(S.w) < 0.03; }
    // ---- one integration step
    function step(h, t) {
      if (S.mode === 'seated') {
        S.swT = S.want === 'walk' && S.free ? OUT : PSI0;
        var e = wrapA(S.swT - S.sw); S.swV = approach(S.swV, cl(e * 3.4, -1.6, 1.6), 5 * h); S.sw = wrapA(S.sw + S.swV * h);
        if (abs(e) < 0.004 && abs(S.swV) < 0.06) { S.sw = S.swT; S.swV = 0; }
        stepFeet(h, t, 'seated');
        if (S.want === 'walk' && S.sw === OUT && !S.feet[0].sw && !S.feet[1].sw) { S.mode = 'rise'; S.u = 0; S.riseFrom = feetMid(); }
      } else if (S.mode === 'rise') {
        if (S.want === 'seat') { S.mode = 'sit'; return; }
        S.u = mn(1, S.u + h / GAIT.rise);
        if (S.u >= 1) { S.mode = 'stand'; S.x = S.riseFrom[0]; S.z = S.riseFrom[1]; S.yaw = OUT; S.v = S.w = 0; S.pelY = HSTAND; if (S.pending) { setPath(S.pending, S.face); S.pending = null; } else S.arrived = true; }
      } else if (S.mode === 'sit') {
        if (S.want === 'walk') { S.mode = 'rise'; return; }
        S.u = mx(0, S.u - h / GAIT.rise);
        if (S.u <= 0) { S.mode = 'seated'; S.sw = OUT; S.swV = 0; }
      } else {
        drive(h); stepFeet(h, t, 'walk');
        if (S.want === 'seat' && S.arrived && Math.hypot(S.x - STAND[0], S.z - STAND[1]) < 0.03 && abs(wrapA(S.yaw - OUT)) < 0.05 && settled()) { S.mode = 'sit'; S.u = 1; S.riseFrom = [S.x, S.z]; }
      }
    }
    // ---- pelvis and feet → transforms
    function ankleOf(f) {
      var q = qmul(qyaw(f.yaw), qaxis([1, 0, 0], f.pitch / D2R)), fw = fwdOf(f.yaw), a;
      if (f.sw) {
        var s = f.sw, ql = qmul(qyaw(s.ty), qaxis([1, 0, 0], (s.pl || 0) / D2R)), fl = fwdOf(s.ty), e = s.e || 0;
        var a1 = vadd([s.to[0] + fl[0] * HEELZ, 0, s.to[1] + fl[2] * HEELZ], qrot(ql, [0, ANKH, -HEELZ]));
        a = vadd(vlerp(s.a0, a1, e), [0, f.h, 0]);
      }
      else if (f.pitch < 0) a = vadd([f.p[0] + fw[0] * HEELZ, 0, f.p[1] + fw[2] * HEELZ], qrot(q, [0, ANKH, -HEELZ]));
      else if (f.pitch > 0) a = vadd([f.p[0] + fw[0] * BALLZ, 0, f.p[1] + fw[2] * BALLZ], qrot(q, [0, ANKH, -BALLZ]));
      else a = [f.p[0], ANKH, f.p[1]];
      f.ankle = a; f.q = q; return a;
    }
    function reachH(hx, hz, a) { var d = Math.hypot(hx - a[0], hz - a[2]); return d >= LMAX ? -1 : a[1] + sqrt(LMAX * LMAX - d * d); }
    function pose(dt) {
      var F = S.feet, yaw, px, pz, py, pp = 0, lean, rotP = 0, roll = 0, i;
      if (S.mode === 'seated') { yaw = S.sw; px = C0[0] - 0.02 * sin(yaw); pz = C0[2] - 0.02 * cos(yaw); py = HIPC[1]; lean = 8; S.sway = 0; }
      else if (S.mode === 'rise' || S.mode === 'sit') {
        var u = S.u, fo = fwdOf(OUT), sx = C0[0] - 0.02 * fo[0], sz = C0[2] - 0.02 * fo[2], hf = 0.25 * sstep(0, 0.35, u) + 0.75 * sstep(0.3, 0.85, u), base = lerp(8, 4, sstep(0.5, 1, u));
        yaw = OUT; px = lerp(sx, S.riseFrom[0], hf); pz = lerp(sz, S.riseFrom[1], hf); py = lerp(HIPC[1], HSTAND, sstep(0.3, 0.95, u));
        lean = base + 32 * sstep(0, 0.32, u) * (1 - sstep(0.42, 0.95, u)); pp = 0.45 * (lean - base); S.pelY = py; S.sway = 0;
      } else {
        yaw = S.yaw; var fw = fwdOf(yaw), sd = sideOf(yaw), vn = sat(S.v / GAIT.vmax);
        var dl = (F[0].p[0] - S.x) * fw[0] + (F[0].p[1] - S.z) * fw[2], dr = (F[1].p[0] - S.x) * fw[0] + (F[1].p[1] - S.z) * fw[2];
        rotP = cl(-(dl - dr) * 0.2, -0.09, 0.09); S.arm = cl((dl - dr) / 0.55, -1, 1) * sat(S.v / 0.3 + abs(S.w) * 0.3);
        var swT = F[0].sw ? -0.018 : F[1].sw ? 0.018 : 0; S.sway = approach(S.sway, swT * sat(0.4 + vn), dt * 0.12);
        roll = (F[0].sw ? -1 : F[1].sw ? 1 : 0) * 2.2 * vn;
        px = S.x + sd[0] * S.sway; pz = S.z + sd[2] * S.sway; lean = 3 + 4 * vn;
        // height: what the planted legs can reach, eased toward the swing foot's landing
        var hT = HSTAND - 0.012 * vn, hard = 9;
        for (i = 0; i < 2; i++) {
          var f = F[i], hx = px + sd[0] * f.s * HIPW, hz = pz + sd[2] * f.s * HIPW;
          if (f.sw) { var uu = sat((S.t - f.sw.t0) / f.sw.T), rh = reachH(hx, hz, [f.sw.to[0], ANKH, f.sw.to[1]]); if (rh > 0) hT = mn(hT, lerp(hT, rh, sstep(0.45, 1, uu))); continue; }
          var flat = reachH(hx, hz, [f.p[0], ANKH, f.p[1]]), behind = (hx - f.p[0]) * fw[0] + (hz - f.p[1]) * fw[2] > 0;
          if (behind) { var sv = f.pitch; f.pitch = mx(f.pitch, 0.8); var toe = reachH(hx, hz, ankleOf(f)); f.pitch = sv; flat = mx(flat, toe); }
          if (flat > 0) hard = mn(hard, flat); else hard = mn(hard, ANKH + 0.2);
        }
        S.pelY += (mn(hT, hard) - S.pelY) * (1 - exp(-dt * 10)); S.pelY = mn(S.pelY, hard); py = S.pelY;
      }
      S.yawP = yaw + rotP; S.lean = lean; S.pitchP = pp; S.twist = -rotP / D2R * 0.8; S.roll = roll;
      S.pel = T([px, py, pz], qmul(qmul(qyaw(S.yawP), qaxis([1, 0, 0], pp)), qaxis([0, 0, 1], roll)));
      // stance feet: toe-off where the leg would over-reach, plus a natural heel peel late in stance.
      // A foot in the air is drawn up toward the hip if the leg could not reach it (the knee flexes).
      for (i = 0; i < 2; i++) {
        var g = F[i];
        if (g.sw) { var Hs = tapp(S.pel, [g.s * HIPW, 0, 0]), as = ankleOf(g), ds = vsub(as, Hs), ls = vlen(ds); if (ls > LMAX * 0.996) { g.ankle = vmad(Hs, ds, LMAX * 0.996 / ls); g.ankle[1] = mx(g.ankle[1], ANKH * 0.9); } continue; }
        if (g.pitch < 0) { ankleOf(g); continue; }
        var Hj = tapp(S.pel, [g.s * HIPW, 0, 0]), need = 0;
        g.pitch = 0; if (vlen(vsub(Hj, ankleOf(g))) > LMAX) { var lo = 0, hi = 0.95; for (var it = 0; it < 14; it++) { var m = (lo + hi) / 2; g.pitch = m; if (vlen(vsub(Hj, ankleOf(g))) > LMAX) lo = m; else hi = m; } need = hi; }
        var fwg = fwdOf(S.yaw), bh = S.mode === 'stand' ? (S.x - g.p[0]) * fwg[0] + (S.z - g.p[1]) * fwg[2] : 0;
        g.nat = approach(g.nat, 0.2 * sstep(0.15, 0.3, bh) * sat(S.v / 0.4), dt * 1.5);
        g.pitch = mx(need, g.nat); ankleOf(g);
      }
    }
    function legIK(f, pel) {
      var Hj = tapp(pel, [f.s * HIPW, 0, 0]), A = f.ankle, d = vsub(A, Hj), dl = vlen(d), dh = vscl(d, 1 / (dl || 1));
      var L = cl(dl, 0.06, LMAX), a = (THIGH * THIGH + L * L - SHIN * SHIN) / (2 * L), hh = sqrt(mx(0, THIGH * THIGH - a * a));
      var kd = vadd(vadd(qrot(f.q, [0, 0, 1]), qrot(pel.q, [0, 0, 1])), vscl(qrot(pel.q, [1, 0, 0]), f.s * 0.18));
      var pv = vnorm(vperp(kd, dh)), K = vadd(vmad(Hj, dh, a), vscl(pv, hh)), An = vmad(Hj, dh, L);
      S.reachMax = mx(S.reachMax, dl / LMAX);
      if (dl > LMAX * 1.003 && S.reachLog.length < 60) S.reachLog.push({ t: +S.t.toFixed(2), s: f.s, mode: S.mode, sw: f.sw ? +f.sw.u.toFixed(2) : -1, pitch: +f.pitch.toFixed(2), over: +((dl - LMAX) * 1000).toFixed(1), pelY: +pel.p[1].toFixed(3), v: +S.v.toFixed(2) });
      return { thigh: T(Hj, qaim([0, 0, 1], vsub(K, Hj), [0, 1, 0], pv)), shin: T(K, qaim([0, 0, 1], vsub(An, K), [0, 1, 0], pv)), boot: T(An, f.q), gap: dl - L };
    }
    function update(dt, t) {
      dt = cl(dt, 0, 0.25);
      var n = mx(1, Math.ceil(dt / 0.034)), h = dt / n, x0 = S.x, z0 = S.z, m0 = S.mode, vmax0 = S.v;
      for (var i = 0; i < n; i++) step(h, t - dt + h * (i + 1));
      // continuity check: in 'stand' the root may only move as far as its speed allows
      var dj = Math.hypot(S.x - x0, S.z - z0);
      if (m0 === 'stand' && S.mode === 'stand' && dj > mx(vmax0, S.v) * dt + 0.13 * dt + 0.002 && S.jumps.length < 40) S.jumps.push({ t: +t.toFixed(3), d: +dj.toFixed(4), dt: +dt.toFixed(4), v: +S.v.toFixed(3), arrived: S.arrived, why: S.lastSet || '' });
      S.lastSet = '';
      S.t = t; pose(dt);
      S.legs = [legIK(S.feet[0], S.pel), legIK(S.feet[1], S.pel)];
      if (S.mode === 'stand' && S.trace.length < 6000 && (!S.trace.length || t - S.trace[S.trace.length - 1][0] >= 0.1)) S.trace.push([+t.toFixed(2), +S.x.toFixed(3), +S.z.toFixed(3), +(S.yaw / D2R).toFixed(1), +S.v.toFixed(3), +S.w.toFixed(3), +S.pel.p[1].toFixed(3)]);
      S.still = S.mode === 'seated' ? S.sw === S.swT && !S.feet[0].sw && !S.feet[1].sw : S.mode === 'stand' && S.arrived && settled() && (S.face == null || abs(wrapA(S.face - S.yaw)) < 0.02);
    }
    // ---- commands
    var api = {
      S: S, STAND: STAND, LEAVE: LEAVE, OUT: OUT, PSI0: PSI0, C0: C0, update: update,
      seatedStill: function () { return S.mode === 'seated' && S.sw === PSI0 && S.want !== 'walk' && !S.feet[0].sw && !S.feet[1].sw; },
      walk: function (P, face) {   // P: [[x, z]...] from his current spot (or from LEAVE if he is seated)
        S.want = 'walk'; S.face = face;
        if (S.mode === 'stand') setPath(P, face);
        else S.pending = [STAND.slice(), LEAVE.slice()].concat(P);
      },
      face: function (f) { if (S.mode === 'stand' && S.arrived && f != null) S.face = f; },     // turn in place (he steps round to it)
      seat: function (P) {        // P: path to LEAVE; he then steps to the chair, turns his back to it and sits
        var tail = [LEAVE.slice(), STAND.slice()];
        S.want = 'seat'; S.pending = null;
        if (S.mode === 'stand') setPath((P || []).concat(tail), OUT);
      },
      place: function (x, z, face) {    // instant (first frame, deep link, reduced motion): standing, feet under him
        S.mode = 'stand'; S.want = 'walk'; S.x = x; S.z = z; S.yaw = face; S.face = face; S.v = S.w = 0; S.path = null; S.arrived = true; S.pending = null; S.pelY = HSTAND; S.sway = 0;
        S.feet.forEach(function (f) { var sd = sideOf(face); f.p = [x + sd[0] * f.s * FOOTW, z + sd[2] * f.s * FOOTW]; f.yaw = face + f.s * TOEOUT * D2R; f.sw = null; f.pitch = 0; f.nat = 0; f.h = 0; });
      },
      placeSeated: function () {
        S.mode = 'seated'; S.want = 'stay'; S.sw = S.swT = PSI0; S.swV = 0; S.v = S.w = 0; S.path = null; S.pending = null; S.arrived = true; S.pelY = HIPC[1];
        S.feet.forEach(function (f) { var q = seatFoot(f.s, PSI0); f.p = q.p; f.yaw = q.yaw; f.sw = null; f.pitch = 0; f.nat = 0; f.h = 0; });
      },
      from: function () { return S.mode === 'stand' ? [S.x, S.z] : LEAVE.slice(); }   // where a new path should start
    };
    return api;
  }

  // ------------------------------------------------------------------ rig
  function makeRig(A, B) {
    var R0 = B.ROOT, N = B.N, now = 0, reduced = false;
    function W(p) { return tapp(R0, p); }                  // root-local point → world
    function Wd(d) { return qrot(R0.q, d); }               // root-local direction → world
    function Tw(t) { return tmul(R0, t); }
    // ---- mask takeover
    var mnode = A.get ? A.get('mask-half-painted') : null, MS = 0.92, Mc = null, took = false;
    if (mnode && Array.isArray(mnode.pos) && 'parent' in mnode) {
      var chain = [], n = mnode; while (n) { chain.unshift(n); n = n.parent; }
      var acc = T(); chain.forEach(function (c) { acc = tmul(acc, T(c.pos || [0, 0, 0], qeul(c.rot || [0, 0, 0]))); });
      Mc = acc; MS = typeof mnode.scale === 'number' ? mnode.scale : (Array.isArray(mnode.scale) ? mnode.scale[0] : 1);
      mnode.parent = null; mnode.static = false; mnode.pos = Mc.p.slice(); mnode.rot = eulq(Mc.q); mnode.scale = MS; took = true;
      // The hero mask has a red rim but no dot row. Add a small row to that rim
      // as children of the mask, so it travels with the existing ceremony.
      var dotGeo = A.ellipsoid(0.00165, 0.00165, 0.001, 10), dotMat = A.mat({ color: '#f2e6c8', rough: 0.72, outline: 0 });
      for (var di = -4; di <= 4; di++) {
        var dpair = lowerRim(-0.30 + di * 0.07, 0.962), dx = dpair[0], dy = dpair[1];
        var dn = maskN(dx, dy), dp = vmad(maskPt(dx, dy), dn, 0.0008);
        A.add(dotGeo, dotMat, { parent: mnode, pos: dp, rot: eulq(qaim([0, 0, 1], dn, [0, 1, 0], [0, 1, 0])), static: true, name: 'vg-mask-dot-' + (di + 4) });
      }
    } else {
      var wt = (A.on && A.on('worktable', 0, 0)) || [-0.9, 0.78, 2.6];
      Mc = tmul(T([wt[0] - 0.35, wt[1], wt[2] + 0.02], qeul([0, 8, 0])), T([0, 0.145, -0.031], qeul([-55, 0, 0])));
    }
    function mW(M, p) { return vadd(M.p, qrot(M.q, vscl(p, MS))); }
    // ---- left grip: wrist and hand axes in mask space (hand +z to the fingers, +y the back of the hand)
    var GRIP = T([-0.1077, -0.166, 0.0148], qbasis([0.6833, -0.555, -0.4744], [-0.5555, 0.0265, -0.8311], [0.4738, 0.8314, -0.2902])), GRIPI = tinv(GRIP);
    // ---- brush rest on the bench, right of the cradle (root-local), lying flat
    var restDir = vnorm([-0.5, 0, 1]), BREST = Tw(T([-0.2, 0.789, 0.37], qaim([0, 0, 1], restDir, [0, 1, 0], [0, 1, 0])));
    var present = W([-0.72, 1.32, 0.05]);                   // default: a visitor standing at his front-right (+x is his left)
    var BODY = makeBody(R0), BS = BODY.S;
    // gesture while standing: point at a thing, then turn back to the visitor; an open hand toward it after a while
    var GEST = { point: null, look: null, kind: 'point', t0: 0, w: 0, open: 0, eye: 0, force: null, wave: 0, bow: 0 };
    var TALK = { want: 0, amp: 0, ph: 0, beat: 0 };   // ph/beat: speech-beat phase driving the nod, lean and baton hand
    var wtClock = 0, indT0 = 0, baseFace = null;
    function wrapR(a) { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; }                       // work-stroke clock (frozen while he talks); start of the current 'indicate'   // additive talk layer: mouth, a small nod, plus the forced gestures above
    // ---- IK
    function solve(S, X, L1, v2, palmL, palmW, pole) {
      var L2 = vlen(v2), d = vsub(X, S), dl = vlen(d), dh = vscl(d, 1 / (dl || 1));
      var cl2 = cl(dl, abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3), Xc = vmad(S, dh, cl2);
      var a = (L1 * L1 + cl2 * cl2 - L2 * L2) / (2 * cl2), h = sqrt(mx(0, L1 * L1 - a * a)), pp = vnorm(vperp(pole, dh));
      var E = vadd(vmad(S, dh, a), vscl(pp, h)), qF = qaim(v2, vsub(Xc, E), palmL, palmW), qU = qaim([0, 0, 1], vsub(E, S), [0, 1, 0], vsub(Xc, E));
      return { E: E, qU: qU, qF: qF, X: Xc, reach: dl / (L1 + L2) };
    }
    var IDX = B.tipR, BT = B.brushT, BTIP = tapp(BT, [0, 0, BR.tip]);
    function brushPivot(a) { return tmul(BT, T([0, 0, 0], qaxis([1, 0, 0], a))); }
    // right arm: target the index tip; for brush work iterate so the brush tip lands on X
    function rightFor(S, X, mode, palmW, pole, piv) {
      var local = mode === 'brush' ? tapp(B.WR, tapp(brushPivot(piv || 0), [0, 0, BR.tip])) : IDX, palmL = qrot(B.WR.q, [0, -1, 0]);
      return solve(S, X, UA, local, palmL, palmW, pole);
    }
    // ---- body frames
    function chestT(sp) { return Tw(T(LUMBAR, qeul(sp))); }
    function shoulder(C, s, br) { return tapp(C, [s * SHO[0], SHO[1] + br, SHO[2]]); }
    // the shoulder girdle slides toward a hand that is almost out of reach, so the elbow never locks
    function protract(S, X, len) { var d = vsub(X, S), l = vlen(d), over = l - 0.92 * len; return over > 0 ? vmad(S, d, mn(0.04, over) / l) : S; }
    // ---- pose library: each returns a target set in world space
    var restL = Tw(T([0.16, 0.835, 0.43], qmul(qaim([0, 0, 1], [-0.32, -0.06, 1], [0, 1, 0], [0, 1, 0]), qaxis([0, 0, 1], -8))));
    var restRtip = W([-0.135, 0.585, 0.33]), restRpalm = Wd([0.2, -1, 0.1]);
    // While he paints, the same grip on the cradle mask, eased a few millimetres toward the face so the
    // palm does not sink into the cradle's back board.
    var steadyL = tmul(Mc, T([-0.114, -0.1523, 0.0254], qbasis([0.645, -0.6036, -0.4686], [-0.5901, -0.004, -0.8073], [0.4854, 0.7973, -0.3588])));
    function holdMask(extraTurn, feature) {
      var c = W([-0.05, 1.07, 0.37]), toCam = vnorm(vsub(present, c)), q = qaim([0, 0, 1], vnorm(vadd(toCam, [0, -0.08, 0])), [0, 1, 0], [0, 1, 0]);
      var turn = (extraTurn || 0) + (feature ? (FEAT[feature] || {}).turn || 0 : 0);
      q = qmul(q, qaxis([0, 1, 0], turn));
      return T(vsub(c, qrot(q, [0, 0.01, 0.03])), q);
    }
    function liftMask() { var c = W([0.03, 0.99, 0.43]), q = qaim([0, 0, 1], vsub(W([0, 1.18, 0.12]), c), [0, 1, 0], Wd([0, 1, 0.3])); return T(c, q); }
    var POSES = {
      work: function (t) {
        var T0 = 5.4, tw = wtClock, ph = reduced ? 0.47 : (tw / T0) % 1, cyc = reduced ? 0 : flo(tw / T0), P = STROKES[cyc % 3], Pn = STROKES[(cyc + 1) % 3];
        var s, lift, piv, f;
        if (ph < 0.18) { f = ease(ph / 0.18); var a0 = pathAt(STROKES[(cyc + 2) % 3], 1.08), a1 = pathAt(P, 0); s = [lerp(a0[0], a1[0], f), lerp(a0[1], a1[1], f)]; lift = 0.013 + 0.01 * sin(PI * f); piv = lerp(8, 0, f); }
        else if (ph < 0.26) { f = ease((ph - 0.18) / 0.08); s = pathAt(P, 0); lift = lerp(0.013, -0.0012, f); piv = lerp(0, -5, f); }
        else if (ph < 0.72) { f = ease((ph - 0.26) / 0.46); s = pathAt(P, f); lift = -0.0012 - 0.0006 * sin(PI * f); piv = -5 - 2 * sin(PI * f); }
        else if (ph < 0.82) { f = ease((ph - 0.72) / 0.1); s = pathAt(P, 1 + 0.08 * f); lift = lerp(-0.0012, 0.016, f); piv = lerp(-5, 9, sin(f * PI / 2)); }
        else { f = (ph - 0.82) / 0.18; s = pathAt(P, 1.08); lift = 0.016 - 0.003 * sin(PI * f); piv = lerp(9, 8, f); }
        var tk = sstep(0.3, 0.6, TALK.amp), lp = maskPt(s[0], s[1]), ln = maskN(s[0], s[1]), X = vmad(mW(Mc, lp), qrot(Mc.q, ln), lift + 0.0005 + 0.015 * tk);
        var br = breath(t), lk = vlerp(mW(Mc, [0.04, 0.0, 0.03]), X, 0.6);
        return { name: 'work', sp: [13 + br * 0.6, -3, 1.5], look: vlerp(lk, present, 0.9 * tk), lookW: 0.9, gaze: vlerp(X, present, tk),
          R: { brushX: X, piv: piv, palm: Wd([0.3, -1, 0.15]), pole: Wd([-0.5, -1, -0.35]) },
          L: { hand: steadyL, pole: Wd([0.6, -1, -0.25]) }, mask: Mc, hold: 0, br: br };
      },
      stow: function (t) { var p = this.work(t); p.name = 'stow'; p.R = { hand: tmul(BREST, tinv(BT)), palm: null, pole: Wd([-0.5, -1, -0.3]) }; p.look = BREST.p; p.gaze = BREST.p; p.sp = [14, 2, 0]; return p; },
      reach: function (t) {
        var br = breath(t);
        return { name: 'reach', sp: [16 + br * 0.5, 9, -2], look: mW(Mc, [0, 0, 0]), lookW: 0.8, gaze: mW(Mc, [-0.05, 0, 0.05]),
          R: { tip: restRtip, palm: restRpalm, pole: Wd([-0.6, -1, -0.1]) }, L: { hand: tmul(Mc, GRIP), pole: Wd([0.55, -1, -0.2]) }, mask: Mc, hold: 1, br: br };
      },
      lift: function (t) {
        var M = liftMask(), br = breath(t);
        return { name: 'lift', sp: [7 + br * 0.5, 2, 0], look: mW(M, [0, 0, 0]), lookW: 0.95, gaze: mW(M, [0, 0.01, 0.04]),
          R: { tip: restRtip, palm: restRpalm, pole: Wd([-0.6, -1, -0.1]) }, L: { hand: tmul(M, GRIP), pole: Wd([0.2, -1, -0.6]) }, mask: M, hold: 1, br: br };
      },
      hold: function (t, o) {
        var M = holdMask((o && o.angle != null ? o.angle : 0) + (reduced ? 0 : 4 * (2 * TALK.beat - TALK.amp)), null), br = breath(t);
        return { name: 'hold', sp: [6 + br * 0.5, -9, 0], look: vlerp(mW(M, [0, 0, 0]), present, 0.75), lookW: 0.8, gaze: present,
          R: { tip: restRtip, palm: restRpalm, pole: Wd([-0.6, -1, -0.1]) }, L: { hand: tmul(M, GRIP), pole: Wd([0.2, -1, -0.6]) }, mask: M, hold: 1, br: br };
      },
      present: function (t, o) { var p = this.hold(t, { angle: o && o.angle != null ? o.angle : 26 }); p.name = 'present'; p.look = vlerp(p.look, mW(p.mask, [0, 0, 0]), 0.5); return p; },
      point: function (t, o) {
        var ft = (o && o.feature) || 'nose', M = holdMask(o && o.angle, ft), br = breath(t), F = featLocal(ft), Ft = FEAT[ft] || {}, fn = qrot(M.q, F.n), X = vmad(mW(M, F.p), fn, 0.002 + (Ft.touch || 0));
        var toX = vnorm(vsub(X, W([-0.17, 1.0, 0.1])));
        var palm = Ft.palm ? Wd(Ft.palm) : Ft.away ? vadd(Wd([0, -1, 0]), vscl(fn, Ft.away)) : vadd(Wd([0, -1, 0]), vscl(toX, -0.2));
        return { name: 'point', feature: ft, sp: [8 + br * 0.5, -7, 0], look: X, lookW: 0.85, gaze: X,
          R: { tip: X, palm: vnorm(palm), pole: Wd(Ft.pole || [-0.7, -0.8, -0.2]) }, L: { hand: tmul(M, GRIP), pole: Wd([0.2, -1, -0.6]) }, mask: M, hold: 1, br: br };
      },
      // seated at the bench and explaining something elsewhere in the room: the mask stays where it is (cradle, or
      // in his left hand), the brush rests, the right arm opens toward `at` and he looks there for a moment
      indicate: function (t, o) {
        var at = o && o.at, age = now - indT0, held = st.mask === 'hand';
        var p = held ? this.hold(t, { angle: o && o.angle != null ? o.angle : 20 }) : bodySet(t);
        p.name = 'indicate';
        if (!at) return p;
        var C = held ? chestT(p.sp) : p.C, SR = shoulder(C, -1, 0), hy = BS.mode === 'stand' ? BS.yaw : BS.yawP, Fw = fwdOf(hy), Lw = sideOf(hy);
        var dir = vnorm(vsub(at, SR)), al = vdot(dir, Fw), lat = vdot(dir, Lw);
        if (al < 0.2) dir = vnorm(vadd(dir, vscl(Fw, 0.2 - al)));
        if (lat > 0.45) dir = vnorm(vadd(dir, vscl(Lw, 0.45 - lat)));
        dir = vnorm([dir[0], cl(dir[1], -0.45, 0.7), dir[2]]);
        var tipP = vmad(SR, dir, 0.69), tipO = vmad(SR, vnorm(vadd(vadd(vscl(dir, 0.6), vscl(Fw, 0.4)), [0, -0.5, 0])), 0.6);
        var tip = vlerp(tipO, tipP, 0.65), palm = vnorm(vadd([0, -1, 0], vscl(Lw, 0.55))), pole = vnorm(vadd([0, -1, 0], vscl(Lw, -0.7)));
        var arm = reduced ? 1 : 1 - sstep(4.5, 6.0, age), k = reduced ? 1 : sstep(0, 0.3, age) * (1 - sstep(1.2, 1.7, age));
        var lk = vlerp(p.look, at, 0.9 * k);
        if (held) { p.R = { tip: vlerp(restRtip, tip, arm), palm: palm, pole: pole }; p.look = lk; p.gaze = vlerp(p.gaze, at, 0.9 * k); }
        else { p.Rtip = vlerp(p.Rtip, tip, arm); p.Rpalm = palm; p.Rpole = pole; p.look = lk; p.gaze = lk; }
        return p;
      },
      place: function (t) { var p = this.reach(t); p.name = 'place'; return p; },
      release: function (t) { var p = this.reach(t); p.name = 'release'; p.L = { hand: steadyL, pole: Wd([0.6, -1, -0.25]) }; p.hold = 0; p.sp = [12, 4, 0]; return p; },
      pick: function (t) { var p = this.stow(t); p.name = 'pick'; return p; },
      rest: function (t) {
        var br = breath(t);
        return { name: 'rest', sp: [6 + br * 0.6, -6, 0], look: present, lookW: 0.6, gaze: present,
          R: { tip: restRtip, palm: restRpalm, pole: Wd([-0.6, -1, -0.1]) }, L: { hand: restL, pole: Wd([0.55, -1, -0.3]) }, mask: Mc, hold: 0, br: br };
      },
      // hands free on his thighs, mask in the cradle, brush on the bench: the pose he gets up from
      free: function (t) { return bodySet(t); }
    };
    // ---- procedural set: the body state drives the upper body (hands on thighs seated and while pushing
    // up, arm swing while walking, pointing / an open hand toward an exhibit while standing)
    var lookS = null, lastBS = 0;
    function bodySet(t) {
      var b = BS, pel = b.pel, br = breath(t), dt = cl(t - lastBS, 0, 0.1); lastBS = t;
      var hy = b.mode === 'stand' ? b.yaw : b.yawP, Fw = fwdOf(hy), Lw = sideOf(hy);
      var C = tmul(pel, T(LUMB, qeul([b.lean - b.pitchP + br * 0.5 + GEST.bow * 24 + 2.2 * TALK.beat, b.twist + (reduced ? 0 : 3 * TALK.amp * sin(TAU * 0.3 * t)), -b.roll * 0.6])));
      var SR = shoulder(C, -1, 0), SL = shoulder(C, 1, 0), legs = b.legs;
      // hanging arms, swinging opposite to the legs
      var sw = b.arm * 0.32, dR = vnorm(vadd(vscl([0, -1, 0], cos(sw)), vscl(Fw, sin(sw) + 0.07))), dL = vnorm(vadd(vscl([0, -1, 0], cos(sw)), vscl(Fw, -sin(sw) + 0.07)));
      var tip = vadd(vmad(SR, dR, 0.665), vscl(Lw, -0.035)), palm = vnorm(vadd(Lw, vscl(Fw, -0.3))), pole = vnorm(vadd(vscl(Fw, -1), vscl(Lw, -0.3)));
      var wr = vadd(vmad(SL, dL, 0.535), vscl(Lw, 0.035)), hq = qaim([0, 0, 1], vnorm(vadd(dL, vscl(Fw, 0.12))), [0, 1, 0], Lw), poleL = vnorm(vadd(vscl(Fw, -1), vscl(Lw, 0.3)));
      // gestures toward the exhibit (standing still only)
      var gw = GEST.w, go = GEST.open, P = GEST.point;
      if (!P && go > 0.001) P = vmad(SR, Fw, 1.2);          // an open hand toward the visitor when there is nothing to point at
      if (P && (gw > 0.001 || go > 0.001)) {
        var dir = vnorm(vsub(P, SR)), al = vdot(dir, Fw), lat = vdot(dir, Lw);
        if (al < 0.2) dir = vnorm(vadd(dir, vscl(Fw, 0.2 - al)));
        if (lat > 0.45) dir = vnorm(vadd(dir, vscl(Lw, 0.45 - lat)));
        dir = vnorm([dir[0], cl(dir[1], -0.45, 0.7), dir[2]]);
        var tipP = vmad(SR, dir, 0.69), palmP = vnorm(vadd([0, -1, 0], vscl(Lw, 0.55))), poleP = vnorm(vadd([0, -1, 0], vscl(Lw, -0.7)));
        var dO = vnorm(vadd(vadd(vscl(dir, 0.6), vscl(Fw, 0.4)), [0, -0.5, 0])), tipO = vadd(vmad(SR, dO, 0.6), [0, 0.03 * TALK.beat, 0]), palmO = vnorm(vadd([0, 1, 0], vscl(Lw, 0.45))), poleO = vnorm(vadd([0, -1, 0], vscl(Lw, -0.6)));
        var arc = vscl(vsub(vscl(Lw, -1), [0, 0, 0]), 0.06 * sin(PI * mx(gw, go)));
        tip = vadd(vlerp(vlerp(tip, tipO, go), tipP, gw), arc); palm = vnorm(vlerp(vlerp(palm, palmO, go), palmP, gw)); pole = vnorm(vlerp(vlerp(pole, poleO, go), poleP, gw));
      }
      if (GEST.wave > 0.001) {                               // a raised, waving right hand
        var wv = GEST.wave, ph = reduced ? 0 : sin(TAU * 1.7 * t);
        var tipW = vadd(vmad(vmad(SR, [0, 1, 0], 0.5), Fw, 0.26), vscl(Lw, -0.14 + 0.11 * ph));
        tip = vlerp(tip, tipW, wv); palm = vnorm(vlerp(palm, vnorm(vadd(Fw, vscl(Lw, 0.35 * ph))), wv)); pole = vnorm(vlerp(pole, vnorm(vadd([0, -1, 0], vscl(Lw, -0.8))), wv));
      }
      // speaking, standing: the left hand beats time, palm up, in front of the belt
      var bw = b.mode === 'stand' && b.arrived && !reduced ? 0.8 * TALK.amp * (1 - GEST.bow) * (1 - GEST.wave) : 0;
      if (bw > 0.001) {
        var wrB = vadd(vmad(vmad(vmad(SL, Fw, 0.30 + 0.03 * TALK.beat), [0, 1, 0], -0.33 + 0.05 * TALK.beat), Lw, 0.06), [0, 0, 0]);
        wr = vlerp(wr, wrB, bw); hq = qslerp(hq, qaim([0, 0, 1], vnorm(vadd(Fw, [0, -0.25, 0])), [0, 1, 0], vnorm(vadd([0, -1, 0], vscl(Lw, 0.25)))), bw);
        poleL = vnorm(vlerp(poleL, vnorm(vadd(vadd(vscl(Fw, -0.3), vscl(Lw, 0.9)), [0, -0.4, 0])), bw));
      }
      // hands on the thighs: seated, and pushing up from them while rising (or lowering himself)
      var thW = b.mode === 'seated' ? 1 : (b.mode === 'rise' || b.mode === 'sit') ? 1 - sstep(0.45, 0.8, b.u) : 0;
      if (thW > 0 && legs) {
        var tR = legs[1].thigh, tL = legs[0].thigh;
        tip = vlerp(tip, tapp(tR, [0.008, 0.078, THIGH * 0.8]), thW); palm = vnorm(vlerp(palm, qrot(tR.q, [0, -1, 0]), thW)); pole = vnorm(vlerp(pole, vnorm(vadd(vscl(Lw, -1), vscl(Fw, -0.6))), thW));
        wr = vlerp(wr, tapp(tL, [0, 0.088, THIGH * 0.48]), thW); hq = qslerp(hq, qaim([0, 0, 1], qrot(tL.q, [0, 0, 1]), [0, 1, 0], qrot(tL.q, [0, 1, 0])), thW);
        poleL = vnorm(vlerp(poleL, vnorm(vadd(Lw, vscl(Fw, -0.6))), thW));
      }
      // where he looks: ahead while walking; at the exhibit as he gestures, then back to the visitor
      var head = tapp(C, [0, 0.6, 0.05]), want;
      if (b.mode === 'stand' && !b.arrived) want = vadd(vmad(head, Fw, 2.4), [0, -0.35, 0]);
      else if (b.mode === 'rise' || b.mode === 'sit') want = vlerp(GEST.look || present, vadd(vmad(head, Fw, 1.2), [0, -1.0, 0]), sin(PI * sstep(0, 0.7, b.u)) * 0.7);
      else if (b.mode === 'stand' && P && GEST.eye > 0.5) want = P;
      else want = GEST.look && b.mode === 'stand' ? GEST.look : present;
      lookS = lookS && !reduced ? vlerp(lookS, want, 1 - exp(-dt * 4)) : want.slice();
      return { name: b.mode === 'stand' ? (b.arrived ? 'stand' : 'walk') : b.mode === 'seated' ? 'free' : b.mode, C: C, sp: [b.lean, b.twist, 0], look: lookS, lookW: 0.85, gaze: lookS,
        Rtip: tip, Rpalm: palm, Rpole: pole, piv: 0, L: { hand: T(wr, hq), pole: poleL }, mask: Mc, hold: 0, br: br, proc: true };
    }
    function breath(t) { return reduced ? 0 : sin(TAU * t / 4.6); }
    // ---- target sets: resolve the right arm to an index-tip target so all poses blend on one point
    function resolve(X, C) {
      X.C = X.C || C;
      if (X.proc) return X;
      var S = shoulder(C, -1, 0.0016 * (X.br || 0)), R = X.R, r;
      if (R.brushX) {
        r = rightFor(S, R.brushX, 'brush', R.palm, R.pole, R.piv);
        X.Rtip = tapp(T(r.E, r.qF), IDX); X.Rpalm = R.palm; X.Rpole = R.pole; X.piv = R.piv;   // IDX is forearm-local
      } else if (R.hand) {
        X.Rtip = tapp(R.hand, B.tipH); X.Rpalm = qrot(R.hand.q, [0, -1, 0]); X.Rpole = R.pole; X.piv = 0;
      } else { X.Rtip = R.tip; X.Rpalm = R.palm; X.Rpole = R.pole; X.piv = 0; }
      return X;
    }
    function mixSet(a, b, w) {
      if (w <= 0) return a; if (w >= 1) return b;
      return { name: b.name, feature: b.feature, C: tlerp(a.C, b.C, w), sp: [lerp(a.sp[0], b.sp[0], w), lerp(a.sp[1], b.sp[1], w), lerp(a.sp[2], b.sp[2], w)],
        look: vlerp(a.look, b.look, w), lookW: lerp(a.lookW, b.lookW, w), gaze: vlerp(a.gaze, b.gaze, w),
        Rtip: vadd(vlerp(a.Rtip, b.Rtip, w), [0, 0.03 * sin(PI * w) * (vlen(vsub(a.Rtip, b.Rtip)) > 0.08 ? 1 : 0), 0]), Rpalm: vnorm(vlerp(a.Rpalm, b.Rpalm, w)), Rpole: vnorm(vlerp(a.Rpole, b.Rpole, w)), piv: lerp(a.piv, b.piv, w),
        L: { hand: tlerp(a.L.hand, b.L.hand, w), pole: vnorm(vlerp(a.L.pole, b.L.pole, w)) }, mask: tlerp(a.mask, b.mask, w), hold: w < 0.5 ? a.hold : b.hold, br: lerp(a.br || 0, b.br || 0, w) };
    }
    // ---- sequencer
    var st = { mask: 'cradle', brush: 'hand', pose: 'work', feature: null, opts: {} };
    var cur = { fn: 'work', o: {} }, queue = [], step = null, brushTw = null, lastSet = null, wantPose = 'work';
    function plan(name, o) {
      o = o || {}; var s = [], m = st.mask, b = st.brush;
      function stow() { if (b === 'hand') { s.push({ fn: 'stow', d: 0.75, end: function () { st.brush = 'table'; brushTw = { to: 'rest', t0: now, d: 0.22 }; } }); b = 'table'; } }
      function lift() { stow(); if (m === 'cradle') { s.push({ fn: 'reach', d: 0.75, end: function () { st.mask = 'hand'; } }); s.push({ fn: 'lift', d: 0.85 }); m = 'hand'; } }
      function lower() { if (m === 'hand') { s.push({ fn: 'place', d: 0.95, end: function () { st.mask = 'cradle'; } }); s.push({ fn: 'release', d: 0.55 }); m = 'cradle'; } }
      function work() { lower(); if (b === 'table') { s.push({ fn: 'pick', d: 0.75, end: function () { st.brush = 'hand'; brushTw = { to: 'hand', t0: now, d: 0.22 }; } }); b = 'hand'; } s.push({ fn: 'work', d: 0.9 }); }
      if (name === 'rotate') name = 'present';
      if (name === 'work') work();
      else if (name === 'indicate') { if (m !== 'hand') stow(); s.push({ fn: 'indicate', d: 0.7, o: o }); }
      else if (name === 'lift') lift();
      else if (name === 'hold' || name === 'present' || name === 'point') { lift(); s.push({ fn: name, d: name === 'point' ? 0.75 : 0.85, o: o }); }
      else if (name === 'lower') { lower(); if (o.work !== false) work(); }
      else if (name === 'rest') { stow(); lower(); s.push({ fn: 'rest', d: 0.8 }); }
      else if (name === 'free') { stow(); lower(); s.push({ fn: 'free', d: 0.5 }); }
      else return null;
      return s;
    }
    var pendingPose = null;
    function request(name, o) {
      o = o || {}; if (o.toward) present = o.toward.slice();
      if (name === 'indicate') indT0 = now;
      // bench work and the mask ceremony need him seated at the bench: keep the latest request until he is
      if (name !== 'free' && !BODY.seatedStill()) { if (!plan.call(null, name === 'rotate' ? 'present' : name, o)) return false; pendingPose = [name, o]; return true; }
      var s = plan(name, o); if (!s) return false;
      if (lastSet) cur = { snap: lastSet };                 // start from the current pose, whatever it is
      queue = s; step = null; st.pose = name === 'rotate' ? 'present' : name; st.feature = o.feature || (name === 'point' ? st.feature : null); st.opts = o;
      if (reduced) flush();
      return true;
    }
    // instant placement (first frame, deep links, reduced motion): mask in its cradle, brush on the bench, hands free
    function flushTo() { queue = []; step = null; cur = { fn: 'free', o: {} }; st.mask = 'cradle'; st.brush = 'table'; st.pose = 'free'; st.feature = null; brushTw = null; lastSet = null; pendingPose = null; lookS = null; }
    function flush() { while (queue.length) { var q = queue.shift(); if (q.end) q.end(); cur = { fn: q.fn, o: q.o || {} }; } step = null; if (brushTw) brushTw.t0 = -1e9; }
    function evalCur(t) { return cur.snap ? cur.snap : evalFn(cur.fn, cur.o, t); }
    function evalFn(fn, o, t) { var X = POSES[fn].call(POSES, t, o || {}); return resolve(X, X.C || chestT(X.sp)); }
    function targets(t) {
      // away from the bench (or turning away from it) the body state drives everything
      if (!(BS.mode === 'seated' && BS.sw === BODY.PSI0 && !(BS.want === 'walk' && BS.free))) { cur = { fn: 'free', o: {} }; queue = []; step = null; return bodySet(t); }
      if (!step && queue.length) { step = queue.shift(); step.t0 = t; }
      var a = evalCur(t);
      if (!step) return a;
      var w = step.d > 0 ? ease((t - step.t0) / step.d) : 1, b = evalFn(step.fn, step.o, t), X = mixSet(a, b, w);
      if (w >= 1) { if (step.end) step.end(); cur = { fn: step.fn, o: step.o || {} }; step = null; }
      return X;
    }
    // ---- per frame
    var pose = { chest: null, head: null, maskT: Mc, idx: null, handR: null }, turnV = null, twist = null, lastT = 0, lastB = null;
    function frame(S) {
      reduced = !!S.reduced; now = mx(0, S.time || 0);   // rAF time can precede the mount clock on the first frame
      if (reduced && (queue.length || step)) flush();
      // body first: root, feet, pelvis, legs (the upper body is built on top of them)
      var dtB = lastB == null ? 0 : cl(now - lastB, 0, 0.25); lastB = now;
      BS.free = !step && !queue.length && cur.fn === 'free' && st.mask === 'cradle' && st.brush === 'table';
      BODY.update(dtB, now);
      // full frame rate while the body actually travels (walking, turning, rising, sitting, swivelling)
      if (A.active) A.active(BS.mode === 'rise' || BS.mode === 'sit' || (BS.mode === 'stand' && !BS.still) || (BS.mode === 'seated' && BS.sw !== BS.swT) || !!(BS.feet[0].sw || BS.feet[1].sw));
      if (pendingPose && BODY.seatedStill()) { var pp = pendingPose; pendingPose = null; request(pp[0], pp[1]); }
      var standing = BS.mode === 'stand', still = standing && BS.still;
      if (still && GEST.t0 < 0) GEST.t0 = now;
      var ge = GEST.t0 < 0 || !still ? -1 : now - GEST.t0, kG = reduced ? 1 : 1 - exp(-dtB * 3.2);
      var fg = GEST.force;
      GEST.w += ((fg ? (fg === 'point' && still && GEST.point ? 1 : 0) : (ge >= 0.15 && ge < 4.4 && GEST.point ? 1 : 0)) - GEST.w) * kG;
      GEST.open += ((fg ? (still && (fg === 'open' || (fg === 'point' && !GEST.point)) ? 1 : 0) : (ge >= 4.4 && GEST.point ? 1 : 0)) - GEST.open) * kG;
      GEST.wave += ((fg === 'wave' && still ? 1 : 0) - GEST.wave) * kG;
      GEST.bow += ((fg === 'bow' && still ? 1 : 0) - GEST.bow) * kG * 0.7;
      TALK.amp += (TALK.want - TALK.amp) * (reduced ? 1 : 1 - exp(-dtB * 9));
      if (reduced) TALK.beat = 0; else { TALK.ph += dtB * (1.15 + 0.35 * sin(0.7 * now)); TALK.beat = TALK.amp * pow(mx(0, sin(TAU * TALK.ph)), 3); }
      wtClock += dtB * (1 - 0.97 * sstep(0.2, 0.5, TALK.amp));       // between strokes while he talks: the brush lifts and waits
      GEST.eye = ge >= 0 && ge < 1.9 ? 1 : 0;
      var Lg = BS.legs;
      put(N.pelvis, BS.pel); put(N.thighL, Lg[0].thigh); put(N.shinL, Lg[0].shin); put(N.bootL, Lg[0].boot);
      put(N.thighR, Lg[1].thigh); put(N.shinR, Lg[1].shin); put(N.bootR, Lg[1].boot);
      var X = targets(now); lastSet = X;
      // spine, head, eyes. The torso twists a few degrees and the head turns part-way toward the route
      // camera. Both are low-pass filtered as vectors, so a moving or cutting camera never snaps them.
      var cam = root.__room && root.__room.camera, eyeW = cam && cam.eye ? cam.eye : null, painting = X.name === 'work' || X.name === 'stow' || X.name === 'pick';
      var dt = cl(now - lastT, 0, 0.1); lastT = now;
      var kT = reduced || turnV == null ? 1 : 1 - exp(-dt * 2.6);
      var wantTw = 0, BFq = qyaw(BS.yawP), BFp = BS.pel.p;
      if (eyeW && X.name !== 'walk') {
        var cl0 = qrot(qconj(BFq), vsub(eyeW, BFp)), az = atan2(cl0[0], cl0[2]) / D2R;
        wantTw = cl(az * 0.16, -9, 9) * (abs(az) > 140 ? sat((180 - abs(az)) / 40) : 1);   // fades out directly behind him
      }
      twist = twist == null || reduced ? wantTw : lerp(twist, wantTw, kT);
      var C = T(X.C.p, qmul(qaxis([0, 1, 0], twist), X.C.q)); pose.chest = C;
      var Hp = tmul(C, T(NECK)), hc = tapp(Hp, HOFF), aim = vnorm(vsub(X.look, hc));
      // the turn is bounded so the eyes stay inside their natural range while they hold the work
      var turnW = painting ? 1 : X.name === 'walk' ? 0.3 : X.name === 'rise' || X.name === 'sit' ? 0.4 : GEST.eye && standing ? 0.35 : 0.8, wantV = [0, 0, 0];
      if (eyeW) {
        var tc = vnorm(vsub(eyeW, hc)), ang = acos(cl(vdot(aim, tc), -1, 1)), ax0 = vcross(aim, tc);
        if (vlen(ax0) > 1e-4) wantV = vscl(vnorm(ax0), mn((painting ? 40 : 52) * D2R, ang * 0.66) * turnW * (ang > 2.6 ? sat((PI - ang) / 0.54) : 1));
      }
      turnV = turnV == null || reduced ? wantV : vlerp(turnV, wantV, kT);
      if (vlen(turnV) > 1e-4) aim = qrot(qaxis(turnV, vlen(turnV) / D2R), aim);
      // holding the mask up or resting, he meets the visitor's eye whenever the head is near enough
      var gaze = X.gaze;
      if (eyeW && (X.name === 'hold' || X.name === 'present' || X.name === 'rest' || X.name === 'free' || (X.name === 'stand' && !GEST.eye))) gaze = vdot(aim, vnorm(vsub(eyeW, hc))) > cos(34 * D2R) ? eyeW : vmad(hc, aim, 1);
      // never turn so far that the eyes cannot stay on what he is looking at
      var gd = vnorm(vsub(gaze, hc)), off = acos(cl(vdot(aim, gd), -1, 1)), lim0 = 34 * D2R;
      if (off > lim0) { var bx = vcross(aim, gd); if (vlen(bx) > 1e-4) aim = qrot(qaxis(bx, (off - lim0) / D2R), aim); }
      var dL = qrot(qconj(C.q), aim);
      var yaw = cl(atan2(dL[0], dL[2]) / D2R, -65, 65) * X.lookW, pitch = cl(atan2(-dL[1], sqrt(dL[0] * dL[0] + dL[2] * dL[2])) / D2R, -20, 32) * X.lookW;
      if (painting) pitch *= 0.62;                      // the eyes (and the lids that follow them) carry part of the downward look
      if (TALK.amp > 0.002) {                              // talking: a small nod and sway (none in reduced motion)
        var ta = reduced ? 0 : TALK.amp;
        pitch += ta * (4.0 * TALK.beat + 1.2 * sin(TAU * 1.7 * now)); yaw += ta * 3 * sin(TAU * 0.45 * now + 1);
      }
      pitch += GEST.bow * 16;
      var H = tmul(Hp, T([0, 0, 0], qeul([pitch, yaw, -yaw * 0.1 + (painting ? 3 : 0)])));
      pose.head = H;
      // blink: a quick close every few seconds (never in reduced motion)
      var bph = reduced ? 1 : (now + 0.7) % 4.9, blink = bph < 0.17 ? sin(PI * bph / 0.17) : 0;
      [[N.eyeL, 1, N.lidL], [N.eyeR, -1, N.lidR]].forEach(function (e) {
        var ec = tapp(H, vadd(HOFF, [e[1] * EYE[0], EYE[1], EYE[2]])), d = qrot(qconj(H.q), vsub(gaze, ec)), dl = vnorm(d);
        var lim = cos(40 * D2R); if (dl[2] < lim) { var hz = vnorm([dl[0], dl[1], 0]); dl = vadd(vscl(hz, sin(40 * D2R)), [0, 0, lim]); }
        put(e[0], T(ec, qmul(H.q, qaim([0, 0, 1], dl, [0, 1, 0], [0, 1, 0]))));
        // the upper lid rides just over the top of the iris and follows the gaze up and down
        var el = cl(asin(cl(dl[1], -1, 1)) + 0.29, -0.3, 0.44), elB = lerp(el, -0.31, blink);   // hooded: the lid sits well down on the iris
        put(e[2], T(ec, qmul(H.q, qaxis([1, 0, 0], -elB / D2R))));
      });
      put(N.chest, C); put(N.head, H);
      // mouth: irregular open/close at about syllable rate while a line is on, closed otherwise
      var mo = TALK.amp * (reduced ? 0.6 : cl(0.5 + 0.3 * sin(TAU * 3.3 * now) + 0.25 * sin(TAU * 5.3 * now + 1.3) + 0.15 * sin(TAU * 1.1 * now), 0, 1)), jw = T(vadd(HOFF, [0, -0.0685 - 0.0032 * mo, 0.0705 + 0.0125 * mo]), qaxis([1, 0, 0], 0));
      put(N.jaw, tmul(H, jw));
      // mask
      var M = X.hold && st.mask === 'hand' ? X.mask : (st.mask === 'hand' ? X.mask : Mc);
      if (st.mask === 'cradle' && !(step && (step.fn === 'lift'))) M = Mc;
      pose.maskT = M;
      if (took) { mnode.pos = M.p.slice(); mnode.rot = eulq(M.q); mnode.focus = st.mask === 'hand' || !!(step && step.fn === 'lift'); }
      N.brush.focus = st.brush === 'hand' || !!brushTw;
      // right arm (index-tip IK; brush tip resolved earlier)
      var SR = protract(shoulder(C, -1, 0.0016 * (X.br || 0)), X.Rtip, UA + vlen(IDX)), palmL = qrot(B.WR.q, [0, -1, 0]);
      var r = solve(SR, X.Rtip, UA, IDX, palmL, X.Rpalm || Wd([0, -1, 0]), X.Rpole);
      var FR = T(r.E, r.qF), HR = tmul(FR, B.WR);
      put(N.upR, T(SR, r.qU)); put(N.foR, FR);
      pose.idx = tapp(FR, IDX); pose.handR = HR;
      var inHand = tmul(HR, brushPivot(X.piv || 0)), bw = st.brush === 'hand' ? 1 : 0;
      if (brushTw) { var k = brushTw.t0 < -1e8 ? 1 : ease((now - brushTw.t0) / brushTw.d); bw = brushTw.to === 'hand' ? k : 1 - k; if (k >= 1) brushTw = null; }
      put(N.brush, bw >= 1 ? inHand : bw <= 0 ? BREST : tlerp(BREST, inHand, bw));
      // left arm: wrist to the hand target, forearm rolled to follow the back of the hand
      var HL = X.hold && st.mask === 'hand' ? tmul(M, GRIP) : X.L.hand, SL = protract(shoulder(C, 1, 0.0016 * (X.br || 0)), HL.p, UA + FA);
      var l = solve(SL, HL.p, UA, [0, 0, FA], [0, 1, 0], qrot(HL.q, [0, 1, 0]), X.L.pole);
      put(N.upL, T(SL, l.qU)); put(N.foL, T(l.E, l.qF)); put(N.handL, T(l.X, HL.q));
      var hf = qrot(H.q, [0, 0, 1]), fc = eyeW ? +(acos(cl(vdot(hf, vnorm(vsub(eyeW, tapp(H, HOFF)))), -1, 1)) / D2R).toFixed(1) : null;
      var gz2 = vnorm(vsub(gaze, tapp(H, vadd(HOFF, [0, EYE[1], EYE[2]])))), eyeDev = +(acos(cl(vdot(hf, gz2), -1, 1)) / D2R).toFixed(1);
      dbg = { faceToCamDeg: fc, eyeDevDeg: eyeDev, reachR: +r.reach.toFixed(3), reachL: +l.reach.toFixed(3), SR: SR, SL: SL, Rtip: X.Rtip, Lwrist: HL.p, mask: M.p, gotR: pose.idx, gotL: l.X };
    }
    var dbg = null;
    function put(node, t) { node.pos = t.p.slice(); node.rot = eulq(t.q); }
    // ---- public
    return {
      frame: frame, took: took, stats: B.stats,
      pose: function (n, o) { return request(n, o); },
      point: function (f) { if (!FEAT[f]) return false; return request('point', { feature: f }); },
      anchor: function (f) { var F = featLocal(f in FEAT ? f : 'nose'), M = pose.maskT || Mc; return vmad(mW(M, F.p), qrot(M.q, F.n), 0.002); },
      state: function () {
        return { pose: st.pose, feature: st.feature, handPoint: pose.idx ? pose.idx.slice() : null, mask: st.mask, brush: st.brush, busy: !!(step || queue.length),
          body: { mode: BS.mode, want: BS.want, x: +BS.x.toFixed(3), z: +BS.z.toFixed(3), yaw: +(BS.yaw / D2R).toFixed(1), v: +BS.v.toFixed(3), w: +BS.w.toFixed(3), still: BS.still, arrived: BS.arrived, seated: BODY.seatedStill(), gesture: +GEST.w.toFixed(2), open: +GEST.open.toFixed(2), wave: +GEST.wave.toFixed(2), bow: +GEST.bow.toFixed(2), force: GEST.force, talk: +TALK.amp.toFixed(2) },
          nav: { from: BODY.from(), stand: BODY.STAND.slice(), leave: BODY.LEAVE.slice(), out: BODY.OUT / D2R, seat: [BODY.C0[0], BODY.C0[2]] } };
      },
      // guide({ path: [[x, z]...], yaw, point, look, instant }) walks him (getting up first if seated);
      // guide({ seat: true, path }) walks him back and sits him at the bench; guide({ point, look }) changes
      // what he gestures at without moving him.
      guide: function (c) {
        c = c || {};
        if (c.look) GEST.look = c.look.slice();
        if ('point' in c) { var np = c.point ? c.point.slice() : null, same = np && GEST.point ? vlen(vsub(np, GEST.point)) < 1e-4 : np === GEST.point; if (!same) { GEST.point = np; GEST.t0 = -1; } }
        if (c.seat) {
          if (c.instant || reduced) { BODY.placeSeated(); flushTo(); }
          else { BODY.seat(c.path || []); }
          return true;
        }
        if (c.path && c.path.length) {
          var end = c.path[c.path.length - 1], face = c.yaw != null ? c.yaw * D2R : null;
          baseFace = face;
          if (c.instant || reduced) { BODY.place(end[0], end[1], face != null ? face : BS.yaw); flushTo(); return true; }
          if (BS.mode !== 'stand') request('free', {});
          pendingPose = null;
          BODY.walk(c.path, face);
        }
        return true;
      },
      // talk(true/false): the mouth moves and he nods while a caption line is on. gesture(name, target?): name is
      // point (at the world point `target`; an open hand when there is none) | open | wave | bow | null (back to the
      // automatic gesturing). Gestures show only while he stands still: seated, the pose library owns his arms.
      talk: function (on) { TALK.want = on ? 1 : 0; return true; },
      gesture: function (name, target) {
        GEST.force = name || null;
        // a target far round to his left cannot be reached with the right arm: step round toward it in place
        // (never more than 60 degrees away from where he faces the visitor), or back to the visitor
        if (baseFace != null && BS.mode === 'stand' && BS.arrived) {
          var want = baseFace;
          if (name === 'point' && target && target.length === 3) {
            var yt = atan2(target[0] - BS.x, target[2] - BS.z), rel = wrapR(yt - baseFace);
            if (abs(rel) > 40 * D2R) want = baseFace + cl(wrapR(yt - 25 * D2R * (rel > 0 ? 1 : -1) - baseFace), -60 * D2R, 60 * D2R);
          }
          BODY.face(wrapR(want));
        }
        if (name === 'point' && target && target.length === 3) { var same = GEST.point && vlen(vsub(target, GEST.point)) < 1e-4; if (!same) { GEST.point = target.slice(); GEST.t0 = -1; } }
        return true;
      },
      body: function () { return BS; },
      shot: function () {
        var M = holdMask(0, null), c = mW(M, [0, -0.01, 0.02]), d = vnorm(vsub(present, c));
        return { eye: vadd(vmad(c, d, 0.66), [0, 0.05, 0]), target: vadd(c, [0, -0.015, 0]), fov: 36 };
      },
      setPresent: function (p) { present = p.slice(); },
      _debug: function () { return { arm: dbg, body: { mode: BS.mode, reachMax: +BS.reachMax.toFixed(3), legGap: BS.legs ? [+BS.legs[0].gap.toFixed(4), +BS.legs[1].gap.toFixed(4)] : null, pelY: BS.pel ? +BS.pel.p[1].toFixed(3) : null, steps: BS.steps.length } }; }
    };
  }

  // ------------------------------------------------------------------ registration and API
  var VG = root.VanGogh = root.VanGogh || {}, RIG = null, pendingCalls = [];
  VG.ready = false;
  function later(name) { return function () { var a = arguments; if (RIG) return RIG[name].apply(null, a); pendingCalls.push([name, a]); return name === 'state' ? { pose: 'work', feature: null, handPoint: null } : null; }; }
  VG.talk = later('talk'); VG.gesture = later('gesture'); VG.pose = later('pose'); VG.point = later('point'); VG.anchor = later('anchor'); VG.state = later('state'); VG.shot = later('shot'); VG._debug = later('_debug'); VG.guide = later('guide'); VG.body = later('body');
  VG.features = Object.keys(FEAT); VG.poses = ['work', 'lift', 'hold', 'present', 'rotate', 'point', 'indicate', 'lower', 'rest'];
  function define(fn) { if (root.ArtisanRoom && root.ArtisanRoom.define) root.ArtisanRoom.define(fn); else (root.__artisanRoomQueue = root.__artisanRoomQueue || []).push(fn); }
  define(function (A) {
    var B = build(A), rig = makeRig(A, B);
    rig.frame({ time: 0, reduced: false });   // pose every piece before the engine sizes its atlas from camera distances
    A.onFrame(rig.frame);
    RIG = rig; VG.ready = true; VG.stats = B.stats; VG.maskTakenOver = rig.took;
    var p = pendingCalls; pendingCalls = []; p.forEach(function (c) { if (c[0] !== 'state') rig[c[0]].apply(null, c[1]); });
  });
})(typeof window !== 'undefined' ? window : globalThis);
