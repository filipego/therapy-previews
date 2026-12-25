(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var one = function (s, c) { return (c || document).querySelector(s); };

  var last = window.scrollY;
  function stuck() { root.classList.toggle("is-stuck", window.scrollY > 8); }
  window.addEventListener("scroll", function () {
    var y = Math.max(0, window.scrollY);
    stuck();
    if (Math.abs(y - last) < 6) return;
    root.classList.toggle("is-down", y > last && y > 120);
    if (y > last && y > 120) shut();
    last = y;
  }, { passive: true });
  stuck();

  var nav = one(".nav"), back = one(".dd-back", nav), dds = $(".dd", nav), wait = 0;
  function show(dd) {
    clearTimeout(wait);
    if (dd.classList.contains("open")) return;
    shut();
    var top = one(".dd-btn", dd), panel = one(".dd-panel", dd), n = nav.getBoundingClientRect(), r = top.getBoundingClientRect(), w = panel.offsetWidth;
    var x = Math.max(16, Math.min(root.clientWidth - 16 - w, r.left + r.width / 2 - w / 2)) - n.left;
    panel.style.left = x + "px";
    back.style.cssText = "width:" + w + "px;height:" + panel.offsetHeight + "px;transform:translateX(" + x + "px)";
    dd.classList.add("open");
    nav.classList.add("open");
    top.setAttribute("aria-expanded", "true");
  }
  function shut() {
    clearTimeout(wait);
    nav.classList.remove("open");
    dds.forEach(function (dd) { dd.classList.remove("open"); one(".dd-btn", dd).setAttribute("aria-expanded", "false"); });
  }
  dds.forEach(function (dd) {
    var top = one(".dd-btn", dd);
    dd.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(dd); });
    dd.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { clearTimeout(wait); wait = setTimeout(shut, 260); } });
    top.addEventListener("click", function () {
      if (dd.classList.contains("open") && !(top.matches(":hover") && matchMedia("(hover:hover)").matches)) shut(); else show(dd);
    });
    dd.addEventListener("focusout", function (e) { if (dd.classList.contains("open") && !dd.contains(e.relatedTarget)) shut(); });
    one(".dd-panel", dd).addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot");
  var land = document.createElement("div");
  land.className = "m-land";
  land.setAttribute("aria-hidden", "true");
  $(".park").forEach(function (g) { land.appendChild(g.cloneNode(true)); });
  menu.appendChild(land);
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    menu.toggleAttribute("data-open", open);
    btn.setAttribute("aria-expanded", open);
    word.textContent = open ? "Close" : "Menu";
    menu.inert = !open;
    main.inert = foot.inert = open;
    if (open) menu.scrollTop = 0;
  }
  btn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
    shut();
  });
  matchMedia("(min-width:1241px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  var dlg = one("#bio"), opener = null;
  $(".who").forEach(function (p) {
    one(".who-open", p).addEventListener("click", function () {
      opener = this;
      one("#bio-name").textContent = this.textContent;
      one(".bio-cred", dlg).innerHTML = one(".role", p).innerHTML;
      var im = one("img", p), box = one(".bio-photo", dlg);
      box.replaceChildren();
      if (im) box.appendChild(im.cloneNode());
      one(".bio-body", dlg).replaceChildren(one("template", p).content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  var tabs = $(".filter button");
  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      tabs.forEach(function (x) { x.setAttribute("aria-pressed", x === t); });
      $(".who").forEach(function (p) { p.classList.toggle("dim", t.dataset.f !== "all" && p.dataset.g !== t.dataset.f); });
      $(".tm-also").forEach(function (box) { box.classList.toggle("none", !one(".who:not(.dim)", box)); });
    });
  });

  var ofs = $(".of");
  ofs.forEach(function (o) {
    var b = one("button", o);
    function open() { ofs.forEach(function (x) { x.classList.toggle("on", x === o); one("button", x).setAttribute("aria-pressed", x === o); }); }
    o.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") open(); });
    b.addEventListener("click", open);
    b.addEventListener("focus", function () { if (b.matches(":focus-visible")) open(); });
  });

  $("form").forEach(function (form) {
    var note = one(".send-note", form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      $("[required]", form).forEach(function (f) {
        var no = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
        f.setAttribute("aria-invalid", no);
        if (no && ok) { f.focus(); ok = false; }
      });
      note.textContent = ok ? "This form is a design concept and does not send messages." : "Please fill in the highlighted fields.";
    });
    form.addEventListener("input", function (e) { note.textContent = ""; e.target.removeAttribute("aria-invalid"); });
  });

  if ("IntersectionObserver" in window) {
    var rest = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("rest", !e.isIntersecting); }); }, { rootMargin: "200px 0px" });
    $("main svg.harbor, .sc, .dk, .land .park").forEach(function (s) { rest.observe(s); });
  }

  (function (els) {
    var asked = false, rest = 0;
    function look(stopped) {
      asked = false;
      var high = innerHeight, bottom = window.scrollY + high >= root.scrollHeight - 4;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect(), seen = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || seen <= 0) return;
        if (seen / Math.min(r.height, high * 0.8) >= (stopped ? 0.15 : innerWidth <= 760 ? 0.25 : 0.42) || bottom) el.classList.add("in");
      });
    }
    function ask() {
      if (!asked) { asked = true; requestAnimationFrame(function () { look(false); }); }
      clearTimeout(rest);
      rest = setTimeout(function () { look(true); }, 350);
    }
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    new ResizeObserver(ask).observe(document.body);
    var gone = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var r = e.boundingClientRect;
        if (still || e.isIntersecting || !r.height) return;
        if (r.top >= innerHeight || (r.bottom <= 0 && e.target.hasAttribute("data-both"))) e.target.classList.remove("in");
      });
    }, { rootMargin: "40px 0px 40px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".land"));
})();
