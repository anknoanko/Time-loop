/* TIME LOOP - levels.js: 20 níveis + políticas de verificação */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TLLevels = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // chão com buracos: gaps = [[inicioCol, fimCol], ...]
  function F(gaps) {
    var rects = [], start = 0, gs = (gaps || []).slice().sort(function (a, b) { return a[0] - b[0]; });
    for (var i = 0; i < gs.length; i++) { rects.push([start, 16, gs[i][0] - start, 1]); start = gs[i][1] + 1; }
    rects.push([start, 16, 30 - start, 1]);
    return rects;
  }
  // Política de solução (usada pelo verificador de testes):
  //   {go:x, hop:[..]}  andar até x (saltando nos pontos indicados)
  //   {wait:s}          esperar até ao segundo s do ciclo
  //   {boardE:i, cx:x}  entrar no elevador i, centrando-se em x
  //   {rideE:i, topY:y} subir no elevador i e sair quando atingir y
  //   {rideM:i, exit:x} atravessar na plataforma móvel i até x
  function lvl(name, hint, def) { def.name = name; def.hint = hint; return def; }

  var LEVELS = [

  lvl('Despertar', 'Aprende a mexer-te: anda e salta sobre o buraco.',
    { spawn: [1, 15], exit: [27, 16], solids: F([[13, 14]]), orbs: [[7, 15]],
      policy: [[{ go: 940, hop: [400] }]] }),

  lvl('O Relógio', 'O tempo volta atrás a cada 15 segundos. Aprende o ritmo.',
    { spawn: [1, 15], exit: [27, 16], solids: F([[8, 8], [16, 16], [24, 24]]), orbs: [[4, 15], [12, 15], [20, 15]],
      policy: [[{ go: 940, hop: [240, 496, 752] }]] }),

  lvl('Eco', 'Grava a tua espera: num novo ciclo, o teu fantasma segura o botão por ti.',
    { spawn: [1, 15], exit: [27, 16], solids: F([]), doors: [{ c: 12, r: 14, h: 2 }], plates: [{ c: 5, r: 16 }], orbs: [[18, 15]],
      policy: [[{ go: 150 }], [{ go: 940 }]] }),

  lvl('Dupla', 'Duas portas, dois ecos. Um fantasma por botão.',
    { spawn: [1, 15], exit: [27, 16], solids: F([]), doors: [{ c: 10, r: 14, h: 2 }, { c: 20, r: 14, h: 2 }],
      plates: [{ c: 4, r: 16 }, { c: 14, r: 16 }], orbs: [[16, 15]],
      policy: [[{ go: 150 }], [{ go: 405 }], [{ go: 940 }]] }),

  lvl('Laser', 'Lasers matam TI, não os teus ecos. Deixa um fantasma preso no feixe, no botão.',
    { spawn: [1, 15], exit: [27, 16], solids: F([]),
      lasers: [{ c: 10, r: 14, w: 1, h: 3 }], plates: [{ c: 10, r: 16 }], orbs: [[6, 15]],
      policy: [[{ go: 940 }], [{ go: 940 }]] }),

  lvl('A Chave', 'A chave fica contigo entre ciclos. Usa um eco para abrir o caminho.',
    { spawn: [1, 15], exit: [27, 16], solids: F([]), doors: [{ c: 10, r: 14, h: 2 }],
      plates: [{ c: 5, r: 16 }], key: [16, 15], orbs: [[20, 15]],
      policy: [[{ go: 150 }], [{ go: 940 }]] }),

  lvl('Travessia', 'Plataformas móveis obedecem ao relógio. Caminha para cima dela e atravessa.',
    { spawn: [1, 15], exit: [26, 16], solids: F([[10, 19]]),
      movers: [{ c: 7, r: 16, w: 3, h: 1, c2: 20, r2: 16, speed: 2.0 }], orbs: [[14, 13]],
      policy: [[{ go: 200 }, { rideM: 0, exit: 660 }, { go: 940 }]] }),

  lvl('Ascensor', 'O elevador sobe e desce em cada ciclo. Vai até ao topo, de plataforma em plataforma.',
    { spawn: [1, 15], exit: [25, 4], solids: F([]).concat([[10, 12, 3, 1], [15, 9, 3, 1], [20, 6, 3, 1], [24, 4, 4, 1]]),
      elevators: [{ c: 5, r: 16, w: 3, h: 1, r2: 12, speed: 1.5 }], orbs: [[12, 11], [17, 8]],
      policy: [[{ go: 208 }, { boardE: 0, cx: 208 }, { rideE: 0, topY: 390, dir: 1 },
        { go: 400, hop: [410] }, { go: 565, hop: [560] }, { go: 730, hop: [725] }, { go: 840 }]] }),

  lvl('Tempo Contado', 'Interruptores abrem portas por poucos segundos. Corre contra o relógio.',
    { spawn: [1, 15], exit: [26, 16], solids: F([]),
      switches: [{ c: 3, r: 16, time: 3.5 }], doors: [{ c: 18, r: 14, h: 2 }], orbs: [[10, 15]],
      policy: [[{ go: 940 }]] }),

  lvl('Companheiro', 'O teu eco carrega no interruptor à mesma hora de sempre. Espera junto à porta e entra na janela.',
    { spawn: [2, 15], exit: [27, 16], solids: F([]),
      switches: [{ c: 26, r: 16, time: 2.0 }], doors: [{ c: 8, r: 14, h: 2 }], orbs: [[14, 15]],
      policy: [[{ go: 940 }], [{ go: 940 }]] }),

  lvl('Três de Nós', 'Três portas, três botões, três versões tuas. Um ciclo para cada posto.',
    { spawn: [1, 15], exit: [28, 16], solids: F([]),
      doors: [{ c: 8, r: 14, h: 2 }, { c: 16, r: 14, h: 2 }, { c: 24, r: 14, h: 2 }],
      plates: [{ c: 4, r: 16 }, { c: 12, r: 16 }, { c: 20, r: 16 }], orbs: [[10, 15]],
      policy: [[{ go: 150 }], [{ go: 405 }], [{ go: 660 }], [{ go: 940 }]] }),

  lvl('Enxame', 'Três paredes de laser. Cada eco morre numa — e fica lá, no botão.',
    { spawn: [1, 15], exit: [28, 16], solids: F([]),
      lasers: [{ c: 6, r: 14, w: 1, h: 3 }, { c: 14, r: 14, w: 1, h: 3 }, { c: 22, r: 14, w: 1, h: 3 }],
      plates: [{ c: 6, r: 16 }, { c: 14, r: 16 }, { c: 22, r: 16 }], orbs: [[10, 15], [18, 15]],
      policy: [[{ go: 940 }], [{ go: 940 }], [{ go: 940 }], [{ go: 940 }]] }),

  lvl('Circuito', 'O teu eco repete a viagem na plataforma ao milissegundo. Confiar é a chave.',
    { spawn: [1, 15], exit: [27, 16], solids: F([[10, 19]]),
      movers: [{ c: 7, r: 16, w: 3, h: 1, c2: 20, r2: 16, speed: 2.0 }],
      doors: [{ c: 24, r: 14, h: 2 }], plates: [{ c: 22, r: 16 }], orbs: [[14, 13]],
      policy: [[{ go: 200 }, { rideM: 0, exit: 660 }, { go: 720 }],
               [{ go: 200 }, { rideM: 0, exit: 660 }, { go: 940 }]] }),

  lvl('Vigia Alto', 'O botão fica no alto. Um eco sobe de elevador e vigia a porta por ti.',
    { spawn: [1, 15], exit: [27, 16], solids: F([]).concat([[8, 5, 4, 1]]),
      elevators: [{ c: 5, r: 16, w: 3, h: 1, r2: 5, speed: 1.5 }],
      doors: [{ c: 20, r: 14, h: 2 }], plates: [{ c: 9, r: 5 }], orbs: [[16, 15]],
      policy: [[{ go: 208 }, { boardE: 0, cx: 208 }, { rideE: 0, topY: 165, dir: 1 }, { go: 300 }],
               [{ go: 940 }]] }),

  lvl('Janela', 'O interruptor fica longe demais para chegares a tempo. O teu eco abre a janela — espera por ela.',
    { spawn: [1, 15], exit: [27, 16], solids: F([]), oneways: [[4, 13, 4]],
      doors: [{ c: 5, r: 14, h: 2 }], switches: [{ c: 26, r: 16, time: 2.5 }], orbs: [[16, 15]],
      policy: [[{ go: 850, hop: [110] }, { go: 140 }],
               [{ wait: 4.4 }, { go: 940 }]] }),

  lvl('Sob Fogo', 'Atravessa o fosso de lasers na plataforma; o eco anterior apaga a parede final.',
    { spawn: [1, 15], exit: [27, 16], solids: F([[10, 19]]),
      movers: [{ c: 7, r: 16, w: 3, h: 1, c2: 20, r2: 16, speed: 2.0 }],
      lasers: [{ c: 10, r: 16, w: 10, h: 1 }, { c: 22, r: 14, w: 1, h: 3 }],
      plates: [{ c: 22, r: 16 }], orbs: [[14, 13]],
      policy: [[{ go: 200 }, { rideM: 0, exit: 660 }, { go: 940 }],
               [{ go: 200 }, { rideM: 0, exit: 660 }, { go: 940 }]] }),

  lvl('O Cofre', 'Chave, duas portas, dois ecos. Abre o cofre e sai.',
    { spawn: [1, 15], exit: [28, 16], solids: F([]),
      doors: [{ c: 10, r: 14, h: 2 }, { c: 22, r: 14, h: 2 }],
      plates: [{ c: 6, r: 16 }, { c: 17, r: 16 }], key: [15, 15], orbs: [[19, 15]],
      policy: [[{ go: 205 }], [{ go: 560 }], [{ go: 940 }]] }),

  lvl('Relógio Central', 'Sobe ao interruptor do alto: o teu eco fica lá em cima, a abrir a porta para sempre.',
    { spawn: [2, 15], exit: [27, 16], solids: F([]).concat([[22, 4, 4, 1]]),
      elevators: [{ c: 19, r: 16, w: 3, h: 1, r2: 4, speed: 1.5 }],
      switches: [{ c: 24, r: 4, time: 3.0 }], doors: [{ c: 10, r: 14, h: 2 }], orbs: [[15, 15]],
      policy: [[{ go: 650 }, { boardE: 0, cx: 656 }, { rideE: 0, topY: 135, dir: 1 }, { go: 782 }],
               [{ go: 290 }, { wait: 5.6 }, { go: 940 }]] }),

  lvl('Câmara Tripla', 'Portas e lasers em série. Três ecos, três postos. Ninguém se move do sítio.',
    { spawn: [1, 15], exit: [28, 16], solids: F([]),
      doors: [{ c: 8, r: 14, h: 2 }, { c: 16, r: 14, h: 2 }],
      lasers: [{ c: 24, r: 14, w: 1, h: 3 }],
      plates: [{ c: 4, r: 16 }, { c: 12, r: 16 }, { c: 24, r: 16 }], orbs: [[20, 15]],
      policy: [[{ go: 150 }], [{ go: 405 }], [{ go: 940 }], [{ go: 940 }]] }),

  lvl('TIME LOOP', 'Tudo o que aprendeste: eco no botão, eco no laser, chave, plataforma sobre o fosso. Acaba isto.',
    { spawn: [1, 15], exit: [28, 16], solids: F([[21, 24]]),
      doors: [{ c: 8, r: 14, h: 2 }],
      lasers: [{ c: 16, r: 14, w: 1, h: 3 }, { c: 21, r: 16, w: 4, h: 1 }],
      plates: [{ c: 4, r: 16 }, { c: 16, r: 16 }],
      movers: [{ c: 18, r: 16, w: 3, h: 1, c2: 24, r2: 16, speed: 2.2 }],
      key: [12, 15], orbs: [[10, 15], [19, 13]],
      policy: [[{ go: 150 }],
               [{ go: 940 }],
               [{ go: 540 }, { rideM: 0, exit: 780 }, { go: 940 }]] })
  ];

  return { LEVELS: LEVELS };
});
