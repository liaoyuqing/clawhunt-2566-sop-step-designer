import { useState } from "react";
import type { FieldOptionItem } from "../designer/fieldTypes";
import { requireFieldType } from "../designer/fieldTypes";
import type { FormField } from "../schema/outputSchema";
import { validateFieldId } from "../schema/outputSchema";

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

  return (
    <div className="field-editor" data-testid={"field-editor-" + field.id}>
      <div className="field-row">
        <label className="field-row__label">标签</label>
        <input
          className="text-input"
          aria-label="字段标签"
          value={field.label}
          onChange={(event) => patch({ label: event.target.value })}
        />
      </div>
      <div className="field-row">
        <label className="field-row__label">字段标识</label>
        <input
          className={"text-input" + (idIssues.length ? " text-input--invalid" : "")}
          aria-label="字段标识"
          value={field.id}
          onChange={(event) => patch({ id: event.target.value })}
        />
      </div>
      {idIssues.length > 0 ? <p className="field-row__error">{idIssues[0]}</p> : null}

      <div className="field-row">
        <label className="field-row__label">必填</label>
        <label className="switch">
          <input
            type="checkbox"
            aria-label="必填开关"
            checked={field.required}
            onChange={(event) => patch({ required: event.target.checked })}
          />
          <span>{field.required ? "必填" : "选填"}</span>
        </label>
      </div>

      {descriptor.supportsRange ? (
        <div className="field-row field-row--split">
          <label className="field-row__label">取值范围</label>
          <input
            className="text-input"
            aria-label="最小值"
            placeholder="最小"
            value={field.min === undefined ? "" : String(field.min)}
            onChange={(event) => patch({ min: event.target.value === "" ? undefined : event.target.value })}
          />
          <span className="field-row__sep">~</span>
          <input
            className="text-input"
            aria-label="最大值"
            placeholder="最大"
            value={field.max === undefined ? "" : String(field.max)}
            onChange={(event) => patch({ max: event.target.value === "" ? undefined : event.target.value })}
          />
        </div>
      ) : null}

      {descriptor.optionSource ? (
        <div className="field-row field-row--stack">
          <label className="field-row__label">选项来源</label>
          <div className="radio-group">
            <label className={"chip" + (options?.kind === "dictionary" ? " chip--active" : "")}>
              <input
                type="radio"
                name={"option-source-" + field.id}
                value="dictionary"
                checked={options?.kind === "dictionary"}
                onChange={() => setOptionSource("dictionary")}
              />
              <span>字典编码</span>
            </label>
            <label className={"chip" + (options?.kind === "static" ? " chip--active" : "")}>
              <input
                type="radio"
                name={"option-source-" + field.id}
                value="static"
                checked={options?.kind === "static"}
                onChange={() => setOptionSource("static")}
              />
              <span>固定选项</span>
            </label>
          </div>
          {options?.kind === "dictionary" ? (
            <input
              className="text-input"
              aria-label="字典编码"
              placeholder="例如 dict_priority"
              value={dictionaryCode}
              onChange={(event) => {
                if (options.kind !== "dictionary") return;
                patch({ options: { ...options, dictionaryCode: event.target.value } });
              }}
            />
          ) : null}
          {options?.kind === "static" ? (
            <ul className="option-list">
              {staticItems.map((item, index) => (
                <li key={index} className="option-list__row">
                  <input
                    className="text-input"
                    aria-label={"选项名称 " + (index + 1)}
                    value={item.label}
                    onChange={(event) => {
                      const next = staticItems.map((row, i) =>
                        i === index ? { ...row, label: event.target.value } : row,
                      );
                      updateStaticItems(next);
                    }}
                  />
                  <input
                    className="text-input"
                    aria-label={"选项值 " + (index + 1)}
                    value={item.value}
                    onChange={(event) => {
                      const next = staticItems.map((row, i) =>
                        i === index ? { ...row, value: event.target.value } : row,
                      );
                      updateStaticItems(next);
                    }}
                  />
                  <button
                    type="button"
                    className="link-button link-button--danger"
                    onClick={() => updateStaticItems(staticItems.filter((_row, i) => i !== index))}
                  >
                    删除
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    updateStaticItems([...staticItems, { label: "选项 " + (staticItems.length + 1), value: "opt_" + (staticItems.length + 1) }])
                  }
                >
                  添加选项
                </button>
              </li>
            </ul>
          ) : null}
        </div>
      ) : null}

      {descriptor.multiValue ? (
        <div className="field-row">
          <label className="field-row__label">条数上限</label>
          <input
            className="text-input"
            aria-label="条数上限"
            type="number"
            min={1}
            value={field.maxItems ?? 5}
            onChange={(event) => patch({ maxItems: Number(event.target.value) })}
          />
        </div>
      ) : null}

      <div className="field-editor__footer">
        <button type="button" className="link-button" onClick={() => setShowAdvanced(!showAdvanced)}>
          {showAdvanced ? "收起说明" : "占位与说明"}
        </button>
        <button type="button" className="link-button link-button--danger" onClick={onRemove}>
          删除字段
        </button>
      </div>
      {showAdvanced ? (
        <>
          <input
            className="text-input"
            aria-label="占位提示"
            placeholder="占位提示"
            value={field.placeholder ?? ""}
            onChange={(event) => patch({ placeholder: event.target.value })}
          />
          <input
            className="text-input"
            aria-label="帮助说明"
            placeholder="帮助说明"
            value={field.helpText ?? ""}
            onChange={(event) => patch({ helpText: event.target.value })}
          />
        </>
      ) : null}
    </div>
  );
}
