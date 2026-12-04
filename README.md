# Nature Design

[![CI](https://github.com/LIEH-SAD/nature-design/actions/workflows/ci.yml/badge.svg)](https://github.com/LIEH-SAD/nature-design/actions/workflows/ci.yml)

> 以自然影像为视觉主体的扁平 UI 设计规范。

Nature Design 把「一张真实的自然照片」当作界面的第一主角，用扁平色块、留白与结构化排版来承担层级和功能，让界面保持安静、真实、可读。

**状态：v0.5**　单页静态站：取色引擎、字体、轮播、按钮、362 个图标与令牌表都在 [`index.html`](index.html) 一页里，图片改用随机图源接口。图标补齐到 600 的进度见文末。

## 它是什么

一套面向 Web 与移动端的界面设计规范。它不提供拟物质感、玻璃拟态或复杂插画，而是规定：**图片负责情绪，扁平负责秩序**。自然摄影承担视觉表现，其余的一切——色块、文字、间距、圆角——都退到结构里去。

适用场景：内容型站点、户外／旅行／生活方式产品、品牌页、需要长期阅读而不疲劳的界面。不适合强信息密度的后台表格或需要高频操作反馈的表单系统。

## 核心主张：配色不写死

这套规范**不提供固定色板**。同一张照片、同一套组件，浅色与深色下应当是两副面孔；换一张照片，强调色也应当跟着变。所以颜色不是常量，而是由两个输入在运行时推导出来的：

1. **系统深浅主题**——`prefers-color-scheme`，或用户手动覆盖。
2. **图片主题色**——取色引擎从照片像素里聚出来的调色板。

规范真正固定的是**规则**：谁承担强调色、强调色从哪里取、对比度下限是多少、照片压不住字时怎么办。这样换任何一张自然照片进来，界面都不会失衡，也不会出现两套需要人工对齐的配色。

## 设计原则

以下为 v0.2 拟定条目，供讨论取舍；评审通过的部分再沉淀为规范正文。

1. **影像优先（Image first）**
   每个页面由一个主视觉自然影像开场，界面其他元素围绕它排布，而不是让图片去填充版式空位。

2. **扁平是结构，不是装饰**
   不使用投影堆叠、内阴影、渐变高光来制造纵深。层级由留白、字重、色块明度差承担。

3. **色彩取自影像**
   强调色与底色的色相都来自照片本身（天空、植被、岩石、水体、晨雾），而不是先定品牌色再找图。这条由取色引擎强制。

4. **留白承担呼吸**
   间距宁大勿小；一个视区只讲一件事。信息密度靠分屏与滚动节奏解决，不靠压缩边距。

5. **可读性不让步**
   任何色值都必须先过对比度这一关才允许上屏；照片压不住字就加遮罩，遮罩不够就换文字明暗方向。

6. **真实优于拟物**
   不加人为的材质、不磨皮、不套滤镜；照片的粗糙感本身是设计的一部分。

## 取色工具

实现见 [`web/func.js`](web/func.js)，演示与自检表就在 [`index.html`](index.html) 的「取色」一节。

### 流程

1. **缩样取样**
   图片先缩到长边 96px 再读像素，既够代表整体分布，又不必逐像素处理大图。

2. **OKLab 分桶聚类**
   每个像素转到 OKLab，按明度、色相、彩度分桶；桶内取均值，色差小于 0.055 的桶再合并，得到一张按占比排序的图像调色板。用 OKLab 而非 RGB，是因为 RGB 里的距离和人眼感知不成正比，直接聚类会聚出一堆肉眼分不开的颜色。

3. **选强调色**
   在原占比、彩度、居中亮度上打分取最高的一簇。彩度低于 0.035（近灰）、明度高于 0.93（过曝）或低于 0.10（死黑）的簇不参与竞争——不能让一片雾或一块阴影当按钮色。整张图都没有可用彩簇时，强调色退化为高对比中性色，**不编造色相**。

4. **推导中性色**
   底色、卡片面、下沉面沿用强调色的色相，彩度压到 0.005 以内。所以底色会极其轻微地随照片偏色，看起来是同一个空间里的颜色，但不至于脏。

5. **对比度保底**
   正文、次级文字、辅助说明、强调色、控件描边各有下限（12 / 7 / 4.6 / 4.6 / 3）。引擎沿 OKLCH 明度轴二分逼近，找到刚好达标的那一档，并把**实测比值**随结果返回——页面上那些徽标不是估值，是当场算出来的。

6. **图上文字与遮罩**
   先确定文字所在的区域（默认取图片下 45%），取出最亮的 5% 与最暗的 5% 两个风险色；分别求解「深色遮罩 + 亮字」和「浅色遮罩 + 暗字」需要的不透明度。默认取压暗的一侧——提亮等于把照片洗白，与「照片是主角」相抵，只有提亮能省下 0.15 以上的不透明度时才改用浅色遮罩。照片本来就够暗时，遮罩是 **0%**。

### 用法

```html
<link rel="stylesheet" href="web/style.css">
<script src="web/func.js"></script>
<script>
  // 取色并把结果写进 :root 的 CSS 变量
  NatureColor.apply(document.getElementById('hero'))
    .then(r => console.log(r.accent.hex, r.image.scrimAlpha));

  // 只算不写：拿到调色板与自检数据
  NatureColor.extract(imageEl).then(r => console.log(NatureColor.report(r)));

  // 主题：auto 跟随系统，切换时复用已缓存的像素分析，不重新读图
  NatureColor.setTheme('auto');   // 'light' | 'dark'
</script>
```

`apply` 的第二个参数可指定分析区域：`{ zoneTop: 0.55, zoneBottom: 1 }` 表示只看图片下 45%。

返回结果的关键字段：

| 字段 | 说明 |
| --- | --- |
| `theme` / `isDark` | 本次推导用的主题 |
| `accent` | `{ hex, source, hue, chroma }`，`source` 为 `image` 或 `neutral` |
| `palette[]` | 图像调色板，含 `hex`、`share` 与 OKLCH 分量 |
| `image` | `{ onImage, scrimAlpha, achieved }`，图上文字方向与实测对比度 |
| `tokens` | 写进 CSS 的变量名与值 |
| `checks` | 每项对比度的实测值与下限 |

### 本地预览

```bash
node web/serve.mjs      # 打开 http://localhost:4173/index.html
```

随机图源跨域但返回 `Access-Control-Allow-Origin: *`，页面在 `img` 上设 `crossorigin` 就能读像素——不需要代理。这一点在 `http://localhost` 下已实测；按 CORS 规则 `file://`（源为 `null`）也应可读，但受工具限制没能实机验证，因此下面仍推荐用服务打开。

留着服务主要是为了本地图：在 `file://` 下浏览器把同目录图片判为跨源，直接 `getImageData` 会被拒绝；「载入本地图片」走同源 blob，不受影响。

### 已知边界

- 依赖 canvas 与 `getImageData`。取不到像素时不会静默出错，而是抛出可读的中文提示，并保留 `style.css` 里的兜底配色。
- 跨域图片需要服务端返回 CORS 头；引擎对 URL 来源已设置 `crossOrigin`。
- 深色主题下强调色会被提亮以达标，色相不变，饱和度观感会略降——这是可读性的代价，不另行补偿。
- 遮罩按「最亮/最暗 5%」保守计算，比平均值更稳，但在极端高对比的图上会显得偏重。

## 单页静态站 index.html

规范、组件、图标、字体与取色工具全部收在一个 `index.html` 里，没有第二个页面，也没有服务端依赖。章节顺序：主视觉 → 轮播 → 按钮 → 图标 → 字体 → 取色 → 令牌。

- 图源是 [picsum](https://picsum.photos/) 的随机图片接口（Unsplash 授权，署名随图显示）。主视觉和轮播各自取新图，页面不内嵌任何照片。点顶部「换一张随机图」或取色区的缩略图，整页颜色重算。
- 颜色在浏览器里用 canvas 算，照片不会上传。跨域图靠 CORS 读像素；取不到图时依次退到「复用已加载的图」→「`items/photos` 的四张本地兜底图」，并在页面上写明当前用的是哪一种。
- 图标区块由 `node tools/build-icons.mjs` 注入：构建脚本把 362 个 `<symbol>` 与网格填进 `<!-- icons:grid -->` 标记之间，页面本身不引用外部图标库，也不发额外请求。
- 图标支持按英文名或中文名筛选、16px 密集视图（查并线），以及一组 96→16px 的多尺寸对照。
- 取色区保留「载入本地图片」：选中的文件走 `URL.createObjectURL`，属于同源 blob，照样能读像素；照片不出浏览器。
- 字体自检用文字宽度对比判断两个字族是否真的加载，未加载时明确写「回退中」，而不是假装正常。

## 组件 · 轮播图

实现见 [`web/components.css`](web/components.css) 与 [`web/carousel.js`](web/carousel.js)，示例在首页 `#carousel`。

### 横屏版式

| 项 | 规格 |
| --- | --- |
| 容器比例 | 16 : 9（`--nd-carousel-ratio`） |
| 图片区 | 左侧 **40%**，占满整高，`object-fit: cover` |
| 内容区 | 右侧 **60%**，内容垂直居中，底部预留控制区高度 |
| 图片蒙版 | **黑色**渐变，覆盖图片顶部，标题压在蒙版上 |
| 标题 | 图片区左上，思源宋体 SemiBold，随视口 1.4–2.125rem |
| 控制区 | 右下角：计数 + 圆点 +「换一组」+ 上/下一张 |
| 图源 | 每张各取一张随机图，`src` 由 `picker` 注入；失败换下一张，最后回退 `data-fallback` |

### 图源与文案

`mount(root, { picker })` 传入一个返回 `[{ src, author }]` 的函数即可接任意图源，页面传的是 picsum 随机图。写在每张 `<img>` 上的本地照片仍然保留，用作首屏占位与加载失败时的兜底。

文案不描述照片，而是由运行时实测生成：标题里的色名、「色相 / 彩度 / 黑色蒙版」三个数值，都取自这一次的真实像素。换一张图，页面就说那张图的话。

### 随机图源怎么接

```js
NatureCarousel.mount(document.querySelector('[data-nd-carousel]'), {
  picker: function (count) {          // 返回 Promise<[{ src, author }]>
    return pick(count, 1600, 1000);
  }
});
```

组件会多要 3 张候选：某张加载失败就换下一张，全失败才用该张 `<img>` 的 `data-fallback`。「换一组」按钮（`[data-nd-reroll]`）走同一条链路。

picsum 的 `/v2/list` 与图片接口都返回 `Access-Control-Allow-Origin: *`，远程图能直接读像素，不需要代理；但必须在改 `src` 之前把 `img.crossOrigin` 设成 `anonymous`，否则画布被污染，取色会抛错。

### 黑色蒙版不是写死的

规格要求黑色蒙版，但**不透明度由每张图算出来**：取图片上半部最亮的 5%，反推「压到黑 + 白字」刚好达到 4.5:1 所需的最小不透明度。

同一套代码在不同图上的实测差异很明显：本地四张兜底图是 `48 / 43 / 38 / 57%`；随机图源连续两次「换一组」实测 `58 / 56 / 55 / 53%` 与 `56 / 56 / 48 / 50%`，其中一张上半部本来就够暗，算出 `0%`（不需要蒙版）。标题对比度全部落在 4.50:1。

写死一个「看起来差不多」的透明度，遇到浅色图会糊字、遇到深色图会白白压暗画面。用 `NatureColor.extract(img, { darkScrim: true, zoneTop: 0, zoneBottom: 0.5 })` 取 `result.image.scrimAlpha` 即可复现。

蒙版的形状也有讲究：实心区只覆盖标题本身（横屏约图片高度 20%，窄屏 30%），之后快速衰减到 32%（窄屏 48%）。衰减区一拉长，遇到近白的图就会糊成一大片灰，把照片吃掉一半——这比"蒙版不够"更伤。

**代价**：极亮的图仍然需要 50% 以上的黑色蒙版才压得住白字。若某张图这样处理仍嫌重，把 `darkScrim` 去掉，引擎会在「压暗 + 白字」与「提亮 + 深字」之间取代价小的一侧，但那就不是规格要求的黑色蒙版了。

### 竖屏降级

`≤900px` 时转为堆叠：图片 3:2 在上、内容在下，容器比例交给内容决定。`≤520px` 时内容区的元信息由三列降为一列。

### 无障碍

- 根节点带 `aria-roledescription="轮播图"`，每张带 `aria-roledescription="幻灯片"` 与「第 N 张，共 M 张」。
- 非当前张加 `inert`，焦点与读屏都不会落到看不见的内容上。
- 切换由 `role="status"` 的隐藏区域播报。
- 支持方向键左右切换；箭头与圆点都是真实 `button`，可键盘操作。
- 未实现自动轮播。轮播图自动翻页会让阅读被打断，需要时再作为可选参数加。

### 用法

```html
<link rel="stylesheet" href="web/components.css">
<script src="web/func.js"></script>
<script src="web/carousel.js"></script>

<div class="nd-carousel" data-nd-carousel aria-roledescription="轮播图" aria-label="示例轮播">
  <div class="nd-carousel-viewport">
    <div class="nd-carousel-track">
      <article class="nd-slide" role="group" aria-roledescription="幻灯片" aria-label="第 1 张，共 2 张">
        <div class="nd-slide-media">
          <img src="items/photos/lake-forest.jpg" alt="" data-fallback="items/photos/lake-forest.jpg">
          <div class="nd-slide-mask"></div>
          <h3 class="nd-slide-title">标题</h3>
        </div>
        <div class="nd-slide-body">…</div>
      </article>
    </div>
  </div>
  <div class="nd-carousel-controls">
    <span class="nd-carousel-count"></span>
    <div class="nd-carousel-dots"></div>
    <button type="button" class="nd-carousel-reroll" data-nd-reroll>换一组</button>
    <button type="button" class="nd-carousel-arrow" data-nd-prev aria-label="上一张">…</button>
    <button type="button" class="nd-carousel-arrow" data-nd-next aria-label="下一张">…</button>
  </div>
  <p class="nd-carousel-status" aria-live="polite" role="status"></p>
</div>
```

组件不再自动初始化：调用 `NatureCarousel.mount(element, { picker })` 挂载；不传 `picker` 时按 `img` 上的 `src` 轮播，文案仍按实测重写。

- 每次挂载与「换一组」都会重新实测四张图的蒙版，摘要行同步更新。
- `NatureCarousel.hueName(217)` 可单独取色相到中文色名的映射。

## 组件 · 按钮

实现见 [`web/components.css`](web/components.css)（样式）与 [`web/buttons.js`](web/buttons.js)（3D 跟随），示例在首页 `#buttons`。

两种按钮，字体统一用鸿蒙黑体 Regular（400），不额外引入字重。

### 按钮 1 · 3D 跟随

| 项 | 规格 |
| --- | --- |
| 类名 | `.nd-btn-3d` |
| 底色 | 主题色 `--nd-accent-fill`，文字 `--nd-on-fill`（引擎保证 ≥ 4.5:1） |
| 倾角 | 指针相对位置决定，最大 ±14° |
| 位移 | 悬停时沿 Z 抬起 8px、整体缩放 1.035 |
| 视差 | 内容层必须包在 `<span>` 里，该层常驻 `translateZ(16px)`；倾斜时与底板产生视差，这是 3D 感的主要来源 |
| 高光 | `::after` 的径向渐变跟随光标（`--nd-mx / --nd-my`） |
| 回弹 | 指针移开后以 0.16 的插值系数回到原位 |
| 降级 | `prefers-reduced-motion` 时不绑定任何监听，按钮保持静止 |

3D 是靠真实的 CSS 3D 变换做的，不是位移动画：`perspective(700px)` 加 `transform-style: preserve-3d`，内容层单独抬升 Z 轴，所以倾斜时文字与底板会错开。

### 按钮 2 · 描边

| 项 | 规格 |
| --- | --- |
| 类名 | `.nd-btn-outline` |
| 底色 | 透明 |
| 文字 | 继承父级颜色（图上即 `--nd-on-image`） |
| 描边 | 默认 1px 白；hover / 选中（`aria-pressed="true"` 或 `.is-active`）/ 键盘聚焦 → 主题色 |
| 过渡 | `0.1s linear`，描边色、文字色、底色三项同时过渡 |

#### 两个语境修饰

默认白描边不是万能的，选错会直接失效：

| 修饰 | 用在 | 行为 |
| --- | --- | --- |
| `--on-surface` | 页面底色 | 默认描边改为 `--nd-border-strong`，否则浅色主题下一圈白线等于不存在 |
| `--on-dark` | 图片、深色面 | 保持白描边；选中态不改描边色，改为加一层 18% 反白底。因为主题色在深色照片上可能整片看不见——实测深青配深色林地只有约 1.5:1 |

第二条是这套规范里少见的「不听规格」的地方：规格说选中转主题色，但主题色对照片不构成保证，所以图片语境下换成反白底表达选中。宁可偏离一条配色规则，也不让按钮在照片上消失。

## 图标

实现见 [`icons/src/groups/`](icons/src/groups)（几何定义）与 [`tools/build-icons.mjs`](tools/build-icons.mjs)（构建）。样张就在 [`index.html`](index.html) 的「图标」一节，可筛选、可切 16px 视图。

图标按网格生成，不手写 SVG 文件，也不套用现成图标库的模板。

### 网格规则

| 项 | 规格 |
| --- | --- |
| 画布 | 24 × 24 |
| 描边 | 1.5px，`stroke-linecap="round"`、`stroke-linejoin="round"` |
| 安全区 | 2 – 22（描边外扩 0.75px） |
| 颜色 | `currentColor`，单色，无填充块、无渐变 |
| 坐标 | 0.5 网格对齐 |
| 最小间距 | 相邻平行笔画 ≥ 1.5 单位，否则 24px 以下会并线 |
| 最小尺寸 | 16px。再小应改用实心版本 |

圆角半径按层级固定：容器 3、内嵌细节 1.5、小部件 1.7。

### 构建

```bash
node tools/build-icons.mjs
```

构建前先校验，任一项不过就直接退出、不写入任何文件：重名（`icons/svg/<name>.svg` 会静默覆盖同名文件）、`NaN/undefined` 之类的非法值、空图标。`icons/svg` 里如果混进了非 SVG 文件也会中止。

产物名单记在 `icons/manifest.json`：只有**上一轮登记过、这次不再生成**的 SVG 才会被删，并逐个打印文件名；同名却不在名单里的文件一律当作他人文件，直接中止构建而不是覆盖。没有 git 兜底，误删找不回来，所以宁可停下。

输出：

| 产物 | 用途 |
| --- | --- |
| `icons/svg/<name>.svg` | 单文件。作 `<img>` 引用时颜色不可控（`currentColor` 失效），需要着色就内联 |
| `icons/sprite.svg` | `<symbol>` 精灵图，配 `<use href="#i-name">` 使用 |
| `index.html` | 构建时把精灵图与图标网格注入 `<!-- icons:grid -->` 标记之间，页面不额外请求资源 |

用精灵图时注意：`<use>` 实例化 `<symbol>` 只继承**使用处**的属性，写在外层 sprite `<svg>` 上的 `stroke` / `fill` 传不进去，会渲染成实心黑块。呈现属性必须写在 `<symbol>` 自己身上——构建脚本已经这么做。

### 分组与进度

| 分组 | 数量 | 状态 |
| --- | --- | --- |
| 导航与方向 | 45 | 完成 |
| 影音 | 1 | 暂停（不在当前批次顺序里） |
| 操作与编辑 | 40 | 完成 |
| 文件 | 40 | 完成 |
| 通信 | 40 | 完成 |
| 人物 | 40 | 完成 |
| 设备 | 40 | 完成 |
| 天气 | 38 | 完成 |
| 商业 | 40 | 完成 |
| 时间 | 38 | 完成 |
| 状态 / 交通 / 餐饮 / 购物 / 健康 / 工具 | 0 | 待开始 |

目标 600 个，按分组推进。当前 362 / 600。

## 视觉规则

同样属拟定条款，数值与边界待评审确认。

### 图片

- **一页一主图**：同屏最多一张叙事性大图，其余图片降级为缩略或色块。
- **裁切有主体**：裁切需保留可辨识的主体（山脊线、地平线、树的轮廓），避免只剩无意义纹理。
- **文字必须落在安全区**：图上的文字优先置于低信息密度区域，并配合引擎算出的遮罩；正文对比度不低于 4.5:1，大字号标题不低于 3:1（WCAG AA）。
- **图片不做小图标**：装饰性小元素用扁平几何或线性图标，不用照片缩略去代替。

### 色彩

- 层级关系固定为：**自然照片 → 中性底色 → 单一强调色**，一屏只允许一个强调色。
- 强调色一律由引擎选出，不允许手工指定，否则「配色随图变」这条就失效了。
- 图像调色板（`--nd-palette-*`）只用于图表填充、标签底色等大面积色块，**不用于文字**——它们是装饰色，不保证对比度。

### 排版

- **标题用思源宋体 SemiBold（600）**，用于 h1–h3、引题、大号数字；字距收紧 0.02em，行高 1.1。
- **正文用鸿蒙黑体 Regular（400）**，用于 body、说明、按钮、表格与数字；行高 1.7，中文与拉丁混排不切字体。
- 全站**只用 400 与 600 两个字重**。中文里 500 与 400 视觉差异过小，700 会触发浏览器合成加粗、笔画发糊——这两种都是界面显廉价的高频原因。
- 两个字族均自托管于 `font/`，通过 `@font-face` 接入，来源、许可证与替换步骤见 [`font/README.md`](font/README.md)。
- 字号阶梯：12 / 14 / 16 / 18 / 22 / 28 / 36 / 48 / 64 / 84px，正文 16px 起。

### 形状与间距

- 4px 基准间距，圆角只用 3 / 6 / 12px 三档；扁平风格默认取最小档。
- 只有浮层允许阴影，卡片一律用 1px 描边。

## 设计令牌

颜色令牌由引擎在运行时写入 `:root`，`style.css` 里的同名值是 JS 不可用时的兜底，不代表设计配色。

### 派生颜色令牌

| 令牌 | 含义 | 来源 |
| --- | --- | --- |
| `--nd-bg` | 页面底色 | 主题 + 图片色相 |
| `--nd-bg-elevated` | 卡片／浮层面 | 同上 |
| `--nd-bg-sunken` | 下沉区块 | 同上 |
| `--nd-border` | 分隔线（装饰） | 主题 |
| `--nd-border-strong` | 控件描边，≥ 3:1 | 主题 |
| `--nd-text` | 正文，≥ 12:1 | 主题 |
| `--nd-text-secondary` | 次级文字，≥ 7:1 | 主题 |
| `--nd-text-muted` | 辅助说明，≥ 4.6:1 | 主题 |
| `--nd-accent` | 强调色／链接，≥ 4.6:1 | 图片 |
| `--nd-accent-fill` | 实心按钮底色 | 图片 |
| `--nd-on-fill` | 按钮文字，≥ 4.5:1 | 计算 |
| `--nd-accent-soft` | 浅着色块 | 图片 |
| `--nd-on-soft` | 浅着色块上的文字 | 计算 |
| `--nd-on-image` | 图上的文字色 | 图片亮度分析 |
| `--nd-on-image-ink` | 图上实心元素的墨色 | 同上 |
| `--nd-image-scrim` | 图上遮罩（含算出的不透明度） | 同上 |
| `--nd-image-scrim-strong` | 渐变末端用的加深遮罩 | 同上 |
| `--nd-palette-1..6` | 图像调色板，仅装饰 | 图片 |

### 固定令牌

| 类别 | 令牌 | 值 |
| --- | --- | --- |
| 字体 | `--nd-font-display` | 思源宋体 SemiBold（自托管 600） |
| 字体 | `--nd-font-body` | 鸿蒙黑体 Regular（自托管 400） |
| 字重 | `--nd-weight-regular` / `semibold` | 400 / 600（其余不建议使用） |
| 字号 | `--nd-text-xs` … `--nd-text-5xl` | 12 → 84px |
| 行高 | `--nd-leading-display` / `body` | 1.1 / 1.7 |
| 间距 | `--nd-space-1` … `--nd-space-32` | 4 → 128px |
| 圆角 | `--nd-radius-sm/md/lg` | 3 / 6 / 12px |
| 动效 | `--nd-duration-fast/base/slow` | 120 / 220 / 420ms |
| 版式 | `--nd-container` / `--nd-measure` | 1200px / 66ch |

## 目录结构

```
Nature-Design-1/
├── index.html              单页静态站：主视觉 / 轮播 / 按钮 / 图标 / 字体 / 取色 / 令牌
├── README.md               本文件
├── LICENSE.md              许可证（待确认）
├── font/                   自托管字体与许可证（见 font/README.md）
│   ├── SourceHanSerifSC-SemiBold.woff2        思源宋体 600（简体）
│   ├── SourceHanSerifSC-SemiBold-latin.woff2  思源宋体 600（拉丁）
│   └── HarmonyOS_Sans_SC_Regular.woff2        鸿蒙黑体 400
├── icons/
│   ├── src/grid.mjs        图标几何工具（圆角矩形、圆、弧、折线）
│   ├── src/catalog.mjs     目录：合并各分组
│   ├── src/groups/*.mjs    分组几何定义
│   ├── svg/*.svg           构建产物：单文件
│   ├── sprite.svg          构建产物：精灵图
│   └── manifest.json       构建产物：上一轮产物名单（安全清理用）
├── tools/
│   └── build-icons.mjs     图标构建脚本
├── items/
│   └── photos/             本地兜底照片与署名（CREDITS.md）
└── web/
    ├── style.css           令牌层：字体、固定令牌、颜色兜底值
    ├── components.css      组件层：轮播图、按钮
    ├── func.js             取色引擎（无依赖）
    ├── carousel.js         轮播图控制器
    ├── buttons.js          按钮 3D 跟随
    └── serve.mjs           本地静态服务（本地兜底图取色需要 http 同源）
```

## 使用方式

- **看整站**：`node tools/build-icons.mjs` 先注入图标，再 `node web/serve.mjs`，打开 `http://localhost:4173/index.html`。所有章节都在这一页。
- **部署**：把仓库根目录当作静态站点根目录即可（除 `tools/`、`icons/src/` 之外都是运行所需文件）；不需要 Node 运行时，`serve.mjs` 只是本地预览方便。
- **接进项目**：拷 `web/style.css` 与 `web/func.js`，在页面加载后调用一次 `NatureColor.apply(主视觉图)`。令牌名即契约，组件只读变量，不直接写色值。
- **换主题**：`NatureColor.setTheme('light' | 'dark' | 'auto')`，无需重新取色。

## 仓库、CI 与部署

- `.github/workflows/ci.yml`：push 与 PR 各跑一次——`web/*.js` 语法检查、图标构建连跑两次产物一致（幂等）、`node tools/check-html.mjs` 静态自检（id 唯一、图标引用完整、锚点可达），最后比对「重新构建后的产物」与「提交里的产物」，不一致说明图标源改了没重建。
- `.github/workflows/pages.yml`：push 到 `main` 后发布到 GitHub Pages。首次使用要先在仓库 Settings → Pages 把 Source 设成 **GitHub Actions**，否则会停在 `configure-pages` 一步。发布前同样先构建、先自检，再把 `.github/`、`tools/`、`icons/src/` 之外的文件装进 `_site/` 上传。
- 本地等价命令：

```bash
node tools/build-icons.mjs
node tools/check-html.mjs
node --check web/func.js
```

## 进度

- [x] 项目定位与目录结构
- [x] 非颜色令牌（字号、间距、圆角、动效、字重）
- [x] 字体规范：思源宋体 SemiBold + 鸿蒙黑体 Regular，自托管并做加载自检
- [x] 取色引擎：OKLab 聚类、强调色选择、中性色推导
- [x] 对比度保底与图上遮罩求解
- [x] 演示页与自检表
- [ ] 图片使用细则（裁切比例、图文排布模板）
- [x] 组件：轮播图（横屏 40/60 + 竖屏堆叠）
- [x] 组件：按钮（3D 跟随 + 描边，含语境修饰）
- [ ] 基础组件（卡片、导航、表单、图注）
- [ ] 图标 600 个（当前 362：导航与方向 45、影音 1、操作与编辑 40、文件 40、通信 40、人物 40、设备 40、天气 38、商业 40、时间 38）
- [ ] 页面模板与 `items/` 示例
- [x] 单页静态站：主视觉 / 轮播 / 按钮 / 图标 / 字体 / 取色 / 令牌合并进 `index.html`，不依赖服务端
- [ ] 首页内容章节（待补充）
- [ ] 轮播图自动轮播（暂不实现，见组件章节说明）
- [ ] 许可证确认

## 贡献

规范仍在成型阶段。新增规则时请说明它解决的具体问题，并附一张正例与一张反例；纯审美偏好不单独成为规则。改动取色逻辑时，请附上四张示例图在浅色／深色下的 `NatureColor.report` 输出，确认没有一项对比度掉出下限。

## 许可证

待确认（见 `LICENSE.md`）。
