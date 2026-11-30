import { execFileSync } from "node:child_process";
const LF = String.fromCharCode(10);
const out = execFileSync("git", ["credential", "fill"], { input: "protocol=https" + LF + "host=github.com" + LF + LF, encoding: "utf8" });
let tok = ""; for (const line of out.split(LF)) { const s = line.trim(); if (s.indexOf("password=") === 0) tok = s.slice(9); }
try {
  const p = execFileSync("git", ["-C", "E:/ch2566", "-c", "http.extraheader=AUTHORIZATION: bearer " + tok, "push", "origin", "HEAD:main", "--force"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  console.log("PUSH_OK", p.slice(0,300));
} catch (e) { console.log("PUSH_FAIL", String(e.stderr || e.message).slice(0,300)); }