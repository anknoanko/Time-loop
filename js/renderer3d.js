/* TIME LOOP - renderer3d.js | UPGRADE VISUAL 28.0 — PORTAL FINAL PRETO E BRANCO
   Melhora a gestão dos níveis e preserva o fundo procedural original; planeta principal em tons quentes.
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
  console.info('TIME LOOP RENDERER 28.0 ATIVO — se esta mensagem não aparecer, o site está a carregar outro ficheiro.');
  /* Qualidade adaptativa: torus reduzidos em mobile; sombras apenas em desktop. */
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
  catch(e){ console.warn('TIME LOOP: WebGL indisponível; o jogo mantém o renderer 2D.',e); return; }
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
    radial(x,828,165,225,'rgba(255,132,35,.32)','rgba(255,80,15,0)');
    radial(x,828,165,165,'rgba(255,190,65,.16)','rgba(255,100,20,0)');
    var p=x.createRadialGradient(782,115,8,833,168,132);
    p.addColorStop(0,'#fff0a1');p.addColorStop(.20,'#ffcf65');
    p.addColorStop(.42,'#e98642');p.addColorStop(.62,'#a94343');
    p.addColorStop(.82,'#492b48');p.addColorStop(1,'#10152d');
    x.fillStyle=p;x.beginPath();x.arc(833,168,112,0,6.29);x.fill();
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
  /* FUNDO NOVO: imagem cinematográfica externa em js/fundo.png.
     A textura procedural anterior fica como fallback caso a imagem não carregue. */
  scene.background=new T.Color(0x050817);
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
  },undefined,function(error){console.warn('TIME LOOP: js/fundo.png não carregou; a usar fundo procedural.',error);});
  /* Camada atmosférica de partículas: profundidade subtil sem poluir o fundo.
     Points mantém poucos draw calls e fica atrás das plataformas/personagem. */
  var ambientFX=new T.Group();scene.add(ambientFX);
  function makeDust(count,color,size,opacity,seed){
    var positions=new Float32Array(count*3),state=seed||17;
    for(var i=0;i<count;i++){
      state=(state*1664525+1013904223)>>>0;
      positions[i*3]=((state/4294967296)*W);
      state=(state*1664525+1013904223)>>>0;
      positions[i*3+1]=H-((state/4294967296)*H);
      positions[i*3+2]=-82+(i%7)*1.5;
    }
    var geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));
    var material=new T.PointsMaterial({color:color,size:size,transparent:true,opacity:opacity,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:false});
    var points=new T.Points(geo,material);points.frustumCulled=false;ambientFX.add(points);
    return points;
  }
  var dustFar=makeDust(Q.motes*2,0x8ebdff,1.35,.34,721);
  var dustNear=makeDust(Q.motes,0x79eaff,2.0,.22,1907);
  /* As camadas procedurais antigas ficam desligadas: a nova imagem já contém
     nebulosa, asteroides, planeta e estação. O movimento subtil é aplicado à imagem. */
  var parallax=new T.Group();parallax.visible=false;scene.add(parallax);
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
  /* UPGRADE 22.0 — fato EVA integral com acabamento realista, capacete panorâmico e jetpack.
     Mantém a API, a física e as coordenadas do TIME LOOP; só altera a representação. */
  function astronaut(ghost){
    /* TIME LOOP 22.0 — astronauta EVA detalhado, com mochila modular e acabamento técnico.
       Modelo visual articulado; não altera hitbox, física nem controlos. */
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
    function box(parent,x,y,z,w,h,d,col,em){
      var o=part(parent,new T.BoxGeometry(w,h,d),col,em);o.position.set(x,y,z);return o;
    }
    function tube(parent,a,b,r1,r2,col){
      var A=new T.Vector3(a[0],a[1],a[2]),B=new T.Vector3(b[0],b[1],b[2]),v=B.clone().sub(A);
      var o=part(parent,new T.CylinderGeometry(r1,r2,v.length(),10),col,.12);
      o.position.copy(A.add(B).multiplyScalar(.5));
      o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
    }

    var pelvis=new T.Group();g.add(pelvis);
    /* Fato pressurizado contínuo: anca, tronco e gola, com painéis de tecido técnico. */
    ell(pelvis,7.0,5.6,5.7,white,0,-5,0,.12);
    var waist=part(pelvis,new T.TorusGeometry(5.8,.85,8,24),dark,.1);
    waist.position.set(0,-4.1,1.3);waist.rotation.x=Math.PI/2;
    var torso=new T.Group();pelvis.add(torso);
    ell(torso,8.0,10.8,6.0,suit,0,5,0,.1);
    /* placas de peito em camadas, com painel de telemetria legível de perfil */
    ell(torso,5.5,7.2,1.55,white,0,5.3,5.0,.08);
    box(torso,0,5.4,6.25,5.7,5.5,.9,dark,.15);
    box(torso,0,5.6,6.78,4.6,4.1,.38,0x172b43,.15);
    box(torso,0,7.5,7.02,3.8,.48,.2,metal,.3);
    var chestLights=[];
    for(var led=0;led<3;led++){
      var l=ell(torso,.48,.48,.22,[0x45f0d1,0xffc45b,0xff735f][led],-1.15+led*1.15,5.1,7.05,.8);
      chestLights.push(l);
    }
    /* gola pressurizada, fechos, costuras e válvulas */
    var neck=new T.Group();torso.add(neck);neck.position.set(0,14.4,0);
    var neckRing=part(neck,new T.TorusGeometry(4.0,.95,8,24),metal,.2);
    neckRing.rotation.x=Math.PI/2;
    ell(neck,4.1,1.5,4.1,dark,0,-1,0,.1);
    for(var seamSide=-1;seamSide<=1;seamSide+=2){
      tube(torso,[seamSide*5.7,9,5.0],[seamSide*4.9,1,5.4],.34,.34,metal);
      var shoulder=ell(torso,3.8,3.4,3.4,white,seamSide*6.8,9.3,.1,.1);
      var shoulderCap=ell(torso,3.2,2.4,2.9,metal,seamSide*7.0,9.7,1.0,.1);
      shoulderCap.rotation.z=seamSide*.18;
    }
    /* UPGRADE 17.0 — capacete fechado com viseira integrada na carcaça.
       A viseira deixa de ter aro circular saliente: passa a ser uma janela única,
       embutida no casco, com vedante fino e painéis brancos a fechar a transição. */
    var head=new T.Group();torso.add(head);head.position.set(0,18.3,0);
    /* Casco exterior contínuo: cobre a cabeça e envolve a viseira. */
    ell(head,9.5,9.7,8.35,white,0,0,0,.1);
    /* Base escura ligeiramente maior que o vidro, mas sem moldura de óculos. */
    var visorHousing=ell(head,7.65,5.75,2.0,dark,2.0,.15,6.45,.22);
    visorHousing.rotation.z=-.035;
    /* Vidro panorâmico curvo, uma peça única encaixada no alojamento. */
    var visor=ell(head,7.05,5.05,1.35,0x102943,2.05,.15,7.55,.72);
    visor.rotation.z=-.035;
    /* Reflexos largos e discretos sobre o vidro, sem elementos que pareçam olhos. */
    var visorReflection=ell(head,4.7,.34,.16,0x9bdff0,-.15,3.55,8.63,.32);
    visorReflection.rotation.z=-.16;
    var visorReflection2=ell(head,2.4,.2,.12,0xd7f7ff,4.1,2.85,8.58,.42);
    visorReflection2.rotation.z=-.12;
    /* Pequenas placas de casco sobre as extremidades do vidro integram-no no fato. */
    var cheekL=ell(head,2.15,3.55,1.15,white,-5.7,-1.7,6.6,.1);cheekL.rotation.z=-.18;
    var cheekR=ell(head,2.05,3.45,1.1,white,8.0,-1.5,6.2,.1);cheekR.rotation.z=.12;
    /* Sobrancelha rígida do próprio casco, não um aro separado. */
    var brow=ell(head,6.9,.85,1.15,white,2.0,5.0,6.2,.1);brow.rotation.z=-.04;
    /* Friso técnico inferior contínuo, fundido visualmente com a gola. */
    var chin=ell(head,5.2,1.25,1.2,white,2.0,-5.0,6.25,.1);chin.rotation.z=-.05;
    /* auricular de comunicações e pequenas fixações do aro */
    var ear=part(head,new T.CylinderGeometry(2.7,2.7,1.4,16),metal,.18);
    ear.rotation.x=Math.PI/2;ear.position.set(-6.3,-.6,5.6);
    var earInner=part(head,new T.CylinderGeometry(1.5,1.5,.35,14),dark,.25);
    earInner.rotation.x=Math.PI/2;earInner.position.set(-6.3,-.6,6.45);
    for(var hb=0;hb<8;hb++){
      var an=hb*Math.PI/4;
      ell(head,.42,.42,.35,0xd5e1eb,Math.cos(an)*8.25,Math.sin(an)*8.25,2.2,.22);
    }

    /* Mochila de suporte de vida: objeto separado do fato, com folga e fixações próprias. */
    var packRoot=new T.Group();packRoot.position.set(-15.8,-2.8,-.4);g.add(packRoot);
    box(packRoot,0,0,0,10.5,18.5,8.0,dark,.12);
    box(packRoot,0,1.0,4.25,8.8,15.2,.65,0x3c526b,.12);
    box(packRoot,0,8.9,.2,8.4,1.8,7.2,metal,.15);
    box(packRoot,0,-8.7,.2,8.4,1.8,7.2,metal,.15);
    /* tampa técnica, painéis e marcação de segurança */
    box(packRoot,0,1.0,4.75,5.8,7.8,.32,0x172b43,.18);
    box(packRoot,0,4.3,5.0,4.2,.65,.25,0x65d9ee,.45);
    box(packRoot,0,-3.0,5.0,3.6,.5,.25,orange,.35);
    for(var ps=-1;ps<=1;ps+=2){
      var tank=part(packRoot,new T.CylinderGeometry(1.65,1.8,13.8,14),metal,.12);
      tank.rotation.z=Math.PI/2;tank.position.set(ps*5.0,0,1.1);
      ell(packRoot,1.7,1.7,1.7,white,ps*5.0,7.0,1.1,.1);
      ell(packRoot,1.7,1.7,1.7,dark,ps*5.0,-7.0,1.1,.1);
      /* dois propulsores separados na base da mochila */
      var nozzle=part(packRoot,new T.CylinderGeometry(2.0,2.45,3.7,14),metal,.15);
      nozzle.position.set(ps*2.7,-11.2,0);
      var nozzleInner=part(packRoot,new T.CylinderGeometry(1.45,1.65,.45,14),dark,.2);
      nozzleInner.position.set(ps*2.7,-13.15,0);
      var nozzleRing=part(packRoot,new T.TorusGeometry(1.95,.38,8,18),orange,.4);
      nozzleRing.position.set(ps*2.7,-13.35,0);
    }
    /* braços de fixação metálicos e cintas que passam sobre o fato */
    for(var mount=-1;mount<=1;mount+=2){
      tube(packRoot,[5.2,mount*5.4,1.0],[12.0,mount*5.4,1.0],1.0,.85,metal);
      box(packRoot,11.8,mount*5.4,1.0,2.0,3.0,2.2,orange,.15);
      tube(g,[ -7.0,mount*5.0,4.0],[-13.0,mount*5.0,3.2],.55,.55,metal);
    }
    /* braços e pernas pressurizados com mangas, juntas e proteções rígidas */
    function makeArm(side){
      var shoulder=new T.Group();shoulder.position.set(side*7.0,9.0,0);torso.add(shoulder);
      var upper=part(shoulder,new T.CapsuleGeometry(2.75,7.2,6,10),white,.1);
      upper.position.set(0,-4.1,0);
      ell(shoulder,3.0,2.8,2.9,dark,0,-8.1,.4,.1);
      var elbow=new T.Group();elbow.position.set(0,-8.2,.4);shoulder.add(elbow);
      var fore=part(elbow,new T.CapsuleGeometry(2.35,6.2,6,10),white,.1);
      fore.position.set(0,-3.4,0);
      ell(elbow,2.55,2.4,2.5,metal,0,-6.8,.5,.1);
      var gauntlet=part(elbow,new T.BoxGeometry(3.9,4.2,2.3),dark,.12);
      gauntlet.position.set(0,-4.3,2.0);gauntlet.rotation.z=-.12;
      var glove=ell(elbow,2.2,2.0,2.0,white,0,-8.8,1.0,.1);
      var cuff=part(elbow,new T.TorusGeometry(2.2,.48,8,18),metal,.12);
      cuff.position.set(0,-7.3,1.0);cuff.rotation.x=Math.PI/2;
      return {shoulder:shoulder,elbow:elbow};
    }
    var arms=[makeArm(-1),makeArm(1)];
    function makeLeg(side){
      var hip=new T.Group();hip.position.set(side*3.4,-7.0,0);pelvis.add(hip);
      var thigh=part(hip,new T.CapsuleGeometry(3.0,7.2,6,10),white,.1);thigh.position.set(0,-4.0,0);
      ell(hip,3.1,2.7,2.8,dark,0,-7.8,.4,.1);
      var knee=new T.Group();knee.position.set(0,-8.0,.2);hip.add(knee);
      ell(knee,3.2,3.0,2.9,metal,0,0,1.0,.12);
      var shin=part(knee,new T.CapsuleGeometry(2.5,7.2,6,10),white,.1);shin.position.set(0,-4.0,0);
      box(knee,0,-4.2,2.1,3.6,5.4,.7,dark,.12);
      var boot=new T.Group();boot.position.set(0,-8.2,.4);knee.add(boot);
      var bootShell=part(boot,new T.BoxGeometry(6.2,4.4,6.2),dark,.12);
      bootShell.position.set(1,-.5,1.0);
      var toe=ell(boot,3.5,2.1,3.2,white,2.0,-.4,2.0,.1);
      var sole=part(boot,new T.BoxGeometry(6.7,1.25,6.5),0x111f31,.1);sole.position.set(1,-2.7,1.0);
      box(boot,1,-1.7,4.1,4.6,.65,.35,metal,.15);
      return {hip:hip,knee:knee,boot:boot};
    }
    var legs=[makeLeg(-1),makeLeg(1)];

    /* EVA 22.0 — acabamento de fato realista: painéis, costuras, mangueiras e proteções. */
    function suitPanel(parent,x,y,z,w,h,d,color){
      var p=part(parent,new T.BoxGeometry(w,h,d),color,.1);p.position.set(x,y,z);return p;
    }
    function seam(parent,a,b,r,color){return tube(parent,a,b,r,r,color);}
    /* Arnês peitoral e placas de proteção sobre o tórax. */
    seam(torso,[-5.8,10.8,5.1],[-3.7,-1.2,6.0],.42,metal);
    seam(torso,[5.8,10.8,5.1],[3.7,-1.2,6.0],.42,metal);
    suitPanel(torso,0,10.1,6.95,4.9,1.05,.42,0x9aa9b9);
    suitPanel(torso,0,-.1,6.1,5.4,1.2,.5,0x34475f);
    for(var chestBolt=-1;chestBolt<=1;chestBolt+=2){
      ell(torso,.48,.48,.28,0xd8e5ed,chestBolt*2.2,10.1,7.25,.28);
      ell(torso,.35,.35,.22,0x43dff2,chestBolt*2.2,-.1,6.48,.5);
    }
    /* Tubos flexíveis de suporte de vida entre peito e mochila. */
    for(var hose=-1;hose<=1;hose+=2){
      var hoseCurve=new T.CatmullRomCurve3([
        new T.Vector3(hose*4.7,7.8,5.7),new T.Vector3(hose*7.8,5.8,3.8),
        new T.Vector3(hose*9.0,1.5,1.8),new T.Vector3(hose*8.8,-3.8,1.0)
      ]);
      var hoseMesh=part(g,new T.TubeGeometry(hoseCurve,18,.72,8,false),dark,.08);
      var hoseStripe=part(g,new T.TubeGeometry(hoseCurve,18,.22,6,false),metal,.14);hoseStripe.position.z=.45;
    }
    /* Ombreiras segmentadas e anéis de vedação nos pulsos. */
    for(var armSide=-1;armSide<=1;armSide+=2){
      var shoulderShield=ell(torso,3.7,2.6,3.1,white,armSide*7.5,9.8,1.7,.12);shoulderShield.rotation.z=armSide*.22;
      var shoulderMark=suitPanel(torso,armSide*8.0,10.0,4.35,1.3,2.4,.35,orange);shoulderMark.rotation.z=armSide*.18;
      var wrist=part(arms[armSide>0?1:0].elbow,new T.TorusGeometry(2.25,.55,8,20),metal,.14);
      wrist.position.set(0,-7.1,1.15);wrist.rotation.x=Math.PI/2;
      suitPanel(arms[armSide>0?1:0].elbow,0,-3.9,2.65,3.2,2.5,.45,0x52647a);
    }
    /* Proteções anatómicas das coxas, joelheiras e botas de exploração. */
    for(var legSide=-1;legSide<=1;legSide+=2){
      var leg=legs[legSide>0?1:0];
      var thighPlate=ell(leg.hip,2.65,3.5,1.05,0xdce4eb,0,-4.0,2.45,.12);thighPlate.rotation.z=-.08;
      suitPanel(leg.hip,0,-5.1,3.4,2.4,1.0,.45,metal);
      var kneePad=ell(leg.knee,2.35,2.4,1.0,0x718398,0,0,3.25,.18);
      ell(leg.knee,1.35,1.35,.42,0x263a51,0,0,4.05,.12);
      var bootTop=part(leg.boot,new T.TorusGeometry(2.6,.52,8,20),metal,.12);
      bootTop.position.set(1,-.3,1.2);bootTop.rotation.x=Math.PI/2;
      var bootToe=ell(leg.boot,2.65,1.65,1.25,0xe9eef2,2.2,-.45,3.35,.1);
      suitPanel(leg.boot,1,-2.3,3.9,4.8,.65,.55,0x6f8195);
    }
    /* Painéis técnicos da mochila, alças e marcações de segurança visíveis em perfil. */
    for(var packSide=-1;packSide<=1;packSide+=2){
      suitPanel(packRoot,packSide*3.9,2.0,5.15,1.0,8.5,.35,0x71869b);
      ell(packRoot,1.0,1.0,.28,0x5beaff,packSide*3.9,6.4,5.35,.7);
      seam(packRoot,[packSide*4.0,7.8,4.8],[packSide*4.0,-6.5,4.8],.28,0x9aabba);
    }
    suitPanel(packRoot,0,-6.5,4.9,5.0,1.0,.4,orange);

    /* Duas chamas independentes, alinhadas com os dois bocais da mochila. */
    var flame=new T.Group();flame.position.set(0,-15.0,0);packRoot.add(flame);
    function jetCone(radius,height,color,opacity,x){
      var m=new T.MeshBasicMaterial({color:color,transparent:true,opacity:opacity,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
      var c=new T.Mesh(new T.ConeGeometry(radius,height,Math.max(8,Q.cylinder),1,true),m);
      c.rotation.z=Math.PI;c.position.x=x;flame.add(c);return c;
    }
    var jets=[];
    for(var j=-1;j<=1;j+=2){
      jets.push(jetCone(3.4,19,ghost?0x36eaff:0xff6a24,ghost?.58:.76,j*2.7));
      jets.push(jetCone(2.1,15,ghost?0x9fffff:0xffb52e,ghost?.78:.94,j*2.7));
      jets.push(jetCone(1.0,10,0xfff4cf,ghost?.9:1,j*2.7));
      var glowJet=halo(flame,j*2.7,-8,ghost?10:8,ghost?0x48eaff:0xff8a35,.85);
      glowJet.position.z=1.5;
    }
    flame.visible=false;
    /* cachecol curto técnico, aro temporal e aura de aterragem */
    var scarfLinks=[];
    for(var si=0;si<4;si++){
      var link=part(g,new T.CylinderGeometry(1.0,1.35,1,Math.max(6,Q.cylinder-2),1),ghost?0x35eaff:0xff8054,ghost?.9:.35,op);
      scarfLinks.push(link);
    }
    var scarfTip=ell(g,1.4,1.2,1.3,ghost?0x9effff:0xffc07a,-15,7,2,.6);
    var ring=part(g,new T.TorusGeometry(11,ghost?1.05:.65,6,Q.torus),ghost?0x43f4ff:0x5abfff,ghost?.9:.35);
    var aura=halo(g,0,H,ghost?64:48,ghost?0x38dfff:0x4caeff,ghost?.42:.14);
    var impactRing=new T.Mesh(new T.TorusGeometry(8,.72,6,Q.torus),new T.MeshBasicMaterial({color:ghost?0x65f7ff:0x70eaff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));
    impactRing.position.set(0,-15,7);impactRing.scale.set(.35,.22,1);g.add(impactRing);
    g.userData={body:pelvis,torso:torso,head:head,visorReflection:visorReflection,visorReflection2:visorReflection2,chestLights:chestLights,arms:arms,legs:legs,packRoot:packRoot,scarfLinks:scarfLinks,scarfTip:scarfTip,ring:ring,flame:flame,aura:aura,impactRing:impactRing,impactAge:1,ghost:!!ghost,wasGrounded:false,landPulse:0};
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
    var footOffset=43.5-(e.h/2);
    g.position.set(e.x+e.w/2,H-e.y-e.h/2+footOffset+(ground?Math.abs(Math.sin(phase*2))*1.0*speed:0),0);
    /* Perfil lateral: a frente do capacete aponta sempre para o movimento.
       Rodamos o conjunto em profundidade em vez de espelhar uma figura frontal. */
    g.scale.set(1.58,1.62,1.58); /* proporção EVA mais natural; apenas escala visual */
    g.rotation.y=vx<-.1?-Math.PI/2:Math.PI/2;
    /* Mochila atrás do tronco no eixo horizontal do ecrã; não fica escondida dentro do fato. */
    if(u.packRoot)u.packRoot.position.set(0,-2.8,vx<-.1?15.8:-15.8);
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
        var floatPose=Math.sin(t*2.15+(u.ghost?.9:0));
        var drift=Math.max(-1,Math.min(1,vx/4));
        u.legs[0].hip.rotation.z=-.16+floatPose*.035-drift*.025;u.legs[1].hip.rotation.z=-.10-floatPose*.03-drift*.025;
        u.legs[0].knee.rotation.z=.48+Math.sin(t*1.8+1)*.035;u.legs[1].knee.rotation.z=.42+Math.sin(t*1.8+2)*.035;
        u.legs[0].boot.rotation.z=-.18-floatPose*.025;u.legs[1].boot.rotation.z=-.14+floatPose*.025;
        u.arms[0].shoulder.rotation.z=-.24+floatPose*.018-drift*.025;u.arms[1].shoulder.rotation.z=.24-floatPose*.018-drift*.025;
        u.arms[0].elbow.rotation.z=.38+Math.sin(t*2.0)*.025;u.arms[1].elbow.rotation.z=.38-Math.sin(t*2.0)*.025;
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
      /* Reflexo da viseira e telemetria do peito respiram com a luz ambiente. */
      if(u.visorReflection){u.visorReflection.rotation.z=-.16+Math.sin(t*.72)*.025;u.visorReflection.scale.x=4.7+Math.sin(t*1.1)*.22;}
      if(u.visorReflection2){u.visorReflection2.position.x=4.1+Math.sin(t*.58)*.28;u.visorReflection2.scale.x=2.4+.12*Math.sin(t*1.35);}
      if(u.chestLights){for(var cl=0;cl<u.chestLights.length;cl++){var pulse=.94+.12*Math.sin(t*3.2+cl*1.7+(u.ghost?1:0));u.chestLights[cl].scale.set(pulse,pulse,pulse);}}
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
            var base=.82;
            c.material.opacity=base*thrust*pulse;
          }
        });
        for(var fb=0;fb<u.flame.children.length;fb++){
          var bit=u.flame.children[fb];
          if(bit.material&&bit.material.opacity!==undefined){
            bit.material.opacity=thrust*(.52+.32*Math.sin(t*24+fb*1.7));
            if(bit.geometry&&bit.geometry.type==='ConeGeometry')bit.scale.y=.82+.18*Math.sin(t*27+fb);
          }
        }
      }
      u.aura.material.opacity=u.ghost?.28+.12*Math.sin(t*6):.08+.035*Math.sin(t*3)+impact*.16;
      g.rotation.z=!ground?Math.max(-.09,Math.min(.09,vx*.012)):0;
      u.wasGrounded=ground;
    }
  }
  var level=null,group=null,items=[],ghosts=[],player=null;
  function build(L){
    /* Limpeza isolada: remove apenas o grupo do nível anterior.
       Player, ecos, fundo, parallax e materiais globais ficam intactos. */
    if(group){
      var disposedGeometries=[],disposedMaterials=[];
      function isSharedMaterial(m){
        if(m && m.userData && m.userData.timeLoopShared)return true;
        for(var key in mats)if(mats[key]===m)return true;
        return false;
      }
      group.traverse(function(o){
        if(o.geometry && disposedGeometries.indexOf(o.geometry)<0){
          disposedGeometries.push(o.geometry);o.geometry.dispose();
        }
        if(o.material){
          var list=Array.isArray(o.material)?o.material:[o.material];
          list.forEach(function(m){
            if(m && !isSharedMaterial(m) && disposedMaterials.indexOf(m)<0){
              disposedMaterials.push(m);m.dispose();
            }
          });
        }
      });
      world.remove(group);
      group=null;
    }
    level=L;items=[];group=new T.Group();world.add(group);
    ghosts.forEach(function(g){g.visible=false;});
    /* PLATAFORMAS-ASTEROIDE — apenas representação 3D.
       A grelha, posições, dimensões e colisões continuam no motor 2D. */
    var rockMats=[
      mat(0x514b50,0.02),mat(0x665b55,0.02),mat(0x3c414c,0.02),
      mat(0x817366,0.02),mat(0x555d68,0.02)
    ];
    var craterMat=mat(0x292d36,0.02);
    var mineralMats=[mat(0xb77b68,0.28),mat(0x9b9ba8,0.22),mat(0xc29a70,0.25)];
    for(var r=0;r<L.grid.length;r++)for(var c=0;c<L.grid[r].length;c++)if(L.grid[r][c]===1){
      var x=c*32,y=r*32,seed=(c*17+r*31)%5;
      var rock=mesh(group,new T.IcosahedronGeometry(1,1),rockMats[seed],x+16,H-y-14,0);
      rock.scale.set(19+(seed%2)*2,15+(seed%3),24+(seed%2)*2);
      rock.rotation.set((c%3)*.11,(r%4)*.16,((c+r)%5)*.065);
      /* Fragmentos laterais quebrados: dão uma silhueta de asteroide irregular,
         sem alterar a grelha nem as dimensões físicas da plataforma. */
      if((c+r)%2===0){
        var chipA=mesh(group,new T.IcosahedronGeometry(1,0),rockMats[(seed+2)%rockMats.length],x+5+(seed%3)*2,H-y-8,13);
        chipA.scale.set(6,5,9);chipA.rotation.set(.3,seed*.7,.4);
        var chipB=mesh(group,new T.DodecahedronGeometry(1,0),rockMats[(seed+3)%rockMats.length],x+27-(seed%3)*2,H-y-10,12);
        chipB.scale.set(5,4,7);chipB.rotation.set(.5,.2,seed*.4);
      }
      /* Pequenas crateras na face visível e veios minerais discretos. */
      if((c+r)%2===0){
        var crater=mesh(group,new T.CircleGeometry(3.2+(seed%2),12),craterMat,x+9+(seed*3)%14,H-y-20,20);
        crater.scale.set(1.25,.72,1);crater.rotation.z=(seed-2)*.24;
      }
      if((c+r)%3===0){
        /* CRISTAIS 26.0: aglomerado mineral facetado, com pontas de alturas
           diferentes, núcleo luminoso e arestas frias. Só altera a representação 3D. */
        var crystalCluster=new T.Group();group.add(crystalCluster);
        crystalCluster.position.set(x+8+(seed*5)%17,H-y-27,19);
        var crystalPalette=[0x39d9ff,0x9a72ff,0x54f0d0,0xff83d2,0x8dbdff];
        var crystalColor=crystalPalette[(c*3+r+seed)%crystalPalette.length];
        var crystalMat=new T.MeshPhysicalMaterial({color:crystalColor,metalness:.22,roughness:.13,clearcoat:1,clearcoatRoughness:.08,transparent:true,opacity:.9,emissive:crystalColor,emissiveIntensity:.34,flatShading:true});
        var crystalSpecs=[{x:0,y:0,z:0,s:1.0,h:1.8},{x:-4,y:-1,z:1,s:.58,h:1.15},{x:4,y:1,z:-1,s:.5,h:1.35}];
        crystalSpecs.forEach(function(cs,ci){
          var shard=new T.Mesh(new T.OctahedronGeometry(3.8,0),crystalMat);
          shard.position.set(cs.x,cs.y,cs.z);shard.scale.set(cs.s,cs.s*cs.h,cs.s);shard.rotation.set(.18*ci,.42*ci,.31*ci);crystalCluster.add(shard);
          var glint=new T.Mesh(new T.OctahedronGeometry(1.15,0),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.78,blending:T.AdditiveBlending,depthWrite:false}));
          glint.position.set(cs.x,cs.y+1.1*cs.s,cs.z+2.2);glint.scale.set(.35,1.5,.35);crystalCluster.add(glint);
        });
        var crystalGlow=new T.Mesh(new T.SphereGeometry(5.8,10,8),new T.MeshBasicMaterial({color:crystalColor,transparent:true,opacity:.12,blending:T.AdditiveBlending,depthWrite:false}));
        crystalGlow.position.z=-1;crystalCluster.add(crystalGlow);
        crystalCluster.rotation.z=seed*.61;
        add(crystalCluster,function(o,game,t){o.rotation.z=seed*.61+Math.sin(t*.7+c)*.035;crystalGlow.material.opacity=.08+.06*(.5+.5*Math.sin(t*2.1+r));});
      }
      if((c+r)%4===0){
        var vein=mesh(group,new T.BoxGeometry(8,1.1,1.4),mineralMats[(seed+1)%3],x+16,H-y-24,21);
        vein.rotation.z=(seed-2)*.13;
      }
    }
    L.oneways.forEach(function(o){
      box(group,o.x,o.y+2,o.w,8,34,0x34445f,0.02);
      box(group,o.x,o.y,o.w,3,37,0x39cfff,0.24,0.5);
      box(group,o.x,o.y+3,o.w,2,38,0x16cfff,0.9,1);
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
    /* BURACO NEGRO 28.0 — portal monocromático de vitória.
       O centro negro representa o horizonte; o anel branco é a zona de chegada.
       Mantém L.exit e a regra L.hasKey/game.keyGot sem alterar a lógica do jogo. */
    var blackHole=mesh(open,new T.CircleGeometry(36,72),new T.MeshBasicMaterial({color:0x000000,side:T.DoubleSide}),ex,H-ey,1);
    var shadowRim=mesh(open,new T.TorusGeometry(37,7.2,14,Q.bigSeg),new T.MeshBasicMaterial({color:0x030306,transparent:true,opacity:1}),ex,H-ey,2);
    var eventHorizon=mesh(open,new T.TorusGeometry(36,2.2,12,Q.torus+12),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.96,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),ex,H-ey,5);
    /* O disco branco é largo, inclinado e irregular na leitura visual, não um aro decorativo fino. */
    var accretion=mesh(open,new T.TorusGeometry(58,7.4,14,Q.bigSeg),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.92,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),ex,H-ey,3);
    accretion.scale.set(1.72,.39,1);accretion.rotation.z=-.31;
    var accretionCore=mesh(open,new T.TorusGeometry(48,2.0,10,Q.bigSeg),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.98,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),ex,H-ey,4);
    accretionCore.scale.set(1.7,.42,1);accretionCore.rotation.z=-.31;
    /* Aro de chegada branco: esta é a zona luminosa que identifica a vitória. */
    var whiteRing=mesh(open,new T.TorusGeometry(76,3.8,14,Q.bigSeg),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.98,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),ex,H-ey,7);
    whiteRing.scale.set(1.18,.78,1);
    var innerRing=mesh(open,new T.TorusGeometry(43,1.5,10,Q.torus+8),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),ex,H-ey,8);
    var lensArc=mesh(open,new T.TorusGeometry(66,2.0,10,Q.bigSeg,Math.PI*1.42),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),ex,H-ey,9);
    lensArc.scale.set(1.38,.63,1);lensArc.rotation.z=2.35;
    var holeParticles=[];
    for(var hp=0;hp<28;hp++){
      var pa=hp*2.399,pr=57+(hp%7)*5.2;
      var particle=mesh(open,new T.SphereGeometry(.8+(hp%3)*.34,7,6),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),ex+Math.cos(pa)*pr,H-ey+Math.sin(pa)*pr*.36,10+(hp%4));
      holeParticles.push({o:particle,a:pa,r:pr,s:.38+(hp%6)*.11,z:10+(hp%4)});
    }
    var whiteAura=halo(open,ex,ey,190,0xffffff,.5);
    var innerAura=halo(open,ex,ey,116,0xffffff,.28);
    /* Quando falta a chave, o portal permanece fechado e monocromático, sem vermelho. */
    var lockedCore=mesh(shut,new T.CircleGeometry(25,48),new T.MeshBasicMaterial({color:0x020204,side:T.DoubleSide}),ex,H-ey,1);
    var lockedRing=mesh(shut,new T.TorusGeometry(34,3.2,12,Q.torus+10),new T.MeshBasicMaterial({color:0x77777f,transparent:true,opacity:.82,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),ex,H-ey,4);
    var lockedInner=mesh(shut,new T.TorusGeometry(21,1.4,8,Q.torus),new T.MeshBasicMaterial({color:0xbfc0c8,transparent:true,opacity:.62,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),ex,H-ey,5);
    halo(shut,ex,ey,92,0x9b9ba3,.2);
    add(open,function(o,game,t){
      whiteRing.rotation.z=t*.12;innerRing.rotation.z=-t*.22;
      accretion.rotation.z=-.31+t*.13;accretionCore.rotation.z=-.31-t*.17;
      lensArc.rotation.z=2.35-t*.075;
      eventHorizon.scale.setScalar(1+.025*Math.sin(t*2.1));
      shadowRim.scale.setScalar(1+.014*Math.sin(t*1.6));
      whiteRing.material.opacity=.82+.16*(.5+.5*Math.sin(t*2.4));
      accretion.material.opacity=.72+.2*(.5+.5*Math.sin(t*3.0));
      accretionCore.material.opacity=.72+.24*(.5+.5*Math.cos(t*2.6));
      whiteAura.material.opacity=.34+.13*(.5+.5*Math.sin(t*1.8));
      innerAura.material.opacity=.18+.1*(.5+.5*Math.sin(t*2.7));
      holeParticles.forEach(function(p){var a=p.a+t*p.s,rr=p.r+Math.sin(t*1.8+p.a)*2.4;p.o.position.set(ex+Math.cos(a)*rr,H-ey+Math.sin(a)*rr*.36,p.z);});
    });
    add(shut,function(o,game,t){lockedRing.rotation.z=t*.18;lockedInner.rotation.z=-t*.24;});
    add(open,function(o,game){var locked=L.hasKey&&!game.keyGot;open.visible=!locked;shut.visible=locked;});
    /* UPGRADE VISUAL 8.0 — cenário vivo, resposta cinematográfica e ecos */
    (function(){
      var decor=new T.Group();group.add(decor);decor.visible=false; /* Cenário limpo: o fundo planetário e as plataformas são os protagonistas. */
      function at(obj,x,y,z){obj.position.set(x,H-y,z);return obj;}
      /* FENDA TEMPORAL: uma anomalia elíptica em profundidade, não um alvo radial plano. */
      var reactor=new T.Group();decor.add(reactor);at(reactor,590,245,-104);
      var disc=mesh(reactor,new T.CircleGeometry(132,64),new T.MeshBasicMaterial({color:0x100d2b,transparent:true,opacity:.58,depthWrite:false}),0,0,-8);
      var outer=mesh(reactor,new T.TorusGeometry(158,5.2,12,Q.bigSeg),new T.MeshBasicMaterial({color:0xd56cff,transparent:true,opacity:.78,blending:T.AdditiveBlending,depthWrite:false}),0,0,0);
      outer.scale.set(1.05,.68,1);
      var shell=mesh(reactor,new T.TorusGeometry(137,2.4,8,Q.midSeg),new T.MeshBasicMaterial({color:0xffbd76,transparent:true,opacity:.64,blending:T.AdditiveBlending,depthWrite:false}),0,0,3);
      shell.scale.set(.92,.56,1);
      var inner=mesh(reactor,new T.TorusGeometry(104,3.2,10,Q.midSeg),new T.MeshBasicMaterial({color:0x62e8f0,transparent:true,opacity:.82,blending:T.AdditiveBlending,depthWrite:false}),0,0,6);
      inner.scale.set(1,.48,1);
      var temporal=mesh(reactor,new T.TorusGeometry(77,1.7,8,Q.midSeg),new T.MeshBasicMaterial({color:0xff8dce,transparent:true,opacity:.76,blending:T.AdditiveBlending,depthWrite:false}),0,0,9);
      temporal.scale.set(.82,.36,1);
      var core=mesh(reactor,new T.CircleGeometry(72,64),new T.MeshBasicMaterial({color:0x070b20,transparent:true,opacity:.86,depthWrite:false}),0,0,1);
      var coreGlow=mesh(reactor,new T.CircleGeometry(38,48),new T.MeshBasicMaterial({color:0x9c4cff,transparent:true,opacity:.25,blending:T.AdditiveBlending,depthWrite:false}),0,0,4);
      /* Bandas internas assimétricas: dão leitura de túnel, não de alvo plano. */
      var tunnelA=mesh(reactor,new T.TorusGeometry(58,1.15,7,Q.smallSeg),new T.MeshBasicMaterial({color:0xffd39b,transparent:true,opacity:.48,blending:T.AdditiveBlending,depthWrite:false}),-8,3,12);
      tunnelA.scale.set(.72,.36,1);tunnelA.rotation.z=.55;
      var tunnelB=mesh(reactor,new T.TorusGeometry(43,1.35,7,Q.smallSeg),new T.MeshBasicMaterial({color:0x72eff0,transparent:true,opacity:.52,blending:T.AdditiveBlending,depthWrite:false}),7,-4,14);
      tunnelB.scale.set(.58,.29,1);tunnelB.rotation.z=-.8;
      var orbit=new T.Group();reactor.add(orbit);
      for(var sp=0;sp<7;sp++){
        var a=sp*Math.PI*2/7,rad=94+(sp%3)*15;
        var shard=mesh(orbit,new T.OctahedronGeometry(4+(sp%3)*1.5,0),new T.MeshBasicMaterial({color:sp%2?0x68f2ed:0xffa4dd,transparent:true,opacity:.86,blending:T.AdditiveBlending,depthWrite:false}),Math.cos(a)*rad,Math.sin(a)*rad*.43,10+(sp%2)*5);
        shard.rotation.z=a;
      }
      var arcA=mesh(reactor,new T.TorusGeometry(184,1.1,6,Q.midSeg,Math.PI*1.25),new T.MeshBasicMaterial({color:0x64dff1,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false}),0,0,-2);arcA.scale.set(1.12,.62,1);
      var arcB=mesh(reactor,new T.TorusGeometry(196,1.1,6,Q.midSeg,Math.PI*1.05),new T.MeshBasicMaterial({color:0xffa45f,transparent:true,opacity:.42,blending:T.AdditiveBlending,depthWrite:false}),0,0,-1);arcB.scale.set(.88,.52,1);arcB.rotation.z=2.2;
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
      var ringBack=mesh(stationRing,new T.TorusGeometry(310,3.2,8,Q.bigSeg),new T.MeshBasicMaterial({color:0x8e9bbd,transparent:true,opacity:.23,blending:T.AdditiveBlending,depthWrite:false}),0,0,0);
      ringBack.scale.set(1.45,.34,1);ringBack.rotation.z=-.12;
      var ringLight=mesh(stationRing,new T.TorusGeometry(310,1.2,6,Q.bigSeg),new T.MeshBasicMaterial({color:0xffb17b,transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false}),0,0,2);
      ringLight.scale.set(1.45,.34,1);ringLight.rotation.z=-.12;
      add(stationRing,function(o,game,t){ringLight.rotation.z=-.12+Math.sin(t*.12)*.025;ringLight.material.opacity=.2+Math.sin(t*1.1)*.1;});
      /* Fragmentos cristalinos suspensos. */
      var shards=[];
      for(var sh=0;sh<Q.shards;sh++){
        var sg=new T.Group();decor.add(sg);var size=3+(sh%5)*1.5;
        var shardColor=sh%4===0?0x8b65ff:(sh%4===1?0x35dfff:(sh%4===2?0x5df2c5:0xff79d6));
        var shardMat=new T.MeshPhysicalMaterial({color:shardColor,metalness:.16,roughness:.12,clearcoat:1,clearcoatRoughness:.06,transparent:true,opacity:.88,emissive:shardColor,emissiveIntensity:.38,flatShading:true});
        var mainShard=new T.Mesh(new T.OctahedronGeometry(size,0),shardMat);mainShard.scale.set(.78,1.8,.62);sg.add(mainShard);
        var sideShard=new T.Mesh(new T.OctahedronGeometry(size*.48,0),shardMat);sideShard.position.set(size*.72,-size*.22,1);sideShard.scale.set(.72,1.35,.72);sideShard.rotation.z=.62;sg.add(sideShard);
        var coreShard=new T.Mesh(new T.OctahedronGeometry(size*.24,0),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false}));coreShard.scale.set(.4,1.5,.4);coreShard.position.z=size*.55;sg.add(coreShard);
        var sx=45+(sh*137)%870,sy=55+(sh*83)%420,sz=-15-(sh%5)*12;at(sg,sx,sy,sz);sg.userData={x:sx,y:sy,z:sz,phase:sh*.71,speed:.35+(sh%4)*.12};shards.push(sg);
      }
      add(shards,function(arr,game,t){arr.forEach(function(o){var d=o.userData;o.position.y=H-(d.y+Math.sin(t*d.speed+d.phase)*10);o.position.x=d.x+Math.sin(t*.35+d.phase)*7;o.rotation.x=t*.35+d.phase;o.rotation.y=t*.55+d.phase;});});
      /* Partículas luminosas em suspensão. */
      var motes=[];
      for(var p=0;p<Q.motes;p++){var x=12+(p*197)%936,y=25+(p*109)%490;var s=halo(decor,x,y,5+(p%4)*2,p%3?0x53dfff:0xff69d7,.42);motes.push({o:s,x:x,y:y,phase:p*.83,speed:.45+(p%5)*.13});}
      add(motes,function(arr,game,t){arr.forEach(function(m){m.o.position.y=H-(m.y+Math.sin(t*m.speed+m.phase)*13);m.o.position.x=m.x+Math.cos(t*.3+m.phase)*9;m.o.material.opacity=.18+(Math.sin(t*2+m.phase)+1)*.22;});});
    })();
    if(!player)player=astronaut(!1);
  }
  api.resize=function(left,top,w,h){cv.style.left=left+'px';cv.style.top=top+'px';renderer.setSize(Math.max(1,w),Math.max(1,h));};
  api.show=function(v){cv.style.display=v?'block':'none';};
  api.render=function(game,t){
    if(!game)return;
    if(level!==game.level){build(game.level);}
    /* Movimento cinematográfico muito subtil do fundo, sem tocar na física. */
    bgPlane.position.x=W/2+Math.sin(t*.045)*5;
    bgPlane.position.y=H/2+Math.cos(t*.038)*3;
    bgPlane.rotation.z=Math.sin(t*.025)*.0015;
    var bgScale=1.045+Math.sin(t*.035)*.004;
    bgPlane.scale.set(bgScale,bgScale,1);
    items.forEach(function(f){f(game,t);});
    /* O core suporta até 10 ecos. Todos são desenhados: nenhum é escondido por qualidade gráfica. */
    while(ghosts.length<game.ghosts.length)ghosts.push(astronaut(true));
    ghosts.forEach(function(g,i){g.visible=i<game.ghosts.length;if(g.visible)place(g,game.ghosts[i].ent,t);});
    place(player,game.player,t);
    /* Parallax atmosférico em duas profundidades; deslocação mínima e barata. */
    dustFar.position.x=Math.sin(t*.075)*5;dustFar.position.y=Math.cos(t*.061)*3;
    dustFar.rotation.z=Math.sin(t*.025)*.0012;
    dustNear.position.x=Math.cos(t*.11)*8;dustNear.position.y=Math.sin(t*.09)*5;
    dustNear.rotation.z=-Math.sin(t*.031)*.0018;
    /* Câmara fixa da base 2.5D: evita introduzir movimento visual desnecessário. */
    cam.position.x=0;cam.position.y=0;
    renderer.render(scene,cam);
  };
  api.ready=true;window.dispatchEvent(new Event('resize'));
}
})();
