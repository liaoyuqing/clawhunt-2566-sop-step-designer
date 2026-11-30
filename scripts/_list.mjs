import { execFileSync } from "node:child_process";
const LF = String.fromCharCode(10);
const out = execFileSync("git", ["credential", "fill"], { input: "protocol=https" + LF + "host=github.com" + LF + LF, encoding: "utf8" });
let tok = ""; for (const line of out.split(LF)) { const s = line.trim(); if (s.indexOf("password=") === 0) tok = s.slice(9); }
const H = { authorization: "Bearer " + tok, accept: "application/vnd.github+json", "user-agent": "check" };
const API = "https://api.github.com/repos/liaoyuqing/clawhunt-2566-sop-step-designer";
const ref = await (await fetch(API + "/git/ref/heads/main", { headers: H })).json();
const tree = await (await fetch(API + "/git/trees/" + ref.object.sha + "?recursive=1", { headers: H })).json();
const blobs = tree.tree.filter(x => x.type === "blob").map(x => x.path);
console.log(blobs.join(LF));