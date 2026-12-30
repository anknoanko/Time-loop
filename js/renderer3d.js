/* TIME LOOP - renderer3d.js | UPGRADE VISUAL 3.0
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
  var metalTex=canvasTex(128,128,function(x){x.fillStyle='#aebbd0';x.fillRect(0,0,128,128);for(var i=0;i<1300;i++){x.fillStyle=i%2?'rgba(255,255,255,.18)':'rgba(12,22,48,.13)';x.fillRect((i*53.7)%128,(i*31.3)%128,1+(i%8),1);}x.strokeStyle='rgba(9,20,45,.65)';x.lineWidth=5;x.strokeRect(2,2,124,124);x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=2;x.strokeRect(7,7,114,114);});
  var glowTex=canvasTex(64,64,function(x){radial(x,32,32,32,'rgba(255,255,255,1)','rgba(255,255,255,0)');});
  var mats={};
  function mat(col,glow,op){op=op===undefined?1:op;var key=col+'_'+glow+'_'+op;if(mats[key])return mats[key];return mats[key]=new T.MeshStandardMaterial({color:col,metalness:glow?0.12:0.72,roughness:glow?0.28:0.34,map:glow?null:metalTex,bumpMap:glow?null:metalTex,bumpScale:glow?.22:.38,emissive:glow?col:0,emissiveIntensity:glow||0,transparent:op<1,opacity:op,depthWrite:!(op<1)});}
  var world=new T.Group();world.matrixAutoUpdate=false;world.matrix.set(1,0,-.35,0,0,1,-.45,0,0,0,1,0,0,0,0,1);scene.add(world);
  function mesh(parent,geo,m,x,y,z){var o=new T.Mesh(geo,m);o.position.set(x,y,z||0);o.castShadow=!m.transparent;o.receiveShadow=true;parent.add(o);return o;}
  function box(parent,x,y,w,h,d,col,glow,front,op){return mesh(parent,new T.BoxGeometry(w,h,d),mat(col,glow,op),x+w/2,H-y-h/2,(front||0)-d/2);}
  function halo(parent,x,y,size,col,op){var s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:col,opacity:op===undefined?.6:op,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));s.position.set(x,H-y,13);s.scale.set(size,size,1);parent.add(s);return s;}
  function panel(parent,x,y,w,h,col){box(parent,x,y,w,h,3,col,0,2);box(parent,x+3,y+3,w-6,2,2,0xbcecff,.35,4);}
  function astronaut(ghost){var g=new T.Group(),op=ghost?.48:1,glow=ghost?.8:.18,suit=ghost?0x69f5ff:0xe8f2ff,trim=ghost?0x23b9e8:0xff8b43;
    function ball(r,c,x,y,z,em){return mesh(g,new T.SphereGeometry(r,20,16),mat(c,em===undefined?glow:em,op),x,y,z);}
    function cube(w,h,d,c,x,y,z){return mesh(g,new T.BoxGeometry(w,h,d),mat(c,glow,op),x,y,z);}
    cube(8,16,9,trim,-10,-1,-4);cube(16,14,12,suit,0,-3,0);cube(16,3,13,trim,0,-9,0);ball(11,suit,0,8,0);ball(7.7,ghost?0x0b789c:0x173b78,3,8,6,.58);ball(2.2,0xffffff,5,11,13,1);
    cube(7,4,3,0x183a62,0,-2,7);ball(1.7,0x59ffe2,0,-2,9,1);cube(5,11,7,suit,-9,-3,5);cube(5,11,7,suit,9,-3,3);ball(3,trim,-9,-9,6);ball(3,trim,9,-9,4);
    mesh(g,new T.TorusGeometry(8,1.2,10,28),mat(trim,glow,op),3,8,9);
    /* Mochila e pequenos indicadores */cube(7,12,5,ghost?0x177caa:0x435b7d,-12,-2,-8);ball(1.5,ghost?0x6fffff:0x54dfff,-12,1,-11,1);
    g.legs=[cube(5,8,7,suit,-4,-12,0),cube(5,8,7,suit,4,-12,0)];g.flame=halo(g,-10,H+13,20,ghost?0x42efff:0x44ddff,.85);g.aura=halo(g,0,H,52,ghost?0x38dfff:0x4caeff,ghost?.36:.12);world.add(g);return g;}
  function place(g,e,t){var run=e.onGround&&Math.abs(e.vx)>.3?Math.sin(t*16)*3:0;g.position.set(e.x+e.w/2,H-e.y-e.h/2+1,0);g.scale.x=e.vx<-.1?-1:1;g.legs[0].position.y=-12+Math.max(0,run);g.legs[1].position.y=-12+Math.max(0,-run);g.flame.visible=!e.onGround;g.rotation.z=e.onGround?Math.sin(t*8)*.018:Math.max(-.12,Math.min(.12,e.vx*.025));}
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
    /* UPGRADE VISUAL 4.0 — cenário com profundidade e movimento */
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
  api.render=function(game,t){if(!game)return;if(level!==game.level)build(game.level);items.forEach(function(f){f(game,t);});while(ghosts.length<game.ghosts.length)ghosts.push(astronaut(true));ghosts.forEach(function(g,i){g.visible=i<game.ghosts.length;if(g.visible)place(g,game.ghosts[i].ent,t);});place(player,game.player,t);renderer.render(scene,cam);};
  api.ready=true;window.dispatchEvent(new Event('resize'));
}
})();
