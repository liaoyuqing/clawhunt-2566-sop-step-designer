import { useState } from "react";
import {
  CONDITION_OPERATORS,
  CONDITION_OPERATOR_META,
  describeCondition,
  operatorOptions,
  validateConditionRow,
  type ConditionOperator,
  type ConditionRow,
} from "../designer/condition";

export interface ConditionEditorProps {
  rows: ConditionRow[];
  onChange: (rows: ConditionRow[]) => void;
  onAddRow: () => ConditionRow;
}

/**
 * 条件编辑器：字段路径 / 运算符 / 取值三列，可多行。
 * 运算符下拉的选项只来自 CONDITION_OPERATORS（6 种），
 * 否则条件无法真实表达，也就不该被选到。
 */
export function ConditionEditor({ rows, onChange, onAddRow }: ConditionEditorProps) {
  const [active, setActive] = useState<string | null>(null);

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

  return (
    <section className="panel-block" data-testid="condition-editor">
      <header className="panel-block__header">
        <h4 className="panel-block__title">执行条件</h4>
        <span className="panel-block__hint">全部条件同时满足（AND），可加多行</span>
      </header>

      {rows.length === 0 ? (
        <p className="panel-empty">尚未设置条件，该步骤在无前置条件时直接执行</p>
      ) : (
        <table className="condition-table">
          <thead>
            <tr>
              <th>字段路径</th>
              <th>运算符</th>
              <th>取值</th>
              <th className="condition-table__ops">操作</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const issues = validateConditionRow(row);
              const meta = CONDITION_OPERATOR_META.find((item) => item.value === row.operator);
              return (
                <tr key={row.id} data-testid={"condition-row-" + index} className={issues.length ? "is-invalid" : ""}>
                  <td>
                    <input
                      className="text-input"
                      aria-label={"条件字段路径 " + (index + 1)}
                      value={row.fieldPath}
                      placeholder="business.amount"
                      onChange={(event) => patchRow(row.id, { fieldPath: event.target.value })}
                    />
                  </td>
                  <td>
                    <select
                      className="select-input"
                      data-testid="operator-select"
                      aria-label={"条件运算符 " + (index + 1)}
                      value={row.operator}
                      onChange={(event) => {
                        const value = event.target.value;
                        if (!(CONDITION_OPERATORS as ReadonlyArray<string>).includes(value)) return;
                        patchRow(row.id, { operator: value as ConditionOperator });
                      }}
                    >
                      {operatorOptions().map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <span className="condition-table__hint">{meta?.hint}</span>
                  </td>
                  <td>
                    {meta?.valueKind === "none" ? (
                      <span className="condition-table__na">无需取值</span>
                    ) : (
                      <input
                        className="text-input"
                        aria-label={"条件取值 " + (index + 1)}
                        value={row.value}
                        placeholder={meta?.valueKind === "list" ? "多个取值用逗号分隔" : "取值"}
                        onChange={(event) => patchRow(row.id, { value: event.target.value })}
                      />
                    )}
                  </td>
                  <td className="condition-table__ops">
                    <button type="button" className="link-button" onClick={() => move(index, -1)} disabled={index === 0}>
                      上移
                    </button>
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => move(index, 1)}
                      disabled={index === rows.length - 1}
                    >
                      下移
                    </button>
                    <button
                      type="button"
                      className="link-button link-button--danger"
                      onClick={() => onChange(rows.filter((item) => item.id !== row.id))}
                    >
                      删除
                    </button>
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => setActive(active === row.id ? null : row.id)}
                    >
                      {active === row.id ? "收起" : "说明"}
                    </button>
                  </td>
                  {active === row.id ? (
                    <td className="condition-table__detail" colSpan={4}>
                      {describeCondition(row)}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <button type="button" className="secondary-button" onClick={() => onChange([...rows, onAddRow()])}>
        添加条件
      </button>
    </section>
  );
}
