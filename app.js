"use strict";
/* Interface do Finanças IA (v2: Google Planilhas, Minhas + Casa). */

// ================================================================ utilidades
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const MONTHS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
const MONTHS_FULL = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const brl = (v) => (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const brl0 = (v) => (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isoDate = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const fmtDate = (iso) => { const [y, m, d] = String(iso).split("-"); return `${d}/${m}/${y}`; };
const round2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const ago = (ms) => { const s = Math.round((Date.now() - ms) / 1000); return s < 60 ? `${s}s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.round(s / 3600)} h`; };

function toast(msg, ms = 2800) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), ms);
}

// ================================================================ estado
const cfg = window.FIN_CONFIG || {};
const mode = localStorage.getItem("mode") || (cfg.clientId ? "google" : "");
let backend = null;
let store = null;
const ui = { scope: localStorage.getItem("scope") || "pessoal", tab: "painel", aiId: null, aiTaken: null };

// ================================================================ entrada
async function start() {
  if (mode === "demo") backend = new Fin.DemoBackend();
  else if (mode === "google" && cfg.clientId) backend = new Fin.GoogleBackend(cfg);
  if (!backend) return showWelcome();

  store = new Fin.Store(backend);
  store.onChange(render);
  if (store.ready) showShell();         // abre na hora com o que está guardado no aparelho
  if (backend.valid()) {
    try { await store.refresh(); showShell(); }
    catch (e) { if (!store.ready) return showWelcome(e.message); toastErr(e); }
  } else if (!store.ready) return showWelcome();
  if (backend.demo) setInterval(() => Fin.demoProcess(store), 2500);
  setInterval(tick, 3000);
  handleShare();
}

function showWelcome(msg = "") {
  $("#welcome").hidden = false; $("#shell").hidden = true;
  $("#btn-login").disabled = !cfg.clientId;
  $("#welcome-msg").textContent = msg || (!cfg.clientId ? "O login com Google ainda não foi configurado (veja LEIA-ME-GOOGLE.md). Enquanto isso, use a demonstração." : "");
}

function showShell() {
  $("#welcome").hidden = true; $("#shell").hidden = false;
  render();
}

$("#btn-login").addEventListener("click", async () => {
  try {
    localStorage.setItem("mode", "google");
    backend = backend && !backend.demo ? backend : new Fin.GoogleBackend(cfg);
    await backend.signIn();
    store = new Fin.Store(backend);
    store.onChange(render);
    $("#welcome-msg").textContent = "Preparando suas planilhas…";
    await store.refresh();
    showShell();
    setInterval(tick, 3000);
  } catch (e) { $("#welcome-msg").textContent = `⚠️ ${e.message}`; }
});

$("#btn-demo").addEventListener("click", () => { localStorage.setItem("mode", "demo"); location.reload(); });

function toastErr(e) {
  if (e instanceof Fin.Offline) return;           // offline: o chip já mostra
  if (e instanceof Fin.NeedLogin) return render();
  toast(`⚠️ ${e.message}`, 5000);
}

// ---------------------------------------------------------------- ciclo
let lastRefresh = Date.now();
async function tick() {
  if (document.hidden || !store?.ready || !backend.valid()) return render();
  const waitingAI = store.live(store.p.Caixa).some((x) => x.status === "fila" || x.status === "processando");
  try {
    if (waitingAI) await store.pollCaixa();
    if (Date.now() - lastRefresh > 30000) { lastRefresh = Date.now(); await store.refresh(); }
    else if (store.outbox.length) { await store.flush(); store.emit(); }
  } catch (e) { store.lastError = e instanceof Fin.Offline ? null : e.message; render(); }
}
window.addEventListener("online", () => tick());
window.addEventListener("offline", () => render());
document.addEventListener("visibilitychange", () => { if (!document.hidden) { lastRefresh = 0; tick(); } });

// ================================================================ navegação
$$(".bottomnav button").forEach((b) => b.addEventListener("click", () => { ui.tab = b.dataset.tab; window.scrollTo(0, 0); render(); }));
$$(".scope button").forEach((b) => b.addEventListener("click", () => { ui.scope = b.dataset.scope; localStorage.setItem("scope", ui.scope); render(); }));

function render() {
  if (!store?.ready || $("#shell").hidden) return;
  $$(".tab").forEach((t) => t.classList.toggle("active", t.id === `tab-${ui.tab}`));
  $$(".bottomnav button").forEach((b) => b.classList.toggle("active", b.dataset.tab === ui.tab));
  $$(".scope button").forEach((b) => b.classList.toggle("on", b.dataset.scope === ui.scope));
  $(".scope").hidden = ui.tab === "ajustes";
  $("#fab").hidden = ui.tab === "ajustes";
  renderSync();
  if (ui.tab === "painel") { renderInbox(); ui.scope === "casa" ? renderCasa() : renderPessoal(); }
  if (ui.tab === "extrato") renderExtrato();
  if (ui.tab === "ajustes") renderAjustes();
  if ($("#new-dialog").open) renderAIStatus();
}

function renderSync() {
  const chip = $("#sync-chip"), banner = $("#banner");
  const n = store.outbox.length;
  chip.className = "chip";
  banner.hidden = true;
  if (backend.demo) { chip.textContent = "🧪 demonstração"; return; }
  if (!backend.valid()) {
    chip.textContent = "🔑 reconectar"; chip.classList.add("warn");
    banner.hidden = false;
    banner.innerHTML = `Sua sessão do Google expirou${n ? ` e há <b>${n}</b> alteração(ões) esperando para subir` : ""}.<br><button class="btn primary" id="btn-reconnect">Continuar com Google</button>`;
    $("#btn-reconnect").onclick = reconnect;
    return;
  }
  if (!navigator.onLine) { chip.textContent = `📴 offline${n ? ` · ${n} na fila` : ""}`; chip.classList.add("warn"); return; }
  if (store.lastError) { chip.textContent = "⚠️ erro"; chip.classList.add("err"); chip.title = store.lastError; return; }
  chip.textContent = n ? `⏳ enviando ${n}` : "✓ sincronizado";
  chip.title = "";
}
$("#sync-chip").addEventListener("click", async () => {
  if (backend.demo) { if (confirm("Sair da demonstração? Os dados de teste serão apagados.")) { backend.signOut(); localStorage.removeItem("mode"); localStorage.removeItem("demo_cache"); localStorage.removeItem("demo_outbox"); location.reload(); } return; }
  if (!backend.valid()) return reconnect();
  if (store.lastError) toast(store.lastError, 6000);
  try { await store.refresh(); toast("Sincronizado."); } catch (e) { toastErr(e); }
});

async function reconnect() {
  try { await backend.signIn(); await store.refresh(); toast("Conectado ✓"); } catch (e) { toast(`⚠️ ${e.message}`); }
}

// ================================================================ dados derivados
const cats = (kind, type) => (kind === "casa"
  ? store.live(store.c?.Categorias).map((c) => ({ nome: c.nome, tipo: "Despesa", ordem: c.ordem }))
  : store.live(store.p.Categorias).filter((c) => !type || c.tipo === type))
  .sort((a, b) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0));
const payments = () => store.config("formas", Fin.DEFAULT_PAYMENTS);

/** Quanto cabe a cada morador num lançamento da casa. */
function shares(l) {
  const v = Number(l.valor) || 0;
  const mem = store.members.map((m) => m.email);
  const d = typeof l.divisao === "object" && l.divisao ? l.divisao : { modo: "igual" };
  const out = {};
  if (d.modo === "pct" && d.partes) for (const e of Object.keys(d.partes)) out[e] = v * (Number(d.partes[e]) || 0) / 100;
  else if (d.modo === "valor" && d.partes) for (const e of Object.keys(d.partes)) out[e] = Number(d.partes[e]) || 0;
  else { const who = mem.length ? mem : [l.pago_por]; for (const e of who) out[e] = v / who.length; }
  return out;
}

/** Saldo de cada morador: positivo = tem a receber. */
function balances() {
  const net = Object.fromEntries(store.members.map((m) => [m.email, 0]));
  for (const l of store.live(store.c?.Lançamentos)) {
    const v = Number(l.valor) || 0;
    if (l.tipo === "acerto") { net[l.pago_por] = (net[l.pago_por] || 0) + v; net[l.para] = (net[l.para] || 0) - v; continue; }
    net[l.pago_por] = (net[l.pago_por] || 0) + v;
    for (const [e, s] of Object.entries(shares(l))) net[e] = (net[e] || 0) - s;
  }
  return net;
}

function myCasaShare(year, month) {
  let total = 0;
  for (const l of store.live(store.c?.Lançamentos)) {
    if (l.tipo === "acerto" || !String(l.data).startsWith(String(year))) continue;
    if (month && Number(String(l.data).slice(5, 7)) !== month) continue;
    total += shares(l)[store.me.email] || 0;
  }
  return total;
}

// ================================================================ filtros de ano/mês
function fillYearMonth(ySel, mSel, allLabel) {
  const y = new Date().getFullYear();
  ySel.innerHTML = [y + 1, y, y - 1, y - 2].map((v) => `<option ${v === y ? "selected" : ""}>${v}</option>`).join("");
  mSel.innerHTML = (allLabel ? `<option value="">${allLabel}</option>` : "") +
    MONTHS_FULL.map((m, i) => `<option value="${i + 1}" ${i === new Date().getMonth() ? "selected" : ""}>${m}</option>`).join("");
}
fillYearMonth($("#dash-year"), $("#dash-month"));
fillYearMonth($("#ext-year"), $("#ext-month"), "ano todo");
["#dash-year", "#dash-month", "#ext-year", "#ext-month"].forEach((s) => $(s).addEventListener("change", render));
$("#ext-search").addEventListener("input", () => { clearTimeout(render._t); render._t = setTimeout(render, 250); });

// ================================================================ PAINEL — pessoal
function renderPessoal() {
  $("#dash-pessoal").hidden = false; $("#dash-casa").hidden = true;
  const y = +$("#dash-year").value, m = +$("#dash-month").value;
  const txs = store.live(store.p.Lançamentos).filter((t) => String(t.data).startsWith(String(y)));
  const months = MONTHS.map(() => ({ a: 0, b: 0 }));
  const byCat = {}, byPay = {}, byCatMonth = {};
  for (const t of txs) {
    const mi = Number(String(t.data).slice(5, 7)) - 1, v = Number(t.valor) || 0;
    if (t.tipo === "Receita") months[mi].a += v;
    else {
      months[mi].b += v;
      byCat[t.categoria] = (byCat[t.categoria] || 0) + v;
      byPay[t.pagamento || "Não informado"] = (byPay[t.pagamento || "Não informado"] || 0) + v;
      if (mi + 1 === m) byCatMonth[t.categoria] = (byCatMonth[t.categoria] || 0) + v;
    }
  }
  const income = months.reduce((s, x) => s + x.a, 0), expense = months.reduce((s, x) => s + x.b, 0);
  const rate = income ? (income - expense) / income : null;
  const goal = Number(store.config("meta_economia", 0)) || 0;
  const withData = months.filter((x) => x.a || x.b).length || 1;
  const casaShare = store.c ? myCasaShare(y) : 0;
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];

  $("#dash-mood").textContent = !txs.length ? "🌱 Tudo pronto! Toque no ＋ para lançar." :
    rate === null ? "🧾 Só despesas por enquanto. Lance suas receitas também." :
    rate >= 0.2 ? "🤩 Finanças em modo turbo!" : rate >= 0.1 ? "😄 Mandando bem!" : rate >= 0 ? "🙂 No azul, dá pra guardar mais" : "😬 Gastando mais do que ganha";
  $("#dash-kpis").innerHTML = [
    ["💰 Receitas no ano", brl0(income), `média ${brl0(income / withData)}/mês`],
    ["🛍️ Despesas no ano", brl0(expense), casaShare ? `+ ${brl0(casaShare)} sua parte na casa` : `média ${brl0(expense / withData)}/mês`],
    ["⚖️ Saldo do ano", brl0(income - expense), goal ? `meta ${brl0(goal)} · ${Math.round(Math.max(0, income - expense) / goal * 100)}%` : "defina a meta em Ajustes"],
    ["🐷 Poupança", rate === null ? "—" : `${Math.round(rate * 100)}%`, top ? `maior gasto: ${esc(top[0])}` : "ideal: 20% da renda"],
  ].map(([k, v, s]) => `<div class="kpi"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join("");

  renderMonthsChart($("#chart-months"), months, [{ k: "a", color: "var(--series-1)", label: "Receitas" }, { k: "b", color: "var(--series-2)", label: "Despesas" }]);
  const ratio = Number(store.config("alerta", 0.8)) || 0.8;
  const goals = cats("pessoal", "Despesa").map((c) => {
    const spent = byCatMonth[c.nome] || 0, g = Number(c.meta_mensal) || 0;
    return { name: c.nome, spent, goal: g, status: !g ? "sem_meta" : spent > g ? "estourou" : spent >= g * ratio ? "atencao" : "ok" };
  }).filter((g) => g.spent || g.goal).sort((a, b) => b.spent - a.spent);
  renderGoals($("#chart-goals"), goals, `Sem gastos em ${MONTHS_FULL[m - 1]}. Defina metas mensais em ⚙️ Ajustes.`);
  renderHBars($("#chart-cats"), Object.entries(byCat).map(([name, value]) => ({ name, value })), expense);
  renderHBars($("#chart-pay"), Object.entries(byPay).map(([name, value]) => ({ name, value })), expense);
  const tips = store.config("dicas", []);
  $("#tip").textContent = tips.length ? `💡 ${tips[(m - 1) % tips.length]}` : "";
}

// ================================================================ PAINEL — casa
function renderCasa() {
  $("#dash-pessoal").hidden = true; $("#dash-casa").hidden = false;
  const has = !!store.c;
  $("#casa-empty").hidden = has; $("#casa-content").hidden = !has;
  if (!has) return;
  const y = +$("#dash-year").value, m = +$("#dash-month").value;
  const ym = `${y}-${String(m).padStart(2, "0")}`;

  // saldo entre moradores
  const net = balances(), me = store.me.email;
  const others = store.members.filter((x) => x.email !== me);
  const bal = $("#casa-balance");
  if (!others.length) {
    bal.innerHTML = `<p class="small muted">Só você na Casa por enquanto. Convide quem mora com você em ⚙️ Ajustes → Casa.</p>`;
  } else {
    const mine = round2(net[me] || 0);
    const other = others.length === 1 ? store.memberName(others[0].email) : "os outros";
    bal.innerHTML = Math.abs(mine) < 0.01
      ? `<div class="big">✨ Tudo acertado</div><p class="small muted">Ninguém deve nada a ninguém.</p>`
      : mine > 0
        ? `<p class="small muted">${esc(other)} te deve</p><div class="big pos">${brl(mine)}</div><button class="btn secondary" id="btn-settle">Registrar acerto</button>`
        : `<p class="small muted">Você deve a ${esc(other)}</p><div class="big neg">${brl(-mine)}</div><button class="btn secondary" id="btn-settle">Registrar acerto</button>`;
    if ($("#btn-settle")) $("#btn-settle").onclick = () => settle(mine, others);
  }

  // números do mês
  const lm = store.live(store.c.Lançamentos).filter((l) => l.tipo !== "acerto" && String(l.data).startsWith(ym));
  const totalM = lm.reduce((s, l) => s + (Number(l.valor) || 0), 0);
  const mineM = lm.reduce((s, l) => s + (shares(l)[me] || 0), 0);
  const paidM = lm.filter((l) => l.pago_por === me).reduce((s, l) => s + (Number(l.valor) || 0), 0);
  $("#casa-kpis").innerHTML = [
    [`🏠 Casa em ${MONTHS[m - 1].toLowerCase()}`, brl0(totalM), `${lm.length} lançamento(s)`],
    ["🙋 Sua parte", brl0(mineM), `você pagou ${brl0(paidM)}`],
  ].map(([k, v, s]) => `<div class="kpi"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join("");

  // contas fixas do mês
  const fixas = store.live(store.c.Fixas).filter((f) => Number(f.ativa) !== 0);
  $("#fixas-mes").innerHTML = fixas.length ? fixas.sort((a, b) => (+a.dia || 0) - (+b.dia || 0)).map((f) => {
    const done = store.live(store.c.Lançamentos).find((l) => l.fixa_id === f.id && String(l.data).startsWith(ym));
    return `<li><span><b>${esc(f.nome)}</b></span>
      <span class="meta">vence dia ${esc(f.dia || "—")} · ${brl0(f.valor)} · paga ${esc(store.memberName(f.pago_por))}</span>
      ${done ? `<span class="done">✓ ${brl0(done.valor)}</span>` : `<button class="btn secondary" data-fixa="${esc(f.id)}">Lançar</button>`}</li>`;
  }).join("") : `<li class="small muted">Nenhuma conta fixa cadastrada (aluguel, internet, luz…).</li>`;
  $$("[data-fixa]", $("#fixas-mes")).forEach((b) => b.addEventListener("click", () => launchFixa(store.c.Fixas.find((f) => f.id === b.dataset.fixa), ym)));

  // gráficos
  const months = MONTHS.map(() => ({ a: 0, b: 0 }));
  const byCat = {};
  for (const l of store.live(store.c.Lançamentos)) {
    if (l.tipo === "acerto" || !String(l.data).startsWith(String(y))) continue;
    const mi = Number(String(l.data).slice(5, 7)) - 1;
    months[mi].b += Number(l.valor) || 0;
    months[mi].a += shares(l)[me] || 0;
    if (mi + 1 === m) byCat[l.categoria] = (byCat[l.categoria] || 0) + (Number(l.valor) || 0);
  }
  renderMonthsChart($("#chart-casa-months"), months, [{ k: "b", color: "var(--series-2)", label: "Total da casa" }, { k: "a", color: "var(--series-1)", label: "Sua parte" }]);
  renderHBars($("#chart-casa-cats"), Object.entries(byCat).map(([name, value]) => ({ name, value })), totalM, `Sem gastos da casa em ${MONTHS_FULL[m - 1]}.`);
}

async function settle(mine, others) {
  const other = others[0].email;
  const v = prompt(`Valor do acerto (pode ser parcial):`, Math.abs(mine).toFixed(2).replace(".", ","));
  if (v === null) return;
  const valor = round2(parseFloat(String(v).replace(/\./g, "").replace(",", ".")));
  if (!(valor > 0)) return toast("Valor inválido.");
  const debtor = mine < 0 ? store.me.email : other, creditor = mine < 0 ? other : store.me.email;
  await store.put("casa", "Lançamentos", { data: isoDate(), descricao: "Acerto de contas", categoria: "Acerto", valor, tipo: "acerto",
    pago_por: debtor, para: creditor, divisao: "", fixa_id: "", criado_por: store.me.email, criado_em: Date.now(), excluido: 0 });
  toast("💸 Acerto registrado.");
}

$("#btn-create-casa").addEventListener("click", async () => {
  try { toast("Criando a planilha da Casa…"); await store.createCasa(); toast("🏠 Casa criada! Convide em Ajustes → Casa."); }
  catch (e) { toastErr(e); }
});
$("#btn-join-casa").addEventListener("click", async () => {
  try { if (await store.joinCasa()) toast("🏠 Você entrou na Casa!"); }
  catch (e) { toastErr(e); }
});

// ================================================================ gráficos
const tip = $("#tooltip");
function showTip(html, x, y) {
  tip.innerHTML = html; tip.hidden = false;
  const r = tip.getBoundingClientRect();
  tip.style.left = Math.min(window.innerWidth - r.width - 8, Math.max(8, x - r.width / 2)) + "px";
  tip.style.top = Math.max(8, y - r.height - 12) + "px";
}
const hideTip = () => (tip.hidden = true);
document.addEventListener("scroll", hideTip, { passive: true });

function niceMax(v) {
  if (v <= 0) return 100;
  const p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/** Barras agrupadas por mês (até 2 séries), topo arredondado, 2px de respiro, tooltip por mês. */
function renderMonthsChart(box, months, series) {
  const W = Math.max(340, Math.min(700, box.clientWidth || 360));
  const H = Math.round(W * 0.5), L = 40, B = 22, T = 8, plotH = H - B - T, plotW = W - L - 4;
  const max = niceMax(Math.max(...months.flatMap((m) => series.map((s) => m[s.k]))));
  const slot = plotW / 12, bw = Math.min(16, (slot - 10) / series.length);
  const yOf = (v) => T + plotH - (v / max) * plotH;
  let g = "";
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i, yy = yOf(v);
    g += `<line class="gridline" x1="${L}" x2="${W}" y1="${yy}" y2="${yy}"/>`;
    g += `<text class="axis" x="${L - 6}" y="${yy + 3}" text-anchor="end">${v >= 1000 ? (v / 1000).toLocaleString("pt-BR") + " mil" : v}</text>`;
  }
  const bar = (x, v, color) => {
    if (!v) return "";
    const h = Math.max(2, (v / max) * plotH), y0 = T + plotH, r = Math.min(4, h, bw / 2);
    return `<path fill="${color}" d="M${x},${y0} V${y0 - h + r} Q${x},${y0 - h} ${x + r},${y0 - h} H${x + bw - r} Q${x + bw},${y0 - h} ${x + bw},${y0 - h + r} V${y0} Z"/>`;
  };
  months.forEach((m, i) => {
    const cx = L + slot * i + slot / 2, start = cx - (series.length * bw + (series.length - 1) * 2) / 2;
    g += `<rect class="hit" data-i="${i}" x="${L + slot * i}" y="${T}" width="${slot}" height="${plotH}" tabindex="0"/>`;
    series.forEach((s, j) => (g += bar(start + j * (bw + 2), m[s.k], s.color)));
    g += `<text class="axis" x="${cx}" y="${H - 6}" text-anchor="middle">${MONTHS[i]}</text>`;
  });
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${series.map((s) => s.label).join(" e ")} por mês">${g}</svg>`;
  $$(".hit", box).forEach((r) => {
    const show = (e) => {
      const m = months[+r.dataset.i], rect = r.getBoundingClientRect();
      showTip(`<b>${MONTHS_FULL[+r.dataset.i]}</b><br>` + series.map((s) => `<i class="sw" style="background:${s.color}"></i>${s.label} ${brl(m[s.k])}`).join("<br>"),
        e.clientX ?? rect.left + rect.width / 2, rect.top + 20);
    };
    r.addEventListener("mousemove", show); r.addEventListener("focus", show); r.addEventListener("click", show);
    r.addEventListener("mouseleave", hideTip); r.addEventListener("blur", hideTip);
  });
}

function renderHBars(box, rows, total, empty = "Sem despesas neste período.") {
  rows = rows.filter((r) => r.value > 0).sort((a, b) => b.value - a.value);
  if (!rows.length) { box.innerHTML = `<p class="muted small">${empty}</p>`; return; }
  const top = rows.slice(0, 7);
  const rest = rows.slice(7).reduce((a, r) => a + r.value, 0);
  if (rest) top.push({ name: "Outras", value: rest });
  const max = Math.max(...top.map((r) => r.value));
  total = total || top.reduce((s, r) => s + r.value, 0);
  box.innerHTML = top.map((r) => `
    <div class="hbar" title="${esc(r.name)}: ${brl(r.value)}">
      <span class="name">${esc(r.name)}</span>
      <span class="track"><span class="fill" style="width:${(r.value / max) * 100}%"></span></span>
      <span class="val">${brl0(r.value)} <span class="muted small">${Math.round(r.value / total * 100)}%</span></span>
    </div>`).join("");
}

function renderGoals(box, goals, empty) {
  if (!goals.length) { box.innerHTML = `<p class="muted small">${empty}</p>`; return; }
  const label = { ok: "🟢 no controle", atencao: "🟡 atenção", estourou: "🔴 estourou", sem_meta: "⚪ sem meta" };
  const max = Math.max(...goals.map((g) => Math.max(g.spent, g.goal || 0)));
  box.innerHTML = goals.map((g) => `
    <div class="hbar" title="${esc(g.name)}: ${brl(g.spent)}${g.goal ? ` de ${brl(g.goal)}` : ""}">
      <span class="name">${esc(g.name)}<br><span class="status ${g.status}">${label[g.status]}</span></span>
      <span class="track"><span class="fill" style="width:${(g.spent / max) * 100}%"></span>
        ${g.goal ? `<span class="goal" style="left:${(g.goal / max) * 100}%" aria-hidden="true"></span>` : ""}</span>
      <span class="val">${brl0(g.spent)}${g.goal ? `<br><span class="muted small">de ${brl0(g.goal)}</span>` : ""}</span>
    </div>`).join("") + `<p class="muted small">A linha vertical marca a meta do mês.</p>`;
}

// ================================================================ formulário de lançamento
/** HTML do formulário. kind = "pessoal" | "casa". */
function txFormHTML(kind, t, removable) {
  const head = removable !== undefined ? `<div class="draft-head"><span></span><button type="button" class="link" data-remove="${removable}">✕ remover</button></div>` : "";
  if (kind === "pessoal") {
    const tipo = t.tipo || "Despesa";
    return `${head}
      <div class="seg" role="group" aria-label="Tipo" style="margin-bottom:8px">
        <button type="button" data-type="Despesa" class="${tipo === "Despesa" ? "on" : ""}">Despesa</button>
        <button type="button" data-type="Receita" class="${tipo === "Receita" ? "on" : ""}">Receita</button>
      </div>
      <div class="draft-grid">
        <div><label>Valor (R$)</label><input name="valor" type="number" step="0.01" min="0.01" inputmode="decimal" value="${t.valor ?? ""}" required></div>
        <div><label>Data</label><input name="data" type="date" value="${esc(t.data || isoDate())}" required></div>
        <div class="full"><label>Descrição</label><input name="descricao" value="${esc(t.descricao)}" maxlength="200"></div>
        <div><label>Categoria</label><select name="categoria">${catOptions("pessoal", t.categoria, tipo)}</select></div>
        <div><label>Pagamento</label><select name="pagamento"><option value="">—</option>${payments().map((p) => `<option ${p === t.pagamento ? "selected" : ""}>${esc(p)}</option>`).join("")}</select></div>
      </div>`;
  }
  const d = typeof t.divisao === "object" && t.divisao ? t.divisao : { modo: "igual" };
  const mem = store.members;
  return `${head}
    <div class="draft-grid">
      <div><label>Valor (R$)</label><input name="valor" type="number" step="0.01" min="0.01" inputmode="decimal" value="${t.valor ?? ""}" required></div>
      <div><label>Data</label><input name="data" type="date" value="${esc(t.data || isoDate())}" required></div>
      <div class="full"><label>Descrição</label><input name="descricao" value="${esc(t.descricao)}" maxlength="200"></div>
      <div><label>Categoria</label><select name="categoria">${catOptions("casa", t.categoria)}</select></div>
      <div><label>Quem pagou</label><select name="pago_por">${mem.map((m) => `<option value="${esc(m.email)}" ${m.email === (t.pago_por || store.me.email) ? "selected" : ""}>${esc(store.memberName(m.email))}</option>`).join("")}</select></div>
    </div>
    <div class="split">
      <div class="seg" role="group" aria-label="Como dividir">
        <button type="button" data-split="igual" class="${d.modo === "igual" ? "on" : ""}">Igual</button>
        <button type="button" data-split="pct" class="${d.modo === "pct" ? "on" : ""}">%</button>
        <button type="button" data-split="valor" class="${d.modo === "valor" ? "on" : ""}">R$</button>
      </div>
      <div class="parts" ${d.modo === "igual" ? "hidden" : ""}>
        ${mem.map((m) => `<span>${esc(store.memberName(m.email))}</span><input data-part="${esc(m.email)}" type="number" step="0.01" min="0" inputmode="decimal" value="${d.partes?.[m.email] ?? ""}">`).join("")}
      </div>
      <div class="hint"></div>
    </div>`;
}

function catOptions(kind, sel, type) {
  const list = cats(kind, type);
  if (sel && !list.some((c) => c.nome === sel)) list.unshift({ nome: sel });
  return list.map((c) => `<option ${c.nome === sel ? "selected" : ""}>${esc(c.nome)}</option>`).join("");
}

/** Liga os botões do formulário (tipo, divisão) e devolve uma função que lê + valida. */
function bindForm(root, kind, t, opts = {}) {
  if (kind === "pessoal") {
    $$(".seg [data-type]", root).forEach((b) => b.addEventListener("click", () => {
      t.tipo = b.dataset.type;
      $$(".seg [data-type]", root).forEach((x) => x.classList.toggle("on", x === b));
      root.querySelector('[name="categoria"]').innerHTML = catOptions("pessoal", null, t.tipo);
    }));
  } else {
    const parts = $(".parts", root), hint = $(".hint", root);
    let modo = (typeof t.divisao === "object" && t.divisao?.modo) || "igual";
    const update = () => {
      const valor = parseFloat(root.querySelector('[name="valor"]').value) || 0;
      const vals = $$("[data-part]", root).map((i) => parseFloat(i.value) || 0);
      const sum = vals.reduce((a, b) => a + b, 0);
      hint.classList.remove("bad");
      if (modo === "igual") hint.textContent = store.members.length > 1 ? `Cada um: ${brl(valor / store.members.length)}` : "Convide alguém para dividir.";
      else if (modo === "pct") { hint.textContent = `Soma: ${round2(sum)}% (precisa dar 100%)`; if (Math.abs(sum - 100) > 0.01) hint.classList.add("bad"); }
      else { hint.textContent = `Soma: ${brl(sum)} de ${brl(valor)}`; if (Math.abs(sum - valor) > 0.009) hint.classList.add("bad"); }
    };
    $$("[data-split]", root).forEach((b) => b.addEventListener("click", () => {
      modo = b.dataset.split;
      $$("[data-split]", root).forEach((x) => x.classList.toggle("on", x === b));
      parts.hidden = modo === "igual";
      const valor = parseFloat(root.querySelector('[name="valor"]').value) || 0, n = store.members.length || 1;
      $$("[data-part]", root).forEach((i) => { if (!i.value) i.value = modo === "pct" ? round2(100 / n) : round2(valor / n); });
      update();
    }));
    root.addEventListener("input", update);
    update();
    root._modo = () => modo;
  }
  return () => {
    for (const el of $$("[name]", root)) t[el.name] = el.name === "valor" ? round2(parseFloat(el.value)) : el.value;
    if (!opts.fixa && !(t.valor > 0)) return "Confira o valor.";
    if (!opts.fixa && !t.data) return "Confira a data.";
    if (kind === "casa") {
      const modo = root._modo();
      if (modo === "igual") t.divisao = { modo: "igual" };
      else {
        const partes = Object.fromEntries($$("[data-part]", root).map((i) => [i.dataset.part, round2(parseFloat(i.value) || 0)]));
        const sum = Object.values(partes).reduce((a, b) => a + b, 0);
        if (modo === "pct" && Math.abs(sum - 100) > 0.01) return "A divisão em % precisa somar 100%.";
        if (modo === "valor" && Math.abs(sum - t.valor) > 0.009) return "A divisão em R$ precisa somar o valor total.";
        t.divisao = { modo, partes };
      }
    }
    return null;
  };
}

function toRecord(kind, t, origem) {
  const base = { id: t.id, data: t.data, descricao: t.descricao || "", categoria: t.categoria, valor: t.valor, excluido: 0 };
  if (kind === "pessoal") return { ...base, pagamento: t.pagamento || "", tipo: t.tipo || "Despesa", origem: t.origem || origem || "manual", criado_em: t.criado_em || Date.now() };
  return { ...base, tipo: "despesa", pago_por: t.pago_por || store.me.email, para: "", divisao: t.divisao || { modo: "igual" },
    fixa_id: t.fixa_id || "", criado_por: t.criado_por || store.me.email, criado_em: t.criado_em || Date.now() };
}

/** Converte um rascunho da IA (formato do notebook) para o formulário. */
function fromAI(kind, it) {
  const t = { data: it.date, valor: it.amount, descricao: it.description, categoria: it.category, pagamento: it.payment, tipo: it.type };
  if (kind === "casa") {
    if (!cats("casa").some((c) => c.nome === t.categoria)) t.categoria = cats("casa").find((c) => c.nome === "Outros")?.nome || cats("casa")[0]?.nome;
    t.pago_por = store.me.email; t.divisao = { modo: "igual" };
  }
  return t;
}

// ================================================================ NOVO LANÇAMENTO (botão +)
let dest = "pessoal", photo = null, drafts = [], readers = [];
const dlg = $("#new-dialog");

function openNew(opts = {}) {
  dest = opts.dest || (ui.scope === "casa" && store.c ? "casa" : "pessoal");
  if (dest === "casa" && !store.c) dest = "pessoal";
  drafts = opts.drafts || []; ui.aiId = null; ui.aiTaken = null;
  $("#ai-text").value = opts.text || ""; setPhoto(opts.photo || null);
  $("#ai-status").textContent = "";
  syncDest(); renderDrafts();
  if (!dlg.open) dlg.showModal();
}
$("#fab").addEventListener("click", () => openNew());
$$("[data-close]", dlg).forEach((b) => b.addEventListener("click", () => dlg.close()));
$$("[data-dest]", dlg).forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.dest === "casa" && !store.c) return toast("Crie ou entre numa Casa primeiro (aba 🏠 Casa).");
  dest = b.dataset.dest; drafts = drafts.map((t) => ({ ...t })); syncDest(); renderDrafts();
}));
function syncDest() { $$("[data-dest]", dlg).forEach((x) => x.classList.toggle("on", x.dataset.dest === dest)); }

function setPhoto(file) {
  photo = file || null;
  $("#photo-preview").hidden = !photo;
  if (photo) $("#photo-preview img").src = URL.createObjectURL(photo);
}
$("#in-camera").addEventListener("change", (e) => setPhoto(e.target.files[0]));
$("#in-gallery").addEventListener("change", (e) => setPhoto(e.target.files[0]));
$("#photo-remove").addEventListener("click", () => { setPhoto(null); $("#in-camera").value = ""; $("#in-gallery").value = ""; });

/** Reduz a foto no próprio celular (sobe mais rápido e a IA lê mais rápido). */
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
  } catch { return file; }
}

$("#btn-ai").addEventListener("click", async () => {
  const text = $("#ai-text").value.trim();
  if (!text && !photo) return toast("Escreva algo ou anexe uma foto.");
  const btn = $("#btn-ai"); btn.disabled = true;
  try {
    ui.aiId = await store.enqueueAI({ destino: dest, texto: text, image: photo ? await shrink(photo) : null });
    ui.aiStart = Date.now();
    renderAIStatus();
  } catch (e) {
    $("#ai-status").textContent = e instanceof Fin.Offline ? "📴 Sem internet: fotos precisam de conexão. Preencha manualmente ou tente depois." : `⚠️ ${e.message}`;
  } finally { btn.disabled = false; }
});

function renderAIStatus() {
  if (!ui.aiId) return;
  const it = store.p.Caixa.find((x) => x.id === ui.aiId);
  const st = $("#ai-status");
  if (!it) return;
  const seen = Number(store.config("notebook_visto", 0));
  const online = seen && Date.now() - seen < 90000;
  if (it.status === "fila" || it.status === "processando") {
    const s = Math.round((Date.now() - ui.aiStart) / 1000);
    st.innerHTML = online || backend.demo
      ? `<span class="spinner"></span> ${it.status === "fila" ? "Enviado, aguardando o notebook" : "O notebook está lendo"}… ${s}s`
      : `💤 O notebook parece desligado${seen ? ` (visto há ${ago(seen)})` : ""}. Seu pedido ficou na <b>Caixa de entrada</b> e será lido quando ele ligar. Pode fechar esta janela.`;
  } else if (it.status === "pronto" && ui.aiTaken !== it.id) {
    ui.aiTaken = it.id;
    const items = Array.isArray(it.rascunhos) ? it.rascunhos : [];
    drafts = items.map((x) => fromAI(it.destino, x));
    dest = it.destino === "casa" && store.c ? "casa" : "pessoal"; syncDest();
    st.textContent = `${it.cerebro === "claude" ? "Claude ☁️" : it.cerebro === "local" ? "IA local 💻" : "IA"} entendeu ${drafts.length} lançamento(s). Confira e confirme:`;
    renderDrafts();
  } else if (it.status === "erro") {
    st.textContent = `⚠️ ${it.erro || "Não consegui interpretar."}`;
  }
}

$("#btn-manual").addEventListener("click", () => {
  drafts.push(dest === "casa" ? { pago_por: store.me.email, divisao: { modo: "igual" }, categoria: cats("casa")[0]?.nome } : { tipo: "Despesa", categoria: cats("pessoal", "Despesa")[0]?.nome });
  renderDrafts();
});
$("#btn-add-draft").addEventListener("click", () => $("#btn-manual").click());

function renderDrafts() {
  const box = $("#drafts");
  box.innerHTML = ""; readers = [];
  drafts.forEach((t, i) => {
    const f = document.createElement("form");
    f.className = "card draft";
    f.innerHTML = txFormHTML(dest, t, i);
    readers.push(bindForm(f, dest, t));
    $("[data-remove]", f).addEventListener("click", () => { drafts.splice(i, 1); renderDrafts(); });
    box.appendChild(f);
  });
  $("#drafts-actions").hidden = !drafts.length;
}

$("#btn-save-drafts").addEventListener("click", async () => {
  for (let i = 0; i < readers.length; i++) { const err = readers[i](); if (err) return toast(`Lançamento ${i + 1}: ${err}`); }
  const origem = ui.aiTaken ? (photo ? "foto" : "texto") : "manual";
  for (const t of drafts) await store.put(dest, "Lançamentos", toRecord(dest, t, origem));
  if (ui.aiTaken) await store.put("pessoal", "Caixa", { id: ui.aiTaken, status: "feito" });
  toast(`✅ ${drafts.length} lançamento(s) salvo(s)!`);
  dlg.close();
});

function launchFixa(f, ym) {
  const [y, m] = ym.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  const day = Math.min(Math.max(1, Number(f.dia) || 1), last);
  openNew({ dest: "casa", drafts: [{ data: `${ym}-${String(day).padStart(2, "0")}`, valor: f.valor, descricao: f.nome, categoria: f.categoria, pago_por: f.pago_por, divisao: f.divisao, fixa_id: f.id }] });
}

// ================================================================ CAIXA DE ENTRADA
function renderInbox() {
  const items = store.live(store.p.Caixa).filter((x) => ["fila", "processando", "pronto", "erro"].includes(x.status) && x.id !== ui.aiTaken)
    .sort((a, b) => b.criado_em - a.criado_em);
  $("#inbox").hidden = !items.length;
  const box = $("#inbox-list");
  const sig = JSON.stringify(items.map((x) => [x.id, x.status]));
  if (box.dataset.sig === sig) return;          // não redesenha à toa (preserva o que está sendo editado)
  box.dataset.sig = sig;
  box.innerHTML = "";
  for (const it of items) {
    const kind = it.destino === "casa" && store.c ? "casa" : "pessoal";
    const card = document.createElement("div");
    card.className = "card inbox-card";
    const when = new Date(Number(it.criado_em)).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
    let html = `<div class="orig">${esc(it.origem)} → ${kind === "casa" ? "🏠 Casa" : "👤 Minhas"} · ${when}</div>
      ${it.texto ? `<blockquote>${esc(it.texto)}</blockquote>` : ""}${it.imagem_id ? `<p class="small muted">📷 com foto</p>` : ""}`;
    if (it.status === "fila" || it.status === "processando") html += `<p class="small muted"><span class="spinner"></span> ${it.status === "fila" ? "Aguardando o notebook…" : "O notebook está lendo…"}</p>`;
    else if (it.status === "erro") html += `<p class="small">⚠️ ${esc(it.erro)}</p><div class="row"><button class="btn secondary" data-a="discard">Descartar</button><button class="btn primary grow" data-a="retry">Tentar de novo</button></div>`;
    card.innerHTML = html;
    const drafts2 = it.status === "pronto" ? (Array.isArray(it.rascunhos) ? it.rascunhos : []).map((x) => fromAI(kind, x)) : [];
    const rd = [];
    drafts2.forEach((t) => {
      const f = document.createElement("form"); f.className = "sub";
      f.innerHTML = txFormHTML(kind, t); rd.push(bindForm(f, kind, t)); card.appendChild(f);
    });
    if (it.status === "pronto") {
      const row = document.createElement("div"); row.className = "row";
      row.innerHTML = `<button class="btn secondary" data-a="discard">Descartar</button><button class="btn primary grow" data-a="confirm">✅ Confirmar</button>`;
      card.appendChild(row);
    }
    $$("[data-a]", card).forEach((b) => b.addEventListener("click", async () => {
      if (b.dataset.a === "confirm") {
        for (let i = 0; i < rd.length; i++) { const err = rd[i](); if (err) return toast(err); }
        for (const t of drafts2) await store.put(kind, "Lançamentos", toRecord(kind, t, it.origem));
        await store.put("pessoal", "Caixa", { id: it.id, status: "feito" });
        toast("✅ Lançado!");
      } else if (b.dataset.a === "retry") await store.put("pessoal", "Caixa", { id: it.id, status: "fila", erro: "" });
      else await store.put("pessoal", "Caixa", { id: it.id, status: "descartado" });
    }));
    box.appendChild(card);
  }
}

// ================================================================ EXTRATO
function renderExtrato() {
  const y = $("#ext-year").value, m = $("#ext-month").value, q = $("#ext-search").value.trim().toLowerCase();
  const kind = ui.scope === "casa" && store.c ? "casa" : "pessoal";
  const prefix = m ? `${y}-${String(m).padStart(2, "0")}` : String(y);
  let list = store.live((kind === "casa" ? store.c : store.p).Lançamentos).filter((t) => String(t.data).startsWith(prefix));
  if (q) list = list.filter((t) => `${t.descricao} ${t.categoria} ${t.pagamento || ""} ${store.memberName(t.pago_por)}`.toLowerCase().includes(q));
  list.sort((a, b) => String(b.data).localeCompare(String(a.data)) || (b.criado_em || 0) - (a.criado_em || 0));
  const me = store.me.email;
  if (kind === "pessoal") {
    const inc = list.filter((t) => t.tipo === "Receita").reduce((a, t) => a + Number(t.valor), 0);
    const exp = list.filter((t) => t.tipo !== "Receita").reduce((a, t) => a + Number(t.valor), 0);
    $("#ext-totals").innerHTML = [["Lançamentos", list.length], ["Receitas", brl(inc)], ["Despesas", brl(exp)], ["Saldo", brl(inc - exp)]]
      .map(([k, v]) => `<div class="kpi"><div class="k">${k}</div><div class="v">${v}</div></div>`).join("");
  } else {
    const desp = list.filter((t) => t.tipo !== "acerto");
    const tot = desp.reduce((a, t) => a + Number(t.valor), 0), mine = desp.reduce((a, t) => a + (shares(t)[me] || 0), 0);
    $("#ext-totals").innerHTML = [["Lançamentos", list.length], ["Total da casa", brl(tot)], ["Sua parte", brl(mine)], ["Você pagou", brl(desp.filter((t) => t.pago_por === me).reduce((a, t) => a + Number(t.valor), 0))]]
      .map(([k, v]) => `<div class="kpi"><div class="k">${k}</div><div class="v">${v}</div></div>`).join("");
  }
  const pending = new Set(store.outbox.map((o) => o.obj.id));
  let html = "", cur = "";
  for (const t of list) {
    const key = String(t.data).slice(0, 7);
    if (key !== cur) { cur = key; html += `<li class="month-sep">${MONTHS_FULL[+key.slice(5) - 1]} ${key.slice(0, 4)}</li>`; }
    const dot = pending.has(t.id) ? `<span class="pending-dot" title="ainda não subiu para a planilha"></span>` : "";
    if (kind === "pessoal") {
      const icon = t.origem === "foto" ? "📷 " : t.origem === "texto" || t.origem === "muse" ? "💬 " : "";
      html += `<li class="tx" data-id="${esc(t.id)}" tabindex="0"><span class="desc">${icon}${esc(t.descricao || t.categoria)}${dot}</span>
        <span class="amt ${t.tipo === "Receita" ? "in" : ""}">${t.tipo === "Receita" ? "+" : "−"} ${brl(t.valor)}</span>
        <span class="meta">${fmtDate(t.data)} · ${esc(t.categoria)}${t.pagamento ? " · " + esc(t.pagamento) : ""}</span></li>`;
    } else if (t.tipo === "acerto") {
      html += `<li class="tx" data-id="${esc(t.id)}" tabindex="0"><span class="desc">💸 Acerto${dot}</span><span class="amt">${brl(t.valor)}</span>
        <span class="meta">${fmtDate(t.data)} · ${esc(store.memberName(t.pago_por))} pagou ${esc(store.memberName(t.para))}</span></li>`;
    } else {
      html += `<li class="tx" data-id="${esc(t.id)}" tabindex="0"><span class="desc">${t.fixa_id ? "📌 " : ""}${esc(t.descricao || t.categoria)}${dot}</span>
        <span class="amt">${brl(t.valor)}</span>
        <span class="meta">${fmtDate(t.data)} · ${esc(t.categoria)} · pagou: ${esc(store.memberName(t.pago_por))} · sua parte ${brl(shares(t)[me] || 0)}</span></li>`;
    }
  }
  const ul = $("#ext-list");
  ul.innerHTML = html || `<li class="muted small center">Nenhum lançamento neste período. Toque no ＋ para lançar.</li>`;
  $$(".tx", ul).forEach((li) => {
    const open = () => editTx(kind, list.find((x) => x.id === li.dataset.id));
    li.addEventListener("click", open); li.addEventListener("keydown", (e) => e.key === "Enter" && open());
  });
}

function editTx(kind, t) {
  const d = $("#edit-dialog"), form = $("#edit-form");
  const copy = { ...t };
  if (t.tipo === "acerto") {
    form.innerHTML = `<h3>Acerto de ${brl(t.valor)}</h3><p class="small">${esc(store.memberName(t.pago_por))} pagou ${esc(store.memberName(t.para))} em ${fmtDate(t.data)}.</p>
      <div class="row"><button type="button" class="btn danger" id="ed-del">Excluir</button><button type="button" class="btn secondary grow" id="ed-cancel">Fechar</button></div>`;
  } else {
    form.innerHTML = `<h3>Editar lançamento</h3>${txFormHTML(kind, copy)}
      <div class="row"><button type="button" class="btn danger" id="ed-del">Excluir</button>
      <button type="button" class="btn secondary" id="ed-cancel">Cancelar</button>
      <button type="button" class="btn primary grow" id="ed-save">Salvar</button></div>`;
  }
  const read = t.tipo === "acerto" ? null : bindForm(form, kind, copy);
  $("#ed-cancel").onclick = () => d.close();
  $("#ed-del").onclick = async () => {
    if (!confirm("Excluir este lançamento?")) return;
    await store.put(kind, "Lançamentos", { id: t.id, excluido: 1 }); d.close(); toast("Excluído.");
  };
  if (read) $("#ed-save").onclick = async () => {
    const err = read(); if (err) return toast(err);
    await store.put(kind, "Lançamentos", toRecord(kind, copy)); d.close(); toast("Salvo.");
  };
  d.showModal();
}

// ================================================================ FIXAS
$("#btn-new-fixa").addEventListener("click", () => editFixa({ pago_por: store.me.email, divisao: { modo: "igual" }, ativa: 1 }));

function editFixa(f) {
  const d = $("#fixa-dialog"), form = $("#fixa-form");
  const copy = { ...f };
  form.innerHTML = `<h3>${f.id ? "Editar" : "Nova"} conta fixa</h3>
    <div class="draft-grid">
      <div class="full"><label>Nome</label><input name="nome" value="${esc(f.nome)}" placeholder="ex.: Aluguel, Internet, Luz" required></div>
      <div><label>Valor padrão (R$)</label><input name="valor" type="number" step="0.01" min="0" inputmode="decimal" value="${f.valor ?? ""}"></div>
      <div><label>Vence dia</label><input name="dia" type="number" min="1" max="31" inputmode="numeric" value="${esc(f.dia)}"></div>
    </div>
    <div id="fixa-split"></div>
    <label class="small" style="display:block;margin-top:8px"><input type="checkbox" id="fixa-ativa" ${Number(f.ativa) !== 0 ? "checked" : ""} style="width:auto"> ativa</label>
    <div class="row">${f.id ? `<button type="button" class="btn danger" id="fx-del">Excluir</button>` : ""}
      <button type="button" class="btn secondary" id="fx-cancel">Cancelar</button>
      <button type="button" class="btn primary grow" id="fx-save">Salvar</button></div>`;
  // reaproveita os campos de categoria / quem paga / divisão do formulário da casa
  const tmp = document.createElement("div");
  tmp.innerHTML = txFormHTML("casa", { ...copy, valor: copy.valor || 1 });
  const keep = document.createElement("div");
  keep.className = "draft-grid";
  keep.append(tmp.querySelector('[name="categoria"]').parentElement, tmp.querySelector('[name="pago_por"]').parentElement);
  $("#fixa-split", form).append(keep, tmp.querySelector(".split"));
  const read = bindForm(form, "casa", copy, { fixa: true });
  $("#fx-cancel").onclick = () => d.close();
  if ($("#fx-del")) $("#fx-del").onclick = async () => { if (confirm("Excluir esta conta fixa?")) { await store.put("casa", "Fixas", { id: f.id, excluido: 1 }); d.close(); } };
  $("#fx-save").onclick = async () => {
    const nome = form.querySelector('[name="nome"]').value.trim();
    if (!nome) return toast("Dê um nome para a conta.");
    const err = read(); if (err) return toast(err);   // valor pode ficar em branco (ex.: luz varia)
    await store.put("casa", "Fixas", { id: f.id, nome, categoria: copy.categoria, valor: copy.valor > 0 ? copy.valor : "",
      dia: form.querySelector('[name="dia"]').value, pago_por: copy.pago_por, divisao: copy.divisao,
      ativa: $("#fixa-ativa").checked ? 1 : 0, excluido: 0 });
    d.close(); toast("📌 Conta fixa salva.");
  };
  d.showModal();
}

// ================================================================ AJUSTES
function renderAjustes() {
  $("#acc-info").innerHTML = backend.demo ? "🧪 Modo demonstração: os dados ficam só neste navegador." : `Conectado como <b>${esc(store.me.email)}</b>`;
  const pu = backend.sheetUrl(store.p.id), cu = store.c && backend.sheetUrl(store.c.id);
  $("#lnk-sheet-p").hidden = !pu; if (pu) $("#lnk-sheet-p").href = pu;
  $("#lnk-sheet-c").hidden = !cu; if (cu) $("#lnk-sheet-c").href = cu;

  $("#card-casa").hidden = !store.c;
  if (store.c) {
    $("#members").innerHTML = store.members.map((m) => `<li>${m.email === store.me.email ? "🙋" : "👤"} ${esc(store.memberName(m.email))} <span class="muted">${esc(m.email)}</span></li>`).join("");
    $("#casa-cats").innerHTML = cats("casa").map((c) => `<li>${esc(c.nome)}<button data-cc="${esc(c.nome)}" aria-label="Remover ${esc(c.nome)}">✕</button></li>`).join("");
    $$("[data-cc]").forEach((b) => b.onclick = async () => {
      const c = store.live(store.c.Categorias).find((x) => x.nome === b.dataset.cc);
      if (c && confirm(`Remover a categoria "${c.nome}"?`)) await store.put("casa", "Categorias", { id: c.id, excluido: 1 });
    });
    const fx = store.live(store.c.Fixas);
    $("#fixas-all").innerHTML = fx.length ? fx.map((f) => `<li><span><b>${esc(f.nome)}</b>${Number(f.ativa) === 0 ? " <span class='muted small'>(pausada)</span>" : ""}</span>
      <span class="meta">dia ${esc(f.dia || "—")} · ${f.valor ? brl0(f.valor) : "valor varia"} · ${esc(store.memberName(f.pago_por))}</span>
      <button class="btn secondary" data-fx="${esc(f.id)}">Editar</button></li>`).join("") + `<li><button class="link" id="btn-new-fixa2">+ nova conta fixa</button></li>`
      : `<li><button class="link" id="btn-new-fixa2">+ cadastrar conta fixa</button></li>`;
    $$("[data-fx]").forEach((b) => b.onclick = () => editFixa(store.c.Fixas.find((f) => f.id === b.dataset.fx)));
    $("#btn-new-fixa2").onclick = () => $("#btn-new-fixa").click();
  }

  const seen = Number(store.config("notebook_visto", 0));
  $("#brain-status").innerHTML = backend.demo ? "🧪 Na demonstração um leitor simples faz o papel do notebook."
    : seen && Date.now() - seen < 90000 ? "🟢 Notebook online: textos e fotos são lidos em segundos."
    : seen ? `💤 Notebook offline (visto há ${ago(seen)}). Os pedidos esperam na Caixa de entrada.`
    : "⚪ O notebook ainda não se conectou. Veja LEIA-ME-GOOGLE.md, passo 6.";
  if (document.activeElement?.closest?.("#tab-ajustes")) return;   // não sobrescreve o que está sendo digitado
  $("#set-brain").value = store.config("cerebro", "auto");
  $("#set-model").value = store.config("modelo_claude", "haiku");
  $("#set-savings").value = store.config("meta_economia", 0) || "";
  $("#set-alert").value = Math.round((Number(store.config("alerta", 0.8)) || 0.8) * 100);
  $("#set-payments").value = payments().join("\n");
  $("#cat-list").innerHTML = cats("pessoal").map((c) => `
    <li data-id="${esc(c.id)}"><span>${esc(c.nome)}<br><span class="tp">${c.tipo}</span></span>
      ${c.tipo === "Despesa" ? `<input type="number" min="0" step="10" placeholder="meta/mês" value="${c.meta_mensal ?? ""}" aria-label="Meta mensal de ${esc(c.nome)}">` : "<span></span>"}
      <button class="link" data-del aria-label="Excluir ${esc(c.nome)}">✕</button></li>`).join("");
  $$("#cat-list [data-del]").forEach((b) => b.onclick = async () => {
    const id = b.closest("li").dataset.id;
    if (confirm("Excluir a categoria? Lançamentos antigos continuam com o nome dela.")) await store.put("pessoal", "Categorias", { id, excluido: 1 });
  });
}

$("#set-brain").addEventListener("change", (e) => store.setConfig("cerebro", e.target.value));
$("#set-model").addEventListener("change", (e) => store.setConfig("modelo_claude", e.target.value));

$("#btn-save-settings").addEventListener("click", async () => {
  for (const li of $$("#cat-list li")) {
    const inp = $("input", li); if (!inp) continue;
    const c = store.p.Categorias.find((x) => x.id === li.dataset.id);
    const v = inp.value === "" ? "" : Number(inp.value);
    if (String(v) !== String(c.meta_mensal ?? "")) await store.put("pessoal", "Categorias", { id: c.id, meta_mensal: v });
  }
  await store.setConfig("meta_economia", Number($("#set-savings").value) || 0);
  await store.setConfig("alerta", Math.min(1, Math.max(0.1, (Number($("#set-alert").value) || 80) / 100)));
  await store.setConfig("formas", $("#set-payments").value.split("\n").map((s) => s.trim()).filter(Boolean));
  document.activeElement?.blur();
  toast("✅ Ajustes salvos."); render();
});

$("#btn-new-cat").addEventListener("click", async () => {
  const nome = $("#new-cat-name").value.trim();
  if (!nome) return;
  if (cats("pessoal").some((c) => c.nome.toLowerCase() === nome.toLowerCase())) return toast("Essa categoria já existe.");
  await store.put("pessoal", "Categorias", { nome, tipo: $("#new-cat-type").value, meta_mensal: "", ordem: cats("pessoal").length, excluido: 0 });
  $("#new-cat-name").value = "";
});
$("#btn-new-casa-cat").addEventListener("click", async () => {
  const nome = $("#new-casa-cat").value.trim();
  if (!nome) return;
  if (cats("casa").some((c) => c.nome.toLowerCase() === nome.toLowerCase())) return toast("Essa categoria já existe.");
  await store.put("casa", "Categorias", { nome, ordem: cats("casa").length, excluido: 0 });
  $("#new-casa-cat").value = "";
});

$("#btn-invite").addEventListener("click", async () => {
  const email = $("#invite-email").value.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast("Digite um e-mail válido.");
  try {
    await store.invite(email);
    if (!store.members.some((m) => m.email === email)) await store.put("casa", "Membros", { email, nome: email.split("@")[0].replace(/[._\d]+/g, " ").trim().replace(/^\w/, (c) => c.toUpperCase()) || email, entrou_em: "" });
    $("#invite-email").value = "";
    toast(`📨 Convite enviado para ${email}.`);
  } catch (e) { toastErr(e); }
});

$("#btn-logout").addEventListener("click", () => {
  if (store.outbox.length && !confirm(`Há ${store.outbox.length} alteração(ões) que ainda não subiram e serão perdidas. Sair mesmo assim?`)) return;
  backend.signOut();
  for (const k of Object.keys(localStorage)) if (/^(g_|demo_|mode|scope)/.test(k)) localStorage.removeItem(k);
  location.reload();
});

// ================================================================ "Compartilhar" do Android
async function handleShare() {
  if (!location.search.includes("share=1")) return;
  history.replaceState(null, "", location.pathname);
  try {
    const cache = await caches.open("share-inbox");
    const metaRes = await cache.match("meta");
    if (!metaRes) return;
    const meta = await metaRes.json();
    const imgRes = meta.hasImage ? await cache.match("image") : null;
    const img = imgRes ? new File([await imgRes.blob()], "compartilhado.jpg", { type: imgRes.headers.get("content-type") || "image/jpeg" }) : null;
    await cache.delete("meta"); await cache.delete("image");
    openNew({ text: meta.text || "", photo: img });
    toast("📥 Recebido! Toque em Interpretar.");
  } catch { /* sem nada compartilhado */ }
}

if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
start();
