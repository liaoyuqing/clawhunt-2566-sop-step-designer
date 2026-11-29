import { describe, expect, it } from "vitest";
import {
  keyFromLabel,
  displayLabel,
  validateField,
  UNNAMED_FIELD_LABEL,
} from "../src/schema/fieldValidation";
import { toFieldListSchema, uniqueFieldId, buildOutputSchema } from "../src/schema/outputSchema";
import type { FormField } from "../src/schema/outputSchema";

function field(partial: Partial<FormField> & { id: string; type: string }): FormField {
  return {
    label: "字段",
    required: false,
    ...partial,
  } as FormField;
}

describe("AC1 边界：空标签、范围倒挂、选择类无选项", () => {
  it("空标签显示为未命名字段且保存被拦", () => {
    const target = field({ id: "a", type: "text", label: "   " });
    expect(displayLabel(target)).toBe(UNNAMED_FIELD_LABEL);
    const issues = validateField(target);
    expect(issues.map((item) => item.code)).toContain("label_empty");
  });

  it("数值字段最小值大于最大值时当场报错", () => {
    const target = field({ id: "b", type: "number", label: "人数", min: 10, max: 3 });
    expect(validateField(target).map((item) => item.code)).toEqual(["range_inverted"]);
  });

  it("日期字段按字符串比较上下限，倒挂同样报错", () => {
    const inverted = field({ id: "c", type: "date", label: "开始日期", min: "2026-05-01", max: "2026-04-01" });
    expect(validateField(inverted).map((item) => item.code)).toEqual(["range_inverted"]);
    const normal = field({ id: "d", type: "date", label: "开始日期", min: "2026-04-01", max: "2026-05-01" });
    expect(validateField(normal)).toEqual([]);
  });

  it("选择类字段未配选项时拦住，配好后放行", () => {
    const empty = field({ id: "e", type: "radio", label: "评级", options: { kind: "static", items: [] } });
    expect(validateField(empty).map((item) => item.code)).toEqual(["options_empty"]);
    const filled = field({
      id: "f",
      type: "radio",
      label: "评级",
      options: { kind: "static", items: [{ label: "高", value: "high" }] },
    });
    expect(validateField(filled)).toEqual([]);
  });

  it("字典来源但没有字典编码时拦住", () => {
    const target = field({ id: "g", type: "radio", label: "评级", options: { kind: "dictionary", dictionaryCode: " " } });
    expect(validateField(target).map((item) => item.code)).toEqual(["dictionary_code_empty"]);
  });
});

describe("AC3 边界：字段键稳定性", () => {
  it("中文标签生成 ASCII 键而不是空串", () => {
    expect(keyFromLabel("活动开始时间", "date")).toBe("event_start_time");
    expect(keyFromLabel("人数", "number")).toBe("count");
  });

  it("无法识别的中文标签退化为类型名，绝不为空", () => {
    expect(keyFromLabel("咔", "text")).toBe("text");
    expect(keyFromLabel("", "text")).toBe("text");
  });

  it("纯英文标签直接规范化", () => {
    expect(keyFromLabel("Review Title", "text")).toBe("review_title");
  });

  it("重复键追加序号并从 2 开始", () => {
    expect(uniqueFieldId("name", [])).toBe("name");
    expect(uniqueFieldId("name", ["name"])).toBe("name_2");
    expect(uniqueFieldId("name", ["name", "name_2"])).toBe("name_3");
    expect(uniqueFieldId("Name", ["name", "name_2"])).toBe("name_3");
  });

  it("非法字符被折叠成下划线，首尾下划线去掉", () => {
    expect(uniqueFieldId("__活动 开始!!", [])).toBe("field");
    expect(uniqueFieldId("a b-c", [])).toBe("a_b_c");
  });
});

describe("AC3 兼容形状：{ fields: [...] }", () => {
  const fields: FormField[] = [
    field({ id: "summary_title", type: "text", label: "复盘标题", required: true, min: 2, max: 60 }),
    field({
      id: "quality_level",
      type: "radio",
      label: "复盘评级",
      required: true,
      options: { kind: "dictionary", dictionaryCode: "sop_quality_level" },
    }),
    field({
      id: "attachments",
      type: "attachment",
      label: "现场附件",
      maxItems: 5,
    }),
  ];

  it("字段清单顺序与设计器一致", () => {
    const schema = toFieldListSchema(fields);
    expect(schema.fields.map((item) => item.key)).toEqual([
      "summary_title",
      "quality_level",
      "attachments",
    ]);
  });

  it("数值与日期带约束，选择类带选项来源", () => {
    const schema = toFieldListSchema(fields);
    expect(schema.fields[0].constraints).toEqual({ min: 2, max: 60 });
    expect(schema.fields[1].options).toEqual({ source: "dictionary", dict_code: "sop_quality_level" });
    expect(schema.fields[2].constraints).toEqual({ max_items: 5 });
  });

  it("空清单输出空数组不报错", () => {
    expect(toFieldListSchema([]).fields).toEqual([]);
  });

  it("兼容形状与主形状的字段顺序完全一致", () => {
    const list = toFieldListSchema(fields);
    const main = buildOutputSchema(fields);
    expect(Object.keys(main.properties)).toEqual(list.fields.map((item) => item.key));
  });

  it("重名键被拦下而不是静默覆盖", () => {
    const duplicated: FormField[] = [
      field({ id: "dup", type: "text", label: "A" }),
      field({ id: "dup", type: "text", label: "B" }),
    ];
    expect(() => toFieldListSchema(duplicated)).toThrowError(/字段标识重复/);
  });
});
