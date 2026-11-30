/** 数字：TDesign InputNumber；可访问名由外层 label 承载。 */
import { InputNumber } from "tdesign-react";

export interface NumberFieldProps {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  label: string;
  visibleLabel?: string;
  testId?: string;
  min?: number;
  max?: number;
  step?: number;
  theme?: "normal" | "row";
  placeholder?: string;
  disabled?: boolean;
}

export function NumberField({
  value,
  onChange,
  label,
  visibleLabel,
  testId,
  min,
  max,
  step = 1,
  theme = "normal",
  placeholder,
  disabled,
}: NumberFieldProps) {
  return (
    <label className="ctl ctl--number">
      <span className={visibleLabel ? "ctl__label" : "ctl__sr-only"}>{visibleLabel ?? label}</span>
      <InputNumber
        value={value}
        min={min}
        max={max}
        step={step}
        theme={theme}
        placeholder={placeholder}
        disabled={disabled}
        data-testid={testId}
        onChange={(next) => onChange(next === null || next === undefined ? undefined : Number(next))}
      />
    </label>
  );
}
