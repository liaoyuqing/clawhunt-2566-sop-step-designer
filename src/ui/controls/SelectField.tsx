/**
 * 下拉：TDesign Select。选项由调用方给，闭集由调用方保证（AC4 的六运算符）。
 * jsdom 下点右侧箭头才展开面板，测试用它打开后断言真实 .t-select-option。
 */
import { Select } from "tdesign-react";

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectFieldProps {
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<SelectOption>;
  label: string;
  testId?: string;
  placeholder?: string;
  invalid?: boolean;
  disabled?: boolean;
}

export function SelectField({
  value,
  onChange,
  options,
  label,
  testId,
  placeholder,
  invalid,
  disabled,
}: SelectFieldProps) {
  return (
    <Select
      value={value}
      placeholder={placeholder}
      status={invalid ? "error" : undefined}
      disabled={disabled}
      options={options.map((option) => ({ label: option.label, value: option.value }))}
      inputProps={{ "aria-label": label } as never}
      data-testid={testId && testId + "-host"}
      onChange={(next) => {
        const text = String(next);
        if (!options.some((option) => option.value === text)) return;
        onChange(text);
      }}
    />
  );
}
