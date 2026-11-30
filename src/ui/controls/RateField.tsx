/** 评分：TDesign Rate；值仍是数字，上下限由 count 控制。 */
import { Rate } from "tdesign-react";

export interface RateFieldProps {
  value: number;
  onChange?: (value: number) => void;
  count?: number;
  disabled?: boolean;
  label: string;
}

export function RateField({ value, onChange, count = 5, disabled, label }: RateFieldProps) {
  return (
    <span className="rate-field" data-rate-label={label}>
      <Rate value={value} count={count} disabled={disabled} onChange={(next) => onChange?.(Number(next))} />
    </span>
  );
}
