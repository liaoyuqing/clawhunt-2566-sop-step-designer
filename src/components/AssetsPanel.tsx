import { useRef, useState } from "react";
import { Button } from "tdesign-react";
import type { KnowledgeAsset, ScriptAsset, StepAssets } from "../model/step";
import { searchKnowledgeDocs, type KnowledgeDoc } from "../mock/knowledgeDocs";
import { TextAreaField, TextField, textareaOf } from "../ui";

/** 可插入话术正文的变量，来自业务对象与步骤上下文 */
export const SCRIPT_VARIABLES: ReadonlyArray<{ token: string; label: string }> = [
  { token: "{{member.name}}", label: "会员名称" },
  { token: "{{member.contact_name}}", label: "联系人" },
  { token: "{{business.event_name}}", label: "活动名称" },
  { token: "{{business.event_start_at}}", label: "活动开始时间" },
  { token: "{{business.venue_name}}", label: "场地名称" },
  { token: "{{step.owner_name}}", label: "本步骤执行人" },
  { token: "{{step.deadline_at}}", label: "本步骤到期时间" },
];

export interface AssetsPanelProps {
  assets: StepAssets;
  onChange: (assets: StepAssets) => void;
  onAddScript: () => ScriptAsset;
  onAddKnowledge: () => KnowledgeAsset;
}

/** 在光标处插入变量标记，返回新正文与新光标位置 */
export function insertVariable(body: string, token: string, caret: number): { body: string; caret: number } {
  const safeCaret = Math.max(0, Math.min(caret, body.length));
  return {
    body: body.slice(0, safeCaret) + token + body.slice(safeCaret),
    caret: safeCaret + token.length,
  };
}

/** 关联资产：话术正文支持插入变量按钮，知识文档用搜索选择器 */
export function AssetsPanel({ assets, onChange, onAddScript, onAddKnowledge }: AssetsPanelProps) {
  return (
    <section className="panel-block" data-testid="assets-panel">
      <header className="panel-block__header">
        <h4 className="panel-block__title">关联资产</h4>
        <span className="panel-block__hint">话术与知识文档随步骤一起下发给执行人</span>
      </header>

      <div className="assets-group">
        <div className="assets-group__header">
          <span>话术</span>
          <Button
            theme="default"
            variant="outline"
            size="small"
            onClick={() => onChange({ ...assets, scripts: [...assets.scripts, onAddScript()] })}
          >
            新增话术
          </Button>
        </div>
        {assets.scripts.length === 0 ? (
          <p className="panel-empty">还没有话术</p>
        ) : (
          assets.scripts.map((script, index) => (
            <ScriptEditor
              key={script.id}
              script={script}
              index={index}
              onChange={(next) =>
                onChange({ ...assets, scripts: assets.scripts.map((item) => (item.id === next.id ? next : item)) })
              }
              onRemove={() => onChange({ ...assets, scripts: assets.scripts.filter((item) => item.id !== script.id) })}
            />
          ))
        )}
      </div>

      <div className="assets-group">
        <div className="assets-group__header">
          <span>知识文档</span>
        </div>
        <KnowledgeDocSelector
          selected={assets.knowledgeDocs}
          onSelect={(doc) => {
            if (assets.knowledgeDocs.some((item) => item.id === doc.id)) return;
            onChange({
              ...assets,
              knowledgeDocs: [...assets.knowledgeDocs, { id: doc.id, title: doc.title, docCode: doc.docCode }],
            });
          }}
          onRemove={(id) =>
            onChange({ ...assets, knowledgeDocs: assets.knowledgeDocs.filter((item) => item.id !== id) })
          }
          onAddBlank={onAddKnowledge}
        />
      </div>
    </section>
  );
}

interface ScriptEditorProps {
  script: ScriptAsset;
  index: number;
  onChange: (script: ScriptAsset) => void;
  onRemove: () => void;
}

function ScriptEditor({ script, index, onChange, onRemove }: ScriptEditorProps) {
  const hostRef = useRef<HTMLLabelElement | null>(null);
  const [openVars, setOpenVars] = useState(false);

  const insert = (token: string) => {
    const element = textareaOf(hostRef.current);
    const caret = element ? (element.selectionStart ?? script.body.length) : script.body.length;
    const result = insertVariable(script.body, token, caret);
    onChange({ ...script, body: result.body });
    setOpenVars(false);
    requestAnimationFrame(() => {
      const next = textareaOf(hostRef.current);
      if (next) {
        next.focus();
        next.setSelectionRange(result.caret, result.caret);
      }
    });
  };

  return (
    <div className="script-card" data-testid={"script-card-" + index}>
      <div className="script-card__head">
        <TextField
          label={"话术标题 " + (index + 1)}
          placeholder="话术标题"
          value={script.title}
          onChange={(next) => onChange({ ...script, title: next })}
        />
        <Button variant="text" theme="danger" size="small" onClick={onRemove}>
          删除
        </Button>
      </div>
      <TextAreaField
        hostRef={hostRef}
        label={"话术正文 " + (index + 1)}
        rows={3}
        placeholder="正文支持变量标记，例如 {{member.name}}"
        value={script.body}
        onChange={(next) => onChange({ ...script, body: next })}
      />
      <div className="script-card__tools">
        <Button theme="default" variant="outline" size="small" onClick={() => setOpenVars(!openVars)}>
          插入变量
        </Button>
        <span className="field-row__hint">变量在发送时按会员与业务对象真实值替换</span>
      </div>
      {openVars ? (
        <ul className="var-list">
          {SCRIPT_VARIABLES.map((item) => (
            <li key={item.token}>
              <Button variant="text" size="small" className="var-list__item" onClick={() => insert(item.token)}>
                <span className="var-list__token">{item.token}</span>
                <span className="var-list__label">{item.label}</span>
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

interface KnowledgeDocSelectorProps {
  selected: KnowledgeAsset[];
  onSelect: (doc: KnowledgeDoc) => void;
  onRemove: (id: string) => void;
  onAddBlank: () => KnowledgeAsset;
}

/** 知识文档搜索选择器：输入关键字 -> 调接口桩 -> 点选加入 */
export function KnowledgeDocSelector({ selected, onSelect, onRemove, onAddBlank }: KnowledgeDocSelectorProps) {
  const [keyword, setKeyword] = useState("");
  const [results, setResults] = useState<KnowledgeDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [empty, setEmpty] = useState(false);

  const runSearch = async (value: string) => {
    setKeyword(value);
    if (!value.trim()) {
      setResults([]);
      setEmpty(false);
      return;
    }
    setLoading(true);
    try {
      const list = await searchKnowledgeDocs(value, 5);
      setResults(list);
      setEmpty(list.length === 0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="doc-selector">
      <div className="doc-selector__search">
        <TextField
          label="搜索知识文档"
          placeholder="按标题或文档编号搜索，例如 KB-EVT"
          value={keyword}
          onChange={(next) => {
            void runSearch(next);
          }}
        />
        <Button variant="text" size="small" onClick={onAddBlank}>
          手工填写编号
        </Button>
      </div>
      {loading ? <p className="panel-empty">搜索中…</p> : null}
      {empty ? <p className="panel-empty">没有匹配的知识文档</p> : null}
      {results.length > 0 ? (
        <ul className="doc-selector__results" data-testid="doc-results">
          {results.map((doc) => (
            <li key={doc.id}>
              <Button variant="text" size="small" className="doc-selector__result" onClick={() => onSelect(doc)}>
                <span>{doc.title}</span>
                <span className="picker__code">{doc.docCode}</span>
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      {selected.length > 0 ? (
        <ul className="doc-selector__selected" data-testid="doc-selected">
          {selected.map((doc) => (
            <li key={doc.id} className="doc-chip">
              <span>
                {doc.title} <span className="picker__code">{doc.docCode}</span>
              </span>
              <Button variant="text" theme="danger" size="small" onClick={() => onRemove(doc.id)}>
                移除
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
