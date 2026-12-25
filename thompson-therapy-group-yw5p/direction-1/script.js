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
  dds.forEach(function (d) { d.style.position = "static"; });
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
  var land = document.createElement("div");
  land.className = "m-street";
  land.setAttribute("aria-hidden", "true");
  $(".street").forEach(function (s) { land.appendChild(s.cloneNode(true)); });
  menu.appendChild(land);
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

  var folk = (function () {
    var K = 0.2, D = Math.PI / 180, cos = Math.cos, sin = Math.sin, abs = Math.abs;
    function f(v) { return (Math.round(v * 10) / 10) + ""; }
    function xy(p) { return f(p[0]) + " " + f(p[1]); }
    function mix(a, b, k) { return a.map(function (v, i) { return v + (b[i] - v) * k; }); }
    function add(a, b) { return a.map(function (v, i) { return v + b[i]; }); }
    function sub(a, b) { return a.map(function (v, i) { return v - b[i]; }); }
    function len(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
    function mul(a, k) { return a.map(function (v) { return v * k; }); }
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function ball(c, r) { return "M" + f(c[0] - r) + " " + f(c[1]) + "a" + f(r) + " " + f(r) + " 0 1 0 " + f(2 * r) + " 0a" + f(r) + " " + f(r) + " 0 1 0 " + f(-2 * r) + " 0Z"; }
    function bone(a, b, ra, rb) {
      var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.sqrt(dx * dx + dy * dy);
      if (d <= abs(ra - rb) + 0.05) return ra > rb ? ball(a, ra) : ball(b, rb);
      var q = Math.atan2(dy, dx), w = Math.acos((ra - rb) / d);
      function on(c, r, g) { return [c[0] + r * cos(g), c[1] + r * sin(g)]; }
      return "M" + xy(on(a, ra, q + w)) + "L" + xy(on(b, rb, q + w)) + "A" + f(rb) + " " + f(rb) + " 0 " + (2 * w > Math.PI ? 1 : 0) + " 0 " + xy(on(b, rb, q - w)) +
        "L" + xy(on(a, ra, q - w)) + "A" + f(ra) + " " + f(ra) + " 0 " + (2 * w < Math.PI ? 1 : 0) + " 0 " + xy(on(a, ra, q + w)) + "Z";
    }
    function chain(p, r) { var o = "", i; for (i = 1; i < p.length; i++) o += bone(p[i - 1], p[i], r[i - 1], r[i]); return o; }
    function soft(p, open) {
      var n = p.length, o = "M" + xy(p[0]), i, a, b, c, d;
      for (i = 0; i < (open ? n - 1 : n); i++) {
        b = p[i]; c = p[(i + 1) % n];
        a = open ? p[Math.max(0, i - 1)] : p[(i - 1 + n) % n]; d = open ? p[Math.min(n - 1, i + 2)] : p[(i + 2) % n];
        o += "C" + f(b[0] + (c[0] - a[0]) / 6) + " " + f(b[1] + (c[1] - a[1]) / 6) + " " + f(c[0] - (d[0] - b[0]) / 6) + " " + f(c[1] - (d[1] - b[1]) / 6) + " " + xy(c);
      }
      return open ? o : o + "Z";
    }
    function hull(p) {
      p = p.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      function half(q) {
        var h = [];
        q.forEach(function (c) {
          while (h.length > 1) { var a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 0) h.pop(); else break; }
          h.push(c);
        });
        h.pop(); return h;
      }
      return half(p).concat(half(p.reverse())).reverse();
    }
    function wrap(p) {
      var h = hull(p), o = [h[0]], i;
      for (i = 1; i < h.length; i++) { var l = o[o.length - 1]; if (abs(h[i][0] - l[0]) + abs(h[i][1] - l[1]) > 2.4) o.push(h[i]); }
      return o;
    }

    return function (s, p) {
      var t = p.t * D, ct = cos(t), st = sin(t), back = [], front = [], side = abs(p.t) > 24, near = p.t > 0 ? -1 : 1;
      var hipY = p.hip || 95, hipZ = p.stand ? 0 : -8, big = s.size || 1;
      function see(q) { var z = -q[0] * st + q[2] * ct; return [(q[0] * ct + q[2] * st) * big, (-q[1] + z * K) * big, z * big]; }
      function put(list, d, fill, line, w) { list.push([d, fill || "none", line || "", w || 0]); }

      var L = 98, lean = (p.lean || 0) * D, tip = (p.side || 0) * D;
      function spine(k) { var a = lean * (0.75 + 0.35 * k), y = L * k; return [y * sin(tip), hipY + y * cos(a) * cos(tip), hipZ + y * sin(a)]; }
      var cut = s.trunk || [[-0.05, 27, 23], [0.12, 29, 24], [0.42, 27, 21], [0.7, 31, 22], [0.88, 35, 19], [0.985, 29, 15], [1.06, 14, 11]];
      function skin(i, az) { var c = cut[i], m = spine(c[0]); return [m[0] + c[1] * sin(az * D), m[1], m[2] + (i === 3 ? 2 : 0) + c[2] * cos(az * D)]; }
      var lft = [], rgt = [];
      cut.forEach(function (c, i) {
        var m = see(add(spine(c[0]), [0, 0, i === 3 ? 2 : 0])), e = Math.sqrt(c[1] * c[1] * ct * ct + c[2] * c[2] * st * st) * big;
        lft.push([m[0] - e, m[1]]); rgt.push([m[0] + e, m[1]]);
      });
      var trunk = soft(lft.concat(rgt.reverse()));

      var UP = 57, LOW = 50;
      function arm(sd, w, pole) {
        var a = add(spine(0.895), [sd * (s.wide || 33), 0, 0]), v = sub(w, a), d = Math.min(len(v), UP + LOW - 1.5), u = mul(v, 1 / len(v));
        w = add(a, mul(u, d));
        var k = (UP * UP - LOW * LOW + d * d) / (2 * d), h = Math.sqrt(Math.max(0, UP * UP - k * k)), q = sub(pole, mul(u, dot(pole, u)));
        q = mul(q, 1 / len(q));
        return { a: a, e: add(add(a, mul(u, k)), mul(q, h)), w: w };
      }
      var A = arm(1, p.A, p.poleA || [0.9, -0.5, -0.8]), B = arm(-1, p.B, p.poleB || [-0.9, -0.5, -0.8]);
      function drawArm(list, m, dark, sd, open) {
        var a = see(m.a), e = see(m.e), w = see(m.w), c = dark ? s.top2 : s.top, u = sub(m.w, m.e), h = s.hand || 1;
        u = mul(u, 1 / len(u));
        var o = open || 0, up = mix(u, [sd * -0.15, 0.62, 0.77], o * 0.55), ul = len(up); up = mul(up, 1 / ul);
        var across = [up[1] * 0.35 + 0.1, -0.45 * up[2] - (o * 0.2), 0.75], al, palm = add(m.w, mul(up, 13 * h)), hand = "", i;
        across = sub(across, mul(up, dot(across, up))); al = len(across); across = mul(across, 1 / al);
        hand = bone(see(add(m.w, mul(up, -3))), see(palm), 6.2 * big, 7 * big);
        for (i = -1.5; i <= 1.5; i++) {
          var root = add(palm, mul(across, i * 3.5)), end = add(root, add(mul(up, (15 - abs(i) * 1.8) * h), mul(across, i * (0.5 + 1.1 * o))));
          hand += bone(see(root), see(add(end, [0, -5 * (1 - o), 0])), 2.7 * big, 2.2 * big);
        }
        hand += bone(see(add(m.w, mul(up, 5))), see(add(add(m.w, mul(up, 13)), mul(across, -(8 + 4 * o)))), 3.2 * big, 2.4 * big);
        put(list, hand, dark ? s.skin2 : s.skin);
        put(list, chain([a, e, see(mix(m.e, m.w, 0.93))], [11.8 * big, 9.4 * big, 7.4 * big]), c);
        var n = mix(e, a, 0.16), g = mix(e, w, 0.2);
        put(list, "M" + xy(n) + "Q" + xy(e) + " " + xy(g), "none", dark ? s.top3 || s.top2 : s.top2, 1.5 * big);
      }

      function leg(list, sd, g, dark) {
        var h = add([0, hipY, hipZ], [sd * 14, 0, 0]), a = see(h), k = see(g[0]), n = see(g[1]), toe = see(g[2]), c = dark ? s.low2 : s.low;
        put(list, bone(add(n, [0, 1, 0]), toe, 7.4 * big, 5.6 * big) + bone(n, n, 6.6 * big, 6.6 * big), dark ? s.shoe2 || s.shoe : s.shoe);
        put(list, chain([a, k, mix(k, n, 0.93)], [17 * big, 13.2 * big, 8.4 * big]), c);
        if (!p.stand) put(list, "M" + xy(mix(k, a, 0.2)) + "Q" + xy(k) + " " + xy(mix(k, n, 0.16)), "none", s.low2, 1.5 * big);
      }
      var gA = p.legA || [[20, 94, 80], [18, 12, 84], [24, 6, 116]], gB = p.legB || [[-20, 94, 80], [-18, 12, 84], [-24, 6, 116]];

      var yaw = (p.t + (p.hy || 0)) * D, cy = cos(yaw), sy = sin(yaw), nod = (p.hp || 0) * D + lean * 0.35, cn = cos(nod), sn = sin(nod), rl = (p.hr || 0) * D;
      var base = spine(1.03), pivot = see(base), HW = 18.4, HH = 24.4, HD = 21.6;
      function skull(az, el, k) {
        az *= D; el *= D; k = k || 1;
        var low = el < 0 ? 1 - 0.3 * Math.pow(sin(-el), 1.6) : 1, c = cos(el) * k;
        return [HW * c * sin(az) * low, HH * sin(el) * k, HD * c * cos(az) * (el < 0 ? 1 - 0.1 * sin(-el) : 1) + (el < 0 ? 2.5 * sin(-el) : 0)];
      }
      function turn(q) {
        var x = q[0], y = q[1] + 25.5, z = q[2] + 5, a = x * cos(rl) + y * sin(rl), b = -x * sin(rl) + y * cos(rl), v = b * cn - z * sn, w = b * sn + z * cn, d = -a * sy + w * cy;
        return [pivot[0] + (a * cy + w * sy) * big, pivot[1] + (-v + d * K) * big, d];
      }
      function mid() { return turn([0, 0, 0])[2]; }
      var m0 = mid();
      function H(az, el, k) { return turn(skull(az, el, k)); }
      function faces(q, lim) { return q[2] - m0 > (lim === undefined ? 0 : lim); }
      function area(a0, a1, low, high, k, seen) {
        var o = [], az, i, e0, e1, q;
        for (az = a0; az <= a1; az += 12) { e0 = low(abs(az)); e1 = high(abs(az)); for (i = 0; i <= 5; i++) { q = H(az, e0 + (e1 - e0) * i / 5, k); if (!seen || faces(q, -0.5)) o.push(q); } }
        return o;
      }
      var st0 = s.style, line = s.line || function (a) { return a < 40 ? 46 - a * 0.06 : a < 80 ? 43.6 - (a - 40) * 1.15 : -4; };
      var top = function () { return 90; };
      function hairLow(a) { return a < 80 ? line(a) : st0 === "short" ? (a < 104 ? 4 : -4 - (a - 104) * 0.3) : st0 === "bob" ? -52 : st0 === "long" ? -48 : -30; }
      function puff(k) { return area(-180, 180, hairLow, top, k); }
      var hair = st0 === "short" ? puff(1.04).concat(area(-180, 180, function () { return 48; }, top, s.high || 1.13)) : puff(st0 === "curly" ? 1.2 : 1.12), fall = "";
      if (st0 === "bob") [[-19, -21, 2], [19, -21, 2], [-19, -23, -9], [19, -23, -9], [0, -23, -22]].forEach(function (q) { hair.push(turn(q)); });
      var hp = wrap(hair), hd = soft(hp);
      if (st0 === "long") {
        var fl = hair.slice();
        [[-21, -30, -4], [21, -30, -4], [-20, -58, -12], [20, -58, -12], [0, -62, -20], [-23, -8, -2], [23, -8, -2]].forEach(function (q) { fl.push(turn(q)); });
        fall = soft(wrap(fl));
      }
      if (st0 === "curly") hd += hp.map(function (q, i) { return ball(q, (5.4 + (i % 3)) * big); }).join("");
      if (st0 === "bun") hd += ball(turn([0, 15, -27]), 10.5 * big);
      var head = soft(wrap(area(-180, 180, function () { return -90; }, top, 1)));
      var face = soft(wrap(area(-84, 84, function () { return -90; }, function (a) { return line(a); }, 1, true)));
      function drawHead(list) {
        var i, q, e, dots = "", brow = "", ear = "", rims = "";
        put(list, bone(see(spine(0.98)), turn([0, -10, -3]), 9.6 * big, 9.4 * big), s.skin2);
        put(list, head, s.skin);
        put(list, hd, s.hair);
        put(list, face, s.skin);
        if (s.beard) {
          put(list, soft(wrap(area(-88, 88, function () { return -90; }, function (a) { return a < 60 ? -27 : -27 + (a - 60) * 1.1; }, 1.03, true))), s.beard);
          put(list, soft(wrap(area(-58, 58, function (a) { return a < 14 ? -46 : -46 + (a - 14) * 0.8; }, function (a) { return line(a); }, 1.02, true))), s.skin);
        }
        if (s.part) { var pt = [H(-34, 52, 1.09), H(-8, 58, 1.14), H(26, 52, 1.12), H(52, 34, 1.07)]; put(list, soft(pt, true), "none", s.part, 1.5 * big); }
        var n1 = H(0, 12, 1), n2 = H(0, -9, 1.17), n3 = H(0, -17, 1.0), n4 = H(p.t + (p.hy || 0) > 0 ? -9 : 9, -14, 1.02);
        put(list, "M" + xy(n1) + "L" + xy(n2) + "L" + xy(n3) + "L" + xy(n4) + "Z", s.skin);
        put(list, "M" + xy(mix(n1, n2, 0.35)) + "L" + xy(n2) + "Q" + xy(n3) + " " + xy(n4), "none", s.skin2, 1.5 * big);
        [-1, 1].forEach(function (d) {
          e = H(d * 23, 5, 1.0);
          if (faces(e, 8.6)) dots += ball(e, 1.55 * big);
          q = [H(d * 13, 20.5, 1.01), H(d * 24, 23, 1.01), H(d * 36, 16.5, 1.01)];
          if (faces(q[1], 5.5) && faces(q[2], 1) && faces(q[0], 1)) brow += "M" + xy(q[0]) + "Q" + xy(q[1]) + " " + xy(q[2]);
          if (s.glasses && faces(e, 2)) rims += ball(H(d * 23, 4, 1.04), 5 * big);
          e = H(d * 92, -3, 1.03);
          if (faces(e, 3) && st0 !== "bob" && st0 !== "long") ear += "M" + xy([e[0], e[1] - 5.6 * big]) + "a3.6 5.2 0 1 0 .1 0Z";
        });
        put(list, dots, "#3b3f45"); put(list, brow, "none", s.brow || s.hair, 1.5 * big);
        if (s.glasses) { var g1 = H(-9, 5, 1.08), g2 = H(9, 5, 1.08), g3 = H(40 * -near, 5, 1.03), g4 = H(88 * -near, 2, 1.03); put(list, rims + "M" + xy(g1) + "L" + xy(g2), "none", "#6f8096", 1.2 * big); }
        put(list, ear, s.skin2);
        var talk = p.talk || 0, m1 = H(-16, -34.5, 1), m2 = H(0, -42.5, 1.02), m3 = H(16, -34.5, 1), m4 = H(0, -42 - 13 * talk, 1.0);
        put(list, "M" + xy(m1) + "Q" + xy(m2) + " " + xy(m3) + "Q" + xy(m4) + " " + xy(m1) + "Z", s.lip || "#a5675a", s.lip || "#a5675a", 1.3 * big);
      }

      var hips = chain([see([-13, hipY - 2, hipZ]), see([13, hipY - 2, hipZ])], [19 * big, 19 * big]);
      function drawTrunk(list) {
        put(list, hips, s.low);
        put(list, trunk, s.top);
        var N = cut.length - 1, v = [skin(N, -62), skin(N - 1, -26), mix(skin(4, 0), skin(3, 0), s.neck || 0.1), skin(N - 1, 26), skin(N, 62)].map(see);
        put(list, side && abs(p.t) > 75 ? "" : "M" + v.map(xy).join("L") + "Z", s.under || s.skin2);
        if (s.open) put(list, "M" + xy(v[2]) + "L" + xy(see(skin(2, 0))) + "L" + xy(see(skin(1, 0))) + "L" + xy(see(skin(0, 0))), "none", s.top2, 1.7 * big);
        if (s.collar) put(list, "M" + xy(v[0]) + "L" + xy(v[1]) + "L" + xy(v[2]) + "L" + xy(v[3]) + "L" + xy(v[4]), "none", s.collar, 4.4 * big);
        var w1 = see(skin(2, near * 60)), w2 = see(skin(1, near * 25));
        put(list, "M" + xy(w1) + "Q" + xy(mix(w1, w2, 0.7)) + " " + xy(w2), "none", s.top2, 1.5 * big);
      }
      var nearArm = near > 0 ? A : B, farArm = near > 0 ? B : A, nearOpen = near > 0 ? p.openA : p.openB, farOpen = near > 0 ? p.openB : p.openA;
      if (side) {
        drawArm(back, farArm, true, -near, farOpen);
        leg(back, -near, near > 0 ? gB : gA, true);
        drawTrunk(back);
        if (st0 === "long") put(back, fall, s.hair);
        leg(back, near, near > 0 ? gA : gB, false);
        drawHead(p.headFront ? front : back);
        drawArm(front, nearArm, false, near, nearOpen);
      } else {
        if (st0 === "long") put(back, fall, s.hair);
        drawTrunk(back);
        drawHead(back);
        leg(back, -near, near > 0 ? gB : gA, false);
        leg(back, near, near > 0 ? gA : gB, false);
        drawArm(front, B, false, -1, p.openB);
        drawArm(front, A, false, 1, p.openA);
      }
      return { back: back, front: front };
    };
  })();
  var cast = [
    { x: -496, y: 46, chair: "white",
      who: { style: "bob", wide: 31, skin: "#f3cfb6", skin2: "#e6b799", hair: "#c4cad2", brow: "#a3abb6", top: "#a9d2b7", top2: "#8fc0a0", under: "#ffffff", open: 1, neck: 0.5, low: "#8ea5bf", low2: "#7a93ae", shoe: "#5d7087", lip: "#b9776a", glasses: 1 },
      pose: { t: 66, lean: -5, hp: 3, A: [10, 111, 44], B: [-10, 113, 40] } },
    { x: -270, y: 8, chair: "white",
      who: { style: "short", skin: "#8a5a3f", skin2: "#744a33", hair: "#2f2d31", beard: "#4a342b", top: "#ffffff", top2: "#c9d9ea", top3: "#b4c9df", collar: "#dfeaf6", low: "#6d87a4", low2: "#5b7592", shoe: "#46566a", lip: "#5e3727" },
      pose: { t: 44, lean: 8, hp: 2, A: [16, 113, 58], B: [-18, 112, 56] } },
    { x: 0, y: -34, far: 0.95, chair: "white",
      who: { style: "long", wide: 30, trunk: [[-0.05, 26, 23], [0.12, 29, 23], [0.42, 23, 18], [0.7, 28, 22], [0.88, 31, 17], [0.985, 26, 14], [1.06, 13, 11]], skin: "#dba67f", skin2: "#c98f68", hair: "#4a3833", top: "#8fb2d6", top2: "#7499c0", low: "#c3d2e2", low2: "#a9bdd1", shoe: "#5d7087", lip: "#a65f4f" },
      pose: { t: 6, lean: -3, A: [10, 114, 42], B: [-10, 112, 44], poleA: [0.9, -0.5, -0.8], legA: [[4, 112, 74], [22, 50, 124], [27, 34, 152]], legB: [[-18, 95, 80], [-14, 12, 84], [-18, 6, 116]] } },
    { x: 270, y: 8, chair: "sun",
      who: { style: "short", skin: "#eec4a6", skin2: "#dca986", hair: "#8d7360", part: "#7c6453", brow: "#7c6453", top: "#7f9fc2", top2: "#688ab0", collar: "#ffffff", under: "#ffffff", low: "#5f7793", low2: "#4f6782", shoe: "#46566a", lip: "#a5675a" },
      pose: { t: -45, lean: 0, A: [18, 113, 54], B: [-14, 113, 50] } },
    { x: 496, y: 46, chair: "white",
      who: { style: "curly", wide: 30, trunk: [[-0.05, 26, 23], [0.12, 28, 23], [0.42, 23, 18], [0.7, 28, 22], [0.88, 31, 17], [0.985, 26, 14], [1.06, 13, 11]], skin: "#b57a55", skin2: "#9c6543", hair: "#33292a", top: "#ffdf94", top2: "#eec56d", low: "#8ea5bf", low2: "#7a93ae", shoe: "#ffffff", shoe2: "#c3d2e2", lip: "#7f4535" },
      pose: { t: -66, lean: -4, A: [12, 112, 44], B: [-8, 114, 42], legA: [[18, 95, 80], [14, 12, 66], [18, 6, 98]], legB: [[-16, 95, 80], [-12, 12, 90], [-14, 6, 122]] } }
  ];
  var talkLines = [
    [3, 0.7, 1.5, 3.6, 1.6, { A: [4, 33, 30], openA: 1, hp: -3 }, { A: [3, 4, 2], talk: 1 }],
    [2, 0.9, 1.3, 5.2, 1.5, { hy: 27, hr: -3 }],
    [0, 4.2, 0.5, 0, 0.55, { hp: 13 }], [0, 5.3, 0.5, 0, 0.6, { hp: 9 }],
    [1, 8, 1.7, 6.4, 1.8, { lean: 9, A: [0, 2, 12], B: [0, 2, 12], hp: -4 }],
    [1, 9.6, 1.3, 3, 1.3, { B: [2, 30, 14], openB: 1 }, { B: [-3, 4, 2], talk: 1 }],
    [2, 8.4, 1.5, 12.6, 1.7, { hy: -34, hr: 3 }],
    [4, 12.6, 0.5, 0, 0.55, { hp: 12 }], [4, 13.7, 0.5, 0, 0.55, { hp: 8 }],
    [0, 16.8, 1.5, 3.4, 1.6, { B: [22, 45, -10], openB: 0.7, hr: 4, hp: -3 }, { talk: 1, hp: 2 }],
    [3, 20, 0.55, 0, 0.6, { hp: 12 }], [3, 21.2, 0.5, 0, 0.55, { hp: 8 }],
    [4, 23.6, 1.5, 3.4, 1.6, { B: [-14, 38, 20], openB: 1, hp: -2 }, { B: [-3, 4, 3], talk: 1 }],
    [2, 23.8, 1.4, 4.2, 1.5, { hy: 32, hr: -3 }],
    [1, 27, 0.5, 0, 0.55, { hp: 11 }], [1, 28.1, 0.5, 0, 0.55, { hp: 7 }],
    [2, 31.2, 1.5, 3.2, 1.7, { A: [58, 58, -14], poleA: [-0.5, -0.7, 0.4], openA: 1, lean: 3, hy: -4 }, { A: [4, 4, 1], talk: 1 }],
    [0, 34, 0.5, 0, 0.55, { hp: 10 }]
  ], talkLength = 38.5;
  var caller = [{ who: { style: "bun", skin: "#e6b48f", skin2: "#d39d76", hair: "#6a4a3a", part: "#573b2e", wide: 30, trunk: [[-0.05, 26, 23], [0.12, 29, 23], [0.42, 23, 18], [0.7, 28, 22], [0.88, 31, 17], [0.985, 26, 14], [1.06, 13, 11]], top: "#a9d2b7", top2: "#8fc0a0", low: "#8ea5bf", low2: "#7a93ae", shoe: "#5d7087", lip: "#b06a5b" },
    pose: { t: 9, A: [16, 112, 40], B: [-16, 112, 40], poleA: [0.7, -1, -0.3] } }],
    callLines = [[0, 1.1, 1.2, 2, 1.3, { A: [48, 126, -2], openA: 1, hr: -4 }, { A: [7, -1, 0], talk: 0.6 }], [0, 6.6, 0.5, 0, 0.6, { hp: 11 }], [0, 7.8, 0.5, 0, 0.6, { hp: 7 }]], callLength = 9.5;
  function moment(i, base, lines, at) {
    var p = {}, k, n;
    for (k in base) p[k] = base[k].slice ? base[k].slice() : base[k];
    function more(d, e) {
      for (k in d) if (d[k].slice) for (n = 0; n < 3; n++) p[k][n] += d[k][n] * e; else p[k] = (p[k] || 0) + d[k] * e;
    }
    function soft(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (6 * x - 15) + 10); }
    lines.forEach(function (l) {
      var u = at - l[1], e;
      if (l[0] !== i || u <= 0 || u >= l[2] + l[3] + l[4]) return;
      e = u < l[2] ? soft(u / l[2]) : u < l[2] + l[3] ? 1 : 1 - soft((u - l[2] - l[3]) / l[4]);
      more(l[5], e);
      if (l[6]) {
        var d = {}, w = soft((u - l[2] * 0.6) / 0.8) * soft((l[2] + l[3] + l[4] * 0.3 - u) / 0.8);
        for (k in l[6]) if (k === "talk") p.talk = w * (0.35 + 0.35 * Math.sin(u * 7.3) + 0.2 * Math.sin(u * 12.1)); else d[k] = l[6][k];
        more(d, w * Math.sin(u * 2.5));
      }
    });
    return p;
  }
  var steps = (function () {
    var D = Math.PI / 180;
    function leg(sd, c, amp, hip) {
      c = c - Math.floor(c);
      var z, y = 12, k = 0;
      if (c < 0.5) z = amp * (1 - 4 * c); else { k = (c - 0.5) * 2; k = k * k * (3 - 2 * k); z = amp * (-1 + 2 * k); y += Math.sin(k * Math.PI) * 0.36 * amp; }
      var dy = y - hip, dz = z, d = Math.min(169, Math.sqrt(dy * dy + dz * dz)), uy = dy / d, uz = dz / d;
      var a = (88 * 88 - 82 * 82 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, 88 * 88 - a * a));
      var knee = [sd * 13, hip + uy * a + uz * h, uz * a - uy * h], up = Math.sin(k * Math.PI) * (k < 0.5 ? -14 : 8) * amp / 58;
      return [knee, [sd * 12, y, z], [sd * 15, y - 6 + up * 0.6, z + 31]];
    }
    function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
    function where(w, at) {
      var p = {}, k, x = w.x;
      for (k in w.pose) p[k] = w.pose[k].slice ? w.pose[k].slice() : w.pose[k];
      p.stand = 1; p.hip = 179;
      if (w.walk) {
        var T = w.walk.time, amp = w.walk.step || 52, rate = w.walk.speed / (4 * amp * w.who.size), t = Math.min(at, T), left = 0, dt = 0.05, s;
        function size(s) { return amp * (1 - ease((s - T + 1.6) / 1.6)); }
        for (s = t; s < T; s += dt) left += size(s + dt / 2) * 4 * rate * Math.min(dt, T - s);
        var c = t * rate + (w.walk.from || 0), a = size(t);
        p.hip = 180 - (168 - Math.sqrt(168 * 168 - a * a)) * (0.5 + 0.5 * Math.cos(4 * Math.PI * c)) - 1;
        p.legA = leg(1, c, a, p.hip); p.legB = leg(-1, c + 0.5, a, p.hip);
        x -= left * w.who.size;
        var sw = Math.cos(c * 2 * Math.PI) * a * 0.42;
        if (!w.hold || w.hold < 0) p.A[2] -= sw; if (!w.hold || w.hold > 0) p.B[2] += sw;
        p.lean = (p.lean || 0) + a / amp;
      } else { p.legA = p.legA || [[14, 92, 3], [13, 12, -3], [19, 6, 27]]; p.legB = p.legB || [[-14, 92, 3], [-13, 12, -3], [-19, 6, 27]]; }
      return { x: x, pose: w.lines ? moment(0, p, w.lines, at) : p };
    }
    return where;
  })();
  var hang = { A: [40, 160, 12], B: [-40, 160, 12], poleA: [0.5, -0.2, -1], poleB: [-0.5, -0.2, -1] };
  function posed(o) { var p = {}, k; for (k in hang) p[k] = hang[k]; for (k in o) p[k] = o[k]; return p; }
  function dressed(o, size) { var p = {}, k; for (k in o) p[k] = o[k]; p.size = size; return p; }
  var slender = [[-0.05, 26, 23], [0.12, 28, 23], [0.42, 23, 18], [0.7, 28, 22], [0.88, 31, 17], [0.985, 26, 14], [1.06, 13, 11]];
  var town = {
    man: { style: "short", skin: "#8a5a3f", skin2: "#744a33", hair: "#2f2d31", top: "#fbcf6c", top2: "#e6b958", low: "#6d87a4", low2: "#5b7592", shoe: "#46566a" },
    her: { style: "long", wide: 30, trunk: slender, skin: "#f0c8ab", skin2: "#dfae8c", hair: "#8d6a50", top: "#ffffff", top2: "#c9d9ea", low: "#8fb2d6", low2: "#7499c0", shoe: "#5d7087" },
    him: { style: "short", skin: "#dba67f", skin2: "#c98f68", hair: "#4a3833", beard: "#7d5a47", top: "#7f9fc2", top2: "#688ab0", low: "#5f7793", low2: "#4f6782", shoe: "#46566a" },
    mom: { style: "curly", wide: 30, trunk: slender, skin: "#a56b49", skin2: "#8d5839", hair: "#33292a", top: "#8fc3a2", top2: "#78af8c", low: "#6d87a4", low2: "#5b7592", shoe: "#46566a" },
    kid: { style: "short", wide: 26, trunk: slender, skin: "#b57a55", skin2: "#9c6543", hair: "#33292a", top: "#ffdf94", top2: "#eec56d", low: "#8ea5bf", low2: "#7a93ae", shoe: "#5d7087" },
    gran: { style: "bob", wide: 30, trunk: slender, skin: "#f3cfb6", skin2: "#e6b799", hair: "#c4cad2", brow: "#a3abb6", top: "#b5d2f0", top2: "#94b7dc", low: "#8ea5bf", low2: "#7a93ae", shoe: "#5d7087" },
    tall: { style: "short", skin: "#eec4a6", skin2: "#dca986", hair: "#8d7360", top: "#a9d2b7", top2: "#8fc0a0", low: "#5f7793", low2: "#4f6782", shoe: "#46566a" },
    friend: { style: "bun", wide: 30, trunk: slender, skin: "#dba67f", skin2: "#c98f68", hair: "#3b2f30", top: "#ffdf94", top2: "#eec56d", low: "#7f9cbd", low2: "#6c8aac", shoe: "#46566a" }
  };
  function pair(px, py, kx, ky, parent, child, time, speed) {
    var D = Math.PI / 180, t = 66 * D, a = [-36, 168, 14], s = parent.size, k = child.size;
    var X = px + s * (a[0] * Math.cos(t) + a[2] * Math.sin(t)), Y = py - s * (a[1] - 0.2 * (-a[0] * Math.sin(t) + a[2] * Math.cos(t)));
    var u = (X - kx) / k, h = (ky - Y) / k, z = (u - 30 * Math.cos(t)) / Math.sin(t), y = h + 0.2 * (-30 * Math.sin(t) + z * Math.cos(t));
    return [
      { x: px, y: py, who: parent, hold: 1, pose: posed({ t: 66, B: a, hp: 5 }), walk: { time: time, speed: speed, from: 0.55 } },
      { x: kx, y: ky, who: child, hold: -1, pose: posed({ t: 66, A: [30, y, z], poleA: [0.4, -1, -0.4], hp: -7 }), walk: { time: time, speed: speed, step: 58, from: 0.2 } }
    ];
  }
  var chat = {
    gran: [[0, 4.6, 0.5, 0, 0.6, { hp: 12 }], [0, 9.2, 1.2, 2.2, 1.3, { A: [10, 34, 20], openA: 1 }, { A: [3, 4, 2], talk: 1 }]],
    friend: [[0, 2.2, 1.2, 3.2, 1.3, { hy: 26 }], [0, 8.6, 1.2, 3.6, 1.3, { hy: -44 }]],
    tall: [[0, 1.8, 1.3, 3, 1.4, { A: [-6, 44, 46], openA: 1 }, { A: [3, 4, 2], talk: 1 }], [0, 10.4, 0.5, 0, 0.6, { hp: 12 }]]
  };
  var wideSize = 0.255, slimSize = 0.2;
  var streetWide = [
    { x: 470, y: 263, who: dressed(town.man, wideSize), pose: posed({ t: 70 }), walk: { time: 7, speed: 32, from: 0.1 } },
    { x: 690, y: 259, who: dressed(town.her, wideSize * 0.95), pose: posed({ t: 60, hy: -14 }), walk: { time: 6, speed: 30, from: 0.3 } },
    { x: 722, y: 266, who: dressed(town.him, wideSize), pose: posed({ t: 66, hy: 6 }), walk: { time: 6, speed: 30, from: 0.75 } }
  ].concat(pair(882, 260, 903, 267, dressed(town.mom, wideSize * 0.96), dressed(town.kid, wideSize * 0.64), 5, 28), [
    { x: 1262, y: 262, who: dressed(town.gran, wideSize * 0.93), pose: posed({ t: 52, A: [14, 186, 30], B: [-14, 188, 30] }), lines: chat.gran },
    { x: 1310, y: 256, who: dressed(town.friend, wideSize * 0.95), pose: posed({ t: -4, hy: 8 }), lines: chat.friend },
    { x: 1360, y: 264, who: dressed(town.tall, wideSize * 1.03), pose: posed({ t: -56 }), lines: chat.tall }
  ]);
  var streetSlim = pair(166, 158, 183, 162, dressed(town.mom, slimSize * 0.96), dressed(town.kid, slimSize * 0.64), 5, 21).concat([
    { x: 296, y: 159, who: dressed(town.gran, slimSize * 0.93), pose: posed({ t: 52, A: [14, 186, 30], B: [-14, 188, 30] }), lines: chat.gran },
    { x: 336, y: 161, who: dressed(town.tall, slimSize * 1.03), pose: posed({ t: -56 }), lines: chat.tall }
  ]);
  function Scene(el, people, busy, look, length, rounds) {
    var all = $(".member", el).map(function (g) { return { g: g, i: +g.dataset.i, paths: $(":scope > g > path", g), now: [], rest: false }; }), frame = 0;
    function draw(at) {
      all.forEach(function (m) {
        var on = busy(m.i, at);
        if (!on && m.rest) return;
        m.rest = !on;
        var q = look(m.i, at), b = folk(people[m.i].who, q.pose);
        if (q.x !== undefined) m.g.setAttribute("transform", "translate(" + q.x.toFixed(1) + " " + people[m.i].y + ")");
        b.back.concat(b.front).forEach(function (a, n) { if (m.now[n] !== a[0]) { m.now[n] = a[0]; m.paths[n].setAttribute("d", a[0]); } });
      });
    }
    this.play = function () {
      cancelAnimationFrame(frame);
      if (!el.getClientRects().length) return;
      var begin = performance.now();
      all.forEach(function (m) { m.rest = false; });
      (function step() {
        var s = (performance.now() - begin) / 1000;
        if (s >= length * rounds) { draw(rounds > 1 ? 0 : length); return; }
        draw(s % length);
        frame = requestAnimationFrame(step);
      })();
    };
    this.stop = function () { cancelAnimationFrame(frame); all.forEach(function (m) { m.rest = false; }); draw(0); };
  }
  function within(l, at) { return at > l[1] && at < l[1] + l[2] + l[3] + l[4]; }
  function talking(el, people, lines, length, rounds) {
    return new Scene(el, people, function (i, at) { return lines.some(function (l) { return l[0] === i && within(l, at); }); }, function (i, at) { return { pose: moment(i, people[i].pose, lines, at) }; }, length, rounds);
  }
  function walking(el, people) {
    return new Scene(el, people, function (i, at) { var w = people[i]; return w.walk ? at < w.walk.time : (w.lines || []).some(function (l) { return within(l, at); }); }, function (i, at) { return steps(people[i], at); }, 14.5, 1);
  }
  var sit = one(".sit"), tele = one(".tele"), row = one(".street-row"),
    scenes = [[sit, [talking(sit, cast, talkLines, talkLength, 3)]], [tele, [talking(tele, caller, callLines, callLength, 1)]], [row, [walking(one(".street-wide", row), streetWide), walking(one(".street-slim", row), streetSlim)]]];
  function each(el, what) { if (!still) scenes.forEach(function (s) { if (s[0] === el) s[1].forEach(function (x) { x[what](); }); }); }
  function arrived(el) { each(el, "play"); }
  function left(el) { each(el, "stop"); }
  each(row, "stop");

  var choices = one(".choices"), tbs = $(".tb", choices), box = one("#people"), people = $(".people>li", box);
  var found = one(".found"), filter = "all", sizing = 0;
  var shown = function (el) { return !!el.offsetParent; };
  function sort() {
    var n = 0;
    people.forEach(function (p) {
      p.hidden = !(filter === "all" || p.dataset.g.split(" ").indexOf(filter) > -1);
      if (!p.hidden) p.classList.toggle("low", n++ % 2 > 0);
    });
    found.textContent = filter === "all" ? "Showing all " + n + " people." : "Showing " + n + " people for " + filter + ".";
  }
  sort();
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
        if (!shown(p)) {
          if (!a) return;
          var g = p.cloneNode(true);
          g.hidden = false;
          g.classList.add("gone");
          g.setAttribute("aria-hidden", "true");
          g.inert = true;
          g.style.cssText = "left:" + (a.left - home.left) + "px;top:" + (a.top - home.top) + "px;width:" + a.width + "px;margin:0;list-style:none";
          box.appendChild(g);
          g.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.94)" }], { duration: 240, easing: "ease-out", fill: "forwards" }).onfinish = function () { g.remove(); };
          return;
        }
        b = p.getBoundingClientRect();
        if (a) {
          if (Math.abs(a.left - b.left) > 1 || Math.abs(a.top - b.top) > 1)
            p.animate([{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px)" }, { transform: "none" }], { duration: 640, easing: "cubic-bezier(.62,0,.18,1)" });
        } else p.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], { duration: 640, delay: 90 * c++, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" });
      });
      if (from !== to) {
        box.style.height = from + "px";
        void box.offsetHeight;
        box.style.transition = "height .62s cubic-bezier(.62,0,.18,1)";
        box.style.height = to + "px";
        sizing = setTimeout(function () { box.style.height = box.style.transition = ""; }, 660);
      }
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
      tbs.forEach(function (o) { o.setAttribute("aria-pressed", o === b); });
      put(b);
      rearrange(sort);
    });
  });

  var dlg = one("#bio"), opener = null;
  people.forEach(function (p) {
    one(".p-open", p).addEventListener("click", function () {
      var img = new Image(), src = one("img", p);
      opener = this;
      one("#bio-name").textContent = one(".p-name", p).textContent;
      one(".bio-cred", dlg).textContent = one(".p-cred", p).textContent;
      img.src = src.getAttribute("src");
      img.alt = "";
      one(".bio-photo", dlg).replaceChildren(img);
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

  (function (els) {
    var asked = false, rest = 0;
    function look(stopped) {
      asked = false;
      var high = innerHeight, bottom = window.scrollY + high >= root.scrollHeight - 4;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect(), seen = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || seen <= 0) return;
        if (seen / Math.min(r.height, high * 0.8) >= (stopped ? 0.15 : innerWidth <= 760 ? 0.25 : 0.42) || bottom) { el.classList.add("in"); arrived(el); }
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
        if (still || e.isIntersecting || !r.height || !e.target.classList.contains("in")) return;
        if (r.top >= innerHeight || (r.bottom <= 0 && e.target.hasAttribute("data-both"))) { e.target.classList.remove("in"); left(e.target); }
      });
    }, { rootMargin: "40px 0px 40px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".copy"));
})();
