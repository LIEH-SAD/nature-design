/* Nature Design · 按钮 3D 跟随
   指针位置决定倾角与整体抬升，移开弹回；内容层由 CSS 沿 Z 抬起，形成视差。
   prefers-reduced-motion 开启时不绑定，按钮保持静止。 */
(function (global) {
  'use strict';

  var MAX_TILT = 14;    /* 最大倾角，单位度 */
  var LIFT = 8;         /* 悬停时整体抬起的 Z 距离，px */
  var SCALE = 1.035;
  var EASE = 0.16;
  var EPS = 0.02;

  var reduced = global.matchMedia
    ? global.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

  function bind(btn) {
    if (btn.dataset.ndTilt === 'on') return;
    btn.dataset.ndTilt = 'on';
    if (reduced) return;

    var cur = { rx: 0, ry: 0, p: 0 };
    var tgt = { rx: 0, ry: 0, p: 0 };
    var running = false;

    function paint() {
      btn.style.transform =
        'perspective(700px) rotateX(' + cur.rx.toFixed(2) + 'deg)' +
        ' rotateY(' + cur.ry.toFixed(2) + 'deg)' +
        ' translate3d(0,' + (-2 * cur.p).toFixed(2) + 'px,' + (LIFT * cur.p).toFixed(2) + 'px)' +
        ' scale(' + (1 + (SCALE - 1) * cur.p).toFixed(4) + ')';
    }

    function frame() {
      var settled = true;
      ['rx', 'ry', 'p'].forEach(function (key) {
        var next = cur[key] + (tgt[key] - cur[key]) * EASE;
        if (Math.abs(tgt[key] - next) < EPS) {
          next = tgt[key];
        } else {
          settled = false;
        }
        cur[key] = next;
      });

      paint();
      if (!settled) {
        requestAnimationFrame(frame);
      } else {
        running = false;
      }
    }

    function start() {
      if (running) return;
      running = true;
      requestAnimationFrame(frame);
    }

    function onMove(event) {
      var rect = btn.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = (event.clientX - rect.left) / rect.width - 0.5;
      var ny = (event.clientY - rect.top) / rect.height - 0.5;
      nx = Math.max(-0.5, Math.min(0.5, nx));
      ny = Math.max(-0.5, Math.min(0.5, ny));

      tgt.ry = nx * 2 * MAX_TILT;
      tgt.rx = -ny * 2 * MAX_TILT;
      tgt.p = 1;

      btn.style.setProperty('--nd-mx', ((nx + 0.5) * 100).toFixed(1) + '%');
      btn.style.setProperty('--nd-my', ((ny + 0.5) * 100).toFixed(1) + '%');
      btn.classList.add('is-tilting');
      start();
    }

    function onLeave() {
      tgt.rx = 0;
      tgt.ry = 0;
      tgt.p = 0;
      btn.classList.remove('is-tilting');
      start();
    }

    btn.addEventListener('pointermove', onMove);
    btn.addEventListener('pointerenter', onMove);
    btn.addEventListener('pointerleave', onLeave);
    btn.addEventListener('pointercancel', onLeave);
    btn.addEventListener('blur', onLeave);
  }

  function boot() {
    Array.prototype.forEach.call(
      document.querySelectorAll('.nd-btn-3d'),
      bind
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  global.NatureButton = { mount: bind, reducedMotion: reduced };
})(typeof window !== 'undefined' ? window : this);
