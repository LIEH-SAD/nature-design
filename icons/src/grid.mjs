/**
 * 图标网格工具
 * 24×24 画布，2px 描边，圆头圆角。
 * 所有几何从这里生成，保证 600 个图标的圆角、半径、间距一致。
 */

export const SIZE = 24;
export const STROKE = 1.5;
export const SAFE = 2;        /* 描边外扩 0.75px，安全区留 2 足够 */

/** 圆角矩形 */
export function rrect(x, y, w, h, r = 3) {
  const rr = Math.min(r, w / 2, h / 2);
  return [
    `M${x + rr} ${y}`,
    `H${x + w - rr}`,
    `A${rr} ${rr} 0 0 1 ${x + w} ${y + rr}`,
    `V${y + h - rr}`,
    `A${rr} ${rr} 0 0 1 ${x + w - rr} ${y + h}`,
    `H${x + rr}`,
    `A${rr} ${rr} 0 0 1 ${x} ${y + h - rr}`,
    `V${y + rr}`,
    `A${rr} ${rr} 0 0 1 ${x + rr} ${y}`,
    'Z'
  ].join(' ');
}

/** 圆 */
export function circle(cx, cy, r) {
  return [
    `M${cx - r} ${cy}`,
    `A${r} ${r} 0 0 1 ${cx + r} ${cy}`,
    `A${r} ${r} 0 0 1 ${cx - r} ${cy}`,
    'Z'
  ].join(' ');
}

/** 直线 */
export function line(x1, y1, x2, y2) {
  return `M${x1} ${y1} L${x2} ${y2}`;
}

/** 折线 / 多边形 */
export function poly(points, closed = false) {
  const d = points.map(([x, y], i) => (i === 0 ? `M${x} ${y}` : `L${x} ${y}`)).join(' ');
  return closed ? d + ' Z' : d;
}

/** 圆弧（单独一段，用于开口曲线） */
export function arc(cx, cy, r, from, to) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const x1 = +(cx + r * Math.cos(rad(from))).toFixed(2);
  const y1 = +(cy + r * Math.sin(rad(from))).toFixed(2);
  const x2 = +(cx + r * Math.cos(rad(to))).toFixed(2);
  const y2 = +(cy + r * Math.sin(rad(to))).toFixed(2);
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  const sweep = to > from ? 1 : 0;
  return `M${x1} ${y1} A${r} ${r} 0 ${large} ${sweep} ${x2} ${y2}`;
}
