/* Owner's side: counter billing (POS), orders, sales and product insights. */
const app = $("#app"), receipt = $("#receipt");
let tab = "bill", bill = [], form = { discount:0, name:"", phone:"", payment:"Cash" }, range = 7, sample = null;

/* ---------- login ---------- */
function start() {
  if (Store.live && !Store.session()) return loginScreen();
  Store.set("isOwner", true);           // the owner's own browsing isn't counted
  $("#views").hidden = false;
  $("#logout").hidden = !Store.live;
  $("#mode").textContent = Store.live ? "" :
    "Demo mode: orders and insights are saved only in this browser. Add the Supabase keys (see README) before real use.";
  show(tab);
}
function loginScreen(error = "") {
  $("#views").hidden = true;
  app.innerHTML = `<form id="login" class="narrow"><h2>Log in</h2>
    <label>Email<input name="email" type="email" required autocomplete="username"></label>
    <label>Password<input name="password" type="password" required autocomplete="current-password"></label>
    <button class="btn wide">Log in</button><p role="alert">${esc(error)}</p></form>`;
  $("#login").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    try { await Store.login(f.get("email"), f.get("password")); start(); }
    catch { loginScreen("That didn't work. Check the email and password."); }
  };
}
$("#logout").onclick = () => { Store.logout(); location.reload(); };

function show(name) {
  tab = name;
  $$("[data-tab]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === name));
  ({ bill: drawBill, orders: drawOrders, insights: drawInsights })[name]()
    ?.catch?.(() => app.innerHTML = `<p class="narrow">Couldn't load. Check your internet, or log out and log in again.</p>`);
}
$("#views").onclick = e => { if (e.target.dataset.tab) show(e.target.dataset.tab); };

/* ---------- POS ---------- */
const billSubtotal = () => bill.reduce((t,l) => t + l.price * l.qty, 0);
const billDiscount = () => Math.min(billSubtotal(), Math.max(0, Math.round(+form.discount || 0)));

function drawBill() {
  app.innerHTML = `<div class="pos">
    <section><input id="find" type="search" placeholder="Search items" aria-label="Search items"><div id="tiles"></div></section>
    <section id="slip"></section></div>`;
  const tiles = () => {
    const q = $("#find").value.toLowerCase();
    $("#tiles").innerHTML = PRODUCTS.flatMap(p => p.sizes.map((s,i) => ({ p, s, i })))
      .filter(({p,s}) => s.price != null && (p.name + p.flavour + p.cat).toLowerCase().includes(q))
      .map(({p,s,i}) => `<button data-sell="${p.id}" data-size="${i}"><b>${esc(p.name)}</b><span>${s.label}</span><strong>${rupee(s.price)}</strong></button>`).join("");
  };
  $("#find").oninput = tiles;
  tiles(); drawSlip();
}

function drawSlip() {
  const total = billSubtotal() - billDiscount();
  $("#slip").innerHTML = `<h2>Bill</h2>
    ${bill.length ? `<ul class="lines">${bill.map((l,i) => `<li><span><b>${esc(l.name)}</b><small>${l.size}, ${rupee(l.price)}</small></span>
      <span class="qty"><button data-step="-1" data-i="${i}" aria-label="One less">−</button>${l.qty}<button data-step="1" data-i="${i}" aria-label="One more">+</button></span>
      <strong>${rupee(l.price*l.qty)}</strong></li>`).join("")}</ul>` : "<p>Tap an item to add it.</p>"}
    <label>Discount (₹)<input data-f="discount" type="number" min="0" value="${esc(form.discount)}"></label>
    <label>Customer name (optional)<input data-f="name" value="${esc(form.name)}"></label>
    <label>Mobile, for WhatsApp receipt (optional)<input data-f="phone" inputmode="numeric" maxlength="10" value="${esc(form.phone)}"></label>
    <label>Paid by<select data-f="payment">${["Cash","UPI"].map(m => `<option ${m===form.payment?"selected":""}>${m}</option>`).join("")}</select></label>
    <p class="total"><span>To pay</span><strong id="toPay">${rupee(total)}</strong></p>
    <div id="qr"></div>
    <button class="btn wide" id="pay" ${bill.length?"":"disabled"}>Mark paid and save</button>`;
  drawQR(total);
  $$("[data-f]").forEach(el => el.oninput = () => {
    form[el.dataset.f] = el.value;
    const t = billSubtotal() - billDiscount();
    $("#toPay").textContent = rupee(t);
    drawQR(t);
  });
  $("#pay").onclick = saveBill;
}

let qrLoading;
function drawQR(total) {
  const el = $("#qr");
  el.innerHTML = "";
  if (form.payment !== "UPI" || !total) return;
  if (!CONFIG.upiId) { el.innerHTML = `<p class="fine">Add the UPI ID in js/config.js to show a payment QR here.</p>`; return; }
  qrLoading ||= new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
    s.onload = ok; s.onerror = no; document.head.append(s);
  });
  qrLoading.then(() => {
    el.innerHTML = "";
    new QRCode(el, { text:`upi://pay?pa=${encodeURIComponent(CONFIG.upiId)}&pn=${encodeURIComponent(CONFIG.name)}&am=${total}&cu=INR`, width:180, height:180 });
  }).catch(() => el.textContent = "Couldn't load the QR. Check your internet.");
}

async function saveBill() {
  const button = $("#pay");
  button.disabled = true;
  const sub = billSubtotal(), discount = billDiscount();
  const order = { id: Store.uid(), code: orderCode(), created_at: new Date().toISOString(), source:"counter",
    name: form.name, phone: form.phone, address:"", wanted_date:null, note:"", items: bill, subtotal: sub, discount,
    total: sub - discount, payment: form.payment, paid:true, status:"done" };
  try { await Store.saveOrder(order, true); }
  catch { button.disabled = false; return alert("Couldn't save the bill. Check your internet and try again."); }
  bill = []; form = { discount:0, name:"", phone:"", payment:"Cash" };
  drawSlip(); showReceipt(order);
}

function showReceipt(o) {
  const when = new Date(o.created_at).toLocaleString("en-IN", { dateStyle:"medium", timeStyle:"short" });
  const text = [`${CONFIG.name}, receipt ${o.code}`, when, ...o.items.map(i => `${i.qty} × ${i.name} (${i.size}) ${rupee(i.qty*i.price)}`),
    o.discount ? `Discount: -${rupee(o.discount)}` : "", `Total: ${rupee(o.total)}`, o.paid ? `Paid by ${o.payment}` : "Not paid yet", "Thank you!"].filter(Boolean).join("\n");
  const phone = /^[6-9]\d{9}$/.test(o.phone) ? "91" + o.phone : "";
  receipt.innerHTML = `<div id="paper"><h2>${CONFIG.name}</h2><p>${CONFIG.phoneShown}</p>
    <p>Receipt ${esc(o.code)}<br>${when}</p>
    <table>${o.items.map(i => `<tr><td>${+i.qty} × ${esc(i.name)} (${esc(i.size)})</td><td>${rupee(i.qty*i.price)}</td></tr>`).join("")}
    ${o.discount ? `<tr><td>Discount</td><td>-${rupee(o.discount)}</td></tr>` : ""}
    <tr><th>Total</th><th>${rupee(o.total)}</th></tr></table>
    <p>${o.paid ? "Paid by " + esc(o.payment) : "Not paid yet"}. Thank you!</p></div>
    <div class="actions"><a class="btn small" target="_blank" rel="noopener" href="${wa(text, phone)}">WhatsApp</a>
    <button class="btn small" onclick="print()">Print or save PDF</button><button class="link" onclick="receipt.close()">Close</button></div>`;
  receipt.showModal();
}

/* ---------- orders and sales ---------- */
let orders = [];
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
/* online orders come from the public internet, so re-check their total against the menu */
const mismatch = o => o.source === "online" && o.total !== o.items.reduce((t,i) =>
  t + (product(i.id)?.sizes.find(s => s.label === i.size)?.price ?? NaN) * i.qty, 0);

async function drawOrders() {
  orders = (await Store.readAll("orders")).sort((a,b) => b.created_at.localeCompare(a.created_at));
  if (tab !== "orders") return;
  const today = orders.filter(o => o.paid && o.status !== "cancelled" && sameDay(o.created_at, Date.now()));
  const sold = {};
  today.forEach(o => o.items.forEach(i => sold[i.name] = (sold[i.name] || 0) + +i.qty));
  const best = Object.entries(sold).sort((a,b) => b[1]-a[1])[0];
  app.innerHTML = `
    <div class="stats">
      <p><strong>${rupee(today.reduce((t,o) => t+o.total, 0))}</strong>paid sales today</p>
      <p><strong>${today.length}</strong>paid bills today</p>
      <p><strong>${best ? esc(best[0]) : "None yet"}</strong>best seller today</p>
    </div>
    <div class="actions"><button class="btn small" id="refresh">Refresh</button><button class="link" id="csv">Download as spreadsheet (CSV)</button></div>
    ${orders.length ? orders.map(o => `
      <article class="order ${o.status}">
        <h3>${esc(o.code)} <small>${o.source}, ${new Date(o.created_at).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}</small></h3>
        <p>${o.items.map(i => `${+i.qty} × ${esc(i.name)} (${esc(i.size)})`).join(", ")}</p>
        ${o.source === "online" ? `<p>${esc(o.name)}, <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a><br>${esc(o.address)}<br>Wanted on ${esc(o.wanted_date)}${o.note ? "<br>Note: " + esc(o.note) : ""}</p>` : ""}
        ${mismatch(o) ? `<p class="warn">The total doesn't match the menu prices. Check before accepting.</p>` : ""}
        <div class="actions"><strong>${rupee(o.total)}</strong>
          <label>Status<select data-status="${o.id}">${["new","confirmed","done","cancelled"].map(s => `<option ${s===o.status?"selected":""}>${s}</option>`).join("")}</select></label>
          <label>Payment<select data-paid="${o.id}">${["Not paid","Cash","UPI"].map(s => `<option ${s===(o.paid?o.payment:"Not paid")?"selected":""}>${s}</option>`).join("")}</select></label>
          <button class="link" data-receipt="${o.id}">Receipt</button></div>
      </article>`).join("") : "<p>No orders yet. Place one from the website or bill one at the counter.</p>"}`;
  $("#refresh").onclick = () => show("orders");
  $("#csv").onclick = downloadCSV;
}

function downloadCSV() {
  const cell = v => { let s = String(v ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g,'""')}"`; };
  const rows = [["Code","Date","Source","Name","Phone","Items","Total","Paid by","Status"], ...orders.map(o => [o.code, new Date(o.created_at).toLocaleString("en-IN"), o.source, o.name, o.phone,
    o.items.map(i => `${i.qty}x ${i.name} ${i.size}`).join("; "), o.total, o.paid ? o.payment : "Not paid", o.status])];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + rows.map(r => r.map(cell).join(",")).join("\n")], { type:"text/csv" }));
  a.download = "melting-theory-orders.csv"; a.click();
}

app.addEventListener("change", async e => {
  const { status, paid } = e.target.dataset;
  if (!status && !paid) return;
  const v = e.target.value;
  try { await Store.updateOrder(status || paid, status ? { status:v } : { paid: v !== "Not paid", payment: v === "Not paid" ? "" : v }); }
  catch { alert("Couldn't save that change."); }
  show("orders");
});

/* ---------- product insights ---------- */
/* Each number counts visits (browser sessions), not repeated taps. */
function summarise(events) {
  return PRODUCTS.map(p => {
    const mine = events.filter(e => e.product_id === p.id);
    const who = type => new Set(mine.filter(e => e.type === type).map(e => e.session));
    const added = who("add"), ordered = who("order");
    const seen = new Set([...who("view"), ...added, ...ordered]);   // adding from a card counts as looking
    const time = mine.filter(e => e.type === "dwell");
    const timed = new Set(time.map(e => e.session)).size;
    return { p, seen: seen.size, added: added.size, ordered: ordered.size,
      lookedLeft: [...seen].filter(s => !added.has(s) && !ordered.has(s)).length,
      addedLeft: [...added].filter(s => !ordered.has(s)).length,
      secs: timed ? Math.round(time.reduce((t,e) => t + e.ms, 0) / timed / 1000) : 0 };
  }).filter(r => r.seen || r.added || r.ordered).sort((a,b) => b.seen - a.seen || b.added - a.added);
}

/* made-up visitors for showing the feature in a presentation; never saved */
function makeSample() {
  const out = [];
  for (let n = 0; n < 160; n++) {
    const created_at = new Date(Date.now() - Math.random() * 6 * 864e5).toISOString();
    for (let k = 0; k < 3; k++) {
      const p = PRODUCTS[Math.floor(Math.random() ** 2 * PRODUCTS.length)];
      const log = (type, ms = 0) => out.push({ session:"s"+n, type, product_id:p.id, ms, created_at });
      log("view"); log("dwell", 3000 + Math.random() * 25000);
      if (p.sizes[0].price != null && Math.random() < .35) { log("add"); if (Math.random() < .4) log("order"); }
    }
  }
  return out;
}

async function drawInsights() {
  const all = sample || await Store.readAll("events");
  if (tab !== "insights") return;
  const from = range === 1 ? new Date().setHours(0,0,0,0) : range ? Date.now() - range * 864e5 : 0;
  const rows = summarise(all.filter(e => new Date(e.created_at) >= from));
  const top = Math.max(1, ...rows.map(r => Math.max(r.seen, r.added, r.ordered)));
  const leaky = [...rows].sort((a,b) => b.addedLeft - a.addedLeft)[0];
  const window_ = rows.filter(r => r.p.sizes[0].price != null).sort((a,b) => b.lookedLeft - a.lookedLeft)[0];   // only items that can be added
  const bar = (n, label) => `<div class="bar"><span>${label}</span><i><b style="width:${n/top*100}%"></b></i><em>${n}</em></div>`;
  app.innerHTML = `
    <div class="actions">
      <label>Period<select id="range">${[[1,"Today"],[7,"Last 7 days"],[30,"Last 30 days"],[0,"All time"]].map(([v,t]) => `<option value="${v}" ${v===range?"selected":""}>${t}</option>`).join("")}</select></label>
      <button class="link" id="sample">${sample ? "Back to real data" : "Preview with made-up data"}</button>
    </div>
    ${sample ? `<p class="warn">Sample data, made up to show how this page works. These are not real visitors.</p>` : ""}
    ${leaky?.addedLeft ? `<p class="insight"><b>${esc(leaky.p.name)}</b> is left in the box most often: ${leaky.addedLeft} of ${leaky.added} visits that added it didn't order.</p>` : ""}
    ${window_?.lookedLeft ? `<p class="insight"><b>${esc(window_.p.name)}</b> gets the most window shopping: ${window_.lookedLeft} visits looked and didn't add it.</p>` : ""}
    ${rows.length ? rows.map(r => `
      <article class="order"><h3>${esc(r.p.name)} <small>${r.secs ? "about " + r.secs + " sec looking, per visit" : ""}</small></h3>
        ${bar(r.seen,"Looked")}${bar(r.added,"Added")}${bar(r.ordered,"Ordered")}</article>`).join("")
      : "<p>No visits recorded for this period yet.</p>"}`;
  $("#range").onchange = e => { range = +e.target.value; show("insights"); };
  $("#sample").onclick = () => { sample = sample ? null : makeSample(); show("insights"); };
}

/* ---------- clicks ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-sell],[data-step],[data-receipt]");
  if (!el) return;
  const d = el.dataset;
  if (d.sell) {
    const p = product(d.sell), s = p.sizes[+d.size];
    const l = bill.find(x => x.id === p.id && x.size === s.label);
    if (l) l.qty++; else bill.push({ id:p.id, name:p.name, size:s.label, price:s.price, qty:1 });
    drawSlip();
  } else if (d.step) {
    bill[+d.i].qty += +d.step;
    bill = bill.filter(l => l.qty > 0);
    drawSlip();
  } else showReceipt(orders.find(o => o.id === d.receipt));
});
start();
