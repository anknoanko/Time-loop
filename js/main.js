/* TIME LOOP - main.js
   NEBULA / DEEP SPACE EDITION
   Redesign visual cinematográfico: explorador detalhado, megacidade,
   arquitetura industrial, hologramas e efeitos de energia.
   Mantém a API de TLCore, níveis, gravações, menus e controlos.
*/
(function () {
'use strict';

var Core = window.TLCore;
var LEVELS = window.TLLevels && window.TLLevels.LEVELS;
if (!Core || !LEVELS || !LEVELS.length) {
  document.body.innerHTML = '<div style="color:#fff;background:#070b18;font:18px monospace;padding:30px">TIME LOOP: não foi possível carregar Core ou Levels. Verifica core.js e levels.js.</div>';
  return;
}
var TILE=Core.TILE, VW=Core.LW, VH=Core.LH;
var canvas=document.getElementById('game');
if(!canvas){document.body.innerHTML='<div style="color:white;padding:25px">TIME LOOP: falta o canvas #game.</div>';return;}
var ctx=canvas.getContext('2d');
var DPR=Math.min(window.devicePixelRatio||1,2), SCALE=1;
canvas.style.touchAction='none'; canvas.style.webkitTapHighlightColor='transparent';
function resize(){
  var s=Math.min(window.innerWidth/VW,window.innerHeight/VH);
  canvas.style.width=(VW*s)+'px';canvas.style.height=(VH*s)+'px';
  canvas.width=Math.round(VW*s*DPR);canvas.height=Math.round(VH*s*DPR);SCALE=s*DPR;
}
window.addEventListener('resize',resize);resize();
function point(e){var r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*VW,y:(e.clientY-r.top)/r.height*VH};}

var save={unlocked:1,opts:{sound:true,music:true}};
window.save=save;
try{var sv=JSON.parse(localStorage.getItem('timeloop_save')||'null');if(sv){save.unlocked=Math.max(1,Number(sv.unlocked)||1);save.opts.sound=!sv.opts||sv.opts.sound!==false;save.opts.music=!sv.opts||sv.opts.music!==false;}}catch(e){}
function persist(){try{localStorage.setItem('timeloop_save',JSON.stringify(save));}catch(e){}}
var GUIDES=[
 ['ENCONTRA A SAÍDA','Usa as setas para te moveres e S para saltar.'],
 ['SOBREVIVE AO CICLO','Calcula os saltos antes do reinício temporal.'],
 ['ATIVA O MECANISMO','O teu eco pode manter o botão pressionado.'],
 ['COORDENA OS ECOS','Usa ciclos diferentes para ativar os dois botões.'],
 ['DESATIVA O LASER','Deixa um eco no mecanismo de segurança.'],
 ['RECUPERA A CHAVE','Abre o caminho e alcança a chave.'],
 ['ATRAVESSA O ABISMO','Usa a plataforma móvel.'],
 ['ALCANÇA A ZONA SUPERIOR','Explora as plataformas e o elevador.'],
 ['PORTA TEMPORAL','Ativa o interruptor e atravessa rapidamente.'],
 ['DUPLICA A AÇÃO','O eco repetirá a tua sequência.'],
 ['TRÊS MECANISMOS','Coordena os teus ecos para abrir o caminho.'],
 ['ZONA DE SEGURANÇA','Desliga os feixes de energia.'],
 ['PASSAGEM INSTÁVEL','Usa a plataforma e ativa o painel.'],
 ['SUBE ATÉ AO PAINEL','Procura o acesso ao elevador.'],
 ['ATRAVESSA A BARREIRA','Ativa o interruptor e corre.'],
 ['CAMPO DE ENERGIA','Evita o laser e usa a plataforma.'],
 ['RECUPERA A CHAVE','Ativa os dois mecanismos.'],
 ['TORRE DE CONTROLO','Sobe e deixa um eco no botão.'],
 ['LIBERTA A PASSAGEM','Os ecos são a chave desta instalação.'],
 ['FUGA FINAL','Recupera a chave e escapa da estação.']
];
var state='menu',levelIdx=0,game=null,acc=0,last=0,time=0;
var flash=0,flashCol='#fff',ring=null,shake=0;
var particles=[],ambient=[],stars=[],debris=[],menuItems=[],errorMessage='';
var held={left:false,right:false,jump:false},jumpEdge=false,ptrBtn={};
var stats={loops:0};
var BTN={left:{x:20,y:VH-120,w:90,h:90},right:{x:125,y:VH-120,w:90,h:90},jump:{x:VW-130,y:VH-135,w:105,h:105},rst:{x:VW-245,y:VH-95,w:70,h:70},pause:{x:VW-70,y:10,w:56,h:40}};
function hit(b,p){return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h;}
function releaseAll(){ptrBtn={};held.left=held.right=held.jump=false;jumpEdge=false;}
window.addEventListener('blur',releaseAll);
document.addEventListener('visibilitychange',function(){if(document.hidden)releaseAll();});
function sfx(n){if(window.AudioSys&&save.opts.sound){try{AudioSys.sfx(n);}catch(e){}}}
function seedWorld(){
  ambient=[];stars=[];debris=[];
  for(var i=0;i<115;i++)ambient.push({x:(i*173+31)%VW,y:(i*97+19)%VH,r:.5+(i%4)*.45,v:5+(i%7)*3,p:i*1.31,a:.12+(i%5)*.045});
  for(i=0;i<125;i++)stars.push({x:(i*137+17)%VW,y:(i*83+11)%VH,r:.4+(i%4)*.42,p:i*.71});
  for(i=0;i<32;i++)debris.push({x:(i*211+43)%VW,y:(i*131+23)%VH,s:2+i%4,r:i*.7,v:3+i%9});
}
function freshGame(i){
  if(i<0||i>=LEVELS.length||!LEVELS[i]){state='error';errorMessage='A sala '+(i+1)+' não existe em levels.js.';return;}
  try{
    levelIdx=i;var src=JSON.parse(JSON.stringify(LEVELS[i]));
    game=Core.createGame(Core.buildLevel(src));
    if(!game||!game.level||!game.player||!game.level.grid)throw new Error('Nível inválido');
    acc=0;stats.loops=0;flash=0;ring=null;shake=0;particles=[];releaseAll();seedWorld();state='play';
  }catch(err){console.error('TIME LOOP:',err);errorMessage='Não foi possível carregar a sala '+(i+1)+'. Verifica a sua definição em levels.js.';state='error';}
}
function startSelect(){state='select';releaseAll();}
function startPlay(i){freshGame(i);}
function quitMenu(){state='menu';releaseAll();}
function restart(){if(state==='play'&&game)game.loopT=game.level.loopTime;}
function pause(){if(state==='play'){state='pause';releaseAll();}else if(state==='pause')state='play';}
window.addEventListener('keydown',function(e){
  if(window.AudioSys){try{AudioSys.unlock();if(save.opts.music)AudioSys.startMusic();}catch(err){}}
  if(e.repeat)return;var k=e.key;
  if(k==='ArrowLeft'||k==='a'||k==='A')held.left=true;
  if(k==='ArrowRight'||k==='d'||k==='D')held.right=true;
  if(k==='ArrowUp'||k==='w'||k==='W'||k===' '||k==='s'||k==='S'){if(!held.jump)jumpEdge=true;held.jump=true;e.preventDefault();}
  if(k==='r'||k==='R')restart();if(k==='p'||k==='P'||k==='Escape')pause();if(k==='Enter'&&state==='menu')startSelect();
});
window.addEventListener('keyup',function(e){var k=e.key;if(k==='ArrowLeft'||k==='a'||k==='A')held.left=false;if(k==='ArrowRight'||k==='d'||k==='D')held.right=false;if(k==='ArrowUp'||k==='w'||k==='W'||k===' '||k==='s'||k==='S')held.jump=false;});
function setItems(a){menuItems=a;}
function handleMenu(p){for(var i=0;i<menuItems.length;i++){var it=menuItems[i];if(hit(it,p)){it.fn();return;}}}
canvas.addEventListener('pointerdown',function(e){
  e.preventDefault();if(window.AudioSys){try{AudioSys.unlock();if(save.opts.music)AudioSys.startMusic();}catch(err){}}
  try{canvas.setPointerCapture(e.pointerId);}catch(err){}
  var p=point(e);
  if(state==='play'){for(var b in BTN)if(hit(BTN[b],p)){if(b==='pause'){pause();return;}if(b==='rst'){restart();return;}ptrBtn[e.pointerId]=b;if(b==='jump'&&!held.jump)jumpEdge=true;held[b]=true;return;}}
  else handleMenu(p);
},{passive:false});
function endPointer(e){var b=ptrBtn[e.pointerId];if(!b)return;delete ptrBtn[e.pointerId];var still=false;for(var k in ptrBtn)if(ptrBtn[k]===b)still=true;if(!still)held[b]=false;}
canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);canvas.addEventListener('lostpointercapture',endPointer);

/* UTILITÁRIOS GRÁFICOS */
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function round(x,y,w,h,r,c){if(w<=0||h<=0)return;r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();ctx.fillStyle=c;ctx.fill();}
function outline(x,y,w,h,r,c,l){if(w<=0||h<=0)return;r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();ctx.strokeStyle=c;ctx.lineWidth=l||1;ctx.stroke();}
function line(x,y,x2,y2,c,w){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=c;ctx.lineWidth=w||1;ctx.stroke();}
function circle(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
function ellipse(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
function gradient(x,y,w,h,stops,horiz){var g=horiz?ctx.createLinearGradient(x,y,x+w,y):ctx.createLinearGradient(x,y,x,y+h);for(var i=0;i<stops.length;i++)g.addColorStop(stops[i][0],stops[i][1]);return g;}
function glow(x,y,w,h,c,b){ctx.save();ctx.shadowColor=c;ctx.shadowBlur=b||12;rect(x,y,w,h,c);ctx.restore();}
function text(s,x,y,size,c,align){ctx.fillStyle=c;ctx.font='bold '+size+'px monospace';ctx.textAlign=align||'center';ctx.fillText(String(s),x,y);}
function panel(x,y,w,h,accent){
  round(x+4,y+5,w,h,8,'rgba(0,0,0,.42)');
  round(x,y,w,h,8,gradient(x,y,w,h,[[0,'#263b57'],[.12,'#172a43'],[.55,'#101d33'],[1,'#080e1d']]));
  outline(x+.5,y+.5,w-1,h-1,8,'rgba(159,218,255,.3)',1);
  rect(x+10,y+7,w-20,1,'rgba(255,255,255,.22)');
  if(accent){rect(x+9,y+2,w-18,2,accent);glow(x+9,y+2,w-18,2,accent,8);}
  for(var i=0;i<4;i++){circle(x+10+i*4,y+ h-9,1,'rgba(126,206,239,.5)');}
}
function burst(x,y,col,n,power){
  for(var i=0;i<n;i++){var a=Math.random()*Math.PI*2,v=(.4+Math.random())*(power||2);particles.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.35+Math.random()*.7,max:1.05,size:1+Math.random()*3,col:col});}
  if(particles.length>260)particles.splice(0,particles.length-260);
}
function updateFX(dt){
  for(var i=particles.length-1;i>=0;i--){var p=particles[i];p.x+=p.vx;p.y+=p.vy;p.vx*=.975;p.vy=p.vy*.975-.012;p.life-=dt;if(p.life<=0)particles.splice(i,1);}
  for(i=0;i<ambient.length;i++){var a=ambient[i];a.y-=a.v*dt;a.x+=Math.sin(time*1.2+a.p)*3*dt;if(a.y<-4){a.y=VH+4;a.x=(i*173+time*19)%VW;}}
  for(i=0;i<debris.length;i++){var d=debris[i];d.y+=d.v*dt;if(d.y>VH+10){d.y=-10;d.x=(i*211+time*13)%VW;}}
  shake=Math.max(0,shake-dt*20);
}
function drawParticles(){
  for(var i=0;i<ambient.length;i++){var a=ambient[i];ctx.globalAlpha=a.a*(.55+.45*Math.sin(time*2+a.p));circle(a.x,a.y,a.r,i%4===0?'#d2a7ff':'#8beaff');}
  ctx.globalAlpha=1;
  for(i=0;i<debris.length;i++){var d=debris[i];ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.r+time*.15);ctx.globalAlpha=.18;rect(-d.s/2,-d.s/2,d.s,d.s,'#8bdcff');ctx.restore();}
  for(i=0;i<particles.length;i++){var p=particles[i];ctx.save();ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.shadowColor=p.col;ctx.shadowBlur=9;circle(p.x,p.y,p.size,p.col);ctx.restore();}
  ctx.globalAlpha=1;
}
function drawStars(){
  for(var i=0;i<stars.length;i++){var s=stars[i];ctx.globalAlpha=.25+.45*(.5+.5*Math.sin(time*1.5+s.p));circle(s.x,s.y,s.r,'#b7dfff');}
  ctx.globalAlpha=1;
}

/* AMBIENTE: ESTAÇÃO ORBITAL */
function drawDistantCity(){
  for(var i=0;i<18;i++){
    var x=i*63-35,h=90+(i*79)%210,w=38+(i*19)%35,y=VH-h-18;
    rect(x,y,w,h,'#091426');rect(x+4,y+5,w-8,2,'#294866');
    rect(x+7,y+13,3,h-20,'rgba(59,134,176,.3)');
    for(var yy=y+18;yy<VH-28;yy+=17){if((i+Math.floor(yy/17))%3){ctx.globalAlpha=.22+.1*Math.sin(time+yy);rect(x+13,yy,5,7,i%2?'#4ce3ff':'#ad78ff');rect(x+23,yy,4,7,'#35658a');}}
    ctx.globalAlpha=1;
    if(i%3===0){line(x+w/2,y,x+w/2-5,y-18,'#3c7396',2);circle(x+w/2-5,y-19,2,'#60eaff');}
  }
}
function drawCeiling(){
  ctx.save();
  // Vigas e condutas em perspetiva.
  for(var i=0;i<8;i++){var x=i*145-45;line(x,0,x+45,62,'#29445f',7);line(x+45,62,x+130,62,'#203c57',7);line(x+48,66,x+126,66,'#52718b',1);}
  for(i=0;i<6;i++){var xx=i*190+25;round(xx,0,18,42,5,'#0d1d32');round(xx+4,0,10,37,3,'#1c3c59');glow(xx+5,37,8,2,i%2?'#a56aff':'#45dfff',9);}
  ctx.restore();
}
function drawFloorGrid(){
  ctx.save();ctx.globalAlpha=.15;
  for(var i=0;i<=24;i++)line(i*45,VH*.69,VW/2+(i*45-VW/2)*2.8,VH,'#5bbce9',1);
  for(i=0;i<9;i++){var y=VH*.72+i*i*3.7;line(0,y,VW,y,'#5bbce9',1);}
  ctx.restore();
  // Painéis de chão e pequenas luzes de orientação.
  for(i=0;i<15;i++){var x=i*68+12;rect(x,VH-13,42,2,'#203c59');glow(x+5,VH-9,4,2,i%2?'#52dfff':'#b26aff',5);}
}
function drawSideMachinery(){
  for(var side=0;side<2;side++){
    var x=side?VW-44:0;
    ctx.save();ctx.globalAlpha=.8;
    rect(x,100,44,VH-145,'#091629');rect(x+(side?0:39),100,5,VH-145,'#263e59');
    for(var i=0;i<7;i++){var y=118+i*55;round(x+7,y,29,34,4,'#142b43');outline(x+7,y,29,34,4,'#365b78',1);glow(x+12,y+7,18,2,i%2?'#a36aff':'#43dfff',7);rect(x+12,y+15,3,11,'#385e7c');rect(x+19,y+15,12,2,'#416c8a');}
    ctx.restore();
  }
}
function drawBackdrop(){
  rect(0,0,VW,VH,gradient(0,0,VW,VH,[[0,'#030713'],[.34,'#0b172b'],[.72,'#15152b'],[1,'#090d1c']]));
  drawStars();
  var neb=ctx.createRadialGradient(VW*.68,VH*.38,5,VW*.68,VH*.38,480);
  neb.addColorStop(0,'rgba(54,125,190,.25)');neb.addColorStop(.48,'rgba(107,52,157,.12)');neb.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=neb;ctx.fillRect(0,0,VW,VH);
  drawDistantCity();drawCeiling();drawSideMachinery();drawFloorGrid();
  // Hologramas técnicos laterais.
  ctx.save();ctx.globalAlpha=.2;
  for(var i=0;i<5;i++){var y=125+i*76;line(48,y,112,y,'#53dfff',1);line(48,y,48,y+25,'#53dfff',1);rect(53,y+6,25,2,'#53dfff');rect(53,y+12,42,1,'#9b70ff');circle(109,y,2,'#73efff');}
  ctx.restore();
  var fog=ctx.createLinearGradient(0,VH-135,0,VH);fog.addColorStop(0,'rgba(30,111,158,0)');fog.addColorStop(1,'rgba(30,111,158,.14)');rect(0,VH-135,VW,135,fog);
  drawParticles();
  var vign=ctx.createRadialGradient(VW/2,VH/2,170,VW/2,VH/2,680);vign.addColorStop(0,'rgba(0,0,0,0)');vign.addColorStop(1,'rgba(0,0,8,.65)');ctx.fillStyle=vign;ctx.fillRect(0,0,VW,VH);
}

/* PEÇAS DO CENÁRIO */
function drawTile(x,y){
  rect(x,y,TILE,TILE,gradient(x,y,TILE,TILE,[[0,'#657c91'],[.12,'#344e68'],[.55,'#1c3049'],[1,'#0b172b']]));
  rect(x,y,TILE,2,'#8ceaff');rect(x+2,y+4,TILE-4,1,'rgba(255,255,255,.3)');
  outline(x+3.5,y+5.5,TILE-7,TILE-9,2,'rgba(132,197,225,.3)',1);
  rect(x+6,y+11,7,2,'#52718c');rect(x+17,y+11,8,2,'#2d4863');
  for(var j=0;j<3;j++)rect(x+7+j*7,y+18,4,2,'rgba(102,194,225,.32)');
  circle(x+5,y+6,1.3,'#c4efff');circle(x+TILE-5,y+6,1.3,'#c4efff');
  rect(x+1,y+TILE-2,TILE-2,2,'#07101f');
}
function drawPlatform(o){
  round(o.x+2,o.y+5,o.w,o.h,5,'rgba(0,0,0,.45)');panel(o.x,o.y,o.w,o.h,'#4be4ff');
  rect(o.x+7,o.y+7,o.w-14,2,'#b5faff');
  for(var x=o.x+10;x<o.x+o.w-8;x+=25){rect(x,o.y+Math.max(9,o.h*.55),12,2,'#4b91b6');circle(x+6,o.y+o.h-3,1.5,'#8df8ff');}
  glow(o.x+8,o.y+o.h+2,o.w-16,1,'#4ce6ff',7);
}
function drawDoor(d){
  var open=game.groups&&game.groups[d.g]>0;
  if(open){ctx.save();ctx.globalAlpha=.18+.1*Math.sin(time*5);ctx.shadowColor='#45ffd0';ctx.shadowBlur=25;round(d.x,d.y,d.w,d.h,5,'#48ffd1');ctx.restore();for(var i=0;i<7;i++){var sy=d.y+(time*70+i*21)%Math.max(1,d.h);ctx.globalAlpha=.42;rect(d.x+4,sy,d.w-8,2,'#baffef');}ctx.globalAlpha=1;line(d.x,d.y,d.x,d.y+d.h,'#83ffe1',3);line(d.x+d.w,d.y,d.x+d.w,d.y+d.h,'#83ffe1',3);return;}
  panel(d.x,d.y,d.w,d.h,'#bd62ff');rect(d.x+4,d.y+5,3,d.h-10,'#b84dff');rect(d.x+d.w-7,d.y+5,3,d.h-10,'#b84dff');
  for(var y=d.y+11;y<d.y+d.h-5;y+=15){rect(d.x+10,y,d.w-20,2,'#563c79');rect(d.x+10,y+3,d.w-20,1,'rgba(218,160,255,.25)');}
  var scan=d.y+(time*52%Math.max(1,d.h));glow(d.x+6,scan,d.w-12,2,'#e6a0ff',9);circle(d.x+d.w/2,d.y+8,3,'#ffd1ff');
}
function drawPlate(p){
  var col=p.pressed?'#54ffd0':'#ffce61';ctx.save();ctx.shadowColor=col;ctx.shadowBlur=14;panel(p.x-3,p.y+3,p.w+6,8,null);round(p.x,p.y,p.w,p.pressed?4:7,3,col);ctx.restore();rect(p.x+4,p.y+1,p.w-8,1,'#fff2c0');
}
function drawSwitch(s){
  var active=game.groups&&game.groups[s.g]>0,col=active?'#51ffd1':'#a86aff';panel(s.x,s.y,s.w,s.h,col);round(s.x+5,s.y+5,s.w-10,s.h-10,4,active?'#176c61':'#392957');
  ctx.save();ctx.shadowColor=col;ctx.shadowBlur=18;circle(s.x+s.w/2,s.y+s.h/2,Math.min(s.w,s.h)*.22,col);ctx.restore();circle(s.x+s.w/2-2,s.y+s.h/2-2,2,'#fff');
  line(s.x+7,s.y+7,s.x+s.w-7,s.y+s.h-7,'rgba(255,255,255,.3)',1);
}
function drawLaser(lz){
  var off=game.groups&&game.groups[lz.g]>0;panel(lz.x-7,lz.y+lz.h/2-8,14,16,'#9bb6d5');panel(lz.x+lz.w-7,lz.y+lz.h/2-8,14,16,'#9bb6d5');
  if(!off){ctx.save();ctx.shadowColor='#ff315f';ctx.shadowBlur=20;rect(lz.x,lz.y,lz.w,lz.h,'#ff315f');ctx.restore();ctx.globalAlpha=.25;rect(lz.x-2,lz.y-3,lz.w+4,lz.h+6,'#ff315f');ctx.globalAlpha=1;rect(lz.x,lz.y,lz.w,lz.h,'#ffd4df');for(var i=0;i<3;i++){var px=lz.x+(time*150+i*53)%Math.max(1,lz.w);circle(px,lz.y+lz.h/2,2,'#fff');}}
  else{ctx.globalAlpha=.12;rect(lz.x,lz.y,lz.w,lz.h,'#ff315f');ctx.globalAlpha=1;}
}

/* EXPLORADOR: ARMADURA MODULAR */
function drawFigure(e,alpha,isPlayer){
  var w=e.w||22,h=e.h||30,moving=Math.abs(e.vx||0)>.3,ground=!!e.onGround;
  var speed=Math.min(1,Math.abs(e.vx||0)/3),walk=moving&&ground?Math.sin(time*15)*3.2*speed:0;
  var bob=moving&&ground?Math.abs(Math.sin(time*15))*1.2:(!ground?Math.sin(time*7)*.8:0);
  var facing=(e.vx||0)<-.1?-1:1;
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(e.x+w/2,e.y+h/2);ctx.scale(facing,1);ctx.translate(-w/2,-h/2+bob);
  // Sombra projetada e aura do fato.
  if(ground){ctx.globalAlpha*=.38;ellipse(w/2,h+2,w*.78,3,'#000');ctx.globalAlpha=alpha;}
  if(isPlayer){ctx.save();ctx.globalAlpha*=.22;ctx.shadowColor='#36eaff';ctx.shadowBlur=22;ellipse(w/2,h*.48,15,19,'#35bfff');ctx.restore();}
  // Mochila de suporte vital com dois depósitos.
  round(-5,8,7,17,2,'#101d31');outline(-5,8,7,17,2,'#8bbdd1',1);round(-4,10,5,5,1,'#254e6d');round(-4,17,5,6,1,'#183b59');
  glow(-3,11,3,2,'#65f4ff',7);circle(-1.5,21,1.3,'#d0fbff');
  // Pernas segmentadas, joelheiras e botas.
  var leg=ground?walk:0;
  round(3+leg,h-14,6,10,2,'#233c59');round(w-9-leg,h-14,6,10,2,'#233c59');
  outline(3+leg,h-14,6,10,2,'#79b9d1',.8);outline(w-9-leg,h-14,6,10,2,'#79b9d1',.8);
  round(4+leg,h-10,4,3,1,'#557e9b');round(w-8-leg,h-10,4,3,1,'#557e9b');
  circle(6+leg,h-9,1.2,'#9ef7ff');circle(w-6-leg,h-9,1.2,'#9ef7ff');
  round(1+leg,h-4,10,4,2,'#a8cbd7');round(w-11-leg,h-4,10,4,2,'#a8cbd7');
  rect(3+leg,h-2,6,1,'#e7fbff');rect(w-9-leg,h-2,6,1,'#e7fbff');
  // Ancas e cinto de ferramentas.
  round(2,h-17,w-4,5,2,'#172b45');rect(4,h-16,w-8,1,'#9ac7d8');round(w/2-3,h-16,6,3,1,'#e1bd68');
  // Tronco: colete em camadas.
  round(1,8,w-2,h-17,5,gradient(0,8,w,h-17,[[0,'#d8edf0'],[.2,'#648ca6'],[.55,'#294a68'],[1,'#101c31']]));
  outline(1.5,8.5,w-3,h-18,5,'rgba(225,250,255,.75)',1);
  // Placas peitorais laterais e ombreiras.
  round(-1,10,6,8,2,'#456b87');round(w-5,10,6,8,2,'#456b87');
  outline(-1,10,6,8,2,'#a7d9e8',.8);outline(w-5,10,6,8,2,'#a7d9e8',.8);
  // Braços articulados.
  var swing=moving&&ground?Math.sin(time*15+Math.PI)*2.5:0;
  ctx.save();ctx.translate(0,swing);
  round(-2,16,5,8,2,'#294966');round(w-3,16,5,8,2,'#294966');
  circle(0,23,2,'#80cde4');circle(w,23,2,'#80cde4');
  round(-1,24,4,4,1,'#9fc9d5');round(w-3,24,4,4,1,'#9fc9d5');
  rect(0,25,2,1,'#e8ffff');rect(w-2,25,2,1,'#e8ffff');
  ctx.restore();
  // Painel do peito e núcleo de energia.
  round(4,12,w-8,10,2,'#102b46');outline(4,12,w-8,10,2,'#76bdd8',.8);
  round(6,13,w-12,2,1,'#416d8a');round(6,19,w-12,1,1,'#416d8a');
  ctx.save();ctx.shadowColor=isPlayer?'#63fff0':'#b8ffff';ctx.shadowBlur=15;circle(w/2,17,3.2,isPlayer?'#79fff0':'#b4ffff');ctx.restore();
  circle(w/2,17,1.2,'#fff');rect(6,15,2,1,'#c6f7ff');rect(w-8,15,2,1,'#c6f7ff');
  // Capacete fechado com aro e viseira panorâmica.
  round(1,-4,w-2,17,6,gradient(0,-4,w,17,[[0,'#f8ffff'],[.25,'#b6dce9'],[.65,'#527d9f'],[1,'#1a2c46']]));
  outline(1.5,-3.5,w-3,16,5,'rgba(255,255,255,.85)',1);
  round(3,1,w-6,8,3,'#061322');round(4,2,w-8,2,2,isPlayer?'#75fff2':'#c3ffff');
  ctx.save();ctx.globalAlpha=.65;line(5,6,w-6,6,'#7bdcff',1);ctx.restore();
  // Reflexo de vidro, respirador e sensores.
  ctx.save();ctx.globalAlpha=.55;line(5,1,9,3,'#fff',1);line(7,0,12,2,'#fff',.7);ctx.restore();
  round(w/2-3,10,6,2,1,'#263f59');circle(w/2,11,1,'#8cfaff');
  // Antena curta, luzes de ombro e marca de equipa.
  line(w-5,-3,w-2,-8,'#a5eaff',1.3);circle(w-2,-8,1.8,'#6ffaff');
  circle(2,11,1.3,'#75faff');circle(w-2,11,1.3,'#75faff');
  rect(w-5,10,3,3,isPlayer?'#ffb45c':'#67eaff');
  // Propulsor quando está no ar.
  if(!ground){ctx.save();ctx.globalAlpha=.85;ctx.shadowColor='#51eaff';ctx.shadowBlur=12;ctx.beginPath();ctx.moveTo(2,h-1);ctx.lineTo(5,h+5+Math.sin(time*30)*2);ctx.lineTo(8,h-1);ctx.closePath();ctx.fillStyle='#55eaff';ctx.fill();ctx.restore();}
  ctx.restore();
}
function drawGhost(gh){
  var e=gh.ent;drawFigure(e,.43,false);ctx.save();ctx.globalAlpha=.27;ctx.setLineDash([3,4]);outline(e.x-4,e.y-5,e.w+8,e.h+10,7,'#8cffff',1.4);ctx.setLineDash([]);
  for(var i=0;i<3;i++){var a=time*1.5+i*2.1;circle(e.x+e.w/2+Math.cos(a)*17,e.y+e.h/2+Math.sin(a)*13,1.4,'#9affff');}ctx.restore();
}
function drawKey(k){
  var x=k.x+12,y=k.y+10+Math.sin(time*4)*4;ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(time*2)*.16);ctx.shadowColor='#ffd96a';ctx.shadowBlur=20;
  ctx.strokeStyle='#ffe27a';ctx.lineWidth=4;ctx.beginPath();ctx.arc(-5,0,6,0,Math.PI*2);ctx.stroke();rect(0,-2,16,4,'#ffe27a');rect(10,1,4,5,'#ffe27a');rect(15,-2,3,4,'#fff2a1');ctx.restore();
  for(var i=0;i<3;i++){var a=time*2+i*Math.PI*2/3;circle(x+Math.cos(a)*18,y+Math.sin(a)*12,1.5,'#ffe27a');}
}
function drawOrb(o){
  var x=o.x+8,y=o.y+8+Math.sin(time*4+o.x)*3;ctx.save();ctx.translate(x,y);ctx.rotate(time*.9);ctx.shadowColor='#b66aff';ctx.shadowBlur=20;
  ctx.fillStyle=gradient(-8,-9,16,18,[[0,'#f0d7ff'],[.4,'#b77aff'],[1,'#6535a8']]);ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(7,-3);ctx.lineTo(6,5);ctx.lineTo(0,9);ctx.lineTo(-6,5);ctx.lineTo(-7,-3);ctx.closePath();ctx.fill();ctx.strokeStyle='#f0d8ff';ctx.lineWidth=1;ctx.stroke();rect(-2,-5,2,6,'#fff');ctx.restore();
  ctx.save();ctx.globalAlpha=.2;ctx.strokeStyle='#c38aff';ctx.beginPath();ctx.ellipse(x,y,14,5,time*.6,0,Math.PI*2);ctx.stroke();ctx.restore();
}
function drawExit(ex,locked){
  var col=locked?'#ff587b':'#55ffd1',pulse=.75+Math.sin(time*4)*.2;panel(ex.x-8,ex.y-6,ex.w+16,ex.h+12,col);
  ctx.save();ctx.shadowColor=col;ctx.shadowBlur=25;ctx.globalAlpha=pulse;round(ex.x-3,ex.y-3,ex.w+6,ex.h+6,10,locked?'#61243f':'#126c63');ctx.restore();
  round(ex.x,ex.y,ex.w,ex.h,8,'#081528');ctx.save();ctx.shadowColor=col;ctx.shadowBlur=18;outline(ex.x+4,ex.y+4,ex.w-8,ex.h-8,7,col,3);ctx.restore();
  round(ex.x+8,ex.y+8,ex.w-16,ex.h-16,5,gradient(ex.x+8,ex.y+8,ex.w-16,ex.h-16,[[0,'rgba(40,255,210,.02)'],[.5,locked?'rgba(255,60,100,.42)':'rgba(50,255,210,.42)'],[1,'rgba(40,255,210,.02)']],true));
  ctx.save();ctx.globalAlpha=.55;for(var i=0;i<5;i++){var yy=ex.y+10+(time*42+i*13)%Math.max(1,ex.h-20);rect(ex.x+11,yy,ex.w-22,1,col);}ctx.restore();
  ctx.save();ctx.translate(ex.x+ex.w/2,ex.y+ex.h/2);ctx.rotate(time*.7);ctx.globalAlpha=.65;ctx.strokeStyle=col;ctx.beginPath();ctx.ellipse(0,0,ex.w*.25,ex.h*.36,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  text(locked?'×':'➜',ex.x+ex.w/2,ex.y+ex.h/2+9,25,col);
}

/* SALA E HUD */
function drawLevel(){
  var L=game.level;drawBackdrop();
  for(var r=0;r<Core.H;r++)for(var c=0;c<Core.W;c++)if(L.grid[r]&&L.grid[r][c]===1)drawTile(c*TILE,r*TILE);
  (L.oneways||[]).forEach(drawPlatform);
  (L.movers||[]).forEach(function(m){drawPlatform(m);glow(m.x+8,m.y+3,Math.max(5,m.w-16),2,'#76efff',8);});
  (L.doors||[]).forEach(drawDoor);(L.plates||[]).forEach(drawPlate);(L.switches||[]).forEach(drawSwitch);(L.lasers||[]).forEach(drawLaser);
  if(L.key&&!L.key.got)drawKey(L.key);(L.orbs||[]).forEach(function(o){if(!o.got)drawOrb(o);});
  if(L.exit)drawExit(L.exit,L.hasKey&&!game.keyGot);
  (game.ghosts||[]).forEach(drawGhost);if(game.player)drawFigure(game.player,1,true);
  if(game.player&&Math.abs(game.player.vx)>2){var p=game.player;ctx.save();ctx.globalAlpha=.4;for(var t=0;t<3;t++)glow(p.x-(p.vx>0?8+t*7:-p.w+8+t*7),p.y+10+t*6,7,2,t%2?'#9b76ff':'#53eaff',7);ctx.restore();}
  if(ring){ctx.save();ctx.globalAlpha=Math.max(0,1-ring.t/.9);ctx.strokeStyle='#62f3ff';ctx.lineWidth=4;ctx.shadowColor='#62f3ff';ctx.shadowBlur=20;ctx.beginPath();ctx.arc(ring.x,ring.y,ring.t*430,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(ring.x,ring.y,ring.t*310,0,Math.PI*2);ctx.stroke();ctx.restore();}
  drawParticles();if(flash>0){ctx.globalAlpha=flash*.3;rect(0,0,VW,VH,flashCol);ctx.globalAlpha=1;}
  drawHUD();drawTouch();
}
function drawHUD(){
  var L=game.level,g=GUIDES[levelIdx]||['OBJETIVO',L.hint||'Explora a instalação.'];
  rect(0,0,VW,48,gradient(0,0,VW,48,[[0,'rgba(3,8,22,.99)'],[1,'rgba(13,25,48,.97)']]));rect(0,46,VW,2,'#39dfff');glow(0,46,VW,1,'#39dfff',8);
  text('N E B U L A  //  TEMPORAL LAB',14,16,9,'#65eaff','left');text('SALA '+String(levelIdx+1).padStart(2,'0'),14,36,17,'#effaff','left');
  text(L.name||'INSTALAÇÃO',130,32,12,'#a9c5df','left');
  var pct=Math.max(0,1-game.loopT/L.loopTime),bx=VW/2-135;text('CONTAGEM DO CICLO',VW/2,11,9,'#8da9c9');
  round(bx-3,16,276,12,6,'#081327');round(bx,19,270,6,3,'#1d3453');round(bx,19,270*pct,6,3,pct<.25?'#ff456b':'#46e5ff');
  for(var ti=1;ti<10;ti++)rect(bx+27*ti,17,1,10,'rgba(220,245,255,.25)');
  text(game.loopT.toFixed(1)+'s',VW/2,41,12,pct<.25?'#ff8297':'#dffaff');
  var hx=VW-210;text('ECOS '+(game.ghosts||[]).length,hx,29,12,'#65eaff');text('CÉLULAS '+game.orbsGot+'/'+(L.orbs||[]).length,hx+94,29,11,'#c79aff');
  if(L.hasKey)text(game.keyGot?'CHAVE ✓':'CHAVE —',hx-90,43,9,game.keyGot?'#63ffd0':'#ff8297');
  panel(105,55,VW-210,53,'#42dfff');rect(119,65,3,33,'#5ceaff');text(g[0],VW/2,76,15,'#8cf1ff');text(g[1],VW/2,96,12,'#d7e8f7');
  round(BTN.pause.x,BTN.pause.y,BTN.pause.w,BTN.pause.h,7,'#142d4b');outline(BTN.pause.x,BTN.pause.y,BTN.pause.w,BTN.pause.h,7,'#65eaff',1);text('Ⅱ',BTN.pause.x+28,BTN.pause.y+27,18,'#e9fcff');
}
function drawTouch(){
  if(!('ontouchstart'in window)&&!navigator.maxTouchPoints)return;
  function b(name,label,col){var q=BTN[name],active=held[name];ctx.save();ctx.globalAlpha=active?.82:.4;ctx.shadowColor=col;ctx.shadowBlur=active?17:6;round(q.x,q.y,q.w,q.h,19,active?'#286b86':'#132943');ctx.restore();outline(q.x+1,q.y+1,q.w-2,q.h-2,18,col,2);ctx.save();ctx.globalAlpha=.22;circle(q.x+q.w/2,q.y+q.h/2,24,col);ctx.restore();text(label,q.x+q.w/2,q.y+q.h/2+9,28,'#eaffff');}
  b('left','◀','#68dfff');b('right','▶','#68dfff');b('jump','↑','#64ffd0');
  ctx.save();ctx.globalAlpha=.48;round(BTN.rst.x,BTN.rst.y,BTN.rst.w,BTN.rst.h,12,'#302b4d');ctx.restore();outline(BTN.rst.x,BTN.rst.y,BTN.rst.w,BTN.rst.h,12,'#ffd36b',1.5);text('↻',BTN.rst.x+35,BTN.rst.y+46,27,'#ffd36b');
}

/* MENUS */
function drawMenuBG(){
  drawBackdrop();ctx.save();ctx.translate(VW*.72,VH*.51);
  for(var i=0;i<6;i++){ctx.save();ctx.rotate(time*(i%2?.08:-.045)+i*.25);ctx.globalAlpha=.12+i*.025;ctx.strokeStyle=i%2?'#b66aff':'#4beaff';ctx.lineWidth=i===0?3:1.5;ctx.beginPath();ctx.ellipse(0,0,110+i*34,155+i*24,0,0,Math.PI*2);ctx.stroke();for(var j=0;j<8;j++){var a=j*Math.PI/4;circle(Math.cos(a)*(110+i*34),Math.sin(a)*(155+i*24),2.5,i%2?'#bd85ff':'#69efff');}ctx.restore();}
  ctx.restore();
  // Janela holográfica com coordenadas da estação.
  ctx.save();ctx.globalAlpha=.25;outline(530,115,365,245,5,'#4bdfff',1);for(i=0;i<8;i++){rect(550,140+i*24,100+(i*37)%180,2,i%2?'#4bdfff':'#a16aff');}text('ORBITAL SECTOR 07',710,105,10,'#70eaff');ctx.restore();
}
function drawLogo(){
  ctx.save();ctx.textAlign='left';ctx.font='bold 62px monospace';ctx.shadowColor='#36dfff';ctx.shadowBlur=28;ctx.fillStyle='#e6fbff';ctx.fillText('TIME',70,164);ctx.shadowColor='#a75bff';ctx.shadowBlur=26;ctx.fillStyle='#cba5ff';ctx.fillText('LOOP',70,226);ctx.restore();
  glow(72,240,240,3,'#52eaff',13);text('A REALIDADE É APENAS MAIS UM CICLO',72,270,11,'#9cb9d7','left');text('PROJETO TEMPORAL  //  TERMINAL 07',72,294,9,'#54dfff','left');
  for(var i=0;i<12;i++)rect(72+i*20,306,12,2,i<Math.floor((Math.sin(time*2)+1)*5+2)?'#5aeaff':'#20344e');
}
function button(label,x,y,w,h,fn,disabled){
  round(x+2,y+4,w,h,8,'rgba(0,0,0,.38)');ctx.save();if(!disabled){ctx.shadowColor='#3edfff';ctx.shadowBlur=15;}round(x,y,w,h,8,gradient(x,y,w,h,disabled?[[0,'#263047'],[1,'#101a2b']]:[[0,'#27496b'],[.18,'#1b3555'],[1,'#0b172b']]));ctx.restore();
  outline(x+.5,y+.5,w-1,h-1,8,disabled?'#35445c':'#58dfff',1.4);rect(x+8,y+4,w-16,2,disabled?'#43516a':'#77edff');rect(x+10,y+10,2,h-20,disabled?'#46516a':'#4ac9ed');rect(x+w-12,y+10,2,h-20,disabled?'#46516a':'#4ac9ed');
  text(label,x+w/2,y+h/2+7,17,disabled?'#68758a':'#e7faff');if(!disabled)menuItems.push({x:x,y:y,w:w,h:h,fn:fn});
}
function heading(t,sub){text(t,VW/2,78,30,'#e5faff');glow(VW/2-120,91,240,2,'#4fe4ff',10);if(sub)text(sub,VW/2,116,11,'#92b4d1');}
function render(){
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.setTransform(SCALE,0,0,SCALE,0,0);
  if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  setItems([]);
  if(state==='play'||state==='pause'||state==='win')drawLevel();
  if(state==='menu'){
    drawMenuBG();drawLogo();
    // Nave de transporte com motores e luzes.
    ctx.save();ctx.globalAlpha=.78;ctx.translate(700,350);ctx.fillStyle='#142d4b';ctx.beginPath();ctx.moveTo(-115,23);ctx.lineTo(-44,-9);ctx.lineTo(67,-2);ctx.lineTo(125,27);ctx.lineTo(45,48);ctx.lineTo(-76,43);ctx.closePath();ctx.fill();outline(-115,7,240,42,13,'#4a8bb0',1);
    glow(-15,34,53,4,'#55eaff',14);glow(75,27,19,3,'#b36aff',12);ctx.restore();
    panel(55,335,350,230,'#4beaff');text('ACESSO AO SISTEMA',78,366,10,'#70eaff','left');
    button('INICIAR MISSÃO',82,390,295,48,startSelect,false);
    button('CONTINUAR  //  SALA '+Math.min(save.unlocked,LEVELS.length),82,450,295,42,function(){startPlay(Math.min(save.unlocked,LEVELS.length)-1);},save.unlocked<=1);
    button('OPÇÕES',82,503,140,42,function(){state='options';},false);button('CRÉDITOS',237,503,140,42,function(){state='credits';},false);
    text('NEBULA BUILD 03.0  •  TEMPORAL DIVISION',VW-18,VH-13,9,'#6787a8','right');
  }else if(state==='select'){
    drawMenuBG();heading('SELECIONA UMA SALA','INSTALAÇÃO TEMPORAL  //  ACESSO: '+Math.min(save.unlocked,LEVELS.length)+' / '+LEVELS.length);
    for(var i=0;i<LEVELS.length;i++){var cx=90+(i%5)*170,cy=145+Math.floor(i/5)*91,locked=i+1>save.unlocked;(function(idx,lock,x,y){panel(x-5,y-5,140,78,lock?'#34445c':'#42dfff');button(lock?'BLOQUEADA':'SALA '+String(idx+1).padStart(2,'0'),x,y,130,68,function(){if(!lock)startPlay(idx);},lock);})(i,locked,cx,cy);}
    button('VOLTAR',22,VH-65,145,45,quitMenu,false);
  }else if(state==='options'){
    drawMenuBG();heading('CONFIGURAÇÕES','PREFERÊNCIAS DO SISTEMA');panel(VW/2-205,160,410,265,'#4beaff');
    button('EFEITOS SONOROS: '+(save.opts.sound?'ON':'OFF'),VW/2-150,190,300,52,function(){save.opts.sound=!save.opts.sound;persist();},false);
    button('MÚSICA: '+(save.opts.music?'ON':'OFF'),VW/2-150,258,300,52,function(){save.opts.music=!save.opts.music;persist();if(window.AudioSys){try{if(save.opts.music)AudioSys.startMusic();else AudioSys.stopMusic();}catch(e){}}},false);
    button('REINICIAR PROGRESSO',VW/2-150,326,300,52,function(){save.unlocked=1;persist();},false);button('VOLTAR',VW/2-150,435,300,50,quitMenu,false);
  }else if(state==='credits'){
    drawMenuBG();heading('CRÉDITOS','TEMPORAL DIVISION // PROJETO 07');panel(VW/2-260,155,520,250,'#a66aff');
    text('TIME LOOP',VW/2,215,29,'#80edff');text('Um jogo de plataformas e puzzles temporais',VW/2,260,15,'#d1e4f7');text('Desenvolvido em JavaScript e Canvas 2D',VW/2,294,13,'#93b4d3');text('Arte procedural • Ecos • Viagem no tempo',VW/2,326,12,'#bca2e8');text('Obrigado por explorares o ciclo.',VW/2,365,16,'#70ffd0');button('VOLTAR',VW/2-150,445,300,50,quitMenu,false);
  }else if(state==='pause'){
    rect(0,0,VW,VH,'rgba(2,5,17,.83)');panel(VW/2-205,125,410,340,'#4beaff');heading('SISTEMA EM PAUSA','A SIMULAÇÃO FOI SUSPENSA');
    button('RETOMAR',VW/2-145,210,290,52,pause,false);button('REINICIAR SALA',VW/2-145,278,290,52,function(){freshGame(levelIdx);},false);button('ABANDONAR MISSÃO',VW/2-145,346,290,52,quitMenu,false);
  }else if(state==='win'){
    rect(0,0,VW,VH,'rgba(2,10,23,.84)');panel(VW/2-260,105,520,380,'#55ffd0');heading('SALA CONCLUÍDA','SINCRONIZAÇÃO TEMPORAL ESTÁVEL');
    text('SALA '+(levelIdx+1)+'  //  '+game.level.name,VW/2,180,15,'#dffaff');
    text('CICLOS: '+stats.loops+'     ECOS: '+game.ghosts.length+'     CÉLULAS: '+game.orbsGot+'/'+game.level.orbs.length,VW/2,215,13,'#b7d4e9');
    if(levelIdx+1<LEVELS.length)button('PRÓXIMA SALA',VW/2-145,270,290,52,function(){startPlay(levelIdx+1);},false);else text('ESCAPASTE DA INSTALAÇÃO!',VW/2,300,20,'#ffd66b');
    button('REPETIR SALA',VW/2-145,340,290,48,function(){freshGame(levelIdx);},false);button('MENU PRINCIPAL',VW/2-145,400,290,48,quitMenu,false);
  }else if(state==='error'){
    drawMenuBG();panel(VW/2-300,150,600,245,'#ff5577');heading('FALHA DE SINCRONIZAÇÃO','O MOTOR NÃO CONSEGUIU INICIAR A SALA');
    text(errorMessage,VW/2,245,13,'#ffd9e2');text('O progresso anterior foi preservado.',VW/2,280,12,'#a9c6df');
    button('VOLTAR À SELEÇÃO',VW/2-150,320,300,50,startSelect,false);button('MENU PRINCIPAL',VW/2-150,380,300,45,quitMenu,false);
  }
  ctx.setTransform(1,0,0,1,0,0);
}

/* LOOP PRINCIPAL */
function frame(now){
  requestAnimationFrame(frame);if(!last)last=now;var dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;updateFX(dt);
  if(state==='play'&&game){
    acc+=dt;
    while(acc>=Core.TICK){
      acc-=Core.TICK;var input={left:held.left,right:held.right,jumpHeld:held.jump,jumpPressed:jumpEdge};jumpEdge=false;
      var ev=Core.stepGame(game,input)||{};
      if(ev.keyGot){sfx('key');burst(game.player.x+10,game.player.y+10,'#ffe27a',25,3);}
      if(ev.died){sfx('death');flash=1;flashCol='#ff335f';shake=8;burst(game.player.x+10,game.player.y+14,'#ff456b',30,4);}
      if(ev.loopReset){sfx('reset');flash=1;flashCol='#55eaff';ring={x:game.level.spawn.x+10,y:game.level.spawn.y+14,t:0};stats.loops=game.loopIndex;burst(ring.x,ring.y,'#55eaff',38,4);}
      if(ev.win){sfx('win');state='win';releaseAll();save.unlocked=Math.max(save.unlocked,Math.min(LEVELS.length,levelIdx+2));persist();}
    }
  }
  if(flash>0)flash=Math.max(0,flash-dt*2.2);if(ring){ring.t+=dt;if(ring.t>.9)ring=null;}render();
}
seedWorld();requestAnimationFrame(frame);
})();
