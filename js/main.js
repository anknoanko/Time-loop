/* TIME LOOP - main.js
   COSMIC EXPLORER - NEBULA CINEMATIC EDITION
   v7: joystick visível no canto inferior esquerdo, por baixo do astronauta, funciona em 2D e 3D.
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
canvas.style.zIndex='1';canvas.style.background='transparent';
var touchDevice=('ontouchstart' in window)||((navigator.maxTouchPoints||0)>0);
var touchBar=null;
var DPR=Math.min(window.devicePixelRatio||1,2), SCALEX=1, SCALEY=1;
var touchButtons=[];
function isFullScreen(){return !!(document.fullscreenElement||document.webkitFullscreenElement||document.body.classList.contains('tl-pseudo-fullscreen'));}
canvas.style.touchAction='none'; canvas.style.webkitTapHighlightColor='transparent';
document.body.style.margin='0';document.body.style.overflow='hidden';document.body.style.background='#030615';

function resize(){
  var screenW = Math.max(1, window.innerWidth);
  var screenH = Math.max(180, window.innerHeight);
  var scale = Math.min(screenW / VW, screenH / VH);
  var cssW = VW * scale, cssH = VH * scale;
  var offsetX = (screenW - cssW) / 2;
  var offsetY = (screenH - cssH) / 2;

  document.body.style.background = '#030615';

  canvas.style.position = 'absolute';
  canvas.style.transform = 'none';
  canvas.style.left = offsetX + 'px';
  canvas.style.top = offsetY + 'px';
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  canvas.width = Math.max(1, Math.round(cssW * DPR));
  canvas.height = Math.max(1, Math.round(cssH * DPR));
  SCALEX = canvas.width / VW;
  SCALEY = canvas.height / VH;

  if (window.TL3D && TL3D.ready) {
    TL3D.resize(offsetX, offsetY, cssW, cssH);
  }

  if (touchBar) {
    touchBar.style.height = 'auto';
    touchBar.style.background = 'transparent';
    touchBar.style.borderTop = 'none';
    touchBar.style.boxShadow = 'none';
    touchBar.style.padding = '0 14px calc(14px + env(safe-area-inset-bottom)) 14px';
    touchBar.style.gap = '6px';
    touchButtons.forEach(function(b){
      b.style.height = '50px';
      b.style.minWidth = '50px';
      b.style.width = '50px';
      b.style.maxWidth = '50px';
      b.style.flex = '0 0 50px';
      b.style.borderRadius = '14px';
      b.style.fontSize = '21px';
    });
    if (joystickBase) {
      joystickBase.style.width = '120px';
      joystickBase.style.height = '120px';
      joystickBase.style.minWidth = '120px';
      joystickBase.style.maxWidth = '120px';
    }
  }
}
window.addEventListener('resize',resize);
document.addEventListener('fullscreenchange',resize);
document.addEventListener('webkitfullscreenchange',resize);
resize();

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
var moveAxis=0,joystickPointer=null,joystickBase=null,joystickThumb=null;
var touchJumpGrace=0;
var stats={loops:0};
var tutorialTip='',tutorialTipTime=0,tutorialTipKind='info';
var BTN={left:{x:20,y:VH-120,w:90,h:90},right:{x:125,y:VH-120,w:90,h:90},jump:{x:VW-130,y:VH-135,w:105,h:105},rst:{x:VW-245,y:VH-95,w:70,h:70},pause:{x:VW-70,y:10,w:56,h:40}};

/* ===== TOUCHBAR TRANSPARENTE SOBRE O JOGO ===== */
function makeTouchBar(){
  if(!touchDevice)return;

  touchBar=document.createElement('div');
  touchBar.id='time-loop-touchbar';

  touchBar.style.cssText=
    'position:fixed;left:0;right:0;bottom:0;height:auto;' +
    'padding:0 14px calc(14px + env(safe-area-inset-bottom));' +
    'box-sizing:border-box;display:flex;align-items:flex-end;' +
    'justify-content:space-between;gap:6px;flex-wrap:nowrap;overflow:visible;' +
    'background:transparent;border-top:none;z-index:9999;' +
    'touch-action:none;user-select:none;-webkit-user-select:none;' +
    '-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;' +
    'pointer-events:none;';

  touchBar.addEventListener('contextmenu',function(e){e.preventDefault();e.stopPropagation();},true);
  touchBar.addEventListener('selectstart',function(e){e.preventDefault();e.stopPropagation();},true);

  joystickBase=document.createElement('div');
  joystickBase.setAttribute('role','group');
  joystickBase.setAttribute('aria-label','Joystick de movimento');
  joystickBase.style.cssText=
    'position:fixed;left:18px;bottom:calc(18px + env(safe-area-inset-bottom));' +
    'width:120px;height:120px;min-width:120px;max-width:120px;box-sizing:border-box;' +
    'border:none;border-radius:50%;background:transparent;' +
    'opacity:0;touch-action:none;pointer-events:auto;z-index:10000;' +
    'user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;';

  var joystickTrack=document.createElement('div');
  joystickTrack.style.cssText='position:absolute;left:50%;top:50%;width:42px;height:42px;margin:-21px 0 0 -21px;border-radius:50%;pointer-events:none;opacity:0;';
  joystickThumb=document.createElement('div');
  joystickThumb.style.cssText='position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;pointer-events:none;transform:translate(0px,0px);opacity:0;';
  joystickBase.appendChild(joystickTrack);
  joystickBase.appendChild(joystickThumb);

  function setJoystickFromPointer(e){
    if(!joystickBase)return;
    var r=joystickBase.getBoundingClientRect();
    var max=Math.max(12,r.width/2-joystickThumb.offsetWidth/2-5);
    var dx=e.clientX-(r.left+r.width/2);
    var dy=e.clientY-(r.top+r.height/2);
    var len=Math.hypot(dx,dy);
    if(len>max){dx=dx/len*max;dy=dy/len*max;}
    var raw=dx/max;
    moveAxis=Math.abs(raw)<0.15?0:(raw>0?(raw-0.15)/0.85:(raw+0.15)/0.85);
    moveAxis=Math.max(-1,Math.min(1,moveAxis));
    joystickThumb.style.transform='translate('+dx+'px,'+dy+'px)';
  }
  function resetJoystick(){moveAxis=0;joystickPointer=null;if(joystickThumb)joystickThumb.style.transform='translate(0px,0px)';}

  joystickBase.addEventListener('pointerdown',function(e){
    e.preventDefault();e.stopPropagation();
    if(joystickPointer!==null)return;
    joystickPointer=e.pointerId;
    try{joystickBase.setPointerCapture(e.pointerId);}catch(err){}
    setJoystickFromPointer(e);
  });
  joystickBase.addEventListener('pointermove',function(e){
    if(e.pointerId!==joystickPointer)return;
    e.preventDefault();e.stopPropagation();setJoystickFromPointer(e);
  });
  function joystickEnd(e){if(e.pointerId!==joystickPointer)return;e.preventDefault();e.stopPropagation();resetJoystick();}
  joystickBase.addEventListener('pointerup',joystickEnd);
  joystickBase.addEventListener('pointercancel',joystickEnd);
  joystickBase.addEventListener('lostpointercapture',joystickEnd);
  touchBar.appendChild(joystickBase);

  function add(label,control,wide){
    var b=document.createElement('button');
    b.type='button';
    if(control==='rst'){
      b.innerHTML='<svg viewBox="0 0 48 48" width="28" height="28" aria-hidden="true" focusable="false"><defs><linearGradient id="tlEchoIcon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3ffff"/><stop offset=".48" stop-color="#69f5ee"/><stop offset="1" stop-color="#3d8cff"/></linearGradient></defs><path d="M15 18a9 9 0 0 1 18 0v5l4 5v9H11v-9l4-5z" fill="url(#tlEchoIcon)" fill-opacity=".72" stroke="#d9ffff" stroke-width="2" stroke-linejoin="round"/><path d="M18 18a6 6 0 0 1 12 0v4H18z" fill="#102c50" stroke="#baffff" stroke-width="1.5"/><path d="M17 29l-4 5m18-5 4 5M19 37l-2 5m12-5 2 5" fill="none" stroke="#aafffb" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="27" r="2" fill="#fff"/><path d="M7 12q5-7 12-7M7 12l1-6m-1 6 6 1" fill="none" stroke="#8effef" stroke-width="2" stroke-linecap="round"/></svg>';
    }else{
      b.textContent=label;
    }
    b.dataset.wide=wide?'1':'0';
    touchButtons.push(b);
    b.setAttribute('aria-label',control);

    b.style.cssText=
      'height:54px;min-width:54px;width:54px;flex:0 0 54px;' +
      'border:2px solid '+(control==='jump'?'rgba(140,240,212,.85)':'rgba(185,160,255,.85)')+';' +
      'border-radius:16px;display:flex;align-items:center;justify-content:center;' +
      'background:rgba(10,28,58,0.55);' +
      'color:#fff2df;font:bold 27px monospace;' +
      'box-shadow:0 0 16px rgba(80,200,220,0.35),inset 0 1px 4px rgba(255,255,255,.18);' +
      'backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);' +
      'touch-action:none;pointer-events:auto;' +
      'user-select:none;-webkit-user-select:none;' +
      '-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;' +
      'outline:none;';

    b.addEventListener('contextmenu',function(e){e.preventDefault();e.stopPropagation();},true);
    b.addEventListener('selectstart',function(e){e.preventDefault();e.stopPropagation();},true);

    b.addEventListener('pointerdown',function(e){
      e.preventDefault();e.stopPropagation();
      try{b.setPointerCapture(e.pointerId);}catch(err){}
      if(control==='rst'){restart();return;}
      if(control==='jump'&&!held.jump){jumpEdge=true;touchJumpGrace=0;}
      held[control]=true;
    });
    function up(e){
      e.preventDefault();e.stopPropagation();
      if(control!=='rst'){
        held[control]=false;
        if(control==='jump')touchJumpGrace=12;
      }
    }
    b.addEventListener('pointerup',up);
    b.addEventListener('pointercancel',up);
    b.addEventListener('lostpointercapture',up);

    touchBar.appendChild(b);
  }

  add('↻','rst',true);
  add('↑','jump',false);

  document.body.appendChild(touchBar);
  resize();
}

makeTouchBar();

document.addEventListener('contextmenu',function(e){
  var target=e.target;
  if(target&&target.closest&&target.closest('#time-loop-touchbar')){e.preventDefault();e.stopPropagation();}
},true);
document.addEventListener('selectstart',function(e){
  var target=e.target;
  if(target&&target.closest&&target.closest('#time-loop-touchbar')){e.preventDefault();e.stopPropagation();}
},true);

function hit(b,p){return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h;}
function releaseAll(){ptrBtn={};held.left=held.right=held.jump=false;jumpEdge=false;touchJumpGrace=0;moveAxis=0;joystickPointer=null;if(joystickThumb)joystickThumb.style.transform='translateX(0px)';}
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
    acc=0;stats.loops=0;flash=0;ring=null;shake=0;particles=[];releaseAll();seedWorld();
    tutorialTip='';tutorialTipTime=0;tutorialTipKind='info';
    if(i===0){tutorialTip='DICA: quando o ciclo terminar, nasce uma sombra que repete os teus movimentos.';tutorialTipTime=12;}
    else if(i===1){tutorialTip='EXPERIMENTA: passa pelo botão e deixa a tua sombra repetir esse percurso.';tutorialTipTime=10;}
    else if(i===2){tutorialTip='PLANEIA: usa a tua sombra e o personagem em conjunto para resolver o puzzle.';tutorialTipTime=10;}
    state='play';
  }catch(err){console.error('TIME LOOP:',err);errorMessage='Não foi possível carregar a sala '+(i+1)+'. Verifica a sua definição em levels.js.';state='error';}
}
function startSelect(){state='select';releaseAll();}
function startPlay(i){freshGame(i);}
function quitMenu(){state='menu';releaseAll();}
function restart(){if(state==='play'&&game)game.loopT=game.level.loopTime;}
window.TLRestartRoom=function(){
  if(state!=='play'&&state!=='pause'&&state!=='win')return false;
  freshGame(levelIdx);releaseAll();
  try{window.dispatchEvent(new Event('tl-room-restarted'));}catch(e){}
  return true;
};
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
  e.preventDefault();
  if(window.AudioSys){try{AudioSys.unlock();if(save.opts.music)AudioSys.startMusic();}catch(err){}}
  try{canvas.setPointerCapture(e.pointerId);}catch(err){}
  var p=point(e);
  if(state==='play'&&hit(BTN.pause,p)){pause();return;}
  else handleMenu(p);
},{passive:false});
function endPointer(e){var b=ptrBtn[e.pointerId];if(!b)return;delete ptrBtn[e.pointerId];var still=false;for(var k in ptrBtn)if(ptrBtn[k]===b)still=true;if(!still)held[b]=false;}
canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);canvas.addEventListener('lostpointercapture',endPointer);

/* ===== UTILITÁRIOS GRÁFICOS ===== */
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function round(x,y,w,h,r,c){if(w<=0||h<=0)return;r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();ctx.fillStyle=c;ctx.fill();}
function outline(x,y,w,h,r,c,l){if(w<=0||h<=0)return;r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();ctx.strokeStyle=c;ctx.lineWidth=l||1;ctx.stroke();}
function line(x,y,x2,y2,c,w){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=c;ctx.lineWidth=w||1;ctx.stroke();}
function circle(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
function ellipse(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
function poly(points,fill,stroke,lineWidth){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(var i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth||1;ctx.stroke();}}
function bevel(x,y,w,h,light,dark){poly([[x,y],[x+w,y],[x+w-3,y+3],[x+3,y+3]],light);poly([[x,y],[x+3,y+3],[x+3,y+h-2],[x,y+h]],'rgba(220,246,255,.18)');poly([[x+w,y],[x+w-3,y+3],[x+w-3,y+h-2],[x+w,y+h]],dark);}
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
  for(var k=0;k<8;k++){
    var sx=(k*149+time*(13+k*2))%(VW+80)-40, sy=(k*71+Math.sin(time*.5+k)*35)%VH;
    ctx.save();ctx.globalAlpha=.12+.08*Math.sin(time*2+k);ctx.shadowColor='#75dfff';ctx.shadowBlur=8;
    line(sx,sy,sx-12,sy-2,'#8cecff',1);ctx.restore();
  }
  for(i=0;i<debris.length;i++){var d=debris[i];ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.r+time*.15);ctx.globalAlpha=.18;rect(-d.s/2,-d.s/2,d.s,d.s,'#8bdcff');ctx.restore();}
  for(i=0;i<particles.length;i++){var p=particles[i];ctx.save();ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.shadowColor=p.col;ctx.shadowBlur=9;circle(p.x,p.y,p.size,p.col);ctx.restore();}
  ctx.globalAlpha=1;
}
function drawStars(){
  for(var i=0;i<stars.length;i++){var s=stars[i];ctx.globalAlpha=.25+.45*(.5+.5*Math.sin(time*1.5+s.p));circle(s.x,s.y,s.r,'#b7dfff');}
  ctx.globalAlpha=1;
}

function drawNebulaLayers(){
  ctx.save();
  for(var i=0;i<6;i++){
    var x=70+i*110+Math.sin(time*.08+i)*18;
    var y=130+(i%3)*95+Math.cos(time*.1+i)*14;
    var rx=150+(i%2)*60, ry=42+(i%3)*18;
    ctx.save();ctx.translate(x,y);ctx.rotate(-.32);
    var g=ctx.createRadialGradient(0,0,4,0,0,rx);
    g.addColorStop(0,i%2?'rgba(48,168,255,.16)':'rgba(18,110,245,.13)');
    g.addColorStop(.55,'rgba(10,55,140,.05)');
    g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.scale(1,ry/rx);ctx.beginPath();ctx.arc(0,0,rx,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
function drawDistantCity(){
  ctx.save();
  // Giant orange planet rising on the right
  var px=VW*0.86, py=VH*0.46, pr=218;
  ctx.save();
  ctx.shadowColor='#ff6b2b';ctx.shadowBlur=48;
  var rim=ctx.createRadialGradient(px-pr*.22,py-pr*.42,pr*.55,px,py,pr*1.04);
  rim.addColorStop(0,'rgba(255,170,92,.45)');rim.addColorStop(.78,'rgba(255,95,30,.28)');rim.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=rim;ctx.beginPath();ctx.arc(px,py,pr*1.06,0,Math.PI*2);ctx.fill();
  ctx.restore();

  var pg=ctx.createRadialGradient(px-pr*.32,py-pr*.55,pr*.08,px+pr*.1,py+pr*.15,pr*1.12);
  pg.addColorStop(0,'#ffb870');pg.addColorStop(.26,'#c85223');pg.addColorStop(.58,'#4f1d14');pg.addColorStop(1,'#0d0609');
  circle(px,py,pr,pg);

  ctx.save();ctx.beginPath();ctx.arc(px,py,pr,0,Math.PI*2);ctx.clip();
  for(var k=-3;k<=3;k++){
    ctx.globalAlpha=.14;
    ellipse(px+k*24,py+k*32,pr*1.05,14+Math.abs(k)*3,k%2?'#ff9854':'#1c090a');
  }
  // Thin bright crescent rim along top-left
  ctx.globalAlpha=.9;ctx.strokeStyle='#ffd4a0';ctx.lineWidth=3.5;
  ctx.beginPath();ctx.arc(px,py,pr-1.5,Math.PI*1.02,Math.PI*1.78);ctx.stroke();
  ctx.restore();

  // Smaller dark cratered moon
  var mx=px-pr*1.26, my=py-pr*0.30, mr=31;
  var mg=ctx.createRadialGradient(mx+mr*.35,my-mr*.3,3,mx,my,mr*1.1);
  mg.addColorStop(0,'#7e645b');mg.addColorStop(.45,'#2a1c1b');mg.addColorStop(1,'#090609');
  circle(mx,my,mr,mg);
  ctx.save();ctx.globalAlpha=.35;
  circle(mx-8,my+5,6,'#110a0d');circle(mx+7,my-9,4,'#190f12');circle(mx+10,my+8,5,'#0e080b');
  ctx.restore();
  ctx.restore();
}
function drawCeiling(){ }
function drawTechOverlay(){
  ctx.save();
  var pulse=.5+.5*Math.sin(time*1.8);
  for(var i=0;i<4;i++){
    var yy=VH*.61+i*13;
    ctx.globalAlpha=.045+i*.018;
    ctx.strokeStyle=i%2?'#b16cff':'#4deaff';ctx.lineWidth=1.2;
    ctx.beginPath();ctx.ellipse(VW*.5,yy,VW*(.28+i*.065),18+i*5,-.025,Math.PI,Math.PI*2);ctx.stroke();
  }
  for(var side=0;side<2;side++){
    var x=side?VW-34:34;
    ctx.globalAlpha=.48;round(x-12,112,24,250,5,'rgba(8,24,48,.72)');
    outline(x-12,112,24,250,5,'rgba(83,211,255,.45)',1);
    for(var j=0;j<8;j++){
      var yy=128+j*27;
      rect(x-7,yy,14,2,j%2?'#a56aff':'#50eaff');
      ctx.globalAlpha=.22+.22*pulse;glow(x-3,yy+7,6,2,j%2?'#b56cff':'#5cecff',7);
      ctx.globalAlpha=.48;
    }
  }
  ctx.globalAlpha=.045;for(var sy=0;sy<VH;sy+=5)rect(0,sy,VW,1,'#a9dfff');
  for(var k=0;k<6;k++){
    var hx=VW*(.12+k*.15),hy=88+Math.sin(time*.7+k*1.9)*13;
    ctx.globalAlpha=.25+.2*pulse;line(hx-9,hy,hx+9,hy,'#69eaff',1);line(hx,hy-5,hx,hy+5,'#69eaff',1);circle(hx,hy,2,'#d7fbff');
  }
  ctx.restore();
}
function drawFloorGrid(){
  var fog=ctx.createLinearGradient(0,VH*.68,0,VH);fog.addColorStop(0,'rgba(9,24,58,0)');fog.addColorStop(1,'rgba(24,61,112,.23)');rect(0,VH*.68,VW,VH*.32,fog);
  ctx.save();ctx.globalAlpha=.12;ctx.strokeStyle='#4bd9f4';ctx.lineWidth=1;
  for(var x=-VW;x<VW*2;x+=64){ctx.beginPath();ctx.moveTo(VW/2+(x-VW/2)*.22,VH*.72);ctx.lineTo(x,VH);ctx.stroke();}
  for(var y=VH*.76;y<VH;y+=22){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(VW,y);ctx.stroke();}
  ctx.restore();
}
function drawSideMachinery(){ }
function drawDepthArchitecture(){
  ctx.save();
  var pulse=.5+.5*Math.sin(time*1.25);
  for(var i=0;i<6;i++){
    var x=35+i*178, y=116+(i%2)*34, h=235+(i%3)*32, w=34+(i%2)*10;
    ctx.globalAlpha=.28;
    poly([[x,y],[x+w,y-8],[x+w+12,y+2],[x+12,y+10]],'#263b61','#6688ad',1);
    poly([[x,y],[x+12,y+10],[x+12,y+h],[x,y+h-8]],'#101d39','#3b6386',1);
    poly([[x+12,y+10],[x+w+12,y+2],[x+w+12,y+h-8],[x+12,y+h]],'#1b2c4e','#55769a',1);
    ctx.globalAlpha=.3+.12*pulse;glow(x+15,y+35,3,h-65,i%2?'#a16aff':'#50eaff',9);
    for(var k=0;k<5;k++){ctx.globalAlpha=.25;rect(x+17,y+52+k*31,w-4,2,'#9cc9e8');}
  }
  ctx.globalAlpha=.11;ctx.strokeStyle='#7ceaff';ctx.lineWidth=1;
  for(var j=-5;j<=5;j++){ctx.beginPath();ctx.moveTo(VW*.5+j*18,VH*.67);ctx.lineTo(VW*.5+j*155,VH);ctx.stroke();}
  ctx.restore();
}
function drawBackdrop(){
  rect(0,0,VW,VH,gradient(0,0,VW,VH,[[0,'#01030b'],[.45,'#03091a'],[.82,'#051128'],[1,'#020612']]));
  // Atmospheric blue glow on left/center
  var nb=ctx.createRadialGradient(VW*.22,VH*.36,10,VW*.22,VH*.36,360);
  nb.addColorStop(0,'rgba(22,125,255,.26)');nb.addColorStop(.5,'rgba(12,68,165,.12)');nb.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=nb;ctx.fillRect(0,0,VW,VH);
  // Warm rim glow from right-hand orange planet
  var og=ctx.createRadialGradient(VW*.88,VH*.42,30,VW*.88,VH*.42,420);
  og.addColorStop(0,'rgba(255,110,38,.28)');og.addColorStop(.45,'rgba(170,52,20,.13)');og.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=og;ctx.fillRect(0,0,VW,VH);
  drawNebulaLayers();drawStars();drawDistantCity();drawParticles();
  var vign=ctx.createRadialGradient(VW/2,VH/2,210,VW/2,VH/2,700);
  vign.addColorStop(0,'rgba(0,0,0,0)');vign.addColorStop(1,'rgba(0,0,8,.42)');
  ctx.fillStyle=vign;ctx.fillRect(0,0,VW,VH);
}

function drawTile(x,y){
  ctx.save();
  // Dark craggy rock body
  round(x,y+2,TILE,TILE-2,3,gradient(x,y,TILE,TILE,[[0,'#38455c'],[.28,'#1e2636'],[.7,'#111622'],[1,'#090c14']]));
  // Rocky facet highlights & cracks
  poly([[x+2,y+8],[x+12,y+6],[x+15,y+16],[x+5,y+19]],'rgba(105,130,170,.16)');
  poly([[x+16,y+13],[x+29,y+11],[x+27,y+25],[x+15,y+27]],'rgba(0,0,0,.35)');
  circle(x+9,y+24,3.2,'rgba(0,0,0,.42)');
  circle(x+23,y+9,2.2,'rgba(140,175,220,.15)');
  // Neon cyan top rim glow
  ctx.save();ctx.shadowColor='#00d4ff';ctx.shadowBlur=12;
  rect(x,y,TILE,4,'#00bfff');
  rect(x,y,TILE,1.8,'#c8f8ff');
  ctx.restore();
  ctx.restore();
}
function drawPlatform(o){
  ctx.save();
  // Shadow underneath
  ctx.globalAlpha=.45;
  poly([[o.x+4,o.y+o.h-1],[o.x+o.w-4,o.y+o.h-1],[o.x+o.w-10,o.y+o.h+16],[o.x+o.w*.5,o.y+o.h+22],[o.x+12,o.y+o.h+14]],'#060a12');
  ctx.globalAlpha=1;
  // Rugged tapered underside
  poly([[o.x,o.y+4],[o.x+o.w,o.y+4],[o.x+o.w-4,o.y+o.h+6],[o.x+o.w*.68,o.y+o.h+15],[o.x+o.w*.34,o.y+o.h+12],[o.x+5,o.y+o.h+5]],
       gradient(o.x,o.y,o.w,o.h+16,[[0,'#3b4861'],[.35,'#1e2636'],[1,'#090d16']]));
  // Facets
  for(var xx=o.x+8;xx<o.x+o.w-12;xx+=22){
    poly([[xx,o.y+7],[xx+14,o.y+6],[xx+11,o.y+o.h+4],[xx+2,o.y+o.h+2]],'rgba(120,150,195,.12)');
  }
  // Electric cyan glowing top surface
  ctx.save();ctx.shadowColor='#00d4ff';ctx.shadowBlur=16;
  round(o.x-1,o.y,o.w+2,6,3,'#00c8ff');
  rect(o.x+2,o.y+1,o.w-4,2,'#d4f9ff');
  ctx.restore();
  ctx.restore();
}
function drawDoor(d){
  var open=game.groups&&game.groups[d.g]>0;
  if(open){ctx.save();ctx.globalAlpha=.2+.12*Math.sin(time*4);ctx.shadowColor='#8df0d0';ctx.shadowBlur=25;round(d.x,d.y,d.w,d.h,8,'#75d9bd');ctx.restore();for(var i=0;i<6;i++){var yy=d.y+(time*55+i*23)%Math.max(1,d.h);line(d.x+5,yy,d.x+d.w-5,yy,'#c7ffe9',1);}return;}
  poly([[d.x+d.w-5,d.y+4],[d.x+d.w+3,d.y+9],[d.x+d.w+3,d.y+d.h+5],[d.x+d.w-5,d.y+d.h]],'#101b31','#526b8b',1);round(d.x+3,d.y+5,d.w-6,d.h,7,'#171f35');round(d.x,d.y,d.w,d.h,7,gradient(d.x,d.y,d.w,d.h,[[0,'#667b98'],[.18,'#35445f'],[1,'#141b30']]));outline(d.x,d.y,d.w,d.h,7,'#d9b08e',3);rect(d.x+5,d.y+5,4,d.h-10,'#8e6471');rect(d.x+d.w-9,d.y+5,4,d.h-10,'#8e6471');
  for(var y=d.y+12;y<d.y+d.h-8;y+=17){line(d.x+12,y,d.x+d.w-12,y,'#b27b72',2);circle(d.x+d.w/2,y+3,2,'#f2bd8c');}
  var scan=d.y+(time*42%Math.max(1,d.h));glow(d.x+8,scan,d.w-16,2,'#f0b17d',10);
}
function drawPlate(p){
  var c=p.pressed?'#8df0ce':'#d99b76',pulse=.65+.35*Math.sin(time*7);
  ctx.save();ctx.shadowColor=c;ctx.shadowBlur=p.pressed?22:10;
  round(p.x-4,p.y+3,p.w+8,9,4,'#111d33');outline(p.x-4,p.y+3,p.w+8,9,4,'#617f9e',1);
  round(p.x,p.y,p.w,p.pressed?4:7,2,c);line(p.x+4,p.y+2,p.x+p.w-4,p.y+2,'#fff0d6',1);
  if(p.pressed){ctx.globalAlpha=.35*pulse;round(p.x-8,p.y-4,p.w+16,15,5,c);}
  ctx.restore();
}
function drawSwitch(s){
  var on=game.groups&&game.groups[s.g]>0,c=on?'#8df0ce':'#d58d76',pulse=.7+.3*Math.sin(time*6);
  round(s.x-2,s.y-2,s.w+4,s.h+4,7,'#111a30');outline(s.x-2,s.y-2,s.w+4,s.h+4,7,'#7896b3',1);
  round(s.x,s.y,s.w,s.h,6,'#28263b');outline(s.x,s.y,s.w,s.h,6,'#d4a18a',2);
  round(s.x+5,s.y+5,s.w-10,s.h-10,4,on?'#27594f':'#493344');
  ctx.save();ctx.shadowColor=c;ctx.shadowBlur=on?25:12;circle(s.x+s.w/2,s.y+s.h/2,Math.min(s.w,s.h)*(.22+.025*pulse),c);ctx.restore();
  circle(s.x+s.w/2-2,s.y+s.h/2-2,2,'#fff4df');
  if(on){ctx.save();ctx.globalAlpha=.5*pulse;outline(s.x-5,s.y-5,s.w+10,s.h+10,8,c,1.5);ctx.restore();}
}
function drawLaser(lz){
  var off=game.groups&&game.groups[lz.g]>0;
  var firing=!off&&lz.firing>0;
  var cx=lz.x+lz.w/2;
  var bottom=lz.y+lz.h;
  var gy=bottom-7;
  var pulse=.78+.22*Math.sin(time*22);
  ctx.save();
  if(!off){
    ctx.save();ctx.globalAlpha=firing?.75:.22+.12*Math.sin(time*5);
    ctx.strokeStyle=firing?'#ff8b9e':'#ffb477';ctx.lineWidth=firing?2:1;
    ctx.shadowColor=firing?'#ff315d':'#ffb477';ctx.shadowBlur=firing?20:8;
    ctx.beginPath();ctx.ellipse(cx,gy+12,firing?19:14,firing?5:3,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  if(firing){
    var beamTop=2, beamH=Math.max(1,gy-beamTop);
    ctx.save();ctx.globalAlpha=.16*pulse;ctx.shadowColor='#ff315d';ctx.shadowBlur=28;
    round(cx-13,beamTop,26,beamH,8,'#ff315d');ctx.restore();
    ctx.save();ctx.globalAlpha=.7;ctx.shadowColor='#ff315d';ctx.shadowBlur=17;
    round(cx-5,beamTop,10,beamH,5,'#ff315d');ctx.restore();
    ctx.save();ctx.globalAlpha=.98;ctx.shadowColor='#fff1f4';ctx.shadowBlur=12;
    round(cx-1.8,beamTop,3.6,beamH,2,'#fff7f8');ctx.restore();
    for(var i=0;i<5;i++){
      var py=gy-((time*230+i*(beamH/5))%Math.max(1,beamH));
      circle(cx,py,2.1,'#fff');
    }
  }
  if(!off&&!firing){
    ctx.save();ctx.globalAlpha=.5+.25*Math.sin(time*5);ctx.shadowColor='#ff9b55';ctx.shadowBlur=8;
    line(cx-13,gy+14,cx+13,gy+14,'#ff9b55',1.5);ctx.restore();
  }
  var col=off?'#68eacb':(firing?'#ff315d':'#d99b76');
  ctx.save();ctx.shadowColor=col;ctx.shadowBlur=firing?16:(off?3:6);
  round(cx-16,gy+5,32,8,3,'#18283e');
  outline(cx-16,gy+5,32,8,3,'#7899b8',1.3);
  round(cx-11,gy,22,10,4,gradient(cx-11,gy,22,10,[[0,'#b7d0df'],[.45,'#526f91'],[1,'#243b5a']]));
  outline(cx-11,gy,22,10,4,'#d7efff',1);
  round(cx-5,gy-7,10,11,3,'#344e70');
  outline(cx-5,gy-7,10,11,3,'#9bbbd3',1);
  round(cx-3,gy-10,6,7,2,off?'#246b5c':(firing?'#ff315d':'#8c6b4b'));
  outline(cx-3,gy-10,6,7,2,off?'#8cf5d8':(firing?'#ffd0d9':'#f6c18f'),1);
  circle(cx,gy-7,2,off?'#aaffea':(firing?'#fff':'#ffd9a8'));
  circle(cx-12,gy+9,1.5,'#bde7f5');circle(cx+12,gy+9,1.5,'#bde7f5');
  ctx.restore();ctx.restore();
}

function drawFigure(e,alpha,isPlayer){
  var w=e.w||22,h=e.h||30,moving=Math.abs(e.vx||0)>.3,ground=!!e.onGround;
  var speed=Math.min(1,Math.abs(e.vx||0)/3),walk=moving&&ground?Math.sin(time*15)*2.8*speed:0;
  var bob=moving&&ground?Math.abs(Math.sin(time*15))*1.1:(!ground?Math.sin(time*7)*.8:0);
  var facing=(e.vx||0)<-.1?-1:1,thrust=!ground;
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(e.x+w/2,e.y+h/2);ctx.scale(facing,1);ctx.scale(1.28,1.28);ctx.translate(-w/2,-h/2+bob);
  if(ground){ctx.globalAlpha*=.35;ellipse(w/2,h+2,w*.8,3,'#000');ctx.globalAlpha=alpha;}
  if(isPlayer){ctx.save();ctx.globalAlpha*=.2;ctx.shadowColor='#69dfff';ctx.shadowBlur=22;ellipse(w/2,h*.45,17,20,'#4fcfff');ctx.restore();}
  round(-7,7,9,18,3,'#dcecff');outline(-7,7,9,18,3,'#729ac8',1);
  round(-6,9,7,6,2,'#557db0');round(-6,17,7,6,2,'#41618e');
  rect(-5,10,5,2,'#a8f4ff');circle(-2.5,20,1.4,'#e9fbff');
  for(var jet=0;jet<2;jet++){
    var jy=thrust?24+jet*5:23+jet*5;
    round(-5,jy,5,5,2,'#263d67');
    if(thrust){ctx.save();ctx.globalAlpha=.9;ctx.shadowColor='#4deaff';ctx.shadowBlur=13;
      ctx.beginPath();ctx.moveTo(-5,jy+4);ctx.lineTo(-3,jy+10+Math.sin(time*35+jet)*2);ctx.lineTo(0,jy+4);ctx.closePath();ctx.fillStyle=jet?'#56aaff':'#6dfff0';ctx.fill();
      ctx.beginPath();ctx.moveTo(-4,jy+4);ctx.lineTo(-3,jy+7+Math.sin(time*35+jet)*1.3);ctx.lineTo(-2,jy+4);ctx.closePath();ctx.fillStyle='#fff4c4';ctx.fill();ctx.restore();
    } else {glow(-4,jy+4,3,1,'#64dfff',5);}
  }
  var leg=ground?walk:0;
  round(3+leg,h-13,7,9,2,'#e7f2ff');round(w-10-leg,h-13,7,9,2,'#e7f2ff');
  outline(3+leg,h-13,7,9,2,'#7898c2',.8);outline(w-10-leg,h-13,7,9,2,'#7898c2',.8);
  round(1+leg,h-5,10,5,2,'#41628f');round(w-11-leg,h-5,10,5,2,'#41628f');
  rect(3+leg,h-3,6,1,'#9eeeff');rect(w-9-leg,h-3,6,1,'#9eeeff');
  round(2,h-18,w-4,6,3,'#24416d');round(1,8,w-2,h-18,6,gradient(0,8,w,h-18,[[0,'#ffffff'],[.45,'#d9eaff'],[1,'#789ac8']]));
  outline(1.5,8,w-3,h-18,5,'#ffffff',1);
  round(-1,11,6,8,3,'#d7e8ff');round(w-5,11,6,8,3,'#d7e8ff');
  var swing=moving&&ground?Math.sin(time*15+Math.PI)*2:0;
  round(-1,16+swing,5,8,2,'#e4efff');round(w-4,16-swing,5,8,2,'#e4efff');
  round(-1,23+swing,5,4,2,'#4e78aa');round(w-4,23-swing,5,4,2,'#4e78aa');
  var armSwing=ground&&moving?Math.sin(time*15+Math.PI)*2.2:(!ground?1.5:0);
  round(-4,10+armSwing,5,10,2,'#dcecff');outline(-4,10+armSwing,5,10,2,'#7899c2',.8);
  round(w-1,10-armSwing,5,10,2,'#dcecff');outline(w-1,10-armSwing,5,10,2,'#7899c2',.8);
  circle(-1.5,19+armSwing,2,'#ffb85c');circle(w+1.5,19-armSwing,2,'#62ffe8');
  round(5,13,w-10,8,3,'#24416b');outline(5,13,w-10,8,3,'#82c9f3',.8);
  circle(w/2,17,2.7,'#65ffe5');circle(w/2,17,1,'#fff');
  rect(6,14,2,1,'#ffb85c');rect(w-8,19,2,1,'#ffb85c');
  ctx.save();ctx.shadowColor=isPlayer?'#79eaff':'#9bdcff';ctx.shadowBlur=isPlayer?12:5;
  round(-1,-6,w+2,19,8,gradient(0,-6,w,19,[[0,'#ffffff'],[.35,'#e6f4ff'],[.78,'#a9c8ec'],[1,'#5876a7']]));ctx.restore();
  outline(-.5,-5.5,w+1,18,8,'#ffffff',1.2);
  round(2,-1,w-4,10,5,gradient(2,-1,w-4,10,[[0,'#8effe9'],[.28,'#287caa'],[.72,'#123b70'],[1,'#071b3d']]));
  ctx.save();ctx.globalAlpha=.8;line(5,1,10,0,'#e5ffff',1.4);line(7,3,12,2,'#8af9ff',.8);
  var shine=(Math.sin(time*1.7)+1)/2;ctx.globalAlpha=.22+.2*shine;line(4,-2,10,-4,'#fff',1.5);ctx.restore();
  outline(-1,-5,w+2,19,8,'#79b9e8',1);circle(w-1,5,2,'#ffb65c');line(w-4,-4,w-1,-9,'#bdeeff',1.2);circle(w-1,-9,1.7,'#70ffe8');
  circle(2,12,1.4,'#ffb45c');circle(w-2,12,1.4,'#62ffe8');
  ctx.save();ctx.globalAlpha=.32;round(w-5,-3,3,15,2,'#28456e');round(w-4,14,3,8,2,'#4a668b');ctx.restore();
  ctx.save();ctx.globalAlpha=.75;line(4,-2,8,-4,'#fff',1.2);line(3,10,5,8,'#fff',.9);line(4,25,7,24,'#8feeff',1);ctx.restore();
  ctx.restore();
}
function drawGhost(gh){
  var e=gh.ent;
  ctx.save();ctx.globalAlpha=.22;ctx.shadowColor='#55f5ff';ctx.shadowBlur=24;
  ellipse(e.x+e.w/2,e.y+e.h/2,e.w*.9,e.h*.72,'#45eaff');ctx.restore();
  drawFigure(e,.48,false);
  ctx.save();ctx.globalAlpha=.55;ctx.setLineDash([4,4]);outline(e.x-5,e.y-7,e.w+10,e.h+13,8,'#8fffea',1.5);ctx.setLineDash([]);
  for(var sy=e.y-3;sy<e.y+e.h+5;sy+=6){ctx.globalAlpha=.13;line(e.x-2,sy,e.x+e.w+2,sy,'#baffff',1);}
  ctx.globalAlpha=.8;
  for(var i=0;i<5;i++){var a=time*1.3+i*1.257;circle(e.x+e.w/2+Math.cos(a)*17,e.y+e.h/2+Math.sin(a)*14,1.8,'#c9ffff');}
  ctx.restore();
}
function drawKey(k){var x=k.x+12,y=k.y+10+Math.sin(time*4)*4;ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(time*2)*.2);ctx.shadowColor='#ffd18c';ctx.shadowBlur=20;ctx.strokeStyle='#ffd18c';ctx.lineWidth=4;ctx.beginPath();ctx.arc(-5,0,6,0,Math.PI*2);ctx.stroke();rect(0,-2,16,4,'#ffd18c');rect(10,1,4,5,'#d88f70');rect(15,-2,3,4,'#fff0cf');ctx.restore();for(var i=0;i<4;i++){var a=time*2+i*Math.PI/2;circle(x+Math.cos(a)*18,y+Math.sin(a)*12,1.5,'#ffd18c');}}
function drawOrb(o){
  var x=o.x+8,y=o.y+8+Math.sin(time*4+o.x)*3;
  ctx.save();ctx.translate(x,y);
  ctx.shadowColor='#ffb800';ctx.shadowBlur=18;
  // Outer gold rim
  ellipse(0,0,9.5,10.5,gradient(-9,-10,19,21,[[0,'#fff3a0'],[.38,'#ffc400'],[1,'#b56500']]));
  ctx.strokeStyle='#fff099';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.ellipse(0,0,7.2,8.2,0,0,Math.PI*2);ctx.stroke();
  // Glossy inner emblem
  ctx.shadowBlur=0;
  ctx.fillStyle='#fff6bf';ctx.font='bold 10px monospace';ctx.textAlign='center';
  ctx.fillText('$',0,3.5);
  ctx.restore();
}
function drawExit(ex,locked){var c=locked?'#ff7770':'#91e4c5',pulse=.72+Math.sin(time*4)*.22;ctx.save();ctx.shadowColor=c;ctx.shadowBlur=28;round(ex.x-8,ex.y-6,ex.w+16,ex.h+12,12,'#393044');ctx.restore();round(ex.x,ex.y,ex.w,ex.h,9,'#171b2d');outline(ex.x,ex.y,ex.w,ex.h,9,c,3);ctx.save();ctx.globalAlpha=pulse;ctx.shadowColor=c;ctx.shadowBlur=22;outline(ex.x+5,ex.y+5,ex.w-10,ex.h-10,7,c,2);ctx.restore();ctx.save();ctx.translate(ex.x+ex.w/2,ex.y+ex.h/2);ctx.rotate(time*.55);ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,ex.w*.25,ex.h*.36,0,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.ellipse(0,0,ex.w*.15,ex.h*.3,.8,0,Math.PI*2);ctx.stroke();ctx.restore();for(var i=0;i<5;i++){var yy=ex.y+8+(time*35+i*14)%Math.max(1,ex.h-16);line(ex.x+8,yy,ex.x+ex.w-8,yy,c);}for(var q=0;q<7;q++){var a=time*1.5+q*Math.PI*2/7,rr=ex.w*.31;circle(ex.x+ex.w/2+Math.cos(a)*rr,ex.y+ex.h/2+Math.sin(a)*rr,1.5,c);}text(locked?'×':'➜',ex.x+ex.w/2,ex.y+ex.h/2+9,24,c);}

/* ===== JOYSTICK VISÍVEL DENTRO DO CANVAS (CANTO INFERIOR ESQUERDO) ===== */
function drawJoystickOnCanvas(){
  if(!touchDevice) return;
  // Dentro da área visível do canvas, perto do canto inferior esquerdo.
  var rad = 34;
  var cx = 44;
  var cy = VH - 52;
  var active = joystickPointer !== null;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.fillStyle = active ? 'rgba(80,180,255,0.22)' : 'rgba(80,180,255,0.12)';
  ctx.fill();
  ctx.strokeStyle = active ? 'rgba(160,235,255,0.95)' : 'rgba(130,200,255,0.65)';
  ctx.lineWidth = active ? 2.6 : 2;
  ctx.stroke();

  var cross = rad * 0.35;
  ctx.strokeStyle = active ? 'rgba(180,240,255,0.85)' : 'rgba(130,200,255,0.45)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cx - cross, cy); ctx.lineTo(cx + cross, cy);
  ctx.moveTo(cx, cy - cross); ctx.lineTo(cx, cy + cross);
  ctx.stroke();

  var tx = cx + moveAxis * rad * 0.55;
  var thumbR = rad * 0.42;
  ctx.beginPath();
  ctx.arc(tx, cy, thumbR, 0, Math.PI * 2);
  var g = ctx.createRadialGradient(tx - thumbR*0.3, cy - thumbR*0.3, 2, tx, cy, thumbR);
  g.addColorStop(0, active ? '#ffffff' : 'rgba(240,250,255,0.95)');
  g.addColorStop(0.6, active ? 'rgba(160,230,255,0.95)' : 'rgba(200,230,255,0.80)');
  g.addColorStop(1, active ? 'rgba(70,150,220,0.85)' : 'rgba(130,180,220,0.65)');
  ctx.fillStyle = g;
  ctx.shadowColor = active ? '#6fe0ff' : 'rgba(110,200,255,0.5)';
  ctx.shadowBlur = active ? 16 : 8;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(tx - thumbR*0.28, cy - thumbR*0.28, thumbR*0.26, 0, Math.PI*2);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fill();
  ctx.restore();
}

function overlapsEntityRect(e,r){
  if(!e||!r)return false;
  var rx=r.x!==undefined?r.x:0,ry=r.y!==undefined?r.y:0,rw=r.w!==undefined?r.w:0,rh=r.h!==undefined?r.h:0;
  return e.x<rx+rw&&e.x+(e.w||0)>rx&&e.y<ry+rh&&e.y+(e.h||0)>ry;
}
function ghostTouches(r){
  var gs=game&&game.ghosts||[];
  for(var i=0;i<gs.length;i++)if(overlapsEntityRect(gs[i].ent||gs[i],r))return true;
  return false;
}
function playerTouches(r){return !!(game&&overlapsEntityRect(game.player,r));}
function drawEchoFeedback(){
  var L=game.level;
  (L.plates||[]).forEach(function(p){
    if(p.pressed&&ghostTouches(p)&&!playerTouches(p)){
      ctx.save();ctx.shadowColor='#65f3ff';ctx.shadowBlur=12;
      round(p.x+p.w/2-24,p.y-22,48,16,6,'rgba(8,35,59,.94)');
      outline(p.x+p.w/2-24,p.y-22,48,16,6,'#65eaff',1);
      text('SOMBRA',p.x+p.w/2,p.y-10,9,'#baffff');ctx.restore();
    }
  });
  (L.switches||[]).forEach(function(sw){
    if(game.groups&&game.groups[sw.g]>0&&ghostTouches(sw)&&!playerTouches(sw)){
      ctx.save();ctx.shadowColor='#65f3ff';ctx.shadowBlur=12;
      round(sw.x+sw.w/2-24,sw.y-22,48,16,6,'rgba(8,35,59,.94)');
      outline(sw.x+sw.w/2-24,sw.y-22,48,16,6,'#65eaff',1);
      text('SOMBRA',sw.x+sw.w/2,sw.y-10,9,'#baffff');ctx.restore();
    }
  });
}
function drawTutorialTip(){
  if(tutorialTipTime<=0||!tutorialTip)return;
  var alpha=Math.min(1,tutorialTipTime<.5?tutorialTipTime*2:1);
  ctx.save();ctx.globalAlpha=alpha;
  var w=Math.min(700,VW-150),x=(VW-w)/2,y=116;
  round(x+3,y+4,w,38,8,'rgba(0,0,0,.4)');
  round(x,y,w,38,8,'rgba(5,22,43,.96)');
  outline(x,y,w,38,8,tutorialTipKind==='success'?'#75f5d0':'#59dff5',1.5);
  circle(x+18,y+19,5,tutorialTipKind==='success'?'#75f5d0':'#59dff5');
  text(tutorialTip,x+w/2+8,y+24,11,tutorialTipKind==='success'?'#c9ffed':'#e0faff');
  ctx.restore();
}
function drawLevel2D(){
  var L=game.level;drawBackdrop();
  for(var r=0;r<Core.H;r++)for(var c=0;c<Core.W;c++)if(L.grid[r]&&L.grid[r][c]===1)drawTile(c*TILE,r*TILE);
  (L.oneways||[]).forEach(drawPlatform);
  (L.movers||[]).forEach(function(m){drawPlatform(m);glow(m.x+8,m.y+3,Math.max(5,m.w-16),2,'#d99a78',8);});
  (L.doors||[]).forEach(drawDoor);(L.plates||[]).forEach(drawPlate);(L.switches||[]).forEach(drawSwitch);(L.lasers||[]).forEach(drawLaser);
  if(L.key&&!L.key.got)drawKey(L.key);(L.orbs||[]).forEach(function(o){if(!o.got)drawOrb(o);});
  if(L.exit)drawExit(L.exit,L.hasKey&&!game.keyGot);
  (game.ghosts||[]).forEach(drawGhost);
  if(game.player){var pl=game.player;ctx.save();ctx.globalAlpha=.16+.07*Math.sin(time*5);ctx.shadowColor='#65eaff';ctx.shadowBlur=22;ellipse(pl.x+pl.w/2,pl.y+pl.h*.58,pl.w*.85,pl.h*.68,'#45cfff');ctx.restore();drawFigure(pl,1,true);}
  drawEchoFeedback();
  if(game.player&&Math.abs(game.player.vx)>2){var p=game.player;ctx.save();ctx.globalAlpha=.4;for(var t=0;t<3;t++)glow(p.x-(p.vx>0?8+t*7:-p.w+8+t*7),p.y+10+t*6,7,2,t%2?'#d79b82':'#9ce5d0',7);ctx.restore();}
  if(ring){ctx.save();ctx.globalAlpha=Math.max(0,1-ring.t/.9);ctx.strokeStyle='#62f3ff';ctx.lineWidth=4;ctx.shadowColor='#62f3ff';ctx.shadowBlur=20;ctx.beginPath();ctx.arc(ring.x,ring.y,ring.t*430,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(ring.x,ring.y,ring.t*310,0,Math.PI*2);ctx.stroke();ctx.restore();}
  drawParticles();if(flash>0){ctx.globalAlpha=flash*.3;rect(0,0,VW,VH,flashCol);ctx.globalAlpha=1;}
  drawJoystickOnCanvas();
  drawHUD();
}
function drawLevel(){
  if(window.TL3D&&TL3D.ready){TL3D.render(game,time);drawJoystickOnCanvas();drawHUD();}
  else {if(window.TL3D&&TL3D.show)TL3D.show(false);drawLevel2D();}
}
function drawHUD(){
  var L=game.level;
  function pill(x,y,w,h,stroke){
    round(x,y,w,h,h/2,'rgba(4,12,28,.82)');
    outline(x,y,w,h,h/2,stroke||'rgba(95,185,255,.78)',1.6);
  }
  // Top-left: Pause pill
  pill(BTN.pause.x=14,BTN.pause.y=12,48,38,'rgba(120,205,255,.9)');
  BTN.pause.w=48;BTN.pause.h=38;
  rect(29,22,5,18,'#eaf8ff');rect(41,22,5,18,'#eaf8ff');

  // Top-left: Shadows count pill (replaces heart visually)
  pill(74,14,96,34,'rgba(95,185,255,.75)');
  circle(95,31,7,'#55f0ff');
  text('× '+(game.ghosts||[]).length,128,36,15,'#eaf8ff','center');

  // Top-center: TIME pill
  var pct=Math.max(0,1-game.loopT/L.loopTime);
  var tCol=pct<.25?'#ff6b82':'#7beaff';
  pill(VW/2-95,12,190,38,tCol);
  text('TIME: '+game.loopT.toFixed(1)+'s',VW/2,36,16,'#f2fbff','center');

  // Top-right: Coins/Orbs pill
  pill(VW-216,14,96,34,'rgba(255,208,82,.85)');
  circle(VW-194,31,8,'#ffcc00');
  text('× '+game.orbsGot,VW-160,36,15,'#fff5cc','center');

  // Top-right: Sector/Star pill
  pill(VW-108,14,94,34,'rgba(255,220,90,.85)');
  text('★ '+(levelIdx+1),VW-61,36,15,'#ffe678','center');

  drawTutorialTip();
}
function drawTouch(){if(!('ontouchstart'in window)&&!navigator.maxTouchPoints)return;function b(name,label,col){var q=BTN[name],active=held[name];ctx.save();ctx.globalAlpha=active?.82:.38;ctx.shadowColor=col;ctx.shadowBlur=active?17:5;round(q.x,q.y,q.w,q.h,28,active?'#78515a':'#28263c');ctx.restore();outline(q.x+1,q.y+1,q.w-2,q.h-2,27,col,2);ctx.save();ctx.globalAlpha=.2;circle(q.x+q.w/2,q.y+q.h/2,25,col);ctx.restore();text(label,q.x+q.w/2,q.y+q.h/2+9,28,'#fff0dc');}b('left','◀','#e5ad87');b('right','▶','#e5ad87');b('jump','↑','#9ce5d0');ctx.save();ctx.globalAlpha=.45;round(BTN.rst.x,BTN.rst.y,BTN.rst.w,BTN.rst.h,14,'#433044');ctx.restore();outline(BTN.rst.x,BTN.rst.y,BTN.rst.w,BTN.rst.h,14,'#8fffea',1.5);drawMiniEcho(BTN.rst.x+35,BTN.rst.y+35,1);}
function drawMiniEcho(x,y,scale){ctx.save();ctx.translate(x,y);ctx.scale(scale||1,scale||1);ctx.shadowColor='#65f5ef';ctx.shadowBlur=10;ellipse(0,15,13,3,'rgba(67,238,238,.22)');round(-9,-12,18,24,7,gradient(-9,-12,18,24,[[0,'#dfffff'],[.45,'#69eee9'],[1,'#3379ba']]));outline(-9,-12,18,24,7,'#d7ffff',1.2);round(-6,-8,12,8,4,'#123b61');line(-5,-5,-1,-7,'#fff',1);circle(4,-4,1.3,'#fff');round(-12,-7,4,13,2,'#74d9e8');round(8,-7,4,13,2,'#438fb9');line(-5,12,-7,17,'#9afff3',2);line(5,12,7,17,'#9afff3',2);ctx.restore();}

function drawMenuBG(){
  drawBackdrop();ctx.save();ctx.translate(VW*.73,VH*.5);
  for(var i=0;i<5;i++){ctx.save();ctx.rotate(time*(i%2?.07:-.045)+i*.28);ctx.globalAlpha=.16+i*.025;ctx.strokeStyle=i%2?'#b66aff':'#4beaff';ctx.lineWidth=i===0?4:1.5;ctx.beginPath();ctx.ellipse(0,0,105+i*34,145+i*25,0,0,Math.PI*2);ctx.stroke();var a=time*.3+i;circle(Math.cos(a)*(105+i*34),Math.sin(a)*(145+i*25),3,'#8ff7ff');ctx.restore();}
  ctx.restore();ctx.save();ctx.globalAlpha=.24;outline(520,115,365,245,5,'#4bdfff',1);for(var j=0;j<8;j++){rect(545,140+j*24,90+(j*41)%190,2,j%2?'#4bdfff':'#a16aff');}text('DEEP SPACE // SECTOR 07',710,105,10,'#70eaff');ctx.restore();
}
function drawLogo(){
  ctx.save();ctx.textAlign='left';ctx.font='900 66px monospace';ctx.shadowColor='#36dfff';ctx.shadowBlur=28;ctx.fillStyle='#e6fbff';ctx.fillText('TIME',70,164);ctx.shadowColor='#a75bff';ctx.shadowBlur=26;ctx.fillStyle='#cba5ff';ctx.fillText('LOOP',70,226);ctx.restore();
  glow(72,240,255,3,'#52eaff',13);text('EXPLORA O DESCONHECIDO.',72,270,11,'#9cb9d7','left');text('A TUA PRÓXIMA PARAGEM É OUTRO PLANETA.',72,294,9,'#7beaff','left');text('CADA CICLO CRIA UMA SOMBRA. USA O TEU PASSADO!',72,322,9,'#8fffea','left');
  for(var i=0;i<12;i++)rect(72+i*20,306,12,2,i<Math.floor((Math.sin(time*2)+1)*5+2)?'#5aeaff':'#20344e');
}
function button(label,x,y,w,h,fn,disabled){round(x+3,y+5,w,h,12,'rgba(0,0,0,.4)');ctx.save();if(!disabled){ctx.shadowColor='#d99a78';ctx.shadowBlur=15;}round(x,y,w,h,12,gradient(x,y,w,h,disabled?[[0,'#403747'],[1,'#211e30']]:[[0,'#76545f'],[.22,'#4e3a50'],[1,'#29263c']]));ctx.restore();outline(x+.5,y+.5,w-1,h-1,12,disabled?'#625363':'#e2a47f',1.4);rect(x+12,y+5,w-24,2,disabled?'#625363':'#f1c09a');rect(x+10,12+y,2,h-24,disabled?'#625363':'#8fdac4');text(label,x+w/2,y+h/2+7,16,disabled?'#928494':'#fff0dc');if(!disabled)menuItems.push({x:x,y:y,w:w,h:h,fn:fn});}
function heading(t,sub){text(t,VW/2,78,30,'#fff0dc');glow(VW/2-120,91,240,2,'#d99a78',10);if(sub)text(sub,VW/2,116,11,'#c9a99f');}
function render(){
  if(typeof document!=='undefined'&&document.body)document.body.classList.toggle('is-playing',state==='play');
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.setTransform(SCALEX,0,0,SCALEY,0,0);
  if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  setItems([]);
  if(window.TL3D&&TL3D.ready)TL3D.show(state==='play'||state==='pause'||state==='win');
  if(state==='play'||state==='pause'||state==='win')drawLevel();
  if(state==='menu'){
    drawMenuBG();drawLogo();
    ctx.save();ctx.globalAlpha=.78;ctx.translate(700,350);ctx.fillStyle='#142d4b';ctx.beginPath();ctx.moveTo(-115,23);ctx.lineTo(-44,-9);ctx.lineTo(67,-2);ctx.lineTo(125,27);ctx.lineTo(45,48);ctx.lineTo(-76,43);ctx.closePath();ctx.fill();outline(-115,7,240,42,13,'#4a8bb0',1);
    glow(-15,34,53,4,'#55eaff',14);glow(75,27,19,3,'#b36aff',12);ctx.restore();
    panel(55,335,350,230,'#d99a78');text('CENTRO DE COMANDO ESPACIAL',78,366,10,'#f0bd96','left');
    button('INICIAR MISSÃO',82,390,295,48,startSelect,false);
    button('CONTINUAR  //  SALA '+Math.min(save.unlocked,LEVELS.length),82,450,295,42,function(){startPlay(Math.min(save.unlocked,LEVELS.length)-1);},save.unlocked<=1);
    button('OPÇÕES',82,503,140,42,function(){state='options';},false);button('CRÉDITOS',237,503,140,42,function(){state='credits';},false);
    text('COSMIC EXPLORER  •  DEEP SPACE',VW-18,VH-13,9,'#6787a8','right');
  }else if(state==='select'){
    drawMenuBG();heading('SELECIONA UMA SALA','MAPA ESTELAR  //  ACESSO: '+Math.min(save.unlocked,LEVELS.length)+' / '+LEVELS.length);
    for(var i=0;i<LEVELS.length;i++){var cx=90+(i%5)*170,cy=145+Math.floor(i/5)*91,locked=i+1>save.unlocked;(function(idx,lock,x,y){panel(x-5,y-5,140,78,lock?'#625363':'#d99a78');button(lock?'BLOQUEADA':'SALA '+String(idx+1).padStart(2,'0'),x,y,130,68,function(){if(!lock)startPlay(idx);},lock);})(i,locked,cx,cy);}
    button('VOLTAR',22,VH-65,145,45,quitMenu,false);
  }else if(state==='options'){
    drawMenuBG();heading('CONFIGURAÇÕES','PREFERÊNCIAS DO SISTEMA');panel(VW/2-205,160,410,265,'#d99a78');
    button('EFEITOS SONOROS: '+(save.opts.sound?'ON':'OFF'),VW/2-150,190,300,52,function(){save.opts.sound=!save.opts.sound;persist();},false);
    button('MÚSICA: '+(save.opts.music?'ON':'OFF'),VW/2-150,258,300,52,function(){save.opts.music=!save.opts.music;persist();if(window.AudioSys){try{if(save.opts.music)AudioSys.startMusic();else AudioSys.stopMusic();}catch(e){}}},false);
    button('REINICIAR PROGRESSO',VW/2-150,326,300,52,function(){save.unlocked=1;persist();},false);button('VOLTAR',VW/2-150,435,300,50,quitMenu,false);
  }else if(state==='credits'){
    drawMenuBG();heading('CRÉDITOS','TEMPORAL DIVISION // PROJETO 07');panel(VW/2-260,155,520,250,'#9ce5d0');
    text('TIME LOOP',VW/2,215,29,'#80edff');text('Um jogo de plataformas e puzzles temporais',VW/2,260,15,'#d1e4f7');text('Desenvolvido em JavaScript e Canvas 2D',VW/2,294,13,'#93b4d3');text('Planetas • Asteroides • Jet pack • Ecos temporais',VW/2,326,12,'#bca2e8');text('Obrigado por explorares o ciclo.',VW/2,365,16,'#70ffd0');button('VOLTAR',VW/2-150,445,300,50,quitMenu,false);
  }else if(state==='pause'){
    rect(0,0,VW,VH,'rgba(12,10,20,.84)');panel(VW/2-205,125,410,340,'#d99a78');heading('SISTEMA EM PAUSA','A SIMULAÇÃO FOI SUSPENSA');
    button('RETOMAR',VW/2-145,210,290,52,pause,false);button('REINICIAR SALA',VW/2-145,278,290,52,function(){freshGame(levelIdx);},false);button('ABANDONAR MISSÃO',VW/2-145,346,290,52,quitMenu,false);
  }else if(state==='win'){
    rect(0,0,VW,VH,'rgba(12,10,20,.86)');panel(VW/2-260,105,520,380,'#9ce5d0');heading('SALA CONCLUÍDA','SINCRONIZAÇÃO TEMPORAL ESTÁVEL');
    text('SALA '+(levelIdx+1)+'  //  '+game.level.name,VW/2,180,15,'#dffaff');
    text('CICLOS: '+stats.loops+'     ECOS: '+game.ghosts.length+'     CÉLULAS: '+game.orbsGot+'/'+game.level.orbs.length,VW/2,215,13,'#b7d4e9');
    if(levelIdx+1<LEVELS.length)button('PRÓXIMA SALA',VW/2-145,270,290,52,function(){startPlay(levelIdx+1);},false);else text('MISSÃO CONCLUÍDA!',VW/2,300,20,'#ffd66b');
    button('REPETIR SALA',VW/2-145,340,290,48,function(){freshGame(levelIdx);},false);button('MENU PRINCIPAL',VW/2-145,400,290,48,quitMenu,false);
  }else if(state==='error'){
    drawMenuBG();panel(VW/2-300,150,600,245,'#ff7770');heading('FALHA DE SINCRONIZAÇÃO','O MOTOR NÃO CONSEGUIU INICIAR A SALA');
    text(errorMessage,VW/2,245,13,'#ffd9e2');text('O progresso anterior foi preservado.',VW/2,280,12,'#a9c6df');
    button('VOLTAR À SELEÇÃO',VW/2-150,320,300,50,startSelect,false);button('MENU PRINCIPAL',VW/2-150,380,300,45,quitMenu,false);
  }
  ctx.setTransform(1,0,0,1,0,0);
}

function frame(now){
  requestAnimationFrame(frame);if(!last)last=now;var dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;updateFX(dt);if(tutorialTipTime>0)tutorialTipTime=Math.max(0,tutorialTipTime-dt);
  if(state==='play'&&game){
    acc+=dt;
    while(acc>=Core.TICK){
      acc-=Core.TICK;
      var keyboardAxis=(held.right?1:0)-(held.left?1:0);
      var axis=Math.max(-1,Math.min(1,moveAxis+keyboardAxis));
      var input={left:held.left||axis<-0.08,right:held.right||axis>0.08,axis:axis,jumpHeld:held.jump||touchJumpGrace>0,jumpPressed:jumpEdge};jumpEdge=false;
      if(!held.jump&&touchJumpGrace>0)touchJumpGrace--;
      var ev=Core.stepGame(game,input)||{};
      if(ev.keyGot){sfx('key');burst(game.player.x+10,game.player.y+10,'#ffe27a',25,3);}
      if(ev.died){sfx('death');flash=1;flashCol='#ff335f';shake=8;burst(game.player.x+10,game.player.y+14,'#ff456b',30,4);}
      if(ev.loopReset){sfx('reset');flash=1;flashCol='#55eaff';ring={x:game.level.spawn.x+10,y:game.level.spawn.y+14,t:0};stats.loops=game.loopIndex;burst(ring.x,ring.y,'#55eaff',38,4);
        if(levelIdx<3){tutorialTip='NOVA SOMBRA CRIADA! Vai repetir os teus movimentos neste ciclo.';tutorialTipTime=7;tutorialTipKind='success';}
        else if(stats.loops>=2&&((game.level.plates||[]).length||(game.level.switches||[]).length)){tutorialTip='DICA: deixa uma sombra sobre o botão e usa o novo ciclo para avançar.';tutorialTipTime=7;tutorialTipKind='info';}
      }
      if(ev.win){sfx('win');state='win';releaseAll();save.unlocked=Math.max(save.unlocked,Math.min(LEVELS.length,levelIdx+2));persist();}
    }
  }
  if(flash>0)flash=Math.max(0,flash-dt*2.2);if(ring){ring.t+=dt;if(ring.t>.9)ring=null;}render();
}
seedWorld();requestAnimationFrame(frame);
})();
