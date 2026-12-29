/* TIME LOOP - main.js
   THE SUNKEN WORLD / ALIEN RUINS EDITION
   Universo visual renovado: planeta colossal, ruinas alienigenas,
   explorador de expedicao, pedra vulcanica e energia ancestral.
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
  round(x+4,y+6,w,h,10,'rgba(0,0,0,.48)');
  round(x,y,w,h,10,gradient(x,y,w,h,[[0,'#55404d'],[.16,'#342b40'],[.58,'#242337'],[1,'#151927']]));
  outline(x+.5,y+.5,w-1,h-1,10,'rgba(230,177,143,.42)',1);
  rect(x+12,y+8,w-24,1,'rgba(255,238,216,.2)');
  if(accent){rect(x+10,y+2,w-20,2,accent);glow(x+10,y+2,w-20,2,accent,9);}
  for(var i=0;i<4;i++){circle(x+12+i*5,y+h-10,1,'rgba(225,169,135,.62)');}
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
  // NOVA IDENTIDADE: ruínas alienígenas suspensas sobre um planeta colossal.
  rect(0,0,VW,VH,gradient(0,0,VW,VH,[[0,'#080b19'],[.38,'#17152b'],[.72,'#382039'],[1,'#090d18']]));
  var px=VW*.73,py=VH*.37;
  var sky=ctx.createRadialGradient(px,py,15,px,py,330);sky.addColorStop(0,'rgba(255,185,112,.30)');sky.addColorStop(.35,'rgba(171,93,126,.19)');sky.addColorStop(1,'rgba(10,12,30,0)');ctx.fillStyle=sky;ctx.fillRect(0,0,VW,VH);
  ctx.save();ctx.shadowColor='#f6a66f';ctx.shadowBlur=38;circle(px,py,118,'#b66f72');ctx.restore();
  circle(px-27,py-22,105,'rgba(238,171,139,.12)');
  ctx.save();ctx.globalAlpha=.38;ctx.strokeStyle='#e5a47f';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(px,py+18,158,38,-.16,0,Math.PI*2);ctx.stroke();ctx.restore();
  // Torres colossais em silhueta e pontes suspensas.
  for(var i=0;i<13;i++){var x=(i*91+17)%VW,h=95+(i*47)%190,w=24+(i*13)%43;rect(x,VH-112-h,w,h,'#101526');rect(x+5,VH-112-h+12,3,h-20,'rgba(235,143,105,.26)');for(var q=0;q<4;q++)rect(x+9+q*7,VH-112-h+25+(q%2)*12,3,2,'rgba(255,187,124,.48)');}
  ctx.save();ctx.globalAlpha=.32;line(0,VH-150,VW,VH-150,'#d58b77',2);line(0,VH-145,VW,VH-145,'#6e536c',5);ctx.restore();
  // Arcos monolíticos laterais.
  for(i=0;i<4;i++){ctx.save();ctx.globalAlpha=.18-i*.025;ctx.strokeStyle=i%2?'#e1a16e':'#8bd7d1';ctx.lineWidth=5-i;ctx.beginPath();ctx.arc(i%2?70:VW-65,VH-90,95+i*28,Math.PI,Math.PI*1.83);ctx.stroke();ctx.restore();}
  for(i=0;i<stars.length;i++){var st=stars[i],a=.35+.55*(.5+.5*Math.sin(time*1.4+st.p));circle(st.x,st.y,st.r,'rgba(255,225,199,'+a+')');}
  for(i=0;i<ambient.length;i++){var am=ambient[i];circle(am.x+Math.sin(time+am.p)*5,am.y+Math.cos(time*.7+am.p)*4,am.r,'rgba(255,177,128,'+(am.a*.8)+')');}
  // Neblina junto ao solo e vinheta cinematográfica.
  var fog=ctx.createLinearGradient(0,VH-190,0,VH);fog.addColorStop(0,'rgba(211,116,111,0)');fog.addColorStop(1,'rgba(211,116,111,.19)');rect(0,VH-190,VW,190,fog);
  drawParticles();var v=ctx.createRadialGradient(VW/2,VH/2,170,VW/2,VH/2,650);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.62)');ctx.fillStyle=v;ctx.fillRect(0,0,VW,VH);
}

/* PEÇAS DO CENÁRIO */
function drawTile(x,y){
  // Blocos de basalto alienígena com nervuras minerais e veios de luz âmbar.
  rect(x,y,TILE,TILE,gradient(x,y,TILE,TILE,[[0,'#777080'],[.18,'#454354'],[.62,'#252638'],[1,'#111522']]));
  ctx.save();ctx.globalAlpha=.75;ctx.beginPath();ctx.moveTo(x,y+5);ctx.lineTo(x+7,y);ctx.lineTo(x+TILE-3,y+2);ctx.lineTo(x+TILE,y+8);ctx.closePath();ctx.fillStyle='#a88b83';ctx.fill();ctx.restore();
  outline(x+2,y+4,TILE-4,TILE-7,3,'rgba(235,190,157,.32)',1);line(x+5,y+13,x+TILE-7,y+13,'rgba(12,13,25,.8)',2);
  line(x+7,y+19,x+14,y+16,'#d69a72',1);line(x+14,y+16,x+19,y+23,'#d69a72',1);line(x+19,y+23,x+26,y+18,'#d69a72',1);
  circle(x+5,y+6,1.5,'#f3c49a');circle(x+TILE-5,y+6,1.5,'#f3c49a');rect(x+1,y+TILE-3,TILE-2,3,'#090e19');
}
function drawPlatform(o){
  ctx.save();ctx.shadowColor='#e39a72';ctx.shadowBlur=12;round(o.x+2,o.y+5,o.w,o.h,4,'rgba(0,0,0,.55)');ctx.restore();
  rect(o.x,o.y,o.w,o.h,gradient(o.x,o.y,o.w,o.h,[[0,'#c4a18c'],[.2,'#65566a'],[1,'#25263b']]));
  outline(o.x,o.y,o.w,o.h,4,'#e5b18c',1);rect(o.x+4,o.y+3,o.w-8,2,'#f0c5a0');
  for(var xx=o.x+9;xx<o.x+o.w-7;xx+=22){line(xx,o.y+7,xx+7,o.y+o.h-3,'rgba(14,18,31,.7)',2);circle(xx+3,o.y+o.h-3,1.4,'#e8aa7e');}
  glow(o.x+8,o.y+o.h+2,Math.max(4,o.w-16),1,'#d58b70',7);
}
function drawDoor(d){
  var open=game.groups&&game.groups[d.g]>0;
  if(open){ctx.save();ctx.globalAlpha=.2+.12*Math.sin(time*4);ctx.shadowColor='#8df0d0';ctx.shadowBlur=25;round(d.x,d.y,d.w,d.h,8,'#75d9bd');ctx.restore();for(var i=0;i<6;i++){var yy=d.y+(time*55+i*23)%Math.max(1,d.h);line(d.x+5,yy,d.x+d.w-5,yy,'#c7ffe9',1);}return;}
  round(d.x,d.y,d.w,d.h,7,'#292438');outline(d.x,d.y,d.w,d.h,7,'#d59a79',3);rect(d.x+5,d.y+5,4,d.h-10,'#8e6471');rect(d.x+d.w-9,d.y+5,4,d.h-10,'#8e6471');
  for(var y=d.y+12;y<d.y+d.h-8;y+=17){line(d.x+12,y,d.x+d.w-12,y,'#b27b72',2);circle(d.x+d.w/2,y+3,2,'#f2bd8c');}
  var scan=d.y+(time*42%Math.max(1,d.h));glow(d.x+8,scan,d.w-16,2,'#f0b17d',10);
}
function drawPlate(p){var c=p.pressed?'#8df0ce':'#d99b76';ctx.save();ctx.shadowColor=c;ctx.shadowBlur=15;round(p.x-3,p.y+3,p.w+6,8,3,'#262437');round(p.x,p.y,p.w,p.pressed?4:7,2,c);ctx.restore();line(p.x+4,p.y+2,p.x+p.w-4,p.y+2,'#fff0d6',1);}
function drawSwitch(s){var on=game.groups&&game.groups[s.g]>0,c=on?'#8df0ce':'#d58d76';round(s.x,s.y,s.w,s.h,6,'#28263b');outline(s.x,s.y,s.w,s.h,6,'#d4a18a',2);round(s.x+5,s.y+5,s.w-10,s.h-10,4,on?'#27594f':'#493344');ctx.save();ctx.shadowColor=c;ctx.shadowBlur=18;circle(s.x+s.w/2,s.y+s.h/2,Math.min(s.w,s.h)*.23,c);ctx.restore();circle(s.x+s.w/2-2,s.y+s.h/2-2,2,'#fff4df');}
function drawLaser(lz){var off=game.groups&&game.groups[lz.g]>0;round(lz.x-7,lz.y+lz.h/2-8,14,16,4,'#8b7882');round(lz.x+lz.w-7,lz.y+lz.h/2-8,14,16,4,'#8b7882');if(!off){ctx.save();ctx.shadowColor='#ff6b66';ctx.shadowBlur=20;rect(lz.x,lz.y,lz.w,lz.h,'#ff6b66');ctx.restore();ctx.globalAlpha=.28;rect(lz.x-2,lz.y-3,lz.w+4,lz.h+6,'#ff6b66');ctx.globalAlpha=1;line(lz.x,lz.y+lz.h/2,lz.x+lz.w,lz.y+lz.h/2,'#fff0d9',1);}else{ctx.globalAlpha=.12;rect(lz.x,lz.y,lz.w,lz.h,'#ff6b66');ctx.globalAlpha=1;}}

/* EXPLORADOR: ARMADURA MODULAR */
function drawFigure(e,alpha,isPlayer){
  var w=e.w||22,h=e.h||30,moving=Math.abs(e.vx||0)>.3,ground=!!e.onGround,speed=Math.min(1,Math.abs(e.vx||0)/3),step=moving&&ground?Math.sin(time*15)*3*speed:0,bob=moving&&ground?Math.abs(Math.sin(time*15))*1.2:(!ground?Math.sin(time*7):0),face=(e.vx||0)<-.1?-1:1;
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(e.x+w/2,e.y+h/2);ctx.scale(face,1);ctx.translate(-w/2,-h/2+bob);
  if(ground){ctx.globalAlpha*=.35;ellipse(w/2,h+3,w*.8,3,'#000');ctx.globalAlpha=alpha;}
  // Mochila vertical com duas turbinas e escape de plasma.
  round(-7,7,9,19,3,'#302b40');outline(-7,7,9,19,3,'#d5a58b',1);round(-5,10,5,5,2,'#806174');round(-5,18,5,5,2,'#5d506a');circle(-2,12,1.5,'#ffc28c');circle(-2,21,1.5,'#ffc28c');
  // Pernas articuladas e botas pesadas.
  var leg=ground?step:0;round(3+leg,h-14,7,11,3,'#4e465c');round(w-10-leg,h-14,7,11,3,'#4e465c');outline(3+leg,h-14,7,11,3,'#c49b8a',1);outline(w-10-leg,h-14,7,11,3,'#c49b8a',1);
  round(1+leg,h-5,11,5,2,'#c1a08e');round(w-12-leg,h-5,11,5,2,'#c1a08e');line(3+leg,h-2,9+leg,h-2,'#fff0d8',1);line(w-10-leg,h-2,w-4-leg,h-2,'#fff0d8',1);
  // Corpo em armadura de explorador, silhueta mais larga e orgânica.
  round(1,7,w-2,h-17,6,gradient(0,7,w,h-17,[[0,'#e5c4a7'],[.25,'#9b7883'],[.65,'#51465f'],[1,'#28263d']]));outline(1,7,w-2,h-17,6,'#f0c7a2',1);
  round(-2,9,7,9,3,'#c39a88');round(w-5,9,7,9,3,'#c39a88');outline(-2,9,7,9,3,'#f2d0ad',1);outline(w-5,9,7,9,3,'#f2d0ad',1);
  var swing=moving&&ground?Math.sin(time*15+Math.PI)*2.5:0;round(-2,16+swing,5,9,2,'#65536b');round(w-3,16-swing,5,9,2,'#65536b');circle(0,24+swing,2,'#e3b18d');circle(w,24-swing,2,'#e3b18d');
  // Peitoral com núcleo solar e cabos expostos.
  round(4,11,w-8,11,3,'#322c45');outline(4,11,w-8,11,3,'#d6a48b',1);line(6,14,w-6,14,'#a67b83',1);line(6,19,w-6,19,'#a67b83',1);
  ctx.save();ctx.shadowColor=isPlayer?'#ffcf8c':'#8ddbc9';ctx.shadowBlur=16;circle(w/2,16,3.4,isPlayer?'#ffd18c':'#9ce5d0');ctx.restore();circle(w/2,16,1.2,'#fff8e8');
  // Capacete grande com viseira dourada e proteção lateral.
  round(0,-6,w,18,7,gradient(0,-6,w,18,[[0,'#f5dfc2'],[.3,'#b99591'],[.72,'#65566f'],[1,'#302c43']]));outline(.5,-5.5,w-1,17,7,'#f4d0aa',1.2);
  round(3,0,w-6,8,4,'#171b2d');round(4,1,w-8,3,3,isPlayer?'#dca77c':'#81cdbd');line(5,5,w-5,5,'rgba(255,235,207,.85)',1);
  ctx.save();ctx.globalAlpha=.6;line(5,1,10,3,'#fff0d9',1.2);line(7,0,13,2,'#fff0d9',.7);ctx.restore();
  // Antena, emblema e propulsor.
  line(w-5,-5,w-1,-10,'#e9bd96',1.5);circle(w-1,-10,2,'#ffd18c');circle(3,12,1.4,'#ffe0a9');rect(w-5,10,3,3,isPlayer?'#ffcf8c':'#8de4cb');
  if(!ground){ctx.save();ctx.globalAlpha=.9;ctx.shadowColor='#ffad76';ctx.shadowBlur=14;ctx.beginPath();ctx.moveTo(3,h-1);ctx.lineTo(5,h+6+Math.sin(time*28)*2);ctx.lineTo(9,h-1);ctx.closePath();ctx.fillStyle='#ffb77d';ctx.fill();ctx.restore();}
  ctx.restore();
}
function drawGhost(gh){var e=gh.ent;drawFigure(e,.34,false);ctx.save();ctx.globalAlpha=.35;ctx.setLineDash([4,4]);outline(e.x-5,e.y-7,e.w+10,e.h+13,8,'#9fe7d2',1.4);ctx.setLineDash([]);for(var i=0;i<4;i++){var a=time*1.3+i*1.57;circle(e.x+e.w/2+Math.cos(a)*16,e.y+e.h/2+Math.sin(a)*13,1.6,'#c9ffe8');}ctx.restore();}
function drawKey(k){var x=k.x+12,y=k.y+10+Math.sin(time*4)*4;ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(time*2)*.2);ctx.shadowColor='#ffd18c';ctx.shadowBlur=20;ctx.strokeStyle='#ffd18c';ctx.lineWidth=4;ctx.beginPath();ctx.arc(-5,0,6,0,Math.PI*2);ctx.stroke();rect(0,-2,16,4,'#ffd18c');rect(10,1,4,5,'#d88f70');rect(15,-2,3,4,'#fff0cf');ctx.restore();for(var i=0;i<4;i++){var a=time*2+i*Math.PI/2;circle(x+Math.cos(a)*18,y+Math.sin(a)*12,1.5,'#ffd18c');}}
function drawOrb(o){var x=o.x+8,y=o.y+8+Math.sin(time*4+o.x)*3;ctx.save();ctx.translate(x,y);ctx.rotate(time*.7);ctx.shadowColor='#ffb17e';ctx.shadowBlur=20;ctx.fillStyle=gradient(-8,-9,16,18,[[0,'#fff0d2'],[.4,'#e5a276'],[1,'#8d526d']]);ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(7,-3);ctx.lineTo(6,5);ctx.lineTo(0,9);ctx.lineTo(-6,5);ctx.lineTo(-7,-3);ctx.closePath();ctx.fill();ctx.strokeStyle='#ffe2bd';ctx.lineWidth=1;ctx.stroke();rect(-2,-5,2,6,'#fff');ctx.restore();ctx.save();ctx.globalAlpha=.35;ctx.strokeStyle='#f0ad83';ctx.beginPath();ctx.ellipse(x,y,14,5,time*.6,0,Math.PI*2);ctx.stroke();ctx.restore();}
function drawExit(ex,locked){var c=locked?'#ff7770':'#91e4c5',pulse=.72+Math.sin(time*4)*.22;ctx.save();ctx.shadowColor=c;ctx.shadowBlur=28;round(ex.x-8,ex.y-6,ex.w+16,ex.h+12,12,'#393044');ctx.restore();round(ex.x,ex.y,ex.w,ex.h,9,'#171b2d');outline(ex.x,ex.y,ex.w,ex.h,9,c,3);ctx.save();ctx.globalAlpha=pulse;ctx.shadowColor=c;ctx.shadowBlur=22;outline(ex.x+5,ex.y+5,ex.w-10,ex.h-10,7,c,2);ctx.restore();ctx.save();ctx.translate(ex.x+ex.w/2,ex.y+ex.h/2);ctx.rotate(time*.55);ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,ex.w*.25,ex.h*.36,0,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.ellipse(0,0,ex.w*.15,ex.h*.3,.8,0,Math.PI*2);ctx.stroke();ctx.restore();for(var i=0;i<5;i++){var yy=ex.y+8+(time*35+i*14)%Math.max(1,ex.h-16);line(ex.x+8,yy,ex.x+ex.w-8,yy,c);}text(locked?'×':'➜',ex.x+ex.w/2,ex.y+ex.h/2+9,24,c);}

/* SALA E HUD */
function drawLevel(){
  var L=game.level;drawBackdrop();
  for(var r=0;r<Core.H;r++)for(var c=0;c<Core.W;c++)if(L.grid[r]&&L.grid[r][c]===1)drawTile(c*TILE,r*TILE);
  (L.oneways||[]).forEach(drawPlatform);
  (L.movers||[]).forEach(function(m){drawPlatform(m);glow(m.x+8,m.y+3,Math.max(5,m.w-16),2,'#d99a78',8);});
  (L.doors||[]).forEach(drawDoor);(L.plates||[]).forEach(drawPlate);(L.switches||[]).forEach(drawSwitch);(L.lasers||[]).forEach(drawLaser);
  if(L.key&&!L.key.got)drawKey(L.key);(L.orbs||[]).forEach(function(o){if(!o.got)drawOrb(o);});
  if(L.exit)drawExit(L.exit,L.hasKey&&!game.keyGot);
  (game.ghosts||[]).forEach(drawGhost);if(game.player)drawFigure(game.player,1,true);
  if(game.player&&Math.abs(game.player.vx)>2){var p=game.player;ctx.save();ctx.globalAlpha=.4;for(var t=0;t<3;t++)glow(p.x-(p.vx>0?8+t*7:-p.w+8+t*7),p.y+10+t*6,7,2,t%2?'#d79b82':'#9ce5d0',7);ctx.restore();}
  if(ring){ctx.save();ctx.globalAlpha=Math.max(0,1-ring.t/.9);ctx.strokeStyle='#62f3ff';ctx.lineWidth=4;ctx.shadowColor='#62f3ff';ctx.shadowBlur=20;ctx.beginPath();ctx.arc(ring.x,ring.y,ring.t*430,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(ring.x,ring.y,ring.t*310,0,Math.PI*2);ctx.stroke();ctx.restore();}
  drawParticles();if(flash>0){ctx.globalAlpha=flash*.3;rect(0,0,VW,VH,flashCol);ctx.globalAlpha=1;}
  drawHUD();drawTouch();
}
function drawHUD(){
  var L=game.level,g=GUIDES[levelIdx]||['OBJETIVO',L.hint||'Explora as ruínas.'];
  rect(0,0,VW,48,'rgba(12,13,27,.96)');rect(0,46,VW,2,'#d99a78');glow(0,46,VW,1,'#d99a78',8);
  text('TIME LOOP  /  THE SUNKEN WORLD',14,16,9,'#f0bd96','left');text('SETOR '+String(levelIdx+1).padStart(2,'0'),14,36,17,'#fff0dc','left');text(L.name||'RUÍNAS',145,32,12,'#cbb1aa','left');
  var pct=Math.max(0,1-game.loopT/L.loopTime),bx=VW/2-135;text('COLAPSO TEMPORAL',VW/2,11,9,'#cba99d');round(bx-3,16,276,12,6,'#211d31');round(bx,19,270,6,3,'#514054');round(bx,19,270*pct,6,3,pct<.25?'#ff716c':'#e6ad7d');
  text(game.loopT.toFixed(1)+'s',VW/2,41,12,pct<.25?'#ff9186':'#fff0dc');var hx=VW-210;text('ECOS '+(game.ghosts||[]).length,hx,29,12,'#9ce5d0');text('RELIQUIAS '+game.orbsGot+'/'+(L.orbs||[]).length,hx+94,29,11,'#e7b08a');if(L.hasKey)text(game.keyGot?'SELO ✓':'SELO —',hx-90,43,9,game.keyGot?'#9ce5d0':'#ff9186');
  round(105,55,VW-210,53,8,'rgba(31,27,43,.93)');outline(105,55,VW-210,53,8,'rgba(218,154,120,.7)',1);rect(119,65,3,33,'#e1a17d');text(g[0],VW/2,76,15,'#f0bd96');text(g[1],VW/2,96,12,'#f4e3d4');
  round(BTN.pause.x,BTN.pause.y,BTN.pause.w,BTN.pause.h,8,'#30283b');outline(BTN.pause.x,BTN.pause.y,BTN.pause.w,BTN.pause.h,8,'#e4ad8c',1);text('Ⅱ',BTN.pause.x+28,BTN.pause.y+27,18,'#fff0dc');
}
function drawTouch(){if(!('ontouchstart'in window)&&!navigator.maxTouchPoints)return;function b(name,label,col){var q=BTN[name],active=held[name];ctx.save();ctx.globalAlpha=active?.82:.38;ctx.shadowColor=col;ctx.shadowBlur=active?17:5;round(q.x,q.y,q.w,q.h,28,active?'#78515a':'#28263c');ctx.restore();outline(q.x+1,q.y+1,q.w-2,q.h-2,27,col,2);ctx.save();ctx.globalAlpha=.2;circle(q.x+q.w/2,q.y+q.h/2,25,col);ctx.restore();text(label,q.x+q.w/2,q.y+q.h/2+9,28,'#fff0dc');}b('left','◀','#e5ad87');b('right','▶','#e5ad87');b('jump','↑','#9ce5d0');ctx.save();ctx.globalAlpha=.45;round(BTN.rst.x,BTN.rst.y,BTN.rst.w,BTN.rst.h,14,'#433044');ctx.restore();outline(BTN.rst.x,BTN.rst.y,BTN.rst.w,BTN.rst.h,14,'#ffd18c',1.5);text('↻',BTN.rst.x+35,BTN.rst.y+46,27,'#ffd18c');}

/* MENUS */
function drawMenuBG(){drawBackdrop();ctx.save();ctx.translate(VW*.73,VH*.5);for(var i=0;i<5;i++){ctx.save();ctx.rotate(time*(i%2?.07:-.04)+i*.3);ctx.globalAlpha=.18-i*.02;ctx.strokeStyle=i%2?'#e5a17c':'#9de2cf';ctx.lineWidth=i===0?5:2;ctx.beginPath();ctx.ellipse(0,0,105+i*35,145+i*28,0,0,Math.PI*2);ctx.stroke();for(var j=0;j<7;j++){var a=j*Math.PI*2/7;circle(Math.cos(a)*(105+i*35),Math.sin(a)*(145+i*28),3,'#f0bd96');}ctx.restore();}ctx.restore();ctx.save();ctx.globalAlpha=.25;outline(520,115,380,245,8,'#e4a17c',1);for(i=0;i<9;i++){line(545,145+i*23,620+(i*41)%220,145+i*23,i%2?'#e4a17c':'#9de2cf',2);}text('ARCHIVE // WORLD 09',710,105,10,'#f0bd96');ctx.restore();}
function drawLogo(){ctx.save();ctx.textAlign='left';ctx.font='900 66px monospace';ctx.shadowColor='#d88e75';ctx.shadowBlur=25;ctx.fillStyle='#fff0dc';ctx.fillText('TIME',70,164);ctx.shadowColor='#8fdac4';ctx.shadowBlur=24;ctx.fillStyle='#a8e7d0';ctx.fillText('LOOP',70,226);ctx.restore();glow(72,240,255,3,'#e6a47e',13);text('O TEMPO ENTERROU ESTE MUNDO.',72,270,11,'#d8b7a5','left');text('TU ÉS A ÚLTIMA MEMÓRIA QUE RESTA.',72,294,9,'#9ed9c8','left');for(var i=0;i<12;i++)rect(72+i*20,306,12,2,i<Math.floor((Math.sin(time*2)+1)*5+2)?'#e5a17c':'#3b3448');}
function button(label,x,y,w,h,fn,disabled){round(x+3,y+5,w,h,12,'rgba(0,0,0,.4)');ctx.save();if(!disabled){ctx.shadowColor='#d99a78';ctx.shadowBlur=15;}round(x,y,w,h,12,gradient(x,y,w,h,disabled?[[0,'#403747'],[1,'#211e30']]:[[0,'#76545f'],[.22,'#4e3a50'],[1,'#29263c']]));ctx.restore();outline(x+.5,y+.5,w-1,h-1,12,disabled?'#625363':'#e2a47f',1.4);rect(x+12,y+5,w-24,2,disabled?'#625363':'#f1c09a');rect(x+10,12+y,2,h-24,disabled?'#625363':'#8fdac4');text(label,x+w/2,y+h/2+7,16,disabled?'#928494':'#fff0dc');if(!disabled)menuItems.push({x:x,y:y,w:w,h:h,fn:fn});}
function heading(t,sub){text(t,VW/2,78,30,'#fff0dc');glow(VW/2-120,91,240,2,'#d99a78',10);if(sub)text(sub,VW/2,116,11,'#c9a99f');}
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
    panel(55,335,350,230,'#d99a78');text('PORTAL DE EXPEDICAO',78,366,10,'#f0bd96','left');
    button('INICIAR MISSÃO',82,390,295,48,startSelect,false);
    button('CONTINUAR  //  SALA '+Math.min(save.unlocked,LEVELS.length),82,450,295,42,function(){startPlay(Math.min(save.unlocked,LEVELS.length)-1);},save.unlocked<=1);
    button('OPÇÕES',82,503,140,42,function(){state='options';},false);button('CRÉDITOS',237,503,140,42,function(){state='credits';},false);
    text('THE SUNKEN WORLD  //  CHRONO ARCHIVE',VW-18,VH-13,9,'#6787a8','right');
  }else if(state==='select'){
    drawMenuBG();heading('SELECIONA UMA SALA','ARQUIVO TEMPORAL  //  ACESSO: '+Math.min(save.unlocked,LEVELS.length)+' / '+LEVELS.length);
    for(var i=0;i<LEVELS.length;i++){var cx=90+(i%5)*170,cy=145+Math.floor(i/5)*91,locked=i+1>save.unlocked;(function(idx,lock,x,y){panel(x-5,y-5,140,78,lock?'#625363':'#d99a78');button(lock?'BLOQUEADA':'SALA '+String(idx+1).padStart(2,'0'),x,y,130,68,function(){if(!lock)startPlay(idx);},lock);})(i,locked,cx,cy);}
    button('VOLTAR',22,VH-65,145,45,quitMenu,false);
  }else if(state==='options'){
    drawMenuBG();heading('CONFIGURAÇÕES','PREFERÊNCIAS DO SISTEMA');panel(VW/2-205,160,410,265,'#d99a78');
    button('EFEITOS SONOROS: '+(save.opts.sound?'ON':'OFF'),VW/2-150,190,300,52,function(){save.opts.sound=!save.opts.sound;persist();},false);
    button('MÚSICA: '+(save.opts.music?'ON':'OFF'),VW/2-150,258,300,52,function(){save.opts.music=!save.opts.music;persist();if(window.AudioSys){try{if(save.opts.music)AudioSys.startMusic();else AudioSys.stopMusic();}catch(e){}}},false);
    button('REINICIAR PROGRESSO',VW/2-150,326,300,52,function(){save.unlocked=1;persist();},false);button('VOLTAR',VW/2-150,435,300,50,quitMenu,false);
  }else if(state==='credits'){
    drawMenuBG();heading('CRÉDITOS','TEMPORAL DIVISION // PROJETO 07');panel(VW/2-260,155,520,250,'#9ce5d0');
    text('TIME LOOP',VW/2,215,29,'#80edff');text('Um jogo de plataformas e puzzles temporais',VW/2,260,15,'#d1e4f7');text('Desenvolvido em JavaScript e Canvas 2D',VW/2,294,13,'#93b4d3');text('Arte procedural • Ecos • Viagem no tempo',VW/2,326,12,'#bca2e8');text('Obrigado por explorares o ciclo.',VW/2,365,16,'#70ffd0');button('VOLTAR',VW/2-150,445,300,50,quitMenu,false);
  }else if(state==='pause'){
    rect(0,0,VW,VH,'rgba(12,10,20,.84)');panel(VW/2-205,125,410,340,'#d99a78');heading('SISTEMA EM PAUSA','A SIMULAÇÃO FOI SUSPENSA');
    button('RETOMAR',VW/2-145,210,290,52,pause,false);button('REINICIAR SALA',VW/2-145,278,290,52,function(){freshGame(levelIdx);},false);button('ABANDONAR MISSÃO',VW/2-145,346,290,52,quitMenu,false);
  }else if(state==='win'){
    rect(0,0,VW,VH,'rgba(12,10,20,.86)');panel(VW/2-260,105,520,380,'#9ce5d0');heading('SALA CONCLUÍDA','SINCRONIZAÇÃO TEMPORAL ESTÁVEL');
    text('SALA '+(levelIdx+1)+'  //  '+game.level.name,VW/2,180,15,'#dffaff');
    text('CICLOS: '+stats.loops+'     ECOS: '+game.ghosts.length+'     CÉLULAS: '+game.orbsGot+'/'+game.level.orbs.length,VW/2,215,13,'#b7d4e9');
    if(levelIdx+1<LEVELS.length)button('PRÓXIMA SALA',VW/2-145,270,290,52,function(){startPlay(levelIdx+1);},false);else text('ESCAPASTE DA INSTALAÇÃO!',VW/2,300,20,'#ffd66b');
    button('REPETIR SALA',VW/2-145,340,290,48,function(){freshGame(levelIdx);},false);button('MENU PRINCIPAL',VW/2-145,400,290,48,quitMenu,false);
  }else if(state==='error'){
    drawMenuBG();panel(VW/2-300,150,600,245,'#ff7770');heading('FALHA DE SINCRONIZAÇÃO','O MOTOR NÃO CONSEGUIU INICIAR A SALA');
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
