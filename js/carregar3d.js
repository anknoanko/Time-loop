/* TIME LOOP - carregar3d.js: carrega renderer3d.js já com as melhorias */
(function () {
  function original() {
    var s = document.createElement('script');
    s.src = 'js/renderer3d.js';
    document.body.appendChild(s);
  }
  var trocas = [
    /* fundo limpo: sem anéis, torres, riscos nem partículas */
    ['var decor=new T.Group();group.add(decor);', 'var decor=new T.Group();'],
    ['var parallax=new T.Group();scene.add(parallax);', 'var parallax=new T.Group();'],
    ['for(var q=0;q<34;q++){', 'for(var q=0;q<0;q++){'],
    ['for(var arm=0;arm<2;arm++){', 'for(var arm=0;arm<0;arm++){'],
    /* asteroides de rocha, com faces marcadas */
    ['var craterMat=mat(0x292d36,0.02);',
      'var craterMat=mat(0x292d36,0.02);rockMats=[0x8a6a55,0x6f574c,0x5d4c52,0x96765c,0x75605c].map(function(c){return new T.MeshStandardMaterial({color:c,roughness:1,metalness:0,flatShading:true});});'],
    /* astronauta à escala do jogo, com os pés no chão */
    ['g.scale.set(1.76,1.68,1.68);', 'g.scale.set(1.1,1.05,1.05);'],
    ['var footOffset=43.5-(e.h/2);', 'var footOffset=27-(e.h/2);'],
    /* mochila sempre nas costas */
    ['if(u.packRoot)u.packRoot.position.set(0,-2.8,vx<-.1?15.8:-15.8);', 'if(u.packRoot)u.packRoot.position.set(0,-2.8,-11);'],
    /* menos edifícios: mais espaço sideral */
    ['tower(118,105,96,330,0xb47ae0,false);', ''],
    ['tower(852,150,112,275,0xe39a69,true);', ''],
    ['var bridge=new T.Group();decor.add(bridge);', 'var bridge=new T.Group();'],
    /* borda luminosa: vê-se onde pisar nos asteroides */
    ['rock.rotation.set((c%3)*.07,(r%4)*.11,((c+r)%5)*.045);',
      'rock.rotation.set((c%3)*.07,(r%4)*.11,((c+r)%5)*.045);if(!(r>0&&L.grid[r-1][c]===1))box(group,x+9,y-12,32,2,2,0x45c8e0,.6,26);'],
    /* relógio do ciclo ao fundo */
    ['player=astronaut(false);',
      "(function(){var clock=new T.Group(),hand=new T.Group();clock.position.set(480,H-250,-40);group.add(clock);" +
      "var m=new T.MeshBasicMaterial({color:0x8ff3ff,transparent:true,opacity:.5,depthWrite:false});" +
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
