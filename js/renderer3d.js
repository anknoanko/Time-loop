/* TIME LOOP - renderer3d.js
   Motor visual WebGL 3D (Three.js). A física e as regras continuam no TLCore.
   Requer ligação à Internet na primeira carga para obter Three.js.
*/
(function () {
'use strict';
var api = { ready:false, canvas:null, render:function(){}, resize:function(){}, show:function(){} };
window.TL3D = api;
var script = document.createElement('script');
script.src = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
script.onload = init;
script.onerror = function(){ api.error = 'Não foi possível carregar o motor 3D. Verifica a ligação à Internet.'; };
document.head.appendChild(script);

function init(){
  var T = window.THREE;
  if(!T) return;

  var canvas = document.createElement('canvas');
  canvas.id = 'tl3d';
  canvas.style.cssText = 'position:absolute;left:0;top:0;z-index:0;pointer-events:none;display:none;background:#030615';

  var gameCanvas = document.getElementById('game');
  document.body.insertBefore(canvas, gameCanvas || document.body.firstChild);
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

  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  var scene = new T.Scene();
  scene.background = new T.Color(0x030615);
  scene.fog = new T.FogExp2(0x071329,0.00055);

  // Câmara centrada no mapa 960x544.
  // Os limites correspondem agora às coordenadas reais do jogo.
  var camera = new T.OrthographicCamera(
    -480,480,272,-272,1,3000
);
  );
  camera.position.set(480,272,1100);
  camera.lookAt(480,272,0);
  camera.updateProjectionMatrix();

  scene.add(new T.HemisphereLight(0x9bcfff,0x101329,2.1));

  var keyLight = new T.DirectionalLight(0xc9eaff,2.5);
  keyLight.position.set(-260,520,600);
  scene.add(keyLight);

  var cyanLight = new T.PointLight(0x22dfff,150,850);
  cyanLight.position.set(450,330,260);
  scene.add(cyanLight);

  var purpleLight = new T.PointLight(0x9c48ff,100,700);
  purpleLight.position.set(830,430,-120);
  scene.add(purpleLight);

  var world = new T.Group();
  scene.add(world);

  var staticGroup = new T.Group();
  world.add(staticGroup);

  var dynamicGroup = new T.Group();
  world.add(dynamicGroup);

  var currentLevel = null;
  var lastWidth=960,lastHeight=544;
  var lastDynamicBuild=-1;
  var dynamicDirty=true;
  var cache = {};

  function material(color,metal,rough,emissive,opacity){
    var k=[color,metal||0,rough==null?.45:rough,emissive||0,opacity==null?1:opacity].join(':');

    if(cache[k]) return cache[k];

    return cache[k]=new T.MeshStandardMaterial({
      color:color,
      metalness:metal||0,
      roughness:rough==null?.45:rough,
      emissive:emissive||0,
      emissiveIntensity:emissive?0.65:0,
      transparent:(opacity!=null&&opacity<1),
      opacity:opacity==null?1:opacity,
      depthWrite:!(opacity!=null&&opacity<1)
    });
  }

  function box(group,x,y,w,h,d,z,col,metal,emissive,opacity){
    var geo=new T.BoxGeometry(
      Math.max(1,w),
      Math.max(1,h),
      Math.max(1,d)
    );

    var mesh=new T.Mesh(
      geo,
      material(col,metal,.38,emissive,opacity)
    );

    mesh.position.set(x+w/2,544-y-h/2,z);
    group.add(mesh);
    return mesh;
  }

  function boxC(group,cx,cy,w,h,d,z,col,metal,emissive,opacity){
    return box(group,cx-w/2,cy-h/2,w,h,d,z,col,metal,emissive,opacity);
  }

  function sphere(group,x,y,z,r,col,emissive,opacity,scale){
    var m=new T.Mesh(
      new T.SphereGeometry(r,18,14),
      material(col,.35,.25,emissive,opacity)
    );

    m.position.set(x,544-y,z);
    if(scale) m.scale.set(scale[0],scale[1],scale[2]);
    group.add(m);
    return m;
  }

  function glowBar(group,x,y,w,h,z,col,op){
    return box(group,x,y,w,h,2,z,col,.1,col,op==null?.85:op);
  }

  function clearGroup(g){
    g.traverse(function(o){
      if(o.geometry&&o.geometry.dispose) o.geometry.dispose();
    });

    while(g.children.length){
      g.remove(g.children[g.children.length-1]);
    }
  }

  function makeStarfield(){
    var pts=[];

    for(var i=0;i<420;i++){
      pts.push(
        Math.random()*1300-170,
        Math.random()*800-120,
        -500-Math.random()*700
      );
    }

    var geo=new T.BufferGeometry();
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute(pts,3)
    );

    var m=new T.Points(
      geo,
      new T.PointsMaterial({
        color:0x9edfff,
        size:2.1,
        transparent:true,
        opacity:.8,
        sizeAttenuation:true
      })
    );

    scene.add(m);

    sphere(
      scene,785,100,-620,145,
      0x172b62,0x25145a,1,
      [1.15,1,.55]
    );

    var ring=new T.Mesh(
      new T.TorusGeometry(190,3,8,90),
      material(0x5e8bd0,.6,.35,0x183e77,.48)
    );

    ring.position.set(785,444,-615);
    ring.rotation.x=1.28;
    ring.rotation.y=-.22;
    scene.add(ring);
  }

  makeStarfield();

  function buildStatic(L){
    clearGroup(staticGroup);
    currentLevel=L;
    dynamicDirty=true;

    box(
      staticGroup,0,0,960,544,18,-180,
      0x071329,.2,0x071b39,1
    );

    for(var gx=0;gx<=960;gx+=64){
      box(
        staticGroup,gx,0,1,544,1,-160,
        0x12304c,0,0x12304c,.36
      );
    }

    for(var gy=0;gy<=544;gy+=32){
      box(
        staticGroup,0,gy,960,1,1,-159,
        0x12304c,0,0x12304c,.25
      );
    }

    // Terreno e plataformas fixas.
    for(var r=0;r<17;r++){
      for(var c=0;c<30;c++){
        if(L.grid && L.grid[r] && L.grid[r][c]===1){
          var x=c*32;
          var y=r*32;

          boxC(
            staticGroup,x+16,y+16,31,31,34,8,
            0x233d61,.72,0x0b3153,1
          );

          boxC(
            staticGroup,x+16,y+1,29,3,35,27,
            0x9bdcff,.45,0x2d8ab8,1
          );

          boxC(
            staticGroup,x+16,y+16,25,2,2,29,
            0x4c779d,.35,0x153b60,1
          );

          for(var b=0;b<2;b++){
            sphere(
              staticGroup,x+7+b*18,y+8,29,
              1.8,0xc8f4ff,0x50cfff,1
            );
          }
        }
      }
    }

    (L.oneways||[]).forEach(function(p){
      boxC(
        staticGroup,p.x+p.w/2,p.y+p.h/2,
        p.w,p.h+5,28,12,
        0x315579,.65,0x153d61,1
      );

      boxC(
        staticGroup,p.x+p.w/2,p.y+2,
        p.w-4,3,30,29,
        0xa9eaff,.4,0x39cfff,1
      );
    });

    // Estruturas decorativas da estação.
    for(var i=0;i<8;i++){
      var xx=35+i*128;

      boxC(
        staticGroup,xx,265,5,320,18,-80,
        0x1a3155,.7,0x102e55,.7
      );

      glowBar(
        staticGroup,xx+3,100,2,230,-65,
        i%2?0x9b59ff:0x31dfff,.7
      );

      boxC(
        staticGroup,xx+24,265,48,3,10,-70,
        0x345d82,.55,0x102e55,.55
      );
    }
  }

  function astronaut(group,e,isGhost,t){
    var x=e.x+e.w/2;
    var y=e.y+e.h/2;
    var z=95;

    var g=new T.Group();
    g.position.set(x,544-y,z);
    group.add(g);

    var bodyCol=isGhost?0x4deaff:0xd9eaff;
    var dark=isGhost?0x147fba:0x27466d;
    var glow=isGhost?0x3cfaff:0x47dfff;
    var alpha=isGhost?.58:1;

    function part(geo,xx,yy,zz,col,em,op){
      var m=new T.Mesh(
        geo,
        material(col,.4,.27,em,op==null?alpha:op)
      );

      m.position.set(xx,yy,zz);
      g.add(m);
      return m;
    }

    part(new T.BoxGeometry(15,20,11),-1,-1,0,dark,glow);
    part(new T.BoxGeometry(8,19,8),-10,-1,-1,bodyCol,glow);
    part(new T.BoxGeometry(8,19,8),8,-1,-1,bodyCol,glow);
    part(new T.BoxGeometry(7,11,8),-5,-14,0,bodyCol,glow);
    part(new T.BoxGeometry(7,11,8),5,-14,0,bodyCol,glow);
    part(new T.BoxGeometry(12,5,10),-5,-21,0,dark,glow);

    var helmet=part(
      new T.SphereGeometry(10,20,16),
      0,11,1,bodyCol,glow
    );

    helmet.scale.set(1,1.05,.86);

    part(
      new T.SphereGeometry(6.7,18,12),
      0,11,9,
      isGhost?0x8fffff:0x1c5486,
      glow,.96
    );

    part(new T.BoxGeometry(5,13,9),-12,1,-2,dark,glow);
    part(new T.BoxGeometry(5,13,9),12,1,-2,dark,glow);
    part(new T.BoxGeometry(8,16,10),-12,-1,-9,0x426b91,glow);
    part(new T.BoxGeometry(8,16,10),12,-1,-9,0x426b91,glow);

    var core=part(
      new T.SphereGeometry(2.6,12,10),
      0,-2,7,0x9ffff2,0x39fff0
    );

    core.scale.set(1,1,.5);

    if(!isGhost && !e.onGround){
      var flame=part(
        new T.ConeGeometry(3,12,8),
        -4,-23,-2,0x42cfff,0x22dfff
      );

      flame.rotation.z=Math.PI;
      flame.position.y=-26+Math.sin(t*35)*2;
    }

    if(e.vx) g.rotation.y=e.vx<0?-.18:.18;

    if(isGhost){
      var aura=part(
        new T.SphereGeometry(18,16,12),
        0,0,-12,0x27eaff,0x16cfff,.12
      );

      aura.scale.set(.8,1.15,.45);
    }
  }

  function rebuildDynamic(g,t){
    clearGroup(dynamicGroup);

    var L=g.level;

    (L.doors||[]).forEach(function(d){
      var open=(g.groups[d.g]||0)>0;

      boxC(
        dynamicGroup,d.x+d.w/2,d.y+d.h/2,
        d.w,d.h,26,65,
        open?0x42dcb7:0x344c70,
        .7,
        open?0x36ffc7:0x8a4c69,
        open?.28:1
      );

      for(var y=d.y+12;y<d.y+d.h;y+=32){
        glowBar(
          dynamicGroup,d.x+4,y,d.w-8,2,81,
          open?0x8ffff0:0xc38a8a,.8
        );
      }
    });

    (L.plates||[]).forEach(function(p){
      var on=!!p.pressed;

      boxC(
        dynamicGroup,p.x+p.w/2,p.y+3,
        p.w+8,8,20,70,
        0x172e4b,.6,0x183b5b,1
      );

      boxC(
        dynamicGroup,p.x+p.w/2,p.y+1,
        p.w,3,21,84,
        on?0x65ffd1:0x6da9c9,
        .45,
        on?0x35ffc4:0x2f91c7,
        1
      );
    });

    (L.switches||[]).forEach(function(s){
      var on=(g.groups[s.g]||0)>0;

      boxC(
        dynamicGroup,s.x+s.w/2,s.y+s.h/2,
        s.w,s.h,16,80,
        0x263e60,.6,0x163b61,1
      );

      sphere(
        dynamicGroup,s.x+s.w/2,s.y+s.h/2,94,
        6,
        on?0x8ffff0:0xff9d79,
        on?0x37ffd1:0xff5d47,
        1
      );
    });

    (L.lasers||[]).forEach(function(l){
      var off=(g.groups[l.g]||0)>0;
      var fire=!off&&l.firing>0;

      boxC(
        dynamicGroup,l.x+l.w/2,l.y+l.h-5,
        l.w+10,9,24,90,
        0x344a65,.7,
        off?0x35e9c2:0xff8a66,1
      );

      if(fire){
        boxC(
          dynamicGroup,l.x+l.w/2,l.y+l.h/2,
          l.w+5,l.y+l.h,8,102,
          0xff315f,.15,0xff164c,.75
        );
      } else if(!off){
        glowBar(
          dynamicGroup,l.x-9,l.y+l.h-8,
          l.w+18,2,101,0xffad73,.7
        );
      }
    });

    (L.movers||[]).forEach(function(m){
      boxC(
        dynamicGroup,m.x+m.w/2,m.y+m.h/2,
        m.w,m.h+5,34,62,
        0x6b7896,.8,0x253c65,1
      );

      boxC(
        dynamicGroup,m.x+m.w/2,m.y+2,
        m.w-4,4,36,82,
        0xa9f3ff,.5,0x38dfff,1
      );
    });

    (L.orbs||[]).forEach(function(o){
      if(!o.got){
        var orb=sphere(
          dynamicGroup,
          o.x+o.w/2,
          o.y+o.h/2+Math.sin(t*3+o.x)*4,
          100,8,0x9e8aff,0x8a48ff,1
        );

        orb.rotation.x=t*2;
      }
    });

    if(L.key&&!L.key.got){
      var k=sphere(
        dynamicGroup,
        L.key.x+8,
        L.key.y+8+Math.sin(t*4)*4,
        110,7,0xffd77b,0xff9d25,1
      );

      k.scale.set(1.7,.45,.5);
    }

    if(L.exit){
      var ex=L.exit;

      boxC(
        dynamicGroup,ex.x+ex.w/2,ex.y+ex.h/2,
        ex.w,ex.h,16,38,
        g.keyGot?0x3ce9c0:0x6b4c83,
        .5,
        g.keyGot?0x24ffc4:0x8d54cb,
        .25
      );

      var ring=new T.Mesh(
        new T.TorusGeometry(25,2.5,8,32),
        material(
          g.keyGot?0x72ffe0:0xb68bff,
          .4,.25,
          g.keyGot?0x42ffca:0x8a3dff,.9
        )
      );

      ring.position.set(
        ex.x+ex.w/2,
        544-(ex.y+ex.h/2),
        60
      );

      dynamicGroup.add(ring);
    }

    (g.ghosts||[]).forEach(function(gh){
      astronaut(dynamicGroup,gh.ent,true,t);
    });

    if(g.player){
      var pl=g.player;

      var sh=new T.Mesh(
        new T.CircleGeometry(14,24),
        new T.MeshBasicMaterial({
          color:0x2edfff,
          transparent:true,
          opacity:.25,
          depthWrite:false
        })
      );

      sh.rotation.x=-Math.PI/2;
      sh.position.set(pl.x+pl.w/2,5,96);
      dynamicGroup.add(sh);

      astronaut(dynamicGroup,pl,false,t);
    }
  }

  api.resize=function(left,top,width,height){
    lastWidth=Math.max(1,width);
    lastHeight=Math.max(1,height);

    canvas.style.position='absolute';
    canvas.style.left=(left||0)+'px';
    canvas.style.top=(top||0)+'px';
    canvas.style.width=lastWidth+'px';
    canvas.style.height=lastHeight+'px';

    renderer.setSize(lastWidth,lastHeight,false);
  };

  api.show=function(v){
    canvas.style.display=v?'block':'none';
  };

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

      cyanLight.position.x=430+Math.sin(now*.4)*130;
      purpleLight.position.x=810+Math.cos(now*.32)*90;

      renderer.render(scene,camera);

    } catch(e) {
      api.error='Erro no desenho 3D: '+(
        e&&e.message?e.message:String(e)
      );

      api.ready=false;
      api.show(false);

      if(window.console&&console.error){
        console.error(api.error,e);
      }
    }
  };

  api.ready=true;
  api.resize(0,0,window.innerWidth,window.innerHeight);
  window.dispatchEvent(new Event('resize'));
}
})();
