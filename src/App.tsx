import { useState } from "react";
import { StepPropertiesPanel } from "./components/StepPropertiesPanel";
import { OutputFormDesigner, createField, resetFieldSequence } from "./components/OutputFormDesigner";
import { createStepProperties, nextRowId, resetRowSequence, toStepPayload, validateStepProperties, type StepProperties } from "./model/step";
import { toConditionExpression } from "./designer/condition";
import type { FormField } from "./schema/outputSchema";
import { FIELD_TYPES, type FieldTypeId } from "./designer/fieldTypes";

function initialStep(): StepProperties {
  resetRowSequence();
  return createStepProperties({
    name: "确认活动物料",
    positionCode: "pos_event_owner",
    timeRule: { base: "business_date", offset: -10, unit: "workday", fieldPath: "business.event_start_at", baseLabel: "活动开始" },
    skippable: false,
    escalation: "escalate_supervisor",
    conditions: [
      { id: "cnd-1", fieldPath: "business.amount", operator: "gte", value: "1000" },
    ],
    checkItems: [
      { id: "chk-1", label: "物料清单已与供应商确认", required: true },
      { id: "chk-2", label: "现场照片已上传", required: false },
    ],
    assets: {
      scripts: [
        {
          id: "scr-1",
          title: "物料确认提醒",
          body: "{{member.contact_name}} 您好，{{business.event_name}} 的物料清单请于 {{step.deadline_at}} 前确认。",
        },
      ],
      knowledgeDocs: [{ id: "doc_1003", title: "活动物料采购与验收规范", docCode: "KB-PUR-003" }],
    },
  });
}

/**
 * 演示用的初始字段。
 * 通过查询参数可以让截图脚本精确复现某一种字段：
 *   ?demo=all          十种字段各一个
 *   ?demo=field&type=text  只有一种字段
 * 生产环境接入时这段演示脚手架会被模板数据替代。
 */
function initialFields(): FormField[] {
  resetFieldSequence();
  const params = new URLSearchParams(window.location.search);
  const demo = params.get("demo");
  if (demo === "all") return FIELD_TYPES.map((item) => createField(item.id, 0));
  const type = params.get("type");
  if (demo === "field" && type) return [createField(type as FieldTypeId, 0)];
  return [createField("text", 0), createField("dropdown", 1)];
}

export default function App() {
  const [tab, setTab] = useState<"step" | "form">(() =>
    new URLSearchParams(window.location.search).get("demo") ? "form" : "step",
  );
  const [step, setStep] = useState<StepProperties>(() => initialStep());
  const [fields, setFields] = useState<FormField[]>(() => initialFields());
  const [submitted, setSubmitted] = useState<string | null>(null);

  const stepIssues = validateStepProperties(step);

  const submit = () => {
    if (stepIssues.length > 0) {
      setSubmitted("存在未通过校验的配置：" + stepIssues.map((item) => item.message).join("；"));
      return;
    }
    const payload = {
      step: toStepPayload(step),
      conditions: toConditionExpression(step.conditions),
    };
    setSubmitted(JSON.stringify(payload, null, 2));
  };

  return (
    <div className="app">
      <header className="app__header">
        <div>
          <h1 className="app__title">SOP 模板编辑器</h1>
          <p className="app__subtitle">步骤属性面板与输出表单设计器 · 演示数据均为虚构</p>
        </div>
        <nav className="app__tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "step"}
            className={"app__tab" + (tab === "step" ? " app__tab--active" : "")}
            onClick={() => setTab("step")}
          >
            步骤属性
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "form"}
            className={"app__tab" + (tab === "form" ? " app__tab--active" : "")}
            onClick={() => setTab("form")}
          >
            输出表单设计器
          </button>
        </nav>
      </header>

      {tab === "step" ? (
        <main className="app__body">
          <StepPropertiesPanel
            step={step}
            onChange={setStep}
            onAddCondition={() => ({ id: nextRowId("cnd"), fieldPath: "", operator: "eq", value: "" })}
            onAddCheckItem={() => ({ id: nextRowId("chk"), label: "", required: true })}
            onAddScript={() => ({ id: nextRowId("scr"), title: "", body: "" })}
            onAddKnowledge={() => ({ id: nextRowId("doc"), title: "", docCode: "" })}
          />
          <aside className="app__aside">
            <h3 className="designer__title">提交预览</h3>
            <button type="button" className="primary-button" onClick={submit}>
              生成步骤定义
            </button>
            {stepIssues.length > 0 ? (
              <ul className="issue-list">
                {stepIssues.map((issue) => (
                  <li key={issue.field + issue.message}>{issue.message}</li>
                ))}
              </ul>
            ) : null}
            <pre className="payload-box" data-testid="step-payload">
              {submitted ?? "点击按钮后在这里查看提交给后端的结构"}
            </pre>
          </aside>
        </main>
      ) : (
        <main className="app__body app__body--designer">
          <OutputFormDesigner fields={fields} onChange={setFields} />
        </main>
      )}
    </div>
  );
}
