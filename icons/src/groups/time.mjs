import { arc, circle, line, poly, rrect } from '../grid.mjs';

/**
 * 时间
 * 构造约定：
 *   时钟 r 8.6、圆心 (12,12)，指针从圆心出发：分针到 6.8，时针到 8.6 方向；
 *   日历统一 rrect(3.6,5.4,16.8,15,2.4)，表头线在 10，挂环在 3.4–6.6；
 *   带右侧修饰的时钟一律缩小到 r 7.2、圆心左移到 (10.4,12.4)，修饰放在 18.4 处。
 */
const CAL = rrect(3.6, 5.4, 16.8, 15, 2.4);
const CAL_TOP = 'M3.6 10 H20.4';
const CAL_HANG = 'M8 3.4 V6.6 M16 3.4 V6.6';

function clockFace(cx, cy, r) {
  return circle(cx, cy, r);
}

export const group = {
  name: '时间',
  slug: 'time',
  icons: [
    { name: 'clock', cn: '时钟', draw: () => [
      `<path d="${clockFace(12, 12, 8.6)}"/>`,
      `<path d="${line(12, 12, 12, 6.8)}"/>`,
      `<path d="${line(12, 12, 15.8, 13.6)}"/>`
    ]},
    { name: 'clock-one', cn: '一点', draw: () => [
      `<path d="${clockFace(12, 12, 8.6)}"/>`,
      `<path d="${line(12, 12, 12, 6.8)}"/>`,
      `<path d="${line(12, 12, 14.3, 8)}"/>`
    ]},
    { name: 'clock-ten', cn: '十点', draw: () => [
      `<path d="${clockFace(12, 12, 8.6)}"/>`,
      `<path d="${line(12, 12, 9.6, 8)}"/>`,
      `<path d="${line(12, 12, 16.6, 9.2)}"/>`
    ]},
    { name: 'clock-nine', cn: '九点', draw: () => [
      `<path d="${clockFace(12, 12, 8.6)}"/>`,
      `<path d="${line(12, 12, 12, 6.8)}"/>`,
      `<path d="${line(12, 12, 7.2, 12)}"/>`
    ]},
    { name: 'alarm-clock', cn: '闹钟', draw: () => [
      `<path d="${clockFace(12, 13, 7.4)}"/>`,
      `<path d="M4.6 6.6 A3 3 0 0 1 8.4 4.8"/>`,
      `<path d="M19.4 6.6 A3 3 0 0 0 15.6 4.8"/>`,
      `<path d="${line(7.6, 19.6, 6.4, 20.8)}"/>`,
      `<path d="${line(16.4, 19.6, 17.6, 20.8)}"/>`,
      `<path d="${line(12, 13, 12, 9.4)}"/>`,
      `<path d="${line(12, 13, 14.8, 14.8)}"/>`
    ]},
    { name: 'stopwatch', cn: '秒表', draw: () => [
      `<path d="${clockFace(12, 13.4, 7.2)}"/>`,
      `<path d="${rrect(10.4, 3.4, 3.2, 2.4, 1)}"/>`,
      `<path d="${line(12, 5.8, 12, 6.4)}"/>`,
      `<path d="${line(12, 13.4, 12, 9.8)}"/>`,
      `<path d="${line(12, 13.4, 14.8, 14.8)}"/>`
    ]},
    { name: 'timer', cn: '计时器', draw: () => [
      `<path d="${clockFace(12, 12.6, 7.6)}"/>`,
      `<path d="${rrect(10.6, 3.4, 2.8, 1.8, 0.9)}"/>`,
      `<path d="${line(12, 5.2, 12, 5)}"/>`,
      `<path d="${line(12, 12.6, 12, 8.6)}"/>`,
      `<path d="${line(18.6, 6.6, 19.6, 5.6)}"/>`
    ]},
    { name: 'hourglass', cn: '沙漏', draw: () => [
      `<path d="${line(5.6, 4, 18.4, 4)}"/>`,
      `<path d="${line(5.6, 20, 18.4, 20)}"/>`,
      `<path d="${poly([[7, 4], [17, 4], [12, 12]], true)}"/>`,
      `<path d="${poly([[7, 20], [17, 20], [12, 12]], true)}"/>`
    ]},
    { name: 'hourglass-half', cn: '沙漏过半', draw: () => [
      `<path d="${line(5.6, 4, 18.4, 4)}"/>`,
      `<path d="${line(5.6, 20, 18.4, 20)}"/>`,
      `<path d="${poly([[7, 4], [17, 4], [12, 12]], true)}"/>`,
      `<path d="${poly([[7, 20], [17, 20], [12, 12]], true)}"/>`,
      `<path d="${line(9.4, 17, 14.6, 17)}"/>`
    ]},
    { name: 'clock-check', cn: '准时', draw: () => [
      `<path d="${clockFace(12, 12, 8.6)}"/>`,
      `<path d="${line(12, 12, 12, 7.6)}"/>`,
      `<path d="${line(12, 12, 15, 13.6)}"/>`,
      `<path d="${poly([[15.8, 18.4], [17.6, 20.2], [21, 16.6]])}"/>`
    ]},
    { name: 'clock-alert', cn: '超时', draw: () => [
      `<path d="${clockFace(12, 12, 8.6)}"/>`,
      `<path d="${line(12, 12, 12, 7.6)}"/>`,
      `<path d="${line(12, 12, 15.4, 13.8)}"/>`,
      `<path d="${circle(19.4, 4.8, 1.6)}"/>`
    ]},
    { name: 'clock-off', cn: '停用', draw: () => [
      `<path d="${clockFace(12, 12, 8.6)}"/>`,
      `<path d="${line(12, 12, 12, 7.6)}"/>`,
      `<path d="${line(12, 12, 15.4, 13.8)}"/>`,
      `<path d="${line(4.8, 19.2, 19.2, 4.8)}"/>`
    ]},

    { name: 'calendar', cn: '日历', draw: () => [
      `<path d="${CAL}"/>`,
      `<path d="${CAL_TOP}"/>`,
      `<path d="${CAL_HANG}"/>`
    ]},
    { name: 'calendar-days', cn: '日期', draw: () => [
      `<path d="${CAL}"/>`,
      `<path d="${CAL_TOP}"/>`,
      `<path d="${CAL_HANG}"/>`,
      `<path d="${line(8.4, 13.4, 9, 13.4)}"/>`,
      `<path d="${line(11.7, 13.4, 12.3, 13.4)}"/>`,
      `<path d="${line(15, 13.4, 15.6, 13.4)}"/>`,
      `<path d="${line(8.4, 17, 9, 17)}"/>`,
      `<path d="${line(11.7, 17, 12.3, 17)}"/>`
    ]},
    { name: 'calendar-check', cn: '已排期', draw: () => [
      `<path d="${CAL}"/>`,
      `<path d="${CAL_TOP}"/>`,
      `<path d="${CAL_HANG}"/>`,
      `<path d="${poly([[8.6, 14.8], [10.8, 17], [15.2, 12.6]])}"/>`
    ]},
    { name: 'calendar-plus', cn: '添加日程', draw: () => [
      `<path d="${CAL}"/>`,
      `<path d="${CAL_TOP}"/>`,
      `<path d="${CAL_HANG}"/>`,
      `<path d="${line(12, 12.6, 12, 17.4)}"/>`,
      `<path d="${line(9.6, 15, 14.4, 15)}"/>`
    ]},
    { name: 'calendar-minus', cn: '移除日程', draw: () => [
      `<path d="${CAL}"/>`,
      `<path d="${CAL_TOP}"/>`,
      `<path d="${CAL_HANG}"/>`,
      `<path d="${line(9.6, 15, 14.4, 15)}"/>`
    ]},
    { name: 'calendar-x', cn: '取消日程', draw: () => [
      `<path d="${CAL}"/>`,
      `<path d="${CAL_TOP}"/>`,
      `<path d="${CAL_HANG}"/>`,
      `<path d="${line(9.4, 13.2, 14.6, 18.4)}"/>`,
      `<path d="${line(14.6, 13.2, 9.4, 18.4)}"/>`
    ]},
    { name: 'calendar-clock', cn: '时间待定', draw: () => [
      `<path d="${CAL}"/>`,
      `<path d="${CAL_TOP}"/>`,
      `<path d="${CAL_HANG}"/>`,
      `<path d="${circle(14.4, 15.4, 2.8)}"/>`,
      `<path d="${line(14.4, 13.8, 14.4, 15.4)}"/>`,
      `<path d="${line(14.4, 15.4, 15.6, 16)}"/>`
    ]},
    { name: 'calendar-range', cn: '时间段', draw: () => [
      `<path d="${CAL}"/>`,
      `<path d="${CAL_TOP}"/>`,
      `<path d="${CAL_HANG}"/>`,
      `<path d="${line(7.4, 16, 16.6, 16)}"/>`,
      `<path d="${line(7.4, 13.4, 7.4, 18.6)}"/>`,
      `<path d="${line(16.6, 13.4, 16.6, 18.6)}"/>`
    ]},
    { name: 'calendar-search', cn: '查找日程', draw: () => [
      `<path d="${CAL}"/>`,
      `<path d="${CAL_TOP}"/>`,
      `<path d="${CAL_HANG}"/>`,
      `<path d="${circle(12.6, 14.8, 2.4)}"/>`,
      `<path d="${line(14.4, 16.6, 16, 18.2)}"/>`
    ]},
    { name: 'calendar-week', cn: '周视图', draw: () => [
      `<path d="${CAL}"/>`,
      `<path d="${CAL_TOP}"/>`,
      `<path d="${CAL_HANG}"/>`,
      `<path d="${line(6.6, 13.6, 17.4, 13.6)}"/>`,
      `<path d="${line(6.6, 17.2, 17.4, 17.2)}"/>`
    ]},

    { name: 'history', cn: '历史', draw: () => [
      `<path d="${clockFace(12, 12.4, 7.4)}"/>`,
      `<path d="${line(12, 12.4, 12, 8.6)}"/>`,
      `<path d="${line(12, 12.4, 14.8, 14)}"/>`,
      `<path d="${poly([[7, 5.4], [4.6, 5.4], [4.6, 7.8]])}"/>`
    ]},
    { name: 'repeat', cn: '重复', draw: () => [
      `<path d="M6.6 6.6 A7.6 7.6 0 0 1 18.4 9.4"/>`,
      `<path d="${poly([[15.8, 9.4], [18.4, 9.4], [18.4, 6.8]])}"/>`,
      `<path d="M17.4 17.4 A7.6 7.6 0 0 1 5.6 14.6"/>`,
      `<path d="${poly([[8.2, 14.6], [5.6, 14.6], [5.6, 17.2]])}"/>`
    ]},
    { name: 'timeline', cn: '时间轴', draw: () => [
      `<path d="${line(7.4, 4.6, 7.4, 19.4)}"/>`,
      `<path d="${circle(7.4, 7.6, 1.6)}"/>`,
      `<path d="${circle(7.4, 12, 1.8)}"/>`,
      `<path d="${circle(7.4, 16.4, 1.6)}"/>`,
      `<path d="${line(10.4, 7.6, 17.4, 7.6)}"/>`,
      `<path d="${line(10.4, 12, 19.6, 12)}"/>`,
      `<path d="${line(10.4, 16.4, 15.4, 16.4)}"/>`
    ]},
    { name: 'cycle', cn: '循环', draw: () => [
      `<path d="${arc(12, 12, 7.4, -70, 220)}"/>`,
      `<path d="${poly([[9.2, 3.4], [13.4, 4.6], [10.4, 7.4]])}"/>`
    ]},
    { name: 'time-lapse', cn: '延时', draw: () => [
      `<path d="${clockFace(12, 12, 8.6)}"/>`,
      `<path d="${arc(12, 12, 5.2, -90, 60)}"/>`,
      `<path d="${line(12, 12, 12, 6.8)}"/>`
    ]},
    { name: 'countdown', cn: '倒计时', draw: () => [
      `<path d="${clockFace(12, 12, 8.6)}"/>`,
      `<path d="${arc(12, 12, 6.6, -90, 150)}"/>`,
      `<path d="${line(12, 12, 12, 5.4)}"/>`
    ]},

    { name: 'schedule', cn: '排期', draw: () => [
      `<path d="${clockFace(8.8, 9.2, 5)}"/>`,
      `<path d="${line(8.8, 9.2, 8.8, 6.4)}"/>`,
      `<path d="${line(8.8, 9.2, 10.6, 10)}"/>`,
      `<path d="${line(16, 14.4, 20.4, 14.4)}"/>`,
      `<path d="${line(16, 17.6, 20.4, 17.6)}"/>`
    ]},
    { name: 'deadline', cn: '截止', draw: () => [
      `<path d="${clockFace(10.8, 12.4, 6.8)}"/>`,
      `<path d="${line(10.8, 12.4, 10.8, 8.4)}"/>`,
      `<path d="${line(10.4, 12.4, 13.2, 14)}"/>`,
      `<path d="${line(18.4, 4.6, 18.4, 10.4)}"/>`,
      `<path d="${poly([[18.4, 4.6], [20.8, 5.8], [18.4, 7]], true)}"/>`
    ]},
    { name: 'timezone', cn: '时区', draw: () => [
      `<path d="${clockFace(12, 12, 8.4)}"/>`,
      `<path d="${line(3.6, 12, 20.4, 12)}"/>`,
      `<path d="M12 3.6 C9 6.4 9 17.6 12 20.4"/>`,
      `<path d="M12 3.6 C15 6.4 15 17.6 12 20.4"/>`,
      `<path d="${line(12, 12, 12, 7.4)}"/>`,
      `<path d="${line(12, 12, 15, 13.4)}"/>`
    ]},
    { name: 'clock-pause', cn: '暂停计时', draw: () => [
      `<path d="${clockFace(12, 12, 8.6)}"/>`,
      `<path d="${line(10, 9.6, 10, 14.4)}"/>`,
      `<path d="${line(14, 9.6, 14, 14.4)}"/>`
    ]},
    { name: 'clock-play', cn: '开始计时', draw: () => [
      `<path d="${clockFace(12, 12, 8.6)}"/>`,
      `<path d="${poly([[10.2, 9.4], [15, 12], [10.2, 14.6]], true)}"/>`
    ]},
    { name: 'clock-arrow-up', cn: '提前', draw: () => [
      `<path d="${clockFace(10.8, 12.4, 6.8)}"/>`,
      `<path d="${line(10.8, 12.4, 10.8, 8.4)}"/>`,
      `<path d="${line(18.4, 16, 18.4, 8.4)}"/>`,
      `<path d="${poly([[16.6, 10.2], [18.4, 8.4], [20.2, 10.2]])}"/>`
    ]},
    { name: 'clock-arrow-down', cn: '延期', draw: () => [
      `<path d="${clockFace(10.8, 12.4, 6.8)}"/>`,
      `<path d="${line(10.8, 12.4, 10.8, 8.4)}"/>`,
      `<path d="${line(18.4, 8.4, 18.4, 16)}"/>`,
      `<path d="${poly([[16.6, 14.2], [18.4, 16], [20.2, 14.2]])}"/>`
    ]},
    { name: 'alarm-off', cn: '关闭闹钟', draw: () => [
      `<path d="${clockFace(12, 13, 7.4)}"/>`,
      `<path d="M4.6 6.6 A3 3 0 0 1 8.4 4.8"/>`,
      `<path d="M19.4 6.6 A3 3 0 0 0 15.6 4.8"/>`,
      `<path d="${line(12, 13, 12, 9.6)}"/>`,
      `<path d="${line(4.8, 19.4, 19.2, 4.8)}"/>`
    ]},
    { name: 'calendar-repeat', cn: '周期日程', draw: () => [
      `<path d="${CAL}"/>`,
      `<path d="${CAL_TOP}"/>`,
      `<path d="${CAL_HANG}"/>`,
      `<path d="M8.6 13.4 A3.4 3.4 0 0 1 15.4 13.6"/>`,
      `<path d="${poly([[13.4, 12.4], [15.4, 13.8], [13.6, 15.4]])}"/>`
    ]},
    { name: 'alarm-plus', cn: '新建提醒', draw: () => [
      `<path d="${clockFace(10.8, 12.8, 6.8)}"/>`,
      `<path d="M4.2 6.6 A2.6 2.6 0 0 1 7.2 5"/>`,
      `<path d="${line(10.8, 12.8, 10.8, 8.8)}"/>`,
      `<path d="${line(18.2, 15.2, 18.2, 9.6)}"/>`,
      `<path d="${line(15.4, 12.4, 21, 12.4)}"/>`
    ]}
  ]
};
