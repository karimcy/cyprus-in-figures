// Counts visits and clicks, without cookies. If the counter is down or blocked, the page is not affected.
(() => { try {
  if (location.host !== "karimcy.github.io") return;
  const to = "https://cyprus.167-172-49-189.sslip.io/v", q = new URLSearchParams(location.search), $ = (s, e = document) => e.querySelector(s);
  const visit = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, "0")).join(""), tag = (q.get("ref") || q.get("utm_source") || "").slice(0, 40);
  let from = "", left = 90; try { from = new URL(document.referrer).host; } catch { /* opened directly */ }
  const send = (k, n = "") => { try {
    if (left-- <= 0) return;
    const b = JSON.stringify({ k, n: n.replace(/\s+/g, " ").trim().slice(0, 90), i: visit, t: tag, r: from.slice(0, 80) });
    if (!(navigator.sendBeacon && navigator.sendBeacon(to, b))) fetch(to, { method: "POST", body: b, mode: "no-cors", keepalive: true }).catch(() => {});
  } catch { /* never disturb the page */ } };
  send("view");
  // drop the tag from the address bar, so a copied link is not counted as the first person's source
  if (location.search) history.replaceState(null, "", location.pathname + location.hash);

  const once = new Set(), first = (k, n) => { if (!once.has(k + n)) { once.add(k + n); send(k, n); } };
  addEventListener("click", ev => {
    const a = ev.target.closest && ev.target.closest("a, button"); if (!a) return;
    const card = a.closest(".card, .map"), title = card && $("h3", card), text = a.dataset.count || ($(".t", a) || a).textContent;
    if (a.matches('a[href^="http"]')) send("out", (a.hash.startsWith("#page=") ? "CYSTAT PDF, " : "") + text);
    else if (a.matches("a")) send("click", "Menu: " + text);
    else if (a.id === "csv") send("click", "Download CSV");
    else send("click", (card && card.matches(".map") ? "Map" : card && card.matches(".eu") ? "EU comparison" : title ? title.textContent : "Page") + ": " + text);
  }, true);
  addEventListener("change", ev => { const t = ev.target; if (t.matches("select")) send("click", (t.id === "theme" ? "All data, theme: " : "Selected: ") + t.selectedOptions[0].textContent); }, true);
  addEventListener("input", ev => { if (ev.target.id === "q") first("click", "Used the search"); }, true);   // what was typed is not sent

  // a chapter counts once it has filled the middle of the screen for a second
  const names = Object.fromEntries([...document.querySelectorAll('.links a[href^="#"]')].map(a => [a.hash.slice(1), a.textContent.trim()])), wait = new Map();
  const io = new IntersectionObserver(es => es.forEach(e => { const id = e.target.id; clearTimeout(wait.get(id)); if (e.isIntersecting) wait.set(id, setTimeout(() => first("read", names[id]), 1000)); }), { rootMargin: "-50% 0px -50% 0px" });
  Object.keys(names).forEach(id => { const s = document.getElementById(id); if (s) io.observe(s); });
} catch { /* never disturb the page */ } })();
