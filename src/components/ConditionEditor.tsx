import { Button, Select } from "tdesign-react";
import {
  CONDITION_OPERATOR_META,
  describeCondition,
  operatorOptions,
  validateConditionRow,
  type ConditionRow,
} from "../designer/condition";
import { TextField } from "../ui";

export interface ConditionEditorProps {
  rows: ConditionRow[];
  onChange: (rows: ConditionRow[]) => void;
  onAddRow: () => ConditionRow;
}

/**
 * 条件编辑器：字段路径 / 运算符 / 取值三列，可多行。
 * 运算符下拉的选项只来自 CONDITION_OPERATORS（6 种），
 * 否则条件无法真实表达，也就不该被选到（AC4）。
 */
export function ConditionEditor({ rows, onChange, onAddRow }: ConditionEditorProps) {
  const patchRow = (id: string, next: Partial<ConditionRow>) => {
    onChange(rows.map((row) => (row.id === id ? { ...row, ...next } : row)));
  };

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= rows.length) return;
    const next = rows.slice();
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const operatorSelectOptions = operatorOptions().map((option) => ({ label: option.label, value: option.value }));

  return (
    <section className="panel-block" data-testid="condition-editor">
      <header className="panel-block__header">
        <h4 className="panel-block__title">执行条件</h4>
        <span className="panel-block__hint">全部条件同时满足（AND），可加多行</span>
      </header>

      {rows.length === 0 ? (
        <p className="panel-empty">尚未设置条件，该步骤在无前置条件时直接执行</p>
      ) : (
        <div className="condition-table">
          <div className="condition-table__head" aria-hidden="true">
            <span>字段路径</span>
            <span>运算符</span>
            <span>取值</span>
            <span className="condition-table__ops">操作</span>
          </div>
          {rows.map((row, index) => {
            const issues = validateConditionRow(row);
            const meta = CONDITION_OPERATOR_META.find((item) => item.value === row.operator);
            return (
              <div
                key={row.id}
                data-testid={"condition-row-" + index}
                className={"condition-table__row" + (issues.length ? " is-invalid" : "")}
              >
                <TextField
                  label={"条件字段路径 " + (index + 1)}
                  placeholder="business.amount"
                  invalid={issues.some((issue) => issue.field === "fieldPath")}
                  value={row.fieldPath}
                  onChange={(next) => patchRow(row.id, { fieldPath: next })}
                />
                <div className="condition-table__operator" data-testid="operator-select">
                  <Select
                    className="condition-operator"
                    value={row.operator}
                    options={operatorSelectOptions}
                    inputProps={{ "aria-label": "条件运算符 " + (index + 1) } as never}
                    onChange={(next) => patchRow(row.id, { operator: next as ConditionRow["operator"] })}
                  />
                  <span className="condition-table__hint">{meta?.hint}</span>
                </div>
                {meta?.valueKind === "none" ? (
                  <span className="condition-table__na">无需取值</span>
                ) : (
                  <TextField
                    label={"条件取值 " + (index + 1)}
                    placeholder={meta?.valueKind === "list" ? "多个取值用逗号分隔" : "取值"}
                    value={row.value}
                    onChange={(next) => patchRow(row.id, { value: next })}
                  />
                )}
                <div className="condition-table__ops">
                  <Button variant="text" size="small" disabled={index === 0} onClick={() => move(index, -1)}>
                    上移
                  </Button>
                  <Button
                    variant="text"
                    size="small"
                    disabled={index === rows.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    下移
                  </Button>
                  <Button
                    variant="text"
                    theme="danger"
                    size="small"
                    onClick={() => onChange(rows.filter((item) => item.id !== row.id))}
                  >
                    删除
                  </Button>
                </div>
                <p className="condition-table__detail">{describeCondition(row)}</p>
              </div>
            );
          })}
        </div>
      )}

      <Button theme="default" variant="outline" onClick={() => onChange([...rows, onAddRow()])}>
        添加条件
      </Button>
    </section>
  );
}
