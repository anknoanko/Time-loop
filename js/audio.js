/* TIME LOOP - audio.js: música e efeitos em Web Audio. API: unlock, sfx, startMusic, stopMusic */
var AudioSys = (function () {
  'use strict';
  var ctx = null, musicTimer = null, nextStepTime = 0, musicStep = 0;
  var masterMusic = null, sfxBus = null, noiseBuffer = null, delay = null;
  var STEP = 60 / 82 / 2;

  function gain(v) { var g = ctx.createGain(); g.gain.value = v; return g; }
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        masterMusic = gain(0.48); sfxBus = gain(0.8);
        masterMusic.connect(ctx.destination); sfxBus.connect(ctx.destination);
        delay = ctx.createDelay(1.2); delay.delayTime.value = 0.38;
        var feedback = gain(0.22), wet = gain(0.16);
        delay.connect(feedback); feedback.connect(delay); delay.connect(wet); wet.connect(masterMusic);
        noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        var d = noiseBuffer.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) { return null; }
    }
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }
  function musicEnabled() { return !window.save || !window.save.opts || window.save.opts.music !== false; }
  function soundEnabled() { return !window.save || !window.save.opts || window.save.opts.sound !== false; }
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function tone(freq, time, dur, type, vol, detune) {
    var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(freq, time);
    if (detune) o.detune.value = detune;
    f.type = 'lowpass'; f.frequency.setValueAtTime(1900, time); f.frequency.linearRampToValueAtTime(900, time + dur);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + Math.min(0.12, dur * 0.22));
    g.gain.setValueAtTime(vol * 0.78, time + dur * 0.68);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(f); f.connect(g); g.connect(masterMusic); g.connect(delay);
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
    var o = ctx.createOscillator(), sub = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth'; sub.type = 'sine';
    o.frequency.setValueAtTime(midi(root - 12) * 1.5, time); o.frequency.exponentialRampToValueAtTime(midi(root - 24), time + 1.15);
    sub.frequency.setValueAtTime(midi(root - 24), time);
    f.type = 'lowpass'; f.frequency.setValueAtTime(520, time); f.frequency.exponentialRampToValueAtTime(100, time + 1.8);
    g.gain.setValueAtTime(0.0001, time); g.gain.linearRampToValueAtTime(0.24, time + 0.09);
    g.gain.setValueAtTime(0.19, time + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, time + 2.2);
    o.connect(f); sub.connect(f); f.connect(g); g.connect(masterMusic); g.connect(delay);
    o.start(time); sub.start(time); o.stop(time + 2.25); sub.stop(time + 2.25);
  }
  function impact(time, volume) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuffer; f.type = 'lowpass';
    f.frequency.setValueAtTime(1200, time); f.frequency.exponentialRampToValueAtTime(90, time + 0.65);
    g.gain.setValueAtTime(volume, time); g.gain.exponentialRampToValueAtTime(0.0001, time + 0.7);
    s.connect(f); f.connect(g); g.connect(masterMusic); s.start(time); s.stop(time + 0.72);
  }

  function hat(time, volume) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuffer; f.type = 'highpass'; f.frequency.value = 7000;
    g.gain.setValueAtTime(volume, time); g.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
    s.connect(f); f.connect(g); g.connect(masterMusic); s.start(time); s.stop(time + 0.07);
  }
  var roots = [36, 32, 39, 34];
  var chords = [[48,55,60,63,67],[44,51,56,60,63],[51,58,63,67,70],[46,53,58,62,65]];
  var motif = [60,67,63,67,72,67,63,67];
  function schedule(step, time) {
    var beat = step % 8, bar = Math.floor(step / 8) % 8, section = Math.floor(step / 32);
    var index = bar % 4, root = roots[index];
    if (beat === 0) bass(midi(root - 12), time, 0.95, 0.30);
    if (beat === 4) bass(midi(root), time, 0.48, 0.15);
    var note = motif[beat] + (section >= 3 && beat >= 4 ? 12 : 0);
    var vol = section < 1 ? 0.045 : section < 3 ? 0.065 : 0.078;
    tone(midi(note), time, 0.34, 'sawtooth', vol * 0.55, -7);
    tone(midi(note) * 1.003, time, 0.30, 'triangle', vol * 0.45, 7);
    if (beat === 0) {
      for (var i = 0; i < chords[index].length; i++) {
        tone(midi(chords[index][i]), time, 3.65, 'triangle', 0.018 + Math.min(section, 3) * 0.004, i % 2 ? 5 : -5);
      }
    }
    if (beat === 0 && (bar === 0 || bar === 4)) impact(time, section >= 2 ? 0.22 : 0.13);
    if (beat === 0 && bar === 0 && (section > 0 || step === 0)) braam(time, root);
    /* melodia principal: entra depois da introdução */
    var tema = [75,0,0,74,72,0,70,0, 68,0,0,70,72,0,0,0, 70,0,0,74,75,0,77,0, 74,0,72,0,70,0,0,0];
    var n = tema[step % 32];
    if (section >= 1 && n) {
      tone(midi(n), time, 0.8, 'sine', 0.085);
      tone(midi(n + 12), time, 0.5, 'triangle', 0.018, 6);
    }
    /* bateria suave */
    if (beat === 0 || beat === 4) bass(55, time, 0.22, 0.32);
    if (beat % 2 === 1) hat(time, beat === 7 ? 0.05 : 0.025);
    if (beat === 2 || beat === 6) tone(midi(84), time, 0.055, 'sine', 0.012);
  }
  function scheduler() {
    if (!ctx || !musicEnabled()) return;
    /* não acumula notas depois de o telemóvel estar bloqueado */
    if (nextStepTime < ctx.currentTime) nextStepTime = ctx.currentTime + 0.05;
    var horizon = ctx.currentTime + 0.15;
    while (nextStepTime < horizon) { schedule(musicStep, nextStepTime); musicStep++; nextStepTime += STEP; }
  }
  function effect(freq, dur, type, vol, slide) {
    if (!soundEnabled()) return;
    var c = ensure(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(sfxBus); o.start(); o.stop(c.currentTime + dur + 0.02);
  }
  var sfx = {
    jump: function () { effect(260, 0.2, 'triangle', 0.065, 560); },
    death: function () { effect(180, 0.55, 'sawtooth', 0.09, 42); },
    reset: function () { effect(440, 0.32, 'sine', 0.07, 110); },
    plate: function () { effect(430, 0.12, 'sine', 0.055, 680); },
    switch: function () { effect(520, 0.2, 'triangle', 0.07, 920); },
    key: function () { effect(520, 0.22, 'sine', 0.07, 1040); },
    orb: function () { effect(880, 0.12, 'sine', 0.055, 1320); },
    win: function () { [392,523,659,784,1046].forEach(function (f, i) { setTimeout(function () { effect(f, 0.3, 'triangle', 0.075, f); }, i * 125); }); }
  };
  return {
    unlock: ensure,
    sfx: function (name) { if (sfx[name]) sfx[name](); },
    startMusic: function () {
      if (!musicEnabled()) return;
      var c = ensure(); if (!c || musicTimer) return;
      nextStepTime = c.currentTime + 0.08; musicTimer = setInterval(scheduler, 25);
    },
    stopMusic: function () { if (musicTimer) clearInterval(musicTimer); musicTimer = null; },
    close: function () {
      if (musicTimer) clearInterval(musicTimer);
      musicTimer = null;
      if (ctx && ctx.close) { try { ctx.close(); } catch (e) {} }
      ctx = null;
    }
  };
})();

/* Liberta o AudioContext quando a página é fechada (evita "leak" de áudio em mobile). */
window.addEventListener('pagehide', function () {
  if (window.AudioSys && AudioSys.close) { try { AudioSys.close(); } catch (e) {} }
});
