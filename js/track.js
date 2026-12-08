/* Anonymous product insights: which items are looked at, for how long,
   added to the box, and ordered. No names, no phone numbers. */
const Track = (() => {
  let sid;
  try { sid = sessionStorage.getItem("mt_sid") || Store.uid(); sessionStorage.setItem("mt_sid", sid); }
  catch { sid = Store.uid(); }

  const allowed = () => Store.get("consent", "") !== "no" && !Store.get("isOwner", false);
  function log(type, productId, ms = 0) {
    if (!allowed()) return;
    Store.saveEvent({ session: sid, type, product_id: productId, ms: Math.round(ms), created_at: new Date().toISOString() });
  }

  /* time spent on the product pop-up, paused while the tab is hidden */
  let open = null;
  const start = id => { stop(); open = { id, since: Date.now() }; };
  function stop() {
    if (open && open.since) {
      const ms = Date.now() - open.since;
      if (ms > 500) log("dwell", open.id, Math.min(ms, 600000));
    }
    open = null;
  }
  document.addEventListener("visibilitychange", () => {
    if (!open) return;
    if (document.hidden) { const id = open.id; stop(); open = { id, since: 0 }; }
    else open.since = Date.now();
  });
  addEventListener("pagehide", stop);
  return { log, start, stop };
})();
