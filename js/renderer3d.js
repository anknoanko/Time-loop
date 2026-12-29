
/* TIME LOOP - renderer3d.js
   NEBULA CINEMATIC 3D ENGINE
   Reconstrução visual: plataformas detalhadas, astronauta,
   iluminação, nebulosas, efeitos e profundidade.
   Mantém a API TL3D e a lógica do TLCore.
*/
(function () {
'use strict';

var api = {
  ready:false,
  canvas:null,
  error:null,
  render:function(){},
  resize:function(){},
  show:function(){}
};

window.TL3D = api;

var script = document.createElement('script');
script.src = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
script.onload = init;
script.onerror = function(){
  api.error='Não foi possível carregar Three.js.';
};
document.head.appendChild(script);

function init(){

  var T = window.THREE;
  if(!T) return;

  var canvas = document.createElement('canvas');
  canvas.id = 'tl3d';

  canvas.style.cssText =
    'position:absolute;left:0;top:0;z-index:0;' +
    'pointer-events:none;display:none;background:#030615';

  var gameCanvas = document.getElementById('game');

  document.body.insertBefore(
    canvas,
    gameCanvas || document.body.firstChild
  );

  api.canvas = canvas;

  var renderer;

  try {
    renderer = new T.WebGLRenderer({
      canvas:canvas,
      antialias:true,
      alpha:false,
      powerPreference:'high-performance'
    });
  } catch(e) {
    api.error='Este dispositivo não conseguiu iniciar WebGL.';
    return;
  }

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1,1.5)
  );

  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  var scene = new T.Scene();
  scene.background = new T.Color(0x020511);
  scene.fog = new T.FogExp2(0x071329,0.00028);

  // Câmara lateral: mantém as coordenadas do jogo 960x544.
  var camera = new T.OrthographicCamera(
    -480,480,272,-272,1,3000
  );

  camera.position.set(480,272,1100);
  camera.lookAt(480,272,0);
  camera.updateProjectionMatrix();

  // --------------------------------------------------
  // ILUMINAÇÃO
  // --------------------------------------------------

  scene.add(
    new T.HemisphereLight(
      0x9bdcff,
      0x111329,
      2.0
    )
  );

  var ambient = new T.AmbientLight(0x506b9d,0.65);
  scene.add(ambient);

  var keyLight = new T.DirectionalLight(
    0xd7edff,
    2.8
  );

  keyLight.position.set(-250,600,450);
  keyLight.castShadow = true;

  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;

  keyLight.shadow.camera.left = -650;
  keyLight.shadow.camera.right = 650;
  keyLight.shadow.camera.top = 650;
  keyLight.shadow.camera.bottom = -650;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 1800;

  keyLight.shadow.bias = -0.0002;
  keyLight.shadow.normalBias = 0.035;

  scene.add(keyLight);

  var cyanLight = new T.PointLight(
    0x19dfff,180,950,2
  );

  cyanLight.position.set(400,350,240);
  scene.add(cyanLight);

  var purpleLight = new T.PointLight(
    0x983dff,140,900,2
  );

  purpleLight.position.set(830,430,-80);
  scene.add(purpleLight);

  var warmLight = new T.PointLight(
    0xff8a59,75,650,2
  );

  warmLight.position.set(150,160,100);
  scene.add(warmLight);

  // --------------------------------------------------
  // CENÁRIO E GRUPOS
  // --------------------------------------------------

  var world = new T.Group();
  scene.add(world);

  var backgroundGroup = new T.Group();
  var staticGroup = new T.Group();
  var dynamicGroup = new T.Group();

  world.add(backgroundGroup);
  world.add(staticGroup);
  world.add(dynamicGroup);

  var currentLevel = null;
  var lastDynamicBuild = -1;
  var dynamicDirty = true;

  var cache = {};

  // --------------------------------------------------
  // MATERIAIS
  // --------------------------------------------------

  function material(color,metal,rough,emissive,opacity){

    var k = [
      color,
      metal || 0,
      rough == null ? .45 : rough,
      emissive || 0,
      opacity == null ? 1 : opacity
    ].join(':');

    if(cache[k]) return cache[k];

    var m = new T.MeshStandardMaterial({
      color:color,
      metalness:metal || 0,
      roughness:rough == null ? .45 : rough,
      emissive:emissive || 0,
      emissiveIntensity:emissive ? .8 : 0,
      transparent:opacity != null && opacity < 1,
      opacity:opacity == null ? 1 : opacity,
      depthWrite:!(opacity != null && opacity < 1)
    });

    cache[k] = m;
    return m;
  }

  function box(
    group,x,y,w,h,d,z,
    col,metal,emissive,opacity
  ){

    var geo = new T.BoxGeometry(
      Math.max(1,w),
      Math.max(1,h),
      Math.max(1,d)
    );

    var mesh = new T.Mesh(
      geo,
      material(col,metal,.38,emissive,opacity)
    );

    mesh.position.set(
      x+w/2,
      544-y-h/2,
      z
    );

    mesh.castShadow = z > 0;
    mesh.receiveShadow = true;

    group.add(mesh);
    return mesh;
  }

  function boxC(
    group,cx,cy,w,h,d,z,
    col,metal,emissive,opacity
  ){

    return box(
      group,
      cx-w/2,
      cy-h/2,
      w,h,d,z,
      col,metal,emissive,opacity
    );
  }

  function sphere(
    group,x,y,z,r,col,emissive,opacity,scale
  ){

    var mesh = new T.Mesh(
      new T.SphereGeometry(r,20,16),
      material(col,.35,.24,emissive,opacity)
    );

    mesh.position.set(x,544-y,z);

    if(scale){
      mesh.scale.set(scale[0],scale[1],scale[2]);
    }

    mesh.castShadow = z > 0;
    mesh.receiveShadow = true;

    group.add(mesh);
    return mesh;
  }

  function glowBar(group,x,y,w,h,z,col,op){

    return box(
      group,x,y,w,h,2,z,
      col,.15,col,
      op == null ? .85 : op
    );
  }

  function clearGroup(g){

    while(g.children.length){
      var obj = g.children[g.children.length-1];

      obj.traverse(function(o){
        if(o.geometry && o.geometry.dispose){
          o.geometry.dispose();
        }
      });

      g.remove(obj);
    }
  }

  // --------------------------------------------------
  // NEBULOSAS
  // --------------------------------------------------

  function makeNebula(colorA,colorB){

    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;

    var ctx = c.getContext('2d');

    var grad = ctx.createRadialGradient(
      256,256,10,
      256,256,250
    );

    grad.addColorStop(0,colorA);
    grad.addColorStop(.35,colorB);
    grad.addColorStop(1,'rgba(0,0,0,0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0,0,512,512);

    // Textura irregular e suave.
    for(var i=0;i<75;i++){

      var x = Math.random()*512;
      var y = Math.random()*512;
      var r = 10+Math.random()*65;

      var g = ctx.createRadialGradient(x,y,0,x,y,r);

      g.addColorStop(0,'rgba(130,170,255,0.045)');
      g.addColorStop(1,'rgba(30,40,120,0)');

      ctx.fillStyle = g;
      ctx.fillRect(x-r,y-r,r*2,r*2);
    }

    var tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;

    var sprite = new T.Sprite(
      new T.SpriteMaterial({
        map:tex,
        transparent:true,
        depthWrite:false,
        opacity:.75
      })
    );

    return sprite;
  }

  function makeStarfield(){

    var positions = [];
    var colors = [];

    for(var i=0;i<650;i++){

      positions.push(
        Math.random()*1400-220,
        Math.random()*850-150,
        -450-Math.random()*1000
      );

      var shade = .5+Math.random()*.5;

      colors.push(
        .45*shade,
        .75*shade,
        1*shade
      );
    }

    var geo = new T.BufferGeometry();

    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute(positions,3)
    );

    geo.setAttribute(
      'color',
      new T.Float32BufferAttribute(colors,3)
    );

    var stars = new T.Points(
      geo,
      new T.PointsMaterial({
        size:2.1,
        vertexColors:true,
        transparent:true,
        opacity:.9,
        sizeAttenuation:true
      })
    );

    backgroundGroup.add(stars);

    var n1 = makeNebula(
      'rgba(40,90,255,0.45)',
      'rgba(35,25,130,0.24)'
    );

    n1.position.set(270,360,-340);
    n1.scale.set(650,430,1);
    backgroundGroup.add(n1);

    var n2 = makeNebula(
      'rgba(155,35,255,0.4)',
      'rgba(70,20,120,0.2)'
    );

    n2.position.set(850,210,-390);
    n2.scale.set(560,500,1);
    backgroundGroup.add(n2);

    var n3 = makeNebula(
      'rgba(0,190,255,0.25)',
      'rgba(10,65,140,0.16)'
    );

    n3.position.set(550,620,-420);
    n3.scale.set(750,420,1);
    backgroundGroup.add(n3);

    // Planeta distante.
    sphere(
      backgroundGroup,
      790,105,-620,125,
      0x243b80,0x211c65,1,
      [1.2,1,.65]
    );

    var planetRing = new T.Mesh(
      new T.TorusGeometry(175,3,10,100),
      material(0x729bdc,.75,.3,0x284b91,.6)
    );

    planetRing.position.set(790,439,-615);
    planetRing.rotation.x=1.27;
    planetRing.rotation.y=-.22;

    backgroundGroup.add(planetRing);

    // Pequeno planeta secundário.
    sphere(
      backgroundGroup,
      135,420,-540,38,
      0x6a3e91,0x34115d,1,
      [1,1,.7]
    );
  }

  makeStarfield();

  // --------------------------------------------------
  // DETALHES METÁLICOS DAS PLATAFORMAS
  // --------------------------------------------------

  function platformTile(x,y){

    // Corpo principal.
    boxC(
      staticGroup,
      x+16,y+16,
      31,31,34,8,
      0x263e60,.82,0x102e50,1
    );

    // Superfície superior.
    boxC(
      staticGroup,
      x+16,y+2,
      29,3,35,27,
      0x9bdfff,.65,0x2785bb,1
    );

    // Painel central.
    boxC(
      staticGroup,
      x+16,y+16,
      24,19,2,27,
      0x1b304d,.85,0x10213e,1
    );

    // Linhas decorativas.
    glowBar(
      staticGroup,
      x+5,y+10,22,1,29,
      0x4d83ae,.65
    );

    glowBar(
      staticGroup,
      x+5,y+23,22,1,29,
      0x4d83ae,.5
    );

    // Rebites em algumas peças.
    if((Math.floor(x/32)+Math.floor(y/32))%3===0){

      sphere(
        staticGroup,x+6,y+7,30,
        1.7,0xd1efff,0x5bcfff,1
      );

      sphere(
        staticGroup,x+26,y+7,30,
        1.7,0xd1efff,0x5bcfff,1
      );
    }

    // Borda luminosa.
    glowBar(
      staticGroup,
      x+2,y+1,28,1,31,
      0x43cfff,.75
    );
  }

  function buildStatic(L){

    clearGroup(staticGroup);

    currentLevel = L;
    dynamicDirty = true;

    // Fundo tecnológico.
    box(
      staticGroup,
      0,0,960,544,18,-180,
      0x071329,.25,0x0b1c42,1
    );

    // Grelha de fundo.
    for(var gx=0;gx<=960;gx+=64){

      box(
        staticGroup,
        gx,0,1,544,1,-155,
        0x173858,0,.0, .35
      );
    }

    for(var gy=0;gy<=544;gy+=32){

      box(
        staticGroup,
        0,gy,960,1,1,-154,
        0x173858,0,0,.23
      );
    }

    // Painéis decorativos ao fundo.
    for(var p=0;p<12;p++){

      var px=30+p*82;

      boxC(
        staticGroup,
        px,60,55,2,5,-135,
        0x345d8b,.65,0x163d6d,.8
      );

      boxC(
        staticGroup,
        px,64,2,13,3,-130,
        0x37b9e8,.3,0x138bc4,.7
      );
    }

    // Plataformas.
    for(var r=0;r<17;r++){

      for(var c=0;c<30;c++){

        if(L.grid && L.grid[r] && L.grid[r][c]===1){

          platformTile(c*32,r*32);
        }
      }
    }

    // Plataformas de sentido único.
    (L.oneways||[]).forEach(function(p){

      boxC(
        staticGroup,
        p.x+p.w/2,p.y+p.h/2,
        p.w,p.h+5,28,12,
        0x355d83,.8,0x153d61,1
      );

      boxC(
        staticGroup,
        p.x+p.w/2,p.y+2,
        p.w-4,3,30,29,
        0xb5edff,.55,0x39cfff,1
      );

      glowBar(
        staticGroup,
        p.x+5,p.y+p.h-2,
        p.w-10,2,29,
        0x38caff,.85
      );
    });

    // Colunas da estação.
    for(var i=0;i<8;i++){

      var xx=35+i*128;

      boxC(
        staticGroup,
        xx,265,9,320,20,-80,
        0x1b3458,.8,0x102e55,.8
      );

      boxC(
        staticGroup,
        xx+5,265,2,305,22,-67,
        0x456d98,.7,0x142d4f,.9
      );

      glowBar(
        staticGroup,
        xx+7,100,2,230,-60,
        i%2 ? 0x9b59ff : 0x31dfff,.8
      );

      boxC(
        staticGroup,
        xx+24,265,48,3,10,-70,
        0x456f96,.65,0x102e55,.65
      );
    }

    // Linhas de energia nas paredes.
    for(var j=0;j<5;j++){

      glowBar(
        staticGroup,
        0,90+j*90,960,1,-110,
        j%2 ? 0x6c49c9 : 0x178bbd,.3
      );
    }
  }

  // --------------------------------------------------
  // ASTRONAUTA
  // --------------------------------------------------

  function astronaut(group,e,isGhost,t){

    var x=e.x+e.w/2;
    var y=e.y+e.h/2;

    var root = new T.Group();

    root.position.set(
      x,
      544-y,
      95
    );

    group.add(root);

    var bodyCol = isGhost ? 0x4deaff : 0xdcecff;
    var dark = isGhost ? 0x147fba : 0x263f62;
    var glow = isGhost ? 0x3cfaff : 0x42cfff;
    var alpha = isGhost ? .62 : 1;

    function part(
      geo,xx,yy,zz,col,em,op
    ){

      var mesh = new T.Mesh(
        geo,
        material(
          col,.5,.28,em,
          op == null ? alpha : op
        )
      );

      mesh.position.set(xx,yy,zz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      root.add(mesh);
      return mesh;
    }

    // Mochila.
    part(
      new T.BoxGeometry(13,20,9),
      0,-1,-8,
      dark,glow
    );

    // Corpo.
    part(
      new T.BoxGeometry(15,21,12),
      0,-1,0,
      bodyCol,0x102c4b
    );

    // Peito blindado.
    part(
      new T.BoxGeometry(10,10,2),
      0,0,7,
      0x52769a,glow
    );

    // Núcleo de energia.
    var core = part(
      new T.SphereGeometry(3,18,14),
      0,0,9,
      0xafffff,0x31fff0
    );

    core.scale.set(1,1,.45);

    // Ombros.
    part(
      new T.SphereGeometry(5,14,12),
      -9,6,0,
      0x8db2d5,glow
    );

    part(
      new T.SphereGeometry(5,14,12),
      9,6,0,
      0x8db2d5,glow
    );

    // Braços.
    var armL = part(
      new T.CapsuleGeometry(3.2,10,4,8),
      -11,-1,0,
      bodyCol,glow
    );

    var armR = part(
      new T.CapsuleGeometry(3.2,10,4,8),
      11,-1,0,
      bodyCol,glow
    );

    armL.rotation.z=-.12;
    armR.rotation.z=.12;

    // Luvas.
    part(
      new T.SphereGeometry(3.8,12,10),
      -12,-8,1,
      dark,glow
    );

    part(
      new T.SphereGeometry(3.8,12,10),
      12,-8,1,
      dark,glow
    );

    // Pernas.
    var legL = part(
      new T.CapsuleGeometry(3.4,9,4,8),
      -5,-14,0,
      bodyCol,glow
    );

    var legR = part(
      new T.CapsuleGeometry(3.4,9,4,8),
      5,-14,0,
      bodyCol,glow
    );

    // Botas.
    part(
      new T.BoxGeometry(8,5,11),
      -5,-22,2,
      dark,glow
    );

    part(
      new T.BoxGeometry(8,5,11),
      5,-22,2,
      dark,glow
    );

    // Capacete.
    part(
      new T.SphereGeometry(10.5,28,22),
      0,12,1,
      bodyCol,glow
    );

    // Aro do capacete.
    part(
      new T.TorusGeometry(9.8,.8,8,32),
      0,12,1,
      0x638db5,glow
    );

    // Visor frontal.
    var visor = part(
      new T.SphereGeometry(7.5,24,18),
      0,12,8,
      isGhost ? 0x9bffff : 0x153b66,
      isGhost ? 0x41ffff : 0x087bb5,
      .98
    );

    visor.scale.set(1,1,.42);

    // Reflexo do visor.
    var reflection = part(
      new T.SphereGeometry(2.2,12,10),
      -3,15,10,
      0xcafaff,0x8ceeff,.85
    );

    reflection.scale.set(1,.55,.3);

    // Pequenos emissores na mochila.
    for(var a=0;a<2;a++){

      part(
        new T.SphereGeometry(1.7,10,8),
        a ? 4 : -4,
        -5,
        -13,
        0x74f4ff,
        0x29ddff
      );
    }

    // Inclinação durante o movimento.
    if(e.vx){
      root.rotation.y=e.vx<0 ? -.16 : .16;
    }

    // Animação simples das pernas.
    if(e.vx && e.onGround){

      legL.rotation.z=Math.sin(t*13)*.25;
      legR.rotation.z=-Math.sin(t*13)*.25;

      armL.rotation.z=-.12-Math.sin(t*13)*.18;
      armR.rotation.z=.12+Math.sin(t*13)*.18;
    }

    // Propulsor quando está no ar.
    if(!isGhost && !e.onGround){

      var flame = part(
        new T.ConeGeometry(3.5,15,12),
        0,-25,-7,
        0x36dfff,0x13dfff,.9
      );

      flame.rotation.z=Math.PI;

      flame.scale.y=.8+Math.sin(t*28)*.2;
    }

    // Aura dos fantasmas.
    if(isGhost){

      var aura = part(
        new T.SphereGeometry(19,20,16),
        0,0,-13,
        0x25eaff,0x16cfff,.13
      );

      aura.scale.set(.85,1.2,.5);
    }
  }

  // --------------------------------------------------
  // EFEITOS E OBJETOS DINÂMICOS
  // --------------------------------------------------

  function energyOrb(group,x,y,z,t){

    var orb = sphere(
      group,
      x,y+Math.sin(t*3+x)*4,z,
      8,
      0x9e8aff,0x8a48ff,1
    );

    orb.rotation.x=t*2;
    orb.rotation.y=t*3;

    var ring = new T.Mesh(
      new T.TorusGeometry(13,1.3,8,32),
      material(0xc8aaff,.3,.2,0x974aff,.9)
    );

    ring.position.set(x,544-y,z-1);
    ring.rotation.x=Math.PI/2;
    ring.rotation.y=t;

    group.add(ring);
  }

  function rebuildDynamic(g,t){

    clearGroup(dynamicGroup);

    var L=g.level;

    // Portas.
    (L.doors||[]).forEach(function(d){

      var open=(g.groups[d.g]||0)>0;

      boxC(
        dynamicGroup,
        d.x+d.w/2,d.y+d.h/2,
        d.w,d.h,26,65,
        open ? 0x42dcb7 : 0x344c70,
        .8,
        open ? 0x36ffc7 : 0x8a4c69,
        open ? .3 : 1
      );

      // Reforços laterais.
      boxC(
        dynamicGroup,
        d.x+3,d.y+d.h/2,
        4,d.h,32,79,
        0x7197b8,.7,0x234e76,1
      );

      boxC(
        dynamicGroup,
        d.x+d.w-3,d.y+d.h/2,
        4,d.h,32,79,
        0x7197b8,.7,0x234e76,1
      );

      for(var yy=d.y+12;yy<d.y+d.h;yy+=32){

        glowBar(
          dynamicGroup,
          d.x+5,yy,d.w-10,2,83,
          open ? 0x8ffff0 : 0xc38a8a,.85
        );
      }
    });

    // Placas de pressão.
    (L.plates||[]).forEach(function(p){

      var on=!!p.pressed;

      boxC(
        dynamicGroup,
        p.x+p.w/2,p.y+3,
        p.w+8,8,20,70,
        0x172e4b,.7,0x183b5b,1
      );

      boxC(
        dynamicGroup,
        p.x+p.w/2,p.y+1,
        p.w,3,21,84,
        on ? 0x65ffd1 : 0x6da9c9,
        .5,
        on ? 0x35ffc4 : 0x2f91c7,
        1
      );

      glowBar(
        dynamicGroup,
        p.x+3,p.y+5,p.w-6,1,87,
        on ? 0x6affd7 : 0x4b8baa,.8
      );
    });

    // Interruptores.
    (L.switches||[]).forEach(function(s){

      var on=(g.groups[s.g]||0)>0;

      boxC(
        dynamicGroup,
        s.x+s.w/2,s.y+s.h/2,
        s.w,s.h,16,80,
        0x263e60,.7,0x163b61,1
      );

      sphere(
        dynamicGroup,
        s.x+s.w/2,s.y+s.h/2,94,
        6,
        on ? 0x8ffff0 : 0xff9d79,
        on ? 0x37ffd1 : 0xff5d47,
        1
      );

      glowBar(
        dynamicGroup,
        s.x+2,s.y+s.h-2,s.w-4,2,91,
        on ? 0x50ffd1 : 0xff765f,.9
      );
    });

    // Lasers.
    (L.lasers||[]).forEach(function(l){

      var off=(g.groups[l.g]||0)>0;
      var fire=!off && l.firing>0;

      boxC(
        dynamicGroup,
        l.x+l.w/2,l.y+l.h-5,
        l.w+10,9,24,90,
        0x344a65,.75,
        off ? 0x35e9c2 : 0xff8a66,1
      );

      if(fire){

        boxC(
          dynamicGroup,
          l.x+l.w/2,l.y+l.h/2,
          l.w+5,l.h,8,102,
          0xff315f,.2,0xff164c,.75
        );

        glowBar(
          dynamicGroup,
          l.x+l.w/2-2,l.y,4,l.h,108,
          0xff376e,.8
        );

      } else if(!off){

        glowBar(
          dynamicGroup,
          l.x-9,l.y+l.h-8,
          l.w+18,2,101,
          0xffad73,.8
        );
      }
    });

    // Plataformas móveis.
    (L.movers||[]).forEach(function(m){

      boxC(
        dynamicGroup,
        m.x+m.w/2,m.y+m.h/2,
        m.w,m.h+5,34,62,
        0x526d91,.85,0x253c65,1
      );

      boxC(
        dynamicGroup,
        m.x+m.w/2,m.y+2,
        m.w-4,4,36,82,
        0xa9f3ff,.6,0x38dfff,1
      );

      glowBar(
        dynamicGroup,
        m.x+5,m.y+m.h-2,
        m.w-10,2,84,
        0x35dfff,.85
      );
    });

    // Orbes.
    (L.orbs||[]).forEach(function(o){

      if(!o.got){

        energyOrb(
          dynamicGroup,
          o.x+o.w/2,
          o.y+o.h/2,
          100,
          t
        );
      }
    });

    // Chave.
    if(L.key && !L.key.got){

      var k=sphere(
        dynamicGroup,
        L.key.x+8,
        L.key.y+8+Math.sin(t*4)*4,
        110,
        7,
        0xffd77b,
        0xff9d25,
        1
      );

      k.scale.set(1.7,.45,.5);
      k.rotation.z=t*2;

      var keyRing = new T.Mesh(
        new T.TorusGeometry(12,1,8,24),
        material(0xffdb83,.5,.2,0xffa52c,.9)
      );

      keyRing.position.set(
        L.key.x+8,
        544-(L.key.y+8),
        109
      );

      keyRing.rotation.x=Math.PI/2;
      dynamicGroup.add(keyRing);
    }

    // Saída.
    if(L.exit){

      var ex=L.exit;

      boxC(
        dynamicGroup,
        ex.x+ex.w/2,ex.y+ex.h/2,
        ex.w,ex.h,16,38,
        g.keyGot ? 0x3ce9c0 : 0x6b4c83,
        .6,
        g.keyGot ? 0x24ffc4 : 0x8d54cb,
        .3
      );

      // Aro exterior.
      var ring = new T.Mesh(
        new T.TorusGeometry(25,3,12,48),
        material(
          g.keyGot ? 0x72ffe0 : 0xb68bff,
          .5,.2,
          g.keyGot ? 0x42ffca : 0x8a3dff,.95
        )
      );

      ring.position.set(
        ex.x+ex.w/2,
        544-(ex.y+ex.h/2),
        60
      );

      dynamicGroup.add(ring);

      // Núcleo do portal.
      sphere(
        dynamicGroup,
        ex.x+ex.w/2,
        ex.y+ex.h/2,
        48,
        12,
        g.keyGot ? 0x50ffe0 : 0x9c5aff,
        g.keyGot ? 0x27ffc5 : 0x813cff,
        .65,
        [.65,1,.4]
      );
    }

    // Fantasmas.
    (g.ghosts||[]).forEach(function(gh){

      if(gh.ent){
        astronaut(dynamicGroup,gh.ent,true,t);
      }
    });

    // Jogador.
    if(g.player){

      var pl=g.player;

      // Sombra no chão.
      var shadow = new T.Mesh(
        new T.CircleGeometry(14,24),
        new T.MeshBasicMaterial({
          color:0x2edfff,
          transparent:true,
          opacity:.28,
          depthWrite:false
        })
      );

      shadow.rotation.x=-Math.PI/2;
      shadow.position.set(
        pl.x+pl.w/2,
        5,
        96
      );

      dynamicGroup.add(shadow);

      astronaut(
        dynamicGroup,
        pl,
        false,
        t
      );
    }
  }

  // --------------------------------------------------
  // REDIMENSIONAMENTO
  // --------------------------------------------------

  var lastWidth=960;
  var lastHeight=544;

  api.resize=function(left,top,width,height){

    lastWidth=Math.max(1,width);
    lastHeight=Math.max(1,height);

    canvas.style.position='absolute';
    canvas.style.left=(left||0)+'px';
    canvas.style.top=(top||0)+'px';
    canvas.style.width=lastWidth+'px';
    canvas.style.height=lastHeight+'px';

    renderer.setSize(
      lastWidth,
      lastHeight,
      false
    );
  };

  api.show=function(v){

    canvas.style.display=v ? 'block' : 'none';
  };

  // --------------------------------------------------
  // RENDERIZAÇÃO
  // --------------------------------------------------

  api.render=function(g,t){

    if(!g) return;

    try {

      api.show(true);

      if(currentLevel!==g.level){

        buildStatic(g.level);
      }

      var now=t||0;

      if(
        dynamicDirty ||
        lastDynamicBuild<0 ||
        now-lastDynamicBuild>=1/30
      ){

        rebuildDynamic(g,now);

        lastDynamicBuild=now;
        dynamicDirty=false;
      }

      // Movimento subtil das luzes.
      cyanLight.position.x=
        430+Math.sin(now*.4)*130;

      cyanLight.position.y=
        350+Math.cos(now*.5)*35;

      purpleLight.position.x=
        810+Math.cos(now*.32)*90;

      warmLight.position.y=
        160+Math.sin(now*.7)*40;

      // Pequena pulsação luminosa.
      cyanLight.intensity=
        165+Math.sin(now*2)*18;

      purpleLight.intensity=
        130+Math.sin(now*1.5)*15;

      renderer.render(scene,camera);

    } catch(e){

      api.error='Erro no desenho 3D: '+
        (e && e.message ? e.message : String(e));

      api.ready=false;
      api.show(false);

      if(window.console && console.error){
        console.error(api.error,e);
      }
    }
  };

  // --------------------------------------------------
  // INICIALIZAÇÃO
  // --------------------------------------------------

  api.ready=true;

  api.resize(
    0,
    0,
    window.innerWidth,
    window.innerHeight
  );

  window.dispatchEvent(
    new Event('resize')
  );
}
})();
