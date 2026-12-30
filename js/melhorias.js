/* TIME LOOP - melhorias.js (carregar depois de core.js e antes de main.js) */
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
  var escrever = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (s, x, y, max) {
    var t = textos[s] || s;
    if (max === undefined) escrever.call(this, t, x, y);
    else escrever.call(this, t, x, y, max);
  };

  /* Botão para ligar e desligar a música a qualquer momento */
  var b = document.createElement('button');
  b.type = 'button';
  b.textContent = '♪';
  b.style.cssText = 'position:fixed;right:6px;bottom:106px;width:40px;height:40px;z-index:10000;' +
    'border-radius:50%;border:2px solid #65eaff;background:#142d4b;color:#fff;font:bold 20px monospace;';
  b.addEventListener('click', function () {
    var s = window.save;
    if (!s) return;
    s.opts.music = !s.opts.music;
    b.style.opacity = s.opts.music ? '1' : '0.4';
    if (window.AudioSys) {
      if (s.opts.music) window.AudioSys.startMusic(); else window.AudioSys.stopMusic();
    }
    try { localStorage.setItem('timeloop_save', JSON.stringify(s)); } catch (e) {}
    b.blur();
  });
  document.body.appendChild(b);
})();

/* Correções de níveis */
(function () {
  var N = window.TLLevels && window.TLLevels.LEVELS;
  if (!N) return;
  N[9].plates[0].c = 15;   /* nível 10: a placa estava sobre um fosso */
  N[19].plates[1].c = 13;  /* nível 20: placa antes do laser */
  N[19].plates[2].c = 20;  /* nível 20: placa em chão firme, antes do laser */
  N[13].hint = N[13].hint.replace('e o barreira', 'e uma barreira');
})();
