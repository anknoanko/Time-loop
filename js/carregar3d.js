/* TIME LOOP - carregar3d.js | INTEGRAÇÃO VISUAL 25.0 — ASTEROIDES + CRISTAIS VISÍVEIS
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
  var CRYSTAL_MATERIALS = null;
  var CRYSTAL_GLOW_MATERIAL = null;
  var CRYSTAL_WHITE_MATERIAL = null;
  window.TL_asteroides = function (T, L, group) {
    if (!T || !L || !L.grid || !group) return;
    if (!ROCK_MATERIALS) {
      var canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
      var cx=canvas.getContext('2d');
      var bg=cx.createLinearGradient(0,0,0,256);
      bg.addColorStop(0,'#8b929d');bg.addColorStop(.24,'#555e6e');bg.addColorStop(.62,'#303847');bg.addColorStop(1,'#171e2b');
      cx.fillStyle=bg;cx.fillRect(0,0,512,256);
      var seedTex=8291;function tr(){seedTex=(seedTex*1664525+1013904223)>>>0;return seedTex/4294967296;}
      for(var i=0;i<1700;i++){
        var x=tr()*512,y=tr()*256,r=1+tr()*8;
        cx.fillStyle=i%3?'rgba(8,14,24,'+(0.08+tr()*.2)+')':'rgba(220,230,245,'+(0.04+tr()*.15)+')';
        cx.beginPath();cx.moveTo(x-r,y-r*.35);cx.lineTo(x+r,y-r*.2);cx.lineTo(x+r*.55,y+r*.65);cx.lineTo(x-r*.7,y+r*.5);cx.closePath();cx.fill();
      }
      for(var vein=0;vein<34;vein++){
        var vx=tr()*512,vy=tr()*256;cx.strokeStyle=vein%2?'rgba(174,199,218,.10)':'rgba(7,14,26,.22)';cx.lineWidth=1+tr()*3;
        cx.beginPath();cx.moveTo(vx,vy);cx.lineTo(vx+(tr()-.5)*70,vy+tr()*36);cx.lineTo(vx+(tr()-.5)*110,vy+tr()*70);cx.stroke();
      }
      var rockTexture=new T.CanvasTexture(canvas);if(T.SRGBColorSpace)rockTexture.colorSpace=T.SRGBColorSpace;
      rockTexture.wrapS=rockTexture.wrapT=T.RepeatWrapping;rockTexture.repeat.set(2,1);rockTexture.anisotropy=4;
      ROCK_MATERIALS=[
        new T.MeshStandardMaterial({map:rockTexture,color:0xc3cbd7,roughness:.98,metalness:.04}),
        new T.MeshStandardMaterial({color:0x465162,roughness:1,metalness:.04}),
        new T.MeshStandardMaterial({color:0x252e3d,roughness:1,metalness:.02}),
        new T.MeshStandardMaterial({color:0x657080,roughness:.96,metalness:.04})
      ];
      ROCK_EDGE_MATERIAL=new T.MeshBasicMaterial({color:0x70eaff,transparent:true,opacity:.98,toneMapped:false});
      ROCK_GLOW_MATERIAL=new T.MeshBasicMaterial({color:0x078dff,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
      CRYSTAL_MATERIALS=[0x35dfff,0x9d72ff,0x5af0d0,0xff80cf].map(function(col){return new T.MeshPhysicalMaterial({color:col,metalness:.18,roughness:.16,clearcoat:1,clearcoatRoughness:.06,emissive:col,emissiveIntensity:.72,flatShading:true});});
      CRYSTAL_GLOW_MATERIAL=new T.MeshBasicMaterial({color:0x53dfff,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
      CRYSTAL_WHITE_MATERIAL=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,toneMapped:false});
      CRYSTAL_WHITE_MATERIAL.userData.timeLoopShared=true;
      ROCK_MATERIALS.forEach(function(m){m.userData.timeLoopShared=true;});
      ROCK_EDGE_MATERIAL.userData.timeLoopShared=true;ROCK_GLOW_MATERIAL.userData.timeLoopShared=true;
      CRYSTAL_MATERIALS.forEach(function(m){m.userData.timeLoopShared=true;});CRYSTAL_GLOW_MATERIAL.userData.timeLoopShared=true;
    }
    var H=544,tile=32,seed=17021;
    function rand(){seed=(seed*9301+49297)%233280;return seed/233280;}
    function addIsland(xStart,row,count){
      var width=count*tile,half=width/2;
      var depth=43+Math.min(25,count*1.8),steps=Math.max(7,Math.floor(width/22));
      var shape=new T.Shape();shape.moveTo(-half,0);
      var crownProfile=[new T.Vector2(-half,0)];
      for(var i=1;i<=steps;i++){var px=-half+width*i/steps;var crown=(rand()-.5)*12.5;shape.lineTo(px,crown);crownProfile.push(new T.Vector2(px,crown));}
      shape.lineTo(half,-depth*.24);
      var lower=Math.max(7,Math.floor(width/25));
      for(var j=1;j<=lower;j++){
        var xx=half-width*j/lower,yy=-depth*.24-depth*.76*(j/lower)+(rand()-.5)*8;
        shape.lineTo(xx,yy);
      }
      shape.closePath();
      var geo=new T.ExtrudeGeometry(shape,{depth:28,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:2.6,bevelThickness:2.8,curveSegments:4});
      geo.computeVertexNormals();
      var rock=new T.Mesh(geo,[ROCK_MATERIALS[0],ROCK_MATERIALS[1+Math.floor(rand()*3)]]);
      rock.position.set(xStart+half,H-row*tile,-18);rock.castShadow=true;rock.receiveShadow=true;rock.userData.timeLoopAsteroid=true;group.add(rock);

      /* Segunda camada de rocha escura: cria uma silhueta grossa e recortada. */
      var underCount=Math.max(3,Math.min(10,Math.floor(width/28)));
      for(var u=0;u<underCount;u++){
        var ux=xStart+8+rand()*Math.max(2,width-16),uy=H-row*tile-13-rand()*(depth-17),sz=8+rand()*13;
        var chunk=new T.Mesh(new T.DodecahedronGeometry(1,1),ROCK_MATERIALS[1+Math.floor(rand()*3)]);
        chunk.position.set(ux,uy,10+rand()*8);chunk.scale.set(sz*1.8,sz*(.75+rand()*.5),5+rand()*5);chunk.rotation.set(rand()*.5,rand()*.5,(rand()-.5)*.8);chunk.userData.timeLoopAsteroid=true;group.add(chunk);
      }
      /* Facetas maiores, com sombras próprias, para evitar o aspeto de uma placa lisa. */
      var facets=Math.max(4,Math.min(15,Math.floor(width/25)));
      for(var f=0;f<facets;f++){
        var fx=-half+8+rand()*Math.max(1,width-16),fy=-8-rand()*(depth-14),size=5+rand()*12;
        var facet=new T.Mesh(new T.DodecahedronGeometry(1,0),ROCK_MATERIALS[1+Math.floor(rand()*3)]);
        facet.position.set(xStart+half+fx,H-row*tile+fy,15+rand()*5);facet.scale.set(size*1.55,size*(.7+rand()*.45),3+rand()*4);facet.rotation.z=(rand()-.5)*.85;facet.userData.timeLoopAsteroid=true;group.add(facet);
      }
      /* Estratos minerais horizontais nas laterais da ilha. */
      for(var layer=0;layer<2;layer++){
        var pts=[];for(var q=0;q<=Math.max(5,Math.floor(width/35));q++){
          var tx=-half+width*q/Math.max(5,Math.floor(width/35));
          pts.push(new T.Vector3(xStart+half+tx,H-row*tile-depth*(.48+layer*.23)+(rand()-.5)*5,19));
        }
        var seam=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.max(10,pts.length*4),.7,4,false),ROCK_MATERIALS[2]);
        seam.userData.timeLoopAsteroid=true;group.add(seam);
      }
      /* Energia embutida na rocha: segue a silhueta irregular real do topo.
         O brilho fica parcialmente abaixo da superfície e desaparece em troços,
         para não parecer uma linha reta colocada por cima do asteroide. */
      var energyPts=[];
      for(var ep=0;ep<crownProfile.length;ep++){
        var cp=crownProfile[ep];
        energyPts.push(new T.Vector3(xStart+half+cp.x,H-row*tile+cp.y-1.8,13.8));
      }
      var energyCurve=new T.CatmullRomCurve3(energyPts);
      var underGlow=new T.Mesh(new T.TubeGeometry(energyCurve,Math.max(24,steps*9),5.4,8,false),ROCK_GLOW_MATERIAL);
      underGlow.userData.timeLoopAsteroid=true;group.add(underGlow);

      /* Veio principal em segmentos: espessura e intensidade variáveis,
         acompanhando cada ressalto natural da rocha. */
      for(var seg=0;seg<crownProfile.length-1;seg++){
        if(rand()<.17) continue;
        var a=crownProfile[seg],b=crownProfile[seg+1];
        var midY=(a.y+b.y)*.5-1.8+(rand()-.5)*1.1;
        var midX=(a.x+b.x)*.5;
        var pts=[
          new T.Vector3(xStart+half+a.x,H-row*tile+a.y-1.8,15.1),
          new T.Vector3(xStart+half+midX,H-row*tile+midY,15.4),
          new T.Vector3(xStart+half+b.x,H-row*tile+b.y-1.8,15.1)
        ];
        var veinCurve=new T.CatmullRomCurve3(pts);
        var veinRadius=1.05+rand()*.85;
        var vein=new T.Mesh(new T.TubeGeometry(veinCurve,5,veinRadius,5,false),ROCK_EDGE_MATERIAL);
        vein.userData.timeLoopAsteroid=true;group.add(vein);
      }

      /* CRISTAIS GRANDES E FACETADOS — colocados directamente nas ilhas
         desenhadas por este carregador (não dependem do loop de plataformas
         do renderer, que é substituído por TL_asteroides). */
      var crystalCount=Math.max(1,Math.min(3,Math.floor(width/105)));
      for(var light=0;light<crystalCount;light++){
        var li=Math.min(crownProfile.length-1,Math.floor((light+1)*(crownProfile.length-1)/(crystalCount+1)));
        var lp=crownProfile[li],cluster=new T.Group();
        cluster.position.set(xStart+half+lp.x,H-row*tile+lp.y-5,22+rand()*2);
        cluster.rotation.z=(rand()-.5)*.28;cluster.userData.timeLoopAsteroid=true;group.add(cluster);
        var palette=CRYSTAL_MATERIALS[(Math.floor(rand()*CRYSTAL_MATERIALS.length))];
        var main=new T.Mesh(new T.OctahedronGeometry(1,0),palette);main.scale.set(4.4,10.5,3.8);main.rotation.set(.12,.22,(rand()-.5)*.18);main.position.y=-5.2;cluster.add(main);
        var left=new T.Mesh(new T.OctahedronGeometry(1,0),CRYSTAL_MATERIALS[(light+1)%CRYSTAL_MATERIALS.length]);left.scale.set(2.8,6.4,2.7);left.position.set(-4.4,-3.2,1.1);left.rotation.z=-.22;cluster.add(left);
        var right=new T.Mesh(new T.OctahedronGeometry(1,0),CRYSTAL_MATERIALS[(light+2)%CRYSTAL_MATERIALS.length]);right.scale.set(2.5,7.2,2.4);right.position.set(4.1,-3.8,-.8);right.rotation.z=.24;cluster.add(right);
        var core=new T.Mesh(new T.OctahedronGeometry(1,0),CRYSTAL_WHITE_MATERIAL);core.scale.set(.75,4.2,.75);core.position.set(0,-5.5,4.1);cluster.add(core);
        var glow=new T.Mesh(new T.SphereGeometry(7,8,6),CRYSTAL_GLOW_MATERIAL);glow.position.set(0,-4,0);glow.userData.timeLoopAsteroid=true;cluster.add(glow);
        var glint=new T.Mesh(new T.OctahedronGeometry(1,0),CRYSTAL_WHITE_MATERIAL);glint.scale.set(.48,2.6,.48);glint.position.set(-.8,-3.7,4.5);cluster.add(glint);
      }
    }
    L.grid.forEach(function(line,row){
      for(var col=0;col<line.length;col++)if(line[col]===1){
        var count=1;while(col+count<line.length&&line[col+count]===1)count++;
        addIsland(col*tile,row,count);col+=count-1;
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

    /* Escala visual EVA e pés alinhados. Não altera a hitbox. */
    result = replaceOnce(source,
      'g.scale.set(1.58,1.62,1.58);',
      'g.scale.set(1.58,1.62,1.58);',
      'escala visual do astronauta', false);
    source = result.source;
    result = replaceOnce(source,
      'var footOffset=43.5-(e.h/2);',
      'var footOffset=39.2-(e.h/2);',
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

    console.info('TIME LOOP 3D LOADER 25.0: ' + PATCH_APPLIED + ' patches aplicados; asteroides e cristais facetados ativos.');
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
