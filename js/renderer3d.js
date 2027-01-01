/* TIME LOOP - renderer3d.js | UPGRADE VISUAL 19.1 — AVENTURA ESPACIAL + ASTEROIDES + BURACO NEGRO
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
    sun.castShadow=true;
