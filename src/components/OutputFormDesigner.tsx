import { useMemo, useState } from "react";
import { Button } from "tdesign-react";
import { FIELD_TYPES, defaultOptionsFor, fieldTypeOf, type FieldTypeId } from "../designer/fieldTypes";
import { buildOutputSchema, serializeSchema, type FormField } from "../schema/outputSchema";
import { FormRenderer } from "../mock/formRenderer";
import { displayLabel, validateFields } from "../schema/fieldValidation";
import { FieldEditor } from "./FieldEditor";

export interface OutputFormDesignerProps {
  fields: FormField[];
  onChange: (fields: FormField[]) => void;
}

let fieldSeq = 0;
/** 新建字段的默认实例：直接用类型目录推导，保证 10 种都能一键添加 */
export function createField(type: FieldTypeId, index: number): FormField {
  const descriptor = FIELD_TYPES.find((item) => item.id === type);
  if (!descriptor) throw new Error("未知字段类型: " + String(type));
  fieldSeq += 1;
  const base: FormField = {
    id: type + "_" + fieldSeq,
    type,
    label: descriptor.label,
    required: false,
    options: defaultOptionsFor(type),
  };
  if (type === "attachment" || type === "member") base.maxItems = type === "attachment" ? 5 : 3;
  if (type === "number") {
    base.min = 0;
    base.max = 100000000;
  }
  if (index >= 0) base.label = descriptor.label;
  return base;
}

export function resetFieldSequence(): void {
  fieldSeq = 0;
}

/** 输出表单设计器：左侧字段列表 + 中间字段设置 + 右侧实时预览 */
export function OutputFormDesigner({ fields, onChange }: OutputFormDesignerProps) {
  const [selectedId, setSelectedId] = useState<string | null>(fields[0]?.id ?? null);
  const [showSchema, setShowSchema] = useState(false);

  const selected = fields.find((item) => item.id === selectedId) ?? fields[0];

  const schema = useMemo(() => {
    try {
      return buildOutputSchema(fields, { title: "活动复盘输出表单" });
    } catch {
      return null;
    }
  }, [fields]);

  const schemaText = schema ? serializeSchema(schema) : "";

  // 保存前置校验：标签为空、范围倒挂、选择类无选项 -> 当场拦下并给出可读原因
  const issues = useMemo(() => validateFields(fields), [fields]);
  const blocked = issues.length > 0;
  const blockReason = blocked ? issues[0].message : "";

  const addField = (type: FieldTypeId) => {
    const next = createField(type, fields.length);
    onChange([...fields, next]);
    setSelectedId(next.id);
  };

  const patchField = (next: FormField) => {
    onChange(fields.map((item) => (item.id === selectedId ? next : item)));
    if (next.id !== selectedId) setSelectedId(next.id);
  };

  const removeField = (id: string) => {
    const next = fields.filter((item) => item.id !== id);
    onChange(next);
    if (selectedId === id) setSelectedId(next[0]?.id ?? null);
  };

  const moveField = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= fields.length) return;
    const next = fields.slice();
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  return (
    <div className="designer" data-testid="output-form-designer">
      <section className="designer__palette">
        <h3 className="designer__title">添加字段</h3>
        <p className="designer__hint">共 {FIELD_TYPES.length} 种字段类型</p>
        <div className="palette-grid" data-testid="field-palette">
          {FIELD_TYPES.map((item) => (
            <Button
              key={item.id}
              theme="default"
              variant="outline"
              className="palette-item"
              data-field-type={item.id}
              title={item.description}
              onClick={() => addField(item.id)}
            >
              <span className="palette-item__name">{item.label}</span>
              <span className="palette-item__code">{item.id}</span>
            </Button>
          ))}
        </div>

        <h3 className="designer__title designer__title--spaced">表单字段（{fields.length}）</h3>
        {fields.length === 0 ? (
          <p className="panel-empty">从上方点选字段类型即可添加</p>
        ) : (
          <ul className="field-list" data-testid="field-list">
            {fields.map((field, index) => (
              <li
                key={field.id}
                className={"field-list__item" + (field.id === selected?.id ? " field-list__item--active" : "")}
                data-field-id={field.id}
              >
                <Button variant="text" className="field-list__main" onClick={() => setSelectedId(field.id)}>
                  <span className="field-list__label">{displayLabel(field)}</span>
                  <span className="field-list__code">{fieldTypeOf(field.type)?.label}</span>
                  {field.required ? <span className="field-list__required">必填</span> : null}
                </Button>
                <Button variant="text" size="small" aria-label={"上移字段 " + (index + 1)} disabled={index === 0} onClick={() => moveField(index, -1)}>
                  ↑
                </Button>
                <Button
                  variant="text"
                  size="small"
                  aria-label={"下移字段 " + (index + 1)}
                  disabled={index === fields.length - 1}
                  onClick={() => moveField(index, 1)}
                >
                  ↓
                </Button>
                <Button variant="text" theme="danger" size="small" onClick={() => removeField(field.id)}>
                  删除
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="designer__editor">
        <h3 className="designer__title">字段设置</h3>
        {selected ? (
          <FieldEditor field={selected} onChange={patchField} onRemove={() => removeField(selected.id)} />
        ) : (
          <p className="panel-empty">选择左侧字段后进行设置</p>
        )}
        <div className="schema-box">
          <Button
            theme="default"
            variant="outline"
            disabled={blocked}
            title={blocked ? blockReason : ""}
            onClick={() => setShowSchema(!showSchema)}
          >
            {showSchema ? "收起 output_schema" : "查看 output_schema"}
          </Button>
          {blocked ? (
            <p className="schema-box__blocked" data-testid="save-blocked">
              保存被拦截：{blockReason}
            </p>
          ) : null}
          {showSchema && !blocked ? (
            <pre className="schema-box__code" data-testid="schema-json">
              {schemaText || "当前字段配置不合法，无法生成 output_schema"}
            </pre>
          ) : null}
        </div>
      </section>

      <section className="designer__preview">
        <h3 className="designer__title">实时预览（S3-SOP-022 渲染器）</h3>
        <div className="designer__preview-body" data-testid="designer-preview">
          {schema ? <FormRenderer schema={schema} options={{ readOnly: true }} /> : <p className="panel-empty">字段配置不合法</p>}
        </div>
      </section>
    </div>
  );
}
