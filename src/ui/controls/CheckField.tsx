/** 多选组：TDesign Checkbox.Group，与单选共用 {label,value} 选项。 */
import { Checkbox } from "tdesign-react";
import { groupProps } from "../a11y";

export interface CheckFieldProps {
  values: string[];
  onChange: (values: string[]) => void;
  options: ReadonlyArray<{ label: string; value: string }>;
  label: string;
  disabled?: boolean;
}

export function CheckField({ values, onChange, options, label, disabled }: CheckFieldProps) {
  return (
    <div className="ctl ctl--checkbox" {...groupProps(label)}>
      <Checkbox.Group
        disabled={disabled}
        value={values}
        onChange={(next) => onChange(((next as string[]) ?? []).slice())}
        options={options.map((option) => ({ label: option.label, value: option.value }))}
      />
    </div>
  );
}
