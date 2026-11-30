import { useEffect, useMemo, useState } from "react";
import { Select } from "tdesign-react";
import { ESCALATION_MODES, type StepProperties } from "../model/step";
import { findPosition, searchPositions, type PositionOption } from "../mock/positions";
import { FieldRow, RadioField, SwitchField, TextField } from "../ui";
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
        <FieldRow label="步骤名称" htmlFor="step-name">
          <TextField
            label="步骤名称"
            value={step.name}
            maxLength={40}
            placeholder="例如：确认活动物料"
            onChange={(name) => patch({ name })}
          />
        </FieldRow>
        <FieldRow label="执行岗位">
          <PositionSelect value={step.positionCode} onChange={(code) => patch({ positionCode: code })} />
        </FieldRow>
        <FieldRow label="可跳过">
          <SwitchField
            label="可跳过"
            testId="skippable-switch"
            checked={step.skippable}
            labelText={step.skippable ? "允许跳过" : "必须执行"}
            onChange={(checked) => patch({ skippable: checked })}
          />
        </FieldRow>
        <FieldRow
          label="升级方式"
          hint={ESCALATION_MODES.find((item) => item.value === step.escalation)?.hint}
        >
          <RadioField
            label="升级方式"
            value={step.escalation}
            options={ESCALATION_MODES.map((item) => ({ label: item.label, value: item.value }))}
            onChange={(value) => patch({ escalation: value as StepProperties["escalation"] })}
          />
        </FieldRow>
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

/**
 * 岗位字典下拉：TDesign Select（可搜索）。选项来自 mock 岗位字典，
 * 选中后回显「部门 · 岗位」。
 */
export function PositionSelect({ value, onChange }: PositionSelectProps) {
  const [options, setOptions] = useState<PositionOption[]>([]);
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

  const selectOptions = useMemo(
    () => options.map((item) => ({ label: item.deptName + " · " + item.name, value: item.code })),
    [options],
  );

  return (
    <div className="position-select" data-testid="position-select">
      <Select
        value={value}
        filterable
        clearable
        placeholder="选择执行岗位"
        options={selectOptions}
        inputProps={{ "aria-label": "选择执行岗位" } as never}
        onChange={(next) => onChange(String(next ?? ""))}
        onSearch={(keyword) => {
          void searchPositions(keyword).then((list) => setOptions(list));
        }}
      />
      {current ? (
        <span className="position-select__code">{current.deptName + " · " + current.name}</span>
      ) : (
        <span className="position-select__code position-select__code--empty">尚未选择岗位</span>
      )}
    </div>
  );
}
