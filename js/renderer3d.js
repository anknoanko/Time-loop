
/* TIME LOOP - renderer3d.js
   COSMIC EXPLORER - CINEMATIC 3D
   Motor 2.5D com cenário espacial, iluminação,
   materiais detalhados, astronauta e efeitos.
   Mantém a API TL3D usada pelo main.js.
*/
(function () {
'use strict';

var api = window.TL3D = {
  ready: false,
  render: function () {},
  resize: function () {},
  show: function () {}
};

if (window.THREE) {
  setTimeout(init, 0);
} else {
  var script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
  script.onload = init;
  script.onerror = function () {
    console.error('TIME LOOP: não foi possível carregar Three.js.');
  };
  document.head.appendChild(script);
}

function init() {
  if (api.ready) return;

  var T = window.THREE;
  if (!T) return;

  var W = 960;
  var H = 544;
  var renderer;

  var cv = document.createElement('canvas');
  cv.style.cssText =
    'position:absolute;z-index:0;display:none;' +
    'pointer-events:none;left:0;top:0;';

  var gameCanvas = document.getElementById('game');
  document.body.insertBefore(cv, gameCanvas || document.body.firstChild);

  try {
    renderer = new T.WebGLRenderer({
      canvas: cv,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch (e) {
    console.error('TIME LOOP: WebGL indisponível.', e);
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x050817, 0);

  if (T.SRGBColorSpace) {
    renderer.outputColorSpace = T.SRGBColorSpace;
  } else if (T.sRGBEncoding) {
    renderer.outputEncoding = T.sRGBEncoding;
  }

  if (renderer.toneMapping !== undefined) {
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
  }

  var scene = new T.Scene();

  var camera = new T.OrthographicCamera(
    0, W, H, 0, 1, 3000
  );
  camera.position.set(0, 0, 1000);
  camera.lookAt(0, 0, 0);

  var ambientLight = new T.AmbientLight(0x9ebdff, 1.05);
  scene.add(ambientLight);

  var keyLight = new T.DirectionalLight(0xffffff, 1.35);
  keyLight.position.set(260, 850, 700);
  keyLight.target.position.set(480, 270, 0);
  scene.add(keyLight, keyLight.target);

  var blueLight = new T.PointLight(0x32bfff, 2.2, 650);
  blueLight.position.set(190, 390, 180);
  scene.add(blueLight);

  var purpleLight = new T.PointLight(0xa34bff, 1.8, 700);
  purpleLight.position.set(800, 170, 140);
  scene.add(purpleLight);

  var pinkLight = new T.PointLight(0xff548e, 1.0, 450);
  pinkLight.position.set(480, 60, 120);
  scene.add(pinkLight);

  /* --------------------------------------------------
     TEXTURAS PROCEDURAIS
  -------------------------------------------------- */

  function canvasTexture(w, h, draw) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;

    var x = c.getContext('2d');
    draw(x, w, h);

    var texture = new T.CanvasTexture(c);

    if (T.SRGBColorSpace) {
      texture.colorSpace = T.SRGBColorSpace;
    } else if (T.sRGBEncoding) {
      texture.encoding = T.sRGBEncoding;
    }

    texture.anisotropy = Math.min(
      4,
      renderer.capabilities.getMaxAnisotropy()
    );

    return texture;
  }

  function radial(x, cx, cy, r, a, b) {
    var g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    x.fillStyle = g;
    x.beginPath();
    x.arc(cx, cy, r, 0, Math.PI * 2);
    x.fill();
  }

  var backgroundTexture = canvasTexture(W, H, function (x) {
    var g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#05091d');
    g.addColorStop(0.35, '#111438');
    g.addColorStop(0.7, '#211747');
    g.addColorStop(1, '#080d28');

    x.fillStyle = g;
    x.fillRect(0, 0, W, H);

    /* Nebulosas */
    radial(x, 210, 170, 330,
      'rgba(36,119,255,.32)', 'rgba(36,119,255,0)');

    radial(x, 690, 390, 340,
      'rgba(173,50,235,.28)', 'rgba(173,50,235,0)');

    radial(x, 470, 240, 260,
      'rgba(20,203,220,.13)', 'rgba(20,203,220,0)');

    radial(x, 900, 80, 190,
      'rgba(73,75,255,.18)', 'rgba(73,75,255,0)');

    /* Faixas de gás */
    for (var n = 0; n < 28; n++) {
      var yy = 40 + n * 17;
      x.globalAlpha = 0.035 + (n % 4) * 0.012;
      x.fillStyle = n % 2 ? '#7a64e8' : '#3b9ee8';
      x.beginPath();
      x.ellipse(
        480 + Math.sin(n * 1.7) * 150,
        yy,
        330 + (n % 5) * 25,
        7 + (n % 3) * 3,
        -0.15,
        0,
        Math.PI * 2
      );
      x.fill();
    }
    x.globalAlpha = 1;

    /* Estrelas */
    for (var i = 0; i < 430; i++) {
      var sx = (i * 389 + 47) % W;
      var sy = (i * 211 + 23) % H;
      var size = i % 13 === 0 ? 2 : 1;

      x.fillStyle = i % 5 === 0
        ? 'rgba(135,220,255,.9)'
        : 'rgba(230,239,255,.7)';

      x.fillRect(sx, sy, size, size);

      if (i % 31 === 0) {
        x.globalAlpha = 0.45;
        x.fillRect(sx - 5, sy, 11, 1);
        x.fillRect(sx, sy - 5, 1, 11);
        x.globalAlpha = 1;
      }
    }

    /* Planeta distante */
    var pg = x.createRadialGradient(
      730, 150, 8, 770, 190, 105
    );

    pg.addColorStop(0, '#b5eaff');
    pg.addColorStop(0.3, '#4f8be3');
    pg.addColorStop(0.75, '#243a88');
    pg.addColorStop(1, '#0a1030');

    x.save();
    x.shadowColor = '#438cff';
    x.shadowBlur = 32;
    x.fillStyle = pg;
    x.beginPath();
    x.arc(770, 190, 83, 0, Math.PI * 2);
    x.fill();
    x.restore();

    x.save();
    x.translate(770, 190);
    x.rotate(-0.25);
    x.beginPath();
    x.arc(0, 0, 82, 0, Math.PI * 2);
    x.clip();

    for (var j = 0; j < 12; j++) {
      x.fillStyle = j % 2
        ? 'rgba(160,218,255,.12)'
        : 'rgba(9,24,76,.22)';

      x.beginPath();
      x.ellipse(
        -70 + j * 13,
        -65 + j * 11,
        110,
        5 + j % 4,
        0.1,
        0,
        Math.PI * 2
      );
      x.fill();
    }
    x.restore();

    /* Anel planetário */
    x.save();
    x.translate(770, 190);
    x.rotate(-0.25);
    x.strokeStyle = 'rgba(138,190,255,.45)';
    x.lineWidth = 7;
    x.beginPath();
    x.ellipse(0, 0, 145, 35, 0, 0, Math.PI * 2);
    x.stroke();
    x.strokeStyle = 'rgba(220,240,255,.25)';
    x.lineWidth = 2;
    x.beginPath();
    x.ellipse(0, 0, 155, 40, 0, 0, Math.PI * 2);
    x.stroke();
    x.restore();

    /* Silhuetas de estação espacial */
    x.globalAlpha = 0.18;
    x.fillStyle = '#5276a8';

    for (var k = 0; k < 15; k++) {
      var bx = k * 72 - 20;
      var bh = 35 + (k * 37) % 95;
      x.fillRect(bx, H - bh, 48, bh);
      x.fillRect(bx + 8, H - bh - 12, 32, 12);
    }

    x.globalAlpha = 1;
  });

  var metalTexture = canvasTexture(128, 128, function (x) {
    x.fillStyle = '#b9c9df';
    x.fillRect(0, 0, 128, 128);

    for (var i = 0; i < 1200; i++) {
      x.fillStyle = i % 2
        ? 'rgba(255,255,255,.12)'
        : 'rgba(8,20,45,.13)';

      x.fillRect(
        (i * 53) % 128,
        (i * 31) % 128,
        1 + i % 4,
        1
      );
    }

    x.strokeStyle = 'rgba(15,35,65,.55)';
    x.lineWidth = 4;
    x.strokeRect(2, 2, 124, 124);

    x.strokeStyle = 'rgba(255,255,255,.55)';
    x.lineWidth = 1;
    x.strokeRect(7, 7, 114, 114);

    for (var j = 0; j < 4; j++) {
      for (var k = 0; k < 4; k++) {
        x.fillStyle = '#526982';
        x.beginPath();
        x.arc(14 + j * 33, 14 + k * 33, 2, 0, Math.PI * 2);
        x.fill();
      }
    }
  });

  var glowTexture = canvasTexture(64, 64, function (x) {
    radial(
      x, 32, 32, 32,
      'rgba(255,255,255,1)',
      'rgba(255,255,255,0)'
    );
  });

  /* --------------------------------------------------
     MATERIAIS E GEOMETRIA
  -------------------------------------------------- */

  var materials = {};

  function material(color, emissive, opacity, metalness, roughness) {
    opacity = opacity === undefined ? 1 : opacity;

    var key = [
      color, emissive, opacity, metalness, roughness
    ].join('_');

    if (materials[key]) return materials[key];

    var m = new T.MeshStandardMaterial({
      color: color,
      map: emissive ? null : metalTexture,
      metalness: metalness === undefined ? 0.45 : metalness,
      roughness: roughness === undefined ? 0.42 : roughness,
      emissive: emissive ? color : 0x000000,
      emissiveIntensity: emissive || 0,
      transparent: opacity < 1,
      opacity: opacity,
      depthWrite: opacity >= 1
    });

    materials[key] = m;
    return m;
  }

  var world = new T.Group();
  world.matrixAutoUpdate = false;

  /* Perspetiva 2.5D. Mantém a projeção do jogo. */
  world.matrix.set(
    1, 0, -0.35, 0,
    0, 1, -0.45, 0,
    0, 0, 1, 0,
    0, 0, 0, 1
  );

  scene.add(world);

  var geometryCache = {};

  function geometry(type, a, b, c) {
    var key = type + '_' + a + '_' + b + '_' + c;
    if (geometryCache[key]) return geometryCache[key];

    var g;

    if (type === 'box') {
      g = new T.BoxGeometry(a, b, c);
    } else if (type === 'sphere') {
      g = new T.SphereGeometry(a, b || 20, c || 14);
    } else if (type === 'cylinder') {
      g = new T.CylinderGeometry(a, b, c, 20);
    } else if (type === 'torus') {
      g = new T.TorusGeometry(a, b, c || 10, 28);
    } else if (type === 'octa') {
      g = new T.OctahedronGeometry(a, b || 0);
    } else {
      g = new T.BoxGeometry(1, 1, 1);
    }

    geometryCache[key] = g;
    return g;
  }

  function addMesh(parent, geo, mat, x, y, z) {
    var o = new T.Mesh(geo, mat);
    o.position.set(x || 0, y || 0, z || 0);
    o.castShadow = !mat.transparent;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }

  function box(parent, x, y, w, h, d, color, glow, front, opacity) {
    var o = addMesh(
      parent,
      geometry('box', w, h, d),
      material(color, glow, opacity),
      x + w / 2,
      H - y - h / 2,
      (front || 0) - d / 2
    );

    return o;
  }

  function localBox(parent, w, h, d, color, x, y, z, glow, opacity) {
    return addMesh(
      parent,
      geometry('box', w, h, d),
      material(color, glow, opacity),
      x, y, z
    );
  }

  function spriteGlow(parent, x, y, size, color, opacity) {
    var s = new T.Sprite(new T.SpriteMaterial({
      map: glowTexture,
      color: color,
      opacity: opacity === undefined ? 0.7 : opacity,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false
    }));

    s.position.set(x, y, 15);
    s.scale.set(size, size, 1);
    parent.add(s);
    return s;
  }

  function halo(parent, x, y, size, color, opacity) {
    return spriteGlow(parent, x, H - y, size, color, opacity);
  }

  /* --------------------------------------------------
     DETALHES DO CENÁRIO
  -------------------------------------------------- */

  var backgroundPlane = new T.Mesh(
    new T.PlaneGeometry(W, H),
    new T.MeshBasicMaterial({
      map: backgroundTexture,
      depthWrite: false
    })
  );

  backgroundPlane.position.set(W / 2, H / 2, -100);
  scene.add(backgroundPlane);

  var scenery = new T.Group();
  world.add(scenery);

  /* Estruturas espaciais decorativas ao fundo */
  for (var i = 0; i < 12; i++) {
    var tower = new T.Group();

    var tx = (i * 91 + 35) % W;
    var ty = 90 + (i * 57) % 300;

    localBox(
      tower, 12 + i % 4 * 5, 75 + i % 5 * 18, 12,
      0x263e70, 0, 0, -110
    );

    localBox(
      tower, 4, 45 + i % 4 * 12, 4,
      0x48bfff, 0, 0, -100, 0.65
    );

    scenery.add(tower);
    tower.position.set(tx, H - ty, 0);
  }

  /* --------------------------------------------------
     ASTRONAUTA
  -------------------------------------------------- */

  function astronaut(isGhost) {
    var g = new T.Group();

    var suit = isGhost ? 0x58edff : 0xe7f2ff;
    var dark = isGhost ? 0x176c9a : 0x304c78;
    var trim = isGhost ? 0x63faff : 0xffa05d;
    var op = isGhost ? 0.55 : 1;
    var emissive = isGhost ? 0.85 : 0.08;

    function cube(w, h, d, color, x, y, z, glow) {
      return localBox(
        g, w, h, d, color, x, y, z,
        glow === undefined ? emissive : glow, op
      );
    }

    function ball(r, color, x, y, z, glow) {
      return addMesh(
        g,
        geometry('sphere', r, 18, 14),
        material(
          color,
          glow === undefined ? emissive : glow,
          op,
          0.25,
          0.3
        ),
        x, y, z
      );
    }

    /* Mochila */
    cube(11, 19, 13, dark, -11, -2, -4);
    cube(4, 12, 14, trim, -17, -2, -4, 0.35);

    /* Corpo */
    cube(17, 18, 13, suit, 0, -3, 0);
    cube(18, 4, 14, trim, 0, -10, 0, 0.3);
    cube(12, 7, 2, dark, 0, -2, 7, 0.1);

    /* Painel no peito */
    cube(7, 5, 1, 0x15365c, 0, -2, 8, 0.1);
    ball(1.7, 0x5bffe2, 0, -2, 9, 1.2);
    ball(1.2, 0xffb95e, -3, -4, 9, 0.6);
    ball(1.2, 0x6abaff, 3, -4, 9, 0.6);

    /* Capacete */
    ball(11, suit, 0, 10, 0);
    ball(8, 0x153969, 2, 10, 7, 0.45);
    ball(5, 0x2d8ab8, 1, 11, 10, 0.25);

    /* Reflexos da viseira */
    cube(2, 5, 1, 0xd8ffff, -2, 13, 14, 0.6);
    cube(1, 3, 1, 0x9eeaff, 4, 8, 14, 0.5);

    /* Braços */
    g.armL = new T.Group();
    g.armR = new T.Group();

    cube(6, 12, 7, suit, -12, -3, 0);
    cube(6, 12, 7, suit, 12, -3, 0);

    ball(3, trim, -13, -9, 1, 0.25);
    ball(3, trim, 13, -9, 1, 0.25);

    /* Pernas */
    g.legL = new T.Group();
    g.legR = new T.Group();

    cube(6, 10, 7, suit, -5, -16, 0);
    cube(6, 10, 7, suit, 5, -16, 0);

    cube(9, 5, 10, dark, -5, -22, 1);
    cube(9, 5, 10, dark, 5, -22, 1);

    cube(6, 2, 2, trim, -5, -21, 7, 0.3);
    cube(6, 2, 2, trim, 5, -21, 7, 0.3);

    /* Propulsor */
    var flame = spriteGlow(g, -12, -28, 23, 0x4ceaff, 0.95);
    flame.visible = false;

    var flameCore = localBox(
      g, 4, 12, 4, 0x8effff,
      -12, -28, 3, 1, op
    );
    flameCore.visible = false;

    /* Aros de energia */
    var aura = spriteGlow(g, 0, 0, 44,
      isGhost ? 0x4affff : 0x5ccfff,
      isGhost ? 0.45 : 0.12
    );

    g.userData.flame = flame;
    g.userData.flameCore = flameCore;
    g.userData.aura = aura;

    world.add(g);
    return g;
  }

  function placeAstronaut(g, e, t) {
    if (!g || !e) return;

    var moving = e.onGround && Math.abs(e.vx) > 0.3;
    var walk = moving ? Math.sin(t * 15) * 3 : 0;

    g.position.set(
      e.x + e.w / 2,
      H - e.y - e.h / 2,
      0
    );

    g.scale.x = e.vx < -0.1 ? -1 : 1;

    if (g.userData.flame) {
      var active = !e.onGround;
      g.userData.flame.visible = active;
      g.userData.flameCore.visible = active;
      g.userData.flame.scale.set(
        18 + Math.sin(t * 35) * 4,
        22 + Math.sin(t * 29) * 5,
        1
      );
    }

    if (g.legL) g.legL.rotation.z = moving ? walk * 0.045 : 0;
    if (g.legR) g.legR.rotation.z = moving ? -walk * 0.045 : 0;

    if (g.userData.aura) {
      g.userData.aura.material.opacity =
        0.12 + Math.sin(t * 3) * 0.035;
    }

    g.rotation.z = e.onGround
      ? Math.sin(t * 15) * 0.025 * Math.min(1, Math.abs(e.vx))
      : Math.sin(t * 3) * 0.025;
  }

  /* --------------------------------------------------
     PLATAFORMAS E ELEMENTOS
  -------------------------------------------------- */

  var currentLevel = null;
  var levelGroup = null;
  var updates = [];
  var ghosts = [];
  var player = null;

  function addUpdate(obj, fn) {
    updates.push(function (game, t) {
      fn(obj, game, t);
    });
  }

  function platform(parent, x, y, w, h, depth, color) {
    var g = new T.Group();
    parent.add(g);

    /* Corpo principal */
    box(g, x, y, w, h, depth, color || 0x344c79, 0, 0);

    /* Face superior */
    box(g, x, y, w, 5, depth + 2,
      0x5bdcff, 0.45, 0.8);

    /* Linha de iluminação */
    box(g, x + 3, y + 5, Math.max(2, w - 6), 2, depth + 3,
      0x9cf4ff, 0.7, 1.4);

    /* Painéis metálicos */
    var count = Math.max(1, Math.floor(w / 40));

    for (var i = 0; i < count; i++) {
      var px = x + 8 + i * (w - 16) / count;

      box(g, px, y + 12, 18, Math.max(3, h - 17), 2,
        0x192c50, 0.05, 2);

      box(g, px + 2, y + 14, 2, 3, 3,
        0x68dfff, 0.8, 3);
    }

    /* Parafusos */
    if (w > 25) {
      for (var j = 0; j < 2; j++) {
        var screw = addMesh(
          g,
          geometry('sphere', 1.5, 8, 6),
          material(0xc9d9ed, 0.15),
          x + 7 + j * (w - 14),
          H - y - h + 8,
          5
        );
      }
    }

    return g;
  }

  function clearLevel() {
    if (!levelGroup) return;

    world.remove(levelGroup);

    levelGroup.traverse(function (o) {
      if (o.isSprite && o.material) {
        o.material.dispose();
      }
    });

    levelGroup = null;
    updates = [];
    ghosts = [];
    player = null;
  }

  function buildLevel(L) {
    clearLevel();

    currentLevel = L;
    levelGroup = new T.Group();
    world.add(levelGroup);

    /* Chão e paredes */
    for (var r = 0; r < L.grid.length; r++) {
      for (var c = 0; c < L.grid[r].length; c++) {
        if (L.grid[r][c] !== 1) continue;

        var x = c * 32;
        var y = r * 32;

        platform(
          levelGroup,
          x, y, 32, 32, 38,
          0x304875
        );

        /* Faixa lateral */
        box(
          levelGroup,
          x + 3, y + 9, 26, 2, 3,
          0x1b2b50, 0.1, 2
        );

        box(
          levelGroup,
          x + 3, y + 25, 26, 2, 3,
          0x1b2b50, 0.1, 2
        );
      }
    }

    /* Plataformas de sentido único */
    (L.oneways || []).forEach(function (o) {
      var g = platform(
        levelGroup,
        o.x, o.y, o.w, o.h || 10, 30,
        0x564d91
      );

      box(
        g, o.x, o.y, o.w, 3, 32,
        0xd2a8ff, 0.75, 1
      );
    });

    /* Plataformas móveis */
    (L.movers || []).forEach(function (m) {
      var g = new T.Group();
      levelGroup.add(g);

      platform(g, 0, 0, m.w, m.h, 36, 0x526a91);

      box(g, 3, 0, Math.max(3, m.w - 6), 4, 40,
        0xffbd66, 0.75, 1);

      var lights = [];

      for (var i = 0; i < 4; i++) {
        lights.push(
          box(g, 8 + i * Math.max(8, (m.w - 20) / 4),
            m.h - 7, 5, 3, 3,
            0x6affea, 0.9, 2)
        );
      }

      addUpdate(g, function (o) {
        o.position.set(m.x, -m.y, 0);
      });
    });

    /* Portas */
    (L.doors || []).forEach(function (d) {
      var g = new T.Group();
      levelGroup.add(g);

      box(g, d.x, d.y, d.w, d.h, 24,
        0x542a68, 0.25);

      box(g, d.x + 4, d.y + 3, d.w - 8, d.h - 6, 3,
        0x211d43, 0.05, 2);

      for (var y = d.y + 10; y < d.y + d.h - 8; y += 22) {
        box(g, d.x + 5, y, d.w - 10, 3, 5,
          0xff72c5, 0.85, 3);
      }

      box(g, d.x, d.y, 3, d.h, 26,
        0x9d5bd4, 0.5, 2);

      box(g, d.x + d.w - 3, d.y, 3, d.h, 26,
        0x9d5bd4, 0.5, 2);

      var glow = halo(
        g,
        d.x + d.w / 2,
        d.y + d.h / 2,
        Math.max(d.w, d.h) * 1.5,
        0xff4bba,
        0.28
      );

      addUpdate(g, function (o, game) {
        o.visible = !(game.groups && game.groups[d.g] > 0);
      });
    });

    /* Botões e interruptores */
    function makeButton(x, y, w, activeFn, color) {
      var g = new T.Group();
      levelGroup.add(g);

      box(g, x, y + 3, w, 7, 22,
        0x263b5d, 0.15, 2);

      box(g, x, y, w, 4, 24,
        color, 0.75, 3);

      var light = halo(
        g, x + w / 2, y,
        52, color, 0.5
      );

      addUpdate(g, function (o, game, t) {
        var on = !!activeFn(game);

        o.children[1].visible = !on;
        o.children[2].visible = on;

        light.material.opacity = on
          ? 0.85 + Math.sin(t * 7) * 0.12
          : 0.2;
      });
    }

    (L.plates || []).forEach(function (p) {
      makeButton(
        p.x, p.y, p.w,
        function () { return !!p.pressed; },
        0x55ffbb
      );
    });

    (L.switches || []).forEach(function (s) {
      makeButton(
        s.x, s.y + s.h - 8, s.w,
        function (game) {
          return !!(game.groups && game.groups[s.g] > 0);
        },
        0x66eaff
      );
    });

    /* Lasers */
    (L.lasers || []).forEach(function (z) {
      var cx = z.x + z.w / 2;
      var bottom = z.y + z.h;

      box(levelGroup, cx - 15, bottom - 9, 30, 16, 25,
        0x596c90, 0.15, 2);

      box(levelGroup, cx - 9, bottom - 6, 18, 8, 27,
        0x1d2b4d, 0.1, 3);

      var eye = halo(
        levelGroup, cx, bottom - 8,
        35, 0xff456e, 0.9
      );

      var beam = new T.Group();
      levelGroup.add(beam);

      box(
        beam,
        cx - 7, 0, 14, bottom - 8, 5,
        0xff245e, 0.8, 5, 0.3
      );

      box(
        beam,
        cx - 2, 0, 4, bottom - 8, 7,
        0xffe6f1, 1, 7, 0.45
      );

      addUpdate(beam, function (o, game, t) {
        var disabled = game.groups && game.groups[z.g] > 0;
        var firing = z.firing > 0;

        o.visible = !disabled && firing;
        eye.visible = !disabled;

        eye.material.opacity = 0.65 + Math.sin(t * 12) * 0.25;
      });
    });

    /* Cristais e chave */
    function gem(obj, color, geo) {
      var g = new T.Group();
      levelGroup.add(g);

      addMesh(
        g, geo,
        material(color, 0.75, 1, 0.25, 0.18),
        0, 0, 0
      );

      var inner = addMesh(
        g,
        geometry('octa', 4, 0),
        material(0xffffff, 0.8),
        0, 0, 5
      );

      var light = spriteGlow(
        g, 0, 0, 50, color, 0.75
      );

      addUpdate(g, function (o, game, t) {
        o.visible = !obj.got;

        o.position.set(
          obj.x + 8,
          H - obj.y - 8 + Math.sin(t * 3 + obj.x) * 4,
          0
        );

        o.rotation.set(
          Math.sin(t * 1.5) * 0.3,
          t * 1.8,
          Math.cos(t * 1.2) * 0.2
        );

        light.material.opacity = 0.5 + Math.sin(t * 5) * 0.2;
      });
    }

    (L.orbs || []).forEach(function (o) {
      gem(
        o,
        0xb77bff,
        geometry('octa', 10, 0)
      );
    });

    if (L.key) {
      gem(
        L.key,
        0xffc957,
        geometry('torus', 7, 2.5, 10)
      );
    }

    /* Portal de saída */
    var exit = L.exit;
    if (exit) {
      var portal = new T.Group();
      levelGroup.add(portal);

      var ex = exit.x + exit.w / 2;
      var ey = exit.y + exit.h / 2;

      var ringOuter = addMesh(
        portal,
        geometry('torus', 24, 4, 12),
        material(0x65ffe1, 0.9),
        ex, H - ey, 0
      );

      var ringInner = addMesh(
        portal,
        geometry('torus', 15, 2, 10),
        material(0x8bbcff, 0.85),
        ex, H - ey, 3
      );

      var core = spriteGlow(
        portal, ex, H - ey, 105, 0x4dffc8, 0.65
      );

      var base = addMesh(
        portal,
        geometry('cylinder', 26, 26, 8),
        material(0x17284b, 0.1),
        ex, H - ey, -8
      );

      base.rotation.x = Math.PI / 2;

      addUpdate(portal, function (o, game, t) {
        var locked = !!(L.hasKey && !game.keyGot);

        ringOuter.visible = !locked;
        ringInner.visible = !locked;
        core.visible = !locked;

        ringOuter.material.emissive.setHex(
          locked ? 0xff526d : 0x65ffe1
        );

        ringOuter.rotation.z = t * 0.65;
        ringInner.rotation.z = -t * 1.1;

        core.material.opacity = locked
          ? 0.08
          : 0.55 + Math.sin(t * 4) * 0.15;

        base.material.color.setHex(
          locked ? 0x572a49 : 0x17284b
        );
      });
    }

    player = astronaut(false);
  }

  /* --------------------------------------------------
     ANIMAÇÃO E RENDER
  -------------------------------------------------- */

  api.resize = function (left, top, width, height) {
    left = Number(left) || 0;
    top = Number(top) || 0;
    width = Math.max(1, Number(width) || 1);
    height = Math.max(1, Number(height) || 1);

    cv.style.left = left + 'px';
    cv.style.top = top + 'px';

    /*
      Não alterar a proporção 960x544.
      O main.js já calcula o letterbox.
    */
    renderer.setSize(width, height, false);
  };

  api.show = function (visible) {
    cv.style.display = visible ? 'block' : 'none';
  };

  api.render = function (game, t) {
    if (!game || !game.level || !game.player) return;

    if (currentLevel !== game.level) {
      buildLevel(game.level);
    }

    if (!player) return;

    for (var i = 0; i < updates.length; i++) {
      updates[i](game, t);
    }

    var list = game.ghosts || [];

    while (ghosts.length < list.length) {
      ghosts.push(astronaut(true));
    }

    for (i = 0; i < ghosts.length; i++) {
      ghosts[i].visible = i < list.length;

      if (ghosts[i].visible) {
        placeAstronaut(ghosts[i], list[i].ent, t);
      }
    }

    placeAstronaut(player, game.player, t);

    /* Pequena variação de luz no ambiente */
    blueLight.intensity = 1.9 + Math.sin(t * 0.8) * 0.25;
    purpleLight.intensity = 1.6 + Math.sin(t * 0.65 + 1) * 0.3;

    renderer.render(scene, camera);
  };

  api.ready = true;

  window.dispatchEvent(new Event('resize'));

  console.log('TIME LOOP: renderer 3D cinematográfico iniciado.');
}

})();
