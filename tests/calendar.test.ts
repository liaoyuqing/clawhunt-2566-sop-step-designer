import { describe, expect, it } from "vitest";
import {
  addNaturalDays,
  addWorkHours,
  addWorkdays,
  dateKey,
  isWorkday,
  WORK_HOURS_PER_DAY,
} from "../src/engine/calendar";

/** 2026-03-02 是周一，作为统一基准时刻 */
const MON = new Date(2026, 2, 2, 10, 0, 0, 0);
const FRI = new Date(2026, 1, 27, 10, 0, 0, 0);
const SAT = new Date(2026, 1, 28, 10, 0, 0, 0);
const SUN = new Date(2026, 2, 1, 10, 0, 0, 0);

describe("日历基础判定", () => {
  it("周六周日不是工作日，周一至周五是工作日", () => {
    expect(isWorkday(MON)).toBe(true);
    expect(isWorkday(FRI)).toBe(true);
    expect(isWorkday(SAT)).toBe(false);
    expect(isWorkday(SUN)).toBe(false);
  });

  it("节假日集合生效时，工作日被判为非工作日", () => {
    const holidays = new Set(["2026-03-03"]);
    expect(isWorkday(new Date(2026, 2, 3, 9, 0, 0, 0), { holidays })).toBe(false);
    expect(isWorkday(new Date(2026, 2, 3, 9, 0, 0, 0), { holidays, skipHolidays: false })).toBe(true);
  });

  it("调休上班的周六被判为工作日", () => {
    const extraWorkdays = new Set(["2026-02-28"]);
    expect(isWorkday(SAT, { extraWorkdays })).toBe(true);
  });

  it("周末起点向后推进时跳过周末", () => {
    // 从周六 2026-02-28 向后 1 个工作日 -> 周一 2026-03-02
    expect(dateKey(addWorkdays(SAT, 1))).toBe("2026-03-02");
  });
});

describe("工作日推进", () => {
  it("正向 5 个工作日从周一落到下周一", () => {
    expect(dateKey(addWorkdays(MON, 5))).toBe("2026-03-09");
  });

  it("反向 3 个工作日从周一落到上周三", () => {
    expect(dateKey(addWorkdays(MON, -3))).toBe("2026-02-25");
  });

  it("偏移量为 0 时原样返回且不改变时刻", () => {
    const result = addWorkdays(MON, 0);
    expect(result.getTime()).toBe(MON.getTime());
    expect(result).not.toBe(MON);
  });

  it("推进后保留原时刻的时分", () => {
    const result = addWorkdays(MON, 2);
    expect(result.getHours()).toBe(10);
    expect(result.getMinutes()).toBe(0);
  });

  it("跳过节假日：跨过配置的节假日会少走一天", () => {
    const holidays = new Set(["2026-03-03", "2026-03-04"]);
    expect(dateKey(addWorkdays(MON, 1))).toBe("2026-03-03");
    expect(dateKey(addWorkdays(MON, 1, { holidays }))).toBe("2026-03-05");
  });

  it("非整数偏移量被拒绝", () => {
    expect(() => addWorkdays(MON, 1.5)).toThrow(/integer/);
  });
});

describe("工作小时推进", () => {
  it("窗口长度为 9 小时（09:00-18:00）", () => {
    expect(WORK_HOURS_PER_DAY).toBe(9);
  });

  it("窗口内正向推进 2 小时", () => {
    const result = addWorkHours(MON, 2);
    expect(dateKey(result)).toBe("2026-03-02");
    expect(result.getHours()).toBe(12);
  });

  it("正向跨越当日窗口进入次日 09:00", () => {
    // 10:00 + 9 小时：当日窗口剩 8 小时，余 1 小时落到次日 10:00
    const result = addWorkHours(MON, 9);
    expect(dateKey(result)).toBe("2026-03-03");
    expect(result.getHours()).toBe(10);
  });

  it("反向跨越当日窗口回退到上一工作日", () => {
    // 周一 10:00 回退 4 个工作小时：当日窗口只剩 1 小时，余 3 小时落到上周五 15:00
    const result = addWorkHours(MON, -4);
    expect(dateKey(result)).toBe("2026-02-27");
    expect(result.getHours()).toBe(15);
  });

  it("从周末起点正向推进先落到下一个工作日窗口", () => {
    const result = addWorkHours(SAT, 1);
    expect(dateKey(result)).toBe("2026-03-02");
    expect(result.getHours()).toBe(10);
  });

  it("下班后的时刻被夹到下一个工作日窗口内", () => {
    const evening = new Date(2026, 2, 2, 20, 30, 0, 0);
    const result = addWorkHours(evening, 1);
    expect(dateKey(result)).toBe("2026-03-03");
    expect(result.getHours()).toBe(10);
  });
});

describe("自然日推进", () => {
  it("正向 3 个自然日跨过周末", () => {
    expect(dateKey(addNaturalDays(FRI, 3))).toBe("2026-03-02");
  });

  it("负向 3 个自然日回到周二", () => {
    expect(dateKey(addNaturalDays(FRI, -3))).toBe("2026-02-24");
  });

  it("自然日不跳周末：周六加 1 天就是周日", () => {
    expect(dateKey(addNaturalDays(SAT, 1))).toBe("2026-03-01");
  });
});
