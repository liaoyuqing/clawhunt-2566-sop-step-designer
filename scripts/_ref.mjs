import { execFileSync } from "node:child_process";
const LF = String.fromCharCode(10);
const out = execFileSync("git", ["credential", "fill"], { input: "protocol=https" + LF + "host=github.com" + LF + LF, encoding: "utf8" });
let tok = ""; for (const line of out.split(LF)) { const s = line.trim(); if (s.indexOf("password=") === 0) tok = s.slice(9); }
async function gh(p) {
  const r = await fetch("https://api.github.com" + p, { headers: { authorization: "Bearer " + tok, accept: "application/vnd.github+json", "user-agent": "check" } });
  const t = await r.text();
  return { status: r.status, body: t };
}
const repo = await gh("/repos/liaoyuqing/clawhunt-2566-sop-step-designer");
const j = JSON.parse(repo.body);
console.log("repo", repo.status, j.private, j.default_branch, j.html_url);
const ref = await gh("/repos/liaoyuqing/clawhunt-2566-sop-step-designer/git/ref/heads/main");
console.log("ref", ref.status, ref.body.slice(0,200));
const tree = await gh("/repos/liaoyuqing/clawhunt-2566-sop-step-designer/git/trees/main?recursive=1");
const tj = JSON.parse(tree.body);
console.log("files", (tj.tree||[]).filter(x=>x.type==="blob").length);