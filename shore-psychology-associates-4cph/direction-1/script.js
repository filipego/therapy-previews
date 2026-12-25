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
    x = Math.max(16, Math.min(n.right - w, x)) - n.left;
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
        dds.forEach(function (d) {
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
    if (open) menu.scrollTop = 0;
  }
  btn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
    if (now) { var b = one(".dd-btn", now); if (now.contains(document.activeElement)) b.focus(); shut(); }
  });
  matchMedia("(min-width:1001px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  var choices = one(".choices"), radios = $("input", choices), box = one("#people"), people = $(".people>li", box);
  var status = one(".status"), filter = "all", sizing = 0;
  var shown = function (el) { return !!el.offsetParent; };
  function sort() {
    var n = 0;
    people.forEach(function (p) {
      p.hidden = filter !== "all" && p.dataset.g !== filter;
      if (!p.hidden) n++;
    });
    status.textContent = "Showing " + (filter === "all" ? "all " : "") + n + (n === 1 ? " person" : " people") + (filter === "all" ? "." : " for " + filter + ".");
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
  function settle() { put(one(":checked", choices).parentNode, true); }
  window.addEventListener("resize", settle);
  if (document.fonts) document.fonts.ready.then(settle);
  radios.forEach(function (r) {
    r.addEventListener("change", function () {
      filter = r.value;
      put(r.parentNode);
      rearrange(sort);
    });
  });
  filter = one(":checked", choices).value;
  sort();
  settle();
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
      var face = one(".face", p).cloneNode(true), ph = one(".bio-photo", dlg), body = one(".bio-body", dlg);
      opener = this;
      face.removeAttribute("loading");
      one("#bio-name").textContent = one("h3", p).textContent;
      one(".bio-cred", dlg).innerHTML = one(".meta", p).innerHTML;
      ph.replaceChildren(face);
      body.replaceChildren(...one(".bio-text", p).cloneNode(true).childNodes);
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  function bad(f) { return !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value)); }
  [[".ct-form", ".send-note", "This form is a design concept and does not send messages.", "Please fill in the highlighted fields."]].forEach(function (c) {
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

  var seaTools = (function () {
    function water(W, y0, u, P) {
      var N = 72, x = [], h = [], d = [], q = [], wet = [], damp = [], mx = [], X = [], Q = [], H = [], i, j, k, c = 0;
      for (i = -60; i <= W + 60; i += 4) {
        for (j = 0; j < P.length - 2 && P[j + 1][0] < i; j++);
        var a = P[Math.max(0, j - 1)], b = P[j], e = P[j + 1], f = P[Math.min(P.length - 1, j + 2)], w = e[0] - b[0], p = (i - b[0]) / w,
          m0 = (e[1] - a[1]) / (e[0] - a[0]) * w, m1 = (f[1] - b[1]) / (f[0] - b[0]) * w,
          y = (2 * p * p * p - 3 * p * p + 1) * b[1] + (p * p * p - 2 * p * p + p) * m0 + (3 * p * p - 2 * p * p * p) * e[1] + (p * p * p - p * p) * m1 - y0;
        X.push(i); H.push(y); Q.push(c); c += 4 / (u * (0.3 + 0.7 * y / H[0]));
      }
      for (i = 0, j = 0; i < N; i++) {
        var g = Q[Q.length - 1] * i / (N - 1); while (j < Q.length - 2 && Q[j + 1] < g) j++;
        k = (g - Q[j]) / (Q[j + 1] - Q[j]); x.push(Math.round((X[j] + 4 * k) * 10) / 10); h.push(H[j] + (H[j + 1] - H[j]) * k); d.push(h[i] / H[0]); q.push(g); wet.push(0); damp.push(0);
      }
      for (i = 0; i < N - 1; i++) mx.push(Math.round((x[i] + x[i + 1]) * 5) / 10);
      var sin = Math.sin, r1 = function (v) { return Math.round(v * 10) / 10; }, ease = function (v) { return v * v * (3 - 2 * v); };
      function line(s, o, back) {
        var t = "", i, a, b;
        if (!back) { a = y0 + h[0] * s[0] - o[0]; t = x[0] + " " + r1(a); for (i = 1; i < N; i++) { b = y0 + h[i] * s[i] - o[i]; t += "Q" + x[i - 1] + " " + r1(a) + " " + mx[i - 1] + " " + r1((a + b) / 2); a = b; } return t + "L" + x[N - 1] + " " + r1(a); }
        a = y0 + h[N - 1] * s[N - 1] - o[N - 1]; t = x[N - 1] + " " + r1(a); for (i = N - 2; i >= 0; i--) { b = y0 + h[i] * s[i] - o[i]; t += "Q" + x[i + 1] + " " + r1(a) + " " + mx[i] + " " + r1((a + b) / 2); a = b; } return t + "L" + x[0] + " " + r1(a);
      }
      var none = x.map(function () { return 0; }), end = "L" + (W + 60) + " " + y0 + "H-60Z";
      function wave(t, T, off, lo, run, white) {
        var s = [], fo = [], la = [], lt = [], swell = 0.9 + 0.1 * sin(t * 0.21 + off * 5), i;
        for (i = 0; i < N; i++) {
          var z = q[i], th = t / T + off + 0.15 * sin(z * 0.0044 + t * 0.17 + off * 9) + 0.085 * sin(z * 0.0098 - t * 0.13 + 1.7), p, r, g;
          th -= Math.floor(th);
          if (th < 0.36) { p = Math.pow(th / 0.36, 0.86); r = ease(p); g = 0.2 + 0.8 * r; } else if (th < 0.41) { r = 1; g = 1; } else { p = (th - 0.41) / 0.59; r = 1 - ease(p); g = 0.2 + 0.8 * (1 - p) * (1 - p); }
          var am = 0.73 + 0.17 * sin(z * 0.0058 - t * 0.11 + 0.6 + off * 4) + 0.1 * sin(z * 0.0137 + t * 0.15 + 2.2), n = 0.5 + 0.3 * sin(z * 0.029 + t * 0.31 + off * 7) + 0.2 * sin(z * 0.061 - t * 0.23 + 1);
          s.push(lo + run * am * swell * r + 0.011 * sin(z * 0.019 + t * 0.4 + off * 6) + 0.006 * sin(z * 0.041 - t * 0.35));
          var near = u * (0.22 + 0.78 * d[i]);
          fo.push(white * near * Math.max(0, (2.4 + 8.5 * n) * g - 7.4 * (1 - g) * (1 - n)));
          var m = 0.5 + 0.32 * sin(z * 0.023 - t * 0.2 + off * 3) + 0.18 * sin(z * 0.052 + t * 0.27 + 2);
          la.push(near * (15 + 9 * m)); lt.push(la[i] + white * near * Math.max(0, 7 * m - 3.7) * (0.35 + 0.65 * g));
        }
        return { s: s, foam: "M" + line(s, none) + "L" + line(s, fo, 1) + "ZM" + line(s, la) + "L" + line(s, lt, 1) + "Z" };
      }
      return function (t, dt) {
        var A = wave(t, 6.1, 0, 0.75, 0.232, 1), B = wave(t, 7.3, 0.46, 0.545, 0.19, 0.8), C = [], i;
        for (i = 0; i < N; i++) {
          wet[i] = A.s[i] >= wet[i] ? A.s[i] : wet[i] + (A.s[i] - wet[i]) * Math.min(1, dt / 2.7);
          damp[i] = wet[i] >= damp[i] ? wet[i] : damp[i] + (wet[i] - damp[i]) * Math.min(1, dt / 6.5);
          C.push(0.43 + 0.022 * sin(q[i] * 0.0052 + t * 0.24) + 0.014 * sin(q[i] * 0.0125 - t * 0.31 + 1));
        }
        return ["M" + line(damp, none) + end, "M" + line(wet, none) + end, "M" + line(A.s, none) + end, A.foam, "M" + line(B.s, none) + end, B.foam, "M" + line(C, none) + end];
      };
    }
    var SEAS = {
      w: [1733, 34, 1, [[-80, 300], [140, 293], [360, 273], [560, 250], [760, 224], [960, 197], [1140, 171], [1300, 146], [1440, 124], [1580, 104], [1820, 80]]],
      p: [390, 18, 0.42, [[-30, 134], [50, 130], [120, 120], [190, 106], [260, 90], [320, 78], [420, 62]]]
    };
    var T0 = 40, settle = function (f) { for (var t = T0 - 10; t < T0 - 0.001; t += 0.25) f(t, 0.25); return f(T0, 0.05); };
    return { water: water, seas: SEAS, settle: settle, t0: T0 };
  })();
  (function () {
    var box = one(".shore-box"); if (!box || still || !("IntersectionObserver" in window)) return;
    var small = matchMedia("(max-width: 760px)"), ready = {}, raf = 0, last = 0;
    function get(k) { return ready[k] || (ready[k] = { f: seaTools.water.apply(null, seaTools.seas[k]), e: $(".sh-" + k + " .wv"), t: seaTools.t0 }, seaTools.settle(ready[k].f), ready[k]); }
    function tick(now) {
      var o = get(small.matches ? "p" : "w"), dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; o.t += dt;
      o.f(o.t, dt).forEach(function (v, i) { o.e[i].setAttribute("d", v); }); raf = requestAnimationFrame(tick);
    }
    new IntersectionObserver(function (e) { cancelAnimationFrame(raf); if (e[e.length - 1].isIntersecting) { last = performance.now(); raf = requestAnimationFrame(tick); } }).observe(box);
  })();

  (function () {
    var sc = one(".scene"); if (!sc) return;
    var D = 540, W = 23.2, LOOK = 4.4, REST = 1.6, TURN = 1.3, ALL = 2 * (W + TURN) + LOOK + REST, t = 8.3, last = 0, raf = 0;
    var pair = [["p-w", 47, 8, 0.35], ["p-m", 50, 7, 0]].map(function (p) {
      var g = one(".scene .sc-w ." + p[0]), q = function (s) { return one(".p-" + s, g); }, o = { g: g, side: q("side"), front: q("front"), bob: q("bob"), N: p[2], c: W / (p[2] + 1), late: p[3] };
      ["th-a", "sn-a", "th-b", "sn-b", "ar-a", "ar-b"].forEach(function (k) { o[k] = q(k); });
      o.s = D / (4 * p[1] * (p[2] + 0.5)); o.A = Math.asin(o.s); return o;
    });
    var deg = function (e, r) { e.style.transform = "rotate(" + (r * 57.2958).toFixed(2) + "deg)"; }, one01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    function leg(o, u) {
      u -= Math.floor(u); if (u < 0.5) return [Math.asin(o.s * (1 - 4 * u)), 0, 1];
      var k = (u - 0.5) * 2; return [-o.A + 2 * o.A * k * k * (3 - 2 * k), 0.72 * Math.pow(Math.sin(Math.PI * k), 1.3), 0];
    }
    function step(o, s) {
      var h = o.c / 2, n = o.N * o.c, a, b, u, k, far;
      if (s <= 0 || s >= W) { a = b = [0, 0, 1]; u = 0.25; far = s <= 0 ? 0 : 1; }
      else if (s < h) { k = s / h; k *= k; u = 0.75 + k / 4; a = [o.A * Math.sin(Math.PI * k / 2), 0.43 * Math.sin(Math.PI * k), 0]; b = leg(o, u + 0.5); far = k / 4 / (o.N + 0.5); }
      else if (s < h + n) { u = (s - h) / o.c; a = leg(o, u); b = leg(o, u + 0.5); far = (0.25 + u) / (o.N + 0.5); }
      else { k = 1 - (s - h - n) / h; k = 1 - k * k; u = k / 4; a = leg(o, u); b = [-o.A * Math.cos(Math.PI * k / 2), 0.43 * Math.sin(Math.PI * k), 0]; far = (0.25 + o.N + k / 4) / (o.N + 0.5); }
      var arm = 0.8 * o.A * Math.cos(2 * Math.PI * u);
      deg(o["th-a"], -a[0]); deg(o["sn-a"], a[1]); deg(o["th-b"], -b[0]); deg(o["sn-b"], b[1]); deg(o["ar-a"], arm); deg(o["ar-b"], -arm);
      o.bob.style.transform = "translateY(" + (50 * (1 - Math.cos((a[2] ? a : b)[0]))).toFixed(2) + "px)";
      return far;
    }
    function turn(o, k, from) {
      var way = k < 0.5 ? from : -from;
      o.front.setAttribute("opacity", k <= 0 || k >= 1 ? 0 : k < 0.24 ? one01(k / 0.24) : k > 0.76 ? one01((1 - k) / 0.24) : 1);
      o.side.setAttribute("opacity", k <= 0.24 || k >= 0.76 ? 1 : k < 0.5 ? one01((0.36 - k) / 0.12) : one01((k - 0.64) / 0.12));
      o.side.setAttribute("transform", "scale(" + way + " 1)");
    }
    function pose() {
      pair.forEach(function (o) {
        var s = t % ALL, x;
        if (s < W + LOOK + TURN) { x = step(o, s); turn(o, (s - W - LOOK + o.late) / (TURN - 0.35), 1); }
        else { s -= W + LOOK + TURN; x = 1 - step(o, s); turn(o, (s - W - REST + o.late) / (TURN - 0.35), -1); }
        o.g.style.transform = "translateX(" + ((x - 1) * D).toFixed(2) + "px)";
      });
    }
    function tick(now) { t += Math.min(0.05, (now - last) / 1000); last = now; pose(); raf = requestAnimationFrame(tick); }
    if (!still) pose();
    new IntersectionObserver(function (e) {
      var on = e[e.length - 1].isIntersecting; sc.classList.toggle("near", on);
      if (still) return; cancelAnimationFrame(raf); if (on) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }, { rootMargin: "160px 0px" }).observe(sc);
  })();

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".copy"));

})();
