/* Saving and reading data.
   With Supabase keys in config.js data goes to the online database.
   Without them it stays in this browser (demo mode). */
const Store = (() => {
  const live = !!(CONFIG.supabaseUrl && CONFIG.supabaseKey);
  const mem = {};
  const get = (k, d) => { try { const v = localStorage.getItem("mt_"+k); return v ? JSON.parse(v) : (mem[k] ?? d); } catch { return mem[k] ?? d; } };
  const set = (k, v) => { mem[k] = v; try { localStorage.setItem("mt_"+k, JSON.stringify(v)); } catch {} };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID()
    : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ Math.random()*16 >> c/4).toString(16)));

  async function api(path, opts = {}, asOwner = false) {
    const headers = { apikey: CONFIG.supabaseKey, "Content-Type": "application/json", ...opts.headers };
    if (asOwner) headers.Authorization = "Bearer " + (await token());
    const res = await fetch(CONFIG.supabaseUrl + path, { ...opts, headers });
    if (!res.ok) throw new Error("Server said " + res.status);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  /* owner login */
  const session = () => get("session", null);
  const keep = s => set("session", { access: s.access_token, refresh: s.refresh_token, until: Date.now() + (s.expires_in - 60) * 1000 });
  async function login(email, password) {
    keep(await api("/auth/v1/token?grant_type=password", { method:"POST", body: JSON.stringify({ email, password }) }));
  }
  async function token() {
    let s = session();
    if (!s) throw new Error("Please log in");
    if (Date.now() > s.until) {
      keep(await api("/auth/v1/token?grant_type=refresh_token", { method:"POST", body: JSON.stringify({ refresh_token: s.refresh }) }));
      s = session();
    }
    return s.access;
  }
  const logout = () => set("session", null);

  async function saveOrder(order, asOwner = false) {
    if (live) return api("/rest/v1/orders", { method:"POST", headers:{ Prefer:"return=minimal" }, body: JSON.stringify(order) }, asOwner);
    set("orders", [...get("orders", []), order]);
  }
  async function updateOrder(id, changes) {
    if (live) return api("/rest/v1/orders?id=eq." + id, { method:"PATCH", body: JSON.stringify(changes) }, true);
    set("orders", get("orders", []).map(o => o.id === id ? { ...o, ...changes } : o));
  }
  function saveEvent(ev) {
    if (live) return api("/rest/v1/events", { method:"POST", keepalive:true, headers:{ Prefer:"return=minimal" }, body: JSON.stringify(ev) }).catch(() => {});
    set("events", [...get("events", []), ev].slice(-5000));
  }
  async function readAll(table) {
    if (!live) return get(table, []);
    let rows = [], page;
    do {
      page = await api(`/rest/v1/${table}?select=*&order=created_at.desc&limit=1000&offset=${rows.length}`, {}, true);
      rows = rows.concat(page);
    } while (page.length === 1000);
    return rows;
  }
  return { live, get, set, uid, login, logout, session, saveOrder, updateOrder, saveEvent, readAll };
})();

/* small helpers used everywhere */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const rupee = n => "₹" + Number(n || 0).toLocaleString("en-IN");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const product = id => PRODUCTS.find(p => p.id === id);
const wa = (text, phone = CONFIG.phone) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
const orderCode = () => "MT-" + Date.now().toString(36).slice(-5).toUpperCase();
