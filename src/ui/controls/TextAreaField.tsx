/** 多行文本：TDesign Textarea；把内部 textarea 暴露出来供变量按光标插入。 */
import type { RefObject } from "react";
import { Textarea } from "tdesign-react";

export interface TextAreaFieldProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
  testId?: string;
  /** 宿主节点：调用方用它取内部 textarea 做光标插入 */
  hostRef?: RefObject<HTMLLabelElement>;
}

export function TextAreaField({ value, onChange, label, placeholder, rows = 3, disabled, testId, hostRef }: TextAreaFieldProps) {
  return (
    <label className="ctl ctl--area" ref={hostRef}>
      <span className="ctl__sr-only">{label}</span>
      <Textarea
        value={value}
        placeholder={placeholder}
        autosize={{ minRows: rows }}
        disabled={disabled}
        data-testid={testId}
        onChange={(next) => onChange(String(next))}
      />
    </label>
  );
}

/** 取宿主里真正的 textarea，兼容「还没渲染出控件」的情况 */
export function textareaOf(host: HTMLElement | null): HTMLTextAreaElement | null {
  return host ? host.querySelector("textarea") : null;
}
