import { useState } from "react";
import { Button } from "tdesign-react";
import type { CheckItem } from "../model/step";
import { SwitchField, TextField } from "../ui";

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
              <TextField
                label={"检查项 " + (index + 1)}
                value={item.label}
                onChange={(next) => patch(item.id, { label: next })}
              />
              <SwitchField
                label={"检查项必填 " + (index + 1)}
                testId={"checkitem-required-" + index}
                checked={item.required}
                labelText={item.required ? "必填" : "可选"}
                onChange={(checked) => patch(item.id, { required: checked })}
              />
              <span className="checklist__ops">
                <Button variant="text" size="small" disabled={index === 0} onClick={() => move(index, -1)}>
                  上移
                </Button>
                <Button
                  variant="text"
                  size="small"
                  disabled={index === items.length - 1}
                  onClick={() => move(index, 1)}
                >
                  下移
                </Button>
                <Button
                  variant="text"
                  theme="danger"
                  size="small"
                  onClick={() => onChange(items.filter((row) => row.id !== item.id))}
                >
                  删除
                </Button>
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="inline-add">
        <TextField
          label="新检查项"
          placeholder="例如：现场照片已上传"
          value={draft}
          onChange={setDraft}
          onEnter={addByDraft}
        />
        <Button theme="default" variant="outline" onClick={addByDraft}>
          添加到检查项
        </Button>
        <Button variant="text" onClick={() => onChange([...items, onAddItem()])}>
          追加空行
        </Button>
      </div>
    </section>
  );
}
