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
    last = y;
  }, { passive: true });
  stuck();

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot");
  var land = document.createElement("div");
  land.className = "m-land";
  land.setAttribute("aria-hidden", "true");
  $(".scene").forEach(function (g) { land.appendChild(g.cloneNode(true)); });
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
    if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
  });
  matchMedia("(min-width:1101px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  var dd = one(".dd"), ddb = one(".dd-btn"), mouse = matchMedia("(hover:hover)").matches, shut = 0;
  function drop(open) { dd.classList.toggle("is-open", open); ddb.setAttribute("aria-expanded", open); }
  ddb.addEventListener("click", function (e) { clearTimeout(shut); drop(mouse && e.detail ? true : !dd.classList.contains("is-open")); });
  if (mouse) {
    dd.addEventListener("pointerenter", function () { clearTimeout(shut); drop(true); });
    dd.addEventListener("pointerleave", function () { shut = setTimeout(function () { drop(false); }, 160); });
  }
  document.addEventListener("click", function (e) { if (!dd.contains(e.target) || e.target.closest(".dd-list a")) drop(false); });
  dd.addEventListener("focusout", function (e) { if (e.relatedTarget && !dd.contains(e.relatedTarget)) drop(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && dd.classList.contains("is-open")) { drop(false); ddb.focus(); } });

  var dlg = one("#bio"), opener = null;
  $(".who").forEach(function (p) {
    one(".who-open", p).addEventListener("click", function () {
      var t = one("template", p).content.cloneNode(true), face = one("img", p).cloneNode();
      opener = this;
      face.removeAttribute("loading");
      face.alt = "";
      one("#bio-name").textContent = this.textContent;
      one(".bio-cred", dlg).textContent = one(".role", p).textContent;
      one(".bio-meta", dlg).replaceChildren.apply(one(".bio-meta", dlg), $("p", one(".bio-head", t)));
      one(".bio-photo", dlg).replaceChildren(face);
      one(".bio-slot", dlg).replaceChildren(one(".bio-body", t));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  var allb = one(".all-btn");
  var list = one(".people"), folks = $(".who", list), found = one("#found"), pick = "";
  function place() {
    var n = 0, was = folks.map(function (p) { return p.hidden ? null : p.getBoundingClientRect(); });
    folks.forEach(function (p) {
      p.hidden = !(pick === "" || p.dataset.g === pick);
      if (!p.hidden) n++;
    });
    found.textContent = "Showing " + n + " of " + folks.length + " team members.";
    if (still) return;
    folks.forEach(function (p, i) {
      if (p.hidden) return;
      var r = p.getBoundingClientRect(), o = was[i];
      if (o && Math.abs(o.left - r.left) + Math.abs(o.top - r.top) < 1) return;
      p.animate(o ? [{ transform: "translate(" + (o.left - r.left) + "px," + (o.top - r.top) + "px)" }, { transform: "none" }]
        : [{ opacity: 0, transform: "translateX(30px)" }, { opacity: 1, transform: "none" }], { duration: 650, easing: "cubic-bezier(.3,.05,.12,1)" });
    });
  }
  var wide = 0;
  function hold() {
    if (innerWidth === wide) return;
    wide = innerWidth;
    list.style.minHeight = "";
    if (wide <= 760) return;
    var off = folks.filter(function (p) { return p.hidden; });
    off.forEach(function (p) { p.hidden = false; });
    list.style.minHeight = list.offsetHeight + "px";
    off.forEach(function (p) { p.hidden = true; });
  }
  $(".tab").forEach(function (t) {
    t.addEventListener("click", function () {
      if (pick === t.dataset.f) return;
      pick = t.dataset.f;
      list.classList.remove("short"); allb.hidden = true;
      $(".tab").forEach(function (o) { o.setAttribute("aria-pressed", o === t); });
      place();
    });
  });
  list.classList.add("short"); allb.hidden = false;
  allb.addEventListener("click", function () {
    list.classList.remove("short"); allb.hidden = true;
    one(".who-open", folks[8]).focus({ preventScroll: true });
  });
  window.addEventListener("resize", hold);
  document.fonts.ready.then(function () { wide = 0; hold(); });

  var qs = one(".qs"), gos = $(".go");
  function ends() {
    gos[0].disabled = qs.scrollLeft < 8;
    gos[1].disabled = qs.scrollLeft > qs.scrollWidth - qs.clientWidth - 8;
  }
  gos.forEach(function (b) {
    b.addEventListener("click", function () {
      var c = $(".q", qs), step = c[1].offsetLeft - c[0].offsetLeft;
      qs.scrollBy({ left: step * b.dataset.d, behavior: still ? "auto" : "smooth" });
    });
  });
  qs.addEventListener("scroll", ends, { passive: true });
  window.addEventListener("resize", ends);
  ends();

  var picks = $(".pick");
  picks.forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.getAttribute("aria-pressed") === "true") return;
      picks.forEach(function (o) {
        o.setAttribute("aria-pressed", o === b);
        one(".pick-t", o).textContent = o === b ? "Shown on map" : "Show on map";
      });
      one(".map").src = b.dataset.map;
      one("#dir").href = b.dataset.dir;
    });
  });

  var cf = one(".ct-form"), cn = one(".form-note", cf);
  cf.addEventListener("submit", function (e) {
    e.preventDefault();
    var m = one("[type=email]", cf), ok = /^\S+@\S+\.\S+$/.test(m.value.trim());
    m.setAttribute("aria-invalid", !ok);
    cn.textContent = ok ? "This is a design concept and does not send anything." : "Please enter your email address.";
    if (!ok) m.focus();
  });
  cf.addEventListener("input", function () { cn.textContent = ""; one("[type=email]", cf).removeAttribute("aria-invalid"); });

  var form = one(".nl-form"), mail = one("input", form), note = one(".nl-note", form);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = /^\S+@\S+\.\S+$/.test(mail.value.trim());
    mail.setAttribute("aria-invalid", !ok);
    note.textContent = ok ? "This is a design concept and does not send anything." : "Please enter your email address.";
    if (!ok) mail.focus();
  });
  mail.addEventListener("input", function () { note.textContent = ""; mail.removeAttribute("aria-invalid"); });

  var rest = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("far", !e.isIntersecting); }); }, { rootMargin: "160px 0px" });
  $("[data-live]").forEach(function (el) { rest.observe(el); });

  (function (els) {
    var asked = false, wait = 0, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function look(stopped) {
      asked = false;
      var high = innerHeight, bottom = window.scrollY + high >= root.scrollHeight - 4;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect(), part = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || part <= 0) return;
        if (part / Math.min(r.height, high * 0.8) >= (stopped ? 0.15 : innerWidth <= 760 ? 0.25 : 0.42) || bottom) el.classList.add("in");
      });
    }
    function ask() {
      if (!asked) { asked = true; requestAnimationFrame(function () { look(false); }); }
      clearTimeout(wait);
      wait = setTimeout(function () { look(true); }, 350);
    }
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    new ResizeObserver(ask).observe(document.body);
    var gone = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var r = e.boundingClientRect;
        if (calm || e.isIntersecting || !r.height) return;
        if (r.top >= innerHeight) e.target.classList.remove("in");
      });
    }, { rootMargin: "40px 0px 40px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".copy"));
})();
