/* TIME LOOP - melhorias.js | CONSOLIDADO 20.0
   Sons, textos, níveis, perigos adicionais, ecos/trails e touchbar.
   Mantém o motor determinístico original; não reescreve física nem colisões.
   Usa dois wrappers encadeados: perigos e gestão visual/eventos das sombras. */
(function () {
  'use strict';
  var Core = window.TLCore;
  if (!Core) return;

  /* Textos: substituição limitada às mensagens conhecidas do jogo. */
  var textos = {
    'Usa as setas para te moveres e S para saltar.': '◀ ▶ para andar, ↑ para saltar. Toca 2x: salto duplo.',
    'O teu eco pode manter o botão pressionado.': 'As placas só funcionam com sombras, não contigo.',
    'EXPERIMENTA: passa pelo botão e deixa a tua sombra repetir esse percurso.': 'EXPERIMENTA: toca ↑ duas vezes para o salto duplo.'
  };
  if (typeof CanvasRenderingContext2D !== 'undefined' &&
      !CanvasRenderingContext2D.prototype._tlTextPatched) {
    var escrever = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (valor, x, y, max) {
      var texto = textos[valor] || valor;
      if (max === undefined) escrever.call(this, texto, x, y);
      else escrever.call(this, texto, x, y, max);
    };
    CanvasRenderingContext2D.prototype._tlTextPatched = true;
  }

  /* Botão de música: estado inicial sincronizado e clique sem interferir nos controlos. */
  if (typeof document !== 'undefined' && !document.getElementById('tl-music-toggle')) {
    var bMusica = document.createElement('button');
    bMusica.id = 'tl-music-toggle';
    bMusica.type = 'button';
    bMusica.textContent = '♪';
    bMusica.setAttribute('aria-label', 'Ligar ou desligar música');
    bMusica.style.cssText =
      'position:fixed;right:62px;top:10px;width:40px;height:40px;z-index:10000;' +
      'border-radius:50%;border:2px solid #d9b477;background:#282235;color:#fff;' +
      'font:bold 20px monospace;cursor:pointer;touch-action:manipulation;';
    bMusica.addEventListener('click', function () {
      var save = window.save;
      if (!save || !save.opts) return;
      save.opts.music = !save.opts.music;
      bMusica.style.opacity = save.opts.music ? '1' : '0.42';
      if (window.AudioSys) {
        try {
          if (save.opts.music && typeof window.AudioSys.startMusic === 'function') window.AudioSys.startMusic();
          else if (!save.opts.music && typeof window.AudioSys.stopMusic === 'function') window.AudioSys.stopMusic();
        } catch (e) { console.warn('TIME LOOP: não foi possível alterar a música.', e); }
      }
      try { localStorage.setItem('timeloop_save', JSON.stringify(save)); } catch (e) {}
      bMusica.blur();
    });
    document.body.appendChild(bMusica);
  }
})();

/* Correções de níveis */
(function () {
  'use strict';
  var N = window.TLLevels && window.TLLevels.LEVELS;
  if (!N) return;
  if (N[9] && N[9].plates && N[9].plates[0]) N[9].plates[0].c = 15;
  if (N[19] && N[19].plates && N[19].plates[1]) N[19].plates[1].c = 13;
  if (N[19] && N[19].plates && N[19].plates[2]) N[19].plates[2].c = 20;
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
    if (n.movers && n.movers.length) t = 12;
    if (n.elevators && n.elevators.length) t = 13;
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
    var r = [], cursor = 0;
    (buracos || []).slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (gap) {
      var inicio = Math.max(0, Math.min(30, gap[0]));
      var fim = Math.max(inicio - 1, Math.min(29, gap[1]));
      if (inicio > cursor) r.push([cursor, 16, inicio - cursor, 1]);
      cursor = Math.max(cursor, fim + 1);
    });
    if (cursor < 30) r.push([cursor, 16, 30 - cursor, 1]);
    return r;
  }
  function porta(c, g) { return { c: c, r: 0, h: 17, g: g || 0 }; }
  function placa(c, r, g) { return { c: c, r: r, g: g || 0, echoOnly: true }; }
  function sala(i, d) {
    d.spawn = d.spawn || [1, 15];
    d.exit = d.exit || [27, 16];
    N[i] = d;
  }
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
    var levels = window.TLLevels && window.TLLevels.LEVELS;
    if (!levels || !g || !g.level) return null;
    var i = levels.findIndex(function (n) { return n && n.name === g.level.name; });
    return SALAS[i] || null;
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
    var ev = passo(g, input) || { died: false, loopReset: false, win: false };
    if (atingido) ev.died = true;
    atual = g; quando = Date.now();
    return ev;
  };

  if (typeof document === 'undefined') return;
  window.addEventListener('tl-room-restarted', function () { atual = null; quando = 0; });
  var cv = document.createElement('canvas'), x = cv.getContext('2d');
  if (!x) return;
  cv.width = 960; cv.height = 544;
  cv.style.cssText = 'position:fixed;left:0;top:0;z-index:2;pointer-events:none';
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
    var rect = base.getBoundingClientRect();
    cv.style.left = rect.left + 'px'; cv.style.top = rect.top + 'px';
    cv.style.width = rect.width + 'px'; cv.style.height = rect.height + 'px';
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
  function som(nome) {
    if (!window.AudioSys || typeof window.AudioSys.sfx !== 'function') return;
    if (window.save && window.save.opts && window.save.opts.sound === false) return;
    try { window.AudioSys.sfx(nome); } catch (e) {}
  }
  Core.stepGame = function (g, input) {
    if (g !== jogo) { jogo = g; caminhos = []; agora = []; }

    /* Captura eventos antes do passo. O wrapper de perigos está por dentro,
       por isso recebemos também ev.died quando um perigo adicional atinge o jogador. */
    var jogadorAntes = g.player;
    var saltosAntes = jogadorAntes.jumpsUsed;
    var orbesAntes = g.orbsGot;
    var chaveAntes = !!g.keyGot;
    var placasAntes = g.level.plates.map(function (p) { return !!p.pressed; });
    var gruposAntes = {};
    g.level.switches.forEach(function (sw) { gruposAntes[sw.g] = (g.groups[sw.g] || 0) > 1; });

    if (g.tick % 4 === 0 && agora.length < 260) agora.push([g.player.x + 10, g.player.y + 14]);
    var antes = g.rec.length;
    var ev = passo(g, input) || { died: false, loopReset: false, win: false };
    quando = Date.now();

    if (g.player === jogadorAntes && jogadorAntes.jumpsUsed > saltosAntes) som('jump');
    if (g.orbsGot > orbesAntes) som('orb');
    if (!chaveAntes && g.keyGot) som('key');
    g.level.plates.forEach(function (p, i) {
      if (p.pressed && !placasAntes[i]) som('plate');
    });
    g.level.switches.forEach(function (sw) {
      if ((g.groups[sw.g] || 0) > 1 && !gruposAntes[sw.g]) {
        gruposAntes[sw.g] = true;
        som('switch');
      }
    });
    if (ev.died) som('death');
    else if (ev.loopReset) som('reset');
    if (ev.win) som('win');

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

  /* Layout tátil: joystick circular isolado à esquerda; ações no extremo direito.
     O spacer ocupa todo o espaço livre, sem depender de margin-left num botão que pode estar oculto. */
  var barraConfigurada = null;
  var ordemConfigurada = null;
  var separador = document.createElement('div');
  separador.setAttribute('aria-hidden', 'true');
  separador.style.cssText = 'flex:1 1 auto;min-width:0;height:1px;pointer-events:none;';

  function encaixarBotoesNaBarra() {
    var barra = document.getElementById('time-loop-touchbar');
    if (!barra) { barraConfigurada = null; ordemConfigurada = null; return false; }

    var joystick = barra.querySelector('[aria-label="Joystick de movimento"]');
    var resetCiclo = barra.querySelector('button[aria-label="rst"]');
    var salto = barra.querySelector('button[aria-label="jump"]');
    if (!joystick || !resetCiclo || !salto) return false;

    var ordem = [joystick, separador, apagar, reiniciar, resetCiclo, salto];
    var mudou = barra !== barraConfigurada || !ordemConfigurada;
    if (!mudou) {
      for (var q = 0; q < ordem.length; q++) {
        if (ordem[q] !== ordemConfigurada[q] || barra.children[q] !== ordem[q]) { mudou = true; break; }
      }
    }
    if (mudou) {
      barra.style.display = 'flex';
      barra.style.flexDirection = 'row';
      barra.style.flexWrap = 'nowrap';
      barra.style.alignItems = 'center';
      barra.style.justifyContent = 'space-between';
      barra.style.boxSizing = 'border-box';
      barra.style.gap = '6px';
      barra.style.paddingLeft = '10px';
      barra.style.paddingRight = '10px';
      ordem.forEach(function (el, i) {
        if (barra.children[i] !== el) barra.insertBefore(el, barra.children[i] || null);
      });
      barraConfigurada = barra;
      ordemConfigurada = ordem.slice();
    }

    var compacto = window.innerWidth < 370;
    var diametro = compacto ? 96 : 112;
    var ladoBotao = compacto ? 36 : 42;
    var espaco = compacto ? 4 : 6;
    barra.style.gap = espaco + 'px';
    barra.style.paddingLeft = compacto ? '6px' : '10px';
    barra.style.paddingRight = compacto ? '6px' : '10px';

    joystick.style.position = 'relative';
    joystick.style.order = '0';
    joystick.style.flex = '0 0 ' + diametro + 'px';
    joystick.style.width = diametro + 'px';
    joystick.style.minWidth = diametro + 'px';
    joystick.style.maxWidth = diametro + 'px';
    joystick.style.height = diametro + 'px';
    joystick.style.borderRadius = '50%';
    joystick.style.margin = '0';
    separador.style.flex = '1 1 auto';
    separador.style.minWidth = '0';

    [apagar, reiniciar, resetCiclo, salto].forEach(function (botao) {
      botao.style.position = 'relative';
      botao.style.order = '0';
      botao.style.display = botao === apagar ? botao.style.display : 'flex';
      botao.style.boxSizing = 'border-box';
      botao.style.flex = '0 0 ' + ladoBotao + 'px';
      botao.style.width = ladoBotao + 'px';
      botao.style.minWidth = ladoBotao + 'px';
      botao.style.maxWidth = ladoBotao + 'px';
      botao.style.height = compacto ? '44px' : '50px';
      botao.style.padding = '2px';
      botao.style.margin = '0';
      botao.style.borderRadius = '14px';
      botao.style.touchAction = 'none';
    });
    // O grupo de ações permanece à direita mesmo quando o botão apagar está oculto.
    reiniciar.style.marginLeft = '0';
    return true;
  }

  var cv = document.createElement('canvas'), x = cv.getContext('2d');
  if (!x) return;
  cv.width = 960; cv.height = 544;
  cv.style.cssText = 'position:fixed;left:0;top:0;z-index:2;pointer-events:none';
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
    var rect = base.getBoundingClientRect();
    cv.style.left = rect.left + 'px'; cv.style.top = rect.top + 'px';
    cv.style.width = rect.width + 'px'; cv.style.height = rect.height + 'px';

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
/* ===== FIX TOUCH JOYSTICK (TIME LOOP) =====
   Garante que o joystick e a barra recebem os toques no telemóvel,
   mesmo depois de o melhorias.js reescrever os estilos. */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  function fixTouch() {
    var barra = document.getElementById('time-loop-touchbar');
    var j = document.querySelector('[aria-label="Joystick de movimento"]');
    if (!barra || !j) return;

    // A barra e o joystick nunca podem fazer scroll da página.
    barra.style.touchAction = 'none';
    barra.style.pointerEvents = 'auto';
    barra.style.userSelect = 'none';
    j.style.touchAction = 'none';
    j.style.pointerEvents = 'auto';
    j.style.zIndex = '50';
    j.style.position = 'relative';

    // Os filhos (track/thumb) não podem intercetar o toque.
    var kids = j.querySelectorAll('*');
    for (var i = 0; i < kids.length; i++) {
      kids[i].style.touchAction = 'none';
      kids[i].style.pointerEvents = 'none';
    }

    // Os botões da barra também precisam de receber toques.
    var btns = barra.querySelectorAll('button');
    for (var b = 0; b < btns.length; b++) {
      btns[b].style.touchAction = 'none';
      btns[b].style.pointerEvents = 'auto';
    }
  }

  // Aplica agora e sempre que o layout mudar.
  fixTouch();
  setInterval(fixTouch, 400);
  window.addEventListener('resize', fixTouch);
  window.addEventListener('orientationchange', fixTouch);
  window.addEventListener('tl-room-restarted', fixTouch);
})();
/* ===== VISUAL LIMPO: JOYSTICK TRANSPARENTE SOBRE O JOGO ===== */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  function estilizarTouchbar() {
    var barra = document.getElementById('time-loop-touchbar');
    if (!barra) return;

    // Barra transparente, flutuante e sem fundo preto
    barra.style.background = 'transparent';
    barra.style.borderTop = 'none';
    barra.style.boxShadow = 'none';
    barra.style.backgroundImage = 'none';
    barra.style.height = 'auto';
    barra.style.padding = '0 14px calc(14px + env(safe-area-inset-bottom)) 14px';
    barra.style.bottom = '0';
    barra.style.top = 'auto';
    barra.style.position = 'fixed';
    barra.style.left = '0';
    barra.style.right = '0';
    barra.style.zIndex = '9999';
    barra.style.pointerEvents = 'none'; // só os controlos recebem toques
    barra.style.justifyContent = 'space-between';
    barra.style.alignItems = 'flex-end';

    var joystick = barra.querySelector('[aria-label="Joystick de movimento"]');
    if (joystick) {
      // Joystick translúcido por cima do jogo
      joystick.style.position = 'fixed';
      joystick.style.left = '18px';
      joystick.style.bottom = 'calc(18px + env(safe-area-inset-bottom))';
      joystick.style.width = '120px';
      joystick.style.height = '120px';
      joystick.style.minWidth = '120px';
      joystick.style.maxWidth = '120px';
      joystick.style.flex = '0 0 auto';
      joystick.style.borderRadius = '50%';
      joystick.style.background = 'radial-gradient(circle at 42% 35%, rgba(255,255,255,0.28), rgba(255,255,255,0.08) 62%, rgba(9,20,39,0.35))';
      joystick.style.border = '2px solid rgba(255,255,255,0.72)';
      joystick.style.boxShadow = '0 0 18px rgba(80,180,255,0.35), inset 0 0 12px rgba(255,255,255,0.14)';
      joystick.style.backdropFilter = 'blur(3px)';
      joystick.style.webkitBackdropFilter = 'blur(3px)';
      joystick.style.touchAction = 'none';
      joystick.style.pointerEvents = 'auto';
      joystick.style.zIndex = '10000';

      var kids = joystick.querySelectorAll('*');
      for (var i = 0; i < kids.length; i++) {
        kids[i].style.touchAction = 'none';
        kids[i].style.pointerEvents = 'none';
      }
      var thumb = joystick.children[1];
      if (thumb) {
        thumb.style.background = 'radial-gradient(circle at 35% 28%, rgba(255,255,255,0.95), rgba(220,231,238,0.75) 55%, rgba(130,150,168,0.65) 100%)';
        thumb.style.border = '2px solid rgba(255,255,255,0.9)';
        thumb.style.boxShadow = '0 2px 10px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.75)';
      }
    }

    // Botões da barra: transparentes e flutuantes à direita
    var btns = barra.querySelectorAll('button');
    for (var b = 0; b < btns.length; b++) {
      var bt = btns[b];
      if (bt === joystick) continue;
      bt.style.position = 'relative';
      bt.style.pointerEvents = 'auto';
      bt.style.background = 'rgba(10,28,58,0.55)';
      bt.style.border = '2px solid rgba(140,235,209,0.85)';
      bt.style.color = '#fff2df';
      bt.style.boxShadow = '0 0 16px rgba(80,200,220,0.35), inset 0 1px 4px rgba(255,255,255,0.18)';
      bt.style.backdropFilter = 'blur(4px)';
      bt.style.webkitBackdropFilter = 'blur(4px)';
      bt.style.height = '54px';
      bt.style.minWidth = '54px';
      bt.style.width = '54px';
      bt.style.flex = '0 0 54px';
      bt.style.borderRadius = '16px';
      bt.style.fontSize = '22px';
    }

    // O separador (espaçador) continua a empurrar os botões para a direita
    var spacer = barra.querySelector('div[aria-hidden="true"]');
    if (spacer) {
      spacer.style.flex = '1 1 auto';
      spacer.style.minWidth = '0';
      spacer.style.pointerEvents = 'none';
    }
  }

  estilizarTouchbar();
  setInterval(estilizarTouchbar, 500);
  window.addEventListener('resize', estilizarTouchbar);
  window.addEventListener('orientationchange', estilizarTouchbar);
})();
