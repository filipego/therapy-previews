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

  var nav = one(".nav"), back = one(".dd-back", nav), dd = one(".dd", nav), top = one(".dd-btn", dd), panel = one(".dd-panel", dd), wait = 0;
  dd.style.position = "static";
  function show() {
    clearTimeout(wait);
    if (dd.classList.contains("open")) return;
    var n = nav.getBoundingClientRect(), r = top.getBoundingClientRect(), w = panel.offsetWidth;
    var x = Math.max(16, Math.min(root.clientWidth - 16 - w, n.right + 14 - w, r.left + r.width / 2 - w / 2)) - n.left;
    panel.style.left = x + "px";
    back.style.cssText = "width:" + w + "px;height:" + panel.offsetHeight + "px;transform:translateX(" + x + "px)";
    dd.classList.add("open");
    nav.classList.add("open");
    top.setAttribute("aria-expanded", "true");
  }
  function shut() {
    clearTimeout(wait);
    dd.classList.remove("open");
    nav.classList.remove("open");
    top.setAttribute("aria-expanded", "false");
  }
  dd.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(); });
  dd.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { clearTimeout(wait); wait = setTimeout(shut, 260); } });
  top.addEventListener("click", function () {
    if (dd.classList.contains("open") && !(top.matches(":hover") && matchMedia("(hover:hover)").matches)) shut(); else show();
  });
  dd.addEventListener("focusout", function (e) { if (!dd.contains(e.relatedTarget)) shut(); });
  panel.addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot");
  var land = document.createElement("div");
  land.className = "m-land";
  land.setAttribute("aria-hidden", "true");
  $(".scene").forEach(function (g) {
    var copy = g.cloneNode(true);
    if (copy.classList.contains("scene-slim")) copy.setAttribute("viewBox", "0 44 400 264");
    land.appendChild(copy);
  });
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
    if (root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
    shut();
  });
  matchMedia("(min-width:1101px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  var dlg = one("#bio"), opener = null;
  $(".who").forEach(function (p) {
    one(".who-open", p).addEventListener("click", function () {
      opener = this;
      one("#bio-name").textContent = this.textContent;
      one(".bio-cred", dlg).innerHTML = one(".role", p).innerHTML;
      one(".bio-photo", dlg).replaceChildren(one("img", p).cloneNode());
      one(".bio-photo", dlg).classList.toggle("sq", p.classList.contains("sq"));
      one(".bio-body", dlg).replaceChildren(one("template", p).content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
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
      if (no && ok) { f.focus(); ok = false; }
    });
    note.textContent = ok ? "This form is a design concept and does not send messages." : "Please fill in the highlighted fields.";
  });
  form.addEventListener("input", function (e) { note.textContent = ""; e.target.removeAttribute("aria-invalid"); });

  var team = $("#clinicians .who"), status = one(".status");
  function pickLicense(v) {
    var n = 0;
    team.forEach(function (p) { p.hidden = v !== "all" && p.dataset.g !== v; if (!p.hidden) n++; });
    status.textContent = "Showing " + n + " people.";
  }
  $(".filter input").forEach(function (f) {
    f.addEventListener("change", function () {
      if (document.startViewTransition && !still) document.startViewTransition(function () { pickLicense(f.value); });
      else pickLicense(f.value);
    });
    if (f.checked && f.value !== "all") pickLicense(f.value);
  });

  var frame = one(".map-box iframe"), dir = one(".directions"), picks = $(".pick");
  picks.forEach(function (p) {
    p.addEventListener("click", function () {
      if (p.getAttribute("aria-pressed") === "true") return;
      picks.forEach(function (o) {
        o.setAttribute("aria-pressed", o === p);
        o.textContent = o === p ? "Shown on map" : "Show on map";
      });
      frame.src = p.dataset.map;
      frame.title = p.dataset.title;
      dir.href = p.dataset.dir;
    });
  });

  var cats = one(".cats-svg");
  if (cats) (function () {
    var ta = one(".tail-a", cats), tb = one(".tail-b", cats), tb2 = one(".tail-b2", cats), tb3 = one(".tail-b3", cats);
    var restA = [18, 40, 64, 82, 91, 95, 97, 97, 96, 94, 91, 87, 82, 76], wideA = [9, 10.8, 12.8, 14.6, 16, 17, 17.6, 17.8, 17.4, 16.4, 14.6, 12, 8.6, 5, 1.8];
    var restB = [4, 1, 0, 0, -1, -3, -6, -11, -19, -30, -44];
    var rad = Math.PI / 180, r1 = function (n) { return Math.round(n * 10) / 10; };
    function chain(x, y, rest, len, bend) {
      var pts = [[x, y, rest[0]]];
      rest.forEach(function (a, i) { a += bend(i / (rest.length - 1)); x += Math.cos(a * rad) * len; y += Math.sin(a * rad) * len; pts.push([x, y, a]); });
      return pts;
    }
    function soft(p) {
      var d = "M" + r1(p[0][0]) + " " + r1(p[0][1]);
      for (var i = 1; i < p.length - 1; i++) d += "Q" + r1(p[i][0]) + " " + r1(p[i][1]) + " " + r1((p[i][0] + p[i + 1][0]) / 2) + " " + r1((p[i][1] + p[i + 1][1]) / 2);
      return d + "L" + r1(p[p.length - 1][0]) + " " + r1(p[p.length - 1][1]);
    }
    function spell(t, long) { var v = (Math.sin(t * 2 * Math.PI / long) + 1) / 2; return v * v * (3 - 2 * v); }
    function draw(t) {
      var a = chain(396, 285, restA, 9.6, function (k) { return Math.pow(k, 1.25) * (5 + 21 * spell(t, 11)) * Math.sin(t * 1.55 - k * 1.9); });
      var left = [], right = [];
      a.forEach(function (p, i) { var w = wideA[i], n = (p[2] + 90) * rad; left.push([p[0] + Math.cos(n) * w, p[1] + Math.sin(n) * w]); right.unshift([p[0] - Math.cos(n) * w, p[1] - Math.sin(n) * w]); });
      ta.setAttribute("d", soft(left.concat(right)) + "Z");
      var b = chain(548, 290.5, restB, 9.4, function (k) { return -Math.pow(k, 2.6) * (8 + 34 * spell(t + 4, 7.3) * (0.5 + 0.5 * Math.sin(t * 3.1 - k * 1.6))); });
      tb.setAttribute("d", soft(b));
      var bands = "";
      [5, 7, 9].forEach(function (i) { var p = b[i], q = b[i + 1]; bands += "M" + r1(p[0]) + " " + r1(p[1]) + "L" + r1(p[0] + (q[0] - p[0]) * 0.62) + " " + r1(p[1] + (q[1] - p[1]) * 0.62); });
      tb2.setAttribute("d", bands);
      tb3.setAttribute("d", "M" + r1(b[11][0]) + " " + r1(b[11][1]) + "l0.1 0");
    }
    draw(2);
    if (still) return;
    var on = false, t0 = 0, base = 2;
    function tick(now) { if (!on) return; if (!t0) t0 = now; draw(base + (now - t0) / 1000); requestAnimationFrame(tick); }
    new IntersectionObserver(function (e) {
      var see = e[0].isIntersecting;
      if (see && !on) { on = true; t0 = 0; requestAnimationFrame(tick); } else if (!see) on = false;
    }).observe(cats);
    var pupils = $(".pupils", cats), sec = one(".where"), room = one(".team");
    [sec, room].forEach(function (s) {
      s.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        pupils.forEach(function (p) {
          var r = p.parentNode.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 160);
          p.style.translate = r1(x / d * 3 * k) + "px " + r1(y / d * 1.6 * k) + "px";
        });
      });
      s.addEventListener("pointerleave", function () { pupils.forEach(function (p) { p.style.translate = ""; }); });
    });
  })();

  var drawBoat = (function () {
    var PI = Math.PI, TIP = 0.1;
    var W1 = "#f1cdb6", KIND = {
      blue: { hull: "#86afd3", seat: "#6f9cc4", dark: "#5e8bb3", front: -29, crew: [
        { x: -12, y: 19, k: 0.7, skin: "#f0d3bd", hair: "long", hc: "#e6c078", hd: "#d3aa5f", top: "#9db58c", arm: "#91a981", leg: "#6b7f97", leg2: "#5f7088", shoe: "#8a4f3f", steer: 1, beat: 0, look: 0 },
        { x: -11, y: -19, k: 0.71, skin: "#8a5f48", hair: "short", hc: "#574640", hd: "#574640", top: "#ffffff", arm: "#e9eef1", leg: "#8c7d6b", leg2: "#7d6f5f", shoe: "#46505a", beat: 0.37, look: 0.5 }] },
      yellow: { hull: "#ecca82", seat: "#dcae55", dark: "#c99b43", front: -23, back: -62, crew: [
        { x: -6, y: 18, k: 0.7, skin: "#f4d5c1", hair: "pony", hc: "#5b4033", hd: "#443027", top: "#7f9bb8", arm: "#7690ac", leg: "#6b7f97", leg2: "#5f7088", shoe: "#8a4f3f", steer: 1, beat: 0, look: 0 },
        { x: -45, y: -10, k: 0.5, skin: "#efc9b1", hair: "curly", hc: "#a9683a", hd: "#8a5028", top: "#c9695c", arm: "#bb5f53", leg: "#6b7f97", leg2: "#5f7088", shoe: "#46505a", child: 1, look: 0.45 }] },
      green: { hull: "#a8bd97", seat: "#8ea77c", dark: "#7b946a", front: -29, crew: [
        { x: -12, y: 19, k: 0.7, skin: "#f4d5c1", hair: "short", hc: "#c4bfb8", hd: "#a39e97", top: "#c98a7a", arm: "#bb7d6e", leg: "#7a8794", leg2: "#6c7885", shoe: "#46505a", steer: 1, beat: 0.2, look: 0 },
        { x: -9, y: -19, k: 0.67, skin: "#d2a07a", hair: "bun", hc: "#3a2e2c", hd: "#5a4742", top: "#f3ead8", arm: "#e6dcc8", leg: "#8c7d6b", leg2: "#7d6f5f", shoe: "#8a4f3f", beat: 0.6, look: 0.5 }] }
    };
    var BODY = [[-3, 0, 12.5, 17.5], [14, -0.5, 14, 16.5], [30, 0, 15, 18.5], [44, -0.3, 14.2, 21], [53, -1, 11.5, 19], [58.5, -0.5, 8.5, 10], [61, 0, 4, 5]];
    var SKULL = [[0.5, 3, 5, 5], [2.5, 4.5, 9, 8], [8, 4.6, 12.4, 11], [15, 3.8, 14.2, 13.4], [22, 3.5, 14.5, 14], [29, 3.2, 13.4, 13], [34, 3.2, 10, 9.6], [37.3, 3.4, 4, 4]];
    var TOP = [[23, 2.2, 15.8, 15.7], [30, 2.4, 14.6, 14.5], [35, 2.6, 12, 11.8], [38.4, 2.8, 8.2, 8], [40.4, 3, 3.4, 3.4]];
    var CAP = [[4, 3.4, 10.8, 10], [9, 3.4, 12.9, 12], [14, 2.8, 14.6, 14.4]].concat(TOP), DRAPE = [[-12, -2, 11, 13], [-6, 0, 14.5, 16], [4, 1, 15.6, 16], [13, 1.6, 15.8, 15.8]].concat(TOP);
    var LINE = {
      short: [[0, 30], [35, 29], [55, 25], [75, 16], [92, 13], [118, 10], [180, 8]],
      curly: [[0, 31], [35, 30], [55, 25], [75, 18], [95, 14], [120, 8], [180, 6]],
      pony: [[0, 31], [35, 30], [55, 26], [80, 20], [100, 13], [130, 6], [180, 4]],
      bun: [[0, 31], [35, 30], [55, 26], [80, 20], [100, 13], [130, 6], [180, 4]],
      long: [[0, 31], [28, 30], [46, 25], [58, 14], [70, -3], [82, -10], [180, -12]]
    };
    var CURLS = [[0, 90, 8], [35, 0, 6.4], [35, 60, 7], [35, -60, 7], [35, 125, 7], [35, -125, 7], [35, 180, 7], [28, 78, 5.6], [28, -78, 5.6], [27, 118, 6.6], [27, -118, 6.6], [27, 155, 6.6], [27, -155, 6.6], [18, 122, 6], [18, -122, 6], [18, 160, 6.2], [18, -160, 6.2], [11, 142, 5.4], [11, -142, 5.4], [10, 180, 5.4]];
    function f1(n) { n = Math.round(n * 10) / 10; return n === 0 ? 0 : n; }
    function mix(t, z) {
      for (var i = 1; i < t.length - 1 && z > t[i][0]; i++);
      var a = t[i - 1], b = t[i], u = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0])));
      return a.map(function (v, j) { return v + (b[j] - v) * u; });
    }
    function line(p) { return "M" + p.map(function (q) { return f1(q[0]) + " " + f1(q[1]); }).join("L"); }
    function round(p) {
      var n = p.length, d = "";
      for (var i = 0; i < n; i++) { var a = p[i], b = p[(i + 1) % n], m = f1((a[0] + b[0]) / 2) + " " + f1((a[1] + b[1]) / 2); d += i ? "Q" + f1(a[0]) + " " + f1(a[1]) + " " + m : "M" + m; }
      return d + "Q" + f1(p[0][0]) + " " + f1(p[0][1]) + " " + f1((p[0][0] + p[1][0]) / 2) + " " + f1((p[0][1] + p[1][1]) / 2) + "Z";
    }
    function dot(x, y, a, b) { return "M" + f1(x - a) + " " + f1(y) + "a" + f1(a) + " " + f1(b) + " 0 1 0 " + f1(2 * a) + " 0a" + f1(a) + " " + f1(b) + " 0 1 0 " + f1(-2 * a) + " 0Z"; }
    function turnOf(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    function half(p) { var h = []; p.forEach(function (q) { while (h.length > 1 && turnOf(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); }); return h; }
    function wrap(p) { p = p.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); return [half(p), half(p.slice().reverse())]; }
    var RIM = [[-80, 0], [-80, 24], [-77, 37], [-68, 44], [-45, 47], [-15, 48], [20, 47.5], [45, 44], [65, 36], [80, 25], [91, 12], [96, 0]];
    var LOW = [[-70, 0], [-70, 24], [-64, 34], [-40, 39], [0, 40], [40, 36], [60, 27], [73, 12], [77, 0]];
    function both(l) { return l.concat(l.slice(1, -1).reverse().map(function (p) { return [p[0], -p[1]]; })); }
    var RIM2 = both(RIM), LOW2 = both(LOW);
    function rimZ(x) { return x < 55 ? 5 : 5 + 12.5 * Math.pow((x - 55) / 41, 1.7); }

    return function (kind, yaw, legs, t, lead) {
      var K = KIND[kind], c = Math.cos(yaw), s = Math.sin(yaw), out = [];
      function P(x, y, z) { var d = x * s + y * c; return [x * c - y * s, -z - d * TIP, d]; }
      function add(d, fill, stroke, w, o) { out.push([d, fill || "none", stroke || "none", stroke ? f1(w) : 0, o === undefined ? 1 : Math.round(Math.max(0, Math.min(1, o)) * 100) / 100]); }
      function pipe(p, w, col) { add(line(p), 0, col, w); }
      function box(x0, x1, y0, y1, z0, z1, col) {
        var q = [], h;
        [x0, x1].forEach(function (x) { [y0, y1].forEach(function (y) { [z0, z1].forEach(function (z) { q.push(P(x, y, z)); }); }); });
        h = wrap(q);
        add(line(h[0].slice(0, -1).concat(h[1].slice(0, -1))) + "Z", col, col, 5);
      }
      function bench(x, high) {
        box(x + 2.5, x + 4.5, -37, 37, 0, high - 2.5, K.seat);
        var X = s > 0 ? x : x + 7;
        add(line([P(X, 0, 1), P(X, 0, high - 1)]), 0, K.dark, 2.2, Math.abs(s) * 4);
      }
      function bone(a, b, l1, l2, pole) {
        var v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], d = Math.hypot(v[0], v[1], v[2]), m = Math.min(d, l1 + l2 - 0.1);
        v = v.map(function (n) { return n / d; });
        var along = (l1 * l1 + m * m - l2 * l2) / (2 * m), up = Math.sqrt(Math.max(0, l1 * l1 - along * along));
        var dp = pole[0] * v[0] + pole[1] * v[1] + pole[2] * v[2], n = pole.map(function (q, i) { return q - dp * v[i]; }), h = Math.hypot(n[0], n[1], n[2]) || 1;
        return a.map(function (q, i) { return q + v[i] * along + n[i] / h * up; });
      }
      function at(p) { return P(p[0], p[1], p[2]); }

      function head(m, x, y, z, turn) {
        var k = m.child ? m.k * 1.14 : m.k, C = Math.cos(yaw + turn), S = Math.sin(yaw + turn), o = P(x, y, z), rad = PI / 180, CAPS = m.hair === "long" ? DRAPE : CAP;
        function H(X, Y, Z) { return [o[0] + k * (X * C - Y * S), o[1] - k * (Z + (X * S + Y * C) * TIP)]; }
        function on(T, a, z, more) { var q = mix(T, z), r = 1 + (more || 0) / 15; return H(q[1] + q[2] * r * Math.cos(a), q[3] * r * Math.sin(a), z); }
        function face(a) { var X = Math.cos(a) / 14.5, Y = Math.sin(a) / 14; return -(X * S + Y * C) / Math.hypot(X, Y); }
        function shape(T) {
          var l = [], r = [];
          T.forEach(function (q) { var w = Math.hypot(q[2] * C, q[3] * S), e = H(q[1], 0, q[0]); r.push([e[0] + k * w, e[1]]); l.unshift([e[0] - k * w, e[1]]); });
          return round(r.concat(l));
        }
        function ears(near) {
          if (m.hair === "long") return;
          [1, -1].forEach(function (n) {
            if ((-n * C > 0) !== near) return;
            var e = H(-1, n * 15.6, 16.8);
            add(dot(e[0], e[1], k * (1.7 + 1.7 * Math.abs(C)), k * 4.3), m.skin);
            if (near) add(line([H(-2, n * 16, 18.6), H(-0.2, n * 16, 17.6), H(-0.8, n * 16, 14.8)]), 0, m.hair === "short" && m.skin === "#8a5f48" ? "#6f4a37" : "#c98f78", 1.1 * k, (Math.abs(C) - 0.5) * 3);
          });
        }
        function curls(near) {
          var d = "";
          CURLS.forEach(function (q) { var a = q[1] * rad, top = q[2] === 8; if (top ? near : (face(a) > 0) === near) { var e = top ? H(3, 0, 38) : on(CAPS, a, q[0]); d += dot(e[0], e[1], k * q[2], k * q[2]); } });
          if (d) add(d, m.hc);
        }
        function tail() {
          var sway = Math.sin(t * 1.7) * 1.2, q = [[-12, 27, 4.5], [-18.5, 23.5, 6.2], [-22 - sway * 0.3, 14, 6.4], [-21.5 - sway, 4, 5], [-19 - sway * 1.6, -5, 1.6]], l = [], r = [];
          q.forEach(function (p, i) {
            var a = H(p[0], 0, p[1]), u = H(q[Math.max(0, i - 1)][0], 0, q[Math.max(0, i - 1)][1]), v = H(q[Math.min(4, i + 1)][0], 0, q[Math.min(4, i + 1)][1]), h = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
            var nx = -(v[1] - u[1]) / h * p[2] * k, ny = (v[0] - u[0]) / h * p[2] * k; l.push([a[0] + nx, a[1] + ny]); r.unshift([a[0] - nx, a[1] - ny]);
          });
          add(round(l.concat(r)), m.hc);
          add(line([H(-19, 0, 21), H(-23, 0, 12), H(-21, 0, 2)]), 0, m.hd, 1.1 * k);
        }
        var bun = m.hair === "bun" ? H(-3, 0, 43) : 0;
        if (m.hair === "pony" && S <= 0) tail();
        if (bun && S <= 0) add(dot(bun[0], bun[1], 8.6 * k, 8.2 * k), m.hc);
        if (m.hair === "curly") curls(false);
        ears(false);
        add(line([H(16.8, 0, 25), H(20.8, 0, 15.9), H(16.8, 0, 12.6)]) + "Z", m.skin, m.skin, 0.8 * k);
        add(shape(SKULL), m.skin);
        [1, -1].forEach(function (n) {
          var f = face(n * 47 * rad), e;
          if (f > 0.05) { e = on(SKULL, n * 47 * rad, 22); add(dot(e[0], e[1], 1.5 * k * Math.min(1, 0.4 + f), 1.9 * k), "#40383a", 0, 0, f * 6 - 0.3); add(line([on(SKULL, n * 34 * rad, 27.2), on(SKULL, n * 47 * rad, 28.2), on(SKULL, n * 60 * rad, 27)]), 0, m.hc === "#e6c078" ? "#b98f4a" : m.hc === "#c4bfb8" ? "#a39e97" : "#40383a", 1.3 * k, f * 6 - 0.3); }
          f = face(n * 72 * rad);
          if (f > 0.05) { e = on(SKULL, n * 72 * rad, 13.8); add(dot(e[0], e[1], 2.9 * k * Math.min(1, 0.3 + f), 2.9 * k), m.skin === "#8a5f48" ? "#a5624c" : "#e9a08f", 0, 0, f * 0.6); }
        });
        var side1 = C > 0 ? -1 : 1, smile = face(side1 * 36 * rad);
        if (smile > 0.15) add(line([22, 36, 50].map(function (a, i) { return on(SKULL, side1 * a * rad, i === 1 ? 8.8 : 9.8); })), 0, m.skin === "#8a5f48" ? "#5d3a2c" : "#b86f62", 1.5 * k, (smile - 0.15) * 5);
        var a0 = Math.atan2(-15.8 * S, 15.8 * C), hl = LINE[m.hair], pts, i, q, w, e;
        function low(a) { a = Math.abs(((a / rad) % 360 + 540) % 360 - 180); return mix(hl, a)[1]; }
        var z0 = low(a0), z1 = low(a0 - PI);
        function edge(z, n) { q = mix(CAPS, z); w = Math.hypot(q[2] * C, q[3] * S); e = H(q[1], 0, z); return [e[0] + n * k * w, e[1]]; }
        function side(from, n) { var l = [edge(from, n)]; [0, 6, 12, 18, 24, 29.5, 34, 37.4, 39.6].forEach(function (z) { if (z > from + 2.5) l.push(edge(z, n)); }); return l; }
        pts = side(z0, 1).concat([H(3, 0, 40.8)], side(z1, -1).reverse());
        var d = "M" + f1(pts[0][0]) + " " + f1(pts[0][1]);
        for (i = 1; i < pts.length - 1; i++) d += "Q" + f1(pts[i][0]) + " " + f1(pts[i][1]) + " " + f1((pts[i][0] + pts[i + 1][0]) / 2) + " " + f1((pts[i][1] + pts[i + 1][1]) / 2);
        for (i = 0; i <= 14; i++) { var a = a0 - PI + PI * i / 14; e = on(CAPS, a, low(a)); d += "L" + f1(e[0]) + " " + f1(e[1]); }
        add(d + "Z", m.hc, m.hc, 0.8 * k);
        if (m.hair === "curly") curls(true);
        if (m.hair === "long") [-155, -115, 115, 155].forEach(function (b) { var f = face(b * rad); if (f > 0.1) add(line([32, 24, 14, 4, -5].map(function (z) { return on(CAPS, (b + (z - 14) * 0.25 * (b > 0 ? 1 : -1)) * rad, z); })), 0, m.hd, 1.4 * k, (f - 0.1) * 3); });
        ears(true);
        if (m.hair === "bun") { if (S > 0) add(dot(bun[0], bun[1], 8.6 * k, 8.2 * k), m.hc); [-160, 160].forEach(function (b) { var f = face(b * rad); if (f > 0.1) add(line([10, 20, 30].map(function (z) { return on(CAPS, b * (1 + (z - 10) * 0.004) * rad, z); })), 0, m.hd, 1.2 * k, (f - 0.1) * 2); }); }
        if (m.hair === "pony" && S > 0) tail();
      }

      function person(m) {
        var k = m.k, far = c >= 0 ? 1 : -1, bob = m.child ? 0 : Math.sin((legs + m.beat) * 4 * PI) * 0.35, z = 9 + bob, hipZ = m.child ? 11 : 13, knee = {};
        [1, -1].forEach(function (n) {
          var hip = [m.x, m.y + n * 8 * k, hipZ], ank, a;
          if (m.child) { knee[n] = [m.x + 15, m.y + n * 5, 13.5]; ank = [m.x + 17, m.y + n * 5, -3]; }
          else { a = 2 * PI * (legs + m.beat + (n > 0 ? 0.5 : 0)); ank = [m.x + 56 + 6.5 * Math.cos(a), m.y + n * 6.5, 0.5 - 6.5 * Math.sin(a)]; knee[n] = bone(hip, ank, 33.6, 36.9, [0, 0, 1]); }
          knee[n].hip = hip; knee[n].ank = ank;
        });
        function leg(n) {
          var q = knee[n], sh = q.ank;
          pipe([at([sh[0], sh[1], sh[2] - 1]), P(sh[0] + 11 * k, sh[1], sh[2] + (m.child ? -1 : 5) * k)], 8.5 * k, m.shoe);
          pipe([at(q.hip), at(q), at(sh)], 16 * k, n === far ? m.leg2 : m.leg);
        }
        function arm(n, part) {
          var sh = [m.x - k, m.y + n * 17 * k, z + 50 * k], w, pole = [-0.7, n * 0.35, -0.6], fist = false;
          if (m.child) w = [m.x + 12, m.y + n * 6, 21];
          else if (m.steer && n < 0) { w = [m.x + 20, 3, 35.5]; fist = true; pole = [-0.4, 0.1, -1]; }
          else if (n * m.y > 0) w = [m.x + 15, n * 43, 13];
          else w = [knee[n][0] * 0.86 + m.x * 0.14, m.y + n * 7.5, knee[n].hip[2] + (knee[n][2] - knee[n].hip[2]) * 0.86 + 8.4];
          var el = bone(sh, w, 33 * k, 30 * k, pole), v = [w[0] - el[0], w[1] - el[1], w[2] - el[2]], h = Math.hypot(v[0], v[1], v[2]);
          v = v.map(function (q) { return q / h; });
          function go(l, side, up) { return P(w[0] + v[0] * l * k, w[1] + v[1] * l * k + side * k, w[2] + v[2] * l * k + (up || 0) * k); }
          if (part === 2) { pipe([at(sh), at(el)], 12.3 * k, m.arm); return; }
          if (fist) { pipe([go(0, 0), go(5, 0)], 8.6 * k, m.skin); pipe([go(4, 2 * n), go(8, 1 * n, 3)], 3 * k, m.skin); }
          else {
            pipe([go(0, 0), go(5, 0)], 8 * k, m.skin);
            add([-3, -1, 1, 3].map(function (q) { return line([go(6, q), go(12.5 - Math.abs(q) * 0.5, q * 1.25, -1.5)]); }).join("") + line([go(1.5, -3.4 * n), go(7, -6 * n)]), 0, m.skin, 2.1 * k);
          }
          pipe(part ? [at(el), go(-3.5, 0)] : [at(sh), at(el), go(-3.5, 0)], 12.3 * k, m.arm);
        }
        function lever() { var a = P(m.x + 29, 0, 2), b = P(m.x + 23, 0, 33); add(line([a, b]), 0, "#8b8f8a", 3.2); add(dot(b[0], b[1], 3.3, 3.3), "#46505a"); }
        function body() {
          var l = [], r = [], o = P(m.x, m.y, z);
          BODY.forEach(function (q) { var w = Math.hypot(q[2] * c, q[3] * s) * k, X = o[0] + q[1] * c * k, Y = o[1] - q[0] * k; r.push([X + w, Y]); l.unshift([X - w, Y]); });
          add(round(r.concat(l)), m.top);
        }
        if (m.steer && far < 0) lever();
        arm(far); leg(far);
        if (s > 0.4) leg(-far);
        if (s > 0.5) { if (m.steer && far > 0) lever(); arm(-far, 1); }
        pipe([P(m.x, m.y, z + 52 * k), P(m.x + k, m.y, z + 60 * k)], 12.5 * k, m.skin);
        body();
        if (s <= 0.4) leg(-far);
        if (s > 0.5) arm(-far, 2); else { if (m.steer && far > 0) lever(); arm(-far); }
        var g = (t / 11 + m.look) % 1, glance = g < 0.32 ? Math.pow(Math.sin(g / 0.32 * PI), 2) : 0;
        head(m, m.x + k, m.y, z + 55.5 * k, lead * 0.8 + glance * (m.y > 0 ? -0.62 : 0.62) * (m.child ? -0.7 : 1));
      }

      var rim = RIM2.map(function (p) { return P(p[0], p[1], rimZ(p[0])); }), low = LOW2.map(function (p) { return P(p[0], p[1], -17); });
      var h = wrap(rim.concat(low)), i, li = 0, ri = 0, n = rim.length, one = [], two = [], sum = function (a) { return a.reduce(function (v, p) { return v + p[2]; }, 0) / a.length; };
      rim.forEach(function (p, j) { if (p[0] < rim[li][0]) li = j; if (p[0] > rim[ri][0]) ri = j; });
      for (i = li; ; i = (i + 1) % n) { one.push(rim[i]); if (i === ri) break; }
      for (i = li; ; i = (i + n - 1) % n) { two.push(rim[i]); if (i === ri) break; }
      var near = sum(one) < sum(two) ? one : two, back = near === one ? two : one;
      function smooth(p) { var d = f1(p[0][0]) + " " + f1(p[0][1]); for (var i = 1; i < p.length - 1; i++) d += "Q" + f1(p[i][0]) + " " + f1(p[i][1]) + " " + f1((p[i][0] + p[i + 1][0]) / 2) + " " + f1((p[i][1] + p[i + 1][1]) / 2); return d + "L" + f1(p[p.length - 1][0]) + " " + f1(p[p.length - 1][1]); }
      var under = h[1].slice(); if (under[0][0] < under[under.length - 1][0]) under.reverse();
      add(dot(3 * c, 16.5, Math.hypot(88 * c, 52 * s), 7.5 + 2 * Math.abs(s)), "#c2d8e6");
      add("M" + smooth(back) + "L" + smooth(near.slice().reverse()) + "Z", K.dark);
      add("M" + smooth(back), 0, "#ffffff", 3.6);
      var A = K.crew[0], B = K.crew[1], pair = K.back === undefined;
      function front() { box(K.front + 6, K.front + 34, -35, 35, 0, 4, K.seat); if (!pair) person(A); else if (c >= 0) { person(A); person(B); } else { person(B); person(A); } }
      function rear() { if (!pair) { box(K.back + 6, K.back + 28, -35, 35, 0, 4, K.seat); person(B); } }
      if (s > 0) { front(); bench(K.front, 31); if (!pair) { rear(); bench(K.back, 27); } }
      else { if (!pair) { bench(K.back, 27); rear(); } bench(K.front, 31); front(); }
      add("M" + smooth(near) + "L" + smooth(under) + "Z", K.hull);
      if (Math.abs(c) > 0.05) { var y = c > 0 ? -1 : 1; add(line([P(-46, 46 * y, -4), P(-22, 47 * y, -4), P(-22, 41 * y, -16.5), P(-46, 41 * y, -16.5)]) + "Z", K.seat); }
      if (s > 0.05) add(line([P(-80, 13, -3), P(-80, -13, -3), P(-71, -13, -16.5), P(-71, 13, -16.5)]) + "Z", K.seat);
      add("M" + smooth(near), 0, "#ffffff", 4.4);
      return out;
    };
  })();

  function voyage(spec) {
    var q = spec.split(" "), A = +q[4], B = +q[5], V = +q[6], N = 480, way = [], i, u, d2 = 2 * Math.PI, all = 0, yaw = 0, GAP = 0.9;
    for (i = 0; i <= N; i++) {
      u = d2 * i / N;
      var vx = A * Math.cos(u), vz = -2 * B * Math.cos(2 * u), ax = -A * Math.sin(u), az = 4 * B * Math.sin(2 * u), v = Math.hypot(vx, vz), a = Math.atan2(vz, vx);
      if (i) { a += d2 * Math.round((yaw - a) / d2); all += v * d2 / N / (V * (0.5 + 0.5 / (1 + Math.pow(45 * (vx * az - vz * ax) / (v * v * v), 2)))); }
      yaw = a; way.push([all, A * Math.sin(u), -B * Math.sin(2 * u), a]);
    }
    var beats = Math.round(all / 2);
    function where(t) {
      var k = ((t % all) + all) % all, lo = 0, hi = N;
      while (hi - lo > 1) { var m = (lo + hi) >> 1; if (way[m][0] <= k) lo = m; else hi = m; }
      var a = way[lo], b = way[hi], f = (k - a[0]) / (b[0] - a[0]);
      return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f, (b[3] - a[3]) / (b[0] - a[0]), (lo + f) / N];
    }
    var start = way[Math.round(q[7] * N)][0];
    var r = function (n) { return Math.round(n * 100) / 100; };
    return function (t) {
      t += start;
      var p = where(t), foam = [], n = Math.floor(t / GAP), j;
      for (j = 0; j < 4; j++) {
        var m = n - ((n - j) % 4 + 4) % 4, age = (t - m * GAP) / (4 * GAP), o = where(m * GAP), w = r(4 + 5 * age);
        foam.push(["M" + r(o[0] - 84 * Math.cos(o[2]) - 2 * w) + " " + r(-(o[1] - 84 * Math.sin(o[2])) * 0.1 + 16 + (m % 2 ? 5 : 0)) + "q" + w / 2 + " -2.6 " + w + " 0t" + w + " 0t" + w + " 0t" + w + " 0", "none", "#ffffff", 2.6, r(Math.min(1, age * 14) * Math.min(1, (1 - age) * 1.7))]);
      }
      return { x: r(p[0]), y: r(-p[1] * 0.1 + Math.sin(t * 1.3) * 0.4), foam: foam, boat: drawBoat(q[0], p[2], p[4] * beats, t, Math.max(-0.5, Math.min(0.5, p[3] * 0.9))), yaw: p[2], lap: all };
    };
  }
  function sail(g) {
    var go = voyage(g.getAttribute("data-boat")), foam = g.children[0], hull = g.children[1], on = false, t0 = 0;
    function put(box, list) {
      while (box.children.length < list.length) box.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path"));
      for (var i = 0; i < box.children.length; i++) {
        var p = box.children[i], a = list[i] || ["", "none", "none", 0, 1], was = p.was || [];
        ["d", "fill", "stroke", "stroke-width", "opacity"].forEach(function (n, j) { if (was[j] !== a[j]) p.setAttribute(n, a[j]); });
        p.was = a;
      }
    }
    function tick() {
      if (!on) return;
      var f = go((performance.now() - t0) / 1000);
      put(foam, f.foam); put(hull, f.boat);
      hull.setAttribute("transform", "translate(" + f.x + " " + f.y + ")");
      requestAnimationFrame(tick);
    }
    new IntersectionObserver(function (e) {
      var see = e[e.length - 1].isIntersecting;
      if (see && !on) { on = true; t0 = performance.now(); tick(); } else if (!see) on = false;
    }).observe(g.ownerSVGElement);
  }
  if (!still) $("[data-boat]").forEach(sail);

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
        if (r.top >= innerHeight) e.target.classList.remove("in");
      });
    }, { rootMargin: "40px 0px 40px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".copy"));
})();
