/* TIME LOOP - fullscreen.js
   Carregar DEPOIS de main.js.
   Acrescenta ecrã inteiro sem alterar o motor, os gráficos ou os controlos.
*/
(function () {
  'use strict';

  if (window.__TLFullscreenInstalled) return;
  window.__TLFullscreenInstalled = true;

  var button = document.createElement('button');
  button.type = 'button';
  button.id = 'time-loop-fullscreen';
  button.textContent = '⛶';
  button.setAttribute('aria-label', 'Ativar ecrã inteiro');
  button.title = 'Ecrã inteiro';
  button.style.cssText = [
    'position:fixed',
    'top:10px',
    'right:10px',
    'z-index:10001',
    'width:46px',
    'height:42px',
    'padding:0',
    'border:1.5px solid #65eaff',
    'border-radius:10px',
    'background:linear-gradient(145deg,rgba(42,65,91,.97),rgba(12,23,46,.97))',
    'color:#e9fcff',
    'font: bold 25px monospace',
    'box-shadow:0 2px 12px rgba(0,0,0,.45),0 0 12px rgba(69,220,255,.18)',
    'touch-action:manipulation',
    'user-select:none',
    '-webkit-user-select:none',
    '-webkit-tap-highlight-color:transparent',
    'cursor:pointer'
  ].join(';');

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.body.classList.contains('tl-pseudo-fullscreen'));
  }

  function updateButton() {
    var active = isFullscreen();
    button.textContent = active ? '×' : '⛶';
    button.setAttribute('aria-label', active ? 'Sair do ecrã inteiro' : 'Ativar ecrã inteiro');
    button.title = active ? 'Sair do ecrã inteiro' : 'Ecrã inteiro';
    window.dispatchEvent(new Event('resize'));
  }

  var __savedBodyStyle = null;
  function enterPseudoFullscreen() {
    if (__savedBodyStyle === null) __savedBodyStyle = document.body.style.cssText;
    document.body.classList.add('tl-pseudo-fullscreen');
    document.body.style.position = 'fixed';
    document.body.style.left = '0';
    document.body.style.top = '0';
    document.body.style.width = '100vw';
    document.body.style.height = '100vh';
    document.body.style.height = '100dvh';
    document.body.style.zIndex = '1';
    updateButton();
  }

  function exitPseudoFullscreen() {
    document.body.classList.remove('tl-pseudo-fullscreen');
    if (__savedBodyStyle !== null) {
      document.body.style.cssText = __savedBodyStyle;
      __savedBodyStyle = null;
    }
    updateButton();
  }

  function enterFullscreen() {
    var root = document.documentElement;
    var request = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!request) {
      enterPseudoFullscreen();
      return;
    }
    try {
      var result = request.call(root);
      if (result && typeof result.catch === 'function') {
        result.catch(function () { enterPseudoFullscreen(); });
      }
    } catch (err) {
      enterPseudoFullscreen();
    }
  }

  function exitFullscreen() {
    var exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (document.body.classList.contains('tl-pseudo-fullscreen')) {
      exitPseudoFullscreen();
      return;
    }
    if (exit) {
      try {
        var result = exit.call(document);
        if (result && typeof result.catch === 'function') result.catch(function () {});
      } catch (err) {}
    }
  }

  button.addEventListener('click', function (event) {
    event.preventDefault();
    event.stopPropagation();
    if (isFullscreen()) exitFullscreen();
    else enterFullscreen();
  });

  document.addEventListener('fullscreenchange', updateButton);
  document.addEventListener('webkitfullscreenchange', updateButton);
  window.addEventListener('orientationchange', function () {
    window.setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 180);
  });

  document.addEventListener('DOMContentLoaded', function () {
    if (!button.isConnected) document.body.appendChild(button);
  });

  if (document.body) document.body.appendChild(button);
  else document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(button); });
})();
