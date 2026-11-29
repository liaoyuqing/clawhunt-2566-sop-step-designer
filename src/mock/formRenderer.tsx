/**
 * S3-SOP-022 输出表单渲染器 —— 接口桩。
 *
 * 真实工单（S3-SOP-022）尚未交付，这里按约定接口实现一个可用的本地渲染器，
 * 让设计器右侧的「实时预览」有真实交互。对接点见 README「接口桩与对接点」：
 *   组件名 FormRenderer  props { schema, options, onChange }
 * 一旦 S3-SOP-022 交付，把此文件替换为对 @sop/form-renderer 的导入即可，
 * 调用方（OutputFormDesigner）不需要改动。
 */
import { useState } from "react";
import { FIELD_TYPES, fieldTypeOf } from "../designer/fieldTypes";
import type { OutputSchema } from "../schema/outputSchema";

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
const DICTIONARY_STUB: Record<string, Array<{ label: string; value: string }>> = {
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

/** 单字段预览控件：纯 DOM + 原生控件，样式由 styles.css 提供 */
export function FieldPreview({ name, property, readOnly }: { name: string; property: SchemaProperty; readOnly?: boolean }) {
  const [text, setText] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const type = (property["x-field-type"] ?? "text") as string;
  const options = resolveOptions(property);
  const range =
    property.minimum !== undefined || property.maximum !== undefined
      ? "范围 " + (property.minimum ?? "-∞") + " ~ " + (property.maximum ?? "+∞")
      : "";
  const common = readOnly ? { disabled: true } : {};
  return (
    <div className="preview-field" data-field={name} data-field-type={type}>
      <label className="preview-field__label">
        <span className="preview-field__name">{labelFor(property)}</span>
        {range ? <span className="preview-field__meta">{range}</span> : null}
      </label>
      {type === "textarea" ? (
        <textarea
          className="preview-field__control"
          placeholder={property["x-placeholder"] ?? ""}
          rows={3}
          value={text}
          onChange={(event) => setText(event.target.value)}
          {...common}
        />
      ) : type === "text" ? (
        <input
          className="preview-field__control"
          placeholder={property["x-placeholder"] ?? ""}
          value={text}
          onChange={(event) => setText(event.target.value)}
          {...common}
        />
      ) : type === "number" ? (
        <div className="preview-field__inline">
          <input
            className="preview-field__control"
            type="number"
            placeholder={property["x-placeholder"] ?? ""}
            {...common}
          />
        </div>
      ) : type === "date" ? (
        <input className="preview-field__control" type="date" {...common} />
      ) : type === "rating" ? (
        <div className="preview-field__options preview-field__rating">
          {[1, 2, 3, 4, 5].map((star) => (
            <label key={star} className="preview-field__option">
              <input type="radio" name={name} value={star} {...common} /> {star}
            </label>
          ))}
        </div>
      ) : type === "dropdown" ? (
        <select className="preview-field__control" {...common} defaultValue="">
          <option value="">请选择</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : type === "radio" ? (
        <div className="preview-field__options">
          {options.map((option) => (
            <label key={option.value} className="preview-field__option">
              <input type="radio" name={name} value={option.value} {...common} /> {option.label}
            </label>
          ))}
        </div>
      ) : type === "checkbox" ? (
        <div className="preview-field__options">
          {options.map((option) => (
            <label key={option.value} className="preview-field__option">
              <input
                type="checkbox"
                value={option.value}
                checked={checked.includes(option.value)}
                onChange={(event) => {
                  const next = event.target.checked
                    ? [...checked, option.value]
                    : checked.filter((item) => item !== option.value);
                  setChecked(next);
                }}
                {...common}
              />
              {" " + option.label}
            </label>
          ))}
        </div>
      ) : type === "attachment" ? (
        <div className="preview-field__dropzone">
          <span className="preview-field__dropzone-title">点击或拖拽文件到此处</span>
          <span className="preview-field__meta">
            最多 {property.maxItems ?? 5} 个附件
          </span>
        </div>
      ) : type === "member" ? (
        <div className="preview-field__dropzone">
          <span className="preview-field__dropzone-title">选择组织成员</span>
          <span className="preview-field__meta">最多 {property.maxItems ?? 3} 人</span>
        </div>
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

export { FIELD_TYPES };
