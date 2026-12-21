/* AI 岗位面试复习中心 — 渲染逻辑（vanilla JS，无依赖）
   功能：指南学习/自测、重点精讲、模拟自测、错题本、面试官模式、URL 路由、深色模式、打印 */
(function () {
  "use strict";
  const DATA = window.APP_DATA || { guides: [] };
  const DIAGRAMS = DATA.diagrams || {};
  const DEEP = DATA.deepDives || {};
  const IV = DATA.interview || {};
  const TRIAGE = DATA.triage || { lv1: [], lv3: [] };
  const lv = id => TRIAGE.lv1.includes(id) ? 1 : TRIAGE.lv3.includes(id) ? 3 : 2;   // ① 必学 ② 掌握 ③ 了解即可
  const GUIDES = DATA.guides || [];
  const STORE_KEY = "aiprep-v1";
  const LS = window.localStorage;

  /* ---------- 状态与持久化 ---------- */
  let store = { learned: {}, self: {}, mode: "learn", theme: "light", wrong: {}, iv: { role: "agent", name: "", scores: { agent: {}, fullstack: {} }, redflags: {}, notes: "" } };
  try { store = Object.assign(store, JSON.parse(LS.getItem(STORE_KEY) || "{}")); } catch (e) { /* 忽略损坏数据 */ }
  let view = { type: "dash" };
  let saveTimer = null, routing = false;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { try { LS.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* 存储满则忽略 */ } }, 150);
  }

  /* ---------- 工具 ---------- */
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function fmt(s) {
    let h = esc(s);
    h = h.replace(/\[\[([\w-]+)\|([^\]]+)\]\]/g, '<a href="#" class="jump" data-jump="$1">$2</a>');
    h = h.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    h = h.replace(/`([^`]+)`/g, "<code>$1</code>");
    return h;
  }
  const allPoints = [];
  GUIDES.forEach(g => g.modules.forEach(m => m.points.forEach(p => allPoints.push({ g, m, p }))));
  const pointById = {};
  allPoints.forEach(x => { pointById[x.p.id] = x; });
  function accVar(color) { return `--accent:${color};--accent-bg:color-mix(in srgb,${color} 8%,var(--panel));`; }
  function shuffle(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }

  /* ---------- 路由（hash） ---------- */
  function encodeHash() {
    if (view.type === "dash") return "#/";
    if (view.type === "mock") return "#/mock";
    if (view.type === "wrong") return "#/wrong";
    if (view.type === "iv") return "#/iv";
    if (view.type === "cram") return "#/cram";
    if (view.type === "guide") return view.mod ? "#/g/" + view.id + "/" + view.mod : "#/g/" + view.id;
    if (view.type === "point") return "#/p/" + view.pid;
    return "#/";
  }
  function parseHash(h) {
    const p = (h || "").replace(/^#\/?/, "").split("/").filter(Boolean);
    if (!p.length) return { type: "dash" };
    if (p[0] === "mock") return { type: "mock" };
    if (p[0] === "wrong") return { type: "wrong" };
    if (p[0] === "iv") return { type: "iv" };
    if (p[0] === "cram") return { type: "cram" };
    if (p[0] === "p" && p[1]) { const x = pointById[p[1]]; return x ? { type: "point", pid: p[1] } : { type: "dash" }; }
    if (p[0] === "g" && p[1]) return GUIDES.some(g => g.id === p[1]) ? { type: "guide", id: p[1], mod: p[2] || null } : { type: "dash" };
    return { type: "dash" };
  }
  function applyHash() {
    const v = parseHash(location.hash);
    view = v.type === "point" ? { type: "guide", id: pointById[v.pid].g.id, mod: pointById[v.pid].m.id, scrollPid: v.pid } : v;
    render();
    if (view.scrollPid) requestAnimationFrame(() => {
      const el = document.getElementById(view.scrollPid);
      if (el) { el.scrollIntoView({ block: "start" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1700); }
      delete view.scrollPid;
    });
    else if (view.mod) requestAnimationFrame(() => { const el = document.getElementById("mod-" + view.mod); if (el) el.scrollIntoView({ block: "start" }); view.mod = null; });
  }
  window.addEventListener("hashchange", () => { if (!routing) applyHash(); });
  function syncHash() {
    const h = encodeHash();
    if (location.hash !== h) { routing = true; location.hash = h; setTimeout(() => { routing = false; }, 0); }
  }

  /* ---------- 主题 ---------- */
  function applyTheme() { document.documentElement.dataset.theme = store.theme; const b = document.getElementById("theme-btn"); if (b) b.textContent = store.theme === "dark" ? "☀️" : "🌙"; }

  /* ---------- 侧栏 ---------- */
  function renderSidebar() {
    const nav = document.getElementById("sidebar");
    const wrongN = Object.keys(store.wrong).length;
    let h = sideItem("dash", "🏠 总览与进度", "");
    h += sideItem("mock", "🎯 模拟自测", "");
    h += sideItem("wrong", "📋 错题本", wrongN ? String(wrongN) : "");
    h += sideItem("iv", "🎙 面试官模式", "");
    h += sideItem("cram", "⚡ 考前速览", "");
    h += `<div class="side-guide">📖 复习指南</div>`;
    GUIDES.forEach(g => {
      const total = g.modules.reduce((n, m) => n + m.points.length, 0);
      const done = g.modules.reduce((n, m) => n + m.points.filter(p => store.learned[p.id]).length, 0);
      h += sideItem("guide:" + g.id, g.icon + " " + g.title.replace(/^复习指南 [①②③] · /, ""), `${done}/${total}`);
      g.modules.forEach(m => {
        const done2 = m.points.filter(p => store.learned[p.id]).length;
        const active = view.type === "guide" && view.id === g.id && view.mod === m.id;
        const pct = Math.round(done2 / m.points.length * 100);
        h += `<div class="side-item side-mod ${active ? "active" : ""}" data-nav="guide:${g.id}|mod:${m.id}">${esc(m.code)} · ${esc(m.title)}<span class="cnt">${done2}/${m.points.length}</span></div>`;
        h += `<div class="side-prog ${pct === 0 ? "zero" : ""}"><i style="width:${pct}%"></i></div>`;
      });
    });
    nav.innerHTML = h;
  }
  function sideItem(key, label, cnt) {
    const map = { dash: "dash", mock: "mock", wrong: "wrong", iv: "iv", cram: "cram" };
    let active = false;
    if (map[key]) active = view.type === map[key];
    else if (view.type === "guide") { const id = key.split(":")[1]; active = view.id === id && !view.mod; }
    return `<div class="side-item ${active ? "active" : ""}" data-nav="${key}">${esc(label)}${cnt ? `<span class="cnt">${cnt}</span>` : ""}</div>`;
  }

  /* ---------- 总览 ---------- */
  function renderDash() {
    const total = allPoints.length;
    const done = allPoints.filter(x => store.learned[x.p.id]).length;
    const tutCount = allPoints.filter(x => x.p.tutorial).length;
    const deepCount = Object.keys(DEEP).length;
    const diaCount = Object.keys(DIAGRAMS).length;
    const animCount = Object.values(DIAGRAMS).filter(d => d.kind === "anim").length;
    const lvCount = k => allPoints.filter(x => lv(x.p.id) === k).length;
    const pct = total ? Math.round(done / total * 100) : 0;
    let h = `<div class="hero"><h1>📚 AI 岗位面试复习中心</h1>
      <p>Agent 工程师 · AI 全栈开发工程师 — ${total} 个技能点 · ${deepCount} 个🎓重点精讲 · ${tutCount} 个📘教程 · ${diaCount} 张📈图表 · ${animCount} 个🎬动画 · 题库与面试官评分 · ①必学 ${lvCount(1)} / ③了解即可 ${lvCount(3)}</p>
      <p class="route">🧭 建议路线（8~13 天）：① 通读 ①必学 ${lvCount(1)} 点（2~3 天）→ ② 教程 + 🎓精讲亲手过（3~5 天）→ ③ 🎯自测清错题（2~3 天）→ ④ 🎙给自己打一次分（1~2 天）· 细节见下方「总复习路径」</p></div>`;
    h += `<div class="stat-row">
      <div class="stat-card"><b>${done}<span style="font-size:14px;color:var(--ink2)"> / ${total}</span></b><span>已掌握技能点</span><div class="bar"><i style="width:${pct}%"></i></div></div>
      <div class="stat-card"><b>${deepCount}</b><span>🎓 重点精讲</span></div>
      <div class="stat-card"><b>${Object.keys(store.wrong).length}</b><span>📋 错题本待复习</span></div>
      <div class="stat-card"><b>${diaCount + animCount}</b><span>📈🎬 交互可视化</span></div>
    </div>`;
    h += `<div class="panel"><h2>⚡ 学习工具</h2><div class="guide-cards" style="margin:0">
      <div class="guide-card" data-nav="mock"><h3>🎯 模拟自测</h3><p>随机抽题计时作答，答错自动进错题本</p></div>
      <div class="guide-card" data-nav="wrong"><h3>📋 错题本（${Object.keys(store.wrong).length}）</h3><p>集中复习答错的知识点</p></div>
      <div class="guide-card" data-nav="iv"><h3>🎙 面试官模式</h3><p>逐模块评分 + 红旗清单 → 加权总分与 Hire/No Hire 建议</p></div>
      <div class="guide-card" data-nav="cram"><h3>⚡ 考前速览</h3><p>①必学 ${lvCount(1)} 点的一句话答案，一页过完，可打印</p></div>
    </div></div>`;
    h += `<div class="panel"><h2>① ② ③ 重要度分级（先学什么、学到多深）</h2><ul class="essentials">
      <li><b>① 必学（${lvCount(1)} 个）</b>：这两个岗位的面试里高频出现，或者做这份工作必须会用——答不上是硬伤，优先学</li>
      <li><b>② 掌握（${lvCount(2)} 个）</b>：卡片上没有分级徽标的就是。常被问到「讲一下」的程度，按卡片现有篇幅学</li>
      <li><b>③ 了解即可（${lvCount(3)} 个）</b>：这两个岗位很少深问（偏算法、基础设施或通用体验）。只看一句话版，详情默认折叠</li>
      <li>分级依据：岗位面试出现频率 + 清单里的模块权重和红旗项。是经验判断，不是从真实 JD 统计出来的——和你的目标 JD 不符时按 JD 调整</li></ul></div>`;
    h += `<div class="panel"><h2>🎓 重点精讲导航（面试高频核心，优先吃透）</h2><table class="path">
      <tr><th>技能点</th><th>精讲主题</th><th>配套可视化</th></tr>`;
    Object.keys(DEEP).forEach(pid => {
      const x = pointById[pid];
      if (!x) return;
      const d = DIAGRAMS[pid];
      const vis = d ? (d.kind === "anim" ? "🎬 " + d.title : "📈 " + d.title) : "—";
      h += `<tr style="cursor:pointer" data-nav="guide:${x.g.id}|mod:${x.m.id}|pt:${pid}">
        <td><b>${esc(x.p.code)}</b> ${esc(x.p.title)}</td><td>${esc(DEEP[pid].title.replace("重点精讲：", ""))}</td><td style="font-size:12.5px;color:var(--ink2)">${esc(vis)}</td></tr>`;
    });
    h += `</table></div>`;
    h += `<div class="guide-cards">`;
    GUIDES.forEach(g => {
      const t = g.modules.reduce((n, m) => n + m.points.length, 0);
      const d = g.modules.reduce((n, m) => n + m.points.filter(p => store.learned[p.id]).length, 0);
      h += `<div class="guide-card" style="${accVar(g.accent)}" data-nav="guide:${g.id}">
        <h3>${g.icon} ${esc(g.title)}</h3><p>${esc(g.tagline)}</p>
        <div class="gc-meta">${g.modules.length} 个模块 · ${t} 个技能点 · 进度 ${d}/${t}</div>
        <div class="bar"><i style="width:${t ? Math.round(d / t * 100) : 0}%"></i></div></div>`;
    });
    h += `</div>`;
    h += `<div class="panel"><h2>🗓 总复习路径（约 8~13 天）</h2><table class="path">
      <tr><th>阶段</th><th>时间</th><th>做什么</th></tr>
      <tr><td>1. 通读</td><td>2~3 天</td><td>先过 ①必学（${lvCount(1)} 个），再过 ②掌握；③了解即可的只看一句话版</td></tr>
      <tr><td>2. 教程精读</td><td>3~5 天</td><td>核心教程 + 🎓重点精讲，代码亲手敲一遍，动画亲手玩一遍</td></tr>
      <tr><td>3. 自测</td><td>2~3 天</td><td>🎯模拟自测抽题 + 自测模式逐卡回忆；错题本清零</td></tr>
      <tr><td>4. 模拟</td><td>1~2 天</td><td>项目按 STAR 模板写稿背熟；🎙面试官模式给自己打一次分</td></tr></table></div>`;
    h += `<div class="panel"><h2>🎯 使用说明</h2><ul class="essentials">
      <li><b>学习模式</b>：完整内容 — 一句话版 → 要点展开 → 追问应对 → 🎓重点精讲 → 📘教程</li>
      <li><b>自测模式</b>：只显示标题，先回忆再揭晓；配合 🎯模拟自测 抽题更接近实战</li>
      <li>「✓ 掌握」与错题本自动保存本机；URL 会跟随位置，可收藏/分享具体卡片</li>
      <li>①必学 / ③了解即可 / 🎓重点精讲 / 📈🎬可视化 在卡片头部有徽标，总览可直达</li></ul>
      <button class="link-btn" id="reset-progress">重置全部进度</button></div>`;
    setMain(h, null);
  }

  /* ---------- 指南视图 ---------- */
  function renderGuide(g) {
    let h = `<div class="guide-head"><h1>${g.icon} ${esc(g.title)}</h1>
      <div class="tagline">${esc(g.tagline)}${store.mode === "test" ? " · <b style='color:var(--warn)'>自测模式：先回忆再揭晓</b>" : ""}</div></div>`;
    g.modules.forEach(m => {
      const d = m.points.filter(p => store.learned[p.id]).length;
      h += `<div class="mod" id="mod-${m.id}"><span class="code-chip" style="${accVar(g.accent)}">${esc(m.code)}</span>
        <h2>${esc(m.title)}</h2>${m.note ? `<span class="mod-note">${esc(m.note)}</span>` : ""}
        <span class="mod-prog">${d}/${m.points.length} 已掌握${m.points.some(p => lv(p.id) === 1) ? ` · ①必学 ${m.points.filter(p => lv(p.id) === 1).length}` : ""}</span></div>`;
      m.points.forEach(p => { h += pointCard(p, g); });
    });
    h += `<div class="panel"><h2>✅ 本篇自测清单（合上文档能答出来才算过）</h2><div class="selftest">`;
    g.selftest.forEach((s, i) => {
      const key = g.id + "-st" + i;
      const on = !!store.self[key];
      h += `<label class="${on ? "done" : ""}"><input type="checkbox" data-self="${key}" ${on ? "checked" : ""}><span>${fmt(s)}</span></label>`;
    });
    h += `</div></div>`;
    setMain(h, accVar(g.accent));
  }

  function pointCard(p, g) {
    const learned = !!store.learned[p.id];
    let h = `<div class="point-card" id="${p.id}">
      <div class="pc-head"><span class="code-chip" style="${accVar(g.accent)}">${esc(p.code)}</span>
        <h3>${esc(p.title)}</h3>
        ${lv(p.id) === 1 ? `<span class="badge star">① 必学</span>` : ""}
        ${lv(p.id) === 3 ? `<span class="badge lv3">③ 了解即可</span>` : ""}
        ${DEEP[p.id] ? `<span class="badge deep">🎓 重点精讲</span>` : ""}
        ${p.tutorial ? `<span class="badge tut">📘 含教程</span>` : ""}
        ${DIAGRAMS[p.id] ? `<span class="badge tut">${DIAGRAMS[p.id].kind === "anim" ? "🎬 交互动画" : "📈 交互图表"}</span>` : ""}
        <button class="learn-toggle ${learned ? "on" : ""}" data-learn="${p.id}">${learned ? "✓ 已掌握" : "○ 掌握"}</button>
      </div>
      <div class="pc-body">`;
    if (store.mode === "test") {
      h += `<div class="note" style="margin-top:12px">🎯 先不看解析：回忆「${esc(p.title)}」的一句话答案和展开要点，再点下方按钮对照。</div>
        <button class="reveal-btn" data-reveal="${p.id}">揭晓答案</button>`;
    }
    const low = lv(p.id) === 3 && store.mode !== "test";   // ③ 了解即可：学习模式下只留一句话版，其余默认折叠
    h += `<div class="pc-full${store.mode === "test" ? " test-hidden" : ""}">`;   // 自测模式默认隐藏，点「揭晓答案」才显示
    if (p.oneliner) h += `<div class="oneliner"><b>一句话版</b> · ${fmt(p.oneliner)}</div>`;
    if (low) h += `<button class="reveal-btn" data-reveal="${p.id}" data-shown="收起" data-hidden="展开详情">展开详情</button><div class="pc-more test-hidden">`;
    if (p.flow) h += flowHtml(p.flow);
    if (p.essentials && p.essentials.length) {
      h += `<div class="sec-title">要点展开</div><ul class="essentials">` + p.essentials.map(e => `<li>${fmt(e)}</li>`).join("") + `</ul>`;
    }
    if (p.followups && p.followups.length) {
      h += `<div class="sec-title">常见追问与应对</div>`;
      p.followups.forEach(f => { h += `<div class="qa"><div class="q">${fmt(f.q)}</div><div class="a">${fmt(f.a)}</div></div>`; });
    }
    const dia = DIAGRAMS[p.id];
    if (dia) h += diagramHtml(p.id, dia);
    if (DEEP[p.id]) {
      const dd = DEEP[p.id];
      h += `<details class="deepdive" open><summary>🎓 重点精讲 · ${esc(dd.title.replace("重点精讲：", ""))}</summary><div class="tb">`;
      dd.blocks.forEach(b => { h += blockHtml(b); });
      h += `</div></details>`;
    }
    if (p.tutorial) h += tutorialHtml(p.tutorial);
    if (low) h += `</div>`;
    h += `</div>`;
    h += `</div>`;
    const editUrl = "https://github.com/blacksheepxu/ai-interview-prep/edit/main/js/data-" + g.id.replace("g", "guide") + ".js";
    const pts = g.modules.flatMap(m => m.points), pi = pts.findIndex(x => x.id === p.id);
    const modOf = pt => g.modules.find(m => m.points.includes(pt));
    const pn = (pt, dir) => pt ? `<a data-nav="guide:${g.id}|mod:${modOf(pt).id}|pt:${pt.id}">${dir} ${esc(pt.code)} ${esc(pt.title.length > 10 ? pt.title.slice(0, 10) + "…" : pt.title)}</a>` : "<span></span>";
    h += `<div class="pc-foot">${pn(pts[pi - 1], "←")}<a class="pf-edit" href="${editUrl}" target="_blank" rel="noopener">✏️ 建议修改</a>${pn(pts[pi + 1], "→")}</div>`;
    h += `</div>`;
    return h;
  }

  function tutorialHtml(t) {
    let h = `<details class="tutorial"><summary>📘 教程 ${esc(t.code)}：${esc(t.title)}${t.tag ? `<span class="tb-tag">${esc(t.tag)}</span>` : ""}</summary><div class="tb">`;
    t.blocks.forEach(b => { h += blockHtml(b); });
    return h + `</div></details>`;
  }
  function blockHtml(b) {
    if (b.t === "p") return `<p>${fmt(b.x)}</p>`;
    if (b.t === "h") return `<div class="sec-title">${fmt(b.x)}</div>`;
    if (b.t === "note") return `<div class="note">💡 ${fmt(b.x)}</div>`;
    if (b.t === "list") return `<ul class="essentials">` + b.x.map(i => `<li>${fmt(i)}</li>`).join("") + `</ul>`;
    if (b.t === "code") return `<pre class="code">${b.cap ? `<span class="cap">${esc(b.cap)}</span>` : ""}<code>${esc(b.x)}</code></pre>`;
    if (b.t === "table") return `<table class="tbl"><tr>${b.head.map(x => `<th>${fmt(x)}</th>`).join("")}</tr>` +
      b.rows.map(r => `<tr>${r.map(c => `<td>${fmt(c)}</td>`).join("")}</tr>`).join("") + `</table>`;
    if (b.t === "flow") return flowHtml(b);
    return "";
  }
  function flowHtml(f) {
    let h = `<div class="flow">`;
    f.x.forEach((s, i) => {
      const o = typeof s === "string" ? { x: s } : s;
      h += `<div class="flow-step"><span class="flow-num">${i + 1}</span><div><div class="fs-main">${fmt(o.x)}</div>${o.note ? `<div class="fs-note">${fmt(o.note)}</div>` : ""}</div></div>`;
      if (i < f.x.length - 1) h += `<div class="flow-arrow"></div>`;
    });
    return h + `</div>`;
  }
  function diagramHtml(pid, dia) {
    const icon = dia.kind === "anim" ? "🎬" : "📈";
    const label = dia.kind === "anim" ? "加载交互动画" : "加载交互图表";
    const tail = dia.kind === "anim" ? "在动画里亲手操作，比看十遍都牢" : "由 archify 生成，首次点击加载";
    return `<div class="diagram-frame" data-dia="${pid}">
      <div class="diagram-lazy"><button class="dl-btn">${icon} ${label}</button>
        <p><b>${esc(dia.title)}</b> — ${esc(dia.desc || "")}（${tail}）</p></div>
    </div>`;
  }
  function loadDiagram(frame) {
    const pid = frame.getAttribute("data-dia");
    const dia = DIAGRAMS[pid];
    if (!dia || frame.querySelector("iframe")) return;
    frame.innerHTML = `<iframe src="${esc(dia.src)}" loading="lazy" title="${esc(dia.title)}"></iframe>`;
  }

  /* ---------- 搜索 ---------- */
  function renderSearch(q) {
    const kw = q.trim().toLowerCase();
    let h = `<div class="guide-head"><h1>🔍 搜索「${esc(q)}」</h1></div>`;
    if (kw.length < 2) { setMain(h + `<div class="search-meta">输入至少 2 个字符…</div>`, null); return; }
    const hit = [];
    allPoints.forEach(({ g, m, p }) => {
      const hay = [p.title, p.oneliner, (p.essentials || []).join(" "), (p.followups || []).map(f => f.q + " " + f.a).join(" "), p.tutorial ? p.tutorial.title : "", DEEP[p.id] ? DEEP[p.id].title : ""].join(" ").toLowerCase();
      if (hay.includes(kw)) hit.push({ g, m, p });
    });
    h += `<div class="search-meta">共 ${hit.length} 个匹配</div>`;
    hit.forEach(({ g, m, p }) => {
      h += `<div class="point-card" style="cursor:pointer" data-nav="guide:${g.id}|mod:${m.id}|pt:${p.id}">
        <div class="pc-head"><span style="${accVar(g.accent)}" class="code-chip">${esc(p.code)}</span>
        <h3>${esc(p.title)}</h3><span class="cnt" style="font-size:12px;color:var(--ink2)">${g.icon} ${esc(m.code)} 模块</span></div>
        ${p.oneliner ? `<div style="font-size:13.5px;color:var(--ink2);margin-top:8px">${fmt(p.oneliner.slice(0, 90))}${p.oneliner.length > 90 ? "…" : ""}</div>` : ""}</div>`;
    });
    setMain(h, null);
  }

  /* ---------- 考前速览 ---------- */
  function renderCram() {
    const must = allPoints.filter(x => lv(x.p.id) === 1);
    let h = `<div class="guide-head"><h1>⚡ 考前速览 · ①必学 ${must.length} 点</h1>
      <p>面试前最后一小时看这一页：每个必学技能点的一句话答案。要过一遍追问和要点，点编号进卡片。</p></div>`;
    h += `<div class="panel"><button class="link-btn" id="cram-print">🖨 打印本页（随身带）</button></div>`;
    GUIDES.forEach(g => {
      const items = must.filter(x => x.g.id === g.id);
      if (!items.length) return;
      h += `<div class="panel" style="${accVar(g.accent)}"><h2>${g.icon} ${esc(g.title)}（${items.length}）</h2>`;
      items.forEach(({ m, p }) => {
        h += `<div class="cram-item"><span class="code-chip" style="${accVar(g.accent)}">${esc(p.code)}</span>
          <div><b>${esc(p.title)}</b><span class="cram-mod"> · ${esc(m.code)} ${esc(m.title)}</span>
          <div class="cram-line">${fmt(p.oneliner || "")}</div></div></div>`;
      });
      h += `</div>`;
    });
    setMain(h, null);
  }

  /* ---------- 模拟自测 ---------- */
  let mock = null, mockTimer = null;
  function startMock(count, pools) {
    let pool = allPoints;
    if (pools.must) pool = pool.filter(x => lv(x.p.id) === 1);
    if (pools.deep) pool = pool.filter(x => DEEP[x.p.id]);
    if (pools.unlearned) pool = pool.filter(x => !store.learned[x.p.id]);
    if (!pool.length) pool = allPoints;
    mock = { ids: shuffle(pool).slice(0, count).map(x => x.p.id), idx: 0, right: [], wrongNow: [], fuzzyNow: [], start: Date.now(), qStart: Date.now(), revealed: false };
    startMockTimer();
    renderMock();
  }
  function startMockTimer() {
    clearInterval(mockTimer);
    mockTimer = setInterval(() => {
      const el = document.getElementById("mock-timer");
      if (el && mock && !mock.finished) el.textContent = mockElapsed();
    }, 1000);
  }
  function mockElapsed() { const s = Math.floor(((mock.finished ? mock.end : Date.now()) - mock.start) / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function renderMock() {
    if (!mock) { renderMockConfig(); return; }
    if (mock.finished) {
      const total = mock.right.length + mock.wrongNow.length;
      let h = `<div class="guide-head"><h1>🎯 模拟自测 · 结果</h1></div>
        <div class="panel"><div class="stat-row">
          <div class="stat-card"><b>${mock.right.length}/${total}</b><span>答对</span><div class="bar"><i style="width:${total ? mock.right.length / total * 100 : 0}%"></i></div></div>
          <div class="stat-card"><b>${mockElapsed()}</b><span>用时</span></div>
          <div class="stat-card"><b>${mock.wrongNow.length}</b><span>已进错题本</span></div></div>
        ${mock.wrongNow.length ? `<div class="sec-title">本次答错 / 模糊（已加入错题本，点击跳转复习）</div>` + mock.wrongNow.map(pid => {
          const x = pointById[pid];
          return `<div class="qa" style="cursor:pointer" data-nav="guide:${x.g.id}|mod:${x.m.id}|pt:${pid}"><div class="q">${mock.fuzzyNow.includes(pid) ? `<span style="color:var(--warn)">🤔 </span>` : ""}${x.g.icon} ${esc(x.p.code)} · ${esc(x.p.title)}</div></div>`;
        }).join("") : `<div class="note">💡 全部答对，错题本没有新增。</div>`}
        <div style="margin-top:14px;display:flex;gap:10px">
          <button class="reveal-btn" data-nav="mock">再来一轮</button>
          <button class="reveal-btn" data-nav="wrong">查看错题本</button>
        </div></div>`;
      setMain(h, null); return;
    }
    const pid = mock.ids[mock.idx];
    const x = pointById[pid];
    const p = x.p;
    let h = `<div class="guide-head"><h1>🎯 模拟自测 · 第 ${mock.idx + 1} / ${mock.ids.length} 题</h1>
      <div class="tagline">⏱ <span id="mock-timer">${mockElapsed()}</span> · 答对 ${mock.right.length} · 答错/模糊 ${mock.wrongNow.length} · <span class="jump" style="cursor:pointer;color:var(--warn)" id="mock-quit">放弃本轮</span></div></div>
      <div class="point-card"><div class="pc-head"><span class="code-chip">${esc(p.code)}</span><h3>${esc(p.title)}</h3></div>`;
    if (mock.revealed) {
      h += `<div class="pc-full"><div class="oneliner"><b>一句话版</b> · ${fmt(p.oneliner)}</div>`;
      (p.essentials || []).slice(0, 4).forEach(e => { h += `<ul class="essentials"><li>${fmt(e)}</li></ul>`; });
      (p.followups || []).slice(0, 1).forEach(f => { h += `<div class="qa"><div class="q">${fmt(f.q)}</div><div class="a">${fmt(f.a)}</div></div>`; });
      h += `<div class="sec-title">你刚才答对了吗？（如实评价才会进步；「模糊」也会进错题本）</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="reveal-btn" style="border-color:var(--ok);color:var(--ok)" data-grade="wrong">❌ 不会 / 答错</button>
          <button class="reveal-btn" style="border-color:var(--warn);color:var(--warn)" data-grade="fuzzy">🤔 有点模糊</button>
          <button class="reveal-btn" style="border-color:var(--ok);color:var(--ok)" data-grade="right" id="g-right">✅ 掌握了</button>
        </div></div>`;
    } else {
      h += `<div class="note">先不看解析，口头作答：这个知识点的核心答案是什么？（提示：一句话版 + 2~3 个要点 + 1 个追问）</div>
        <button class="reveal-btn" id="mock-reveal">揭晓答案</button>`;
    }
    h += `</div>`;
    setMain(h, null);
  }
  function renderMockConfig() {
    let h = `<div class="guide-head"><h1>🎯 模拟自测</h1><div class="tagline">从 ${allPoints.length} 个技能点中随机抽题，口头作答后如实自评；答错自动进错题本</div></div>
      <div class="panel"><h2>抽题设置</h2>
      <div class="sec-title">题量</div>
      <div style="display:flex;gap:10px;margin-bottom:14px" id="mock-count">` + [5, 10, 15, 20].map((n, i) =>
      `<button class="learn-toggle ${i === 1 ? "on" : ""}" data-mc="${n}">${n} 题</button>`).join("") + `</div>
      <div class="sec-title">题池（可叠加）</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px">
        <button class="learn-toggle on" data-mp="all">全部</button>
        <button class="learn-toggle" data-mp="must">① 只抽必学</button>
        <button class="learn-toggle" data-mp="deep">🎓 只抽精讲点</button>
        <button class="learn-toggle" data-mp="unlearned">只抽未掌握</button>
      </div>
      <button class="reveal-btn" id="mock-go">开始模拟 →</button></div>`;
    setMain(h, null);
  }

  /* ---------- 错题本 ---------- */
  function renderWrong() {
    const ids = Object.keys(store.wrong);
    let h = `<div class="guide-head"><h1>📋 错题本</h1><div class="tagline">模拟自测答错的知识点自动汇总；复习后「标记已掌握」移出</div></div>`;
    if (!ids.length) h += `<div class="panel"><div class="note">错题本是空的。去 <b data-nav="mock" style="cursor:pointer">🎯模拟自测</b> 抽一轮题，答错的会自动进来。</div></div>`;
    else {
      h += `<div class="panel">` + ids.sort((a, b) => store.wrong[b].n - store.wrong[a].n).map(pid => {
        const x = pointById[pid];
        if (!x) return "";
        const w = store.wrong[pid];
        return `<div class="qa"><div class="q" style="cursor:pointer" data-nav="guide:${x.g.id}|mod:${x.m.id}|pt:${pid}">${x.g.icon} ${esc(x.p.code)} · ${esc(x.p.title)} <span style="color:var(--warn);font-weight:400">（错 ${w.n} 次）</span></div>
          <div class="a">${fmt(x.p.oneliner)}</div>
          <div style="margin-top:8px"><button class="link-btn" data-wrong-ok="${pid}">✓ 已掌握，移出</button>
          <button class="link-btn" data-nav="guide:${x.g.id}|mod:${x.m.id}|pt:${pid}">→ 去复习</button></div></div>`;
      }).join("") + `<button class="link-btn" id="wrong-clear" style="margin-top:10px">清空错题本</button></div>`;
    }
    setMain(h, null);
  }

  /* ---------- 面试官模式 ---------- */
  function ivWeights() { return (IV.weights || {})[store.iv.role] || []; }
  function ivCalc() {
    const ws = ivWeights();
    let sum = 0, wsum = 0;
    ws.forEach(m => {
      const s = store.iv.scores[store.iv.role][m.id];
      if (s > 0) { sum += s * m.w; wsum += m.w; }
    });
    const total = wsum ? Math.round(sum / wsum / 5 * 100) : 0;
    const redN = Object.values(store.iv.redflags).filter(Boolean).length;
    let label = "—", desc = "";
    for (const d of IV.decision || []) {
      if (total >= d.min) { label = d.label; desc = d.desc; break; }
    }
    if (redN >= 2) { label = "No Hire"; desc = "红旗 ≥2 条，直接触发"; }
    return { total, redN, label, desc, wsum };
  }
  function renderIV() {
    const iv = store.iv, ws = ivWeights();
    const r = ivCalc();
    let h = `<div class="guide-head"><h1>🎙 面试官模式</h1>
      <div class="tagline">按模块 1–5 打分（0 = 未涉及，自动按权重归一化）→ 红旗勾选 → 实时得出加权总分与录用建议。评分口径见清单第四部分。</div></div>
      <div class="panel"><h2>候选人</h2>
      <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center">
        <input id="iv-name" placeholder="候选人姓名" value="${esc(iv.name)}" style="padding:8px 12px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink)">
        <select id="iv-role" style="padding:8px 12px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink)">` +
      (IV.roles || []).map(r2 => `<option value="${r2.id}" ${iv.role === r2.id ? "selected" : ""}>${r2.label}</option>`).join("") + `</select>
        <span style="font-size:12.5px;color:var(--ink2)">评分数据自动保存在本机</span>
      </div></div>
      <div class="panel"><h2>模块评分（1 不了解 → 5 精通）</h2><table class="path">` +
      ws.map(m => {
        const s = iv.scores[iv.role][m.id] || 0;
        return `<tr><td style="width:40%">${esc(m.label)}</td><td><select data-ivs="${m.id}" style="padding:5px 10px;border:1px solid var(--line);border-radius:7px;background:var(--panel);color:var(--ink)">` +
          [0, 1, 2, 3, 4, 5].map(n => `<option value="${n}" ${s === n ? "selected" : ""}>${n === 0 ? "未涉及" : n + " 分"}</option>`).join("") + `</select></td>
          <td style="text-align:right;color:var(--ink2);font-size:12px">权重 ${m.w}%</td></tr>`;
      }).join("") + `</table></div>
      <div class="panel"><h2>实时结论</h2>
        <div class="stat-row">
          <div class="stat-card"><b style="font-size:30px">${r.total}</b><span>加权总分（已评权重 ${r.wsum}%）</span></div>
          <div class="stat-card"><b style="font-size:22px;${r.label.includes("Hire") && !r.label.includes("No") ? "color:var(--ok)" : r.label === "No Hire" ? "color:#dc2626" : ""}">${esc(r.label)}</b><span>${esc(r.desc)}</span></div>
          <div class="stat-card"><b style="color:${r.redN >= 2 ? "#dc2626" : "inherit"}">${r.redN}</b><span>红旗命中（≥2 直接 No Hire）</span></div>
        </div>
        <button class="link-btn" id="iv-export">📋 导出评估纪要（Markdown）</button>
        <button class="link-btn" id="iv-reset" style="margin-left:8px">重置本次评估</button>
      </div>
      <div class="panel"><h2>🚩 红旗清单（命中即高度警惕）</h2><div class="selftest">` +
      (IV.redflags || []).map((f, i) => {
        const key = "rf" + i;
        return `<label class="${store.iv.redflags[key] ? "done" : ""}"><input type="checkbox" data-rf="${key}" ${store.iv.redflags[key] ? "checked" : ""}><span>${esc(f)}</span></label>`;
      }).join("") + `</div></div>
      <div class="panel"><h2>📝 面试记录</h2>
        <textarea id="iv-notes" placeholder="亮点 / 风险 / 待二面确认的问题…" style="width:100%;min-height:90px;padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink);font:13px/1.7 inherit">${esc(iv.notes)}</textarea></div>
      <div class="panel"><h2>📖 参考题库（面试时按模块取用）</h2>` +
      (IV.questionSets || []).map(qs => `<details class="tutorial"><summary>${esc(qs.code)} · ${esc(qs.title)}</summary><div class="tb"><ul class="essentials">` +
        qs.questions.map(q => `<li>${esc(q)}</li>`).join("") + `</ul></div></details>`).join("") + `</div>`;
    setMain(h, null);
  }
  function ivExport() {
    const iv = store.iv, r = ivCalc();
    const roleLabel = ((IV.roles || []).find(x => x.id === iv.role) || {}).label || iv.role;
    let md = `# 面试评估纪要\n\n- 候选人：${iv.name || "（未填）"}\n- 岗位：${roleLabel}\n- 日期：${new Date().toLocaleDateString("zh-CN")}\n- 加权总分：**${r.total}**\n- 结论：**${r.label}**（${r.desc}）\n\n## 模块评分\n\n| 模块 | 得分 | 权重 |\n| --- | --- | --- |\n`;
    ivWeights().forEach(m => {
      const s = iv.scores[iv.role][m.id] || 0;
      md += `| ${m.label} | ${s || "未评"} | ${m.w}% |\n`;
    });
    const reds = Object.keys(iv.redflags).filter(k => iv.redflags[k]).map(k => "- ⚑ " + (IV.redflags || [])[+k.slice(2)]);
    if (reds.length) md += `\n## 红旗\n\n` + reds.join("\n") + "\n";
    if (iv.notes) md += `\n## 记录\n\n${iv.notes}\n`;
    navigator.clipboard?.writeText(md).then(() => alert("评估纪要已复制到剪贴板（Markdown）")).catch(() => {
      const w = window.open("", "_blank"); if (w) { w.document.write(`<pre style="white-space:pre-wrap;font:13px Menlo,monospace">${esc(md)}</pre>`); }
    });
  }

  /* ---------- 主渲染 ---------- */
  function setMain(html, style) {
    const m = document.getElementById("main");
    m.innerHTML = html;
    m.setAttribute("style", style || "");
    document.body.dataset.mode = store.mode;
  }
  function render() {
    renderSidebar();
    if (view.type === "dash") renderDash();
    else if (view.type === "guide") {
      const g = GUIDES.find(x => x.id === view.id);
      if (g) renderGuide(g); else renderDash();
    } else if (view.type === "mock") { mock ? renderMock() : renderMockConfig(); }
    else if (view.type === "wrong") renderWrong();
    else if (view.type === "iv") renderIV();
    else if (view.type === "cram") renderCram();
    else if (view.type === "search") renderSearch(view.q);
    syncHash();
    window.scrollTo({ top: 0 });
  }
  function jumpTo(pid) {
    const x = pointById[pid];
    if (!x) return;
    view = { type: "guide", id: x.g.id, mod: x.m.id, scrollPid: pid };
    render();
    requestAnimationFrame(() => {
      const el = document.getElementById(pid);
      if (el) { el.scrollIntoView({ block: "start" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1700); }
      delete view.scrollPid;
    });
  }

  /* ---------- 模拟自测交互 ---------- */
  const mockCfg = { count: 10, pool: "all" };
  function mockGrade(kind) {
    const pid = mock.ids[mock.idx];
    if (kind === "right") {
      mock.right.push(pid);
      if (store.wrong[pid]) { delete store.wrong[pid]; save(); }
    } else {
      mock.wrongNow.push(pid);
      if (kind === "fuzzy") mock.fuzzyNow.push(pid);
      store.wrong[pid] = store.wrong[pid] ? { n: store.wrong[pid].n + 1, ts: Date.now() } : { n: 1, ts: Date.now() };
      save();
    }
    mock.idx++; mock.revealed = false;
    if (mock.idx >= mock.ids.length) { mock.finished = true; mock.end = Date.now(); clearInterval(mockTimer); }
    renderMock();
  }

  /* ---------- 事件 ---------- */
  document.addEventListener("click", e => {
    const nav = e.target.closest("[data-nav]");
    if (nav) {
      const spec = nav.getAttribute("data-nav");
      if (spec === "dash" || spec === "mock" || spec === "wrong" || spec === "iv" || spec === "cram") view = { type: spec };
      if (spec === "mock" && mock && mock.finished) mock = null;   // 上一轮已结束：再进来（含「再来一轮」）直接开新一轮
      else if (spec.startsWith("guide:")) {
        const parts = spec.split("|");
        view = { type: "guide", id: parts[0].slice(6) };
        if (parts[1] && parts[1].startsWith("mod:")) view.mod = parts[1].slice(4);
        if (parts[2] && parts[2].startsWith("pt:")) { jumpTo(parts[2].slice(3)); return; }
      }
      render();
      document.body.classList.remove("drawer-open");   // 移动端：选中导航项后收起抽屉
      if (view.mod) requestAnimationFrame(() => { const el = document.getElementById("mod-" + view.mod); if (el) el.scrollIntoView({ block: "start" }); view.mod = null; });
      return;
    }
    const lrn = e.target.closest("[data-learn]");
    if (lrn) {
      const id = lrn.getAttribute("data-learn");
      if (store.learned[id]) delete store.learned[id]; else store.learned[id] = true;
      save();
      const x = pointById[id];
      renderGuide(x.g); renderSidebar();
      requestAnimationFrame(() => { const el = document.getElementById(id); if (el) el.scrollIntoView({ block: "center" }); });
      return;
    }
    const rv = e.target.closest("[data-reveal]");
    if (rv) {
      const card = rv.closest(".point-card");
      const target = card.querySelector(".pc-more") || card.querySelector(".pc-full");   // ③ 的卡片只折叠一句话版之后的部分
      const shown = target.classList.toggle("test-hidden") === false;
      rv.textContent = shown ? (rv.dataset.shown || "收起答案") : (rv.dataset.hidden || "揭晓答案");
      return;
    }
    const lf = e.target.closest(".diagram-frame");
    if (lf) { loadDiagram(lf); return; }
    const jp = e.target.closest(".jump");
    if (jp) { e.preventDefault(); jumpTo(jp.getAttribute("data-jump")); return; }
    if (e.target.closest("#reset-progress")) {
      if (confirm("确定清空全部掌握进度、错题本与自测勾选？（面试官评估不受影响）")) {
        store.learned = {}; store.self = {}; store.wrong = {}; save(); render();
      }
      return;
    }
    /* 模拟自测 */
    const mc = e.target.closest("[data-mc]");
    if (mc) { mockCfg.count = +mc.getAttribute("data-mc"); document.querySelectorAll("[data-mc]").forEach(b => b.classList.toggle("on", b === mc)); return; }
    const mp = e.target.closest("[data-mp]");
    if (mp) { mockCfg.pool = mp.getAttribute("data-mp"); document.querySelectorAll("[data-mp]").forEach(b => b.classList.toggle("on", b === mp)); return; }
    if (e.target.closest("#mock-go")) { startMock(mockCfg.count, { must: mockCfg.pool === "must", deep: mockCfg.pool === "deep", unlearned: mockCfg.pool === "unlearned" }); return; }
    if (e.target.closest("#mock-reveal")) { mock.revealed = true; renderMock(); return; }
    const gr = e.target.closest("[data-grade]");
    if (gr) { mockGrade(gr.getAttribute("data-grade")); return; }
    if (e.target.closest("#mock-quit")) { mock = null; clearInterval(mockTimer); render(); return; }
    /* 错题本 */
    const wok = e.target.closest("[data-wrong-ok]");
    if (wok) { delete store.wrong[wok.getAttribute("data-wrong-ok")]; save(); renderWrong(); renderSidebar(); return; }
    if (e.target.closest("#wrong-clear")) { if (confirm("清空错题本？")) { store.wrong = {}; save(); renderWrong(); renderSidebar(); } return; }
    /* 面试官 */
    if (e.target.closest("#iv-export")) { ivExport(); return; }
    if (e.target.closest("#iv-reset")) {
      if (confirm("重置本次评估？")) {
        store.iv = { role: store.iv.role, name: "", scores: { agent: {}, fullstack: {} }, redflags: {}, notes: "" };
        save(); renderIV();
      }
      return;
    }
    const rf = e.target.closest("[data-rf]");
    if (rf) {
      const k = rf.getAttribute("data-rf");
      if (rf.checked) store.iv.redflags[k] = true; else delete store.iv.redflags[k];
      rf.closest("label").classList.toggle("done", rf.checked);
      save(); renderIV();
      return;
    }
    if (e.target.closest("#home-btn")) { view = { type: "dash" }; render(); return; }
    if (e.target.closest("#theme-btn")) {
      store.theme = store.theme === "dark" ? "light" : "dark";
      save(); applyTheme(); return;
    }
    if (e.target.closest("#print-btn") || e.target.closest("#cram-print")) { window.print(); return; }
    if (e.target.closest("#menu-btn")) { document.body.classList.toggle("drawer-open"); return; }
    if (e.target.closest("#drawer-mask")) { document.body.classList.remove("drawer-open"); return; }   // 点遮罩收起抽屉
  });

  document.addEventListener("change", e => {
    const sf = e.target.closest("[data-self]");
    if (sf) {
      const k = sf.getAttribute("data-self");
      if (sf.checked) store.self[k] = true; else delete store.self[k];
      sf.closest("label").classList.toggle("done", sf.checked);
      save();
      return;
    }
    const ivs = e.target.closest("[data-ivs]");
    if (ivs) {
      const mid = ivs.getAttribute("data-ivs");
      store.iv.scores[store.iv.role][mid] = +ivs.value;
      save(); renderIV();
      return;
    }
    if (e.target.closest("#iv-role")) {
      store.iv.role = e.target.closest("#iv-role").value;
      save(); renderIV();
      return;
    }
  });
  document.addEventListener("input", e => {
    if (e.target.closest("#iv-name")) { store.iv.name = e.target.value; save(); }
    if (e.target.closest("#iv-notes")) { store.iv.notes = e.target.value; save(); }
  });

  document.getElementById("mode-learn").addEventListener("click", () => setMode("learn"));
  document.getElementById("mode-test").addEventListener("click", () => setMode("test"));
  function setMode(mode) {
    store.mode = mode; save();
    document.getElementById("mode-learn").classList.toggle("active", mode === "learn");
    document.getElementById("mode-test").classList.toggle("active", mode === "test");
    render();
  }

  const searchBox = document.getElementById("search");
  let searchTimer = null;
  searchBox.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      const q = searchBox.value;
      if (!q.trim()) { view = { type: "dash" }; render(); return; }
      view = { type: "search", q }; renderSearch(q);
    }, 220);
  });
  document.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); searchBox.focus(); }
    if (e.key === "Escape" && document.activeElement === searchBox) { searchBox.value = ""; view = { type: "dash" }; render(); }
  });

  const bt = document.createElement("button");
  bt.className = "back-top"; bt.textContent = "↑"; bt.title = "回到顶部";
  bt.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  document.body.appendChild(bt);

  /* 打印：展开全部折叠块 */
  window.addEventListener("beforeprint", () => {
    document.querySelectorAll("details:not([open])").forEach(d => d.setAttribute("open", ""));
  });

  applyTheme();
  applyHash();
})();
