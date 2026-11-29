import { describe, expect, it } from "vitest";
import { dateKey, formatDateTime } from "../src/engine/calendar";
import {
  TIME_BASES,
  TIME_UNITS,
  buildPreview,
  computeDeadline,
  previewText,
  validateTimeRule,
  type TimeBase,
  type TimeRule,
  type TimeUnit,
} from "../src/engine/timeRule";

/** 统一基准时刻：2026-03-02 周一 10:00 */
const ANCHOR = new Date(2026, 2, 2, 10, 0, 0, 0);
const BUSINESS_DATE = new Date(2026, 2, 6, 9, 0, 0, 0); // 周五 2026-03-06

const BASE_LABELS: Record<TimeBase, string> = {
  trigger: "流程触发",
  previous_step: "上一步完成",
  business_date: "活动开始",
};

function rule(base: TimeBase, offset: number, unit: TimeUnit): TimeRule {
  const baseRule: TimeRule = { base, offset, unit };
  if (base === "business_date") {
    baseRule.fieldPath = "business.event_start_at";
    baseRule.baseLabel = "活动开始";
  }
  return baseRule;
}

describe("AC2 时限预览文字：3 种基准 × 3 种单位 × 正负偏移", () => {
  for (const base of TIME_BASES.map((item) => item.value)) {
    for (const unit of TIME_UNITS.map((item) => item.value)) {
      it(`${base} / ${unit}：负偏移文字带「前」`, () => {
        expect(previewText(rule(base, -10, unit), { businessDateLabel: "活动开始" })).toBe(
          BASE_LABELS[base] + "前 10 " + TIME_UNITS.find((item) => item.value === unit)!.noun,
        );
      });

      it(`${base} / ${unit}：正偏移文字带「后」`, () => {
        expect(previewText(rule(base, 3, unit), { businessDateLabel: "活动开始" })).toBe(
          BASE_LABELS[base] + "后 3 " + TIME_UNITS.find((item) => item.value === unit)!.noun,
        );
      });
    }
  }

  it("偏移为 0 时工作日与自然日写「当天」，工作小时写「当时」", () => {
    expect(previewText(rule("trigger", 0, "workday"))).toBe("流程触发当天");
    expect(previewText(rule("previous_step", 0, "natural_day"))).toBe("上一步完成当天");
    expect(previewText(rule("trigger", 0, "work_hour"))).toBe("流程触发当时");
  });

  it("业务对象日期字段缺省标签时退化为字段路径", () => {
    const withoutLabel: TimeRule = { base: "business_date", offset: -1, unit: "workday", fieldPath: "business.renew_due_at" };
    expect(previewText(withoutLabel)).toBe("business.renew_due_at前 1 个工作日");
  });

  it("预览文字与到期时刻来自同一规则：文字说的是 10 个工作日，计算就是 10 个工作日", () => {
    const r = rule("business_date", -10, "workday");
    const preview = buildPreview(r, { anchor: BUSINESS_DATE });
    expect(preview.text).toBe("活动开始前 10 个工作日");
    expect(dateKey(preview.deadline)).toBe("2026-02-20");
  });
});

describe("AC2 到期时刻：三种基准分别生效", () => {
  it("触发时间基准：从触发时刻向前 10 个工作日", () => {
    const deadline = computeDeadline(rule("trigger", -10, "workday"), { anchor: ANCHOR });
    expect(dateKey(deadline)).toBe("2026-02-16");
    expect(formatDateTime(deadline)).toBe("2026-02-16 10:00");
  });

  it("上一步完成基准：从上一步完成时刻向后 3 个自然日", () => {
    const deadline = computeDeadline(rule("previous_step", 3, "natural_day"), { anchor: ANCHOR });
    expect(dateKey(deadline)).toBe("2026-03-05");
  });

  it("业务对象日期字段基准：以活动开始日期为锚点", () => {
    const deadline = computeDeadline(rule("business_date", -3, "workday"), { anchor: BUSINESS_DATE });
    expect(dateKey(deadline)).toBe("2026-03-03");
  });

  it("三种基准在相同偏移下产出不同结果，说明基准被真正分派", () => {
    const trigger = computeDeadline(rule("trigger", 2, "workday"), { anchor: ANCHOR });
    const previous = computeDeadline(rule("previous_step", 2, "workday"), { anchor: new Date(2026, 2, 10, 10, 0, 0, 0) });
    const business = computeDeadline(rule("business_date", 2, "workday"), { anchor: BUSINESS_DATE });
    expect(dateKey(trigger)).toBe("2026-03-04");
    expect(dateKey(previous)).toBe("2026-03-12");
    expect(dateKey(business)).toBe("2026-03-10");
  });
});

describe("AC2 到期时刻：工作小时跨窗口", () => {
  it("正向 9 个工作小时落到次日同一时刻（跳过夜间）", () => {
    const deadline = computeDeadline(rule("trigger", 9, "work_hour"), { anchor: ANCHOR });
    expect(formatDateTime(deadline)).toBe("2026-03-03 10:00");
  });

  it("负向 4 个工作小时跨过周末回到上周五", () => {
    const deadline = computeDeadline(rule("previous_step", -4, "work_hour"), { anchor: ANCHOR });
    expect(formatDateTime(deadline)).toBe("2026-02-27 15:00");
  });

  it("跨月的正向推进仍然跳过周末", () => {
    const fridayLate = new Date(2026, 1, 27, 17, 0, 0, 0);
    const deadline = computeDeadline(rule("trigger", 2, "work_hour"), { anchor: fridayLate });
    expect(dateKey(deadline)).toBe("2026-03-02");
    expect(deadline.getHours()).toBe(1 + 9); // 当日剩 1 小时 -> 次日窗口 09:00 起，再 1 小时
  });
});

describe("时限规则校验", () => {
  it("合法的完整规则没有错误", () => {
    expect(validateTimeRule(rule("business_date", -10, "workday"))).toEqual([]);
  });

  it("业务对象日期字段基准缺少字段路径时拒绝", () => {
    const bad: TimeRule = { base: "business_date", offset: -1, unit: "workday" };
    expect(validateTimeRule(bad)).toContain("基准为业务对象日期字段时必须指定字段路径");
  });

  it("偏移量超出上限时拒绝", () => {
    expect(validateTimeRule(rule("trigger", 4000, "natural_day"))).toEqual([
      "偏移量绝对值不能超过 3650",
    ]);
  });

  it("非整数偏移量被拒绝", () => {
    expect(validateTimeRule({ base: "trigger", offset: 1.5, unit: "natural_day" })).toContain(
      "偏移量必须是整数",
    );
  });

  it("未知单位被拒绝，且不会静默降级", () => {
    const bad = { base: "trigger", offset: 1, unit: "month" } as unknown as TimeRule;
    expect(validateTimeRule(bad)).toContain("时限单位必须是工作日、工作小时或自然日之一");
    expect(() => computeDeadline(bad, { anchor: ANCHOR })).toThrow();
  });

  it("无效锚点日期被拒绝", () => {
    expect(() => computeDeadline(rule("trigger", 1, "workday"), { anchor: new Date("invalid") })).toThrow(
      /有效日期/,
    );
  });
});
