/**
 * 时限规则引擎：基准三选一 × 偏移量（可为负）× 单位三选一，
 * 同时产出**实时预览文字**——文字与计算结果来自同一次计算，保证一致（AC2）。
 */
import {
  addNaturalDays,
  addWorkHours,
  addWorkdays,
  formatDateTime,
  type CalendarOptions,
} from "./calendar";

/** 时限基准三选一 */
export type TimeBase = "trigger" | "previous_step" | "business_date";
/** 时限单位三选一 */
export type TimeUnit = "workday" | "work_hour" | "natural_day";

export const TIME_BASES: ReadonlyArray<{ value: TimeBase; label: string; hint: string }> = [
  { value: "trigger", label: "触发时间", hint: "流程实例被触发的那一刻" },
  { value: "previous_step", label: "上一步完成", hint: "上一个步骤被标记完成的时刻" },
  { value: "business_date", label: "业务对象日期字段", hint: "业务对象上的一个日期字段，例如活动开始日期" },
];

export const TIME_UNITS: ReadonlyArray<{ value: TimeUnit; label: string; noun: string }> = [
  { value: "workday", label: "工作日", noun: "个工作日" },
  { value: "work_hour", label: "工作小时", noun: "个工作小时" },
  { value: "natural_day", label: "自然日", noun: "个自然日" },
];

export interface TimeRule {
  base: TimeBase;
  /** 偏移量，整数，可为负；负数表示基准时刻之前 */
  offset: number;
  unit: TimeUnit;
  /** 基准显示名，用于预览文字。业务对象日期字段填字段名，例如「活动开始」 */
  baseLabel?: string;
  /** 业务对象日期字段路径，仅 base=business_date 时必填 */
  fieldPath?: string;
}

export interface TimeRuleContext extends CalendarOptions {
  /** 基准时刻：由调用方按 base 解析后传入 */
  anchor: Date;
  /** 业务对象日期字段的显示名，缺省取 baseLabel，再缺省「业务对象日期」 */
  businessDateLabel?: string;
}

export const DEFAULT_TIME_RULE: TimeRule = {
  base: "trigger",
  offset: 0,
  unit: "workday",
};

export const MAX_ABS_OFFSET = 3650;

/** 校验规则本身，返回错误信息数组（空数组表示合法） */
export function validateTimeRule(rule: TimeRule): string[] {
  const errors: string[] = [];
  if (!TIME_BASES.some((item) => item.value === rule.base)) {
    errors.push("时限基准必须是触发时间、上一步完成或业务对象日期字段之一");
  }
  if (!TIME_UNITS.some((item) => item.value === rule.unit)) {
    errors.push("时限单位必须是工作日、工作小时或自然日之一");
  }
  if (!Number.isInteger(rule.offset)) {
    errors.push("偏移量必须是整数");
  } else if (Math.abs(rule.offset) > MAX_ABS_OFFSET) {
    errors.push("偏移量绝对值不能超过 " + MAX_ABS_OFFSET);
  }
  if (rule.base === "business_date" && !(rule.fieldPath ?? "").trim()) {
    errors.push("基准为业务对象日期字段时必须指定字段路径");
  }
  return errors;
}

/**
 * 基准显示名。
 * 只有业务对象日期字段才使用自定义标签（字段名）；触发时间与上一步完成
 * 是流程上下文里的固定时刻，不允许被切换基准前残留的标签污染。
 */
export function baseLabelOf(rule: TimeRule, context: Partial<TimeRuleContext> = {}): string {
  if (rule.base === "trigger") return "流程触发";
  if (rule.base === "previous_step") return "上一步完成";
  return (
    context.businessDateLabel?.trim() ||
    rule.baseLabel?.trim() ||
    rule.fieldPath?.trim() ||
    "业务对象日期"
  );
}

export function unitNoun(unit: TimeUnit): string {
  const found = TIME_UNITS.find((item) => item.value === unit);
  if (!found) throw new Error("未知时限单位: " + String(unit));
  return found.noun;
}

/**
 * 计算时限到期时刻。文字预览与到期时刻共用此函数，杜绝「文字与实际不一致」。
 */
export function computeDeadline(
  rule: TimeRule,
  context: TimeRuleContext,
): Date {
  const errors = validateTimeRule(rule);
  if (errors.length > 0) {
    throw new Error(errors.join("；"));
  }
  if (!(context.anchor instanceof Date) || Number.isNaN(context.anchor.getTime())) {
    throw new Error("基准时刻不是有效日期");
  }
  const options: CalendarOptions = {
    skipHolidays: context.skipHolidays,
    holidays: context.holidays,
    extraWorkdays: context.extraWorkdays,
  };
  switch (rule.unit) {
    case "workday":
      return addWorkdays(context.anchor, rule.offset, options);
    case "work_hour":
      return addWorkHours(context.anchor, rule.offset, options);
    case "natural_day":
      return addNaturalDays(context.anchor, rule.offset);
    default:
      throw new Error("未知时限单位: " + String(rule.unit));
  }
}

/**
 * 预览文字，例如「活动开始前 10 个工作日」。
 * 偏移为 0 时：自然日/工作日写「当天」，工作小时写「当时」。
 */
export function previewText(rule: TimeRule, context: Partial<TimeRuleContext> = {}): string {
  const label = baseLabelOf(rule, context);
  const noun = unitNoun(rule.unit);
  if (rule.offset === 0) {
    return label + (rule.unit === "work_hour" ? "当时" : "当天");
  }
  const direction = rule.offset < 0 ? "前" : "后";
  return label + direction + " " + Math.abs(rule.offset) + " " + noun;
}

export interface TimeRulePreview {
  /** 预览文字，绑到界面上的那句中文 */
  text: string;
  /** 计算得到的到期时刻 */
  deadline: Date;
  /** 到期时刻的展示文本 YYYY-MM-DD HH:mm */
  deadlineText: string;
  /** 基准时刻展示文本 */
  anchorText: string;
}

/** 一次性产出预览文字与到期时刻，界面只消费这一个结果 */
export function buildPreview(rule: TimeRule, context: TimeRuleContext): TimeRulePreview {
  const deadline = computeDeadline(rule, context);
  return {
    text: previewText(rule, context),
    deadline,
    deadlineText: formatDateTime(deadline),
    anchorText: formatDateTime(context.anchor),
  };
}
