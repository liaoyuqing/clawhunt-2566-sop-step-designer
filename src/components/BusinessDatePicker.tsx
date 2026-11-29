import { useState } from "react";

/** 业务对象日期字段字典（来自业务对象桩，依赖 S2-WB 业务模型定义） */
export const BUSINESS_DATE_FIELDS: ReadonlyArray<{ path: string; label: string; demo: string }> = [
  { path: "business.event_start_at", label: "活动开始", demo: "2026-03-06" },
  { path: "business.event_end_at", label: "活动结束", demo: "2026-03-08" },
  { path: "business.contract_sign_at", label: "合同签署", demo: "2026-03-10" },
  { path: "business.renew_due_at", label: "续费到期", demo: "2026-04-01" },
];

export interface BusinessDatePickerProps {
  value: string;
  onChange: (fieldPath: string, label: string) => void;
}

/** 业务对象日期字段选择器 */
export function BusinessDatePicker({ value, onChange }: BusinessDatePickerProps) {
  const [open, setOpen] = useState(false);
  const current = BUSINESS_DATE_FIELDS.find((item) => item.path === value);
  return (
    <div className="picker">
      <button type="button" className="picker__trigger" onClick={() => setOpen(!open)}>
        {current ? current.label + "（" + current.path + "）" : "选择日期字段"}
        <span className="picker__caret">{open ? "▴" : "▾"}</span>
      </button>
      {open ? (
        <ul className="picker__list">
          {BUSINESS_DATE_FIELDS.map((item) => (
            <li key={item.path}>
              <button
                type="button"
                className={"picker__item" + (item.path === value ? " picker__item--active" : "")}
                onClick={() => {
                  onChange(item.path, item.label);
                  setOpen(false);
                }}
              >
                <span>{item.label}</span>
                <span className="picker__code">{item.path}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
