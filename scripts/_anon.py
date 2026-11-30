import json, urllib.request, ssl
def get(url, method="GET"):
    req = urllib.request.Request(url, method=method, headers={"User-Agent":"anon-check"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read(400)
    except Exception as e:
        return getattr(e, "code", None), str(e)[:200]
for u in ["https://api.github.com/repos/liaoyuqing/clawhunt-2566-sop-step-designer",
          "https://codeload.github.com/liaoyuqing/clawhunt-2566-sop-step-designer/tar.gz/refs/heads/main"]:
    print(u, get(u)[0])
print("repo", get("https://api.github.com/repos/liaoyuqing/clawhunt-2566-sop-step-designer")[1][:300])