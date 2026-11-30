import { useMemo } from "react";
import { Button } from "tdesign-react";
import {
  TIME_BASES,
  TIME_UNITS,
  buildPreview,
  previewText,
  validateTimeRule,
  type TimeRule,
} from "../engine/timeRule";
import type { CalendarOptions } from "../engine/calendar";
import { FieldRow, NumberField, RadioField } from "../ui";
import { BusinessDatePicker } from "./BusinessDatePicker";

/** 基准时刻的演示取值：工作日内的上午 10:00，便于人工核对 */
export const DEMO_ANCHOR = new Date(2026, 2, 2, 10, 0, 0, 0);

export interface TimeRuleEditorProps {
  rule: TimeRule;
  onChange: (rule: TimeRule) => void;
  /** 业务对象日期字段的演示值，来自业务对象桩 */
  businessDate?: Date;
  calendar?: CalendarOptions;
}

export function TimeRuleEditor({ rule, onChange, businessDate, calendar }: TimeRuleEditorProps) {
  const errors = validateTimeRule(rule);

  const anchor = rule.base === "business_date" ? (businessDate ?? DEMO_ANCHOR) : DEMO_ANCHOR;

  const preview = useMemo(() => {
    if (errors.length > 0) return null;
    try {
      return buildPreview(rule, { anchor, ...calendar });
    } catch {
      return null;
    }
  }, [rule, anchor, calendar, errors.length]);

  const patch = (next: Partial<TimeRule>) => onChange({ ...rule, ...next });

  return (
    <section className="panel-block" data-testid="time-rule-editor">
      <h4 className="panel-block__title">时限规则</h4>

      <FieldRow label="基准" hint={TIME_BASES.find((item) => item.value === rule.base)?.hint}>
        <RadioField
          label="时限基准"
          value={rule.base}
          options={TIME_BASES.map((item) => ({ label: item.label, value: item.value }))}
          onChange={(value) =>
            patch(
              value === "business_date"
                ? {
                    base: "business_date",
                    baseLabel: rule.baseLabel ?? "活动开始",
                    fieldPath: rule.fieldPath ?? "business.event_start_at",
                  }
                : { base: value as TimeRule["base"], baseLabel: undefined },
            )
          }
        />
      </FieldRow>

      {rule.base === "business_date" ? (
        <FieldRow label="日期字段">
          <BusinessDatePicker
            value={rule.fieldPath ?? ""}
            onChange={(fieldPath, label) => patch({ fieldPath, baseLabel: label })}
          />
        </FieldRow>
      ) : null}

      <FieldRow label="偏移量" hint="可为负数，例如 -10 表示提前 10 个单位">
        <div className="offset-input">
          <Button
            theme="default"
            variant="outline"
            shape="square"
            aria-label="偏移量减一"
            onClick={() => patch({ offset: rule.offset - 1 })}
          >
            −
          </Button>
          <NumberField
            label="偏移量"
            testId="offset-input"
            value={rule.offset}
            onChange={(next) => patch({ offset: next ?? 0 })}
          />
          <Button
            theme="default"
            variant="outline"
            shape="square"
            aria-label="偏移量加一"
            onClick={() => patch({ offset: rule.offset + 1 })}
          >
            ＋
          </Button>
        </div>
      </FieldRow>

      <FieldRow label="单位">
        <RadioField
          label="时限单位"
          value={rule.unit}
          options={TIME_UNITS.map((item) => ({ label: item.label, value: item.value }))}
          onChange={(value) => patch({ unit: value as TimeRule["unit"] })}
        />
      </FieldRow>

      <div className="preview-box" data-testid="time-rule-preview">
        <div className="preview-box__label">实时预览</div>
        <div className="preview-box__text" data-testid="time-rule-text">
          {errors.length > 0 ? errors[0] : previewText(rule, { businessDateLabel: rule.baseLabel })}
        </div>
        {preview ? (
          <div className="preview-box__meta">
            基准 {preview.anchorText} → 到期 {preview.deadlineText}
          </div>
        ) : null}
      </div>
      {errors.length > 0 ? (
        <ul className="issue-list">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
