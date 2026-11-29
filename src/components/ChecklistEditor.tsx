import { useState } from "react";
import type { CheckItem } from "../model/step";

export interface ChecklistEditorProps {
  items: CheckItem[];
  onChange: (items: CheckItem[]) => void;
  onAddItem: () => CheckItem;
}

/** 检查项编辑：增删、排序、必填开关 */
export function ChecklistEditor({ items, onChange, onAddItem }: ChecklistEditorProps) {
  const [draft, setDraft] = useState("");

  const patch = (id: string, next: Partial<CheckItem>) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...next } : item)));
  };

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = items.slice();
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const addByDraft = () => {
    const label = draft.trim();
    if (!label) return;
    onChange([...items, { ...onAddItem(), label }]);
    setDraft("");
  };

  return (
    <section className="panel-block" data-testid="checklist-editor">
      <header className="panel-block__header">
        <h4 className="panel-block__title">检查项</h4>
        <span className="panel-block__hint">执行人按顺序勾选，必填项未勾选不能提交</span>
      </header>

      {items.length === 0 ? (
        <p className="panel-empty">还没有检查项</p>
      ) : (
        <ol className="checklist">
          {items.map((item, index) => (
            <li key={item.id} className="checklist__item" data-testid={"checkitem-" + index}>
              <span className="checklist__index">{index + 1}</span>
              <input
                className="text-input"
                aria-label={"检查项 " + (index + 1)}
                value={item.label}
                onChange={(event) => patch(item.id, { label: event.target.value })}
              />
              <label className="switch">
                <input
                  type="checkbox"
                  checked={item.required}
                  onChange={(event) => patch(item.id, { required: event.target.checked })}
                />
                <span>{item.required ? "必填" : "可选"}</span>
              </label>
              <span className="checklist__ops">
                <button type="button" className="link-button" onClick={() => move(index, -1)} disabled={index === 0}>
                  上移
                </button>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => move(index, 1)}
                  disabled={index === items.length - 1}
                >
                  下移
                </button>
                <button
                  type="button"
                  className="link-button link-button--danger"
                  onClick={() => onChange(items.filter((row) => row.id !== item.id))}
                >
                  删除
                </button>
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="inline-add">
        <input
          className="text-input"
          aria-label="新检查项"
          placeholder="例如：现场照片已上传"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addByDraft();
            }
          }}
        />
        <button type="button" className="secondary-button" onClick={addByDraft}>
          添加到检查项
        </button>
        <button type="button" className="link-button" onClick={() => onChange([...items, onAddItem()])}>
          追加空行
        </button>
      </div>
    </section>
  );
}
