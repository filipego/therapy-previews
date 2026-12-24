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

  var hero = document.querySelector(".hero"), photo = hero.querySelector("img");
  function go() { requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add("go"); }); }); }
  if (photo.complete) go(); else { photo.addEventListener("load", go); photo.addEventListener("error", go); setTimeout(go, 2500); }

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
  var strips = $(".strip"), box5 = document.querySelector(".strips"), side = matchMedia("(min-width:1241px)");
  openers(strips, ".st-btn");
  function tall() {
    var need = 0;
    if (side.matches) strips.forEach(function (p) {
      var words = p.querySelector(".st-body").offsetHeight + 142;
      need = Math.max(need, p.classList.contains("has-photo") ? words / 0.6 : words + 40);
    });
    box5.style.setProperty("--sh", Math.ceil(need) + "px");
    windows();
  }
  function windows() {
    if (!side.matches) return;
    box5.style.setProperty("--w", box5.offsetWidth + "px");
    strips.forEach(function (p) { p.style.setProperty("--x", p.offsetLeft - box5.offsetLeft + "px"); });
  }
  var glass = new ResizeObserver(windows);
  strips.forEach(function (p) { glass.observe(p); });
  tall();
  window.addEventListener("resize", tall);
  if (document.fonts) document.fonts.ready.then(tall);
  openers($(".q"), ".q-btn");

  var choices = document.querySelector(".choices"), tbs = $(".tb", choices);
  var box = document.getElementById("people"), groups = $(".group[data-group]", box), admin = box.querySelector(".admin");
  var people = $(".people>li", box), heads = $(".group>h3", box), adminList = $(".p-list>li", box);
  var moreBtn = box.querySelector(".show-more"), phone = matchMedia("(max-width:760px)"), FEW = 9;
  var found = document.querySelector(".found"), filter = "all", all = false, sizing = 0;
  var shown = function (el) { return !!el.offsetParent; };

  function sort() {
    groups.forEach(function (g) {
      var n = 0, short = g.hasAttribute("data-short");
      $(".people>li", g).forEach(function (p) {
        var hit = filter === "all" || p.dataset.g.split(" ").indexOf(filter) > -1;
        if (hit) n++;
        p.hidden = !hit || (short && phone.matches && !all && n > FEW);
      });
      g.hidden = !n;
      if (short) moreBtn.hidden = !(phone.matches && !all && n > FEW);
    });
    admin.hidden = filter !== "all";
  }
  function rearrange(change) {
    var before = new Map(), from = box.offsetHeight, home = box.getBoundingClientRect();
    var all3 = people.concat(heads, adminList);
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
  function count(n, says) {
    var num = found.querySelector(".n"), w = found.querySelector(".w"), old = num.textContent, up = +n > +old;
    w.textContent = says;
    if (still || old === String(n)) { num.textContent = n; return; }
    num.textContent = "";
    var i = document.createElement("i");
    i.textContent = n;
    num.appendChild(i);
    i.animate([{ transform: "translateY(" + (up ? 70 : -70) + "%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, easing: "cubic-bezier(.23,1,.32,1)" });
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
      count(b.querySelector(".count").textContent, b.dataset.says);
    });
  });
  moreBtn.addEventListener("click", function () {
    all = true;
    var next = people.filter(function (p) { return !shown(p) && (filter === "all" || p.dataset.g.split(" ").indexOf(filter) > -1); })[0];
    var y = window.scrollY;
    rearrange(sort);
    if (next) next.querySelector(".p-open").focus({ preventScroll: true });
    if (window.scrollY !== y) scrollTo({ top: y, behavior: "instant" });
  });
  phone.addEventListener("change", sort);
  sort();

  if (!still && "IntersectionObserver" in window) {
    var rows = new IntersectionObserver(function (list) {
      var c = 0;
      list.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty("--c", c++ % 6);
        e.target.classList.remove("wait");
        e.target.classList.add("enter");
        rows.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -6% 0px" });
    people.forEach(function (p) { if (p.getBoundingClientRect().top > innerHeight) { p.classList.add("wait"); rows.observe(p); } });
  }

  var dlg = document.getElementById("bio"), opener = null;
  $("#people li").forEach(function (p) {
    p.querySelector(".p-open").addEventListener("click", function () {
      var t = p.querySelector("template"), ph = dlg.querySelector(".bio-photo"), body = dlg.querySelector(".bio-body");
      opener = this;
      dlg.querySelector("#bio-name").textContent = p.querySelector(".p-name").textContent;
      var cred = dlg.querySelector(".bio-cred");
      cred.textContent = "";
      t.dataset.role.split(", ").forEach(function (part, i) {
        if (i) cred.append(", ");
        var whole = document.createElement("span");
        whole.className = "nb";
        whole.textContent = part;
        cred.appendChild(whole);
      });
      dlg.querySelector(".bio-top").classList.toggle("no-photo", !t.dataset.photo);
      ph.innerHTML = body.innerHTML = "";
      if (t.dataset.photo) { var img = new Image(); img.src = t.dataset.photo; img.alt = ""; ph.appendChild(img); }
      body.appendChild(t.content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  dlg.querySelector(".bio-close").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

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
        o.querySelector(".mp-label").textContent = o === b ? "Shown on map" : "Show on map";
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
      var bad = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute("aria-invalid", bad);
      document.getElementById(f.id + "-error").hidden = !bad;
      if (bad && ok) { f.focus(); ok = false; }
    });
    sent.textContent = ok ? "This form is a design concept and does not send messages." : "";
  });
  var form = document.querySelector(".signup-form"), note = form.querySelector(".form-note"), keep = note.textContent, field = form.querySelector("input");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = /^\S+@\S+\.\S+$/.test(field.value);
    field.setAttribute("aria-invalid", !ok);
    note.textContent = ok ? note.dataset.thanks : "Please enter a valid email address.";
    if (!ok) field.focus();
  });
  form.addEventListener("input", function () { note.textContent = keep; field.removeAttribute("aria-invalid"); });

  (function (els) {
    var asked = false, rest = 0;
    $(".prices li").forEach(function (li, i) { li.style.setProperty("--k", i); });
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

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(document.querySelector(".copy"));
})();
