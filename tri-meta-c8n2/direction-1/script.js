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
  $(".scene", foot).forEach(function (s) { land.appendChild(s.cloneNode(true)); });
  one(".scene-slim", land).setAttribute("viewBox", "0 0 400 312");
  one(".scene-wide", land).setAttribute("viewBox", "0 0 1800 566");
  var twin = one("#turret", land);
  if (twin) twin.removeAttribute("id");
  menu.appendChild(land);

  function street(svg) {
    var PI = Math.PI, sin = Math.sin, cos = Math.cos, t = 0, prev = 0, on = false, id = 0;
    var wide = svg.classList.contains("scene-wide"), W = wide ? 1800 : 400;
    var fig = function (n) { return one("[data-f=" + n + "]", svg); };
    var r1 = function (v) { return Math.round(v * 10) / 10; };
    var P = function (p) { return r1(p[0]) + " " + r1(p[1]); };
    var ease = function (x) { x = Math.max(0, Math.min(1, x)); return (1 - cos(PI * x)) / 2; };
    var off = function (p, a, d) { return [p[0] + cos(a) * d, p[1] + sin(a) * d]; };
    var set = function (el, d) { el.setAttribute("d", d); };
    var move = function (el, x, y, deg) { el.setAttribute("transform", "translate(" + r1(x) + " " + r1(y) + ")" + (deg === undefined ? "" : " rotate(" + r1(deg) + ")")); };
    function joint(A, C, u, f, s) {
      var x = C[0] - A[0], y = C[1] - A[1], d = Math.min(Math.sqrt(x * x + y * y), u + f - .05);
      return off(A, Math.atan2(y, x) + s * Math.acos((u * u + d * d - f * f) / (2 * u * d)), u);
    }
    function limb(A, B, C, w, r) {
      var u = Math.atan2(B[1] - A[1], B[0] - A[0]), v = Math.atan2(C[1] - B[1], C[0] - B[0]), b = Math.atan2(sin(v - u), cos(v - u)), h = u + b / 2;
      var side = function (e) {
        var g = Math.max(1.5, r + e * w[1] / 2 * Math.tan(b / 2)), Q = off(B, h - PI / 2, e * w[1] / 2 / cos(b / 2));
        return [off(A, u - PI / 2, e * w[0] / 2), off(Q, u, -g), Q, off(Q, v, g), off(C, v - PI / 2, e * w[2] / 2)];
      };
      return { f: side(1), k: side(-1), v: v, end: off(C, v, w[2] * .06), r: r1(w[0] / 2) };
    }
    function outline(l) {
      var f = l.f, k = l.k;
      return "M" + P(f[0]) + "L" + P(f[1]) + "Q" + P(f[2]) + " " + P(f[3]) + "L" + P(f[4]) + "Q" + P(l.end) + " " + P(k[4]) + "L" + P(k[3]) + "Q" + P(k[2]) + " " + P(k[1]) + "L" + P(k[0]) + "A" + l.r + " " + l.r + " 0 0 1 " + P(f[0]) + "Z";
    }
    function shape(d) {
      var n = d.match(/-?[\d.]+/g).map(Number), o = [[n[0], n[1]]], i, j, a, u;
      for (i = 2; i + 5 < n.length; i += 6) for (a = o[o.length - 1], j = 1; j < 9; j++) {
        u = j / 8;
        o.push([0, 1].map(function (z) { return Math.pow(1 - u, 3) * a[z] + 3 * u * (1 - u) * (1 - u) * n[i + z] + 3 * u * u * (1 - u) * n[i + 2 + z] + u * u * u * n[i + 4 + z]; }));
      }
      return o;
    }
    function on_(p, g) {
      for (var i = 0, j = g.length - 1, c = false; i < g.length; j = i++)
        if ((g[i][1] > p[1]) !== (g[j][1] > p[1]) && p[0] < (g[j][0] - g[i][0]) * (p[1] - g[i][1]) / (g[j][1] - g[i][1]) + g[i][0]) c = !c;
      return c;
    }
    function fold(e, from, g) {
      var mix = function (a, b, x) { return [a[0] + (b[0] - a[0]) * x, a[1] + (b[1] - a[1]) * x]; }, s = [], i, o = [], q, was;
      for (i = 0; i < 5; i++) s.push(mix(e[0], e[1], from + (1 - from) * i / 5));
      for (i = 0; i < 7; i++) s.push(mix(mix(e[1], e[2], i / 6), mix(e[2], e[3], i / 6), i / 6));
      for (i = 1; i < 6; i++) s.push(mix(e[3], e[4], i / 5));
      var edge = function (a, b) { for (var k = 0, m; k < 6; k++) { m = mix(a, b, .5); if (on_(m, g)) a = m; else b = m; } return a; };
      for (i = 0; i < s.length; i++) {
        q = on_(s[i], g);
        if (q && !was && i) o.push(edge(s[i], s[i - 1]));
        if (q) o.push(s[i]);
        if (!q && was) { o.push(edge(s[i - 1], s[i])); break; }
        was = q;
      }
      return o.length > 1 ? "M" + o.map(P).join("L") : "";
    }
    function arm(el, A, B, C, w, g, turn) {
      var l = limb(A, B, C, w, 12), c = el.children, h = off(C, l.v, 2);
      move(c[0], h[0], h[1], l.v * 180 / PI - 90 + (turn || 0));
      set(c[1], outline(l));
      if (g) { set(c[2], fold(l.f, .47, g)); set(c[3], fold(l.k, .66, g)); }
    }
    var NEAR = [15, 13, 11.2], FAR = [14, 12.4, 10.8], LEG = [18, 15.5, 12.6];
    function leg(el, H, F) {
      var K = joint(H, F, 48, 43.6, -1), a = Math.atan2(F[1] - K[1], F[0] - K[0]), E = off(F, a, -7), c = el.children;
      set(c[0], "M" + P(E) + "L" + P(F));
      move(c[1], F[0], F[1], F[2]);
      set(c[2], outline(limb(H, K, E, LEG, 11)));
    }
    function foot(p, L) {
      var S = .62, go = L * S, front = go * .47, roll = function (x, a, px) { var c = cos(a * PI / 180), s = sin(a * PI / 180); return [x + px - (px * c - 9 * s), -(px * s + 9 * c), a]; };
      p -= Math.floor(p);
      var stand = function (q) {
        var x = front - go * q;
        return q < .15 ? roll(x, -13 * (1 - q / .15), -6.5) : roll(x, q > .56 ? 33 * Math.pow((q - .56) / .44, 1.6) : 0, 15.5);
      };
      if (p < S) return stand(p / S);
      var q = (p - S) / (1 - S), a = stand(1), b = stand(0), m = -L * (1 - S), q2 = q * q, q3 = q2 * q;
      return [(2 * q3 - 3 * q2 + 1) * a[0] + (q3 - 2 * q2 + q) * m * 1.25 + (3 * q2 - 2 * q3) * b[0] + (q3 - q2) * m,
        a[1] + (b[1] - a[1]) * ease(q) - 6.5 * sin(PI * Math.pow(q, .8)), q < .16 ? 33 + 9 * ease(q / .16) : 42 - 55 * ease((q - .16) / .8)];
    }
    var who = wide ? { man: [90, 1.4, .66, 440, 73, 1], mom: [84, 1.4, .38, 1210, 29, 1], nan: [76, 1.45, .38, 342, 80, 1] } : { mom: [84, 1.4, .19, 330, 34, -1] }, ROUND = wide ? 98 : 48;
    Object.keys(who).forEach(function (n) {
      var w = who[n], el = fig(n);
      who[n] = { el: el, L: w[0], T: w[1], k: w[2], at: w[3], again: w[4], dir: w[5], y: +el.getAttribute("data-y"), v: w[0] * w[2] / w[1], p: parts(n === "mom" ? el.children[1] : el), kid: n === "mom" && parts(el.children[0]) };
    });
    function parts(g) { var c = g.children; return { fa: c[0], fl: c[1], nl: c[2], up: c[3], na: c[3].children[2], hd: c[3].children[3], g: shape(c[3].children[1].getAttribute("d")) }; }
    function place(w) {
      var go = w.v * t, from = w.dir > 0 ? -60 : W + 60, way = W + 100, first = w.dir > 0 ? W + 40 - w.at : w.at + 40;
      if (go < first) return w.at + w.dir * go;
      var s = t - w.again;
      if (s >= 0) { s %= ROUND; if (s * w.v < way) return from + w.dir * s * w.v; }
      return -999;
    }
    function walk(p, ph, L, look, hold, back) {
      var dy = -.3 + 1.1 * cos(4 * PI * ph), a = 2 * PI * ph, c = -cos(a - .12), y = -143;
      var swing = function (A, s) { var o = (2 + 17 * s) * PI / 180, B = off(A, PI / 2 - o, 30.5); return [A, B, off(B, PI / 2 - o - (17 + 7 * s) * PI / 180, 28)]; };
      leg(p.nl, [-1, -97 + dy], foot(ph, L));
      leg(p.fl, [1, -97 + dy], foot(ph + .5, L));
      move(p.up, 0, dy); move(p.fa, 0, dy);
      var n = swing([-1, y], c), f = swing([1, y], -c);
      if (hold) { hold = [hold[0], hold[1] - dy]; if (back) f = [[-3.5, y - 1], joint([-3.5, y - 1], hold, 32, 26.6, -1), hold]; else n = [[-1, y], joint([-1, y], hold, 31.5, 29, 1), hold]; }
      arm(p.na, n[0], n[1], n[2], NEAR, p.g); arm(p.fa, f[0], f[1], f[2], FAR);
      move(p.hd, 1, -158.5, look);
    }
    function at(list, len, s) {
      s %= len;
      for (var i = 1; i < list.length; i++) if (s <= list[i][0]) { var a = list[i - 1], b = list[i], x = ease((s - a[0]) / (b[0] - a[0])); return a.slice(1).map(function (v, k) { return v + (b[k + 1] - v) * x; }); }
      return list[0].slice(1);
    }
    var TELL = [[0, 0, 0, 0, 0, 1], [1, 4, -15, 11, 1.2, 1], [2, 1, -3, -7, 0, 1], [3.1, 5, -19, 13, -1.4, 1], [4.2, 2, -5, 0, .4, 1], [5.2, -1, 3, -4, .8, .7], [5.8, -1, 4, -2, .6, 0], [8, -1, 4, -2, .6, 0], [8.8, 2, -9, 8, -.6, 1], [9.9, 0, 0, -5, .8, 1], [10.9, 3, -12, 9, 1.4, 1], [12, 0, 1, 0, 0, .8], [12.5, 0, 0, 0, 0, 0], [13.6, 0, 0, 0, 0, 0], [14, 0, 0, 0, 0, 1]];
    var NOD = [[0, 0], [1.9, 0], [2.4, 5], [2.95, 1], [3.45, 4.2], [4.2, 0], [7.3, 0], [7.9, 3.2], [8.7, 0], [11.3, 0]];
    var SHIFT = [[0, 0, 0], [5.6, 0, 0], [6.3, -2.6, -2.6], [7, -4.6, 0], [13.4, -4.6, 0], [14, -2, -2.2], [14.7, 0, 0], [19, 0, 0]];
    var she = fig("she"), he = fig("he"), sit = function (g) { return { na: one(".na", g), hd: one(".hd", g), g: shape(one(".bd", g).getAttribute("d")) }; };
    var S = sit(she), H = sit(he), mouth = one(".mo", she).children;
    function talk() {
      var k = at(TELL, 14, t), A = [-3.5, -101], q = PI / 180, B = off(A, Math.atan2(32, -3.5) - k[0] * q, 32.2), C = off(B, Math.atan2(-13, 27.5) + (k[1] - k[0]) * q, 30.4);
      arm(S.na, A, B, C, NEAR, S.g, k[2]);
      move(S.hd, .5, -117, k[3] + +S.hd.getAttribute("data-r"));
      var o = k[4] * Math.max(.1, .5 + .32 * cos(10.4 * t) + .18 * cos(16.9 * t)), y = -10.7 + .8 * (1 - o), e = 15.2 + 1.8 * o;
      set(mouth[0], "M10.2 " + r1(y) + "Q13 " + r1(y + 1.3 * (1 - o)) + " " + r1(e) + " " + r1(y - o + .2 * (1 - o)) + "C" + r1(e - .1) + " " + r1(y - .4 + 2.6 * o) + " " + r1(13.9 + 1.1 * o) + " " + r1(y + 4.2 * o + .9) + " 12.8 " + r1(y + 3.8 * o + 1) + "C11.2 " + r1(y + 3.6 * o + .8) + " 10.3 " + r1(y + 1.9 * o + .3) + " 10.2 " + r1(y) + "Z");
      set(mouth[1], o > .3 ? "M11 -10.5C13 -10.4 15 -10.7 16.5 -11.3L16.2 " + r1(-10.9 + 1 * o) + "C14.6 " + r1(-10.4 + 1 * o) + " 12.8 " + r1(-10.3 + 1 * o) + " 11.3 " + r1(-10.4 + 1 * o) + "Z" : "");
      k = at(SHIFT, 19, t); C = [20.5 + k[0], -65.5 + k[1]];
      arm(H.na, A, joint(A, C, 32.2, 26.8, 1), C, NEAR, H.g);
      move(H.hd, .5, -117, at(NOD, 11.3, t)[0] + +H.hd.getAttribute("data-r"));
    }
    function draw() {
      Object.keys(who).forEach(function (n) {
        var w = who[n], x = place(w), ph = .08 + t / w.T, m;
        w.el.setAttribute("transform", "translate(" + Math.round(x * 100) / 100 + " " + w.y + ") scale(" + w.dir * w.k + " " + w.k + ")");
        if (x < -900) return;
        if (!w.kid) { walk(w.p, ph, w.L, .9 * sin(4 * PI * ph)); return; }
        m = [24 + 1.6 * sin(2 * PI * ph), -92 + .8 * cos(4 * PI * ph)];
        walk(w.p, ph, w.L, 2 + 1.5 * sin(t * .5), m);
        walk(w.kid, .3 + t * w.v / (88 * .62 * w.k), 88, -2 + 2.5 * sin(t * .8), [(m[0] + 10.4 - 66) / .62, (m[1] + 10.8) / .62], true);
      });
      talk();
    }
    function frame(now) {
      if (!on) return;
      t += Math.min(.05, (now - prev) / 1000); prev = now;
      draw();
      id = requestAnimationFrame(frame);
    }
    draw();
    return function (go) {
      if (go === on) return;
      on = go; cancelAnimationFrame(id);
      if (on) { prev = performance.now(); id = requestAnimationFrame(frame); }
    };
  }
  if (!still) $(".scene").forEach(function (s) {
    var run = street(s);
    new IntersectionObserver(function (e) { run(e[e.length - 1].isIntersecting); }).observe(s);
  });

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
  matchMedia("(min-width:1001px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  (function () {
    var track = one(".reel-track"), tales = $(".tale", track), n = 0, wait = 0, seen = true;
    if (still) return;
    function names() { tales.forEach(function (t, i) { t.classList.toggle("off", i !== n + 1 && (i !== n + 2 || innerWidth <= 760)); }); }
    names();
    window.addEventListener("resize", names);
    function step() {
      n += 1;
      track.classList.add("go");
      track.style.setProperty("--i", n);
      names();
      if (n === 3) setTimeout(function () {
        track.classList.remove("go");
        n = 0;
        track.style.setProperty("--i", 0);
        track.classList.add("cut");
        names();
        void track.offsetWidth;
        track.classList.remove("cut");
      }, 1600);
    }
    function run() { clearInterval(wait); wait = seen && !document.hidden ? setInterval(step, 4600) : 0; }
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; run(); }).observe(track);
    document.addEventListener("visibilitychange", run);
  })();

  var list = one(".people"), people = $(".who", list), status = one(".status"), all = one(".all-btn"), busy = [];
  var glide = "cubic-bezier(.3,.05,.12,1)";
  function shown() { return people.filter(function (p) { return p.offsetParent !== null; }); }
  function change(edit) {
    busy.forEach(function (a) { a.cancel(); });
    busy = [];
    list.classList.add("in");
    if (still) { edit(); return; }
    var before = new Map(), high = list.offsetHeight;
    shown().forEach(function (p) { before.set(p, [p.offsetLeft, p.offsetTop]); });
    edit();
    var now = list.offsetHeight;
    shown().forEach(function (p) {
      var was = before.get(p), a;
      if (was) {
        var dx = was[0] - p.offsetLeft, dy = was[1] - p.offsetTop;
        if (!dx && !dy) return;
        a = p.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }], { duration: 850, easing: glide });
      } else a = p.animate([{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "none" }], { duration: 750, delay: 160, easing: glide, fill: "backwards" });
      busy.push(a);
    });
    if (now !== high) busy.push(list.animate([{ height: high + "px" }, { height: now + "px" }], { duration: 850, easing: glide }));
  }
  function count() {
    var many = people.filter(function (p) { return !p.hidden; }).length;
    all.hidden = !list.classList.contains("is-short") || many <= 8 || !matchMedia("(max-width:760px)").matches;
  }
  $(".picks input").forEach(function (input) {
    input.addEventListener("change", function () {
      var v = input.value, n = 0;
      change(function () {
        people.forEach(function (p) {
          p.hidden = !(v === "all" || p.dataset.groups.split(" ").indexOf(v) > -1);
          if (!p.hidden) n += 1;
        });
        count();
      });
      status.textContent = v === "all" ? "Showing all 17 therapists." : "Showing " + n + " of 17 therapists.";
    });
  });
  list.classList.add("is-short");
  all.addEventListener("click", function () { change(function () { list.classList.remove("is-short"); count(); }); });
  window.addEventListener("resize", count);
  count();

  var dlg = one("#bio"), opener = null, lang = one(".bio-lang"), who = null;
  function tell(code) {
    var t = one(code === "es" ? "template[lang=es]" : "template:not([lang])", who), body = one(".bio-body", dlg);
    body.replaceChildren(t.content.cloneNode(true));
    body.lang = code;
    $("button", lang).forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.lang === code); });
  }
  function show(p, from) {
    opener = from;
    who = p;
    one("#bio-name").textContent = one(".who-open", p).textContent;
    one(".bio-cred", dlg).innerHTML = one(".role", p).innerHTML;
    one(".bio-photo", dlg).replaceChildren(one("img", p).cloneNode());
    lang.hidden = !one("template[lang=es]", p);
    tell("en");
    dlg.showModal();
    dlg.scrollTop = 0;
  }
  people.forEach(function (p) { one(".who-open", p).addEventListener("click", function () { show(p, this); }); });
  $(".sign-open").forEach(function (b) { b.addEventListener("click", function () { show(document.getElementById(b.dataset.who), b); }); });
  lang.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) tell(b.dataset.lang); });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  var form = one(".ct-form"), note = one(".send-note", form);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    $("[required]", form).forEach(function (f) {
      var no = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute("aria-invalid", no);
      document.getElementById(f.id + "-error").hidden = !no;
      if (no && ok) { f.focus(); ok = false; }
    });
    note.textContent = ok ? "This form is a design concept and does not send messages." : "";
  });
  form.addEventListener("input", function (e) {
    note.textContent = "";
    e.target.removeAttribute("aria-invalid");
    var er = document.getElementById(e.target.id + "-error");
    if (er) er.hidden = true;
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
        if (seen / Math.min(r.height, high * 0.8) >= (stopped ? 0.15 : innerWidth <= 760 ? 0.2 : 0.4) || bottom) el.classList.add("in");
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
        if (r.top >= innerHeight) e.target.classList.remove("in");
      });
    }, { rootMargin: "40px 0px 40px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".copy"));
})();
