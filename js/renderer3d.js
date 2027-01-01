/* TIME LOOP - renderer3d.js | UPGRADE VISUAL 19.2 — AVENTURA ESPACIAL + ANIMAÇÃO EVA NATURAL
   Melhora a gestão dos níveis, mantém o fundo/planeta quente e articula pernas/braços/tronco.
   Não altera física, colisões, controlos, ecos nem lógica dos níveis. */
(function () {
'use strict';
var api = window.TL3D = { ready:false, render:function(){}, resize:function(){}, show:function(){} };
if (window.THREE) setTimeout(init, 0);
else {
  var s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
  s.onload = init; document.head.appendChild(s);
}
function init() {
  var T=window.THREE,W=960,H=544,renderer;
  var mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'') || (navigator.maxTouchPoints||0)>1;
  var lowEnd=mobile && ((navigator.deviceMemory && navigator.deviceMemory<=3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency<=4));
  var Q={
    antialias:!lowEnd,
    pixelRatio:lowEnd?1:(mobile?1.35:1.25),
    shadows:!mobile && !lowEnd,
    shadowMap:lowEnd?512:(mobile?768:1024),
    sphere:lowEnd?[8,6]:(mobile?[12,10]:[18,14]),
    cylinder:lowEnd?6:(mobile?8:12),
    torus:lowEnd?16:(mobile?24:32),
    bigSeg:lowEnd?40:(mobile?64:120),
    midSeg:lowEnd?36:(mobile?56:100),
    smallSeg:lowEnd?24:(mobile?40:80),
    shards:lowEnd?10:(mobile?16:22),
    motes:lowEnd?12:(mobile?24:46)
  };
  var cv=document.createElement('canvas');
  cv.style.cssText='position:absolute;z-index:0;display:none;pointer-events:none';
  document.body.insertBefore(cv,document.getElementById('game'));
  try { renderer=new T.WebGLRenderer({canvas:cv,antialias:Q.antialias,alpha:false,powerPreference:'high-performance'}); }
  catch(e){ return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,Q.pixelRatio));
  if(renderer.outputColorSpace!==undefined && T.SRGBColorSpace) renderer.outputColorSpace=T.SRGBColorSpace;
  if(renderer.toneMapping!==undefined) { renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.14; }
  var scene=new T.Scene(),cam=new T.OrthographicCamera(0,W,H,0,1,3000); cam.position.z=1000;
  var k=parseInt(T.REVISION,10)>=155?Math.PI:1;
  scene.add(new T.AmbientLight(0x9dbaff,0.68*k));
  var sun=new T.DirectionalLight(0xe4f4ff,1.08*k); sun.position.set(180,760,620); sun.target.position.set(480,272,0); scene.add(sun,sun.target);
  var fill=new T.DirectionalLight(0x687dff,0.48*k); fill.position.set(850,120,360); scene.add(fill);
  var rim=new T.DirectionalLight(0xff7d38,0.78*k); rim.position.set(780,220,260); scene.add(rim);
  var cyanKey=new T.DirectionalLight(0x45d8ff,0.52*k); cyanKey.position.set(-260,340,220); scene.add(cyanKey);
  renderer.shadowMap.enabled=Q.shadows;
  if(Q.shadows){
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    sun.castShadow=true; sun.shadow.mapSize.set(Q.shadowMap,Q.shadowMap);
    sun.shadow.bias=-0.0008; sun.shadow.normalBias=0.025;
  }
  var sc=sun.shadow.camera; sc.left=sc.bottom=-700; sc.right=sc.top=700; sc.far=2500; sc.updateProjectionMatrix();
  var wall=new T.Mesh(new T.PlaneGeometry(W,H),new T.ShadowMaterial({opacity:0.32}));
  wall.position.set(W/2,H/2,-60); wall.receiveShadow=Q.shadows; scene.add(wall);
  function canvasTex(w,h,draw){var c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));var t=new T.CanvasTexture(c);if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;return t;}
  function radial(x,cx,cy,r,a,b){var g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,6.29);x.fill();}
  var bg=canvasTex(W,H,function(x){
    var g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#01030b');g.addColorStop(.45,'#03091a');g.addColorStop(.82,'#051128');g.addColorStop(1,'#020612');x.fillStyle=g;x.fillRect(0,0,W,H);
    radial(x,195,180,390,'rgba(24,122,255,.32)','rgba(24,122,255,0)');
    radial(x,540,260,310,'rgba(16,86,196,.18)','rgba(16,86,196,0)');
    radial(x,825,270,340,'rgba(255,108,36,.34)','rgba(255,108,36,0)');
    radial(x,760,150,240,'rgba(255,158,72,.20)','rgba(255,158,72,0)');
    for(var q=0;q<34;q++){var yy=145+q*7;x.beginPath();x.moveTo(-30,yy+Math.sin(q*.7)*22);x.bezierCurveTo(210,yy-75+Math.cos(q)*18,560,yy+95,1000,yy-42+Math.sin(q*.4)*35);x.strokeStyle=q%3===0?'rgba(105,185,255,.075)':(q%3===1?'rgba(56,142,255,.065)':'rgba(255,150,85,.045)');x.lineWidth=q%7===0?3:1.4;x.stroke();}
    for(var i=0;i<980;i++){var sx=(i*389+((i*17)%53))%W,sy=(i*211+((i*29)%47))%H,bright=.12+(i%17)/19,size=i%53===0?2.8:(i%9===0?1.8:1);x.fillStyle='rgba(232,239,255,'+bright+')';x.fillRect(sx,sy,size,size);if(i%53===0){x.strokeStyle='rgba(206,226,255,.32)';x.lineWidth=.8;x.beginPath();x.moveTo(sx-4,sy);x.lineTo(sx+4,sy);x.moveTo(sx,sy-4);x.lineTo(sx,sy+4);x.stroke();}}
    radial(x,828,165,225,'rgba(255,112,32,.34)','rgba(255,80,15,0)');
    radial(x,828,165,165,'rgba(255,190,65,.18)','rgba(255,100,20,0)');
    var p=x.createRadialGradient(768,108,8,833,168,136);
    p.addColorStop(0,'#ffd99b');p.addColorStop(.24,'#ff8c3b');
    p.addColorStop(.50,'#c9491d');p.addColorStop(.76,'#4d1812');
    p.addColorStop(1,'#0b0508');
    x.fillStyle=p;x.beginPath();x.arc(833,168,118,0,6.29);x.fill();
    x.save();x.strokeStyle='rgba(255,198,128,.75)';x.lineWidth=3;
    x.beginPath();x.arc(833,168,117,Math.PI*1.02,Math.PI*1.72);x.stroke();x.restore();
    var moon=x.createRadialGradient(125,360,2,145,378,42);moon.addColorStop(0,'#c7b0a5');moon.addColorStop(.55,'#3d2e33');moon.addColorStop(1,'rgba(12,10,16,0)');x.fillStyle=moon;x.beginPath();x.arc(145,378,42,0,6.29);x.fill();
  });
  scene.background=new T.Color(0x01030b);
  var bgPlane=new T.Mesh(
    new T.PlaneGeometry(1100,620),
    new T.MeshBasicMaterial({map:bg,transparent:false,depthWrite:false,depthTest:true,toneMapped:false})
  );
  bgPlane.position.set(W/2,H/2,-500);
  bgPlane.renderOrder=-1000;
  bgPlane.frustumCulled=false;
  scene.add(bgPlane);
  var bgTextureLoader=new T.TextureLoader();
  bgTextureLoader.load('js/fundo.png',function(texture){
    if(T.SRGBColorSpace)texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    var oldMap=bgPlane.material.map;
    bgPlane.material.map=texture;
    bgPlane.material.needsUpdate=true;
    if(oldMap && oldMap!==texture)oldMap.dispose();
  },undefined,function(){});
  var parallax=new T.Group();parallax.visible=false;scene.add(parallax);
  var metalTex=canvasTex(128,128,function(x){x.fillStyle='#aebbd0';x.fillRect(0,0,128,128);for(var i=0;i<1300;i++){x.fillStyle=i%2?'rgba(255,255,255,.18)':'rgba(12,22,48,.13)';x.fillRect((i*53.7)%128,(i*31.3)%128,1+(i%8),1);}x.strokeStyle='rgba(9,20,45,.65)';x.lineWidth=5;x.strokeRect(2,2,124,124);x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=2;x.strokeRect(7,7,114,114);});
  var glowTex=canvasTex(64,64,function(x){radial(x,32,32,32,'rgba(255,255,255,1)','rgba(255,255,255,0)');});
  var mats={};
  function mat(col,glow,op){op=op===undefined?1:op;var key=col+'_'+glow+'_'+op;if(mats[key])return mats[key];return mats[key]=new T.MeshStandardMaterial({color:col,metalness:glow?0.12:0.72,roughness:glow?0.28:0.34,map:glow?null:metalTex,bumpMap:glow?null:metalTex,bumpScale:glow?.22:.38,emissive:glow?col:0,emissiveIntensity:glow||0,transparent:op<1,opacity:op,depthWrite:!(op<1)});}
  var world=new T.Group();world.matrixAutoUpdate=false;world.matrix.set(1,0,-.35,0,0,1,-.45,0,0,0,1,0,0,0,0,1);scene.add(world);
  function mesh(parent,geo,m,x,y,z){var o=new T.Mesh(geo,m);o.position.set(x,y,z||0);o.castShadow=Q.shadows&&!m.transparent;o.receiveShadow=Q.shadows;parent.add(o);return o;}
  function box(parent,x,y,w,h,d,col,glow,front,op){return mesh(parent,new T.BoxGeometry(w,h,d),mat(col,glow,op),x+w/2,H-y-h/2,(front||0)-d/2);}
  function halo(parent,x,y,size,col,op){var s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:col,opacity:op===undefined?.6:op,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));s.position.set(x,H-y,13);s.scale.set(size,size,1);parent.add(s);return s;}

  function astronaut(ghost){
    var g=new T.Group(),op=ghost?.55:1,glow=ghost?.9:.16;
    var suit=ghost?0x8beeff:0xe9eef3,white=ghost?0x8beeff:0xf2f5f7;
    var dark=ghost?0x087d9c:0x26374d,metal=ghost?0x45e8ff:0x8294a8;
    var orange=ghost?0x7affff:0xf29a4a;
    function part(parent,geo,col,em,opacity){
      var m=mat(col,em===undefined?glow:em,opacity===undefined?op:opacity);
      var o=new T.Mesh(geo,m);o.castShadow=false;o.receiveShadow=false;parent.add(o);return o;
    }
    function ell(parent,rx,ry,rz,col,x,y,z,em,opacity){
      var o=part(parent,new T.SphereGeometry(1,Q.sphere[0],Q.sphere[1]),col,em,opacity);
      o.position.set(x,y,z);o.scale.set(rx,ry,rz);return o;
    }
    function boxPart(parent,x,y,z,w,h,d,col,em){
      var o=part(parent,new T.BoxGeometry(w,h,d),col,em);o.position.set(x,y,z);return o;
    }
    var pelvis=new T.Group();g.add(pelvis);
    ell(pelvis,7.0,5.6,5.7,white,0,-5,0,.12);
    var torso=new T.Group();pelvis.add(torso);
    ell(torso,8.0,10.8,6.0,suit,0,5,0,.1);
    boxPart(torso,0,5.4,6.25,5.7,5.5,.9,dark,.15);
    var neck=new T.Group();torso.add(neck);neck.position.set(0,14.4,0);
    var head=new T.Group();torso.add(head);head.position.set(0,18.3,0);
    ell(head,9.5,9.7,8.35,white,0,0,0,.1);
    ell(head,7.65,5.75,2.0,dark,2.0,.15,6.45,.22);
    ell(head,7.05,5.05,1.35,0x102943,2.05,.15,7.55,.72);
    var packRoot=new T.Group();packRoot.position.set(-15.8,-2.8,-.4);g.add(packRoot);
    boxPart(packRoot,0,0,0,10.5,18.5,8.0,dark,.12);
    for(var ps=-1;ps<=1;ps+=2){
      var nozzle=part(packRoot,new T.CylinderGeometry(2.0,2.45,3.7,14),metal,.15);
      nozzle.position.set(ps*2.7,-11.2,0);
      var nozzleRing=part(packRoot,new T.TorusGeometry(1.95,.38,8,18),orange,.4);
      nozzleRing.position.set(ps*2.7,-13.35,0);
    }
    function makeArm(side){
      var shoulder=new T.Group();shoulder.position.set(side*7.0,9.0,0);torso.add(shoulder);
      var upper=part(shoulder,new T.CapsuleGeometry(2.75,7.2,6,10),white,.1);upper.position.set(0,-4.1,0);
      var elbow=new T.Group();elbow.position.set(0,-8.2,.4);shoulder.add(elbow);
      var fore=part(elbow,new T.CapsuleGeometry(2.35,6.2,6,10),white,.1);fore.position.set(0,-3.4,0);
      return {shoulder:shoulder,elbow:elbow};
    }
    var arms=[makeArm(-1),makeArm(1)];
    function makeLeg(side){
      var hip=new T.Group();hip.position.set(side*3.4,-7.0,0);pelvis.add(hip);
      var thigh=part(hip,new T.CapsuleGeometry(3.0,7.2,6,10),white,.1);thigh.position.set(0,-4.0,0);
      var knee=new T.Group();knee.position.set(0,-8.0,.2);hip.add(knee);
      var shin=part(knee,new T.CapsuleGeometry(2.5,7.2,6,10),white,.1);shin.position.set(0,-4.0,0);
      var boot=new T.Group();boot.position.set(0,-8.2,.4);knee.add(boot);
      var bootShell=part(boot,new T.BoxGeometry(6.2,4.4,6.2),dark,.12);bootShell.position.set(1,-.5,1.0);
      return {hip:hip,knee:knee,boot:boot};
    }
    var legs=[makeLeg(-1),makeLeg(1)];
    var flame=new T.Group();flame.position.set(0,-15.0,0);packRoot.add(flame);flame.visible=false;
    var scarfLinks=[];
    var scarfTip=ell(g,1.4,1.2,1.3,ghost?0x9effff:0xffc07a,-15,7,2,.6);
    var ring=part(g,new T.TorusGeometry(11,ghost?1.05:.65,6,Q.torus),ghost?0x43f4ff:0x5abfff,ghost?.9:.35);
    var aura=halo(g,0,H,ghost?64:58,ghost?0x38dfff:0xd9a66f,ghost?.42:.25);
    var impactRing=new T.Mesh(new T.TorusGeometry(8,.72,6,Q.torus),new T.MeshBasicMaterial({color:ghost?0x65f7ff:0x70eaff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));
    impactRing.position.set(0,-15,7);g.add(impactRing);
    g.userData={body:pelvis,torso:torso,head:head,arms:arms,legs:legs,packRoot:packRoot,scarfLinks:scarfLinks,scarfTip:scarfTip,ring:ring,flame:flame,aura:aura,impactRing:impactRing,impactAge:1,ghost:!!ghost,wasGrounded:false,landPulse:0};
    world.add(g);return g;
  }
    function place(g,e,t){
      var u=g.userData||{},vx=e.vx||0,vy=e.vy||0,ground=!!e.onGround;
      var speed=Math.min(1,Math.abs(vx)/3.2);
      var phase=t*(6.2+Math.abs(vx)*1.85);
      var s0=Math.sin(phase),s1=Math.sin(phase+Math.PI);
      var lift0=Math.max(0,Math.sin(phase-0.55));
      var lift1=Math.max(0,Math.sin(phase+Math.PI-0.55));

      var footOffset=42.5-(e.h/2);
      var bob=ground?(1-Math.abs(Math.cos(phase)))*1.15*speed:Math.sin(t*5.5)*0.7;
      g.position.set(e.x+e.w/2,H-e.y-e.h/2+footOffset+bob,0);
      g.scale.set(1.58,1.62,1.58);
      g.rotation.y=vx<-.1?-Math.PI/2:Math.PI/2;
      if(u.packRoot)u.packRoot.position.set(0,-2.8,vx<-.1?15.8:-15.8);

      if(u.legs && u.legs.length===2){
        if(ground && speed>0.05){
          u.legs[0].hip.rotation.z=s0*0.36*speed;
          u.legs[1].hip.rotation.z=s1*0.36*speed;
          u.legs[0].knee.rotation.z=(0.05+lift0*0.58)*speed+0.04;
          u.legs[1].knee.rotation.z=(0.05+lift1*0.58)*speed+0.04;
          u.legs[0].boot.rotation.z=-u.legs[0].hip.rotation.z*0.45-lift0*0.14;
          u.legs[1].boot.rotation.z=-u.legs[1].hip.rotation.z*0.45-lift1*0.14;
        }else if(!ground){
          var air=Math.max(-0.35,Math.min(0.28,-vy*0.04));
          u.legs[0].hip.rotation.z=air-0.14;
          u.legs[1].hip.rotation.z=air+0.09;
          u.legs[0].knee.rotation.z=0.46;
          u.legs[1].knee.rotation.z=0.30;
          u.legs[0].boot.rotation.z=-0.12;
          u.legs[1].boot.rotation.z=-0.06;
        }else{
          var breath=Math.sin(t*2.1)*0.025;
          u.legs[0].hip.rotation.z=breath;
          u.legs[1].hip.rotation.z=-breath;
          u.legs[0].knee.rotation.z=0.05;
          u.legs[1].knee.rotation.z=0.05;
          u.legs[0].boot.rotation.z=0;
          u.legs[1].boot.rotation.z=0;
         }
       }

      if(u.arms && u.arms.length===2){
        var swing=ground?-s0*0.24*speed:-0.18;
        u.arms[0].shoulder.rotation.z=swing;
        u.arms[1].shoulder.rotation.z=-swing;
        u.arms[0].elbow.rotation.z=ground?0.18+lift1*0.14:0.34;
        u.arms[1].elbow.rotation.z=ground?0.18+lift0*0.14:0.34;
      }

      if(u.body){
        u.body.rotation.z=ground?s0*0.025*speed:Math.max(-0.12,Math.min(0.12,vx*0.018));
      }
      if(u.torso){
        u.torso.rotation.z=ground?-0.08*speed:-0.05;
      }
      if(u.ring)u.ring.rotation.z=t*(u.ghost?1.2:.45);
      if(u.aura)u.aura.material.opacity=u.ghost?.28+.12*Math.sin(t*6):.18+.04*Math.sin(t*3);
    }
  var level=null,group=null,items=[],ghosts=[],player=null;
  function build(L){
    if(group){
      var disposedGeometries=[],disposedMaterials=[];
      function isSharedMaterial(m){
        if(m && m.userData && m.userData.timeLoopShared)return true;
        for(var key in mats)if(mats[key]===m)return true;
        return false;
      }
      group.traverse(function(o){
        if(o.geometry && disposedGeometries.indexOf(o.geometry)<0){disposedGeometries.push(o.geometry);o.geometry.dispose();}
        if(o.material){
          var list=Array.isArray(o.material)?o.material:[o.material];
          list.forEach(function(m){if(m && !isSharedMaterial(m) && disposedMaterials.indexOf(m)<0){disposedMaterials.push(m);m.dispose();}});
        }
      });
      world.remove(group);group=null;
    }
    level=L;items=[];group=new T.Group();world.add(group);
    ghosts.forEach(function(g){g.visible=false;});
    var rockMats=[mat(0x514b50,0.02),mat(0x665b55,0.02),mat(0x3c414c,0.02),mat(0x817366,0.02),mat(0x555d68,0.02)];
    for(var r=0;r<L.grid.length;r++)for(var c=0;c<L.grid[r].length;c++)if(L.grid[r][c]===1){
      var x=c*32,y=r*32,seed=(c*17+r*31)%5;
      var rock=mesh(group,new T.DodecahedronGeometry(1,1),rockMats[seed],x+16,H-y-14,0);
      rock.scale.set(19+(seed%2)*2,15+(seed%3),24+(seed%2)*2);
    }
    L.oneways.forEach(function(o){
      box(group,o.x,o.y+2,o.w,8,34,0x34445f,0.02);
      box(group,o.x,o.y,o.w,3,37,0x39cfff,0.24,0.5);
      box(group,o.x,o.y+3,o.w,2,38,0x16cfff,0.9,1);
    });
    function add(obj,update){items.push(function(game,t){update(obj,game,t);});}
    function moving(make){var g=new T.Group();make(g);group.add(g);return g;}
    L.movers.forEach(function(m){add(moving(function(g){box(g,0,0,m.w,m.h,34,0x445a80,0);box(g,0,0,m.w,5,35,0xffb257,0.7,0.5);}),function(g){g.position.set(m.x,-m.y,0);});});
    L.doors.forEach(function(d){add(moving(function(g){box(g,d.x,d.y,d.w,d.h,22,0x632d72,.25);}),function(g,game){g.visible=!(game.groups[d.g]>0);});});
    L.lasers.forEach(function(z){var cx=z.x+z.w/2,foot=z.y+z.h;var beam=moving(function(g){box(g,cx-7,0,14,foot-8,6,0xff174e,1,5,.34);});add(beam,function(b,game){var off=game.groups[z.g]>0;b.visible=!off&&z.firing>0;});});
    function gem(obj,col,geo){var g=new T.Group(),cr=mesh(g,geo,mat(col,.72),0,0,0);halo(g,0,H,54,col,.7);group.add(g);add(g,function(o,game,t){o.visible=!obj.got;o.position.set(obj.x+8,H-obj.y-8+Math.sin(t*3+obj.x)*4,0);cr.rotation.set(.35,t*1.7,.25);});}
    L.orbs.forEach(function(o){gem(o,0xffc400,new T.CylinderGeometry(10,10,4.2,24));});
    if(L.key)gem(L.key,0xffd34d,new T.TorusGeometry(7,3,10,20));
    var e=L.exit,ex=e.x+e.w/2,ey=e.y+e.h/2,open=new T.Group(),shut=new T.Group();group.add(open,shut);
    mesh(open,new T.CircleGeometry(24,48),new T.MeshBasicMaterial({color:0x010104,side:T.DoubleSide}),ex,H-ey,1);
    mesh(shut,new T.CircleGeometry(23,40),new T.MeshBasicMaterial({color:0x16070d,side:T.DoubleSide}),ex,H-ey,1);
    add(open,function(o,game){var locked=L.hasKey&&!game.keyGot;open.visible=!locked;shut.visible=locked;});
    var decor=new T.Group();group.add(decor);decor.visible=false;
    if(!player)player=astronaut(!1);
  }
  api.resize=function(left,top,w,h){cv.style.left=left+'px';cv.style.top=top+'px';renderer.setSize(Math.max(1,w),Math.max(1,h));};
  api.show=function(v){cv.style.display=v?'block':'none';};
  api.render=function(game,t){
    if(!game)return;
    if(level!==game.level){build(game.level);}
    bgPlane.position.x=W/2+Math.sin(t*.045)*5;
    bgPlane.position.y=H/2+Math.cos(t*.038)*3;
    items.forEach(function(f){f(game,t);});
    while(ghosts.length<game.ghosts.length)ghosts.push(astronaut(true));
    ghosts.forEach(function(g,i){g.visible=i<game.ghosts.length;if(g.visible)place(g,game.ghosts[i].ent,t);});
    place(player,game.player,t);
    cam.position.x=0;cam.position.y=0;
    renderer.render(scene,cam);
  };
  api.ready=true;window.dispatchEvent(new Event('resize'));
}
})();
