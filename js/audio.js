/* TIME LOOP - audio.js
   Banda sonora original cinematografica: sci-fi epico, tensao crescente,
   graves profundos, ostinato de cordas sinteticas e impactos orquestrais.
   Sintetizada em tempo real com Web Audio; nao necessita ficheiros externos.
   Mantem a API: unlock(), sfx(), startMusic(), stopMusic().
*/
var AudioSys = (function () {
  'use strict';
  var ctx = null, musicTimer = null, nextStepTime = 0, musicStep = 0;
  var masterMusic = null, sfxBus = null, noiseBuffer = null, delay = null, feedback = null, wet = null;
  var BPM =  eighty();
  function eighty() { return 82; }
  var STEP = 60 / BPM / 2; // colcheias

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        masterMusic = ctx.createGain(); masterMusic.gain.value = 0.48;
        sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8;
        masterMusic.connect(ctx.destination); sfxBus.connect(ctx.destination);
        delay = ctx.createDelay(1.2); delay.delayTime.value = 0.38;
        feedback = ctx.createGain(); feedback.gain.value = 0.22;
        wet = ctx.createGain(); wet.gain.value = 0.16;
        delay.connect(feedback); feedback.connect(delay); delay.connect(wet); wet.connect(masterMusic);
        makeNoise();
      } catch (e) { return null; }
    }
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }
  function makeNoise() {
    if (!ctx || noiseBuffer) return;
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noiseBuffer.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function musicEnabled() { return !window.save || !window.save.opts || window.save.opts.music !== false; }
  function soundEnabled() { return !window.save || !window.save.opts || window.save.opts.sound !== false; }
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function tone(freq, time, dur, type, vol, dest, detune) {
    if (!ctx) return;
    var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type || 'sawtooth'; o.frequency.setValueAtTime(freq, time);
    if (detune) o.detune.value = detune;
    f.type = 'lowpass'; f.frequency.setValueAtTime(1900, time); f.frequency.linearRampToValueAtTime(900, time + dur);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + Math.min(0.12, dur * 0.22));
    g.gain.setValueAtTime(vol * 0.78, time + dur * 0.68);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(f); f.connect(g); g.connect(dest || masterMusic); g.connect(delay);
    o.start(time); o.stop(time + dur + 0.03);
  }
  function bass(freq, time, dur, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sine'; o.frequency.setValueAtTime(freq * 1.8, time); o.frequency.exponentialRampToValueAtTime(freq, time + 0.24);
    f.type = 'lowpass'; f.frequency.value = 180;
    g.gain.setValueAtTime(0.0001, time); g.gain.linearRampToValueAtTime(vol, time + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(f); f.connect(g); g.connect(masterMusic); o.start(time); o.stop(time + dur + 0.02);
  }
  function braam(time, root) {
    // Impacto grave original, com queda lenta e camada harmonica.
    var o = ctx.createOscillator(), sub = ctx.createOscillator(), g = ctx.createGain(), filter = ctx.createBiquadFilter();
    o.type = 'sawtooth'; sub.type = 'sine';
    o.frequency.setValueAtTime(midi(root - 12) * 1.5, time); o.frequency.exponentialRampToValueAtTime(midi(root - 24), time + 1.15);
    sub.frequency.setValueAtTime(midi(root - 24), time);
    filter.type = 'lowpass'; filter.frequency.setValueAtTime(520, time); filter.frequency.exponentialRampToValueAtTime(100, time + 1.8);
    g.gain.setValueAtTime(0.0001, time); g.gain.linearRampToValueAtTime(0.24, time + 0.09);
    g.gain.setValueAtTime(0.19, time + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, time + 2.2);
    o.connect(filter); sub.connect(filter); filter.connect(g); g.connect(masterMusic); g.connect(delay);
    o.start(time); sub.start(time); o.stop(time + 2.25); sub.stop(time + 2.25);
  }
  function impact(time, volume) {
    if (!noiseBuffer) return;
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuffer; f.type = 'lowpass'; f.frequency.setValueAtTime(1200, time); f.frequency.exponentialRampToValueAtTime(90, time + 0.65);
    g.gain.setValueAtTime(volume, time); g.gain.exponentialRampToValueAtTime(0.0001, time + 0.7);
    s.connect(f); f.connect(g); g.connect(masterMusic); s.start(time); s.stop(time + 0.72);
  }

  // Progressao em Do menor: C - Ab - Eb - Bb.
  var roots = [36, 32, 39, 34];
  var chords = [[48,55,60,63,67],[44,51,56,60,63],[51,58,63,67,70],[46,53,58,62,65]];
  // Ostinato curto, com sensacao de movimento e crescendo.
  var motif = [60,67,63,67,72,67,63,67];
  function schedule(step, time) {
    var beat = step % 8, bar = Math.floor(step / 8) % 8, section = Math.floor(step / 32);
    var chordIndex = bar % 4, root = roots[chordIndex];
    // Pulso grave a cada compasso e reforco no terceiro tempo.
    if (beat === 0) bass(midi(root - 12), time, 0.95, 0.30);
    if (beat === 4) bass(midi(root), time, 0.48, 0.15);
    // Ostinato de cordas sinteticas, progressivamente mais presente.
    if (section < 2 || beat % 1 === 0) {
      var note = motif[beat] + (section >= 3 && beat >= 4 ? 12 : 0);
      var vol = section < 1 ? 0.045 : section < 3 ? 0.065 : 0.078;
      tone(midi(note), time, 0.34, 'sawtooth', vol, masterMusic, -7);
      tone(midi(note) * 1.003, time, 0.30, 'triangle', vol * 0.45, masterMusic, 7);
    }
    // Camada longa de cordas/metal nos inicios dos compassos.
    if (beat === 0) {
      var c = chords[chordIndex];
      for (var i = 0; i < c.length; i++) {
        tone(midi(c[i]), time, 3.65, 'triangle', 0.018 + Math.min(section, 3) * 0.004, masterMusic, i % 2 ? 5 : -5);
      }
    }
    // Impactos cinematograficos espaçados, nunca constantes.
    if (beat === 0 && (bar === 0 || bar === 4)) impact(time, section >= 2 ? 0.22 : 0.13);
    if (beat === 0 && bar === 0 && (section > 0 || step === 0)) braam(time, root);
    // Tique agudo discreto para marcar o tempo.
    if (beat === 2 || beat === 6) tone(midi(84), time, 0.055, 'sine', 0.012, masterMusic);
  }
  function scheduler() {
    if (!ctx || !musicEnabled()) return;
    var horizon = ctx.currentTime + 0.15;
    while (nextStepTime < horizon) { schedule(musicStep, nextStepTime); musicStep++; nextStepTime += STEP; }
  }
  function effectTone(freq, dur, type, vol, slide) {
    if (!soundEnabled()) return;
    var c = ensure(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.07, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(sfxBus); o.start(); o.stop(c.currentTime + dur + 0.02);
  }
  var sfx = {
    jump: function () { effectTone(260, 0.2, 'triangle', 0.065, 560); },
    death: function () { effectTone(180, 0.55, 'sawtooth', 0.09, 42); },
    reset: function () { effectTone(440, 0.32, 'sine', 0.07, 110); },
    plate: function () { effectTone(430, 0.12, 'sine', 0.055, 680); },
    switch: function () { effectTone(520, 0.2, 'triangle', 0.07, 920); },
    key: function () { effectTone(520, 0.22, 'sine', 0.07, 1040); },
    orb: function () { effectTone(880, 0.12, 'sine', 0.055, 1320); },
    win: function () { [392,523,659,784,1046].forEach(function (f,i) { setTimeout(function () { effectTone(f,0.3,'triangle',0.075); }, i*125); }); }
  };
  return {
    unlock: ensure,
    sfx: function (name) { if (sfx[name]) sfx[name](); },
    startMusic: function () {
      if (!musicEnabled()) return;
      var c = ensure(); if (!c || musicTimer) return;
      nextStepTime = c.currentTime + 0.08; musicTimer = setInterval(scheduler, 25);
    },
    stopMusic: function () { if (musicTimer) clearInterval(musicTimer); musicTimer = null; }
  };
})();
