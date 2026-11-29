/**
 * 字段级校验：设计器保存前必须守住的三条边界。
 * 1) 标签为空 -> 预览显示「未命名字段」，且不能生成 output_schema；
 * 2) 数值/金额/日期的下限大于上限 -> 当场报错；
 * 3) 单选/多选未配选项 -> 生成 schema 前拦下（否则执行端下拉是空的）。
 */
import { fieldTypeOf } from "../designer/fieldTypes";
import type { FormField } from "./outputSchema";

export interface FieldIssue {
  fieldId: string;
  code: "label_empty" | "range_inverted" | "options_empty" | "dictionary_code_empty";
  message: string;
}

export const UNNAMED_FIELD_LABEL = "未命名字段";

export function displayLabel(field: FormField): string {
  const label = field.label.trim();
  return label.length > 0 ? label : UNNAMED_FIELD_LABEL;
}

function numeric(value: number | string | undefined): number | undefined {
  if (value === undefined || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** 只有可比较的范围（数值、金额、日期、日期时间、文本长度）才检查下限大于上限 */
export function validateField(field: FormField): FieldIssue[] {
  const issues: FieldIssue[] = [];
  if (!field.label.trim()) {
    issues.push({ fieldId: field.id, code: "label_empty", message: "字段标签不能为空" });
  }
  const descriptor = fieldTypeOf(field.type);
  if (!descriptor) {
    issues.push({ fieldId: field.id, code: "label_empty", message: "未知字段类型: " + String(field.type) });
    return issues;
  }
  if (descriptor.supportsRange) {
    const min = numeric(field.min);
    const max = numeric(field.max);
    // 日期与文本按字符串比较（YYYY-MM-DD 与长度都满足字典序比较）
    const textual = field.type === "date" || field.type === "datetime";
    if (textual) {
      const minText = typeof field.min === "string" ? field.min : undefined;
      const maxText = typeof field.max === "string" ? field.max : undefined;
      if (minText && maxText && minText > maxText) {
        issues.push({ fieldId: field.id, code: "range_inverted", message: "下限不能大于上限" });
      }
    } else if (min !== undefined && max !== undefined && min > max) {
      issues.push({ fieldId: field.id, code: "range_inverted", message: "最小值不能大于最大值" });
    }
  }
  if (descriptor.optionSource) {
    const source = field.options;
    if (!source) {
      issues.push({ fieldId: field.id, code: "options_empty", message: "选择类字段必须配置选项来源" });
    } else if (source.kind === "static" && (source.items ?? []).length === 0) {
      issues.push({ fieldId: field.id, code: "options_empty", message: "固定选项至少要有一项" });
    } else if (source.kind === "dictionary" && !source.dictionaryCode.trim()) {
      issues.push({ fieldId: field.id, code: "dictionary_code_empty", message: "字典编码不能为空" });
    }
  }
  return issues;
}

export function validateFields(fields: FormField[]): FieldIssue[] {
  return fields.flatMap(validateField);
}

/**
 * 由标签推导字段键时的中文词表。
 * 演示工程不引入拼音库（离线、不加依赖），只覆盖本单虚构文案里的常见词，
 * 其余标签退化为 <类型>_<序号>，并在 README 的已知边界里写明。
 */
const LABEL_TOKENS: ReadonlyArray<[string, string]> = [
  ["活动", "event"],
  ["开始", "start"],
  ["结束", "end"],
  ["时间", "time"],
  ["日期", "date"],
  ["标题", "title"],
  ["正文", "detail"],
  ["人数", "count"],
  ["金额", "amount"],
  ["成本", "cost"],
  ["附件", "attachment"],
  ["负责人", "owner"],
  ["评级", "level"],
  ["质量", "quality"],
  ["复盘", "review"],
  ["后续", "follow"],
  ["动作", "action"],
  ["现场", "site"],
  ["备注", "remark"],
  ["确认", "confirm"],
];

/** 中文标签 -> 稳定的 ASCII 键；无法识别时退化为类型名，绝不为空串 */
export function keyFromLabel(label: string, fallbackType: string): string {
  const text = label.trim();
  if (!text) return fallbackType;
  const ascii = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (/[a-z]/.test(ascii)) return ascii;
  const parts: string[] = [];
  let rest = text;
  for (const [zh, en] of LABEL_TOKENS) {
    if (rest.includes(zh)) {
      parts.push(en);
      rest = rest.split(zh).join("_");
    }
  }
  const joined = parts.join("_");
  return joined.length > 0 ? joined : fallbackType;
}
