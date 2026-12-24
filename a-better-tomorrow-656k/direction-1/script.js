(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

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

  var nav = document.querySelector(".nav"), back = nav.querySelector(".dd-back");
  var dds = $(".dd", nav), now = null, wait = 0, hoverAt = 0;
  var fine = matchMedia("(hover:hover) and (pointer:fine)");
  function place(dd) {
    var b = dd.querySelector(".dd-btn"), p = dd.querySelector(".dd-panel");
    var n = nav.getBoundingClientRect(), r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    var x = r.left + r.width / 2 - w / 2;
    x = Math.max(16, Math.min(root.clientWidth - 16 - w, x)) - n.left;
    p.style.left = x + "px";
    back.style.width = w + "px";
    back.style.height = h + "px";
    back.style.transform = "translateX(" + x + "px)";
  }
  function show(dd) {
    clearTimeout(wait);
    if (now === dd) return;
    back.classList.toggle("fresh", !now);
    var way = now ? (dds.indexOf(dd) > dds.indexOf(now) ? 18 : -18) : 0;
    dds.forEach(function (d) {
      if (d === dd) d.querySelector(".dd-panel").style.setProperty("--from", way + "px");
      d.querySelector(".dd-btn").setAttribute("aria-expanded", d === dd);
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
    now.querySelector(".dd-btn").setAttribute("aria-expanded", "false");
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
    dd.querySelector(".dd-btn").addEventListener("click", function (e) {
      if (now === dd && !(e.detail && fine.matches && Date.now() - hoverAt < 600)) shut(); else show(dd);
    });
    dd.addEventListener("focusout", function (e) { if (now === dd && e.relatedTarget && !dd.contains(e.relatedTarget)) shut(); });
  });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);

  var btn = document.querySelector(".menu-btn"), word = document.querySelector(".menu-word"), menu = document.getElementById("menu");
  var main = document.querySelector("main"), foot = document.querySelector("footer");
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
    if (now) { var b = now.querySelector(".dd-btn"); if (now.contains(document.activeElement)) b.focus(); shut(); }
  });
  matchMedia("(min-width:1001px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  var hero = document.querySelector(".hero"), slides = $(".slide", hero), photo = slides[0].querySelector("img"), turn = 0, at = 0;
  function go() { setTimeout(function () { hero.classList.add("set"); }, 3600); requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add("go"); }); }); }
  var gone0 = false;
  function once() { if (!gone0) { gone0 = true; go(); } }
  if (photo.decode) photo.decode().then(once, once); else if (photo.complete) once(); else photo.addEventListener("load", once);
  setTimeout(once, 2500);
  if (!still) {
    var turns = function () {
      clearInterval(turn);
      if (document.hidden) return;
      turn = setInterval(function () {
        var next = (at + 1) % slides.length;
        if (!slides[next].querySelector("img").complete) return;
        slides.forEach(function (f) { f.classList.remove("was"); });
        slides[at].classList.add("was"); slides[at].classList.remove("is-on"); slides[at].setAttribute("aria-hidden", "true");
        slides[next].classList.add("is-on"); slides[next].removeAttribute("aria-hidden");
        at = next;
      }, 6500);
    };
    window.addEventListener("load", function () { slides.forEach(function (f) { f.querySelector("img").loading = "eager"; }); turns(); });
    document.addEventListener("visibilitychange", turns);
  }

  var follow = 0;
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
  function openers(items, button) {
    items.forEach(function (item) {
      var b = item.querySelector(button);
      b.addEventListener("click", function () {
        var open = !item.classList.contains("on");
        items.forEach(function (o) {
          var on = o === item && open;
          o.classList.toggle("on", on);
          o.querySelector(button).setAttribute("aria-expanded", on);
        });
        hold(item);
      });
    });
  }
  openers($(".sv"), ".sv-btn");
  openers($(".q"), ".q-btn");
  if (matchMedia("(max-width:760px)").matches) {
    var first = document.querySelector(".sv.on");
    if (first) { first.classList.remove("on"); first.querySelector(".sv-btn").setAttribute("aria-expanded", "false"); }
  }
  function therapies() {
    var row = document.getElementById("interventions");
    if (location.hash === "#interventions" && !row.classList.contains("on")) row.querySelector(".sv-btn").click();
  }
  $('a[href="#interventions"]').forEach(function (a) { a.addEventListener("click", function () { setTimeout(therapies, 60); }); });
  therapies();

  var choices = document.querySelector(".choices"), tbs = $(".tb", choices), search = document.getElementById("p-search");
  var box = document.getElementById("people"), groups = $(".group", box), people = $(".people>li", box), heads = $(".group>h3", box);
  var moreBtn = document.getElementById("show-all"), live = document.querySelector(".live"), none = box.querySelector(".no-match");
  var phone = matchMedia("(max-width:760px)"), filter = "all", all = false, sizing = 0;
  var shown = function (el) { return !!el.offsetParent; };
  function fold(t) { return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  people.forEach(function (p) { p.dataset.k = fold(p.dataset.n); });

  function sort() {
    var q = fold(search.value.trim()), free = filter === "all" && !q;
    var hits = people.filter(function (p) {
      return (filter === "all" || p.dataset.g.split(" ").indexOf(filter) > -1) && p.dataset.k.indexOf(q) > -1;
    });
    var across = getComputedStyle(groups[1].querySelector(".people")).gridTemplateColumns.split(" ").length;
    if (groups[1].hidden || across < 2) across = phone.matches ? 3 : innerWidth > 1320 ? 7 : innerWidth > 1000 ? 6 : 5;
    var few = phone.matches ? (free ? 4 + 9 : 12) : free ? 4 + across * 2 : Infinity;
    var cut = !all && hits.length > few;
    people.forEach(function (p) { p.hidden = true; });
    hits.forEach(function (p, i) { p.hidden = cut && i >= few; });
    groups.forEach(function (g) { g.hidden = !$(".people>li", g).some(function (p) { return !p.hidden; }); });
    var n = cut ? few : hits.length;
    moreBtn.hidden = !cut;
    moreBtn.querySelector("span").textContent = "Show all " + hits.length;
    none.hidden = hits.length > 0;
    live.textContent = "Showing " + n + " of " + (cut ? hits.length : people.length);
  }
  function rearrange(change) {
    var before = new Map(), from = box.offsetHeight, home = box.getBoundingClientRect();
    var all3 = people.concat(heads);
    all3.forEach(function (p) { if (shown(p)) before.set(p, p.getBoundingClientRect()); });
    $(".gone", box).forEach(function (g) { g.remove(); });
    clearTimeout(sizing);
    box.style.height = box.style.transition = "";
    root.style.overflowAnchor = "none";
    change();
    if (!still) {
      var to = box.offsetHeight, c = 0;
      all3.forEach(function (p) {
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
        } else if (p.matches("li")) {
          p.style.setProperty("--c", Math.min(c++, 11));
          void p.offsetWidth;
          p.classList.add("enter");
        }
      });
      box.style.height = from + "px";
      box.style.overflow = "clip";
      box.style.overflowClipMargin = "12px";
      void box.offsetHeight;
      box.style.transition = "height .62s cubic-bezier(.62,0,.18,1)";
      box.style.height = to + "px";
      sizing = setTimeout(function () { box.style.height = box.style.transition = box.style.overflow = ""; }, 660);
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
  function settle() { put(choices.querySelector('[aria-pressed="true"]'), true); }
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
  search.addEventListener("input", function () { all = false; rearrange(sort); });
  moreBtn.addEventListener("click", function () {
    all = true;
    var before = people.filter(shown), y = window.scrollY;
    rearrange(sort);
    var next = people.filter(function (p) { return shown(p) && before.indexOf(p) < 0; })[0];
    if (next) next.querySelector(".p-open").focus({ preventScroll: true });
    if (window.scrollY !== y) scrollTo({ top: y, behavior: "instant" });
  });
  var wide = innerWidth;
  window.addEventListener("resize", function () { if (innerWidth !== wide) { wide = innerWidth; sort(); } });
  sort();

  if (!still && "IntersectionObserver" in window) {
    var rows = new IntersectionObserver(function (list) {
      var c = 0;
      list.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty("--c", c++ % 7);
        e.target.classList.remove("wait");
        e.target.classList.add("enter");
        rows.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -6% 0px" });
    people.forEach(function (p) { if (p.getBoundingClientRect().top > innerHeight) { p.classList.add("wait"); rows.observe(p); } });
  }

  var dlg = document.getElementById("bio"), opener = null;
  people.forEach(function (p) {
    p.querySelector(".p-open").addEventListener("click", function () {
      var t = p.querySelector("template"), ph = dlg.querySelector(".bio-photo"), body = dlg.querySelector(".bio-body");
      var state = dlg.querySelector(".bio-status"), img = new Image();
      opener = this;
      dlg.querySelector("#bio-name").textContent = p.dataset.n;
      dlg.querySelector(".bio-cred").textContent = t.dataset.role;
      state.textContent = t.dataset.status; state.hidden = !t.dataset.status;
      ph.classList.toggle("p-none", !t.dataset.photo);
      img.src = t.dataset.photo || "assets/lotus.png"; img.alt = "";
      ph.replaceChildren(img);
      body.replaceChildren(t.content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  dlg.querySelector(".bio-close").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  (function () {
    var stage = document.querySelector(".stage"), cards = $(".card", stage), held = false, x0 = 0, dx = 0;
    function mark() {
      cards.forEach(function (c) { c.toggleAttribute("inert", c.dataset.at !== "0"); c.setAttribute("aria-hidden", c.dataset.at !== "0"); });
    }
    function step(way) {
      cards.forEach(function (c) {
        var to = +c.dataset.at - way;
        if (Math.abs(to) > 1) {
          c.classList.add("hop");
          c.dataset.at = to > 1 ? -1 : 1;
          void c.offsetWidth;
          requestAnimationFrame(function () { requestAnimationFrame(function () { c.classList.remove("hop"); }); });
        } else c.dataset.at = to;
      });
      mark();
    }
    document.querySelector(".next").addEventListener("click", function () { step(1); });
    document.querySelector(".prev").addEventListener("click", function () { step(-1); });
    document.querySelector(".rv-go").addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1);
    });
    stage.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      held = true; x0 = e.clientX; dx = 0;
      stage.classList.add("held");
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    });
    stage.addEventListener("pointermove", function (e) { if (held) { dx = e.clientX - x0; stage.style.setProperty("--dx", dx + "px"); } });
    function drop() {
      if (!held) return;
      held = false;
      stage.classList.remove("held");
      void stage.offsetWidth;
      stage.style.setProperty("--dx", "0px");
      if (Math.abs(dx) > Math.min(90, innerWidth * .16)) step(dx < 0 ? 1 : -1);
    }
    stage.addEventListener("pointerup", drop);
    stage.addEventListener("pointercancel", drop);
    mark();
  })();

  (function () {
    var list = document.querySelector(".posts"), items = $("li", list);
    function windows() {
      var W = list.offsetWidth;
      items.forEach(function (li, i) {
        var a = li.firstElementChild;
        a.style.setProperty("--rw", (phone.matches ? W * 2.2 : W) + "px");
        a.style.setProperty("--x", (phone.matches ? W * [0, .6, 1.2][i % 3] : li.offsetLeft - list.offsetLeft) + "px");
      });
    }
    new ResizeObserver(windows).observe(list);
    windows();
  })();

  var map = document.getElementById("office-map"), dir = document.getElementById("directions"), picks = $(".map-pick");
  var marker = document.querySelector(".marker"), frame = document.querySelector(".ct-map"), loading = 0;
  map.addEventListener("load", function () { clearTimeout(loading); frame.classList.remove("load"); });
  function markAt() {
    var on = document.querySelector('.map-pick[aria-pressed="true"]').closest("li");
    marker.style.width = on.offsetWidth + "px";
    marker.style.height = on.offsetHeight + "px";
    marker.style.transform = "translate(" + on.offsetLeft + "px," + on.offsetTop + "px)";
  }
  picks.forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.getAttribute("aria-pressed") === "true") return;
      frame.classList.add("load");
      clearTimeout(loading);
      loading = setTimeout(function () { frame.classList.remove("load"); }, 2500);
      map.src = "https://www.google.com/maps?q=" + b.dataset.q + "&z=15&output=embed";
      map.title = b.dataset.title;
      dir.href = "https://www.google.com/maps/search/?api=1&query=" + b.dataset.q;
      dir.setAttribute("aria-label", b.dataset.to);
      picks.forEach(function (o) {
        o.setAttribute("aria-pressed", o === b);
        var says = o === b ? "Shown on map" : "Show on map";
        o.querySelector(".mp-label").textContent = says;
        o.setAttribute("aria-label", o.getAttribute("aria-label").replace(/^[^,]+/, says));
      });
      markAt();
    });
  });
  new ResizeObserver(markAt).observe(document.querySelector(".addr"));

  var cf = document.getElementById("contact-form"), sent = document.getElementById("send-note");
  cf.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    $("[required]", cf).forEach(function (f) {
      var bad = f.type === "checkbox" ? !f.checked : !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute("aria-invalid", bad);
      document.getElementById(f.id + "-error").hidden = !bad;
      if (bad && ok) { f.focus(); ok = false; }
    });
    sent.textContent = ok ? "This form is a design concept and does not send messages." : "";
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
        if (seen / Math.min(r.height, high * 0.8) >= (+el.dataset.from || (stopped ? 0.15 : innerWidth <= 760 ? 0.25 : 0.42)) || bottom) el.classList.add("in");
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

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(document.querySelector(".copy"));

  (function () {
    var menu = document.getElementById("menu"), spot = document.querySelector(".m-sea"), sea = document.querySelector(".foot .sea");
    if (!menu || !spot || !sea) return;
    var copy = sea.cloneNode(true);
    ["data-seen", "data-both", "data-from"].forEach(function (a) { copy.removeAttribute(a); });
    copy.classList.remove("in");
    spot.appendChild(copy);
    new MutationObserver(function () {
      if (!menu.hasAttribute("data-open")) return copy.classList.remove("in");
      copy.getBoundingClientRect();
      requestAnimationFrame(function () { requestAnimationFrame(function () { copy.classList.add("in"); }); });
    }).observe(menu, { attributes: true, attributeFilter: ["data-open"] });
  })();
})();
