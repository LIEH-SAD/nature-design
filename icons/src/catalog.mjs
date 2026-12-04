import { group as nav } from './groups/nav.mjs';
import { group as media } from './groups/media.mjs';
import { group as action } from './groups/action.mjs';
import { group as file } from './groups/file.mjs';
import { group as comm } from './groups/comm.mjs';
import { group as people } from './groups/people.mjs';
import { group as device } from './groups/device.mjs';
import { group as weather } from './groups/weather.mjs';
import { group as business } from './groups/business.mjs';
import { group as time } from './groups/time.mjs';

/** 分组顺序 = 样张里的显示顺序 */
export const groups = [nav, media, action, file, comm, people, device, weather, business, time];

export const icons = groups.flatMap((g) =>
  g.icons.map((icon) => ({ ...icon, group: g.name, slug: g.slug }))
);
