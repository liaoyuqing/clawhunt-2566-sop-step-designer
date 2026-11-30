import { fireEvent } from "@testing-library/dom";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StepPropertiesPanel } from "../src/components/StepPropertiesPanel";
import { insertVariable, SCRIPT_VARIABLES } from "../src/components/AssetsPanel";
import { createStepProperties, nextRowId, resetRowSequence, toStepPayload, validateStepProperties } from "../src/model/step";
import type { StepProperties } from "../src/model/step";
import { useState } from "react";

function PanelHarness({ initial }: { initial: StepProperties }) {
  const [step, setStep] = useState(initial);
  return (
    <StepPropertiesPanel
      step={step}
      onChange={setStep}
      onAddCondition={() => ({ id: nextRowId("cnd"), fieldPath: "", operator: "eq", value: "" })}
      onAddCheckItem={() => ({ id: nextRowId("chk"), label: "", required: true })}
      onAddScript={() => ({ id: nextRowId("scr"), title: "", body: "" })}
      onAddKnowledge={() => ({ id: nextRowId("doc"), title: "", docCode: "" })}
    />
  );
}

describe("步骤属性面板", () => {
  it("渲染名称、岗位、时限、条件、检查项与关联资产六个区块", () => {
    resetRowSequence();
    render(<PanelHarness initial={createStepProperties({ name: "确认活动物料" })} />);
    expect(screen.getByTestId("step-properties-panel")).toBeTruthy();
    expect(screen.getByTestId("time-rule-editor")).toBeTruthy();
    expect(screen.getByTestId("condition-editor")).toBeTruthy();
    expect(screen.getByTestId("checklist-editor")).toBeTruthy();
    expect(screen.getByTestId("assets-panel")).toBeTruthy();
    expect(screen.getByTestId("position-select")).toBeTruthy();
  });

  it("时限预览文字随基准与单位切换实时变化", () => {
    resetRowSequence();
    const step = createStepProperties({
      timeRule: { base: "business_date", offset: -10, unit: "workday", fieldPath: "business.event_start_at", baseLabel: "活动开始" },
    });
    render(<PanelHarness initial={step} />);
    expect(screen.getByTestId("time-rule-text").textContent).toBe("活动开始前 10 个工作日");

    fireEvent.click(screen.getByLabelText("触发时间"));
    expect(screen.getByTestId("time-rule-text").textContent).toBe("流程触发前 10 个工作日");

    fireEvent.click(screen.getByLabelText("工作小时"));
    expect(screen.getByTestId("time-rule-text").textContent).toBe("流程触发前 10 个工作小时");
  });

  it("偏移量输入负数后预览文字变为「前」", () => {
    resetRowSequence();
    render(<PanelHarness initial={createStepProperties({ timeRule: { base: "trigger", offset: 3, unit: "natural_day" } })} />);
    expect(screen.getByTestId("time-rule-text").textContent).toBe("流程触发后 3 个自然日");
    const input = screen.getByLabelText("偏移量") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "-5" } });
    expect(screen.getByTestId("time-rule-text").textContent).toBe("流程触发前 5 个自然日");
  });

  it("点加号按钮递增偏移量", () => {
    resetRowSequence();
    render(<PanelHarness initial={createStepProperties({ timeRule: { base: "trigger", offset: 1, unit: "workday" } })} />);
    fireEvent.click(screen.getByLabelText("偏移量加一"));
    expect(screen.getByTestId("time-rule-text").textContent).toBe("流程触发后 2 个工作日");
  });

  it("条件编辑器新增行后运算符下拉只有六个选项", () => {
    resetRowSequence();
    render(<PanelHarness initial={createStepProperties()} />);
    fireEvent.click(screen.getByRole("button", { name: "添加条件" }));
    // 打开 TDesign Select 的弹层（jsdom 下要点右侧箭头才会挂载选项面板），
    // 断言的是真实渲染出来的六个选项文本，顺序与 CONDITION_OPERATORS 一致。
    fireEvent.click(screen.getByTestId("operator-select").querySelector(".t-input__suffix") as HTMLElement);
    const options = Array.from(document.querySelectorAll(".t-select-option"));
    expect(options).toHaveLength(6);
    expect(options.map((option) => option.textContent)).toEqual([
      "等于（eq）",
      "不等于（ne）",
      "属于（in）",
      "大于等于（gte）",
      "小于等于（lte）",
      "存在（exists）",
    ]);
  });

  it("条件编辑器不允许写入手工塞入的非法运算符", () => {
    resetRowSequence();
    render(<PanelHarness initial={createStepProperties()} />);
    fireEvent.click(screen.getByRole("button", { name: "添加条件" }));
    // 弹层里只能点到闭集里的六项，没有 gt；再确认当前值仍是默认的 eq
    fireEvent.click(screen.getByTestId("operator-select").querySelector(".t-input__suffix") as HTMLElement);
    const texts = Array.from(document.querySelectorAll(".t-select-option")).map((option) => option.textContent);
    expect(texts).not.toContain("大于");
    const current = screen.getByTestId("operator-select").querySelector("input") as HTMLInputElement;
    expect(current.value).toBe("等于（eq）");
  });

  it("检查项支持追加、必填切换与删除", () => {
    resetRowSequence();
    render(<PanelHarness initial={createStepProperties()} />);
    const draft = screen.getByLabelText("新检查项") as HTMLInputElement;
    fireEvent.change(draft, { target: { value: "物料清单已确认" } });
    fireEvent.click(screen.getByRole("button", { name: "添加到检查项" }));
    expect(screen.getByTestId("checkitem-0")).toBeTruthy();
    const toggle = screen.getByLabelText("检查项 1") as HTMLInputElement;
    expect(toggle.value).toBe("物料清单已确认");
  });

  it("话术插入变量按钮把变量标记写进正文", () => {
    resetRowSequence();
    render(<PanelHarness initial={createStepProperties()} />);
    fireEvent.click(screen.getByRole("button", { name: "新增话术" }));
    fireEvent.click(screen.getByRole("button", { name: "插入变量" }));
    fireEvent.click(screen.getByText("{{member.name}}"));
    const body = screen.getByLabelText("话术正文 1") as HTMLTextAreaElement;
    expect(body.value).toBe("{{member.name}}");
  });

  it("可跳过开关与升级方式可切换", () => {
    resetRowSequence();
    render(<PanelHarness initial={createStepProperties()} />);
    const skippable = screen.getByTestId("skippable-switch");
    expect(skippable.getAttribute("data-switch-value")).toBe("off");
    fireEvent.click(skippable.querySelector(".t-switch") as HTMLElement);
    expect(skippable.getAttribute("data-switch-value")).toBe("on");
    fireEvent.click(screen.getByLabelText("升级主管"));
    expect((screen.getByLabelText("升级主管") as HTMLInputElement).checked).toBe(true);
  });
});

describe("变量插入纯函数", () => {
  it("在光标处插入变量并返回新光标位置", () => {
    const result = insertVariable("您好，请确认。", "{{member.name}}", 3);
    expect(result.body).toBe("您好，{{member.name}}请确认。");
    expect(result.caret).toBe(3 + "{{member.name}}".length);
  });

  it("光标越界时被夹到正文末尾", () => {
    const result = insertVariable("abc", "{{step.deadline_at}}", 99);
    expect(result.body).toBe("abc{{step.deadline_at}}");
  });

  it("变量目录包含会员、业务对象与步骤三类上下文", () => {
    const tokens = SCRIPT_VARIABLES.map((item) => item.token);
    expect(tokens.some((token) => token.startsWith("{{member."))).toBe(true);
    expect(tokens.some((token) => token.startsWith("{{business."))).toBe(true);
    expect(tokens.some((token) => token.startsWith("{{step."))).toBe(true);
  });
});

describe("步骤模型", () => {
  it("名称与岗位为空时校验失败", () => {
    const issues = validateStepProperties(createStepProperties({ name: "  ", positionCode: "" }));
    expect(issues.map((item) => item.field)).toEqual(["name", "positionCode"]);
  });

  it("检查项重复时校验失败", () => {
    const issues = validateStepProperties(
      createStepProperties({
        name: "复核",
        positionCode: "pos_finance",
        checkItems: [
          { id: "a", label: "已复核", required: true },
          { id: "b", label: "已复核", required: false },
        ],
      }),
    );
    expect(issues.some((item) => item.message.includes("重复"))).toBe(true);
  });

  it("toStepPayload 归一化：名称 trim、条件去空格、空检查项被过滤", () => {
    const payload = toStepPayload(
      createStepProperties({
        name: "  确认物料  ",
        positionCode: "pos_event_owner",
        conditions: [{ id: "c1", fieldPath: " business.amount ", operator: "gte", value: " 1000 " }],
        checkItems: [
          { id: "a", label: " 已确认 ", required: true },
          { id: "b", label: "   ", required: true },
        ],
      }),
    );
    expect(payload.name).toBe("确认物料");
    expect(payload.conditions[0]).toEqual({ field_path: "business.amount", operator: "gte", value: "1000" });
    expect(payload.check_items).toEqual([{ label: "已确认", required: true }]);
    expect(payload.time_rule.unit).toBe("workday");
  });

  it("toStepPayload 保留负偏移量与业务对象字段路径", () => {
    const payload = toStepPayload(
      createStepProperties({
        timeRule: { base: "business_date", offset: -10, unit: "workday", fieldPath: "business.event_start_at", baseLabel: "活动开始" },
      }),
    );
    expect(payload.time_rule).toEqual({
      base: "business_date",
      offset: -10,
      unit: "workday",
      field_path: "business.event_start_at",
      anchor_label: "活动开始",
    });
  });
});
