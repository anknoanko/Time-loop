/* TIME LOOP - carregar3d.js | INTEGRAÇÃO VISUAL 20.0
   Integração segura com renderer3d.js 18.0.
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
  window.TL_asteroides = function (T, L, group) {
    if (!T || !L || !L.grid || !group) return;
    if (!SHADOW_MATERIAL) {
      SHADOW_MATERIAL = new T.MeshBasicMaterial({
        color: 0x09080d,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        toneMapped: false
      });
    }

    L.grid.forEach(function (line, row) {
      for (var col = 0; col < line.length; col++) {
        if (line[col] !== 1) continue;
        var count = 1;
        while (count < 7 && line[col + count] === 1) count++;
        var width = count * 32;
        var material = getRockMaterial(T, width);
        if (material) {
          var rock = new T.Mesh(new T.PlaneGeometry(width, 32), material);
          rock.position.set(col * 32 + width / 2, 544 - row * 32 - 16, 2);
          rock.userData.timeLoopAsteroid = true;
          group.add(rock);

          /* Sombra curta, partilhada, para separar a rocha do fundo sem luzes caras. */
          var shadow = new T.Mesh(new T.PlaneGeometry(width * 0.94, 5), SHADOW_MATERIAL);
          shadow.position.set(col * 32 + width / 2, 544 - row * 32 - 27, 1.5);
          shadow.userData.timeLoopAsteroidShadow = true;
          group.add(shadow);
        }
        col += count - 1;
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
