/* TIME LOOP - ajustes.js: carrega main.js já com as melhorias */
(function () {
  /* Botões: setas juntas à esquerda, salto grande à direita, fundo transparente */
  var css = document.createElement('style');
  var b = '#time-loop-touchbar button';
  css.textContent =
    '#time-loop-touchbar{background:transparent!important;border:0!important;pointer-events:none!important;' +
    'height:84px!important;padding:0 10px 8px!important;gap:10px!important;justify-content:flex-start!important;align-items:flex-end!important}' +
    b + '{pointer-events:auto!important;order:5;flex:0 0 52px!important;min-width:0!important;height:52px!important;opacity:.75}' +
    b + '[aria-label="left"],' + b + '[aria-label="right"]{order:1;flex:0 0 72px!important;height:68px!important}' +
    b + '[aria-label="right"]{order:2;margin-right:auto!important}' +
    b + '[aria-label="jump"]{order:9;flex:0 0 86px!important;height:80px!important;font-size:34px!important}';
  document.head.appendChild(css);
  function correr(codigo) {
    var s = document.createElement('script');
    s.textContent = codigo;
    document.body.appendChild(s);
  }
  function original() {
    var s = document.createElement('script');
    s.src = 'js/main.js';
    document.body.appendChild(s);
  }
  fetch('js/main.js', { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) throw new Error('main.js');
    return r.text();
  }).then(function (c) {
    /* 1. Repor os efeitos em 3D */
    c = c.replace('TL3D.render(game,time);drawHUD();', function () {
      return "TL3D.render(game,time);drawEchoFeedback();" +
        "if(ring){ctx.save();ctx.globalAlpha=Math.max(0,1-ring.t/.9);ctx.strokeStyle='#62f3ff';ctx.lineWidth=4;ctx.beginPath();ctx.arc(ring.x,ring.y,ring.t*430,0,Math.PI*2);ctx.stroke();ctx.restore();}" +
        "drawParticles();if(flash>0){ctx.globalAlpha=flash*.3;rect(0,0,VW,VH,flashCol);ctx.globalAlpha=1;}drawHUD();";
    });
    /* 2. Instruções só nos primeiros 6 segundos */
    var a = 'round(105,55,VW-210,53,8,', b = "text(g[1],VW/2,96,12,'#d7e8f7');";
    if (c.indexOf(a) >= 0 && c.indexOf(b) >= 0 && c.indexOf('game.loopT<6') < 0) {
      c = c.replace(a, function () { return 'if(stats.loops===0&&game.loopT<6){' + a; })
           .replace(b, function () { return b + '}'; });
    }
    /* 3. Textos das salas novas */
    [['SOBREVIVE AO CICLO', 'Calcula os saltos antes do reinício temporal.', 'ABISMOS', 'Salto duplo nos fossos. Cuidado com o laser móvel.'],
     ['COORDENA OS ECOS', 'Usa ciclos diferentes para ativar os dois botões.', 'ALTO E BAIXO', 'Duas sombras, duas placas. Salta o plasma do alien.'],
     ['RECUPERA A CHAVE', 'Abre o caminho e alcança a chave.', 'COFRE SUSPENSO', 'Uma sombra abre a porta. Sobe para apanhar a chave.'],
     ['PORTA TEMPORAL', 'Ativa o interruptor e atravessa rapidamente.', 'CONTRA-RELÓGIO', 'Sombra no interruptor. Foge ao laser e ao plasma.']
    ].forEach(function (t) {
      c = c.replace("['" + t[0] + "','" + t[1] + "']", function () { return "['" + t[2] + "','" + t[3] + "']"; });
    });
    /* 4. Estrelas no ecrã de vitória */
    var v = "text('SALA '+(levelIdx+1)+'  //  '+game.level.name,VW/2,180,15,'#dffaff');";
    c = c.replace(v, function () {
      return v + "var need=game.level.plates.length+game.level.switches.length;" +
        "var est=stats.loops<=need?3:(stats.loops<=need+2?2:1);" +
        "text('★★★'.slice(0,est)+'☆☆☆'.slice(0,3-est),VW/2,254,32,'#ffd66b');";
    });
    /* 5. Ecrã maior e topo arrumado */
    c = c.replace('barH=(touchDevice?(full?72:96):0)', 'barH=(touchDevice?44:0)');
    c = c.replace('var hx=VW-220;', 'var hx=VW-265;');
    c = c.replace('x=(VW-w)/2,y=116;', 'x=(VW-w)/2,y=54;');
    c = c.replace('if(tutorialTipTime<=0||!tutorialTip)return;', 'if(tutorialTipTime<=0||!tutorialTip||(stats.loops===0&&game.loopT<6))return;');
    correr(c);
  }).catch(original);
})();
