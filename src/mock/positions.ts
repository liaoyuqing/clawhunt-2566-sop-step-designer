/**
 * 岗位字典接口桩（依赖 S2-WB 组织与岗位字典）。
 * 真实对接点：GET /api/v1/dicts/positions?q=，返回 { code, name, dept_name }。
 */
export interface PositionOption {
  code: string;
  name: string;
  deptName: string;
}

const POSITIONS: PositionOption[] = [
  { code: "pos_event_owner", name: "活动负责人", deptName: "运营部" },
  { code: "pos_venue_manager", name: "场地主管", deptName: "场地部" },
  { code: "pos_reception", name: "前台接待", deptName: "运营部" },
  { code: "pos_finance", name: "财务专员", deptName: "财务部" },
  { code: "pos_sales", name: "招商顾问", deptName: "招商部" },
  { code: "pos_service", name: "客户成功专员", deptName: "客户成功部" },
  { code: "pos_legal", name: "法务专员", deptName: "法务部" },
  { code: "pos_duty_manager", name: "值班经理", deptName: "场地部" },
];

const LATENCY_MS = 60;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** 按关键字检索岗位字典 */
export async function searchPositions(keyword: string): Promise<PositionOption[]> {
  await delay(LATENCY_MS);
  const query = keyword.trim().toLowerCase();
  if (!query) return POSITIONS.slice();
  return POSITIONS.filter(
    (item) => item.name.includes(keyword.trim()) || item.code.includes(query) || item.deptName.includes(keyword.trim()),
  );
}

export async function findPosition(code: string): Promise<PositionOption | undefined> {
  await delay(LATENCY_MS);
  return POSITIONS.find((item) => item.code === code);
}

export const POSITION_FIXTURES = POSITIONS;
