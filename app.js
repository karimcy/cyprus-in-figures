/* Cyprus in Figures 2026. No libraries: data.js holds the tables, this file draws them. */
(() => {
"use strict";
const { rows, eu, trade, temp, island, extra } = window.CY, GEO = window.GEO;
const C = { sea: "#3d9ae8", copper: "#e0762f", lagoon: "#17ab8c", sand: "#c48b0c", mute: "#6f8c99" };
const PDF = "https://library.cystat.gov.cy/NEW/CYPRUS_IN_FIGURES-2026-EN-291226.pdf";
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];

/* ---------- helpers ---------- */
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "style") for (const [p, x] of Object.entries(v)) e.style.setProperty(p, x);
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k === "cls" ? "class" : k, v);
  }
  e.append(...kids.flat().filter(k => k != null)); return e;
}
function s(tag, props = {}, ...kids) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(props)) if (v != null) e.setAttribute(k === "cls" ? "class" : k, v);
  e.append(...kids.flat().filter(k => k != null)); return e;
}
const fmt = (v, d = 0) => v == null ? "n/a" : (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
const signed = (v, d = 0) => (v > 0 ? "+" : "") + fmt(v, d);
const pct = (v, d = 1) => fmt(v, d) + "%";
function get(p, label, group) {
  const m = rows.filter(r => r.p === p && r.label === label && (!group || r.group === group));
  if (m.length !== 1) throw new Error(`data: p${p} "${label}" matched ${m.length}`);
  return m[0];
}
const V = (p, l, g) => get(p, l, g).v;
const Y4 = [2020, 2023, 2024, 2025];

/* ---------- tooltip ---------- */
const tip = $("#tip");
function showTip(ev, head, lines) {
  tip.replaceChildren(h("div", { cls: "h" }, head), ...lines.map(([val, name, color]) =>
    h("div", { cls: "r" }, color ? h("i", { style: { background: color } }) : null, h("b", {}, val), h("span", {}, name || ""))));
  tip.hidden = false;
  let x, y;
  if (ev.type === "focus" || ev.clientX == null) { const b = ev.currentTarget.getBoundingClientRect(); x = b.left + b.width / 2; y = b.top + Math.min(b.height / 3, 40); }
  else { x = ev.clientX; y = ev.clientY; }
  const w = tip.offsetWidth, t = tip.offsetHeight;
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 16 + w > innerWidth - 8 ? x - w - 16 : x + 16)) + "px";
  tip.style.top = Math.max(8, y - t - 14 < 8 ? y + 18 : y - t - 14) + "px";
}
const hideTip = () => { tip.hidden = true; };
addEventListener("scroll", hideTip, { passive: true });
function hover(el, head, lines, on) {
  const show = ev => { showTip(ev, head, lines); on && on(true); }, off = () => { hideTip(); on && on(false); };
  el.addEventListener("pointermove", show); el.addEventListener("pointerdown", show);
  el.addEventListener("pointerleave", off); el.addEventListener("focus", show); el.addEventListener("blur", off);
  el.setAttribute("tabindex", "0"); el.setAttribute("role", "img");
  el.setAttribute("aria-label", head + ": " + lines.map(l => l[0] + (l[1] ? " " + l[1] : "")).join(", "));
  return el;
}
const legend = (items, line) => h("div", { cls: "legend" }, items.map(([n, c]) => h("span", {}, h("i", { cls: line ? "ln" : "", style: { background: c } }), n)));

/* ---------- controls ---------- */
function seg(host, label, options, value, on) {
  const g = h("div", { cls: "seg", role: "group", "aria-label": label });
  options.forEach(([v, t]) => g.append(h("button", { type: "button", "aria-pressed": String(v === value), onclick: () => { set(v); on(v); } }, t)));
  const set = v => $$("button", g).forEach((b, i) => b.setAttribute("aria-pressed", String(options[i][0] === v)));
  host.append(g); return set;
}

/* ---------- time charts: x is always proportional to the calendar ---------- */
function timeFrame(el, years, height, { left = 6, right = 6, top = 26, bottom = 28 } = {}) {
  const W = Math.max(240, el.clientWidth), svg = s("svg", { viewBox: `0 0 ${W} ${height}`, height, role: "group" });
  const y0 = years[0], n = years.at(-1) - y0 + 1, slot = (W - left - right) / n;
  const X = y => left + (y - y0 + .5) * slot, base = height - bottom;
  return { W, svg, slot, X, base, top, height, y0, n };
}
function axis(f, years, y, x1 = 0) {
  f.svg.append(s("line", { x1, x2: f.W, y1: y, y2: y, stroke: "var(--axis)" }));
  const tight = f.X(f.y0 + 1) - f.X(f.y0) < 37; // narrow phones: ’23 instead of 2023
  for (let k = f.y0; k < f.y0 + f.n; k++) {
    if (years.includes(k)) f.svg.append(s("text", { x: f.X(k), y: f.height - 7, "text-anchor": "middle", cls: "num" }, tight ? "’" + String(k).slice(2) : String(k)));
    else f.svg.append(s("circle", { cx: f.X(k), cy: f.height - 11, r: 1.8, fill: "var(--mute)" }));
  }
}
const cap = (x, y, w, hgt, r, down) => { // column with a rounded data end and a square baseline
  r = Math.min(r, w / 2, hgt);
  return down ? `M${x} ${y}h${w}v${hgt - r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}z`
              : `M${x} ${y + hgt}v${r - hgt}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${hgt - r}z`;
};
/* series: [{name,color,v}], stacked or side by side. One value label per column or stack. */
function columns(el, { years, series, stack, f = v => fmt(v), height = 220, head = y => String(y), extraLines, maxW = 24 }) {
  const F = timeFrame(el, years, height), all = years.map((_, i) => series.map(q => q.v[i]));
  const hi = Math.max(0, ...(stack ? all.map(a => a.reduce((x, y) => x + y, 0)) : all.flat())), lo = Math.min(0, ...all.flat());
  const room = lo < 0 ? 20 : 0, sc = (F.base - F.top - room) / (hi - lo || 1), zero = F.top + hi * sc;
  const k = stack ? 1 : series.length, bw = Math.min(maxW, F.slot * (k > 1 ? .4 : .56)), gapX = k > 1 ? Math.min(12, F.slot * .07) : 0;
  years.forEach((y, i) => {
    const g = s("g", {}), x0 = F.X(y) - (k * bw + (k - 1) * gapX) / 2;
    if (stack) {
      let acc = 0; const sum = all[i].reduce((a, b) => a + b, 0), last = series.length - 1;
      series.forEach((q, j) => {
        const H = q.v[i] * sc, y1 = zero - acc * sc - H; acc += q.v[i];
        if (H < .6) return;
        const gap = j ? 2 : 0, HH = Math.max(1, H - gap);
        g.append(j === last ? s("path", { d: cap(x0, y1, bw, HH, 5), fill: q.color }) : s("rect", { x: x0, y: y1, width: bw, height: HH, fill: q.color }));
      });
      g.append(s("text", { x: F.X(y), y: zero - sum * sc - 9, "text-anchor": "middle", cls: "v" }, f(sum)));
    } else series.forEach((q, j) => {
      const v = q.v[i], x = x0 + j * (bw + gapX), H = Math.max(1.5, Math.abs(v) * sc);
      g.append(s("path", { d: v < 0 ? cap(x, zero, bw, H, 5, true) : cap(x, zero - H, bw, H, 5), fill: v < 0 && q.neg || q.color }));
      g.append(s("text", { x: x + bw / 2, y: v < 0 ? zero + H + 17 : zero - H - 9, "text-anchor": "middle", cls: "v" }, f(v)));
    });
    const grow = s("g", { cls: "grow", style: `transform-origin:0 ${zero}px;transition-delay:${i * 90}ms` }, g);
    F.svg.append(grow);
    const lines = series.map(q => [f(q.v[i]), series.length > 1 ? q.name : "", series.length > 1 ? q.color : null]).reverse();
    const hit = s("rect", { x: F.X(y) - F.slot / 2, y: 0, width: F.slot, height: F.base, cls: "hit", rx: 10 });
    F.svg.append(hover(hit, head(y), stack || series.length < 2 ? lines.concat(extraLines ? extraLines(i) : []) : lines.reverse().concat(extraLines ? extraLines(i) : []), on => { g.style.filter = on ? "brightness(1.18)" : ""; }));
  });
  axis(F, years, zero); el.append(F.svg);
}
/* lines with a dashed bridge over years the publication does not print */
function lines(el, { years, series, f = v => fmt(v, 1), height = 230, min = 0, max, right = 96, area, ticks }) {
  if (el.clientWidth < 420) right = Math.min(right, 84);
  const F = timeFrame(el, years, height, { left: 30, right, top: 18 });
  const step = (F.W - 30 - right) / (F.n - 1), X = y => 30 + (y - F.y0) * step; F.X = X;
  max = max ?? Math.max(...series.flatMap(q => q.v)) * 1.08;
  const Y = v => F.base - (v - min) / (max - min) * (F.base - F.top);
  (ticks || []).forEach(t => F.svg.append(s("line", { x1: 30, x2: F.W - right + 8, y1: Y(t), y2: Y(t), stroke: "var(--line)" }), s("text", { x: 22, y: Y(t) + 4.5, "text-anchor": "end", cls: "num" }, fmt(t))));
  const wipe = s("g", { cls: "wipe" });
  series.forEach(q => {
    if (area) wipe.append(s("path", { d: `M${years.map((y, i) => X(y) + " " + Y(q.v[i])).join("L")}L${X(years.at(-1))} ${F.base}L${X(years[0])} ${F.base}Z`, fill: q.color, opacity: .14 }));
    for (let i = 1; i < years.length; i++) wipe.append(s("path", { d: `M${X(years[i - 1])} ${Y(q.v[i - 1])}L${X(years[i])} ${Y(q.v[i])}`, stroke: q.color, "stroke-width": 2.5, "stroke-linecap": "round", "stroke-dasharray": years[i] - years[i - 1] > 1 ? "1 7" : null, fill: "none" }));
    years.forEach((y, i) => wipe.append(s("circle", { cx: X(y), cy: Y(q.v[i]), r: 5, fill: q.color, stroke: "#17333f", "stroke-width": 2 })));
  });
  F.svg.append(wipe);
  const ends = series.map(q => ({ q, y: Y(q.v.at(-1)) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 36) ends[i].y = ends[i - 1].y + 36;
  const floor = F.base - (series.some(q => q.name) ? 24 : 4);
  for (let i = ends.length - 1; i >= 0; i--) { const lim = i === ends.length - 1 ? floor : ends[i + 1].y - 34; if (ends[i].y > lim) ends[i].y = lim; }
  ends.forEach(({ q, y }) => F.svg.append(s("text", { x: X(years.at(-1)) + 13, y: y + 1, cls: "v" }, f(q.v.at(-1))), q.name ? s("text", { x: X(years.at(-1)) + 13, y: y + 17 }, q.name) : null || ""));
  series.forEach((q, j) => { // first value, kept clear of its neighbours
    const y = Y(q.v[0]), above = !series.some((o, k) => k !== j && Y(o.v[0]) < y && y - Y(o.v[0]) < 34);
    F.svg.append(s("text", { x: X(years[0]) - 4, y: above ? y - 12 : y + 22, cls: "v" }, f(q.v[0])));
  });
  const cross = s("line", { y1: F.top - 8, y2: F.base, stroke: "var(--axis)", visibility: "hidden" }); F.svg.prepend(cross);
  years.forEach((y, i) => {
    const a = i ? (X(years[i - 1]) + X(y)) / 2 : 0, b = i < years.length - 1 ? (X(y) + X(years[i + 1])) / 2 : X(y) + 14;
    F.svg.append(hover(s("rect", { x: a, y: 0, width: b - a, height: F.base, cls: "hit", rx: 10 }), String(y), series.map(q => [f(q.v[i]), q.name, series.length > 1 ? q.color : null]),
      on => { cross.setAttribute("x1", X(y)); cross.setAttribute("x2", X(y)); cross.setAttribute("visibility", on ? "visible" : "hidden"); }));
  });
  axis(F, years, F.base, 30); el.append(F.svg);
}
function spark(years, v, { w = 84, height = 26, color = C.copper, dot = true } = {}) {
  const pts = years.map((y, i) => [y, v[i]]).filter(p => p[1] != null); if (pts.length < 2) return h("span");
  const a = pts[0][0], b = pts.at(-1)[0], lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1]));
  const X = y => 5 + (y - a) / (b - a) * (w - 10), Y = q => hi === lo ? height / 2 : height - 5 - (q - lo) / (hi - lo) * (height - 10);
  return s("svg", { viewBox: `0 0 ${w} ${height}`, width: w, height, "aria-hidden": "true" },
    s("path", { d: "M" + pts.map(p => X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join("L"), fill: "none", stroke: color, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }),
    dot ? s("circle", { cx: X(b), cy: Y(pts.at(-1)[1]), r: 3.5, fill: color }) : "");
}

/* ---------- horizontal bars, with values below zero to the left ---------- */
function bars(el, items, { f, lab = 170, color = C.sea, tipFor, min, max }) {
  let box = $(".hb", el);
  const vals = items.map(d => d.v), hi = max ?? Math.max(0, ...vals), lo = min ?? Math.min(0, ...vals);
  const W = Math.max(120, el.clientWidth - (innerWidth <= 640 ? 114 : lab + 14)), pad = Math.max(...items.map(d => f(d.v).length)) * 7.6 + 14;
  const neg = lo < 0 ? pad : 0, unit = (W - pad - neg) / (hi - lo || 1), zero = neg - lo * unit;
  if (!box || box.childElementCount !== items.length) {
    box && box.remove();
    box = h("div", { cls: "hb", style: { "--lab": lab + "px" } }, items.map(() => h("div", { cls: "row" }, h("span", { cls: "lab" }), h("div", { cls: "trk" }, h("i", { cls: "bar-f sheen" }), h("span", { cls: "val" }), h("i", { cls: "zero" })))));
    el.append(box);
  }
  items.forEach((d, i) => {
    let row = box.children[i];
    if (row._name !== d.name) { const c = row.cloneNode(true); row.replaceWith(c); row = c; row._name = d.name; } // drop old listeners
    else { const c = row.cloneNode(true); row.replaceWith(c); row = c; row._name = d.name; }
    const bar = $(".bar-f", row), val = $(".val", row), w = Math.max(2, Math.abs(d.v) * unit);
    $(".lab", row).textContent = d.name; val.textContent = f(d.v); $(".zero", row).style.left = zero + "px";
    row.offsetWidth; // let the bar animate from where it was
    bar.classList.toggle("neg", d.v < 0); bar.style.backgroundColor = d.color || color;
    bar.style.left = (d.v < 0 ? zero - w : zero) + "px"; bar.style.width = w + "px";
    val.style.left = d.v < 0 ? zero - w + "px" : zero + w + "px"; val.style.transform = d.v < 0 ? "translate(-100%,-50%)" : "";
    hover(row, d.name, tipFor ? tipFor(d) : [[f(d.v)]]);
  });
}
function dumbbell(el, items, { f, min, max, lab, a, b, rail = true }) {
  const X = v => (v - min) / (max - min) * 100 + "%";
  el.append(legend([[a.name, a.color], [b.name, b.color]]), h("div", { cls: "db", style: lab ? { "--lab": lab + "px" } : {} }, items.map(d => {
    const flip = d.b < d.a;
    return hover(h("div", { cls: "row" }, h("span", { cls: "lab" }, d.name), h("div", { cls: "trk" }, rail ? h("i", { cls: "rail" }) : null,
      h("i", { cls: "link", style: { left: X(Math.min(d.a, d.b)), width: `calc(${X(Math.max(d.a, d.b))} - ${X(Math.min(d.a, d.b))})` } }),
      h("i", { cls: "dot", style: { left: X(d.a), background: a.color } }), h("i", { cls: "dot", style: { left: X(d.b), background: b.color } }),
      h("span", { cls: "n", style: { left: X(d.a), "margin-left": flip ? "33px" : "-33px" } }, f(d.a)), h("span", { cls: "n", style: { left: X(d.b), "margin-left": flip ? "-33px" : "33px" } }, f(d.b)))),
      d.name, [[f(d.a), a.name, a.color], [f(d.b), b.name, b.color]]);
  })));
}

/* ---------- the charts ---------- */
const charts = {}, state = {};
const natural = V(8, "Live births").map((b, i) => b - V(8, "Deaths")[i]), migration = V(7, "Net migration");

charts.map = (el, card, first) => {
  const names = ["Lefkosia", "Lemesos", "Larnaka", "Pafos", "Ammochostos"], pop = n => V(6, n, "Population by district");
  state.map ??= 3;
  if (first) seg($(".ctl", card), "Year", Y4.map((y, i) => [i, String(y)]), 3, v => { state.map = v; draw(); });
  const small = el.clientWidth < 560, k = small ? 1.5 : 1, side = { Lefkosia: [0, -1], Lemesos: [0, 1], Larnaka: [1, .35], Pafos: [0, 1], Ammochostos: [1, -.1] };
  const svg = s("svg", { viewBox: small ? "-30 -20 1070 700" : "-30 -30 1070 690", role: "group", "aria-label": "Map of Cyprus with residents by district" },
    s("defs", {}, s("linearGradient", { id: "cu", x1: 0, y1: 0, x2: .5, y2: 1 }, s("stop", { offset: 0, "stop-color": "#f0a066" }), s("stop", { offset: .55, "stop-color": "#d06a28" }), s("stop", { offset: 1, "stop-color": "#97410f" })),
      s("radialGradient", { id: "bub", cx: .35, cy: .25, r: .9 }, s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": .62 }), s("stop", { offset: .5, "stop-color": "#fff", "stop-opacity": .2 }), s("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": .36 }))),
    GEO.rings.slice(0, 4).map((d, i) => s("path", { d, fill: "#8fd4f0", "fill-opacity": .055, stroke: "#bfe6f5", "stroke-opacity": .3 - i * .06, "stroke-width": 1.4 })),
    s("path", { d: GEO.land, fill: "url(#cu)", stroke: "#ffd9bb", "stroke-opacity": .75, "stroke-width": 2, "stroke-linejoin": "round" }));
  const parts = names.map(n => {
    const [x, y] = GEO.at[n], c = s("circle", { cx: x, cy: y, fill: "url(#bub)", stroke: "#fff", "stroke-opacity": .75, "stroke-width": 1.5, style: "transition:r .7s cubic-bezier(.2,.8,.2,1)" });
    const a = s("text", { style: `font-size:${19 * k}px;fill:#fff;font-weight:600;paint-order:stroke;stroke:#06161f;stroke-opacity:.6;stroke-width:${5 * k}px;stroke-linejoin:round` }), b = s("tspan"), t = s("tspan");
    a.append(b, t); const g = s("g", { cls: "hit", style: "fill:initial" }, c, a); svg.append(g); return { n, x, y, c, a, b, t, g };
  });
  function draw() {
    const i = state.map;
    parts.forEach(p => {
      const v = pop(p.n)[i], r = Math.sqrt(v) * 2.75 * (small ? 1.12 : 1), [dx, dy] = side[p.n], L = 21 * k;
      p.c.setAttribute("r", r); p.b.textContent = p.n; p.t.textContent = fmt(v * 1000);
      const tx = p.x + (dx ? r + 10 : 0), ty = p.y + (dx ? dy * 20 : dy < 0 ? -r - 12 - L : r + 8 + L * .8);
      for (const q of [p.b, p.t]) q.setAttribute("x", tx); p.b.setAttribute("y", ty); p.t.setAttribute("y", ty + L);
      p.a.setAttribute("text-anchor", dx ? "start" : "middle");
      const g = p.g.cloneNode(true); p.g.replaceWith(g); p.g = g; p.c = $("circle", g); p.a = $("text", g); [p.b, p.t] = $$("tspan", g);
      hover(g, `${p.n} district, ${Y4[i]}`, [[fmt(v * 1000), "residents"], [fmt(V(6, p.n, "Households by district")[i] * 1000), "households"], ...(i ? [[signed((v / pop(p.n)[0] - 1) * 100, 1) + "%", "residents since 2020"]] : [])], on => p.c.setAttribute("stroke-width", on ? 4 : 1.5));
    });
  }
  draw(); el.append(svg);
};
charts.growth = el => {
  const S = [{ name: "Births minus deaths", color: C.sea, v: natural }, { name: "Net migration", color: C.copper, v: migration }];
  el.append(legend(S.map(q => [q.name, q.color])));
  columns(el, { years: Y4, series: S, stack: true, height: 270, extraLines: i => [[pct(migration[i] / (migration[i] + natural[i]) * 100, 0), "of growth from migration"]] });
};
charts.births = el => lines(el, { years: Y4, height: 270, f: v => fmt(v), min: 5000, max: 10800, right: 76, series: [{ name: "Births", color: C.sea, v: V(8, "Live births") }, { name: "Deaths", color: C.copper, v: V(8, "Deaths") }] });
charts.ages = el => lines(el, { years: Y4, f: v => pct(v), min: 13, max: 20, right: 100, series: [{ name: "65 and over", color: C.copper, v: V(6, "65 years and over") }, { name: "Under 15", color: C.sea, v: V(6, "0-14 years") }] });
charts.lifeexp = el => dumbbell(el, [["Women", extra.life.women], ["Men", extra.life.men]].map(([name, v]) => ({ name, a: v[0], b: v[1] })), { f: v => fmt(v, 1), min: 75, max: 87, lab: 70, a: { name: "2005", color: C.mute }, b: { name: "2025 (provisional)", color: C.copper } });

charts.race = (el, card, first) => {
  const gva = rows.filter(r => r.p === 16 && r.group === "Gross value added by activity"), tot = gva.at(-1).v, secs = gva.slice(0, -1), N = 10;
  const RH = innerWidth <= 640 ? 48 : 46, rank = i => [...secs].sort((a, b) => b.v[i] - a.v[i]).map(r => r.label);
  const box = h("div", { cls: "race", style: { height: N * RH + "px" } }), max = Math.max(...secs.flatMap(r => r.v));
  const els = secs.filter(r => Y4.some((_, i) => rank(i).indexOf(r.label) < N)).map(r => {
    const hot = r.label === "Information and communication", row = h("div", { cls: "row" + (hot ? " hot" : "") }, h("span", { cls: "rk" }), h("span", { cls: "lab" }, r.label), h("div", { cls: "trk" }, h("i", { cls: "bar-f sheen", style: { "background-color": hot ? C.copper : "#4d7f99" } }), h("span", { cls: "val" })));
    box.append(row); return { r, row };
  });
  state.race ??= calm ? 3 : 0;
  const draw = () => {
    const i = state.race, order = rank(i);
    els.forEach(({ r, row }) => {
      const k = order.indexOf(r.label), w = r.v[i] / max * 100, out = k >= N;
      row.style.transform = `translateY(${Math.min(k, N) * RH}px)`; row.style.opacity = out ? 0 : 1; row.setAttribute("aria-hidden", String(out));
      $(".rk", row).textContent = k + 1; $(".bar-f", row).style.width = w + "%"; const val = $(".val", row); val.textContent = fmt(r.v[i]); val.style.left = w + "%";
    });
  };
  els.forEach(({ r, row }) => { const show = ev => showTip(ev, r.label, Y4.map((y, i) => [`€${fmt(r.v[i])} mn`, `${y}, ${pct(r.v[i] / tot[i] * 100)} of value added`])); row.addEventListener("pointermove", show); row.addEventListener("pointerdown", show); row.addEventListener("pointerleave", hideTip); });
  el.append(box); draw(); charts.race.draw = draw;
  if (first) {
    const ctl = $(".ctl", card); let timer;
    const stop = () => clearInterval(timer), set = seg(ctl, "Year", Y4.map((y, i) => [i, String(y)]), state.race, v => { stop(); state.race = v; charts.race.draw(); });
    const go = i => { state.race = i; set(i); charts.race.draw(); };
    const play = () => { stop(); go(0); timer = setInterval(() => { go(state.race + 1); if (state.race >= 3) stop(); }, 1700); };
    ctl.prepend(h("button", { cls: "btn", type: "button", onclick: play }, s("svg", { viewBox: "0 0 12 12", "aria-hidden": "true" }, s("path", { d: "M2 1l9 5-9 5z", fill: "currentColor" })), "Play"));
    if (!calm) card._seen = play;
  }
};
charts.realgdp = el => columns(el, { years: Y4, height: 180, f: v => pct(v), series: [{ name: "", color: C.sea, v: V(16, "GDP growth in real terms") }] });
charts.gni = el => columns(el, { years: Y4, height: 170, series: [{ name: "", color: C.sea, v: V(17, "GNI per person") }] });
charts.jobsoutput = el => {
  const gva = rows.filter(r => r.p === 16 && r.group === "Gross value added by activity"), tot = gva.at(-1).v[3];
  const all = gva.slice(0, -1).map(r => ({ name: r.label, a: V(14, r.label)[3], b: r.v[3] / tot * 100 })).sort((x, y) => (y.b - y.a) - (x.b - x.a));
  dumbbell(el, [...all.slice(0, 4), ...all.slice(-4)], { f: v => pct(v), min: 0, max: 16, a: { name: "Share of employed people", color: C.sea }, b: { name: "Share of value added", color: C.copper } });
};
charts.debt = (el, card, first) => {
  state.debt ??= "pct"; if (first) seg($(".ctl", card), "Measure", [["pct", "% of GDP"], ["eur", "€ billion"]], "pct", v => { state.debt = v; render(card); });
  const p = state.debt === "pct";
  lines(el, { years: Y4, height: 290, min: 0, max: p ? 125 : 28, ticks: p ? [0, 50, 100] : [0, 10, 20], f: v => p ? pct(v) : "€" + fmt(v, 1) + " bn", right: 84, area: true, series: [{ name: "", color: C.copper, v: p ? V(18, "Gross debt as % of GDP") : V(18, "Gross debt").map(v => v / 1000) }] });
};
charts.balance = el => { const b = V(18, "Fiscal balance"); columns(el, { years: Y4, height: 330, f: v => pct(v), series: [{ name: "", color: C.lagoon, neg: C.copper, v: V(18, "Fiscal balance as % of GDP") }], extraLines: i => [["€" + fmt(Math.abs(b[i])) + " mn", b[i] < 0 ? "deficit" : "surplus"]] }); };
charts.unemp = el => lines(el, { years: Y4, height: 300, f: v => pct(v), min: 0, max: 20, ticks: [0, 10, 20], right: 122, series: [{ name: "Age 15-24", color: C.copper, v: V(15, "Young people (15-24)") }, { name: "Everyone", color: C.sea, v: V(15, "Unemployment rate") }, { name: "Long-term", color: C.lagoon, v: V(15, "Long-term unemployment") }] });
charts.nationality = el => {
  const P = [["Cypriots", C.sea, "Cypriots"], ["Other EU nationals", "#c4632a", "EU nationals"], ["Others", "#0f8a70", "Others"]], v = P.map(p => V(14, p[2], "Employed people by nationality"));
  el.append(legend(P), h("div", { cls: "sb" }, Y4.map((y, i) => hover(h("div", { cls: "row" }, h("span", {}, String(y)), h("div", { cls: "parts" }, P.map((p, j) => h("span", { style: { flex: `${v[j][i]} 0 0`, background: j ? p[1] : "#2478bd" } }, el.clientWidth * v[j][i] / 100 > 52 ? pct(v[j][i]) : "")))), String(y), P.map((p, j) => [pct(v[j][i]), p[0], p[1]])))));
};
charts.pay = el => { const S = [{ name: "In money terms", color: C.mute, v: V(15, "In money terms") }, { name: "In real terms, after inflation", color: C.copper, v: V(15, "In real terms") }]; el.append(legend(S.map(q => [q.name, q.color]))); columns(el, { years: Y4, height: 220, f: v => fmt(v, 1), series: S, maxW: 30 }); };

charts.cpi = (el, card, first) => {
  state.cpi ??= 0; if (first) seg($(".ctl", card), "Compare with", [[0, "Since 2020"], [2, "Since 2024"]], 0, v => { state.cpi = v; render(card, true); });
  const it = rows.filter(r => r.p === 20 && r.group === "Consumer price index" && r.label !== "Rate of inflation").map(r => ({ name: r.label, v: (r.v[3] / r.v[state.cpi] - 1) * 100, color: r.label === "All items" ? "#dfe9ec" : C.copper }));
  it.sort((a, b) => b.v - a.v); bars(el, it, { f: v => signed(v, 1) + "%", lab: 262, tipFor: d => { const v = V(20, d.name, "Consumer price index"); return Y4.map((y, i) => [fmt(v[i], 1), `${y} index`]); } });
};
charts.inflation = el => columns(el, { years: Y4, height: 180, f: v => pct(v), series: [{ name: "", color: C.sand, v: V(20, "Rate of inflation") }] });
charts.hardship = el => {
  const M = [["Behind on housing costs or bills", V(9, "In arrears with mortgage, rent, bills or hire purchase"), "%", C.lagoon], ["At risk of poverty or social exclusion", V(9, "Total", "At risk of poverty or social exclusion (AROPE)"), "%", C.lagoon], ["Gini coefficient", V(9, "Gini coefficient"), "", C.copper]];
  el.append(h("div", { cls: "mini" }, M.map(([n, v, u, c]) => hover(h("div", {}, h("b", {}, fmt(v[3], 1) + u), h("p", {}, `${n}. It was ${fmt(v[0], 1)}${u} in 2020`), spark(Y4, v, { w: 120, height: 44, color: c })), n, Y4.map((y, i) => [fmt(v[i], 1) + u, String(y)])))));
};

charts.tourism = (el, card, first) => {
  state.tour ??= "n"; if (first) seg($(".ctl", card), "Measure", [["n", "Arrivals"], ["e", "Revenue"], ["p", "Per tourist"]], "n", v => { state.tour = v; render(card); });
  const n = V(31, "All tourist arrivals"), e = V(31, "Revenue from tourism"), k = state.tour;
  $(".dyn", card).textContent = { n: "Tourist arrivals, million", e: "Revenue from tourism, € billion", p: "Revenue divided by arrivals, €. Calculated for this page" }[k];
  columns(el, { years: Y4, height: 330, f: v => k === "n" ? fmt(v, 2) + "m" : k === "e" ? "€" + fmt(v, 2) + "bn" : "€" + fmt(v), series: [{ name: "", color: C.copper, v: k === "n" ? n.map(v => v / 1000) : k === "e" ? e.map(v => v / 1000) : e.map((v, i) => v * 1000 / n[i]) }] });
};
charts.origins = (el, card, first) => {
  state.orig ??= "3"; if (first) seg($(".ctl", card), "Show", [["0", "2020"], ["1", "2023"], ["2", "2024"], ["3", "2025"], ["c", "vs 2023"]], "3", v => { state.orig = v; render(card, true); });
  const k = state.orig, all = V(31, "All tourist arrivals"), rs = rows.filter(r => r.p === 31 && r.group === "Tourist arrivals" && r.label !== "All tourist arrivals");
  const it = rs.map(r => ({ name: r.label.replace(" (incl. Liechtenstein)", ""), r, v: k === "c" ? (r.v[3] / r.v[1] - 1) * 100 : r.v[+k] })).sort((a, b) => b.v - a.v);
  $(".dyn", card).textContent = k === "c" ? "Change in arrivals, 2023 to 2025, %. Calculated for this page" : `Tourist arrivals in ${Y4[+k]}, thousand. Main countries only`;
  bars(el, it, { lab: 124, f: v => k === "c" ? signed(v, 0) + "%" : fmt(v, 1), tipFor: d => d.r.v.map((v, i) => [fmt(v, 1) + "k", `${Y4[i]}, ${pct(v / all[i] * 100)} of arrivals`]) });
};
charts.bop = (el, card, first) => {
  state.bop ??= 3; if (first) seg($(".ctl", card), "Year", Y4.map((y, i) => [i, String(y)]), 3, v => { state.bop = v; render(card, true); });
  const it = [["Goods", "Goods"], ["Services", "Services"], ["Income from work and investment", "Primary income"], ["Transfers", "Secondary income"], ["Current account", "Current account"]].map(([name, k]) => { const v = V(19, k); return { name, v: v[state.bop] / 1000, all: v, color: k === "Current account" ? "#dfe9ec" : v[state.bop] < 0 ? C.copper : C.sea }; });
  bars(el, it, { lab: 132, f: v => signed(v, 1), min: -7.4, max: 10.1, tipFor: d => d.all.map((v, i) => [`€${fmt(v)} mn`.replace("€−", "−€"), String(Y4[i])]) });
};
charts.partners = (el, card, first) => {
  state.pk ??= "im"; state.py ??= 3;
  if (first) { const c = $(".ctl", card); seg(c, "Flow", [["im", "Imports"], ["ex", "Exports"], ["ba", "Balance"]], "im", v => { state.pk = v; render(card, true); }); seg(c, "Year", Y4.map((y, i) => [i, String(y)]), 3, v => { state.py = v; render(card, true); }); }
  const k = state.pk, i = state.py, skip = /^(Total|EU countries|Non-EU|Countries and|Stores)/, val = (t, j) => k === "ba" ? t.ex[j] - t.im[j] : t[k][j];
  const it = Object.entries(trade).filter(([n]) => !skip.test(n)).map(([name, t]) => ({ name: name.replace(" SAR, China", ""), t, v: val(t, i) })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 10).sort((a, b) => b.v - a.v);
  $(".dyn", card).textContent = { im: "Goods bought from", ex: "Goods sold to", ba: "Exports minus imports, largest gaps with" }[k] + ` the ten main partners in ${Y4[i]}, € million`;
  bars(el, it.map(d => ({ ...d, color: k === "ba" ? (d.v < 0 ? C.copper : C.sea) : k === "im" ? C.copper : C.sea })), { lab: 124, f: v => k === "ba" ? signed(v) : fmt(v), tipFor: d => [[`€${fmt(d.t.im[i], 1)} mn`, "imports"], [`€${fmt(d.t.ex[i], 1)} mn`, "exports"], [pct((k === "ex" ? d.t.ex[i] / trade.Total.ex[i] : d.t.im[i] / trade.Total.im[i]) * 100), `of all ${k === "ex" ? "exports" : "imports"}`]] });
};
charts.power = (el, card, first) => {
  state.pow ??= "gwh"; if (first) seg($(".ctl", card), "Measure", [["gwh", "Amount"], ["pct", "Share"]], "gwh", v => { state.pow = v; render(card); });
  const raw = [["Oil and other conventional fuels", "From conventional fuels", C.mute], ["Solar", "Solar photovoltaic", C.sand], ["Wind", "Wind", C.sea], ["Biomass", "Biomass", C.lagoon]].map(([name, k, color]) => ({ name, color, v: V(28, k) }));
  raw[0].name = "Conventional fuels";
  const tot = Y4.map((_, i) => raw.reduce((a, q) => a + q.v[i], 0)), p = state.pow === "pct";
  $(".dyn", card).textContent = p ? "Share of electricity produced, %" : "Electricity produced, GWh";
  const S = raw.map(q => ({ ...q, v: q.v.map((v, i) => p ? v / tot[i] * 100 : v / 1000) }));
  el.append(legend(S.map(q => [q.name, q.color])));
  if (p) el.append(h("div", { cls: "sb" }, Y4.map((y, i) => hover(h("div", { cls: "row" }, h("span", {}, String(y)), h("div", { cls: "parts" }, S.map((q, j) => h("span", { style: { flex: `${q.v[i]} 0 0`, background: j ? q.color : "#4f6d7a", color: j === 1 ? "#0b0b0b" : "#fff" } }, el.clientWidth * q.v[i] / 100 > 56 ? pct(q.v[i]) : "")))), String(y), S.map(q => [pct(q.v[i]), q.name, q.color])))));
  else columns(el, { years: Y4, series: S, stack: true, height: 290, extraLines: i => [[pct((1 - raw[0].v[i] / tot[i]) * 100), "renewable"]] });
};
charts.kwh = el => columns(el, { years: Y4, height: 320, f: v => fmt(v, 1), series: [{ name: "", color: C.sand, v: V(28, "Average price of electricity") }] });
charts.water = el => { const W = [["Groundwater", "Fresh ground water abstraction", "#7f9aa6"], ["Surface water", "Fresh surface water abstraction", C.lagoon], ["Desalinated", "Desalinated water", C.sea]].map(([name, k, color]) => ({ name, color, v: V(29, k) })); el.append(legend(W.map(q => [q.name, q.color]))); columns(el, { years: [2020, 2022, 2023, 2024], series: W, stack: true, height: 290, f: v => fmt(v, 1) }); };
charts.temp = (el, card, first) => {
  state.temp ??= "island";
  if (first) $(".ctl", card).append(h("label", { cls: "pick", style: { width: "min(280px,100%)" } }, h("span", {}, "Weather station"), h("select", { onchange: e => { state.temp = e.target.value; render(card); } }, h("option", { value: "island" }, "Average of 21 stations"), Object.keys(temp).map(n => h("option", { value: n }, n)))));
  const isl = state.temp === "island", t = isl ? island : temp[state.temp], M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  $(".dyn", card).textContent = "Average daily low to high in each month, °C" + (isl ? "" : ". Long-term normals are published for the 21-station average only");
  el.append(legend(isl ? [["2025", C.copper], ["Normal, 1961 to 2010", "rgba(190,220,232,.42)"]] : [["2025", C.copper]]));
  const H = 290, W = Math.max(260, el.clientWidth), L = 28, slot = (W - L) / 12, lo = -4, hi = 42, Y = v => 10 + (hi - v) / (hi - lo) * (H - 40), X = i => L + slot * (i + .5);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, height: H, role: "group" });
  [0, 10, 20, 30, 40].forEach(v => svg.append(s("line", { x1: L, x2: W, y1: Y(v), y2: Y(v), stroke: v ? "var(--line)" : "var(--axis)" }), s("text", { x: L - 8, y: Y(v) + 4, "text-anchor": "end", cls: "num" }, String(v))));
  const g = s("g", { cls: "wipe" }); svg.append(g);
  M.forEach((m, i) => {
    const wide = Math.min(26, slot * .84), thin = Math.min(11, slot * .42);
    if (isl) g.append(s("rect", { x: X(i) - wide / 2, width: wide, y: Y(t.maxN[i]), height: Y(t.minN[i]) - Y(t.maxN[i]), rx: 5, fill: "#bedce8", opacity: .34 }));
    const b = s("rect", { x: X(i) - thin / 2, width: thin, y: Y(t.max[i]), height: Y(t.min[i]) - Y(t.max[i]), rx: thin / 2, fill: C.copper }); g.append(b);
    svg.append(s("text", { x: X(i), y: H - 6, "text-anchor": "middle" }, slot < 34 ? m[0] : m));
    const d = (a, n) => ` (${signed(a - n, 1)} on normal)`;
    svg.append(hover(s("rect", { x: X(i) - slot / 2, y: 0, width: slot, height: H - 26, cls: "hit", rx: 8 }), m + " 2025", [[fmt(t.max[i], 1) + "°", "average high" + (isl ? d(t.max[i], t.maxN[i]) : "")], [fmt(t.min[i], 1) + "°", "average low" + (isl ? d(t.min[i], t.minN[i]) : "")]], on => { b.style.filter = on ? "brightness(1.25)" : ""; }));
  });
  el.append(svg);
};

/* ---------- drawing, resizing, revealing ---------- */
const widths = new WeakMap();
function render(card, keep) {
  const el = $(".plot", card), first = !widths.has(card); widths.set(card, el.clientWidth);
  if (!keep) el.replaceChildren();
  charts[card.dataset.chart](el, card, first);
}
const cards = $$("[data-chart]").filter(c => charts[c.dataset.chart]);
cards.forEach(c => { if (!calm) c.classList.add("anim"); render(c); });
$$(".card>footer[data-p]").forEach(f => {
  const ps = f.dataset.p.split(",");
  f.append("Source: CYSTAT, ", ...ps.flatMap((p, i) => [i ? " and " : "", h("a", { href: `${PDF}#page=${+p + 2}` }, "p. " + p)]), f.dataset.note ? ". " + f.dataset.note + "." : "");
});
const reveal = c => { c.classList.remove("anim"); if (c._seen) { c._seen(); c._seen = null; } };
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); reveal(e.target); } }), { threshold: .25 });
cards.forEach(c => io.observe(c));
let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => cards.forEach(c => { if ($(".plot", c).clientWidth !== widths.get(c)) render(c); }), 120); });

/* ---------- headline tiles ---------- */
[["#economy", "€" + fmt(V(16, "GDP at current prices")[3] / 1000, 1) + " bn", "GDP, up from €" + fmt(V(16, "GDP at current prices")[0] / 1000, 1) + " bn", V(16, "GDP at current prices")],
 ["#debt", pct(V(18, "Gross debt as % of GDP")[3]), "Public debt to GDP, down from " + pct(V(18, "Gross debt as % of GDP")[0]), V(18, "Gross debt as % of GDP")],
 ["#work", pct(V(15, "Unemployment rate")[3]), "Unemployment, down from " + pct(V(15, "Unemployment rate")[0]), V(15, "Unemployment rate")],
 ["#prices", pct(V(20, "Rate of inflation")[3]), "Inflation, down from " + pct(V(20, "Rate of inflation")[1]) + " in 2023", V(20, "Rate of inflation")],
 ["#visitors", fmt(V(31, "All tourist arrivals")[3] / 1000, 2) + " m", "Tourists, up from " + fmt(V(31, "All tourist arrivals")[1] / 1000, 2) + " m in 2023", V(31, "All tourist arrivals")]]
.forEach(([href, v, t, d]) => $("#kpis").append(h("a", { cls: "kpi glass", href }, h("b", {}, v), spark(Y4, d, { w: 110, height: 30 }), h("span", {}, t))));

/* ---------- daily life ---------- */
const minis = [];
function trail(el, years, names, v, color) { // small area line, first and last period named
  const pts = years.map((y, i) => [y, v[i], names[i]]).filter(p => p[1] != null), W = Math.max(120, el.clientWidth), H = 84, base = 60;
  const a = pts[0][0], b = pts.at(-1)[0], lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1]));
  const X = y => 6 + (y - a) / (b - a) * (W - 12), Y = q => 8 + (hi - q) / (hi - lo) * 38, P = pts.map(p => [X(p[0]), Y(p[1])]);
  el.replaceChildren(s("svg", { viewBox: `0 0 ${W} ${H}`, height: H, "aria-hidden": "true" },
    s("path", { d: `M${P.map(p => p.join(" ")).join("L")}L${P.at(-1)[0]} ${base}L${P[0][0]} ${base}Z`, fill: color, opacity: .16 }), s("line", { x1: 0, x2: W, y1: base, y2: base, stroke: "var(--line)" }),
    P.slice(1).map((p, i) => s("path", { d: `M${P[i].join(" ")}L${p.join(" ")}`, stroke: color, "stroke-width": 2.5, "stroke-linecap": "round", "stroke-dasharray": pts[i + 1][0] - pts[i][0] > 1 ? "1 6" : null })),
    P.map((p, i) => s("circle", { cx: p[0], cy: p[1], r: i === P.length - 1 ? 5 : 3, fill: color })),
    s("text", { x: 0, y: H - 6, cls: "num" }, pts[0][2]), s("text", { x: W, y: H - 6, "text-anchor": "end", cls: "num" }, pts.at(-1)[2])));
}
addEventListener("resize", () => { clearTimeout(minis.t); minis.t = setTimeout(() => minis.forEach(d => d()), 140); });
const flock = V(25, "Sheep and lambs")[3] + V(25, "Goats and kids")[3];
[{ wide: 1, v: pct(V(36, "With download speed of 100 Mbit/s or more")[3]), t: "of homes have internet of 100 Mbit/s or faster. In 2020 it was one home in 200.", r: get(36, "With download speed of 100 Mbit/s or more"), c: C.copper },
 { v: fmt(V(27, "Dwelling units permitted")[3]), t: "homes got a building permit in 2025, 43% more than in 2024.", r: get(27, "Dwelling units permitted"), c: C.lagoon },
 { v: "2 for every 3", t: `people: the number of passenger cars. There are ${fmt(V(30, "Passenger cars (saloon)")[3])} on the register.`, r: get(30, "Passenger cars (saloon)"), c: C.sea },
 { v: fmt(V(11, "Doctor")[3]), t: "people per doctor in 2024, down from 208 in 2021.", r: get(11, "Doctor"), c: C.lagoon },
 { v: fmt(V(12, "Primary", "Pupils per teacher")[3], 1), t: "pupils per primary school teacher in 2024/25, down from 12.2 four years earlier.", r: get(12, "Primary", "Pupils per teacher"), c: C.sea },
 { wide: 1, v: pct(V(36, "Using AI technologies")[3]), t: "of businesses with ten or more staff used AI in 2025, twice the share of 2023.", r: get(36, "Using AI technologies"), c: C.copper },
 { v: pct(V(32, "R&D as % of GDP")[3], 2), t: "of GDP went to research and development in 2024. Spending rose, but GDP rose faster: in 2020 it was 0.83%.", r: get(32, "R&D as % of GDP"), c: C.sand },
 { v: fmt(V(10, "Prison population on 1 September")[3]), t: "people were in prison on 1 September 2025, up from 632 in 2020.", r: get(10, "Prison population on 1 September"), c: C.copper },
 { wide: 1, v: "6 for every 10", t: `people: the sheep and goats. The flock was ${fmt(flock * 1000)} strong in 2025, and growing.`, r: { ...get(25, "Sheep and lambs"), v: V(25, "Sheep and lambs").map((x, i) => x + V(25, "Goats and kids")[i]), label: "Sheep and goats" }, c: C.sand }]
.forEach(d => {
  const years = d.r.years.map(y => +y.slice(0, 4)), card = h("div", { cls: "glass card" + (d.wide ? " wide" : "") }, h("b", {}, d.v), h("p", {}, d.t), h("div", { cls: "plot" }), h("footer", {}, "Source: CYSTAT, ", h("a", { href: `${PDF}#page=${d.r.p + 2}` }, "p. " + d.r.p)));
  hover($(".plot", card), d.r.label, d.r.v.map((v, i) => v == null ? null : [fmt(v, d.r.dec) + (d.r.unit.startsWith("%") ? "%" : ""), d.r.years[i]]).filter(Boolean));
  $("#bento").append(card); const el = $(".plot", card), draw = () => trail(el, years, d.r.years, d.r.v, d.c); draw(); minis.push(draw);
});

/* ---------- EU ---------- */
const EUM = [["growth", "Population growth", "Change during 2025, per 1,000 people", 1, "", 38], ["emp", "Employment rate", "Ages 20 to 64, 2025", 1, "%", 40], ["unemp", "Unemployment rate", "Ages 15 and over, 2025", 1, "%", 40], ["prod", "Productivity", "Output per worker, EU = 100, 2025 provisional", 1, "", 40], ["youth", "Finished upper secondary school", "Ages 20 to 24, 2025", 1, "%", 39], ["lifelong", "Adults in learning", "Ages 25 to 64, 2025", 1, "%", 39], ["eduspend", "Public spending on education", "Share of GDP, 2023", 1, "%", 39], ["net", "Regular internet users", "Individuals, 2025", 1, "%", 41]];
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const members = Object.keys(eu).filter(c => c !== "EU-27");
const eur = { k: "growth", b: "Greece" };
{
  EUM[0][2] = "Change from 2024 to 2025 per 1,000 people";
  const side = $(".eu-side"), main = $(".eu-main"), list = h("div", { cls: "eu-list" });
  const sel = h("select", { onchange: e => { eur.b = e.target.value; draw(); } }, members.filter(c => c !== "Cyprus").map(c => h("option", { value: c }, c)));
  side.append(h("label", { cls: "pick" }, h("span", {}, "Compare Cyprus with"), sel), list);
  const title = h("h3"), sub = h("p"), plot = h("div"); main.append(title, sub, plot);
  const place = (k, c) => { const v = eu[c][k], xs = members.map(m => eu[m][k]).filter(x => x != null); if (v == null) return ""; const up = xs.filter(x => x > v).length + 1, dn = xs.filter(x => x < v).length + 1; return up <= dn ? (up === 1 ? "highest" : nth(up) + " highest") : (dn === 1 ? "lowest" : nth(dn) + " lowest"); };
  function draw() {
    sel.value = eur.b;
    list.replaceChildren(...EUM.map(([k, t, , d, u]) => h("button", { type: "button", "aria-pressed": String(k === eur.k), onclick: () => { eur.k = k; draw(); if (innerWidth <= 1000) main.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" }); } },
      h("span", { cls: "t" }, t), h("span", { cls: "n" }, fmt(eu.Cyprus[k], d) + u), h("span", { cls: "s" }, "Cyprus is " + place(k, "Cyprus")), h("span", { cls: "s" }, `${eur.b} ${fmt(eu[eur.b][k], d)}${eu[eur.b][k] == null ? "" : u}`))));
    const [k, t, sb, d, u, p] = EUM.find(m => m[0] === eur.k), it = Object.entries(eu).filter(([, v]) => v[k] != null).map(([name, v]) => ({ name: name === "EU-27" ? "EU average" : name, v: v[k] })).sort((a, b) => b.v - a.v);
    title.textContent = t; sub.replaceChildren(sb + ". Source: Eurostat, in CYSTAT ", h("a", { href: `${PDF}#page=${p + 2}` }, "p. " + p));
    const rowEls = () => $$(".row", plot);
    bars(plot, it.map(x => ({ ...x, color: x.name === "Cyprus" ? C.copper : x.name === eur.b ? C.sea : x.name === "EU average" ? "#dfe9ec" : "#4d7383" })), { lab: 104, f: v => fmt(v, d) + u, tipFor: x => [[fmt(x.v, d) + u, x.name === "EU average" ? "" : place(k, x.name) + " in the EU"]] });
    rowEls().forEach((r, i) => { const n = it[i].name; r.classList.toggle("on", n === "Cyprus" || n === eur.b); r.setAttribute("role", "button"); const pick = () => { if (n !== "Cyprus" && n !== "EU average") { eur.b = n; hideTip(); draw(); } }; r.addEventListener("click", pick); r.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } }); });
    widths.set(plot, plot.clientWidth);
  }
  draw(); addEventListener("resize", () => setTimeout(() => { if (plot.clientWidth !== widths.get(plot)) draw(); }, 160));
}

/* ---------- all the tables ---------- */
{
  const q = $("#q"), theme = $("#theme"), out = $("#tables"), count = $("#count"), LIMIT = 60; let all = false;
  const themes = [...new Set(rows.map(r => r.theme))]; theme.append(h("option", { value: "" }, "All themes"), ...themes.map(t => h("option", { value: t }, t))); theme.value = "People";
  const flagText = { p: "provisional", r: "revised", "p,r": "provisional, revised", conf: "confidential" };
  const words = r => (r.theme + " " + r.group + " " + r.label + " " + r.unit).toLowerCase();
  const find = () => { const t = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean); return rows.filter(r => (!theme.value || r.theme === theme.value) && t.every(w => words(r).includes(w))); };
  function draw() {
    const hit = find(), show = all ? hit : hit.slice(0, LIMIT), groups = [];
    show.forEach(r => { const g = groups.at(-1); g && g.k === r.theme + r.group + r.years ? g.r.push(r) : groups.push({ k: r.theme + r.group + r.years, r: [r] }); });
    count.textContent = hit.length ? `${hit.length} of ${rows.length} indicators` : "Nothing matches. Try a shorter word, or choose All themes.";
    out.replaceChildren(...groups.map(({ r }) => h("table", { cls: "tb" }, h("caption", {}, r[0].group, h("a", { href: `${PDF}#page=${r[0].p + 2}` }, `${r[0].theme}, p. ${r[0].p}`)),
      h("thead", {}, h("tr", {}, h("th", { scope: "col", style: { "text-align": "left", "padding-left": 0 } }, "Indicator"), h("th", { cls: "sp", scope: "col" }, "Trend"), r[0].years.map(y => h("th", { scope: "col" }, y)))),
      h("tbody", {}, r.map(d => h("tr", {}, h("th", { scope: "row" }, d.label, h("small", {}, d.unit)), h("td", { cls: "sp" }, spark(d.years.map(y => +y.slice(0, 4)), d.v)), d.v.map((v, i) => h("td", { "data-y": d.years[i], title: flagText[d.f[i]] }, v == null ? (d.f[i] === "conf" ? "conf." : "n/a") : fmt(v, d.dec) + (d.f[i].includes("p") ? " p" : "")))))))));
    if (hit.length > show.length) out.append(h("button", { cls: "btn more", type: "button", onclick: () => { all = true; draw(); } }, `Show all ${hit.length}`));
  }
  q.addEventListener("input", () => { all = false; if (q.value && theme.value) theme.value = ""; draw(); });
  theme.addEventListener("change", () => { all = false; draw(); }); draw();
  $("#csv").addEventListener("click", () => {
    const esc = x => /[",\n]/.test(x) ? `"${String(x).replace(/"/g, '""')}"` : x, L = [["theme", "group", "indicator", "unit", "period", "value", "flag", "page"]];
    rows.forEach(r => r.years.forEach((y, i) => L.push([r.theme, r.group, r.label, r.unit, y, r.v[i] ?? "", r.v[i] == null ? "not available" : flagText[r.f[i]] || "", r.p])));
    const a = h("a", { href: URL.createObjectURL(new Blob(["\ufeff" + L.map(l => l.map(esc).join(",")).join("\n")], { type: "text/csv" })), download: "cyprus-in-figures-2026.csv" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
}

/* ---------- background, chapter bar, light on the glass ---------- */
$("#contours").append(...GEO.rings.map((d, i) => s("path", { d, "stroke-opacity": (.34 - i * .03).toFixed(2) })));
const nav = $$(".links a"), secs = $$("main [data-tint]"); document.body.dataset.tint = "sea";
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; document.body.dataset.tint = e.target.dataset.tint;
  if (!e.target.id) $(".links").scrollTo({ left: 0 });
  nav.forEach(a => { const on = a.hash === "#" + e.target.id; if (on === a.hasAttribute("aria-current")) return; on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); if (on) { const p = a.parentElement; p.scrollTo({ left: a.offsetLeft - p.clientWidth / 2 + a.offsetWidth / 2, behavior: calm ? "auto" : "smooth" }); } });
}), { rootMargin: "-45% 0px -54% 0px" }); secs.forEach(x => spy.observe(x));
if (matchMedia("(hover:hover) and (pointer:fine)").matches) $$(".card").forEach(c => c.addEventListener("pointermove", e => { const b = c.getBoundingClientRect(); c.style.setProperty("--mx", e.clientX - b.left + "px"); c.style.setProperty("--my", e.clientY - b.top + "px"); }, { passive: true }));
})();
