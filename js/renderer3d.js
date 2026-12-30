/* TIME LOOP - renderer3d.js | UPGRADE VISUAL 15.3 — FATO EVA + JETPACK MODULAR
   Preserva a geometria de plataformas da versão 2.5D estável e recupera o astronauta articulado.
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
  /* Qualidade adaptativa: reduz custo gráfico sem retirar ecos do ecrã. */
  var mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'') || (navigator.maxTouchPoints||0)>1;
  var lowEnd=mobile && ((navigator.deviceMemory && navigator.deviceMemory<=3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency<=4));
  var Q={
    antialias:!lowEnd,
    pixelRatio:lowEnd?1:1.25,
    shadows:false,
    shadowMap:lowEnd?512:(mobile?768:1024),
    sphere:lowEnd?[8,6]:(mobile?[12,10]:[18,14]),
    cylinder:lowEnd?6:(mobile?8:12),
    torus:lowEnd?16:(mobile?24:32),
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
  if(renderer.toneMapping!==undefined) { renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12; }
  var scene=new T.Scene(),cam=new T.OrthographicCamera(0,W,H,0,1,3000); cam.position.z=1000;
  var k=parseInt(T.REVISION,10)>=155?Math.PI:1;
  scene.add(new T.AmbientLight(0x9dbaff,0.68*k));
  var sun=new T.DirectionalLight(0xe4f4ff,1.05*k); sun.position.set(180,760,620); sun.target.position.set(480,272,0); scene.add(sun,sun.target);
  var fill=new T.DirectionalLight(0x687dff,0.48*k); fill.position.set(850,120,360); scene.add(fill);
  var rim=new T.DirectionalLight(0xff55c8,0.62*k); rim.position.set(-250,250,-120); scene.add(rim);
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
    /* Fundo cinematográfico: três massas de nebulosa com cor e escala distintas. */
    var g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#050817');g.addColorStop(.38,'#10152f');g.addColorStop(.72,'#21152f');g.addColorStop(1,'#080e20');x.fillStyle=g;x.fillRect(0,0,W,H);
    radial(x,185,170,350,'rgba(48,103,190,.34)','rgba(48,103,190,0)');
    radial(x,565,285,330,'rgba(176,48,139,.30)','rgba(176,48,139,0)');
    radial(x,835,375,285,'rgba(214,126,56,.23)','rgba(214,126,56,0)');
    radial(x,510,80,220,'rgba(111,63,191,.22)','rgba(111,63,191,0)');
    /* Filamentos largos e irregulares em vez da grelha orbital repetida. */
    for(var q=0;q<34;q++){var yy=145+q*7;x.beginPath();x.moveTo(-30,yy+Math.sin(q*.7)*22);x.bezierCurveTo(210,yy-75+Math.cos(q)*18,560,yy+95,1000,yy-42+Math.sin(q*.4)*35);x.strokeStyle=q%3===0?'rgba(255,143,199,.075)':(q%3===1?'rgba(105,157,255,.065)':'rgba(238,179,112,.045)');x.lineWidth=q%7===0?3:1.4;x.stroke();}
    /* Estrelas em profundidade e pequenas constelações. */
    for(var i=0;i<980;i++){var sx=(i*389+((i*17)%53))%W,sy=(i*211+((i*29)%47))%H,bright=.10+(i%17)/19,size=i%53===0?2.8:(i%9===0?1.8:1);x.fillStyle='rgba(232,239,255,'+bright+')';x.fillRect(sx,sy,size,size);if(i%53===0){x.strokeStyle='rgba(206,226,255,.32)';x.lineWidth=.8;x.beginPath();x.moveTo(sx-4,sy);x.lineTo(sx+4,sy);x.moveTo(sx,sy-4);x.lineTo(sx,sy+4);x.stroke();}}
    for(var j=0;j<20;j++){var sx2=(j*173+31)%W,sy2=(j*97+19)%H;x.strokeStyle='rgba(255,220,192,.27)';x.lineWidth=1;x.beginPath();x.moveTo(sx2-4,sy2);x.lineTo(sx2+4,sy2);x.moveTo(sx2,sy2-4);x.lineTo(sx2,sy2+4);x.stroke();}
    /* Planeta gigante parcialmente fora do enquadramento, com terminador e anéis. */
    radial(x,828,165,190,'rgba(255,174,116,.19)','rgba(255,174,116,0)');
    var p=x.createRadialGradient(782,115,8,833,168,132);p.addColorStop(0,'#f1d4bd');p.addColorStop(.25,'#b27b91');p.addColorStop(.58,'#59466f');p.addColorStop(.86,'#202947');p.addColorStop(1,'#0b1228');x.fillStyle=p;x.beginPath();x.arc(833,168,112,0,6.29);x.fill();
    x.save();x.translate(833,168);x.rotate(-.28);x.strokeStyle='rgba(236,190,174,.48)';x.lineWidth=8;x.beginPath();x.ellipse(0,0,174,35,0,Math.PI,Math.PI*2);x.stroke();x.strokeStyle='rgba(126,161,205,.38)';x.lineWidth=5;x.beginPath();x.ellipse(0,0,174,35,0,0,Math.PI);x.stroke();x.restore();
    /* Pequena lua quente para quebrar a simetria cromática. */
    var moon=x.createRadialGradient(125,360,2,145,378,42);moon.addColorStop(0,'#f7d8b2');moon.addColorStop(.55,'#8e7189');moon.addColorStop(1,'rgba(33,34,62,0)');x.fillStyle=moon;x.beginPath();x.arc(145,378,42,0,6.29);x.fill();
    /* Via Láctea estilizada: faixa galáctica diagonal com poeira estelar e braços espirais. */
    x.save();x.translate(470,248);x.rotate(-.34);
    var milky=x.createLinearGradient(-500,-90,500,110);milky.addColorStop(0,'rgba(92,105,185,0)');milky.addColorStop(.28,'rgba(104,120,196,.05)');milky.addColorStop(.52,'rgba(206,154,213,.19)');milky.addColorStop(.72,'rgba(106,145,211,.07)');milky.addColorStop(1,'rgba(92,105,185,0)');
    x.fillStyle=milky;x.fillRect(-520,-110,1040,220);
    for(var dust=0;dust<240;dust++){var dx=((dust*83)%980)-490,dy=Math.sin(dust*1.7)*48+Math.cos(dust*.31)*18;x.fillStyle=dust%4===0?'rgba(255,208,224,.23)':'rgba(173,190,255,.12)';x.fillRect(dx,dy,1+(dust%3),1+(dust%2));}
    for(var arm=0;arm<2;arm++){x.beginPath();for(var a=0;a<170;a++){var ang=a*.075+arm*Math.PI,r=8+a*1.42,px=Math.cos(ang)*r,py=Math.sin(ang)*r*.48;if(a===0)x.moveTo(px,py);else x.lineTo(px,py);}x.strokeStyle=arm?'rgba(255,178,222,.19)':'rgba(133,190,255,.18)';x.lineWidth=7;x.stroke();}
    radial(x,0,0,34,'rgba(255,232,218,.32)','rgba(255,232,218,0)');x.restore();
    /* Planetas adicionais em planos distantes, com iluminação e terminador. */
    var worlds=[{x:112,y:132,r:30,light:'#c9e6f4',mid:'#647ca5',dark:'#182442'},{x:650,y:420,r:19,light:'#e6c6a5',mid:'#8b617c',dark:'#252342'},{x:390,y:70,r:12,light:'#b8e4df',mid:'#527d91',dark:'#17243d'}];
    worlds.forEach(function(w,idx){var pg=x.createRadialGradient(w.x-w.r*.35,w.y-w.r*.4,1,w.x+w.r*.2,w.y+w.r*.1,w.r*1.45);pg.addColorStop(0,w.light);pg.addColorStop(.48,w.mid);pg.addColorStop(1,w.dark);x.fillStyle=pg;x.beginPath();x.arc(w.x,w.y,w.r,0,6.29);x.fill();x.strokeStyle=idx===0?'rgba(172,216,255,.2)':'rgba(245,198,213,.16)';x.lineWidth=1;x.beginPath();x.arc(w.x,w.y,w.r,0,6.29);x.stroke();});
    /* Pequeno enxame de estrelas brilhantes e aglomerados, para escala astronómica. */
    for(var cl=0;cl<7;cl++){var cx=55+cl*137,cy=42+(cl*71)%420;radial(x,cx,cy,34,'rgba(130,167,255,.09)','rgba(130,167,255,0)');for(var cs=0;cs<18;cs++){var aa=cs*2.399,rr=5+(cs%6)*4;x.fillStyle='rgba(230,239,255,'+(.18+(cs%5)*.1)+')';x.fillRect(cx+Math.cos(aa)*rr,cy+Math.sin(aa)*rr,cs%7===0?2:1,cs%7===0?2:1);}}
  });
  scene.background=bg;
  /* CAMADAS ATMOSFÉRICAS — parallax lento para dar profundidade sem mover a física. */
  var parallax=new T.Group();scene.add(parallax);
  function parallaxTex(kind){return canvasTex(1100,H,function(x){
    if(kind===0){
      /* Nebulosa distante em camada lenta. */
      radial(x,250,265,260,'rgba(49,102,190,.16)','rgba(49,102,190,0)');
      radial(x,770,310,300,'rgba(132,53,158,.13)','rgba(132,53,158,0)');
      x.strokeStyle='rgba(117,169,231,.12)';x.lineWidth=2;
      for(var i=0;i<8;i++){x.beginPath();x.ellipse(520,260+i*12,250+i*17,22+i*3,-.2,0,6.29);x.stroke();}
      for(var s=0;s<125;s++){x.fillStyle='rgba(197,224,255,'+(.10+(s%6)*.045)+')';x.fillRect((s*137)%1100,(s*83)%H,s%13===0?2:1,s%13===0?2:1);}
    }else{
      /* Silhuetas de rochas espaciais e destroços orbitais, não edifícios. */
      for(var b=0;b<13;b++){
        var bx=b*91+((b*37)%24),by=300+(b*43)%150,r=13+(b*17)%28;
        x.fillStyle='rgba(10,22,47,.42)';x.beginPath();
        for(var a=0;a<8;a++){var ang=a*Math.PI/4,rr=r*(.78+((a+b)%3)*.12);var px=bx+Math.cos(ang)*rr,py=by+Math.sin(ang)*rr*.7;if(a===0)x.moveTo(px,py);else x.lineTo(px,py);}x.closePath();x.fill();
        x.strokeStyle='rgba(100,153,206,.13)';x.lineWidth=1;x.stroke();
      }
      var mist=x.createLinearGradient(0,270,0,H);mist.addColorStop(0,'rgba(13,30,62,0)');mist.addColorStop(1,'rgba(8,17,39,.28)');x.fillStyle=mist;x.fillRect(0,0,1100,H);
    }
  });}
  [0,1].forEach(function(kind){var tex=parallaxTex(kind);var layer=new T.Mesh(new T.PlaneGeometry(1100,H),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}));layer.position.set(480,H/2,kind===0?-54:-49);parallax.add(layer);});
  var metalTex=canvasTex(128,128,function(x){x.fillStyle='#aebbd0';x.fillRect(0,0,128,128);for(var i=0;i<1300;i++){x.fillStyle=i%2?'rgba(255,255,255,.18)':'rgba(12,22,48,.13)';x.fillRect((i*53.7)%128,(i*31.3)%128,1+(i%8),1);}x.strokeStyle='rgba(9,20,45,.65)';x.lineWidth=5;x.strokeRect(2,2,124,124);x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=2;x.strokeRect(7,7,114,114);});
  var glowTex=canvasTex(64,64,function(x){radial(x,32,32,32,'rgba(255,255,255,1)','rgba(255,255,255,0)');});
  var mats={};
  function mat(col,glow,op){op=op===undefined?1:op;var key=col+'_'+glow+'_'+op;if(mats[key])return mats[key];return mats[key]=new T.MeshStandardMaterial({color:col,metalness:glow?0.12:0.72,roughness:glow?0.28:0.34,map:glow?null:metalTex,bumpMap:glow?null:metalTex,bumpScale:glow?.22:.38,emissive:glow?col:0,emissiveIntensity:glow||0,transparent:op<1,opacity:op,depthWrite:!(op<1)});}
  var world=new T.Group();world.matrixAutoUpdate=false;world.matrix.set(1,0,-.35,0,0,1,-.45,0,0,0,1,0,0,0,0,1);scene.add(world);
  function mesh(parent,geo,m,x,y,z){var o=new T.Mesh(geo,m);o.position.set(x,y,z||0);o.castShadow=Q.shadows&&!m.transparent;o.receiveShadow=Q.shadows;parent.add(o);return o;}
  function box(parent,x,y,w,h,d,col,glow,front,op){return mesh(parent,new T.BoxGeometry(w,h,d),mat(col,glow,op),x+w/2,H-y-h/2,(front||0)-d/2);}
  function halo(parent,x,y,size,col,op){var s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:col,opacity:op===undefined?.6:op,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));s.position.set(x,H-y,13);s.scale.set(size,size,1);parent.add(s);return s;}
  function panel(parent,x,y,w,h,col){box(parent,x,y,w,h,3,col,0,2);box(parent,x+3,y+3,w-6,2,2,0xbcecff,.35,4);}
  /* UPGRADE 15.3 — fato EVA integral com jetpack modular acoplado às costas.
     Mantém a API, a física e as coordenadas do TIME LOOP; só altera a representação. */
  function astronaut(ghost){
    var g=new T.Group(),op=ghost?.55:1,glow=ghost?.92:.22;
    var suit=ghost?0x75f5ff:0xe9f5ff,trim=ghost?0x20d9f4:0xff9a55;
    function part(parent,geo,col,em,opacity){
      var o=new T.Mesh(geo,mat(col,em===undefined?glow:em,opacity===undefined?op:opacity));
      o.castShadow=false;o.receiveShadow=false;parent.add(o);return o;
    }
    function ell(parent,rx,ry,rz,col,x,y,z,em,opacity){
      var o=part(parent,new T.SphereGeometry(1,Q.sphere[0],Q.sphere[1]),col,em,opacity);
      o.position.set(x,y,z);o.scale.set(rx,ry,rz);return o;
    }
    function capsule(parent,r1,r2,len,col,x,y,z){
      var o=part(parent,new T.CylinderGeometry(r1,r2,len,Q.cylinder,1),col);
      o.position.set(x,y,z);return o;
    }
    var pelvis=new T.Group();g.add(pelvis);
    /* Jetpack como módulo EXTERNO e independente, preso ao fato por arnês.
       A mochila não faz parte da geometria das costas: existe uma folga visível
       entre o tronco e a carcaça, ligada apenas por suportes mecânicos. */
    var packRoot=new T.Group();
    packRoot.position.set(-14.2,0,0);
    g.add(packRoot);
    var pack=ell(packRoot,6.2,9.2,4.8,ghost?0x168cae:0x344b68,0,-1,0,.18);
    var packShell=part(packRoot,new T.BoxGeometry(8.2,13.2,7.2),ghost?0x147f9c:0x263e5a,.18);
    packShell.position.set(0,-1,1);
    var packTop=part(packRoot,new T.BoxGeometry(7.4,2.1,7.5),ghost?0x59eaff:0x8298b0,.22);
    packTop.position.set(0,6.2,1.1);
    for(var pv=-1;pv<=1;pv+=2){
      var packRail=part(packRoot,new T.BoxGeometry(1.05,11.4,1.0),ghost?0x5bf4ff:0xa8b9cc,.2);
      packRail.position.set(pv*3.35,-1,4.65);
      var cell=part(packRoot,new T.BoxGeometry(2.25,4.0,1.0),ghost?0x29cbe8:0x385b79,.28);
      cell.position.set(pv*1.7,-1.4,4.95);
      var nozzle=part(packRoot,new T.CylinderGeometry(1.85,2.25,3.8,12),ghost?0x5deeff:0x9aafc4,.2);
      nozzle.rotation.x=Math.PI/2;nozzle.position.set(pv*2.35,-9.0,1.0);
      var nozzleLip=part(packRoot,new T.TorusGeometry(1.9,.42,7,16),ghost?0x9cffff:0xffad66,.5);
      nozzleLip.position.set(pv*2.35,-11.0,1.0);
      var tank=part(packRoot,new T.CylinderGeometry(1.45,1.65,8.4,12),ghost?0x1b9fbb:0x506a85,.2);
      tank.rotation.z=Math.PI/2;tank.position.set(pv*4.9,-1.2,1.8);
      var tankCap=part(packRoot,new T.SphereGeometry(1.55,10,8),ghost?0x77faff:0xa8b9ca,.25);
      tankCap.position.set(pv*4.9,-5.5,1.8);
    }
    var packBadge=part(packRoot,new T.BoxGeometry(3.2,2.2,.5),ghost?0x8fffff:0x55d8ed,.65);
    packBadge.position.set(0,1.4,5.2);
    var packSpine=part(packRoot,new T.BoxGeometry(2.0,15.2,2.0),ghost?0x72f6ff:0xb1c3d4,.2);
    packSpine.position.set(0,-1,5.2);
    var packWarning=part(packRoot,new T.BoxGeometry(4.5,1.15,.35),ghost?0xb5ffff:0xffb45e,.35);
    packWarning.position.set(0,-4.8,5.45);
    /* Dois suportes rígidos e duas cintas: deixam claro que é equipamento acoplado. */
    for(var mountSide=-1;mountSide<=1;mountSide+=2){
      var mountArm=part(packRoot,new T.BoxGeometry(7.2,1.35,1.45),ghost?0x59eaff:0x91a7bd,.2);
      mountArm.position.set(4.0,mountSide*4.1,1.8);
      var mountClamp=part(packRoot,new T.BoxGeometry(2.0,2.8,2.0),ghost?0x9affff:0x526b84,.22);
      mountClamp.position.set(7.2,mountSide*4.1,2.0);
      var strap=part(packRoot,new T.BoxGeometry(1.0,5.4,.7),ghost?0x43e9ff:0x202f43,.18);
      strap.position.set(6.7,mountSide*1.7,4.6);
    }
    var packLatch=part(packRoot,new T.BoxGeometry(3,5,3),trim,0);
    packLatch.position.set(7.4,0,1);
    ell(packRoot,2.8,2.8,2.4,ghost?0x6fffff:0x4bdfff,0,-8,0,.9);
    /* Anca e tronco separados para permitir inclinação */
    ell(pelvis,6.8,5.2,5.0,ghost?0x45d9ed:0xd9e5ef,0,-5,0,.2);
    var torso=new T.Group();pelvis.add(torso);torso.position.set(0,0,0);
    ell(torso,7.6,10.2,5.4,suit,0,5,0,undefined);
    ell(torso,5.8,4.1,1.8,ghost?0x42eaff:0xb8d8e9,0,4,4.3,.28);
    ell(torso,2.1,2.1,1.1,trim,0,9,5,.55);
    var chestPanel=part(torso,new T.BoxGeometry(4.5,3.2,1),ghost?0x0b789c:0x193b62,.25);
    chestPanel.position.set(0,1.2,5.3);
    ell(torso,.85,.85,.5,0x68fff0,0,1.2,6,1);
    ell(torso,.65,.65,.45,0xffd36a,-2.1,1.2,5.9,.8);
    /* Armadura segmentada: placas peitorais, costuras e indicadores. */
    var chestShield=part(torso,new T.BoxGeometry(5.9,5.1,1.15),ghost?0x167f9d:0x526d86,.18);
    chestShield.position.set(0,5.0,4.95);
    var chestInset=part(torso,new T.BoxGeometry(3.9,2.1,.45),ghost?0x082f49:0x172b43,.22);
    chestInset.position.set(0,5.7,5.7);
    for(var ci=0;ci<3;ci++){
      var status=part(torso,new T.SphereGeometry(.48,8,6),[0x5dffe0,0xffd36a,0xff795e][ci],.8);
      status.position.set(-1.0+ci,5.65,6.05);
    }
    /* Ombreiras e placas de proteção dos antebraços. */
    for(var ps=-1;ps<=1;ps+=2){
      var shoulderPad=part(torso,new T.SphereGeometry(1,12,8),ghost?0x52ddeb:0x8da5bd,.18);
      shoulderPad.scale.set(3.1,3.0,2.0);shoulderPad.position.set(ps*6.4,8.2,1.0);
      var seam=part(torso,new T.BoxGeometry(.55,8.2,.35),ghost?0x35dff5:0x9eafc3,.12);
      seam.position.set(ps*5.25,4.8,4.8);
    }
    var lifeSupport=part(torso,new T.BoxGeometry(2.4,3.2,.65),ghost?0x42eaff:0x263e59,.2);
    lifeSupport.position.set(-4.3,0.3,4.8);lifeSupport.rotation.z=-.18;
    /* Gola pressurizada, arnês de peito e mangueiras de suporte de vida. */
    var neckSeal=part(torso,new T.TorusGeometry(4.0,.95,8,24),ghost?0x56f1ff:0x536b83,.2);
    neckSeal.position.set(0,12.0,0);neckSeal.rotation.x=Math.PI/2;
    var chestHarnessA=part(torso,new T.BoxGeometry(1.0,9.0,.7),ghost?0x4cecff:0x71869e,.18);
    chestHarnessA.position.set(-3.1,4.5,5.35);chestHarnessA.rotation.z=-.34;
    var chestHarnessB=part(torso,new T.BoxGeometry(1.0,9.0,.7),ghost?0x4cecff:0x71869e,.18);
    chestHarnessB.position.set(3.1,4.5,5.35);chestHarnessB.rotation.z=.34;
    for(var hoseSide=-1;hoseSide<=1;hoseSide+=2){
      var suitHose=part(torso,new T.TorusGeometry(2.0,.48,7,18),ghost?0x4deaff:0x263f5a,.18);
      suitHose.scale.set(.72,1.55,.7);
      suitHose.position.set(hoseSide*5.2,-1.5,4.1);
      suitHose.rotation.z=hoseSide*.45;
    }
    var waistSeal=part(pelvis,new T.TorusGeometry(5.7,.58,7,24),ghost?0x65f7ff:0x6e8299,.18);
    waistSeal.position.set(0,-4.5,2.2);waistSeal.rotation.x=Math.PI/2;
    /* Cabeça com capacete, viseira e reflexos */
    var head=new T.Group();torso.add(head);head.position.set(0,14,0);
    ell(head,9.3,9.5,8.1,suit,0,0,0,undefined);
    ell(head,6.9,4.3,1.9,ghost?0x063e60:0x102e55,2.1,.2,7.1,.62);
    ell(head,2.5,.75,.4,0xdffaff,4,2.1,8.8,1);
    ell(head,.8,.8,.45,0x8cfaff,5.8,-1.2,8.8,1);
    var helmetRim=part(head,new T.TorusGeometry(8.7,.8,8,28),trim,.55);helmetRim.position.set(0,0,1.5);
    /* Detalhe 15.1: aro externo, módulos laterais e comunicação do capacete. */
    var helmetSide=part(head,new T.CylinderGeometry(2.15,2.15,1.35,12),ghost?0x4deaff:0x526d8d,.22);
    helmetSide.rotation.x=Math.PI/2;helmetSide.position.set(-5.4,-1.2,5.6);
    var helmetBoltMat=ghost?0xa9ffff:0xd9e4f0;
    for(var hb=0;hb<6;hb++){
      var ha=hb*Math.PI/3;
      var bolt=part(head,new T.SphereGeometry(.48,8,6),helmetBoltMat,.35);
      bolt.position.set(Math.cos(ha)*8.15,Math.sin(ha)*8.15,2.9);
    }
    var visorFrame=part(head,new T.TorusGeometry(5.45,.48,7,24),ghost?0x65f7ff:0x9bb7d0,.28);
    visorFrame.scale.set(1.05,.64,.22);visorFrame.position.set(2.1,.15,8.35);
    var visorGlint=part(head,new T.BoxGeometry(2.7,.38,.22),0xd9ffff,.75);
    visorGlint.position.set(1.2,2.35,9.0);visorGlint.rotation.z=-.22;
    var comm=part(head,new T.SphereGeometry(1.05,10,8),ghost?0x9affff:0xffa65e,.55);
    comm.position.set(-7.3,1.2,6.1);
    /* Viseira panorâmica em camadas e proteção exterior do capacete EVA. */
    var visorGlass=part(head,new T.SphereGeometry(1,20,14),ghost?0x0a8eaa:0x102943,.42,.98);
    visorGlass.scale.set(5.9,3.75,1.05);visorGlass.position.set(2.35,.2,7.85);
    var visorReflection=part(head,new T.BoxGeometry(2.9,.34,.18),0xe8ffff,.8,.9);
    visorReflection.position.set(1.0,2.0,8.95);visorReflection.rotation.z=-.28;
    var helmetBrow=part(head,new T.BoxGeometry(7.5,.75,.9),ghost?0x7fffff:0xaebfd0,.22);
    helmetBrow.position.set(1.8,4.0,7.5);helmetBrow.rotation.z=-.08;
    var earCup=part(head,new T.CylinderGeometry(2.65,2.65,1.55,16),ghost?0x36dff5:0x71869e,.2);
    earCup.rotation.x=Math.PI/2;earCup.position.set(-6.3,-.4,6.2);
    var earCore=part(head,new T.CylinderGeometry(1.35,1.35,.4,14),ghost?0xaaffff:0x263e59,.45);
    earCore.rotation.x=Math.PI/2;earCore.position.set(-6.3,-.4,7.15);
    var antennaBase=part(head,new T.CylinderGeometry(.65,.85,1.5,10),ghost?0x68f5ff:0x8297ae,.2);
    antennaBase.position.set(-4.6,7.7,1.2);
    var antennaTip=part(head,new T.SphereGeometry(.85,10,8),ghost?0x9fffff:0xffa45f,.8);
    antennaTip.position.set(-4.6,8.7,1.2);
    /* Articulações dos braços: ombro -> cotovelo -> mão */
    function makeArm(side){
      var shoulder=new T.Group();shoulder.position.set(side*6.5,8,0);torso.add(shoulder);
      capsule(shoulder,2.15,2.4,8,suit,0,-4,0);
      ell(shoulder,2.8,2.8,2.6,trim,0,-8,1,.25);
      var elbow=new T.Group();elbow.position.set(0,-8,1);shoulder.add(elbow);
      capsule(elbow,1.8,2.0,7,suit,0,-3.5,0);
      ell(elbow,2.6,2.6,2.4,ghost?0x65faff:0x7d91a8,0,-6,1,.15);
      ell(elbow,2.4,2.5,2.2,ghost?0x9fffff:0xdce6ef,0,-8.2,1,.1);
      var forearmPlate=part(elbow,new T.BoxGeometry(3.0,4.1,1.0),ghost?0x1b8aa5:0x526d86,.18);
      forearmPlate.position.set(0,-3.6,2.0);forearmPlate.rotation.z=-.12;
      var glove=part(elbow,new T.SphereGeometry(1,10,8),ghost?0x8fffff:0xdce7ef,.12);
      glove.scale.set(2.0,1.7,1.7);glove.position.set(0,-8.4,1.2);
      var gloveCuff=part(elbow,new T.TorusGeometry(1.85,.38,7,16),ghost?0x8fffff:0x6d829a,.2);
      gloveCuff.position.set(0,-7.2,1.2);gloveCuff.rotation.x=Math.PI/2;
      return {shoulder:shoulder,elbow:elbow};
    }
    var arms=[makeArm(-1),makeArm(1)];
    /* Pernas com joelho e bota independentes */
    function makeLeg(side){
      var hip=new T.Group();hip.position.set(side*3,-7,0);pelvis.add(hip);
      capsule(hip,2.45,2.7,9,ghost?0x5eddec:0xd9e4ed,0,-4.5,0);
      ell(hip,3,3,2.8,trim,0,-8,1,.2);
      var knee=new T.Group();knee.position.set(0,-8,0);hip.add(knee);
      ell(knee,2.9,2.9,2.7,ghost?0x7ffaff:0xdce6ef,0,0,1,.1);
      capsule(knee,1.9,2.05,8,ghost?0x5eddec:0xd9e4ed,0,-4,0);
      var boot=new T.Group();boot.position.set(0,-8,1);knee.add(boot);
      var bootMesh=part(boot,new T.SphereGeometry(1,Q.sphere[0],Q.sphere[1]),ghost?0x9fffff:0x314766,.12);
      bootMesh.scale.set(3.9,2.5,4.5);bootMesh.position.set(1,-.4,1.1);
      var sole=part(boot,new T.BoxGeometry(6.6,1.2,5.3),ghost?0x35dff5:0x182b48,.15);sole.position.set(1,-2.1,1.2);
      ell(boot,2.2,.7,.5,ghost?0xbfffff:0xffbd83,1,1.2,4.5,.3);
      var shin=part(knee,new T.BoxGeometry(3.1,4.2,1.0),ghost?0x168aa4:0x526d86,.18);
      shin.position.set(0,-4.2,1.8);shin.rotation.z=.08;
      var kneeCap=part(knee,new T.SphereGeometry(1,10,8),ghost?0x9affff:0xb8c9da,.2);
      kneeCap.scale.set(2.0,1.5,.85);kneeCap.position.set(0,-.2,2.45);
      var bootRim=part(boot,new T.BoxGeometry(5.2,.8,4.8),ghost?0x7fffff:0x9eb1c5,.22);
      bootRim.position.set(1,-1.2,1.2);
      var toeCap=part(boot,new T.BoxGeometry(4.5,2.0,4.6),ghost?0x9fffff:0x71869e,.18);
      toeCap.position.set(2.3,-.2,2.2);
      for(var tread=0;tread<3;tread++){
        var groove=part(boot,new T.BoxGeometry(4.7,.22,4.9),ghost?0x36dff5:0x0d1d32,.1);
        groove.position.set(1,-2.85-tread*.28,1.2);
      }
      return {hip:hip,knee:knee,boot:boot};
    }
    var legs=[makeLeg(-1),makeLeg(1)];
    /* Cachecol segmentado, com movimento secundário */
    var scarfLinks=[];
    for(var si=0;si<4;si++){
      var link=part(g,new T.CylinderGeometry(1.05,1.55,1,Math.max(6,Q.cylinder-2),1),ghost?0x35eaff:0xff8054,ghost?.95:.48,op);
      scarfLinks.push(link);
    }
    var scarfTip=ell(g,1.8,1.4,1.5,ghost?0x9effff:0xffc07a,-15,7,2,.75);
    var ring=part(g,new T.TorusGeometry(11,ghost?1.05:.65,6,Q.torus),ghost?0x43f4ff:0x5abfff,ghost?.9:.35);
    /* Jetpack visual: chama física em camadas, orientada para baixo.
       Não aplica força nem altera a velocidade do jogador — é apenas animação. */
    var flame=new T.Group();flame.position.set(0,-17,0);packRoot.add(flame);
    function jetCone(radius,height,color,opacity){
      var material=new T.MeshBasicMaterial({color:color,transparent:true,opacity:opacity,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
      var cone=new T.Mesh(new T.ConeGeometry(radius,height,Math.max(7,Q.cylinder),1,true),material);
      cone.rotation.z=Math.PI;flame.add(cone);return cone;
    }
    var jetOuter=jetCone(6.2,25,ghost?0x36eaff:0xff6a24,ghost?.58:.76);
    var jetMiddle=jetCone(4.0,19,ghost?0x9fffff:0xffb52e,ghost?.78:.94);
    var jetCore=jetCone(1.9,12,0xfff4cf,ghost?.9:1);
    var jetGlow=halo(flame,0,-8,ghost?23:19,ghost?0x48eaff:0xff8a35,.9);
    jetGlow.position.z=2;
    var flameBits=[];
    for(var fi=0;fi<4;fi++){
      var bit=halo(flame,(fi%2?1:-1)*(1.2+fi*.45),-10-fi*2,ghost?5:4,ghost?0x8fffff:(fi%2?0xffd15a:0xff7138),.75);
      bit.position.z=3;flameBits.push(bit);
    }
    flame.visible=false;
    var aura=halo(g,0,H,ghost?64:48,ghost?0x38dfff:0x4caeff,ghost?.42:.14);
    /* Onda de energia na aterragem — puramente visual. */
    var impactRing=new T.Mesh(new T.TorusGeometry(8,.72,6,Q.torus),new T.MeshBasicMaterial({color:ghost?0x65f7ff:0x70eaff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));
    impactRing.position.set(0,-15,7);impactRing.scale.set(.35,.22,1);g.add(impactRing);
    g.userData={body:pelvis,torso:torso,head:head,arms:arms,legs:legs,scarfLinks:scarfLinks,scarfTip:scarfTip,ring:ring,flame:flame,aura:aura,impactRing:impactRing,impactAge:1,ghost:!!ghost,wasGrounded:false,landPulse:0};
    world.add(g);return g;
  }
  function updateLink(link,a,b){
    var A=new T.Vector3(a.x,a.y,a.z),B=new T.Vector3(b.x,b.y,b.z),d=B.clone().sub(A);
    link.position.copy(A.add(B).multiplyScalar(.5));
    link.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());
    link.scale.y=Math.max(.001,d.length());
  }
  function place(g,e,t){
    var u=g.userData||{},vx=e.vx||0,vy=e.vy||0;
    var speed=Math.min(1,Math.abs(vx)/3.3),ground=!!e.onGround;
    var phase=t*(8+Math.abs(vx)*2.1),run=ground?Math.sin(phase):0;
    var rising=!ground&&vy<-1.2,falling=!ground&&vy>1.2;
    var landing=ground&&!u.wasGrounded;
    if(landing){u.landPulse=1;u.impactAge=0;if(u.impactRing)u.impactRing.visible=true;}
    u.landPulse=Math.max(0,(u.landPulse||0)-.085);
    if(u.impactRing){
      u.impactAge=Math.min(1,(u.impactAge||0)+.075);
      var progress=u.impactAge,fade=1-progress;
      u.impactRing.scale.set(.35+progress*2.15,.22+progress*.72,1);
      u.impactRing.material.opacity=fade*fade*(u.ghost?.62:.48);
      u.impactRing.visible=progress<.985;
    }
    g.position.set(e.x+e.w/2,H-e.y-e.h/2+1+(ground?Math.abs(Math.sin(phase*2))*1.0*speed:0),0);
    /* Perfil lateral: a frente do capacete aponta sempre para o movimento.
       Rodamos o conjunto em profundidade em vez de espelhar uma figura frontal. */
    g.scale.set(1.52,1.52,1.52); /* escala apenas visual; colisões continuam no motor 2D */
    g.rotation.y=vx<-.1?-Math.PI/2:Math.PI/2;
    if(u.body){
      /* Marcha humana: passada curta, joelho em recuperação e braços junto ao tronco.
         O movimento é deliberadamente contido para o fato espacial não parecer um macaco. */
      var stride=run*speed,stepA=Math.max(0,Math.sin(phase)),stepB=Math.max(0,Math.sin(phase+Math.PI));
      if(ground&&speed>.08){
        u.legs[0].hip.rotation.z=stride*.34;
        u.legs[1].hip.rotation.z=-stride*.34;
        u.legs[0].knee.rotation.z=.06+stepB*.48;
        u.legs[1].knee.rotation.z=.06+stepA*.48;
        u.legs[0].boot.rotation.z=-stride*.13-stepB*.08;
        u.legs[1].boot.rotation.z=stride*.13-stepA*.08;
        u.arms[0].shoulder.rotation.z=-stride*.23-.06;
        u.arms[1].shoulder.rotation.z=stride*.23+.06;
        u.arms[0].elbow.rotation.z=.18+stepA*.12;
        u.arms[1].elbow.rotation.z=.18+stepB*.12;
      }else if(!ground){
        /* Voo com jetpack: postura compacta e controlada, sem pose de salto.
           Braços junto ao fato, pernas ligeiramente dobradas e botas alinhadas. */
        u.legs[0].hip.rotation.z=-.16;u.legs[1].hip.rotation.z=-.10;
        u.legs[0].knee.rotation.z=.48;u.legs[1].knee.rotation.z=.42;
        u.legs[0].boot.rotation.z=-.18;u.legs[1].boot.rotation.z=-.14;
        u.arms[0].shoulder.rotation.z=-.24;u.arms[1].shoulder.rotation.z=.24;
        u.arms[0].elbow.rotation.z=.38;u.arms[1].elbow.rotation.z=.38;
      }else{
        var breathe=Math.sin(t*2.7);
        u.legs[0].hip.rotation.z=.035*breathe;u.legs[1].hip.rotation.z=-.035*breathe;
        u.legs[0].knee.rotation.z=.08;u.legs[1].knee.rotation.z=.08;
        u.legs[0].boot.rotation.z=0;u.legs[1].boot.rotation.z=0;
        u.arms[0].shoulder.rotation.z=-.12+.035*breathe;u.arms[1].shoulder.rotation.z=.12-.035*breathe;
        u.arms[0].elbow.rotation.z=.28;u.arms[1].elbow.rotation.z=.28;
      }
      var impact=u.landPulse||0;
      u.body.rotation.z=ground?Math.sin(phase)*.012*speed:Math.max(-.10,Math.min(.10,vx*.012));
      u.body.scale.y=1-impact*.18;
      u.body.scale.x=1+impact*.09;
      u.torso.rotation.z=ground?-.045*speed+Math.sin(phase)*.018*speed:Math.max(-.10,Math.min(.10,vx*.009))-.035;
      u.head.rotation.z=ground?Math.sin(t*2.4)*.012:Math.max(-.035,Math.min(.035,vx*.004));
      u.head.position.y=14+(ground?Math.sin(phase*2)*.16*speed:Math.sin(t*8)*.10)-impact*1.2;
      u.ring.rotation.z=t*(u.ghost?1.2:.45);
      if(u.ghost)u.ring.material.opacity=.68+.18*Math.sin(t*5);
      /* Cachecol responde à velocidade e à direção vertical. */
      var trail=Math.max(-1,Math.min(1,(vy+1)/10));
      var base={x:-3,y:7,z:5};
      var p1={x:-7-vx*.32,y:8+Math.sin(t*8)*1.6-trail*2,z:5};
      var p2={x:-12-vx*.58,y:6+Math.sin(t*7+1)*2.5-trail*4,z:4};
      var p3={x:-17-vx*.78,y:8+Math.sin(t*6+2)*3.2-trail*6,z:2};
      var p4={x:-20-vx*.92,y:10+Math.sin(t*5+2.7)*4-trail*8,z:1};
      var pts=[base,p1,p2,p3,p4];
      for(var si=0;si<u.scarfLinks.length;si++)updateLink(u.scarfLinks[si],pts[si],pts[si+1]);
      u.scarfTip.position.set(p4.x,p4.y,p4.z);
      /* Intensidade do jato acompanha a fase vertical; chama sempre aponta para baixo. */
      if(u.flame){
        var thrust=ground?0:(rising?1:falling?.48:.72);
        var pulse=.88+.12*Math.sin(t*31);
        u.flame.visible=thrust>.02;
        u.flame.scale.set(1,thrust*pulse,1);
        u.flame.rotation.z=-.10+Math.sin(t*17)*.025;
        u.flame.children.forEach(function(c,i){
          if(c.material&&c.material.opacity!==undefined){
            var base=i===0?.72:(i===1?.92:(i===2?1:.9));
            c.material.opacity=base*thrust*pulse;
          }
        });
        for(var fb=0;fb<4;fb++){
          var bit=u.flame.children[fb+4];
          bit.material.opacity=thrust*(.48+.38*Math.sin(t*24+fb*2));
          bit.position.x=(fb%2?1:-1)*(1.2+fb*.45)+Math.sin(t*19+fb)*.8;
          bit.position.y=-10-fb*2-Math.abs(Math.sin(t*21+fb))*3;
        }
      }
      u.aura.material.opacity=u.ghost?.28+.12*Math.sin(t*6):.08+.035*Math.sin(t*3)+impact*.16;
      g.rotation.z=!ground?Math.max(-.09,Math.min(.09,vx*.012)):0;
      u.wasGrounded=ground;
    }
  }
  var level=null,group=null,items=[],ghosts=[],player=null;
  function build(L){if(group)group.traverse(function(o){if(o.isMesh){o.geometry.dispose();}if(o.isSprite&&o.material)o.material.dispose();});world.children.slice().forEach(function(c){c.traverse(function(o){if(o.isMesh)o.geometry.dispose();});world.remove(c);});level=L;items=[];ghosts=[];group=new T.Group();world.add(group);
    /* Plataformas: módulos de estação espacial. Só muda a representação 3D;
       as coordenadas e dimensões lógicas continuam exatamente iguais. */
    for(var r=0;r<L.grid.length;r++)for(var c=0;c<L.grid[r].length;c++)if(L.grid[r][c]===1){
      var x=c*32,y=r*32;
      /* Módulo de plataforma com quilha, nervuras e painéis alternados por secção. */
      var palette=(c+r)%5;
      var trim=palette===0?0xffb66e:(palette===1?0xb78be8:(palette===2?0x62dce8:(palette===3?0xd77aa9:0x9db6ce)));
      box(group,x+1,y+4,30,28,44,0x1b2b45,0);
      box(group,x+2,y+25,28,5,46,0x0b172b,0);
      box(group,x,y,32,5,48,0x9eacc0,0.03,0.5);
      box(group,x+1,y+1,30,2,49,trim,0.48,1);
      box(group,x+3,y+8,26,15,4,0x101e35,0,2);
      box(group,x+5,y+10,22,2,5,0x526783,0.12,4);
      box(group,x+5,y+20,22,2,5,0x080f20,0,4);
      box(group,x+2,y+7,2,18,5,0x66809b,0.12,4);
      box(group,x+28,y+7,2,18,5,0x66809b,0.12,4);
      /* Rebites e pequenas luzes alternadas, sem alterar a caixa de colisão. */
      box(group,x+4,y+27,3,2,3,0xffc47a,0.32,5);
      box(group,x+25,y+27,3,2,3,0x75e7ed,0.32,5);
      if((c+r)%2===0){box(group,x+8,y+14,4,3,3,0x65e5e8,0.68,5);box(group,x+20,y+14,4,3,3,0xff9a70,0.62,5);}
      if((c+r)%3===0){box(group,x+10,y+5,12,1,2,0xffe0b0,0.38,4);}
    }
    L.oneways.forEach(function(o){
      box(group,o.x,o.y+2,o.w,8,34,0x34445f,0.02);
      box(group,o.x,o.y,o.w,3,37,0xb7a4d5,0.12,0.5);
      box(group,o.x,o.y+3,o.w,2,38,0xffb76b,0.72,1);
      box(group,o.x+3,o.y+6,o.w-6,3,4,0x202c48,0,3);
      for(var lx=o.x+8;lx<o.x+o.w-6;lx+=20){box(group,lx,o.y+5,5,2,3,0x63e9e5,0.9,4);box(group,lx+1,o.y+8,3,1,2,0x18253d,0,4);}
    });
    function add(obj,update){items.push(function(game,t){update(obj,game,t);});}
    function moving(make){var g=new T.Group();make(g);group.add(g);return g;}
    L.movers.forEach(function(m){add(moving(function(g){
      box(g,0,0,m.w,m.h,34,0x445a80,0);
      box(g,0,0,m.w,5,35,0xffb257,0.7,0.5);
    }),function(g){g.position.set(m.x,-m.y,0);});});
    L.doors.forEach(function(d){add(moving(function(g){box(g,d.x,d.y,d.w,d.h,22,0x632d72,.25);box(g,d.x+3,d.y+3,d.w-6,d.h-6,4,0x211c4b,0,2);for(var yy=d.y+10;yy<d.y+d.h-6;yy+=24)box(g,d.x+5,yy,d.w-10,3,3,0xff72cf,1,4);box(g,d.x,d.y,d.w,4,25,0xff9bdd,.65,1);}),function(g,game){g.visible=!(game.groups[d.g]>0);});
    });
    function button(p,x,y,w,on){var off=box(group,x,y,w,8,22,0xffb94d,.55,2),lit=box(group,x,y+4,w,4,23,0x4dffb0,1,2),h=halo(group,x+w/2,y,62,0x4dffb0,.65);var ring=mesh(group,new T.TorusGeometry(Math.max(7,w*.34),1.2,5,Math.max(12,Q.torus-4)),mat(0x7affc2,.8),x+w/2,H-y-2,5);add(off,function(o,game,t){var a=on(game);off.visible=!a;lit.visible=ring.visible=h.visible=a;h.material.opacity=.45+Math.sin(t*5)*.18;});}
    L.plates.forEach(function(p){button(p,p.x,p.y,p.w,function(){return !!p.pressed;});});L.switches.forEach(function(s){button(s,s.x,s.y+s.h-8,s.w,function(game){return game.groups[s.g]>0;});});
    L.lasers.forEach(function(z){var cx=z.x+z.w/2,foot=z.y+z.h;box(group,cx-15,foot-9,30,15,22,0x7388aa,0,3);box(group,cx-10,foot-7,20,3,24,0xc4eaff,.3,5);var eye=halo(group,cx,foot-9,32,0xff445f,.95);var beam=moving(function(g){box(g,cx-7,0,14,foot-8,6,0xff174e,1,5,.34);box(g,cx-2,0,4,foot-8,6,0xffdce9,1,7);});add(beam,function(b,game,t){var off=game.groups[z.g]>0;b.visible=!off&&z.firing>0;eye.visible=!off;eye.material.opacity=.7+Math.sin(t*12)*.2;});});
    function gem(obj,col,geo){var g=new T.Group(),cr=mesh(g,geo,mat(col,.72),0,0,0),core=mesh(g,new T.OctahedronGeometry(4),mat(0xffffff,.85),0,0,5);halo(g,0,H,54,col,.7);var ring=mesh(g,new T.TorusGeometry(14,1.1,8,32),mat(col,.8),0,0,-3);group.add(g);add(g,function(o,game,t){o.visible=!obj.got;o.position.set(obj.x+8,H-obj.y-8+Math.sin(t*3+obj.x)*4,0);cr.rotation.set(.35,t*1.7,.25);core.rotation.set(t*1.5,-t*2,0);ring.rotation.z=t*.8;});}
    L.orbs.forEach(function(o){gem(o,0xb77bff,new T.OctahedronGeometry(10,1));});if(L.key)gem(L.key,0xffd34d,new T.TorusGeometry(7,3,10,20));
    var e=L.exit,ex=e.x+e.w/2,ey=e.y+e.h/2,open=new T.Group(),shut=new T.Group();group.add(open,shut);
    [[open,0x4dffc8],[shut,0xff536f]].forEach(function(v){mesh(v[0],new T.TorusGeometry(27,4.2,8,Q.torus+8),mat(v[1],.9),ex,H-ey,0);mesh(v[0],new T.TorusGeometry(18,1.8,6,8),mat(v[1],.8),ex,H-ey,3);mesh(v[0],new T.CircleGeometry(13,32),new T.MeshBasicMaterial({color:v[1],transparent:true,opacity:.13,side:T.DoubleSide}),ex,H-ey,1);halo(v[0],ex,ey,112,v[1],.62);});
    add(open,function(o,game,t){open.children[1].rotation.z=-t*1.6;open.children[0].rotation.z=t*.35;open.children[2].material.opacity=.09+Math.sin(t*3)*.035;});add(open,function(o,game){var locked=L.hasKey&&!game.keyGot;open.visible=!locked;shut.visible=locked;});
    /* UPGRADE VISUAL 8.0 — cenário vivo, resposta cinematográfica e ecos */
    (function(){
      var decor=new T.Group();group.add(decor);
      function at(obj,x,y,z){obj.position.set(x,H-y,z);return obj;}
      /* FENDA TEMPORAL: uma anomalia elíptica em profundidade, não um alvo radial plano. */
      var reactor=new T.Group();decor.add(reactor);at(reactor,590,245,-104);
      var disc=mesh(reactor,new T.CircleGeometry(132,64),new T.MeshBasicMaterial({color:0x100d2b,transparent:true,opacity:.58,depthWrite:false}),0,0,-8);
      var outer=mesh(reactor,new T.TorusGeometry(158,5.2,12,120),new T.MeshBasicMaterial({color:0xd56cff,transparent:true,opacity:.78,blending:T.AdditiveBlending,depthWrite:false}),0,0,0);
      outer.scale.set(1.05,.68,1);
      var shell=mesh(reactor,new T.TorusGeometry(137,2.4,8,112),new T.MeshBasicMaterial({color:0xffbd76,transparent:true,opacity:.64,blending:T.AdditiveBlending,depthWrite:false}),0,0,3);
      shell.scale.set(.92,.56,1);
      var inner=mesh(reactor,new T.TorusGeometry(104,3.2,10,100),new T.MeshBasicMaterial({color:0x62e8f0,transparent:true,opacity:.82,blending:T.AdditiveBlending,depthWrite:false}),0,0,6);
      inner.scale.set(1,.48,1);
      var temporal=mesh(reactor,new T.TorusGeometry(77,1.7,8,96),new T.MeshBasicMaterial({color:0xff8dce,transparent:true,opacity:.76,blending:T.AdditiveBlending,depthWrite:false}),0,0,9);
      temporal.scale.set(.82,.36,1);
      var core=mesh(reactor,new T.CircleGeometry(72,64),new T.MeshBasicMaterial({color:0x070b20,transparent:true,opacity:.86,depthWrite:false}),0,0,1);
      var coreGlow=mesh(reactor,new T.CircleGeometry(38,48),new T.MeshBasicMaterial({color:0x9c4cff,transparent:true,opacity:.25,blending:T.AdditiveBlending,depthWrite:false}),0,0,4);
      /* Bandas internas assimétricas: dão leitura de túnel, não de alvo plano. */
      var tunnelA=mesh(reactor,new T.TorusGeometry(58,1.15,7,88),new T.MeshBasicMaterial({color:0xffd39b,transparent:true,opacity:.48,blending:T.AdditiveBlending,depthWrite:false}),-8,3,12);
      tunnelA.scale.set(.72,.36,1);tunnelA.rotation.z=.55;
      var tunnelB=mesh(reactor,new T.TorusGeometry(43,1.35,7,80),new T.MeshBasicMaterial({color:0x72eff0,transparent:true,opacity:.52,blending:T.AdditiveBlending,depthWrite:false}),7,-4,14);
      tunnelB.scale.set(.58,.29,1);tunnelB.rotation.z=-.8;
      var orbit=new T.Group();reactor.add(orbit);
      for(var sp=0;sp<7;sp++){
        var a=sp*Math.PI*2/7,rad=94+(sp%3)*15;
        var shard=mesh(orbit,new T.OctahedronGeometry(4+(sp%3)*1.5,0),new T.MeshBasicMaterial({color:sp%2?0x68f2ed:0xffa4dd,transparent:true,opacity:.86,blending:T.AdditiveBlending,depthWrite:false}),Math.cos(a)*rad,Math.sin(a)*rad*.43,10+(sp%2)*5);
        shard.rotation.z=a;
      }
      var arcA=mesh(reactor,new T.TorusGeometry(184,1.1,6,96,Math.PI*1.25),new T.MeshBasicMaterial({color:0x64dff1,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false}),0,0,-2);arcA.scale.set(1.12,.62,1);
      var arcB=mesh(reactor,new T.TorusGeometry(196,1.1,6,96,Math.PI*1.05),new T.MeshBasicMaterial({color:0xffa45f,transparent:true,opacity:.42,blending:T.AdditiveBlending,depthWrite:false}),0,0,-1);arcB.scale.set(.88,.52,1);arcB.rotation.z=2.2;
      halo(decor,590,245,360,0x8e43d8,.22);halo(decor,590,245,210,0xff62bd,.13);
      add(reactor,function(o,game,t){
        o.rotation.z=Math.sin(t*.17)*.055;
        outer.rotation.z=t*.12;shell.rotation.z=-t*.19;inner.rotation.z=t*.27;temporal.rotation.z=-t*.38;
        orbit.rotation.z=t*.34;arcA.rotation.z=-t*.08;arcB.rotation.z=t*.11;
        tunnelA.rotation.z=.55+t*.22;tunnelB.rotation.z=-.8-t*.31;
        tunnelA.material.opacity=.3+Math.sin(t*2.2)*.16;tunnelB.material.opacity=.34+Math.cos(t*2.6)*.18;
        temporal.material.opacity=.55+Math.sin(t*2.7)*.2;
        coreGlow.material.opacity=.15+Math.sin(t*2.1)*.11;
        disc.material.opacity=.48+Math.sin(t*1.3)*.06;
      });
      /* Estação espacial monumental: torres assimétricas, docas e treliças. */
      var towers=new T.Group();decor.add(towers);
      function tower(x,y,w,h,accent,flip){
        var z=-66;
        mesh(towers,new T.BoxGeometry(w,h,42),mat(0x172942,.08,.94),x-480,H-y-h/2,z);
        mesh(towers,new T.BoxGeometry(w+13,8,49),mat(0x33445e,.18,.96),x-480,H-y-h+4,z+3);
        mesh(towers,new T.BoxGeometry(w+8,5,48),mat(accent,.55,.92),x-480,H-y-h+10,z+8);
        mesh(towers,new T.BoxGeometry(8,h-22,48),mat(0x52617a,.12,.9),x-480-w/2+5,H-y-h/2,z+5);
        mesh(towers,new T.BoxGeometry(8,h-22,48),mat(0x52617a,.12,.9),x-480+w/2-5,H-y-h/2,z+5);
        for(var yy=0;yy<h-26;yy+=27){
          mesh(towers,new T.BoxGeometry(w-24,3,4),mat(0x091426,.05,.95),x-480,H-y-h+18+yy,z+24);
          for(var wi=0;wi<3;wi++){
            var wx=x-480+(wi-1)*(w-34)/3;
            mesh(towers,new T.BoxGeometry(6,13,2),new T.MeshBasicMaterial({color:(wi+yy)%2?accent:0xffd49a,transparent:true,opacity:.58,blending:T.AdditiveBlending,depthWrite:false}),wx,H-y-h+26+yy,z+27);
          }
        }
        /* Antena e braço de acoplagem lateral. */
        mesh(towers,new T.CylinderGeometry(1.5,2.5,38,7),mat(0x8798b0,.12),x-480+(flip?1:-1)*(w*.32),H-y-h-18,z+5).rotation.z=.15*(flip?1:-1);
        mesh(towers,new T.BoxGeometry(34,5,8),mat(0x465b77,.12),x-480+(flip?1:-1)*(w/2+14),H-y-h*.55,z+12);
        mesh(towers,new T.BoxGeometry(8,15,10),mat(accent,.55),x-480+(flip?1:-1)*(w/2+30),H-y-h*.55,z+15);
      }
      tower(118,105,96,330,0xb47ae0,false);
      tower(852,150,112,275,0xe39a69,true);
      /* Ponte de ligação distante, com vigas diagonais em perspetiva. */
      var bridge=new T.Group();decor.add(bridge);
      mesh(bridge,new T.BoxGeometry(650,12,24),mat(0x263b58,.12,.8),0,H-104,-78);
      mesh(bridge,new T.BoxGeometry(650,3,28),mat(0x9b78c7,.5,.9),0,H-111,-73);
      for(var bi=0;bi<13;bi++){
        var bx=-325+bi*54;
        var beam=mesh(bridge,new T.BoxGeometry(5,42,6),mat(0x52627b,.16,.8),bx,H-125,-76);
        beam.rotation.z=bi%2?.42:-.42;
      }
      /* Grandes módulos de serviço suspensos, com luzes âmbar e magenta. */
      for(var dock=0;dock<3;dock++){
        var dx=260+dock*210,dy=125+(dock%2)*34;
        mesh(bridge,new T.BoxGeometry(72,28,35),mat(0x253650,.12,.85),dx-480,H-dy,-82);
        mesh(bridge,new T.BoxGeometry(58,4,38),mat(dock%2?0xffa66f:0xc77be4,.65,.9),dx-480,H-dy-15,-78);
        mesh(bridge,new T.BoxGeometry(42,3,3),new T.MeshBasicMaterial({color:dock%2?0xffd49b:0x8beef2,transparent:true,opacity:.7,blending:T.AdditiveBlending}),dx-480,H-dy+4,-60);
      }
      /* Colunas de energia verticais nas extremidades. */
      var columns=[];
      [34,926].forEach(function(x,i){var c=new T.Group();decor.add(c);columns.push(c);
        mesh(c,new T.BoxGeometry(8,420,8),mat(0x1b4773,.18,.8),0,0,-18);
        mesh(c,new T.BoxGeometry(3,390,3),new T.MeshBasicMaterial({color:i?0xff56d4:0x37eaff,transparent:true,opacity:.72,blending:T.AdditiveBlending,depthWrite:false}),0,0,-12);
        for(var n=0;n<9;n++){var node=mesh(c,new T.SphereGeometry(3.2,Math.max(6,Q.sphere[0]),Math.max(4,Q.sphere[1]-2)),new T.MeshBasicMaterial({color:i?0xffa0e8:0x9dfaff,blending:T.AdditiveBlending}),0,-185+n*46,0);node.position.x=(n%2?3:-3);}
        at(c,x,272,-30);
      });
      add(columns,function(arr,game,t){arr.forEach(function(c,i){c.children[1].material.opacity=.48+Math.sin(t*3+i)*.22;c.children.forEach(function(o,j){if(j>1)o.position.y=-185+((j-2)*46+Math.sin(t*2+j)*8);});});});
      /* Anel orbital distante da estação: grande escala e profundidade no horizonte. */
      var stationRing=new T.Group();decor.add(stationRing);at(stationRing,480,335,-92);
      var ringBack=mesh(stationRing,new T.TorusGeometry(310,3.2,8,120),new T.MeshBasicMaterial({color:0x8e9bbd,transparent:true,opacity:.23,blending:T.AdditiveBlending,depthWrite:false}),0,0,0);
      ringBack.scale.set(1.45,.34,1);ringBack.rotation.z=-.12;
      var ringLight=mesh(stationRing,new T.TorusGeometry(310,1.2,6,120),new T.MeshBasicMaterial({color:0xffb17b,transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false}),0,0,2);
      ringLight.scale.set(1.45,.34,1);ringLight.rotation.z=-.12;
      add(stationRing,function(o,game,t){ringLight.rotation.z=-.12+Math.sin(t*.12)*.025;ringLight.material.opacity=.2+Math.sin(t*1.1)*.1;});
      /* Fragmentos cristalinos suspensos. */
      var shards=[];
      for(var sh=0;sh<Q.shards;sh++){var sg=new T.Group();decor.add(sg);var size=3+(sh%5)*1.5;mesh(sg,new T.OctahedronGeometry(size,0),mat(sh%3?0x4abfff:0xe35cff,.55,.72),0,0,0);
        var sx=45+(sh*137)%870,sy=55+(sh*83)%420,sz=-15-(sh%5)*12;at(sg,sx,sy,sz);sg.userData={x:sx,y:sy,z:sz,phase:sh*.71,speed:.35+(sh%4)*.12};shards.push(sg);}
      add(shards,function(arr,game,t){arr.forEach(function(o){var d=o.userData;o.position.y=H-(d.y+Math.sin(t*d.speed+d.phase)*10);o.position.x=d.x+Math.sin(t*.35+d.phase)*7;o.rotation.x=t*.35+d.phase;o.rotation.y=t*.55+d.phase;});});
      /* Partículas luminosas em suspensão. */
      var motes=[];
      for(var p=0;p<Q.motes;p++){var x=12+(p*197)%936,y=25+(p*109)%490;var s=halo(decor,x,y,5+(p%4)*2,p%3?0x53dfff:0xff69d7,.42);motes.push({o:s,x:x,y:y,phase:p*.83,speed:.45+(p%5)*.13});}
      add(motes,function(arr,game,t){arr.forEach(function(m){m.o.position.y=H-(m.y+Math.sin(t*m.speed+m.phase)*13);m.o.position.x=m.x+Math.cos(t*.3+m.phase)*9;m.o.material.opacity=.18+(Math.sin(t*2+m.phase)+1)*.22;});});
    })();
    player=astronaut(false);
  }
  api.resize=function(left,top,w,h){cv.style.left=left+'px';cv.style.top=top+'px';renderer.setSize(Math.max(1,w),Math.max(1,h));};
  api.show=function(v){cv.style.display=v?'block':'none';};
  api.render=function(game,t){
    if(!game)return;
    if(level!==game.level){build(game.level);}
    if(parallax.children.length>1){parallax.children[0].position.x=480+Math.sin(t*.11)*10;parallax.children[1].position.x=480-Math.sin(t*.17)*17;}
    items.forEach(function(f){f(game,t);});
    /* O core suporta até 10 ecos. Todos são desenhados: nenhum é escondido por qualidade gráfica. */
    while(ghosts.length<game.ghosts.length)ghosts.push(astronaut(true));
    ghosts.forEach(function(g,i){g.visible=i<game.ghosts.length;if(g.visible)place(g,game.ghosts[i].ent,t);});
    place(player,game.player,t);
    /* Câmara fixa da base 2.5D: evita introduzir movimento visual desnecessário. */
    cam.position.x=0;cam.position.y=0;
    renderer.render(scene,cam);
  };
  api.ready=true;window.dispatchEvent(new Event('resize'));
}
})();
