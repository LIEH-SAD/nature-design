/**
 * 图标构建校验
 * 独立成模块，方便用假数据直接测失败路径，不必真的写坏 catalog。
 */
export function validate(list) {
  const errors = [];
  const seen = new Map();
  for (const icon of list) {
    if (!icon.name || !icon.cn) {
      errors.push('缺少 name 或 cn：' + JSON.stringify({ name: icon.name, cn: icon.cn }));
      continue;
    }
    if (seen.has(icon.name)) {
      errors.push('重名：' + icon.name + '（' + seen.get(icon.name) + ' 与 ' + icon.group + '）');
    } else {
      seen.set(icon.name, icon.group);
    }
  }
  for (const icon of list) {
    let body;
    try {
      body = icon.draw();
    } catch (err) {
      errors.push('draw 抛错：' + icon.group + ' / ' + icon.name + ' — ' + err.message);
      continue;
    }
    if (!Array.isArray(body) || body.length === 0 || body.join('').trim() === '') {
      errors.push('空图标：' + icon.group + ' / ' + icon.name);
      continue;
    }
    const text = body.join('');
    const bad = text.match(/NaN|undefined|null|Infinity/);
    if (bad) errors.push('非法值 ' + bad[0] + '：' + icon.group + ' / ' + icon.name);
    if (!/^<path d="[^"]+"\s*\/>$/.test(body[0])) {
      errors.push('首个元素不是完整的 path：' + icon.group + ' / ' + icon.name);
    }
  }
  return errors;
}
