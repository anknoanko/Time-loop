/* TIME LOOP - main.js
   ORBITAL / TEMPORAL CINEMATIC EDITION
   Redesign visual completo, mantendo a API do Core e os controlos.
*/
(function () {
'use strict';

var Core = window.TLCore;
var LEVELS = window.TLLevels && window.TLLevels.LEVELS;
if (!Core || !LEVELS || !LEVELS.length) {
  document.body.innerHTML = '<div style="color:#fff;background:#080d1c;font:18px monospace;padding:30px">TIME LOOP: não foi possível carregar Core ou Levels. Verifica os ficheiros core.js e levels.js.</div>';
  return;
}
var TILE = Core.TILE, VW = Core.LW, VH = Core.LH;
var save = { unlocked: 1, opts: { sound: true, music: true } };
window.save = save;
try {
  var saved = JSON.parse(localStorage.getItem('timeloop_save') || 'null');
  if (saved) {
    save.unlocked = Math.max(1, Number(saved.unlocked) || 1);
    save.opts.sound = !saved.opts || saved.opts.sound !== false;
    save.opts.music = !saved.opts || saved.opts.music !== false;
  }
} catch (e) {}
function persist() {
  try { localStorage.setItem('timeloop_save', JSON.stringify(save)); } catch (e) {}
}
var GUIDES = [
 ['CHEGA À SAÍDA','Usa as setas para andar e S para saltar.'],
 ['SOBREVIVE AO CICLO','Salta os buracos antes de o relógio reiniciar.'],
 ['ABRE A PORTA','Fica no botão amarelo. O teu eco repetirá a ação.'],
 ['ABRE AS DUAS PORTAS','Deixa um eco em cada botão.'],
 ['DESLIGA O LASER','Deixa o teu eco no botão para desligar o laser.'],
 ['APANHA A CHAVE','Usa um eco para manter a porta aberta.'],
 ['ATRAVESSA O FOSSO','Usa a plataforma móvel para atravessar.'],
 ['CHEGA À SAÍDA NO ALTO','Sobe no elevador e usa as plataformas.'],
 ['ABRE A PORTA TEMPORÁRIA','Ativa o interruptor e corre.'],
 ['ABRE A PORTA E SAI','O teu eco repete a ativação do interruptor.'],
 ['ABRE AS TRÊS PORTAS','Usa três ciclos para ativar os botões.'],
 ['DESLIGA OS LASERS','Deixa um eco em cada botão.'],
 ['ABRE A PORTA FINAL','Atravessa na plataforma e ativa o botão.'],
 ['ABRE A PORTA','Usa o elevador para chegar ao botão.'],
 ['PASSA PELA PORTA','Ativa o interruptor e corre até à saída.'],
 ['ATRAVESSA O FOSSO','Usa a plataforma e evita o laser.'],
 ['ABRE AS DUAS PORTAS','Ativa os botões e recolhe a chave.'],
 ['ATIVA O INTERRUPTOR','Sobe no elevador e deixa um eco no botão.'],
 ['LIBERTA O CAMINHO','Usa os ecos para abrir as portas.'],
 ['ESCAPA DA INSTALAÇÃO','Recolhe a chave e atravessa a instalação.']
];

var canvas = document.getElementById('game');
if (!canvas) {
  document.body.innerHTML = '<div style="color:white;padding:25px;font:18px monospace">TIME LOOP: não foi encontrado o elemento canvas #game no index.html.</div>';
  return;
}
var ctx = canvas.getContext('2d');
var DPR = Math.min(window.devicePixelRatio || 1, 2), SCALE = 1;
canvas.style.touchAction = 'none';
canvas.style.webkitTapHighlightColor = 'transparent';
function resize() {
  var s = Math.min(window.innerWidth / VW, window.innerHeight / VH);
  canvas.style.width = (VW * s) + 'px';
  canvas.style.height = (VH * s) + 'px';
  canvas.width = Math.round(VW * s * DPR);
  canvas.height = Math.round(VH * s * DPR);
  SCALE = s * DPR;
}
window.addEventListener('resize', resize);
resize();
function toV(ev) {
  var r = canvas.getBoundingClientRect();
  return { x:(ev.clientX-r.left)/r.width*VW, y:(ev.clientY-r.top)/r.height*VH };
}

var state='menu', levelIdx=0, game=null, acc=0, last=0, time=0;
var flash=0, flashCol='#fff', ring=null, shake=0, scenePulse=0;
var stats={loops:0}, particles=[], ambient=[], menuStars=[];
var held={left:false,right:false,jump:false}, jumpEdge=false, ptrBtn={};
var BTN={
 left:{x:20,y:VH-120,w:90,h:90},
 right:{x:125,y:VH-120,w:90,h:90},
 jump:{x:VW-130,y:VH-135,w:105,h:105},
 rst:{x:VW-245,y:VH-95,w:70,h:70},
 pause:{x:VW-70,y:10,w:56,h:40}
};
function hit(b,p){return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h;}
function releaseAll(){ptrBtn={};held.left=held.right=held.jump=false;jumpEdge=false;}
window.addEventListener('blur',releaseAll);
document.addEventListener('visibilitychange',function(){if(document.hidden)releaseAll();});

function sfx(name) {
  if (window.AudioSys && save.opts.sound) {
    try { AudioSys.sfx(name); } catch(e) {}
  }
}
function freshGame(i) {
  if (i<0 || i>=LEVELS.length || !LEVELS[i]) {
    state='error'; errorMessage='A sala '+(i+1)+' não existe em levels.js.'; return;
  }
  try {
    levelIdx=i;
    var source=JSON.parse(JSON.stringify(LEVELS[i]));
    game=Core.createGame(Core.buildLevel(source));
    if (!game || !game.level || !game.player || !game.level.grid) {
      throw new Error('O nível não foi construído corretamente.');
    }
    acc=0;stats.loops=0;flash=0;ring=null;shake=0;particles=[];
    releaseAll();seedAmbient();
    state='play';
  } catch(err) {
    console.error('TIME LOOP level error:',err);
    errorMessage='Não foi possível carregar esta sala. Verifica a definição do nível '+(i+1)+' em levels.js.';
    state='error';
  }
}
var errorMessage='';
function startSelect(){state='select';releaseAll();}
function startPlay(i){freshGame(i);}
function quitMenu(){state='menu';releaseAll();}
function doRestart(){if(state==='play'&&game)game.loopT=game.level.loopTime;}
function togglePause(){
  if(state==='play'){state='pause';releaseAll();}
  else if(state==='pause')state='play';
}
window.addEventListener('keydown',function(e){
  if(window.AudioSys){try{AudioSys.unlock();if(save.opts.music)AudioSys.startMusic();}catch(err){}}
  if(e.repeat)return;
  var k=e.key;
  if(k==='ArrowLeft'||k==='a'||k==='A')held.left=true;
  if(k==='ArrowRight'||k==='d'||k==='D')held.right=true;
  if(k==='ArrowUp'||k==='w'||k==='W'||k===' '||k==='s'||k==='S'){
    if(!held.jump)jumpEdge=true;held.jump=true;e.preventDefault();
  }
  if(k==='r'||k==='R')doRestart();
  if(k==='p'||k==='P'||k==='Escape')togglePause();
  if(k==='Enter'&&state==='menu')startSelect();
});
window.addEventListener('keyup',function(e){
  var k=e.key;
  if(k==='ArrowLeft'||k==='a'||k==='A')held.left=false;
  if(k==='ArrowRight'||k==='d'||k==='D')held.right=false;
  if(k==='ArrowUp'||k==='w'||k==='W'||k===' '||k==='s'||k==='S')held.jump=false;
});

var menuItems=[];
function setItems(a){menuItems=a;}
function handleMenu(p){
  for(var i=0;i<menuItems.length;i++){var it=menuItems[i];if(hit(it,p)){it.fn();return;}}
}
canvas.addEventListener('pointerdown',function(e){
  e.preventDefault();
  if(window.AudioSys){try{AudioSys.unlock();if(save.opts.music)AudioSys.startMusic();}catch(err){}}
  try{canvas.setPointerCapture(e.pointerId);}catch(err){}
  var p=toV(e);
  if(state==='play'){
    for(var b in BTN)if(hit(BTN[b],p)){
      if(b==='pause'){togglePause();return;}
      if(b==='rst'){doRestart();return;}
      ptrBtn[e.pointerId]=b;
      if(b==='jump'&&!held.jump)jumpEdge=true;
      held[b]=true;return;
    }
  } else handleMenu(p);
},{passive:false});
function endPtr(e){
  var b=ptrBtn[e.pointerId];if(!b)return;
  delete ptrBtn[e.pointerId];
  var still=false;for(var k in ptrBtn)if(ptrBtn[k]===b)still=true;
  if(!still)held[b]=false;
}
canvas.addEventListener('pointerup',endPtr);
canvas.addEventListener('pointercancel',endPtr);
canvas.addEventListener('lostpointercapture',endPtr);

/* ---------- DESENHO: FERRAMENTAS ---------- */
function rr(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function pathRound(x,y,w,h,r){
  r=Math.max(0,Math.min(r,w/2,h/2));
  ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);
  ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);
  ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);
  ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);
  ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}
function roundRect(x,y,w,h,r,c){if(w<=0||h<=0)return;pathRound(x,y,w,h,r);ctx.fillStyle=c;ctx.fill();}
function strokeRound(x,y,w,h,r,c,l){pathRound(x,y,w,h,r);ctx.strokeStyle=c;ctx.lineWidth=l||1;ctx.stroke();}
function line(x1,y1,x2,y2,c,w){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=c;ctx.lineWidth=w||1;ctx.stroke();}
function circle(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
function ellipse(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
function txt(s,x,y,size,c,align){
  ctx.fillStyle=c;ctx.font='bold '+size+'px monospace';ctx.textAlign=align||'center';ctx.fillText(String(s),x,y);
}
function grad(x,y,w,h,stops,horiz){
  var g=horiz?ctx.createLinearGradient(x,y,x+w,y):ctx.createLinearGradient(x,y,x,y+h);
  for(var i=0;i<stops.length;i++)g.addColorStop(stops[i][0],stops[i][1]);return g;
}
function glow(x,y,w,h,c,b){
  ctx.save();ctx.shadowColor=c;ctx.shadowBlur=b||12;rr(x,y,w,h,c);ctx.restore();
}
function panel(x,y,w,h,accent){
  roundRect(x+3,y+4,w,h,7,'rgba(0,0,0,.38)');
  roundRect(x,y,w,h,7,grad(x,y,w,h,[[0,'#263b58'],[.12,'#172a46'],[1,'#080f20']]));
  strokeRound(x+.5,y+.5,w-1,h-1,7,'rgba(159,218,255,.28)',1);
  rr(x+9,y+7,w-18,1,'rgba(255,255,255,.22)');
  if(accent){rr(x+8,y+2,w-16,2,accent);glow(x+8,y+2,w-16,2,accent,7);}
}
function seedAmbient(){
  ambient=[];menuStars=[];
  for(var i=0;i<85;i++)ambient.push({
    x:(i*173+31)%VW,y:(i*97+19)%VH,r:.5+(i%4)*.45,
    speed:5+(i%7)*3,phase:i*1.31,alpha:.12+(i%5)*.045
  });
  for(i=0;i<100;i++)menuStars.push({x:(i*137+17)%VW,y:(i*83+11)%VH,r:.4+(i%3)*.5,p:i*.71});
}
function burst(x,y,color,n,power){
  for(var i=0;i<n;i++){
    var a=Math.random()*Math.PI*2,v=(.4+Math.random())*(power||2);
    particles.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,
      life:.35+Math.random()*.7,max:1.05,size:1+Math.random()*2.8,color:color});
  }
  if(particles.length>220)particles.splice(0,particles.length-220);
}
function updateFX(dt){
  for(var i=particles.length-1;i>=0;i--){
    var p=particles[i];p.x+=p.vx;p.y+=p.vy;p.vx*=.975;p.vy=p.vy*.975-.012;p.life-=dt;
    if(p.life<=0)particles.splice(i,1);
  }
  for(i=0;i<ambient.length;i++){
    var a=ambient[i];a.y-=a.speed*dt;a.x+=Math.sin(time*1.2+a.phase)*3*dt;
    if(a.y<-4){a.y=VH+4;a.x=(i*173+time*19)%VW;}
  }
  shake=Math.max(0,shake-dt*20);scenePulse+=dt;
}
function drawFX(){
  for(var i=0;i<ambient.length;i++){
    var a=ambient[i];ctx.globalAlpha=a.alpha*(.55+.45*Math.sin(time*2+a.phase));
    circle(a.x,a.y,a.r,i%4===0?'#c5a5ff':'#83eaff');
  }
  ctx.globalAlpha=1;
  for(i=0;i<particles.length;i++){
    var p=particles[i];ctx.globalAlpha=Math.max(0,p.life/p.max);
    ctx.save();ctx.shadowColor=p.color;ctx.shadowBlur=8;circle(p.x,p.y,p.size,p.color);ctx.restore();
  }
  ctx.globalAlpha=1;
}
function drawBackdrop(){
  rr(0,0,VW,VH,grad(0,0,VW,VH,[[0,'#050914'],[.46,'#10182d'],[1,'#1b102b']]));
  var neb=ctx.createRadialGradient(VW*.68,VH*.37,8,VW*.68,VH*.37,440);
  neb.addColorStop(0,'rgba(57,95,174,.27)');neb.addColorStop(.5,'rgba(85,39,130,.12)');neb.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=neb;ctx.fillRect(0,0,VW,VH);
  // Distante megastruturas: formas de escala monumental.
  for(var i=0;i<13;i++){
    var x=i*82-30,h=100+(i*61)%180,w=48+(i*17)%42,y=VH-h-24;
    roundRect(x,y,w,h,3,'#0a1428');
    rr(x+5,y+7,w-10,2,'#203c5c');
    rr(x+8,y+17,3,h-27,'rgba(48,104,151,.34)');
    for(var wy=y+18;wy<VH-35;wy+=22){
      if((i+Math.floor(wy))%3!==0){ctx.globalAlpha=.12+.1*Math.sin(time+wy);rr(x+14,wy,5,9,i%2?'#45c8e9':'#a66cff');}
    }
    ctx.globalAlpha=1;
  }
  // Arcos estruturais no teto e cabos de energia.
  ctx.save();ctx.globalAlpha=.34;
  for(i=0;i<7;i++){
    var xx=i*165-40;
    line(xx,0,xx+40,70,'#355d83',5);line(xx+40,70,xx+110,70,'#355d83',5);
    glow(xx+65,67,26,2,i%2?'#9b65ff':'#42dfff',7);
  }
  ctx.restore();
  // Perspetiva no piso.
  ctx.save();ctx.globalAlpha=.13;
  for(i=0;i<25;i++)line(i*45, VH*.68, VW/2+(i*45-VW/2)*2.6,VH,'#5ca9d8',1);
  for(i=0;i<7;i++){var yy=VH*.72+i*i*5;line(0,yy,VW,yy,'#5ca9d8',1);}
  ctx.restore();
  // Circuitos laterais.
  ctx.save();ctx.globalAlpha=.18;
  for(i=0;i<8;i++){
    var cy=95+i*48;line(0,cy,45,cy,'#54c9ff',1);line(45,cy,64,cy+18,'#54c9ff',1);
    line(64,cy+18,125,cy+18,'#54c9ff',1);circle(125,cy+18,2,'#65eaff');
  }
  ctx.restore();
  drawFX();
  var vign=ctx.createRadialGradient(VW/2,VH/2,170,VW/2,VH/2,670);
  vign.addColorStop(0,'rgba(0,0,0,0)');vign.addColorStop(1,'rgba(0,0,8,.62)');
  ctx.fillStyle=vign;ctx.fillRect(0,0,VW,VH);
}

/* ---------- ARQUITETURA DO NÍVEL ---------- */
function drawTile(x,y){
  var g=grad(x,y,TILE,TILE,[[0,'#52657c'],[.1,'#344a65'],[.5,'#1d304b'],[1,'#101b30']]);
  rr(x,y,TILE,TILE,g);
  rr(x,y,TILE,2,'#76dfff');rr(x+2,y+4,TILE-4,1,'rgba(255,255,255,.24)');
  strokeRound(x+3.5,y+5.5,TILE-7,TILE-9,2,'rgba(122,184,222,.24)',1);
  rr(x+6,y+11,7,2,'#476580');rr(x+17,y+11,8,2,'#263d59');
  for(var j=0;j<3;j++)rr(x+7+j*7,y+18,4,2,'rgba(94,180,216,.25)');
  circle(x+5,y+6,1.3,'#b2d8e9');circle(x+TILE-5,y+6,1.3,'#b2d8e9');
  circle(x+5,y+TILE-6,1.3,'#607e9c');circle(x+TILE-5,y+TILE-6,1.3,'#607e9c');
  rr(x+1,y+TILE-2,TILE-2,2,'#091426');
}
function drawPlatform(o){
  roundRect(o.x+2,o.y+5,o.w,o.h,5,'rgba(0,0,0,.4)');
  panel(o.x,o.y,o.w,o.h,'#4be4ff');
  rr(o.x+7,o.y+7,o.w-14,2,'#a4f6ff');
  for(var x=o.x+10;x<o.x+o.w-8;x+=25){
    rr(x,o.y+Math.max(9,o.h*.55),12,2,'#4b91b6');
    circle(x+6,o.y+o.h-3,1.4,'#7df5ff');
  }
  ctx.save();ctx.globalAlpha=.35;line(o.x+8,o.y+o.h+3,o.x+o.w-8,o.y+o.h+3,'#4ce6ff',1);ctx.restore();
}
function drawDoor(d){
  var open=game.groups&&game.groups[d.g]>0;
  if(open){
    ctx.save();ctx.globalAlpha=.2+.08*Math.sin(time*5);ctx.shadowColor='#45ffd0';ctx.shadowBlur=24;
    roundRect(d.x,d.y,d.w,d.h,5,'#48ffd1');ctx.restore();
    for(var i=0;i<6;i++){var sy=d.y+((time*65+i*19)%Math.max(1,d.h));ctx.globalAlpha=.38;rr(d.x+4,sy,d.w-8,2,'#aaffeb');}
    ctx.globalAlpha=1;line(d.x,d.y,d.x,d.y+d.h,'#83ffe1',3);line(d.x+d.w,d.y,d.x+d.w,d.y+d.h,'#83ffe1',3);
    return;
  }
  panel(d.x,d.y,d.w,d.h,'#bb5aff');
  rr(d.x+4,d.y+5,3,d.h-10,'#b84dff');rr(d.x+d.w-7,d.y+5,3,d.h-10,'#b84dff');
  for(var y=d.y+11;y<d.y+d.h-5;y+=15){rr(d.x+10,y,d.w-20,2,'#563c79');rr(d.x+10,y+3,d.w-20,1,'rgba(218,160,255,.22)');}
  var scan=d.y+(time*52%Math.max(1,d.h));glow(d.x+6,scan,d.w-12,2,'#e6a0ff',8);
  circle(d.x+d.w/2,d.y+8,3,'#ffd1ff');
}
function drawPlate(p){
  var col=p.pressed?'#54ffd0':'#ffce61';
  ctx.save();ctx.shadowColor=col;ctx.shadowBlur=13;panel(p.x-3,p.y+3,p.w+6,8,null);
  roundRect(p.x,p.y,p.w,p.pressed?4:7,3,col);ctx.restore();
  rr(p.x+4,p.y+1,p.w-8,1,'#fff2c0');
  for(var i=0;i<p.w-8;i+=10)circle(p.x+5+i,p.y+5,1,p.pressed?'#c8fff0':'#9e762e');
}
function drawSwitch(s){
  var active=game.groups&&game.groups[s.g]>0,col=active?'#51ffd1':'#a86aff';
  panel(s.x,s.y,s.w,s.h,col);
  roundRect(s.x+5,s.y+5,s.w-10,s.h-10,4,active?'#176c61':'#392957');
  ctx.save();ctx.shadowColor=col;ctx.shadowBlur=17;
  circle(s.x+s.w/2,s.y+s.h/2,Math.min(s.w,s.h)*.22,col);ctx.restore();
  circle(s.x+s.w/2-2,s.y+s.h/2-2,2,'#fff');
  line(s.x+7,s.y+7,s.x+s.w-7,s.y+s.h-7,'rgba(255,255,255,.28)',1);
}
function drawLaser(lz){
  var off=game.groups&&game.groups[lz.g]>0;
  panel(lz.x-7,lz.y+lz.h/2-8,14,16,'#9bb6d5');
  panel(lz.x+lz.w-7,lz.y+lz.h/2-8,14,16,'#9bb6d5');
  if(!off){
    ctx.save();ctx.shadowColor='#ff315f';ctx.shadowBlur=18;rr(lz.x,lz.y,lz.w,lz.h,'#ff315f');ctx.restore();
    ctx.globalAlpha=.28;rr(lz.x-2,lz.y-3,lz.w+4,lz.h+6,'#ff315f');ctx.globalAlpha=1;
    rr(lz.x,lz.y,lz.w,lz.h,'#ffd4df');
    for(var i=0;i<3;i++){var px=lz.x+(time*150+i*53)%Math.max(1,lz.w);circle(px,lz.y+lz.h/2,2,'#fff');}
    if(Math.random()<.06)burst(lz.x+Math.random()*lz.w,lz.y,'#ff6c91',1,1);
  }else{ctx.globalAlpha=.12;rr(lz.x,lz.y,lz.w,lz.h,'#ff315f');ctx.globalAlpha=1;}
}

/* ---------- PERSONAGEM: EXPLORADOR TEMPORAL ---------- */
function drawFigure(e,alpha,isPlayer){
  var moving=Math.abs(e.vx||0)>.3,ground=!!e.onGround;
  var speed=Math.min(1,Math.abs(e.vx||0)/3),walk=moving&&ground?Math.sin(time*16)*5*speed:0;
  var bob=moving&&ground?Math.abs(Math.sin(time*16))*1.8:(!ground?Math.sin(time*8)*1.1:0);
  var facing=(e.vx||0)<-.1?-1:1;
  var w=e.w||22,h=e.h||30;
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(e.x+w/2,e.y+h/2);ctx.scale(facing,1);ctx.translate(-w/2,-h/2+bob);
  // Aura e sombra.
  if(isPlayer){ctx.save();ctx.globalAlpha*=.22;ctx.shadowColor='#38dfff';ctx.shadowBlur=22;ellipse(w/2,h*.55,15,19,'#35bfff');ctx.restore();}
  if(ground){ctx.globalAlpha*=.35;ellipse(w/2,h+2,w*.72,3,'#000');ctx.globalAlpha=alpha;}
  // Mochila propulsora.
  roundRect(-5,9,8,16,3,'#172a43');strokeRound(-5,9,8,16,3,'#6eabc9',1);
  rr(-3,12,4,8,'#315a78');circle(-1,10,2,'#64eaff');
  if(!ground){ctx.save();ctx.globalAlpha*=.8;glow(-2,h-1,5,8,'#52dfff',9);ctx.restore();}
  // Pernas separadas e joelhos.
  var leg=ground?walk:0;
  ctx.save();ctx.translate(0,0);
  roundRect(3+leg,h-13,7,12,2,'#263d5a');roundRect(w-10-leg,h-13,7,12,2,'#263d5a');
  strokeRound(3+leg,h-13,7,12,2,'#77c9e6',1);strokeRound(w-10-leg,h-13,7,12,2,'#77c9e6',1);
  circle(6+leg,h-10,2,'#a5efff');circle(w-6-leg,h-10,2,'#a5efff');
  roundRect(1+leg,h-4,10,4,2,'#91d5e8');roundRect(w-11-leg,h-4,10,4,2,'#91d5e8');
  ctx.restore();
  // Corpo e placas de ombro.
  roundRect(1,8,w-2,h-17,5,grad(0,8,w,h-17,[[0,'#a9d8e8'],[.2,'#456f9c'],[.58,'#203e65'],[1,'#101b32']]));
  strokeRound(1.5,8.5,w-3,h-18,5,'rgba(218,249,255,.65)',1);
  roundRect(-2,10,6,9,2,'#426d8d');roundRect(w-4,10,6,9,2,'#426d8d');
  // Braços animados.
  var armSwing=moving&&ground?Math.sin(time*16+Math.PI)*3:0;
  ctx.save();ctx.translate(0,armSwing);roundRect(-2,17,5,9,2,'#294c70');roundRect(w-3,17,5,9,2,'#294c70');
  circle(0,25,2,'#77eaff');circle(w,25,2,'#77eaff');ctx.restore();
  // Reator no peito.
  roundRect(4,13,w-8,9,3,'#183b5e');strokeRound(4.5,13.5,w-9,8,3,'#75cde9',1);
  ctx.save();ctx.shadowColor=isPlayer?'#63fff0':'#b8ffff';ctx.shadowBlur=13;
  circle(w/2,17.5,3.2,isPlayer?'#79fff0':'#b4ffff');ctx.restore();
  rr(6,15,2,1,'#c6f7ff');rr(w-8,15,2,1,'#c6f7ff');
  // Capacete e visor.
  roundRect(1,-3,w-2,17,6,grad(0,-3,w,17,[[0,'#f3ffff'],[.28,'#a5d9ec'],[.65,'#527da4'],[1,'#1a2e4b']]));
  strokeRound(1.5,-2.5,w-3,16,5,'rgba(255,255,255,.75)',1);
  roundRect(3,2,w-6,7,3,'#061322');
  ctx.save();ctx.shadowColor=isPlayer?'#69fff3':'#b8ffff';ctx.shadowBlur=9;
  rr(5,4,w-10,2,isPlayer?'#7bfff2':'#bdffff');ctx.restore();
  rr(6,3,3,1,'#fff');
  // Antena e luzes de estado.
  line(w-5,-3,w-2,-8,'#a5eaff',1.4);circle(w-2,-8,1.8,'#6ffaff');
  circle(2,11,1.4,'#75faff');circle(w-2,11,1.4,'#75faff');
  // Ombro identificador laranja.
  rr(w-5,10,3,3,isPlayer?'#ffb45c':'#67eaff');
  ctx.restore();
}
function drawGhost(gh){
  var e=gh.ent;drawFigure(e,.44,false);
  ctx.save();ctx.globalAlpha=.22;ctx.strokeStyle='#8cffff';ctx.setLineDash([3,4]);
  ctx.lineWidth=1.5;strokeRound(e.x-4,e.y-5,e.w+8,e.h+10,7,'#8cffff',1);ctx.setLineDash([]);
  ctx.restore();
  // Fragmentos orbitais subtis.
  for(var i=0;i<3;i++){var a=time*1.5+i*2.1;circle(e.x+e.w/2+Math.cos(a)*17,e.y+e.h/2+Math.sin(a)*13,1.3,'#9affff');}
}
function drawKey(k){
  var bob=Math.sin(time*4)*4,x=k.x+12,y=k.y+10+bob;
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(time*2)*.16);ctx.shadowColor='#ffd96a';ctx.shadowBlur=18;
  ctx.strokeStyle='#ffe27a';ctx.lineWidth=4;ctx.beginPath();ctx.arc(-5,0,6,0,Math.PI*2);ctx.stroke();
  rr(0,-2,16,4,'#ffe27a');rr(10,1,4,5,'#ffe27a');rr(15,-2,3,4,'#fff2a1');
  ctx.restore();
  for(var i=0;i<3;i++){var a=time*2+i*Math.PI*2/3;circle(x+Math.cos(a)*18,y+Math.sin(a)*12,1.5,'#ffe27a');}
}
function drawOrb(o){
  var x=o.x+8,y=o.y+8+Math.sin(time*4+o.x)*3;
  ctx.save();ctx.translate(x,y);ctx.rotate(time*.9);ctx.shadowColor='#b66aff';ctx.shadowBlur=19;
  ctx.fillStyle=grad(-8,-9,16,18,[[0,'#f0d7ff'],[.4,'#b77aff'],[1,'#6535a8']]);
  ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(7,-3);ctx.lineTo(6,5);ctx.lineTo(0,9);ctx.lineTo(-6,5);ctx.lineTo(-7,-3);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#f0d8ff';ctx.lineWidth=1;ctx.stroke();rr(-2,-5,2,6,'#fff');ctx.restore();
  ctx.save();ctx.globalAlpha=.18;ctx.strokeStyle='#c38aff';ctx.beginPath();ctx.ellipse(x,y,14,5,time*.6,0,Math.PI*2);ctx.stroke();ctx.restore();
}
function drawExit(ex,locked){
  var col=locked?'#ff587b':'#55ffd1',pulse=.75+Math.sin(time*4)*.2;
  panel(ex.x-8,ex.y-6,ex.w+16,ex.h+12,col);
  ctx.save();ctx.shadowColor=col;ctx.shadowBlur=25;ctx.globalAlpha=pulse;
  roundRect(ex.x-3,ex.y-3,ex.w+6,ex.h+6,10,locked?'#61243f':'#126c63');ctx.restore();
  roundRect(ex.x,ex.y,ex.w,ex.h,8,'#081528');
  ctx.save();ctx.shadowColor=col;ctx.shadowBlur=18;strokeRound(ex.x+4,ex.y+4,ex.w-8,ex.h-8,7,col,3);ctx.restore();
  var inner=grad(ex.x+8,ex.y+8,ex.w-16,ex.h-16,[[0,'rgba(40,255,210,.02)'],[.5,locked?'rgba(255,60,100,.42)':'rgba(50,255,210,.42)'],[1,'rgba(40,255,210,.02)']],true);
  roundRect(ex.x+8,ex.y+8,ex.w-16,ex.h-16,5,inner);
  ctx.save();ctx.globalAlpha=.5;
  for(var i=0;i<5;i++){var yy=ex.y+10+(time*42+i*13)%Math.max(1,ex.h-20);rr(ex.x+11,yy,ex.w-22,1,col);}
  ctx.restore();
  ctx.save();ctx.translate(ex.x+ex.w/2,ex.y+ex.h/2);ctx.rotate(time*.7);ctx.globalAlpha=.65;
  ctx.strokeStyle=col;ctx.beginPath();ctx.ellipse(0,0,ex.w*.25,ex.h*.36,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  txt(locked?'×':'➜',ex.x+ex.w/2,ex.y+ex.h/2+9,25,col);
}

/* ---------- SALA E HUD ---------- */
function drawLevel(){
  var L=game.level;drawBackdrop();
  // Névoa baixa, limitada ao chão.
  var fog=ctx.createLinearGradient(0,VH-115,0,VH);
  fog.addColorStop(0,'rgba(38,112,159,0)');fog.addColorStop(1,'rgba(38,112,159,.13)');
  rr(0,VH-115,VW,115,fog);
  // Malha do nível.
  for(var r=0;r<Core.H;r++)for(var c=0;c<Core.W;c++)if(L.grid[r]&&L.grid[r][c]===1)drawTile(c*TILE,r*TILE);
  (L.oneways||[]).forEach(drawPlatform);
  (L.movers||[]).forEach(function(m){drawPlatform(m);glow(m.x+8,m.y+3,Math.max(5,m.w-16),2,'#76efff',8);});
  (L.doors||[]).forEach(drawDoor);(L.plates||[]).forEach(drawPlate);
  (L.switches||[]).forEach(drawSwitch);(L.lasers||[]).forEach(drawLaser);
  if(L.key&&!L.key.got)drawKey(L.key);
  (L.orbs||[]).forEach(function(o){if(!o.got)drawOrb(o);});
  if(L.exit)drawExit(L.exit,L.hasKey&&!game.keyGot);
  (game.ghosts||[]).forEach(drawGhost);
  if(game.player)drawFigure(game.player,1,true);
  // Rasto de velocidade.
  if(game.player&&Math.abs(game.player.vx)>2){
    var p=game.player;ctx.save();ctx.globalAlpha=.42;
    for(var t=0;t<3;t++)glow(p.x-(p.vx>0?8+t*7:-p.w+8+t*7),p.y+10+t*6,7,2,t%2?'#9b76ff':'#53eaff',7);
    ctx.restore();
  }
  if(ring){
    ctx.save();ctx.globalAlpha=Math.max(0,1-ring.t/.9);ctx.strokeStyle='#62f3ff';ctx.lineWidth=4;
    ctx.shadowColor='#62f3ff';ctx.shadowBlur=20;ctx.beginPath();ctx.arc(ring.x,ring.y,ring.t*430,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.arc(ring.x,ring.y,ring.t*310,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  drawFX();
  if(flash>0){ctx.globalAlpha=flash*.3;rr(0,0,VW,VH,flashCol);ctx.globalAlpha=1;}
  drawHUD();drawTouch();
}
function drawHUD(){
  var L=game.level,guide=GUIDES[levelIdx]||['OBJETIVO',L.hint||'Explora a instalação.'];
  // Barra superior com secções.
  rr(0,0,VW,48,grad(0,0,VW,48,[[0,'rgba(3,8,22,.98)'],[1,'rgba(13,25,48,.96)']]));
  rr(0,46,VW,2,'#39dfff');glow(0,46,VW,1,'#39dfff',8);
  txt('TL // TEMPORAL LAB',14,16,9,'#65eaff','left');
  txt('SALA '+String(levelIdx+1).padStart(2,'0'),14,36,17,'#effaff','left');
  txt(L.name||'INSTALAÇÃO',130,32,12,'#a9c5df','left');
  var pct=Math.max(0,1-game.loopT/L.loopTime),bx=VW/2-135;
  txt('CONTAGEM DO CICLO',VW/2,11,9,'#8da9c9');
  roundRect(bx-3,16,276,12,6,'#081327');roundRect(bx,19,270,6,3,'#1d3453');
  roundRect(bx,19,270*pct,6,3,pct<.25?'#ff456b':'#46e5ff');
  for(var ti=1;ti<10;ti++)rr(bx+27*ti,17,1,10,'rgba(220,245,255,.25)');
  txt(game.loopT.toFixed(1)+'s',VW/2,41,12,pct<.25?'#ff8297':'#dffaff');
  var hx=VW-210;
  txt('ECOS '+(game.ghosts||[]).length,hx,29,12,'#65eaff');
  txt('CÉLULAS '+game.orbsGot+'/'+(L.orbs||[]).length,hx+94,29,11,'#c79aff');
  if(L.hasKey)txt(game.keyGot?'CHAVE ✓':'CHAVE —',hx-90,43,9,game.keyGot?'#63ffd0':'#ff8297');
  // Cartão de missão.
  panel(105,55,VW-210,53,'#42dfff');
  rr(119,65,3,33,'#5ceaff');
  txt(guide[0],VW/2,76,15,'#8cf1ff');
  txt(guide[1],VW/2,96,12,'#d7e8f7');
  // Pausa.
  roundRect(BTN.pause.x,BTN.pause.y,BTN.pause.w,BTN.pause.h,7,'#142d4b');
  strokeRound(BTN.pause.x,BTN.pause.y,BTN.pause.w,BTN.pause.h,7,'#65eaff',1);
  txt('Ⅱ',BTN.pause.x+28,BTN.pause.y+27,18,'#e9fcff');
}
function drawTouch(){
  if(!('ontouchstart'in window)&&!navigator.maxTouchPoints)return;
  function b(name,label,col){
    var q=BTN[name],active=held[name];
    ctx.save();ctx.globalAlpha=active?.82:.4;ctx.shadowColor=col;ctx.shadowBlur=active?17:6;
    roundRect(q.x,q.y,q.w,q.h,19,active?'#286b86':'#132943');ctx.restore();
    strokeRound(q.x+1,q.y+1,q.w-2,q.h-2,18,col,2);
    ctx.save();ctx.globalAlpha=.22;circle(q.x+q.w/2,q.y+q.h/2,24,col);ctx.restore();
    txt(label,q.x+q.w/2,q.y+q.h/2+9,28,'#eaffff');
  }
  b('left','◀','#68dfff');b('right','▶','#68dfff');b('jump','↑','#64ffd0');
  ctx.save();ctx.globalAlpha=.48;roundRect(BTN.rst.x,BTN.rst.y,BTN.rst.w,BTN.rst.h,12,'#302b4d');ctx.restore();
  strokeRound(BTN.rst.x,BTN.rst.y,BTN.rst.w,BTN.rst.h,12,'#ffd36b',1.5);
  txt('↻',BTN.rst.x+35,BTN.rst.y+46,27,'#ffd36b');
}

/* ---------- INTERFACE DOS MENUS ---------- */
function drawMenuBG(){
  drawBackdrop();
  // Grande dispositivo temporal ao fundo.
  ctx.save();ctx.translate(VW*.72,VH*.52);
  for(var i=0;i<5;i++){
    ctx.save();ctx.rotate(time*(i%2?.08:-.045)+i*.25);ctx.globalAlpha=.12+i*.025;
    ctx.strokeStyle=i%2?'#b66aff':'#4beaff';ctx.lineWidth=i===0?3:1.5;
    ctx.beginPath();ctx.ellipse(0,0,110+i*34,155+i*24,0,0,Math.PI*2);ctx.stroke();
    for(var j=0;j<8;j++){var a=j*Math.PI/4;circle(Math.cos(a)*(110+i*34),Math.sin(a)*(155+i*24),2.5,i%2?'#bd85ff':'#69efff');}
    ctx.restore();
  }
  ctx.restore();
  // Pequenos dados em suspensão.
  ctx.save();ctx.globalAlpha=.22;
  for(i=0;i<7;i++){
    var x=(i*163+time*11)%(VW+80)-40,y=90+(i%4)*100;
    line(x,y,x+42,y,'#55dfff',1);line(x+42,y,x+57,y+14,'#55dfff',1);
    circle(x+57,y+14,2,'#8ff5ff');
  }
  ctx.restore();
}
function drawLogo(){
  ctx.save();ctx.textAlign='left';ctx.font='bold 62px monospace';
  ctx.shadowColor='#36dfff';ctx.shadowBlur=28;ctx.fillStyle='#e6fbff';
  ctx.fillText('TIME',70,164);ctx.shadowColor='#a75bff';ctx.shadowBlur=26;ctx.fillStyle='#cba5ff';
  ctx.fillText('LOOP',70,226);ctx.restore();
  glow(72,240,240,3,'#52eaff',13);
  txt('A REALIDADE É APENAS MAIS UM CICLO',72,270,11,'#9cb9d7','left');
  txt('PROJETO TEMPORAL  //  TERMINAL 07',72,294,9,'#54dfff','left');
  // Pequena assinatura de energia.
  for(var i=0;i<12;i++){
    var xx=72+i*20;rr(xx,306,12,2,i<Math.floor((Math.sin(time*2)+1)*5+2)?'#5aeaff':'#20344e');
  }
}
function button(label,x,y,w,h,fn,disabled){
  var bg=grad(x,y,w,h,disabled?[[0,'#263047'],[1,'#101a2b']]:[[0,'#27496b'],[.18,'#1b3555'],[1,'#0b172b']]);
  roundRect(x+2,y+4,w,h,8,'rgba(0,0,0,.35)');
  ctx.save();if(!disabled){ctx.shadowColor='#3edfff';ctx.shadowBlur=15;}
  roundRect(x,y,w,h,8,bg);ctx.restore();
  strokeRound(x+.5,y+.5,w-1,h-1,8,disabled?'#35445c':'#58dfff',1.4);
  rr(x+8,y+4,w-16,2,disabled?'#43516a':'#77edff');
  rr(x+10,y+10,2,h-20,disabled?'#46516a':'#4ac9ed');
  rr(x+w-12,y+10,2,h-20,disabled?'#46516a':'#4ac9ed');
  txt(label,x+w/2,y+h/2+7,17,disabled?'#68758a':'#e7faff');
  if(!disabled)menuItems.push({x:x,y:y,w:w,h:h,fn:fn});
}
function heading(title,sub){
  txt(title,VW/2,78,30,'#e5faff');
  glow(VW/2-120,91,240,2,'#4fe4ff',10);
  if(sub)txt(sub,VW/2,116,11,'#92b4d1');
}
function render(){
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(SCALE,0,0,SCALE,0,0);
  if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  setItems([]);
  if(state==='play'||state==='pause'||state==='win')drawLevel();
  if(state==='menu'){
    drawMenuBG();drawLogo();
    // Nave de exploração em silhueta.
    ctx.save();ctx.globalAlpha=.62;ctx.translate(690,350);
    ctx.fillStyle='#142d4b';ctx.beginPath();ctx.moveTo(-100,25);ctx.lineTo(-35,-5);ctx.lineTo(70,0);ctx.lineTo(112,28);ctx.lineTo(45,45);ctx.lineTo(-70,43);ctx.closePath();ctx.fill();
    strokeRound(-100,8,210,36,12,'#4a8bb0',1);glow(-12,33,45,3,'#55eaff',12);
    ctx.restore();
    panel(55,335,350,230,'#4beaff');
    txt('ACESSO AO SISTEMA',78,366,10,'#70eaff','left');
    button('INICIAR MISSÃO',82,390,295,48,startSelect,false);
    button('CONTINUAR  //  SALA '+Math.min(save.unlocked,LEVELS.length),
      82,450,295,42,function(){startPlay(Math.min(save.unlocked,LEVELS.length)-1);},save.unlocked<=1);
    button('OPÇÕES',82,503,140,42,function(){state='options';},false);
    button('CRÉDITOS',237,503,140,42,function(){state='credits';},false);
    txt('BUILD 02.7  •  TEMPORAL DIVISION',VW-18,VH-13,9,'#6787a8','right');
  } else if(state==='select'){
    drawMenuBG();heading('SELECIONA UMA SALA','INSTALAÇÃO TEMPORAL  //  ACESSO AUTORIZADO: '+Math.min(save.unlocked,LEVELS.length)+' / '+LEVELS.length);
    for(var i=0;i<LEVELS.length;i++){
      var cx=90+(i%5)*170,cy=145+Math.floor(i/5)*91,locked=i+1>save.unlocked;
      (function(idx,lock,x,y){
        panel(x-5,y-5,140,78,lock?'#34445c':'#42dfff');
        button((lock?'BLOQUEADA':'SALA '+String(idx+1).padStart(2,'0')),
          x,y,130,68,function(){if(!lock)startPlay(idx);},lock);
      })(i,locked,cx,cy);
    }
    button('VOLTAR',22,VH-65,145,45,quitMenu,false);
  } else if(state==='options'){
    drawMenuBG();heading('CONFIGURAÇÕES','PREFERÊNCIAS DO SISTEMA');
    panel(VW/2-205,160,410,265,'#4beaff');
    button('EFEITOS SONOROS: '+(save.opts.sound?'ON':'OFF'),VW/2-150,190,300,52,function(){save.opts.sound=!save.opts.sound;persist();},false);
    button('MÚSICA: '+(save.opts.music?'ON':'OFF'),VW/2-150,258,300,52,function(){
      save.opts.music=!save.opts.music;persist();
      if(window.AudioSys){try{if(save.opts.music)AudioSys.startMusic();else AudioSys.stopMusic();}catch(e){}}
    },false);
    button('REINICIAR PROGRESSO',VW/2-150,326,300,52,function(){save.unlocked=1;persist();},false);
    button('VOLTAR',VW/2-150,435,300,50,quitMenu,false);
  } else if(state==='credits'){
    drawMenuBG();heading('CRÉDITOS','TEMPORAL DIVISION // PROJETO 07');
    panel(VW/2-260,155,520,250,'#a66aff');
    txt('TIME LOOP',VW/2,215,29,'#80edff');
    txt('Um jogo de plataformas e puzzles temporais',VW/2,260,15,'#d1e4f7');
    txt('Desenvolvido em JavaScript e Canvas 2D',VW/2,294,13,'#93b4d3');
    txt('Arte procedural • Ecos • Viagem no tempo',VW/2,326,12,'#bca2e8');
    txt('Obrigado por explorares o ciclo.',VW/2,365,16,'#70ffd0');
    button('VOLTAR',VW/2-150,445,300,50,quitMenu,false);
  } else if(state==='pause'){
    ctx.fillStyle='rgba(2,5,17,.83)';ctx.fillRect(0,0,VW,VH);
    panel(VW/2-205,125,410,340,'#4beaff');
    heading('SISTEMA EM PAUSA','A SIMULAÇÃO FOI SUSPENSA');
    button('RETOMAR',VW/2-145,210,290,52,togglePause,false);
    button('REINICIAR SALA',VW/2-145,278,290,52,function(){freshGame(levelIdx);},false);
    button('ABANDONAR MISSÃO',VW/2-145,346,290,52,quitMenu,false);
  } else if(state==='win'){
    ctx.fillStyle='rgba(2,10,23,.84)';ctx.fillRect(0,0,VW,VH);
    panel(VW/2-260,105,520,380,'#55ffd0');
    heading('SALA CONCLUÍDA','SINCRONIZAÇÃO TEMPORAL ESTÁVEL');
    txt('SALA '+(levelIdx+1)+'  //  '+game.level.name,VW/2,180,15,'#dffaff');
    txt('CICLOS: '+stats.loops+'     ECOS: '+game.ghosts.length+
      '     CÉLULAS: '+game.orbsGot+'/'+game.level.orbs.length,VW/2,215,13,'#b7d4e9');
    if(levelIdx+1<LEVELS.length)button('PRÓXIMA SALA',VW/2-145,270,290,52,function(){startPlay(levelIdx+1);},false);
    else txt('ESCAPASTE DA INSTALAÇÃO!',VW/2,300,20,'#ffd66b');
    button('REPETIR SALA',VW/2-145,340,290,48,function(){freshGame(levelIdx);},false);
    button('MENU PRINCIPAL',VW/2-145,400,290,48,quitMenu,false);
  } else if(state==='error'){
    drawMenuBG();panel(VW/2-300,150,600,245,'#ff5577');
    heading('FALHA DE SINCRONIZAÇÃO','O MOTOR NÃO CONSEGUIU INICIAR A SALA');
    txt(errorMessage,VW/2,245,13,'#ffd9e2');
    txt('O progresso anterior foi preservado.',VW/2,280,12,'#a9c6df');
    button('VOLTAR À SELEÇÃO',VW/2-150,320,300,50,startSelect,false);
    button('MENU PRINCIPAL',VW/2-150,380,300,45,quitMenu,false);
  }
  ctx.setTransform(1,0,0,1,0,0);
}

/* ---------- SIMULAÇÃO ---------- */
function frame(now){
  requestAnimationFrame(frame);
  if(!last)last=now;
  var dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;updateFX(dt);
  if(state==='play'&&game){
    acc+=dt;
    while(acc>=Core.TICK){
      acc-=Core.TICK;
      var input={left:held.left,right:held.right,jumpHeld:held.jump,jumpPressed:jumpEdge};
      jumpEdge=false;
      var ev=Core.stepGame(game,input)||{};
      if(ev.keyGot){sfx('key');burst(game.player.x+10,game.player.y+10,'#ffe27a',25,3);}
      if(ev.died){sfx('death');flash=1;flashCol='#ff335f';shake=8;burst(game.player.x+10,game.player.y+14,'#ff456b',30,4);}
      if(ev.loopReset){
        sfx('reset');flash=1;flashCol='#55eaff';
        ring={x:game.level.spawn.x+10,y:game.level.spawn.y+14,t:0};
        stats.loops=game.loopIndex;burst(ring.x,ring.y,'#55eaff',38,4);
      }
      if(ev.win){
        sfx('win');state='win';releaseAll();
        save.unlocked=Math.max(save.unlocked,Math.min(LEVELS.length,levelIdx+2));persist();
      }
    }
  }
  if(flash>0)flash=Math.max(0,flash-dt*2.2);
  if(ring){ring.t+=dt;if(ring.t>.9)ring=null;}
  render();
}
seedAmbient();
requestAnimationFrame(frame);
})();
