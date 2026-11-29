/**
 * 知识文档搜索接口桩（依赖 S3-SOP-011 知识库）。
 * 真实对接点：GET /api/v1/knowledge/search?q=&limit=，返回 { id, title, doc_code }。
 */
export interface KnowledgeDoc {
  id: string;
  title: string;
  docCode: string;
}

const DOCS: KnowledgeDoc[] = [
  { id: "doc_1001", title: "会员活动策划标准流程", docCode: "KB-EVT-001" },
  { id: "doc_1002", title: "场地使用与安全检查清单", docCode: "KB-VEN-002" },
  { id: "doc_1003", title: "活动物料采购与验收规范", docCode: "KB-PUR-003" },
  { id: "doc_1004", title: "嘉宾接待与签到执行手册", docCode: "KB-GST-004" },
  { id: "doc_1005", title: "费用报销单据填写说明", docCode: "KB-FIN-005" },
  { id: "doc_1006", title: "会员投诉处理与回访规范", docCode: "KB-CS-006" },
  { id: "doc_1007", title: "供应商准入与评估办法", docCode: "KB-SUP-007" },
  { id: "doc_1008", title: "活动现场应急预案", docCode: "KB-EMG-008" },
];

const LATENCY_MS = 80;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** 知识文档搜索选择器的数据源 */
export async function searchKnowledgeDocs(keyword: string, limit = 5): Promise<KnowledgeDoc[]> {
  await delay(LATENCY_MS);
  const query = keyword.trim().toLowerCase();
  const matched = query
    ? DOCS.filter(
        (item) =>
          item.title.includes(keyword.trim()) ||
          item.docCode.toLowerCase().includes(query),
      )
    : DOCS.slice();
  return matched.slice(0, limit);
}

export const KNOWLEDGE_FIXTURES = DOCS;
