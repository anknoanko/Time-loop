/* TIME LOOP - carregar3d.js | INTEGRAÇÃO VISUAL 21.0 — PLATAFORMAS ASTEROIDE 3D
   Integração visual sobre renderer3d.js 19/20, sem alterar física ou colisões.
   Aproveita asteroides com texturas em cache, preserva decor/parallax e
   mantém intactas a física, colisões, controlos, ecos e lógica dos níveis.
   Carregar depois de core.js/levels.js e antes de ajustes.js/main.js. */
(function () {
  'use strict';

  var TEXTURES = Object.create(null);
  var MATERIALS = Object.create(null);
  var SHADOW_MATERIAL = null;
  var PATCH_LOG = [];
  var PATCH_APPLIED = 0;

  function seededRandom(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = s * 16807 % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function makeRockTexture(T, widthPx) {
    if (TEXTURES[widthPx]) return TEXTURES[widthPx];

    var rand = seededRandom(widthPx * 17 + 7);
    var scale = 3;
    var canvas = document.createElement('canvas');
    canvas.width = widthPx * scale;
    canvas.height = 96;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.scale(scale, scale);

    ctx.beginPath();
    ctx.moveTo(0, 2);
    for (var i = 8; i < widthPx; i += 8) ctx.lineTo(i, rand() * 2);
    ctx.lineTo(widthPx, 2);
    ctx.lineTo(widthPx - rand() * 5, 13);
    ctx.lineTo(widthPx - 2 - rand() * 7, 24);
    for (var j = widthPx - 10; j > 6; j -= 9 + rand() * 6) {
      ctx.lineTo(j, 22 + rand() * 10);
    }
    ctx.lineTo(3 + rand() * 6, 24);
    ctx.lineTo(rand() * 4, 13);
    ctx.closePath();

    var gradient = ctx.createLinearGradient(0, 0, 0, 32);
    gradient.addColorStop(0, '#a58a75');
    gradient.addColorStop(0.28, '#70564b');
    gradient.addColorStop(0.58, '#493936');
    gradient.addColorStop(1, '#211a20');
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.save();
    ctx.clip();

    /* Facetas minerais: detalhe discreto para não competir com o astronauta. */
    for (var f = 0; f < widthPx / 6; f++) {
      var fx = rand() * widthPx;
      var fy = 5 + rand() * 20;
      ctx.fillStyle = f % 2 ? 'rgba(255,220,190,.12)' : 'rgba(0,0,0,.25)';
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 5 + rand() * 10, fy + rand() * 6);
      ctx.lineTo(fx + rand() * 8, fy + 5 + rand() * 9);
      ctx.closePath();
      ctx.fill();
    }

    /* Crateras com bordo iluminado. */
    for (var k = 0; k < widthPx / 22; k++) {
      var cx = 5 + rand() * Math.max(1, widthPx - 10);
      var cy = 9 + rand() * 13;
      var radius = 1.8 + rand() * 3.2;
      ctx.fillStyle = 'rgba(12,6,10,.65)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius * 1.35, radius, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(230,190,165,.4)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius * 1.35, radius, 0.15, 0, Math.PI * 1.55);
      ctx.stroke();
    }

    /* Veios minerais pouco saturados. */
    ctx.strokeStyle = 'rgba(180,140,110,.22)';
    ctx.lineWidth = 1.1;
    for (var v = 0; v < 3; v++) {
      var vx = rand() * widthPx * 0.7 + 4;
      ctx.beginPath();
      ctx.moveTo(vx, 4);
      ctx.quadraticCurveTo(vx + rand() * 12 - 4, 14, vx + rand() * 8 - 3, 26);
      ctx.stroke();
    }

    /* Topo contínuo: referência visual da superfície pisável. */
    ctx.fillStyle = '#c9a58a';
    ctx.fillRect(0, 0, widthPx, 2.8);
    ctx.fillStyle = 'rgba(255,230,200,.35)';
    ctx.fillRect(0, 0, widthPx, 1.1);
    ctx.restore();

    var texture = new T.CanvasTexture(canvas);
    if (T.SRGBColorSpace) texture.colorSpace = T.SRGBColorSpace;
    texture.magFilter = T.LinearFilter;
    texture.minFilter = T.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    TEXTURES[widthPx] = texture;
    return texture;
  }

  function getRockMaterial(T, widthPx) {
    if (MATERIALS[widthPx]) return MATERIALS[widthPx];
    var texture = makeRockTexture(T, widthPx);
    if (!texture) return null;
    MATERIALS[widthPx] = new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      toneMapped: false,
      depthWrite: false,
      side: T.DoubleSide
    });
    return MATERIALS[widthPx];
  }

  /* Só representação visual. A grelha original continua a controlar colisões. */
  /* Plataformas rochosas 3D inspiradas na referência visual.
     Cada segmento contínuo da grelha torna-se uma ilha única, com face rochosa,
     recortes irregulares e rebordo azul-ciano. A grelha original continua a
     controlar rigorosamente a física e as colisões. */
  var ROCK_MATERIALS = null;
  var ROCK_EDGE_MATERIAL = null;
  var ROCK_GLOW_MATERIAL = null;
  window.TL_asteroides = function (T, L, group) {
    if (!T || !L || !L.grid || !group) return;
    if (!ROCK_MATERIALS) {
      ROCK_MATERIALS = [
        new T.MeshStandardMaterial({color:0x303746,roughness:.96,metalness:.12}),
        new T.MeshStandardMaterial({color:0x414858,roughness:.92,metalness:.1}),
        new T.MeshStandardMaterial({color:0x222a38,roughness:1,metalness:.08}),
        new T.MeshStandardMaterial({color:0x505361,roughness:.94,metalness:.12})
      ];
      ROCK_EDGE_MATERIAL = new T.MeshBasicMaterial({color:0x38d9ff,transparent:true,opacity:.98,toneMapped:false});
      ROCK_GLOW_MATERIAL = new T.MeshBasicMaterial({color:0x078dff,transparent:true,opacity:.42,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
      ROCK_MATERIALS.forEach(function(m){m.userData.timeLoopShared=true;});
      ROCK_EDGE_MATERIAL.userData.timeLoopShared=true;
      ROCK_GLOW_MATERIAL.userData.timeLoopShared=true;
    }
    var H = 544;
    var tile = 32;
    var seed = 17;
    function rand(){ seed=(seed*9301+49297)%233280; return seed/233280; }
    function addIsland(xStart,row,count){
      var width=count*tile;
      var depth=42+Math.min(18,count*1.4);
      var shape=new T.Shape();
      var half=width/2;
      shape.moveTo(-half,0);
      var steps=Math.max(5,Math.floor(width/28));
      for(var i=1;i<=steps;i++){
        var px=-half+width*i/steps;
        shape.lineTo(px,(rand()-.5)*2.8);
      }
      shape.lineTo(half,-depth*.36);
      var sideSteps=Math.max(5,Math.floor(width/34));
      for(var s=1;s<=sideSteps;s++){
        var sx=half-width*s/sideSteps;
        var sy=-depth*.36-(depth*.64)*(s/sideSteps)+(rand()-.5)*7;
        shape.lineTo(sx,sy);
      }
      shape.closePath();
      var geometry=new T.ExtrudeGeometry(shape,{depth:25,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:2.2,bevelThickness:2.2,curveSegments:3});
      geometry.computeVertexNormals();
      var rock=new T.Mesh(geometry,ROCK_MATERIALS[Math.floor(rand()*ROCK_MATERIALS.length)]);
      rock.position.set(xStart+half,H-row*tile,-14);
      rock.castShadow=false;rock.receiveShadow=false;rock.userData.timeLoopAsteroid=true;
      group.add(rock);

      /* Facetas rochosas na face frontal: dão volume sem excesso de polígonos. */
      var facets=Math.max(3,Math.min(11,Math.floor(width/34)));
      for(var f=0;f<facets;f++){
        var fx=-half+12+rand()*Math.max(1,width-24);
        var fy=-9-rand()*(depth-16);
        var size=5+rand()*8;
        var facet=new T.Mesh(new T.DodecahedronGeometry(1,0),ROCK_MATERIALS[Math.floor(rand()*ROCK_MATERIALS.length)]);
        facet.position.set(xStart+half+fx,H-row*tile+fy,13+rand()*5);
        facet.scale.set(size*1.35,size*.82,3+rand()*3);
        facet.rotation.z=(rand()-.5)*.7;
        facet.userData.timeLoopAsteroid=true;
        group.add(facet);
      }

      /* Linha superior contínua, com pequenos ressaltos naturais. */
      var points=[];
      for(var p=0;p<=steps*2;p++){
        var tx=-half+width*p/(steps*2);
        points.push(new T.Vector3(xStart+half+tx,H-row*tile+(rand()-.5)*1.6,14));
      }
      var curve=new T.CatmullRomCurve3(points);
      var edge=new T.Mesh(new T.TubeGeometry(curve,Math.max(12,steps*5),2.15,5,false),ROCK_EDGE_MATERIAL);
      edge.userData.timeLoopAsteroid=true;group.add(edge);
      var glow=new T.Mesh(new T.TubeGeometry(curve,Math.max(12,steps*5),4.8,5,false),ROCK_GLOW_MATERIAL);
      glow.position.z=-1.4;glow.userData.timeLoopAsteroid=true;group.add(glow);

      /* Pequenas placas luminosas intermitentes no rebordo. */
      for(var q=0;q<Math.min(7,Math.floor(width/42));q++){
        var lx=xStart+14+rand()*Math.max(1,width-28);
        var light=new T.Mesh(new T.BoxGeometry(5+rand()*5,1.5,1),ROCK_EDGE_MATERIAL);
        light.position.set(lx,H-row*tile-1.5,18);light.rotation.z=(rand()-.5)*.08;group.add(light);
      }
    }
    L.grid.forEach(function(line,row){
      for(var col=0;col<line.length;col++){
        if(line[col]!==1)continue;
        var count=1;
        while(col+count<line.length && line[col+count]===1)count++;
        addIsland(col*tile,row,count);
        col+=count-1;
      }
    });
  };

  function loadOriginal() {
    var script = document.createElement('script');
    script.src = 'js/renderer3d.js';
    script.onerror = function () {
      console.error('TIME LOOP: não foi possível carregar renderer3d.js; o main.js deverá usar o Canvas 2D.');
    };
    document.body.appendChild(script);
  }

  function replaceOnce(source, needle, replacement, label, required) {
    var at = source.indexOf(needle);
    if (at < 0) {
      PATCH_LOG.push((required ? 'FALHOU: ' : 'opcional em falta: ') + label);
      return { source: source, applied: false };
    }
    PATCH_APPLIED++;
    return {
      source: source.slice(0, at) + replacement + source.slice(at + needle.length),
      applied: true
    };
  }

  function applyPatches(source) {
    var result;

    result = replaceOnce(source,
      'var e=L.exit,ex=e.x+e.w/2,ey=e.y+e.h/2,',
      'var e=L.exit,ex=e.x+e.w/2,ey=e.y+e.h/2-14,',
      'ajuste vertical do portal', false);
    source = result.source;

    result = replaceOnce(source,
      'var aura=halo(g,0,H,ghost?64:48,ghost?0x38dfff:0x4caeff,ghost?.42:.14);',
      'var aura=halo(g,0,H,ghost?64:58,ghost?0x38dfff:0xd9a66f,ghost?.42:.25);',
      'aura do astronauta', false);
    source = result.source;

    result = replaceOnce(source,
      'u.aura.material.opacity=u.ghost?.28+.12*Math.sin(t*6):.08+',
      'u.aura.material.opacity=u.ghost?.28+.12*Math.sin(t*6):.18+',
      'pulso da aura', false);
    source = result.source;

    /* O renderer original desenha as plataformas 3D neste ciclo. Troca-se apenas
       a representação; o grid e todas as colisões permanecem no TLCore. */
    var platformNeedle = 'c<L.grid[r].length;c++)if(L.grid[r][c]===1){';
    var platformReplacement = 'c<L.grid[r].length;c++)if(L.grid[r][c]===99){';
    result = replaceOnce(source, platformNeedle, platformReplacement,
      'desativação do desenho antigo das plataformas', true);
    source = result.source;
    var platformsReady = result.applied;

    if (platformsReady) {
      result = replaceOnce(source,
        'L.oneways.forEach(function(o){',
        'if(window.TL_asteroides)window.TL_asteroides(T,L,group);L.oneways.forEach(function(o){',
        'inserção das plataformas-asteroide', true);
      source = result.source;
      platformsReady = result.applied;
      if (!platformsReady) {
        /* Se o ponto de inserção não existir, repõe o desenho original para
           nunca deixar o nível sem plataformas. */
        source = source.replace(platformReplacement, platformNeedle);
      }
    }

    /* Escala visual moderada e pés alinhados. Não altera a hitbox. */
    result = replaceOnce(source,
      'g.scale.set(1.76,1.68,1.68);',
      'g.scale.set(1.25,1.19,1.19);',
      'escala visual do astronauta', false);
    source = result.source;
    result = replaceOnce(source,
      'var footOffset=43.5-(e.h/2);',
      'var footOffset=31-(e.h/2);',
      'alinhamento visual das botas', false);
    source = result.source;

    /* Não forçamos a mochila para um Z fixo: preserva-se a lógica direcional
       já existente no renderer, que evita colocá-la à frente do astronauta. */

    /* Relógio discreto do ciclo. Inserido uma única vez no grupo do nível. */
    var playerNeedle = 'player=astronaut(false);';
    var clockCode = "(function(){var clock=new T.Group(),hand=new T.Group();clock.position.set(480,H-250,-40);group.add(clock);" +
      "var m=new T.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:.22,depthWrite:false});" +
      "mesh(clock,new T.TorusGeometry(112,2,8,48),m,0,0,0);" +
      "for(var h=0;h<12;h++){var a=h*Math.PI/6;mesh(clock,new T.BoxGeometry(3,h%3?8:14,1),m,Math.sin(a)*98,Math.cos(a)*98,0).rotation.z=-a;}" +
      "clock.add(hand);mesh(hand,new T.BoxGeometry(3,72,1),m,0,36,0);mesh(hand,new T.CircleGeometry(5,16),m,0,0,1);" +
      "add(hand,function(o,game){o.rotation.z=-game.loopT/game.level.loopTime*Math.PI*2;});})();player=astronaut(false);";
    result = replaceOnce(source, playerNeedle, clockCode, 'relógio temporal decorativo', false);
    source = result.source;

    /* Verificação de integridade: estes elementos nunca devem ser desligados. */
    if (source.indexOf('var decor=new T.Group();group.add(decor);') < 0) {
      PATCH_LOG.push('ATENÇÃO: confirmar ligação do grupo decor no renderer.');
    }
    if (source.indexOf('var parallax=new T.Group();scene.add(parallax);') < 0) {
      PATCH_LOG.push('ATENÇÃO: confirmar ligação do grupo parallax no renderer.');
    }
    if (source.indexOf('for(var q=0;q<0;q++)') >= 0 || source.indexOf('for(var arm=0;arm<0;arm++)') >= 0) {
      PATCH_LOG.push('ERRO: foi detetado um loop decorativo desativado.');
    }
    if (!platformsReady) PATCH_LOG.push('ATENÇÃO: asteroides customizados não foram ativados; renderer original preservado nessa parte.');

    console.info('TIME LOOP 3D: ' + PATCH_APPLIED + ' patches aplicados.');
    if (PATCH_LOG.length) console.warn('TIME LOOP 3D diagnóstico:', PATCH_LOG.slice());
    return source;
  }

  fetch('js/renderer3d.js', { cache: 'no-cache' })
    .then(function (response) {
      if (!response.ok) throw new Error('renderer3d.js HTTP ' + response.status);
      return response.text();
    })
    .then(function (source) {
      var patched = applyPatches(source);
      var script = document.createElement('script');
      script.text = patched;
      script.onerror = function () {
        console.error('TIME LOOP: erro ao executar renderer 3D patchado.');
      };
      document.body.appendChild(script);
    })
    .catch(function (error) {
      console.warn('TIME LOOP: não foi possível aplicar os patches 3D; a carregar renderer original.', error);
      loadOriginal();
    });
})();
