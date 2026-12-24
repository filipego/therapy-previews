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
    var top = one(".dd-btn", dd), panel = one(".dd-panel", dd);
    var n = nav.getBoundingClientRect(), r = top.getBoundingClientRect(), w = panel.offsetWidth;
    var x = Math.max(16, Math.min(root.clientWidth - 16 - w, r.left + r.width / 2 - w / 2)) - n.left;
    panel.style.left = x + "px";
    back.style.cssText = "width:" + w + "px;height:" + panel.offsetHeight + "px;transform:translateX(" + x + "px)";
    dd.classList.add("open");
    nav.classList.add("open");
    top.setAttribute("aria-expanded", "true");
  }
  function shut() {
    clearTimeout(wait);
    dds.forEach(function (dd) {
      dd.classList.remove("open");
      one(".dd-btn", dd).setAttribute("aria-expanded", "false");
    });
    nav.classList.remove("open");
  }
  dds.forEach(function (dd) {
    var top = one(".dd-btn", dd), panel = one(".dd-panel", dd), finger = false, link = top.tagName === "A";
    dd.style.position = "static";
    dd.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(dd); });
    dd.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { clearTimeout(wait); wait = setTimeout(shut, 260); } });
    top.addEventListener("pointerdown", function (e) { finger = e.pointerType !== "mouse"; });
    top.addEventListener("focus", function () { if (link && top.matches(":focus-visible") && !finger) show(dd); });
    top.addEventListener("click", function (e) {
      var open = dd.classList.contains("open");
      if (!link) { if (open && (finger || !e.detail)) shut(); else show(dd); }
      else if (finger && !open) { e.preventDefault(); show(dd); }
      else shut();
      finger = false;
    });
    dd.addEventListener("focusout", function (e) { if (e.relatedTarget && !dd.contains(e.relatedTarget)) shut(); });
    panel.addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot");
  var land = document.createElement("div");
  land.className = "m-land";
  land.setAttribute("aria-hidden", "true");
  $(".land").forEach(function (s) { land.appendChild(s.cloneNode(true)); });
  menu.appendChild(land);
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    menu.toggleAttribute("data-open", open);
    btn.setAttribute("aria-expanded", open);
    word.textContent = open ? "Close" : "Menu";
    menu.inert = !open;
    main.inert = foot.inert = open;
    if (open) menu.scrollTop = 0;
    sub(false);
  }
  var pluses = $(".m-name", menu);
  function sub(which) {
    pluses.forEach(function (p) {
      var open = p === which;
      p.setAttribute("aria-expanded", open);
      document.getElementById(p.getAttribute("aria-controls")).classList.toggle("open", open);
    });
  }
  btn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  pluses.forEach(function (p) { p.addEventListener("click", function () { sub(p.getAttribute("aria-expanded") === "true" ? null : p); }); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
    shut();
  });
  matchMedia("(min-width:1001px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  var choices = one(".choices"), tbs = $(".tb", choices), box = one("#people"), list = one(".people", box), people = $("li", list);
  var found = one("#found"), leaves = $(".lf"), filter = "all", sizing = 0;
  var shown = function (el) { return !!el.offsetParent; };
  function sort() {
    var n = 0;
    people.forEach(function (p) {
      var hit = filter === "all" || p.dataset.g.split(" ").indexOf(filter) > -1;
      if (hit) n++;
      p.hidden = !hit;
      leaves[p.dataset.i].classList.toggle("off", !hit);
    });
    found.textContent = filter === "all" ? "Showing all " + n + " people." : "Showing " + n + " people for " + filter + ".";
  }
  function rearrange(change) {
    var before = new Map(), from = box.offsetHeight, home = box.getBoundingClientRect();
    people.forEach(function (p) { if (shown(p)) before.set(p, p.getBoundingClientRect()); });
    $(".gone", list).forEach(function (g) { g.remove(); });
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
          g.setAttribute("aria-hidden", "true");
          g.inert = true;
          g.style.cssText = "left:" + (a.left - home.left) + "px;top:" + (a.top - home.top) + "px;width:" + a.width + "px;list-style:none";
          list.appendChild(g);
          g.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.94)" }], { duration: 240, easing: "ease-out", fill: "forwards" }).onfinish = function () { g.remove(); };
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
  function settle() { put(one('[aria-pressed="true"]', choices), true); }
  settle();
  window.addEventListener("resize", settle);
  if (document.fonts) document.fonts.ready.then(settle);
  tbs.forEach(function (b) {
    b.addEventListener("click", function () {
      if (filter === b.dataset.f) return;
      filter = b.dataset.f;
      tbs.forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      put(b);
      rearrange(sort);
    });
  });
  people.forEach(function (p) {
    var lf = leaves[p.dataset.i];
    p.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") lf.classList.add("stir"); });
    lf.addEventListener("animationend", function () { lf.classList.remove("stir"); });
  });

  var dlg = one("#bio"), opener = null;
  people.forEach(function (p) {
    one(".read", p).addEventListener("click", function () {
      opener = this;
      one("#bio-name").textContent = this.textContent;
      one(".bio-cred", dlg).innerHTML = one(".role", p).innerHTML;
      one(".bio-body", dlg).replaceChildren(one("template", p).content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  var reply = one(".reply");
  $(".qa").forEach(function (qa) {
    one(".ask-b", qa).addEventListener("click", function () {
      var open = qa.classList.toggle("open");
      this.setAttribute("aria-expanded", open);
      if (open && !still) { reply.classList.remove("tell"); void reply.getBoundingClientRect(); reply.classList.add("tell"); }
    });
  });

  var form = one(".ct-form"), note = one(".send-note", form);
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
