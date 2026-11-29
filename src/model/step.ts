/**
 * 步骤属性模型与默认值。界面只编辑这份结构，提交时由 toStepPayload 归一化。
 */
import type { ConditionRow } from "../designer/condition";
import { DEFAULT_TIME_RULE, type TimeRule, validateTimeRule } from "../engine/timeRule";

/** 升级方式：只提醒 / 升级主管 */
export type EscalationMode = "remind_only" | "escalate_supervisor";

export const ESCALATION_MODES: ReadonlyArray<{ value: EscalationMode; label: string; hint: string }> = [
  { value: "remind_only", label: "只提醒", hint: "到期后仅给执行人推送提醒，不改变责任人" },
  { value: "escalate_supervisor", label: "升级主管", hint: "超期后同时通知该岗位的上级主管" },
];

export interface CheckItem {
  id: string;
  label: string;
  required: boolean;
}

export interface ScriptAsset {
  id: string;
  title: string;
  /** 话术正文，支持 {{变量}} 占位 */
  body: string;
}

export interface KnowledgeAsset {
  id: string;
  title: string;
  docCode: string;
}

export interface StepAssets {
  scripts: ScriptAsset[];
  knowledgeDocs: KnowledgeAsset[];
}

export interface StepProperties {
  name: string;
  /** 岗位字典编码 */
  positionCode: string;
  timeRule: TimeRule;
  skippable: boolean;
  escalation: EscalationMode;
  conditions: ConditionRow[];
  checkItems: CheckItem[];
  assets: StepAssets;
}

export function createStepProperties(partial: Partial<StepProperties> = {}): StepProperties {
  return {
    name: partial.name ?? "新步骤",
    positionCode: partial.positionCode ?? "",
    timeRule: partial.timeRule ?? { ...DEFAULT_TIME_RULE },
    skippable: partial.skippable ?? false,
    escalation: partial.escalation ?? "remind_only",
    conditions: partial.conditions ?? [],
    checkItems: partial.checkItems ?? [],
    assets: partial.assets ?? { scripts: [], knowledgeDocs: [] },
  };
}

let seq = 0;
/** 行标识生成器：只用自增计数，保证测试与快照可复现 */
export function nextRowId(prefix: string): string {
  seq += 1;
  return prefix + "-" + seq;
}

export function resetRowSequence(): void {
  seq = 0;
}

export interface StepIssue {
  field: "name" | "positionCode" | "timeRule" | "conditions" | "checkItems" | "assets";
  message: string;
}

export function validateStepProperties(step: StepProperties): StepIssue[] {
  const issues: StepIssue[] = [];
  if (!step.name.trim()) issues.push({ field: "name", message: "步骤名称不能为空" });
  if (step.name.trim().length > 40) issues.push({ field: "name", message: "步骤名称不能超过 40 个字符" });
  if (!step.positionCode.trim()) issues.push({ field: "positionCode", message: "请选择执行岗位" });
  for (const message of validateTimeRule(step.timeRule)) {
    issues.push({ field: "timeRule", message });
  }
  const dupCheck = new Set<string>();
  for (const item of step.checkItems) {
    const key = item.label.trim();
    if (!key) issues.push({ field: "checkItems", message: "检查项内容不能为空" });
    const lower = key.toLowerCase();
    if (dupCheck.has(lower)) issues.push({ field: "checkItems", message: "检查项重复: " + key });
    dupCheck.add(lower);
  }
  for (const script of step.assets.scripts) {
    if (!script.title.trim()) issues.push({ field: "assets", message: "话术标题不能为空" });
  }
  return issues;
}

/** 归一化：排序后的检查项、trim 过的名称、去空的关联资产 */
export function toStepPayload(step: StepProperties) {
  return {
    name: step.name.trim(),
    position_code: step.positionCode,
    time_rule: {
      base: step.timeRule.base,
      offset: step.timeRule.offset,
      unit: step.timeRule.unit,
      field_path: step.timeRule.fieldPath ?? null,
      anchor_label: step.timeRule.baseLabel ?? null,
    },
    skippable: step.skippable,
    escalation: step.escalation,
    conditions: step.conditions.map((row) => ({
      field_path: row.fieldPath.trim(),
      operator: row.operator,
      value: row.value.trim(),
    })),
    check_items: step.checkItems
      .map((item) => ({ label: item.label.trim(), required: item.required }))
      .filter((item) => item.label.length > 0),
    assets: {
      scripts: step.assets.scripts.filter((item) => item.title.trim().length > 0),
      knowledge_docs: step.assets.knowledgeDocs.filter((item) => item.id.trim().length > 0),
    },
  };
}
