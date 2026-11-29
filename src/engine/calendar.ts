/**
 * 工作日历：工作日 / 工作小时计算的唯一入口。
 *
 * 设计要点（对应 AC2）：
 * - 工作日与工作小时**默认跳过周末**（周六、周日）；
 * - 节假日可配置；`skipHolidays` 为 true 时跳过 `holidays` 集合中的日期，
 *   `extraWorkdays` 用于表示调休上班的周末，优先级高于周末判定；
 * - 全部计算使用**本地时间**与日历日期逐日推进，不做时区换算，
 *   避免 DST / UTC 偏移导致的跨日偏差。
 */

export const WORKDAY_START_HOUR = 9;
export const WORKDAY_END_HOUR = 18;

export interface CalendarOptions {
  /** 是否跳过节假日，默认 true */
  skipHolidays?: boolean;
  /** 节假日集合，格式 YYYY-MM-DD */
  holidays?: ReadonlySet<string>;
  /** 调休上班日集合，格式 YYYY-MM-DD，优先级高于周末判定 */
  extraWorkdays?: ReadonlySet<string>;
}

const EMPTY: ReadonlySet<string> = new Set<string>();

export function pad2(value: number): string {
  return value < 10 ? "0" + value : String(value);
}

/** 日历日期键：YYYY-MM-DD（本地时间） */
export function dateKey(date: Date): string {
  return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate());
}

/** 时间戳展示：YYYY-MM-DD HH:mm（本地时间） */
export function formatDateTime(date: Date): string {
  return dateKey(date) + " " + pad2(date.getHours()) + ":" + pad2(date.getMinutes());
}

export function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

/** 某一天是否为工作日（调休上班 > 节假日 > 周末） */
export function isWorkday(date: Date, options: CalendarOptions = {}): boolean {
  const key = dateKey(date);
  if ((options.extraWorkdays ?? EMPTY).has(key)) return true;
  if (options.skipHolidays !== false && (options.holidays ?? EMPTY).has(key)) return false;
  return !isWeekend(date);
}

function shiftDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

function atHour(date: Date, hour: number, minute = 0): Date {
  const next = new Date(date.getTime());
  next.setHours(hour, minute, 0, 0);
  return next;
}

/**
 * 按工作日推进。正数向后、负数向前，0 返回起点（不做工作日对齐）。
 * 每次移动都落在工作日的同一时刻（时分秒保持不变）。
 */
export function addWorkdays(date: Date, days: number, options: CalendarOptions = {}): Date {
  if (!Number.isInteger(days)) {
    throw new Error("addWorkdays: days must be an integer");
  }
  if (days === 0) return new Date(date.getTime());
  const step = days > 0 ? 1 : -1;
  let remaining = Math.abs(days);
  let cursor = new Date(date.getTime());
  // 上限保护：最多扫描 20 年，避免配置错误导致死循环
  let guard = 0;
  while (remaining > 0) {
    cursor = shiftDays(cursor, step);
    if (isWorkday(cursor, options)) remaining -= 1;
    guard += 1;
    if (guard > 7300) throw new Error("addWorkdays: exceeded scan guard");
  }
  return cursor;
}

function clampIntoWindow(date: Date, options: CalendarOptions): Date {
  let cursor = new Date(date.getTime());
  // 非工作日：向前推进到最近的工作日窗口
  let guard = 0;
  while (!isWorkday(cursor, options)) {
    cursor = shiftDays(cursor, 1);
    cursor = atHour(cursor, WORKDAY_START_HOUR, 0);
    guard += 1;
    if (guard > 7300) throw new Error("addWorkHours: exceeded scan guard");
  }
  if (cursor.getHours() < WORKDAY_START_HOUR) return atHour(cursor, WORKDAY_START_HOUR, 0);
  if (cursor.getHours() >= WORKDAY_END_HOUR) {
    const next = shiftDays(atHour(cursor, WORKDAY_START_HOUR, 0), 1);
    return clampIntoWindow(next, options);
  }
  return cursor;
}

/** 工作小时窗口长度 */
export const WORK_HOURS_PER_DAY = WORKDAY_END_HOUR - WORKDAY_START_HOUR;

/**
 * 按工作小时推进：每小时按 60 分钟计，只在工作日 09:00–18:00 内消耗，
 * 跨窗口时跳到下一个（或上一个）工作日的窗口边界。
 */
export function addWorkHours(date: Date, hours: number, options: CalendarOptions = {}): Date {
  if (!Number.isInteger(hours)) {
    throw new Error("addWorkHours: hours must be an integer");
  }
  if (hours === 0) return new Date(date.getTime());
  const forward = hours > 0;
  let remaining = Math.abs(hours);
  let cursor = forward ? clampIntoWindow(date, options) : clampBackward(date, options);

  let guard = 0;
  while (remaining > 0) {
    const windowEnd = forward ? atHour(cursor, WORKDAY_END_HOUR, 0) : atHour(cursor, WORKDAY_START_HOUR, 0);
    const available = forward
      ? (windowEnd.getTime() - cursor.getTime()) / 3600000
      : (cursor.getTime() - windowEnd.getTime()) / 3600000;
    if (remaining <= available) {
      cursor = new Date(cursor.getTime() + (forward ? 1 : -1) * remaining * 3600000);
      remaining = 0;
      break;
    }
    remaining -= available;
    // 跳到相邻工作日窗口边界
    let probe = shiftDays(cursor, forward ? 1 : -1);
    probe = atHour(probe, forward ? WORKDAY_START_HOUR : WORKDAY_END_HOUR, 0);
    while (!isWorkday(probe, options)) {
      probe = shiftDays(probe, forward ? 1 : -1);
      guard += 1;
      if (guard > 7300) throw new Error("addWorkHours: exceeded scan guard");
    }
    cursor = probe;
  }
  return cursor;
}

function clampBackward(date: Date, options: CalendarOptions): Date {
  let cursor = new Date(date.getTime());
  let guard = 0;
  while (!isWorkday(cursor, options)) {
    cursor = shiftDays(cursor, -1);
    cursor = atHour(cursor, WORKDAY_END_HOUR, 0);
    guard += 1;
    if (guard > 7300) throw new Error("addWorkHours: exceeded scan guard");
  }
  if (cursor.getHours() >= WORKDAY_END_HOUR) return atHour(cursor, WORKDAY_END_HOUR, 0);
  if (cursor.getHours() < WORKDAY_START_HOUR) {
    const previous = shiftDays(atHour(cursor, WORKDAY_END_HOUR, 0), -1);
    return clampBackward(previous, options);
  }
  return cursor;
}

/** 自然日推进：按日历日加减，不跳周末 */
export function addNaturalDays(date: Date, days: number): Date {
  if (!Number.isInteger(days)) {
    throw new Error("addNaturalDays: days must be an integer");
  }
  return shiftDays(date, days);
}
