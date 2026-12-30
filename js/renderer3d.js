/* TIME LOOP - renderer3d.js | UPGRADE VISUAL 5.0
   Renderização 2.5D. Não altera física, colisões, controlos ou lógica dos níveis. */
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
  var cv=document.createElement('canvas');
  cv.style.cssText='position:absolute;z-index:0;display:none;pointer-events:none';
  document.body.insertBefore(cv,document.getElementById('game'));
  try { renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance'}); }
  catch(e){ return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  if(renderer.outputColorSpace!==undefined && T.SRGBColorSpace) renderer.outputColorSpace=T.SRGBColorSpace;
  if(renderer.toneMapping!==undefined) { renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12; }
  var scene=new T.Scene(),cam=new T.OrthographicCamera(0,W,H,0,1,3000); cam.position.z=1000;
  var k=parseInt(T.REVISION,10)>=155?Math.PI:1;
  scene.add(new T.AmbientLight(0x9dbaff,0.68*k));
  var sun=new T.DirectionalLight(0xe4f4ff,1.05*k); sun.position.set(180,760,620); sun.target.position.set(480,272,0); scene.add(sun,sun.target);
  var fill=new T.DirectionalLight(0x687dff,0.48*k); fill.position.set(850,120,360); scene.add(fill);
  var rim=new T.DirectionalLight(0xff55c8,0.62*k); rim.position.set(-250,250,-120); scene.add(rim);
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  sun.castShadow=true; sun.shadow.mapSize.set(1536,1536); sun.shadow.bias=-0.0008; sun.shadow.normalBias=0.025;
  var sc=sun.shadow.camera; sc.left=sc.bottom=-700; sc.right=sc.top=700; sc.far=2500; sc.updateProjectionMatrix();
  var wall=new T.Mesh(new T.PlaneGeometry(W,H),new T.ShadowMaterial({opacity:0.32}));
  wall.position.set(W/2,H/2,-60); wall.receiveShadow=true; scene.add(wall);
  function canvasTex(w,h,draw){var c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));var t=new T.CanvasTexture(c);if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;return t;}
  function radial(x,cx,cy,r,a,b){var g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,6.29);x.fill();}
  var bg=canvasTex(W,H,function(x){
    var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#050817');g.addColorStop(.48,'#111b45');g.addColorStop(1,'#32164d');x.fillStyle=g;x.fillRect(0,0,W,H);
    radial(x,235,180,360,'rgba(39,125,255,.32)','rgba(39,125,255,0)');radial(x,760,380,360,'rgba(218,54,190,.25)','rgba(218,54,190,0)');radial(x,500,270,300,'rgba(0,220,220,.13)','rgba(0,220,220,0)');
    for(var q=0;q<42;q++){x.strokeStyle=q%2?'rgba(89,151,255,.055)':'rgba(255,87,205,.04)';x.lineWidth=1;x.beginPath();x.ellipse(480,250+q*7,180+q*13,8+q%4*3,-.13,0,6.29);x.stroke();}
    for(var b=0;b<18;b++){var bx=b*58-8,bh=35+(b*47)%120;x.fillStyle='rgba(8,15,43,.86)';x.fillRect(bx,H-bh,43,bh);x.fillRect(bx+8,H-bh-12,27,12);for(var wy=H-bh+8;wy<H-5;wy+=13){x.fillStyle=(b+wy)%3?'rgba(69,190,255,.32)':'rgba(255,91,209,.38)';x.fillRect(bx+7+((wy/13|0)%3)*9,wy,4,3);}}
    for(var i=0;i<300;i++){var a=.18+(i%9)/12;x.fillStyle='rgba(220,239,255,'+a+')';x.fillRect((i*389)%W,(i*211)%H,i%13?1:2,i%13?1:2);}
    radial(x,775,175,155,'rgba(108,192,255,.32)','rgba(108,192,255,0)');var p=x.createRadialGradient(744,145,5,775,175,95);p.addColorStop(0,'#e3faff');p.addColorStop(.38,'#6aa8ee');p.addColorStop(.75,'#344b9c');p.addColorStop(1,'#111735');x.fillStyle=p;x.beginPath();x.arc(775,175,78,0,6.29);x.fill();
    x.strokeStyle='rgba(151,213,255,.5)';x.lineWidth=7;x.beginPath();x.ellipse(775,175,137,31,-.24,-.35,3.5);x.stroke();
  });
  scene.background=bg;
  /* CAMADAS ATMOSFÉRICAS — parallax lento para dar profundidade sem mover a física. */
  var parallax=new T.Group();scene.add(parallax);
  function parallaxTex(kind){return canvasTex(1100,H,function(x){
    if(kind===0){
      var haze=x.createLinearGradient(0,190,0,H);haze.addColorStop(0,'rgba(48,91,150,0)');haze.addColorStop(1,'rgba(13,28,66,.42)');
      x.fillStyle=haze;x.fillRect(0,0,1100,H);
      x.beginPath();x.moveTo(0,H);
      for(var i=0;i<=1100;i+=8){var y=330+Math.sin(i*.009)*35+Math.sin(i*.021)*13;x.lineTo(i,y);}
      x.lineTo(1100,H);x.closePath();x.fillStyle='rgba(35,65,112,.35)';x.fill();
      x.strokeStyle='rgba(105,174,255,.16)';x.lineWidth=2;x.stroke();
    }else{
      for(var b=0;b<25;b++){
        var bx=b*48-8,bh=45+(b*71)%150;
        x.fillStyle='rgba(8,19,48,.46)';x.fillRect(bx,H-bh,39,bh);
        x.fillStyle='rgba(72,137,205,.12)';x.fillRect(bx+4,H-bh-5,31,5);
        for(var wy=H-bh+10;wy<H-8;wy+=17){
          x.fillStyle=(b+wy)%4?'rgba(63,199,255,.22)':'rgba(255,91,205,.2)';
          x.fillRect(bx+7+((wy/17|0)%3)*9,wy,3,5);
        }
      }
      var mist=x.createLinearGradient(0,280,0,H);mist.addColorStop(0,'rgba(20,46,90,0)');mist.addColorStop(1,'rgba(15,24,57,.34)');
      x.fillStyle=mist;x.fillRect(0,0,1100,H);
    }
  });}
  [0,1].forEach(function(kind){var tex=parallaxTex(kind);var layer=new T.Mesh(new T.PlaneGeometry(1100,H),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}));layer.position.set(480,H/2,kind===0?-54:-49);parallax.add(layer);});
  var metalTex=canvasTex(128,128,function(x){x.fillStyle='#aebbd0';x.fillRect(0,0,128,128);for(var i=0;i<1300;i++){x.fillStyle=i%2?'rgba(255,255,255,.18)':'rgba(12,22,48,.13)';x.fillRect((i*53.7)%128,(i*31.3)%128,1+(i%8),1);}x.strokeStyle='rgba(9,20,45,.65)';x.lineWidth=5;x.strokeRect(2,2,124,124);x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=2;x.strokeRect(7,7,114,114);});
  var glowTex=canvasTex(64,64,function(x){radial(x,32,32,32,'rgba(255,255,255,1)','rgba(255,255,255,0)');});
  var mats={};
  function mat(col,glow,op){op=op===undefined?1:op;var key=col+'_'+glow+'_'+op;if(mats[key])return mats[key];return mats[key]=new T.MeshStandardMaterial({color:col,metalness:glow?0.12:0.72,roughness:glow?0.28:0.34,map:glow?null:metalTex,bumpMap:glow?null:metalTex,bumpScale:glow?.22:.38,emissive:glow?col:0,emissiveIntensity:glow||0,transparent:op<1,opacity:op,depthWrite:!(op<1)});}
  var world=new T.Group();world.matrixAutoUpdate=false;world.matrix.set(1,0,-.35,0,0,1,-.45,0,0,0,1,0,0,0,0,1);scene.add(world);
  function mesh(parent,geo,m,x,y,z){var o=new T.Mesh(geo,m);o.position.set(x,y,z||0);o.castShadow=!m.transparent;o.receiveShadow=true;parent.add(o);return o;}
  function box(parent,x,y,w,h,d,col,glow,front,op){return mesh(parent,new T.BoxGeometry(w,h,d),mat(col,glow,op),x+w/2,H-y-h/2,(front||0)-d/2);}
  function halo(parent,x,y,size,col,op){var s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:col,opacity:op===undefined?.6:op,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));s.position.set(x,H-y,13);s.scale.set(size,size,1);parent.add(s);return s;}
  function panel(parent,x,y,w,h,col){box(parent,x,y,w,h,3,col,0,2);box(parent,x+3,y+3,w-6,2,2,0xbcecff,.35,4);}
  function astronaut(ghost){
    var g=new T.Group(),op=ghost?.52:1,glow=ghost?.92:.22;
    var suit=ghost?0x75f5ff:0xe9f5ff,trim=ghost?0x20d9f4:0xff9a55;
    function part(geo,col,em,x,y,z,opacity,parent){
      var o=new T.Mesh(geo,mat(col,em===undefined?glow:em,opacity===undefined?op:opacity));
      o.position.set(x,y,z);o.castShadow=false;o.receiveShadow=false;(parent||g).add(o);return o;
    }
    function ell(rx,ry,rz,col,x,y,z,em,parent){var o=part(new T.SphereGeometry(1,16,12),col,em,x,y,z,undefined,parent);o.scale.set(rx,ry,rz);return o;}
    function limb(parent,geo,col,x,y,z){var o=new T.Mesh(geo,mat(col,glow,op));o.position.set(x,y,z);o.castShadow=false;o.receiveShadow=false;parent.add(o);return o;}
    /* Mochila e corpo: formas arredondadas em vez de blocos rígidos. */
    var pack=ell(5.2,8.5,4.2,ghost?0x168cae:0x435b7d,-8,-1,-2,.18);
    part(new T.BoxGeometry(3,5,3),trim,-0.0,-11,-1,1);
    var body=new T.Group();g.add(body);
    var torso=ell(7.2,9.3,5.2,suit,0,0,0,undefined,body);
    var chest=ell(5.6,4.5,1.5,ghost?0x42eaff:0xb8d8e9,0,-1,4.4,.28,body);
    ell(2.1,2.1,1.1,trim,0,-5,5,.55,body);
    /* Painel do fato e pequenos indicadores. */
    var panel=part(new T.BoxGeometry(4.5,3.2,1),ghost?0x0b789c:0x193b62,.25,0,2.1,5.2,undefined,body);
    ell(.8,.8,.55,0x68fff0,0,2.2,6,1,body);
    ell(.65,.65,.45,0xffd36a,-2.1,2.2,5.9,.8,body);
    /* Capacete com viseira curva e reflexos. */
    var head=new T.Group();body.add(head);head.position.set(0,11,0);
    ell(9.2,9.4,8.2,suit,0,0,0,undefined,head);
    var visor=ell(6.8,4.2,1.8,ghost?0x063e60:0x102e55,2.2,.3,7.2,.62,head);
    ell(2.4,.75,.35,0xdffaff,4.1,2.2,8.8,1,head);
    ell(.8,.8,.45,0x8cfaff,5.8,-1.2,8.8,1,head);
    var helmetRim=part(new T.TorusGeometry(8.7,.8,8,28),trim,.55,0,0,1.5,undefined,head);
    /* Braços articulados. */
    function makeArm(side){
      var pivot=new T.Group();pivot.position.set(side*7,4,0);body.add(pivot);
      limb(pivot,new T.CylinderGeometry(2.3,2.8,8,10),suit,side*0,-4,0);
      limb(pivot,new T.SphereGeometry(2.5,12,10),trim,0,-8.2,1);
      limb(pivot,new T.CylinderGeometry(1.9,2.2,5.5,10),suit,0,-11,1);
      limb(pivot,new T.SphereGeometry(2.4,12,10),ghost?0x65faff:0xffbd83,0,-14,2);
      return pivot;
    }
    var arms=[makeArm(-1),makeArm(1)];
    /* Pernas e botas articuladas. */
    function makeLeg(side){
      var pivot=new T.Group();pivot.position.set(side*3,-7,0);body.add(pivot);
      limb(pivot,new T.CylinderGeometry(2.3,2.6,7,10),suit,0,-3.3,0);
      limb(pivot,new T.SphereGeometry(2.7,12,10),trim,0,-7.2,1);
      var boot=limb(pivot,new T.SphereGeometry(1,14,10),ghost?0x9fffff:0x314766,side*.4,-9,2);
      boot.scale.set(3.5,2.3,4.4);
      var sole=limb(pivot,new T.BoxGeometry(5.8,1.1,5),ghost?0x35dff5:0x182b48,0,-10.7,2.2);
      return pivot;
    }
    var legs=[makeLeg(-1),makeLeg(1)];
    /* Cachecol em segmentos articulados: animação secundária inspirada no Time Echo. */
    var scarfLinks=[];
    for(var si=0;si<4;si++){
      var link=new T.Mesh(new T.CylinderGeometry(1.15,1.65,1,8,1),mat(ghost?0x35eaff:0xff8054,ghost?.95:.48,op));
      link.castShadow=false;link.receiveShadow=false;g.add(link);scarfLinks.push(link);
    }
    var scarfTip=ell(1.8,1.4,1.5,ghost?0x9effff:0xffc07a,-15,7,2,.75);
    /* Aro energético dos ecos e propulsor do personagem. */
    var ring=part(new T.TorusGeometry(11,ghost?1.05:.65,8,32),ghost?0x43f4ff:0x5abfff,ghost?.9:.35,0,0,-1);
    var flame=halo(g,-9,H+13,ghost?24:19,ghost?0x42efff:0x44ddff,.85);
    var aura=halo(g,0,H,ghost?64:48,ghost?0x38dfff:0x4caeff,ghost?.42:.14);
    g.userData={body:body,head:head,arms:arms,legs:legs,scarfLinks:scarfLinks,scarfTip:scarfTip,ring:ring,flame:flame,aura:aura,ghost:!!ghost};
    world.add(g);return g;
  }
  function updateLink(link,a,b){
    var A=new T.Vector3(a.x,a.y,a.z),B=new T.Vector3(b.x,b.y,b.z),d=B.clone().sub(A);
    link.position.copy(A.add(B).multiplyScalar(.5));
    link.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());
    link.scale.y=Math.max(.001,d.length());
  }
  function place(g,e,t){
    var u=g.userData||{},speed=Math.min(1,Math.abs(e.vx||0)/3.3),phase=t*13.5*(.35+speed);
    var run=e.onGround?Math.sin(phase)*speed:0,air=!e.onGround;
    g.position.set(e.x+e.w/2,H-e.y-e.h/2+1+(e.onGround?Math.abs(Math.sin(phase*2))*1.1*speed:0),0);
    g.scale.x=e.vx<-.1?-1:1;
    if(u.body){
      u.body.rotation.z=air?Math.max(-.12,Math.min(.12,(e.vx||0)*.018)):Math.sin(phase)*.025*speed;
      u.head.rotation.z=air?Math.max(-.12,Math.min(.12,-(e.vx||0)*.012)):Math.sin(t*2.4)*.025;
      u.legs[0].rotation.z=air?-.22:run*.72;u.legs[1].rotation.z=air?.22:-run*.72;
      u.arms[0].rotation.z=air?-.72:-run*.62;u.arms[1].rotation.z=air?.72:run*.62;
      u.ring.rotation.z=t*(u.ghost?1.2:.45);if(u.ghost)u.ring.material.opacity=.68+.18*Math.sin(t*5);
      var vy=e.vy||0,trail= Math.max(-1,Math.min(1,(vy+1)/10));
      var base={x:-3,y:7,z:5};
      var p1={x:-7-(e.vx||0)*.35,y:8+Math.sin(t*8)*2-trail*2,z:5};
      var p2={x:-12-(e.vx||0)*.65,y:6+Math.sin(t*7+1)*3-trail*4,z:4};
      var p3={x:-17-(e.vx||0)*.85,y:8+Math.sin(t*6+2)*4-trail*6,z:2};
      var p4={x:-20-(e.vx||0),y:10+Math.sin(t*5+2.7)*5-trail*8,z:1};
      var pts=[base,p1,p2,p3,p4];
      for(var si=0;si<u.scarfLinks.length;si++)updateLink(u.scarfLinks[si],pts[si],pts[si+1]);
      u.scarfTip.position.set(p4.x,p4.y,p4.z);
      u.flame.visible=air;u.flame.material.opacity=air?.55+Math.min(.4,Math.abs(vy)*.025):.08;
      u.aura.material.opacity=u.ghost?.28+.12*Math.sin(t*6):.08+.035*Math.sin(t*3);
      g.rotation.z=air?Math.max(-.08,Math.min(.08,(e.vx||0)*.012)):0;
    }
  }
  var level=null,group=null,items=[],ghosts=[],player=null;
  function build(L){if(group)group.traverse(function(o){if(o.isMesh){o.geometry.dispose();}if(o.isSprite&&o.material)o.material.dispose();});world.children.slice().forEach(function(c){c.traverse(function(o){if(o.isMesh)o.geometry.dispose();});world.remove(c);});level=L;items=[];ghosts=[];group=new T.Group();world.add(group);
    /* arquitetura de fundo e grelha de profundidade */
    for(var q=0;q<12;q++){var xx=q*86;box(group,xx,0,1,H,2,0x314a88,.08,-20,.24);}
    for(var r=0;r<L.grid.length;r++)for(var c=0;c<L.grid[r].length;c++)if(L.grid[r][c]===1){var x=c*32,y=r*32;
      box(group,x,y,32,32,40,0x293f70,0);box(group,x,y,32,5,43,0x42dfff,.62,.7);box(group,x,y+5,32,2,42,0x9ceeff,.25,.8);
      box(group,x+4,y+12,24,16,3,0x172b52,0,2);box(group,x+7,y+15,18,2,2,0x6382b5,.18,4);
      /* rebites nas extremidades */
      [x+4,x+27].forEach(function(px){var riv=mesh(group,new T.SphereGeometry(1.6,8,6),mat(0xc8eaff,.25),px,H-y-10,4);});
    }
    L.oneways.forEach(function(o){box(group,o.x,o.y,o.w,10,30,0x514b9c,.12);box(group,o.x,o.y,o.w,3,33,0xc3a4ff,.8,.8);box(group,o.x,o.y+4,o.w,2,31,0x604fe0,.25,1);for(var lx=o.x+8;lx<o.x+o.w-6;lx+=20){box(group,lx,o.y+6,6,3,2,0x66eeff,1,2);}});
    function add(obj,update){items.push(function(game,t){update(obj,game,t);});}
    function moving(make){var g=new T.Group();make(g);group.add(g);return g;}
    L.movers.forEach(function(m){add(moving(function(g){box(g,0,0,m.w,m.h,34,0x354e79,0);box(g,0,0,m.w,4,37,0x49e5ff,.8,.7);box(g,3,6,m.w-6,2,3,0xb4f7ff,.35,2);box(g,3,m.h-4,m.w-6,3,4,0x1d2c50,.1,2);for(var px=9;px<m.w-5;px+=22){box(g,px,8,3,3,2,0xffb257,.5,4);}}),function(g){g.position.set(m.x,-m.y,0);} );});
    L.doors.forEach(function(d){add(moving(function(g){box(g,d.x,d.y,d.w,d.h,22,0x632d72,.25);box(g,d.x+3,d.y+3,d.w-6,d.h-6,4,0x211c4b,0,2);for(var yy=d.y+10;yy<d.y+d.h-6;yy+=24)box(g,d.x+5,yy,d.w-10,3,3,0xff72cf,1,4);box(g,d.x,d.y,d.w,4,25,0xff9bdd,.65,1);}),function(g,game){g.visible=!(game.groups[d.g]>0);});
    });
    function button(p,x,y,w,on){var off=box(group,x,y,w,8,22,0xffb94d,.55,2),lit=box(group,x,y+4,w,4,23,0x4dffb0,1,2),h=halo(group,x+w/2,y,62,0x4dffb0,.65);var ring=mesh(group,new T.TorusGeometry(Math.max(7,w*.34),1.2,6,24),mat(0x7affc2,.8),x+w/2,H-y-2,5);add(off,function(o,game,t){var a=on(game);off.visible=!a;lit.visible=ring.visible=h.visible=a;h.material.opacity=.45+Math.sin(t*5)*.18;});}
    L.plates.forEach(function(p){button(p,p.x,p.y,p.w,function(){return !!p.pressed;});});L.switches.forEach(function(s){button(s,s.x,s.y+s.h-8,s.w,function(game){return game.groups[s.g]>0;});});
    L.lasers.forEach(function(z){var cx=z.x+z.w/2,foot=z.y+z.h;box(group,cx-15,foot-9,30,15,22,0x7388aa,0,3);box(group,cx-10,foot-7,20,3,24,0xc4eaff,.3,5);var eye=halo(group,cx,foot-9,32,0xff445f,.95);var beam=moving(function(g){box(g,cx-7,0,14,foot-8,6,0xff174e,1,5,.34);box(g,cx-2,0,4,foot-8,6,0xffdce9,1,7);});add(beam,function(b,game,t){var off=game.groups[z.g]>0;b.visible=!off&&z.firing>0;eye.visible=!off;eye.material.opacity=.7+Math.sin(t*12)*.2;});});
    function gem(obj,col,geo){var g=new T.Group(),cr=mesh(g,geo,mat(col,.72),0,0,0),core=mesh(g,new T.OctahedronGeometry(4),mat(0xffffff,.85),0,0,5);halo(g,0,H,54,col,.7);var ring=mesh(g,new T.TorusGeometry(14,1.1,8,32),mat(col,.8),0,0,-3);group.add(g);add(g,function(o,game,t){o.visible=!obj.got;o.position.set(obj.x+8,H-obj.y-8+Math.sin(t*3+obj.x)*4,0);cr.rotation.set(.35,t*1.7,.25);core.rotation.set(t*1.5,-t*2,0);ring.rotation.z=t*.8;});}
    L.orbs.forEach(function(o){gem(o,0xb77bff,new T.OctahedronGeometry(10,1));});if(L.key)gem(L.key,0xffd34d,new T.TorusGeometry(7,3,10,20));
    var e=L.exit,ex=e.x+e.w/2,ey=e.y+e.h/2,open=new T.Group(),shut=new T.Group();group.add(open,shut);
    [[open,0x4dffc8],[shut,0xff536f]].forEach(function(v){mesh(v[0],new T.TorusGeometry(27,4.2,12,40),mat(v[1],.9),ex,H-ey,0);mesh(v[0],new T.TorusGeometry(18,1.8,8,8),mat(v[1],.8),ex,H-ey,3);mesh(v[0],new T.CircleGeometry(13,32),new T.MeshBasicMaterial({color:v[1],transparent:true,opacity:.13,side:T.DoubleSide}),ex,H-ey,1);halo(v[0],ex,ey,112,v[1],.62);});
    add(open,function(o,game,t){open.children[1].rotation.z=-t*1.6;open.children[0].rotation.z=t*.35;open.children[2].material.opacity=.09+Math.sin(t*3)*.035;});add(open,function(o,game){var locked=L.hasKey&&!game.keyGot;open.visible=!locked;shut.visible=locked;});
    /* UPGRADE VISUAL 5.0 — cenário com profundidade, personagem articulado e ecos vivos */
    (function(){
      var decor=new T.Group();group.add(decor);
      function at(obj,x,y,z){obj.position.set(x,H-y,z);return obj;}
      /* Reator monumental ao fundo: vários anéis em rotação. */
      var reactor=new T.Group();decor.add(reactor);at(reactor,480,266,-92);
      var disc=mesh(reactor,new T.CircleGeometry(174,64),new T.MeshBasicMaterial({color:0x10285a,transparent:true,opacity:.22,depthWrite:false}),0,0,-5);
      var outer=mesh(reactor,new T.TorusGeometry(190,3.5,12,120),new T.MeshBasicMaterial({color:0x36cfff,transparent:true,opacity:.72,blending:T.AdditiveBlending,depthWrite:false}),0,0,0);
      var inner=mesh(reactor,new T.TorusGeometry(148,2.2,10,100),new T.MeshBasicMaterial({color:0xc34cff,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false}),0,0,2);
      var core=mesh(reactor,new T.CircleGeometry(92,64),new T.MeshBasicMaterial({color:0x2466bd,transparent:true,opacity:.13,depthWrite:false}),0,0,-2);
      var spokes=new T.Group();reactor.add(spokes);
      for(var sp=0;sp<12;sp++){var a=sp*Math.PI/6;var beam=mesh(spokes,new T.BoxGeometry(2,340,2),new T.MeshBasicMaterial({color:sp%2?0x3cecff:0xff59d6,transparent:true,opacity:.28,blending:T.AdditiveBlending,depthWrite:false}),0,0,-1);beam.rotation.z=a;}
      halo(decor,480,266,430,0x246dff,.22);halo(decor,480,266,250,0x00dfff,.16);
      add(reactor,function(o,game,t){o.rotation.z=t*.075;outer.rotation.z=-t*.12;inner.rotation.z=t*.19;spokes.rotation.z=-t*.035;core.material.opacity=.09+Math.sin(t*2.2)*.045;disc.material.opacity=.17+Math.sin(t*1.4)*.035;});
      /* Torres laterais com janelas iluminadas. */
      var towers=new T.Group();decor.add(towers);
      for(var side=0;side<2;side++){var tx=side?850:110;for(var tier=0;tier<5;tier++){var yy=110+tier*72,ww=side?70:82;
        mesh(towers,new T.BoxGeometry(ww,66,34),mat(0x15294d,.08,.72),tx-480,H-yy-33,-48-tier);
        mesh(towers,new T.BoxGeometry(ww+5,3,38),mat(side?0xff4fc8:0x39dfff,.72,.92),tx-480,H-yy-3,-25-tier);
        for(var win=0;win<3;win++){var wx=tx-480-ww/2+13+win*22;mesh(towers,new T.BoxGeometry(7,22,2),new T.MeshBasicMaterial({color:(tier+win+side)%3?0x3cbbff:0xff61d2,transparent:true,opacity:.42,blending:T.AdditiveBlending,depthWrite:false}),wx,H-yy-35,-23-tier);}
      }}
      /* Colunas de energia verticais nas extremidades. */
      var columns=[];
      [34,926].forEach(function(x,i){var c=new T.Group();decor.add(c);columns.push(c);
        mesh(c,new T.BoxGeometry(8,420,8),mat(0x1b4773,.18,.8),0,0,-18);
        mesh(c,new T.BoxGeometry(3,390,3),new T.MeshBasicMaterial({color:i?0xff56d4:0x37eaff,transparent:true,opacity:.72,blending:T.AdditiveBlending,depthWrite:false}),0,0,-12);
        for(var n=0;n<9;n++){var node=mesh(c,new T.SphereGeometry(3.2,10,8),new T.MeshBasicMaterial({color:i?0xffa0e8:0x9dfaff,blending:T.AdditiveBlending}),0,-185+n*46,0);node.position.x=(n%2?3:-3);}
        at(c,x,272,-30);
      });
      add(columns,function(arr,game,t){arr.forEach(function(c,i){c.children[1].material.opacity=.48+Math.sin(t*3+i)*.22;c.children.forEach(function(o,j){if(j>1)o.position.y=-185+((j-2)*46+Math.sin(t*2+j)*8);});});});
      /* Fragmentos cristalinos suspensos. */
      var shards=[];
      for(var sh=0;sh<22;sh++){var sg=new T.Group();decor.add(sg);var size=3+(sh%5)*1.5;mesh(sg,new T.OctahedronGeometry(size,0),mat(sh%3?0x4abfff:0xe35cff,.55,.72),0,0,0);
        var sx=45+(sh*137)%870,sy=55+(sh*83)%420,sz=-15-(sh%5)*12;at(sg,sx,sy,sz);sg.userData={x:sx,y:sy,z:sz,phase:sh*.71,speed:.35+(sh%4)*.12};shards.push(sg);}
      add(shards,function(arr,game,t){arr.forEach(function(o){var d=o.userData;o.position.y=H-(d.y+Math.sin(t*d.speed+d.phase)*10);o.position.x=d.x+Math.sin(t*.35+d.phase)*7;o.rotation.x=t*.35+d.phase;o.rotation.y=t*.55+d.phase;});});
      /* Partículas luminosas em suspensão. */
      var motes=[];
      for(var p=0;p<46;p++){var x=12+(p*197)%936,y=25+(p*109)%490;var s=halo(decor,x,y,5+(p%4)*2,p%3?0x53dfff:0xff69d7,.42);motes.push({o:s,x:x,y:y,phase:p*.83,speed:.45+(p%5)*.13});}
      add(motes,function(arr,game,t){arr.forEach(function(m){m.o.position.y=H-(m.y+Math.sin(t*m.speed+m.phase)*13);m.o.position.x=m.x+Math.cos(t*.3+m.phase)*9;m.o.material.opacity=.18+(Math.sin(t*2+m.phase)+1)*.22;});});
    })();
    player=astronaut(false);
  }
  api.resize=function(left,top,w,h){cv.style.left=left+'px';cv.style.top=top+'px';renderer.setSize(Math.max(1,w),Math.max(1,h));};
  api.show=function(v){cv.style.display=v?'block':'none';};
  api.render=function(game,t){if(!game)return;if(level!==game.level)build(game.level);if(parallax.children.length>1){parallax.children[0].position.x=480+Math.sin(t*.11)*10;parallax.children[1].position.x=480-Math.sin(t*.17)*17;}items.forEach(function(f){f(game,t);});while(ghosts.length<game.ghosts.length)ghosts.push(astronaut(true));ghosts.forEach(function(g,i){g.visible=i<game.ghosts.length;if(g.visible)place(g,game.ghosts[i].ent,t);});place(player,game.player,t);renderer.render(scene,cam);};
  api.ready=true;window.dispatchEvent(new Event('resize'));
}
})();
