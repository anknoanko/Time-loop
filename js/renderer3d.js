/* TIME LOOP - renderer3d.js (versão limpa 2.5D) */
(function () {
'use strict';
var api = window.TL3D = { ready:false, render:function(){}, resize:function(){}, show:function(){} };
if (window.THREE) setTimeout(init, 0);
else {
  var s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
  s.onload = init; document.head.appendChild(s);
}

function init() {
  var T = window.THREE, W = 960, H = 544, renderer;
  var cv = document.createElement('canvas');
  cv.style.cssText = 'position:absolute;z-index:0;display:none;pointer-events:none';
  document.body.insertBefore(cv, document.getElementById('game'));
  try { renderer = new T.WebGLRenderer({ canvas: cv, antialias: true }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  var scene = new T.Scene();
  var cam = new T.OrthographicCamera(0, W, H, 0, 1, 3000); cam.position.z = 1000;
  var k = parseInt(T.REVISION, 10) >= 155 ? Math.PI : 1;
  scene.add(new T.AmbientLight(0xaabbff, 0.55 * k));
  var sun = new T.DirectionalLight(0xffffff, 0.75 * k); sun.position.set(0.3, 0.8, 0.6); scene.add(sun);

  function canvasTex(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'));
    var t = new T.CanvasTexture(c);
    if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  function radial(x, cx, cy, r, a, b) {
    var g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, a); g.addColorStop(1, b);
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.29); x.fill();
  }
  scene.background = canvasTex(W, H, function (x) {
    var g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#070a1f'); g.addColorStop(0.65, '#1b1650'); g.addColorStop(1, '#3a1d5c');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    radial(x, 260, 190, 330, 'rgba(60,140,255,.28)', 'rgba(60,140,255,0)');
    radial(x, 700, 400, 300, 'rgba(230,80,200,.22)', 'rgba(230,80,200,0)');
    for (var i = 0; i < 220; i++) {
      x.fillStyle = 'rgba(255,255,255,' + (0.2 + (i % 7) / 10) + ')';
      x.fillRect((i * 389) % W, (i * 211) % H, i % 11 ? 1 : 2, i % 11 ? 1 : 2);
    }
    radial(x, 770, 190, 130, 'rgba(120,200,255,.35)', 'rgba(120,200,255,0)');
    var p = x.createRadialGradient(735, 155, 5, 770, 190, 90);
    p.addColorStop(0, '#9fe3ff'); p.addColorStop(0.5, '#3d64c4'); p.addColorStop(1, '#101842');
    x.fillStyle = p; x.beginPath(); x.arc(770, 190, 82, 0, 6.29); x.fill();
  });

  var glowTex = canvasTex(64, 64, function (x) { radial(x, 32, 32, 32, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'); });
  var mats = {};
  function mat(col, glow, op) {
    var key = col + '_' + glow + '_' + op;
    return mats[key] || (mats[key] = new T.MeshLambertMaterial({
      color: col, emissive: glow ? col : 0, emissiveIntensity: glow || 0,
      transparent: op < 1, opacity: op === undefined ? 1 : op, depthWrite: !(op < 1) }));
  }
  var world = new T.Group();
  world.matrixAutoUpdate = false;
  world.matrix.set(1,0,-0.35,0, 0,1,-0.45,0, 0,0,1,0, 0,0,0,1); /* profundidade */
  scene.add(world);

  function mesh(parent, geo, m, x, y, z) {
    var o = new T.Mesh(geo, m); o.position.set(x, y, z || 0); parent.add(o); return o;
  }
  /* x, y = canto superior esquerdo em coordenadas do jogo; a face fica em "front" */
  function box(parent, x, y, w, h, d, col, glow, front, op) {
    return mesh(parent, new T.BoxGeometry(w, h, d), mat(col, glow, op), x + w / 2, H - y - h / 2, (front || 0) - d / 2);
  }
  function halo(parent, x, y, size, col, op) {
    var s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, opacity: op || 0.6,
      transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    s.position.set(x, H - y, 12); s.scale.set(size, size, 1); parent.add(s); return s;
  }
  function astronaut(ghost) {
    var g = new T.Group(), op = ghost ? 0.45 : 1, glow = ghost ? 0.7 : 0.15;
    var suit = ghost ? 0x55eeff : 0xf2f6ff, trim = ghost ? 0x2299cc : 0xff8a3d;
    function ball(r, col, x, y, z, gl) { return mesh(g, new T.SphereGeometry(r, 16, 12), mat(col, gl === undefined ? glow : gl, op), x, y, z); }
    function cube(w, h, d, col, x, y, z) { return mesh(g, new T.BoxGeometry(w, h, d), mat(col, glow, op), x, y, z); }
    cube(7, 14, 8, trim, -10, -2, -4);
    cube(14, 12, 10, suit, 0, -3, 0);
    cube(15, 3, 11, trim, 0, -8, 0);
    ball(11, suit, 0, 8, 0);
    ball(7.5, 0x173a75, 3, 8, 6, 0.5);
    ball(2, 0xffffff, 5, 11, 13, 1);
    g.legs = [cube(5, 7, 7, suit, -4, -12, 0), cube(5, 7, 7, suit, 4, -12, 0)];
    g.flame = halo(g, -10, H + 13, 18, 0x44ddff, 0.9);
    world.add(g); return g;
  }
  function place(g, e, t) {
    var run = e.onGround && Math.abs(e.vx) > 0.3 ? Math.sin(t * 16) * 3 : 0;
    g.position.set(e.x + e.w / 2, H - e.y - e.h / 2 + 1, 0);
    g.scale.x = e.vx < -0.1 ? -1 : 1;
    g.legs[0].position.y = -12 + Math.max(0, run);
    g.legs[1].position.y = -12 + Math.max(0, -run);
    g.flame.visible = !e.onGround;
  }

  var level = null, group = null, items = [], ghosts = [], player = null;
  function build(L) {
    if (group) group.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); if (o.isSprite) o.material.dispose(); });
    world.children.slice().forEach(function (c) { c.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); }); world.remove(c); });
    level = L; items = []; ghosts = []; group = new T.Group(); world.add(group);

    for (var r = 0; r < L.grid.length; r++) for (var c = 0; c < L.grid[r].length; c++) if (L.grid[r][c] === 1) {
      var x = c * 32, y = r * 32;
      box(group, x, y, 32, 32, 40, 0x34508a, 0);
      box(group, x, y, 32, 6, 41, 0x55e6ff, 0.45, 0.5);
      box(group, x + 6, y + 12, 20, 14, 2, 0x22355f, 0, 1.5);
    }
    L.oneways.forEach(function (o) {
      box(group, o.x, o.y, o.w, 10, 30, 0x6a5ab8, 0.1);
      box(group, o.x, o.y, o.w, 3, 31, 0xc9a8ff, 0.7, 0.5);
    });

    function add(obj, update) { items.push(function (game, t) { update(obj, game, t); }); }
    function moving(build) { var g = new T.Group(); build(g); group.add(g); return g; }

    L.movers.forEach(function (m) {
      add(moving(function (g) {
        box(g, 0, 0, m.w, m.h, 34, 0x445a80, 0);
        box(g, 0, 0, m.w, 5, 35, 0xffb257, 0.7, 0.5);
      }), function (g) { g.position.set(m.x, -m.y, 0); });
    });
    L.doors.forEach(function (d) {
      add(moving(function (g) {
        box(g, d.x, d.y, d.w, d.h, 22, 0x8a2f6a, 0.3);
        for (var yy = d.y + 10; yy < d.y + d.h - 6; yy += 24) box(g, d.x + 4, yy, d.w - 8, 4, 2, 0xff77b8, 0.9, 1);
      }), function (g, game) { g.visible = !(game.groups[d.g] > 0); });
    });
    function button(p, x, y, w, on) {
      var off = box(group, x, y, w, 8, 22, 0xffc14d, 0.6, 2), lit = box(group, x, y + 4, w, 4, 22, 0x4dffb0, 0.9, 2);
      var h = halo(group, x + w / 2, y, 56, 0x4dffb0, 0.7);
      add(off, function (o, game) { var a = on(game); off.visible = !a; lit.visible = h.visible = a; });
    }
    L.plates.forEach(function (p) { button(p, p.x, p.y, p.w, function () { return !!p.pressed; }); });
    L.switches.forEach(function (s) { button(s, s.x, s.y + s.h - 8, s.w, function (game) { return game.groups[s.g] > 0; }); });
    L.lasers.forEach(function (z) {
      var cx = z.x + z.w / 2, foot = z.y + z.h;
      box(group, cx - 14, foot - 8, 28, 14, 20, 0x8899bb, 0, 3);
      var eye = halo(group, cx, foot - 8, 26, 0xff5566, 0.9);
      var beam = moving(function (g) {
        box(g, cx - 7, 0, 14, foot - 8, 6, 0xff2255, 1, 5, 0.35);
        box(g, cx - 2, 0, 4, foot - 8, 6, 0xffe0e8, 1, 7);
      });
      add(beam, function (b, game) { var off = game.groups[z.g] > 0; b.visible = !off && z.firing > 0; eye.visible = !off; });
    });
    function gem(obj, col, geo) {
      var g = new T.Group(); mesh(g, geo, mat(col, 0.55), 0, 0, 0); halo(g, 0, H, 44, col, 0.6); group.add(g);
      add(g, function (o, game, t) {
        o.visible = !obj.got; o.position.set(obj.x + 8, H - obj.y - 8 + Math.sin(t * 3 + obj.x) * 3, 0);
        o.children[0].rotation.set(0.4, t * 2, 0);
      });
    }
    L.orbs.forEach(function (o) { gem(o, 0xb77bff, new T.OctahedronGeometry(9)); });
    if (L.key) gem(L.key, 0xffd34d, new T.TorusGeometry(7, 3, 8, 16));

    var e = L.exit, ex = e.x + e.w / 2, ey = e.y + e.h / 2;
    var open = new T.Group(), shut = new T.Group(); group.add(open, shut);
    [[open, 0x4dffc8], [shut, 0xff5c6c]].forEach(function (v) {
      mesh(v[0], new T.TorusGeometry(25, 4, 10, 32), mat(v[1], 0.8), ex, H - ey, 0);
      halo(v[0], ex, ey, 96, v[1], 0.55);
    });
    add(open, function (o, game) { var locked = L.hasKey && !game.keyGot; open.visible = !locked; shut.visible = locked; });
    player = astronaut(false);
  }

  api.resize = function (left, top, w, h) {
    cv.style.left = left + 'px'; cv.style.top = top + 'px';
    renderer.setSize(Math.max(1, w), Math.max(1, h));
  };
  api.show = function (v) { cv.style.display = v ? 'block' : 'none'; };
  api.render = function (game, t) {
    if (!game) return;
    if (level !== game.level) build(game.level);
    items.forEach(function (f) { f(game, t); });
    while (ghosts.length < game.ghosts.length) ghosts.push(astronaut(true));
    ghosts.forEach(function (g, i) {
      g.visible = i < game.ghosts.length;
      if (g.visible) place(g, game.ghosts[i].ent, t);
    });
    place(player, game.player, t);
    renderer.render(scene, cam);
  };
  api.ready = true;
  window.dispatchEvent(new Event('resize'));
}
})();
