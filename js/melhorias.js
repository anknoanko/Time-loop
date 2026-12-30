/* TIME LOOP - melhorias.js CORRIGIDO
   Carregar depois de core.js e levels.js e antes de main.js.
   Mantém sons, textos, níveis, perigos e sombras.
   Corrige a organização repetida da touchbar, que podia interromper toques. */
(function () {
  'use strict';
  var Core = window.TLCore;
  if (!Core) return;

  function som(n) { if (window.AudioSys) window.AudioSys.sfx(n); }

  /* Sons de salto, placa, interruptor e cristal */
  var passo = Core.stepGame;
  Core.stepGame = function (g, input) {
    var p = g.player, saltos = p.jumpsUsed, cristais = g.orbsGot;
    var placas = g.level.plates.map(function (x) { return !!x.pressed; });
    var interruptores = g.level.switches.map(function (s) { return g.groups[s.g] > 1; });
    var ev = passo(g, input);
    if (g.player === p && p.jumpsUsed > saltos) som('jump');
    if (g.orbsGot > cristais) som('orb');
    if (g.level.plates.some(function (x, i) { return x.pressed && !placas[i]; })) som('plate');
    if (g.level.switches.some(function (s, i) { return g.groups[s.g] > 1 && !interruptores[i]; })) som('switch');
    return ev;
  };

  /* Textos que não batiam certo com os níveis */
  var textos = {
    'Usa as setas para te moveres e S para saltar.': '◀ ▶ para andar, ↑ para saltar. Toca 2x: salto duplo.',
    'O teu eco pode manter o botão pressionado.': 'As placas só funcionam com sombras, não contigo.',
    'EXPERIMENTA: passa pelo botão e deixa a tua sombra repetir esse percurso.': 'EXPERIMENTA: toca ↑ duas vezes para o salto duplo.'
  };
  if (typeof CanvasRenderingContext2D !== 'undefined') {
    var escrever = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (s, x, y, max) {
      var t = textos[s] || s;
      if (max === undefined) escrever.call(this, t, x, y);
      else escrever.call(this, t, x, y, max);
    };
  }

  /* Botão para ligar e desligar a música a qualquer momento */
  var bMusica = document.createElement('button');
  bMusica.type = 'button';
  bMusica.textContent = '♪';
  bMusica.style.cssText = 'position:fixed;right:62px;top:10px;width:40px;height:40px;z-index:10000;' +
    'border-radius:50%;border:2px solid #65eaff;background:#142d4b;color:#fff;font:bold 20px monospace;';
  bMusica.addEventListener('click', function () {
    var s = window.save;
    if (!s || !s.opts) return;
    s.opts.music = !s.opts.music;
    bMusica.style.opacity = s.opts.music ? '1' : '0.4';
    if (window.AudioSys) {
      if (s.opts.music) window.AudioSys.startMusic(); else window.AudioSys.stopMusic();
    }
    try { localStorage.setItem('timeloop_save', JSON.stringify(s)); } catch (e) {}
    bMusica.blur();
  });
  document.body.appendChild(bMusica);
})();

/* Correções de níveis */
(function () {
  'use strict';
  var N = window.TLLevels && window.TLLevels.LEVELS;
  if (!N) return;
  if (N[9] && N[9].plates[0]) N[9].plates[0].c = 15;
  if (N[19] && N[19].plates[1]) N[19].plates[1].c = 13;
  if (N[19] && N[19].plates[2]) N[19].plates[2].c = 20;
  if (N[13] && N[13].hint) N[13].hint = N[13].hint.replace('e o barreira', 'e uma barreira');
})();

/* Dificuldade: menos tempo por ciclo. Aumenta EXTRA se ficar demasiado difícil. */
(function () {
  'use strict';
  var EXTRA = 0;
  var N = window.TLLevels && window.TLLevels.LEVELS;
  if (!N) return;
  N.forEach(function (n, i) {
    var t = i < 2 ? 12 : i < 6 ? 11 : 9.5;
    if (n.movers) t = 12;
    if (n.elevators) t = 13;
    if (i === 19) t = 14;
    n.loopTime = t + EXTRA;
  });
})();

/* Salas novas: 2, 4, 6 e 9 */
(function () {
  'use strict';
  var N = window.TLLevels && window.TLLevels.LEVELS;
  if (!N) return;
  function chao(buracos) {
    var r = [], c = 0;
    buracos.forEach(function (b) { r.push([c, 16, b[0] - c, 1]); c = b[1] + 1; });
    r.push([c, 16, 30 - c, 1]);
    return r;
  }
  function porta(c, g) { return { c: c, r: 0, h: 17, g: g }; }
  function placa(c, r, g) { return { c: c, r: r, g: g, echoOnly: true }; }
  function sala(i, d) { d.spawn = [1, 15]; d.exit = [27, 16]; N[i] = d; }
  sala(1, { name: 'Abismos', hint: 'Fossos largos: usa o salto duplo no momento certo.', loopTime: 12,
    solids: chao([[5, 9], [14, 19], [23, 24]]).concat([[11, 13, 2, 1], [20, 12, 2, 1]]),
    orbs: [[7, 11], [17, 10], [21, 10]] });
  sala(3, { name: 'Alto e Baixo', hint: 'Uma sombra no alto, outra atrás da primeira porta.', loopTime: 11,
    solids: chao([[17, 19]]).concat([[3, 11, 4, 1]]),
    doors: [porta(10, 0), porta(21, 1)], plates: [placa(4, 10, 0), placa(14, 15, 1)], orbs: [[12, 13], [24, 13]] });
  sala(5, { name: 'Cofre Suspenso', hint: 'A chave está no alto, depois da porta e dos fossos.', loopTime: 11,
    solids: chao([[14, 16], [22, 24]]).concat([[18, 11, 3, 1]]),
    doors: [porta(12, 0)], plates: [placa(4, 15, 0)], key: [19, 10], orbs: [[15, 12], [23, 11]] });
  sala(8, { name: 'Contra-Relógio', hint: 'A sombra fica no interruptor. Tu não podes falhar um salto.', loopTime: 10,
    solids: chao([[6, 9], [13, 17], [23, 25]]),
    switches: [{ c: 3, r: 15, g: 0, time: 3, echoOnly: true }], doors: [porta(20, 0)], orbs: [[7, 12], [15, 11]] });
})();

/* Perigos novos: lasers móveis e aliens com plasma. Só te atingem a ti, não às sombras. */
(function () {
  'use strict';
  var Core = window.TLCore;
  if (!Core) return;
  var SALAS = {
    1: { lasers: [{ x: 384, amp: 45, vel: 2.2 }] },
    3: { aliens: [{ x: 840, cada: 1.6 }] },
    5: { lasers: [{ x: 620, amp: 55, vel: 2 }] },
    8: { lasers: [{ x: 368, amp: 30, vel: 2.5 }], aliens: [{ x: 780, cada: 1.8 }] }
  };
  function perigos(g) {
    var i = window.TLLevels.LEVELS.findIndex(function (n) { return n && n.name === g.level.name; });
    return SALAS[i];
  }
  function zonas(P, t) {
    var z = [];
    (P.lasers || []).forEach(function (l) {
      z.push({ tipo: 'laser', x: l.x + Math.sin(t * l.vel) * l.amp - 3, y: 416, w: 6, h: 96 });
    });
    (P.aliens || []).forEach(function (a) {
      for (var t0 = 0.8; t0 <= t; t0 += a.cada) {
        var x = a.x - 20 - (t - t0) * 260;
        if (x > 0) z.push({ tipo: 'plasma', x: x, y: 494, w: 14, h: 10 });
      }
    });
    return z;
  }
  var atual = null, quando = 0, passo = Core.stepGame;
  Core.stepGame = function (g, input) {
    var P = perigos(g), atingido = false;
    if (P && !g.won) {
      atingido = zonas(P, g.loopT).some(function (z) { return Core.rectsOverlap(g.player, z); });
      if (atingido) g.loopT = g.level.loopTime;
    }
    var ev = passo(g, input);
    if (atingido) ev.died = true;
    atual = g; quando = Date.now();
    return ev;
  };

  if (typeof document === 'undefined') return;
  window.addEventListener('tl-room-restarted', function () { atual = null; quando = 0; });
  var cv = document.createElement('canvas'), x = cv.getContext('2d');
  cv.width = 960; cv.height = 544;
  cv.style.cssText = 'position:absolute;z-index:2;pointer-events:none';
  document.body.appendChild(cv);
  function oval(cx, cy, rx, ry, cor) {
    x.fillStyle = cor; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 6.29); x.fill();
  }
  function desenhar() {
    requestAnimationFrame(desenhar);
    x.clearRect(0, 0, 960, 544);
    var base = document.getElementById('game');
    var P = atual && Date.now() - quando < 300 && perigos(atual);
    if (!P || !base) return;
    cv.style.left = base.style.left; cv.style.top = base.style.top;
    cv.style.width = base.style.width; cv.style.height = base.style.height;
    var t = atual.loopT;
    (P.aliens || []).forEach(function (a) {
      var y = 478 + Math.sin(t * 4) * 3;
      oval(a.x, y + 18, 13, 16, '#3fae5a');
      oval(a.x, y - 4, 18, 15, '#72e07c');
      oval(a.x - 7, y - 4, 5, 8, '#101828');
      oval(a.x + 6, y - 4, 5, 8, '#101828');
      oval(a.x - 8, y - 7, 1.5, 2, '#fff');
      x.fillStyle = '#9aa8c8'; x.fillRect(a.x - 30, y + 15, 24, 8);
      oval(a.x - 31, y + 19, 4, 5, '#d46bff');
    });
    zonas(P, t).forEach(function (z) {
      x.save(); x.shadowBlur = 16;
      if (z.tipo === 'laser') {
        x.shadowColor = '#ff2255'; x.fillStyle = '#ff3366'; x.fillRect(z.x, z.y, z.w, z.h);
        x.fillStyle = '#fff'; x.fillRect(z.x + 2, z.y, 2, z.h);
        oval(z.x + 3, z.y, 10, 7, '#8894b8');
      } else {
        x.shadowColor = '#d46bff';
        oval(z.x + 7, z.y + 5, 9, 6, '#d46bff');
        oval(z.x + 5, z.y + 5, 4, 3, '#fff');
      }
      x.restore();
    });
  }
  desenhar();
})();

/* Sombras mais claras e controlos da touchbar */
(function () {
  'use strict';
  var Core = window.TLCore;
  if (!Core) return;
  var passo = Core.stepGame, jogo = null, caminhos = [], agora = [], quando = 0;
  Core.stepGame = function (g, input) {
    if (g !== jogo) { jogo = g; caminhos = []; agora = []; }
    if (g.tick % 4 === 0) agora.push([g.player.x + 10, g.player.y + 14]);
    var antes = g.rec.length;
    var ev = passo(g, input);
    quando = Date.now();
    if (ev.loopReset) {
      if (antes >= 4) caminhos.push(agora);
      if (g.ghosts.length) caminhos = caminhos.slice(-g.ghosts.length);
      else caminhos = [];
      agora = [];
      var s = g.level.spawn;
      g.ghosts.forEach(function (h) {
        h.cursor = 0; h.done = false;
        h.ent = { x: s.x, y: s.y, w: 20, h: 28, vx: 0, vy: 0, onGround: false, coyote: 0, jbuf: 0, jumpsUsed: 0, standingOn: null, dead: false };
      });
    }
    return ev;
  };

  if (typeof document === 'undefined') return;
  window.addEventListener('tl-room-restarted', function () {
    jogo = null; caminhos = []; agora = []; quando = 0;
  });

  var apagar = document.createElement('button');
  apagar.type = 'button';
  apagar.textContent = '↶';
  apagar.setAttribute('aria-label', 'Apagar última sombra');
  apagar.title = 'Apagar última sombra';
  apagar.style.cssText = 'position:static;left:auto;bottom:auto;z-index:auto;box-sizing:border-box;' +
    'height:58px;min-width:48px;flex:0 0 48px;padding:4px;display:none;' +
    'border-radius:16px;border:2px solid #8fffea;background:#142d4b;color:#fff;font:bold 22px monospace;' +
    'align-items:center;justify-content:center;touch-action:manipulation;';
  apagar.addEventListener('click', function () {
    if (!jogo || !jogo.ghosts || !jogo.ghosts.length) return;
    jogo.ghosts.pop(); caminhos.pop();
    jogo.rec = [];
    jogo.loopT = jogo.level.loopTime;
    apagar.blur();
  });
  document.body.appendChild(apagar);

  var reiniciar = document.createElement('button');
  reiniciar.type = 'button';
  reiniciar.textContent = '↻';
  reiniciar.setAttribute('aria-label', 'Reiniciar sala');
  reiniciar.title = 'Reiniciar sala';
  reiniciar.style.cssText = 'position:static;left:auto;bottom:auto;z-index:auto;box-sizing:border-box;' +
    'height:58px;min-width:48px;flex:0 0 48px;padding:3px;display:none;' +
    'border-radius:16px;border:2px solid #ffd18c;background:#302744;color:#fff;font:bold 18px monospace;' +
    'align-items:center;justify-content:center;touch-action:manipulation;';
  reiniciar.addEventListener('click', function () {
    /* O main.js corrigido expõe esta função e reinicia a sala sem gravar um eco. */
    if (typeof window.TLRestartRoom === 'function') {
      window.TLRestartRoom();
    } else {
      console.warn('TIME LOOP: TLRestartRoom não está disponível no main.js.');
    }
    reiniciar.blur();
  });
  document.body.appendChild(reiniciar);

  /* Organiza a barra apenas quando aparece ou é substituída.
     Nunca faz appendChild em cada frame: isso evita interromper pointerdown/up. */
  var barraConfigurada = null;
  var ordemConfigurada = null;
  function encaixarBotoesNaBarra() {
    var barra = document.getElementById('time-loop-touchbar');
    if (!barra) { barraConfigurada = null; ordemConfigurada = null; return false; }

    var resetCiclo = barra.querySelector('button[aria-label="rst"]');
    var salto = barra.querySelector('button[aria-label="jump"]');
    var esquerda = barra.querySelector('button[aria-label="left"]') || barra.querySelector('button[aria-label="left-btn"]');
    var direita = barra.querySelector('button[aria-label="right"]') || barra.querySelector('button[aria-label="right-btn"]');
    if (!resetCiclo || !salto) return false;

    var ordem = [];
    if (esquerda) ordem.push(esquerda);
    if (direita) ordem.push(direita);
    ordem.push(apagar, reiniciar, resetCiclo, salto);
    var mudou = barra !== barraConfigurada || !ordemConfigurada;
    if (!mudou) {
      for (var q = 0; q < ordem.length; q++) {
        if (ordem[q] !== ordemConfigurada[q] || barra.children[q] !== ordem[q]) { mudou = true; break; }
      }
    }
    if (mudou) {
      barra.style.gap = '5px';
      barra.style.paddingLeft = '8px';
      barra.style.paddingRight = '8px';
      ordem.forEach(function (el, i) {
        if (barra.children[i] !== el) barra.insertBefore(el, barra.children[i] || null);
      });
      barraConfigurada = barra;
      ordemConfigurada = ordem.slice();
    }

    /* Estilos são aplicados só uma vez por elemento/barra. */
    if (barra.getAttribute('data-tl-layout') !== '1') {
      ordem.forEach(function (botao) {
        var movimento = (esquerda && botao === esquerda) || (direita && botao === direita);
        var largo = botao === resetCiclo || botao === apagar || botao === reiniciar;
        var w = movimento ? '42px' : (largo ? '46px' : '48px');
        botao.style.height = '46px';
        botao.style.borderRadius = '13px';
        botao.style.minWidth = w;
        botao.style.width = w;
        botao.style.flex = '0 0 ' + w;
        botao.style.maxWidth = '48px';
        botao.style.boxSizing = 'border-box';
        botao.style.touchAction = 'manipulation';
        if (botao === reiniciar) botao.style.fontSize = '18px';
        else if (botao === apagar) botao.style.fontSize = '22px';
      });
      barra.setAttribute('data-tl-layout', '1');
    }
    return true;
  }

  var cv = document.createElement('canvas'), x = cv.getContext('2d');
  cv.width = 960; cv.height = 544;
  cv.style.cssText = 'position:absolute;z-index:2;pointer-events:none';
  document.body.appendChild(cv);
  var cores = ['#8fffea', '#ffd66b', '#ff8ad8', '#9db4ff'];
  function desenhar() {
    requestAnimationFrame(desenhar);
    encaixarBotoesNaBarra();
    x.clearRect(0, 0, 960, 544);
    var base = document.getElementById('game');
    var ativo = !!(jogo && base && !jogo.won);
    apagar.style.display = ativo && jogo.ghosts && jogo.ghosts.length ? 'flex' : 'none';
    reiniciar.style.display = ativo ? 'flex' : 'none';
    if (!ativo) return;
    cv.style.left = base.style.left; cv.style.top = base.style.top;
    cv.style.width = base.style.width; cv.style.height = base.style.height;

    caminhos.forEach(function (c, i) {
      if (!c.length) return;
      var cor = cores[i % cores.length];
      var f = c[c.length - 1];
      var pulso = 0.75 + Math.sin(Date.now() / 180 + i) * 0.25;
      x.save();
      x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(c[0][0], c[0][1]);
      for (var j = 1; j < c.length; j++) x.lineTo(c[j][0], c[j][1]);
      x.strokeStyle = cor; x.lineWidth = 5; x.globalAlpha = 0.16;
      x.shadowColor = cor; x.shadowBlur = 18; x.stroke();
      x.shadowBlur = 7; x.lineWidth = 2; x.globalAlpha = 0.65; x.stroke();
      x.shadowBlur = 9; x.fillStyle = cor;
      for (var k = 0; k < c.length; k += 5) {
        x.globalAlpha = 0.25 + (k / c.length) * 0.55;
        x.beginPath(); x.arc(c[k][0], c[k][1], 2.2, 0, Math.PI * 2); x.fill();
      }
      x.globalAlpha = 1; x.shadowBlur = 20;
      x.beginPath(); x.arc(f[0], f[1], 5 * pulso, 0, Math.PI * 2); x.fill();
      x.shadowBlur = 12; x.strokeStyle = cor; x.lineWidth = 2;
      x.beginPath(); x.arc(f[0], f[1], 19 + 3 * pulso, 0, Math.PI * 2); x.stroke();
      x.shadowBlur = 8; x.font = 'bold 15px monospace'; x.textAlign = 'center';
      x.fillStyle = '#ffffff'; x.fillText(String(i + 1), f[0], f[1] - 29);
      x.restore();
    });

    if (jogo.level.plates.length || jogo.level.switches.length) {
      var msg = jogo.ghosts.length
        ? 'As sombras repetem o caminho e ficam no círculo. ↶ apaga a última.'
        : 'Vai até ao botão e toca em ↻ : fica lá uma sombra tua.';
      x.globalAlpha = 0.85; x.fillStyle = '#07152b'; x.fillRect(200, 521, 560, 21);
      x.globalAlpha = 1; x.fillStyle = '#dffaff'; x.font = 'bold 13px monospace'; x.textAlign = 'center';
      x.fillText(msg, 480, 536);
    }
  }
  desenhar();
})();
