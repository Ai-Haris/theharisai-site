/* theharisai.com/store: renders product cards from /store/products.json and filters them.
   To add or change a product, edit products.json only.
   Cards never go straight to checkout: the one button opens the product page (Doc 4). */
(function () {
  var grid = document.getElementById("grid");
  var empty = document.getElementById("empty");
  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip"));
  var current = "all";
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function priceHtml(p) {
    if (p.status !== "paid") return '<div class="price">Free</div>';
    var h = '<div class="price">$' + esc(p.price) + "<small>" + esc(p.price_note || "once") + "</small>";
    var more = p.free_version === false ? [] : ["Free version available"];
    if (p.lifetime_price) more.push("Lifetime $" + esc(p.lifetime_price));
    return h + (more.length ? "<span>" + more.join(" · ") + "</span>" : "") + "</div>";
  }

  function mediaHtml(p) {
    var img = '<img src="' + esc(p.hero_image) + '" alt="" loading="lazy" width="640" height="400">';
    var vid = /\.mp4$/i.test(p.demo_video || "") && !calm
      ? '<video muted loop playsinline preload="none" poster="' + esc(p.hero_image) + '" data-src="' + esc(p.demo_video) + '"></video>'
      : "";
    return '<a class="media" href="' + esc(p.page_url) + '" data-track="store_product_click" tabindex="-1" aria-hidden="true">' + img + vid + "</a>";
  }

  function card(p) {
    return '<article class="card" id="p-' + esc(p.id) + '" data-cat="' + esc(p.category) + '" data-status="' + esc(p.status) + '"' + (p.free_version ? ' data-free="1"' : "") + '>' +
      mediaHtml(p) +
      '<div class="card-body">' +
      '<div class="card-top"><h3><a href="' + esc(p.page_url) + '" data-track="store_product_click">' + esc(p.name) + "</a></h3>" +
      (p.badge ? '<span class="badge">' + esc(p.badge) + "</span>" : "") + "</div>" +
      '<p class="tag">' + esc(p.tagline) + "</p>" +
      '<p class="plat">' + esc((p.platforms || []).join(" · ")) + "</p>" +
      '<div class="card-foot">' + priceHtml(p) +
      '<a class="btn primary" href="' + esc(p.page_url) + '" data-track="store_product_click" aria-label="See ' + esc(p.name) + '">See it</a></div>' +
      "</div></article>";
  }

  /* Demo loops load and play only while the card is on screen. */
  function watchVideos() {
    var vids = grid.querySelectorAll("video[data-src]");
    if (!vids.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (!v.src) v.src = v.getAttribute("data-src");
          var pr = v.play();
          if (pr && pr.catch) pr.catch(function () {});
        } else if (!v.paused) {
          v.pause();
        }
      });
    }, { threshold: 0.35 });
    Array.prototype.forEach.call(vids, function (v) { io.observe(v); });
  }

  function apply(filter) {
    current = filter;
    grid.classList.toggle("is-all", filter === "all");
    chips.forEach(function (c) { c.setAttribute("aria-pressed", c.dataset.filter === filter ? "true" : "false"); });
    var shown = 0;
    Array.prototype.forEach.call(grid.querySelectorAll(".card"), function (el) {
      var ok = filter === "all" || (filter === "free" ? el.dataset.status === "free" || el.dataset.free === "1" : el.dataset.cat === filter);
      el.hidden = !ok;
      if (ok) shown++;
    });
    if (empty) empty.hidden = shown !== 0 || !grid.querySelector(".card");
  }

  chips.forEach(function (c) { c.addEventListener("click", function () { apply(c.dataset.filter); }); });

  /* "Free tools" links switch the filter, then the browser scrolls to #free. */
  Array.prototype.forEach.call(document.querySelectorAll("[data-filter-link]"), function (a) {
    a.addEventListener("click", function () { apply(a.getAttribute("data-filter-link")); });
  });

  fetch("/store/products.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      grid.innerHTML = (data.products || []).map(card).join("");
      apply(location.hash === "#free" ? "free" : current);
      watchVideos();
    })
    .catch(function () {
      grid.innerHTML = '<p class="empty">Products could not load. See <a href="/omnitube/">OMNITUBE</a>, <a href="/clipshlip/">ClipShlip</a>, <a href="/omnishorts/">Omni Shorts</a> and <a href="/styles/">Motion Styles</a>.</p>';
    });
})();
