/**
 * 条件编辑器：字段路径 / 运算符 / 取值三列，可多行。
 *
 * 运算符枚举**严格锁定为 6 种**（AC4）：
 * eq、ne、in、gte、lte、exists。
 * 下拉选项与入参校验都只认这个枚举，第 7 种运算符会被拒绝。
 */

export const CONDITION_OPERATORS = ["eq", "ne", "in", "gte", "lte", "exists"] as const;

export type ConditionOperator = (typeof CONDITION_OPERATORS)[number];

export interface ConditionOperatorMeta {
  value: ConditionOperator;
  label: string;
  /** 取值控件类型：文本 / 多值 / 无（exists 不取值） */
  valueKind: "text" | "list" | "none";
  /** 悬浮说明 */
  hint: string;
}

export const CONDITION_OPERATOR_META: ReadonlyArray<ConditionOperatorMeta> = [
  { value: "eq", label: "等于", valueKind: "text", hint: "字段值等于给定值" },
  { value: "ne", label: "不等于", valueKind: "text", hint: "字段值不等于给定值" },
  { value: "in", label: "属于", valueKind: "list", hint: "字段值落在给定集合内，逗号分隔" },
  { value: "gte", label: "大于等于", valueKind: "text", hint: "数值或日期不早于给定值" },
  { value: "lte", label: "小于等于", valueKind: "text", hint: "数值或日期不晚于给定值" },
  { value: "exists", label: "存在", valueKind: "none", hint: "字段有值即可，不需要填取值" },
];

/** 下拉选项：只由枚举常量生成，不接受外部追加 */
export function operatorOptions(): ReadonlyArray<{ label: string; value: ConditionOperator }> {
  return CONDITION_OPERATOR_META.map((item) => ({ label: item.label + "（" + item.value + "）", value: item.value }));
}

export function isConditionOperator(value: unknown): value is ConditionOperator {
  return typeof value === "string" && (CONDITION_OPERATORS as ReadonlyArray<string>).includes(value);
}

export interface ConditionRow {
  id: string;
  /** 字段路径，例如 business.amount 或 step_result.amount */
  fieldPath: string;
  operator: ConditionOperator;
  /** 取值；in 用逗号分隔的多值，exists 忽略 */
  value: string;
}

export interface ConditionIssue {
  rowId: string;
  field: "fieldPath" | "operator" | "value";
  message: string;
}

export const CONDITION_FIELD_PATH_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*$/;

/** 校验单行条件；operator 传入非枚举值时给出明确拒绝信息 */
export function validateConditionRow(row: ConditionRow): ConditionIssue[] {
  const issues: ConditionIssue[] = [];
  if (!row.fieldPath.trim()) {
    issues.push({ rowId: row.id, field: "fieldPath", message: "字段路径不能为空" });
  } else if (!CONDITION_FIELD_PATH_PATTERN.test(row.fieldPath.trim())) {
    issues.push({ rowId: row.id, field: "fieldPath", message: "字段路径只能用点号连接标识符，例如 business.amount" });
  }
  if (!isConditionOperator(row.operator)) {
    issues.push({ rowId: row.id, field: "operator", message: "运算符不在允许的六种之内" });
    return issues;
  }
  const meta = CONDITION_OPERATOR_META.find((item) => item.value === row.operator);
  if (meta && meta.valueKind !== "none" && !row.value.trim()) {
    issues.push({ rowId: row.id, field: "value", message: "运算符 " + row.operator + " 需要填写取值" });
  }
  if (row.operator === "in" && row.value.trim()) {
    const parts = splitListValue(row.value);
    if (parts.length === 0) {
      issues.push({ rowId: row.id, field: "value", message: "属于运算需要至少一个取值" });
    }
  }
  if ((row.operator === "gte" || row.operator === "lte") && row.value.trim()) {
    const numeric = Number(row.value.trim());
    const dateLike = /^\d{4}-\d{2}-\d{2}/.test(row.value.trim());
    if (Number.isNaN(numeric) && !dateLike) {
      issues.push({ rowId: row.id, field: "value", message: "大于等于/小于等于只接受数值或日期" });
    }
  }
  return issues;
}

export function validateConditionRows(rows: ConditionRow[]): ConditionIssue[] {
  return rows.flatMap(validateConditionRow);
}

export function splitListValue(value: string): string[] {
  return value
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

/** 条件组序列化：写入 output_schema 之外的 condition 片段 */
export interface ConditionExpression {
  operator: "and";
  rows: Array<{ field: string; operator: ConditionOperator; value?: string | string[] }>;
}

export function toConditionExpression(rows: ConditionRow[]): ConditionExpression {
  const issues = validateConditionRows(rows);
  if (issues.length > 0) throw new Error(issues.map((item) => item.message).join("；"));
  return {
    operator: "and",
    rows: rows.map((row) => {
      if (row.operator === "exists") return { field: row.fieldPath, operator: row.operator };
      if (row.operator === "in") {
        return { field: row.fieldPath, operator: row.operator, value: splitListValue(row.value) };
      }
      return { field: row.fieldPath, operator: row.operator, value: row.value.trim() };
    }),
  };
}

/** 条件表达式文字，例如「business.amount 大于等于 1000」 */
export function describeCondition(row: ConditionRow): string {
  if (!isConditionOperator(row.operator)) return row.fieldPath + " 运算符非法";
  const meta = CONDITION_OPERATOR_META.find((item) => item.value === row.operator);
  const label = meta ? meta.label : row.operator;
  if (row.operator === "exists") return row.fieldPath + " 存在";
  if (row.operator === "in") return row.fieldPath + " 属于 {" + splitListValue(row.value).join(", ") + "}";
  return row.fieldPath + " " + label + " " + row.value.trim();
}
