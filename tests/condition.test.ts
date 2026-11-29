import { describe, expect, it } from "vitest";
import {
  CONDITION_OPERATORS,
  CONDITION_OPERATOR_META,
  describeCondition,
  isConditionOperator,
  operatorOptions,
  toConditionExpression,
  validateConditionRow,
  validateConditionRows,
  type ConditionOperator,
  type ConditionRow,
} from "../src/designer/condition";

function row(operator: ConditionOperator, overrides: Partial<ConditionRow> = {}): ConditionRow {
  return { id: "cnd-1", fieldPath: "business.amount", operator, value: "1000", ...overrides };
}

describe("AC4 运算符枚举严格锁定为六种", () => {
  it("枚举常量就是 eq、ne、in、gte、lte、exists，顺序固定", () => {
    expect(CONDITION_OPERATORS).toEqual(["eq", "ne", "in", "gte", "lte", "exists"]);
    expect(CONDITION_OPERATORS).toHaveLength(6);
  });

  it("下拉选项恰好 6 条，与枚举一一对应", () => {
    const options = operatorOptions();
    expect(options).toHaveLength(6);
    expect(options.map((item) => item.value)).toEqual([...CONDITION_OPERATORS]);
  });

  for (const operator of CONDITION_OPERATORS) {
    it(`运算符 ${operator} 被类型守卫接受并通过校验`, () => {
      expect(isConditionOperator(operator)).toBe(true);
      const target = row(operator, { value: operator === "exists" ? "" : operator === "in" ? "a,b" : "1000" });
      expect(validateConditionRow(target)).toEqual([]);
    });
  }

  for (const operator of ["gt", "lt", "contains", "not_in", "like", "EQ", ""]) {
    it(`第七种运算符 "${operator}" 被拒绝`, () => {
      expect(isConditionOperator(operator)).toBe(false);
      const illegal = row(operator as unknown as ConditionOperator);
      const issues = validateConditionRow(illegal);
      expect(issues).toHaveLength(1);
      expect(issues[0].field).toBe("operator");
      expect(issues[0].message).toBe("运算符不在允许的六种之内");
    });
  }

  it("每个枚举都有展示名与取值控件类型", () => {
    for (const meta of CONDITION_OPERATOR_META) {
      expect(meta.label.length).toBeGreaterThan(0);
      expect(["text", "list", "none"]).toContain(meta.valueKind);
    }
    expect(CONDITION_OPERATOR_META.filter((item) => item.valueKind === "none").map((item) => item.value)).toEqual(["exists"]);
  });

  it("非法运算符不会进入条件表达式", () => {
    const illegal = row("between" as unknown as ConditionOperator);
    expect(() => toConditionExpression([illegal])).toThrow(/运算符不在允许的六种之内/);
  });
});

describe("条件行取值校验", () => {
  it("字段路径为空时提示", () => {
    expect(validateConditionRow(row("eq", { fieldPath: "  " }))[0].message).toBe("字段路径不能为空");
  });

  it("字段路径必须是用点号连接的标识符", () => {
    expect(validateConditionRow(row("eq", { fieldPath: "business amount" }))[0].message).toContain("点号");
    expect(validateConditionRow(row("eq", { fieldPath: "business.amount" }))).toEqual([]);
  });

  it("exists 不要求取值，其余运算符要求取值", () => {
    expect(validateConditionRow(row("exists", { value: "" }))).toEqual([]);
    expect(validateConditionRow(row("eq", { value: "" }))[0].field).toBe("value");
    expect(validateConditionRow(row("in", { value: "" }))[0].field).toBe("value");
  });

  it("gte/lte 只接受数值或日期", () => {
    expect(validateConditionRow(row("gte", { value: "abc" }))[0].message).toContain("只接受数值或日期");
    expect(validateConditionRow(row("gte", { value: "2026-03-02" }))).toEqual([]);
    expect(validateConditionRow(row("lte", { value: "1200" }))).toEqual([]);
  });

  it("多行校验一次性返回所有问题", () => {
    const issues = validateConditionRows([
      row("eq", { value: "" }),
      row("exists", { fieldPath: "" }),
    ]);
    expect(issues).toHaveLength(2);
  });
});

describe("条件表达式与文字", () => {
  it("六种运算符各自生成正确的表达式片段", () => {
    const expression = toConditionExpression([
      row("eq", { id: "a", fieldPath: "business.amount", value: "1000" }),
      row("ne", { id: "b", fieldPath: "business.status", value: "draft" }),
      row("in", { id: "c", fieldPath: "business.category", value: "event, meeting" }),
      row("gte", { id: "d", fieldPath: "business.amount", value: "500" }),
      row("lte", { id: "e", fieldPath: "business.amount", value: "5000" }),
      row("exists", { id: "f", fieldPath: "business.venue_name", value: "" }),
    ]);
    expect(expression.operator).toBe("and");
    expect(expression.rows).toEqual([
      { field: "business.amount", operator: "eq", value: "1000" },
      { field: "business.status", operator: "ne", value: "draft" },
      { field: "business.category", operator: "in", value: ["event", "meeting"] },
      { field: "business.amount", operator: "gte", value: "500" },
      { field: "business.amount", operator: "lte", value: "5000" },
      { field: "business.venue_name", operator: "exists" },
    ]);
  });

  it("中文逗号同样能切分 in 的取值", () => {
    const expression = toConditionExpression([row("in", { value: "甲，乙" })]);
    expect(expression.rows[0].value).toEqual(["甲", "乙"]);
  });

  it("条件文字对六种运算符都可读", () => {
    expect(describeCondition(row("eq"))).toBe("business.amount 等于 1000");
    expect(describeCondition(row("ne"))).toBe("business.amount 不等于 1000");
    expect(describeCondition(row("in", { value: "a,b" }))).toBe("business.amount 属于 {a, b}");
    expect(describeCondition(row("gte"))).toBe("business.amount 大于等于 1000");
    expect(describeCondition(row("lte"))).toBe("business.amount 小于等于 1000");
    expect(describeCondition(row("exists"))).toBe("business.amount 存在");
  });
});
