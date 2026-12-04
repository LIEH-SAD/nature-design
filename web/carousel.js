/* Nature Design · 轮播图
   上一个 / 下一个、圆点、方向键、滑动手势、读屏播报。
   mount(root, { picker }) 时改用随机图源：picker(count) 返回 [{src, author}]，
   每张图各自取色，蒙版不透明度按该图上半部亮度算出，不写死。 */
(function (global) {
  'use strict';

  /* 色相 → 中文色名，只描述实测色相，不猜图片内容 */
  function hueName(hue) {
    if (hue == null) return '中性';
    var h = ((hue % 360) + 360) % 360;
    if (h < 15 || h >= 345) return '赤红';
    if (h < 45) return '橙褐';
    if (h < 70) return '土黄';
    if (h < 100) return '黄绿';
    if (h < 150) return '草木绿';
    if (h < 185) return '青绿';
    if (h < 215) return '青';
    if (h < 250) return '青蓝';
    if (h < 280) return '蓝紫';
    if (h < 320) return '紫';
    return '品红';
  }

  /* 远程图必须走 CORS 模式，否则取色时像素被污染 */
  function setSrc(img, url) {
    if (/^https?:/i.test(url)) img.crossOrigin = 'anonymous';
    else img.removeAttribute('crossorigin');
    img.src = url;
  }

  function whenLoaded(img) {
    if (img.complete && img.naturalWidth) return Promise.resolve();
    return new Promise(function (resolve) {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
    });
  }

  /* 先挂监听再改 src，避免读到上一张图的 complete 状态 */
  function loadInto(img, url) {
    if (img.getAttribute('src') === url && img.complete && img.naturalWidth) return Promise.resolve(true);
    return new Promise(function (resolve) {
      function finish() {
        img.removeEventListener('load', finish);
        img.removeEventListener('error', finish);
        resolve(img.naturalWidth > 0);
      }
      img.addEventListener('load', finish);
      img.addEventListener('error', finish);
      setSrc(img, url);
    });
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function init(root, options) {
    options = options || {};
    var picker = options.picker || null;
    var track = root.querySelector('.nd-carousel-track');
    var slides = Array.prototype.slice.call(root.querySelectorAll('.nd-slide'));
    if (!track || slides.length < 2) return null;

    var prevBtn = root.querySelector('[data-nd-prev]');
    var nextBtn = root.querySelector('[data-nd-next]');
    var dotsWrap = root.querySelector('.nd-carousel-dots');
    var count = root.querySelector('.nd-carousel-count');
    var status = root.querySelector('.nd-carousel-status');
    var rerollBtn = root.querySelector('[data-nd-reroll]');
    var summary = root.querySelector('[data-nd-mask-summary]') ||
      (root.parentElement && root.parentElement.querySelector('[data-nd-mask-summary]'));
    var index = 0;
    var busy = false;

    function dots() {
      if (!dotsWrap) return [];
      return Array.prototype.slice.call(dotsWrap.querySelectorAll('button'));
    }

    function renderDots() {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = '';
      slides.forEach(function (_, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', '第 ' + (i + 1) + ' 张');
        b.addEventListener('click', function () { go(i); });
        dotsWrap.appendChild(b);
      });
    }

    function syncAria() {
      slides.forEach(function (slide, i) {
        var on = i === index;
        slide.setAttribute('aria-hidden', on ? 'false' : 'true');
        if (on) slide.removeAttribute('inert');
        else slide.setAttribute('inert', '');
      });
      dots().forEach(function (dot, i) {
        dot.setAttribute('aria-current', i === index ? 'true' : 'false');
      });
      if (count) count.textContent = pad(index + 1) + ' / ' + pad(slides.length);
      if (status) status.textContent = '第 ' + (index + 1) + ' 张，共 ' + slides.length + ' 张';
    }

    function go(next) {
      index = (next + slides.length) % slides.length;
      track.style.transform = 'translateX(' + (-index * 100) + '%)';
      syncAria();
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { go(index - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(index + 1); });

    root.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') { event.preventDefault(); go(index - 1); }
      else if (event.key === 'ArrowRight') { event.preventDefault(); go(index + 1); }
    });

    var startX = null;
    root.addEventListener('pointerdown', function (event) {
      if (event.pointerType !== 'mouse') startX = event.clientX;
    });
    root.addEventListener('pointerup', function (event) {
      if (startX === null) return;
      var dx = event.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 48) go(dx < 0 ? index + 1 : index - 1);
    });

    /* ---- 单张实测：蒙版 + 文案 ---- */
    function writeText(slide, result, position) {
      var title = slide.querySelector('[data-slide-title]');
      var kicker = slide.querySelector('[data-slide-kicker]');
      var lead = slide.querySelector('[data-slide-lead]');
      var hueCell = slide.querySelector('[data-metric="hue"]');
      var chromaCell = slide.querySelector('[data-metric="chroma"]');
      var maskCell = slide.querySelector('[data-metric="mask"]');

      var hue = result.accent.hue;
      var name = result.accent.source === 'neutral' ? '中性' : hueName(hue);
      var maskPct = result.image ? Math.round(result.image.scrimAlpha * 100) : 0;
      var credit = slide.dataset.credit ? '图 / ' + slide.dataset.credit : '本地兜底图';

      if (title) title.textContent = name;
      if (kicker) kicker.textContent = pad(position) + ' / ' + pad(slides.length) + ' · ' + credit;
      if (lead) {
        lead.textContent = '这张图算出的强调色是 ' + result.tokens['--nd-accent'] +
          '（色相 ' + hue + '°、彩度 ' + result.accent.chroma.toFixed(3) +
          '）。标题压在图片顶部，需要 ' + maskPct + '% 黑色蒙版才守得住 4.5:1。';
      }
      if (hueCell) hueCell.textContent = hue + '°';
      if (chromaCell) chromaCell.textContent = result.accent.chroma.toFixed(3);
      if (maskCell) maskCell.textContent = maskPct + '%';
    }

    function measure(slide, position) {
      var img = slide.querySelector('img');
      if (!img || !global.NatureColor) return Promise.resolve(null);

      return whenLoaded(img).then(function () {
        if (!img.naturalWidth) return null;
        return global.NatureColor.extract(img, { zoneTop: 0, zoneBottom: 0.5, darkScrim: true, theme: 'light' })
          .then(function (result) {
            slide.style.setProperty('--nd-slide-scrim', result.tokens['--nd-image-scrim']);
            slide.style.setProperty('--nd-slide-on', result.tokens['--nd-on-image']);
            slide.dataset.maskAlpha = result.image ? result.image.scrimAlpha.toFixed(2) : '';
            slide.dataset.maskRatio = result.image ? result.image.achieved.toFixed(2) : '';
            writeText(slide, result, position);
            return result.image ? Math.round(result.image.scrimAlpha * 100) : null;
          })
          .catch(function () {
            var lead = slide.querySelector('[data-slide-lead]');
            if (lead) lead.textContent = '这张图没读到像素（图源没开 CORS 或跨域被拦），蒙版按兜底值处理。';
            return null;
          });
      });
    }

    function refreshSummary(values) {
      if (!summary) return;
      var ok = values.filter(function (v) { return v !== null; });
      if (!ok.length) { summary.textContent = ''; return; }
      summary.textContent = '黑色蒙版实测不透明度：' + ok.map(function (v) { return v + '%'; }).join(' / ') +
        '　（按每张图上半部最亮 5% 反推，保证标题 ≥ 4.5:1）';
    }

    function measureAll() {
      var jobs = slides.map(function (slide, i) { return measure(slide, i + 1); });
      return Promise.all(jobs).then(refreshSummary);
    }

    /* ---- 随机图源：每张各取一张，加载失败换下一张，最后才回退本地兜底图 ---- */
    function applyPhotos(list) {
      var queue = list.slice();

      var jobs = slides.map(function (slide, i) {
        var img = slide.querySelector('img');
        if (!img) return Promise.resolve(null);

        function useFallback() {
          var fallback = img.getAttribute('data-fallback');
          if (!fallback) return Promise.resolve(null);
          slide.dataset.credit = '';
          return loadInto(img, fallback).then(function () { return measure(slide, i + 1); });
        }

        function tryNext(tries) {
          var item = queue.shift();
          if (!item) return useFallback();
          slide.dataset.credit = item.author || '';
          return loadInto(img, item.src).then(function (ok) {
            if (ok) return measure(slide, i + 1);
            if (tries < 2) return tryNext(tries + 1);
            return useFallback();
          });
        }

        return tryNext(0);
      });

      return Promise.all(jobs).then(refreshSummary);
    }

    function roll() {
      if (!picker) return measureAll();
      if (busy) return Promise.resolve(null);
      busy = true;
      if (rerollBtn) rerollBtn.disabled = true;

      return Promise.resolve()
        .then(function () { return picker(slides.length + 3); })
        .then(function (list) { return applyPhotos(list && list.length ? list : []); })
        .catch(function () { return null; })
        .then(function () {
          busy = false;
          if (rerollBtn) rerollBtn.disabled = false;
          return null;
        });
    }

    if (rerollBtn) rerollBtn.addEventListener('click', function () { roll(); });

    renderDots();
    go(0);
    roll();

    return { roll: roll, go: go };
  }

  global.NatureCarousel = { mount: init, hueName: hueName };
})(typeof window !== 'undefined' ? window : this);
