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

  var nav = one(".nav"), back = one(".dd-back", nav), dd = one(".dd", nav), top = one(".dd-btn", dd), panel = one(".dd-panel", dd), wait = 0;
  dd.style.position = "static";
  function show() {
    clearTimeout(wait);
    if (dd.classList.contains("open")) return;
    var n = nav.getBoundingClientRect(), r = top.getBoundingClientRect(), w = panel.offsetWidth;
    var x = Math.max(16, Math.min(root.clientWidth - 16 - w, n.right + 14 - w, r.left + r.width / 2 - w / 2)) - n.left;
    panel.style.left = x + "px";
    back.style.cssText = "width:" + w + "px;height:" + panel.offsetHeight + "px;transform:translateX(" + x + "px)";
    dd.classList.add("open");
    nav.classList.add("open");
    top.setAttribute("aria-expanded", "true");
  }
  function shut() {
    clearTimeout(wait);
    dd.classList.remove("open");
    nav.classList.remove("open");
    top.setAttribute("aria-expanded", "false");
  }
  dd.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(); });
  dd.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { clearTimeout(wait); wait = setTimeout(shut, 260); } });
  top.addEventListener("click", function () {
    if (dd.classList.contains("open") && !(top.matches(":hover") && matchMedia("(hover:hover)").matches)) shut(); else show();
  });
  dd.addEventListener("focusout", function (e) { if (!dd.contains(e.relatedTarget)) shut(); });
  panel.addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot");
  var land = document.createElement("div");
  land.className = "m-land";
  land.setAttribute("aria-hidden", "true");
  $(".scene").forEach(function (g) {
    land.appendChild(g.cloneNode(true));
  });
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
  matchMedia("(min-width:1101px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  var dlg = one("#bio"), opener = null;
  function bio(p, from) {
    opener = from;
    one("#bio-name").textContent = one(".who-open", p).textContent;
    one(".bio-cred", dlg).textContent = p.dataset.role;
    var face = one("img", p).cloneNode();
    face.removeAttribute("loading");
    one(".bio-photo", dlg).replaceChildren(face);
    one(".bio-body", dlg).replaceChildren(one("template", p).content.cloneNode(true));
    dlg.showModal();
    dlg.scrollTop = 0;
  }
  $(".who").forEach(function (p) { one(".who-open", p).addEventListener("click", function () { bio(p, this); }); });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  var form = one(".ct-form"), note = one(".send-note", form);
  function check(f) {
    var no = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value.trim()));
    f.setAttribute("aria-invalid", no);
    one("#" + f.id + "-error").hidden = !no;
    return !no;
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var bad = $("[required]", form).filter(function (f) { return !check(f); });
    note.textContent = bad.length ? "" : "This form is a design concept and does not send messages.";
    if (bad.length) bad[0].focus();
  });
  form.addEventListener("input", function (e) {
    note.textContent = "";
    if (e.target.getAttribute("aria-invalid") === "true") check(e.target);
  });

  var list = one(".people"), folks = $(".who", list), found = one("#found"), pick = "all";
  function place() {
    var n = 0, was = folks.map(function (p) { return p.hidden ? null : p.getBoundingClientRect(); });
    folks.forEach(function (p) {
      p.hidden = pick !== "all" && p.dataset.g.split(" ").indexOf(pick) < 0;
      if (!p.hidden) n++;
    });
    found.textContent = pick === "all" ? "Showing all 8 team members." : "Showing " + n + " of 8 team members.";
    if (still) return;
    folks.forEach(function (p, i) {
      if (p.hidden) return;
      var r = p.getBoundingClientRect(), o = was[i];
      if (o && Math.abs(o.left - r.left) + Math.abs(o.top - r.top) < 1) return;
      p.animate(o ? [{ transform: "translate(" + (o.left - r.left) + "px," + (o.top - r.top) + "px)" }, { transform: "none" }]
        : [{ opacity: 0, transform: "translateX(30px)" }, { opacity: 1, transform: "none" }], { duration: 650, easing: "cubic-bezier(.3,.05,.12,1)" });
    });
  }
  function hold() {
    list.style.minHeight = "";
    if (innerWidth <= 760) return;
    var off = folks.filter(function (p) { return p.hidden; });
    off.forEach(function (p) { p.hidden = false; });
    list.style.minHeight = list.offsetHeight + "px";
    off.forEach(function (p) { p.hidden = true; });
  }
  $(".tab").forEach(function (t) {
    t.addEventListener("click", function () {
      if (pick === t.dataset.f) return;
      pick = t.dataset.f;
      $(".tab").forEach(function (o) { o.setAttribute("aria-pressed", o === t); });
      place();
    });
  });
  var wide = innerWidth;
  window.addEventListener("resize", function () { if (innerWidth !== wide) { wide = innerWidth; hold(); } });
  document.fonts.ready.then(hold);

  var watch = new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target.classList.toggle("rest", !e.isIntersecting); });
  }, { rootMargin: "80px 0px" });
  $(".live").forEach(function (l) { watch.observe(l); });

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
        if (r.top >= innerHeight) e.target.classList.remove("in");
      });
    }, { rootMargin: "40px 0px 40px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".copy"));
})();
