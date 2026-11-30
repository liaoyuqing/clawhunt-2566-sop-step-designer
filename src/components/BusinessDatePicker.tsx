import { useMemo } from "react";
import { Select } from "tdesign-react";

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

/** 业务对象日期字段选择器：TDesign Select，选项带字段路径，选中即回写标签 */
export function BusinessDatePicker({ value, onChange }: BusinessDatePickerProps) {
  const options = useMemo(
    () =>
      BUSINESS_DATE_FIELDS.map((item) => ({
        label: item.label + "（" + item.path + "）",
        value: item.path,
      })),
    [],
  );

  return (
    <Select
      className="business-date-picker"
      data-testid="business-date-picker"
      value={value}
      placeholder="选择日期字段"
      options={options}
      inputProps={{ "aria-label": "业务对象日期字段" } as never}
      onChange={(next) => {
        const path = String(next ?? "");
        const found = BUSINESS_DATE_FIELDS.find((item) => item.path === path);
        if (!found) return;
        onChange(found.path, found.label);
      }}
    />
  );
}
