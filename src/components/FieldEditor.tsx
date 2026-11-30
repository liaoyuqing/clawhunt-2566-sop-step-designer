import { useState } from "react";
import { Button, Radio } from "tdesign-react";
import type { FieldOptionItem } from "../designer/fieldTypes";
import { requireFieldType } from "../designer/fieldTypes";
import type { FormField } from "../schema/outputSchema";
import { validateFieldId } from "../schema/outputSchema";
import { CheckField, FieldRow, NumberField, SwitchField, TextField } from "../ui";

export interface FieldEditorProps {
  field: FormField;
  onChange: (field: FormField) => void;
  onRemove: () => void;
}

/** 单字段设置：标签、标识、必填、最小/最大值、选项来源 */
export function FieldEditor({ field, onChange, onRemove }: FieldEditorProps) {
  const descriptor = requireFieldType(field.type);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const idIssues = validateFieldId(field.id);

  const patch = (next: Partial<FormField>) => onChange({ ...field, ...next });

  const setOptionSource = (kind: "dictionary" | "static") => {
    if (kind === "dictionary") {
      patch({ options: { kind, multiple: descriptor.multiValue, dictionaryCode: "dict_yes_no" } });
    } else {
      patch({ options: { kind, multiple: descriptor.multiValue, items: [{ label: "选项一", value: "opt_1" }] } });
    }
  };

  const options = field.options;
  const dictionaryCode = options?.kind === "dictionary" ? options.dictionaryCode : "";
  const staticItems = options?.kind === "static" ? options.items : [];

  const updateStaticItems = (items: FieldOptionItem[]) => {
    if (!options || options.kind !== "static") return;
    patch({ options: { ...options, items } });
  };

  const optionSourceValue = options?.kind ?? "";

  return (
    <div className="field-editor" data-testid={"field-editor-" + field.id}>
      <FieldRow label="标签">
        <TextField label="字段标签" value={field.label} onChange={(next) => patch({ label: next })} />
      </FieldRow>
      <FieldRow label="字段标识">
        <TextField
          label="字段标识"
          value={field.id}
          invalid={idIssues.length > 0}
          onChange={(next) => patch({ id: next })}
        />
      </FieldRow>
      {idIssues.length > 0 ? <p className="field-row__error">{idIssues[0]}</p> : null}

      <FieldRow label="必填">
        <SwitchField
          label="必填开关"
          testId="required-switch"
          checked={field.required}
          labelText={field.required ? "必填" : "选填"}
          onChange={(checked) => patch({ required: checked })}
        />
      </FieldRow>

      {descriptor.supportsRange ? (
        <FieldRow label="取值范围" split>
          <div className="range-input">
            <TextField
              label="最小值"
              placeholder="最小"
              value={field.min === undefined ? "" : String(field.min)}
              onChange={(next) => patch({ min: next === "" ? undefined : next })}
            />
            <span className="field-row__sep">~</span>
            <TextField
              label="最大值"
              placeholder="最大"
              value={field.max === undefined ? "" : String(field.max)}
              onChange={(next) => patch({ max: next === "" ? undefined : next })}
            />
          </div>
        </FieldRow>
      ) : null}

      {descriptor.optionSource ? (
        <FieldRow label="选项来源">
          <Radio.Group
            className="option-source-group"
            value={optionSourceValue}
            onChange={(next) => setOptionSource(String(next) as "dictionary" | "static")}
          >
            <Radio value="dictionary" label="字典编码" />
            <Radio value="static" label="固定选项" />
          </Radio.Group>
          {options?.kind === "dictionary" ? (
            <TextField
              label="字典编码"
              placeholder="例如 dict_priority"
              value={dictionaryCode}
              onChange={(next) => {
                if (options.kind !== "dictionary") return;
                patch({ options: { ...options, dictionaryCode: next } });
              }}
            />
          ) : null}
          {options?.kind === "static" ? (
            <ul className="option-list">
              {staticItems.map((item, index) => (
                <li key={index} className="option-list__row">
                  <TextField
                    label={"选项名称 " + (index + 1)}
                    value={item.label}
                    onChange={(next) =>
                      updateStaticItems(staticItems.map((row, i) => (i === index ? { ...row, label: next } : row)))
                    }
                  />
                  <TextField
                    label={"选项值 " + (index + 1)}
                    value={item.value}
                    onChange={(next) =>
                      updateStaticItems(staticItems.map((row, i) => (i === index ? { ...row, value: next } : row)))
                    }
                  />
                  <Button
                    variant="text"
                    theme="danger"
                    size="small"
                    onClick={() => updateStaticItems(staticItems.filter((_row, i) => i !== index))}
                  >
                    删除
                  </Button>
                </li>
              ))}
              <li>
                <Button
                  theme="default"
                  variant="outline"
                  size="small"
                  onClick={() =>
                    updateStaticItems([
                      ...staticItems,
                      { label: "选项 " + (staticItems.length + 1), value: "opt_" + (staticItems.length + 1) },
                    ])
                  }
                >
                  添加选项
                </Button>
              </li>
            </ul>
          ) : null}
        </FieldRow>
      ) : null}

      {descriptor.multiValue ? (
        <FieldRow label="条数上限">
          <NumberField
            label="条数上限"
            min={1}
            max={99}
            value={field.maxItems ?? 5}
            onChange={(next) => patch({ maxItems: next ?? 1 })}
          />
        </FieldRow>
      ) : null}

      <div className="field-editor__footer">
        <Button variant="text" onClick={() => setShowAdvanced(!showAdvanced)}>
          {showAdvanced ? "收起说明" : "提示与说明"}
        </Button>
        <Button variant="text" theme="danger" onClick={onRemove}>
          删除字段
        </Button>
      </div>
      {showAdvanced ? (
        <>
          <TextField
            label="输入提示"
            placeholder="输入提示"
            value={field.placeholder ?? ""}
            onChange={(next) => patch({ placeholder: next })}
          />
          <TextField
            label="帮助说明"
            placeholder="帮助说明"
            value={field.helpText ?? ""}
            onChange={(next) => patch({ helpText: next })}
          />
        </>
      ) : null}
    </div>
  );
}

export { CheckField };
