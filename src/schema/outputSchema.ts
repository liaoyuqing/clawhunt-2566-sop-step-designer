/**
 * output_schema 生成与校验。
 *
 * 生成格式遵循 S3-SOP-010（SOP 输出结构约定）：根节点 type=object，
 * properties 顺序即设计器中的字段顺序，required 按字段顺序排列，
 * 序列化为**确定性 JSON**（2 空格缩进、键序固定），用于快照比对（AC3）。
 */
import type { FieldOptionSource, FieldTypeId } from "../designer/fieldTypes";
import { displayLabel } from "./fieldValidation";
import { FIELD_TYPES, fieldTypeOf } from "../designer/fieldTypes";

export interface FormField {
  /** 字段稳定标识，同时作为 output_schema 的属性名 */
  id: string;
  type: FieldTypeId;
  label: string;
  required: boolean;
  placeholder?: string;
  helpText?: string;
  /** 数值/日期/文本长度等约束 */
  min?: number | string;
  max?: number | string;
  /** 选项来源：dictionary（字典编码）或 static（固定选项） */
  options?: FieldOptionSource;
  /** 多值字段（多选、附件、成员）的条数上限 */
  maxItems?: number;
}

export interface OutputSchema {
  $schema: string;
  type: "object";
  title: string;
  properties: Record<string, Record<string, unknown>>;
  required: string[];
  [key: string]: unknown;
}

export const OUTPUT_SCHEMA_VERSION = "sop-output-schema/v1";
export const OUTPUT_SCHEMA_DIALECT = "https://json-schema.org/draft/2020-12/schema";

export const FIELD_ID_PATTERN = /^[a-z][a-z0-9_]{1,39}$/;

export function validateFieldId(id: string): string[] {
  const errors: string[] = [];
  if (!FIELD_ID_PATTERN.test(id)) {
    errors.push("字段标识必须是小写字母开头、仅含小写字母/数字/下划线的 2-40 位字符串");
  }
  return errors;
}

function optionSchema(field: FormField): Record<string, unknown> {
  const source = field.options;
  if (!source) return {};
  if (source.kind === "dictionary") {
    const code = (source.dictionaryCode ?? "").trim();
    if (!code) throw new Error("字段 " + field.id + " 的字典编码不能为空");
    return {
      "x-option-source": "dictionary",
      "x-dictionary-code": code,
      ...(source.multiple ? { "x-multiple": true } : {}),
    };
  }
  const items = source.items ?? [];
  return {
    "x-option-source": "static",
    enum: items.map((item) => item.value),
    "x-enum-labels": items.map((item) => item.label),
  };
}

/** 单字段 -> JSON Schema 片段 */
export function fieldToSchema(field: FormField): Record<string, unknown> {
  const descriptor = fieldTypeOf(field.type);
  if (!descriptor) throw new Error("未知字段类型: " + String(field.type));
  const node: Record<string, unknown> = {
    type: descriptor.jsonType,
    title: displayLabel(field),
    "x-field-type": descriptor.id,
  };
  if (field.placeholder) node["x-placeholder"] = field.placeholder;
  if (field.helpText) node["x-help"] = field.helpText;
  if (descriptor.supportsRange) {
    if (field.min !== undefined && field.min !== "") node.minimum = field.min;
    if (field.max !== undefined && field.max !== "") node.maximum = field.max;
  }
  if (descriptor.optionSource && field.type !== "attachment" && field.type !== "member") {
    Object.assign(node, optionSchema(field));
  }
  if (descriptor.multiValue) {
    node.type = descriptor.jsonType === "array" ? "array" : descriptor.jsonType;
    if (field.type === "attachment") {
      node.items = {
        type: "object",
        properties: {
          file_id: { type: "string" },
          file_name: { type: "string" },
          size_bytes: { type: "integer" },
        },
        required: ["file_id", "file_name"],
      };
    } else if (field.type === "member") {
      node.items = {
        type: "object",
        properties: { user_id: { type: "string" }, display_name: { type: "string" } },
        required: ["user_id"],
      };
    } else if (descriptor.jsonType !== "array") {
      node.items = { type: descriptor.jsonType };
    }
    if (field.maxItems !== undefined) node.maxItems = field.maxItems;
  }
  return node;
}

export interface BuildSchemaOptions {
  title?: string;
}

/** 设计器状态 -> output_schema（确定性：属性顺序 = 字段顺序） */
export function buildOutputSchema(fields: FormField[], options: BuildSchemaOptions = {}): OutputSchema {
  const seen = new Set<string>();
  const properties: Record<string, Record<string, unknown>> = {};
  const required: string[] = [];
  for (const field of fields) {
    const idErrors = validateFieldId(field.id);
    if (idErrors.length > 0) throw new Error(idErrors[0] + "（字段 " + field.id + "）");
    if (seen.has(field.id)) throw new Error("字段标识重复: " + field.id);
    seen.add(field.id);
    properties[field.id] = fieldToSchema(field);
    if (field.required) required.push(field.id);
  }
  return {
    $schema: OUTPUT_SCHEMA_DIALECT,
    type: "object",
    title: options.title ?? "SOP 输出表单",
    properties,
    required,
    "x-schema-version": OUTPUT_SCHEMA_VERSION,
  };
}

/** 确定性序列化：2 空格缩进、保留键插入顺序 */
export function serializeSchema(schema: OutputSchema): string {
  return JSON.stringify(schema, null, 2) + "\n";
}

export interface SchemaIssue {
  path: string;
  message: string;
}

/** 结构校验：只检查 S3-SOP-010 约定的必需形状，不做完整 JSON Schema 校验 */
export function validateOutputSchema(schema: unknown): SchemaIssue[] {
  const issues: SchemaIssue[] = [];
  if (typeof schema !== "object" || schema === null || Array.isArray(schema)) {
    return [{ path: "$", message: "schema 必须是对象" }];
  }
  const node = schema as Record<string, unknown>;
  if (node.type !== "object") issues.push({ path: "$.type", message: "根节点 type 必须是 object" });
  if (node["x-schema-version"] !== OUTPUT_SCHEMA_VERSION) {
    issues.push({ path: "$['x-schema-version']", message: "缺少版本标记 " + OUTPUT_SCHEMA_VERSION });
  }
  const properties = node.properties;
  if (typeof properties !== "object" || properties === null || Array.isArray(properties)) {
    issues.push({ path: "$.properties", message: "properties 必须是对象" });
    return issues;
  }
  const ids = Object.keys(properties as Record<string, unknown>);
  const required = node.required;
  if (!Array.isArray(required)) {
    issues.push({ path: "$.required", message: "required 必须是数组" });
  } else {
    for (const id of required as unknown[]) {
      if (typeof id !== "string" || !ids.includes(id)) {
        issues.push({ path: "$.required", message: "required 引用了不存在的字段: " + String(id) });
      }
    }
  }
  for (const id of ids) {
    if (!FIELD_ID_PATTERN.test(id)) {
      issues.push({ path: "$.properties." + id, message: "字段标识格式不合法" });
    }
    const property = (properties as Record<string, Record<string, unknown>>)[id];
    const descriptor = fieldTypeOf(property["x-field-type"] as FieldTypeId);
    if (!descriptor) {
      issues.push({ path: "$.properties." + id, message: "缺少可识别的 x-field-type" });
      continue;
    }
    if (property.type !== descriptor.jsonType) {
      issues.push({
        path: "$.properties." + id + ".type",
        message: "字段类型与 JSON 类型不匹配，期望 " + descriptor.jsonType,
      });
    }
  }
  return issues;
}

/**
 * 字段键去重：重名时追加 _2、_3……，并跳过已被占用的键。
 * 设计器在复制字段与改名时使用，保证 output_schema 里不会出现重复属性。
 */
export function uniqueFieldId(base: string, taken: Iterable<string>): string {
  const normalized =
    base
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/^_+/, "")
      .replace(/_+$/, "") || "field";
  const used = new Set(taken);
  if (!used.has(normalized)) return normalized;
  let index = 2;
  while (used.has(normalized + "_" + index)) index += 1;
  return normalized + "_" + index;
}

export interface FieldListEntry {
  key: string;
  type: FieldTypeId;
  label: string;
  required: boolean;
  constraints?: Record<string, unknown>;
  options?: Record<string, unknown>;
}

/**
 * 字段清单形态：{ fields: [...] }。
 * 提案里按 S3-SOP-010 的另一种可能形状写过一个版本，这里同时提供，
 * 对接方拿到正式格式后二选一，调用方不必改动设计器。
 */
export function toFieldListSchema(fields: FormField[], options: BuildSchemaOptions = {}): {
  version: string;
  title: string;
  fields: FieldListEntry[];
} {
  const taken = new Set<string>();
  const entries: FieldListEntry[] = fields.map((field) => {
    if (taken.has(field.id)) throw new Error("字段标识重复: " + field.id);
    taken.add(field.id);
    const descriptor = requireFieldTypeDescriptor(field.type);
    const entry: FieldListEntry = {
      key: field.id,
      type: field.type,
      label: displayLabel(field),
      required: field.required,
    };
    const constraints: Record<string, unknown> = {};
    if (descriptor.supportsRange) {
      if (field.min !== undefined && field.min !== "") constraints.min = field.min;
      if (field.max !== undefined && field.max !== "") constraints.max = field.max;
    }
    if (descriptor.multiValue && field.maxItems !== undefined) constraints.max_items = field.maxItems;
    if (Object.keys(constraints).length > 0) entry.constraints = constraints;
    const source = field.options;
    if (descriptor.optionSource && source) {
      if (source.kind === "dictionary") {
        entry.options = { source: "dictionary", dict_code: source.dictionaryCode };
      } else {
        entry.options = {
          source: "static",
          items: (source.items ?? []).map((item) => ({ label: item.label, value: item.value })),
        };
      }
    }
    return entry;
  });
  return { version: OUTPUT_SCHEMA_VERSION, title: options.title ?? "SOP 输出表单", fields: entries };
}

function requireFieldTypeDescriptor(id: FieldTypeId) {
  const descriptor = fieldTypeOf(id);
  if (!descriptor) throw new Error("未知字段类型: " + String(id));
  return descriptor;
}

/** 从设计器字段生成一答案例用的空值（供预览与测试复用） */
export function exampleValue(field: FormField): unknown {
  switch (field.type) {
    case "text":
    case "textarea":
    case "date":
      return "";
    case "number":
    case "rating":
      return 0;
    case "radio":
    case "dropdown": {
      const source = field.options;
      const items = source && source.kind === "static" ? source.items : [];
      return items[0]?.value ?? "";
    }
    case "checkbox":
      return [];
    case "attachment":
      return [];
    case "member":
      return [];
    default:
      return null;
  }
}

export { FIELD_TYPES };
