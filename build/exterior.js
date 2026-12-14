/* Exterior of the Cheriyal workshop. Metres; +z is toward the street. */
(function () {
  'use strict';
  ArtisanRoom.define(function (A) {
    var PI = Math.PI;
    // The non-static visibility roots deliberately prevent the engine's global
    // static batch from swallowing these independently hideable meshes.
    var root = A.group({ name: 'exterior', static: false });
    var content = A.group({ name: 'exterior.content', parent: root, static: false });
    var court = A.group({ name: 'exterior.courtyard', parent: content, static: false });
    var street = A.group({ name: 'exterior.street', parent: content, static: false });
    var sky = A.group({ name: 'exterior.sky', parent: content, static: false });
    var batches = [];
    var treeShift = false;
    var tris = 0;
    function mat(color, extra) {
      var o = { color: color, rough: 0.85, outline: 0.002 };
      if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
      return A.mat(o);
    }
    var m = {
      plaster: mat('#d9c6a1'), pale: mat('#c19a6a'), ochre: mat('#a86631'),
      red: mat('#92281a', { side: 'double' }), gold: mat('#c58a26'), cream: mat('#e7d5af', { side: 'double' }),
      ink: mat('#292018'), wood: mat('#795032'), iron: mat('#38332c', { metal: 0.5 }),
      stone: mat('#91877a'), earth: mat('#b3885b', { outline: 0 }), clay: mat('#a6593d'),
      leaf: mat('#34532c'), leaf2: mat('#567735'), leaf3: mat('#243d28'),
      indigo: mat('#354b65'), basket: mat('#b18a50'),
      flame: mat('#ffd184', { emissive: '#ff9b32', emissiveStrength: 1.5, outline: 0 })
    };
    function add(g, material, p, r, parent, live) {
      tris += g.idx.length / 3;
      p = p || [0, 0, 0]; r = r || [0, 0, 0];
      if (live) return A.add(g, material, { parent: court, pos: p, rot: r, static: false, shadow: false });
      var baked = g.clone().rotate(r[0], r[1], r[2]).translate(p[0], p[1], p[2]);
      if (parent && parent.gate) baked.rotate(parent.rot[0], parent.rot[1], parent.rot[2])
        .translate(parent.pos[0], parent.pos[1], parent.pos[2]);
      if (treeShift) baked.translate(7.15, 0, 0.35);
      var lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (var i = 0; i < baked.p.length; i += 3) for (var k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], baked.p[i + k]); hi[k] = Math.max(hi[k], baked.p[i + k]);
      }
      var dx = hi[0] - lo[0], dy = hi[1] - lo[1], dz = hi[2] - lo[2];
      var zone = (lo[2] + hi[2]) / 2 > 12.2 ? street : court;
      // Only architecture, gates and the tree contribute to the shadow map.
      var casts = !!(parent && parent.gate) ||
        (treeShift && material === m.wood) ||
        ((material === m.plaster || material === m.pale || material === m.ochre) &&
          dy > 1 && (dx > 1 || dz > 1));
      var batch = null;
      for (i = 0; i < batches.length; i++) {
        if (batches[i].mat === material && batches[i].parent === zone && batches[i].shadow === casts) {
          batch = batches[i]; break;
        }
      }
      if (!batch) { batch = { mat: material, parent: zone, shadow: casts, meshes: [] }; batches.push(batch); }
      batch.meshes.push(baked);
      return null;
    }
    function box(w, h, d, material, p, r) {
      return add(A.box(w, h, d, { bevel: 0 }), material, p, r);
    }
    function rod(points, radius, material) {
      return add(A.tube(points, radius, 7, { smooth: false }), material);
    }
    function ring(x, y, z, radius, material, axis) {
      var pts = [];
      for (var i = 0; i <= 24; i++) {
        var t = i * PI / 12;
        pts.push(axis === 'z' ? [x + radius * Math.cos(t), y + radius * Math.sin(t), z] :
          [x + radius * Math.cos(t), y, z + radius * Math.sin(t)]);
      }
      return add(A.tube(pts, 0.012, 6, { closed: true, smooth: false, caps: false }), material);
    }

    // The renderer's opaque clear colour is the sky background. Keeping this
    // named group empty means sky has no geometry or depth writes at all: it
    // cannot intersect a facade even when the camera turns or travels inside.

    // Continuous subgrade catches every view beyond the detailed courtyard and
    // lane. Its top lies just below both, so the two detailed surfaces remain
    // visible without z-fighting and the workshop never hangs over the sky.
    box(160,0.12,160,m.earth,[0,-0.145,6]);
    // A real footing meets the workshop facade and continues around its side.
    [-1,1].forEach(function (s) {
      box(3.0,0.12,0.20,m.stone,[s*2.18,-0.02,6.24]);
    });
    box(0.18,0.12,12.25,m.stone,[3.72,-0.02,0.05]);

    // Street boundary: the low wall guides the approach rather than hiding the house.
    [-1, 1].forEach(function (s) {
      var wallWidth = s < 0 ? 5 : 1.45, wallX = s < 0 ? -3.5 : 5.275;
      box(wallWidth, 0.82, 0.24, m.plaster, [wallX, 0, 11.85]);
      box(wallWidth, 0.28, 0.265, m.red, [wallX, 0.02, 11.85]);
      box(wallWidth, 0.035, 0.28, m.ink, [wallX, 0.30, 11.85]);
      box(wallWidth, 0.08, 0.28, m.gold, [wallX, 0.33, 11.85]);
      box(wallWidth, 0.025, 0.28, m.ink, [wallX, 0.41, 11.85]);
      box(wallWidth + 0.08, 0.10, 0.38, m.stone, [wallX, 0.82, 11.85]);
      box(0.35, 1.13, 0.38, m.plaster, [s * 1.05, 0, 11.85]);
      box(0.35, 0.12, 0.40, m.red, [s * 1.05, 0.13, 11.85]);
      box(0.43, 0.08, 0.46, m.ink, [s * 1.05, 1.13, 11.85]);
      box(0.48, 0.09, 0.50, m.gold, [s * 1.05, 1.21, 11.85]);
      // A repeating painted lotus/diamond frieze on the street face.
      for (var d = 0; d < (s < 0 ? 7 : 2); d++) {
        var x = s < 0 ? -(1.42 + d * 0.68) : 4.92 + d * 0.68;
        box(0.22, 0.22, 0.014, m.ink, [x,0.51,11.989], [0,0,45]);
        box(0.16, 0.16, 0.018, d % 2 ? m.cream : m.gold, [x,0.54,12.001], [0,0,45]);
      }
      // Each leaf is swung against its boundary wall.
      var gate = { gate: true, pos: [s * 1.04, 0.04, 11.83], rot: [0, s * 76, 0] };
      for (var k = 0; k < 5; k++) add(A.box(0.17, 1.08, 0.055), m.wood,
        [s * (0.09 + k * 0.175), 0, 0], null, gate);
      [0.15, 0.84].forEach(function (y) {
        add(A.box(0.86, 0.07, 0.045), m.wood, [s * 0.44, y, -0.04], null, gate);
        add(A.box(0.24, 0.035, 0.012), m.iron, [s * 0.13, y + 0.02, 0.038], null, gate);
        add(A.cyl(0.014, 0.014, 0.12, 10), m.iron, [0, y, 0], null, gate);
      });
      add(A.box(0.15, 0.03, 0.025), m.iron, [s * 0.73, 0.55, 0.04], null, gate);
    });

    // Paint applied to the existing workshop facade, not a second wall. The
    // doorway and carved lintel stay clear for the engine's architectural shell.
    [-1,1].forEach(function (s) {
      box(2.82,0.19,0.025,m.ink,[s*2.08,0,6.215]);
      box(2.82,0.30,0.025,m.red,[s*2.08,0.19,6.216]);
      box(2.82,0.035,0.035,m.ink,[s*2.08,0.49,6.225]);
      box(2.82,0.085,0.035,m.gold,[s*2.08,0.525,6.225]);
      box(2.82,0.025,0.035,m.ink,[s*2.08,0.61,6.225]);
      box(0.10,2.16,0.035,m.red,[s*0.78,0.10,6.225]);
      box(0.025,2.16,0.04,m.ink,[s*0.85,0.10,6.23]);
      box(0.045,2.16,0.045,m.gold,[s*0.70,0.10,6.235]);
      // Broad, intentional plaster losses, with solid masonry showing through.
      [[1.52,0.2],[2.70,0.18],[3.1,0.23]].forEach(function (p,i) {
        var px=s*p[0];
        box(0.30,0.07,0.03,m.ochre,[px,p[1],6.238]);
        box(0.13,0.055,0.035,m.pale,[px-0.06,p[1]+0.06,6.241]);
        box(0.11,0.045,0.035,m.ochre,[px+0.09,p[1]+0.065,6.241]);
      });
      box(2.65,0.10,0.03,m.ochre,[s*2.08,3.53,6.215]);
    });
    box(1.72,0.065,0.035,m.ink,[0,2.30,6.235]);
    box(1.72,0.07,0.04,m.red,[0,2.365,6.24]);

    // Ground colour is provided by the shell; the threshold marking is paint on earth.
    var rangoli = mat('#ffffff', { outline: 0, texSize: 512, paint: function (c, w, h, P) {
      P.wash('#b3885b', 0.018);
      c.translate(w / 2, h / 2);
      c.strokeStyle = '#efdbb4'; c.lineWidth = w * 0.018;
      [0.18, 0.39].forEach(function (r) { c.beginPath(); c.arc(0, 0, w * r, 0, 2 * PI); c.stroke(); });
      for (var i = 0; i < 8; i++) {
        c.save(); c.rotate(i * PI / 4);
        c.fillStyle = i % 2 ? '#dca43d' : '#a93622';
        c.beginPath(); c.moveTo(0, -w * 0.19); c.quadraticCurveTo(w * 0.13, -w * 0.27, 0, -w * 0.38);
        c.quadraticCurveTo(-w * 0.13, -w * 0.27, 0, -w * 0.19); c.fill(); c.stroke(); c.restore();
      }
      c.fillStyle = '#a93622'; c.beginPath(); c.arc(0, 0, w * 0.12, 0, 2 * PI); c.fill();
    } });
    add(A.cyl(0.55, 0.55, 0.006, 48), rangoli, [0, -0.018, 7.05]);

    // The tree frames the right of the approach; all pieces are baked together.
    treeShift = true;
    add(A.lathe([[0.30, 0], [0.23, 0.22], [0.18, 1.5], [0.15, 2.8], [0.08, 3.8]], 14),
      m.wood, [-4.15, -0.02, 8.55]);
    [[[-4.15,2.0,8.55],[-4.65,3.05,8.4],[-5.2,3.7,8.1]],
      [[-4.15,2.55,8.55],[-3.55,3.4,8.7],[-3.0,4.0,8.8]],
      [[-4.15,2.8,8.55],[-4.25,3.7,9.1],[-4.4,4.3,9.5]],
      [[-4.15,2.7,8.55],[-4.0,3.7,7.8],[-3.8,4.15,7.3]]].forEach(function (p) {
      rod(p, 0.11, m.wood);
    });
    // Many interlocking, differently oriented clumps give a broken outline
    // without individual leaves, sprites, or animated detail.
    for (var crown = 0; crown < 48; crown++) {
      var ca = crown * 2.39996, cr = 0.25 + 1.65 * ((crown % 8) / 7);
      var cx = -4.15 + Math.cos(ca) * cr, cz = 8.55 + Math.sin(ca) * cr * 0.72;
      var cy = 3.85 + 0.30 * Math.cos(cr * 1.1) + (crown % 5) * 0.18;
      add(A.ellipsoid(0.34 + (crown % 3) * 0.065, 0.20 + (crown % 2)*0.06, 0.27, 12),
        [m.leaf,m.leaf2,m.leaf3][crown % 3], [cx,cy,cz], [0,crown * 37,0]);
    }
    treeShift = false;

    // Rope, two drying cloths, with a gentle, reversible movement.
    [-2.7, -0.9].forEach(function (x) {
      add(A.cyl(0.035, 0.045, 2.15, 10), m.wood, [x, 0, 8.0]);
    });
    rod([[-2.7,2.05,8],[-1.8,1.98,8],[-0.9,2.05,8]], 0.009, m.basket);
    var fabrics = [m.red, m.cream].map(function (material, i) {
      var g = A.sheet(0.67, 0.92, 8, 12, function (u,v,t) {
        return [0, 0, 0.018 * Math.sin(u * 8 + v * 4 + t) * v];
      });
      return add(g, material, [-2.25 + i * 0.82, 2.02, 8], null, root, true);
    });
    // Clay water vessel, a grinding slab and shallow woven baskets.
    add(A.lathe([[0,0],[0.18,0],[0.32,0.12],[0.36,0.35],[0.32,0.58],
      [0.19,0.72],[0.20,0.77],[0.16,0.78],[0.15,0.70],[0.19,0.60]], 24),
      m.clay, [-2.2,0,12.8]);
    box(0.75,0.13,0.48,m.stone,[1.9,0,9.4]);
    add(A.ellipsoid(0.25,0.11,0.13,16),m.stone,[1.9,0.22,9.4],[0,22,0]);
    [[3.65,10.55],[-2.2,10.4],[-1.5,13.1]].forEach(function (p, i) {
      add(A.lathe([[0,0],[0.18,0],[0.25,0.15],[0.26,0.19],[0.23,0.19],[0.17,0.035],[0,0.035]],20),
        m.basket,[p[0],0,p[1]]);
      ring(p[0],0.19,p[1],0.25,m.wood);
    });
    // A small recessed-looking wall shrine, with a physical lamp.
    box(0.54,0.58,0.12,m.red,[2.9,0.75,6.25]);
    box(0.40,0.41,0.035,m.ink,[2.9,0.84,6.33]);
    box(0.56,0.06,0.22,m.gold,[2.9,0.73,6.35]);
    add(A.lathe([[0,0],[0.07,0],[0.09,0.04],[0.07,0.045],[0,0.025]],16),
      m.clay,[2.9,0.79,6.38]);
    var flame = add(A.ellipsoid(0.025,0.06,0.025,12),m.flame,[2.9,0.88,6.38],null,root,true);

    // East-west lane and buildings beyond it, fronting the courtyard.
    // The shell's courtyard ends at z=12.2 and its surface is y=-.02.
    // Meet it edge to edge, rather than overlapping two coplanar ground meshes.
    // Broad swept bands, not random grit: paint is on the lane itself, so it
    // cannot hover above the adjoining irregular courtyard.
    var lane = mat('#ffffff', { outline: 0, texSize: [1024,512], paint: function (c,w,h,P) {
      P.wash('#b3885b',0.01);
      c.lineCap='round';
      [['#a97e53',0.15,0.05],['#c19a6a',0.38,0.07],['#ab8055',0.64,0.04],
        ['#c09a6e',0.83,0.06]].forEach(function (v,i) {
        c.strokeStyle=v[0]; c.lineWidth=h*v[2]; c.globalAlpha=0.28;
        c.beginPath(); c.moveTo(0,h*v[1]); c.bezierCurveTo(w*0.3,h*(v[1]+0.025),
          w*0.65,h*(v[1]-0.02),w,h*(v[1]+0.01)); c.stroke();
      });
      c.globalAlpha=1;
    } });
    box(24,0.10,5.3,lane,[0,-0.12,14.85]);
    function house(x, width, height, material, doorX, windowX) {
      box(width + 0.08,0.16,1.96,m.stone,[x,-0.025,18.25]);
      box(width,height,1.8,material,[x,0,18.25]);
      box(width+0.15,0.12,1.98,m.red,[x,height,18.25]);
      box(width,0.15,0.08,m.gold,[x,0.35,17.31]);
      box(0.82,1.95,0.07,m.wood,[x+doorX,0,17.30]);
      [-0.45,0.45].forEach(function (dx) {
        box(0.10,2.02,0.13,m.ink,[x+doorX+dx,0,17.27]);
      });
      box(1.0,0.09,0.14,m.ink,[x+doorX,1.95,17.27]);
      box(1.10,0.12,0.43,m.stone,[x+doorX,0,17.05]);
      box(0.92,1.05,0.08,m.indigo,[x+windowX,1.05,17.28]);
      [-0.37,0,0.37].forEach(function (dx) {
        box(0.05,1.05,0.09,m.wood,[x+windowX+dx,1.05,17.22]);
      });
      [1.15,1.54,1.98].forEach(function (y) {
        box(0.91,0.045,0.10,m.wood,[x+windowX,y,17.21]);
      });
      box(1.12,0.09,0.30,m.stone,[x+windowX,1.0,17.18]);
      box(width+0.10,0.08,0.38,m.wood,[x,height-0.32,17.22]);
      [-0.65,0.65].forEach(function (dx) {
        box(0.07,0.28,0.24,m.wood,[x+dx,height-0.58,17.25]);
      });
    }
    house(-5.6,4.1,3.4,m.pale,-0.9,0.85);
    house(-1.55,3.8,2.9,m.plaster,-0.9,0.9);
    house(2.65,4.4,3.7,m.ochre,1.25,-1.1);
    house(6.6,3.4,3.1,m.plaster,-0.8,0.75);
    var upgradeStartTriangles = tris;
    // Each facade has its own practical joinery and a thin, solid chajja.
    // The door planks and shutters face the lane rather than floating as cards.
    [[-5.6,4.1,3.4,-0.9,0.85,0],[-1.55,3.8,2.9,-0.9,0.9,1],
      [2.65,4.4,3.7,1.25,-1.1,2],[6.6,3.4,3.1,-0.8,0.75,3]].forEach(function (h) {
      var x=h[0], dx=x+h[3], wx=x+h[4], kind=h[5];
      box(0.77,0.10,0.035,kind%2 ? m.ochre : m.red,[dx,0.10,17.245]);
      [-0.22,0,0.22].forEach(function (o) {
        box(0.018,1.75,0.014,m.ink,[dx+o,0.16,17.25]);
      });
      [0.40,1.43].forEach(function (y) {
        box(0.76,0.045,0.025,m.wood,[dx,y,17.23]);
      });
      add(A.cyl(0.025,0.025,0.018,10).rotate(90,0,0),m.iron,[dx+0.24,0.94,17.21]);
      box(1.28,0.065,0.55,kind===2 ? m.red : m.stone,[wx,2.17,17.12]);
      [-0.48,0.48].forEach(function (o) {
        box(0.07,0.18,0.22,m.wood,[wx+o,1.99,17.20]);
      });
      if (kind === 0 || kind === 3) {
        [-0.55,0.55].forEach(function (o) {
          box(0.12,1.08,0.10,kind===0 ? m.indigo : m.ochre,[wx+o,1.05,17.24]);
        });
      } else {
        box(1.07,0.055,0.13,kind===1 ? m.red : m.cream,[wx,2.08,17.22]);
      }
      // Two shallow masonry steps connect each doorway to the packed lane.
      box(1.12,0.06,0.40,m.stone,[dx,-0.02,16.85]);
      box(0.94,0.055,0.28,m.pale,[dx,0.04,16.99]);
    });
    // Gatepost caps, hinge straps and a threshold make the opening read as a
    // useful entrance while retaining the existing open leaves and sightline.
    [-1,1].forEach(function (s) {
      box(0.28,0.045,0.30,m.wood,[s*1.05,1.30,11.85]);
      box(0.11,0.16,0.10,m.iron,[s*1.05,0.31,12.055]);
      box(0.11,0.16,0.10,m.iron,[s*1.05,0.84,12.055]);
    });
    box(1.73,0.035,0.30,m.stone,[0,-0.025,11.84]);
    root.exteriorAddedTriangles = tris - upgradeStartTriangles;
    var sign = mat('#ffffff', { outline: 0, texSize: [512,128], paint: function (c,w,h,P) {
      P.wash('#8b2d20',0.02); c.strokeStyle='#e6bb61'; c.lineWidth=8; c.strokeRect(8,8,w-16,h-16);
      P.text('CHERIYAL CRAFTS',0.5,0.52,0.27,'#f0dfbd');
    } });
    box(2.3,0.45,0.09,sign,[2.55,2.55,17.17]);
    box(1.45,0.12,0.42,m.stone,[-7.5,0.46,13.1]);
    [-8.0,-7.0].forEach(function (x) { box(0.18,0.46,0.34,m.stone,[x,0,13.1]); });

    // Parked bicycle: two real wheels, spokes, triangular frame and handlebars.
    var bx = 5.4, bz = 13.4;
    [bx-0.62,bx+0.62].forEach(function (x) {
      ring(x,0.39,bz,0.38,m.iron,'z');
      for (var i=0;i<8;i++) {
        var t=i*PI/4;
        rod([[x,0.39,bz],[x+0.37*Math.cos(t),0.39+0.37*Math.sin(t),bz]],0.004,m.iron);
      }
    });
    [[[-0.62,0.39],[0,0.39]],[[0,0.39],[0.42,0.93]],[[0.42,0.93],[-0.24,0.93]],
      [[-0.24,0.93],[-0.62,0.39]],[[-0.24,0.93],[0,0.39]],[[0.42,0.93],[0.62,0.39]],
      [[-0.24,0.93],[-0.29,1.08]],[[0.42,0.93],[0.35,1.13]]].forEach(function (p) {
      rod([[bx+p[0][0],p[0][1],bz],[bx+p[1][0],p[1][1],bz]],0.016,m.ink);
    });
    box(0.23,0.045,0.12,m.wood,[bx-0.30,1.08,bz]);
    rod([[bx+0.35,1.13,bz-0.15],[bx+0.35,1.13,bz+0.15]],0.012,m.iron);
    // Chainwheel, crank, rear carrier and swept mudguards give the bike a useful silhouette.
    ring(bx,0.39,bz+0.025,0.12,m.iron,'z');
    rod([[bx-0.62,0.39,bz+0.04],[bx,0.27,bz+0.04],[bx+0.12,0.39,bz+0.04],
      [bx-0.62,0.39,bz+0.04]],0.006,m.iron);
    rod([[bx,0.39,bz+0.04],[bx+0.13,0.28,bz+0.04]],0.012,m.iron);
    box(0.12,0.025,0.08,m.wood,[bx+0.13,0.26,bz+0.06]);
    rod([[bx-0.86,0.69,bz],[bx-0.62,0.82,bz],[bx-0.39,0.69,bz]],0.016,m.iron);
    rod([[bx+0.39,0.69,bz],[bx+0.62,0.82,bz],[bx+0.86,0.69,bz]],0.016,m.iron);
    box(0.48,0.035,0.20,m.iron,[bx-0.63,0.88,bz]);
    rod([[bx-0.80,0.87,bz],[bx-0.62,0.39,bz]],0.012,m.iron);
    // Distant low roofs and foliage remain solid, not cards.
    [[-9.3,2.9], [9.1,3.3]].forEach(function (p) {
      box(3.3,0.16,2.12,m.stone,[p[0],-0.025,20.8]);
      box(3.2,p[1],2.0,m.pale,[p[0],0,20.8]);
      box(3.4,0.15,2.2,m.red,[p[0],p[1],20.8]);
      add(A.ellipsoid(1.3,0.9,1.0,14),m.leaf2,[p[0]+1.4,p[1]+0.9,21.6]);
    });

    batches.forEach(function (b, i) {
      A.add(b.meshes.length === 1 ? b.meshes[0] : A.merge(b.meshes), b.mat,
        { parent: b.parent, static: true, shadow: b.shadow, name: 'exterior.batch.' + i });
    });
    root.exteriorBatches = batches.length;
    A.onFrame(function (S) {
      var w = Math.max(S.at('s01').w, S.at('s01z').w, S.at('s14').w);
      content.visible = w > 0.001;
      var t = S.reduced ? 0 : S.time;
      if (root.visible && content.visible && !S.reduced) fabrics.forEach(function (n, i) { n.update(t * 0.8 + i); });
      flame.scale = S.reduced ? 1 : 1 + 0.07 * Math.sin(t * 5) * S.at('s01').w;
    });
    // Useful when inspecting the source: triangle count is measured before rendering.
    root.exteriorTriangles = tris;
    if (typeof window !== 'undefined') window.__exteriorStats = { triangles: tris, upgradeTriangles: root.exteriorAddedTriangles, batches: batches.length };
  });
}());
