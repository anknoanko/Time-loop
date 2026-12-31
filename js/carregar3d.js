/* TIME LOOP - carregar3d.js: carrega renderer3d.js já com as melhorias */
(function () {
  window.TL_asteroides = function (T, L, group) {
    var semente = 7;
    function az() { semente = (semente * 16807) % 2147483647; return semente / 2147483647; }
    function rocha(largura) {
      var cv = document.createElement('canvas'); cv.width = largura * 3; cv.height = 96;
      var x = cv.getContext('2d'); x.scale(3, 3);
      function contorno() {
        x.beginPath(); x.moveTo(0, 2);
        for (var i = 8; i < largura; i += 8) x.lineTo(i, az() * 2);
        x.lineTo(largura, 2); x.lineTo(largura - az() * 5, 13); x.lineTo(largura - 2 - az() * 7, 24);
        for (var j = largura - 10; j > 6; j -= 9 + az() * 6) x.lineTo(j, 22 + az() * 10);
        x.lineTo(3 + az() * 6, 24); x.lineTo(az() * 4, 13); x.closePath();
      }
      contorno();
      var g = x.createLinearGradient(0, 0, 0, 32);
      g.addColorStop(0, '#8d715f'); g.addColorStop(0.3, '#5b463f'); g.addColorStop(1, '#1f1720');
      x.fillStyle = g; x.fill(); x.save(); x.clip();
      for (var f = 0; f < largura / 7; f++) { /* faces da rocha */
        var fx = az() * largura, fy = 6 + az() * 22;
        x.fillStyle = f % 2 ? 'rgba(255,220,190,.10)' : 'rgba(0,0,0,.22)';
        x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx + 6 + az() * 9, fy + az() * 5); x.lineTo(fx + az() * 7, fy + 6 + az() * 8); x.fill();
      }
      for (var k = 0; k < largura / 26; k++) { /* crateras */
        var cx = 6 + az() * (largura - 12), cy = 10 + az() * 12, r = 2 + az() * 3;
        x.fillStyle = 'rgba(15,8,12,.6)'; x.beginPath(); x.ellipse(cx, cy, r * 1.3, r, 0, 0, 6.29); x.fill();
        x.strokeStyle = 'rgba(225,185,160,.45)'; x.lineWidth = 0.8; x.beginPath(); x.ellipse(cx, cy, r * 1.3, r, 0, 0.2, 2.9); x.stroke();
      }
      x.fillStyle = '#c9a58a'; x.fillRect(0, 0, largura, 3); /* topo onde se pisa */
      x.restore();
      var t = new T.CanvasTexture(cv);
      if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
      return t;
    }
    L.grid.forEach(function (linha, r) {
      for (var c = 0; c < linha.length; c++) {
        if (linha[c] !== 1) continue;
        var n = 1;
        while (linha[c + n] === 1 && n < 7) n++;
        var w = n * 32;
        var p = new T.Mesh(new T.PlaneGeometry(w, 32),
          new T.MeshBasicMaterial({ map: rocha(w), transparent: true, toneMapped: false }));
        p.position.set(c * 32 + w / 2, 544 - r * 32 - 16, 2);
        group.add(p);
        c += n - 1;
      }
    });
  };
  function original() {
    var s = document.createElement('script');
    s.src = 'js/renderer3d.js';
    document.body.appendChild(s);
  }
  var trocas = [
    /* saída um pouco mais acima e astronauta com brilho */
    ['var e=L.exit,ex=e.x+e.w/2,ey=e.y+e.h/2,', 'var e=L.exit,ex=e.x+e.w/2,ey=e.y+e.h/2-14,'],
    ['var aura=halo(g,0,H,ghost?64:48,ghost?0x38dfff:0x4caeff,ghost?.42:.14);', 'var aura=halo(g,0,H,ghost?64:58,ghost?0x38dfff:0x8fdcff,ghost?.42:.34);'],
    ["u.aura.material.opacity=u.ghost?.28+.12*Math.sin(t*6):.08+", "u.aura.material.opacity=u.ghost?.28+.12*Math.sin(t*6):.3+"],
    /* fundo realista (imagem) */
    ['scene.background=bg;', 'scene.background=bg;new T.TextureLoader().load("js/fundo.jpg",function(t){if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;renderer.toneMapping===T.ACESFilmicToneMapping&&(renderer.toneMappingExposure=1.12);scene.background=t;});'],
    /* fundo limpo: sem anéis, torres, riscos nem partículas */
    ['var decor=new T.Group();group.add(decor);', 'var decor=new T.Group();'],
    ['var parallax=new T.Group();scene.add(parallax);', 'var parallax=new T.Group();'],
    ['for(var q=0;q<34;q++){', 'for(var q=0;q<0;q++){'],
    ['for(var arm=0;arm<2;arm++){', 'for(var arm=0;arm<0;arm++){'],
    /* asteroides novos: desliga as "pedras" antigas e desenha rocha */
    ['c<L.grid[r].length;c++)if(L.grid[r][c]===1){', 'c<L.grid[r].length;c++)if(L.grid[r][c]===99){'],
    ['L.oneways.forEach(function(o){', 'window.TL_asteroides(T,L,group);L.oneways.forEach(function(o){'],
    /* astronauta à escala do jogo, com os pés no chão */
    ['g.scale.set(1.76,1.68,1.68);', 'g.scale.set(1.25,1.19,1.19);'],
    ['var footOffset=43.5-(e.h/2);', 'var footOffset=31-(e.h/2);'],
    /* mochila sempre nas costas */
    ['if(u.packRoot)u.packRoot.position.set(0,-2.8,vx<-.1?15.8:-15.8);', 'if(u.packRoot)u.packRoot.position.set(0,-2.8,-11);'],
    /* menos edifícios: mais espaço sideral */
    ['tower(118,105,96,330,0xb47ae0,false);', ''],
    ['tower(852,150,112,275,0xe39a69,true);', ''],
    ['var bridge=new T.Group();decor.add(bridge);', 'var bridge=new T.Group();'],
    /* relógio do ciclo ao fundo */
    ['player=astronaut(false);',
      "(function(){var clock=new T.Group(),hand=new T.Group();clock.position.set(480,H-250,-40);group.add(clock);" +
      "var m=new T.MeshBasicMaterial({color:0x8ff3ff,transparent:true,opacity:.22,depthWrite:false});" +
      "mesh(clock,new T.TorusGeometry(112,2,8,64),m,0,0,0);" +
      "for(var h=0;h<12;h++){var a=h*Math.PI/6;mesh(clock,new T.BoxGeometry(4,h%3?10:18,1),m,Math.sin(a)*98,Math.cos(a)*98,0).rotation.z=-a;}" +
      "clock.add(hand);mesh(hand,new T.BoxGeometry(5,88,1),m,0,44,0);mesh(hand,new T.CircleGeometry(8,20),m,0,0,1);" +
      "add(hand,function(o,game){o.rotation.z=-game.loopT/game.level.loopTime*Math.PI*2;});})();player=astronaut(false);"]
  ];
  fetch('js/renderer3d.js', { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) throw new Error('renderer3d.js');
    return r.text();
  }).then(function (c) {
    trocas.forEach(function (t) {
      if (c.indexOf(t[0]) < 0) console.warn('TIME LOOP: melhoria não aplicada:', t[0]);
      c = c.replace(t[0], function () { return t[1]; });
    });
    var s = document.createElement('script');
    s.textContent = c;
    document.body.appendChild(s);
  }).catch(original);
})();
