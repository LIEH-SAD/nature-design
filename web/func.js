/* Nature Design · 取色引擎
   颜色 = 系统主题 × 图片主题色，运行时推导，对比度由引擎保底。
   apply(img | url | file) 写 :root 变量；extract() 只算不写；setTheme() 换骨架。
   读像素靠 canvas：图片需同源，或带 Access-Control-Allow-Origin 且 img 设 crossorigin。 */
(function (global) {
  'use strict';

  var VERSION = '0.2.0';
  var SAMPLE_EDGE = 96;      /* 取色采样边长上限 */
  var ZONE_EDGE = 72;        /* 遮罩分析的采样边长上限 */
  var MERGE_DIST = 0.055;    /* OKLab 距离小于此值的色桶合并 */
  /* 对比度目标：正文取 12，其余在 WCAG 基础上各抬一档 */
  var TARGET = { text: 12, secondary: 7, muted: 4.6, accent: 4.6, border: 3, onImage: 4.5 };

  /* ---------------------------------------------------------------- 数学 */
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function srgbToLinear(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function linearToSrgb(c) { return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }

  function hexToRgb(hex) {
    var h = String(hex).replace('#', '').trim();
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    var n = parseInt(h, 16);
    if (isNaN(n) || h.length !== 6) return [0, 0, 0];
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function rgbToHex(rgb) {
    return '#' + rgb.map(function (v) {
      var n = Math.round(clamp(v, 0, 1) * 255);
      return (n < 16 ? '0' : '') + n.toString(16);
    }).join('').toUpperCase();
  }

  function toRgb(v) {
    if (v == null) return [0, 0, 0];
    return typeof v === 'string' ? hexToRgb(v) : [v[0], v[1], v[2]];
  }

  /* sRGB → OKLab（Björn Ottosson） */
  function rgbToOklab(rgb) {
    var r = srgbToLinear(rgb[0]), g = srgbToLinear(rgb[1]), b = srgbToLinear(rgb[2]);
    var l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
    var m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
    var s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
    var l_ = Math.cbrt(l), m_ = Math.cbrt(m), s_ = Math.cbrt(s);
    return [
      0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
      1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
      0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
    ];
  }

  /* OKLab → sRGB（不裁切，供色域检测） */
  function oklabToRgbRaw(lab) {
    var L = lab[0], a = lab[1], b = lab[2];
    var l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    var m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    var s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    var l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    return [
      linearToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
      linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
      linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
    ];
  }

  function labToLch(lab) {
    return {
      l: lab[0],
      c: Math.sqrt(lab[1] * lab[1] + lab[2] * lab[2]),
      h: (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360
    };
  }

  /* OKLCH → sRGB：超出色域时逐步降彩度 */
  function oklchToRgb(l, c, h) {
    var rad = h * Math.PI / 180, cc = c;
    for (var i = 0; i < 48; i++) {
      var rgb = oklabToRgbRaw([l, Math.cos(rad) * cc, Math.sin(rad) * cc]);
      if (rgb[0] >= -0.002 && rgb[0] <= 1.002 &&
          rgb[1] >= -0.002 && rgb[1] <= 1.002 &&
          rgb[2] >= -0.002 && rgb[2] <= 1.002) {
        return [clamp(rgb[0], 0, 1), clamp(rgb[1], 0, 1), clamp(rgb[2], 0, 1)];
      }
      cc *= 0.93;
    }
    return [clamp(l, 0, 1), clamp(l, 0, 1), clamp(l, 0, 1)];
  }

  /* WCAG 相对亮度与对比度 */
  function luminance(rgb) {
    return 0.2126 * srgbToLinear(rgb[0]) + 0.7152 * srgbToLinear(rgb[1]) + 0.0722 * srgbToLinear(rgb[2]);
  }

  function contrast(a, b) {
    var la = luminance(toRgb(a)), lb = luminance(toRgb(b));
    var hi = Math.max(la, lb), lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }

  function oklabDistance(p, q) {
    var dl = p[0] - q[0], da = p[1] - q[1], db = p[2] - q[2];
    return Math.sqrt(dl * dl + da * da + db * db);
  }

  /* 保底：把颜色沿明度方向推到刚好达标（尽量保留原色相与彩度） */
  function ensureContrast(color, bg, target) {
    var rgb = toRgb(color), bgRgb = toRgb(bg);
    var now = contrast(rgb, bgRgb);
    if (now >= target) return { rgb: rgb, ratio: now };

    var lch = labToLch(rgbToOklab(rgb));
    var bgDark = luminance(bgRgb) < 0.35;
    var chroma = Math.min(lch.c, 0.17);
    var step = 1 / 240, L, found = null;

    if (bgDark) {
      for (L = lch.l; L <= 1; L += step) {
        var up = oklchToRgb(L, chroma, lch.h);
        if (contrast(up, bgRgb) >= target) { found = up; break; }
      }
    } else {
      for (L = lch.l; L >= 0; L -= step) {
        var down = oklchToRgb(L, chroma, lch.h);
        if (contrast(down, bgRgb) >= target) { found = down; break; }
      }
    }
    if (!found) found = bgDark ? [0.988, 0.984, 0.968] : [0.055, 0.057, 0.05];
    return { rgb: found, ratio: contrast(found, bgRgb) };
  }

  var LIGHT_TEXT = [0.984, 0.980, 0.965];
  var DARK_TEXT = [0.078, 0.082, 0.070];

  function pickTextOn(bgRgb) {
    return contrast(LIGHT_TEXT, bgRgb) >= contrast(DARK_TEXT, bgRgb) ? LIGHT_TEXT : DARK_TEXT;
  }

  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  /* ------------------------------------------------------------ 取像素 */
  function collectPixels(img, maxEdge) {
    var w0 = img.naturalWidth || img.width;
    var h0 = img.naturalHeight || img.height;
    if (!w0 || !h0) throw new Error('图片尺寸为 0，可能尚未加载完成');

    var scale = Math.min(1, maxEdge / Math.max(w0, h0));
    var w = Math.max(8, Math.round(w0 * scale));
    var h = Math.max(8, Math.round(h0 * scale));

    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0, w, h);

    var data;
    try {
      data = cx.getImageData(0, 0, w, h).data;
    } catch (e) {
      throw new Error('读不到像素：图片未允许跨域读取。跨域图源需返回 Access-Control-Allow-Origin，并在 img 上设 crossorigin；本地文件请用 node web/serve.mjs 打开。');
    }
    return { data: data, width: w, height: h };
  }

  /* --------------------------------------------------- OKLab 分桶 + 聚类 */
  function clusterPixels(pixels) {
    var data = pixels.data, bins = Object.create(null), count = 0;

    for (var i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      var rgb = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
      var lab = rgbToOklab(rgb);
      var c = Math.sqrt(lab[1] * lab[1] + lab[2] * lab[2]);
      var h = (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360;
      var key = Math.round(lab[0] * 18) + '|' + (Math.round(h / 15) % 24) + '|' + (c < 0.03 ? 0 : 1);
      var bin = bins[key];
      if (!bin) bin = bins[key] = { n: 0, r: 0, g: 0, b: 0 };
      bin.n++; bin.r += rgb[0]; bin.g += rgb[1]; bin.b += rgb[2];
      count++;
    }
    if (!count) throw new Error('图片没有可用像素');

    var list = [];
    for (var k in bins) {
      var bin2 = bins[k];
      var mean = [bin2.r / bin2.n, bin2.g / bin2.n, bin2.b / bin2.n];
      var lab2 = rgbToOklab(mean);
      list.push({ share: bin2.n / count, rgb: mean, lab: lab2, lch: labToLch(lab2) });
    }
    list.sort(function (a, b) { return b.share - a.share; });

    /* 合并过近的色桶，避免调色板里出现五种"差不多的绿" */
    var merged = [];
    list.forEach(function (item) {
      for (var j = 0; j < merged.length; j++) {
        if (oklabDistance(merged[j].lab, item.lab) < MERGE_DIST) {
          var m = merged[j];
          var w = m.share + item.share;
          m.lab = [
            (m.lab[0] * m.share + item.lab[0] * item.share) / w,
            (m.lab[1] * m.share + item.lab[1] * item.share) / w,
            (m.lab[2] * m.share + item.lab[2] * item.share) / w
          ];
          m.rgb = mix(m.rgb, item.rgb, item.share / w);
          m.share = w;
          m.lch = labToLch(m.lab);
          return;
        }
      }
      merged.push({
        share: item.share,
        rgb: item.rgb.slice(),
        lab: item.lab.slice(),
        lch: { l: item.lch.l, c: item.lch.c, h: item.lch.h }
      });
    });

    merged.sort(function (a, b) { return b.share - a.share; });
    return merged;
  }

  /* 选强调色：偏向"占比不小 + 有彩度 + 亮度居中"，近白近黑近灰一律不出线 */
  function pickAccent(clusters) {
    var best = null, bestScore = 0;
    clusters.forEach(function (c) {
      if (c.lch.c < 0.035) return;
      if (c.lch.l > 0.93 || c.lch.l < 0.10) return;
      var shareScore = Math.pow(c.share, 0.75);
      var chromaScore = clamp(c.lch.c / 0.09, 0.35, 1.8);
      var lumScore = Math.max(0.25, 1 - Math.abs(c.lch.l - 0.55) * 0.9);
      var score = shareScore * chromaScore * lumScore;
      if (score > bestScore) { bestScore = score; best = c; }
    });
    return best;
  }

  /* ------------------------------------------------------- 图片亮度分析 */
  function analyzeZone(img, zoneTop, zoneBottom) {
    var px = collectPixels(img, ZONE_EDGE);
    var d = px.data, w = px.width, h = px.height;
    var y0 = Math.floor(h * (zoneTop == null ? 0 : zoneTop));
    var y1 = Math.max(y0 + 1, Math.floor(h * (zoneBottom == null ? 1 : zoneBottom)));

    var arr = [];
    for (var y = y0; y < y1; y++) {
      for (var x = 0; x < w; x++) {
        var i = (y * w + x) * 4;
        if (d[i + 3] < 128) continue;
        var rgb = [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255];
        arr.push({ lum: luminance(rgb), rgb: rgb });
      }
    }
    if (!arr.length) return null;
    arr.sort(function (a, b) { return a.lum - b.lum; });

    var n = arr.length;
    var idx = function (p) { return arr[Math.min(n - 1, Math.floor(n * p))]; };
    var mean = 0;
    for (var j = 0; j < n; j++) mean += arr[j].lum;
    mean /= n;

    return {
      worstBright: idx(0.95).rgb,  /* 亮字的风险区：最亮的 5% */
      worstDark: idx(0.05).rgb,    /* 暗字的风险区：最暗的 5% */
      mean: mean,
      p05: idx(0.05).lum,
      p50: idx(0.5).lum,
      p95: idx(0.95).lum
    };
  }

  /* 求解：遮罩不透明度 a 取多少，才能让指定文字色压在 composite 上达标 */
  function requiredAlpha(baseRgb, scrimRgb, textRgb, target) {
    if (contrast(mix(baseRgb, scrimRgb, 0.92), textRgb) < target) return Infinity;
    var lo = 0, hi = 0.92;
    for (var i = 0; i < 28; i++) {
      var mid = (lo + hi) / 2;
      if (contrast(mix(baseRgb, scrimRgb, mid), textRgb) >= target) hi = mid;
      else lo = mid;
    }
    return hi;
  }

  function computeImageContrast(zone, target, forceDark) {
    if (!zone) return null;
    var darkScrim = [0.063, 0.066, 0.055];
    var lightScrim = [0.984, 0.980, 0.965];

    /* 亮字要压得住最亮的 5%，暗字要压得住最暗的 5%——方向不能混用 */
    var aDark = requiredAlpha(zone.worstBright, darkScrim, LIGHT_TEXT, target);
    var aLight = requiredAlpha(zone.worstDark, lightScrim, DARK_TEXT, target);

    /* 优先压暗配亮字；提亮等于把照片洗白，只在代价明显更小时才用。
       forceDark 表示只许压暗（"黑色蒙版"场景），不透明度仍按像素算。 */
    var useLight = forceDark ? false : (aLight + 0.15 < aDark);
    var alpha = clamp(useLight ? aLight : aDark, 0, 0.88);
    var scrim = useLight ? lightScrim : darkScrim;
    var text = useLight ? DARK_TEXT : LIGHT_TEXT;
    var riskRgb = useLight ? zone.worstDark : zone.worstBright;

    return {
      onImage: useLight ? 'dark' : 'light',
      onImageRgb: text,
      scrimRgb: scrim,
      alpha: alpha,
      achieved: contrast(mix(riskRgb, scrim, alpha), text),
      riskLum: useLight ? zone.p05 : zone.p95,
      zone: zone
    };
  }

  /* --------------------------------------------------------- 主题推导 */
  function derive(analysis, theme) {
    var isDark = theme === 'dark';
    var clusters = analysis.clusters;
    var accentPick = pickAccent(clusters);
    var dominant = clusters[0] || null;

    /* 中性灰的色相来自图片主调，但彩度压到几乎不可见，避免"染色"过重 */
    var tintSource = accentPick || dominant;
    var tintHue = tintSource ? tintSource.lch.h : 90;
    var tintChroma = 0.005;

    function neutral(L, cMul) {
      return oklchToRgb(L, tintChroma * (cMul == null ? 1 : cMul), tintHue);
    }

    var bg = neutral(isDark ? 0.235 : 0.982);
    var elevated = neutral(isDark ? 0.275 : 0.962);
    var sunken = neutral(isDark ? 0.190 : 0.938);

    var tText = ensureContrast(neutral(isDark ? 0.965 : 0.215), bg, TARGET.text);
    var tSecondary = ensureContrast(neutral(isDark ? 0.80 : 0.36), bg, TARGET.secondary);
    var tMuted = ensureContrast(neutral(isDark ? 0.66 : 0.47), bg, TARGET.muted);

    var border = neutral(isDark ? 0.34 : 0.885);
    var borderStrong = ensureContrast(neutral(isDark ? 0.50 : 0.62), bg, TARGET.border);

    /* 强调色：来自图片；灰图则退化为"高对比中性色"而不是编造色相 */
    var accent;
    if (accentPick) {
      var hue = accentPick.lch.h;
      var chroma = clamp(accentPick.lch.c, 0.032, 0.16);
      var startL = isDark ? 0.72 : 0.46;
      accent = ensureContrast(oklchToRgb(startL, chroma, hue), bg, TARGET.accent);
      accent.hue = hue; accent.chroma = chroma; accent.source = 'image';
    } else {
      accent = ensureContrast(neutral(isDark ? 0.78 : 0.30), bg, TARGET.accent);
      accent.hue = tintHue; accent.chroma = 0.006; accent.source = 'neutral';
    }

    /* 填充色：用于按钮等实心块，让里面能放得下 ≥ 4.6 的文字 */
    var fill = null, onFill = null;
    if (accentPick) {
      var fillL = isDark ? 0.70 : 0.44;
      var fillBest = null;
      for (var step = 0; step <= 60; step++) {
        var cands = step === 0 ? [fillL] : [fillL - step * 0.008, fillL + step * 0.008];
        for (var ci = 0; ci < cands.length; ci++) {
          var L = clamp(cands[ci], 0.12, 0.88);
          var cand = oklchToRgb(L, accent.chroma, accent.hue);
          var text = pickTextOn(cand);
          if (contrast(text, cand) >= 4.6) { fillBest = { fill: cand, onFill: text }; break; }
        }
        if (fillBest) break;
      }
      if (!fillBest) fillBest = { fill: accent.rgb, onFill: pickTextOn(accent.rgb) };
      fill = fillBest.fill; onFill = fillBest.onFill;
    } else {
      fill = accent.rgb;
      onFill = pickTextOn(accent.rgb);
    }

    var softC = Math.min(accent.chroma * 0.4, 0.03);
    var soft = oklchToRgb(isDark ? 0.30 : 0.950, softC, accent.hue);
    var onSoft = ensureContrast(accent.rgb, soft, 4.6);

    var img = computeImageContrast(analysis.zone, TARGET.onImage, analysis.forceDark);

    var palette = clusters.slice(0, 6);

    var tokens = {
      '--nd-bg': rgbToHex(bg),
      '--nd-bg-elevated': rgbToHex(elevated),
      '--nd-bg-sunken': rgbToHex(sunken),
      '--nd-border': rgbToHex(border),
      '--nd-border-strong': rgbToHex(borderStrong.rgb),

      '--nd-text': rgbToHex(tText.rgb),
      '--nd-text-secondary': rgbToHex(tSecondary.rgb),
      '--nd-text-muted': rgbToHex(tMuted.rgb),

      '--nd-accent': rgbToHex(accent.rgb),
      '--nd-accent-fill': rgbToHex(fill),
      '--nd-on-fill': rgbToHex(onFill),
      '--nd-accent-soft': rgbToHex(soft),
      '--nd-on-soft': rgbToHex(onSoft.rgb)
    };

    if (img) {
      tokens['--nd-on-image'] = rgbToHex(img.onImageRgb);
      /* 与图上文字色互为反向的实心墨色：给"图上按钮"这类元素兜底 */
      tokens['--nd-on-image-ink'] = rgbToHex(img.scrimRgb);
      tokens['--nd-image-scrim'] = 'rgba(' + img.scrimRgb.map(function (v) { return Math.round(v * 255); }).join(', ') + ', ' + img.alpha.toFixed(3) + ')';
      tokens['--nd-image-scrim-strong'] = 'rgba(' + img.scrimRgb.map(function (v) { return Math.round(v * 255); }).join(', ') + ', ' + Math.min(0.95, img.alpha + 0.25).toFixed(3) + ')';
    }

    palette.forEach(function (c, i) { tokens['--nd-palette-' + (i + 1)] = rgbToHex(c.rgb); });

    /* 实测对比度：用于自检与页面展示，不是估算 */
    var checks = {
      text: { pair: '--nd-text / --nd-bg', ratio: contrast(tText.rgb, bg), min: TARGET.text },
      secondary: { pair: '--nd-text-secondary / --nd-bg', ratio: contrast(tSecondary.rgb, bg), min: TARGET.secondary },
      muted: { pair: '--nd-text-muted / --nd-bg', ratio: contrast(tMuted.rgb, bg), min: TARGET.muted },
      accent: { pair: '--nd-accent / --nd-bg', ratio: contrast(accent.rgb, bg), min: TARGET.accent },
      onFill: { pair: '--nd-on-fill / --nd-accent-fill', ratio: contrast(onFill, fill), min: 4.5 },
      onSoft: { pair: '--nd-on-soft / --nd-accent-soft', ratio: contrast(onSoft.rgb, soft), min: 4.5 },
      borderStrong: { pair: '--nd-border-strong / --nd-bg', ratio: contrast(borderStrong.rgb, bg), min: TARGET.border },
      onImage: img ? { pair: '文字 / 图片最亮 5% 区域', ratio: img.achieved, min: TARGET.onImage } : null
    };

    return {
      theme: theme,
      isDark: isDark,
      dominant: dominant ? { hex: rgbToHex(dominant.rgb), share: dominant.share, lch: dominant.lch } : null,
      accent: {
        hex: rgbToHex(accent.rgb),
        source: accent.source,
        hue: Math.round(accent.hue),
        chroma: accent.chroma
      },
      palette: palette.map(function (c) {
        return { hex: rgbToHex(c.rgb), share: c.share, l: c.lch.l, c: c.lch.c, h: c.lch.h };
      }),
      image: img ? {
        onImage: img.onImage,
        scrimAlpha: img.alpha,
        scrim: tokens['--nd-image-scrim'],
        worstZoneLum: img.riskLum,
        meanLum: img.zone.mean,
        achieved: img.achieved
      } : null,
      tokens: tokens,
      checks: checks,
      clusters: clusters
    };
  }

  /* ------------------------------------------------------------ 加载图片 */
  function loadImage(source) {
    return new Promise(function (resolve, reject) {
      var img;

      if (typeof source === 'string') {
        img = new Image();
        img.decoding = 'sync';
        /* 跨域图片必须带 CORS 头才能读像素；同源图片不必走这一步 */
        var sameOrigin = !/^https?:/i.test(source) || source.indexOf(global.location.origin) === 0;
        if (!sameOrigin) img.crossOrigin = 'anonymous';
        img.onload = function () { resolve(img); };
        img.onerror = function () { reject(new Error('图片加载失败：' + source)); };
        img.src = source;
        return;
      }

      if (source instanceof Blob) {
        var url = URL.createObjectURL(source);
        img = new Image();
        img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('本地图片解码失败')); };
        img.src = url;
        return;
      }

      if (source && (source.naturalWidth != null || source.tagName === 'IMG')) {
        if (source.complete && (source.naturalWidth || source.width)) { resolve(source); return; }
        source.addEventListener('load', function () { resolve(source); }, { once: true });
        source.addEventListener('error', function () { reject(new Error('图片加载失败')); }, { once: true });
        return;
      }

      reject(new Error('不支持的颜色来源：需要 URL / File / Blob / HTMLImageElement'));
    });
  }

  function keyOf(source) {
    if (typeof source === 'string') return 'url:' + source;
    if (source instanceof Blob) return 'blob:' + (source.name || '') + ':' + source.size + ':' + (source.lastModified || 0);
    if (source && source.currentSrc) return 'img:' + source.currentSrc;
    if (source && source.src) return 'img:' + source.src;
    return null;
  }

  /* 状态：cache 只做取色缓存，active 记页面当前生效的那张图 */
  var mode = 'auto';
  var cache = { key: null, analysis: null };
  var active = { analysis: null, target: null, result: null };
  var listeners = [];

  function resolveTheme() {
    if (mode === 'light' || mode === 'dark') return mode;
    if (global.matchMedia) {
      return global.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  }

  function analyze(source, opts) {
    opts = opts || {};
    var key = keyOf(source) + '|z' + (opts.zoneTop == null ? 0 : opts.zoneTop) + '|' + (opts.zoneBottom == null ? 1 : opts.zoneBottom);
    if (cache.key === key && cache.analysis) return Promise.resolve(cache.analysis);

    return loadImage(source).then(function (img) {
      var clusters = clusterPixels(collectPixels(img, SAMPLE_EDGE));
      var zone = analyzeZone(img, opts.zoneTop, opts.zoneBottom);
      var analysis = { clusters: clusters, zone: zone, image: img, forceDark: !!opts.darkScrim };
      cache = { key: key, analysis: analysis };
      return analysis;
    });
  }

  function extract(source, opts) {
    opts = opts || {};
    var theme = opts.theme && opts.theme !== 'auto' ? opts.theme : resolveTheme();
    return analyze(source, opts).then(function (analysis) {
      return derive(analysis, theme);
    });
  }

  function applyTokens(result, target) {
    target = target || document.documentElement;
    Object.keys(result.tokens).forEach(function (name) {
      target.style.setProperty(name, result.tokens[name]);
    });
    target.setAttribute('data-theme', result.theme);
    target.setAttribute('data-accent-source', result.accent.source);
    target.setAttribute('data-accent-hue', String(result.accent.hue));
  }

  function apply(source, opts) {
    opts = opts || {};
    var target = opts.target || document.documentElement;
    var theme = opts.theme && opts.theme !== 'auto' ? opts.theme : resolveTheme();
    return analyze(source, opts).then(function (analysis) {
      var result = derive(analysis, theme);
      applyTokens(result, target);
      active = { analysis: analysis, target: target, result: result };
      return result;
    });
  }

  /* 换主题只重推，不重读像素；以页面当前生效的图为准，不受其他组件取色影响 */
  function refresh() {
    if (!active.analysis) return Promise.resolve(null);
    var result = derive(active.analysis, resolveTheme());
    active.result = result;
    applyTokens(result, active.target || document.documentElement);
    listeners.forEach(function (fn) {
      try { fn(result); } catch (e) { /* 订阅者异常不影响其他订阅者 */ }
    });
    return Promise.resolve(result);
  }

  function setTheme(next) {
    mode = next === 'light' || next === 'dark' ? next : 'auto';
    document.documentElement.setAttribute('data-theme-mode', mode);
    return refresh();
  }

  function watch(fn) {
    listeners.push(fn);
    return function () {
      var i = listeners.indexOf(fn);
      if (i >= 0) listeners.splice(i, 1);
    };
  }

  if (global.matchMedia) {
    var mq = global.matchMedia('(prefers-color-scheme: dark)');
    var onChange = function () { if (mode === 'auto') refresh(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  /* 自检表：把令牌与实测对比度列成文本，方便核对 */
  function report(result) {
    if (!result) return '';
    var rows = ['theme=' + result.theme + '  accent=' + result.accent.hex + ' (' + result.accent.source + ')'];
    result.palette.forEach(function (p, i) {
      rows.push('  P' + (i + 1) + ' ' + p.hex + '  share=' + (p.share * 100).toFixed(1) + '%  L=' + p.l.toFixed(2) + ' C=' + p.c.toFixed(3));
    });
    Object.keys(result.checks).forEach(function (k) {
      var c = result.checks[k];
      if (!c) return;
      rows.push('  ' + (c.ratio >= c.min ? 'PASS' : 'FAIL') + ' ' + k + ' ' + c.ratio.toFixed(2) + ' (min ' + c.min + ')  ' + c.pair);
    });
    Object.keys(result.tokens).forEach(function (name) {
      rows.push('  ' + name + ': ' + result.tokens[name]);
    });
    return rows.join('\n');
  }

  global.NatureColor = {
    version: VERSION,
    extract: extract,
    apply: apply,
    refresh: refresh,
    setTheme: setTheme,
    resolveTheme: resolveTheme,
    watch: watch,
    contrast: contrast,
    report: report,
    get mode() { return mode; },
    toHex: rgbToHex,
    toOklch: function (hex) { return labToLch(rgbToOklab(hexToRgb(hex))); }
  };
})(typeof window !== 'undefined' ? window : this);
