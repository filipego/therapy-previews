(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var one = function (s, c) { return (c || document).querySelector(s); };
  var small = matchMedia("(max-width:899px)"), phone = matchMedia("(max-width:640px)");

  var last = window.scrollY, bar = one(".bar");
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

  var nav = one(".nav"), back = one(".dd-back"), mark = one(".nav-mark"), dds = $(".dd", nav), now = null, wait = 0, hoverAt = 0;
  var fine = matchMedia("(hover:hover) and (pointer:fine)");
  function place(dd) {
    var b = one(".dd-btn", dd), p = one(".dd-panel", dd), n = nav.getBoundingClientRect(), r = b.getBoundingClientRect(), w = p.offsetWidth;
    var x = Math.max(16, Math.min(root.clientWidth - 16 - w, r.left + r.width / 2 - w / 2)) - n.left;
    p.style.left = x + "px";
    back.style.width = w + "px";
    back.style.height = p.offsetHeight + "px";
    back.style.transform = "translateX(" + x + "px)";
    mark.style.width = r.width + "px";
    mark.style.transform = "translateX(" + (r.left - n.left) + "px)";
  }
  function show(dd) {
    clearTimeout(wait);
    if (now === dd) return;
    back.classList.toggle("fresh", !now);
    mark.classList.toggle("fresh", !now);
    var way = now ? (dds.indexOf(dd) > dds.indexOf(now) ? 18 : -18) : 0;
    dds.forEach(function (d) { one(".dd-btn", d).setAttribute("aria-expanded", d === dd); });
    one(".dd-panel", dd).style.setProperty("--from", way + "px");
    if (now) now.classList.remove("open");
    place(dd);
    void dd.offsetWidth;
    dd.classList.add("open");
    nav.classList.add("open");
    bar.classList.add("is-held");
    now = dd;
  }
  function shut() {
    clearTimeout(wait);
    if (!now) return;
    now.classList.remove("open");
    one(".dd-btn", now).setAttribute("aria-expanded", "false");
    nav.classList.remove("open");
    bar.classList.remove("is-held");
    now = null;
  }
  dds.forEach(function (dd) {
    dd.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      clearTimeout(wait);
      if (now !== dd) hoverAt = Date.now();
      show(dd);
    });
    dd.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { clearTimeout(wait); wait = setTimeout(shut, 260); } });
    one(".dd-btn", dd).addEventListener("click", function (e) {
      if (now === dd && !(e.detail && fine.matches && Date.now() - hoverAt < 600)) shut(); else show(dd);
    });
    dd.addEventListener("focusout", function (e) { if (now === dd && e.relatedTarget && !dd.contains(e.relatedTarget)) shut(); });
  });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);

  var btn = one(".menu-btn"), menu = one("#menu"), main = one("main"), foot = one(".foot");
  $(".m-group", menu).forEach(function (g, i) { g.style.setProperty("--n", i); });
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", open);
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.inert = !open;
    main.inert = foot.inert = open;
    if (open) {
      menu.scrollTop = 0;
      $("button.m-name", menu).forEach(function (o) { o.setAttribute("aria-expanded", "false"); });
      $(".m-sub", menu).forEach(function (s) { s.classList.remove("open"); });
    }
  }
  var place = one(".land", foot).cloneNode(true);
  place.removeAttribute("data-seen");
  place.classList.remove("in", "was");
  one(".m-land").appendChild(place);
  new MutationObserver(function () {
    var open = root.classList.contains("menu-open");
    if (open === place.classList.contains("in")) return;
    if (!open) return place.classList.remove("in");
    place.getBoundingClientRect();
    requestAnimationFrame(function () { requestAnimationFrame(function () { place.classList.add("in"); }); });
  }).observe(root, { attributes: true, attributeFilter: ["class"] });
  btn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  menu.addEventListener("click", function (e) {
    var name = e.target.closest("button.m-name");
    if (name) {
      var open = name.getAttribute("aria-expanded") !== "true";
      $("button.m-name", menu).forEach(function (o) {
        var on = o === name && open;
        o.setAttribute("aria-expanded", on);
        document.getElementById(o.getAttribute("aria-controls")).classList.toggle("open", on);
      });
    } else if (e.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
    if (now) { var b = one(".dd-btn", now); if (now.contains(document.activeElement)) b.focus(); shut(); }
  });
  small.addEventListener("change", function () { if (root.classList.contains("menu-open")) setMenu(false); });

  (function () {
    var slides = $(".slide"), at = 0, seen = true, box = one(".slides");
    if (still) return;
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(box);
    setInterval(function () {
      if (!seen || document.hidden) return;
      var next = (at + 1) % slides.length, img = one("img", slides[next]);
      if (img.loading === "lazy") img.loading = "eager";
      if (!img.complete || !img.naturalWidth) return;
      slides.forEach(function (s) { s.classList.remove("was-on"); });
      slides[at].classList.replace("is-on", "was-on");
      slides[at].setAttribute("aria-hidden", "true");
      slides[next].classList.add("is-on");
      slides[next].removeAttribute("aria-hidden");
      at = next;
    }, 6500);
  })();

  $(".sv").forEach(function (s) {
    if (phone.matches && s.classList.contains("on")) { s.classList.remove("on"); one("h3 button", s).setAttribute("aria-expanded", "false"); }
    one("h3 button", s).addEventListener("click", function () { this.setAttribute("aria-expanded", s.classList.toggle("on")); });
  });

  (function () {
    var choices = one(".choices"), tabs = $("button", choices), live = one(".live"), box = one("#people"), more = one(".show-all"), moreBtn = one("#show-all");
    var groups = $(".group", box), people = $("li[data-g]", box), total = people.length, filter = "all", all = false, sizing = 0;
    function columns() { return getComputedStyle(one(".people", groups[0])).gridTemplateColumns.split(" ").length; }
    function sort() {
      var hits = 0, free = filter === "all", cut = 0;
      box.classList.toggle("all-in", free);
      var cap = phone.matches ? 9 : columns() * 2;
      groups.forEach(function (g) {
        var n = 0, key = g.dataset.group;
        $("li[data-g]", g).forEach(function (p) {
          var hit = free || p.dataset.g.split(" ").indexOf(filter) > -1, later = false;
          if (hit) { hits++; n++; }
          if (hit && !all) {
            if (free) later = (key === "mind" && n > cap) || (phone.matches && /body|spirit|yoga/.test(key));
            else later = phone.matches && hits > 12;
          }
          if (later) cut++;
          p.hidden = !hit || later;
        });
        g.hidden = !$("li[data-g]", g).some(function (p) { return !p.hidden; });
      });
      if (cut && cut < 3 && !free) { people.forEach(function (p) { if (p.dataset.g.split(" ").indexOf(filter) > -1) { p.hidden = false; p.closest(".group").hidden = false; } }); cut = 0; }
      more.hidden = !cut;
      one("span", moreBtn).textContent = "Show all " + hits + " practitioners";
      live.textContent = "Showing " + (hits - cut) + " of " + total + " practitioners";
      if (free) one('[data-group="mind"]', box).after(more); else box.append(more);
    }
    function rearrange() {
      var movers = people.concat($(".group h3", box)), before = new Map(), from = box.offsetHeight, high = innerHeight, c = 0;
      movers.forEach(function (p) { if (p.offsetParent) before.set(p, p.getBoundingClientRect()); });
      clearTimeout(sizing);
      box.style.height = box.style.transition = "";
      root.style.overflowAnchor = "none";
      sort();
      var to = box.offsetHeight;
      if (!still) {
        movers.forEach(function (p) {
          p.classList.remove("enter", "wait");
          if (!p.offsetParent) return;
          var a = before.get(p), b = p.getBoundingClientRect();
          if (b.top > high && (!a || a.top > high)) return;
          if (a && Math.abs(a.top - b.top) < high * 1.1) {
            if (a.left !== b.left || a.top !== b.top)
              p.animate([{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px)" }, { transform: "none" }], { duration: 600, easing: "cubic-bezier(.62,0,.18,1)" });
          } else if (p.matches("li")) {
            p.style.setProperty("--c", c++ % 16);
            void p.offsetWidth;
            p.classList.add("enter");
          }
        });
        box.style.height = from + "px";
        box.style.overflow = "clip";
        box.style.overflowClipMargin = "14px";
        void box.offsetHeight;
        box.style.transition = "height .6s cubic-bezier(.62,0,.18,1)";
        box.style.height = to + "px";
        sizing = setTimeout(function () { box.style.height = box.style.transition = box.style.overflow = ""; }, 640);
      }
      setTimeout(function () { root.style.overflowAnchor = ""; }, 700);
    }
    function pill(name) { var s = document.createElement("span"); s.className = "pill " + name; s.setAttribute("aria-hidden", "true"); choices.prepend(s); return s; }
    var chosen = pill("chosen"), trail = pill("trail");
    function put(p, b, jump) {
      var o = choices.getBoundingClientRect(), r = b.getBoundingClientRect();
      if (jump) p.classList.add("jump");
      p.style.width = r.width + "px";
      p.style.height = r.height + "px";
      p.style.transform = "translate(" + (r.left - o.left) + "px," + (r.top - o.top) + "px)";
      if (jump) { void p.offsetWidth; p.classList.remove("jump"); }
    }
    function settle() { put(chosen, one('[aria-pressed="true"]', choices), true); }
    new ResizeObserver(settle).observe(choices);
    document.fonts.ready.then(settle);
    choices.addEventListener("pointerleave", function () { trail.classList.remove("show"); });
    function pick(b) {
      filter = b.dataset.f;
      all = false;
      tabs.forEach(function (o) { o.setAttribute("aria-pressed", o === b); });
      put(chosen, b);
      rearrange();
    }
    tabs.forEach(function (b) {
      b.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "touch") return;
        if (!trail.classList.contains("show")) put(trail, one('[aria-pressed="true"]', choices), true);
        trail.classList.add("show");
        put(trail, b);
      });
      b.addEventListener("click", function () { pick(b); });
    });
    $("[data-pick]").forEach(function (a) { a.addEventListener("click", function () { pick(one('[data-f="' + a.dataset.pick + '"]', choices)); }); });
    moreBtn.addEventListener("click", function () {
      var y = scrollY, seen = people.filter(function (p) { return !p.hidden; });
      all = true;
      rearrange();
      var next = people.filter(function (p) { return !p.hidden && seen.indexOf(p) < 0; })[0];
      if (next && one("button", next)) one("button", next).focus({ preventScroll: true });
      if (scrollY !== y) scrollTo({ top: y, behavior: "instant" });
    });
    addEventListener("resize", function () { if (!all) sort(); });
    sort();
    if (!still) {
      var rows = new IntersectionObserver(function (list) {
        var c = 0;
        list.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.style.setProperty("--c", c++ % 8);
          if (e.target.classList.contains("wait")) e.target.classList.replace("wait", "enter");
          rows.unobserve(e.target);
        });
      }, { rootMargin: "0px 0px -5% 0px" });
      people.forEach(function (p) {
        if (p.getBoundingClientRect().top > innerHeight) { p.classList.add("wait"); rows.observe(p); }
        p.addEventListener("animationend", function () { p.classList.remove("enter"); });
      });
    }

    var dlg = one("#bio"), opener = null;
    people.forEach(function (p) {
      if (one("template", p)) one(".p-open", p).addEventListener("click", function () {
        var t = one("template", p), ph = one(".bio-photo", dlg), img = one(".p-photo img", p).cloneNode();
        opener = this;
        one("#bio-name").textContent = one(".p-name", p).textContent;
        one(".bio-cred", dlg).textContent = t.dataset.role;
        img.alt = ""; img.loading = "eager";
        ph.className = one(".p-photo", p).className.replace("p-photo", "bio-photo");
        ph.replaceChildren(img);
        one(".bio-body", dlg).replaceChildren(t.content.cloneNode(true));
        dlg.showModal();
        dlg.scrollTop = 0;
      });
    });
    one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });
  })();

  (function () {
    var dlg = one("#look"), box = one(".look-in", dlg), live = one(".sr", dlg), pics = $(".pic"), at = 0, opener = null, img = null, leaving = false;
    var EASE = "cubic-bezier(.23,1,.32,1)";
    function fit(el, p) {
      var side = phone.matches ? 12 : small.matches ? 24 : 104, top = phone.matches ? 76 : 40, low = phone.matches ? 124 : 40;
      if (small.matches && !phone.matches) top = low = 84;
      var w = +p.dataset.w, h = +p.dataset.h, k = Math.min(1, (innerWidth - side * 2) / w, (innerHeight - top - low) / h);
      el.style.width = Math.round(w * k) + "px";
      el.style.height = Math.round(h * k) + "px";
      box.style.top = top + "px";
      box.style.bottom = low + "px";
    }
    function make(n) {
      var p = pics[n], t = one("img", p), el = new Image();
      el.alt = t.alt;
      el.draggable = false;
      el.style.backgroundImage = "url(" + (t.currentSrc || t.src) + ")";
      el.src = p.dataset.big;
      fit(el, p);
      box.append(el);
      live.textContent = "Photo " + (n + 1) + " of " + pics.length;
      return el;
    }
    function from(el, p) {
      var a = p.getBoundingClientRect(), b = el.getBoundingClientRect();
      if (a.bottom < 0 || a.top > innerHeight) return "scale(.94)";
      return "translate(" + (a.left + a.width / 2 - b.left - b.width / 2) + "px," + (a.top + a.height / 2 - b.top - b.height / 2) + "px) scale(" + Math.max(a.width / b.width, a.height / b.height) + ")";
    }
    function open(n, b) {
      opener = b; at = n; leaving = false;
      box.replaceChildren();
      dlg.showModal();
      img = make(n);
      one(".look-close", dlg).focus({ preventScroll: true });
      if (!still) img.animate([{ transform: from(img, pics[n]), opacity: .4 }, { opacity: 1, offset: .3 }, { transform: "none", opacity: 1 }], { duration: 560, easing: EASE });
    }
    function close() {
      if (leaving || !dlg.open) return;
      if (still || !img) return dlg.close();
      leaving = true;
      var a = img.animate([{ transform: getComputedStyle(img).transform, opacity: 1 }, { transform: pics[at] === opener ? from(img, pics[at]) : "scale(.94)", opacity: 0 }], { duration: 260, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards" });
      a.onfinish = a.oncancel = function () { if (dlg.open) dlg.close(); };
    }
    function go(d, x) {
      if (leaving) return;
      var old = img, start = x || 0;
      at = (at + d + pics.length) % pics.length;
      img = make(at);
      if (still) return old.remove();
      old.animate([{ transform: "translateX(" + start + "px)", opacity: 1 }, { transform: "translateX(" + (start - d * 90) + "px)", opacity: 0 }], { duration: 260, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards" }).onfinish = function () { old.remove(); };
      img.animate([{ transform: "translateX(" + d * 110 + "px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, easing: EASE, delay: 60, fill: "backwards" });
    }
    pics.forEach(function (b, n) { b.addEventListener("click", function () { open(n, b); }); });
    one(".look-close", dlg).addEventListener("click", close);
    one(".prev", dlg).addEventListener("click", function () { go(-1); });
    one(".next", dlg).addEventListener("click", function () { go(1); });
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") go(-1); else if (e.key === "ArrowRight") go(1); else return;
      e.preventDefault();
    });
    one(".look-close", dlg).addEventListener("click", function (e) {
      if (!e.detail || !matchMedia("(hover:hover) and (pointer:fine)").matches) return;
      nav.style.pointerEvents = "none";
      window.addEventListener("pointermove", function away(m) {
        if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 60) return;
        nav.style.pointerEvents = "";
        window.removeEventListener("pointermove", away);
      });
    });
    dlg.addEventListener("close", function () {
      leaving = false; img = null;
      box.replaceChildren();
      if (opener) opener.focus({ preventScroll: true });
    });
    addEventListener("resize", function () { if (dlg.open && img) fit(img, pics[at]); });
    var down = null, moved = 0;
    dlg.addEventListener("pointerdown", function (e) { moved = 0; down = e.isPrimary && !e.target.closest("button") ? { x: e.clientX, id: e.pointerId, touch: e.pointerType !== "mouse" } : null; });
    dlg.addEventListener("pointermove", function (e) {
      if (!down || !down.touch || e.pointerId !== down.id || !img || leaving) return;
      moved = e.clientX - down.x;
      img.style.transform = "translateX(" + moved + "px)";
    });
    function up(e) {
      if (!down || e.pointerId !== down.id) return;
      var x = moved, el = img;
      down = null;
      if (!x || !el) return;
      el.style.transform = "";
      if (e.type === "pointerup" && Math.abs(x) > 48) go(x < 0 ? 1 : -1, x);
      else if (!still) el.animate([{ transform: "translateX(" + x + "px)" }, { transform: "none" }], { duration: 320, easing: EASE });
    }
    dlg.addEventListener("pointerup", up);
    dlg.addEventListener("pointercancel", up);
    dlg.addEventListener("click", function (e) { if (!e.target.closest("button,img") && Math.abs(moved) < 8) close(); });
  })();

  (function () {
    var map = one("#office-map"), way = one("#directions"), picks = $(".map-pick"), marker = one(".marker"), box = one(".offices");
    function put(jump) {
      var li = one('.map-pick[aria-pressed="true"]').closest("li"), o = box.getBoundingClientRect(), r = li.getBoundingClientRect();
      marker.classList.toggle("jump", !!jump);
      marker.style.width = r.width + "px";
      marker.style.height = r.height + "px";
      marker.style.transform = "translate(" + (r.left - o.left) + "px," + (r.top - o.top) + "px)";
    }
    picks.forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.getAttribute("aria-pressed") === "true") return;
        picks.forEach(function (o) {
          var on = o === b, word = on ? "Shown on map" : "Show on map";
          o.setAttribute("aria-pressed", on);
          one(".mp-label", o).textContent = word;
          o.setAttribute("aria-label", o.getAttribute("aria-label").replace(/^Shown? on map/, word));
        });
        map.src = "https://www.google.com/maps?q=" + b.dataset.q + "&z=15&output=embed";
        map.title = b.dataset.title;
        way.href = "https://www.google.com/maps/search/?api=1&query=" + b.dataset.q;
        way.setAttribute("aria-label", b.dataset.to);
        put();
        var r = map.getBoundingClientRect();
        if (r.top > innerHeight - 160 || r.bottom < 160) scrollTo({ top: scrollY + r.top - 120, behavior: still ? "instant" : "smooth" });
      });
    });
    new ResizeObserver(function () { put(true); }).observe(box);
  })();

  function bad(f) { return !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value.trim())); }
  [[".contact-form", ".send-note", "This form is a design concept and does not send messages."],
   [".signup-form", ".form-note", "This form is a design concept, so nothing was sent."]].forEach(function (c) {
    var form = one(c[0]), note = one(c[1], form);
    function tell(f, no) {
      f.setAttribute("aria-invalid", no);
      var e = document.getElementById(f.id + "-error");
      if (e) e.hidden = !no;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var first = null;
      $("[required]", form).forEach(function (f) { var no = bad(f); tell(f, no); if (no && !first) first = f; });
      if (first) first.focus();
      note.textContent = !first ? c[2] : c[0] === ".signup-form" ? "Please enter a valid email address." : "";
    });
    form.addEventListener("input", function (e) { note.textContent = ""; if (e.target.required && !bad(e.target)) tell(e.target, false); });
  });

  (function (els) {
    var asked = false, rest = null;
    var whole = matchMedia("(min-width:1200px)"), grow = one(".grow"), parts = $(".seg", grow);
    function part(el) { return whole.matches && parts.indexOf(el) > -1; }
    var ready = new WeakSet(), waiting = new WeakSet();
    function arrive(el) {
      var im = el.matches(".ab-ph,.pic") && one("img", el);
      if (!im || ready.has(el)) return el.classList.add("in");
      if (waiting.has(el)) return;
      waiting.add(el);
      im.loading = "eager";
      im.decode().catch(function () {}).then(function () { ready.add(el); ask(); });
    }
    function look(stopped) {
      asked = false;
      var high = innerHeight, bottom = scrollY + high >= root.scrollHeight - 4;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = (part(el) ? grow : el).getBoundingClientRect(), seen = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || seen <= 0) return;
        var need = stopped ? .12 : el.matches(".flower") ? .3 : el.matches(".foot-logo,.land") ? .5 : el.matches(".seg") ? (whole.matches ? .3 : .55) : el.matches(".pic,.ab-ph") ? .35 : .25;
        if (seen / Math.min(r.height, high * .8) >= need || bottom) arrive(el);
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
    var gone = new IntersectionObserver(function (list) {
      list.forEach(function (e) {
        if (still || e.isIntersecting || !e.boundingClientRect.height || part(e.target)) return;
        e.target.classList.remove("in");
        if (e.target === grow && whole.matches) parts.forEach(function (p) { p.classList.remove("in"); });
      });
    }, { rootMargin: "120px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }, { threshold: .9 }).observe(one(".copy"));
})();
