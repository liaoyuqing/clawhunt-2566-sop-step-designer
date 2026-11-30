/** 日期：TDesign DatePicker；值统一用 YYYY-MM-DD 字符串进出。 */
import { DatePicker } from "tdesign-react";

export interface DateFieldProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  visibleLabel?: string;
  testId?: string;
  placeholder?: string;
  disabled?: boolean;
}

export function DateField({ value, onChange, label, visibleLabel, testId, placeholder, disabled }: DateFieldProps) {
  return (
    <label className="ctl ctl--date">
      <span className={visibleLabel ? "ctl__label" : "ctl__sr-only"}>{visibleLabel ?? label}</span>
      <DatePicker
        value={value || undefined}
        disabled={disabled}
        placeholder={placeholder ?? "请选择日期"}
        format="YYYY-MM-DD"
        data-testid={testId}
        onChange={(next) => onChange(next === undefined || next === null ? "" : String(next))}
      />
    </label>
  );
}
