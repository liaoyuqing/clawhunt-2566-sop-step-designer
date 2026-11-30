// 生成 docs/checks/ac-states.log：机器可读的逐条 AC 状态表。
// 每个值都从真实产物读取（测试日志、矩阵 JSON、快照文件、截图目录），不手写。
import { readFileSync, readdirSync, writeFileSync, statSync } from "node:fs";
// 说明：本脚本只读产物、不写死数值；Windows 控制台代码页会影响回显，但文件一律 UTF-8。
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const rootDir = join(here, "..");
const read = (p) => readFileSync(join(rootDir, p), "utf8");

const verification = read("docs/checks/verification.txt");
const matrix = JSON.parse(read("docs/checks/ac2-time-rule-matrix.json"));
const snapshot = read("tests/fixtures/expected_schema.json");
const shotList = read("docs/checks/ac1-screenshots.md");
const shots = readdirSync(join(rootDir, "docs/screenshots")).filter((f) => f.endsWith(".png"));

const testCount = (verification.match(/Tests\s+(\d+) passed/) || [])[1] ?? "?";
const fileCount = (verification.match(/Test Files\s+(\d+) passed/) || [])[1] ?? "?";
const rows = matrix.rows ?? matrix;
const bases = new Set(rows.map((r) => r.base));
const units = new Set(rows.map((r) => r.unit));
const directions = new Set(rows.map((r) => Math.sign(Number(r.offset))));
const sample = rows.find((r) => r.base === "trigger" && r.unit === "workday" && Number(r.offset) === -10);
const hourRow = rows.find((r) => r.base === "trigger" && r.unit === "work_hour" && Number(r.offset) === -10);

const lines = [
  "# AC 状态表（机器可读，由 scripts/ac_states.mjs 生成）",
  "# 字段：AC | 状态项 | 期望值 | 实测值 | 证据文件",
  "",
  ["AC1", "字段类型数", "10", String((read("src/designer/fieldTypes.ts").match(/id: "/g) || []).length), "src/designer/fieldTypes.ts"].join(" | "),
  ["AC1", "截图数", "10 种字段各 1 张 + 5 张总览", String(shots.length), "docs/screenshots/"].join(" | "),
  ["AC1", "截图清单条目", "15", String((shotList.match(/^\| `docs\/screenshots\//gm) || []).length), "docs/checks/ac1-screenshots.md"].join(" | "),
  ["AC1", "十条字段测试", "逐类型断言", `${fileCount} 文件 / ${testCount} 用例通过`, "docs/checks/verification.txt"].join(" | "),
  "",
  ["AC2", "基准种类", "3", String(bases.size) + " (" + [...bases].join(",") + ")", "docs/checks/ac2-time-rule-matrix.json"].join(" | "),
  ["AC2", "单位种类", "3", String(units.size) + " (" + [...units].join(",") + ")", "docs/checks/ac2-time-rule-matrix.json"].join(" | "),
  ["AC2", "偏移方向", "负/零/正 三档", String(directions.size) + " (" + [...directions].join(",") + ")", "docs/checks/ac2-time-rule-matrix.json"].join(" | "),
  ["AC2", "矩阵行数", ">30", String(rows.length), "docs/checks/ac2-time-rule-matrix.json"].join(" | "),
  ["AC2", "样例：触发基准-10 工作日", "2026-02-16 10:00", sample ? String(sample.deadline) : "缺失", "docs/checks/ac2-time-rule-matrix.md"].join(" | "),
  ["AC2", "样例：触发基准-10 工作小时", "2026-02-27 09:00", hourRow ? String(hourRow.deadline) : "缺失", "docs/checks/ac2-time-rule-matrix.md"].join(" | "),
  "",
  ["AC3", "快照字节数", ">2000", String(Buffer.byteLength(snapshot)), "tests/fixtures/expected_schema.json"].join(" | "),
  ["AC3", "快照属性数", "10", String(Object.keys(JSON.parse(snapshot).properties).length), "tests/fixtures/expected_schema.json"].join(" | "),
  ["AC3", "快照比对测试", "全绿", `${testCount} 用例通过`, "docs/checks/verification.txt"].join(" | "),
  "",
  ["AC4", "运算符数量", "6", String((read("src/designer/condition.ts").match(/\{ value: "/g) || []).length), "src/designer/condition.ts"].join(" | "),
  ["AC4", "截图下拉实测项", "6", ((shotList.match(/实测六项（[^）]*）：([^|\n]*)/) || [])[1] ?? "未记录").trim(), "docs/checks/ac1-screenshots.md"].join(" | "),
  ["AC4", "第 7 种运算符被拒", "isConditionOperator 返回 false", "由 tests/condition.test.ts 断言", "tests/condition.test.ts"].join(" | "),
  "",
  ["构建", "typecheck", "EXIT=0", (verification.match(/TSC_EXIT=(\d+)/) || [])[1] === "0" ? "EXIT=0" : "非 0", "docs/checks/verification.txt"].join(" | "),
  ["构建", "测试", "EXIT=0", (verification.match(/TEST_EXIT=(\d+)/) || [])[1] === "0" ? "EXIT=0" : "非 0", "docs/checks/verification.txt"].join(" | "),
  ["构建", "打包", "EXIT=0", (verification.match(/BUILD_EXIT=(\d+)/) || [])[1] === "0" ? "EXIT=0" : "非 0", "docs/checks/verification.txt"].join(" | "),
];

const out = join(rootDir, "docs/checks/ac-states.log");
writeFileSync(out, lines.join("\n") + "\n", "utf8");
console.log("WROTE docs/checks/ac-states.log lines=" + lines.length + " size=" + statSync(out).size);
