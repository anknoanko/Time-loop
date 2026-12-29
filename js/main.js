
/* TIME LOOP - main.js
   Versão com objetivos e instruções permanentes.
*/
(function () {
'use strict';

var Core = window.TLCore, LEVELS = window.TLLevels.LEVELS;
var TILE = Core.TILE, VW = Core.LW, VH = Core.LH;

/* ---------- guardamento local ---------- */
var save = { unlocked: 1, opts: { sound: true, music: true } };
window.save = save;

try {
  var s = JSON.parse(localStorage.getItem('timeloop_save') || 'null');
  if (s) {
    save.unlocked = s.unlocked || 1;
    save.opts.sound = s.opts.sound !== false;
    save.opts.music = s.opts.music !== false;
  }
} catch (e) {}

function persist() {
  try {
    localStorage.setItem('timeloop_save', JSON.stringify(save));
  } catch (e) {}
}

/* ---------- instruções dos níveis ---------- */
var GUIDES = [
  ['CHEGA À SAÍDA VERDE', 'Usa as setas para andar e o botão S para saltar.'],
  ['CHEGA À SAÍDA', 'Salta os buracos. O relógio reinicia a cada 15 segundos.'],
  ['ABRE A PORTA', 'Fica no botão amarelo. No ciclo seguinte, o teu eco repete a ação.'],
  ['ABRE AS DUAS PORTAS', 'Deixa um eco em cada botão amarelo, em ciclos diferentes.'],
  ['DESLIGA O LASER', 'Deixa o teu eco no botão para manter o laser desligado.'],
  ['APANHA A CHAVE E SAI', 'Usa um eco para manter a porta aberta. A chave fica contigo entre ciclos.'],
  ['ATRAVESSA O FOSSO', 'Espera pela plataforma azul. Salta para cima dela e atravessa.'],
  ['CHEGA À SAÍDA NO ALTO', 'Sobe no elevador e usa as plataformas para chegar à saída.'],
  ['ABRE A PORTA TEMPORÁRIA', 'Carrega no interruptor e corre. A porta só fica aberta durante alguns segundos.'],
  ['ABRE A PORTA E SAI', 'O teu eco repete a ativação do interruptor. Aproveita o tempo para passar.'],
  ['ABRE AS TRÊS PORTAS', 'Usa três ciclos para deixar um eco em cada botão.'],
  ['DESLIGA OS TRÊS LASERS', 'Deixa um eco em cada botão amarelo. Cada eco mantém um laser desligado.'],
  ['ABRE A PORTA DEPOIS DO FOSSO', 'Atravessa na plataforma móvel e deixa um eco no botão final.'],
  ['ABRE A PORTA E SAI', 'Usa o elevador para chegar ao botão que está no alto.'],
  ['PASSA PELA PORTA TEMPORÁRIA', 'Deixa um eco no interruptor. Espera pela abertura e corre até à saída.'],
  ['ATRAVESSA O FOSSO', 'Usa a plataforma móvel. O eco anterior deve desligar o laser final.'],
  ['ABRE AS DUAS PORTAS', 'Usa os botões e recolhe a chave antes de sair.'],
  ['ATIVA O INTERRUPTOR NO ALTO', 'Sobe no elevador. Deixa o eco junto ao interruptor para abrir a porta.'],
  ['ABRE AS PORTAS E DESLIGA O LASER', 'Usa os ecos para manter os botões ativos e libertar o caminho.'],
  ['ESCAPA DA INSTALAÇÃO', 'Recolhe a chave, usa os ecos, atravessa a plataforma e evita o laser.']
];

/* ---------- canvas ---------- */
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

/* ---------- estado ---------- */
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

  held.left = false;
  held.right = false;
  held.jump = false;
  jumpEdge = false;
  ptrBtn = {};
}

/* ---------- input ---------- */
var held = {
  left: false,
  right: false,
  jump: false
};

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
  return p.x >= b.x &&
         p.x <= b.x + b.w &&
         p.y >= b.y &&
         p.y <= b.y + b.h;
}

function releaseAll() {
  ptrBtn = {};
  held.left = false;
  held.right = false;
  held.jump = false;
  jumpEdge = false;
}

window.addEventListener('blur', releaseAll);

document.addEventListener('visibilitychange', function () {
  if (document.hidden) releaseAll();
});

/* ---------- teclado ---------- */
window.addEventListener('keydown', function (e) {
  AudioSys.unlock();
  AudioSys.startMusic();

  if (e.repeat) return;

  var k = e.key;

  if (k === 'ArrowLeft' || k === 'a' || k === 'A')
    held.left = true;

  if (k === 'ArrowRight' || k === 'd' || k === 'D')
    held.right = true;

  if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') {
    if (!held.jump) jumpEdge = true;
    held.jump = true;
    e.preventDefault();
  }

  if (k === 'r' || k === 'R') doRestart();

  if (k === 'p' || k === 'P' || k === 'Escape')
    togglePause();

  if (k === 'Enter' && state === 'menu')
    startSelect();
});

window.addEventListener('keyup', function (e) {
  var k = e.key;

  if (k === 'ArrowLeft' || k === 'a' || k === 'A')
    held.left = false;

  if (k === 'ArrowRight' || k === 'd' || k === 'D')
    held.right = false;

  if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ')
    held.jump = false;
});

function doRestart() {
  if (state === 'play' && game)
    game.loopT = game.level.loopTime;
}

function togglePause() {
  if (state === 'play') {
    state = 'pause';
    releaseAll();
  } else if (state === 'pause') {
    state = 'play';
  }
}

/* ---------- controlos táteis ---------- */
canvas.addEventListener('pointerdown', function (e) {
  e.preventDefault();

  AudioSys.unlock();
  AudioSys.startMusic();

  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (err) {}

  var p = toV(e);

  if (state === 'play') {
    for (var b in BTN) {
      if (hit(BTN[b], p)) {

        if (b === 'pause') {
          togglePause();
          return;
        }

        if (b === 'rst') {
          doRestart();
          return;
        }

        ptrBtn[e.pointerId] = b;

        if (b === 'jump' && !held.jump)
          jumpEdge = true;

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

  if (b) {
    delete ptrBtn[e.pointerId];

    var still = false;

    for (var k in ptrBtn) {
      if (ptrBtn[k] === b) still = true;
    }

    if (!still) held[b] = false;
  }
}

canvas.addEventListener('pointerup', endPtr);
canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('lostpointercapture', endPtr);

/* ---------- menus ---------- */
var menuItems = [];

function setItems(list) {
  menuItems = list;
}

function handleMenu(p) {
  for (var i = 0; i < menuItems.length; i++) {
    var it = menuItems[i];

    if (hit(it, p)) {
      it.fn();
      return;
    }
  }
}

function startSelect() {
  state = 'select';
}

function startPlay(i) {
  freshGame(i);
  state = 'play';
}

function quitMenu() {
  state = 'menu';
  releaseAll();
}

/* ---------- loop principal ---------- */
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

      if (ev.keyGot) AudioSys.sfx('key');

      if (ev.died) {
        AudioSys.sfx('death');
        flash = 1;
        flashCol = '#ff3355';
      }

      if (ev.loopReset) {
        AudioSys.sfx('reset');

        flash = 1;
        flashCol = '#66eeff';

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

        AudioSys.sfx('win');

        save.unlocked = Math.max(
          save.unlocked,
          Math.min(LEVELS.length, levelIdx + 2)
        );

        persist();
      }
    }

    if (flash > 0)
      flash = Math.max(0, flash - dt * 2.2);

    if (ring) {
      ring.t += dt;
      if (ring.t > 0.8) ring = null;
    }
  }

  render();
}

/* ---------- desenho ---------- */
function rr(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}

function txt(s, x, y, size, col, align) {
  ctx.fillStyle = col;
  ctx.font = 'bold ' + size + 'px monospace';
  ctx.textAlign = align || 'center';
  ctx.fillText(s, x, y);
}

function drawFigure(e, col, alpha, moving) {
  var x = e.x, y = e.y;

  ctx.globalAlpha = alpha;

  var bob = moving ? Math.sin(time * 14) * 1.5 : 0;

  rr(x - 2, y + 4 + bob, e.w + 4, e.h - 8, col);
  rr(x + 2, y - 6 + bob, e.w - 4, 12, col);

  ctx.globalAlpha = alpha * 0.55;

  rr(x + (moving ? 2 : 5), y + e.h - 8, 5, 8, col);
  rr(x + e.w - (moving ? 7 : 10), y + e.h - 8, 5, 8, col);

  ctx.globalAlpha = 1;
}

function drawLevel() {
  var L = game.level, i;

  ctx.save();

  var gr = ctx.createLinearGradient(0, 0, 0, VH);
  gr.addColorStop(0, '#0b0b22');
  gr.addColorStop(1, '#141030');

  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, VW, VH);

  ctx.fillStyle = 'rgba(120,110,255,0.05)';

  for (i = 0; i < 40; i++)
    rr((i * 173) % VW, (i * 97) % VH, 2, 2, 'rgba(150,140,255,0.12)');

  for (var r = 0; r < Core.H; r++) {
    for (var c = 0; c < Core.W; c++) {
      if (L.grid[r][c] === 1) {
        rr(c * TILE, r * TILE, TILE, TILE, '#232342');
        rr(c * TILE, r * TILE, TILE, 4, '#3a3a66');
      }
    }
  }

  L.oneways.forEach(function (o) {
    ctx.fillStyle = '#3d3d70';
    ctx.fillRect(o.x, o.y, o.w, 8);
  });

  L.movers.forEach(function (m) {
    rr(m.x, m.y, m.w, m.h, '#1c4a5e');
    rr(m.x, m.y, m.w, 5, '#38b6d6');
  });

  L.doors.forEach(function (d) {
    var open = game.groups[d.g] > 0;

    rr(d.x, d.y, d.w, d.h,
      open ? 'rgba(60,255,160,0.12)' : '#5e1c3a');

    if (!open) {
      rr(d.x + 4, d.y, d.w - 8, d.h, '#a32858');
    } else {
      ctx.globalAlpha = 0.4;
      rr(d.x + 8, d.y, d.w - 16, d.h, '#3cffa0');
      ctx.globalAlpha = 1;
    }
  });

  L.plates.forEach(function (p) {
    rr(p.x - 2, p.y + 4, p.w + 4, 4, '#333');

    rr(p.x, p.y, p.w, p.pressed ? 4 : 8,
      p.pressed ? '#3cffa0' : '#ffcc44');
  });

  L.lasers.forEach(function (lz) {
    var off = game.groups[lz.g] > 0;

    if (off) {
      ctx.globalAlpha = 0.15;
      rr(lz.x, lz.y, lz.w, lz.h, '#ff4466');
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 0.35;
      rr(lz.x - 3, lz.y - 3, lz.w + 6, lz.h + 6, '#ff2244');
      ctx.globalAlpha = 1;

      rr(lz.x, lz.y, lz.w, lz.h, '#ff5577');
    }

    rr(lz.x - 4, lz.y + lz.h / 2 - 6, 8, 12, '#888');
  });

  if (L.key && !L.key.got) {
    var kx = L.key.x + Math.sin(time * 3) * 2;

    rr(kx, L.key.y, 16, 16, '#ffd94a');
    rr(kx + 5, L.key.y + 5, 6, 6, '#7a5c00');
  }

  L.orbs.forEach(function (o) {
    if (o.got) return;

    ctx.globalAlpha = 0.7 + Math.sin(time * 4) * 0.3;
    rr(o.x, o.y, 16, 16, '#9a6bff');
    ctx.globalAlpha = 1;
  });

  var ex = L.exit;
  var locked = L.hasKey && !game.keyGot;

  ctx.globalAlpha = 0.5 + Math.sin(time * 3) * 0.25;
  rr(ex.x, ex.y, ex.w, ex.h, locked ? '#662222' : '#22ddaa');
  ctx.globalAlpha = 1;

  rr(ex.x + 8, ex.y + 8, ex.w - 16, ex.h - 16, '#0a0a18');

  txt(locked ? 'X' : '>', ex.x + ex.w / 2,
      ex.y + ex.h / 2 + 10, 30,
      locked ? '#ff5566' : '#3cffa0');

  game.ghosts.forEach(function (gh) {
    drawFigure(gh.ent, '#54e0ff', 0.4,
      Math.abs(gh.ent.vx) > 0.3);
  });

  drawFigure(game.player, '#ff7ad9', 1,
    Math.abs(game.player.vx) > 0.3 || !game.player.onGround);

  if (ring) {
    ctx.globalAlpha = 1 - ring.t / 0.8;
    ctx.strokeStyle = '#66eeff';
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.t * 500, 0, 6.283);
    ctx.stroke();

    ctx.globalAlpha = 1;
  }

  if (flash > 0) {
    ctx.globalAlpha = flash * 0.45;
    rr(0, 0, VW, VH, flashCol);
    ctx.globalAlpha = 1;
  }

  drawHUD();
  drawTouch();

  ctx.restore();
}

function drawHUD() {
  var L = game.level;
  var guide = GUIDES[levelIdx] || [
    'CHEGA À SAÍDA',
    L.hint || 'Explora a sala e descobre como avançar.'
  ];

  rr(0, 0, VW, 44, 'rgba(5,5,20,0.75)');

  txt('N' + (levelIdx + 1) + ' ' + L.name,
    14, 29, 18, '#aab', 'left');

  var pct = Math.max(0, 1 - game.loopT / L.loopTime);

  rr(VW / 2 - 150, 16, 300, 12, '#222');

  rr(VW / 2 - 150, 16, 300 * pct, 12,
    pct < 0.25 ? '#ff4455' : '#3ccfff');

  txt(game.loopT.toFixed(1) + 's',
    VW / 2, 30, 15, '#fff');

  var hx = VW - 260;

  txt('ECOS ' + game.ghosts.length, hx, 29, 16, '#54e0ff');

  txt('CEL ' + game.orbsGot + '/' + L.orbs.length,
    hx + 110, 29, 16, '#9a6bff');

  if (L.hasKey) {
    txt(game.keyGot ? 'CHAVE OK' : 'SEM CHAVE',
      hx - 130, 29, 14,
      game.keyGot ? '#3cffa0' : '#ff5566');
  }

  // Painel permanente com objetivo e instruções
  rr(90, 52, VW - 180, 58, 'rgba(5,5,20,0.88)');

  txt(guide[0], VW / 2, 76, 17, '#66eeff');
  txt(guide[1], VW / 2, 98, 13, '#eee');

  rr(BTN.pause.x, BTN.pause.y,
    BTN.pause.w, BTN.pause.h, 'rgba(40,40,80,0.6)');

  txt('II', BTN.pause.x + 28,
    BTN.pause.y + 27, 18, '#fff');
}

function drawTouch() {
  if (!('ontouchstart' in window) &&
      !navigator.maxTouchPoints) return;

  function b(bt, label, col) {
    ctx.globalAlpha = held[bt] ? 0.5 : 0.25;

    rr(BTN[bt].x, BTN[bt].y,
      BTN[bt].w, BTN[bt].h, '#3a3a6e');

    txt(label,
      BTN[bt].x + BTN[bt].w / 2,
      BTN[bt].y + BTN[bt].h / 2 + 8,
      26, col || '#fff');

    ctx.globalAlpha = 1;
  }

  b('left', '<');
  b('right', '>');
  b('jump', 'S', '#3cffa0');

  ctx.globalAlpha = 0.25;
  rr(BTN.rst.x, BTN.rst.y,
    BTN.rst.w, BTN.rst.h, '#3a3a6e');

  txt('R', BTN.rst.x + BTN.rst.w / 2,
    BTN.rst.y + BTN.rst.h / 2 + 8, 26, '#ffcc44');

  ctx.globalAlpha = 1;
}

function drawMenuBG() {
  var gr = ctx.createLinearGradient(0, 0, 0, VH);

  gr.addColorStop(0, '#0b0b22');
  gr.addColorStop(1, '#1b1040');

  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, VW, VH);

  ctx.fillStyle = 'rgba(84,224,255,0.08)';

  for (var i = 0; i < 6; i++) {
    var gx = ((time * 30 + i * 180) % (VW + 200)) - 100;

    rr(gx, 120 + (i % 3) * 120,
      40, 70, 'rgba(84,224,255,0.10)');
  }
}

function button(label, x, y, w, h, fn, disabled) {
  rr(x, y, w, h, disabled ? '#222238' : '#2c2c58');

  rr(x, y, w, 4, disabled ? '#333' : '#5a5ad0');

  txt(label, x + w / 2, y + h / 2 + 9,
    24, disabled ? '#556' : '#fff');

  if (!disabled) {
    setItems(menuItems.concat([{
      x: x, y: y, w: w, h: h, fn: fn
    }]));
  }
}

/* ---------- render ---------- */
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

    txt('TIME LOOP', VW / 2, 180, 64, '#66eeff');

    txt('coopera com as tuas versões anteriores',
      VW / 2, 220, 18, '#889');

    button('JOGAR',
      VW / 2 - 120, 280, 240, 56,
      startSelect, false);

    button('CONTINUAR  (N' +
      Math.min(save.unlocked, LEVELS.length) + ')',
      VW / 2 - 120, 350, 240, 56,
      function () {
        startPlay(Math.min(save.unlocked, LEVELS.length) - 1);
      },
      save.unlocked <= 1);

    button('OPÇÕES',
      VW / 2 - 120, 420, 240, 56,
      function () { state = 'options'; }, false);

    button('CRÉDITOS',
      VW / 2 - 120, 490, 240, 56,
      function () { state = 'credits'; }, false);

  } else if (state === 'select') {
    drawMenuBG();

    txt('ESCOLHE A SALA', VW / 2, 70, 36, '#fff');

    for (var i = 0; i < LEVELS.length; i++) {
      var cx = 90 + (i % 5) * 170;
      var cy = 120 + Math.floor(i / 5) * 95;

      var locked = i + 1 > save.unlocked;

      (function (i, locked, cx, cy) {
        button(locked ? '🔒' : String(i + 1),
          cx, cy, 130, 70,
          function () {
            if (!locked) startPlay(i);
          },
          locked);
      })(i, locked, cx, cy);
    }

    button('VOLTAR',
      20, VH - 70, 150, 50,
      quitMenu, false);

  } else if (state === 'options') {
    drawMenuBG();

    txt('OPÇÕES', VW / 2, 120, 44, '#fff');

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

        if (save.opts.music) AudioSys.startMusic();
        else AudioSys.stopMusic();
      }, false);

    button('REINICIAR PROGRESSO',
      VW / 2 - 150, 340, 300, 56,
      function () {
        save.unlocked = 1;
        persist();
      }, false);

    button('VOLTAR',
      VW / 2 - 150, 430, 300, 56,
      quitMenu, false);

  } else if (state === 'credits') {
    drawMenuBG();

    txt('CRÉDITOS', VW / 2, 130, 44, '#fff');

    txt('TIME LOOP — um jogo de plataformas e puzzles temporais',
      VW / 2, 220, 20, '#aab');

    txt('Motor: Canvas 2D + JavaScript puro (sem bibliotecas)',
      VW / 2, 260, 18, '#889');

    txt('Arte: pixel art procedural • Áudio: sintetizador WebAudio',
      VW / 2, 295, 18, '#889');

    txt('Obrigado por jogar!',
      VW / 2, 340, 18, '#66eeff');

    button('VOLTAR',
      VW / 2 - 150, 430, 300, 56,
      quitMenu, false);

  } else if (state === 'pause') {
    rr(0, 0, VW, VH, 'rgba(0,0,10,0.6)');

    txt('PAUSA', VW / 2, 160, 48, '#fff');

    button('CONTINUAR',
      VW / 2 - 150, 220, 300, 56,
      togglePause, false);

    button('REINICIAR NÍVEL',
      VW / 2 - 150, 290, 300, 56,
      function () {
        freshGame(levelIdx);
        state = 'play';
      }, false);

    button('OPÇÕES',
      VW / 2 - 150, 360, 300, 56,
      function () {
        state = 'options';
      }, false);

    button('SAIR',
      VW / 2 - 150, 430, 300, 56,
      quitMenu, false);

  } else if (state === 'win') {
    rr(0, 0, VW, VH, 'rgba(0,20,15,0.55)');

    txt('SALA ' + (levelIdx + 1) + ' CONCLUÍDA!',
      VW / 2, 170, 40, '#3cffa0');

    txt('ciclos: ' + stats.loops +
      '   ecos máx: ' + game.ghosts.length +
      '   células: ' + game.orbsGot + '/' + game.level.orbs.length,
      VW / 2, 230, 20, '#cde');

    if (levelIdx + 1 < LEVELS.length) {
      button('PRÓXIMA SALA',
        VW / 2 - 150, 300, 300, 56,
        function () {
          startPlay(levelIdx + 1);
        }, false);
    } else {
      txt('ESCAPASTE DA INSTALAÇÃO. Obrigado por jogar TIME LOOP!',
        VW / 2, 330, 20, '#ffd94a');
    }

    button('REPETIR',
      VW / 2 - 150, 380, 300, 56,
      function () {
        freshGame(levelIdx);
        state = 'play';
      }, false);

    button('MENU',
      VW / 2 - 150, 450, 300, 56,
      quitMenu, false);
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

requestAnimationFrame(frame);

})();
