"use strict";
/*
 * Camada de dados do Finanças IA.
 *
 * Os dados vivem em Planilhas Google no Drive de cada pessoa:
 *   - "Finanças IA — Pessoal": só do dono (privacidade garantida pelo próprio Drive).
 *   - "Finanças IA — Casa":    compartilhada entre os moradores.
 *
 * Toda escrita entra numa fila local (outbox) e é enviada quando há internet e login.
 * Cada registro é uma linha com chave única; reenviar uma operação é seguro
 * (atualiza a linha se ela existir, senão acrescenta) — então a fila nunca duplica.
 */

const SCHEMA = {
  pessoal: {
    "Lançamentos": ["id", "data", "descricao", "categoria", "pagamento", "valor", "tipo", "origem", "criado_em", "atualizado_em", "excluido", "cartao", "parcela", "compra_id"],
    "Categorias": ["id", "nome", "tipo", "meta_mensal", "ordem", "atualizado_em", "excluido"],
    "Config": ["chave", "valor"],
    "Caixa": ["id", "criado_em", "origem", "destino", "texto", "imagem_id", "status", "rascunhos", "cerebro", "erro", "atualizado_em"],
  },
  casa: {
    "Lançamentos": ["id", "data", "descricao", "categoria", "valor", "tipo", "pago_por", "para", "divisao", "fixa_id", "criado_por", "criado_em", "atualizado_em", "excluido"],
    "Fixas": ["id", "nome", "categoria", "valor", "dia", "pago_por", "divisao", "ativa", "atualizado_em", "excluido"],
    "Categorias": ["id", "nome", "ordem", "atualizado_em", "excluido"],
    "Membros": ["email", "nome", "entrou_em"],
  },
};
const JSON_FIELDS = new Set(["divisao", "rascunhos"]);
const keyOf = (tab) => (tab === "Config" ? "chave" : tab === "Membros" ? "email" : "id");

const DEFAULT_CATS = [
  ["Salário", "Receita"], ["Renda Extra", "Receita"], ["Investimentos", "Receita"],
  ["Moradia", "Despesa"], ["Contas da Casa", "Despesa"], ["Internet & Telefone", "Despesa"],
  ["Alimentação", "Despesa"], ["Transporte", "Despesa"], ["Saúde", "Despesa"], ["Educação", "Despesa"],
  ["Lazer", "Despesa"], ["Compras", "Despesa"], ["Assinaturas", "Despesa"], ["Cartão de Crédito", "Despesa"], ["Outros", "Despesa"],
];
const DEFAULT_CASA_CATS = ["Moradia", "Contas da Casa", "Internet & Telefone", "Mercado", "Limpeza", "Manutenção", "Lazer", "Outros"];
const DEFAULT_PAYMENTS = ["Pix", "Cartão de Débito", "Cartão de Crédito", "Dinheiro", "Boleto", "Transferência"];
const DEFAULT_TIPS = [
  "Separe o dinheiro da reserva no dia em que o salário cai — pague-se primeiro.",
  "Reveja suas assinaturas: cancele o que não usou no último mês.",
  "Regra 50/30/20: necessidades, desejos e futuro.",
  "Antes de comprar por impulso, espere 48 horas.",
  "Compare preços de mercado e faça lista antes de sair de casa.",
  "Monte uma reserva de emergência de 3 a 6 meses de gastos.",
  "Negocie internet e telefone uma vez por ano — sempre rola desconto.",
  "Use o cartão de crédito como meio de pagamento, não como renda extra.",
  "Defina metas mensais nas categorias e acompanhe os alertas no painel.",
  "Pequenos gastos diários somam muito: anote até o cafezinho ☕.",
  "Comemore as conquistas — guardar dinheiro também é autocuidado 💚.",
  "Planeje as despesas de fim de ano com antecedência.",
];

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const nowMs = () => Date.now();

class NeedLogin extends Error { constructor() { super("Entre com sua conta Google para sincronizar."); } }
class Offline extends Error { constructor() { super("Sem internet."); } }

function toRow(tab, kind, obj) {
  return SCHEMA[kind][tab].map((c) => {
    const v = obj[c];
    if (v === undefined || v === null) return "";
    if (JSON_FIELDS.has(c) && typeof v !== "string") return JSON.stringify(v);
    if (typeof v === "boolean") return v ? 1 : 0;
    return v;
  });
}

function fromRows(values) {
  if (!values || !values.length) return [];
  const head = values[0].map(String);
  return values.slice(1).filter((r) => r.some((x) => x !== "" && x !== null)).map((r) => {
    const o = {};
    head.forEach((h, i) => {
      let v = r[i] ?? "";
      if (JSON_FIELDS.has(h) && typeof v === "string" && /^[[{]/.test(v.trim())) {
        try { v = JSON.parse(v); } catch { /* mantém texto */ }
      }
      o[h] = v;
    });
    return o;
  });
}

function loadScript(src) {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[src="${src}"]`)) return res();
    const s = document.createElement("script");
    s.src = src; s.async = true; s.onload = res; s.onerror = () => rej(new Offline());
    document.head.appendChild(s);
  });
}

// ===================================================================== Google
class GoogleBackend {
  constructor(cfg) {
    this.cfg = cfg;
    const saved = JSON.parse(localStorage.getItem("g_token") || "null");
    this.token = saved && saved.exp > nowMs() ? saved : null;
    this.demo = false;
  }
  valid() { return !!this.token && this.token.exp > nowMs(); }

  async signIn() {
    await loadScript("https://accounts.google.com/gsi/client");
    return new Promise((resolve, reject) => {
      const client = google.accounts.oauth2.initTokenClient({
        client_id: this.cfg.clientId,
        scope: "https://www.googleapis.com/auth/drive.file openid email profile",
        login_hint: localStorage.getItem("g_email") || undefined,
        callback: (r) => {
          if (r.error) return reject(new Error(r.error_description || r.error));
          this.token = { value: r.access_token, exp: nowMs() + (Number(r.expires_in) - 120) * 1000 };
          localStorage.setItem("g_token", JSON.stringify(this.token));
          resolve();
        },
        error_callback: (e) => reject(new Error(e.message || e.type || "Login cancelado")),
      });
      client.requestAccessToken({ prompt: localStorage.getItem("g_email") ? "" : "consent" });
    });
  }

  signOut() {
    if (this.token && window.google?.accounts?.oauth2) google.accounts.oauth2.revoke(this.token.value, () => {});
    this.token = null;
    localStorage.removeItem("g_token");
  }

  async api(url, opts = {}) {
    if (!this.valid()) throw new NeedLogin();
    let res;
    try {
      res = await fetch(url, { ...opts, headers: { Authorization: `Bearer ${this.token.value}`, ...(opts.headers || {}) } });
    } catch { throw new Offline(); }
    if (res.status === 401) { this.token = null; localStorage.removeItem("g_token"); throw new NeedLogin(); }
    if (!res.ok) {
      let msg = await res.text();
      try { msg = JSON.parse(msg).error.message; } catch { /* texto cru */ }
      throw new Error(`Google (${res.status}): ${String(msg).slice(0, 200)}`);
    }
    if (res.status === 204) return null;
    const ct = res.headers.get("content-type") || "";
    return ct.includes("json") ? res.json() : res.blob();
  }

  async me() {
    const u = await this.api("https://www.googleapis.com/oauth2/v3/userinfo");
    localStorage.setItem("g_email", u.email);
    return { email: u.email.toLowerCase(), name: u.given_name || u.name || u.email.split("@")[0] };
  }

  async find(kind) {
    const q = `appProperties has { key='financasIA' and value='${kind}' } and trashed=false and mimeType='application/vnd.google-apps.spreadsheet'` +
      (kind === "pessoal" ? " and 'me' in owners" : "");
    const r = await this.api(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&orderBy=createdTime`);
    return r.files.length ? r.files[0].id : null;
  }

  async create(kind, title, initial) {
    const tabs = Object.keys(SCHEMA[kind]);
    const ss = await this.api("https://sheets.googleapis.com/v4/spreadsheets", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        properties: { title, locale: "pt_BR" },
        sheets: tabs.map((t) => ({ properties: { title: t, gridProperties: { frozenRowCount: 1 } } })),
      }),
    });
    const id = ss.spreadsheetId;
    await this.api(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values:batchUpdate`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        valueInputOption: "RAW",
        data: tabs.map((t) => ({ range: `'${t}'!A1`, values: [SCHEMA[kind][t], ...(initial[t] || []).map((o) => toRow(t, kind, o))] })),
      }),
    });
    await this.api(`https://www.googleapis.com/drive/v3/files/${id}?fields=id`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ appProperties: { financasIA: kind } }),
    });
    return id;
  }

  async read(id, tabs) {
    const qs = tabs.map((t) => `ranges=${encodeURIComponent(`'${t}'!A1:Z`)}`).join("&");
    const r = await this.api(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values:batchGet?${qs}&valueRenderOption=UNFORMATTED_VALUE`);
    const out = {};
    tabs.forEach((t, i) => (out[t] = fromRows(r.valueRanges[i].values)));
    return out;
  }

  async upsert(id, tab, kind, obj) {
    const key = obj[keyOf(tab)];
    const col = await this.api(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${encodeURIComponent(`'${tab}'!A:A`)}?valueRenderOption=UNFORMATTED_VALUE`);
    const idx = (col.values || []).findIndex((r) => String(r[0]) === String(key));
    const row = toRow(tab, kind, obj);
    if (idx > 0) {
      await this.api(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${encodeURIComponent(`'${tab}'!A${idx + 1}`)}?valueInputOption=RAW`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ values: [row] }),
      });
    } else {
      await this.api(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${encodeURIComponent(`'${tab}'!A1`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ values: [row] }),
      });
    }
  }

  async uploadImage(blob) {
    const meta = { name: `financas-anexo-${Date.now()}.jpg`, mimeType: blob.type || "image/jpeg", appProperties: { financasIA: "anexo" } };
    const fd = new FormData();
    fd.append("metadata", new Blob([JSON.stringify(meta)], { type: "application/json" }));
    fd.append("file", blob);
    const r = await this.api("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", { method: "POST", body: fd });
    return r.id;
  }

  async share(id, email, message) {
    await this.api(`https://www.googleapis.com/drive/v3/files/${id}/permissions?sendNotificationEmail=true&emailMessage=${encodeURIComponent(message)}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "user", role: "writer", emailAddress: email }),
    });
  }

  /** Seletor do Google Drive: necessário para abrir a planilha da Casa criada por outra pessoa. */
  async pick() {
    await loadScript("https://apis.google.com/js/api.js");
    await new Promise((r) => gapi.load("picker", r));
    return new Promise((resolve) => {
      const view = new google.picker.DocsView(google.picker.ViewId.SPREADSHEETS).setQuery("Finanças IA — Casa").setMode(google.picker.DocsViewMode.LIST);
      new google.picker.PickerBuilder()
        .addView(view)
        .setOAuthToken(this.token.value)
        .setDeveloperKey(this.cfg.apiKey)
        .setAppId(this.cfg.appId)
        .setLocale("pt-BR")
        .setTitle("Escolha a planilha \"Finanças IA — Casa\"")
        .setCallback((d) => {
          if (d.action === google.picker.Action.PICKED) resolve(d.docs[0].id);
          if (d.action === google.picker.Action.CANCEL) resolve(null);
        })
        .build().setVisible(true);
    });
  }

  sheetUrl(id) { return `https://docs.google.com/spreadsheets/d/${id}/edit`; }
}

// ===================================================================== Demonstração
/** Mesmo contrato do GoogleBackend, mas guarda tudo no navegador. Serve para conhecer o app sem login. */
class DemoBackend {
  constructor() { this.demo = true; this.db = JSON.parse(localStorage.getItem("demo_db") || "{}"); this.images = {}; }
  save() { localStorage.setItem("demo_db", JSON.stringify(this.db)); }
  valid() { return true; }
  async signIn() {}
  signOut() { localStorage.removeItem("demo_db"); }
  async me() { return { email: "voce@demo", name: "Você" }; }
  async find(kind) { return Object.keys(this.db).find((k) => this.db[k].kind === kind) || null; }
  async create(kind, title, initial) {
    const id = `demo-${kind}-${uid().slice(0, 8)}`;
    const tabs = {};
    for (const t of Object.keys(SCHEMA[kind])) tabs[t] = [SCHEMA[kind][t], ...(initial[t] || []).map((o) => toRow(t, kind, o))];
    this.db[id] = { kind, title, tabs };
    this.save();
    return id;
  }
  async read(id, tabs) {
    const out = {};
    for (const t of tabs) out[t] = fromRows(this.db[id]?.tabs[t] || []);
    return out;
  }
  async upsert(id, tab, kind, obj) {
    const rows = this.db[id].tabs[tab];
    const row = toRow(tab, kind, obj);
    const i = rows.findIndex((r, n) => n > 0 && String(r[0]) === String(obj[keyOf(tab)]));
    if (i > 0) rows[i] = row; else rows.push(row);
    this.save();
  }
  async uploadImage(blob) { const id = `img-${uid().slice(0, 6)}`; this.images[id] = blob; return id; }
  async share() {}
  async pick() { return this.find("casa"); }
  sheetUrl() { return null; }
}

// ===================================================================== Store
class Store {
  constructor(backend) {
    this.b = backend;
    this.ns = backend.demo ? "demo" : "g";
    const cache = JSON.parse(localStorage.getItem(`${this.ns}_cache`) || "null");
    this.me = cache?.me || null;
    this.p = cache?.p || null;     // { id, "Lançamentos": [], "Categorias": [], "Config": [], "Caixa": [] }
    this.c = cache?.c || null;     // planilha da Casa (ou null)
    this.outbox = JSON.parse(localStorage.getItem(`${this.ns}_outbox`) || "[]");
    this.listeners = new Set();
    this.syncing = false;
    this.lastError = null;
  }

  onChange(fn) { this.listeners.add(fn); }
  emit() { this.listeners.forEach((f) => f()); }
  persist() {
    localStorage.setItem(`${this.ns}_cache`, JSON.stringify({ me: this.me, p: this.p, c: this.c }));
    localStorage.setItem(`${this.ns}_outbox`, JSON.stringify(this.outbox));
  }
  get ready() { return !!(this.me && this.p); }

  // ----------------------------------------------------------- leitura
  config(key, fallback = null) {
    const r = this.p?.Config?.find((x) => x.chave === key);
    if (!r || r.valor === "") return fallback;
    try { return JSON.parse(r.valor); } catch { return r.valor; }
  }
  live(rows) { return (rows || []).filter((r) => !Number(r.excluido)); }
  get members() { return this.c ? this.c.Membros : []; }
  memberName(email) {
    if (!email) return "—";
    if (email === this.me?.email) return "Você";
    return this.members.find((m) => m.email === email)?.nome || email.split("@")[0];
  }

  // ----------------------------------------------------------- sincronização
  /** Baixa tudo do Google (criando a planilha pessoal na primeira vez). */
  async refresh() {
    if (this.syncing) return;
    this.syncing = true;
    try {
      await this.flush();
      this.me = await this.b.me();
      let pid = this.p?.id && this.p.owner === this.me.email ? this.p.id : await this.b.find("pessoal");
      if (!pid) pid = await this.createPersonal();
      const pdata = await this.b.read(pid, Object.keys(SCHEMA.pessoal));
      this.p = { id: pid, owner: this.me.email, ...pdata };
      const cid = this.config("casa_id");
      if (cid) {
        try {
          const cdata = await this.b.read(cid, Object.keys(SCHEMA.casa));
          this.c = { id: cid, ...cdata };
        } catch (e) {
          if (e instanceof Offline || e instanceof NeedLogin) throw e;
          this.c = null; // sem acesso (removido da casa?)
          this.lastError = `Não consegui abrir a planilha da Casa: ${e.message}`;
        }
      } else this.c = null;
      this.applyOutbox();
      this.lastError = null;
      this.persist();
    } finally {
      this.syncing = false;
      this.emit();
    }
  }

  async createPersonal() {
    const t = nowMs();
    const initial = {
      "Categorias": DEFAULT_CATS.map(([nome, tipo], i) => ({ id: uid(), nome, tipo, meta_mensal: "", ordem: i, atualizado_em: t, excluido: 0 })),
      "Config": [
        ["formas", JSON.stringify(DEFAULT_PAYMENTS)], ["dicas", JSON.stringify(DEFAULT_TIPS)], ["cerebro", "auto"],
        ["modelo_claude", "haiku"], ["alerta", 0.8], ["meta_economia", 0],
      ].map(([chave, valor]) => ({ chave, valor })),
    };
    return this.b.create("pessoal", `Finanças IA — Pessoal (${this.me.name})`, initial);
  }

  /** Envia a fila de escritas pendentes. Para no primeiro erro de rede/login (tenta de novo depois). */
  async flush() {
    while (this.outbox.length) {
      const op = this.outbox[0];
      await this.b.upsert(op.sheet, op.tab, op.kind, op.obj);
      this.outbox.shift();
      this.persist();
    }
  }

  /** Reaplica, sobre os dados baixados, as escritas que ainda não subiram (para a tela não "voltar no tempo"). */
  applyOutbox() {
    for (const op of this.outbox) {
      const target = op.kind === "pessoal" ? this.p : this.c;
      if (target && target.id === op.sheet) this.localUpsert(target, op.tab, op.obj);
    }
  }

  localUpsert(target, tab, obj) {
    const k = keyOf(tab);
    const arr = target[tab] || (target[tab] = []);
    const i = arr.findIndex((r) => String(r[k]) === String(obj[k]));
    if (i >= 0) arr[i] = { ...arr[i], ...obj }; else arr.push(obj);
  }

  /** Grava um registro (local na hora; Google assim que possível). */
  async put(kind, tab, obj) {
    const target = kind === "pessoal" ? this.p : this.c;
    if (!target) throw new Error(kind === "casa" ? "Você ainda não participa de uma Casa." : "Dados ainda não carregados.");
    if (keyOf(tab) === "id" && !obj.id) obj.id = uid();
    if (SCHEMA[kind][tab].includes("atualizado_em")) obj.atualizado_em = nowMs();
    const full = { ...(target[tab]?.find((r) => String(r[keyOf(tab)]) === String(obj[keyOf(tab)])) || {}), ...obj };
    this.localUpsert(target, tab, full);
    this.outbox.push({ sheet: target.id, kind, tab, obj: full });
    this.persist();
    this.emit();
    this.flush().then(() => this.emit()).catch((e) => { this.lastError = e.message; this.emit(); });
    return full;
  }

  setConfig(chave, valor) {
    return this.put("pessoal", "Config", { chave, valor: typeof valor === "string" ? valor : JSON.stringify(valor) });
  }

  // ----------------------------------------------------------- Casa
  async createCasa() {
    const t = nowMs();
    const id = await this.b.create("casa", "Finanças IA — Casa", {
      "Categorias": DEFAULT_CASA_CATS.map((nome, i) => ({ id: uid(), nome, ordem: i, atualizado_em: t, excluido: 0 })),
      "Membros": [{ email: this.me.email, nome: this.me.name, entrou_em: t }],
    });
    await this.setConfig("casa_id", id);
    await this.refresh();
    return id;
  }

  async joinCasa() {
    const id = await this.b.pick();
    if (!id) return false;
    const data = await this.b.read(id, Object.keys(SCHEMA.casa));
    if (!data.Membros) throw new Error("Essa planilha não parece ser uma Casa do Finanças IA.");
    this.c = { id, ...data };
    if (!data.Membros.some((m) => m.email === this.me.email)) {
      await this.put("casa", "Membros", { email: this.me.email, nome: this.me.name, entrou_em: nowMs() });
    }
    await this.setConfig("casa_id", id);
    await this.refresh();
    return true;
  }

  async invite(email) {
    if (!this.c) throw new Error("Crie a Casa primeiro.");
    await this.b.share(this.c.id, email.trim(),
      `${this.me.name} te convidou para dividir as contas da casa no Finanças IA. Abra o app, entre com esta conta Google e toque em "Entrar numa Casa".`);
  }

  // ----------------------------------------------------------- Caixa de entrada (IA no notebook)
  async enqueueAI({ destino, texto, image }) {
    let imagem_id = "";
    if (image) {
      if (!navigator.onLine && !this.b.demo) throw new Offline();
      imagem_id = await this.b.uploadImage(image);
    }
    const item = { id: uid(), criado_em: nowMs(), origem: image ? "foto" : "texto", destino, texto: texto || "", imagem_id, status: "fila", rascunhos: "", cerebro: "", erro: "" };
    await this.put("pessoal", "Caixa", item);
    return item.id;
  }

  async pollCaixa() {
    if (!this.p || !this.b.valid()) return;
    const r = await this.b.read(this.p.id, ["Caixa", "Config"]);
    this.p.Caixa = r.Caixa;
    this.p.Config = r.Config;
    this.applyOutbox();
    this.persist();
    this.emit();
  }
}

// ===================================================================== notebook simulado (só na demonstração)
/** Na demonstração não há notebook: um leitor simples de texto faz o papel da IA. */
function demoProcess(store) {
  const pend = (store.p?.Caixa || []).filter((x) => x.status === "fila");
  const today = new Date();
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const KW = [
    [/mercado|supermercado|padaria|restaurante|almo[cç]|lanche|ifood|caf[eé]/i, "Alimentação", "Mercado"],
    [/uber|99|gasolina|combust[ií]vel|[oô]nibus|estacionamento/i, "Transporte", "Outros"],
    [/farm[aá]cia|drogaria|rem[eé]dio|consulta|m[eé]dico/i, "Saúde", "Outros"],
    [/luz|energia|[aá]gua|g[aá]s|condom[ií]nio/i, "Contas da Casa", "Contas da Casa"],
    [/internet|celular|telefone/i, "Internet & Telefone", "Internet & Telefone"],
    [/aluguel/i, "Moradia", "Moradia"],
    [/netflix|spotify|assinatura/i, "Assinaturas", "Outros"],
    [/limpeza|detergente|sab[aã]o/i, "Compras", "Limpeza"],
  ];
  const PAY = [[/pix/i, "Pix"], [/d[eé]bito/i, "Cartão de Débito"], [/cr[eé]dito|cart[aã]o/i, "Cartão de Crédito"], [/dinheiro|esp[eé]cie/i, "Dinheiro"], [/boleto/i, "Boleto"]];
  for (const it of pend) {
    if (it.imagem_id) {
      store.put("pessoal", "Caixa", { ...it, status: "erro", erro: "Na demonstração as fotos não são lidas. No app de verdade, o notebook lê a foto com IA." });
      continue;
    }
    const parts = String(it.texto).split(/\s+e\s+|,|;|\n/).filter((s) => /\d/.test(s));
    const items = parts.map((s) => {
      const n = s.match(/(\d+(?:[.,]\d{1,2})?)/);
      const kw = KW.find(([re]) => re.test(s));
      const pay = PAY.find(([re]) => re.test(s));
      const d = new Date(today);
      if (/anteontem/i.test(s)) d.setDate(d.getDate() - 2); else if (/ontem/i.test(s)) d.setDate(d.getDate() - 1);
      const receita = /recebi|sal[aá]rio|ganhei/i.test(s);
      return {
        date: iso(d), amount: n ? parseFloat(n[1].replace(",", ".")) : 0,
        description: s.trim().replace(/^\w/, (c) => c.toUpperCase()).slice(0, 80),
        category: receita ? "Salário" : (it.destino === "casa" ? (kw ? kw[2] : "Outros") : (kw ? kw[1] : "Outros")),
        payment: pay ? pay[1] : "", type: receita ? "Receita" : "Despesa",
      };
    }).filter((x) => x.amount > 0);
    store.put("pessoal", "Caixa", { ...it, status: items.length ? "pronto" : "erro", rascunhos: items, cerebro: "demonstração",
      erro: items.length ? "" : "Não encontrei valores. Ex.: \"mercado 45,90 no pix\"" });
  }
  if (pend.length) store.setConfig("notebook_visto", Date.now());
}

window.Fin = { demoProcess, SCHEMA, Store, GoogleBackend, DemoBackend, NeedLogin, Offline, uid, nowMs, DEFAULT_PAYMENTS };
