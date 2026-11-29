import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { formatDateTime } from "../src/engine/calendar";
import {
  TIME_BASES,
  TIME_UNITS,
  buildPreview,
  type TimeBase,
  type TimeRule,
  type TimeUnit,
} from "../src/engine/timeRule";

/**
 * 把时限规则的实测矩阵导出到 docs/checks/，供人工核对「文字」与「计算」是否一致。
 * 数字全部来自引擎真实计算，不手写。
 */
const ANCHORS: Record<TimeBase, Date> = {
  trigger: new Date(2026, 2, 2, 10, 0, 0, 0), // 周一 2026-03-02 10:00
  previous_step: new Date(2026, 2, 4, 14, 30, 0, 0), // 周三 2026-03-04 14:30
  business_date: new Date(2026, 2, 6, 9, 0, 0, 0), // 周五 2026-03-06 09:00
};

const OFFSETS = [-10, -3, -1, 0, 1, 3, 5];

function ruleOf(base: TimeBase, offset: number, unit: TimeUnit): TimeRule {
  const rule: TimeRule = { base, offset, unit };
  if (base === "business_date") {
    rule.fieldPath = "business.event_start_at";
    rule.baseLabel = "活动开始";
  }
  return rule;
}

describe("导出时限规则实测矩阵", () => {
  it("3 种基准 × 3 种单位 × 7 个偏移全部可计算，并写入 docs/checks", () => {
    const rows: Array<Record<string, string | number>> = [];
    for (const base of TIME_BASES.map((item) => item.value)) {
      for (const unit of TIME_UNITS.map((item) => item.value)) {
        for (const offset of OFFSETS) {
          const rule = ruleOf(base, offset, unit);
          const preview = buildPreview(rule, { anchor: ANCHORS[base], businessDateLabel: "活动开始" });
          rows.push({
            base,
            unit,
            offset,
            text: preview.text,
            anchor: formatDateTime(ANCHORS[base]),
            deadline: preview.deadlineText,
          });
        }
      }
    }
    expect(rows).toHaveLength(3 * 3 * OFFSETS.length);

    const outDir = resolve(process.cwd(), "docs", "checks");
    mkdirSync(outDir, { recursive: true });

    const header =
      "| 基准 | 单位 | 偏移 | 预览文字 | 基准时刻 | 到期时刻 |\n| --- | --- | --- | --- | --- | --- |\n";
    const body = rows
      .map((row) => "| " + [row.base, row.unit, row.offset, row.text, row.anchor, row.deadline].join(" | ") + " |")
      .join("\n");
    const markdown = [
      "# AC2 时限规则实测矩阵",
      "",
      "由 tests/matrix.test.ts 调用引擎真实计算后写出，共 " + rows.length + " 行。",
      "基准时刻：触发时间 = 2026-03-02 10:00（周一）；上一步完成 = 2026-03-04 14:30（周三）；业务对象日期字段 = 2026-03-06 09:00（周五，活动开始）。",
      "",
      header + body,
      "",
    ].join("\n");
    writeFileSync(resolve(outDir, "ac2-time-rule-matrix.md"), markdown, "utf8");
    writeFileSync(resolve(outDir, "ac2-time-rule-matrix.json"), JSON.stringify(rows, null, 2) + "\n", "utf8");

    for (const row of rows) {
      const offset = row.offset as number;
      if (offset < 0) expect(String(row.text)).toContain("前");
      if (offset > 0) expect(String(row.text)).toContain("后");
    }
  });
});
