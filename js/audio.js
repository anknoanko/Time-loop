/* TIME LOOP - audio.js
   Banda sonora original RETRO SYNTH / synthwave espacial.
   Mantém os efeitos sonoros e os controlos de música/sons existentes.
   Música sintetizada em tempo real: não precisa de ficheiros externos.
*/
var AudioSys = (function () {
  'use strict';

  var ctx = null;
  var musicTimer = null;
  var nextStepTime = 0;
  var musicStep = 0;
  var masterMusic = null;
  var noiseBuffer = null;
  var STEP = 60 / 100 / 4; // 16.ºs a 100 BPM

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        masterMusic = ctx.createGain();
        masterMusic.gain.value = 0.62;
        masterMusic.connect(ctx.destination);
        makeNoise();
      } catch (e) { return null; }
    }
    if (ctx && ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) {}
    }
    return ctx;
  }

  function makeNoise() {
    if (!ctx || noiseBuffer) return;
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var data = noiseBuffer.getChannelData(0);
    for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  function musicEnabled() {
    return !window.save || !window.save.opts || window.save.opts.music !== false;
  }
  function soundEnabled() {
    return !window.save || !window.save.opts || window.save.opts.sound !== false;
  }

  function effectTone(freq, dur, type, vol, slide) {
    if (!soundEnabled()) return;
    var c = ensure();
    if (!c) return;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur + 0.02);
  }

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function synthNote(freq, time, duration, type, volume, cutoff, destination) {
    if (!ctx) return;
    var osc = ctx.createOscillator();
    var filter = ctx.createBiquadFilter();
    var gain = ctx.createGain();
    osc.type = type || 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff || 2400, time);
    filter.Q.value = 0.7;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), time + 0.012);
    gain.gain.setValueAtTime(Math.max(0.0002, volume) * 0.72, time + Math.max(0.025, duration * 0.55));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(filter); filter.connect(gain); gain.connect(destination || masterMusic);
    osc.start(time); osc.stop(time + duration + 0.035);
  }

  function kick(time) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(125, time);
    o.frequency.exponentialRampToValueAtTime(42, time + 0.16);
    g.gain.setValueAtTime(0.34, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.19);
    o.connect(g); g.connect(masterMusic); o.start(time); o.stop(time + 0.21);
  }

  function noiseHit(time, duration, volume, highpass) {
    if (!noiseBuffer) return;
    var src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuffer;
    filter.type = 'highpass'; filter.frequency.value = highpass || 5000;
    g.gain.setValueAtTime(volume, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    src.connect(filter); filter.connect(g); g.connect(masterMusic);
    src.start(time); src.stop(time + duration + 0.01);
  }

  var roots = [36, 32, 39, 34]; // C, Ab, Eb, Bb
  var arpPatterns = [
    [60, 67, 72, 75, 72, 67, 63, 67, 60, 67, 72, 79, 75, 72, 67, 63],
    [56, 63, 68, 72, 68, 63, 60, 63, 56, 63, 68, 75, 72, 68, 63, 60],
    [63, 70, 75, 79, 75, 70, 67, 70, 63, 70, 75, 82, 79, 75, 70, 67],
    [58, 65, 70, 74, 70, 65, 62, 65, 58, 65, 70, 77, 74, 70, 65, 62]
  ];
  var padChords = [
    [48, 55, 60, 63], [44, 51, 56, 60],
    [51, 58, 63, 67], [46, 53, 58, 62]
  ];

  function scheduleStep(step, time) {
    var beat = step % 16;
    var bar = Math.floor(step / 16) % 4;
    var root = roots[bar];
    var arp = arpPatterns[bar][beat];

    // Bateria eletrónica simples, estilo arcade/synthwave.
    if (beat === 0 || beat === 8) kick(time);
    if (beat === 4 || beat === 12) noiseHit(time, 0.14, 0.12, 1500);
    if (beat % 2 === 0) noiseHit(time, 0.035, beat % 4 === 0 ? 0.045 : 0.025, 7500);

    // Baixo pulsante a marcar o andamento.
    if (beat % 4 === 0) synthNote(midi(root), time, 0.28, 'sawtooth', 0.105, 520);
    else if (beat === 6 || beat === 14) synthNote(midi(root + 12), time, 0.13, 'square', 0.045, 900);

    // Arpejo brilhante de 16 passos.
    if (beat % 2 === 0 || beat === 3 || beat === 11) {
      synthNote(midi(arp), time, beat % 4 === 0 ? 0.19 : 0.12, 'square', 0.052, 3200);
    }

    // Acordes longos no início de cada compasso.
    if (beat === 0) {
      var chord = padChords[bar];
      for (var j = 0; j < chord.length; j++) {
        synthNote(midi(chord[j]), time, 2.25, 'triangle', 0.022, 1250);
      }
    }

    // Pequenas notas de sintetizador para dar identidade à melodia.
    if (beat === 7 || beat === 15) {
      synthNote(midi(arp + 12), time, 0.22, 'triangle', 0.035, 2600);
    }
  }

  function scheduler() {
    if (!ctx || !musicEnabled()) return;
    var horizon = ctx.currentTime + 0.12;
    while (nextStepTime < horizon) {
      scheduleStep(musicStep, nextStepTime);
      musicStep++;
      nextStepTime += STEP;
    }
  }

  var sfx = {
    jump: function () { effectTone(300, 0.18, 'square', 0.07, 620); },
    death: function () { effectTone(220, 0.4, 'sawtooth', 0.09, 60); },
    reset: function () { effectTone(880, 0.35, 'triangle', 0.07, 180); },
    plate: function () { effectTone(500, 0.08, 'square', 0.06); },
    switch: function () { effectTone(740, 0.12, 'square', 0.07, 980); },
    key: function () {
      effectTone(520, 0.1, 'square', 0.07);
      setTimeout(function () { effectTone(780, 0.12, 'square', 0.07); }, 90);
    },
    orb: function () { effectTone(980, 0.09, 'sine', 0.06, 1400); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (f, i) {
        setTimeout(function () { effectTone(f, 0.22, 'triangle', 0.08); }, i * 110);
      });
    }
  };

  return {
    unlock: ensure,
    sfx: function (name) { if (sfx[name]) sfx[name](); },
    startMusic: function () {
      if (!musicEnabled()) return;
      var c = ensure();
      if (!c || musicTimer) return;
      nextStepTime = c.currentTime + 0.08;
      musicTimer = setInterval(scheduler, 25);
    },
    stopMusic: function () {
      if (musicTimer) clearInterval(musicTimer);
      musicTimer = null;
    }
  };
})();
