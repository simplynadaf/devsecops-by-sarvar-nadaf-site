/* DevSecOps by Sarvar Nadaf: single-page front end.
   Renders everything from the read-only JSON API (/api/*). No framework, no build step,
   no inline scripts (the Content-Security-Policy forbids them). */
(() => {
  "use strict";

  const REPO = "https://github.com/simplynadaf/devsecops-by-sarvar-nadaf";
  const main = document.getElementById("main");
  const cache = new Map();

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
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    shield: '<path d="M12 3 20 6v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Z"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5h4a1.75 1.75 0 0 1 0 3.5h-3a1.75 1.75 0 0 0 0 3.5h4"/>',
    gate: '<path d="M4 21V7l8-4 8 4v14"/><path d="M9 21v-6h6v6"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  };
  // Brand icon paths live in brand-icons.js (Simple Icons, CC0-1.0)
  const BRAND = window.BRAND_ICONS || {};
  const BRAND_COLOR = {"YouTube": "#ff3b3b", "GitHub": "#e9edf4", "Dev.to": "#e9edf4", "LinkedIn": "#3d8bdf", "X": "#e9edf4", "Instagram": "#e4405f", "Facebook": "#1877f2", "Website": "#4fe3c1"};
  const socialIcons = (links, cls = "") => `<ul class="socials ${cls}">${links.map((l) => {
    const icon = BRAND[l.label]
      ? `<svg viewBox="0 0 24 24" aria-hidden="true" class="fill"><path d="${BRAND[l.label]}"/></svg>`
      : `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z"/></svg>`;
    return `<li><a class="social" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(l.label)}" title="${esc(l.label)}" data-brand="${esc(l.label)}">${icon}</a></li>`;
  }).join("")}</ul>`;
  const chip = (id, label) => `<a class="chip" href="/tools/${esc(id)}" data-link>${esc(label)}</a>`;
  const statusPill = (s) => `<span class="pill pill-${esc(s)}">${s === "published" ? "Live" : s === "recording" ? "Recording" : "Coming soon"}</span>`;
  const toolName = (tools, id) => (tools.find((t) => t.id === id) || { name: id }).name;

  function setTitle(t) { document.title = t ? `${t} | DevSecOps by Sarvar Nadaf` : "DevSecOps by Sarvar Nadaf | Build a production DevSecOps pipeline on AWS"; }

  function reveal() {
    const els = main.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((e, i) => { e.style.transitionDelay = `${Math.min(i % 6, 5) * 60}ms`; io.observe(e); });
  }

  function codeBlock(cfg, note) {
    if (!cfg) return "";
    return `<div class="code"><div class="code-head"><span>${esc(cfg.file)}</span><button class="copy" type="button" data-copy>Copy</button></div>
      <pre><code>${esc(cfg.code)}</code></pre>${note ? `<div class="code-note">${note}</div>` : ""}</div>`;
  }

  // ---------- pages ----------
  async function home() {
    const [course, stages, modules, tools, envs, faq] = await Promise.all([api("/course"), api("/stages"), api("/modules"), api("/tools"), api("/environments"), api("/faq")]);
    const parts = modules.flatMap((m) => m.parts);
    setTitle("");
    main.innerHTML = `
      <section class="hero wrap">
        <span class="eyebrow">Free course · Open-source tools · AWS</span>
        <h1>Ship secure software,<br><span class="accent">from commit to prod.</span></h1>
        <p class="lede">${esc(course.tagline)} Made for beginners, built to production standards.</p>
        <div class="hero-cta">
          <a class="btn btn-primary" href="/parts/${esc(parts[0].slug)}" data-link>Start the course ${svg("arrow")}</a>
          <a class="btn btn-ghost" href="/pipeline" data-link>See the full pipeline</a>
        </div>
        <div class="hero-meta">
          <span><i></i>${parts.length} hands-on parts</span>
          <span><i></i>${tools.length} tools explained</span>
          <span><i></i>${stages.length} pipeline stages</span>
          <span><i></i>dev → preprod → prod</span>
        </div>

        <div class="card rail-card reveal">
          <div class="card-in">
            <div class="rail-top">
              <span class="label"><span class="dot-live"></span>The pipeline you will build</span>
              <span class="muted small">Select a stage</span>
            </div>
            <div class="rail" id="rail">
              <span class="rail-pulse" aria-hidden="true"></span>
              ${stages.map((s, i) => `<button class="node${i === 0 ? " active" : ""}" type="button" data-stage="${i}" aria-label="${esc(s.name)}"><span class="node-dot">${pad(s.order)}</span><span class="node-name">${esc(s.name)}</span></button>`).join("")}
            </div>
            <div class="rail-detail" id="rail-detail" aria-live="polite"></div>
          </div>
        </div>
      </section>

      <div class="wrap"><div class="strip">${course.principles.map((p) => `<span>${svg("check")}${esc(p)}</span>`).join("")}</div></div>

      <section class="section wrap">
        <div class="section-head reveal"><span class="eyebrow">Outcomes</span><h2>What you will be able to do</h2><p>${esc(course.summary)}</p></div>
        <ol class="outcomes">${course.outcomes.map((o) => `<li class="reveal">${esc(o)}</li>`).join("")}</ol>
      </section>

      <section class="section wrap">
        <div class="section-head reveal"><span class="eyebrow">Curriculum</span><h2>${modules.length} modules, one pipeline</h2><p>Each part adds one stage, breaks something on purpose, and fixes it. Short enough for an evening.</p></div>
        <div class="grid g4">${modules.map((m, i) => `
          <a class="card mod reveal" href="/curriculum#${esc(m.id)}" data-link><div class="card-in">
            <span class="mod-num">MODULE ${pad(i + 1)}</span><h3>${esc(m.title)}</h3><p>${esc(m.summary)}</p>
            <div class="count"><span>${m.parts.length} part${m.parts.length > 1 ? "s" : ""}</span>${svg("arrow")}</div>
          </div></a>`).join("")}</div>
      </section>

      <section class="section wrap">
        <div class="section-head reveal"><span class="eyebrow">Environments</span><h2>Build once, promote safely</h2><p>${esc(envs.summary)}</p></div>
        ${envStrip(envs)}
      </section>

      <section class="section wrap">
        <div class="grid g2">
          <div class="card reveal"><div class="card-in"><span class="eyebrow">Who it is for</span>
            <ul class="checklist mt-18">${course.audience.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></div></div>
          <div class="card reveal"><div class="card-in"><span class="eyebrow">What you need</span>
            <ul class="checklist mt-18">${course.prerequisites.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></div></div>
        </div>
      </section>

      <section class="section-tight wrap">${instructorCard(course.instructor)}</section>

      <section class="section wrap">
        <div class="section-head reveal"><span class="eyebrow">FAQ</span><h2>Questions, answered</h2></div>
        ${faqList(faq)}
      </section>

      <section class="section-tight wrap">
        <div class="card cta-band reveal"><div class="card-in">
          <h2>Your first stage takes one evening.</h2>
          <p>Start with a safe AWS setup and a Jenkins server. Everything else builds from there.</p>
          <div class="hero-cta"><a class="btn btn-primary" href="/parts/${esc(parts[0].slug)}" data-link>Start the course ${svg("arrow")}</a>
          <a class="btn btn-ghost" href="/curriculum" data-link>Browse the curriculum</a></div>
        </div></div>
      </section>`;

    const detail = document.getElementById("rail-detail");
    const show = (i) => {
      const s = stages[i];
      detail.innerHTML = `<div><h2>${esc(s.name)}</h2><p>${esc(s.summary)}</p><div class="chips mt-14">${s.tools.map((t) => chip(t, toolName(tools, t))).join("")}</div></div>
        <div class="shift">${svg("shield")}<span><b class="accent-b">Security shifted left:</b> ${esc(s.shiftLeft)}</span></div>`;
      document.querySelectorAll("#rail .node").forEach((n) => n.classList.toggle("active", Number(n.dataset.stage) === i));
    };
    show(0);
    document.getElementById("rail").addEventListener("click", (e) => { const n = e.target.closest(".node"); if (n) show(Number(n.dataset.stage)); });
    const rail = document.getElementById("rail");
    const size = () => rail.style.setProperty("--rail-w", `${rail.clientWidth * 0.94 - 12}px`);
    size(); window.addEventListener("resize", size, { passive: true });
  }

  function envStrip(envs) {
    const addr = (k) => (envs.rows.find((r) => r.aspect === "Address") || {})[k] || "";
    const when = (k) => (envs.rows.find((r) => r.aspect === "Deploys when") || {})[k] || "";
    const col = (k, name) => `<div class="card env-col reveal"><div class="card-in"><h2><i class="i-${k}"></i>${name}</h2><p>${esc(when(k))}</p><code>${esc(addr(k))}</code></div></div>`;
    const arrow = `<div class="env-arrow">${svg("arrow")}</div>`;
    return `<div class="envs">${col("dev", "dev")}${arrow}${col("preprod", "preprod")}${arrow}${col("prod", "prod")}</div>
      <p class="mt-22"><a href="/environments" data-link>See exactly what changes between environments →</a></p>`;
  }

  function instructorCard(ins) {
    return `<div class="card instructor reveal"><div class="card-in"><div class="avatar"><picture>
        <source type="image/webp" srcset="/assets/img/sarvar-nadaf-240.webp 240w, /assets/img/sarvar-nadaf-480.webp 480w" sizes="132px">
        <img src="/assets/img/sarvar-nadaf-480.jpg" srcset="/assets/img/sarvar-nadaf-240.jpg 240w, /assets/img/sarvar-nadaf-480.jpg 480w" sizes="132px" width="480" height="480" alt="${esc(ins.name)}" loading="lazy" decoding="async"></picture></div>
      <div><span class="eyebrow">Your instructor</span><h2 class="mt-12">${esc(ins.name)}</h2><p class="role">${esc(ins.role)}</p><p>${esc(ins.bio)}</p>
      ${socialIcons(ins.links)}</div></div></div>`;
  }

  function faqList(faq) {
    return `<div class="faq">${faq.map((f) => `<details class="reveal"><summary>${esc(f.question)}</summary><p>${esc(f.answer)}</p></details>`).join("")}</div>`;
  }

  async function curriculum() {
    const [modules, tools] = await Promise.all([api("/modules"), api("/tools")]);
    setTitle("Curriculum");
    const total = modules.reduce((n, m) => n + m.parts.length, 0);
    main.innerHTML = `<div class="wrap"><header class="page-head"><span class="eyebrow">Curriculum</span><h1>Every part, in pipeline order</h1>
      <p class="lede">${total} parts across ${modules.length} modules. Each one adds a stage, shows a real failure, and ends with working code in the repo.</p></header>
      <div class="toolbar"><input class="input" id="filter-q" type="search" placeholder="Filter by title or tool, e.g. trivy" aria-label="Filter parts"></div>
      <div id="mods"></div></div>`;
    const render = (q) => {
      const s = q.trim().toLowerCase();
      const html = modules.map((m, i) => {
        const parts = m.parts.filter((p) => !s || p.title.toLowerCase().includes(s) || p.summary.toLowerCase().includes(s) || p.tools.some((t) => t.includes(s) || toolName(tools, t).toLowerCase().includes(s)));
        if (!parts.length) return "";
        return `<section class="module-block" id="${esc(m.id)}"><header><span class="mod-num">MODULE ${pad(i + 1)}</span><h2>${esc(m.title)}</h2><p>${esc(m.summary)}</p></header>
          <div class="part-list">${parts.map((p) => `<a class="part-row" href="/parts/${esc(p.slug)}" data-link>
            <span class="idx">${pad(p.number)}</span>
            <div><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>${p.tools.length ? `<div class="chips">${p.tools.slice(0, 6).map((t) => `<span class="chip">${esc(toolName(tools, t))}</span>`).join("")}${p.tools.length > 6 ? `<span class="chip">+${p.tools.length - 6}</span>` : ""}</div>` : ""}</div>
            ${statusPill(p.status)}</a>`).join("")}</div></section>`;
      }).join("");
      document.getElementById("mods").innerHTML = html || `<div class="empty">No part matches “${esc(q)}”.</div>`;
    };
    render("");
    document.getElementById("filter-q").addEventListener("input", (e) => render(e.target.value));
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }

  async function partPage(slug) {
    const [part, modules, tools] = await Promise.all([api("/parts/" + encodeURIComponent(slug)), api("/modules"), api("/tools")]);
    if (!part) return notFound();
    const all = modules.flatMap((m) => m.parts);
    const mod = modules.find((m) => m.parts.some((p) => p.slug === slug));
    const i = all.findIndex((p) => p.slug === slug);
    const prev = all[i - 1], next = all[i + 1];
    const live = part.status === "published";
    setTitle(part.title);
    const res = (href, icon, label, ok) => ok && href
      ? `<a class="res" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${svg(icon)}<span>${label}</span>${svg("arrow")}</a>`
      : `<div class="res">${svg(icon)}<span>${label}</span><em>Coming soon</em></div>`;
    main.innerHTML = `<div class="wrap">
      <header class="page-head"><nav class="crumbs" aria-label="Breadcrumb"><a href="/curriculum" data-link>Curriculum</a><span aria-hidden="true">/</span><a href="/curriculum#${esc(mod.id)}" data-link>${esc(mod.title)}</a></nav>
        <h1>${esc(part.title)}</h1><p class="lede">${esc(part.summary)}</p></header>
      <div class="doc"><div class="doc-main">
        <section class="reveal"><div class="callout callout-pass">${svg("target")}<div><strong>Goal</strong><p>${esc(part.goal)}</p></div></div></section>
        <section class="reveal"><h2>What you will learn</h2><ul class="checklist">${part.learn.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></section>
        ${part.tools.length ? `<section class="reveal"><h2>Tools in this part</h2><div class="grid g2">${part.tools.map((t) => {
          const tool = tools.find((x) => x.id === t);
          return `<a class="card" href="/tools/${esc(t)}" data-link><div class="card-in pad-18"><div class="tool-mini"><strong>${esc(tool.name)}</strong><span class="mono-tag">${esc(tool.category)}</span></div><p class="muted small mt-8">${esc(tool.what)}</p></div></a>`;
        }).join("")}</div></section>` : ""}
        <section class="reveal"><h2>Break it on purpose</h2><div class="callout callout-fail">${svg("bolt")}<div><strong>The planned failure</strong><p>${esc(part.breakIt)} Then we read the error together and fix it on screen.</p></div></div></section>
        <section class="reveal"><h2>Cost and clean-up</h2><div class="callout callout-warn">${svg("coin")}<div><strong>Before you start</strong><p>${esc(part.cost)}</p></div></div></section>
        <nav class="pager" aria-label="Part navigation">
          ${prev ? `<a class="card" href="/parts/${esc(prev.slug)}" data-link><div class="card-in"><small>Previous</small>${esc(prev.title)}</div></a>` : "<span></span>"}
          ${next ? `<a class="card next" href="/parts/${esc(next.slug)}" data-link><div class="card-in"><small>Next</small>${esc(next.title)}</div></a>` : ""}
        </nav>
      </div>
      <aside class="side">
        <div class="card"><div class="card-in"><h2 class="side-title">This part</h2><dl class="meta-list">
          <div><dt>Order</dt><dd>${pad(part.number)} of ${pad(all.length - 1)}</dd></div>
          <div><dt>Module</dt><dd>${esc(mod.title)}</dd></div>
          <div><dt>Status</dt><dd>${statusPill(part.status)}</dd></div></dl></div></div>
        <div class="card"><div class="card-in"><h2 class="side-title">Resources</h2>
          ${res(part.videoUrl, "play", "Video walkthrough", live)}
          ${res(part.articleUrl, "doc", "Written guide", live)}
          ${res(`${REPO}/tree/main/${part.codePath}`, "code", "Code on GitHub", live)}
        </div></div>
      </aside></div></div>`;
  }

  async function toolsPage() {
    const [tools, stages] = await Promise.all([api("/tools"), api("/stages")]);
    setTitle("Tools");
    main.innerHTML = `<div class="wrap"><header class="page-head"><span class="eyebrow">Tools</span><h1>${tools.length} tools, each with a job</h1>
      <p class="lede">What each tool is, why the pipeline needs it, the gate it enforces, and the errors you will actually hit.</p></header>
      <div class="toolbar"><input class="input" id="tool-q" type="search" placeholder="Search tools" aria-label="Search tools">
        <div class="chips" id="stage-filters"><button class="filter" type="button" aria-pressed="true" data-stage="">All</button>${stages.map((s) => `<button class="filter" type="button" aria-pressed="false" data-stage="${esc(s.id)}">${esc(s.name)}</button>`).join("")}</div></div>
      <div class="grid g3" id="tool-grid"></div><div class="spacer-80"></div></div>`;
    let stage = "", q = "";
    const render = () => {
      const list = tools.filter((t) => (!stage || t.stage === stage) && (!q || (t.name + " " + t.category + " " + t.what).toLowerCase().includes(q)));
      document.getElementById("tool-grid").innerHTML = list.length ? list.map((t) => `<a class="card tool-card" href="/tools/${esc(t.id)}" data-link><div class="card-in">
        <header><div><h2>${esc(t.name)}</h2><span class="cat">${esc(t.category)}</span></div><span class="mono-tag">${esc((stages.find((s) => s.id === t.stage) || {}).name || t.stage)}</span></header>
        <p>${esc(t.what)}</p><footer>${esc(t.licence)}</footer></div></a>`).join("") : `<div class="empty span-all">No tool matches.</div>`;
    };
    render();
    document.getElementById("tool-q").addEventListener("input", (e) => { q = e.target.value.trim().toLowerCase(); render(); });
    document.getElementById("stage-filters").addEventListener("click", (e) => {
      const b = e.target.closest(".filter"); if (!b) return;
      stage = b.dataset.stage;
      document.querySelectorAll("#stage-filters .filter").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      render();
    });
  }

  async function toolPage(id) {
    const [detail, stages] = await Promise.all([api("/tools/" + encodeURIComponent(id)), api("/stages")]);
    if (!detail) return notFound();
    const t = detail.tool;
    const stage = stages.find((s) => s.id === t.stage);
    setTitle(t.name);
    main.innerHTML = `<div class="wrap">
      <header class="page-head"><nav class="crumbs" aria-label="Breadcrumb"><a href="/tools" data-link>Tools</a><span aria-hidden="true">/</span><span>${esc(t.category)}</span></nav>
        <h1>${esc(t.name)}</h1><p class="lede">${esc(t.what)}</p></header>
      <div class="doc"><div class="doc-main">
        <section class="reveal"><h2>Why it matters</h2><p>${esc(t.why)}</p></section>
        <section class="reveal"><h2>Where it sits in the pipeline</h2><div class="mini-rail">${stages.map((s) => `<a href="/pipeline#stage-${esc(s.id)}" data-link class="${s.id === t.stage ? "on" : ""}">${pad(s.order)} ${esc(s.name)}</a>`).join("")}</div>
          ${stage ? `<p class="mt-14">${esc(stage.summary)}</p>` : ""}</section>
        <section class="reveal"><h2>The gate</h2><div class="callout callout-pass">${svg("gate")}<div><strong>When it stops the pipeline</strong><p>${esc(t.gate)}</p></div></div></section>
        <section class="reveal"><h2>Key config</h2>${codeBlock(t.config, `A short sketch to show the idea. The full, tested version lives in the <a href="${REPO}" target="_blank" rel="noopener noreferrer">GitHub repo</a>.`)}</section>
        ${t.errors.length ? `<section class="reveal"><h2>Errors you will meet</h2><ul class="errors">${t.errors.map((e) => `<li><b>${esc(e.problem)}</b><p>${esc(e.fix)}</p></li>`).join("")}</ul></section>` : ""}
      </div>
      <aside class="side">
        <div class="card"><div class="card-in"><h2 class="side-title">At a glance</h2><dl class="meta-list">
          <div><dt>Category</dt><dd>${esc(t.category)}</dd></div>
          <div><dt>Stage</dt><dd>${esc(stage ? stage.name : t.stage)}</dd></div>
          <div><dt>Licence</dt><dd>${esc(t.licence)}</dd></div></dl>
          <a class="res mt-10" href="${esc(t.website)}" target="_blank" rel="noopener noreferrer">${svg("link")}<span>Official website</span>${svg("arrow")}</a></div></div>
        <div class="card"><div class="card-in"><h2 class="side-title">Taught in</h2>${detail.parts.length ? detail.parts.map((p) => `<a class="res" href="/parts/${esc(p.slug)}" data-link>${svg("play")}<span>${esc(p.title)}</span></a>`).join("") : `<p class="muted small">Used across the pipeline.</p>`}</div></div>
      </aside></div></div>`;
  }

  async function pipelinePage() {
    const [stages, tools] = await Promise.all([api("/stages"), api("/tools")]);
    setTitle("Pipeline");
    main.innerHTML = `<div class="wrap"><header class="page-head"><span class="eyebrow">Pipeline</span><h1>${stages.length} stages from commit to production</h1>
      <p class="lede">Every stage can stop a release. Security runs through all of them, not just one check at the end.</p></header>
      <div class="timeline">${stages.map((s) => `<article class="stage reveal" id="stage-${esc(s.id)}"><div class="stage-num">${pad(s.order)}</div>
        <div class="card"><div class="card-in"><h2>${esc(s.name)}</h2><p>${esc(s.summary)}</p><p class="shift"><b>Shift left:</b> ${esc(s.shiftLeft)}</p>
        <div class="chips">${s.tools.map((t) => chip(t, toolName(tools, t))).join("")}</div></div></div></article>`).join("")}</div><div class="spacer-80"></div></div>`;
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }

  async function environmentsPage() {
    const envs = await api("/environments");
    setTitle("Environments");
    main.innerHTML = `<div class="wrap"><header class="page-head"><span class="eyebrow">Environments</span><h1>dev, preprod and prod</h1><p class="lede">${esc(envs.summary)}</p></header>
      <section class="section-tight pt-0">${envStrip(envs).replace(/<p class="mt-22">.*<\/p>/, "")}</section>
      <section class="section-tight"><div class="section-head"><h2>What changes, side by side</h2><p>Same chart, same image. Only these values differ.</p></div>
        <div class="table-wrap reveal"><table><thead><tr><th scope="col">Aspect</th><th scope="col">dev</th><th scope="col">preprod</th><th scope="col">prod</th></tr></thead>
        <tbody>${envs.rows.map((r) => `<tr><th scope="row">${esc(r.aspect)}</th><td>${esc(r.dev)}</td><td>${esc(r.preprod)}</td><td>${esc(r.prod)}</td></tr>`).join("")}</tbody></table></div></section>
      <section class="section-tight"><div class="section-head"><h2>How a change reaches prod</h2></div><ol class="steps">${envs.promotion.map((p) => `<li class="reveal">${esc(p)}</li>`).join("")}</ol></section>
      <div class="spacer-60"></div></div>`;
  }

  async function glossaryPage() {
    const terms = await api("/glossary");
    setTitle("Glossary");
    main.innerHTML = `<div class="wrap"><header class="page-head"><span class="eyebrow">Glossary</span><h1>Plain-English definitions</h1><p class="lede">Every term the course uses, explained without jargon.</p></header>
      <div class="toolbar"><input class="input" id="term-q" type="search" placeholder="Find a term" aria-label="Find a term"></div><dl class="terms" id="terms"></dl><div class="spacer-80"></div></div>`;
    const render = (q) => {
      const s = q.trim().toLowerCase();
      const list = terms.filter((t) => !s || (t.term + " " + t.definition).toLowerCase().includes(s));
      document.getElementById("terms").innerHTML = list.length ? list.map((t) => `<div class="term"><dt>${esc(t.term)}</dt><dd>${esc(t.definition)}</dd></div>`).join("") : `<div class="empty span-all">No term matches.</div>`;
    };
    render("");
    document.getElementById("term-q").addEventListener("input", (e) => render(e.target.value));
  }

  async function aboutPage() {
    const [course, site] = await Promise.all([api("/course"), api("/site")]);
    setTitle("About");
    main.innerHTML = `<div class="wrap"><header class="page-head"><span class="eyebrow">About</span><h1>A course that ships itself</h1>
      <p class="lede">This website is the app the course pipeline builds. Every part adds a page here, and that change travels through every stage before you see it.</p></header>
      <section class="section-tight pt-0">${instructorCard(course.instructor)}</section>
      <section class="section-tight"><div class="grid g3">
        <div class="card reveal"><div class="card-in"><span class="eyebrow">Built with</span><p class="mt-14 muted">Spring Boot on Java 21, a read-only JSON API, and a no-build front end. Unit-tested with an 80% coverage gate.</p></div></div>
        <div class="card reveal"><div class="card-in"><span class="eyebrow">Shipped by</span><p class="mt-14 muted">Jenkins, SonarQube, Trivy, Cosign, Helm and Argo CD, onto Amazon EKS in three environments.</p></div></div>
        <div class="card reveal"><div class="card-in"><span class="eyebrow">You are on</span><p class="mt-14 muted">Environment <code>${esc(site.environment)}</code>, version <code>${esc(site.version)}</code>, commit <code>${esc(site.commit.slice(0, 7))}</code>.</p></div></div>
      </div></section>
      <section class="section"><div class="section-head"><span class="eyebrow">Principles</span><h2>How the course is made</h2></div><ul class="checklist">${course.principles.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></section></div>`;
  }

  function notFound() {
    setTitle("Not found");
    main.innerHTML = `<div class="wrap"><header class="page-head pb-120"><span class="eyebrow">404</span><h1>This page is not in the pipeline.</h1>
      <p class="lede">The link may be old, or the part is not published yet.</p><div class="hero-cta jl"><a class="btn btn-primary" href="/" data-link>${svg("back")} Back home</a><a class="btn btn-ghost" href="/curriculum" data-link>Curriculum</a></div></header></div>`;
  }

  function failed(err) {
    console.error(err);
    main.innerHTML = `<div class="wrap"><header class="page-head pb-120"><span class="eyebrow fail">Error</span><h1>The course content did not load.</h1><p class="lede">Please refresh the page. If it keeps happening, the API may be down.</p></header></div>`;
  }

  // ---------- router ----------
  const routes = [
    [/^\/$/, home], [/^\/curriculum$/, curriculum], [/^\/parts\/([a-z0-9-]+)$/, partPage],
    [/^\/tools$/, toolsPage], [/^\/tools\/([a-z0-9-]+)$/, toolPage], [/^\/pipeline$/, pipelinePage],
    [/^\/environments$/, environmentsPage], [/^\/glossary$/, glossaryPage], [/^\/about$/, aboutPage],
  ];

  async function render() {
    const path = location.pathname.replace(/\/+$/, "") || "/";
    const match = routes.map(([re, fn]) => [path.match(re), fn]).find(([m]) => m);
    document.querySelectorAll("#nav a").forEach((a) => {
      const href = a.getAttribute("href");
      a.toggleAttribute("aria-current", path === href || path.startsWith(href + "/"));
      if (a.hasAttribute("aria-current")) a.setAttribute("aria-current", "page");
    });
    try {
      if (match) await match[1](...match[0].slice(1)); else notFound();
    } catch (e) { failed(e); }
    reveal();
  }

  function go(href) {
    const url = new URL(href, location.origin);
    if (url.pathname === location.pathname && url.hash) { document.getElementById(url.hash.slice(1))?.scrollIntoView({ behavior: "smooth" }); history.replaceState(null, "", url); return; }
    history.pushState(null, "", url);
    window.scrollTo(0, 0);
    render().then(() => main.focus({ preventScroll: true }));
  }

  document.addEventListener("click", (e) => {
    const copy = e.target.closest("[data-copy]");
    if (copy) {
      const text = copy.closest(".code").querySelector("code").textContent;
      navigator.clipboard?.writeText(text).then(() => { copy.textContent = "Copied"; copy.classList.add("done"); setTimeout(() => { copy.textContent = "Copy"; copy.classList.remove("done"); }, 1600); });
      return;
    }
    const a = e.target.closest("a[data-link]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    closeMenu(); closePalette();
    go(a.getAttribute("href"));
  });
  window.addEventListener("popstate", render);

  // ---------- chrome: header, menu, footer, env badge ----------
  const topbar = document.getElementById("topbar");
  window.addEventListener("scroll", () => topbar.classList.toggle("scrolled", window.scrollY > 8), { passive: true });
  const nav = document.getElementById("nav"), menuBtn = document.getElementById("menu-btn");
  const closeMenu = () => { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); };
  menuBtn.addEventListener("click", () => { const open = nav.classList.toggle("open"); menuBtn.setAttribute("aria-expanded", String(open)); });

  Promise.all([api("/site"), api("/course")]).then(([site, course]) => {
    const badge = document.getElementById("env-badge");
    badge.textContent = site.environment; badge.dataset.env = site.environment;
    document.getElementById("build-info").textContent = `${site.environment} · v${site.version} · ${site.commit.slice(0, 7)}`;
    document.getElementById("footer-links").innerHTML = socialIcons(course.instructor.links, "socials-sm");
  }).catch(() => {});

  // ---------- search palette ----------
  const palette = document.getElementById("palette"), pq = document.getElementById("palette-q"), pr = document.getElementById("palette-results");
  let sel = 0, timer = 0, lastFocus = null;
  const openPalette = () => { lastFocus = document.activeElement; palette.hidden = false; pq.value = ""; pr.innerHTML = `<li class="hint">Try “trivy”, “canary” or “secrets”.</li>`; pq.focus(); };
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
        pr.innerHTML = hits.length ? hits.slice(0, 12).map((h) => `<li><a href="${esc(h.route)}" data-link role="option"><span class="type">${esc(h.type)}</span>${esc(h.title)}</a></li>`).join("") : `<li class="hint">Nothing found for “${esc(q)}”.</li>`;
        highlight();
      } catch { pr.innerHTML = `<li class="hint">Search is unavailable right now.</li>`; }
    }, 140);
  });
  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if (e.key === "/" && !typing && palette.hidden) { e.preventDefault(); openPalette(); return; }
    if (palette.hidden) return;
    const items = pr.querySelectorAll("a");
    if (e.key === "Escape") closePalette();
    else if (e.key === "ArrowDown" && items.length) { e.preventDefault(); sel = (sel + 1) % items.length; highlight(); }
    else if (e.key === "ArrowUp" && items.length) { e.preventDefault(); sel = (sel - 1 + items.length) % items.length; highlight(); }
    else if (e.key === "Enter" && items[sel]) { e.preventDefault(); closePalette(); go(items[sel].getAttribute("href")); }
  });

  render();
})();
