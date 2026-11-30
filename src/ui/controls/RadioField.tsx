/** 单选组：TDesign Radio.Group；组标签由 role="group" 容器承载。 */
import { Radio } from "tdesign-react";
import { groupProps } from "../a11y";

export interface RadioOption {
  label: string;
  value: string;
}

export interface RadioFieldProps {
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<RadioOption>;
  label: string;
  disabled?: boolean;
}

export function RadioField({ value, onChange, options, label, disabled }: RadioFieldProps) {
  return (
    <div className="ctl ctl--radio" {...groupProps(label)}>
      <Radio.Group
        disabled={disabled}
        value={value}
        onChange={(next) => onChange(String(next))}
        options={options.map((option) => ({ label: option.label, value: option.value }))}
      />
    </div>
  );
}
