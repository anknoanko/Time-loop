/* TIME LOOP - audio.js: SFX + música ambiente via WebAudio (sem assets) */
var AudioSys = (function () {
  var ctx = null, musicTimer = null, musicStep = 0;
  function ensure() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slide) {
    if (!window.save || !window.save.opts.sound) return;
    var c = ensure(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur + 0.02);
  }
  var sfx = {
    jump:   function () { tone(300, 0.18, 'square', 0.07, 620); },
    death:  function () { tone(220, 0.4, 'sawtooth', 0.09, 60); },
    reset:  function () { tone(880, 0.35, 'triangle', 0.07, 180); },
    plate:  function () { tone(500, 0.08, 'square', 0.06); },
    switch: function () { tone(740, 0.12, 'square', 0.07, 980); },
    key:    function () { tone(520, 0.1, 'square', 0.07); setTimeout(function(){tone(780,0.12,'square',0.07);}, 90); },
    orb:    function () { tone(980, 0.09, 'sine', 0.06, 1400); },
    win:    function () { [523,659,784,1046].forEach(function(f,i){ setTimeout(function(){tone(f,0.22,'triangle',0.08);}, i*110); }); }
  };
  var scale = [0, 3, 5, 7, 10, 12, 15, 12, 10, 7, 5, 3];
  function musicTick() {
    if (!window.save || !window.save.opts.music || !ctx) return;
    var base = 110, n = scale[musicStep % scale.length];
    var f = base * Math.pow(2, n / 12);
    tone(f, 0.5, 'sine', 0.025);
    if (musicStep % 4 === 0) tone(f / 2, 0.9, 'triangle', 0.03);
    musicStep++;
  }
  return {
    unlock: ensure,
    sfx: function (n) { if (sfx[n]) sfx[n](); },
    startMusic: function () { if (musicTimer) return; ensure(); musicTimer = setInterval(musicTick, 260); },
    stopMusic: function () { clearInterval(musicTimer); musicTimer = null; }
  };
})();
