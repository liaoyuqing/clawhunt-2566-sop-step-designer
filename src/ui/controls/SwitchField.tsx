/** 开关：TDesign Switch；交互语义挂在自有节点上（Switch 根节点不吃 aria-label）。 */
import { Switch } from "tdesign-react";

export interface SwitchFieldProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  testId?: string;
  /** 开关右侧文字，例如「允许跳过 / 必须执行」 */
  labelText?: string;
}

export function SwitchField({ checked, onChange, label, testId, labelText }: SwitchFieldProps) {
  return (
    <span className="switch-field" data-testid={testId} data-switch-label={label} data-switch-value={checked ? "on" : "off"}>
      <Switch value={checked} onChange={(next) => onChange(Boolean(next))} />
      {labelText ? <span className="switch-field__text">{labelText}</span> : null}
    </span>
  );
}
