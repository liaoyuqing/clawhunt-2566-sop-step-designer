import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const LF = String.fromCharCode(10);
const out = execFileSync("git", ["credential", "fill"], { input: "protocol=https" + LF + "host=github.com" + LF + LF, encoding: "utf8" });
let tok = ""; for (const line of out.split(LF)) { const s = line.trim(); if (s.indexOf("password=") === 0) tok = s.slice(9); }
const H = { authorization: "Bearer " + tok, accept: "application/vnd.github+json", "user-agent": "check", "content-type": "application/json" };
const API = "https://api.github.com/repos/liaoyuqing/clawhunt-2566-sop-step-designer";
const dir = "E:/ch2566";
const skip = new Set([".git", "node_modules", "dist"]);
const files = [];
(function rec(rel) {
  const abs = rel ? path.join(dir, rel) : dir;
  for (const ent of fs.readdirSync(abs, { withFileTypes: true })) {
    if (skip.has(ent.name)) continue;
    const r2 = rel ? rel + "/" + ent.name : ent.name;
    if (ent.isDirectory()) rec(r2); else if (ent.isFile()) files.push(r2);
  }
})("");
console.log("LOCAL_FILES", files.length);
const entries = [];
for (const rel of files) {
  const buf = fs.readFileSync(path.join(dir, rel));
  const r = await fetch(API + "/git/blobs", { method: "POST", headers: H, body: JSON.stringify({ content: buf.toString("base64"), encoding: "base64" }) });
  if (r.status !== 201) { console.log("BLOB_FAIL", rel, r.status, (await r.text()).slice(0, 150)); process.exit(1); }
  entries.push({ path: rel, mode: "100644", type: "blob", sha: (await r.json()).sha });
}
const tre = await fetch(API + "/git/trees", { method: "POST", headers: H, body: JSON.stringify({ tree: entries }) });
const treJ = await tre.json();
if (tre.status !== 201) { console.log("TREE_FAIL", tre.status, JSON.stringify(treJ).slice(0, 200)); process.exit(1); }
const ref = await (await fetch(API + "/git/ref/heads/main", { headers: H })).json();
const parent = ref.object.sha;
const commit = await fetch(API + "/git/commits", { method: "POST", headers: H, body: JSON.stringify({ message: "fix: replace hand-written controls with TDesign React components", tree: treJ.sha, parents: [parent] }) });
const commitJ = await commit.json();
if (commit.status !== 201) { console.log("COMMIT_FAIL", commit.status, JSON.stringify(commitJ).slice(0, 200)); process.exit(1); }
const upd = await fetch(API + "/git/refs/heads/main", { method: "PATCH", headers: H, body: JSON.stringify({ sha: commitJ.sha, force: true }) });
console.log("REF_UPDATE", upd.status);
console.log("REMOTE_HEAD", commitJ.sha);
console.log("PARENT", parent);