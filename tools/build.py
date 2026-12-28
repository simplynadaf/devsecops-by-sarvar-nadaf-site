#!/usr/bin/env python3
"""Export the DevSecOps course site (Spring Boot app) to a static site for GitHub Pages.

Usage: python3 tools/build.py <path-to-devsecops-course-site.jar> <out-dir>

What it does:
  1. starts the jar on a free local port
  2. saves every JSON API response the front end uses as api/<path>.json
  3. copies the front end (index.html, assets, icons) and adds one index.html per route,
     so deep links like /tools/trivy return 200
  4. points the front end at the .json files and moves search into the browser
  5. writes robots.txt, sitemap.xml, 404.html, CNAME and .nojekyll
"""
import json, shutil, socket, subprocess, sys, time, urllib.request, zipfile
from pathlib import Path

JAR, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
DOMAIN = "devsecops.sarvarnadaf.com"

def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p

PORT = free_port()
BASE = f"http://127.0.0.1:{PORT}"

def get(path):
    with urllib.request.urlopen(BASE + path, timeout=20) as r:
        return r.read()

app = subprocess.Popen(["java", "-jar", str(JAR), f"--server.port={PORT}", "--server.address=127.0.0.1"],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    for _ in range(90):
        try:
            get("/api/site"); break
        except Exception:
            time.sleep(1)
    else:
        sys.exit("the app did not start")

    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)

    # 1. the front end, straight from the jar
    with zipfile.ZipFile(JAR) as z:
        jar = [n for n in z.namelist() if n.startswith("BOOT-INF/classes/static/") and not n.endswith("/")]
        for n in jar:
            dest = OUT / n[len("BOOT-INF/classes/static/"):]
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(z.read(n))

    # 2. the API, as static JSON
    def save(path):
        data = json.loads(get("/api" + path))
        f = OUT / ("api" + path + ".json")
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
        return data

    for p in ["/site", "/course", "/modules", "/stages", "/environments", "/faq"]:
        save(p)
    tools = save("/tools")
    glossary = save("/glossary")
    course = json.loads(get("/api/course"))

    tool_ids = [t["id"] for t in tools]
    for tid in tool_ids:
        save("/tools/" + tid)

    def find_slugs(obj, out):
        if isinstance(obj, dict):
            if "slug" in obj and isinstance(obj["slug"], str):
                out.add(obj["slug"])
            for v in obj.values():
                find_slugs(v, out)
        elif isinstance(obj, list):
            for v in obj:
                find_slugs(v, out)
        return out

    slugs = sorted(find_slugs(json.loads(get("/api/modules")), find_slugs(course, set())))
    parts = []
    for s in slugs:
        try:
            parts.append(save("/parts/" + s))
        except urllib.error.HTTPError:
            pass

    # 3. search index, same fields the server searched
    index = [{"type": "tool", "title": t.get("name"), "route": "/tools/" + t["id"],
              "text": " ".join(str(t.get(k) or "") for k in ("name", "category", "what")).lower()} for t in tools]
    index += [{"type": "part", "title": p.get("title"), "route": "/parts/" + p["slug"],
               "text": " ".join(str(p.get(k) or "") for k in ("title", "summary")).lower()} for p in parts]
    index += [{"type": "term", "title": g.get("term"), "route": "/glossary",
               "text": " ".join(str(g.get(k) or "") for k in ("term", "definition")).lower()} for g in glossary]
    (OUT / "api/search-index.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")))

    # 4. robots + sitemap from the app itself
    (OUT / "robots.txt").write_bytes(get("/robots.txt"))
    (OUT / "sitemap.xml").write_bytes(get("/sitemap.xml"))
finally:
    app.terminate(); app.wait(timeout=30)

# 5. point the front end at the static files
js = OUT / "assets/js/app.js"
s = js.read_text()
old_api = 'fetch("/api" + path, {'
old_search = 'const hits = await fetch("/api/search?q=" + encodeURIComponent(q)).then((r) => r.json());'
assert old_api in s and old_search in s, "app.js changed: update tools/build.py"
s = s.replace(old_api, 'fetch("/api" + path + ".json", {')
s = s.replace(old_search,
    'const idx = await (window.__searchIndex ||= fetch("/api/search-index.json").then((r) => r.json()));\n'
    '        const ql = q.toLowerCase();\n'
    '        const hits = idx.filter((h) => h.text.includes(ql));')
js.write_text(s)

# 6. one real page per route, so deep links return 200
index_html = (OUT / "index.html").read_text()
routes = ["curriculum", "pipeline", "tools", "environments", "glossary", "about"]
routes += ["tools/" + t for t in tool_ids] + ["parts/" + p["slug"] for p in parts]
for r in routes:
    d = OUT / r
    d.mkdir(parents=True, exist_ok=True)
    (d / "index.html").write_text(index_html)

# 7. GitHub Pages extras
err = OUT / "error/404.html"
shutil.copy(err if err.exists() else OUT / "index.html", OUT / "404.html")
(OUT / "CNAME").write_text(DOMAIN + "\n")
(OUT / ".nojekyll").write_text("")
print(f"static site: {OUT}  routes {len(routes)}  tools {len(tool_ids)}  parts {len(parts)}  search {len(index)}")
