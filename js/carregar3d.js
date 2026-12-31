/* TIME LOOP - carregar3d.js | INTEGRAÇÃO VISUAL 19.0
   Preserva a cena e as camadas de profundidade do renderer.
   Mantém física, colisões, controlos, ecos e lógica dos níveis intactos. */
(function () {
  'use strict';

  window.TL_asteroides = function (T, L, group) {
    var semente = 7;
    function az() { semente = (semente * 16807) % 2147483647; return semente / 2147483647; }

    function rocha(largura) {
      var cv = document.createElement('canvas');
      cv.width = largura * 3;
      cv.height = 96;
      var x = cv.getContext('2d');
      x.scale(3, 3);

      function contorno() {
        x.beginPath();
        x.moveTo(0, 2);
        for (var i = 8; i < largura; i += 8) x.lineTo(i, az() * 2);
        x.lineTo(largura, 2);
        x.lineTo(largura - az() * 5, 13);
        x.lineTo(largura - 2 - az() * 7, 24);
        for (var j = largura - 10; j > 6; j -= 9 + az() * 6) x.lineTo(j, 22 + az() * 10);
        x.lineTo(3 + az() * 6, 24);
        x.lineTo(az() * 4, 13);
        x.closePath();
      }

      contorno();
      var g = x.createLinearGradient(0, 0, 0, 32);
      g.addColorStop(0, '#a58a75');
      g.addColorStop(0.3, '#665047');
      g.addColorStop(1, '#211a20');
      x.fillStyle = g;
      x.fill();
      x.save();
      x.clip();

      for (var f = 0; f < largura / 7; f++) {
        var fx = az() * largura, fy = 6 + az() * 22;
        x.fillStyle = f % 2 ? 'rgba(255,220,190,.12)' : 'rgba(0,0,0,.24)';
        x.beginPath();
        x.moveTo(fx, fy);
        x.lineTo(fx + 6 + az() * 9, fy + az() * 5);
        x.lineTo(fx + az() * 7, fy + 6 + az() * 8);
        x.closePath();
        x.fill();
      }

      for (var k = 0; k < largura / 26; k++) {
        var cx = 6 + az() * (largura - 12), cy = 10 + az() * 12, r = 2 + az() * 3;
        x.fillStyle = 'rgba(15,8,12,.62)';
        x.beginPath();
        x.ellipse(cx, cy, r * 1.3, r, 0, 0, 6.29);
        x.fill();
        x.strokeStyle = 'rgba(225,185,160,.48)';
        x.lineWidth = 0.8;
        x.beginPath();
        x.ellipse(cx, cy, r * 1.3, r, 0.2, 2.9);
        x.stroke();
      }

      /* Superfície superior contínua: evita falhas transparentes sob os pés. */
      x.fillStyle = '#c9a58a';
      x.fillRect(0, 0, largura, 3);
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
        var p = new T.Mesh(
          new T.PlaneGeometry(w, 32),
          new T.MeshBasicMaterial({ map: rocha(w), transparent: true, toneMapped: false })
        );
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
    /* Ajuste fino do portal e da aura do astronauta. */
    ['var e=L.exit,ex=e.x+e.w/2,ey=e.y+e.h/2,', 'var e=L.exit,ex=e.x+e.w/2,ey=e.y+e.h/2-14,'],
    ['var aura=halo(g,0,H,ghost?64:48,ghost?0x38dfff:0x4caeff,ghost?.42:.14);', 'var aura=halo(g,0,H,ghost?64:58,ghost?0x38dfff:0x8fdcff,ghost?.42:.34);'],
    ["u.aura.material.opacity=u.ghost?.28+.12*Math.sin(t*6):.08+", "u.aura.material.opacity=u.ghost?.28+.12*Math.sin(t*6):.3+"],

    /* Mantém o fundo espacial procedural do renderer. Não o substitui por fundo.jpg. */

    /* Mantém decor e parallax ligados à cena: eram desligados por substituições anteriores. */

    /* As plataformas rochosas passam a ser desenhadas pela textura dedicada abaixo. */
    ['c<L.grid[r].length;c++)if(L.grid[r][c]===1){', 'c<L.grid[r].length;c++)if(L.grid[r][c]===99){'],
    ['L.oneways.forEach(function(o){', 'window.TL_asteroides(T,L,group);L.oneways.forEach(function(o){'],

    /* Astronauta ligeiramente mais pequeno, com referência dos pés corrigida. */
    ['g.scale.set(1.76,1.68,1.68);', 'g.scale.set(1.25,1.19,1.19);'],
    ['var footOffset=43.5-(e.h/2);', 'var footOffset=31-(e.h/2);'],
    ['if(u.packRoot)u.packRoot.position.set(0,-2.8,vx<-.1?15.8:-15.8);', 'if(u.packRoot)u.packRoot.position.set(0,-2.8,-11);'],

    /* Relógio temporal decorativo integrado no grupo visível do nível. */
    ['player=astronaut(false);',
      "(function(){var clock=new T.Group(),hand=new T.Group();clock.position.set(480,H-250,-40);group.add(clock);" +
      "var m=new T.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:.24,depthWrite:false});" +
      "mesh(clock,new T.TorusGeometry(112,2,8,64),m,0,0,0);" +
      "for(var h=0;h<12;h++){var a=h*Math.PI/6;mesh(clock,new T.BoxGeometry(4,h%3?10:18,1),m,Math.sin(a)*98,Math.cos(a)*98,0).rotation.z=-a;}" +
      "clock.add(hand);mesh(hand,new T.BoxGeometry(5,88,1),m,0,44,0);mesh(hand,new T.CircleGeometry(8,20),m,0,0,1);" +
      "add(hand,function(o,game){o.rotation.z=-game.loopT/game.level.loopTime*Math.PI*2;});})();player=astronaut(false);"]
  ];

  fetch('js/renderer3d.js', { cache: 'no-cache' })
    .then(function (r) {
      if (!r.ok) throw new Error('renderer3d.js');
      return r.text();
    })
    .then(function (c) {
      trocas.forEach(function (t) {
        if (t[0] && c.indexOf(t[0]) < 0) {
          console.warn('TIME LOOP: melhoria não aplicada; referência não encontrada:', t[0]);
          return;
        }
        if (t[0]) c = c.replace(t[0], function () { return t[1]; });
      });
      var s = document.createElement('script');
      s.textContent = c;
      document.body.appendChild(s);
    })
    .catch(original);
})();
