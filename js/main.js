
/* TIME LOOP - main.js
   HYBRID SCI-FI VISUAL EDITION
   Visual procedural detalhado: cenário, robô, iluminação,
   partículas, hologramas, mecanismos e interface.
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
var particles = [];
var ambientParticles = [];
var shake = 0;
var scenePulse = 0;

function freshGame(i) {
  levelIdx = i;
  game = Core.createGame(
    Core.buildLevel(JSON.parse(JSON.stringify(LEVELS[i])))
  );
  acc = 0;
  stats.loops = 0;
  flash = 0;
  ring = null;
  shake = 0;
  particles = [];
  releaseAll();
  seedParticles();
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

  if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ' || k === 's' || k === 'S') {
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
  if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ' || k === 's' || k === 'S')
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

/* ---------- FERRAMENTAS DE DESENHO ---------- */
function rr(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}

function roundRect(x, y, w, h, r, color) {
  if (w <= 0 || h <= 0) return;
  r = Math.max(0, Math.min(r, w / 2, h / 2));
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

function strokeRound(x, y, w, h, r, color, width) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.strokeStyle = color;
  ctx.lineWidth = width || 1;
  ctx.stroke();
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

function circle(x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function gradient(x, y, w, h, stops, horizontal) {
  var g = horizontal ?
    ctx.createLinearGradient(x, y, x + w, y) :
    ctx.createLinearGradient(x, y, x, y + h);
  for (var i = 0; i < stops.length; i++)
    g.addColorStop(stops[i][0], stops[i][1]);
  return g;
}

/* ---------- PARTÍCULAS ---------- */
function seedParticles() {
  ambientParticles = [];
  for (var i = 0; i < 65; i++) {
    ambientParticles.push({
      x: (i * 197 + 31) % VW,
      y: (i * 113 + 17) % VH,
      s: 0.7 + (i % 4) * 0.45,
      v: 5 + (i % 6) * 3,
      a: 0.15 + (i % 5) * 0.08,
      phase: i * 1.7
    });
  }
}

function addParticles(x, y, color, count, power) {
  for (var i = 0; i < count; i++) {
    var a = Math.random() * Math.PI * 2;
    var v = (0.5 + Math.random()) * (power || 2);
    particles.push({
      x: x, y: y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.35 + Math.random() * 0.55,
      max: 0.9,
      size: 1 + Math.random() * 3,
      color: color
    });
  }
  if (particles.length > 240) particles.splice(0, particles.length - 240);
}

function updateEffects(dt) {
  for (var i = particles.length - 1; i >= 0; i--) {
    var p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.97;
    p.vy *= 0.97;
    p.vy -= 0.015;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  for (i = 0; i < ambientParticles.length; i++) {
    var a = ambientParticles[i];
    a.y -= a.v * dt;
    a.x += Math.sin(time + a.phase) * 4 * dt;
    if (a.y < -5) {
      a.y = VH + 5;
      a.x = (i * 197 + time * 13) % VW;
    }
  }

  shake = Math.max(0, shake - dt * 18);
  scenePulse += dt;
}

function drawParticles() {
  for (var i = 0; i < ambientParticles.length; i++) {
    var p = ambientParticles[i];
    ctx.globalAlpha = p.a * (0.6 + Math.sin(time * 2 + p.phase) * 0.4);
    circle(p.x, p.y, p.s, i % 3 ? '#80dfff' : '#c5a5ff');
  }
  ctx.globalAlpha = 1;

  for (i = 0; i < particles.length; i++) {
    p = particles[i];
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 9;
    circle(p.x, p.y, p.size, p.color);
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

/* ---------- FUNDO COM PROFUNDIDADE ---------- */
function drawBackground() {
  var gr = gradient(0, 0, VW, VH, [
    [0, '#050918'],
    [0.42, '#10172f'],
    [1, '#1b1034']
  ]);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, VW, VH);

  // Luz atmosférica
  var glow = ctx.createRadialGradient(VW * 0.52, VH * 0.48, 20,
    VW * 0.52, VH * 0.48, 560);
  glow.addColorStop(0, 'rgba(42,91,170,0.19)');
  glow.addColorStop(0.55, 'rgba(40,39,110,0.08)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VW, VH);

  // Silhuetas de edifícios distantes
  for (var i = 0; i < 18; i++) {
    var bw = 35 + (i * 19) % 70;
    var bh = 85 + (i * 43) % 190;
    var bx = i * 59 - 15;
    var by = VH - bh - 20;
    rr(bx, by, bw, bh, '#0b1530');
    rr(bx + 5, by + 8, bw - 10, 2, '#1b3c64');

    for (var wy = by + 18; wy < VH - 35; wy += 19) {
      for (var wx = bx + 8; wx < bx + bw - 6; wx += 15) {
        if ((wx + wy + i) % 3 > 0) {
          ctx.globalAlpha = 0.2 + Math.abs(Math.sin(time + wx)) * 0.2;
          rr(wx, wy, 4, 7, i % 2 ? '#36bce7' : '#a05dff');
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // Colunas e estruturas técnicas
  for (i = 0; i < 8; i++) {
    var px = i * 145 - 20;
    ctx.globalAlpha = 0.35;
    rr(px, 55, 7, 330, '#1b3157');
    rr(px + 8, 55, 2, 330, '#39749c');
    rr(px - 8, 80, 23, 3, '#4adfff');
    ctx.globalAlpha = 1;
  }

  // Grelha holográfica
  ctx.save();
  ctx.globalAlpha = 0.09;
  for (i = 0; i < 22; i++)
    line(i * 48, 0, i * 48, VH, '#65aaff', 1);
  for (i = 0; i < 14; i++)
    line(0, i * 42, VW, i * 42, '#65aaff', 1);
  ctx.restore();

  // Linhas de circuito
  ctx.save();
  ctx.globalAlpha = 0.16;
  for (i = 0; i < 9; i++) {
    var yy = 90 + i * 48;
    line(0, yy, 70 + (i % 3) * 30, yy, '#4c9fdd', 1);
    line(70 + (i % 3) * 30, yy, 95 + (i % 3) * 30, yy + 20, '#4c9fdd', 1);
    line(95 + (i % 3) * 30, yy + 20, 190, yy + 20, '#4c9fdd', 1);
  }
  ctx.restore();

  drawParticles();

  // Vinheta cinematográfica
  var v = ctx.createRadialGradient(VW / 2, VH / 2, 180,
    VW / 2, VH / 2, 680);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,8,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VW, VH);
}

/* ---------- DETALHES METÁLICOS ---------- */
function metalPanel(x, y, w, h, accent) {
  var g = gradient(x, y, w, h, [
    [0, '#435574'],
    [0.15, '#243653'],
    [0.55, '#17243e'],
    [1, '#0b1429']
  ]);
  roundRect(x, y, w, h, 4, g);
  strokeRound(x + 0.5, y + 0.5, w - 1, h - 1, 4,
    'rgba(155,205,255,0.24)', 1);

  rr(x + 5, y + 4, Math.max(2, w - 10), 1, 'rgba(255,255,255,0.2)');
  rr(x + 5, y + h - 5, Math.max(2, w - 10), 1, 'rgba(0,0,0,0.45)');

  circle(x + 6, y + 6, 1.5, '#a4bad2');
  circle(x + w - 6, y + 6, 1.5, '#a4bad2');
  circle(x + 6, y + h - 6, 1.5, '#526b8b');
  circle(x + w - 6, y + h - 6, 1.5, '#526b8b');

  if (accent) {
    glowRect(x + 4, y + 2, w - 8, 2, accent, 5);
  }
}

/* ---------- BLOCOS ---------- */
function drawTile(x, y) {
  var g = gradient(x, y, TILE, TILE, [
    [0, '#425875'],
    [0.12, '#293d5d'],
    [0.48, '#1b2b48'],
    [1, '#0c162b']
  ]);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, TILE, TILE);

  rr(x, y, TILE, 3, '#66dfff');
  rr(x + 2, y + 4, TILE - 4, 1, 'rgba(205,240,255,0.25)');
  rr(x + 4, y + 9, TILE - 8, 1, 'rgba(0,0,0,0.35)');

  // Placas individuais
  ctx.strokeStyle = 'rgba(112,164,215,0.19)';
  ctx.strokeRect(x + 3.5, y + 5.5, TILE - 7, TILE - 9);

  // Parafusos
  circle(x + 5, y + 7, 1.5, '#9bb3d0');
  circle(x + TILE - 5, y + 7, 1.5, '#9bb3d0');
  circle(x + 5, y + TILE - 6, 1.5, '#627b9d');
  circle(x + TILE - 5, y + TILE - 6, 1.5, '#627b9d');

  // Ranhuras
  for (var i = 0; i < 3; i++)
    rr(x + 9 + i * 6, y + 15, 3, 1, 'rgba(105,190,230,0.25)');

  // Reflexo superior
  rr(x + 1, y + 1, TILE - 2, 1, 'rgba(255,255,255,0.2)');
}

function drawPlatform(o) {
  ctx.save();
  ctx.shadowColor = '#35dfff';
  ctx.shadowBlur = 13;
  metalPanel(o.x, o.y, o.w, o.h, '#55dfff');
  ctx.restore();

  rr(o.x + 4, o.y + 3, o.w - 8, 2, '#85f4ff');
  rr(o.x + 6, o.y + 8, o.w - 12, Math.max(2, o.h - 11), '#25496b');

  for (var i = 0; i < o.w - 15; i += 22) {
    rr(o.x + 9 + i, o.y + 10, 9, 2, '#4aa9c9');
    rr(o.x + 9 + i, o.y + 14, 4, 1, '#1b304d');
  }

  // Luzes de estado
  for (i = 8; i < o.w - 8; i += 34) {
    ctx.globalAlpha = 0.6 + Math.sin(time * 4 + i) * 0.3;
    circle(o.x + i, o.y + o.h - 3, 1.5, '#8ef8ff');
  }
  ctx.globalAlpha = 1;
}

/* ---------- PORTAS DE ENERGIA ---------- */
function drawDoor(d) {
  var open = game.groups[d.g] > 0;

  if (open) {
    ctx.save();
    ctx.globalAlpha = 0.17 + Math.sin(time * 5) * 0.06;
    ctx.shadowColor = '#42ffbd';
    ctx.shadowBlur = 24;
    roundRect(d.x, d.y, d.w, d.h, 5, '#42ffbd');
    ctx.restore();

    for (var i = 0; i < 5; i++) {
      var yy = d.y + ((time * 55 + i * 17) % Math.max(1, d.h));
      ctx.globalAlpha = 0.35;
      rr(d.x + 5, yy, d.w - 10, 2, '#75ffd8');
    }
    ctx.globalAlpha = 1;
    line(d.x, d.y, d.x, d.y + d.h, '#6dffd3', 2);
    line(d.x + d.w, d.y, d.x + d.w, d.y + d.h, '#6dffd3', 2);
    return;
  }

  ctx.save();
  ctx.shadowColor = '#b23cff';
  ctx.shadowBlur = 16;
  metalPanel(d.x, d.y, d.w, d.h, '#b84cff');
  ctx.restore();

  rr(d.x + 4, d.y + 4, 3, d.h - 8, '#b34cff');
  rr(d.x + d.w - 7, d.y + 4, 3, d.h - 8, '#b34cff');

  for (var y = d.y + 10; y < d.y + d.h - 5; y += 16) {
    rr(d.x + 9, y, d.w - 18, 2, '#68418c');
    rr(d.x + 9, y + 3, d.w - 18, 1, 'rgba(210,140,255,0.18)');
  }

  var scan = d.y + ((time * 45) % Math.max(1, d.h));
  glowRect(d.x + 5, scan, d.w - 10, 2, '#e58aff', 9);

  circle(d.x + d.w / 2, d.y + 8, 3, '#ff9cff');
}

/* ---------- PLACAS E INTERRUPTORES ---------- */
function drawPlate(p) {
  var col = p.pressed ? '#55ffbd' : '#ffd35c';
  ctx.save();
  ctx.shadowColor = col;
  ctx.shadowBlur = p.pressed ? 20 : 10;
  metalPanel(p.x - 3, p.y + 3, p.w + 6, 9, null);
  roundRect(p.x, p.y, p.w, p.pressed ? 4 : 7, 3, col);
  ctx.restore();

  rr(p.x + 4, p.y + 1, p.w - 8, 1, '#fff5bd');
  for (var i = 0; i < p.w - 8; i += 10)
    circle(p.x + 5 + i, p.y + 5, 1, p.pressed ? '#caffeb' : '#a67c2e');
}

function drawSwitch(s) {
  var active = game.groups[s.g] > 0;
  var col = active ? '#57ffd0' : '#b56aff';

  ctx.save();
  ctx.shadowColor = col;
  ctx.shadowBlur = 15;
  metalPanel(s.x, s.y, s.w, s.h, col);
  roundRect(s.x + 4, s.y + 5, s.w - 8, s.h - 10, 3,
    active ? '#35b99a' : '#613b88');
  ctx.restore();

  // Botão central
  var pulse = 0.75 + Math.sin(time * 5) * 0.2;
  ctx.globalAlpha = pulse;
  circle(s.x + s.w / 2, s.y + s.h / 2, Math.min(s.w, s.h) * 0.2, col);
  ctx.globalAlpha = 1;

  line(s.x + 7, s.y + 7, s.x + s.w - 7, s.y + s.h - 7,
    'rgba(255,255,255,0.3)', 1);
}

/* ---------- LASERS ---------- */
function drawLaser(lz) {
  var off = game.groups[lz.g] > 0;

  // Emissores
  metalPanel(lz.x - 6, lz.y + lz.h / 2 - 8, 12, 16, '#6f8cae');
  metalPanel(lz.x + lz.w - 6, lz.y + lz.h / 2 - 8, 12, 16, '#6f8cae');

  if (!off) {
    ctx.save();
    ctx.shadowColor = '#ff315f';
    ctx.shadowBlur = 20;
    rr(lz.x, lz.y, lz.w, lz.h, '#ff315f');
    ctx.restore();

    ctx.globalAlpha = 0.22;
    rr(lz.x - 3, lz.y - 4, lz.w + 6, lz.h + 8, '#ff315f');
    ctx.globalAlpha = 1;
    rr(lz.x, lz.y, lz.w, lz.h, '#ffb2c0');

    if (Math.random() < 0.08)
      addParticles(lz.x + Math.random() * lz.w, lz.y, '#ff6a92', 2, 1);
  } else {
    ctx.globalAlpha = 0.12;
    rr(lz.x, lz.y, lz.w, lz.h, '#ff315f');
    ctx.globalAlpha = 1;
  }
}

/* ---------- PERSONAGEM DETALHADA ---------- */
function drawFigure(e, col, alpha, moving, isPlayer) {
  var x = e.x, y = e.y;
  var speed = Math.abs(e.vx || 0);
  var walk = moving ? Math.sin(time * 15) * Math.min(3, speed) : 0;
  var bob = moving && e.onGround ? Math.abs(Math.sin(time * 15)) * 1.4 : 0;
  var facing = e.vx < -0.1 ? -1 : 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + e.w / 2, y + e.h / 2);
  ctx.scale(facing, 1);
  ctx.translate(-e.w / 2, -e.h / 2 + bob);

  // Sombra no chão
  if (isPlayer && e.onGround) {
    ctx.save();
    ctx.globalAlpha *= 0.3;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(e.w / 2, e.h + 2, e.w * 0.75, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Aura
  ctx.save();
  ctx.shadowColor = col;
  ctx.shadowBlur = isPlayer ? 20 : 12;
  circle(e.w / 2, e.h / 2, 15, isPlayer ? 'rgba(40,150,255,0.12)' : 'rgba(50,240,255,0.12)');
  ctx.restore();

  // Mochila / módulo traseiro
  metalPanel(-3, 10, 7, 13, isPlayer ? '#54dfff' : '#57f5ff');
  rr(-1, 13, 3, 7, '#132e4b');

  // Pernas articuladas
  var legA = moving ? walk : 0;
  metalPanel(3 + legA, e.h - 12, 6, 12, '#4bb9e7');
  metalPanel(e.w - 9 - legA, e.h - 12, 6, 12, '#4bb9e7');
  rr(2 + legA, e.h - 3, 8, 3, '#a9d8e8');
  rr(e.w - 10 - legA, e.h - 3, 8, 3, '#a9d8e8');

  // Articulações das pernas
  circle(6 + legA, e.h - 11, 2, '#a5efff');
  circle(e.w - 6 - legA, e.h - 11, 2, '#a5efff');

  // Corpo blindado
  var body = gradient(0, 7, e.w, e.h - 13, [
    [0, isPlayer ? '#8bb8d7' : '#68d4dc'],
    [0.25, isPlayer ? '#355d8c' : '#267b8b'],
    [0.7, isPlayer ? '#1a3459' : '#15516a'],
    [1, '#101d38']
  ]);
  roundRect(0, 8, e.w, e.h - 14, 5, body);
  strokeRound(0.5, 8.5, e.w - 1, e.h - 15, 5,
    'rgba(195,240,255,0.55)', 1);

  // Ombros e braços
  metalPanel(-2, 10, 5, 10, '#63d8f4');
  metalPanel(e.w - 3, 10, 5, 10, '#63d8f4');
  roundRect(-1, 18, 5, 8, 2, '#294b70');
  roundRect(e.w - 4, 18, 5, 8, 2, '#294b70');

  // Peitoral luminoso
  roundRect(3, 13, e.w - 6, 9, 3, '#315e91');
  strokeRound(3.5, 13.5, e.w - 7, 8, 3,
    'rgba(150,225,255,0.5)', 1);
  glowRect(e.w / 2 - 2, 16, 4, 4,
    isPlayer ? '#80fff0' : '#a9ffff', 10);

  // Linhas técnicas do peito
  rr(5, 15, 3, 1, '#8fdcff');
  rr(e.w - 8, 15, 3, 1, '#8fdcff');
  rr(5, 19, 3, 1, '#477ca9');
  rr(e.w - 8, 19, 3, 1, '#477ca9');

  // Capacete
  var helmet = gradient(0, -3, e.w, 17, [
    [0, '#f0ffff'],
    [0.3, '#9ed9ef'],
    [0.65, '#4b83ad'],
    [1, '#1c3457']
  ]);
  roundRect(1, -3, e.w - 2, 17, 6, helmet);
  strokeRound(1.5, -2.5, e.w - 3, 16, 5,
    'rgba(230,255,255,0.7)', 1);

  // Visor
  roundRect(3, 2, e.w - 6, 7, 3, '#06172d');
  ctx.save();
  ctx.shadowColor = isPlayer ? '#5df5ff' : '#9dffff';
  ctx.shadowBlur = 10;
  rr(5, 4, e.w - 10, 2, isPlayer ? '#73faff' : '#b0ffff');
  ctx.restore();
  rr(6, 3, 3, 1, '#fff');

  // Antena
  line(e.w - 5, -3, e.w - 2, -8, '#8edfff', 1.5);
  circle(e.w - 2, -8, 1.8, '#69f5ff');

  // Pequenas luzes laterais
  circle(2, 11, 1.4, '#73faff');
  circle(e.w - 2, 11, 1.4, '#73faff');

  ctx.restore();
}

/* ---------- CHAVE ---------- */
function drawKey(k) {
  var bob = Math.sin(time * 4) * 4;
  var x = k.x, y = k.y + bob;

  ctx.save();
  ctx.translate(x + 12, y + 10);
  ctx.rotate(Math.sin(time * 2) * 0.15);
  ctx.shadowColor = '#ffd75e';
  ctx.shadowBlur = 20;

  ctx.strokeStyle = '#ffe27a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-5, 0, 6, 0, Math.PI * 2);
  ctx.stroke();

  rr(0, -2, 16, 4, '#ffe27a');
  rr(10, 1, 4, 5, '#ffe27a');
  rr(15, -2, 3, 4, '#fff2a1');
  ctx.restore();

  for (var i = 0; i < 3; i++) {
    var a = time * 2 + i * Math.PI * 2 / 3;
    circle(x + 12 + Math.cos(a) * 18, y + 10 + Math.sin(a) * 12,
      1.5, '#ffe27a');
  }
}

/* ---------- COLECIONÁVEIS ---------- */
function drawOrb(o) {
  var bob = Math.sin(time * 4 + o.x) * 3;
  var x = o.x + 8, y = o.y + 8 + bob;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.8);
  ctx.shadowColor = '#b66aff';
  ctx.shadowBlur = 20;

  ctx.fillStyle = '#a86cff';
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(7, -3);
  ctx.lineTo(6, 5);
  ctx.lineTo(0, 9);
  ctx.lineTo(-6, 5);
  ctx.lineTo(-7, -3);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#e5c7ff';
  ctx.lineWidth = 1;
  ctx.stroke();

  rr(-2, -5, 2, 6, '#fff');
  ctx.restore();

  circle(x, y, 14 + Math.sin(time * 3) * 2,
    'rgba(175,100,255,0.08)');
}

/* ---------- PORTAL DE SAÍDA ---------- */
function drawExit(ex, locked) {
  var pulse = 0.7 + Math.sin(time * 4) * 0.18;
  var color = locked ? '#ff526f' : '#45ffd0';

  // Base metálica
  metalPanel(ex.x - 7, ex.y - 5, ex.w + 14, ex.h + 10, color);

  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.shadowColor = color;
  ctx.shadowBlur = 28;
  roundRect(ex.x - 3, ex.y - 3, ex.w + 6, ex.h + 6, 9,
    locked ? '#542139' : '#126c63');
  ctx.restore();

  roundRect(ex.x, ex.y, ex.w, ex.h, 8, '#101d39');

  // Aro energético
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 20;
  strokeRound(ex.x + 4, ex.y + 4, ex.w - 8, ex.h - 8, 7, color, 3);
  ctx.restore();

  // Interior com movimento
  var pg = gradient(ex.x + 8, ex.y + 8, ex.w - 16, ex.h - 16, [
    [0, 'rgba(40,255,210,0.04)'],
    [0.5, locked ? 'rgba(255,60,100,0.4)' : 'rgba(50,255,210,0.45)'],
    [1, 'rgba(40,255,210,0.04)']
  ], true);
  roundRect(ex.x + 8, ex.y + 8, ex.w - 16, ex.h - 16, 5, pg);

  for (var i = 0; i < 5; i++) {
    var yy = ex.y + 10 + ((time * 38 + i * 13) % Math.max(1, ex.h - 20));
    ctx.globalAlpha = 0.35;
    rr(ex.x + 11, yy, ex.w - 22, 1, color);
  }
  ctx.globalAlpha = 1;

  txt(locked ? '×' : '➜', ex.x + ex.w / 2,
    ex.y + ex.h / 2 + 10, 28, color);
}

/* ---------- ECOS TEMPORAIS ---------- */
function drawGhost(gh) {
  var e = gh.ent;
  drawFigure(e, '#54eaff', 0.48, Math.abs(e.vx) > 0.3, false);

  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = '#65f5ff';
  ctx.lineWidth = 1;
  ctx.strokeRect(e.x - 3, e.y - 5, e.w + 6, e.h + 8);
  ctx.restore();
}

/* ---------- NÍVEL ---------- */
function drawLevel() {
  var L = game.level;
  drawBackground();

  // Luzes no chão e estruturas de suporte
  for (var c = 0; c < Core.W; c++) {
    if (L.grid[Core.H - 1][c] === 1) {
      ctx.globalAlpha = 0.18;
      rr(c * TILE, (Core.H - 1) * TILE - 3, TILE, 3, '#4bdfff');
      ctx.globalAlpha = 1;
    }
  }

  // Blocos
  for (var r = 0; r < Core.H; r++) {
    for (c = 0; c < Core.W; c++) {
      if (L.grid[r][c] === 1) drawTile(c * TILE, r * TILE);
    }
  }

  // Plataformas
  L.oneways.forEach(drawPlatform);
  L.movers.forEach(function (m) {
    drawPlatform(m);
    glowRect(m.x + 8, m.y + 3, Math.max(5, m.w - 16), 2,
      '#69eaff', 8);
    circle(m.x + m.w / 2, m.y + m.h + 4, 2, '#65dfff');
  });

  // Portas e mecanismos
  L.doors.forEach(drawDoor);
  L.plates.forEach(drawPlate);
  (L.switches || []).forEach(drawSwitch);
  L.lasers.forEach(drawLaser);

  // Chave
  if (L.key && !L.key.got) drawKey(L.key);

  // Células temporais
  L.orbs.forEach(function (o) {
    if (!o.got) drawOrb(o);
  });

  // Saída
  drawExit(L.exit, L.hasKey && !game.keyGot);

  // Ecos e jogador
  game.ghosts.forEach(drawGhost);
  drawFigure(game.player, '#ff7ad9', 1,
    Math.abs(game.player.vx) > 0.3 || !game.player.onGround, true);

  // Rasto energético do jogador
  if (Math.abs(game.player.vx) > 2 && game.player.onGround) {
    ctx.globalAlpha = 0.3;
    glowRect(game.player.x - 5, game.player.y + game.player.h - 5,
      5, 2, '#69eaff', 8);
    ctx.globalAlpha = 1;
  }

  // Efeito de reinício temporal
  if (ring) {
    ctx.save();
    ctx.globalAlpha = 1 - ring.t / 0.8;
    ctx.strokeStyle = '#55eaff';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#55eaff';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.t * 500, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Partículas de impacto
  drawParticles();

  if (flash > 0) {
    ctx.globalAlpha = flash * 0.35;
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
  var hg = gradient(0, 0, VW, 46, [
    [0, 'rgba(3,8,24,0.98)'],
    [1, 'rgba(12,21,49,0.95)']
  ]);
  rr(0, 0, VW, 46, hg);
  rr(0, 44, VW, 2, '#35cbea');

  txt('TIME LOOP', 14, 17, 10, '#5deaff', 'left');
  txt('N' + (levelIdx + 1) + '  ' + L.name,
    14, 35, 17, '#e5f6ff', 'left');

  var pct = Math.max(0, 1 - game.loopT / L.loopTime);
  var bx = VW / 2 - 150;

  roundRect(bx - 3, 9, 306, 17, 7, '#0a142d');
  roundRect(bx, 13, 300, 9, 4, '#182443');
  roundRect(bx, 13, 300 * pct, 9, 4,
    pct < 0.25 ? '#ff456b' : '#42dfff');

  txt('CICLO TEMPORAL  ' + game.loopT.toFixed(1) + 's',
    VW / 2, 39, 12, pct < 0.25 ? '#ff7890' : '#d8f8ff');

  var hx = VW - 260;
  txt('ECOS ' + game.ghosts.length, hx, 28, 14, '#5deaff');
  txt('CEL ' + game.orbsGot + '/' + L.orbs.length,
    hx + 105, 28, 13, '#c69aff');

  if (L.hasKey) {
    txt(game.keyGot ? 'CHAVE OK' : 'SEM CHAVE',
      hx - 115, 28, 11, game.keyGot ? '#55ffc3' : '#ff7890');
  }

  // Objetivo holográfico
  ctx.save();
  ctx.shadowColor = '#35cbea';
  ctx.shadowBlur = 14;
  roundRect(90, 52, VW - 180, 58, 9, 'rgba(8,15,42,0.94)');
  ctx.restore();

  strokeRound(90.5, 52.5, VW - 181, 57, 9,
    'rgba(75,210,255,0.55)', 1);

  rr(105, 59, 3, 42, '#4bdfff');
  rr(VW - 108, 59, 3, 42, '#4bdfff');

  txt(guide[0], VW / 2, 76, 17, '#69eaff');
  txt(guide[1], VW / 2, 98, 13, '#d9e7ff');

  // Pausa
  ctx.save();
  ctx.shadowColor = '#6bdfff';
  ctx.shadowBlur = 12;
  roundRect(BTN.pause.x, BTN.pause.y, BTN.pause.w, BTN.pause.h,
    7, '#1b3156');
  ctx.restore();
  strokeRound(BTN.pause.x, BTN.pause.y, BTN.pause.w, BTN.pause.h,
    7, '#66dfff', 1);
  txt('Ⅱ', BTN.pause.x + 28, BTN.pause.y + 27, 18, '#e5faff');
}

/* ---------- CONTROLADORES TÁTEIS ---------- */
function drawTouch() {
  if (!('ontouchstart' in window) && !navigator.maxTouchPoints) return;

  function b(bt, label, col) {
    var active = held[bt];
    ctx.save();
    ctx.globalAlpha = active ? 0.78 : 0.42;
    ctx.shadowColor = col || '#55dcff';
    ctx.shadowBlur = active ? 18 : 7;
    roundRect(BTN[bt].x, BTN[bt].y, BTN[bt].w, BTN[bt].h, 18,
      active ? '#276c91' : '#172c50');
    ctx.restore();

    strokeRound(BTN[bt].x + 1, BTN[bt].y + 1,
      BTN[bt].w - 2, BTN[bt].h - 2, 17,
      col || '#75dfff', 2);

    // Centro do botão
    circle(BTN[bt].x + BTN[bt].w / 2,
      BTN[bt].y + BTN[bt].h / 2, 23,
      'rgba(80,180,220,0.12)');

    txt(label, BTN[bt].x + BTN[bt].w / 2,
      BTN[bt].y + BTN[bt].h / 2 + 9, 28, col || '#eaffff');
  }

  b('left', '◀');
  b('right', '▶');
  b('jump', '↑', '#65ffd0');

  ctx.save();
  ctx.globalAlpha = 0.48;
  roundRect(BTN.rst.x, BTN.rst.y, BTN.rst.w, BTN.rst.h,
    12, '#292b52');
  ctx.restore();

  strokeRound(BTN.rst.x, BTN.rst.y, BTN.rst.w, BTN.rst.h,
    12, '#ffd36b', 1.5);

  txt('↻', BTN.rst.x + BTN.rst.w / 2,
    BTN.rst.y + BTN.rst.h / 2 + 9, 27, '#ffd36b');
}

/* ---------- FUNDO DOS MENUS ---------- */
function drawMenuBG() {
  drawBackground();

  // Anéis de radar
  ctx.save();
  ctx.translate(VW / 2, VH / 2);
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = '#47dfff';
  for (var i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, 100 + i * 65 + Math.sin(time + i) * 4,
      0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.rotate(time * 0.08);
  for (i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    line(0, 0, 450, 0, '#47dfff', 1);
  }
  ctx.restore();

  // Elementos técnicos flutuantes
  ctx.save();
  ctx.globalAlpha = 0.3;
  for (i = 0; i < 8; i++) {
    var x = ((time * 18 + i * 160) % (VW + 200)) - 100;
    var y = 110 + (i % 4) * 105;
    strokeRound(x, y, 65, 65, 5, '#36dfff', 2);
    line(x, y + 32, x + 65, y + 32, '#36dfff', 1);
    line(x + 32, y, x + 32, y + 65, '#36dfff', 1);
    circle(x + 32, y + 32, 4, '#65eaff');
  }
  ctx.restore();
}

/* ---------- BOTÕES ---------- */
function button(label, x, y, w, h, fn, disabled) {
  ctx.save();

  if (!disabled) {
    ctx.shadowColor = '#36dfff';
    ctx.shadowBlur = 15;
  }

  var bg = gradient(x, y, w, h, disabled ? [
    [0, '#26304a'], [1, '#111a2c']
  ] : [
    [0, '#31577d'], [0.18, '#203e65'], [1, '#101d3c']
  ]);
  roundRect(x, y, w, h, 9, bg);
  ctx.restore();

  rr(x + 5, y + 4, w - 10, 2,
    disabled ? '#46516b' : '#69eaff');

  strokeRound(x + 1, y + 1, w - 2, h - 2, 8,
    disabled ? '#39425b' : '#5bdbff', 1.5);

  // Detalhes laterais
  line(x + 9, y + 10, x + 9, y + h - 10,
    disabled ? '#46516b' : '#5ccfff', 2);
  line(x + w - 9, y + 10, x + w - 9, y + h - 10,
    disabled ? '#46516b' : '#5ccfff', 2);

  txt(label, x + w / 2, y + h / 2 + 8,
    21, disabled ? '#65708a' : '#e8faff');

  if (!disabled) {
    setItems(menuItems.concat([{ x:x, y:y, w:w, h:h, fn:fn }]));
  }
}

/* ---------- TÍTULO ---------- */
function drawTitle() {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 68px monospace';
  ctx.shadowColor = '#39dfff';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#b5f8ff';
  ctx.fillText('TIME LOOP', VW / 2, 175);
  ctx.restore();

  // Linha decorativa
  var w = 330 + Math.sin(time * 2) * 25;
  glowRect(VW / 2 - w / 2, 188, w, 2, '#47dfff', 12);

  txt('O TEMPO É A TUA ARMA', VW / 2, 216, 16, '#b7a5ff');
  txt('SISTEMA TEMPORAL // ONLINE', VW / 2, 242, 10, '#65eaff');
}

/* ---------- LOOP PRINCIPAL ---------- */
function frame(now) {
  requestAnimationFrame(frame);

  if (!last) last = now;
  var dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;

  updateEffects(dt);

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

      if (ev.keyGot) {
        addParticles(game.player.x + 10, game.player.y + 10,
          '#ffe27a', 24, 3);
      }

      if (ev.died) {
        flash = 1;
        flashCol = '#ff335f';
        shake = 8;
        addParticles(game.player.x + 10, game.player.y + 14,
          '#ff456b', 28, 4);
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
        addParticles(ring.x, ring.y, '#55eaff', 35, 4);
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

  if (shake > 0) {
    ctx.translate(
      (Math.random() - 0.5) * shake,
      (Math.random() - 0.5) * shake
    );
  }

  setItems([]);

  if (state === 'play' || state === 'pause' || state === 'win') {
    drawLevel();
  }

  if (state === 'menu') {
    drawMenuBG();
    drawTitle();

    txt('COOPERA COM AS TUAS VERSÕES ANTERIORES',
      VW / 2, 280, 16, '#c2d7ff');

    button('JOGAR', VW / 2 - 120, 310, 240, 56,
      startSelect, false);

    button('CONTINUAR  N' +
      Math.min(save.unlocked, LEVELS.length),
      VW / 2 - 120, 380, 240, 56,
      function () {
        startPlay(Math.min(save.unlocked, LEVELS.length) - 1);
      }, save.unlocked <= 1);

    button('OPÇÕES', VW / 2 - 120, 450, 240, 56,
      function () { state = 'options'; }, false);

    button('CRÉDITOS', VW / 2 - 120, 520, 240, 45,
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
    txt('Canvas 2D • JavaScript • Arte procedural',
      VW / 2, 295, 15, '#8e9dc5');
    txt('Obrigado por jogar!', VW / 2, 350, 19, '#68ffd3');

    button('VOLTAR', VW / 2 - 150, 430, 300, 56,
      quitMenu, false);

  } else if (state === 'pause') {
    ctx.fillStyle = 'rgba(3,5,20,0.82)';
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
    ctx.fillStyle = 'rgba(0,15,30,0.82)';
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

seedParticles();
requestAnimationFrame(frame);

})();
