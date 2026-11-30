/** 单行文本：TDesign Input；可访问名靠外层 label 承载，data-testid 落到内部包裹节点。 */
import { Input } from "tdesign-react";

export interface TextFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** 可访问名（读屏与 getByLabelText 用） */
  label: string;
  /** 可见标签文字；为空时标签只对读屏可见 */
  visibleLabel?: string;
  placeholder?: string;
  maxLength?: number;
  invalid?: boolean;
  disabled?: boolean;
  testId?: string;
  onEnter?: () => void;
}

export function TextField({
  value,
  onChange,
  label,
  visibleLabel,
  placeholder,
  maxLength,
  invalid,
  disabled,
  testId,
  onEnter,
}: TextFieldProps) {
  return (
    <label className="ctl ctl--text">
      <span className={visibleLabel ? "ctl__label" : "ctl__sr-only"}>{visibleLabel ?? label}</span>
      <Input
        value={value}
        placeholder={placeholder}
        maxlength={maxLength}
        status={invalid ? "error" : undefined}
        disabled={disabled}
        data-testid={testId}
        onChange={(next) => onChange(String(next))}
        onEnter={onEnter}
      />
    </label>
  );
}
