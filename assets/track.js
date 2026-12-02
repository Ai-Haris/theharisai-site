/* theharisai.com: page views and key clicks for /omnitube and /clipshlip.
   Sends to the Supabase Edge Function "track". No cookies and no personal data.
   ?ref=<source> (or utm_source) is kept for this browser tab in sessionStorage.
   Open any page once with ?notrack=1 to stop counting your own visits on this browser (?notrack=0 undoes it). */
(function () {
  var URL_T = "https://lmahtkrmcrszlqqdqssn.supabase.co/functions/v1/track";
  var page = location.pathname.replace(/\/index\.html$/, "").replace(/\/+$/, "") || "/";
  var q, ref = null, off = false;
  try { q = new URLSearchParams(location.search); } catch (e) { q = { get: function () { return null; } }; }
  try {
    if (q.get("notrack") === "1") localStorage.setItem("thai_notrack", "1");
    if (q.get("notrack") === "0") localStorage.removeItem("thai_notrack");
    off = localStorage.getItem("thai_notrack") === "1";
  } catch (e) {}
  try {
    var r = q.get("ref") || q.get("utm_source");
    if (r) sessionStorage.setItem("thai_ref", r.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 40));
    ref = sessionStorage.getItem("thai_ref");
  } catch (e) {}

  var tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}

  function send(event, meta) {
    if (off) return;
    meta = meta || {};
    if (tz && !meta.tz) meta.tz = tz;
    var body = JSON.stringify({ page: page, event: event, ref: ref, meta: meta || {} });
    try { if (navigator.sendBeacon && navigator.sendBeacon(URL_T, new Blob([body], { type: "text/plain" }))) return; } catch (e) {}
    try { fetch(URL_T, { method: "POST", body: body, keepalive: true, mode: "no-cors", headers: { "content-type": "text/plain" } }); } catch (e) {}
  }
  window.thaiTrack = send;
  window.thaiRef = function () { return ref; };

  var refHost = "";
  try { if (document.referrer) { var h = new URL(document.referrer).hostname; if (h !== location.hostname) refHost = h; } } catch (e) {}
  send("page_view", { r: refHost, w: window.innerWidth || 0 });

  function kind(a) {
    if (a.dataset && a.dataset.track) return a.dataset.track;
    var href = a.getAttribute("href") || "";
    if (/\.exe(\?|#|$)/i.test(href)) return "download_win";
    if (/\.dmg(\?|#|$)/i.test(href)) return "download_mac";
    if (/gumroad\.com\//i.test(href)) return /lifetime/i.test(a.textContent || "") ? "lifetime_click" : "get_pro_click";
    return "";
  }
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href], [data-track]") : null;
    if (!a) return;
    var ev = kind(a);
    if (!ev) return;
    var sec = a.closest("section[id], [id]");
    send(ev, { label: (a.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40), spot: sec ? sec.id : "" });
  }, true);
})();
