(function () {
  "use strict";
  const D = window.DATA || {};
  const tiers = D.tiers || [], questions = D.questions || [], allExperiments = D.experiments || [], papers = D.papers || [], plan = D.plan || null, lessons = D.lessons || [], digest = D.digest || null, models = D.models || null;
  // 옛 기록(일 쪽에서 가져온 줄)과 지금 계획의 실험을 가른다
  const isArchive = (e) => e.where === "일 (API 파이프라인)";
  const experiments = allExperiments.filter((e) => !isArchive(e)), archive = allExperiments.filter(isArchive);
  const tierLevel = Object.fromEntries(tiers.map((t) => [t.id, t.level]));
  const SVGNS = "http://www.w3.org/2000/svg";
  const state = { tab: "now", topic: null, host: null, kind: null, where: null, dist: null, text: "" };
  const isRead = (p) => p.tier !== "제목만";
  const hostOf = (p) => { try { return new URL(p.url).host.replace(/^www\./, ""); } catch (e) { return "기타"; } };

  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else n.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids) if (k !== null && k !== undefined) n.append(k);
    return n;
  }
  function svg(tag, attrs, text) {
    const n = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const fmt = (v) => (Number.isInteger(v) ? String(v) : String(+v.toFixed(3)));

  const tip = document.getElementById("tooltip");
  function bindTip(node, value, label) {
    node.setAttribute("tabindex", "0");
    node.classList.add("mark");
    const show = (x, y) => {
      tip.replaceChildren(el("b", { text: value }), document.createTextNode(" " + label));
      tip.hidden = false;
      const w = tip.offsetWidth, h = tip.offsetHeight;
      tip.style.left = Math.max(6, Math.min(window.innerWidth - w - 6, x + 12)) + "px";
      tip.style.top = Math.max(6, y - h - 10) + "px";
    };
    node.addEventListener("pointermove", (e) => show(e.clientX, e.clientY));
    node.addEventListener("pointerleave", () => (tip.hidden = true));
    node.addEventListener("focus", () => { const r = node.getBoundingClientRect(); show(r.right, r.top); });
    node.addEventListener("blur", () => (tip.hidden = true));
  }

  // 막대: 0에서 시작하는 가로 막대, 값은 끝에 적는다
  function vizBars(f) {
    const items = f.items, W = 640, valW = 78;
    // 이름이 길면 이름 칸을 넓힌다 (한글 한 자를 12.5px로 어림)
    const labW = Math.min(330, Math.max(150, Math.max(...items.map((i) => [...i.label].reduce((w, ch) => w + (ch.charCodeAt(0) > 255 ? 12.5 : 7), 0))) + 16));
    const bh = 12, gap = 12, top = 4;
    const max = Math.max(...items.map((i) => i.value));
    const plot = W - labW - valW, H = top + items.length * (bh + gap);
    const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: W, role: "img", "aria-label": f.what });
    s.append(svg("line", { x1: labW, x2: labW, y1: 0, y2: H - gap + 4, stroke: "var(--axis)", "stroke-width": 1 }));
    items.forEach((it, i) => {
      const y = top + i * (bh + gap), w = Math.max(2, (it.value / max) * plot), r = Math.min(4, w);
      s.append(svg("text", { x: labW - 8, y: y + bh - 2, "text-anchor": "end", "font-size": 12.5, fill: "var(--text-secondary)" }, it.label));
      const d = `M${labW},${y} h${w - r} a${r},${r} 0 0 1 ${r},${r} v${bh - 2 * r} a${r},${r} 0 0 1 -${r},${r} h-${w - r} z`;
      const bar = svg("path", { d, fill: "var(--series-1)" });
      bindTip(bar, fmt(it.value) + (f.unit ? " " + f.unit : ""), it.label);
      s.append(bar);
      s.append(svg("rect", { x: labW, y: y - gap / 2, width: plot, height: bh + gap, fill: "transparent" }));
      s.append(svg("text", { x: labW + w + 6, y: y + bh - 2, "font-size": 12.5, "font-weight": 600, fill: "var(--text-primary)" }, it.note ? it.note : fmt(it.value)));
    });
    const wrap = el("div", {}, s);
    if (f.unit) wrap.append(el("div", { class: "legend", text: "단위: " + f.unit }));
    return wrap;
  }

  function datasetBars(plot) {
    const max = Math.max(...plot.items.map((item) => item.value));
    const rows = plot.items.map((item) => el("li", { class: "dataset-bar-row" },
      el("span", { text: item.label }),
      el("span", { class: "dataset-bar-track", "aria-hidden": "true" },
        el("span", { class: "dataset-bar-fill", style: `width:${item.value / max * 100}%` })),
      el("span", { class: "dataset-bar-value", text: item.note || fmt(item.value) })));
    return el("div", { class: "body" }, el("ul", { class: "dataset-bars", "aria-label": plot.what }, ...rows),
      el("div", { class: "legend", text: "단위: " + plot.unit }));
  }

  // 승률: 0~1 사이의 자리, 0.5(비김)에 기준선
  function vizRate(f) {
    const W = 560, x0 = 8, plot = 400, y = 22, bh = 12;
    const s = svg("svg", { viewBox: `0 0 ${W} 52`, width: W, role: "img", "aria-label": f.what });
    s.append(svg("rect", { x: x0, y, width: plot, height: bh, rx: 4, fill: "var(--neutral)" }));
    const w = f.value * plot;
    const bar = svg("path", { d: `M${x0},${y} h${w - 4} a4,4 0 0 1 4,4 v4 a4,4 0 0 1 -4,4 h-${w - 4} z`, fill: "var(--series-1)" });
    bindTip(bar, fmt(f.value), f.unit || "");
    s.append(bar);
    const mx = x0 + 0.5 * plot;
    s.append(svg("line", { x1: mx, x2: mx, y1: y - 8, y2: y + bh + 6, stroke: "var(--text-secondary)", "stroke-width": 1.5, "stroke-dasharray": "6 4" }));
    s.append(svg("text", { x: mx, y: 10, "text-anchor": "middle", "font-size": 11.5, fill: "var(--text-secondary)" }, "0.5 비김"));
    s.append(svg("text", { x: x0 + plot + 10, y: y + bh - 1, "font-size": 14, "font-weight": 650, fill: "var(--text-primary)" }, fmt(f.value)));
    s.append(svg("text", { x: x0, y: 49, "font-size": 11.5, fill: "var(--text-secondary)" }, "0"));
    s.append(svg("text", { x: x0 + plot, y: 49, "text-anchor": "end", "font-size": 11.5, fill: "var(--text-secondary)" }, "1"));
    const wrap = el("div", {}, s);
    if (f.unit) wrap.append(el("div", { class: "legend", text: f.unit }));
    return wrap;
  }

  // 승:무:패 나눔 막대
  function vizSplit(f) {
    const parts = [["승", f.win, "var(--series-1)", "#ffffff"], ["무", f.tie, "var(--neutral)", "var(--text-primary)"], ["패", f.loss, "var(--loss)", "#ffffff"]];
    const total = f.win + f.tie + f.loss, W = 560, plot = 480, h = 22;
    const s = svg("svg", { viewBox: `0 0 ${W} ${h}`, width: W, role: "img", "aria-label": f.what });
    let x = 0;
    parts.forEach(([name, v, fill, ink]) => {
      const w = (v / total) * plot - 2;
      const r = svg("rect", { x, y: 0, width: Math.max(1, w), height: h, rx: 3, fill });
      bindTip(r, String(v), name);
      s.append(r);
      if (w > 34) s.append(svg("text", { x: x + w / 2, y: 15, "text-anchor": "middle", "font-size": 12.5, "font-weight": 600, fill: ink, "pointer-events": "none" }, String(v)));
      x += w + 2;
    });
    const lg = el("div", { class: "legend" });
    parts.forEach(([name, v, fill]) => { const i = el("i"); i.style.background = fill; lg.append(el("span", {}, i, `${name} ${v}`)); });
    return el("div", {}, s, lg);
  }

  // 곡선: 순서가 있는 가로축, 점마다 값. 표로도 펼 수 있다
  function vizCurve(f) {
    const pts = f.points, W = 560, H = 190, L = 40, R = 20, T = 18, B = 34;
    const max = Math.max(...pts.map((p) => p.value)), top = Math.ceil(max / 20) * 20;
    const X = (i) => L + (i * (W - L - R)) / (pts.length - 1), Y = (v) => T + (1 - v / top) * (H - T - B);
    const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: W, role: "img", "aria-label": f.what });
    for (let t = 0; t <= top; t += top / 4) {
      s.append(svg("line", { x1: L, x2: W - R, y1: Y(t), y2: Y(t), stroke: t === 0 ? "var(--axis)" : "var(--grid)", "stroke-width": 1 }));
      s.append(svg("text", { x: L - 6, y: Y(t) + 4, "text-anchor": "end", "font-size": 11.5, fill: "var(--text-secondary)" }, String(t)));
    }
    s.append(svg("polyline", { points: pts.map((p, i) => `${X(i)},${Y(p.value)}`).join(" "), fill: "none", stroke: "var(--series-1)", "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }));
    const lo = pts.reduce((a, p, i) => (p.value < pts[a].value ? i : a), 0);
    pts.forEach((p, i) => {
      s.append(svg("text", { x: X(i), y: H - 12, "text-anchor": "middle", "font-size": 11.5, fill: "var(--text-secondary)" }, p.label));
      s.append(svg("circle", { cx: X(i), cy: Y(p.value), r: 4.5, fill: "var(--series-1)", stroke: "var(--surface-1)", "stroke-width": 2 }));
      if (i === lo || i === pts.length - 1 || i === 0) {
        s.append(svg("text", { x: X(i), y: Y(p.value) + (i === lo ? 18 : -9), "text-anchor": i === pts.length - 1 ? "end" : i === 0 ? "start" : "middle", "font-size": 12.5, "font-weight": 600, fill: "var(--text-primary)" }, fmt(p.value)));
      }
      const hit = svg("circle", { cx: X(i), cy: Y(p.value), r: 14, fill: "transparent" });
      bindTip(hit, fmt(p.value) + (f.unit ? " " + f.unit : ""), p.label);
      s.append(hit);
    });
    const tb = el("table", { class: "tbl" }, el("tr", {}, ...pts.map((p) => el("th", { text: p.label }))), el("tr", {}, ...pts.map((p) => el("td", { text: fmt(p.value) }))));
    return el("div", {}, s, el("div", { class: "legend", text: "세로축: " + (f.unit || "") }), el("details", { class: "tv" }, el("summary", { text: "표로 보기" }), tb));
  }

  function findingNode(f) {
    const box = el("div", { class: "finding" });
    const what = el("div", { class: "what", text: f.what });
    if (f.where) what.append(el("span", { class: "where", text: f.where }));
    box.append(what);
    if (f.viz === "bars") box.append(vizBars(f));
    else if (f.viz === "rate") box.append(vizRate(f));
    else if (f.viz === "split") box.append(vizSplit(f));
    else if (f.viz === "curve") box.append(vizCurve(f));
    else if (f.text) box.append(el("div", { class: "txt", text: f.text }));
    if (f.note) box.append(el("div", { class: "note", text: f.note }));
    return box;
  }
  // 줄에 보이는 숫자 한 줄
  function headline(f) {
    if (!f) return null;
    if (f.viz === "bars") return !f.unit ? null : f.items.map((i) => i.label + " " + (i.note || fmt(i.value))).join(" · ") + (f.unit ? " " + f.unit : "");
    if (f.viz === "rate") return fmt(f.value) + " " + (f.unit || "");
    if (f.viz === "split") return `승 ${f.win} · 무 ${f.tie} · 패 ${f.loss}`;
    if (f.viz === "curve") return f.points[0].label + " " + fmt(f.points[0].value) + " → " + f.points[f.points.length - 1].label + " " + fmt(f.points[f.points.length - 1].value);
    return null;
  }
  function tierChip(id) {
    return el("span", { class: "chip", title: (tiers.find((t) => t.id === id) || {}).desc || "" }, el("span", { class: "lv", text: "근거 " + (tierLevel[id] || "?") }), id);
  }
  function metaList(pairs) {
    const dl = el("dl", { class: "meta" });
    for (const [k, v] of pairs) if (v) dl.append(el("dt", { text: k }), typeof v === "string" ? el("dd", { text: v }) : el("dd", {}, v));
    return dl;
  }
  function questionLinks(ids) {
    const box = el("span");
    (ids || []).forEach((id) => {
      const q = questions.find((x) => x.id === id);
      if (!q) return;
      const b = el("button", { class: "qlink", type: "button", text: q.q });
      b.addEventListener("click", () => { go("questions"); const r = document.getElementById("row-" + id); if (r) { r.open = true; r.scrollIntoView({ block: "center" }); } });
      box.append(b);
    });
    return box.childNodes.length ? box : null;
  }

  function paperRow(p) {
    const unread = !isRead(p);
    const h = headline(p.findings[0]);
    const sum = el("summary", {},
      el("span", { class: "when", text: p.date || "때 모름" }),
      el("span", {}, el("div", { class: "ttl", text: p.title }), el("div", { class: "one", text: p.one }), h ? el("div", { class: "head" }, el("b", { text: h }), " · " + p.findings[0].what) : null),
      tierChip(p.tier));
    const body = el("div", { class: "body" }, ...p.findings.map(findingNode));
    const a = el("a", { href: p.url, target: "_blank", rel: "noopener", text: hostOf(p) === "arxiv.org" ? "arXiv " + p.id : p.url });
    body.append(metaList([["믿을 만한 정도", p.limits], ["종류", p.kind], ["타겟과의 거리", p.distance], ["읽은 범위", p.read], ["갈래", p.topics.join(", ")], ["닿는 질문", questionLinks(p.questions)], ["원문", a]]));
    return el("details", { class: "row" + (unread ? " unread" : ""), id: "row-" + p.id }, sum, body);
  }
  function experimentRow(e) {
    const h = headline(e.findings[0]);
    const sum = el("summary", {},
      el("span", { class: "when", text: e.date ? e.date.slice(2) : "때 모름" }),
      el("span", {}, el("div", { class: "ttl", text: e.title }), el("div", { class: "one", text: e.result }), h ? el("div", { class: "head" }, el("b", { text: h })) : null),
      tierChip(e.tier));
    const body = el("div", { class: "body" }, ...e.findings.map(findingNode));
    (e.media || []).forEach((m) => {
      if (m.type === "video") body.append(el("video", { src: m.src, controls: true, preload: "metadata" }));
      if (m.caption) body.append(el("div", { class: "note", text: m.caption }));
    });
    body.append(metaList([["종류", e.kind], ["어디서", e.where], ["바꾼 것 하나", e.changed], ["고정한 것", e.fixed], ["믿기 어려운 점", e.limits], ["돌리기 전 예측", e.predicted], ["누가 판정했나", e.judge], ["모델", e.model], ["데이터와 설정", e.data], ["닿는 질문", questionLinks(e.questions)]]));
    return el("details", { class: "row", id: "row-" + e.id }, sum, body);
  }
  const tabOf = (id) => { const e = allExperiments.find((x) => x.id === id); return e ? (isArchive(e) ? "archive" : "experiments") : "papers"; };
  function jump(id) { go(tabOf(id)); const r = document.getElementById("row-" + id); if (r) { r.open = true; r.scrollIntoView({ block: "center" }); } }

  // 첫 화면: 목표, 고정된 조건, 계획의 단계, 지금까지 확실한 것, 정해야 하는 것
  const STATUS = { done: "끝남", doing: "하는 중", next: "다음", wait: "대기", drop: "안 함" };
  function stepRow(st) {
    const sum = el("summary", {},
      el("span", { class: "stepn", text: String(st.n) }),
      el("span", {}, el("div", { class: "ttl", text: st.title }), el("div", { class: "one", text: st.result || st.decides })),
      el("span", { class: "status s-" + st.status, text: STATUS[st.status] || st.status }));
    const body = el("div", { class: "body" });
    const exl = el("span");
    (st.experiments || []).forEach((id) => { const e = allExperiments.find((x) => x.id === id); if (!e) return; const b = el("button", { class: "qlink", type: "button", text: e.title }); b.addEventListener("click", () => jump(id)); exl.append(b); });
    body.append(metaList([["정하려는 것", st.decides], ["견주는 것", st.compare], ["자료", st.data], ["사람이 읽는 것", st.human], ["결과에 따라", st.then], ["나온 것", st.result], ["딸린 실험", exl.childNodes.length ? exl : null]]));
    return el("details", { class: "row step st-" + st.status, id: "step-" + st.id }, sum, body);
  }
  function renderNow() {
    const v = document.getElementById("view-now");
    if (!plan) { v.replaceChildren(el("div", { class: "empty", text: "계획이 아직 없다" })); return; }
    const kids = [];
    kids.push(el("div", { class: "nowcard" }, el("div", { class: "lab", text: "지금" }), el("div", { class: "big", text: plan.now }), plan.updated ? el("div", { class: "note", text: plan.updated + "에 고침" }) : null));
    const two = el("div", { class: "two" });
    two.append(el("div", { class: "panel" }, el("h2", { text: "목표" }), el("p", { text: plan.goal }), el("h2", { text: "넘어야 할 선" }), el("p", { text: plan.line })));
    two.append(el("div", { class: "panel" }, el("h2", { text: "바뀌지 않는 조건" }), el("ul", {}, ...(plan.fixed || []).map((t) => el("li", { text: t })))));
    kids.push(two);
    if (D.datasetCoverage?.plots.length) {
      const { asOf, plots } = D.datasetCoverage;
      const date = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium" }).format(new Date(asOf));
      const section = el("section", { "aria-labelledby": "dataset-coverage-title" },
        el("h2", { id: "dataset-coverage-title", class: "sec", text: "언어별 데이터 수집" }),
        el("p", { class: "note", text: `${date} 집계 · 개인 비상업 연구·비교용` }),
        el("div", { class: "panel" }, el("h2", { text: "수집 계획" }),
          el("ul", {},
            el("li", { text: "다국어 자료 100만 쌍을 목표로 수집하고, 실제 더빙 대사와 양쪽 발화 시각이 있는 자료부터 확보한다." }),
            el("li", { text: "한국어·일본어처럼 영어 이외의 원어 방향과 더빙 자료가 적은 언어를 우선 보강한다. 강연 자막은 병렬로 수집한다." }),
            el("li", { text: "짧은 반응, 끼어들기, 대사가 합쳐지거나 나뉜 장면을 시청 검수한다. 자막 표시 시각과 실제 발화 시각을 따로 기록한다." }))));
      for (const plot of plots) {
        section.append(el("details", { class: "row dataset-chart", open: plot.items.length <= 3 },
          el("summary", {}, el("span", { text: plot.what })), datasetBars(plot)));
      }
      kids.push(section);
    }
    const done = plan.steps.filter((x) => x.status === "done").length;
    kids.push(el("h2", { class: "sec", text: `계획 (${plan.steps.length}단계 가운데 ${done}단계 끝남)` }));
    const bar = el("div", { class: "progress", role: "img", "aria-label": `${plan.steps.length}단계 가운데 ${done}단계 끝남` });
    plan.steps.forEach((st) => { const i = el("i", { class: "s-" + st.status, title: `${st.n}. ${st.title} — ${STATUS[st.status]}` }); bar.append(i); });
    kids.push(bar, ...plan.steps.map(stepRow));
    if ((plan.facts || []).length) {
      kids.push(el("h2", { class: "sec", text: "지금까지 확실한 것" }));
      const g = el("div", { class: "facts" });
      plan.facts.forEach((f) => {
        const c = el("div", { class: "fact" }, el("div", { class: "num", text: f.num }), el("div", { class: "txt", text: f.text }), el("div", { class: "src" }, f.tier ? tierChip(f.tier) : null));
        if (f.ref) { c.classList.add("click"); c.setAttribute("tabindex", "0"); c.addEventListener("click", () => jump(f.ref)); }
        g.append(c);
      });
      kids.push(g);
    }
    if ((plan.open || []).length) kids.push(el("h2", { class: "sec", text: "정해야 하는 것" }), el("ul", { class: "openlist" }, ...plan.open.map((t) => el("li", { text: t }))));
    if ((plan.dropped || []).length) kids.push(el("details", { class: "tv" }, el("summary", { text: `하지 않기로 한 실험 ${plan.dropped.length}개` }), el("ul", { class: "openlist" }, ...plan.dropped.map((t) => el("li", { text: t })))));
    v.replaceChildren(...kids);
  }

  function questionRow(q) {
    const ex = allExperiments.filter((e) => (e.questions || []).includes(q.id));
    const pa = papers.filter((p) => (p.questions || []).includes(q.id));
    const sum = el("summary", {},
      el("span", {}, el("div", { class: "ttl", text: q.q }), el("div", { class: "one", text: q.answer })),
      el("span", { class: "state", text: `실험 ${ex.length} · 출처 ${pa.length}` }));
    const body = el("div", { class: "body" });
    const link = (id, label) => {
      const b = el("button", { class: "qlink", type: "button", text: label });
      b.addEventListener("click", () => { go(tabOf(id)); const r = document.getElementById("row-" + id); if (r) { r.open = true; r.scrollIntoView({ block: "center" }); } });
      return el("div", {}, b);
    };
    if (ex.length) body.append(el("div", { class: "topic", text: "직접 잰 것" }), ...ex.map((e) => link(e.id, e.title + " — " + e.result)));
    if (pa.length) body.append(el("div", { class: "topic", text: "읽은 것" }), ...pa.map((p) => link(p.id, p.one)));
    if (!ex.length && !pa.length) body.append(el("div", { class: "empty", text: "아직 딸린 실험과 논문이 없다" }));
    return el("details", { class: "row qrow", id: "row-" + q.id }, sum, body);
  }

  // 논문을 나온 때 순서로 한 줄에 놓는다. 속이 찬 점은 읽은 것
  function timeline(all) {
    const list = all.filter((p) => /^\d{4}-\d{2}/.test(p.date));
    if (!list.length) return el("div");
    const ms = (d) => { const [y, m] = d.split("-").map(Number); return y * 12 + (m - 1); };
    const lo = Math.min(...list.map((p) => ms(p.date))), hi = Math.max(...list.map((p) => ms(p.date)));
    const W = 940, L = 14, R = 14, baseY = 62, stack = {};
    const s = svg("svg", { viewBox: `0 0 ${W} 88`, role: "img", "aria-label": "논문이 나온 때" });
    s.append(svg("line", { x1: L, x2: W - R, y1: baseY, y2: baseY, stroke: "var(--axis)", "stroke-width": 1 }));
    for (let y = Math.ceil(lo / 12); y <= Math.floor(hi / 12) + 1; y++) {
      const x = L + ((y * 12 - lo) / Math.max(1, hi - lo)) * (W - L - R);
      if (x < L || x > W - R) continue;
      s.append(svg("line", { x1: x, x2: x, y1: baseY, y2: baseY + 5, stroke: "var(--axis)", "stroke-width": 1 }));
      s.append(svg("text", { x, y: baseY + 19, "text-anchor": "middle", "font-size": 11.5, fill: "var(--text-secondary)" }, String(y)));
    }
    list.slice().sort((a, b) => ms(a.date) - ms(b.date)).forEach((p) => {
      const k = ms(p.date), n = (stack[k] = (stack[k] || 0) + 1);
      const x = L + ((k - lo) / Math.max(1, hi - lo)) * (W - L - R), y = baseY - 9 - (n - 1) * 12;
      const read = isRead(p);
      s.append(svg("circle", { cx: x, cy: y, r: 4.5, fill: read ? "var(--series-1)" : "var(--surface-1)", stroke: read ? "var(--surface-1)" : "var(--axis)", "stroke-width": read ? 2 : 1.5 }));
      const hit = svg("circle", { cx: x, cy: y, r: 9, fill: "transparent" });
      bindTip(hit, p.date, p.title);
      hit.addEventListener("click", () => { const r = document.getElementById("row-" + p.id); if (r) { r.open = true; r.scrollIntoView({ block: "center" }); } });
      s.append(hit);
    });
    const lg = el("div", { class: "legend" });
    const a = el("i"); a.style.background = "var(--series-1)"; a.style.borderRadius = "50%";
    const b = el("i"); b.style.border = "1.5px solid var(--axis)"; b.style.borderRadius = "50%";
    lg.append(el("span", {}, a, "읽은 것"), el("span", {}, b, "아직 안 읽은 것"));
    return el("div", { class: "timeline" }, el("div", { class: "cap", text: "출처가 나온 때 (점을 누르면 그 줄로 간다)" }), s, lg);
  }

  function renderFilters() {
    const box = document.getElementById("filters");
    box.replaceChildren();
    box.hidden = state.tab !== "papers" && state.tab !== "archive";
    if (box.hidden) return;
    const src = state.tab === "papers" ? papers : archive;
    const topics = [...new Set(src.flatMap((x) => x.topics || []))];
    box.append(el("span", { class: "flab", text: "갈래" }));
    [null, ...topics].forEach((t) => {
      const b = el("button", { class: "chipbtn", type: "button", "aria-pressed": String(state.topic === t), text: t || "전체" });
      b.addEventListener("click", () => { state.topic = t; render(); });
      box.append(b);
    });
    if (state.tab === "archive") {
      const sin = el("input", { class: "search", type: "search", placeholder: "제목, 결론, 바꾼 것에서 찾기", "aria-label": "옛 기록 찾기" });
      sin.value = state.text;
      sin.addEventListener("input", () => { state.text = sin.value; renderLists(); });
      box.prepend(sin);
      const counts = {};
      archive.forEach((e) => { if (e.kind) counts[e.kind] = (counts[e.kind] || 0) + 1; });
      const row = el("div", { class: "frow" }, el("span", { class: "flab", text: "종류" }));
      [[null, archive.length], ...Object.entries(counts).sort((a, b) => b[1] - a[1])].forEach(([v, n]) => {
        const b = el("button", { class: "chipbtn", type: "button", "aria-pressed": String(state.kind === v), text: `${v || "전체"} (${n})` });
        b.addEventListener("click", () => { state.kind = v; render(); });
        row.append(b);
      });
      box.append(row);
    }
    if (state.tab !== "papers") return;
    // 종류, 올라온 곳, 타겟과의 거리로 거르기. 많은 쪽이 앞에 온다
    const chipRow = (label, key, get) => {
      const counts = {};
      papers.forEach((p) => { const v = get(p); if (v) counts[v] = (counts[v] || 0) + 1; });
      const row = el("div", { class: "frow" }, el("span", { class: "flab", text: label }));
      [[null, papers.length], ...Object.entries(counts).sort((a, b) => b[1] - a[1])].forEach(([v, n]) => {
        const b = el("button", { class: "chipbtn", type: "button", "aria-pressed": String(state[key] === v), text: `${v || "전체"} (${n})` });
        b.addEventListener("click", () => { state[key] = v; render(); });
        row.append(b);
      });
      return row;
    };
    const input = el("input", { class: "search", type: "search", placeholder: "제목, 주소, 한 줄 결론에서 찾기", "aria-label": "출처 찾기" });
    input.value = state.text;
    input.addEventListener("input", () => { state.text = input.value; renderLists(); });
    box.prepend(input);
    box.append(chipRow("타겟과의 거리", "dist", (p) => p.distance), chipRow("종류", "kind", (p) => p.kind), chipRow("올라온 곳", "host", hostOf));
  }
  // 질문 탭에서 질문을 놓는 순서
  function orderQuestions(list) {
    // 직접 잰 실험이 많은 질문이 위, 같으면 읽은 논문이 많은 질문이 위
    const n = (src, q) => src.filter((x) => (x.questions || []).includes(q.id)).length;
    return list.sort((a, b) => n(experiments, b) - n(experiments, a) || n(papers, b) - n(papers, a));
  }
  function render() {
    renderFilters();
    renderLists();
  }
  function renderLists() {
    const keep = (x) => !state.topic || (x.topics || []).includes(state.topic);
    const vq = document.getElementById("view-questions"), ve = document.getElementById("view-experiments"), vp = document.getElementById("view-papers");
    vq.replaceChildren(...orderQuestions(questions.slice()).map(questionRow));
    renderNow();
    renderDigest();
    renderModels();
    const byDate = (a, b) => (b.date || "").localeCompare(a.date || "");
    ve.replaceChildren(...(experiments.length ? experiments.slice().sort(byDate).map(experimentRow) : [el("div", { class: "empty", text: "아직 돌린 실험이 없다" })]));
    const ew = state.text.toLowerCase().split(/\s+/).filter(Boolean);
    const ehit = (e) => { const t = [e.title, e.result, e.changed, e.fixed, e.limits, e.judge, e.data, (e.topics || []).join(" ")].join(" ").toLowerCase(); return ew.every((w) => t.includes(w)); };
    const ar = archive.filter((e) => keep(e) && (!state.kind || e.kind === state.kind) && ehit(e)).slice().sort(byDate);
    const va = document.getElementById("view-archive");
    const digest = lessons.length ? el("div", { class: "panel digest" }, el("h2", { text: "옛 기록에서 되풀이해 나온 것" }), el("table", { class: "ltbl" }, ...lessons.map((l) => el("tr", {}, el("th", { text: l.topic }), el("td", { text: l.text })))), el("div", { class: "note", text: "예전 API 파이프라인 실험의 기록이다. 대부분 요약으로 읽은 것이고 원문과 대조한 것은 근거 3으로 표시돼 있다." })) : null;
    va.replaceChildren(...[digest, el("div", { class: "count", text: `${archive.length}개 가운데 ${ar.length}개` }), ...(ar.length ? ar.slice(0, state.text || state.kind || state.topic ? 400 : 40).map(experimentRow) : [el("div", { class: "empty", text: "맞는 기록이 없다" })])].filter(Boolean));
    if (!(state.text || state.kind || state.topic) && ar.length > 40) va.append(el("div", { class: "count", text: `가장 새 40개만 보인다. 찾기 칸이나 종류를 고르면 전부 나온다.` }));
    const words = state.text.toLowerCase().split(/\s+/).filter(Boolean);
    const hit = (p) => { const t = [p.title, p.url, p.one, p.id, p.kind, p.distance, (p.topics || []).join(" ")].join(" ").toLowerCase(); return words.every((w) => t.includes(w)); };
    const pa = papers.filter((p) => keep(p) && (!state.host || hostOf(p) === state.host) && (!state.kind || p.kind === state.kind) && (!state.dist || p.distance === state.dist) && hit(p)).sort((a, b) => b.date.localeCompare(a.date));
    vp.replaceChildren(timeline(pa.length ? pa : papers), el("div", { class: "count", text: `${papers.length}개 가운데 ${pa.length}개` }), ...pa.map(paperRow));
  }
  // 정리 탭: 조사한 것을 네 관점으로. 관점마다 결론 세 줄, 좋았던 것, 안 좋았던 것, 못 찾은 것
  function digestRow(r, kind) {
    const sum = el("summary", {},
      el("span", { class: "mark-" + kind, text: kind === "good" ? "좋았다" : "안 좋았다" }),
      el("span", {}, el("div", { class: "ttl", text: r.what }), el("div", { class: "head" }, el("b", { text: r.num }))),
      tierChip(r.tier));
    const body = el("div", { class: "body" });
    if (r.bars) body.append(findingNode({ what: r.who, viz: "bars", unit: r.bars.unit, items: r.bars.items }));
    body.append(metaList([["누가 쟀나", r.who], ["믿기 어려운 점", r.limits], ["원문", r.url ? el("a", { href: r.url, target: "_blank", rel: "noopener", text: r.url }) : null]]));
    return el("details", { class: "row drow " + kind }, sum, body);
  }
  function renderDigest() {
    const v = document.getElementById("view-digest");
    if (!digest) { v.replaceChildren(el("div", { class: "empty", text: "아직 정리한 것이 없다" })); return; }
    const jumpTo = el("div", { class: "djump" }, ...digest.sections.map((s) => { const b = el("button", { class: "chipbtn", type: "button", text: s.title }); b.addEventListener("click", () => document.getElementById("dsec-" + s.id).scrollIntoView({ block: "start" })); return b; }));
    v.replaceChildren(el("div", { class: "panel" }, el("p", { text: digest.note }), jumpTo), ...digest.sections.map((s) =>
      el("section", { class: "dsec", id: "dsec-" + s.id },
        el("div", { class: "panel" }, el("h2", { class: "dtitle", text: s.title }), el("ol", { class: "done" }, ...s.one.map((t) => el("li", { text: t }))), el("div", { class: "note", text: "계획에 닿는 곳: " + s.plan })),
        el("h3", { class: "dh", text: `하면 좋았다고 적힌 것 ${s.good.length}` }), ...s.good.map((r) => digestRow(r, "good")),
        el("h3", { class: "dh", text: `안 좋았다고 적힌 것 ${s.bad.length}` }), ...s.bad.map((r) => digestRow(r, "bad")),
        el("details", { class: "tv" }, el("summary", { text: `못 찾은 것 ${s.missing.length}` }), el("ul", { class: "openlist" }, ...s.missing.map((t) => el("li", { text: t })))))));
  }
  // 모델 탭: 공개 모델을 나온 때나 크기 순으로. 크기 막대는 log 눈금
  function renderModels() {
    const v = document.getElementById("view-models");
    if (!models) { v.replaceChildren(el("div", { class: "empty", text: "아직 모은 모델이 없다" })); return; }
    const ms = state.msort || "date", mk = state.mkind || null, mc = !!state.mcom;
    let rows = models.rows.filter((r) => (!mk || r.kind === mk) && (!mc || r.commercial === "됨"));
    rows = rows.slice().sort(ms === "size" ? (a, b) => b.size - a.size : ms === "enko" ? (a, b) => (b.enko ?? -1) - (a.enko ?? -1) : (a, b) => b.date.localeCompare(a.date));
    const btn = (label, on, fn) => { const b = el("button", { class: "chipbtn", type: "button", "aria-pressed": String(on), text: label }); b.addEventListener("click", () => { fn(); renderModels(); }); return b; };
    const bar = el("div", { class: "frow mctl" },
      el("span", { class: "flab", text: "순서" }), btn("나온 때", ms === "date", () => (state.msort = "date")), btn("크기", ms === "size", () => (state.msort = "size")), btn("영→한 점수", ms === "enko", () => (state.msort = "enko")),
      el("span", { class: "flab", text: "종류" }), btn("전체", !mk, () => (state.mkind = null)), btn("범용", mk === "범용", () => (state.mkind = "범용")), btn("번역 전용", mk === "번역 전용", () => (state.mkind = "번역 전용")),
      btn("상업 사용 되는 것만", mc, () => (state.mcom = !mc)));
    const w = (x) => Math.max(3, Math.round(100 * Math.log10(x / 1.5) / Math.log10(800 / 1.5)));
    const head = el("tr", {}, ...["나온 때", "모델", "크기", "라이선스", "영→한 (대회)", "어디에 올라가나", "우리 대사 667개"].map((t) => el("th", { text: t })));
    const tr = (r) => {
      const o = r.ours || {};
      const ours = o.state === "돌림" ? el("td", {}, el("b", { text: `길이 초과 ${o.over}%` }), ` · 존댓말 ${o.polite}%`, o.note ? el("div", { class: "mnote", text: o.note }) : null)
        : el("td", { class: "mdim" }, o.state || "안 돌림", o.note ? el("div", { class: "mnote", text: o.note }) : null);
      const fill = el("i"); fill.style.width = w(r.size) + "%";
      return el("tr", { class: r.commercial === "안 됨" ? "mno" : "" },
        el("td", { class: "mdate", text: r.date }),
        el("td", { class: "mname" }, el("b", { text: r.name }), r.kind === "번역 전용" ? el("span", { class: "mkind t", text: "번역 전용" }) : null, r.note ? el("div", { class: "mnote", text: r.note }) : null),
        el("td", { class: "msize" }, el("span", { class: "mbar" }, fill), el("span", { text: (r.size >= 100 ? Math.round(r.size) : r.size) + "B" }), r.sizeNote ? el("div", { class: "mnote", text: r.sizeNote }) : null),
        el("td", {}, el("span", { class: "mcom c-" + (r.commercial === "됨" ? "ok" : r.commercial === "조건" ? "cond" : "no"), text: r.commercial === "됨" ? "상업 됨" : r.commercial === "조건" ? "조건 있음" : "상업 안 됨" }), el("div", { class: "mnote", text: r.license })),
        el("td", { class: "mnum", text: r.enko == null ? "–" : String(r.enko) }),
        el("td", { text: r.fit }), ours);
    };
    const refs = (models.refs || []).map((x) => `${x.name} ${x.enko}`).join(", ");
    v.replaceChildren(
      el("div", { class: "panel" }, el("p", { text: models.note }), el("div", { class: "note", text: `견줄 값: ${refs}. 지금 API 번역은 우리 대사에서 길이 초과 ${models.baseline.over}%, 존댓말 ${models.baseline.polite}%. ${models.updated}에 고침.` })),
      bar, el("div", { class: "count", text: `${models.rows.length}개 가운데 ${rows.length}개` }),
      el("div", { class: "mwrap" }, el("table", { class: "mtbl" }, el("thead", {}, head), el("tbody", {}, ...rows.map(tr)))));
  }
  function go(tab) {
    if (state.tab !== tab) { state.topic = null; state.host = null; state.kind = null; state.where = null; state.dist = null; state.text = ""; }
    state.tab = tab;
    for (const b of document.querySelectorAll("#tabs button")) b.setAttribute("aria-selected", String(b.dataset.tab === tab));
    for (const v of document.querySelectorAll(".view")) v.hidden = v.id !== "view-" + tab;
    render();
  }

  const TABS = [["now", "지금", null], ["digest", "정리", null], ["models", "모델", models ? models.rows.length : 0], ["experiments", "실험", experiments.length], ["questions", "질문", questions.length], ["papers", "출처", papers.length], ["archive", "옛 기록", archive.length]];
  document.getElementById("tabs").append(
    ...TABS.map(([id, label, n]) => {
      const b = el("button", { type: "button", role: "tab", "data-tab": id, "aria-selected": "false" }, label, n === null ? null : el("span", { class: "n", text: String(n) }));
      b.addEventListener("click", () => { go(id); history.replaceState(null, "", "#" + id); });
      return b;
    }));
  document.getElementById("tier-legend").append(...tiers.map((t) => el("div", {}, el("b", { text: `근거 ${t.level} ${t.id}` }), " — " + t.desc)));
  go(TABS.some((t) => "#" + t[0] === location.hash) ? location.hash.slice(1) : "now");
  // 주소에 ?open 을 붙이면 모든 줄을 편 채로 연다 (인쇄하거나 한 번에 훑을 때)
  if (location.search.includes("open")) for (const d of document.querySelectorAll("details.row")) d.open = true;
})();
