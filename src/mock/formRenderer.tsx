/**
 * S3-SOP-022 输出表单渲染器 —— 接口桩。
 *
 * 真实工单（S3-SOP-022）尚未交付，这里按约定接口实现一个可用的本地渲染器，
 * 让设计器右侧的「实时预览」有真实交互。对接点见 README「接口桩与对接点」：
 *   组件名 FormRenderer  props { schema, options, onChange }
 * 一旦 S3-SOP-022 交付，把此文件替换为对 @sop/form-renderer 的导入即可，
 * 调用方（OutputFormDesigner）不需要改动。
 *
 * 控件一律用 TDesign：文本 / 多行文本 / 数字 / 日期 / 评分 / 下拉 / 单选 / 多选 / 附件。
 */
import { useState } from "react";
import { fieldTypeOf } from "../designer/fieldTypes";
import type { OutputSchema } from "../schema/outputSchema";
import {
  CheckField,
  DateField,
  NumberField,
  RadioField,
  RateField,
  SelectField,
  TextAreaField,
  TextField,
  UploadField,
} from "../ui";

export interface RendererOptions {
  /** 只读预览：控件不可交互 */
  readOnly?: boolean;
  /** 字段值的受控外部状态，可选 */
  values?: Record<string, unknown>;
}

export interface FormRendererProps {
  schema: OutputSchema;
  options?: RendererOptions;
  onChange?: (values: Record<string, unknown>) => void;
}

interface SchemaProperty {
  type?: string;
  title?: string;
  "x-field-type"?: string;
  "x-placeholder"?: string;
  "x-help"?: string;
  "x-option-source"?: "dictionary" | "static";
  "x-dictionary-code"?: string;
  "x-enum-labels"?: string[];
  enum?: string[];
  minimum?: number | string;
  maximum?: number | string;
  maxItems?: number;
}

function labelFor(property: SchemaProperty): string {
  const descriptor = property["x-field-type"] ? fieldTypeOf(property["x-field-type"]) : undefined;
  return property.title || descriptor?.label || "字段";
}

/** 选项来源 -> 可渲染的选项列表；字典来源用桩数据 */
export const DICTIONARY_STUB: Record<string, Array<{ label: string; value: string }>> = {
  dict_yes_no: [
    { label: "是", value: "yes" },
    { label: "否", value: "no" },
  ],
  dict_priority: [
    { label: "高", value: "high" },
    { label: "中", value: "medium" },
    { label: "低", value: "low" },
  ],
};

export function resolveOptions(property: SchemaProperty): Array<{ label: string; value: string }> {
  if (property["x-option-source"] === "static") {
    const values = property.enum ?? [];
    const labels = property["x-enum-labels"] ?? values;
    return values.map((value, index) => ({ value, label: labels[index] ?? value }));
  }
  if (property["x-option-source"] === "dictionary") {
    const code = property["x-dictionary-code"] ?? "";
    return DICTIONARY_STUB[code] ?? [];
  }
  return [];
}

/** 单字段预览控件：全部走 TDesign（src/ui 的薄封装） */
export function FieldPreview({
  name,
  property,
  readOnly,
}: {
  name: string;
  property: SchemaProperty;
  readOnly?: boolean;
}) {
  const [text, setText] = useState("");
  const [number, setNumber] = useState<number | undefined>(undefined);
  const [date, setDate] = useState("");
  const [rating, setRating] = useState(0);
  const [choice, setChoice] = useState("");
  const [multi, setMulti] = useState<string[]>([]);
  const type = (property["x-field-type"] ?? "text") as string;
  const options = resolveOptions(property);
  const label = labelFor(property);
  const min = property.minimum === undefined ? undefined : Number(property.minimum);
  const max = property.maximum === undefined ? undefined : Number(property.maximum);
  const range =
    property.minimum !== undefined || property.maximum !== undefined
      ? "范围 " + (property.minimum ?? "-∞") + " ~ " + (property.maximum ?? "+∞")
      : "";

  return (
    <div className="preview-field" data-field={name} data-field-type={type} data-read-only={readOnly ? "true" : "false"}>
      <label className="preview-field__label" htmlFor={"preview-" + name}>
        <span className="preview-field__name">{label}</span>
        {range ? <span className="preview-field__meta">{range}</span> : null}
      </label>
      {type === "textarea" ? (
        <TextAreaField
          label={label}
          rows={3}
          placeholder={property["x-placeholder"] ?? ""}
          value={text}
          disabled={readOnly}
          onChange={setText}
        />
      ) : type === "text" ? (
        <TextField
          label={label}
          placeholder={property["x-placeholder"] ?? ""}
          value={text}
          disabled={readOnly}
          onChange={setText}
        />
      ) : type === "number" ? (
        <NumberField
          label={label}
          value={number}
          min={min}
          max={max}
          placeholder={property["x-placeholder"] ?? ""}
          disabled={readOnly}
          onChange={(next) => setNumber(next)}
        />
      ) : type === "date" ? (
        <DateField label={label} value={date} disabled={readOnly} onChange={setDate} />
      ) : type === "rating" ? (
        <RateField label={label} value={rating} count={max ?? 5} disabled={readOnly} onChange={setRating} />
      ) : type === "dropdown" ? (
        <SelectField
          label={label}
          value={choice}
          options={options}
          placeholder="请选择"
          disabled={readOnly}
          onChange={setChoice}
        />
      ) : type === "radio" ? (
        <RadioField label={label} value={choice} options={options} disabled={readOnly} onChange={setChoice} />
      ) : type === "checkbox" ? (
        <CheckField label={label} values={multi} options={options} disabled={readOnly} onChange={setMulti} />
      ) : type === "attachment" ? (
        <UploadField label={label} max={property.maxItems ?? 5} disabled={readOnly} />
      ) : type === "member" ? (
        <UploadField label={label} max={property.maxItems ?? 3} disabled={readOnly} text="选择组织成员" unit="人" />
      ) : (
        <div className="preview-field__unsupported">暂不支持的字段类型：{type}</div>
      )}
      {property["x-help"] ? <p className="preview-field__help">{property["x-help"]}</p> : null}
    </div>
  );
}

/** 整个输出表单的预览：遍历 schema.properties */
export function FormRenderer({ schema, options }: FormRendererProps) {
  const entries = Object.entries(schema.properties ?? {});
  const required = new Set(schema.required ?? []);
  if (entries.length === 0) {
    return <div className="preview-empty">左侧添加字段后，这里实时预览输出表单</div>;
  }
  return (
    <form className="preview-form" onSubmit={(event) => event.preventDefault()}>
      <h3 className="preview-form__title">{schema.title}</h3>
      {entries.map(([name, raw]) => {
        const property = raw as SchemaProperty;
        return (
          <div key={name} className="preview-form__row">
            <FieldPreview name={name} property={property} readOnly={options?.readOnly} />
            {required.has(name) ? <span className="preview-form__required">必填</span> : null}
          </div>
        );
      })}
    </form>
  );
}
