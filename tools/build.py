#!/usr/bin/env python3
"""Build the official course website (devsecops.sarvarnadaf.com) for GitHub Pages.

Usage: python3 tools/build.py <path-to-devsecops-course-site.jar> <out-dir>

The front end lives in src/ of this repo. The course content (parts, tools, stages,
glossary) still has one source of truth: the course app's JSON API, so the jar is read too.

What it does:
  1. starts the jar on a free local port
  2. saves every JSON API response the front end uses as api/<path>.json
  3. copies the front end from src/ and adds one index.html per route,
     so deep links like /tools/trivy return 200
  4. points the front end at the .json files and moves search into the browser
  5. writes robots.txt, sitemap.xml, 404.html, CNAME and .nojekyll
"""
import json, shutil, socket, subprocess, sys, time, urllib.request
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

    # 1. the front end, from src/ in this repo
    shutil.copytree(Path(__file__).resolve().parent.parent / "src", OUT, dirs_exist_ok=True)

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
    sm = get("/sitemap.xml").decode()
    if "/videos<" not in sm:
        sm = sm.replace("</loc></url>", "</loc></url>\n  <url><loc>https://" + DOMAIN + "/videos</loc></url>", 1)
    (OUT / "sitemap.xml").write_text(sm)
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
routes = ["videos", "curriculum", "pipeline", "tools", "environments", "glossary", "about"]
routes += ["tools/" + t for t in tool_ids] + ["parts/" + p["slug"] for p in parts]
for r in routes:
    d = OUT / r
    d.mkdir(parents=True, exist_ok=True)
    # each page says its own address in the link preview (og:url)
    (d / "index.html").write_text(index_html.replace(f'<meta property="og:url" content="https://{DOMAIN}/">', f'<meta property="og:url" content="https://{DOMAIN}/{r}/">'))

# 7. GitHub Pages extras
shutil.copy(OUT / "index.html", OUT / "404.html")
(OUT / "CNAME").write_text(DOMAIN + "\n")
(OUT / ".nojekyll").write_text("")
print(f"static site: {OUT}  routes {len(routes)}  tools {len(tool_ids)}  parts {len(parts)}  search {len(index)}")
