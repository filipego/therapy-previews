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
    if (y > last) shut();
    last = y;
  }, { passive: true });
  stuck();

  var dd = one(".dd"), top = one(".dd-top"), wait = 0;
  function show() { clearTimeout(wait); dd.classList.add("open"); top.setAttribute("aria-expanded", "true"); }
  function shut() { clearTimeout(wait); dd.classList.remove("open"); top.setAttribute("aria-expanded", "false"); }
  dd.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(); });
  dd.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { clearTimeout(wait); wait = setTimeout(shut, 260); } });
  top.addEventListener("click", function () {
    if (dd.classList.contains("open") && !(top.matches(":hover") && matchMedia("(hover:hover)").matches)) shut(); else show();
  });
  dd.addEventListener("focusout", function (e) { if (!dd.contains(e.relatedTarget)) shut(); });
  dd.addEventListener("click", function (e) { if (e.target.closest(".dd-panel a")) shut(); });

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot");
  var land = document.createElement("div");
  land.className = "m-land";
  land.setAttribute("aria-hidden", "true");
  $(".lake").forEach(function (s) {
    var c = s.cloneNode(true);
    c.innerHTML = c.innerHTML.replace(/(id="|url\(#)(lk-)/g, "$1m-$2");
    land.appendChild(c);
  });
  one(".lake-slim", land).setAttribute("viewBox", "0 24 390 352"); /* no copyright line here, so less water */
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
    if (dd.classList.contains("open")) { shut(); top.focus(); }
    if (root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
  });
  matchMedia("(min-width:1001px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  var choices = one(".choices"), tbs = $(".tb", choices), box = one("#people"), people = $(".people>li", box);
  var moreBtn = one(".show-more", box), found = one(".found"), phone = matchMedia("(max-width:640px)"), FEW = 8;
  var filter = "all", all = false, sizing = 0;
  var shown = function (el) { return !!el.offsetParent; };
  var fits = function (p) { return filter === "all" || p.dataset.g.split(" ").indexOf(filter) > -1; };
  function sort() {
    var n = 0;
    people.forEach(function (p) {
      var hit = fits(p);
      if (hit) n++;
      p.hidden = !hit || (phone.matches && !all && n > FEW);
    });
    moreBtn.hidden = !(phone.matches && !all && n > FEW);
    found.textContent = "Showing " + n + " people.";
  }
  var plate = document.createElement("span"), on = null;
  plate.className = "plate";
  plate.setAttribute("aria-hidden", "true");
  box.appendChild(plate);
  function rest(p, jump) {
    if (on) on.classList.remove("at");
    on = p;
    if (!p || !shown(p)) return;
    p.classList.add("at");
    if (jump) plate.classList.add("jump");
    plate.style.width = p.offsetWidth + "px";
    plate.style.height = p.offsetHeight + "px";
    plate.style.transform = "translate(" + p.offsetLeft + "px," + p.offsetTop + "px)";
    if (jump) { void plate.offsetWidth; plate.classList.remove("jump"); }
  }
  var firstShown = function () { return people.filter(shown)[0]; };
  people.forEach(function (p) {
    p.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") rest(p); });
    p.addEventListener("focusin", function () { rest(p); });
  });
  function rearrange(change) {
    var before = new Map(), from = box.offsetHeight, home = box.getBoundingClientRect();
    people.forEach(function (p) { if (shown(p)) before.set(p, p.getBoundingClientRect()); });
    $(".gone", box).forEach(function (g) { g.remove(); });
    clearTimeout(sizing);
    box.style.height = box.style.transition = "";
    root.style.overflowAnchor = "none";
    change();
    if (!still) {
      var to = box.offsetHeight, c = 0;
      people.forEach(function (p) {
        var a = before.get(p), b;
        p.classList.remove("enter", "wait");
        if (!shown(p)) {
          if (!a) return;
          var g = p.cloneNode(true);
          g.hidden = false;
          g.classList.add("gone");
          g.classList.remove("at");
          g.setAttribute("aria-hidden", "true");
          g.inert = true;
          g.style.cssText = "left:" + (a.left - home.left) + "px;top:" + (a.top - home.top) + "px;width:" + a.width + "px;height:" + a.height + "px;list-style:none";
          box.appendChild(g);
          g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: "ease-out", fill: "forwards" }).onfinish = function () { g.remove(); };
          return;
        }
        b = p.getBoundingClientRect();
        if (a) {
          if (Math.abs(a.left - b.left) > 1 || Math.abs(a.top - b.top) > 1)
            p.animate([{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px)" }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(.62,0,.18,1)" });
        } else {
          p.style.setProperty("--c", Math.min(c++, 11));
          void p.offsetWidth;
          p.classList.add("enter");
        }
      });
      box.style.height = from + "px";
      void box.offsetHeight;
      box.style.transition = "height .62s cubic-bezier(.62,0,.18,1)";
      box.style.height = to + "px";
      sizing = setTimeout(function () { box.style.height = box.style.transition = ""; }, 660);
    }
    rest(on && shown(on) ? on : firstShown());
    setTimeout(function () { root.style.overflowAnchor = ""; }, 720);
  }
  var chosen = document.createElement("span");
  chosen.className = "pill";
  chosen.setAttribute("aria-hidden", "true");
  choices.appendChild(chosen);
  function put(b, jump) {
    if (jump) chosen.classList.add("jump");
    chosen.style.width = b.offsetWidth + "px";
    chosen.style.height = b.offsetHeight + "px";
    chosen.style.transform = "translate(" + b.offsetLeft + "px," + b.offsetTop + "px)";
    if (jump) { void chosen.offsetWidth; chosen.classList.remove("jump"); }
  }
  tbs.forEach(function (b) {
    b.addEventListener("click", function () {
      if (filter === b.dataset.f) return;
      filter = b.dataset.f;
      all = false;
      tbs.forEach(function (o) { o.setAttribute("aria-pressed", o === b); });
      put(b);
      rearrange(sort);
    });
  });
  moreBtn.addEventListener("click", function () {
    all = true;
    var next = people.filter(function (p) { return !shown(p) && fits(p); })[0], y = window.scrollY;
    rearrange(sort);
    if (next) one(".p-open", next).focus({ preventScroll: true });
    if (window.scrollY !== y) scrollTo({ top: y, behavior: "instant" });
  });
  phone.addEventListener("change", sort);
  sort();
  function settle() { put(one('[aria-pressed="true"]', choices), true); rest(on && shown(on) ? on : firstShown(), true); }
  settle();
  window.addEventListener("resize", settle);
  if (document.fonts) document.fonts.ready.then(settle);
  if (!still && "IntersectionObserver" in window) {
    var arrive = new IntersectionObserver(function (list) {
      var c = 0;
      list.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty("--c", c++ % 8);
        e.target.classList.remove("wait");
        e.target.classList.add("enter");
        arrive.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -6% 0px" });
    people.forEach(function (p) { if (p.getBoundingClientRect().top > innerHeight) { p.classList.add("wait"); arrive.observe(p); } });
  }

  var dlg = one("#bio"), opener = null;
  people.forEach(function (p) {
    one(".p-open", p).addEventListener("click", function () {
      opener = this;
      one("#bio-name").textContent = one(".p-name", p).textContent;
      one(".bio-cred", dlg).textContent = $(".p-meta span", p).map(function (s) { return s.textContent; }).join(", ");
      one(".bio-body", dlg).innerHTML = one(".p-bio", p).innerHTML;
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  $(".qa").forEach(function (qa) {
    one(".q", qa).addEventListener("click", function () { this.setAttribute("aria-expanded", qa.classList.toggle("open")); });
  });

  var frame = one(".map-box iframe"), way = one(".way"), pins = $(".pin");
  pins.forEach(function (pin) {
    pin.addEventListener("click", function () {
      pins.forEach(function (p) {
        var on = p === pin;
        p.setAttribute("aria-pressed", on);
        one("span", p).textContent = on ? "Shown on map" : "Show on map";
      });
      if (frame.src !== pin.dataset.map) frame.src = pin.dataset.map;
      frame.title = pin.dataset.title;
      way.href = pin.dataset.dir;
      if (innerWidth <= 1000) one(".map-side").scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
    });
  });

  var form = one(".ct-form"), note = one(".send-note", form);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    $("[required]", form).forEach(function (f) {
      var no = !f.value.trim();
      f.setAttribute("aria-invalid", no);
      if (no && ok) { f.focus(); ok = false; }
    });
    note.textContent = ok ? "This form is a design concept and does not send messages." : "Please fill in the highlighted fields.";
  });
  form.addEventListener("input", function (e) { note.textContent = ""; e.target.removeAttribute("aria-invalid"); });

  var watch = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("rest", !e.isIntersecting); }); }, { rootMargin: "120px 0px" });
  $(".doors,.day,.lake").forEach(function (s) { watch.observe(s); });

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

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".copy"));
})();
