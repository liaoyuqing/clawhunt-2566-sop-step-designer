import { useEffect, useState } from "react";
import { ESCALATION_MODES, type StepProperties } from "../model/step";
import { findPosition, searchPositions, type PositionOption } from "../mock/positions";
import { TimeRuleEditor } from "./TimeRuleEditor";
import { ConditionEditor } from "./ConditionEditor";
import { ChecklistEditor } from "./ChecklistEditor";
import { AssetsPanel } from "./AssetsPanel";

export interface StepPropertiesPanelProps {
  step: StepProperties;
  onChange: (step: StepProperties) => void;
  onAddCondition: () => StepProperties["conditions"][number];
  onAddCheckItem: () => StepProperties["checkItems"][number];
  onAddScript: () => StepProperties["assets"]["scripts"][number];
  onAddKnowledge: () => StepProperties["assets"]["knowledgeDocs"][number];
}

/** 步骤属性面板：名称 / 岗位 / 时限 / 跳过 / 升级 / 条件 / 检查项 / 关联资产 */
export function StepPropertiesPanel({
  step,
  onChange,
  onAddCondition,
  onAddCheckItem,
  onAddScript,
  onAddKnowledge,
}: StepPropertiesPanelProps) {
  const patch = (next: Partial<StepProperties>) => onChange({ ...step, ...next });

  return (
    <div className="step-properties" data-testid="step-properties-panel">
      <section className="panel-block">
        <h4 className="panel-block__title">基本信息</h4>
        <div className="field-row">
          <label className="field-row__label" htmlFor="step-name">
            步骤名称
          </label>
          <input
            id="step-name"
            className="text-input"
            value={step.name}
            maxLength={40}
            placeholder="例如：确认活动物料"
            onChange={(event) => patch({ name: event.target.value })}
          />
        </div>
        <div className="field-row">
          <label className="field-row__label" htmlFor="step-position">
            执行岗位
          </label>
          <PositionSelect value={step.positionCode} onChange={(code) => patch({ positionCode: code })} />
        </div>
        <div className="field-row">
          <label className="field-row__label">可跳过</label>
          <label className="switch" data-testid="skippable-switch">
            <input
              type="checkbox"
              checked={step.skippable}
              onChange={(event) => patch({ skippable: event.target.checked })}
            />
            <span>{step.skippable ? "允许跳过" : "必须执行"}</span>
          </label>
        </div>
        <div className="field-row">
          <label className="field-row__label">升级方式</label>
          <div className="radio-group" role="radiogroup" aria-label="升级方式">
            {ESCALATION_MODES.map((item) => (
              <label key={item.value} className={"chip" + (step.escalation === item.value ? " chip--active" : "")}>
                <input
                  type="radio"
                  name="escalation"
                  value={item.value}
                  aria-label={item.label}
                  checked={step.escalation === item.value}
                  onChange={() => patch({ escalation: item.value })}
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
          <p className="field-row__hint">
            {ESCALATION_MODES.find((item) => item.value === step.escalation)?.hint}
          </p>
        </div>
      </section>

      <TimeRuleEditor
        rule={step.timeRule}
        onChange={(timeRule) => patch({ timeRule })}
        businessDate={new Date(2026, 2, 6, 9, 0, 0, 0)}
      />

      <ConditionEditor
        rows={step.conditions}
        onChange={(conditions) => patch({ conditions })}
        onAddRow={onAddCondition}
      />

      <ChecklistEditor
        items={step.checkItems}
        onChange={(checkItems) => patch({ checkItems })}
        onAddItem={onAddCheckItem}
      />

      <AssetsPanel
        assets={step.assets}
        onChange={(assets) => patch({ assets })}
        onAddScript={onAddScript}
        onAddKnowledge={onAddKnowledge}
      />
    </div>
  );
}

interface PositionSelectProps {
  value: string;
  onChange: (code: string) => void;
}

/** 岗位字典下拉：输入关键字检索，选中后回显「部门 · 岗位」 */
export function PositionSelect({ value, onChange }: PositionSelectProps) {
  const [options, setOptions] = useState<PositionOption[]>([]);
  const [keyword, setKeyword] = useState("");
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<PositionOption | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void searchPositions("").then((list) => {
      if (!cancelled) setOptions(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!value) {
      setCurrent(undefined);
      return;
    }
    void findPosition(value).then((found) => {
      if (!cancelled) setCurrent(found);
    });
    return () => {
      cancelled = true;
    };
  }, [value]);

  const onKeyword = async (text: string) => {
    setKeyword(text);
    const list = await searchPositions(text);
    setOptions(list);
  };

  return (
    <div className="picker" data-testid="position-select">
      <button type="button" className="picker__trigger" onClick={() => setOpen(!open)} aria-label="选择执行岗位">
        {current ? current.deptName + " · " + current.name : "选择执行岗位"}
        <span className="picker__caret">{open ? "▴" : "▾"}</span>
      </button>
      {open ? (
        <div className="picker__panel">
          <input
            className="text-input"
            aria-label="搜索岗位"
            placeholder="按岗位名或部门搜索"
            value={keyword}
            onChange={(event) => {
              void onKeyword(event.target.value);
            }}
          />
          <ul className="picker__list">
            {options.length === 0 ? <li className="panel-empty">没有匹配的岗位</li> : null}
            {options.map((item) => (
              <li key={item.code}>
                <button
                  type="button"
                  className={"picker__item" + (item.code === value ? " picker__item--active" : "")}
                  onClick={() => {
                    onChange(item.code);
                    setOpen(false);
                  }}
                >
                  <span>{item.deptName + " · " + item.name}</span>
                  <span className="picker__code">{item.code}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
