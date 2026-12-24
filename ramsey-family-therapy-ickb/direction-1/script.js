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

  var nav = one(".nav"), back = one(".dd-back", nav), dd = one(".dd", nav), ddBtn = one(".dd-btn", dd), panel = one(".dd-panel", dd);
  var open = false, wait = 0, hoverAt = 0, fine = matchMedia("(hover:hover) and (pointer:fine)");
  function show() {
    clearTimeout(wait);
    if (open) return;
    open = true;
    var n = nav.getBoundingClientRect(), r = ddBtn.getBoundingClientRect(), w = panel.offsetWidth;
    var x = Math.max(16, Math.min(root.clientWidth - 16 - w, r.left + r.width / 2 - w / 2)) - n.left;
    panel.style.left = back.style.left = x + "px";
    back.style.width = w + "px";
    back.style.height = panel.offsetHeight + "px";
    dd.classList.add("open"); nav.classList.add("open");
    ddBtn.setAttribute("aria-expanded", "true");
  }
  function shut() {
    clearTimeout(wait);
    if (!open) return;
    open = false;
    dd.classList.remove("open"); nav.classList.remove("open");
    ddBtn.setAttribute("aria-expanded", "false");
  }
  dd.style.position = "static";
  dd.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { if (!open) hoverAt = Date.now(); show(); } });
  dd.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { clearTimeout(wait); wait = setTimeout(shut, 260); } });
  ddBtn.addEventListener("click", function (e) { if (open && !(e.detail && fine.matches && Date.now() - hoverAt < 600)) shut(); else show(); });
  dd.addEventListener("focusout", function (e) { if (open && e.relatedTarget && !dd.contains(e.relatedTarget)) shut(); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot"), mScene = one(".m-scene");
  function setMenu(on) {
    if (on && !mScene.firstChild) $(".scene svg").forEach(function (s) {
      var c = s.cloneNode(true);
      $(".up", c).forEach(function (u) { u.setAttribute("class", ""); });
      $(".lit", c).forEach(function (u) { u.setAttribute("class", ""); });
      mScene.appendChild(c);
    });
    root.classList.toggle("menu-open", on);
    menu.toggleAttribute("data-open", on);
    btn.setAttribute("aria-expanded", on);
    word.textContent = on ? "Close" : "Menu";
    menu.inert = !on;
    main.inert = foot.inert = on;
    if (on) menu.scrollTop = 0;
  }
  btn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
    if (open) { if (dd.contains(document.activeElement)) ddBtn.focus(); shut(); }
  });
  matchMedia("(min-width:1081px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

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
    found.textContent = filter === "all" ? "Showing all " + n + " therapists." : "Showing " + n + " therapists who work with " + filter.toLowerCase() + ".";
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
      one(".bio-cred", dlg).innerHTML = one(".p-meta", p).innerHTML;
      one(".bio-body", dlg).innerHTML = one(".p-bio", p).innerHTML;
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  var map = one("#office-map"), dir = one("#directions"), picks = $(".map-pick"), frame = one(".map"), loading = 0;
  map.addEventListener("load", function () { clearTimeout(loading); frame.classList.remove("load"); });
  picks.forEach(function (b) { b.addEventListener("click", function () {
    if (b.getAttribute("aria-pressed") === "true") return;
    frame.classList.add("load");
    clearTimeout(loading);
    loading = setTimeout(function () { frame.classList.remove("load"); }, 2500);
    map.src = b.dataset.src;
    map.title = b.dataset.title;
    dir.href = b.dataset.dir;
    dir.setAttribute("aria-label", b.dataset.to);
    picks.forEach(function (o) {
      var here = o === b, text = here ? "Shown on map" : "Show on map";
      o.setAttribute("aria-pressed", here);
      one(".mp-label", o).textContent = text;
      o.setAttribute("aria-label", o.getAttribute("aria-label").replace(/^[^,]+/, text));
    });
  }); });

  var form = one(".ct-form"), note = one(".send-note", form);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    $("[required]", form).forEach(function (f) {
      var bad = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute("aria-invalid", bad);
      if (bad && ok) { f.focus(); ok = false; }
    });
    note.textContent = ok ? "This form is a design concept and does not send messages." : "Please fill in the highlighted fields.";
  });
  form.addEventListener("input", function (e) { note.textContent = ""; e.target.removeAttribute("aria-invalid"); });

  var trips = [];
  function drive() {
    trips.forEach(function (a) { a.cancel(); });
    trips = [];
    if (still) return;
    $(".scene svg").forEach(function (s) {
      if (!s.getBoundingClientRect().width) return;
      var car = one(".car", s), way = car.dataset.way.split(",").map(function (p) { return p.split(" "); });
      trips.push(car.animate(way.map(function (p) { return { transform: "translate(" + p[0] + "px," + p[1] + "px) rotate(" + p[2] + "deg)" }; }),
        { duration: 5600, delay: 1500, easing: "cubic-bezier(.45,.02,.25,1)", fill: "both" }));
    });
  }
  function park() { trips.forEach(function (a) { a.cancel(); }); trips = []; }
  $(".scene svg").forEach(function (s) {
    var w = s.viewBox.baseVal.width;
    $(".up", s).forEach(function (u) { u.style.setProperty("--t", (parseFloat(u.style.getPropertyValue("--x")) / w * 1.5).toFixed(2) + "s"); });
  });

  (function (els) {
    var asked = false, idle = 0;
    function arrived(el) {
      el.classList.add("in");
      if (el.classList.contains("scene")) drive();
    }
    function look(stopped) {
      asked = false;
      var high = innerHeight, bottom = window.scrollY + high >= root.scrollHeight - 4;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect(), seen = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || seen <= 0) return;
        if (seen / Math.min(r.height, high * 0.8) >= (stopped ? 0.15 : innerWidth <= 640 ? 0.25 : 0.42) || bottom) arrived(el);
      });
    }
    function ask() {
      if (!asked) { asked = true; requestAnimationFrame(function () { look(false); }); }
      clearTimeout(idle);
      idle = setTimeout(function () { look(true); }, 350);
    }
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    new ResizeObserver(ask).observe(document.body);
    var gone = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var r = e.boundingClientRect;
        if (still || e.isIntersecting || !r.height) return;
        if (r.top >= innerHeight || (r.bottom <= 0 && e.target.hasAttribute("data-both"))) {
          e.target.classList.remove("in");
          if (e.target.classList.contains("scene")) park();
        }
      });
    }, { rootMargin: "40px 0px 40px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".copy"));
})();
