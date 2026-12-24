
(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var last = window.scrollY, bar = document.querySelector(".bar");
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
  var nav = document.querySelector(".nav"), back = nav.querySelector(".dd-back"), mark = nav.querySelector(".nav-mark");
  var dds = $(".dd", nav), now = null, wait = 0, hoverAt = 0;
  var fine = matchMedia("(hover:hover) and (pointer:fine)");
  function place(dd) {
    var b = dd.querySelector(".dd-btn"), p = dd.querySelector(".dd-panel");
    var n = nav.getBoundingClientRect(), r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    var view = root.clientWidth, x = r.left + r.width / 2 - w / 2;
    x = Math.max(16, Math.min(view - 16 - w, x)) - n.left;
    p.style.left = x + "px";
    back.style.width = w + "px";
    back.style.height = h + "px";
    back.style.transform = "translateX(" + x + "px)";
    mark.style.width = r.width + "px";
    mark.style.transform = "translateX(" + (r.left - n.left) + "px)";
  }
  function show(dd) {
    clearTimeout(wait);
    if (now === dd) return;
    var fresh = !now;
    back.classList.toggle("fresh", fresh);
    mark.classList.toggle("fresh", fresh);
    var way = now ? (dds.indexOf(dd) > dds.indexOf(now) ? 18 : -18) : 0;
    dds.forEach(function (d) {
      var on = d === dd;
      if (on) d.querySelector(".dd-panel").style.setProperty("--from", way + "px");
      d.querySelector(".dd-btn").setAttribute("aria-expanded", on);
    });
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
    now.querySelector(".dd-btn").setAttribute("aria-expanded", "false");
    nav.classList.remove("open");
    bar.classList.remove("is-held");
    now = null;
  }
  dds.forEach(function (dd) {
    var b = dd.querySelector(".dd-btn");
    dd.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      clearTimeout(wait);
      if (now !== dd) hoverAt = Date.now();
      show(dd);
    });
    dd.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      clearTimeout(wait);
      wait = setTimeout(shut, 260);
    });
    b.addEventListener("click", function (e) {
      if (now === dd && !(e.detail && fine.matches && Date.now() - hoverAt < 600)) shut(); else show(dd);
    });
    dd.addEventListener("focusout", function (e) { if (now === dd && !dd.contains(e.relatedTarget) && e.relatedTarget) shut(); });
  });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (now) { var b = now.querySelector(".dd-btn"); if (now.contains(document.activeElement)) b.focus(); shut(); }
  });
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
    if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
  });
  matchMedia("(min-width:801px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });
  var hero = document.querySelector(".hero"), went = false;
  function go() {
    if (went) return;
    went = true;
    requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add("go"); }); });
  }
  var shown = $(".shot img").filter(function (i) { return i.offsetParent; });
  var first = shown[0];
  if (first && !first.complete) { first.addEventListener("load", go); first.addEventListener("error", go); setTimeout(go, 2500); }
  else go();
  var list = document.querySelector(".svc"), panels = $(".sp", list);
  var wide = matchMedia("(min-width:1101px)");
  function measure() {
    panels.forEach(function (p) {
      if (!wide.matches) { p.style.removeProperty("--sheet"); p.style.removeProperty("--peek"); return; }
      p.style.setProperty("--peek", Math.max(80, p.querySelector("h3").offsetHeight + 46) + "px");
      p.style.setProperty("--sheet", 26 + p.querySelector("h3").offsetHeight + p.querySelector(".sp-more").offsetHeight + 24 + "px");
    });
  }
  var follow = 0;
  function choose(panel, focus) {
    var closing = panel.classList.contains("on");
    var vertical = !wide.matches;
    if (vertical) root.style.overflowAnchor = "none";
    panels.forEach(function (p) {
      var on = p === panel && !closing;
      p.classList.toggle("on", on);
      p.querySelector("h3 button").setAttribute("aria-expanded", on);
    });
    if (!vertical) return;
    cancelAnimationFrame(follow);
    var begin = 0, hands = false, stop = function () { hands = true; };
    ["wheel", "touchstart", "keydown"].forEach(function (t) { addEventListener(t, stop, { once: true, passive: true }); });
    (function step(t) {
      t = t || performance.now();
      begin = begin || t;
      if (t - begin > 700) { root.style.overflowAnchor = ""; return; }
      var top = panel.getBoundingClientRect().top;
      if (!hands && top < 89.5) scrollBy({ top: top - 90, behavior: "instant" });
      last = Math.max(0, window.scrollY);
      if (t - begin < 640) follow = requestAnimationFrame(step); else root.style.overflowAnchor = "";
    })();
  }
  panels.forEach(function (p) { p.addEventListener("click", function (e) { if (e.target.closest("a") || (p.classList.contains("on") && !e.target.closest("h3,.open-sign"))) return; choose(p); }); });
  wide.addEventListener("change", measure);
  window.addEventListener("resize", measure);
  measure();
  if (document.fonts) document.fonts.ready.then(measure);
  var choices = document.querySelector(".choices"), tbs = $("button", choices);
  var people = $("#people>li"), st = document.querySelector(".tf-status"), box = document.querySelector(".people-box");
  var moreBtn = document.querySelector(".show-more"), phone = matchMedia("(max-width:640px)");
  var filter = "all", all = false, sizing = 0;
  function columns() { return getComputedStyle(document.getElementById("people")).gridTemplateColumns.split(" ").length; }
  function sort() {
    var n = 0;
    people.forEach(function (p) {
      var hit = filter === "all" || p.dataset.g.split(" ").indexOf(filter) > -1;
      p.hidden = !hit;
      if (hit) n++;
      p.classList.toggle("more-hidden", hit && phone.matches && !all && n > 12);
    });
    moreBtn.hidden = !(phone.matches && !all && n > 12);
    return n;
  }
  function rearrange(change) {
    var before = new Map(), from = box.offsetHeight;
    people.forEach(function (p) { if (p.offsetParent) before.set(p, p.getBoundingClientRect()); });
    clearTimeout(sizing);
    box.style.height = box.style.transition = "";
    root.style.overflowAnchor = "none";
    var n = change();
    if (!still) {
      var to = box.offsetHeight, c = 0, cols = columns();
      people.forEach(function (p) {
        p.classList.remove("enter", "wait");
        if (!p.offsetParent) return;
        var a = before.get(p), b = p.getBoundingClientRect();
        if (a) {
          if (p.animate && (a.left !== b.left || a.top !== b.top))
            p.animate([{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px)" }, { transform: "none" }],
              { duration: 600, easing: "cubic-bezier(.62,0,.18,1)" });
        } else {
          p.style.setProperty("--c", c++ % (cols * 2));
          void p.offsetWidth;
          p.classList.add("enter");
        }
      });
      box.style.height = from + "px";
      box.style.overflow = "clip";
      box.style.overflowClipMargin = "12px";
      void box.offsetHeight;
      box.style.transition = "height .6s cubic-bezier(.62,0,.18,1)";
      box.style.height = to + "px";
      sizing = setTimeout(function () { box.style.height = box.style.transition = box.style.overflow = ""; }, 640);
    }
    setTimeout(function () { root.style.overflowAnchor = ""; }, 700);
    return n;
  }
  function pill(name) { var s = document.createElement("span"); s.className = "pill " + name; s.setAttribute("aria-hidden", "true"); choices.appendChild(s); return s; }
  var trail = pill("trail"), chosen = pill("chosen");
  function put(p, b, jump) {
    if (jump) p.classList.add("jump");
    p.style.width = b.offsetWidth + "px";
    p.style.height = b.offsetHeight + "px";
    p.style.transform = "translate(" + b.offsetLeft + "px," + b.offsetTop + "px)";
    if (jump) { void p.offsetWidth; p.classList.remove("jump"); }
  }
  function settle() { put(chosen, choices.querySelector('[aria-pressed="true"]'), true); }
  settle();
  window.addEventListener("resize", settle);
  if (document.fonts) document.fonts.ready.then(settle);
  choices.addEventListener("pointerleave", function () { trail.classList.remove("show"); });
  tbs.forEach(function (b, i) {
    b.style.setProperty("--n", i);
    b.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "touch") return;
      if (!trail.classList.contains("show")) put(trail, choices.querySelector('[aria-pressed="true"]'), true);
      trail.classList.add("show");
      put(trail, b);
    });
    b.addEventListener("click", function () {
      filter = b.dataset.f;
      all = false;
      tbs.forEach(function (o) { o.setAttribute("aria-pressed", o === b); });
      put(chosen, b);
      var n = rearrange(sort);
      st.textContent = filter === "all" ? "" : "Showing " + n + " of " + people.length + ".";
    });
  });
  moreBtn.addEventListener("click", function () {
    all = true;
    var next = document.querySelector("#people>li.more-hidden .p-open");
    var y = window.scrollY;
    rearrange(sort);
    if (next) next.focus({ preventScroll: true });
    if (window.scrollY !== y) scrollTo({ top: y, behavior: "instant" });
  });
  phone.addEventListener("change", sort);
  sort();
  if (!still && "IntersectionObserver" in window) {
    var rows = new IntersectionObserver(function (list) {
      var c = 0;
      list.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty("--c", c++ % 8);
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
      var src = p.querySelector(".bio-src"), role = p.querySelector(".p-role");
      opener = this;
      dlg.querySelector("#bio-name").textContent = p.querySelector(".p-name").textContent;
      dlg.querySelector(".bio-cred").textContent = role ? role.textContent : "";
      var ph = dlg.querySelector(".bio-photo"), img = new Image();
      img.src = p.querySelector(".p-photo img").getAttribute("src");
      img.alt = "";
      ph.innerHTML = "";
      ph.appendChild(img);
      var body = dlg.querySelector(".bio-body");
      body.innerHTML = src.innerHTML;
      root.classList.add("bio-open");
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  dlg.querySelector(".bio-close").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { root.classList.remove("bio-open"); if (opener) opener.focus({ preventScroll: true }); });
  var map = document.querySelector(".ct-map iframe"), picks = $(".map-pick"), marker = document.querySelector(".marker");
  var box2 = document.querySelector(".ct-map"), loading = 0;
  map.addEventListener("load", function () { clearTimeout(loading); box2.classList.remove("load"); });
  function markAt() {
    var on = document.querySelector('.map-pick[aria-pressed="true"]').closest("li");
    marker.style.width = on.offsetWidth + "px";
    marker.style.height = on.offsetHeight + "px";
    marker.style.transform = "translate(" + on.offsetLeft + "px," + on.offsetTop + "px)";
  }
  picks.forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.getAttribute("aria-pressed") === "true") return;
      box2.classList.add("load");
      clearTimeout(loading);
      loading = setTimeout(function () { box2.classList.remove("load"); }, 2500);
      map.src = b.dataset.src;
      map.title = b.dataset.title;
      picks.forEach(function (o) {
        o.setAttribute("aria-pressed", o === b);
        o.querySelector(".mp-label").textContent = o === b ? "Shown on map" : "Show on map";
      });
      markAt();
    });
  });
  new ResizeObserver(markAt).observe(document.querySelector(".addr"));
  var form = document.querySelector(".ct-form"), note = form.querySelector(".form-note");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    $("[required]", form).forEach(function (f) {
      var bad = f.type === "checkbox" ? !f.checked : !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute("aria-invalid", bad);
      if (bad && ok) { f.focus(); ok = false; }
    });
    note.textContent = ok ? "Thanks. This form is a design concept, so nothing was sent." : "Please fill in the highlighted fields.";
  });
  form.addEventListener("input", function () { note.textContent = ""; });
  var both = ".stage, .bleed";
  $(".m-group").forEach(function (el, i) { el.style.setProperty("--n", i); });
  function arrivals(els) {
    var asked = false, rest = null;
    function look(stopped) {
      asked = false;
      var high = innerHeight, small = innerWidth <= 640;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect(), seen = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || seen <= 0) return;
        var part = seen / Math.min(r.height, high * 0.8);
        var need = stopped ? (small ? 0.12 : 0.25) : (small && r.height > 220 ? 0.25 : 0.52);
        var bottom = window.scrollY + high >= root.scrollHeight - 4;
        if (part >= need || bottom) el.classList.add("in");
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
        var below = r.top >= innerHeight;
        var above = r.bottom <= 0;
        if (below || (above && e.target.matches(both))) e.target.classList.remove("in");
      });
    }, { rootMargin: "40px 0px 40px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  }
  arrivals($("[data-seen]"));
  (function () {
    var said = document.querySelector(".impacts"), row = document.querySelector(".ready");
    function line() {
      var r = document.createRange(), end = 0;
      r.selectNodeContents(said);
      Array.prototype.forEach.call(r.getClientRects(), function (b) { if (b.right - b.left < said.offsetWidth - 1) end = Math.max(end, b.right); });
      row.style.setProperty("--line", Math.ceil(end - row.getBoundingClientRect().left) + "px");
    }
    line();
    window.addEventListener("resize", line);
    if (document.fonts) document.fonts.ready.then(line);
  })();
  (function () {
    var fees = document.querySelector(".fees");
    if (still || !fees) return;
    var bars = $(".fill", fees).map(function (f) { var em = f.querySelector("em"); return { f: f, em: em, full: parseInt(em.textContent, 10) }; }), run = 0;
    function count() {
      cancelAnimationFrame(run);
      if (!fees.classList.contains("in")) return;
      var from = performance.now();
      (function step() {
        bars.forEach(function (b) {
          var x = new DOMMatrix(getComputedStyle(b.f).transform).m41, w = b.f.offsetWidth || 1;
          b.em.textContent = Math.round(b.full * Math.max(0, 1 + x / w)) + " min";
        });
        if (performance.now() - from < 3200) run = requestAnimationFrame(step);
        else bars.forEach(function (b) { b.em.textContent = b.full + " min"; });
      })();
    }
    new MutationObserver(count).observe(fees, { attributes: true, attributeFilter: ["class"] });
  })();
  var line = panels.concat($(".card"));
  if (still || !("IntersectionObserver" in window)) line.forEach(function (p) { p.classList.add("here"); });
  else {
    var next = 0, tiles = new IntersectionObserver(function (seen) {
      seen.forEach(function (e) {
        if (!e.isIntersecting) return;
        var now = performance.now(), at = Math.max(now, next);
        next = at + 190;
        e.target.style.setProperty("--wait", (at - now) / 1000 + "s");
        e.target.classList.add("here");
        tiles.unobserve(e.target);
      });
    }, { threshold: .15 });
    line.forEach(function (p) { tiles.observe(p); });
  }
  (function () {
  var ocean = document.querySelector(".ocean"), cv = ocean.querySelector("canvas");
  var g = cv.getContext("2d"), W = 0, H = 0, rows = [], live = 0, started = 0, note = 0, noteL = 0, level = 0, mid0 = 0;
  var calm = ["rgba(255,255,255,.07)", "rgba(255,255,255,.12)", "rgba(255,255,255,.18)"];
  var warm = [], from = [200, 214, 205, .30], mid = [250, 210, 60, .92], top = [255, 247, 226, 1];
  for (var q = 0; q < 12; q++) {
    var u = q / 11, a = u < .45 ? from : mid, b = u < .45 ? mid : top, v = u < .45 ? u / .45 : (u - .45) / .55;
    warm.push("rgba(" + a.map(function (c, i) { var x = c + (b[i] - c) * v; return i < 3 ? Math.round(x) : x.toFixed(2); }).join(",") + ")");
  }
  function chance(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  function fill() {
    var d = Math.min(2, window.devicePixelRatio || 1), box = ocean.getBoundingClientRect(), r = chance(77), n = 0;
    if (!box.width) return;
    if (Math.round(box.width) === W && Math.round(box.height) === H) return;
    W = Math.round(box.width); H = Math.round(box.height);
    var line = ocean.querySelector("p").getBoundingClientRect();
    var sunBox = document.querySelector(".sun").getBoundingClientRect(); mid0 = sunBox.left + sunBox.width / 2 - box.left;
    note = line.right + 28; noteL = line.left - 28; level = line.top + line.height / 2 - box.top;
    cv.width = W * d; cv.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    rows = [];
    var small = W < 700 ? .74 : 1;
    for (var y = 5; y < H + 10; n++) {
      var t = y / H, thick = (1.5 + 3.4 * t) * small, len = (9 + 40 * t) * small, row = { y: y, t: t, h: thick, d: [], n: n };
      for (var x = -len * 2 - r() * len; x < W + len * 2; ) {
        var l = len * (.55 + r() * .95);
        row.d.push([x, l, r() * 6.283, .55 + r() * .7]);
        x += l + len * (.5 + r() * .85);
      }
      rows.push(row);
      y += (5.4 + 11 * t) * small;
    }
    paint(started ? performance.now() : 0);
  }
  function paint(now) {
    var s = now / 1000, bins = warm.map(function () { return []; }), low = calm.map(function () { return []; });
    g.clearRect(0, 0, W, H);
    rows.forEach(function (o) {
      var sway = Math.sin(s * .42 + o.n * .7) * (2 + 8 * o.t), wide = W < 700 ? 34 + 66 * o.t : 54 + 130 * o.t;
      o.d.forEach(function (p) {
        var x = p[0] + sway, m = x + p[1] / 2, swell = .5 + .5 * Math.sin(s * p[3] + p[2]);
        var far = (m - mid0) / wide, lit = Math.exp(-far * far) * (.55 + .45 * swell);
        var l = p[1] * (.62 + .38 * swell), k = [m - l / 2, o.y, l, o.h * (.8 + .2 * swell)];
        if (innerWidth <= 1000) {
          var side = Math.max(0, noteL + 28 - m, m - note + 28) / 46, up = (o.y - level) / 24;
          lit *= 1 - .8 * Math.exp(-side * side - up * up);
        } else if (Math.abs(o.y - level) < 22 && k[0] < note && k[0] + k[2] > noteL) return;
        if (lit > .07) bins[Math.min(11, Math.floor(lit * 13))].push(k);
        else low[p[2] < 2 ? 0 : p[2] < 4.4 ? 1 : 2].push(k);
      });
    });
    [[calm, low], [warm, bins]].forEach(function (pair) {
      pair[1].forEach(function (list, i) {
        if (!list.length) return;
        g.fillStyle = pair[0][i];
        g.beginPath();
        list.forEach(function (k) { g.roundRect ? g.roundRect(k[0], k[1] - k[3] / 2, k[2], k[3], k[3] / 2) : g.rect(k[0], k[1] - k[3] / 2, k[2], k[3]); });
        g.fill();
      });
    });
  }
  function flow(now) {
    if (!live) return;
    paint(now);
    requestAnimationFrame(flow);
  }
  new ResizeObserver(fill).observe(ocean);
  fill();
  if (!still) new IntersectionObserver(function (e) {
    var was = live;
    live = e[0].isIntersecting ? 1 : 0;
    if (live && !was) { started = 1; requestAnimationFrame(flow); }
  }).observe(ocean);
  })();
})();
(function () {
  var sec = document.querySelector(".together"), arch = document.querySelector(".arch");
  if (!sec || !arch) return;
  function place() {
    var s = sec.getBoundingClientRect(), a = arch.getBoundingClientRect();
    var cx = a.left + a.width / 2 - s.left, cy = a.top + a.height / 2 - s.top, r = innerWidth > 1000 ? cy - 30 : Math.min(cy - 30, Math.max(a.width, a.height) * 1.1);
    sec.style.setProperty("--rw", 2 * r + "px");
    sec.style.setProperty("--rx", cx - r + "px");
    sec.style.setProperty("--ry", cy - r + "px");
  }
  new ResizeObserver(place).observe(sec);
  place();
})();
(function () {
  var line = document.querySelector(".foot-base p");
  if (line) new IntersectionObserver(function (e) { document.documentElement.classList.toggle("at-end", e[0].isIntersecting); }, { threshold: .9 }).observe(line);
})();
