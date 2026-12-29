
/* TIME LOOP - main.js
   NEON SCI-FI EDITION
   Visual renovado: luzes, energia, personagem e menus.
*/
(function () {
'use strict';

var Core = window.TLCore, LEVELS = window.TLLevels.LEVELS;
var TILE = Core.TILE, VW = Core.LW, VH = Core.LH;

/* ---------- GUARDAMENTO ---------- */
var save = { unlocked: 1, opts: { sound: true, music: true } };
window.save = save;

try {
  var s = JSON.parse(localStorage.getItem('timeloop_save') || 'null');
  if (s) {
    save.unlocked = s.unlocked || 1;
    save.opts.sound = !s.opts || s.opts.sound !== false;
    save.opts.music = !s.opts || s.opts.music !== false;
  }
} catch (e) {}

function persist() {
  try {
    localStorage.setItem('timeloop_save', JSON.stringify(save));
  } catch (e) {}
}

/* ---------- OBJETIVOS ---------- */
var GUIDES = [
  ['CHEGA À SAÍDA', 'Usa as setas para andar e S para saltar.'],
  ['SOBREVIVE AO CICLO', 'Salta os buracos antes de o relógio reiniciar.'],
  ['ABRE A PORTA', 'Fica no botão amarelo. O teu eco repetirá a ação.'],
  ['ABRE AS DUAS PORTAS', 'Deixa um eco em cada botão.'],
  ['DESLIGA O LASER', 'Deixa o teu eco no botão para desligar o laser.'],
  ['APANHA A CHAVE', 'Usa um eco para manter a porta aberta.'],
  ['ATRAVESSA O FOSSO', 'Usa a plataforma móvel para atravessar.'],
  ['CHEGA À SAÍDA NO ALTO', 'Sobe no elevador e usa as plataformas.'],
  ['ABRE A PORTA TEMPORÁRIA', 'Ativa o interruptor e corre.'],
  ['ABRE A PORTA E SAI', 'O teu eco repete a ativação do interruptor.'],
  ['ABRE AS TRÊS PORTAS', 'Usa três ciclos para ativar os botões.'],
  ['DESLIGA OS LASERS', 'Deixa um eco em cada botão.'],
  ['ABRE A PORTA FINAL', 'Atravessa na plataforma e ativa o botão.'],
  ['ABRE A PORTA', 'Usa o elevador para chegar ao botão.'],
  ['PASSA PELA PORTA', 'Ativa o interruptor e corre até à saída.'],
  ['ATRAVESSA O FOSSO', 'Usa a plataforma e evita o laser.'],
  ['ABRE AS DUAS PORTAS', 'Ativa os botões e recolhe a chave.'],
  ['ATIVA O INTERRUPTOR', 'Sobe no elevador e deixa um eco no botão.'],
  ['LIBERTA O CAMINHO', 'Usa os ecos para abrir as portas.'],
  ['ESCAPA DA INSTALAÇÃO', 'Recolhe a chave e atravessa a instalação.']
];

/* ---------- CANVAS ---------- */
var canvas = document.getElementById('game');
var ctx = canvas.getContext('2d');

var DPR = Math.min(window.devicePixelRatio || 1, 2);
var SCALE = 1;

canvas.style.touchAction = 'none';
canvas.style.webkitTapHighlightColor = 'transparent';

function resize() {
  var s = Math.min(window.innerWidth / VW, window.innerHeight / VH);
  canvas.style.width = (VW * s) + 'px';
  canvas.style.height = (VH * s) + 'px';
  canvas.width = Math.round(VW * s * DPR);
  canvas.height = Math.round(VH * s * DPR);
  SCALE = s * DPR;
}

window.addEventListener('resize', resize);
resize();

function toV(ev) {
  var r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) / r.width * VW,
    y: (ev.clientY - r.top) / r.height * VH
  };
}

/* ---------- ESTADO ---------- */
var state = 'menu', levelIdx = 0, game = null;
var acc = 0, last = 0, time = 0;
var flash = 0, flashCol = '#fff', ring = null;
var stats = { loops: 0 };

function freshGame(i) {
  levelIdx = i;
  game = Core.createGame(
    Core.buildLevel(JSON.parse(JSON.stringify(LEVELS[i])))
  );
  acc = 0;
  stats.loops = 0;
  flash = 0;
  ring = null;
  releaseAll();
}

var held = { left: false, right: false, jump: false };
var jumpEdge = false;
var ptrBtn = {};

var BTN = {
  left:  { x: 20, y: VH - 120, w: 90, h: 90 },
  right: { x: 125, y: VH - 120, w: 90, h: 90 },
  jump:  { x: VW - 130, y: VH - 135, w: 105, h: 105 },
  rst:   { x: VW - 245, y: VH - 95, w: 70, h: 70 },
  pause: { x: VW - 70, y: 10, w: 56, h: 40 }
};

function hit(b, p) {
  return p.x >= b.x && p.x <= b.x + b.w &&
         p.y >= b.y && p.y <= b.y + b.h;
}

function releaseAll() {
  ptrBtn = {};
  held.left = held.right = held.jump = false;
  jumpEdge = false;
}

window.addEventListener('blur', releaseAll);
document.addEventListener('visibilitychange', function () {
  if (document.hidden) releaseAll();
});

/* ---------- TECLADO ---------- */
window.addEventListener('keydown', function (e) {
  if (window.AudioSys) {
    AudioSys.unlock();
    if (save.opts.music) AudioSys.startMusic();
  }

  if (e.repeat) return;
  var k = e.key;

  if (k === 'ArrowLeft' || k === 'a' || k === 'A') held.left = true;
  if (k === 'ArrowRight' || k === 'd' || k === 'D') held.right = true;

  if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') {
    if (!held.jump) jumpEdge = true;
    held.jump = true;
    e.preventDefault();
  }

  if (k === 'r' || k === 'R') doRestart();
  if (k === 'p' || k === 'P' || k === 'Escape') togglePause();
  if (k === 'Enter' && state === 'menu') startSelect();
});

window.addEventListener('keyup', function (e) {
  var k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') held.left = false;
  if (k === 'ArrowRight' || k === 'd' || k === 'D') held.right = false;
  if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ')
    held.jump = false;
});

function doRestart() {
  if (state === 'play' && game) game.loopT = game.level.loopTime;
}

function togglePause() {
  if (state === 'play') {
    state = 'pause';
    releaseAll();
  } else if (state === 'pause') {
    state = 'play';
  }
}

/* ---------- TOQUE ---------- */
canvas.addEventListener('pointerdown', function (e) {
  e.preventDefault();

  if (window.AudioSys) {
    AudioSys.unlock();
    if (save.opts.music) AudioSys.startMusic();
  }

  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}

  var p = toV(e);

  if (state === 'play') {
    for (var b in BTN) {
      if (hit(BTN[b], p)) {
        if (b === 'pause') { togglePause(); return; }
        if (b === 'rst') { doRestart(); return; }

        ptrBtn[e.pointerId] = b;
        if (b === 'jump' && !held.jump) jumpEdge = true;
        held[b] = true;
        return;
      }
    }
  } else {
    handleMenu(p);
  }
}, { passive: false });

function endPtr(e) {
  var b = ptrBtn[e.pointerId];
  if (!b) return;

  delete ptrBtn[e.pointerId];

  var still = false;
  for (var k in ptrBtn) {
    if (ptrBtn[k] === b) still = true;
  }
  if (!still) held[b] = false;
}

canvas.addEventListener('pointerup', endPtr);
canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('lostpointercapture', endPtr);

/* ---------- MENUS ---------- */
var menuItems = [];

function setItems(list) { menuItems = list; }

function handleMenu(p) {
  for (var i = 0; i < menuItems.length; i++) {
    var it = menuItems[i];
    if (hit(it, p)) {
      it.fn();
      return;
    }
  }
}

function startSelect() { state = 'select'; }
function startPlay(i) { freshGame(i); state = 'play'; }
function quitMenu() { state = 'menu'; releaseAll(); }

/* ---------- EFEITOS GRÁFICOS ---------- */
function rr(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}

function roundRect(x, y, w, h, r, color) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function txt(s, x, y, size, col, align) {
  ctx.fillStyle = col;
  ctx.font = 'bold ' + size + 'px monospace';
  ctx.textAlign = align || 'center';
  ctx.fillText(s, x, y);
}

function glowRect(x, y, w, h, color, blur) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur || 15;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function line(x1, y1, x2, y2, color, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width || 1;
  ctx.stroke();
}

/* ---------- FUNDO FUTURISTA ---------- */
function drawBackground() {
  var gr = ctx.createLinearGradient(0, 0, 0, VH);
  gr.addColorStop(0, '#070b20');
  gr.addColorStop(0.55, '#101333');
  gr.addColorStop(1, '#160e30');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, VW, VH);

  // Estrelas
  for (var i = 0; i < 90; i++) {
    var sx = (i * 173 + 31) % VW;
    var sy = (i * 97 + 13) % VH;
    var pulse = 0.3 + Math.abs(Math.sin(time * 1.5 + i)) * 0.7;
    ctx.globalAlpha = pulse;
    rr(sx, sy, i % 5 === 0 ? 3 : 1.5, i % 5 === 0 ? 3 : 1.5,
      i % 3 === 0 ? '#70eaff' : '#a69cff');
  }
  ctx.globalAlpha = 1;

  // Linhas de circuito no fundo
  ctx.globalAlpha = 0.13;
  for (i = 0; i < 12; i++) {
    var yy = 100 + i * 39;
    line(0, yy, VW, yy, '#4e76c9', 1);
  }
  for (i = 0; i < 20; i++) {
    var xx = i * 52;
    line(xx, 0, xx, VH, '#4055a0', 1);
  }
  ctx.globalAlpha = 1;

  // Luz ambiente
  var pulse2 = 0.08 + Math.sin(time * 1.3) * 0.025;
  ctx.fillStyle = 'rgba(40,100,255,' + pulse2 + ')';
  ctx.fillRect(0, 0, VW, VH);
}

/* ---------- PLATAFORMAS ---------- */
function drawTile(x, y) {
  var g = ctx.createLinearGradient(x, y, x, y + TILE);
  g.addColorStop(0, '#34466d');
  g.addColorStop(0.12, '#202d50');
  g.addColorStop(1, '#111a36');

  ctx.fillStyle = g;
  ctx.fillRect(x, y, TILE, TILE);

  rr(x, y, TILE, 3, '#65cfff');
  rr(x, y + 4, TILE, 1, 'rgba(150,220,255,0.2)');
  rr(x + 3, y + 8, 2, 2, '#647ca8');
  rr(x + TILE - 5, y + 8, 2, 2, '#647ca8');

  ctx.strokeStyle = 'rgba(100,160,220,0.18)';
  ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
}

function drawPlatform(o) {
  ctx.save();
  ctx.shadowColor = '#35dfff';
  ctx.shadowBlur = 12;
  roundRect(o.x, o.y, o.w, o.h, 5, '#183d61');
  ctx.restore();

  rr(o.x + 3, o.y + 2, o.w - 6, 3, '#71efff');
  rr(o.x + 5, o.y + 7, o.w - 10, Math.max(2, o.h - 10), '#245174');

  for (var i = 0; i < o.w - 12; i += 18)
    rr(o.x + 6 + i, o.y + 10, 8, 2, '#3e9ab8');
}

/* ---------- PORTAS ---------- */
function drawDoor(d) {
  var open = game.groups[d.g] > 0;

  if (open) {
    ctx.save();
    ctx.globalAlpha = 0.25 + Math.sin(time * 5) * 0.1;
    ctx.shadowColor = '#42ffbd';
    ctx.shadowBlur = 22;
    rr(d.x, d.y, d.w, d.h, '#42ffbd');
    ctx.restore();

    line(d.x + d.w / 2, d.y, d.x + d.w / 2, d.y + d.h,
      '#70ffd4', 2);
    return;
  }

  ctx.save();
  ctx.shadowColor = '#b23cff';
  ctx.shadowBlur = 13;
  roundRect(d.x, d.y, d.w, d.h, 4, '#32194e');
  ctx.restore();

  rr(d.x + 3, d.y + 3, 3, d.h - 6, '#a84cff');
  rr(d.x + d.w - 6, d.y + 3, 3, d.h - 6, '#a84cff');

  for (var y = d.y + 8; y < d.y + d.h - 5; y += 16) {
    rr(d.x + 8, y, d.w - 16, 2, '#653c89');
  }

  glowRect(d.x + d.w / 2 - 2, d.y + 5, 4, 5, '#ed8aff', 7);
}

/* ---------- PERSONAGEM ---------- */
function drawFigure(e, col, alpha, moving, isPlayer) {
  var x = e.x, y = e.y;
  var bob = moving ? Math.sin(time * 13) * 1.5 : 0;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Aura
  ctx.shadowColor = col;
  ctx.shadowBlur = isPlayer ? 17 : 10;

  // Pernas
  roundRect(x + 2, y + e.h - 10 + bob, 6, 10, 2, col);
  roundRect(x + e.w - 8, y + e.h - 10 + bob, 6, 10, 2, col);

  // Corpo
  roundRect(x - 1, y + 8 + bob, e.w + 2, e.h - 14, 5,
    isPlayer ? '#243f78' : '#17647c');

  // Peitoral
  roundRect(x + 3, y + 13 + bob, e.w - 6, 9, 3,
    isPlayer ? '#4d8dce' : '#42c9dc');

  // Cabeça / capacete
  roundRect(x + 1, y - 3 + bob, e.w - 2, 16, 6,
    isPlayer ? '#d9f5ff' : '#9af7ff');

  // Visor
  roundRect(x + 3, y + 2 + bob, e.w - 6, 7, 3,
    isPlayer ? '#132d5a' : '#073c56');

  // Reflexo do visor
  rr(x + 6, y + 3 + bob, 4, 2, '#b8faff');

  // Luz no peito
  glowRect(x + e.w / 2 - 2, y + 17 + bob, 4, 4,
    isPlayer ? '#7affed' : '#a6ffff', 8);

  ctx.restore();
}

/* ---------- CHAVE ---------- */
function drawKey(k) {
  var bob = Math.sin(time * 4) * 4;
  var x = k.x, y = k.y + bob;

  ctx.save();
  ctx.shadowColor = '#ffd75e';
  ctx.shadowBlur = 17;

  ctx.strokeStyle = '#ffe27a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x + 6, y + 6, 6, 0, Math.PI * 2);
  ctx.stroke();

  rr(x + 11, y + 4, 13, 4, '#ffe27a');
  rr(x + 19, y + 7, 4, 6, '#ffe27a');
  ctx.restore();
}

/* ---------- SAÍDA ---------- */
function drawExit(ex, locked) {
  var pulse = 0.65 + Math.sin(time * 4) * 0.2;
  var color = locked ? '#ff526f' : '#45ffd0';

  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.shadowColor = color;
  ctx.shadowBlur = 25;
  roundRect(ex.x - 4, ex.y - 4, ex.w + 8, ex.h + 8, 10,
    locked ? '#542139' : '#126c63');
  ctx.restore();

  roundRect(ex.x, ex.y, ex.w, ex.h, 8, '#17294b');

  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 17;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  roundRect(ex.x + 5, ex.y + 5, ex.w - 10, ex.h - 10, 6, 'rgba(0,0,0,0)');
  ctx.stroke();
  ctx.restore();

  // Portal interior
  var pg = ctx.createLinearGradient(ex.x, ex.y, ex.x + ex.w, ex.y);
  pg.addColorStop(0, 'rgba(50,255,210,0.08)');
  pg.addColorStop(0.5, locked ? 'rgba(255,60,100,0.45)' : 'rgba(50,255,210,0.5)');
  pg.addColorStop(1, 'rgba(50,255,210,0.08)');
  roundRect(ex.x + 10, ex.y + 10, ex.w - 20, ex.h - 20, 5, pg);

  txt(locked ? '×' : '➜', ex.x + ex.w / 2,
    ex.y + ex.h / 2 + 10, 28, color);
}

/* ---------- NÍVEL ---------- */
function drawLevel() {
  var L = game.level, i;
  drawBackground();

  // Blocos
  for (var r = 0; r < Core.H; r++) {
    for (var c = 0; c < Core.W; c++) {
      if (L.grid[r][c] === 1) drawTile(c * TILE, r * TILE);
    }
  }

  // Plataformas de sentido único
  L.oneways.forEach(function (o) {
    drawPlatform(o);
  });

  // Plataformas móveis
  L.movers.forEach(function (m) {
    drawPlatform(m);
    glowRect(m.x + 8, m.y + 3, Math.max(5, m.w - 16), 2,
      '#69eaff', 7);
  });

  // Portas
  L.doors.forEach(drawDoor);

  // Placas
  L.plates.forEach(function (p) {
    var col = p.pressed ? '#55ffbd' : '#ffd35c';
    ctx.save();
    ctx.shadowColor = col;
    ctx.shadowBlur = p.pressed ? 18 : 8;
    roundRect(p.x - 2, p.y + 3, p.w + 4, 6, 3, '#25324f');
    roundRect(p.x, p.y, p.w, p.pressed ? 4 : 8, 3, col);
    ctx.restore();

    rr(p.x + 4, p.y + 2, p.w - 8, 2, '#fff0a0');
  });

  // Interruptores
  (L.switches || []).forEach(function (s) {
    var active = game.groups[s.g] > 0;
    var col = active ? '#57ffd0' : '#b56aff';

    ctx.save();
    ctx.shadowColor = col;
    ctx.shadowBlur = 12;
    roundRect(s.x, s.y, s.w, s.h, 5, '#202c50');
    roundRect(s.x + 4, s.y + 5, s.w - 8, s.h - 10, 3, col);
    ctx.restore();

    rr(s.x + 8, s.y + 9, 3, 3, '#fff');
  });

  // Lasers
  L.lasers.forEach(function (lz) {
    var off = game.groups[lz.g] > 0;

    if (!off) {
      ctx.save();
      ctx.shadowColor = '#ff315f';
      ctx.shadowBlur = 18;
      rr(lz.x, lz.y, lz.w, lz.h, '#ff315f');
      ctx.restore();

      ctx.globalAlpha = 0.3;
      rr(lz.x - 4, lz.y - 4, lz.w + 8, lz.h + 8, '#ff315f');
      ctx.globalAlpha = 1;
      rr(lz.x, lz.y, lz.w, lz.h, '#ff9bac');
    } else {
      ctx.globalAlpha = 0.18;
      rr(lz.x, lz.y, lz.w, lz.h, '#ff315f');
      ctx.globalAlpha = 1;
    }

    roundRect(lz.x - 5, lz.y + lz.h / 2 - 7, 10, 14, 3, '#687a9c');
  });

  // Chave
  if (L.key && !L.key.got) drawKey(L.key);

  // Colecionáveis
  L.orbs.forEach(function (o) {
    if (o.got) return;

    var bob = Math.sin(time * 4 + o.x) * 3;
    ctx.save();
    ctx.shadowColor = '#b66aff';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#c99aff';
    ctx.beginPath();
    ctx.arc(o.x + 8, o.y + 8 + bob, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#fff';
    ctx.fillRect(o.x + 6, o.y + 4 + bob, 3, 3);
  });

  // Saída
  drawExit(L.exit, L.hasKey && !game.keyGot);

  // Ecos
  game.ghosts.forEach(function (gh) {
    drawFigure(gh.ent, '#54eaff', 0.52,
      Math.abs(gh.ent.vx) > 0.3, false);
  });

  // Jogador
  drawFigure(game.player, '#ff7ad9', 1,
    Math.abs(game.player.vx) > 0.3 || !game.player.onGround, true);

  // Efeito de reinício temporal
  if (ring) {
    ctx.globalAlpha = 1 - ring.t / 0.8;
    ctx.strokeStyle = '#55eaff';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#55eaff';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.t * 500, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  if (flash > 0) {
    ctx.globalAlpha = flash * 0.4;
    rr(0, 0, VW, VH, flashCol);
    ctx.globalAlpha = 1;
  }

  drawHUD();
  drawTouch();
}

/* ---------- HUD ---------- */
function drawHUD() {
  var L = game.level;
  var guide = GUIDES[levelIdx] || ['CHEGA À SAÍDA', L.hint || 'Explora a sala.'];

  // Painel superior
  rr(0, 0, VW, 44, 'rgba(4,8,25,0.92)');
  rr(0, 43, VW, 2, '#35cbea');

  txt('TIME LOOP', 14, 17, 10, '#5deaff', 'left');
  txt('N' + (levelIdx + 1) + '  ' + L.name,
    14, 35, 17, '#e5f6ff', 'left');

  var pct = Math.max(0, 1 - game.loopT / L.loopTime);

  rr(VW / 2 - 150, 13, 300, 10, '#182443');
  roundRect(VW / 2 - 150, 13, 300 * pct, 10, 5,
    pct < 0.25 ? '#ff456b' : '#42dfff');

  txt(game.loopT.toFixed(1) + 's', VW / 2, 37, 14,
    pct < 0.25 ? '#ff7890' : '#d8f8ff');

  var hx = VW - 260;
  txt('ECOS ' + game.ghosts.length, hx, 28, 15, '#5deaff');
  txt('CEL ' + game.orbsGot + '/' + L.orbs.length,
    hx + 105, 28, 14, '#c69aff');

  if (L.hasKey) {
    txt(game.keyGot ? 'CHAVE OK' : 'SEM CHAVE',
      hx - 115, 28, 12, game.keyGot ? '#55ffc3' : '#ff7890');
  }

  // Objetivo
  ctx.save();
  ctx.shadowColor = '#35cbea';
  ctx.shadowBlur = 12;
  roundRect(90, 52, VW - 180, 58, 9, 'rgba(8,15,42,0.94)');
  ctx.restore();

  ctx.strokeStyle = 'rgba(75,210,255,0.5)';
  ctx.strokeRect(90.5, 52.5, VW - 181, 57);

  txt(guide[0], VW / 2, 76, 17, '#69eaff');
  txt(guide[1], VW / 2, 98, 13, '#d9e7ff');

  // Pausa
  ctx.save();
  ctx.shadowColor = '#6bdfff';
  ctx.shadowBlur = 10;
  roundRect(BTN.pause.x, BTN.pause.y, BTN.pause.w, BTN.pause.h,
    7, '#1b3156');
  ctx.restore();

  txt('Ⅱ', BTN.pause.x + 28, BTN.pause.y + 27, 18, '#e5faff');
}

/* ---------- CONTROLADORES TÁTEIS ---------- */
function drawTouch() {
  if (!('ontouchstart' in window) && !navigator.maxTouchPoints) return;

  function b(bt, label, col) {
    var active = held[bt];
    ctx.save();
    ctx.globalAlpha = active ? 0.7 : 0.38;
    ctx.shadowColor = col || '#55dcff';
    ctx.shadowBlur = active ? 15 : 5;
    roundRect(BTN[bt].x, BTN[bt].y, BTN[bt].w, BTN[bt].h, 18,
      active ? '#276c91' : '#172c50');
    ctx.strokeStyle = col || '#75dfff';
    ctx.lineWidth = 2;
    ctx.strokeRect(BTN[bt].x + 1, BTN[bt].y + 1,
      BTN[bt].w - 2, BTN[bt].h - 2);
    ctx.restore();

    txt(label, BTN[bt].x + BTN[bt].w / 2,
      BTN[bt].y + BTN[bt].h / 2 + 9, 28, col || '#eaffff');
  }

  b('left', '◀');
  b('right', '▶');
  b('jump', '↑', '#65ffd0');

  ctx.save();
  ctx.globalAlpha = 0.45;
  roundRect(BTN.rst.x, BTN.rst.y, BTN.rst.w, BTN.rst.h,
    12, '#292b52');
  ctx.restore();

  txt('↻', BTN.rst.x + BTN.rst.w / 2,
    BTN.rst.y + BTN.rst.h / 2 + 9, 27, '#ffd36b');
}

/* ---------- MENUS ---------- */
function drawMenuBG() {
  drawBackground();

  // Elementos decorativos futuristas
  ctx.save();
  ctx.globalAlpha = 0.25;

  for (var i = 0; i < 8; i++) {
    var x = ((time * 18 + i * 160) % (VW + 200)) - 100;
    var y = 110 + (i % 4) * 105;
    ctx.strokeStyle = '#36dfff';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 65, 65);
    line(x, y + 32, x + 65, y + 32, '#36dfff', 1);
  }

  ctx.restore();
}

function button(label, x, y, w, h, fn, disabled) {
  ctx.save();

  if (!disabled) {
    ctx.shadowColor = '#36dfff';
    ctx.shadowBlur = 12;
  }

  roundRect(x, y, w, h, 9, disabled ? '#18213a' : '#20375d');
  ctx.restore();

  roundRect(x + 3, y + 3, w - 6, 4, 2,
    disabled ? '#38405a' : '#56dfff');

  ctx.strokeStyle = disabled ? '#39425b' : '#5bdbff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

  txt(label, x + w / 2, y + h / 2 + 8,
    21, disabled ? '#65708a' : '#e8faff');

  if (!disabled) {
    setItems(menuItems.concat([{ x:x, y:y, w:w, h:h, fn:fn }]));
  }
}

function drawTitle() {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 68px monospace';
  ctx.shadowColor = '#39dfff';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#b5f8ff';
  ctx.fillText('TIME LOOP', VW / 2, 175);
  ctx.restore();

  txt('O TEMPO É A TUA ARMA', VW / 2, 211, 16, '#9d9cff');
}

/* ---------- LOOP PRINCIPAL ---------- */
function frame(now) {
  requestAnimationFrame(frame);

  if (!last) last = now;
  var dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  time += dt;

  if (state === 'play' && game) {
    acc += dt;

    while (acc >= Core.TICK) {
      acc -= Core.TICK;

      var inp = {
        left: held.left,
        right: held.right,
        jumpHeld: held.jump,
        jumpPressed: jumpEdge
      };

      jumpEdge = false;
      var ev = Core.stepGame(game, inp);

      if (window.AudioSys) {
        if (ev.keyGot) AudioSys.sfx('key');

        if (ev.died) AudioSys.sfx('death');

        if (ev.loopReset) AudioSys.sfx('reset');

        if (ev.win) AudioSys.sfx('win');
      }

      if (ev.died) {
        flash = 1;
        flashCol = '#ff335f';
      }

      if (ev.loopReset) {
        flash = 1;
        flashCol = '#55eaff';

        ring = {
          x: game.level.spawn.x + 10,
          y: game.level.spawn.y + 14,
          t: 0
        };

        stats.loops = game.loopIndex;
      }

      if (ev.win) {
        state = 'win';
        releaseAll();

        save.unlocked = Math.max(
          save.unlocked,
          Math.min(LEVELS.length, levelIdx + 2)
        );

        persist();
      }
    }

    if (flash > 0) flash = Math.max(0, flash - dt * 2.2);

    if (ring) {
      ring.t += dt;
      if (ring.t > 0.8) ring = null;
    }
  }

  render();
}

/* ---------- RENDER ---------- */
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);

  setItems([]);

  if (state === 'play' || state === 'pause' || state === 'win') {
    drawLevel();
  }

  if (state === 'menu') {
    drawMenuBG();
    drawTitle();

    txt('COOPERA COM AS TUAS VERSÕES ANTERIORES',
      VW / 2, 245, 16, '#c2d7ff');

    button('JOGAR', VW / 2 - 120, 285, 240, 56,
      startSelect, false);

    button('CONTINUAR  N' +
      Math.min(save.unlocked, LEVELS.length),
      VW / 2 - 120, 355, 240, 56,
      function () {
        startPlay(Math.min(save.unlocked, LEVELS.length) - 1);
      }, save.unlocked <= 1);

    button('OPÇÕES', VW / 2 - 120, 425, 240, 56,
      function () { state = 'options'; }, false);

    button('CRÉDITOS', VW / 2 - 120, 495, 240, 45,
      function () { state = 'credits'; }, false);

  } else if (state === 'select') {
    drawMenuBG();
    txt('SELECIONA UMA SALA', VW / 2, 65, 34, '#d9f8ff');
    txt('SALAS DESBLOQUEADAS: ' +
      Math.min(save.unlocked, LEVELS.length) + '/' + LEVELS.length,
      VW / 2, 91, 13, '#82c9e8');

    for (var i = 0; i < LEVELS.length; i++) {
      var cx = 90 + (i % 5) * 170;
      var cy = 120 + Math.floor(i / 5) * 95;
      var locked = i + 1 > save.unlocked;

      (function (idx, isLocked, x, y) {
        button(isLocked ? 'LOCK' : 'SALA ' + (idx + 1),
          x, y, 130, 70,
          function () {
            if (!isLocked) startPlay(idx);
          }, isLocked);
      })(i, locked, cx, cy);
    }

    button('VOLTAR', 20, VH - 70, 150, 50, quitMenu, false);

  } else if (state === 'options') {
    drawMenuBG();
    txt('CONFIGURAÇÕES', VW / 2, 130, 38, '#d9f8ff');

    button('SOM: ' + (save.opts.sound ? 'ON' : 'OFF'),
      VW / 2 - 150, 200, 300, 56,
      function () {
        save.opts.sound = !save.opts.sound;
        persist();
      }, false);

    button('MÚSICA: ' + (save.opts.music ? 'ON' : 'OFF'),
      VW / 2 - 150, 270, 300, 56,
      function () {
        save.opts.music = !save.opts.music;
        persist();

        if (window.AudioSys) {
          if (save.opts.music) AudioSys.startMusic();
          else AudioSys.stopMusic();
        }
      }, false);

    button('REINICIAR PROGRESSO',
      VW / 2 - 150, 340, 300, 56,
      function () {
        save.unlocked = 1;
        persist();
      }, false);

    button('VOLTAR', VW / 2 - 150, 430, 300, 56,
      quitMenu, false);

  } else if (state === 'credits') {
    drawMenuBG();
    txt('CRÉDITOS', VW / 2, 130, 42, '#d9f8ff');
    txt('TIME LOOP', VW / 2, 215, 25, '#65eaff');
    txt('Um jogo de plataformas e puzzles temporais',
      VW / 2, 255, 17, '#c2d7ff');
    txt('Canvas 2D • JavaScript • Pixel art procedural',
      VW / 2, 295, 15, '#8e9dc5');
    txt('Obrigado por jogar!', VW / 2, 350, 19, '#68ffd3');

    button('VOLTAR', VW / 2 - 150, 430, 300, 56,
      quitMenu, false);

  } else if (state === 'pause') {
    ctx.fillStyle = 'rgba(3,5,20,0.78)';
    ctx.fillRect(0, 0, VW, VH);

    txt('JOGO EM PAUSA', VW / 2, 160, 42, '#b8f8ff');

    button('CONTINUAR', VW / 2 - 150, 220, 300, 56,
      togglePause, false);

    button('REINICIAR SALA', VW / 2 - 150, 290, 300, 56,
      function () {
        freshGame(levelIdx);
        state = 'play';
      }, false);

    button('MENU PRINCIPAL', VW / 2 - 150, 360, 300, 56,
      quitMenu, false);

  } else if (state === 'win') {
    ctx.fillStyle = 'rgba(0,15,30,0.78)';
    ctx.fillRect(0, 0, VW, VH);

    txt('SALA CONCLUÍDA', VW / 2, 160, 43, '#55ffd0');

    txt('SALA ' + (levelIdx + 1) + ' — ' + game.level.name,
      VW / 2, 205, 18, '#dffaff');

    txt('CICLOS: ' + stats.loops +
      '     ECOS: ' + game.ghosts.length +
      '     CÉLULAS: ' + game.orbsGot + '/' + game.level.orbs.length,
      VW / 2, 245, 16, '#b8d5ee');

    if (levelIdx + 1 < LEVELS.length) {
      button('PRÓXIMA SALA', VW / 2 - 150, 300, 300, 56,
        function () { startPlay(levelIdx + 1); }, false);
    } else {
      txt('ESCAPASTE DA INSTALAÇÃO!', VW / 2, 330, 23, '#ffd66b');
    }

    button('REPETIR', VW / 2 - 150, 380, 300, 56,
      function () {
        freshGame(levelIdx);
        state = 'play';
      }, false);

    button('MENU', VW / 2 - 150, 450, 300, 56,
      quitMenu, false);
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

requestAnimationFrame(frame);

})();
