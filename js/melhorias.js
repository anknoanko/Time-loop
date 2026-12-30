
/* TIME LOOP - melhorias.js
   Carregar depois de core.js e levels.js e antes de main.js.
*/
(function () {
  'use strict';

  var Core = window.TLCore;
  if (!Core) return;

  /* Efeitos sonoros respeitam a configuração do jogador. */
  function som(nome) {
    if (window.save && window.save.opts && window.save.opts.sound === false) return;
    if (window.AudioSys) {
      try {
        window.AudioSys.sfx(nome);
      } catch (e) {}
    }
  }

  /* Deteta acontecimentos durante a simulação. */
  var passoOriginal = Core.stepGame;

  Core.stepGame = function (g, input) {
    if (!g || !g.player || !g.level) {
      return passoOriginal(g, input);
    }

    var p = g.player;
    var saltos = p.jumpsUsed || 0;
    var cristais = g.orbsGot || 0;

    var placas = (g.level.plates || []).map(function (x) {
      return !!x.pressed;
    });

    var interruptores = (g.level.switches || []).map(function (s) {
      return (g.groups[s.g] || 0) > 0;
    });

    var ev = passoOriginal(g, input);

    if (g.player === p && (p.jumpsUsed || 0) > saltos) {
      som('jump');
    }

    if ((g.orbsGot || 0) > cristais) {
      som('orb');
    }

    if ((g.level.plates || []).some(function (x, i) {
      return !!x.pressed && !placas[i];
    })) {
      som('plate');
    }

    if ((g.level.switches || []).some(function (s, i) {
      return (g.groups[s.g] || 0) > 0 && !interruptores[i];
    })) {
      som('switch');
    }

    return ev;
  };

  /* Corrige textos das instruções. */
  var textos = {
    'Usa as setas para te moveres e S para saltar.':
      '◀ ▶ para andar, ↑ para saltar. Toca 2x: salto duplo.',

    'O teu eco pode manter o botão pressionado.':
      'As placas só funcionam com sombras, não contigo.',

    'EXPERIMENTA: passa pelo botão e deixa a tua sombra repetir esse percurso.':
      'EXPERIMENTA: toca ↑ duas vezes para o salto duplo.'
  };

  var escrever = CanvasRenderingContext2D.prototype.fillText;

  CanvasRenderingContext2D.prototype.fillText = function (s, x, y, max) {
    var t = textos[s] || s;

    if (max === undefined) {
      escrever.call(this, t, x, y);
    } else {
      escrever.call(this, t, x, y, max);
    }
  };

  /* Botão independente para controlar a música. */
  var b = document.createElement('button');

  b.type = 'button';
  b.textContent = '♪';
  b.setAttribute('aria-label', 'Ligar ou desligar música');

  b.style.cssText =
    'position:fixed;right:6px;bottom:106px;' +
    'width:40px;height:40px;z-index:10000;' +
    'border-radius:50%;border:2px solid #65eaff;' +
    'background:#142d4b;color:#fff;' +
    'font:bold 20px monospace;' +
    'box-shadow:0 0 12px rgba(65,220,255,.25);';

  b.addEventListener('click', function () {
    var s = window.save;

    if (!s || !s.opts) return;

    s.opts.music = !s.opts.music;

    b.style.opacity = s.opts.music ? '1' : '0.4';
    b.setAttribute(
      'aria-label',
      s.opts.music ? 'Desligar música' : 'Ligar música'
    );

    if (window.AudioSys) {
      try {
        if (s.opts.music) {
          window.AudioSys.startMusic();
        } else {
          window.AudioSys.stopMusic();
        }
      } catch (e) {}
    }

    try {
      localStorage.setItem('timeloop_save', JSON.stringify(s));
    } catch (e) {}

    b.blur();
  });

  document.body.appendChild(b);

})();

/* CORREÇÕES DE POSIÇÃO DOS NÍVEIS */
(function () {
  'use strict';

  var N = window.TLLevels && window.TLLevels.LEVELS;
  if (!N) return;

  if (N[9] && N[9].plates && N[9].plates[0]) {
    N[9].plates[0].c = 15;
  }

  if (N[19] && N[19].plates) {
    if (N[19].plates[1]) N[19].plates[1].c = 13;
    if (N[19].plates[2]) N[19].plates[2].c = 20;
  }

  if (N[13] && N[13].hint) {
    N[13].hint = N[13].hint.replace(
      'e o barreira',
      'e uma barreira'
    );
  }
})();
