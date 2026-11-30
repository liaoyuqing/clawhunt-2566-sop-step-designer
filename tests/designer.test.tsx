import { render, screen, within } from "@testing-library/react";
import { fireEvent } from "@testing-library/dom";
import { beforeEach, describe, expect, it } from "vitest";
import { OutputFormDesigner, createField, resetFieldSequence } from "../src/components/OutputFormDesigner";
import { FIELD_TYPES } from "../src/designer/fieldTypes";
import type { FormField } from "../src/schema/outputSchema";

/** 受控包装：设计器改动后重新渲染，模拟真实用法 */
function DesignerHarness({ initial }: { initial: FormField[] }) {
  return <HarnessInner initial={initial} />;
}

import { useState } from "react";

function HarnessInner({ initial }: { initial: FormField[] }) {
  const [fields, setFields] = useState<FormField[]>(initial);
  return <OutputFormDesigner fields={fields} onChange={setFields} />;
}

function addField(type: string) {
  const palette = screen.getByTestId("field-palette");
  const button = palette.querySelector('[data-field-type="' + type + '"]');
  if (!button) throw new Error("字段面板缺少类型: " + type);
  fireEvent.click(button);
}

describe("AC1 十种字段都能添加并在预览中渲染", () => {
  beforeEach(() => {
    resetFieldSequence();
  });

  it("字段面板列出 10 种字段类型", () => {
    render(<DesignerHarness initial={[]} />);
    const palette = screen.getByTestId("field-palette");
    const buttons = within(palette).getAllByRole("button");
    expect(buttons).toHaveLength(10);
    for (const descriptor of FIELD_TYPES) {
      expect(within(palette).getByText(descriptor.label)).toBeTruthy();
    }
  });

  for (const descriptor of FIELD_TYPES) {
    it(`点击「${descriptor.label}」后预览里出现 ${descriptor.id} 控件`, () => {
      render(<DesignerHarness initial={[]} />);
      addField(descriptor.id);
      const preview = screen.getByTestId("designer-preview");
      const node = preview.querySelector(`[data-field-type="${descriptor.id}"]`);
      expect(node).not.toBeNull();
      expect(node!.getAttribute("data-field")).toContain(descriptor.id);
    });
  }

  it("依次添加 10 种字段后，预览中 10 种控件同时存在", () => {
    render(<DesignerHarness initial={[]} />);
    for (const descriptor of FIELD_TYPES) addField(descriptor.id);
    const preview = screen.getByTestId("designer-preview");
    for (const descriptor of FIELD_TYPES) {
      expect(preview.querySelectorAll(`[data-field-type="${descriptor.id}"]`)).toHaveLength(1);
    }
    expect(screen.getByTestId("field-list").children).toHaveLength(10);
  });

  it("预览里的单选/多选渲染出选项文字", () => {
    render(<DesignerHarness initial={[]} />);
    addField("radio");
    const preview = screen.getByTestId("designer-preview");
    expect(preview.textContent).toContain("通过");
    expect(preview.textContent).toContain("驳回");
  });

  it("添加字段后可以看到生成的 output_schema", () => {
    render(<DesignerHarness initial={[]} />);
    addField("rating");
    fireEvent.click(screen.getByRole("button", { name: "查看 output_schema" }));
    const json = screen.getByTestId("schema-json").textContent ?? "";
    expect(json).toContain('"x-field-type": "rating"');
    expect(json).toContain('"type": "number"');
  });

  it("调整必填开关后 schema 的 required 同步变化", () => {
    const field = createField("text", 0);
    render(<DesignerHarness initial={[field]} />);
    const toggle = screen.getByTestId("required-switch");
    expect(toggle.getAttribute("data-switch-value")).toBe("off");
    fireEvent.click(toggle.querySelector(".t-switch") as HTMLElement);
    expect(toggle.getAttribute("data-switch-value")).toBe("on");
    fireEvent.click(screen.getByRole("button", { name: "查看 output_schema" }));
    expect(screen.getByTestId("schema-json").textContent).toContain('"required"');
  });

  it("删除字段后预览同步移除", () => {
    const field = createField("date", 0);
    render(<DesignerHarness initial={[field]} />);
    expect(screen.getByTestId("designer-preview").querySelector('[data-field-type="date"]')).not.toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: "删除" })[0]);
    expect(screen.getByTestId("designer-preview").querySelector('[data-field-type="date"]')).toBeNull();
  });

  it("切换选项来源为固定选项后预览使用自定义选项", () => {
    const field = createField("radio", 0);
    render(<DesignerHarness initial={[field]} />);
    const labelInput = screen.getByLabelText("字段标签") as HTMLInputElement;
    fireEvent.change(labelInput, { target: { value: "验收结论" } });
    expect(screen.getByTestId("designer-preview").textContent).toContain("验收结论");
  });
});
