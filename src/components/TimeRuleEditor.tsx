import { useEffect, useMemo, useState } from "react";
import {
  TIME_BASES,
  TIME_UNITS,
  buildPreview,
  previewText,
  validateTimeRule,
  type TimeRule,
} from "../engine/timeRule";
import type { CalendarOptions } from "../engine/calendar";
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
  const [offsetText, setOffsetText] = useState(String(rule.offset));

  useEffect(() => {
    setOffsetText(String(rule.offset));
  }, [rule.offset]);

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

  const commitOffset = (raw: string) => {
    const trimmed = raw.trim().replace(/^＋/, "+").replace(/^－/, "-");
    if (trimmed === "" || trimmed === "-") {
      setOffsetText(trimmed);
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
      setOffsetText(raw);
      return;
    }
    patch({ offset: parsed });
  };

  return (
    <section className="panel-block" data-testid="time-rule-editor">
      <h4 className="panel-block__title">时限规则</h4>

      <div className="field-row">
        <label className="field-row__label">基准</label>
        <div className="radio-group" role="radiogroup" aria-label="时限基准">
          {TIME_BASES.map((item) => (
            <label key={item.value} className={"chip" + (rule.base === item.value ? " chip--active" : "")}>
              <input
                type="radio"
                name="time-base"
                value={item.value}
                aria-label={item.label}
                checked={rule.base === item.value}
                onChange={() =>
                  patch(
                    item.value === "business_date"
                      ? { base: item.value, baseLabel: rule.baseLabel ?? "活动开始", fieldPath: rule.fieldPath ?? "business.event_start_at" }
                      : { base: item.value, baseLabel: undefined },
                  )
                }
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </div>
      <p className="field-row__hint">
        {TIME_BASES.find((item) => item.value === rule.base)?.hint}
      </p>

      {rule.base === "business_date" ? (
        <div className="field-row">
          <label className="field-row__label" htmlFor="time-field-path">
            日期字段
          </label>
          <BusinessDatePicker
            value={rule.fieldPath ?? ""}
            onChange={(fieldPath, label) => patch({ fieldPath, baseLabel: label })}
          />
        </div>
      ) : null}

      <div className="field-row">
        <label className="field-row__label" htmlFor="time-offset">
          偏移量
        </label>
        <div className="offset-input">
          <button
            type="button"
            className="icon-button"
            aria-label="偏移量减一"
            onClick={() => patch({ offset: rule.offset - 1 })}
          >
            −
          </button>
          <input
            id="time-offset"
            className="text-input text-input--number"
            inputMode="numeric"
            value={offsetText}
            onChange={(event) => {
              const next = event.target.value;
              setOffsetText(next);
              commitOffset(next);
            }}
            onBlur={() => commitOffset(offsetText)}
          />
          <button
            type="button"
            className="icon-button"
            aria-label="偏移量加一"
            onClick={() => patch({ offset: rule.offset + 1 })}
          >
            ＋
          </button>
          <span className="field-row__hint">可为负数，例如 -10 表示提前 10 个单位</span>
        </div>
      </div>

      <div className="field-row">
        <label className="field-row__label">单位</label>
        <div className="radio-group" role="radiogroup" aria-label="时限单位">
          {TIME_UNITS.map((item) => (
            <label key={item.value} className={"chip" + (rule.unit === item.value ? " chip--active" : "")}>
              <input
                type="radio"
                name="time-unit"
                value={item.value}
                aria-label={item.label}
                checked={rule.unit === item.value}
                onChange={() => patch({ unit: item.value })}
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </div>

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
