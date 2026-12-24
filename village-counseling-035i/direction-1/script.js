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

  var nav = one(".nav"), back = one(".dd-back", nav), dds = $(".dd", nav), now = null, wait = 0, hoverAt = 0;
  var fine = matchMedia("(hover:hover) and (pointer:fine)");
  function place(dd) {
    var b = one(".dd-btn", dd), p = one(".dd-panel", dd);
    var n = nav.getBoundingClientRect(), r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    var x = r.left + r.width / 2 - w / 2;
    x = Math.max(16, Math.min(root.clientWidth - 16 - w, x)) - n.left;
    p.style.left = x + "px";
    back.style.width = w + "px";
    back.style.height = h + "px";
    back.style.transform = "translateX(" + x + "px)";
  }
  $(".dd", nav).forEach(function (d) { d.style.position = "static"; });
  function show(dd) {
    clearTimeout(wait);
    if (now === dd) return;
    back.classList.toggle("fresh", !now);
    var way = now ? (dds.indexOf(dd) > dds.indexOf(now) ? 18 : -18) : 0;
    dds.forEach(function (d) {
      if (d === dd) one(".dd-panel", d).style.setProperty("--from", way + "px");
      one(".dd-btn", d).setAttribute("aria-expanded", d === dd);
    });
    if (now) now.classList.remove("open");
    place(dd);
    void dd.offsetWidth;
    dd.classList.add("open");
    nav.classList.add("open");
    now = dd;
  }
  function shut() {
    clearTimeout(wait);
    if (!now) return;
    now.classList.remove("open");
    one(".dd-btn", now).setAttribute("aria-expanded", "false");
    nav.classList.remove("open");
    now = null;
  }
  dds.forEach(function (dd) {
    dd.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      if (now !== dd) hoverAt = Date.now();
      show(dd);
    });
    dd.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      clearTimeout(wait);
      wait = setTimeout(shut, 260);
    });
    one(".dd-btn", dd).addEventListener("click", function (e) {
      if (now === dd && !(e.detail && fine.matches && Date.now() - hoverAt < 600)) shut(); else show(dd);
    });
    dd.addEventListener("focusout", function (e) { if (now === dd && e.relatedTarget && !dd.contains(e.relatedTarget)) shut(); });
  });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot");
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    menu.toggleAttribute("data-open", open);
    btn.setAttribute("aria-expanded", open);
    word.textContent = open ? "Close" : "Menu";
    menu.inert = !open;
    main.inert = foot.inert = open;
    if (open) {
      menu.scrollTop = 0;
      $(".m-name", menu).forEach(function (n) { n.setAttribute("aria-expanded", "false"); });
      $(".m-sub", menu).forEach(function (n) { n.classList.remove("open"); });
    }
  }
  btn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  menu.addEventListener("click", function (e) {
    var name = e.target.closest(".m-name");
    if (name) {
      var open = name.getAttribute("aria-expanded") !== "true";
      $(".m-name", menu).forEach(function (other) {
        var on = other === name && open;
        other.setAttribute("aria-expanded", on);
        document.getElementById(other.getAttribute("aria-controls")).classList.toggle("open", on);
      });
    } else if (e.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
    if (now) { var b = one(".dd-btn", now); if (now.contains(document.activeElement)) b.focus(); shut(); }
  });
  matchMedia("(min-width:1001px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  var rows = $(".row"), follow = 0;
  function hold(el) {
    cancelAnimationFrame(follow);
    root.style.overflowAnchor = "none";
    var begin = 0, hands = false;
    ["wheel", "touchstart", "keydown"].forEach(function (t) { addEventListener(t, function () { hands = true; }, { once: true, passive: true }); });
    (function step(t) {
      t = t || performance.now();
      begin = begin || t;
      if (t - begin > 720) { root.style.overflowAnchor = ""; return; }
      var top = el.getBoundingClientRect().top;
      if (!hands && top < 87.5) scrollBy({ top: top - 88, behavior: "instant" });
      last = Math.max(0, window.scrollY);
      follow = requestAnimationFrame(step);
    })();
  }
  rows.forEach(function (row) {
    one(".row-btn", row).addEventListener("click", function () {
      var open = !row.classList.contains("on");
      rows.forEach(function (o) {
        var on = o === row && open;
        o.classList.toggle("on", on);
        one(".row-btn", o).setAttribute("aria-expanded", on);
      });
      hold(row);
    });
  });

  var choices = one(".choices"), tbs = $(".tb", choices), box = one("#people"), people = $(".people>li", box);
  var moreBtn = one(".show-more", box), found = one(".found"), phone = matchMedia("(max-width:760px)"), FEW = 8;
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
    found.textContent = filter === "all" ? "" : n + " of " + people.length + " clinicians";
  }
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
          g.setAttribute("aria-hidden", "true");
          g.inert = true;
          g.style.cssText = "left:" + (a.left - home.left) + "px;top:" + (a.top - home.top) + "px;width:" + a.width + "px;list-style:none";
          box.appendChild(g);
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
  if (!still && "IntersectionObserver" in window) {
    var arrive = new IntersectionObserver(function (list) {
      var c = 0;
      list.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty("--c", c++ % 6);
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
      var t = one("template", p), ph = one(".bio-photo", dlg), body = one(".bio-body", dlg), cred = one(".bio-cred", dlg);
      opener = this;
      one("#bio-name").textContent = one(".p-name", p).textContent;
      cred.textContent = ph.textContent = body.textContent = "";
      [t.dataset.cred, t.dataset.role].forEach(function (s) { var l = document.createElement("span"); l.textContent = s; cred.appendChild(l); });
      var img = new Image();
      img.src = t.dataset.photo;
      img.alt = "";
      ph.appendChild(img);
      body.appendChild(t.content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  var map = one("#office-map"), dir = one("#directions"), picks = $(".map-pick"), marker = one(".marker"), frame = one(".map-box"), loading = 0;
  map.addEventListener("load", function () { clearTimeout(loading); frame.classList.remove("load"); });
  function markAt() {
    var on = one('.map-pick[aria-pressed="true"]').closest("li");
    marker.style.width = on.offsetWidth + "px";
    marker.style.height = on.offsetHeight + "px";
    marker.style.transform = "translate(" + on.offsetLeft + "px," + on.offsetTop + "px)";
  }
  function pick(b) {
    if (b.getAttribute("aria-pressed") === "true") return;
    frame.classList.add("load");
    clearTimeout(loading);
    loading = setTimeout(function () { frame.classList.remove("load"); }, 2500);
    map.src = "https://www.google.com/maps?q=" + b.dataset.q + "&z=15&output=embed";
    map.title = b.dataset.title;
    dir.href = b.dataset.dir;
    dir.setAttribute("aria-label", b.dataset.to);
    picks.forEach(function (o) {
      o.setAttribute("aria-pressed", o === b);
      one(".mp-label", o).textContent = o === b ? "Shown on map" : "Show on map";
    });
    markAt();
  }
  picks.forEach(function (b) { b.addEventListener("click", function () { pick(b); }); });
  $("[data-office]").forEach(function (a) { a.addEventListener("click", function () { pick(picks[+a.dataset.office]); }); });
  new ResizeObserver(markAt).observe(one(".addr"));

  function bad(f) { return !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value)); }
  [[".ct-form", ".send-note", "This form is a design concept and does not send messages.", "Please fill in the highlighted fields."],
   [".signup", ".form-note", "This form is a design concept, so nothing was sent.", "Please enter a valid email address."]].forEach(function (c) {
    var form = one(c[0]), note = one(c[1], form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      $("[required]", form).forEach(function (f) {
        var no = bad(f);
        f.setAttribute("aria-invalid", no);
        if (no && ok) { f.focus(); ok = false; }
      });
      note.textContent = ok ? c[2] : c[3];
    });
    form.addEventListener("input", function (e) { note.textContent = ""; e.target.removeAttribute("aria-invalid"); });
  });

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
