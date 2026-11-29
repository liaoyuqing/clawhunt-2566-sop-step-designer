import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FIELD_TYPE_IDS } from "../src/designer/fieldTypes";
import {
  OUTPUT_SCHEMA_DIALECT,
  OUTPUT_SCHEMA_VERSION,
  buildOutputSchema,
  serializeSchema,
  validateFieldId,
  validateOutputSchema,
  type FormField,
} from "../src/schema/outputSchema";

function loadFixture<T>(name: string): T {
  const path = resolve(process.cwd(), "tests", "fixtures", name);
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

const FIELDS = loadFixture<FormField[]>("fields10.json");
const EXPECTED_TEXT = readFileSync(resolve(process.cwd(), "tests", "fixtures", "expected_schema.json"), "utf8");

describe("AC3 output_schema 与期望快照一致", () => {
  it("10 种字段生成的 output_schema 与 expected_schema.json 逐字节一致", () => {
    const actual = serializeSchema(buildOutputSchema(FIELDS, { title: "活动复盘输出表单" }));
    expect(actual).toBe(EXPECTED_TEXT);
  });

  it("快照覆盖 10 种字段类型，每种都有 x-field-type 标记", () => {
    const schema = buildOutputSchema(FIELDS, { title: "活动复盘输出表单" });
    const types = Object.values(schema.properties).map((node) => node["x-field-type"]);
    expect(new Set(types).size).toBe(10);
    expect(new Set(types)).toEqual(new Set(FIELD_TYPE_IDS));
  });

  it("属性顺序与设计器字段顺序一致（确定性序列化）", () => {
    const schema = buildOutputSchema(FIELDS, { title: "活动复盘输出表单" });
    expect(Object.keys(schema.properties)).toEqual(FIELDS.map((field) => field.id));
  });

  it("required 按字段顺序排列，只含必填字段", () => {
    const schema = buildOutputSchema(FIELDS, { title: "活动复盘输出表单" });
    expect(schema.required).toEqual(["summary_title", "summary_detail", "attendee_count", "quality_level", "priority_level"]);
  });

  it("同一输入连续两次生成结果完全相同", () => {
    const first = serializeSchema(buildOutputSchema(FIELDS, { title: "活动复盘输出表单" }));
    const second = serializeSchema(buildOutputSchema(FIELDS, { title: "活动复盘输出表单" }));
    expect(first).toBe(second);
  });

  it("根节点带 S3-SOP-010 约定的版本标记与 dialect", () => {
    const schema = buildOutputSchema(FIELDS, { title: "活动复盘输出表单" });
    expect(schema.type).toBe("object");
    expect(schema["x-schema-version"]).toBe(OUTPUT_SCHEMA_VERSION);
    expect(schema.$schema).toBe(OUTPUT_SCHEMA_DIALECT);
  });

  it("生成的 schema 通过结构校验", () => {
    const schema = buildOutputSchema(FIELDS, { title: "活动复盘输出表单" });
    expect(validateOutputSchema(schema)).toEqual([]);
  });

  it("字典选项来源写成 x-option-source + x-dictionary-code，不展开枚举", () => {
    const schema = buildOutputSchema(FIELDS, { title: "活动复盘输出表单" });
    const radio = schema.properties.quality_level;
    expect(radio["x-option-source"]).toBe("dictionary");
    expect(radio["x-dictionary-code"]).toBe("dict_priority");
    expect(radio.enum).toBeUndefined();
  });

  it("固定选项来源写入 enum 与 x-enum-labels", () => {
    const schema = buildOutputSchema(FIELDS, { title: "活动复盘输出表单" });
    const checkbox = schema.properties.follow_ups;
    expect(checkbox["x-option-source"]).toBe("static");
    expect(checkbox.enum).toEqual(["callback", "reshoot"]);
    expect(checkbox["x-enum-labels"]).toEqual(["回访", "补拍"]);
  });

  it("附件字段生成对象数组并带必填子键", () => {
    const schema = buildOutputSchema(FIELDS, { title: "活动复盘输出表单" });
    const attachment = schema.properties.attachments;
    expect(attachment.type).toBe("array");
    expect(attachment.maxItems).toBe(5);
    expect((attachment.items as Record<string, unknown>).required).toEqual(["file_id", "file_name"]);
  });

  it("评分字段与数字字段同为 number，但 x-field-type 区分", () => {
    const schema = buildOutputSchema(FIELDS, { title: "活动复盘输出表单" });
    expect(schema.properties.report_at.type).toBe("number");
    expect(schema.properties.report_at["x-field-type"]).toBe("rating");
    expect(schema.properties.attendee_count["x-field-type"]).toBe("number");
  });

  it("最小最大值只在支持范围的字段上出现", () => {
    const schema = buildOutputSchema(FIELDS, { title: "活动复盘输出表单" });
    expect(schema.properties.summary_title.minimum).toBe(2);
    expect(schema.properties.summary_title.maximum).toBe(60);
    expect(schema.properties.quality_level.minimum).toBeUndefined();
  });

  it("字段标识重复时拒绝生成", () => {
    const duplicated: FormField[] = [FIELDS[0], { ...FIELDS[1], id: FIELDS[0].id }];
    expect(() => buildOutputSchema(duplicated)).toThrow(/重复/);
  });

  it("字段标识不合法时拒绝生成并指明字段", () => {
    expect(validateFieldId("Bad-Id")).not.toEqual([]);
    expect(() => buildOutputSchema([{ ...FIELDS[0], id: "Bad-Id" }])).toThrow(/字段标识/);
  });

  it("结构校验能查出被篡改的类型与悬空 required", () => {
    const schema = buildOutputSchema(FIELDS, { title: "活动复盘输出表单" });
    const tampered = JSON.parse(JSON.stringify(schema)) as typeof schema;
    tampered.properties.summary_title.type = "number";
    tampered.required.push("not_exist");
    const issues = validateOutputSchema(tampered);
    expect(issues.some((item) => item.path.includes("summary_title"))).toBe(true);
    expect(issues.some((item) => item.message.includes("not_exist"))).toBe(true);
  });

  it("空表单生成合法但无属性的 schema", () => {
    const schema = buildOutputSchema([]);
    expect(schema.properties).toEqual({});
    expect(schema.required).toEqual([]);
    expect(validateOutputSchema(schema)).toEqual([]);
  });
});
