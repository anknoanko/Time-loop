/* TIME LOOP - ajustes.js: carrega main.js já com as melhorias */
(function () {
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
    correr(c);
  }).catch(original);
})();
