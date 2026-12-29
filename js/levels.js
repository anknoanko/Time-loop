/* TIME LOOP - levels.js: 20 níveis revistos com dificuldade progressiva */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TLLevels = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Chão na linha 16; gaps = [[coluna inicial, coluna final], ...].
  function F(gaps) {
    var rects = [], start = 0;
    var gs = (gaps || []).slice().sort(function (a, b) { return a[0] - b[0]; });
    for (var i = 0; i < gs.length; i++) {
      if (gs[i][0] > start) rects.push([start, 16, gs[i][0] - start, 1]);
      start = gs[i][1] + 1;
    }
    if (start < 30) rects.push([start, 16, 30 - start, 1]);
    return rects;
  }
  function lvl(name, hint, def) { def.name = name; def.hint = hint; return def; }

  var LEVELS = [
    lvl('Despertar', 'Primeiro teste: três fossos curtos. Mede os saltos e não corras às cegas.',
      { spawn: [1, 15], exit: [27, 16], solids: F([[7, 8], [15, 16], [23, 24]]),
        orbs: [[5, 15], [12, 15], [20, 15]], policy: [[{ go: 940, hop: [300, 565, 820] }]] }),

    lvl('O Relógio', 'O ciclo não abranda. Salta os fossos e usa as plataformas elevadas para ganhar terreno.',
      { spawn: [1, 15], exit: [27, 16], solids: F([[6, 7], [13, 14], [20, 21]])
          .concat([[9, 13, 2, 1], [17, 10, 2, 1], [24, 13, 2, 1]]),
        orbs: [[4, 12], [12, 9], [20, 12]], policy: [[{ go: 940, hop: [220, 450, 700] }]] }),

    lvl('Eco', 'Deixa o teu eco na placa. No ciclo seguinte, atravessa a porta e o fosso.',
      { spawn: [1, 15], exit: [27, 16], solids: F([[17, 19]]),
        doors: [{ c: 12, r: 0, h: 17, g: 0 }], plates: [{ c: 5, r: 15, echoOnly: true}], orbs: [[9, 15], [22, 15]],
        policy: [[{ go: 150 }], [{ go: 940 }]] }),

    lvl('Dupla', 'Duas placas, duas portas e dois fossos. Cada eco tem de ficar no posto certo.',
      { spawn: [1, 15], exit: [27, 16], solids: F([[7, 8], [17, 18], [24, 24]])
          .concat([[12, 12, 2, 1]]),
        doors: [{ c: 10, r: 0, h: 17, g: 0 }, { c: 21, r: 0, h: 17, g: 1 }],
        plates: [{ c: 4, r: 15, g: 0, echoOnly: true}, { c: 14, r: 15, g: 1, echoOnly: true}], orbs: [[12, 11], [19, 15]],
        policy: [[{ go: 150 }], [{ go: 405 }], [{ go: 940 }]] }),

    lvl('Laser', 'Os ecos sobrevivem aos lasers. Deixa um eco em cada placa para desligar as barreiras de energia junto ao chão e atravessa.',
      { spawn: [1, 15], exit: [27, 16], solids: F([[15, 17]]),
        // Feixes baixos, colocados ao nível do chão (não atravessam o ecrã todo).
        lasers: [{ c: 10, r: 13, w: 1, h: 3, g: 0 }, { c: 20, r: 13, w: 1, h: 3, g: 1 }],
        // Placas em terreno seguro, antes de cada feixe.
        plates: [{ c: 6, r: 15, g: 0, echoOnly: true}, { c: 18, r: 15, g: 1, echoOnly: true}], orbs: [[8, 15], [13, 15], [24, 15]],
        policy: [[{ go: 940 }], [{ go: 940 }]] }),

    lvl('A Chave', 'A chave é tua para sempre, mas o caminho até ela está protegido. Abre a porta com um eco e salta os bloqueios.',
      { spawn: [1, 15], exit: [27, 16], solids: F([[13, 14], [21, 22]])
          .concat([[7, 13, 2, 1], [17, 11, 2, 1]]),
        doors: [{ c: 10, r: 0, h: 17, g: 0 }], plates: [{ c: 5, r: 15, echoOnly: true}], key: [18, 10],
        orbs: [[8, 11], [24, 15]], policy: [[{ go: 150 }], [{ go: 940 }]] }),

    lvl('Travessia', 'Deixa um eco na placa inicial para desligar o laser. Depois atravessa o fosso na plataforma móvel e salta para a margem final.',
      { spawn: [1, 15], exit: [27, 16], solids: F([[8, 21]]),
        movers: [{ c: 6, r: 16, w: 3, h: 1, c2: 22, r2: 16, speed: 2.2 }],
        lasers: [{ c: 23, r: 13, w: 1, h: 3, g: 0 }], plates: [{ c: 3, r: 15, g: 0, echoOnly: true }], orbs: [[13, 13], [19, 13]],
        policy: [[{ go: 200 }, { rideM: 0, exit: 660 }, { go: 940 }]] }),

    lvl('Ascensor', 'Deixa um eco na placa junto à entrada para desligar o laser. Usa o elevador e aterra nas plataformas estreitas.',
      { spawn: [1, 15], exit: [26, 4], solids: F([]).concat([[9, 13, 3, 1], [14, 10, 3, 1], [19, 7, 3, 1], [24, 4, 4, 1], [5, 8, 2, 1]]),
        elevators: [{ c: 4, r: 16, w: 3, h: 1, r2: 11, speed: 1.8 }],
        lasers: [{ c: 13, r: 13, w: 1, h: 3, g: 0 }], plates: [{ c: 2, r: 15, g: 0, echoOnly: true }], orbs: [[10, 12], [15, 9], [20, 6]],
        policy: [[{ go: 208 }, { boardE: 0, cx: 176 }, { rideE: 0, topY: 360, dir: 1 }, { go: 400, hop: [410] }, { go: 565, hop: [560] }, { go: 730, hop: [725] }, { go: 840 }]] }),

    lvl('Tempo Contado', 'O interruptor só mantém a porta aberta por pouco tempo. Salta os obstáculos e aproveita cada segundo.',
      { spawn: [1, 15], exit: [27, 16], solids: F([[11, 12], [22, 23]])
          .concat([[6, 13, 2, 1], [16, 13, 2, 1]]),
        switches: [{ c: 3, r: 15, time: 3.2, echoOnly: true}], doors: [{ c: 18, r: 0, h: 17, g: 0 }],
        orbs: [[9, 10], [20, 15]], policy: [[{ go: 940 }]] }),

    lvl('Companheiro', 'Deixa um eco no interruptor da entrada e outro na placa antes do laser. Só depois atravessa a porta e a barreira de energia.',
      { spawn: [2, 15], exit: [28, 16], solids: F([[12, 13], [20, 21]])
          .concat([[5, 13, 2, 1], [16, 12, 2, 1]]),
        switches: [{ c: 3, r: 15, time: 12.0, g: 0, echoOnly: true}], doors: [{ c: 8, r: 0, h: 17, g: 0 }],
        lasers: [{ c: 18, r: 13, w: 1, h: 3, g: 1 }], plates: [{ c: 12, r: 15, g: 1, echoOnly: true }], orbs: [[6, 11], [15, 10], [24, 15]],
        policy: [[{ go: 940 }], [{ go: 940 }]] }),

    lvl('Três de Nós', 'Três ecos têm de ficar em três placas diferentes. Entre cada posto há um fosso: prepara cada gravação.',
      { spawn: [1, 15], exit: [28, 16], solids: F([[7, 7], [15, 15], [23, 23]]),
        doors: [{ c: 8, r: 0, h: 17, g: 0 }, { c: 16, r: 0, h: 17, g: 1 }, { c: 24, r: 0, h: 17, g: 2 }],
        plates: [{ c: 4, r: 15, g: 0, echoOnly: true}, { c: 12, r: 15, g: 1, echoOnly: true}, { c: 20, r: 15, g: 2, echoOnly: true}], orbs: [[10, 15], [18, 15]],
        policy: [[{ go: 150 }], [{ go: 405 }], [{ go: 660 }], [{ go: 940 }]] }),

    lvl('Enxame', 'Três corredores de segurança. Mantém as placas pressionadas pelos ecos e escolhe bem o momento de atravessar.',
      { spawn: [1, 15], exit: [28, 16], solids: F([[10, 11], [18, 19], [25, 25]]),
        lasers: [{ c: 6, r: 13, w: 1, h: 3, g: 0 }, { c: 14, r: 13, w: 1, h: 3, g: 1 }, { c: 22, r: 13, w: 1, h: 3, g: 2 }],
        plates: [{ c: 6, r: 15, g: 0, echoOnly: true}, { c: 14, r: 15, g: 1, echoOnly: true}, { c: 22, r: 15, g: 2, echoOnly: true}],
        orbs: [[9, 11], [17, 10], [26, 15]], policy: [[{ go: 940 }], [{ go: 940 }], [{ go: 940 }], [{ go: 940 }]] }),

    lvl('Circuito', 'A plataforma repete sempre o mesmo trajeto. Um eco mantém a placa ativa; tu tens de sincronizar a travessia e saltar para a saída.',
      { spawn: [1, 15], exit: [27, 16], solids: F([[9, 20]]).concat([[23, 13, 2, 1]]),
        movers: [{ c: 6, r: 16, w: 3, h: 1, c2: 21, r2: 16, speed: 2.1 }],
        doors: [{ c: 24, r: 0, h: 17, g: 0 }], plates: [{ c: 4, r: 15, g: 0, echoOnly: true}],
        lasers: [{ c: 21, r: 13, w: 1, h: 3, g: 0 }], orbs: [[13, 13], [19, 13]],
        policy: [[{ go: 200 }, { rideM: 0, exit: 660 }, { go: 720 }], [{ go: 200 }, { rideM: 0, exit: 660 }, { go: 940 }]] }),

    lvl('Vigia Alto', 'O posto de vigia está no alto e o barreira de energia protege a aproximação. Sobe, aterra na plataforma e deixa um eco na placa.',
      { spawn: [1, 15], exit: [27, 16], solids: F([[14, 16]]).concat([[8, 5, 4, 1], [14, 9, 3, 1], [19, 12, 3, 1]]),
        elevators: [{ c: 4, r: 16, w: 3, h: 1, r2: 6, speed: 1.7 }],
        lasers: [{ c: 12, r: 13, w: 1, h: 3, g: 1 }], doors: [{ c: 20, r: 0, h: 17, g: 0 }],
        plates: [{ c: 9, r: 4, g: 0, echoOnly: true}, { c: 3, r: 15, g: 1, echoOnly: true}], orbs: [[15, 8], [23, 15]],
        policy: [[{ go: 208 }, { boardE: 0, cx: 160 }, { rideE: 0, topY: 165, dir: 1 }, { go: 300 }], [{ go: 940 }]] }),

    lvl('Janela', 'O eco na entrada mantém a porta e o laser desativados durante uma janela curta. Aproveita o tempo para atravessar.',
      { spawn: [1, 15], exit: [28, 16], solids: F([[10, 11], [18, 19], [24, 24]])
          .concat([[13, 11, 2, 1], [21, 12, 2, 1]]),
        doors: [{ c: 5, r: 0, h: 17, g: 0 }], switches: [{ c: 3, r: 15, time: 12.0, g: 0, echoOnly: true}],
        lasers: [{ c: 16, r: 13, w: 1, h: 3, g: 0 }], orbs: [[8, 11], [17, 9], [23, 15]],
        policy: [[{ go: 850, hop: [110] }, { go: 140 }], [{ wait: 4.4 }, { go: 940 }]] }),

    lvl('Sob Fogo', 'Primeiro deixa um eco na placa inicial para desligar o feixe sobre o fosso. Depois atravessa na plataforma móvel e usa a placa do outro lado para passar pelo último laser.',
      { spawn: [1, 15], exit: [28, 16], solids: F([[9, 21]]).concat([[23, 13, 2, 1]]),
        movers: [{ c: 6, r: 16, w: 3, h: 1, c2: 22, r2: 16, speed: 2.1 }],
        lasers: [{ c: 15, r: 13, w: 1, h: 3, g: 0 }, { c: 24, r: 13, w: 1, h: 3, g: 1 }],
        plates: [{ c: 5, r: 15, g: 0, echoOnly: true}, { c: 24, r: 15, g: 1, echoOnly: true}], orbs: [[13, 13], [19, 13]],
        policy: [[{ go: 200 }, { rideM: 0, exit: 660 }, { go: 940 }], [{ go: 200 }, { rideM: 0, exit: 660 }, { go: 940 }]] }),

    lvl('O Cofre', 'O cofre exige duas placas, dois ecos e uma chave. A passagem final tem um laser: prepara o caminho antes de recolher a chave.',
      { spawn: [1, 15], exit: [28, 16], solids: F([[8, 9], [19, 20], [25, 25]])
          .concat([[12, 13, 3, 1], [21, 11, 2, 1]]),
        doors: [{ c: 10, r: 0, h: 17, g: 0 }, { c: 22, r: 0, h: 17, g: 1 }],
        plates: [{ c: 6, r: 15, g: 0, echoOnly: true}, { c: 17, r: 15, g: 1, echoOnly: true}, { c: 23, r: 15, g: 2, echoOnly: true}], lasers: [{ c: 24, r: 13, w: 1, h: 3, g: 2 }],
        key: [15, 12], orbs: [[12, 12], [20, 10], [26, 15]],
        policy: [[{ go: 205 }], [{ go: 560 }], [{ go: 940 }]] }),

    lvl('Relógio Central', 'Deixa um eco no interruptor da entrada para abrir a porta e outro na placa para desligar o laser. Depois sobe pelo elevador.',
      { spawn: [1, 15], exit: [27, 16], solids: F([[8, 9], [14, 15]])
          .concat([[22, 4, 4, 1], [16, 9, 2, 1]]),
        elevators: [{ c: 18, r: 16, w: 3, h: 1, r2: 4, speed: 1.7 }],
        switches: [{ c: 3, r: 15, time: 12.0, g: 0, echoOnly: true}], doors: [{ c: 10, r: 0, h: 17, g: 0 }],
        lasers: [{ c: 15, r: 13, w: 1, h: 3, g: 1 }], plates: [{ c: 3, r: 15, g: 1, echoOnly: true }], orbs: [[12, 15], [20, 7], [25, 15]],
        policy: [[{ go: 650 }, { boardE: 0, cx: 656 }, { rideE: 0, topY: 135, dir: 1 }, { go: 782 }], [{ go: 290 }, { wait: 5.6 }, { go: 940 }]] }),

    lvl('Câmara Tripla', 'A câmara combina portas, três placas, lasers e fossos. Cada eco tem uma função; não gastes ciclos sem plano.',
      { spawn: [1, 15], exit: [28, 16], solids: F([[6, 6], [14, 14], [22, 22]])
          .concat([[10, 13, 2, 1], [18, 11, 2, 1]]),
        doors: [{ c: 8, r: 0, h: 17, g: 0 }, { c: 16, r: 0, h: 17, g: 1 }],
        lasers: [{ c: 24, r: 13, w: 1, h: 3, g: 2 }, { c: 13, r: 13, w: 1, h: 3, g: 1 }],
        plates: [{ c: 4, r: 15, g: 0, echoOnly: true}, { c: 12, r: 15, g: 1, echoOnly: true}, { c: 24, r: 15, g: 2, echoOnly: true}],
        orbs: [[10, 11], [19, 9], [26, 15]],
        policy: [[{ go: 150 }], [{ go: 405 }], [{ go: 940 }], [{ go: 940 }]] }),

    lvl('TIME LOOP', 'Desafio final: cria os ecos certos, recolhe a chave, desliga os lasers e sincroniza a plataforma. Cada ciclo tem de contar.',
      { spawn: [1, 15], exit: [28, 16], solids: F([[8, 9], [15, 17], [21, 25]])
          .concat([[11, 13, 2, 1], [18, 10, 2, 1], [25, 12, 2, 1]]),
        doors: [{ c: 8, r: 0, h: 17, g: 0 }, { c: 19, r: 0, h: 17, g: 1 }],
        lasers: [{ c: 14, r: 13, w: 1, h: 3, g: 1 }, { c: 23, r: 13, w: 1, h: 3, g: 2 }],
        plates: [{ c: 4, r: 15, g: 0, echoOnly: true}, { c: 16, r: 15, g: 1, echoOnly: true}, { c: 25, r: 15, g: 2, echoOnly: true}],
        switches: [{ c: 27, r: 15, time: 3.5, g: 1, echoOnly: true}],
        movers: [{ c: 17, r: 16, w: 3, h: 1, c2: 25, r2: 16, speed: 2.3 }],
        key: [12, 12], orbs: [[6, 15], [12, 11], [18, 8], [24, 10]],
        policy: [[{ go: 150 }], [{ go: 940 }], [{ go: 540 }, { rideM: 0, exit: 780 }, { go: 940 }]] })
  ];

  return { LEVELS: LEVELS };
});
