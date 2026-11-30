/** 表单行：可见标签 + 控件 + 说明。控件本身带 data-testid，行只负责排版。 */
import type { ReactNode } from "react";

export interface FieldRowProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  testId?: string;
  split?: boolean;
  children: ReactNode;
}

export function FieldRow({ label, htmlFor, hint, testId, split, children }: FieldRowProps) {
  return (
    <div className={"field-row" + (split ? " field-row--split" : "")} data-testid={testId}>
      <label className="field-row__label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint ? <p className="field-row__hint">{hint}</p> : null}
    </div>
  );
}
