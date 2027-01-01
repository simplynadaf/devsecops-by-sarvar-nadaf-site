/* DevSecOps by Sarvar Nadaf: single-page front end.
   Renders everything from the read-only JSON API (/api/*). No framework, no build step,
   no inline scripts (the Content-Security-Policy forbids them). */
(() => {
  "use strict";

  const REPO = "https://github.com/simplynadaf/devsecops-by-sarvar-nadaf";
  const YOUTUBE = "https://www.youtube.com/@sarvar-nadaf";
  const PLAYLIST = "https://www.youtube.com/playlist?list=PLDPH6lhuRNGA";
  const main = document.getElementById("main");
  const cache = new Map();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cleanups = [];

  // ---------- helpers ----------
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const api = (path) => {
    if (!cache.has(path)) {
      cache.set(path, fetch("/api" + path + ".json", { headers: { Accept: "application/json" } }).then((r) => {
        if (r.status === 404) return null;
        if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
        return r.json();
      }).catch((e) => { cache.delete(path); throw e; }));
    }
    return cache.get(path);
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  const ICONS = {
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    shield: '<path d="M12 3 20 6v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5v-7Z"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
    coin: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v10M9.5 9.5h4a1.75 1.75 0 0 1 0 3.5h-3a1.75 1.75 0 0 0 0 3.5h4"/>',
    dot: '<circle cx="12" cy="12" r="3"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  };
  const BRAND = () => window.BRAND_ICONS || {};
  const LOGO_FILES = new Set(["argo-rollouts", "argocd", "aws-eks", "checkov", "cosign", "defectdojo", "dependency-check", "docker", "falco", "flyway", "git", "github", "gitleaks", "grafana", "hadolint", "helm", "jenkins", "junit", "k6", "kubernetes", "kubescape", "kyverno", "loki", "maven", "mockito", "nexus", "playwright", "prometheus", "prowler", "quality-gate", "semgrep", "sonarqube", "telegram", "terraform", "trivy", "zap"]);
  const MONO = { jacoco: "JaC", "external-secrets": "ES" };
  const ico = (id) => {
    if (LOGO_FILES.has(id)) return `<span class="ico"><img src="/assets/img/tools/${esc(id)}.webp" alt="" loading="lazy" decoding="async"></span>`;
    if (id === "postgresql" && BRAND().PostgreSQL) return `<span class="ico ico-pg"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${BRAND().PostgreSQL}"/></svg></span>`;
    return `<span class="ico"><span class="mono-l">${esc(MONO[id] || String(id).slice(0, 2).toUpperCase())}</span></span>`;
  };
  const SHORT = { code: "Code", build: "Build", test: "Test", analyse: "Analyse", dependencies: "Deps", package: "Package", scan: "Scan", sign: "Sign", provision: "Infra", deploy: "Deploy", verify: "Verify", guard: "Guard", release: "Release", observe: "Observe" };
  const STATUS = { published: "Live", recording: "Recorded", planned: "Planned" };
  const statusPill = (s) => `<span class="status ${esc(s)}">${esc(STATUS[s] || s)}</span>`;
  const setMeta = (title, desc) => {
    document.title = title ? `${title} | DevSecOps by Sarvar Nadaf` : "DevSecOps by Sarvar Nadaf | Ship secure software, every single commit";
    if (desc) document.querySelector('meta[name="description"]')?.setAttribute("content", desc);
  };
  const onCleanup = (fn) => cleanups.push(fn);

  // progress, kept in this browser only
  const DONE_KEY = "dso-done";
  const getDone = () => { try { return new Set(JSON.parse(localStorage.getItem(DONE_KEY) || "[]")); } catch { return new Set(); } };
  const setDone = (set) => { try { localStorage.setItem(DONE_KEY, JSON.stringify([...set])); } catch { /* private mode */ } };
  const doneBtn = (slug, done) => `<button class="done-toggle" type="button" data-done="${esc(slug)}" aria-pressed="${done}">${svg("check")}<span>${done ? "Done" : "Mark done"}</span></button>`;

  const allParts = (modules) => modules.flatMap((m) => m.parts.map((p) => ({ ...p, module: m })));
  const toolMap = (tools) => Object.fromEntries(tools.map((t) => [t.id, t]));
  const toolChips = (ids, tools) => ids.map((id) => tools[id] ? `<a class="chip" href="/tools/${esc(id)}" data-link>${ico(id)}${esc(tools[id].name)}</a>` : "").join("");

  // ---------- home ----------
  async function home() {
    const [course, modules, tools, stages, envs, faq] = await Promise.all([api("/course"), api("/modules"), api("/tools"), api("/stages"), api("/environments"), api("/faq")]);
    setMeta("", course.tagline);
    const tmap = toolMap(tools);
    const parts = allParts(modules);
    const recorded = parts.filter((p) => p.status !== "planned").length;
    const stageList = [...stages].sort((a, b) => a.order - b.order);

    main.innerHTML = `
      <section class="hero">
        <div class="wrap">
          <span class="pill rv"><span class="dot"></span>${parts.length} parts &middot; ${tools.length} open source tools &middot; free</span>
          <h1 class="rv d1"><span class="line">Ship secure.</span><span class="line grad">Every single commit.</span></h1>
          <p class="lede rv d2"><span class="lede-long">Build a production grade <strong>DevSecOps pipeline on AWS</strong>, one stage at a time. Real tools, real failures, real fixes, from the first commit to a canary release in prod.</span><span class="lede-short">Build a production grade <strong>DevSecOps pipeline on AWS</strong>, one stage at a time, with real tools.</span></p>
          <div class="cta-row rv d3">
            <a class="btn btn-primary" href="/curriculum" data-link>Start the course ${svg("arrow")}</a>
            <a class="btn btn-ghost" href="${PLAYLIST}" target="_blank" rel="noopener">${svg("play")} Watch the playlist</a>
          </div>
          <div class="hero-stage rv d4">
            <div class="beam" id="beam" role="img" aria-label="A commit travelling through ${stageList.length} pipeline stages">
              <canvas id="beam-canvas"></canvas>
              <div class="beam-labels" id="beam-labels">${stageList.map((s) => `<span title="${esc(s.name)}">${esc(SHORT[s.id] || s.name)}</span>`).join("")}</div>
            </div>
            <div class="hero-meta"><span><b>${stageList.length}</b> pipeline stages</span><span><b>3</b> environments</span><span><b>${recorded}</b> parts recorded</span><span><b>$0</b> in licences</span></div>
          </div>
          <div class="logo-strip rv d4" aria-label="The ${tools.length} open source tools in the course"><div class="logo-track">${[...tools, ...tools].map((t, k) => `<a href="/tools/${esc(t.id)}" data-link title="${esc(t.name)}" ${k >= tools.length ? 'aria-hidden="true" tabindex="-1"' : ""}>${ico(t.id)}</a>`).join("")}</div></div>
        </div>
      </section>

      <section class="section" id="watch">
        <div class="wrap">
          <div class="sec-head">
            <span class="eyebrow rv">Watch the series</span>
            <h2 class="rv">${premiered() ? "New parts every week." : `Premieres <span class="grad nowrap">1 January 2027.</span>`}</h2>
            <p class="rv">${premiered() ? "Every part is a short, real recording with the lesson, the code and every command linked under the video." : `${countdown()} The first parts are already recorded, tested end to end and waiting to go live.`}</p>
          </div>
          <div class="vids">${[...parts].sort((a, b) => a.number - b.number).slice(0, 6).map((p) => videoCard(p)).join("")}</div>
          <div class="rail-nav"><a class="btn btn-ghost" href="/videos" data-link>All ${parts.length} videos ${svg("arrow")}</a><a class="btn btn-ghost" href="${PLAYLIST}" target="_blank" rel="noopener">${svg("play")} Playlist</a><a class="btn btn-primary" href="${YOUTUBE}?sub_confirmation=1" target="_blank" rel="noopener">${svg("play")} Subscribe on YouTube</a></div>
        </div>
      </section>

      <section class="section" id="stages">
        <div class="wrap">
          <div class="sec-head">
            <span class="eyebrow rv">Commit to production</span>
            <h2 class="rv">${stageList.length} stages. One commit.</h2>
            <p class="rv">Scroll through the pipeline you will build. Each stage moves security a little further left, so problems are caught when they are cheap to fix.</p>
          </div>
          <div class="story">
            <div class="story-pin">
              <div class="glass story-visual" id="story-visual">
                <div><div class="sv-num grad" id="sv-num">01</div><div class="sv-name" id="sv-name"></div><p class="sv-left" id="sv-left"></p></div>
                <div><div class="sv-tools" id="sv-tools"></div><div class="sv-rail" id="sv-rail">${stageList.map(() => "<i></i>").join("")}</div></div>
              </div>
            </div>
            <div class="story-steps">
              ${stageList.map((s, i) => `
                <article class="step" data-i="${i}">
                  <span class="n">STAGE ${pad(s.order)}</span>
                  <h3>${esc(s.name)}</h3>
                  <p>${esc(s.summary)}</p>
                  <div class="shift">${svg("shield")}<span>${esc(s.shiftLeft)}</span></div>
                  <div class="chips">${toolChips(s.tools, tmap)}</div>
                </article>`).join("")}
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="wrap">
          <div class="sec-head center">
            <span class="eyebrow rv">Defence in depth</span>
            <h2 class="rv">Security at every layer.</h2>
            <p class="rv">Not one scanner at the end, but a gate at every step. If any of them says no, nothing ships.</p>
          </div>
          <div class="bento">
            ${layer("Secrets", "No keys in git", "Gitleaks scans every commit and a pre-commit hook stops leaks on your laptop.", ["gitleaks"], tmap, "span-2")}
            ${layer("Our code", "Bugs and unsafe patterns", "SonarQube and Semgrep read every line before it merges.", ["sonarqube", "semgrep"], tmap, "span-2")}
            ${layer("Dependencies", "Known vulnerable libraries", "Dependency-Check matches every library against the CVE database.", ["dependency-check", "nexus"], tmap, "span-2")}
            <div class="tile glass span-4 rv">
              <span class="k">Break it, then fix it</span>
              <h3>Every part breaks something on purpose.</h3>
              <div class="term"><div class="term-bar"><i></i><i></i><i></i><span>jenkins: devsecops / feat/gitleaks-secret-scan</span></div><pre id="term"></pre></div>
            </div>
            ${layer("Images", "Scanned and signed", "Hadolint, Trivy and an SBOM, then Cosign signs what we ship.", ["docker", "trivy", "cosign"], tmap, "span-2")}
            ${layer("Infrastructure", "Safe by default", "Terraform plans checked by Checkov, the account by Prowler.", ["terraform", "checkov", "prowler"], tmap, "span-2")}
            ${layer("Cluster", "Guard rails and eyes", "Kyverno at the door, Falco inside, Kubescape for posture.", ["kyverno", "falco", "kubescape"], tmap, "span-2")}
            ${layer("Running app", "Tested like a user", "Real browsers, real load and real attacks against preprod.", ["playwright", "k6", "zap"], tmap, "span-2")}
            ${layer("Every finding", "One list, one place", "DefectDojo collects every report. Alerts go to your phone.", ["defectdojo", "telegram", "grafana"], tmap, "span-2")}
            <div class="tile glass span-4 rv">
              <span class="k">Open source</span>
              <h3>${tools.length} tools. Zero licence fees.</h3>
              <p>Every tool in the course is free and open source. You pay only for the AWS servers while they run, and every part shows its cost and how to clean up.</p>
              <div class="big grad">$0</div>
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="wrap">
          <div class="sec-head center">
            <span class="eyebrow rv">One app, three worlds</span>
            <h2 class="rv">Dev. Preprod. Prod.</h2>
            <p class="rv">${esc(envs.summary)}</p>
          </div>
          <div class="envs">
            ${envCard("dev", "Move fast", "Every merge to main lands here first.", ["Deployed on every merge", "Small and cheap", "Debug friendly"], "rv")}
            ${envCard("preprod", "Prove it", "A copy of prod where the tests attack the app.", ["Playwright, k6 and ZAP run here", "Same size as prod", "Promotion only when green"], "rv")}
            ${envCard("prod", "Ship safely", "Real users, a canary first, and a rollback ready.", ["Manual approval", "Canary with auto rollback", "Strictest policies"], "rv")}
          </div>
          <div class="digest rv"><span>Built once, promoted everywhere:</span><code>the same signed image digest</code></div>
        </div>
      </section>

      <section class="section">
        <div class="wrap">
          <div class="sec-head">
            <span class="eyebrow rv">The curriculum</span>
            <h2 class="rv">${parts.length} parts. One pipeline.</h2>
            <p class="rv">Short, focused videos with a lesson, the code and every command. Follow them in order, or jump to the tool you need.</p>
          </div>
          <div class="rail" id="rail">
            ${modules.map((m, i) => `
              <article class="mod-card glass lift">
                <span class="k">Module ${pad(i + 1)}</span>
                <h3>${esc(m.title)}</h3>
                <p>${esc(m.summary)}</p>
                <ol>${m.parts.map((p) => `<li><a href="/parts/${esc(p.slug)}" data-link><span class="num">${pad(p.number)}</span><span>${esc(p.title)}</span><span class="s ${esc(p.status)}" title="${esc(STATUS[p.status])}"></span></a></li>`).join("")}</ol>
              </article>`).join("")}
          </div>
          <div class="rail-nav"><button type="button" data-rail="-1" aria-label="Previous modules">${svg("left")}</button><button type="button" data-rail="1" aria-label="Next modules">${svg("arrow")}</button></div>
        </div>
      </section>

      <section class="section">
        <div class="wrap">
          <div class="sec-head center">
            <span class="eyebrow rv">The toolbox</span>
            <h2 class="rv">${tools.length} tools you will actually use.</h2>
            <p class="rv">Each one has its own page: what it does, why it matters, the gate it enforces, a working config and the errors you will hit.</p>
          </div>
          <div class="wall rv">${tools.map((t) => `<a href="/tools/${esc(t.id)}" data-link>${ico(t.id)}<span>${esc(t.name)}</span></a>`).join("")}</div>
        </div>
      </section>

      <section class="section-tight">
        <div class="wrap stats">
          ${stat(parts.length, "hands-on parts")}${stat(tools.length, "open source tools")}${stat(stageList.length, "pipeline stages")}${stat(recorded, "parts recorded so far")}
        </div>
      </section>

      <section class="section">
        <div class="wrap-n">
          <div class="sec-head center"><span class="eyebrow rv">Questions</span><h2 class="rv">Good to know.</h2></div>
          <div class="faq rv">${faq.map((f) => `<details><summary>${esc(f.question)}${svg("plus")}</summary><p class="ans">${esc(f.answer)}</p></details>`).join("")}</div>
        </div>
      </section>

${dedication()}
      <section class="section-tight">
        <div class="wrap">
          <div class="finale glass rv">
            <span class="eyebrow">Ready when you are</span>
            <h2 class="mt-16">Your first commit<br><span class="grad">is one click away.</span></h2>
            <p>Start with part one: a Jenkins server on AWS, running in minutes from one script.</p>
            <div class="cta-row"><a class="btn btn-primary" href="/parts/jenkins-on-aws" data-link>Start part 1 ${svg("arrow")}</a><a class="btn btn-ghost" href="/pipeline" data-link>See the pipeline</a></div>
          </div>
        </div>
      </section>`;

    startBeam(stageList);
    startStory(stageList, tmap);
    startTerminal();
    startRail();
  }

  const layer = (k, title, text, ids, tmap, span) => `
    <div class="tile glass lift ${span} rv">
      <span class="k">${esc(k)}</span><h3>${esc(title)}</h3><p>${esc(text)}</p>
      <div class="logos">${ids.map((id) => `<a href="/tools/${esc(id)}" data-link title="${esc(tmap[id]?.name || id)}" aria-label="${esc(tmap[id]?.name || id)}">${ico(id)}</a>`).join("")}</div>
    </div>`;
  const envCard = (env, title, text, items, cls) => `
    <article class="env ${env} glass ${cls}"><span class="tag"><i></i>${env}</span><h3>${esc(title)}</h3><p>${esc(text)}</p>
    <ul>${items.map((x) => `<li>${svg("chev")}<span>${esc(x)}</span></li>`).join("")}</ul></article>`;
  const stat = (n, label) => `<div class="stat glass rv"><b class="count" data-to="${n}">${n}</b><span>${esc(label)}</span></div>`;

  const socialLinks = (links) => links.map((l) => {
    const p = BRAND()[l.label];
    const icon = p ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>` : `<svg class="stroke" viewBox="0 0 24 24" aria-hidden="true">${ICONS.ext}</svg>`;
    return `<a href="${esc(l.url)}" target="_blank" rel="noopener" aria-label="${esc(l.label)}" title="${esc(l.label)}">${icon}</a>`;
  }).join("");

  // ---------- hero beam: a commit travels the pipeline, fails once, then passes ----------
  function startBeam(stages) {
    const canvas = document.getElementById("beam-canvas");
    const labels = [...document.querySelectorAll("#beam-labels span")];
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const n = stages.length;
    const failAt = Math.max(0, stages.findIndex((s) => s.id === "scan"));
    let w = 0, h = 0, dpr = 1, raf = 0, t0 = performance.now(), visible = true;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const node = (i) => {
      const x = (w / n) * (i + 0.5);
      const y = h * 0.42 + Math.sin((i / (n - 1)) * Math.PI * 2) * h * 0.1;
      return [x, y];
    };
    const pts = Array.from({ length: n }, (_, i) => i);
    // one cycle: run A fails at the scan stage, run B passes everything
    const RUN = 4200, HOLD = 1500, CYCLE = (RUN + HOLD) * 2;
    const draw = (now) => {
      const t = reduced ? CYCLE - 1 : (now - t0) % CYCLE;
      const runB = t >= RUN + HOLD;
      const local = runB ? t - RUN - HOLD : t;
      const limit = runB ? n - 1 : failAt;
      const prog = Math.min(local / RUN, 1) * (n - 1);
      const head = Math.min(prog, limit);
      const failed = !runB && prog >= failAt;
      ctx.clearRect(0, 0, w, h);
      // track
      ctx.lineWidth = 2; ctx.lineCap = "round";
      ctx.beginPath(); pts.forEach((i) => { const [x, y] = node(i); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.stroke();
      // lit track
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, "#5ef2c8"); grad.addColorStop(0.5, "#4cc3ff"); grad.addColorStop(1, "#9b8cff");
      ctx.beginPath();
      for (let s = 0; s <= head * 20; s++) {
        const f = s / 20, i = Math.floor(f), k = f - i;
        const [x1, y1] = node(i), [x2, y2] = node(Math.min(i + 1, n - 1));
        const x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k;
        s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = grad; ctx.lineWidth = 2.5; ctx.shadowColor = "rgba(76,195,255,.7)"; ctx.shadowBlur = 14; ctx.stroke(); ctx.shadowBlur = 0;
      // nodes
      pts.forEach((i) => {
        const [x, y] = node(i);
        const passed = i < head || (runB && i <= head && local >= RUN);
        const isFail = failed && i === failAt;
        const r = isFail ? 7 : passed ? 5.5 : 4;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = isFail ? "#ff453a" : passed ? "#30d158" : "#2a2d35";
        if (isFail || passed) { ctx.shadowColor = isFail ? "rgba(255,69,58,.9)" : "rgba(48,209,88,.8)"; ctx.shadowBlur = isFail ? 22 : 12; }
        ctx.fill(); ctx.shadowBlur = 0;
        if (labels[i]) { labels[i].classList.toggle("on", passed && !isFail); labels[i].classList.toggle("bad", isFail); }
      });
      // the commit
      if (!failed && local < RUN + 200) {
        const i = Math.floor(head), k = head - i;
        const [x1, y1] = node(i), [x2, y2] = node(Math.min(i + 1, n - 1));
        const x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 22);
        g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(0.25, "rgba(94,242,200,.55)"); g.addColorStop(1, "rgba(94,242,200,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill();
      }
      if (!reduced && visible) raf = requestAnimationFrame(draw);
    };
    resize();
    const ro = new ResizeObserver(() => { resize(); if (reduced) draw(performance.now()); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible) raf = requestAnimationFrame(draw); });
    io.observe(canvas);
    raf = requestAnimationFrame(draw);
    onCleanup(() => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); });
  }

  // ---------- sticky stage story ----------
  function startStory(stages, tmap) {
    const steps = [...document.querySelectorAll(".step")];
    const num = document.getElementById("sv-num"), name = document.getElementById("sv-name"), left = document.getElementById("sv-left");
    const toolsEl = document.getElementById("sv-tools"), rail = [...document.querySelectorAll("#sv-rail i")];
    if (!steps.length || !num) return;
    let current = -1;
    const show = (i) => {
      if (i === current) return; current = i;
      const s = stages[i];
      num.textContent = pad(s.order); name.textContent = s.name; left.textContent = s.shiftLeft;
      toolsEl.innerHTML = s.tools.map((id) => `<a href="/tools/${esc(id)}" data-link title="${esc(tmap[id]?.name || id)}" aria-label="${esc(tmap[id]?.name || id)}">${ico(id)}</a>`).join("");
      rail.forEach((r, k) => r.classList.toggle("on", k <= i));
      steps.forEach((st, k) => st.classList.toggle("on", k === i));
    };
    show(0);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) show(Number(e.target.dataset.i)); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach((s) => io.observe(s));
    onCleanup(() => io.disconnect());
  }

  // ---------- terminal: the real break and fix from the Gitleaks part ----------
  function startTerminal() {
    const el = document.getElementById("term");
    if (!el) return;
    const lines = [
      ['<span class="p">$</span> git push', 500],
      ['<span class="c">[Secret scan] gitleaks git . --redact</span>', 700],
      ['RuleID:  aws-access-token', 250],
      ['File:    app/src/main/resources/application-dev.yml', 250],
      ['Secret:  REDACTED', 350],
      ['<span class="e">leaks found: 2</span>', 300],
      ['<span class="e">Finished: FAILURE</span>  stopped at the first gate', 1300],
      ['<span class="p">$</span> git reset --hard HEAD~1 &amp;&amp; git push --force-with-lease', 800],
      ['<span class="ok">no leaks found</span>', 300],
      ['<span class="ok">Finished: SUCCESS</span>', 300],
    ];
    let timer = 0, started = false;
    const play = () => {
      if (reduced) { el.innerHTML = lines.map((l) => l[0]).join("\n"); return; }
      let i = 0; el.innerHTML = "";
      const next = () => {
        if (i < lines.length) { el.innerHTML = lines.slice(0, i + 1).map((l) => l[0]).join("\n") + '\n<span class="cur"></span>'; timer = setTimeout(next, lines[i++][1]); }
        else timer = setTimeout(play, 4200);
      };
      next();
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started) { started = true; play(); } }, { threshold: 0.3 });
    io.observe(el);
    onCleanup(() => { clearTimeout(timer); io.disconnect(); });
  }

  function startRail() {
    const rail = document.getElementById("rail");
    document.querySelectorAll("[data-rail]").forEach((b) => b.addEventListener("click", () => {
      const card = rail.querySelector(".mod-card");
      rail.scrollBy({ left: Number(b.dataset.rail) * ((card?.offsetWidth || 320) + 16) * 2, behavior: reduced ? "auto" : "smooth" });
    }));
  }

  // ---------- curriculum ----------
  async function curriculum() {
    const [modules, tools] = await Promise.all([api("/modules"), api("/tools")]);
    const tmap = toolMap(tools);
    const parts = allParts(modules);
    setMeta("Curriculum", `All ${parts.length} parts of the free DevSecOps course, in pipeline order.`);
    const done = getDone();
    main.innerHTML = `
      <div class="wrap">
        <header class="page-head">
          <span class="eyebrow rv">Curriculum</span>
          <h1 class="rv">Every part, in<br><span class="grad">pipeline order.</span></h1>
          <p class="lede rv">${parts.length} parts in ${modules.length} modules. Each one adds a stage to the same pipeline, breaks something on purpose, and fixes it on screen.</p>
        </header>
        <div class="progress-card glass rv">
          <div class="ring" id="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="ringGrad" x1="0" x2="1"><stop offset="0" stop-color="#5ef2c8"/><stop offset="1" stop-color="#9b8cff"/></linearGradient></defs><circle class="bg" cx="50" cy="50" r="42"/><circle class="fg" cx="50" cy="50" r="42" stroke-dasharray="263.9" stroke-dashoffset="263.9"/></svg><b id="ring-pct">0%</b></div>
          <div><h2 id="ring-title">Your progress</h2><p id="ring-text">Mark parts as done. Your progress stays in this browser only.</p></div>
          <div class="legend">${statusPill("published")}${statusPill("recording")}${statusPill("planned")}</div>
        </div>
        <div class="filters rv" role="group" aria-label="Filter parts">
          <button type="button" data-f="all" aria-pressed="true">All</button>
          <button type="button" data-f="available" aria-pressed="false">Recorded</button>
          <button type="button" data-f="planned" aria-pressed="false">Coming next</button>
          <button type="button" data-f="todo" aria-pressed="false">Not done yet</button>
        </div>
        ${modules.map((m, i) => `
          <section class="module" data-module>
            <div class="module-head rv"><div><span class="eyebrow dim">Module ${pad(i + 1)}</span><h2>${esc(m.title)}</h2><p>${esc(m.summary)}</p></div><span class="muted small">${m.parts.length} ${m.parts.length === 1 ? "part" : "parts"}</span></div>
            <div class="parts">${m.parts.map((p) => partCard(p, tmap, done.has(p.slug))).join("")}</div>
          </section>`).join("")}
      </div>`;
    const update = () => {
      const d = getDone(), n = parts.filter((p) => d.has(p.slug)).length, pct = Math.round((n / parts.length) * 100);
      document.querySelector("#ring .fg").style.strokeDashoffset = String(263.9 * (1 - n / parts.length));
      document.getElementById("ring-pct").textContent = `${pct}%`;
      document.getElementById("ring-title").textContent = n ? `${n} of ${parts.length} parts done` : "Your progress";
    };
    requestAnimationFrame(update);
    main.addEventListener("dso-done", update);
    let filter = "all";
    const apply = () => {
      const d = getDone();
      main.querySelectorAll(".part-card").forEach((c) => {
        const s = c.dataset.status, slug = c.dataset.slug;
        const show = filter === "all" || (filter === "available" && s !== "planned") || (filter === "planned" && s === "planned") || (filter === "todo" && !d.has(slug));
        c.hidden = !show;
      });
      main.querySelectorAll("[data-module]").forEach((m) => { m.hidden = ![...m.querySelectorAll(".part-card")].some((c) => !c.hidden); });
    };
    main.querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", () => {
      filter = b.dataset.f;
      main.querySelectorAll("[data-f]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      apply();
    }));
  }

  const partLinks = (p) => {
    const out = [];
    if (p.codePath) out.push(`<a href="${REPO}/tree/main/${esc(p.codePath)}" target="_blank" rel="noopener" aria-label="Part ${pad(p.number)} lesson and code on GitHub">${svg("code")}GitHub</a>`);
    if (ytId(p.videoUrl)) out.push(`<a href="${esc(p.videoUrl)}" target="_blank" rel="noopener" aria-label="Part ${pad(p.number)} video on YouTube">${svg("play")}YouTube</a>`);
    else if (p.status !== "planned") out.push(`<a href="${PLAYLIST}" target="_blank" rel="noopener" aria-label="The course playlist on YouTube">${svg("play")}Playlist</a>`);
    if (p.articleUrl) out.push(`<a href="${esc(p.articleUrl)}" target="_blank" rel="noopener" aria-label="Part ${pad(p.number)} article on Dev.to">${svg("doc")}Dev.to</a>`);
    return out.length ? `<span class="part-links">${out.join("")}</span>` : "";
  };
  const partCard = (p, tmap, done) => `
    <article class="part-card glass lift rv ${done ? "is-done" : ""}" data-status="${esc(p.status)}" data-slug="${esc(p.slug)}">
      <div class="top"><span class="num">PART ${pad(p.number)}</span>${statusPill(p.status)}</div>
      <h3><a href="/parts/${esc(p.slug)}" data-link>${esc(p.title)}</a></h3>
      <p>${esc(p.summary)}</p>
      <div class="bottom"><div class="logos">${p.tools.slice(0, 5).map((id) => ico(id)).join("")}</div>${doneBtn(p.slug, done)}</div>
    </article>`;

  // ---------- part ----------
  async function partPage(slug) {
    const [p, modules, tools] = await Promise.all([api("/parts/" + encodeURIComponent(slug)), api("/modules"), api("/tools")]);
    if (!p) return notFound();
    const tmap = toolMap(tools);
    const parts = allParts(modules);
    const idx = parts.findIndex((x) => x.slug === slug);
    const mod = parts[idx]?.module;
    const prev = parts[idx - 1], next = parts[idx + 1];
    const done = getDone().has(slug);
    setMeta(p.title, p.summary);
    const links = [
      p.videoUrl ? `<a href="${esc(p.videoUrl)}" target="_blank" rel="noopener">${svg("play")}Watch the video</a>` : p.status !== "planned" ? `<a href="${PLAYLIST}" target="_blank" rel="noopener">${svg("play")}Watch the course playlist</a>` : `<span>${svg("play")}Video coming soon</span>`,
      p.articleUrl ? `<a href="${esc(p.articleUrl)}" target="_blank" rel="noopener">${svg("doc")}Read the article</a>` : `<span>${svg("doc")}Article coming soon</span>`,
      p.codePath ? `<a href="${REPO}/tree/main/${esc(p.codePath)}" target="_blank" rel="noopener">${svg("code")}Lesson, code and commands</a>` : `<span>${svg("code")}Lesson and code coming soon</span>`,
      ...(p.videoUrl ? [`<a href="${PLAYLIST}" target="_blank" rel="noopener">${svg("play")}The whole course playlist</a>`] : []),
    ];
    main.innerHTML = `
      <div class="wrap">
        <header class="page-head">
          <nav class="crumbs rv" aria-label="Breadcrumb"><a href="/curriculum" data-link>Curriculum</a>${svg("chev")}<span>${esc(mod?.title || "")}</span></nav>
          <div class="part-hero">
            <div>
              <div class="rv part-tags"><span class="eyebrow">Part ${pad(p.number)}</span>${statusPill(p.status)}</div>
              <h1 class="rv">${esc(p.title)}</h1>
              <p class="lede rv">${esc(p.summary)}</p>
              <div class="rv part-actions">${doneBtn(p.slug, done)}</div>
            </div>
            <div class="part-big" aria-hidden="true">${pad(p.number)}</div>
          </div>
        </header>
        <div class="layout-2">
          <div class="prose">
            ${ytId(p.videoUrl) ? `<section class="rv"><div class="vids one">${videoCard(p)}</div></section>` : ""}
            <section class="box glass rv"><h2>The goal</h2><p class="ink-20">${esc(p.goal)}</p></section>
            <section class="box glass rv"><h2>What you will learn</h2><ol class="learn">${p.learn.map((l, i) => `<li><i>${i + 1}</i><span>${esc(l)}</span></li>`).join("")}</ol></section>
            <section class="breakit rv"><div class="box flush"><h2>Break it on purpose</h2><p>${esc(p.breakIt)}</p></div></section>
            ${p.tools.length ? `<section class="rv"><h2 class="h-22">Tools in this part</h2><div class="chips">${toolChips(p.tools, tmap)}</div></section>` : ""}
          </div>
          <aside class="aside">
            <section class="box glass rv"><h2>Follow along</h2><div class="links-list">${links.join("")}</div></section>
            <section class="box glass rv"><h2>Cost</h2><p>${esc(p.cost)}</p></section>
          </aside>
        </div>
        <nav class="prevnext" aria-label="More parts">
          ${prev ? `<a class="glass lift rv" href="/parts/${esc(prev.slug)}" data-link><span class="k">Previous, part ${pad(prev.number)}</span><b>${esc(prev.title)}</b></a>` : "<span></span>"}
          ${next ? `<a class="glass lift rv next" href="/parts/${esc(next.slug)}" data-link><span class="k">Next, part ${pad(next.number)}</span><b>${esc(next.title)}</b></a>` : ""}
        </nav>
      </div>`;
  }

  // ---------- tools ----------
  async function toolsPage() {
    const tools = await api("/tools");
    setMeta("Tools", `The ${tools.length} open source tools used in the DevSecOps course.`);
    const cats = [...new Set(tools.map((t) => t.stage))];
    const stages = await api("/stages");
    const stageName = Object.fromEntries(stages.map((s) => [s.id, s.name]));
    main.innerHTML = `
      <div class="wrap">
        <header class="page-head">
          <span class="eyebrow rv">Tools</span>
          <h1 class="rv">${tools.length} tools.<br><span class="grad">All open source.</span></h1>
          <p class="lede rv">What each tool does, why it matters, the gate it enforces, a working config and the errors you will meet.</p>
        </header>
        <div class="search-field rv">${svg("search")}<input id="tool-q" type="search" placeholder="Filter tools" aria-label="Filter tools" autocomplete="off"></div>
        <div class="filters rv" role="group" aria-label="Filter by stage">
          <button type="button" data-s="all" aria-pressed="true">All</button>
          ${stages.filter((s) => cats.includes(s.id)).map((s) => `<button type="button" data-s="${esc(s.id)}" aria-pressed="false">${esc(s.name)}</button>`).join("")}
        </div>
        <div class="tool-grid" id="tool-grid">${tools.map((t) => `
          <a class="tool-card glass lift rv" href="/tools/${esc(t.id)}" data-link data-stage="${esc(t.stage)}" data-q="${esc((t.name + " " + t.category + " " + t.what).toLowerCase())}">
            <div class="head">${ico(t.id)}<div><h3>${esc(t.name)}</h3><div class="cat">${esc(t.category)} &middot; ${esc(stageName[t.stage] || t.stage)}</div></div></div>
            <p>${esc(t.what)}</p>
          </a>`).join("")}</div>
        <p class="empty" id="tool-empty" hidden>No tool matches that filter.</p>
      </div>`;
    let stage = "all";
    const q = document.getElementById("tool-q");
    const apply = () => {
      const term = q.value.trim().toLowerCase();
      let shown = 0;
      document.querySelectorAll("#tool-grid .tool-card").forEach((c) => {
        const ok = (stage === "all" || c.dataset.stage === stage) && (!term || c.dataset.q.includes(term));
        c.hidden = !ok; if (ok) { shown++; c.classList.add("in"); }
      });
      document.getElementById("tool-empty").hidden = shown > 0;
    };
    q.addEventListener("input", apply);
    main.querySelectorAll("[data-s]").forEach((b) => b.addEventListener("click", () => {
      stage = b.dataset.s;
      main.querySelectorAll("[data-s]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      apply();
    }));
  }

  async function toolPage(id) {
    const [res, stages] = await Promise.all([api("/tools/" + encodeURIComponent(id)), api("/stages")]);
    if (!res?.tool) return notFound();
    const t = res.tool;
    setMeta(t.name, t.what);
    const usedIn = res.parts || [];
    const stage = stages.find((s) => s.id === t.stage);
    main.innerHTML = `
      <div class="wrap">
        <header class="page-head">
          <nav class="crumbs rv" aria-label="Breadcrumb"><a href="/tools" data-link>Tools</a>${svg("chev")}<span>${esc(t.category)}</span></nav>
          <div class="tool-head rv">${ico(t.id)}<div><h1>${esc(t.name)}</h1><p class="muted tool-sub">${esc(t.category)}${stage ? ` &middot; ${esc(stage.name)} stage` : ""}</p></div></div>
          <p class="lede rv">${esc(t.what)}</p>
        </header>
        <div class="layout-2">
          <div class="prose">
            <section class="rv"><h2>Why it matters</h2><p>${esc(t.why)}</p></section>
            <section class="gate rv"><div class="box flush"><h2>The gate</h2><p class="ink-18">${esc(t.gate)}</p></div></section>
            <section class="rv"><h2 class="h-mb">A working config</h2>
              <div class="code"><div class="code-bar"><span>${esc(t.config.file)} &middot; ${esc(t.config.lang)}</span><button class="copy" type="button" data-copy>Copy</button></div><pre><code>${esc(t.config.code)}</code></pre></div>
            </section>
            ${t.errors?.length ? `<section class="rv"><h2 class="h-mb">Errors you will meet</h2><ul class="errors">${t.errors.map((e) => `<li><b>${esc(e.problem)}</b><span>${esc(e.fix)}</span></li>`).join("")}</ul></section>` : ""}
          </div>
          <aside class="aside">
            <section class="box glass rv"><h2>Facts</h2><dl class="facts">
              <div><dt>Category</dt><dd>${esc(t.category)}</dd></div>
              <div><dt>Licence</dt><dd>${esc(t.licence)}</dd></div>
              <div><dt>Stage</dt><dd>${esc(stage?.name || t.stage)}</dd></div>
              <div><dt>Website</dt><dd><a class="link-arrow" href="${esc(t.website)}" target="_blank" rel="noopener">${esc(t.website.replace(/^https?:\/\/(www\.)?/, "").split("/")[0])}</a></dd></div>
            </dl></section>
            <section class="box glass rv"><h2>Used in</h2>${usedIn.length ? `<div class="links-list used-in">${usedIn.map((p) => `<div class="used-row"><a href="/parts/${esc(p.slug)}" data-link><span class="mono faint">${pad(p.number)}</span>${esc(p.title)}</a>${partLinks(p)}</div>`).join("")}</div>` : `<p class="muted">Used across the platform parts.</p>`}</section>
          </aside>
        </div>
      </div>`;
    main.querySelector("[data-copy]")?.addEventListener("click", async (e) => {
      const b = e.currentTarget;
      try { await navigator.clipboard.writeText(t.config.code); b.textContent = "Copied"; b.classList.add("ok"); } catch { b.textContent = "Select and copy"; }
      setTimeout(() => { b.textContent = "Copy"; b.classList.remove("ok"); }, 1800);
    });
  }

  // ---------- pipeline ----------
  const PHASES = [
    { name: "Build and test", line: "Every commit is checked out, scanned for secrets, built and unit tested.", ids: ["code", "build", "test"] },
    { name: "Analyse the code", line: "Static analysis and known vulnerable libraries, before anything is packaged.", ids: ["analyse", "dependencies"] },
    { name: "Package and secure", line: "One image, scanned for CVEs and signed, so only what we built can run.", ids: ["package", "scan", "sign"] },
    { name: "Provision and deploy", line: "Infrastructure as code, a Helm release, then real attacks against preprod.", ids: ["provision", "deploy", "verify"] },
    { name: "Run and observe", line: "Policies at the door, a canary release, and eyes on everything in prod.", ids: ["guard", "release", "observe"] },
  ];
  async function pipelinePage() {
    const [stages, tools, modules] = await Promise.all([api("/stages"), api("/tools"), api("/modules")]);
    const tmap = toolMap(tools);
    const parts = allParts(modules);
    const byId = Object.fromEntries(stages.map((s) => [s.id, s]));
    const partsFor = (s) => parts.filter((p) => p.tools.some((t) => t !== "jenkins" && s.tools.includes(t)));
    setMeta("Pipeline", `${stages.length} stages in ${PHASES.length} phases from commit to production, and the tools at each one.`);
    main.innerHTML = `
      <div class="wrap">
        <header class="page-head">
          <span class="eyebrow rv">The pipeline</span>
          <h1 class="rv">${stages.length} stages from<br><span class="grad">commit to production.</span></h1>
          <p class="lede rv">One commit enters on the left. It reaches users only if every stage says yes. Here is every stage, the tool that runs it, and the part of the course that builds it.</p>
        </header>
        <nav class="phase-rail rv" aria-label="Pipeline phases">${PHASES.map((ph, i) => `
          <a href="#phase-${i + 1}" class="phase-step"><span class="n">${pad(i + 1)}</span><span class="t">${esc(ph.name)}</span><span class="logos">${[...new Set(ph.ids.flatMap((id) => byId[id]?.tools || []))].slice(0, 4).map((t) => ico(t)).join("")}</span></a>`).join("")}
        </nav>
        ${PHASES.map((ph, i) => `
          <section class="phase" id="phase-${i + 1}">
            <div class="phase-head rv"><span class="eyebrow">Phase ${pad(i + 1)}</span><h2>${esc(ph.name)}</h2><p>${esc(ph.line)}</p></div>
            <div class="stage-grid">${ph.ids.map((id) => byId[id]).filter(Boolean).map((s) => {
              const ps = partsFor(s);
              const live = ps.some((p) => p.status !== "planned");
              return `<article class="stage-card glass rv">
                <div class="sc-top"><span class="sc-num">STAGE ${pad(s.order)}</span><span class="status ${live ? "recording" : "planned"}">${live ? "Recorded" : "Planned"}</span></div>
                <h3>${esc(s.name)}</h3>
                <p>${esc(s.summary)}</p>
                <div class="tool-tiles">${s.tools.map((t) => `<a class="tool-tile" href="/tools/${esc(t)}" data-link>${ico(t)}<span>${esc(tmap[t]?.name || t)}</span></a>`).join("")}${s.tools.includes("sonarqube") ? `<a class="tool-tile" href="/parts/sonarqube-quality-gate" data-link>${ico("quality-gate")}<span>Quality Gate</span></a>` : ""}</div>
                <p class="shift"><b>Shift left:</b> ${esc(s.shiftLeft)}</p>
                ${ps.length ? `<div class="sc-parts">${ps.slice(0, 4).map((p) => `<a href="/parts/${esc(p.slug)}" data-link>Part ${pad(p.number)}</a>`).join("")}</div>` : ""}
              </article>`;
            }).join("")}</div>
          </section>`).join("")}
      </div>`;
  }

  // ---------- environments ----------
  async function environmentsPage() {
    const env = await api("/environments");
    setMeta("Environments", env.summary);
    main.innerHTML = `
      <div class="wrap">
        <header class="page-head">
          <span class="eyebrow rv">Environments</span>
          <h1 class="rv">dev, preprod<br><span class="grad">and prod.</span></h1>
          <p class="lede rv">${esc(env.summary)}</p>
        </header>
        <div class="envs envs-gap">
          ${envCard("dev", "Move fast", "Every merge to main lands here first.", ["Deployed on every merge", "Small and cheap", "Debug friendly"], "rv")}
          ${envCard("preprod", "Prove it", "A copy of prod where the tests attack the app.", ["Playwright, k6 and ZAP run here", "Same size as prod", "Promotion only when green"], "rv")}
          ${envCard("prod", "Ship safely", "Real users, a canary first, and a rollback ready.", ["Manual approval", "Canary with auto rollback", "Strictest policies"], "rv")}
        </div>
        <h2 class="rv h-sub">What changes between them</h2>
        <div class="table-wrap rv"><table class="env-table">
          <thead><tr><th scope="col">Aspect</th><th scope="col" class="dev">dev</th><th scope="col" class="preprod">preprod</th><th scope="col" class="prod">prod</th></tr></thead>
          <tbody>${env.rows.map((r) => `<tr><th scope="row">${esc(r.aspect)}</th><td>${esc(r.dev)}</td><td>${esc(r.preprod)}</td><td>${esc(r.prod)}</td></tr>`).join("")}</tbody>
        </table></div>
        <h2 class="rv h-sub h-sub-gap">How a change is promoted</h2>
        <ol class="promo">${env.promotion.map((s) => `<li class="rv">${esc(s)}</li>`).join("")}</ol>
      </div>`;
  }

  // ---------- glossary ----------
  async function glossaryPage() {
    const terms = [...(await api("/glossary"))].sort((a, b) => a.term.localeCompare(b.term));
    setMeta("Glossary", "Plain English definitions of every DevSecOps term used in the course.");
    const letters = [...new Set(terms.map((t) => t.term[0].toUpperCase()))];
    main.innerHTML = `
      <div class="wrap">
        <header class="page-head">
          <span class="eyebrow rv">Glossary</span>
          <h1 class="rv">Plain English,<br><span class="grad">no jargon.</span></h1>
          <p class="lede rv">${terms.length} terms you will hear in the course, explained in one or two sentences.</p>
        </header>
        <div class="search-field rv"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/></svg><input id="term-q" type="search" placeholder="Filter terms" aria-label="Filter terms" autocomplete="off"></div>
        <nav class="az rv" aria-label="Jump to letter">${letters.map((l) => `<a href="#g-${esc(l)}">${esc(l)}</a>`).join("")}</nav>
        <div class="terms" id="terms">${terms.map((t, i) => {
          const first = i === 0 || terms[i - 1].term[0].toUpperCase() !== t.term[0].toUpperCase();
          return `<article class="term-card glass rv" ${first ? `id="g-${esc(t.term[0].toUpperCase())}"` : ""} data-q="${esc((t.term + " " + t.definition).toLowerCase())}"><h2>${esc(t.term)}</h2><p>${esc(t.definition)}</p></article>`;
        }).join("")}</div>
        <p class="empty" id="term-empty" hidden>No term matches that filter.</p>
      </div>`;
    const q = document.getElementById("term-q");
    q.addEventListener("input", () => {
      const term = q.value.trim().toLowerCase(); let shown = 0;
      document.querySelectorAll("#terms .term-card").forEach((c) => { const ok = !term || c.dataset.q.includes(term); c.hidden = !ok; if (ok) { shown++; c.classList.add("in"); } });
      document.getElementById("term-empty").hidden = shown > 0;
    });
  }

  // ---------- about ----------
  async function aboutPage() {
    const course = await api("/course");
    setMeta("About", course.summary);
    const list = (title, items) => `<section class="list-card glass rv"><h2>${esc(title)}</h2><ul>${items.map((x) => `<li>${svg("check")}<span>${esc(x)}</span></li>`).join("")}</ul></section>`;
    main.innerHTML = `
      <div class="wrap">
        <header class="page-head">
          <span class="eyebrow rv">About</span>
          <h1 class="rv">A course that<br><span class="grad">ships itself.</span></h1>
          <p class="lede rv">${esc(course.summary)}</p>
        </header>
        <div class="cols-3">${list("What you will be able to do", course.outcomes)}${list("Who it is for", course.audience)}${list("What you need", course.prerequisites)}</div>
        <section class="section-tight">
          <div class="sec-head"><span class="eyebrow rv">How it is taught</span><h2 class="rv">Five rules, every part.</h2></div>
          <div class="stats">${course.principles.map((p, i) => `<div class="stat glass rv" data-d="${i % 5}"><b class="grad b-40">${pad(i + 1)}</b><span class="ink-17">${esc(p)}</span></div>`).join("")}</div>
        </section>
      </div>${dedication()}`;
  }

  // ---------- dedication ----------
  const CB_URL = "https://aws.amazon.com/developer/community/community-builders/";
  // set to "/assets/img/aws-community-builders.png" once the official logo from the member kit is in src/assets/img
  const CB_LOGO = "/assets/img/aws-community-builders.png";
  const dedication = () => `
      <section class="section-tight" id="thanks">
        <div class="wrap">
          <div class="cb glass rv">
            <div class="cb-mark ${CB_LOGO ? "logo" : "no-logo"}">${CB_LOGO ? `<img src="${CB_LOGO}" alt="AWS Community Builders logo" width="688" height="400" decoding="async" data-cb-logo>` : ""}<span class="cb-word" aria-hidden="true">AWS<br>Community<br>Builders</span></div>
            <div class="cb-text">
              <span class="eyebrow cb-eyebrow">Dedicated to</span>
              <h2>The AWS Community Builders program.</h2>
              <p>This course exists because of a community that taught me to learn in public and give it back. Thank you to every AWS Community Builder who shares what they build, and to the community managers who run the program, answer the questions and keep the doors open for people like me.</p>
              <p class="cb-pledge">So this one is for you, and for anyone starting out: 30 parts, every tool open source, every line of code on GitHub, free forever.</p>
              <div class="cb-chips"><span>${svg("check")}100% free</span><span>${svg("check")}Open source tools only</span><span>${svg("check")}Built in public</span></div>
              <a class="btn btn-ghost cb-link" href="${CB_URL}" target="_blank" rel="noopener">About the program ${svg("ext")}</a>
            </div>
          </div>
        </div>
      </section>`;
  // show the logo tile only when the logo file is there
  function wireDedication() {
    main.querySelectorAll("[data-cb-logo]").forEach((img) => {
      const box = img.closest(".cb-mark");
      const ok = () => box.classList.add("has-logo");
      const bad = () => { img.remove(); box.classList.add("no-logo"); };
      if (img.complete) (img.naturalWidth ? ok() : bad()); else { img.addEventListener("load", ok); img.addEventListener("error", bad); }
    });
  }

  // ---------- videos ----------
  const PREMIERE = new Date("2027-01-01T00:00:00+05:30");
  const premiered = () => Date.now() >= PREMIERE.getTime();
  const countdown = () => { const d = Math.ceil((PREMIERE.getTime() - Date.now()) / 86400000); return d > 1 ? `${d} days to go.` : d === 1 ? "One day to go." : ""; };
  const ytId = (url) => { const m = String(url || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : ""; };
  function videoCard(p) {
    const id = ytId(p.videoUrl);
    const badge = id ? `<span class="status published">Watch now</span>` : p.status === "planned" ? `<span class="status planned">Coming next</span>` : `<span class="status recording">${premiered() ? "Coming soon" : "Premieres 1 Jan"}</span>`;
    const cover = id
      ? `<button class="vid-cover yt" type="button" data-yt="${esc(id)}" aria-label="Play part ${p.number}: ${esc(p.title)}"><img src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="" loading="lazy"><span class="play">${svg("play")}</span></button>`
      : `<div class="vid-cover"><span class="vid-num">${pad(p.number)}</span><span class="vid-logos">${p.tools.filter((t) => t !== "jenkins" || p.tools.length === 1).slice(0, 3).map((t) => ico(t)).join("")}</span></div>`;
    return `<article class="vid glass lift rv">${cover}<div class="vid-body"><div class="top"><span class="num">PART ${pad(p.number)}</span>${badge}</div><h3><a href="/parts/${esc(p.slug)}" data-link>${esc(p.title)}</a></h3><p>${esc(p.summary)}</p>${partLinks(p)}</div></article>`;
  }
  async function videosPage() {
    const modules = await api("/modules");
    const parts = allParts(modules);
    setMeta("Videos", "Every video of the free DevSecOps course, part by part.");
    main.innerHTML = `
      <div class="wrap">
        <header class="page-head">
          <span class="eyebrow rv">Videos</span>
          <h1 class="rv">${premiered() ? "Watch every part." : `Premieres<br><span class="grad nowrap">1 January 2027.</span>`}</h1>
          <p class="lede rv">${parts.length} short, real recordings. Each one links the lesson, the code and every command in its description. ${premiered() ? "" : countdown()}</p>
          <div class="cta-row left rv"><a class="btn btn-primary" href="${PLAYLIST}" target="_blank" rel="noopener">${svg("play")} Watch the playlist</a><a class="btn btn-ghost" href="${YOUTUBE}?sub_confirmation=1" target="_blank" rel="noopener">Subscribe on YouTube</a></div>
        </header>
        ${modules.map((m, i) => `
          <section class="module">
            <div class="module-head rv"><div><span class="eyebrow dim">Module ${pad(i + 1)}</span><h2>${esc(m.title)}</h2></div><span class="muted small">${m.parts.length} ${m.parts.length === 1 ? "video" : "videos"}</span></div>
            <div class="vids">${m.parts.map((p) => videoCard(p)).join("")}</div>
          </section>`).join("")}
      </div>`;
  }
  // lite YouTube embed: the player loads only after a click
  main.addEventListener("click", (e) => {
    const b = e.target.closest("[data-yt]");
    if (!b) return;
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
    f.title = b.getAttribute("aria-label") || "YouTube video";
    f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    f.allowFullscreen = true;
    // build the player box first, then swap it in: the clicked element leaves the page when the cover is replaced
    const box = Object.assign(document.createElement("div"), { className: "vid-cover playing" });
    box.appendChild(f);
    b.replaceWith(box);
  });

  function notFound() {
    setMeta("Page not found");
    main.innerHTML = `<div class="wrap"><header class="page-head page-msg"><span class="eyebrow fail">404</span><h1>This stage<br><span class="grad">does not exist.</span></h1><p class="lede center-x">The page you asked for is not in the pipeline. Try the curriculum or search with /.</p><div class="cta-row"><a class="btn btn-primary" href="/" data-link>Go home ${svg("arrow")}</a><a class="btn btn-ghost" href="/curriculum" data-link>Curriculum</a></div></header></div>`;
  }

  function failed(e) {
    console.error(e);
    main.innerHTML = `<div class="wrap"><header class="page-head page-msg"><span class="eyebrow fail">Error</span><h1>The course content did not load.</h1><p class="lede center-x">Please refresh the page. If it keeps happening, the API may be down.</p></header></div>`;
  }

  // ---------- after every render ----------
  function enhance() {
    wireDedication();
    // the hero is the first screen: show it right away, never wait for a scroll
    main.querySelectorAll(".hero .rv").forEach((e) => e.classList.add("in"));
    const els = main.querySelectorAll(".rv:not(.in)");
    if (reduced || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); }
    else {
      const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
      els.forEach((e) => io.observe(e));
      onCleanup(() => io.disconnect());
    }
    // count up numbers once visible
    const counts = main.querySelectorAll(".count");
    if (!reduced && counts.length) {
      const io = new IntersectionObserver((entries) => entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        const el = en.target, to = Number(el.dataset.to), t0 = performance.now();
        const tick = (now) => { const k = Math.min((now - t0) / 1100, 1), v = Math.round(to * (1 - Math.pow(1 - k, 3))); el.textContent = String(v); if (k < 1) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      }), { threshold: 0.6 });
      counts.forEach((c) => io.observe(c));
      onCleanup(() => io.disconnect());
    }
  }

  // done toggles work on any page
  main.addEventListener("click", (e) => {
    const b = e.target.closest("[data-done]");
    if (!b) return;
    const d = getDone(), slug = b.dataset.done, on = !d.has(slug);
    on ? d.add(slug) : d.delete(slug); setDone(d);
    b.setAttribute("aria-pressed", String(on)); b.querySelector("span").textContent = on ? "Done" : "Mark done";
    b.closest(".part-card")?.classList.toggle("is-done", on);
    main.dispatchEvent(new Event("dso-done"));
  });

  // ---------- router ----------
  const routes = [
    [/^\/$/, home], [/^\/curriculum$/, curriculum], [/^\/parts\/([a-z0-9-]+)$/, partPage],
    [/^\/tools$/, toolsPage], [/^\/tools\/([a-z0-9-]+)$/, toolPage], [/^\/pipeline$/, pipelinePage],
    [/^\/environments$/, environmentsPage], [/^\/glossary$/, glossaryPage], [/^\/about$/, aboutPage], [/^\/videos$/, videosPage],
  ];

  async function render() {
    cleanups.forEach((fn) => { try { fn(); } catch { /* ignore */ } }); cleanups = [];
    const path = location.pathname.replace(/\/+$/, "") || "/";
    const match = routes.map(([re, fn]) => [path.match(re), fn]).find(([m]) => m);
    document.querySelectorAll("#nav a").forEach((a) => {
      const href = a.getAttribute("href");
      const on = path === href || path.startsWith(href + "/");
      on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });
    try {
      if (match) await match[1](...match[0].slice(1)); else notFound();
    } catch (e) { failed(e); }
    enhance();
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }

  function go(href) {
    const url = new URL(href, location.origin);
    if (url.pathname === location.pathname && url.hash) { document.getElementById(url.hash.slice(1))?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" }); history.replaceState(null, "", url); return; }
    history.pushState(null, "", url);
    window.scrollTo(0, 0);
    render().then(() => main.focus({ preventScroll: true }));
  }

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-link]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    closeMenu();
    go(a.getAttribute("href"));
  });
  window.addEventListener("popstate", render);

  // ---------- chrome: nav, menu, scroll meter, env badge, footer ----------
  const gnav = document.getElementById("gnav"), meter = document.getElementById("scroll-meter");
  const onScroll = () => {
    gnav.classList.toggle("scrolled", window.scrollY > 8);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    meter.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const menuBtn = document.getElementById("menu-btn"), nav = document.getElementById("nav");
  const closeMenu = () => { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); menuBtn.setAttribute("aria-label", "Open menu"); document.body.style.overflow = ""; };
  menuBtn.addEventListener("click", () => {
    const open = !nav.classList.contains("open");
    nav.classList.toggle("open", open); menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
  });
  window.addEventListener("resize", () => { if (window.innerWidth > 900) closeMenu(); });

  api("/course").then((c) => { document.getElementById("footer-socials").innerHTML = socialLinks(c.instructor.links); }).catch(() => {});

  // ---------- search palette ----------
  const palette = document.getElementById("palette"), pq = document.getElementById("palette-q"), pr = document.getElementById("palette-results");
  let sel = 0, timer = 0, lastFocus = null;
  const openPalette = () => { lastFocus = document.activeElement; palette.hidden = false; pq.value = ""; pr.innerHTML = `<li class="hint">Search ${"tools, parts and terms"}. Try "trivy", "canary" or "secret".</li>`; pq.focus(); };
  const closePalette = () => { if (palette.hidden) return; palette.hidden = true; lastFocus?.focus?.(); };
  const highlight = () => pr.querySelectorAll("a").forEach((a, i) => a.setAttribute("aria-selected", String(i === sel)));
  document.getElementById("open-search").addEventListener("click", openPalette);
  palette.addEventListener("click", (e) => { if (e.target === palette) closePalette(); });
  pq.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const q = pq.value.trim();
      if (q.length < 2) { pr.innerHTML = `<li class="hint">Type at least 2 characters.</li>`; return; }
      try {
        const idx = await (window.__searchIndex ||= fetch("/api/search-index.json").then((r) => r.json()));
        const ql = q.toLowerCase();
        const hits = idx.filter((h) => h.text.includes(ql));
        sel = 0;
        pr.innerHTML = hits.length ? hits.slice(0, 12).map((h) => `<li><a href="${esc(h.route)}" data-link role="option"><span class="type">${esc(h.type)}</span>${esc(h.title)}</a></li>`).join("") : `<li class="hint">Nothing found for \u201c${esc(q)}\u201d.</li>`;
        highlight();
      } catch { pr.innerHTML = `<li class="hint">Search is unavailable right now.</li>`; }
    }, 140);
  });
  pr.addEventListener("click", (e) => { if (e.target.closest("a")) closePalette(); });
  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if (e.key === "/" && !typing && palette.hidden) { e.preventDefault(); openPalette(); return; }
    if (e.key === "Escape" && nav.classList.contains("open")) { closeMenu(); return; }
    if (palette.hidden) return;
    const items = pr.querySelectorAll("a");
    if (e.key === "Escape") closePalette();
    else if (e.key === "ArrowDown" && items.length) { e.preventDefault(); sel = (sel + 1) % items.length; highlight(); }
    else if (e.key === "ArrowUp" && items.length) { e.preventDefault(); sel = (sel - 1 + items.length) % items.length; highlight(); }
    else if (e.key === "Enter" && items[sel]) { e.preventDefault(); closePalette(); go(items[sel].getAttribute("href")); }
  });

  render();
})();
