/**
 * 输出表单的 10 种字段目录。
 * 目录是唯一事实源：设计器的「添加字段」面板、预览渲染器、output_schema 生成
 * 都从这里读枚举（AC1 / AC3）。
 */

export type FieldTypeId =
  | "text"
  | "textarea"
  | "number"
  | "date"
  | "datetime"
  | "radio"
  | "checkbox"
  | "attachment"
  | "member"
  | "amount";

export type JsonType = "string" | "number" | "integer" | "array";

export interface FieldOptionItem {
  label: string;
  value: string;
}

/** 选项来源：字典编码 或 固定选项 */
export type FieldOptionSource =
  | { kind: "dictionary"; dictionaryCode: string; multiple?: boolean }
  | { kind: "static"; items: FieldOptionItem[]; multiple?: boolean };

export interface FieldTypeDescriptor {
  id: FieldTypeId;
  label: string;
  /** 设计器「添加字段」面板的图标名（tdesign-icons-react） */
  icon: string;
  jsonType: JsonType;
  /** 是否支持最小值/最大值 */
  supportsRange: boolean;
  /** 是否使用选项来源（单选、多选） */
  optionSource: boolean;
  /** 是否多值 */
  multiValue: boolean;
  /** 一句话说明，显示在添加面板的悬浮提示里 */
  description: string;
}

export const FIELD_TYPES: ReadonlyArray<FieldTypeDescriptor> = [
  {
    id: "text",
    label: "单行文本",
    icon: "Edit1Icon",
    jsonType: "string",
    supportsRange: true,
    optionSource: false,
    multiValue: false,
    description: "姓名、编号等短文本，可设置长度范围",
  },
  {
    id: "textarea",
    label: "多行文本",
    icon: "Edit2Icon",
    jsonType: "string",
    supportsRange: true,
    optionSource: false,
    multiValue: false,
    description: "备注、说明等长文本，可设置长度范围",
  },
  {
    id: "number",
    label: "数字",
    icon: "NumbersIcon",
    jsonType: "number",
    supportsRange: true,
    optionSource: false,
    multiValue: false,
    description: "计数、比例等纯数字，可设置上下限",
  },
  {
    id: "date",
    label: "日期",
    icon: "CalendarIcon",
    jsonType: "string",
    supportsRange: true,
    optionSource: false,
    multiValue: false,
    description: "YYYY-MM-DD 形式的日期",
  },
  {
    id: "datetime",
    label: "日期时间",
    icon: "TimeIcon",
    jsonType: "string",
    supportsRange: true,
    optionSource: false,
    multiValue: false,
    description: "YYYY-MM-DD HH:mm 形式的日期时间",
  },
  {
    id: "radio",
    label: "单选",
    icon: "CheckCircleIcon",
    jsonType: "string",
    supportsRange: false,
    optionSource: true,
    multiValue: false,
    description: "从字典或固定选项中选一个",
  },
  {
    id: "checkbox",
    label: "多选",
    icon: "CheckDoubleIcon",
    jsonType: "array",
    supportsRange: false,
    optionSource: true,
    multiValue: true,
    description: "从字典或固定选项中选多个",
  },
  {
    id: "attachment",
    label: "附件",
    icon: "FileIcon",
    jsonType: "array",
    supportsRange: false,
    optionSource: false,
    multiValue: true,
    description: "上传文件列表，可限制条数",
  },
  {
    id: "member",
    label: "成员",
    icon: "UserIcon",
    jsonType: "array",
    supportsRange: false,
    optionSource: false,
    multiValue: true,
    description: "从组织成员中选择，可限制人数",
  },
  {
    id: "amount",
    label: "金额",
    icon: "MoneyIcon",
    jsonType: "number",
    supportsRange: true,
    optionSource: false,
    multiValue: false,
    description: "以「分」为单位的整数金额，可设置上下限",
  },
];

export const FIELD_TYPE_IDS: ReadonlyArray<FieldTypeId> = FIELD_TYPES.map((item) => item.id);

export function fieldTypeOf(id: FieldTypeId | string): FieldTypeDescriptor | undefined {
  return FIELD_TYPES.find((item) => item.id === id);
}

export function requireFieldType(id: FieldTypeId | string): FieldTypeDescriptor {
  const found = fieldTypeOf(id);
  if (!found) throw new Error("未知字段类型: " + String(id));
  return found;
}

/** 新建字段时的默认选项，便于设计器一键添加后立即可预览 */
export function defaultOptionsFor(id: FieldTypeId): FieldOptionSource | undefined {
  if (id === "radio" || id === "checkbox") {
    return {
      kind: "static",
      multiple: id === "checkbox",
      items: [
        { label: "通过", value: "pass" },
        { label: "驳回", value: "reject" },
      ],
    };
  }
  return undefined;
}
