/* Header, footer, product cards, the box (cart) and checkout. */
const page = document.body.dataset.page;

/* ---------- header and footer ---------- */
const LINKS = [["index.html","Home","home"],["menu.html","Menu","menu"],["story.html","Our story","story"],["contact.html","Contact","contact"]];
$("#header").innerHTML = `
  <a class="brand" href="index.html"><img src="img/logo.png" alt="" width="58" height="56"><span>The Melting Theory</span></a>
  <nav aria-label="Main">${LINKS.map(([h,t,id]) => `<a href="${h}" ${id===page?'aria-current="page"':""}>${t}</a>`).join("")}</nav>
  <button class="boxbtn" id="openBox">Your box <b id="count">0</b></button>`;

$("#footer").innerHTML = `
  <img src="img/logo.png" alt="The Melting Theory" width="130" height="126">
  <p class="tagline">A theory of indulgence,<br>an obsession with the melt…</p>
  <p><a href="tel:+${CONFIG.phone}">${CONFIG.phoneShown}</a><br>
     <a href="${CONFIG.instagram}" target="_blank" rel="noopener">@themeltingtheory</a><br>
     Artisanal cloud bakery</p>
  ${CONFIG.fssai ? `<p>FSSAI ${esc(CONFIG.fssai)}</p>` : ""}
  <p class="fine"><a href="admin.html">Owner login</a></p>`;

/* ---------- product cards ---------- */
const priceText = p => p.sizes[0].price == null ? "Price coming soon"
  : (p.sizes.length > 1 ? "from " : "") + rupee(p.sizes[0].price);

const WHOLE = p => p.cat === "cookies";          // cookies show the whole photo, uncropped
const picture = (p, file = p.img) => !file ? `<span class="nophoto">${esc(p.name)}</span>`
  : WHOLE(p)
  ? `<span class="fit"><img class="blur" src="img/${file}.jpg" alt="" aria-hidden="true" loading="lazy"><img class="main" src="img/${file}.jpg" alt="${esc(p.name)}: ${esc(p.flavour)}" loading="lazy"></span>`
  : `<img src="img/${file}.jpg" alt="${esc(p.name)}: ${esc(p.flavour)}" loading="lazy" style="object-position:${p.pos || "50% 50%"}">`;

const card = p => `
  <article class="item">
    <button class="shot" data-view="${p.id}" aria-label="See ${esc(p.name)}">${picture(p)}${p.isNew ? '<em>New</em>' : ""}</button>
    <h3>${esc(p.name)}</h3>
    <p>${esc(p.flavour)}</p>
    <div class="row"><strong>${priceText(p)}</strong>${actionButton(p)}</div>
  </article>`;

/* Add button that turns into a  − 1 +  counter once the item is in the box */
const qtyOf = (id, size) => cart.find(x => x.id === id && x.size === size)?.qty || 0;
function ctlInner(id, size, label) {
  const q = qtyOf(id, size), name = esc(product(id).name);
  return q ? `<span class="stepper"><button data-qty="-1" data-id="${id}" data-size="${size}" aria-label="One less ${name}">−</button><b aria-live="polite">${q}</b><button data-qty="1" data-id="${id}" data-size="${size}" aria-label="One more ${name}">+</button></span>`
           : `<button class="btn ${label === "Add" ? "small" : ""}" data-add="${id}" data-size="${size}">${label}</button>`;
}
const ctl = (id, size, label) => `<span class="ctl" data-id="${id}" data-size="${size}" data-label="${label}">${ctlInner(id, size, label)}</span>`;
const refreshControls = () => $$(".ctl").forEach(el => el.innerHTML = ctlInner(el.dataset.id, +el.dataset.size, el.dataset.label));

function actionButton(p) {
  if (p.sizes[0].price == null) return `<a class="btn small" target="_blank" rel="noopener" href="${wa(`Hi! I'd like to know about the ${p.name} cookie.`)}">Ask on WhatsApp</a>`;
  if (p.sizes.length > 1) return `<button class="btn small" data-view="${p.id}">Choose size</button>`;
  return ctl(p.id, 0, "Add");
}

/* ---------- product pop-up ---------- */
document.body.insertAdjacentHTML("beforeend", `
  <dialog id="detail" aria-label="Product details"></dialog>
  <dialog id="box" aria-label="Your box"></dialog>
  <div id="toast" role="status"></div>`);
const detail = $("#detail"), box = $("#box");

function view(id) {
  const p = product(id), soon = p.sizes[0].price == null, pics = p.imgs || [];
  detail.innerHTML = `
    <button class="close" data-close aria-label="Close">×</button>
    <div class="big"><div id="mainPic">${picture(p)}</div>${pics.length > 1 ? `<div class="thumbs">${pics.map(f => `<button data-pic="${f}" aria-label="Photo of ${esc(p.name)}"><img src="img/${f}.jpg" alt=""></button>`).join("")}</div>` : ""}</div>
    <div class="info">
      <h2 data-id="${p.id}">${esc(p.name)}</h2>
      <p class="flavour">${esc(p.flavour)}</p>
      ${p.fun ? `<p class="fun">${esc(p.fun)}</p>` : ""}
      ${p.story ? `<p>${esc(p.story)}</p>` : ""}
      <p class="fine">Allergies or dietary needs? Please ask us before ordering.</p>
      ${soon ? actionButton(p) : p.sizes.map((s,i) => `
        <div class="row"><span>${s.label}, <strong>${rupee(s.price)}</strong></span>
        ${ctl(p.id, i, "Add to box")}</div>`).join("")}
    </div>`;
  detail.showModal();
  Track.log("view", id);
  Track.start(id);
}
detail.addEventListener("close", Track.stop);

/* ---------- the box ---------- */
let cart = Store.get("cart", []).filter(l => product(l.id)?.sizes[l.size]?.price != null);
const lineInfo = l => { const p = product(l.id), s = p.sizes[l.size]; return { id:p.id, name:p.name, size:s.label, price:s.price, qty:l.qty }; };
const subtotal = () => cart.reduce((t,l) => t + lineInfo(l).price * l.qty, 0);

function change(id, size, by) {
  let l = cart.find(x => x.id === id && x.size === size);
  if (!l) cart.push(l = { id, size, qty:0 });
  l.qty = Math.min(50, l.qty + by);
  cart = cart.filter(x => x.qty > 0);
  Store.set("cart", cart);
  badge();
  refreshControls();
  if (box.open) drawBox();
}
const badge = () => $("#count").textContent = cart.reduce((t,l) => t + l.qty, 0);

const deliveryLine = total => total > CONFIG.freeDeliveryAbove
  ? "Free delivery on this order."
  : `Free delivery above ${rupee(CONFIG.freeDeliveryAbove)}. Add ${rupee(CONFIG.freeDeliveryAbove + 1 - total)} more, or we'll confirm the delivery charge on WhatsApp.`;

function drawBox() {
  const total = subtotal();
  const today = new Date(Date.now() - new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  const saved = Object.fromEntries(new FormData($("#checkout") || document.createElement("form")));
  box.innerHTML = `
    <button class="close" data-close aria-label="Close">×</button>
    <h2>Your box</h2>
    ${!cart.length ? `<p>Your box is empty.</p><a class="btn" href="menu.html">See the menu</a>` : `
    <ul class="lines">${cart.map(l => { const i = lineInfo(l); return `
      <li><span><b>${esc(i.name)}</b><small>${i.size}, ${rupee(i.price)}</small></span>
        <span class="qty"><button data-qty="-1" data-id="${l.id}" data-size="${l.size}" aria-label="One less ${esc(i.name)}">−</button>${l.qty}<button data-qty="1" data-id="${l.id}" data-size="${l.size}" aria-label="One more ${esc(i.name)}">+</button></span>
        <strong>${rupee(i.price*i.qty)}</strong></li>`; }).join("")}</ul>
    <p class="total"><span>Total</span><strong>${rupee(total)}</strong></p>
    <p class="fine">${deliveryLine(total)}</p>
    <form id="checkout">
      <label>Your name<input name="name" required maxlength="80" autocomplete="name"></label>
      <label>Mobile number<input name="phone" required inputmode="numeric" pattern="[6-9][0-9]{9}" maxlength="10" title="10-digit mobile number" autocomplete="tel-national"></label>
      <label>Delivery address<textarea name="address" required maxlength="300" rows="2"></textarea></label>
      <label>Preferred date<input name="wanted_date" type="date" required min="${today}"></label>
      <label>Note (optional)<textarea name="note" maxlength="300" rows="2"></textarea></label>
      <button class="btn wide">Place order</button>
      <p class="fine">We confirm the date and payment with you on WhatsApp.</p>
    </form>`}`;
  for (const [k,v] of Object.entries(saved)) { const f = $(`#checkout [name="${k}"]`); if (f) f.value = v; }
  $("#checkout")?.addEventListener("submit", placeOrder);
  $("#checkout")?.addEventListener("focusin", () => cart.forEach(l => Track.log("checkout", l.id)), { once:true });
}

async function placeOrder(e) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const button = $("button.wide", e.target);
  button.disabled = true; button.textContent = "Placing order…";
  const items = cart.map(lineInfo), total = subtotal();
  const order = { id: Store.uid(), code: orderCode(), created_at: new Date().toISOString(), source:"online",
    ...f, items, subtotal: total, discount:0, total, payment:"", paid:false, status:"new" };
  let saved = true;
  try { await Store.saveOrder(order); } catch { saved = false; }

  const msg = [`Hi The Melting Theory! New order ${order.code}`, ...items.map(i => `${i.qty} × ${i.name} (${i.size}) = ${rupee(i.qty*i.price)}`),
    `Total: ${rupee(total)}`, `Name: ${f.name}`, `Phone: ${f.phone}`, `Address: ${f.address}`, `Date: ${f.wanted_date}`, f.note ? `Note: ${f.note}` : ""].filter(Boolean).join("\n");
  items.forEach(i => Track.log("order", i.id));
  cart = []; Store.set("cart", cart); badge();
  box.innerHTML = `
    <button class="close" data-close aria-label="Close">×</button>
    <h2>One last step</h2>
    <p>Send order <b>${order.code}</b> to us on WhatsApp so we can confirm it.</p>
    ${saved ? "" : "<p>We couldn't save the order online, so the WhatsApp message is the only copy. Please send it.</p>"}
    <a class="btn wide" target="_blank" rel="noopener" href="${wa(msg)}">Send order on WhatsApp</a>`;
}

/* ---------- clicks ---------- */
let toastTimer;
function toast(text) {
  const t = $("#toast");
  (detail.open ? detail : document.body).append(t);
  t.textContent = text; t.classList.add("on");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 2000);
}
document.addEventListener("click", e => {
  const el = e.target.closest("[data-view],[data-add],[data-qty],[data-pic],[data-close],#openBox");
  if (e.target === box || e.target === detail) return e.target.close();
  if (!el) return;
  const d = el.dataset;
  if (d.view) view(d.view);
  else if (d.add) { change(d.add, +d.size, 1); Track.log("add", d.add); toast(`${product(d.add).name} is in your box`); }
  else if (d.qty) { change(d.id, +d.size, +d.qty); Track.log(+d.qty < 0 ? "remove" : "add", d.id); }
  else if (d.pic) { $("#mainPic").innerHTML = picture(product($("h2", detail).dataset.id || ""), d.pic); }
  else if ("close" in d) el.closest("dialog").close();
  else if (el.id === "openBox") { drawBox(); box.showModal(); }
});
badge();

/* ---------- tracking notice ---------- */
if (!Store.get("consent", "")) {
  document.body.insertAdjacentHTML("beforeend", `
    <aside id="consent"><p>We count which treats get looked at and ordered, without your name, to bake better.</p>
    <button class="btn small" data-c="yes">That's fine</button><button class="link" data-c="no">Don't count me</button></aside>`);
  $("#consent").addEventListener("click", e => { if (e.target.dataset.c) { Store.set("consent", e.target.dataset.c); $("#consent").remove(); } });
}

/* ---------- page content ---------- */
if (page === "home") {
  $("#cookieGrid").innerHTML = PRODUCTS.filter(p => p.cat === "cookies").map(card).join("");
  $("#xmasActions").innerHTML = actionButton(product("smores")) + `<button class="link" data-view="smores">See it up close</button>`;
}

if (page === "menu") {
  $("#tabs").innerHTML = CATEGORIES.map(c => `<a href="#${c.id}">${c.name}</a>`).join("");
  $("#menu").innerHTML = CATEGORIES.map(c => `
    <section id="${c.id}"><h2>${c.name} <small>${c.note}</small></h2>
    <div class="grid">${PRODUCTS.filter(p => p.cat === c.id).map(card).join("")}</div></section>`).join("");
  if (location.hash) $(location.hash)?.scrollIntoView();
}

if (page === "contact") {
  $("#enquiry").addEventListener("submit", e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    window.open(wa(`Hi! I'm ${f.name}. ${f.topic}: ${f.message}`), "_blank", "noopener");
  });
}

if (page === "story") {
  const items = $$(".reveal");
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) items.forEach(el => el.classList.add("in"));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold:.25 });
    items.forEach(el => io.observe(el));
  }
}
