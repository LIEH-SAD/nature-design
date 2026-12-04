# 字体

规范只使用两个字重，都与 `web/style.css` 的 `@font-face` 一一对应。

| 文件 | 字族 | 字重 | 用途 | 体积 |
| --- | --- | --- | --- | --- |
| `SourceHanSerifSC-SemiBold.woff2` | Source Han Serif SC（思源宋体） | 600 | 标题 h1–h3、引题、数字强调 | 1.5 MB |
| `SourceHanSerifSC-SemiBold-latin.woff2` | 同上，仅拉丁与符号 | 600 | 与上一份配合，走 `unicode-range` | 18 KB |
| `HarmonyOS_Sans_SC_Regular.woff2` | HarmonyOS Sans SC（鸿蒙黑体） | 400 | 正文、说明、按钮、表格 | 4.2 MB |

## 来源与等价关系

- **思源宋体**：Adobe 的 Source Han Serif 与 Google 的 Noto Serif SC 是同一套字形的两种命名。这里取的是 Google 发布版（中文简体子集 + 拉丁子集），因此 `@font-face` 里同时写了 `"Source Han Serif SC"` 与 `"Noto Serif SC"` 两个候选名，本机装了哪一个都能命中。
- **鸿蒙黑体**：HarmonyOS Sans SC 官方字体，重新打包为 woff2 以便网页自托管。

## 许可证

- 思源宋体：SIL Open Font License 1.1，见 `LICENSE-SourceHanSerif.txt`。可自由使用、修改、再分发，保留许可证即可。
- 鸿蒙黑体：HarmonyOS Sans 字体许可，见 `LICENSE-HarmonyOSSans.txt`。免费商用，再分发需随附许可证原文。

## 字重策略

只自托管 400（正文）与 600（标题）。规范里不使用 500 与 700：

- 500 在中文里与 400 差别太小，视觉上等于没变；
- 700 会触发浏览器合成加粗（faux bold），笔画会糊，是界面显得廉价最常见的原因之一。

如果将来确实需要 Medium（500），把对应 woff2 放进本目录，并在 `style.css` 追加一条 `@font-face` 即可，不要靠浏览器合成。

## 替换字体

1. 把新的 woff2 放进本目录；
2. 在 `web/style.css` 的 `@font-face` 区改 `src`；
3. 改 `--nd-font-display` / `--nd-font-body` 的首选字族名；
4. 在 `index.html` 的字体规范区确认三处样例仍按预期渲染。
