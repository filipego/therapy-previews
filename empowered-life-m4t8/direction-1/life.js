(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.IntersectionObserver) return;
  var NS = "http://www.w3.org/2000/svg", PI = Math.PI, RAD = PI / 180, sin = Math.sin, cos = Math.cos;
  function n1(v) { return Math.round(v * 10) / 10; }
  function n2(v) { return Math.round(v * 100) / 100; }
  function pt(p) { return n1(p[0]) + " " + n1(p[1]); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function mid(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; }
  function far(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  function hold(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrap(v, n) { return ((v % n) + n) % n; }
  function soft(t) { t = hold(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
  function turned(p, o, deg) { var c = cos(deg * RAD), s = sin(deg * RAD), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c]; }
  function visit(t, up, stay, down) { return t < 0 ? 0 : t < up ? soft(t / up) : t < up + stay ? 1 : 1 - soft((t - up - stay) / down); }
  function set(el, k, v) { if (el["_" + k] !== v) { el["_" + k] = v; el.setAttribute(k, v); } }

  function limb(P, w, r, cap0, cap1) {
    var c = [P[0]], i, k, L = [0], J = [0], A = [], B = [];
    for (i = 1; i < P.length - 1; i++) {
      var a = P[i - 1], b = P[i], e = P[i + 1], da = far(a, b) || 1, de = far(b, e) || 1;
      var p = mid(b, a, Math.min(r, da * 0.45) / da), q = mid(b, e, Math.min(r, de * 0.45) / de);
      for (k = 0; k <= 14; k++) c.push(mid(mid(p, b, k / 14), mid(b, q, k / 14), k / 14));
    }
    c.push(P[P.length - 1]);
    for (i = 1; i < c.length; i++) L.push(L[i - 1] + far(c[i - 1], c[i]));
    for (i = 1; i < P.length; i++) J.push(J[i - 1] + far(P[i - 1], P[i]));
    function wide(l) {
      l = l / L[L.length - 1] * J[J.length - 1];
      for (var i = 1; i < J.length; i++) if (l <= J[i] + 1e-6) return w[i - 1] + (w[i] - w[i - 1]) * (l - J[i - 1]) / (J[i] - J[i - 1]);
      return w[w.length - 1];
    }
    for (i = 0; i < c.length; i++) {
      var q0 = c[Math.max(0, i - 1)], q1 = c[Math.min(c.length - 1, i + 1)], d = far(q0, q1) || 1, h = wide(L[i]) / 2;
      var nx = -(q1[1] - q0[1]) / d * h, ny = (q1[0] - q0[0]) / d * h;
      A.push([c[i][0] + nx, c[i][1] + ny]);
      B.push([c[i][0] - nx, c[i][1] - ny]);
    }
    var last = B.length - 1, h1 = n1(wide(L[L.length - 1]) / 2), h0 = n1(wide(0) / 2);
    var s = "M" + A.map(pt).join("L") + (cap1 ? "A" + h1 + " " + h1 + " 0 0 0 " : "L") + pt(B[last]) + "L" + B.slice(0, last).reverse().map(pt).join(" ") + (cap0 ? "A" + h0 + " " + h0 + " 0 0 0 " + pt(A[0]) : "") + "Z";
    return { d: s, A: A, B: B };
  }
  function bend(s, w, l1, l2, way) {
    var d = hold(far(s, w), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.5), a = Math.atan2(w[1] - s[1], w[0] - s[0]);
    var c = Math.acos(hold((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    var e = [s[0] + l1 * cos(a + way * c), s[1] + l1 * sin(a + way * c)], b = Math.atan2(w[1] - e[1], w[0] - e[0]);
    return [e, [e[0] + l2 * cos(b), e[1] + l2 * sin(b)], b / RAD];
  }
  function clean(L) {
    var n = L.length, i, j;
    for (i = 0; i < n - 3; i++) for (j = n - 2; j > i + 1; j--) {
      var a = L[i], b = L[i + 1], c = L[j], e = L[j + 1], D = (b[0] - a[0]) * (e[1] - c[1]) - (b[1] - a[1]) * (e[0] - c[0]);
      if (Math.abs(D) < 1e-9) continue;
      var t = ((c[0] - a[0]) * (e[1] - c[1]) - (c[1] - a[1]) * (e[0] - c[0])) / D, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / D;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return L.slice(0, i + 1).concat([mid(a, b, t)], L.slice(j + 1));
    }
    return L;
  }
  function side(L, from) {
    var all = 0, go = 0, out = [], i, d;
    for (i = 1; i < L.length; i++) all += far(L[i - 1], L[i]);
    for (i = 1; i < L.length; i++) {
      d = far(L[i - 1], L[i]);
      if (go + d >= from * all) {
        if (!out.length) out.push(mid(L[i - 1], L[i], Math.max(0, (from * all - go) / (d || 1))));
        out.push(L[i]);
      }
      go += d;
    }
    return out;
  }
  function line(L) { return "M" + L.map(pt).join("L"); }

  function Arm(g) {
    var v = g.getAttribute("data-a").split(",").map(Number), kids = g.children, hand = kids[0], short = v[3] < 1, at = 1;
    var skin = short ? kids[at++] : null, main = kids[at++], s1 = kids[at++], s2 = kids[at];
    var S = [v[0], v[1]], w = [v[4], v[5], v[6]], t = (v[3] - 0.5) * 2, fing = null, palm, thumb, seams;
    function flex(o) {
      if (!fing) {
        var ink = hand.querySelector("path").getAttribute("stroke") || "#000", el = function (a) { var p = document.createElementNS(NS, "path"); for (var k in a) p.setAttribute(k, a[k]); hand.appendChild(p); return p; };
        hand.textContent = "";
        fing = [0, 1, 2, 3].map(function () { return el({ fill: "none", stroke: ink, "stroke-width": 5.8, "stroke-linecap": "round" }); });
        palm = el({ fill: ink });
        thumb = el({ fill: "none", stroke: ink, "stroke-width": 7, "stroke-linecap": "round" });
        seams = el({ fill: "none", stroke: "#000", "stroke-opacity": 0.14, "stroke-width": 1.1, "stroke-linecap": "round", d: "M21 -4.2H32M21.5 .1H34M21 4.2H32" });
      }
      var R = [[-6.3, 1, 17], [-2.1, 0, 21], [2.2, 0, 20.5], [6.2, -2, 16]], O = [[-5.8, -9, 20], [-1.8, -3, 23], [2.4, 3, 22], [6.2, 10, 18]];
      fing.forEach(function (p, i) {
        var y = mix(R[i][0], O[i][0], o), a = mix(R[i][1], O[i][1], o) * RAD, l = mix(R[i][2], O[i][2], o), x = mix(18, 17, o);
        set(p, "d", "M" + n1(x) + " " + n1(y) + "Q" + n1(x + l * 0.57) + " " + n1(y + l * 0.55 * sin(a) + mix(-1.4, 1.2, o)) + " " + n1(x + l * cos(a)) + " " + n1(y + l * sin(a) + mix(1.5, -1.5, o)));
      });
      set(palm, "d", "M-9 -8.5C2 " + n1(mix(-10, -9.5, o)) + " 13 -10.2 " + n1(mix(20, 19, o)) + " -8.5C" + n1(mix(24, 23, o)) + " -4 " + n1(mix(24, 23, o)) + " 4.5 " + n1(mix(20, 19, o)) + " 8.7C10 11 0 10.2 -9 8.5Z");
      set(thumb, "d", "M5 " + n1(mix(6, -5.5, o)) + "C10.5 " + n1(mix(12, -13, o)) + " 14.5 " + n1(mix(13, -15, o)) + " " + n1(mix(22, 19, o)) + " " + n1(mix(12, -17, o)));
      set(seams, "opacity", n1(Math.max(0, 1 - o * 2)));
    }
    return function (W, ha, o, upper) {
      var b = bend(S, W, upper || 112, 98, v[2]), e = b[0], wr = b[1], P = [S, e, wr], ww = w;
      if (o !== undefined) flex(o);
      if (short) {
        set(skin, "d", limb(P, [w[0] - 9, w[1] - 9, 21], 20, true, true).d);
        var cut = t > 0 ? mid(e, wr, Math.max(0.02, t)) : mid(S, e, v[3] * 2);
        P = t > 0 ? [S, e, cut] : [S, cut];
        ww = t > 0 ? [w[0], w[1], w[1] + (w[2] - w[1]) * t + 3] : [w[0], w[0] + (w[1] - w[0]) * v[3] * 2 + 3];
      }
      set(hand, "transform", "translate(" + n1(wr[0] + 6 * cos(ha * RAD)) + " " + n1(wr[1] + 6 * sin(ha * RAD)) + ") rotate(" + n1(ha) + ")" + (v[7] !== 1 ? " scale(" + v[7] + ")" : ""));
      var m = limb(P, ww, 20, true, !short);
      set(main, "d", m.d);
      if (s1) { set(s1, "d", line(side(clean(m.A), 0.17))); set(s2, "d", line(side(clean(m.B), 0.17))); }
      return wr;
    };
  }
  function Head(g) {
    var v = g.getAttribute("data-h").split(",").map(Number), lips = g.querySelector(".mo"), rest = lips.getAttribute("d"), ink = lips.getAttribute("stroke"), was = 0;
    return function (nod, say) {
      set(g, "transform", "translate(" + v[0] + " " + v[1] + ") scale(" + v[2] + ") rotate(" + n2(v[3] + nod) + " 0 -20)");
      say = !say || say < 0.06 ? 0 : say;
      if (!say && !was) return;
      lips.setAttribute("d", say ? "M38 -24.8Q32 -23 27.5 -24.8Q32 " + n1(-21 + say * 5) + " " + n1(38 - say * 0.8) + " " + n1(-24 + say * 3.2) + "Z" : rest);
      lips.setAttribute("fill", say ? ink : "none");
      was = say;
    };
  }
  function Lean(g) {
    var u = Array.prototype.filter.call(g.querySelectorAll(".ub"), function (n) { return n.closest(".p,.w") === g; });
    return function (deg) { u.forEach(function (n) { set(n, "transform", "rotate(" + n2(deg) + ")"); }); };
  }
  function pose(K, t) {
    if (t <= K[0][0]) return K[0].slice(1);
    for (var i = 1; i < K.length; i++) if (t < K[i][0]) {
      var u = soft((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])), a = K[i - 1], b = K[i];
      return a.slice(1).map(function (v, j) { return mix(v, b[j + 1], u); });
    }
    return K[K.length - 1].slice(1);
  }
  function nods(L, t) { var s = 0; L.forEach(function (n) { var u = (t - n[0]) / n[1]; if (u > 0 && u < 1) s += n[2] * Math.pow(sin(PI * u), 2); }); return s; }
  function talk(L, t) {
    var s = 0;
    L.forEach(function (k) {
      if (t < k[0] || t > k[1]) return;
      s = Math.min(1, (t - k[0]) * 4, (k[1] - t) * 4) * Math.max(0, sin(t * 13.1) * 0.62 + sin(t * 21.7 + 1) * 0.38);
    });
    return s;
  }

  var FEET = 372, ON = 0.6, TOE = 40, HEEL = -14;
  function Walker(g, gait) {
    var at = g.getAttribute("data-at").split(",").map(Number), x0 = at[0], y0 = at[1], k = at[2], dir = at[3], W = g.getAttribute("data-way").split(",").map(Number), q = function (s) { return g.querySelector(s); };
    var body = q(".wb"), arms = [q(".an"), q(".af")], S = arms.map(function (a) { return a.getAttribute("data-a").split(",").map(Number); }), head = Head(q(".kh")), lean = Lean(g), legs = [q(".ln"), q(".lf")], bag = q(".bg"), tail = q(".tl");
    var lw = legs[0].getAttribute("data-l").split(",").map(Number), D = gait.stride, a = D * 0.235;
    arms = arms.map(Arm);
    function way(x) { var u = hold((x - W[0]) / W[1], 0, W.length - 3.001), i = Math.floor(u); return mix(W[2 + i], W[3 + i], u - i); }
    function foot(p, G) {
      var x = a - D * p, tilt, h;
      if (p < 0.1) { tilt = HEEL * (1 - soft(p / 0.1)); h = turned([-17, 21], [0, 0], tilt); return [x - 17 - h[0], G - h[1], tilt]; }
      if (p < 0.34) return [x, G - 21, 0];
      tilt = TOE * Math.pow((p - 0.34) / (ON - 0.34), 1.6); h = turned([40, 21], [0, 0], tilt);
      return [x + 40 - h[0], G - h[1], tilt];
    }
    function leg(el, p, G, X) {
      var o;
      p -= Math.floor(p);
      if (p < ON) o = foot(p, G);
      else {
        var u = (p - ON) / (1 - ON), s = foot(ON - 1e-6, G), e = foot(0, G), m0 = -D * 0.12, m1 = -D * (1 - ON) * 0.55, u2 = u * u, u3 = u2 * u;
        o = [(2 * u3 - 3 * u2 + 1) * s[0] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * e[0] + (u3 - u2) * m1,
          mix(s[1], e[1], soft(u)) - 22 * Math.pow(sin(PI * u), 1.2),
          u < 0.2 ? mix(TOE, TOE + 8, soft(u / 0.2)) : u < 0.85 ? mix(TOE + 8, HEEL - 1, soft((u - 0.2) / 0.65)) : mix(HEEL - 1, HEEL, (u - 0.85) / 0.15)];
      }
      o[1] += (way(X + dir * k * o[0]) - way(X)) / k;
      var A = turned([0, -8], [0, 0], o[2]), an = [o[0] + A[0], o[1] + A[1]], K = bend([0, 0], an, 176, 172, -1);
      set(el.children[0], "transform", "translate(" + n1(o[0]) + " " + n1(o[1]) + ") rotate(" + n1(o[2]) + ")");
      set(el.children[1], "d", limb([[0, 0], K[0], K[1]], lw, 54, true, false).d);
      return { shoe: o, reach: far([0, 0], an), part: p, gap: far(K[1], an) };
    }
    function hang(i, up, fore) {
      var s = S[i], e = [s[0] + 112 * sin(up * RAD), s[1] + 112 * cos(up * RAD)];
      arms[i]([e[0] + 98 * sin(fore * RAD), e[1] + 98 * cos(fore * RAD)], 90 - fore - 4);
    }
    return {
      speed: D * k / gait.beat, k: k, dir: dir, x0: x0, el: g,
      set: function (t, x, nod) {
        var f = t / gait.beat, w = 2 * PI * f, low = gait.low * (1 + cos(2 * w - 0.35)), c = cos(w), info;
        g.style.display = "";
        set(g, "transform", "translate(" + n2(x - x0) + " " + n2(way(x) - y0) + ")");
        set(body, "transform", "translate(" + x0 + " " + n2(y0 - (FEET - low) * k) + ") scale(" + dir * k + " " + k + ")");
        info = [leg(legs[0], f, FEET - low, x), leg(legs[1], f + 0.5, FEET - low, x)];
        lean(0.5 * sin(2 * w));
        if (bag) {
          var sway = -2.4 * cos(w - 0.5), h = turned([10, -14], [4, -206], sway);
          set(bag, "transform", "rotate(" + n2(sway) + " 4 -206)");
          arms[0](h, 62 + sway);
        } else hang(0, 2 - 17 * c, 22 - 26 * c);
        hang(1, 4 + 17 * c, 25 + 25 * c);
        if (tail) set(tail, "transform", "rotate(" + n2(5 * sin(2 * w - 1.1)) + " -40 -72)");
        head(0.9 * sin(2 * w + 0.6) + (nod || 0), 0);
        return info;
      },
      hide: function () { g.style.display = "none"; }
    };
  }
  var GAIT = { man: { stride: 320, beat: 1.46, low: 3.5 }, woman: { stride: 300, beat: 1.38, low: 3.2 } };

  function Leaves(svg) {
    var all = Array.prototype.map.call(svg.querySelectorAll(".cr"), function (g, i) { return { g: g, v: g.getAttribute("data-c").split(",").map(Number), i: i }; });
    return function (t, answer) {
      all.forEach(function (c) {
        var a = answer ? answer(c.v) : 0, p = c.i * 1.7, size = Math.abs(c.v[3]) / 400;
        var turn = 0.55 * sin(t * 0.9 + p) + 0.3 * sin(t * 1.7 + p * 1.3) + a * 1.7 * sin(t * 6.4 + p);
        var x = size * (1.8 * sin(t * 0.8 + p * 0.4) + a * 2.2 * sin(t * 5.2 + p)), y = -a * 5 * size;
        set(c.g, "transform", "translate(" + n2(x) + " " + n2(y) + ") rotate(" + n2(turn) + " " + c.v[0] + " " + c.v[1] + ")");
      });
    };
  }
  var Crew = (function () {
    var INK = "#2b2320";
    function P(d, fill, more) { var a = { d: d, fill: fill }; for (var k in more) a[k] = more[k]; return ["path", a]; }
    function L(d, ink, w, more) { var a = { d: d, fill: "none", stroke: ink, "stroke-width": n1(w), "stroke-linecap": "round", "stroke-linejoin": "round" }; for (var k in more) a[k] = more[k]; return ["path", a]; }
    function G(tr, kids) { return ["g", tr ? { transform: tr } : {}, kids]; }
    function D() { var s = ""; Array.prototype.forEach.call(arguments, function (v) { s += typeof v === "string" ? v : n1(v[0]) + " " + n1(v[1]) + " "; }); return s; }
    function bones(A, B, E, w, cap, r) {
      var a = Math.abs(((Math.atan2(A[1] - B[1], A[0] - B[0]) - Math.atan2(E[1] - B[1], E[0] - B[0])) / RAD + 540) % 360 - 180);
      return a > 80 ? limb([A, B, E], w, r, true, cap).d : limb([A, B], [w[0], w[1]], 1, true, true).d + limb([B, E], [w[1], w[2]], 1, true, cap).d;
    }
    function rot(d, x, y) { return "rotate(" + n2(d) + " " + n1(x || 0) + " " + n1(y || 0) + ")"; }
    function sh(v) { return n2(hold(v * 2 - 1, 0, 1)); }

    function hand(q, C) {
      var c = q.c, open = [[-7.4, -9, 21], [-2.5, -3, 25], [2.5, 3, 24], [7.0, 9, 19]], shut = [-11.2, -3.8, 3.7, 10.8], k = [], i, y, a, l, x, s = q.th;
      function thumb() {
        var T = [[1, 6 * s], [mix(8, 5, c), mix(14, 15, c) * s], [mix(15, q.bk ? 14 : 15, c), mix(17, q.bk ? 18 : 15, c) * s], [mix(24, q.bk ? 22 : 17.5, c), mix(17, q.bk ? 13 : -3.5, c) * s]];
        k.push(L(D("M", T[0], "C", T[1], T[2], T[3]), C.skd, 11.8, { opacity: q.tl && !q.bk ? sh(c) : 0 }));
        k.push(L(D("M", T[0], "C", T[1], T[2], T[3]), C.sk, mix(7.4, 8.8, c), { opacity: q.tl ? 1 : 0 }));
      }
      if (q.bk) thumb();
      for (i = 0; i < 4; i++) {
        y = mix(open[i][0], shut[i], c); a = open[i][1] * (1 - c) * RAD; l = mix(open[i][2], i === 3 ? 8 : i === 0 ? 9.5 : 11, c); x = mix(16, 15, c);
        k.push(L(D("M", [x, y], "Q", [x + l * .55, y + l * .55 * sin(a) + (1 - c) * 1.2], [x + l * cos(a), y + l * sin(a) + (1 - c) * 2.4]), C.sk, mix(6.5, 9, c)));
      }
      k.push(P(D("M", [-9, -9.5], "C", [2, -11], [10, mix(-11, -15, c)], [19, mix(-10, -14.5, c)], "C", [23, -5], [23, 5], [19, mix(10, 14, c)], "C", [10, mix(11, 14.5, c)], [2, 11], [-9, 9.5], "Z"), C.sk));
      k.push(L(q.bk ? "M20 -7.500L28 -7.300M20 0H30M20 7.300L28 7.100" : "M15 -7.6L28 -7.4M14.500 0H30M15 7.400L28 7.200", C.skd, 1.7, { opacity: sh(c) }));
      if (!q.bk) { k.push(L("M12.500 -13C10.500 -11 10.500 -9 12.500 -7.600C10.500 -5 10.500 -2.500 12.500 0C10.500 2.500 10.500 5 12.500 7.400C11 9.500 11 11.500 13 13.500", C.skd, 1.7, { opacity: sh(c) })); thumb(); }
      return k;
    }
    function arm(q, C) {
      var S = q.S, E = q.E, W = q.W, m = C.aw || 1, d = Math.atan2(W[1] - E[1], W[0] - E[0]) / RAD + (q.h || 0), hs = (C.hand || 1), sl = C.sl, far1 = sl > 1 ? [S, E, mid(E, W, sl - 1)] : [S, mid(S, E, sl)];
      var at = [W[0] + 5 * cos(d * RAD), W[1] + 5 * sin(d * RAD)], sw = sl > 1 ? [50 * m, 41 * m, mix(41, 31, sl - 1) * m] : [50 * m, 43 * m], T = q.dark ? C.topd : C.top;
      return [G("translate(" + n1(at[0]) + " " + n1(at[1]) + ") " + rot(d) + " scale(" + n2(hs * (q.hs || 1)) + " " + n2(hs) + ")", hand(q, C)),
        P(bones(S, E, W, [33 * m, 30 * m, 20 * m], true, 26 * m), C.sk), P(sl > 1 ? bones(S, E, far1[2], sw, false, 26 * m) : limb(far1, sw, 26 * m, true, false).d, T)];
    }
    var SIDE = [[-11, -7], [-15, 2], [-19, 14], [-19, 25], [46, 25], [48, 16], [34, 9], [22, 4], [15, 0], [11, -8], [6, 2], [-5, 3]], FRONT = [[-11, -7], [-13, 2], [-16, 14], [-16, 25], [16, 25], [17, 14], [14, 4], [13, 1], [12, -3], [11, -7], [5, 4], [-5, 4]];
    function lowest(r, s) { var m = -99, a = Math.abs(s), e = s < 0 ? -1 : 1; [[mix(-16, -19 * e, a), 30], [mix(16, 45 * e, a), 30], [mix(17, 48 * e, a), 22]].forEach(function (p) { m = Math.max(m, turned(p, [0, 0], r)[1]); }); return m; }
    function leg(H, q, C) {
      var fs = C.fs || 1, gr = -lowest(q.r, q.s) * fs, ay = mix(q.y, gr, q.g), a = Math.abs(q.s), e = q.s < 0 ? -1 : 1, S = SIDE.map(function (p, i) { return [mix(FRONT[i][0] * e, p[0] * e, a), mix(FRONT[i][1], p[1], a)]; });
      var x0 = mix(-17 * e, -20 * e, a), x1 = mix(17 * e, 47 * e, a), u = e, ink = C.pants ? (q.dark ? C.pantsd : C.pants) : (q.dark ? C.skl || C.skd : C.sk), w = C.pants ? [62 * C.lw, 46 * C.lw, 30 * C.lw] : [54, 37, 20], A = [q.x, ay], K = q.K;
      return [G("translate(" + n1(q.x) + " " + n1(ay) + ") " + rot(q.r) + " scale(" + n2(fs) + ")", [
          P("M-10.500 -9H10.500L12 6H-12Z", C.sk),
          P(D("M", S[0], "C", S[1], S[2], S[3], "L", S[4], "C", S[5], S[6], S[7], "C", S[8], S[8], S[9], "C", S[10], S[11], S[0], "Z"), C.shoe),
          P(D("M", [x0, 24], "L", [x1, 24], "C", [x1 + 2 * e * a, 28], [x1 - e * a, 30], [x1 - 4 * u, 30], "L", [x0 + 3 * u, 30], "C", [x0, 30], [x0 - e * a, 28], [x0, 24], "Z"), C.sole)]),
        P(bones(H, K, C.pants ? mid(K, A, .96) : A, w, !C.pants, C.pants ? 22 : 34), ink)];
    }
    function skirt(q, C) {
      var h = 100 + q.fl, y = -166 - q.li, l = [-h + q.sw, y - q.ll], r = [h + q.sw, y - q.lr], X = function (u) { return mix(l[0], r[0], u); }, Y = function (u) { return mix(l[1], r[1], u) + 20 * sin(PI * u); };
      var d = D("M", [-50, -434], "C", [-62, -396], [mix(-72, l[0], .55), mix(-350, l[1], .5)], l,
        "C", [X(.09), Y(.09) + 7], [X(.17), Y(.17) + 3], [X(.27), Y(.27)], "C", [X(.36), Y(.36) - 3], [X(.44), Y(.44) + 7], [X(.54), Y(.54) + 1], "C", [X(.62), Y(.62) - 4], [X(.72), Y(.72) + 7], [X(.79), Y(.79)], "C", [X(.87), Y(.87) - 3], [X(.94), Y(.94) + 4], r,
        "C", [mix(72, r[0], .55), mix(-350, r[1], .5)], [62, -396], [50, -434], "Z");
      function fold(x, u, b) { return D("M", [x, -406], "C", [mix(x, X(u), .3) - b, -340], [mix(x, X(u), .75) - b, mix(-406, Y(u), .62)], [X(u), Y(u) - 5]); }
      return [P(d, C.top), L(fold(-33, .25, 5) + fold(-9, .47, 3) + fold(17, .66, -3) + fold(37, .84, -5), C.topd, 2.4)];
    }
    function sideFace(q, C) {
      var o = q.o, j = 5 * o, k = [], sq = q.sq >= .5, big = C.eye || 1, n = C.kid ? 3.5 : 0, u = q.ly || 0, on = o > .04 ? 1 : 0;
      k.push(P(D("M", [-6, -694], "C", [16, -700], [33 + n * .4, -690], [35 + n * .3, -666], "C", [35.4, -660], [34, -656], [35.5 - n * .3, -650], "C", [38 - n, -643], [43 - n, -638 - n * .4], [44.5 - n, -633.5 - n * .3], "C", [45 - n, -629], [41 - n * .6, -627.5], [37.5, -626.5], "C", [37, -624], [40, -621.5], [39.5, -618.5], "L", [mix(37, 33, o), mix(-615.5, -612, o)], "L", [mix(38.5, 37, o), mix(-611, -603 + 2 * o, o)], "C", [37.5, -604 + j], [38, -598 + j], [33.5, -593 + j], "C", [27, -585 + j], [12, -586 + j * .8], [0, -596 + j * .3], "L", [-22, -606], "L", [-30, -660], "Z"), C.sk));
      k.push(["ellipse", { cx: 17, cy: n1(-627 - 3 * o), rx: 8.5, ry: 6.5, fill: C.blush, opacity: n2(.38 + .16 * o) }]);
      k.push(q.calm ? L("M16 -647Q23.500 -639 31.500 -645.500M18 -643L15 -640.500M22.500 -641.500L21 -638", INK, 2.6) : sq ? L("M16.500 -642.500Q23.500 -653 30 -643.500", INK, 3.6) : L(D("M", [18, -649 - (big - 1) * 12], "Q", [25, -655.5 - (big - 1) * 14], [31, -650 - (big - 1) * 10]), INK, 2));
      k.push(["ellipse", { cx: 26.5, cy: n1(-645.5 - 1.5 * u), rx: n1(3.2 * big), ry: n1(5 * big), fill: INK, opacity: sq || q.calm ? 0 : 1 }]);
      k.push(["circle", { cx: 27.6, cy: n1(-647.8 - 1.5 * u), r: 1.2, fill: "#fff", opacity: sq || q.calm ? 0 : .9 }]);
      k.push(L(D("M", [15.5, -660 - 4 * q.br], "Q", [23, -667.5 - 5 * q.br], [31.5, -662.5 - 4 * q.br]), C.brow || C.hair, 3));
      k.push(P(D("M", [39.4, -619], "Q", [29, -616.5], [18.5, -623], "C", [19.5, -612], [26, mix(-613, -601, o)], [mix(38, 36.4, o), mix(-614, -602.5, o)], "L", [34.5, -611], "Z"), "#7c2f2b", { opacity: on }));
      k.push(P(D("M", [38.8, -618.8], "Q", [29, -616.3], [19.4, -622], "C", [22, -616.5], [29, -611.5], [37, -612.8], "Z"), "#fffaf4", { opacity: on }));
      k.push(L("M38.500 -616.500Q30 -613.500 22 -620", C.lip, 2.6, { opacity: q.oh > .3 ? 0 : 1 - on }));
      if (q.oh !== undefined) k.push(["ellipse", { cx: 36.5, cy: -613.5, rx: n1(3 + 2.4 * q.oh), ry: n1(2 + 4 * q.oh), fill: "#7c2f2b", stroke: C.lip, "stroke-width": 2.4, opacity: q.oh > .3 ? 1 : 0 }]);
      return k;
    }
    function sideEar(C) { return [["ellipse", { cx: -7, cy: -637, rx: 7, ry: 10, fill: C.sk }], L("M-9.500 -642C-4.500 -644.500 -3 -638 -6.500 -633.500", C.skd, 2)]; }
    function cap(C) { return P("M33.500 -680C28 -709 -4 -721 -28 -709C-55 -695 -60 -660 -52 -634C-50 -622 -43 -613 -31 -609L-15 -613C-13 -618 -14 -626 -14 -634C-13 -648 -2 -650 3 -659C9 -670 22 -674 33.500 -680Z", C.hair); }
    var SIDEHAIR = {
      bun: function (q, C) { return { back: [["ellipse", { cx: -60, cy: -628, rx: 22, ry: 20, fill: C.hair }]], fall: [], front: sideFace(q, C).concat([cap(C)], sideEar(C), [L("M22 -688C4 -706 -26 -704 -44 -676M-26 -662C-38 -652 -48 -642 -56 -632M-68 -636C-74 -626 -66 -614 -56 -616", C.hair2, 2.6)]) }; },
      short: function (q, C) {
        var k = sideFace(q, C).concat([P(C.crop ? "M35 -678C33 -699 10 -711 -15 -707C-41 -702 -51 -681 -49 -654C-48 -640 -46 -631 -41 -622L-28 -617C-22 -624 -16 -632 -14 -642C-13 -652 -6 -656 -1 -656L1 -646L6 -647L7 -662C14 -671 25 -673 35 -678Z" : "M35 -677C32 -706 6 -721 -20 -714C-48 -707 -59 -682 -55 -652C-54 -638 -50 -628 -44 -620L-27 -615C-22 -622 -16 -630 -14 -642C-13 -652 -6 -654 -1 -654L1 -640L8 -641L9 -661C15 -670 25 -672 35 -677Z", C.hair)], sideEar(C));
        if (C.beard) k.push(P("M-1 -646L8 -645C8 -630 12 -619 21 -612C27 -607 33 -605 38 -606C41 -600 40 -590 33 -584C24 -578 8 -580 -2 -588C-11 -596 -13 -610 -12 -626Z", C.hair), P("M41 -622.500C35 -628 25 -627 18 -620.500C26 -621.500 33 -620 40 -618Z", C.hair));
        return { back: [], fall: [], front: k.concat([L(C.crop ? "M-34 -622C-40 -632 -43 -644 -43 -654" : "M24 -688C8 -704 -18 -706 -36 -690", C.hair2, 2.6)]) };
      },
      pony: function (q, C) { return { back: [P("M-40 -690C-66 -700 -92 -684 -98 -654C-103 -628 -96 -604 -106 -580C-88 -584 -72 -600 -68 -624C-64 -648 -56 -660 -42 -664Z", C.hair), L("M-56 -684C-78 -680 -86 -656 -85 -628", C.hair2, 2.6)], fall: [], front: sideFace(q, C).concat([cap(C)], sideEar(C), [L("M20 -688C2 -706 -24 -704 -42 -684", C.hair2, 2.6), ["ellipse", { cx: -47, cy: -679, rx: 7, ry: 11, fill: C.band }]]) }; },
      wavy: function (q, C) {
        var b = [[26, -694, 15], [8, -708, 18], [-14, -713, 18], [-35, -703, 18], [-49, -683, 17], [-54, -660, 14], [-48, -640, 13]].map(function (c) { return ["circle", { cx: c[0], cy: c[1], r: c[2], fill: C.hair }]; });
        return { back: [], fall: [], front: sideFace(q, C).concat(b, [P("M37 -684C28 -706 -4 -716 -28 -706C-52 -694 -58 -660 -50 -632L-28 -615C-22 -622 -16 -630 -14 -642C-13 -652 -6 -654 -1 -654L1 -641L8 -642L9 -661C16 -672 30 -670 37 -684Z", C.hair)], sideEar(C), [L("M26 -694C14 -706 0 -702 -6 -712M-10 -700C-24 -694 -30 -702 -40 -688M-34 -676C-44 -668 -42 -658 -50 -650", C.hair2, 2.6)]) };
      },
      curls: function (q, C) {
        var b = [[24, -692, 15], [12, -708, 17], [-8, -717, 18], [-29, -713, 18], [-47, -699, 18], [-57, -679, 17], [-58, -657, 16], [-51, -637, 15], [-39, -623, 13], [-20, -690, 26], [-34, -664, 24], [2, -690, 18]].map(function (c) { return ["circle", { cx: c[0], cy: c[1], r: c[2], fill: C.hair }]; });
        return { back: [], fall: [], front: sideFace(q, C).concat(b, [P("M30 -680L-30 -690L-44 -636L-28 -612C-20 -620 -15 -630 -14 -642C-10 -652 -2 -656 4 -662Z", C.hair)], sideEar(C), [L("M6 -704C0 -712 -10 -708 -10 -700M-30 -704C-38 -708 -44 -698 -38 -692M-44 -676C-52 -676 -54 -666 -47 -662M-22 -684C-30 -686 -32 -676 -26 -672M-40 -648C-47 -646 -46 -637 -40 -636", C.hair2, 2.4), ["circle", { cx: -7, cy: -624, r: 3.4, fill: C.band }]]) };
      },
      bunches: function (q, C) {
        function tail(x, y, t, l, ink) { var ux = -sin(t), uy = cos(t), nx = -uy, ny = ux, p = function (u, v) { return [x + ux * u + nx * v, y + uy * u + ny * v]; };
          return P(D("M", p(-2, 0), "C", p(8, 20), p(38, 24), p(l + 8, 4), "C", p(l - 2, 2), p(l - 6, -2), p(l - 2, -8), "C", p(40, -20), p(12, -18), p(-2, 0), "Z"), ink); }
        var t = mix(14, 112, q.f) * RAD;
        return { back: [tail(-40, -672, t + .22, 58, C.hair2)], fall: [], front: sideFace(q, C).concat([cap(C)], sideEar(C), [L("M20 -688C2 -706 -26 -704 -42 -680M-31 -664C-36 -640 -34 -622 -28 -608", C.hair2, 2.6), tail(-33, -664, t, 64, C.hair), ["circle", { cx: -33, cy: -664, r: 6.5, fill: C.band }]]) };
      },
      puff: function (q, C) {
        var j = q.f * 5, b = [[-42, -716, 20], [-22, -734, 25], [6, -726, 20], [-30, -712, 22], [-8, -716, 22], [-42, -734, 15], [-2, -742, 16]].map(function (c) { return ["circle", { cx: c[0], cy: n1(c[1] - j), r: c[2], fill: C.hair }]; });
        return { back: b, fall: [], front: sideFace(q, C).concat([cap(C)], sideEar(C), [L(D("M", [-44, -694 - j * .3], "Q", [-24, -712 - j * .3], [6, -711 - j * .3]), C.band, 7)]) };
      },
      bob: function (q, C) {
        var f = q.f * 13;
        return { back: [], fall: [], front: sideFace(q, C).concat([P(D("M", [34, -681], "C", [28, -711], [-4, -723], [-30, -710], "C", [-58, -695], [-66, -650], [-64 - f, -604 - f * .4], "C", [-64 - f, -596 - f * .4], [-63 - f, -590 - f * .5], [-60 - f, -584 - f * .5], "C", [-44 - f * .4, -575], [-20, -574], [-4, -581], "C", [2, -600], [-3, -630], [3, -652], "C", [9, -668], [23, -674], [34, -681], "Z"), C.hair), L("M20 -689C4 -707 -30 -706 -46 -672M-12 -662C-24 -642 -26 -616 -22 -592", C.hair2, 2.6)]) };
      },
      long: function (q, C) {
        var w = q.sw, u = q.f * 40;
        return { back: [], front: sideFace(q, C).concat([P("M34 -681C28 -711 -4 -723 -30 -710C-58 -695 -64 -650 -62 -604L-58 -574L-20 -576C-10 -590 -8 -606 -6 -624C-5 -644 -1 -650 3 -656C10 -669 22 -674 34 -681Z", C.hair), L("M20 -689C4 -707 -30 -706 -46 -672M-14 -660C-26 -642 -30 -616 -32 -584", C.hair2, 2.6)]),
          fall: [P(D("M", [-61, -612], "C", [-64, -580], [-68 + w * .4, -548 - u * .2], [-74 + w * .8, -516 - u * .5], "C", [-77 + w, -498 - u * .8], [-76 + w * 1.2, -482 - u], [-68 + w * 1.25, -472 - u * 1.1], "C", [-56 + w, -478 - u * .7], [-50 + w, -470 - u * .6], [-40 + w * .9, -466 - u * .5], "C", [-30 + w * .8, -474 - u * .4], [-36 + w * .7, -480 - u * .4], [-34 + w * .7, -492 - u * .4], "C", [-28 + w * .5, -520], [-20 + w * .2, -556], [-14, -596], "Z"), C.hair), L(D("M", [-34, -600], "C", [-36, -570], [-44 + w * .3, -545], [-48 + w * .7, -500 - u * .5]), C.hair2, 2.6)] };
      }
    };
    function sideTorso(H, N, C, b) {
      var len = far(H, N), a = Math.atan2(N[1] - H[1], N[0] - H[0]), d = C.dp, c = C.kid ? .84 : 1.06;
      if (C.coat) b = C.coat;
      function p(u, v) { if (u < .1 && C.flare) v *= C.flare; return [H[0] + cos(a) * u * len - sin(a) * v * d, H[1] + sin(a) * u * len + cos(a) * v * d]; }
      return P(D("M", p(1.05, -.5), "C", p(1.02, -.8), p(.95, -1.0), p(.82, -1.06), "C", p(.62, -1.12), p(.38, -.82), p(b, -.98), "C", p(b - .05, -.4), p(b - .05, .4), p(b, .94), "C", p(.36, .82), p(.5, c), p(.68, c), "C", p(.84, c), p(.95, .82), p(1.03, .46), "C", p(.99, .2), p(1.0, -.2), p(1.05, -.5), "Z"), C.shirt || C.top);
    }
    function reach(S, a1, a2, C) { var E = [S[0] + C.l1 * sin(a1 * RAD), S[1] + C.l1 * cos(a1 * RAD)]; return [E, [E[0] + C.l2 * sin(a2 * RAD), E[1] + C.l2 * cos(a2 * RAD)]]; }
    function hem(S, E, C, W) {
      var d = far(S, E), x = (E[0] - S[0]) / d, y = (E[1] - S[1]) / d, w = 20.5 * C.aw, e = Math.min(1, C.sl) * .94, o = C.fold ? .8 : 1, k = D("M", [S[0] + x * d * .42 + y * w, S[1] + y * d * .42 - x * w], "L", [S[0] + x * d * e * o + y * w * .93, S[1] + y * d * e * o - x * w * .93]);
      if (C.fold) { var l = far(E, W), u = (W[0] - E[0]) / l, v = (W[1] - E[1]) / l; if (x * u + y * v < 0) k = ""; var m = u > 0 ? 1 : -1, q = C.sl - 1; k += D("M", [E[0] + u * l * .16 - v * 18.5 * C.aw * m, E[1] + v * l * .16 + u * 18.5 * C.aw * m], "L", [E[0] + u * l * q * .97 - v * 15.2 * C.aw * m, E[1] + v * l * q * .97 + u * 15.2 * C.aw * m]) + D("M", [E[0] + u * l * .36 + v * 18 * C.aw * m, E[1] + v * l * .36 - u * 18 * C.aw * m], "L", [E[0] + u * l * q * .97 + v * 15.2 * C.aw * m, E[1] + v * l * q * .97 - u * 15.2 * C.aw * m]); }
      return L(k, C.topd, 2.2, { opacity: y > -.1 ? 1 : 0 });
    }
    function grip(S, T, C, k) {
      var a = C.l1, b = C.l2 * (k || 1), d = Math.min(far(S, T), a + b - .5), t = Math.atan2(T[0] - S[0], T[1] - S[1]), u = t - Math.acos(hold((a * a + d * d - b * b) / (2 * a * d), -1, 1)), E = [S[0] + a * sin(u), S[1] + a * cos(u)], f = far(E, T);
      return [E, [E[0] + (T[0] - E[0]) * b / f, E[1] + (T[1] - E[1]) * b / f]];
    }
    function sidePerson(p, C) {
      var a = Math.atan2(p.N[1] - p.H[1], p.N[0] - p.H[0]) + PI / 2, q = p.head, s = C.hs, HR = SIDEHAIR[C.dress ? "long" : C.style](q, C);
      function on(x, y) { return [p.N[0] + x * cos(a) - y * sin(a), p.N[1] + x * sin(a) + y * cos(a)]; }
      var J = on(3, -C.neck), T = "translate(" + n1(J[0] + q.x) + " " + n1(J[1] + q.y) + ") " + rot(q.r) + " scale(" + n2(s) + ") translate(2 592)";
      var Sn = on(-.18 * C.dp, 27 * C.aw - (p.un || 0)), Sf = on(.3 * C.dp, 22 * C.aw - (p.uf || 0)), hip = C.dress ? [p.H[0], p.H[1] + 36] : p.H, F = p.ft ? grip(Sf, p.ft(on), C, p.fk) : reach(Sf, p.fa[0], p.fa[1], C), Z = p.nt ? grip(Sn, p.nt(on), C, p.nk) : reach(Sn, p.na[0], p.na[1], C);
      function hd(v, S, R, dark, d) { return { S: S, E: R[0], W: R[1], c: v[2], th: v[4] || -1, tl: 1, h: d === undefined ? v[3] || 0 : d - Math.atan2(R[1][1] - R[0][1], R[1][0] - R[0][0]) / RAD, dark: dark, hs: v[5] || 1 }; }
      function L1(v, dark) { return { x: v[0], r: v[1], s: 1, K: [v[2], v[3]], y: C.fold ? v[4] || 0 : v[4], g: C.fold && v[4] === undefined ? 1 : C.fold ? 0 : v[5], dark: dark }; }
      var fl = leg([hip[0] + 4, hip[1]], L1(p.fl, 1), C), nl = leg(hip, L1(p.nl, 0), C), seat = C.dress ? [] : [P(limb([[hip[0] - 4, hip[1] - 4], [hip[0] + 4, hip[1]]], p.front ? [66 * C.lw, 64 * C.lw] : [52 * C.lw, 52 * C.lw], 1, true, true).d, C.pants)];
      var legs = G("", fl.concat(seat, nl)), body = [P(limb([on(0, 8), [J[0] + q.x - 1, J[1] + q.y - 14]], [40 * s, 35 * s], 1, true, false).d, C.skd), sideTorso(p.H, p.N, C, p.front ? .04 : -.12)];
      if (C.dress) { legs = G("", fl.concat(nl, [G("translate(" + n1(p.H[0]) + " " + n1(p.H[1] + 430) + ") scale(.74 1)", skirt(p.S, C))])); body.push(G("translate(" + n1(p.H[0]) + " " + n1(p.H[1] + 430) + ") " + rot(a / RAD * .5, 0, -430), [P("M-37 -438C-20 -431 18 -431 35 -438L36 -421C18 -413 -20 -413 -38 -421Z", C.topd)])); }
      else body.push(L(D("M", on(-15 * s, -9), "Q", on(2, 8), on(17 * s, -4)), C.trim, 5 * s));
      if (C.over) body = body.concat(C.over(on, C, p));
      var parts = [G(T, HR.back), G("", C.under ? C.under(on, C, p) : []), G("", arm(hd(p.fa, Sf, F, 1, p.fd), C))].concat(p.front ? [G("", body), legs] : [legs, G("", body)], [G(T, HR.fall), G(T, HR.front), G("", p.item || []), G("", arm(hd(p.na, Sn, Z, 0, p.nd), C)), hem(Sn, Z[0], C, Z[1])]);
      var e = turned([28.5 * s, -53.5 * s], [0, 0], q.r); p.eye = [J[0] + q.x + e[0], J[1] + q.y + e[1] - (p.up || 0)];
      return G("translate(0 " + n1(-(p.up || 0)) + ")", parts);
    }
    var CAST = {
      lead: { dress: 1, sk: "#dba57f", skd: "#c28a66", skl: "#d49d77", hair: "#40291f", hair2: "#5d3e2e", blush: "#e58f73", lip: "#a9513f", top: "#4f7db4", topd: "#3f6a9e", shoe: "#a4694a", sole: "#74482f", sl: 1.24, aw: 1, hand: 1, lw: 1, fs: 1, hs: 1, neck: 17, dp: 35, l1: 112, l2: 100 },
      little: { style: "bunches", kid: 1, sk: "#f4cdb0", skd: "#dfa98a", hair: "#e3b560", hair2: "#c9953f", brow: "#b98436", blush: "#ee9a86", lip: "#b9604f", band: "#4f7db4", eye: 1.16, top: "#e07f63", topd: "#c96a50", trim: "#f6d9c4", pants: "#5f7fa8", pantsd: "#527098", shoe: "#4f7db4", sole: "#f7f3ea", sl: .62, aw: .8, hand: .8, lw: .76, fs: .82, hs: .92, neck: 13, dp: 29, l1: 66, l2: 66 },
      girl: { style: "puff", kid: 1, sk: "#8d5b3e", skd: "#6f452e", hair: "#2a1d19", hair2: "#46332b", brow: "#2a1d19", blush: "#c46a4c", lip: "#5e2c22", band: "#e4ae55", eye: 1.1, top: "#e4b25c", topd: "#cc9942", trim: "#f6e3b8", pants: "#6d6b96", pantsd: "#5f5d87", shoe: "#d9775f", sole: "#f7f3ea", sl: .7, aw: .86, hand: .88, lw: .84, fs: .9, hs: .94, neck: 14, dp: 30, l1: 86, l2: 82 },
      woman: { style: "bob", sk: "#efc3a3", skd: "#d59e7c", hair: "#9a5a38", hair2: "#b9764f", brow: "#7a4327", blush: "#e58f73", lip: "#a9513f", top: "#9187bd", topd: "#7c72a8", trim: "#b5add6", pants: "#4b5a73", pantsd: "#404e66", shoe: "#8a5a40", sole: "#5f3c2a", sl: 1.88, aw: .95, hand: 1, lw: 1, fs: 1, hs: .98, neck: 16, dp: 38, l1: 106, l2: 98 }
    };
    var POSE = {
      lead: {
        stand: { H: [0, -430], N: [6, -578], w: 48, fl: [24, 0, 22, -206], nl: [-18, 0, -6, -208], S: [0, 0, 0, 0, 0], fa: [44, 90, .1, -6], na: [-34, 44, .15, 10], head: [11, .7, 0, .5, 0] },
        call: { H: [6, -424], N: [36, -567], w: 48, fl: [30, 0, 32, -204], nl: [-20, 0, 0, -205], S: [2, 0, 0, 0, -3], fa: [40, 78, .1, -16], na: [-34, 44, .15, 10], head: [15, .85, 0, .8, 0] },
        scoop: { H: [4, -427], N: [22, -572], w: 48, fl: [30, 0, 30, -205], nl: [-20, 0, -2, -206], S: [2, 0, 0, 0, 0], fa: [58, 142, .1, 10], na: [-36, 48, .3, 8], head: [10, .9, 0, .9, 0] },
        dip: { H: [-4, -394], N: [20, -538], w: 50, fl: [30, 0, 48, -190], nl: [-20, 0, 18, -188], S: [10, -4, 0, 0, 4], fa: [14, 146, 1, 0], na: [-52, 76, 1, 0], head: [12, .8, 0, .6, 0] },
        go: { H: [4, -446], N: [20, -593], w: 46, fl: [30, 30, 28, -218], nl: [-14, 32, -2, -218], S: [10, 8, 10, 2, -6], fa: [138, 163, 1, 0], na: [-46, 72, 1, 0], uf: 12, head: [8, 1, 1, 1, 0] },
        go2: { H: [4, -437], N: [18, -584], w: 46, fl: [30, 16, 28, -213], nl: [-14, 16, -2, -213], S: [5, 3, 4, 1, -3], fa: [131, 170, 1, 0], na: [-44, 80, 1, 0], uf: 10, head: [9, 1, 1, .9, 0] },
        wind: { H: [0, -396], N: [18, -541], w: 50, fl: [30, 0, 46, -190], nl: [-20, 0, 16, -189], S: [8, -3, 0, 0, 3], fa: [124, 172, 1, 0], na: [-76, 150, 1, 0], uf: 8, head: [10, 1, 1, .9, 0] },
        all: { H: [2, -444], N: [8, -592], w: 44, fl: [32, 34, 28, -220], nl: [-16, 26, -2, -216], S: [16, 12, 6, 10, -2], fa: [146, 170, 1, 0], na: [-152, 178, 1, 0], uf: 12, un: 10, head: [9, 1, 1, 1, 0] },
        land: { H: [0, -400], N: [12, -547], w: 50, fl: [32, 0, 46, -191], nl: [-16, 0, 16, -190], S: [6, -2, 0, 0, 0], fa: [138, 172, 1, 0], na: [-140, 172, 1, 0], uf: 10, un: 8, head: [10, 1, 1, .9, 0] },
        lower: { H: [0, -434], N: [6, -582], w: 47, fl: [28, 12, 24, -211], nl: [-17, 10, -5, -211], S: [4, 2, 0, 0, 0], fa: [58, 146, .9, 0], na: [-62, 126, .9, 0], head: [9, 1, 1, .8, 0] },
        half: { H: [0, -430], N: [5, -578], w: 48, fl: [26, 0, 24, -206], nl: [-18, 0, -5, -208], S: [0, 0, 0, 0, 0], fa: [30, 70, .4, 0], na: [-50, 80, .4, 6], head: [10, .9, 0, .7, 0] },
        rest: { H: [0, -430], N: [4, -578], w: 48, fl: [26, 0, 24, -206], nl: [-18, 0, -5, -208], S: [0, 0, 0, 0, 0], fa: [14, 30, .15, 0], na: [-34, 44, .15, 10], head: [10, .85, 0, .6, 0] },
        pump: { H: [2, -436], N: [10, -584], w: 47, fl: [28, 14, 26, -212], nl: [-17, 14, -4, -212], S: [4, 3, 0, 0, 0], fa: [132, 166, 1, 0], na: [-36, 48, .3, 8], uf: 10, head: [9, 1, 1, 1, 0] }
      },
      little: {
        sit: { H: [-14, -36], N: [-10, -172], front: 1, w: 50, fl: [44, 0, 92, -48, -17], nl: [22, 4, 80, -40, -18], fa: [32, 54, .1, 0], na: [18, 52, .1, 0], head: [-26, 0, 0, .4, 1] },
        sitUp: { H: [-14, -36], N: [-7, -175], front: 1, w: 50, fl: [44, 0, 92, -48, -17], nl: [22, 4, 80, -40, -18], fa: [32, 58, .1, 0], na: [16, 56, .1, 0], head: [-29, .55, 0, .9, 1] },
        ready: { H: [-14, -36], N: [-4, -176], front: 1, w: 50, fl: [44, 0, 92, -48, -17], nl: [22, 4, 80, -40, -18], fa: [48, 158, 1, 0], na: [14, 140, 1, 0], head: [-29, .9, 0, 1, 1] },
        squat: { H: [-26, -92], N: [10, -220], front: 1, w: 46, fl: [44, 0, 92, -112], nl: [24, 0, 80, -108], fa: [-6, 36, .9, 0], na: [-42, 12, .9, 0], head: [-24, .9, 0, 1, 1] },
        rise: { H: [-8, -196], N: [16, -328], w: 40, fl: [42, 6, 68, -134], nl: [22, 8, 56, -130], fa: [60, 116, 1, 0], na: [-64, 112, 1, 0], head: [-22, 1, 0, 1, 1] },
        off: { H: [6, -290], N: [12, -430], w: 34, fl: [34, 42, 34, -166], nl: [14, 40, 20, -164], fa: [128, 166, 1, 0], na: [-124, 170, 1, 0], uf: 6, un: 6, head: [-20, 1, 1, 1, 1] },
        tuck: { H: [-8, -262], N: [4, -400], front: 1, w: 28, fl: [62, 14, 108, -304, -188], nl: [38, 10, 100, -320, -202], fa: [146, 172, 1, 0], na: [-144, 180, 1, 0], uf: 8, un: 8, head: [-14, 1, 1, 1, 1] },
        land: { H: [-8, -210], N: [14, -344], w: 42, fl: [36, 0, 68, -128], nl: [14, 0, 56, -124], fa: [128, 170, 1, 0], na: [-130, 174, 1, 0], uf: 6, un: 6, head: [-22, 1, 1, .8, 1] },
        cheer: { H: [2, -288], N: [6, -428], w: 36, fl: [26, 30, 28, -162], nl: [-6, 32, 10, -160], fa: [144, 174, 1, 0], na: [-144, 184, 1, 0], uf: 8, un: 8, head: [-20, 1, 1, 1, 1] },
        lower: { H: [2, -276], N: [6, -417], w: 38, fl: [24, 10, 28, -151], nl: [-6, 10, 10, -150], fa: [52, 152, 1, 0], na: [-58, 150, 1, 0], head: [-22, 1, 1, .9, 1] },
        half: { H: [2, -270], N: [5, -410], w: 38, fl: [22, 0, 28, -146], nl: [-6, 0, 10, -146], fa: [8, 66, .4, 0], na: [-46, 84, .4, 4], head: [-23, .9, 0, .8, 1] },
        rest: { H: [2, -270], N: [5, -410], w: 38, fl: [22, 0, 28, -146], nl: [-6, 0, 10, -146], fa: [16, 40, .2, 0], na: [-40, 52, .15, 8], head: [-23, .85, 0, .7, 1] },
        pump: { H: [4, -282], N: [8, -423], w: 36, fl: [24, 22, 28, -156], nl: [-4, 22, 12, -155], fa: [56, 158, 1, 0], na: [-6, 150, 1, 0], head: [-22, 1, 1, 1, 1] }
      },
      girl: {
        sit: { H: [-44, -38], N: [-32, -206], front: 1, w: 58, fl: [88, 0, 74, -146], nl: [62, 0, 56, -140], fa: [54, 52, .1, 0], na: [14, 80, .1, 0], head: [-16, 0, 0, .2, 1] },
        go: { H: [-44, -38], N: [-26, -208], front: 1, w: 58, fl: [88, 0, 74, -146], nl: [62, 0, 56, -140], fa: [54, 52, .1, 0], na: [22, 156, 1, 0], head: [-18, .85, 0, .9, 1] },
        rise: { H: [-34, -84], N: [12, -230], front: 1, w: 56, fl: [86, 0, 110, -156], nl: [58, 0, 92, -146], fa: [70, 128, 1, 0], na: [-27, -8, .1, 0], head: [-14, .9, 0, .9, 1] },
        push: { H: [-4, -214], N: [34, -360], front: 1, w: 44, fl: [80, 4, 104, -160], nl: [52, 4, 90, -152], fa: [66, 124, 1, 0], na: [-24, 30, .8, 0], head: [-13, 1, 0, .9, 1] },
        off: { H: [28, -334], N: [36, -506], w: 36, fl: [50, 40, 46, -192], nl: [18, 44, 32, -190], fa: [138, 168, 1, 0], na: [12, 128, 1, 0], uf: 8, head: [-9, 1, 1, 1, .6] },
        up1: { H: [28, -334], N: [36, -506], w: 34, fl: [44, 36, 46, -192], nl: [-10, 58, 46, -184, -84], fa: [150, 174, 1, 0], na: [28, 148, 1, 0], uf: 10, head: [-8, 1, 1, 1, .5] },
        up: { H: [28, -336], N: [34, -508], w: 36, fl: [34, 32, 42, -190], nl: [-74, 84, 48, -190, -152], fa: [152, 174, 1, 0], na: [28, 148, 1, 0], uf: 10, head: [-8, 1, 1, 1, .5] },
        land: { H: [14, -258], N: [38, -420], w: 42, fl: [48, 0, 88, -152], nl: [18, 0, 72, -146], fa: [132, 172, 1, 0], na: [16, 140, 1, 0], uf: 6, head: [-10, 1, 1, .8, .6] },
        lower: { H: [28, -314], N: [33, -484], w: 40, fl: [40, 10, 48, -172], nl: [4, 24, 38, -170], fa: [44, 148, 1, 0], na: [2, 126, .9, 0], head: [-10, 1, 1, .8, .5] },
        half: { H: [28, -311], N: [32, -480], w: 40, fl: [40, 0, 48, -168], nl: [12, 0, 32, -168], fa: [6, 66, .5, 0], na: [-12, 52, .5, 0], head: [-11, .9, 0, .7, .6] },
        rest: { H: [28, -311], N: [32, -480], w: 40, fl: [40, 0, 48, -168], nl: [12, 0, 32, -168], fa: [8, 24, .2, 0], na: [-9, 12, .2, 0], head: [-11, .85, 0, .6, .6] },
        pump: { H: [30, -322], N: [35, -492], w: 38, fl: [42, 22, 48, -177], nl: [14, 22, 34, -177], fa: [56, 160, 1, 0], na: [22, 152, 1, 0], head: [-9, 1, 1, 1, .5] }
      },
      woman: {
        sit: { H: [-70, -104], N: [-64, -298], front: 1, w: 92, fl: [-90, 74, 102, -33], nl: [-92, 74, 92, -28], fa: [30, 48, .1, 0], na: [18, 46, .1, 0], head: [-9, 0, 0, .2, 1] },
        go: { H: [-70, -104], N: [-54, -298], front: 1, w: 92, fl: [-90, 74, 102, -33], nl: [-92, 74, 92, -28], fa: [38, 150, 1, 0], na: [18, 46, .1, 0], head: [-11, .8, 0, .8, 1] },
        knees: { H: [2, -192], N: [32, -382], front: 1, w: 90, fl: [20, 40, 124, -96, -34], nl: [-104, 74, 78, -30], fa: [40, 132, 1, 0], na: [22, 52, .15, 0], head: [-9, .85, 0, .8, .8] },
        rise: { H: [10, -218], N: [44, -408], front: 1, w: 86, fl: [116, 0, 130, -196], nl: [-124, 70, 58, -34], fa: [44, 138, 1, 0], na: [30, 60, .15, 0], head: [-8, .95, 0, .7, .6] },
        push: { H: [22, -302], N: [48, -494], w: 64, fl: [96, 0, 112, -192], nl: [-48, 44, 52, -150], fa: [84, 156, 1, 0], na: [16, 92, .8, 0], head: [-3, 1, 0, .9, .4] },
        up: { H: [28, -372], N: [40, -566], w: 46, fl: [54, 28, 64, -204], nl: [20, 30, 48, -206], fa: [150, 172, 1, 0], na: [40, 146, 1, 0], uf: 10, head: [2, 1, 1, 1, .3] },
        bob: { H: [16, -330], N: [42, -520], w: 48, fl: [54, 0, 96, -190], nl: [20, 0, 78, -188], fa: [142, 172, 1, 0], na: [34, 140, 1, 0], uf: 8, head: [1, 1, 1, .9, .3] },
        lower: { H: [30, -370], N: [38, -563], w: 46, fl: [54, 12, 62, -206], nl: [20, 14, 46, -206], fa: [46, 150, 1, 0], na: [14, 128, 1, 0], head: [1, 1, 1, .8, .3] },
        half: { H: [30, -364], N: [36, -556], w: 46, fl: [54, 0, 60, -200], nl: [20, 0, 44, -200], fa: [6, 72, .5, 0], na: [-14, 66, .5, 0], head: [0, .9, 0, .6, .3] },
        rest: { H: [30, -364], N: [36, -556], w: 46, fl: [54, 0, 60, -200], nl: [20, 0, 44, -200], fa: [-8, 46, .12, 0], na: [-22, 50, .12, 0], head: [0, .8, 0, .5, .3] },
        clap: { H: [31, -368], N: [38, -561], w: 46, fl: [54, 8, 61, -203], nl: [20, 8, 45, -203], fa: [0, 84, .05, 0], na: [-14, 88, .05, 0], head: [-1, 1, 1, .9, .3] }
      }
    };
    var STORY = {
      lead: [[0, "stand"], [.55, "stand"], [.95, "call"], [1.25, "scoop"], [1.5, "dip"], [1.74, "go!"], [1.98, "go2"], [2.2, "go"], [2.45, "go2"], [2.68, "go"], [2.95, "wind"], [3.16, "all"], [3.42, "land"], [3.6, "all!"], [3.85, "land"], [4.05, "all"], [4.3, "all"], [4.58, "lower"], [4.76, "half"], [5.0, "rest"]],
      little: [[0, "sit"], [.75, "sit"], [1.05, "sitUp"], [1.5, "sitUp"], [1.76, "ready"], [2.02, "ready"], [2.26, "squat"], [2.42, "rise"], [2.52, "off"], [2.74, "tuck"], [2.96, "off"], [3.08, "land"], [3.24, "off"], [3.38, "cheer"], [3.52, "off"], [3.63, "land"], [3.85, "cheer"], [4.2, "cheer"], [4.46, "lower"], [4.64, "half"], [4.88, "rest"]],
      girl: [[0, "sit"], [1.45, "sit"], [1.88, "go"], [2.22, "go"], [2.62, "rise"], [2.80, "push"], [2.92, "off"], [3.12, "up1"], [3.32, "off"], [3.44, "land"], [3.60, "off"], [3.74, "up"], [3.87, "off"], [3.98, "land"], [4.18, "up"], [4.38, "up"], [4.62, "lower"], [4.8, "half"], [5.05, "rest"]],
      woman: [[0, "sit"], [1.5, "sit"], [1.95, "go"], [2.4, "go"], [2.72, "knees"], [2.98, "rise"], [3.22, "push"], [3.42, "up"], [3.62, "bob"], [3.80, "up"], [4.0, "bob"], [4.2, "up"], [4.45, "up"], [4.72, "lower"], [4.9, "half"], [5.15, "rest"]]
    };
    var HOPS = { lead: [[3.06, .28, 20], [3.52, .24, 13]], little: [[2.52, .46, 74], [3.24, .30, 32]], girl: [[2.92, .42, 48], [3.60, .28, 22]], woman: [] };
    var AFTER = 5.15, ROUND = 14;
    var IDLE = {
      lead: [[0, "rest"], [7.6, "rest"], [7.95, "pump!"], [8.25, "half"], [8.55, "pump!"], [9.2, "pump"], [9.6, "half"], [9.95, "rest"], [14, "rest"]],
      little: [[0, "rest"], [1.2, "rest"], [1.5, "pump!"], [1.8, "half"], [2.1, "pump!"], [2.6, "pump"], [2.95, "half"], [3.25, "rest"], [8.3, "rest"], [8.65, "pump!"], [9.2, "pump"], [9.55, "half"], [9.85, "rest"], [14, "rest"]],
      girl: [[0, "rest"], [3.7, "rest"], [4.05, "pump!"], [4.35, "half"], [4.65, "pump!"], [5.2, "pump"], [5.6, "half"], [5.95, "rest"], [14, "rest"]],
      woman: [[0, "rest"], [6.0, "rest"], [6.2, "clap"], [6.4, "rest"], [6.6, "clap"], [6.8, "rest"], [7.0, "clap"], [7.3, "rest"], [11.2, "rest"], [11.4, "clap"], [11.6, "rest"], [11.8, "clap"], [12.1, "rest"], [14, "rest"]]
    };
    var SPOT = { lead: [788, 828, 1], little: [908, 838, -1], girl: [1012, 818, -1], woman: [1122, 830, -1] }, SIZE = .4, WHO = ["woman", "girl", "lead", "little"];

    function flat(n, name) {
      var p = POSE[n][name], C = CAST[n], o = { Hx: p.H[0], Hy: p.H[1], Nx: p.N[0], Ny: p.N[1], front: p.front || 0, w: p.w, uf: p.uf || 0, un: p.un || 0 };
      ["f", "n"].forEach(function (k) {
        var l = p[k + "l"], up = l.length > 4;
        ["x", "r", "kx", "ky"].forEach(function (q, i) { o[k + q] = l[i]; });
        o[k + "g"] = up ? 0 : 1; o[k + "y"] = up ? l[4] : -lowest(l[1], 1) * C.fs;
        ["A", "B", "c", "h"].forEach(function (q, i) { o[k + q] = p[k + "a"][i]; });
      });
      ["Pr", "Po", "Pq", "Pb", "Pu"].forEach(function (q, i) { o[q] = p.head[i]; });
      (p.S || []).forEach(function (v, i) { o["S" + i] = v; });
      return o;
    }
    function Track(n, list) {
      var K = list.map(function (k) { return { t: k[0], o: flat(n, k[1].replace("!", "")), q: k[1].slice(-1) === "!" }; }), names = Object.keys(K[0].o), M = {};
      names.forEach(function (c) {
        M[c] = K.map(function (k, i) {
          if (!i || i === K.length - 1) return 0;
          var a = (k.o[c] - K[i - 1].o[c]) / (k.t - K[i - 1].t), b = (K[i + 1].o[c] - k.o[c]) / (K[i + 1].t - k.t);
          return a * b <= 0 || k.q ? 0 : 2 * a * b / (a + b);
        });
      });
      return function (t) {
        var i = 1, o = {}, a, b, u, d;
        while (i < K.length - 1 && t > K[i].t) i++;
        a = K[i - 1]; b = K[i]; d = b.t - a.t; u = hold((t - a.t) / d, 0, 1);
        names.forEach(function (c) {
          var v = a.o[c], w = b.o[c];
          if (b.q) { o[c] = v + (w - v) * (1 - Math.pow(1 - u, 3)); return; }
          var u2 = u * u, u3 = u2 * u;
          o[c] = (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * d * M[c][i - 1] + (3 * u2 - 2 * u3) * w + (u3 - u2) * d * M[c][i];
        });
        return o;
      };
    }
    function Actor(n) {
      var C = CAST[n], story = Track(n, STORY[n]), idle = Track(n, IDLE[n]), seat = SPOT[n], off = WHO.indexOf(n) * 1.3, end = STORY[n][STORY[n].length - 1][0];
      function hop(t) { var s = 0; HOPS[n].forEach(function (h) { var u = (t - h[0]) / h[1]; if (u > 0 && u < 1) s = 4 * h[2] * u * (1 - u); }); return s; }
      function at(t) { var o = t < end ? story(t) : idle(t < AFTER ? 0 : wrap(t - AFTER, ROUND)); o.up = hop(t); return o; }
      function high(o) { return o.Ny - o.up; }
      function lean(o) { return Math.atan2(o.Nx - o.Hx, o.Hy - o.Ny) / RAD; }
      return function (t) {
        var o = at(t), calm = hold((t - AFTER) / .8, 0, 1), v = (high(at(t - .02)) - high(at(t - .1))) / .08, sway = (lean(at(t - .02)) - lean(at(t - .12))) / .1, br = sin(t * 1.9 + off) * calm, blink = calm && wrap(t + off * 1.7, 4.3) < .13;
        var fly = hold(.04 + v / (n === "little" ? 560 : 900), 0, 1), a = 1 - hold(o.up / 160, 0, .5);
        function leg(k) { return [o[k + "x"], o[k + "r"], o[k + "kx"], o[k + "ky"], o[k + "y"], o[k + "g"]]; }
        function arm(k) { return [o[k + "A"], o[k + "B"], hold(o[k + "c"], 0, 1), o[k + "h"]]; }
        var p = { up: o.up, H: [o.Hx, o.Hy], N: [o.Nx, o.Ny - 1.2 * br], uf: o.uf, un: o.un, front: o.front > .5, fl: leg("f"), nl: leg("n"), fa: arm("f"), na: arm("n"),
          head: { x: 0, y: 0, r: o.Pr + .8 * sin(t * 1.1 + off) * calm, o: hold(o.Po, 0, 1), sq: blink ? 1 : o.Pq, br: o.Pb, ly: o.Pu, f: fly, sw: hold(-sway * .3, -9, 9) + 1.5 * sin(t * 1.3) * calm } };
        if (C.dress) p.S = { fl: o.S0 + 16 * fly, li: o.S1 + 10 * fly, ll: o.S2, lr: o.S3, sw: o.S4 + hold(sway * .1, -8, 8) };
        return [["ellipse", { cx: n1(seat[0] + seat[2] * SIZE * (o.Hx * .5 + (o.fx + o.nx) * .25)), cy: seat[1] + 1, rx: n1(o.w * a), ry: n1(5.5 * a), fill: "#86b7a7", opacity: n2(.6 * a) }],
          G("translate(" + seat[0] + " " + seat[1] + ") scale(" + SIZE * seat[2] + " " + SIZE + ")", [sidePerson(p, C)])];
      };
    }
    var FLY = [[905, 486, 1.82, 46], [960, 470, 1.96, -38], [872, 470, 2.9, -58], [1010, 462, 2.98, 40], [934, 492, 3.12, 62], [1062, 452, 3.2, -44], [846, 440, 3.3, -40]];
    function flying(t) {
      return FLY.map(function (f, i) {
        var u = (t - f[2]) / 3.4, w = t - f[2], x, y;
        u = hold(u, 0, 1); x = f[0] + f[3] * (1 - Math.pow(1 - u, 2)) + 14 * sin(w * 2.6 + i) * u; y = f[1] - 20 * sin(Math.min(1, u * 5) * PI) + (806 - f[1]) * u * u * .92 + (i % 3) * 12 * u;
        return ["path", { d: "M-10 0c5-7 13-8 20 0c-7 7-15 6-20 0z", fill: i % 2 ? "#7cc2b1" : "#5fae9d", transform: "translate(" + n1(x) + " " + n1(y) + ") " + rot(i * 50 + 70 * sin(w * 2.2 + i)), opacity: n2(u > 0 && u < 1 ? Math.min(1, u * 14, (1 - u) * 6) : 0) }];
      });
    }
    var ACTORS = null;
    function crew(t) { ACTORS = ACTORS || WHO.map(Actor); var k = []; ACTORS.forEach(function (a) { k = k.concat(a(t)); }); return G("", flying(t).concat(k)); }
    var ISSUES = (function () {
      var WOOD = "#c39d78", WOODD = "#a9835f", PAPER = "#fbfdfe", SKY = "#c9e2f1", LINE = "#a9c1d9", FLOOR = "#cfdeee", SHADE = "#b9cde2", LEAF = "#5fae9d", LEAFD = "#4a9484";
      function R(x, y, w, h, r, fill, more) { var a = { x: x, y: y, width: w, height: h, rx: r, fill: fill }; for (var k in more) a[k] = more[k]; return ["rect", a]; }
      function E(cx, cy, rx, ry, fill, more) { var a = { cx: cx, cy: cy, rx: rx, ry: ry, fill: fill }; for (var k in more) a[k] = more[k]; return ["ellipse", a]; }
      function floor() { return E(400, 560, 384, 19, FLOOR); }
      function put(p, C, x, y, f, k) { k = k || .62; return G("translate(" + x + " " + y + ") scale(" + (f || 1) * k + " " + k + ")", [sidePerson(p, C)]); }
      function shadow(x, w) { return E(x, 558, w, 7, SHADE); }
      function leaf(x, y, a, l, ink) { return ["path", { d: "M0 0C" + n1(l * .25) + " " + n1(-l * .34) + " " + n1(l * .75) + " " + n1(-l * .3) + " " + l + " 0C" + n1(l * .75) + " " + n1(l * .3) + " " + n1(l * .25) + " " + n1(l * .34) + " 0 0Z", fill: ink, transform: "translate(" + x + " " + y + ") rotate(" + a + ")" }]; }
      var BASE = { fold: 1, sl: 1.9, aw: .95, hand: 1, lw: 1, fs: 1, hs: 1, neck: 16, dp: 37, l1: 106, l2: 98 };
      function who(o) { var r = {}, k; for (k in BASE) r[k] = BASE[k]; for (k in o) r[k] = o[k]; return r; }
      var FIVE = {
        mia: who({ style: "bun", sk: "#f0c8a4", skd: "#d3a27b", hair: "#2c2527", hair2: "#4b4145", brow: "#2c2527", blush: "#e99a7f", lip: "#a9513f", top: "#7db39f", topd: "#659a87", trim: "#a9d1c1", pants: "#66789b", pantsd: "#576888", shoe: "#8a5a40", sole: "#5f3c2a" }),
        tom: who({ style: "short", beard: 1, sk: "#f0c6a8", skd: "#d49d7b", hair: "#7a5236", hair2: "#97694a", brow: "#6a452c", blush: "#e58f73", lip: "#a05746", top: "#7299c6", topd: "#5f86b3", trim: "#9cbbdc", pants: "#8b95b0", pantsd: "#7a849f", shoe: "#c9b49a", sole: "#a08b72", dp: 40, aw: 1.04, lw: 1.04, hand: 1.06, neck: 15 }),
        kate: who({ style: "pony", sk: "#f6d0b5", skd: "#dba88a", hair: "#c9713c", hair2: "#e08f58", brow: "#a95a2c", blush: "#ee9a86", lip: "#b05a49", band: "#4f7db4", top: "#4f9f93", topd: "#3f887d", trim: "#86c4ba", pants: "#66789b", pantsd: "#576888", shoe: "#e0ae58", sole: "#b98436", coat: -.4, flare: 1.25 }),
        sam: who({ style: "short", crop: 1, sk: "#85563a", skd: "#69412b", hair: "#241a17", hair2: "#46352e", brow: "#241a17", blush: "#b8623f", lip: "#5e2c22", top: "#5b86bb", topd: "#4a73a6", trim: "#8fb0d6", pants: "#7c7a9f", pantsd: "#6b698d", shoe: "#8a5a40", sole: "#5f3c2a", dp: 40, aw: 1.04, lw: 1.04, hand: 1.06, coat: -.36, flare: 1.2 }),
        leo: who({ style: "wavy", sk: "#d9a47c", skd: "#bd8460", hair: "#33251f", hair2: "#584237", brow: "#33251f", blush: "#dc8866", lip: "#94483a", top: "#e2b160", topd: "#cb9945", trim: "#f0cb8c", pants: "#5f7fa8", pantsd: "#527098", shoe: "#3f887d", sole: "#f7f3ea", dp: 39, aw: 1.02, hand: 1.04}),
        joy: who({ style: "curls", sk: "#7a4c33", skd: "#5f3825", hair: "#271c19", hair2: "#4c3a33", brow: "#271c19", blush: "#b9603f", lip: "#5e2c22", band: "#e4ae55", top: "#8f84bb", topd: "#776ca6", trim: "#fbfdfe", pants: "#66789b", pantsd: "#576888", shoe: "#8a5a40", sole: "#5f3c2a", shirt: "#fbfdfe", coat: -.1,
          under: function (on, C, p) { var g = p.g; return [P(D("M", on(18, 2), "C", on(34, 14), on(48, 40), on(55 + 2 * g, 78 + 9 * g), "C", on(60 + 2 * g, 130), on(58, 190), on(53, 236 + 3 * g), "L", on(20, 234 + 3 * g), "L", on(14, 60), "Z"), C.topd)]; },
          over: function (on, C, p) { var g = p.g; return [P(D("M", on(-18, -11), "C", on(-30, -7), on(-41, 8), on(-42, 32), "C", on(-43, 70), on(-31, 118), on(-37, 176), "C", on(-39, 200), on(-40, 220), on(-41, 234 + 3 * g), "C", on(-20, 241 + 3 * g), on(-4, 241 + 3 * g), on(14, 238 + 3 * g), "C", on(18, 190), on(16 + 2 * g, 130), on(12 + 2 * g, 80 + 9 * g), "C", on(10, 50), on(4, 20), on(-2, -4), "Z"), C.top),
            P(D("M", on(-4, 2), "C", on(-12, 10), on(-12, 30), on(-4, 48), "L", on(-9, 54), "L", on(11 + 2 * g, 84 + 9 * g), "C", on(11, 50), on(6, 20), on(0, 2), "Z"), C.topd)]; }
        })
      };
      FIVE.tomlit = who(FIVE.tom); [["sk", "#fbdcb8"], ["skd", "#e8b48c"], ["hair", "#94673f"], ["hair2", "#b58356"], ["blush", "#f0a07e"], ["top", "#9dbbd8"], ["topd", "#86a7c8"], ["trim", "#c3d7ea"], ["pants", "#a7adbf"], ["pantsd", "#979db1"], ["shoe", "#dcc7a8"], ["sole", "#b39d80"]].forEach(function (v) { FIVE.tomlit[v[0]] = v[1]; });
      var LEN = { stress: 16, depression: 24, codependency: 15, transitions: 28, esteem: 15 };
      function there(t, a, b, c, d) { return soft((t - a) / (b - a)) * (1 - soft((t - c) / (d - c))); }
      function copy(o) { var r = {}, k; for (k in o) r[k] = o[k]; return r; }
      function loop(t, n, a, b, c, d) { return Math.max(there(t, a, b, c, d), there(t + n, a, b, c, d), there(t - n, a, b, c, d)); }
      function chance(i) { var v = sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); }
      function curve(p, n) { var r = [], i, s, q; for (i = 0; i <= n; i++) { s = i / n; q = 1 - s; r.push([q * q * q * p[0][0] + 3 * q * q * s * p[1][0] + 3 * q * s * s * p[2][0] + s * s * s * p[3][0], q * q * q * p[0][1] + 3 * q * q * s * p[1][1] + 3 * q * s * s * p[2][1] + s * s * s * p[3][1]]); } return r; }
      function at(l, y) { for (var i = 1; i < l.length - 1 && l[i][1] < y; i++); return mix(l[i - 1][0], l[i][0], hold((y - l[i - 1][1]) / (l[i][1] - l[i - 1][1]), 0, 1)); }
      function poly(p) { return "M" + p.map(function (q) { return n1(q[0]) + " " + n1(q[1]); }).join("L") + "Z"; }

      var WALL = 490, GLASS = { l: 470, r: 706, t: 40, b: 392 }, SUNX = 588, SUNLIT = "#fff0c2", NEAR0 = 517, NEAR1 = 584, SHUT = 710, WIDE = 473, RINGS = 8, TIGHT = 5.2;
      function onFloor(x, y) { return [SUNX + (x - SUNX) * (1 + .0024 * (y - WALL)), y]; }
      function glide(u) { var r = .2; u = hold(u, 0, 1); return u < r ? u * u / (2 * r * (1 - r)) : u < 1 - r ? (u - r / 2) / (1 - r) : 1 - (1 - u) * (1 - u) / (2 * r * (1 - r)); }
      function drawn(t) { t = wrap(t, LEN.depression); return t < 10.8 ? glide((t - 6.9) / 3.4) : 1 - glide((t - 11.3) / 4.2); }
      var STEPS = [[[0, .26, 415, 495], [.54, .82, 495, 616]], [[.26, .54, 435, 566], [.82, 1, 566, 641]]];
      function footAt(k, w) { var x = STEPS[k][0][2], up = 0; STEPS[k].forEach(function (s) { var u = hold((w - s[0]) / (s[1] - s[0]), 0, 1); if (u > 0) x = mix(s[2], s[3], soft(u) * .6 + u * u * (3 - 2 * u) * .4); up += Math.pow(sin(PI * u), 2); }); return [x, up]; }
      function depression(t) {
        var n = LEN.depression, w = drawn(t), S = .505, Y0 = 512, i, k, l, held = there(t, 5.6, 6.8, 15.6, 17.1), air = there(t, 1, 2.8, 3.1, 5) + there(t, 18.3, 20.2, 20.6, 22.6) + .6 * there(t, 10, 10.7, 10.9, 11.7), wind = held < 1 ? (1 - held) * 1.8 * sin(t / n * 8 * PI) : 0;
        var W = mix(WIDE, SHUT, w), T = mix(WIDE, SHUT, drawn(t - .07)), B = mix(WIDE, SHUT, drawn(t - .13)) + wind, X = mix(426, 628, w), out = wrap(t, n) < 10.8, L0 = mix(430, 438, w);
        if (w === 0 || w === 1) { T = mix(T, W, 1 - held); }
        function ring(e, j, b) { var wide = (SHUT - 438) / RINGS, a = L0 + (b ? .5 * wind : 0), p = out ? Math.max(a + j * TIGHT, e - (RINGS - j) * wide) : Math.min(a + j * wide, e - (RINGS - j) * TIGHT); return hold(p, a, e); }
        var tr = [], wr = [], br = []; for (i = 0; i <= RINGS; i++) { tr.push(ring(T, i)); wr.push(ring(W, i)); br.push(ring(B, i, 1)); }
        function strand(j, first) { return first === 2 ? D("C", [br[j], 400], [wr[j], 318], [wr[j], 239], "C", [wr[j], 160], [tr[j], 90], [tr[j], 26]) : D("M", [tr[j], first ? 26 : 36], "C", [tr[j], 90], [wr[j], 160], [wr[j], 239], "C", [wr[j], 318], [br[j], 400], [br[j], first ? 478 : 469]); }
        function hem2(xs) { var d = "", a, q; for (q = 1; q < xs.length; q++) { a = 1.7 - .6 * hold((34 - (xs[q] - xs[q - 1])) / 28, 0, 1); d += D("Q", [(xs[q] + xs[q - 1]) / 2, 478 + 2 * a], [xs[q], 478]); } return d; }
        var cloth = [P(strand(0, 1) + hem2(br) + strand(RINGS, 2) + "Z", "#a9bedb")], lines = [], deep, gapW;
        for (i = 1; i <= RINGS; i++) { /* the inside of every fold turns darker as the folds get deeper */
          gapW = wr[i] - wr[i - 1]; deep = hold((26 - gapW) / 18, 0, 1);
          var m0 = function (r) { return mix(r[i - 1], r[i], .42); };
          if (i < RINGS || 1) cloth.push(P(D("M", [m0(tr), 30], "C", [m0(tr), 90], [m0(wr), 160], [m0(wr), 239], "C", [m0(wr), 318], [m0(br), 400], [m0(br), 478], "L", [br[i], 478], "C", [br[i], 400], [wr[i], 318], [wr[i], 239], "C", [wr[i], 160], [tr[i], 90], [tr[i], 30], "Z"), "#9ab1d2", { opacity: n2(.5 * deep) }));
        }
        for (i = 1; i < RINGS; i++) { k = Math.min(wr[i] - wr[i - 1], wr[i + 1] - wr[i]); lines.push(L(strand(i), "#8fa8ca", n1(mix(1.6, 2.6, hold((k - 6) / 14, 0, 1))), { opacity: n2(i % 3 === 2 ? 1 : hold((k - 5) / 12, .25, 1)) })); }
        var rs = [706 - .4 * wind, 713, 720, 727, 734, 741, 745 - .3 * wind], right = [P(D("M", [706, 26], "L", [743, 26], [rs[6], 478]) + hem2(rs.slice().reverse()) + "Z", "#a9bedb")];
        for (i = 1; i < 6; i++) right.push(i % 2 ? P(D("M", [706 + 6.2 * i - 2, 30], "L", [706 + 6.2 * i + 1.5, 30], [rs[i] + 1.5, 478], [rs[i] - 2, 478], "Z"), "#9ab1d2", { opacity: .5 }) : L("M" + n1(706 + 6.2 * i) + " 36L" + n1(rs[i] + .5) + " 469", "#8fa8ca", 2.2));
        var gl = Math.max(GLASS.l, W), gr = 705, gap = Math.max(0, gr - gl), thin = Math.min(1, gap / 46), light = [], bars = [];
        function patch(s) { var a = gl + s * thin, b = gr - s * thin, y = NEAR0 + s * .5; return poly([onFloor(a, y), onFloor(b, y), onFloor(b, NEAR1), onFloor(a, NEAR1)]); }
        for (i = 0; i < 8; i++) light.push(P(patch(i * 2.8 - 5), "url(#is-sun)", { opacity: .235 }));
        [547, 629].forEach(function (x) { for (i = 0; i < 3; i++) bars.push(P(poly([onFloor(x - 8 + 2.5 * i, NEAR0 - 5), onFloor(x + 8 - 2.5 * i, NEAR0 - 5), onFloor(x + 8 - 2.5 * i, NEAR1), onFloor(x - 8 + 2.5 * i, NEAR1)]), FLOOR, { opacity: n2(.15 * soft((x + 4 - gl) / 16)) })); });
        var nf = footAt(0, w), ff = footAt(1, w), nx = (nf[0] - X) / S, fx = (ff[0] - X) / S, wide = Math.pow(Math.pow(nx, 4) + Math.pow(fx, 4), .25), H = [0, -384 + (354 - Math.sqrt(354 * 354 - Math.min(wide, 150) * Math.min(wide, 150))) + .6], low = soft(w * 1.3), sw = hold((fx - nx - 42) / 200, -1, 1) * (1 - Math.abs(2 * w - 1) * .2);
        function step(x, lift, r) { var y = -30 - lift, dx = x - H[0], dy = y - H[1], d = Math.min(355.6, Math.sqrt(dx * dx + dy * dy)), u = (181 * 181 + d * d - 175 * 175) / (2 * d), v = Math.sqrt(Math.max(0, 181 * 181 - u * u)); return [x, r, H[0] + dx / d * u + dy / d * v, H[1] + dy / d * u - dx / d * v, y]; }
        function hand(on) { var s = on(12, 23 - 3 * air), g = [(W - 4 - X) / S - s[0], -538 - s[1]]; return [s[0] + mix(sin(.12) * 201, g[0], held) + 30 * sin(PI * held), s[1] + mix(cos(.12) * 201, g[1], held)]; }
        var smile = 1 - there(t, 5.2, 6.6, 16.8, 18.4), look = there(t, 5.4, 7, 15.2, 17.6), down = there(t, 9, 10.4, 11.2, 13), blink = [2.1, 9.7, 14.2, 19.3].some(function (b) { return t > b && t < b + .13; });
        var p = { H: H, N: [6 + 8 * low - 2 * air, -577 + H[1] + 384 + 3 * low - 5 * air], un: 3 * air, uf: 3 * air, ft: hand, fl: step(fx, 15 * ff[1], -4 * ff[1]), nl: step(nx, 15 * nf[1], -4 * nf[1]), fa: [0, 0, mix(.15, .8, held), 0], na: [-5 + 3 * low + 16 * sw, 13 + 3 * low + 11 * sw, .15, 0],
          head: { x: 0, y: 0, r: -8 + 7 * look + 6 * down - 3 * air * (1 - look), o: n2(.5 * smile), sq: 0, calm: blink ? 1 : 0, br: 1 - .5 * look - .3 * down, f: .02, ly: .8 - .6 * look - .8 * down } };
        return [["linearGradient", { id: "is-sun", gradientUnits: "userSpaceOnUse", x1: 0, y1: NEAR0 - 3, x2: 0, y2: NEAR1 }, [["stop", { offset: 0, "stop-color": SUNLIT, "stop-opacity": 0 }], ["stop", { offset: .1, "stop-color": SUNLIT, "stop-opacity": .5 }], ["stop", { offset: .22, "stop-color": SUNLIT, "stop-opacity": .95 }], ["stop", { offset: .42, "stop-color": SUNLIT, "stop-opacity": .8 }], ["stop", { offset: 1, "stop-color": SUNLIT, "stop-opacity": 0 }]]],
          ["linearGradient", { id: "is-side", gradientUnits: "userSpaceOnUse", x1: n1(X - 6), y1: 0, x2: n1(X + 20), y2: 0 }, [["stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0 }], ["stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 1 }]]],
          ["mask", { id: "is-near", maskUnits: "userSpaceOnUse", x: 360, y: 120, width: 420, height: 420 }, [["rect", { x: 360, y: 120, width: 420, height: 420, fill: "url(#is-side)" }]]],
          ["clipPath", { id: "is-floor" }, [E(400, 542, 390, 55, "#fff")]],
          E(400, 542, 390, 55, FLOOR),
          R(456, 26, 264, 380, 8, PAPER), R(470, 40, 236, 352, 3, SKY), ["circle", { cx: SUNX, cy: 104, r: 25, fill: "#ffd977" }], P("M470 336C516 312 558 318 600 330C642 342 676 326 706 320V392H470Z", "#9ccfc0"),
          R(542, 40, 10, 352, 0, PAPER), R(624, 40, 10, 352, 0, PAPER), R(470, 212, 236, 11, 0, PAPER), R(446, 403, 284, 14, 5, PAPER), G("", right),
          ["g", { "clip-path": "url(#is-floor)", opacity: n2(soft(gap / 14) * (.66 + .34 * gap / (gr - WIDE))) }, light.concat(bars)],
          R(32, 292, 14, 202, 5, WOODD), R(244, 292, 14, 120, 5, WOODD), R(38, 304, 216, 120, 8, WOOD), P("M64 390C54 362 62 342 84 344C122 338 172 338 208 344C230 342 238 362 228 390Z", "#f1f6fb"), L("M88 376C112 384 180 384 204 376", "#d5e0ec", 2.6),
          G("", cloth), G("", lines),
          R(416, 14, 341, 9, 4.5, WOODD), ["circle", { cx: 416, cy: 18.5, r: 9, fill: WOODD }], ["circle", { cx: 757, cy: 18.5, r: 9, fill: WOODD }],
          E(n1((nf[0] + ff[0]) / 2 + 4), Y0 + 1, n1(27 + .32 * Math.abs(ff[0] - nf[0])), 4.5, SHADE),
          put(p, FIVE.tom, n1(X), Y0, 1, S), ["g", { mask: "url(#is-near)", opacity: n2(soft(gap / 230)) }, [put(p, FIVE.tomlit, n1(X), Y0, 1, S)]],
          R(36, 492, 220, 72, 4, "#dbe5f1"), L("M76 504V558M124 504V558M172 504V558M218 504V558", "#c3d3e5", 2.4), P("M39 381H253L259 430H33Z", PAPER), R(33, 422, 226, 62, 12, PAPER), L("M202 448C220 454 238 454 254 450", "#d5e0ec", 2.6), R(32, 478, 228, 24, 6, WOOD),
          P("M37 396C82 389 142 390 176 395C198 410 170 448 188 480C196 500 192 520 178 522C122 529 76 523 32 523C24 496 24 436 37 396Z", "#8fb0d6"), L("M74 410C64 446 74 482 68 508M118 409C110 448 122 482 114 510M160 412C150 450 164 482 158 508", "#7397c2", 2.6)];
      }

      var SLANT = .06, FALL = 640, UMB = [[172, 1], [628, -1]], UK = .58, TILT = -8, GRIP = [110, -428], LIFT = 25;
      function onUmb(p, m) { var q = turned([p[0], p[1] - LIFT], GRIP, TILT); return [m[0] + m[1] * UK * q[0], 556 + UK * q[1]]; }
      var CANOPY = UMB.map(function (m) { /* the outline from the back tip over the top to the front tip */
        return curve([[-86, -722], [-76, -798], [-10, -866], [112, -866]], 14).concat(curve([[112, -866], [234, -866], [300, -798], [310, -722]], 14).slice(1)).map(function (p) { return onUmb(p, m); });
      });
      function roof(c, x) { var i, a, b; for (i = 1; i < c.length; i++) { a = c[i - 1]; b = c[i]; if ((x - a[0]) * (x - b[0]) <= 0 && a[0] !== b[0]) return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return null; }
      var DROPS = (function () {
        var r = [], i, k, x0, y, hit, g, gx, under;
        for (i = 0; i < 50; i++) {
          x0 = 14 + i * 16.4 + 7 * chance(i); hit = null; under = false;
          for (y = 0; y < 170 && hit === null; y += 1) CANOPY.forEach(function (c) { var h = roof(c, x0 - SLANT * y); if (hit === null && h !== null && y >= h) hit = y; });
          g = hit === null ? 551 + 20 * chance(i + 90) : hit; gx = x0 - SLANT * g;
          if (hit === null) CANOPY.forEach(function (c) { var a = Math.min(c[0][0], c[c.length - 1][0]), b = Math.max(c[0][0], c[c.length - 1][0]); if (gx > a && gx < b + 3) under = true; });
          if (under || gx < 24 || x0 > 792) continue;
          if (hit === null && Math.abs(gx - 400) > 250) g = Math.min(g, 562);
          for (k = 0; k < 5; k++) r.push({ x: x0, g: hit === null && Math.abs(gx - 398) < 66 ? 558 + 8 * chance(i + k * 7) : g, at: FALL * (chance(i + 40) + (k + .5 * chance(i * 3 + k)) / 5), pool: hit === null && Math.abs(gx - 398) < 66 });
        }
        return r;
      })();
      function rain(f) { /* f: how often everything has fallen through */
        var d = "", s = "", rings = [];
        DROPS.forEach(function (o) {
          var y = wrap(o.at + f * FALL, FALL) - 24, a = Math.max(y - 24, -30), b = Math.min(y, o.g), q = (y - o.g) / 62, x = o.x - SLANT * o.g, e, w;
          if (b > a) d += "M" + n1(o.x - SLANT * a) + " " + n1(a) + "L" + n1(o.x - SLANT * b) + " " + n1(b);
          if (q > 0 && q < 1) for (e = -1; e < 2; e += 2) { w = 4.4 * (1 - q) + .6; s += "M" + n1(x + e * (2 + 8 * q)) + " " + n1(o.g - 2 - 22 * q * (1 - q)) + "l" + n1(e * w) + " " + n1(-w * (1.1 - 1.6 * q)); }
          if (o.pool) { q = hold((y - o.g) / 190, 0, 1); rings.push(["ellipse", { cx: n1(x), cy: n1(o.g), rx: n1(3 + 17 * q), ry: n1(.6 + 2.8 * q), fill: "none", stroke: "#fbfdfe", "stroke-width": 1.8, opacity: n2(q > 0 && q < 1 ? .95 * (1 - q) : 0) }]); }
        });
        return { drops: [L(d, "url(#is-rain)", 3.2), L(s, "#86abcd", 2.4)], rings: rings };
      }
      function drips(f) {
        var r = [];
        CANOPY.forEach(function (c, j) {
          [0, 1].forEach(function (end) {
            var tip = end ? c[c.length - 1] : c[0], n = end ? 3 : 4, i;
            for (i = 0; i < 2; i++) {
              var p = wrap(f * n / 2 + i * .5 + j * .23 + end * .37, 1), s = hold(p / .5, 0, 1), k = mix(.72, 1, s * s), a = (end ? k : 1 - k) * (c.length - 1), h = Math.min(c.length - 2, Math.floor(a)), P1 = pt2(c[h], c[h + 1], a - h), P2, y, g = 560, q, m = UMB[j][0] + UMB[j][1] * 26;
              k = Math.max(.68, k - .05); a = (end ? k : 1 - k) * (c.length - 1); h = Math.min(c.length - 2, Math.floor(a)); P2 = pt2(c[h], c[h + 1], a - h);
              function In(v) { return [mix(v[0], m, .035), mix(v[1], 150, .1)]; }
              P1 = In(P1); P2 = In(P2); q = hold((p - .62) / .2, 0, 1); y = mix(tip[1] + 3, g, q * q);
              r.push(L(D("M", P2, "L", P1), "#fff", 3, { opacity: n2(p < .5 ? .62 * Math.min(1, s * 5) : 0) }));
              r.push(["path", { d: "M0 -7C2.600 -3 3.400 -1 3.400 1A3.400 3.400 0 0 1 -3.400 1C-3.400 -1 -2.600 -3 0 -7Z", fill: "#86abcd", transform: "translate(" + n1(tip[0]) + " " + n1(y) + ") scale(" + n2(p < .62 ? hold((p - .46) / .14, .01, 1) : 1) + ")", opacity: p > .46 && p < .82 ? 1 : 0 }]);
              q = hold((p - .82) / .1, 0, 1);
              r.push(L("M" + n1(tip[0] - 3 - 8 * q) + " " + n1(g - 2 - 20 * q * (1 - q)) + "l-3 -3M" + n1(tip[0] + 3 + 8 * q) + " " + n1(g - 2 - 20 * q * (1 - q)) + "l3 -3", "#86abcd", 2.4, { opacity: q > 0 && q < 1 ? n2(1 - q) : 0 }));
            }
          });
        });
        return r;
      }
      function pt2(a, b, s) { return [mix(a[0], b[0], s), mix(a[1], b[1], s)]; }
      function tint(a, b, s) { var r = "#", i, x, y; s = hold(s, 0, 1); for (i = 1; i < 7; i += 2) { x = parseInt(a.substr(i, 2), 16); y = parseInt(b.substr(i, 2), 16); r += ("0" + Math.round(mix(x, y, s)).toString(16)).slice(-2); } return r; }
      function ik(S, T, a, b, pole) {
        var v = [T[0] - S[0], T[1] - S[1], T[2] - S[2]], d = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1, u = v.map(function (n) { return n / d; }), e = hold(d, Math.abs(a - b) + 1, a + b - .4), x = (a * a + e * e - b * b) / (2 * e), h = Math.sqrt(Math.max(0, a * a - x * x)), k = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2], w = pole.map(function (n, i) { return n - k * u[i]; }), m = Math.sqrt(w[0] * w[0] + w[1] * w[1] + w[2] * w[2]) || 1;
        return [[0, 1, 2].map(function (i) { return S[i] + u[i] * x + w[i] / m * h; }), [0, 1, 2].map(function (i) { return S[i] + u[i] * e; })];
      }
      function oval(H, N, C, b, c, s) {
        var len = far(H, N), a = Math.atan2(N[1] - H[1], N[0] - H[0]), d = C.dp, wide = 45 * C.aw, front = 1.06;
        if (C.coat) b = C.coat;
        function p(u, v) { var w = Math.abs(v) < .6 ? Math.abs(v) * 40 : wide * (u > .9 ? .9 : u > .7 ? 1.04 : u > .3 ? .96 : .98), x = (v < 0 ? -1 : 1) * Math.sqrt(Math.pow(v * d * (u < .1 && C.flare ? C.flare : 1) * c, 2) + Math.pow(w * s, 2)); return [H[0] + cos(a) * u * len - sin(a) * x, H[1] + sin(a) * u * len + cos(a) * x]; }
        return P(D("M", p(1.05, -.5), "C", p(1.02, -.8), p(.95, -1.0), p(.82, -1.06), "C", p(.62, -1.12), p(.38, -.82), p(b, -.98), "C", p(b - .05, -.4), p(b - .05, .4), p(b, .94), "C", p(.36, .82), p(.5, front), p(.68, front), "C", p(.84, front), p(.95, .82), p(1.03, .46), "C", p(.99, .2), p(1.0, -.2), p(1.05, -.5), "Z"), C.shirt || C.top);
      }
      function turnHead(q, C, deg) {
        var k = cos(deg * RAD), m = sin(deg * RAD), F = sideFace(q, C), A = [[26, -694, 15], [8, -708, 18], [-14, -713, 18], [-35, -703, 18], [-49, -683, 17], [-54, -660, 14], [-48, -640, 13], [-20, -680, 15], [-24, -650, 12]], B = [[29, -691, 15], [12, -708, 18], [-10, -714, 19], [-32, -708, 18], [-49, -691, 15], [-55, -664, 14], [-47, -640, 13], [35, -664, 14], [27, -640, 13]], r = [];
        var cap2 = P("M37 -684C28 -706 -4 -716 -28 -706C-52 -694 -58 -660 -50 -632L-28 -615C-22 -622 -16 -630 -14 -642C-13 -652 -6 -654 -1 -654L1 -641L8 -642L9 -661C16 -672 30 -670 37 -684Z", C.hair);
        r.push(G("", k > .32 ? [G("translate(" + n1(-10 * (1 - k)) + " 0) scale(" + n2(Math.max(k, .02)) + " 1)", [F[0], G("", F.slice(1)), cap2].map(function (e, i) { if (i === 1) e[1].opacity = n2(1 - soft((deg - 18) / 14)); return e; }))] : []));
        A.forEach(function (a, i) { var b = B[i]; r.push(["circle", { cx: n1(mix(a[0], b[0], m)), cy: n1(mix(a[1], b[1], m)), r: n1(mix(a[2], b[2], m)), fill: C.hair }]); });
        r.push(["ellipse", { cx: n1(mix(-30, -10, m)), cy: -662, rx: n1(mix(20, 42, m)), ry: n1(mix(42, 48, m)), fill: C.hair }]);
        r.push(G("translate(" + n1(mix(0, 44, m)) + " 0) scale(" + n2(mix(1, .62, m)) + " 1)", sideEar(C)));
        r.push(G("translate(-64 0) scale(-.62 1)", m > .93 ? sideEar(C) : []));
        r.push(L(D("M", [mix(26, 22, m), -694], "C", [mix(14, 10, m), -706], [mix(0, -4, m), -702], [mix(-6, -12, m), -712], "M", [mix(-10, -16, m), -700], "C", [-24, -694], [-30, -702], [-40, -688], "M", [-34, -676], "C", [-44, -668], [-42, -658], [-50, -650]), C.hair2, 2.6));
        return r;
      }
      var BF = 74, BL = 92, BH = 112;
      function cuboid(cx, y, c, s, what, sway) {
        function X(f, l) { return cx + f * c + l * s; }
        var a = X(-BF, BL), b = X(BF, BL), d = X(-BF, -BL), t = y - BH, k = [], on = c > .03, bk = s > .03;
        function face(x0, x1, ink, lid) { return [P(D("M", [x0, t], "L", [x1, t], [x1, y], [x0, y], "Z"), ink), P(D("M", [x0, t], "L", [x1, t], [x1, t + 18], [x0, t + 18], "Z"), lid)]; }
        if (what === "plant") k = [[-118, 74, LEAFD, 1], [-62, 76, LEAFD, .9], [-92, 92, LEAF, .7], [-146, 58, LEAF, 1], [-34, 58, LEAF, .8]].map(function (v) { return leaf(n1(cx), n1(t - 24), n1(v[0] + sway * v[3]), v[1], v[2]); }).concat([P(D("M", [cx - 29, t - 30], "L", [cx + 29, t - 30], [cx + 23, t + 4], [cx - 23, t + 4], "Z"), PAPER)]);
        else if (what === "lamp") k = [G(rot(n1(sway * .3), n1(cx), n1(t)), [L("M" + n1(cx) + " " + n1(t + 4) + "V" + n1(t - 40), WOODD, 8), P(D("M", [cx - 46, t - 34], "L", [cx + 46, t - 34], [cx + 30, t - 96], [cx - 30, t - 96], "Z"), "#8f84bb"), P(D("M", [cx - 46, t - 34], "L", [cx + 46, t - 34], [cx + 44, t - 42], [cx - 44, t - 42], "Z"), "#776ca6")])];
        k = [G("", k)];
        k.push(G("", bk ? face(Math.min(a, d), Math.max(a, d), "#dcc099", "#c6a87c") : []));
        k.push(G("", on ? face(a, b, "#e7cfab", "#d2b388").concat([P(D("M", [mix(a, b, .42), t], "L", [mix(a, b, .58), t], [mix(a, b, .58), t + 38], [mix(a, b, .42), t + 38], "Z"), "#f8efdf"), L("M" + n1(mix(a, b, .66)) + " " + n1(y - 32) + "H" + n1(mix(a, b, .9)) + "M" + n1(mix(a, b, .66)) + " " + n1(y - 20) + "H" + n1(mix(a, b, .84)), "#b99468", 4)]) : []));
        return k;
      }
      function fig(p, C) {
        var c = cos(p.psi * RAD), s = sin(p.psi * RAD), as = Math.abs(s), q = p.head, hs = C.hs, H = p.H, le = (p.lean || 0) * RAD;
        function pr(v) { return [H[0] + v[0] * c + v[1] * s, v[2]]; }
        var nf = 194 * sin(le) + 4 * c, N3 = [nf, 0, H[1] - 194 * cos(le)], N = pr(N3), a = Math.atan2(N[1] - H[1], N[0] - H[0]) + PI / 2;
        function on(x, y) { return [N[0] + x * cos(a) - y * sin(a), N[1] + x * sin(a) + y * cos(a)]; }
        var J = on(3 * c, -C.neck), up = p.up || 0;
        var Sn = [nf - .18 * C.dp * c, 30 * C.aw * as, N3[2] + 27 * C.aw - up], Sf = [nf + mix(-.18, .3, c) * C.dp, -30 * C.aw * as, N3[2] + mix(27, 22, c) * C.aw - up];
        function armOf(v, S, side) {
          var R;
          if (v.sw) { var x = v.sw[0] * RAD, y = v.sw[1] * RAD; R = [[S[0] + C.l1 * sin(x), S[1] + side * 8 * as, S[2] + C.l1 * cos(x)]]; R.push([R[0][0] + C.l2 * sin(y), R[0][1], R[0][2] + C.l2 * cos(y)]); }
          else { var T1 = v.T, z = v.free || 0; if (z) T1 = [mix(T1[0], S[0] + 17, z), mix(T1[1], S[1] + side * 8 * as, z), mix(T1[2], S[2] + 202, z)]; R = ik(S, T1, C.l1, C.l2, v.pole || [-.6, side * .5 * as, .8]); }
          var E = pr(R[0]), W = pr(R[1]), dir = Math.atan2(W[1] - E[1], W[0] - E[0]) / RAD, h = v.d === undefined ? v.h || 0 : (wrap(v.d - dir + 180, 360) - 180) * Math.min(1, far(E, W) / 40) * (v.dw === undefined ? 1 : v.dw);
          return { S: pr(S), E: E, W: W, c: v.c === undefined ? .2 : v.c, th: v.th || -1, tl: 1, h: h, dark: side < 0, hs: v.hs || 1 };
        }
        var g = soft((as - .45) / .5), D2 = copy(C); D2.topd = tint(C.topd, C.top, g); D2.pantsd = tint(C.pantsd, C.pants, g * .8);
        function legOf(v, side) {
          if (v.x !== undefined) { var A = pr([0, side * 13, H[1]]), B = [H[0] + v.x, v.y], M = mid(A, B, .505), bend = v.s * Math.sqrt(Math.max(0, 179 * 179 - Math.pow(far(A, B) / 2, 2))); return leg(A, { x: B[0], y: v.y, r: v.r * v.s, s: v.s, g: 0, K: [M[0] + bend, M[1]], dark: side < 0 }, side < 0 ? D2 : C); }
          var l = v.l === undefined ? side * 13 : v.l, h = [0, side * 13, H[1]], R = ik(h, [v.f, l, v.y], 181, 177, [1, side * .12 * as, -.1]), K = pr(R[0]), F = pr([v.f, l, 0]);
          return leg(pr(h), { x: F[0], y: v.y, r: v.r * c, s: c, g: 0, K: K, dark: side < 0 }, side < 0 ? D2 : C);
        }
        var fl = legOf(p.ff, -1), nl = legOf(p.nf, 1), h1 = pr([0, 13, H[1]]), h2 = pr([0, -13, H[1]]);
        var T = "translate(" + n1(J[0]) + " " + n1(J[1]) + ") " + rot(q.r) + " scale(" + n2(hs) + ") translate(2 592)", tn = q.turn === undefined ? p.psi : q.turn;
        var an = armOf(p.na, Sn, 1), af = armOf(p.fa, Sf, -1), cn = pr([p.box ? p.box.f : 0, 0, 0]);
        var body = [P(limb([on(0, 8), [J[0] - 1, J[1] - 14]], [40 * hs, mix(35, 42, as) * hs], 1, true, false).d, C.skd), oval(H, N, C, mix(-.12, .14, p.tuck || 0), c, as), L(D("M", on(-mix(15, 20, as) * hs, -9), "Q", on(2 * c, mix(8, -6, as)), on(mix(17, 20, as) * hs, mix(-4, -9, as))), C.trim, 5 * hs)];
        function hd(a1, b1) { return on(mix(a1[0], b1[0], as), mix(a1[1], b1[1], as)); }
        if (C.hood) body.push(P(D("M", hd([-10, -6], [-30, -6]), "C", hd([-34, -16], [-46, 2]), hd([-54, 2], [-42, 26]), hd([-46, 30], [-22, 40]), "C", hd([-36, 44], [-10, 50]), hd([-16, 34], [10, 50]), hd([-4, 22], [22, 40]), "C", hd([0, 18], [42, 26]), hd([4, 15], [46, 2]), hd([4, 14], [30, -6]), "Z"), C.topd));
        function skin(side) { return function (x, y) { return on(x * c + side * Math.sqrt(Math.max(.06, 1 - Math.pow(x / (C.dp * 1.25), 2))) * mix(12, 36, soft((y + 12) / 46)) * s, y); }; }
        function rear(x, y) { return on(-Math.sqrt(Math.pow(x * c, 2) + Math.pow(mix(34, 46, soft((y + 12) / 30)) * s, 2)), y); }
        if (C.over) body = body.concat(C.over(skin(1), C, p, rear, on, an.S[0]));
        var HR = C.style === "wavy" ? { back: [], fall: [], front: turnHead(q, C, tn) } : SIDEHAIR[C.style](q, C);
        return G("", [G(T, HR.back), G("", C.under ? C.under(skin(-1), C, p) : []), G("", arm(af, D2)), G("", p.box && p.box.y ? cuboid(cn[0], p.box.y, c, s, p.box.what, p.box.sway || 0) : []), G("", fl), P(limb([[h2[0] - .6, h2[1]], [h1[0] + (h1[0] < h2[0] ? -.6 : .6), h1[1]]], [mix(52, 60, p.tuck || 0) * C.lw, mix(52, 60, p.tuck || 0) * C.lw], 1, true, true).d, C.pants), G("", nl), G("", body), G(T, HR.fall), G(T, HR.front), G("", arm(an, C)), hem(an.S, an.E, C, an.W)]);
      }
      var MOVER = copy(FIVE.leo); MOVER.over = null; MOVER.hood = 1;
      var TS = .48, LANE = 552, RISE = 29, RISER = [385, 445], STAND = 225, PACE = .56, TRIP = 14;
      function level(x) { return x < RISER[0] ? 0 : x < RISER[1] ? RISE : 2 * RISE; }
      var GOIN = [[0, 218], [1, 235], [0, 290], [1, 345], [0, 415], [1, 478], [0, 545], [1, 603], [0, 628], [1, 638]], GOOUT = [[0, 634], [1, 622], [0, 580], [1, 527], [0, 467], [1, 413], [0, 346], [1, 290], [0, 232], [1, 215]];
      function walk(W, t, side) {
        var n = W.length - 2, k = Math.floor(hold(t / PACE, 0, n - .001)), w = hold(t / PACE - k, 0, 1), feet = [], i;
        function m(j) { j = hold(j, 0, n); return (W[j][1] + W[j + 1][1]) / 2; }
        function low(j) { j = hold(j, 0, n); return Math.min(level(W[j][1]), level(W[j + 1][1])); }
        var a = m(k - 1), b = m(k), c = m(k + 1), d = m(k + 2), X = b + .5 * w * (c - a + w * (2 * a - 5 * b + 4 * c - d + w * (3 * (b - c) + d - a))), up = mix(low(k), low(k + 1), soft(w)), go = soft(t / .4) * (1 - soft((t - n * PACE + .4) / .4));
        for (i = 0; i < 2; i++) {
          var last = i, r = 0, lift = 0, x = undefined, y = 0, j, dx = 0;
          for (j = 2; j < W.length; j++) if (W[j][0] === i) {
            var ts = (j - 2 + .1) * PACE, te = (j - 1) * PACE;
            if (t < ts) { r = 22 * soft((t - ts + .3 * PACE) / (.3 * PACE)); break; }
            if (t < te) { var s = (t - ts) / (te - ts), q = soft(s), x0 = W[last][1], x1 = W[j][1], y0 = level(x0), y1 = level(x1), g = y1 > y0 ? soft(s * 1.6) : y1 < y0 ? soft((s - .4) / .6) : q; x = mix(x0, x1, q); lift = (16 + (y1 > y0 ? 16 : 6)) * sin(PI * s); y = mix(y0, y1, g); r = mix(22, -9, soft(s * 1.1)); break; }
            last = j; r = -9 * (1 - soft((t - te) / (.22 * PACE)));
          }
          if (x === undefined) { x = W[last][1]; y = level(x); }
          dx = r > 0 ? 45 - (45 * cos(r * RAD) - 30 * sin(r * RAD)) : -16 + 16 * cos(r * RAD) + 30 * sin(r * RAD);
          feet.push({ f: side * (x - X) / TS + dx, y: -y / TS - lowest(r, 1) - lift, r: r });
        }
        return { X: X, up: up / TS, feet: feet, bob: -376 - 8 * sin(PI * w) * go - 8 * (1 - go), beat: cos(PI * w) * (W[k + 1][0] ? -1 : 1) * go, w: k + w, go: go };
      }
      function mover(t) {
        var T = wrap(t, 2 * TRIP), what = T < TRIP ? "plant" : "lamp", l = T % TRIP, nIn = 8 * PACE, a = nIn + .85, b = a + 8 * PACE, s, p, side = 1, X, box, th;
        var C = MOVER, face = { x: 0, y: 0, r: -4, o: .8, sq: 0, br: .8, f: 0, ly: .2 };
        function carry(H) { var y = H - 8; return { box: { f: 116, y: y, what: what, sway: 0 }, na: { T: [92, 60, y - 12], d: 0 }, fa: { T: [116, -64, y - 8], d: 18 } }; }
        if (l < nIn) {
          s = walk(GOIN, l, 1); X = s.X; p = carry(s.bob); p.psi = 0; p.H = [0, s.bob - s.up]; ["na", "fa"].forEach(function (k) { p[k].T[2] -= s.up; }); p.box.y -= s.up; p.box.sway = 4 * sin(l * 2 * PI / PACE / 2 + .6) * s.go; p.lean = 1; p.nf = s.feet[0]; p.ff = s.feet[1];
          face.r = -3 + 5 * there(l, .5, 1.1, 2.2, 3); face.ly = -.6 * there(l, .5, 1.1, 2.2, 3); p.head = face;
        } else if (l < a) return null;
        else if (l < b) {
          s = walk(GOOUT, l - a, -1); side = -1; X = s.X; p = { psi: 0, H: [0, s.bob - s.up], lean: 2.5, nf: s.feet[0], ff: s.feet[1], na: { sw: [2 - 17 * s.beat, 8 - 13 * s.beat + 7 * s.go] }, fa: { sw: [2 + 17 * s.beat, 8 + 13 * s.beat + 7 * s.go] }, head: face };
          face.r = -3 + 6 * there(l - a, 1, 1.5, 2.5, 3.1); face.ly = -.6 * there(l - a, 1, 1.5, 2.5, 3.1);
        } else {
          var u = l - b, q = there(u, 0, 1.2, 1.4, 2.75), grab = soft((u - .15) / .85), turn = 180 * soft((u - 2.6) / 1.5), H = mix(-386, -152, q), hx = -46 * q, bx, by;
          X = STAND; side = turn < 90 ? -1 : 1; th = turn < 90 ? turn : 180 - turn; bx = mix(116, 158, q) - hx; by = mix(H - 8, -60, soft(q * 1.02));
          function foot(L) {
            var A = L ? [[2.75, 3.16, 0, 100], [3.52, 3.94, 100, 180]] : [[3.1, 3.58, 0, 180]], an = 0, lift = 0, i, w; for (i = 0; i < A.length; i++) { w = (u - A[i][0]) / (A[i][1] - A[i][0]); if (w > 0) an = mix(A[i][2], A[i][3], soft(w)); if (w > 0 && w < 1) lift = 14 * sin(PI * w); }
            var f = L ? mix(-15, 21, an / 180) : mix(21, -15, an / 180), wx = -cos(an * RAD) * f + (L ? -1 : 1) * sin(an * RAD) * 13;
            return u < 2.72 ? { f: f - hx, y: -30, r: 0 } : { x: side * wx, s: side * -cos(an * RAD), y: -30 - lift, r: 0, lift: lift };
          }
          p = { psi: th, H: [hx, H], lean: mix(2, 45, q), tuck: q, nf: foot(side < 0), ff: foot(side > 0), na: { T: [bx - 24, 60, by - 12], d: 0, dw: soft((grab - .3) / .7), free: 1 - grab }, fa: { T: [bx, -64, by - 8], d: 18, dw: soft((grab - .3) / .7), free: 1 - grab }, box: { f: bx, y: by, what: what === "plant" ? "lamp" : "plant", sway: 4 * there(u, 1.5, 2.2, 3, 3.9) * sin(u * 5) }, head: face };
          if (u < 1.35) p.box = null;
          face.r = -3 + 24 * q; face.ly = -.5 * q; face.o = .8 - .3 * q;
        }
        return { p: p, X: X, side: side, C: C, up: s ? s.up * TS : 0 };
      }
      function back(x, y, z) { return [x - 30 * z, y - 9 * z]; }
      var HOUSE = (function () {
        var X = 580, G0 = 561, F = G0 - 58, top = F - 446, dt = F - 386, i, far = [], near = [], steps = [];
        function pl(p, ink, more) { return P(poly(p), ink, more); }
        function b(x, y, z) { return back(x, y, z); }
        far.push(pl([b(X, G0, 0), b(X, G0, 2.4), b(X, top, 2.4), b(X, top - 36, 1.2), b(X, top, 0)], "#ccd9e8"));
        far.push(pl([b(X, F, .42), b(X, F, 1.62), b(X, dt - 12, 1.62), b(X, dt - 12, .42)], PAPER), pl([b(X, F, .52), b(X, F, 1.52), b(X, dt, 1.52), b(X, dt, .52)], "#ffe9b3"));
        far.push(pl([b(X, F, .52), b(X, F, 1.52), [b(X, F, 1.52)[0] + 24, b(X, F, 1.52)[1]], [b(X, F, .52)[0], b(X, F, 1.52)[1] + 1]], "#e2c08f"));
        for (i = 1; i < 12; i++) far.push(L("M" + b(X, top + i * 40, 1.66).map(n1).join(" ") + "L" + b(X, top + i * 40, 2.4).map(n1).join(" "), "#b9cadd", 2.4));
        function slab(x0, x1, y0, y1, z0, z1) { return [pl([[x0 - 30 * z0, y0 - 9 * z0], [x0 - 30 * z1, y0 - 9 * z1], [x1 - 30 * z1, y0 - 9 * z1], [x1 - 30 * z0, y0 - 9 * z0]], "#dfe8f1"), pl([[x0 - 30 * z0, y0 - 9 * z0], [x0 - 30 * z1, y0 - 9 * z1], [x0 - 30 * z1, y1 - 9 * z1], [x0 - 30 * z0, y1 - 9 * z0]], "#aebfd3"), pl([[x0 - 30 * z0, y0 - 9 * z0], [x1 - 30 * z0, y0 - 9 * z0], [x1 - 30 * z0, y1 - 9 * z0], [x0 - 30 * z0, y1 - 9 * z0]], "#c4d3e2")]; }
        steps = slab(415, X, G0 - 29, G0, .3, 1.75).concat(slab(475, X, F, G0 - 29, .3, 1.75));
        near.push(pl([b(X, G0, 0), b(X, G0, .3), b(X, F, .3), b(X, F, .42), b(X, dt - 12, .42), b(X, top, .42), b(X, top - 17, .42), b(X, top, 0)], "#ccd9e8"), pl([b(X, F, .42), b(X, F, .52), b(X, dt, .52), b(X, dt - 12, .42)], PAPER), pl([b(X, F, .52), b(X, F, .6), b(X, dt, .6), b(X, dt, .52)], "#5b86bb"));
        for (i = 1; i < 12; i++) near.push(L("M" + b(X, top + i * 40, 0).map(n1).join(" ") + "L" + b(X, top + i * 40, .38).map(n1).join(" "), "#b9cadd", 2.4));
        near.push(R(X, top, 212, 446 + 58, 0, PAPER)); for (i = 1; i < 12; i++) near.push(L("M" + X + " " + (top + i * 40) + "H792", "#dde8f2", 3));
        near.push(R(X, G0 - 30, 212, 30, 0, "#c4d3e2"), R(636, 190, 104, 150, 5, "#b7cbe0"), R(644, 198, 88, 134, 2, "#d6eaf4"), R(685, 198, 6, 134, 0, "#b7cbe0"), R(644, 262, 88, 6, 0, "#b7cbe0"), R(628, 338, 120, 10, 4, "#b7cbe0"), P("M644 198H676C674 232 664 252 644 262ZM732 198H700C702 232 712 252 732 262Z", "#fbfdfe", { opacity: .85 }));
        near.push(R(596, 214, 16, 28, 4, "#e2b160"), L("M604 214V204", "#8fa9c4", 4));
        near.push(pl([[X - 14, top + 6], [800, top + 6], [800, top - 50], [X - 48, top - 50]], "#8fa9c4"), pl([[X - 14, top + 6], [X - 48, top - 50], [X - 36 - 48, top - 2], [X - 36 - 42, top + 2], [X - 47, top - 38], [X - 20, top + 6]], "#7d99b7"));
        return { far: far, steps: steps, near: near };
      })();
      var HEDGE = [P("M22 556C10 520 12 470 28 440C34 422 58 414 76 420C92 408 120 408 134 420C156 414 178 426 184 446C198 474 200 522 190 556Z", LEAF), P("M22 556C10 520 12 470 28 440C30 434 34 430 40 426C34 470 40 520 58 556Z", LEAFD), L("M70 446C76 440 86 440 92 446M118 452C124 446 134 446 140 452M88 486C94 480 104 480 110 486M142 496C148 490 158 490 164 496M66 520C72 514 82 514 88 520M120 530C126 524 136 524 142 530M164 462C168 458 174 458 178 462", LEAFD, 3)];
      function transitions(t) {
        var m = mover(t + 1.72), man = m ? [E(m.X, LANE + 2 - m.up, 44, 5, "#b3c7dc", { opacity: .7 }), G("translate(" + n1(m.X) + " " + LANE + ") scale(" + m.side * TS + " " + TS + ")", [fig(m.p, m.C)])] : [];
        return [floor(), G("", HOUSE.far), G("", HOUSE.steps), R(30, 384, 84, 62, 4, "#dcc099"), R(30, 384, 84, 11, 4, "#c6a87c"), R(66, 384, 12, 22, 0, "#f8efdf"), R(44, 336, 62, 48, 4, "#eedbbd"), R(44, 336, 62, 10, 4, "#dcc099"), R(69, 336, 11, 18, 0, "#fbf5ea"), G("", man), G("translate(9 0)", HEDGE), ["mask", { id: "is-fade", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 800, height: 600 }, [R(0, 0, 800, 600, 0, "url(#is-out)")]], ["linearGradient", { id: "is-out", gradientUnits: "userSpaceOnUse", x1: 725, y1: 0, x2: 792, y2: 0 }, [["stop", { offset: 0, "stop-color": "#fff" }], ["stop", { offset: 1, "stop-color": "#000" }]]], ["g", { mask: "url(#is-fade)" }, HOUSE.near]];
      }
      var PROUD = copy(FIVE.joy);
      PROUD.over = function (on, C, p, rear, flat, sx) {
        var g = p.g, e = Math.max(on(9, 30)[0], sx + 25.5 * C.aw), n = on(1, -7);
        function f(x, y) { return [e + x, flat(0, y)[1]]; }
        var edge = D("C", on(17, 190), on(15 + 2 * g, 130), on(12 + 2 * g, 88 + 9 * g), "C", on(11 + 2 * g, 74 + 6 * g), f(1, 58), f(1, 32), "C", f(1, 12), mid(n, f(0, 4), .55), n);
        return [P(D("M", rear(17, -11), "C", rear(33, -8), rear(44, 6), rear(43, 32), "C", rear(43, 70), rear(33, 118), rear(38, 176), "C", rear(40, 200), rear(41, 220), rear(42, 234 + 3 * g), "C", rear(20, 241 + 3 * g), on(-4, 241 + 3 * g), on(14, 238 + 3 * g)) + edge + "Z", C.top), L(D("M", on(14, 238 + 3 * g)) + edge, C.topd, 2.2)];
      };
      function proud(t) {
        var n = LEN.esteem, pull = there(t, .25, 1.1, 1.4, 2.3), free = loop(t, n, 2, 3.1, 13.4, 14.8), toUs = there(t, 2.7, 4.2, 4.8, 6.2), away = there(t, 5.4, 6.9, 7.5, 8.9), up = there(t, 8.2, 9.9, 10.7, 12.4), pat = there(t, 9.5, 9.9, 10, 10.4) + there(t, 10.1, 10.5, 10.55, 10.95), tall = loop(t, n, 11.3, 12.7, 14, 16.2), air = .5 - .5 * cos(t / n * 6 * PI);
        var psi = -30 * toUs + 32 * away, le = 1.2 - 1.8 * tall + .6 * up, H = -386.5 - .6 * tall + 1.5 * (toUs + away), hx = 5 * toUs - 6 * away - 3 * up, ny = H - 194, nf = 194 * sin(le * RAD), g = pull * (1 - free);
        function edge(x, l, y) { return [nf + x, l, ny + y]; }
        function m3(a, b, w) { return [mix(a[0], b[0], w), mix(a[1], b[1], w), mix(a[2], b[2], w)]; }
        var near = up > 0 ? m3(m3(edge(11, 36, 229), edge(40, 98, 26), up), m3(edge(40, 98, 26), edge(-46 - 6 * pat, 34, -66 - 8 * pat), up), up) : edge(13 + 2 * g, 32, 84 + 9 * g);
        return { psi: psi, H: [hx, H], lean: le, up: 3 * tall + 2 * pull + 1.2 * air, g: g,
          nf: { f: -20 - hx + 5 * toUs, y: -30 - 9 * toUs, r: 11 * toUs }, ff: { f: 28 - hx - 3 * away, y: -30 - 8 * away, r: 10 * away },
          na: { T: near, free: up > 0 ? 1 - soft(up * 3) : free, pole: [-.45 - .75 * up, 1 - .3 * up, .35 + .15 * up], c: mix(1, .15, free), h: -10 * up }, fa: { T: edge(43 + 2 * g, -20, 82 + 9 * g), free: free, pole: [-.2, -1, .4], c: mix(1, .15, free) },
          head: { x: 0, y: 0, turn: 0, r: -3 - 8 * tall + 5 * up - 2 * toUs + 2 * away, o: n2(hold(.5 + .5 * Math.max(tall, toUs * .7) - .2 * away, 0, 1)), sq: 0, br: .6 + .4 * tall, f: .02 + .05 * pat, ly: .2 } };
      }
      function esteem(t) {
        function foot(x, y) { return [P("M" + (x - 34) + " " + y + "C" + (x - 34) + " " + (y - 10) + " " + (x - 18) + " " + (y - 13) + " " + (x - 7) + " " + (y - 17) + "H" + (x + 7) + "C" + (x + 18) + " " + (y - 13) + " " + (x + 34) + " " + (y - 10) + " " + (x + 34) + " " + y + "Z", WOODD)]; }
        return [floor(), shadow(246, 62), E(562, 558, 134, 8, SHADE),
          R(468, 236, 11, 312, 5, WOODD), R(645, 236, 11, 316, 5, WOODD), R(474, 528, 176, 9, 3, WOODD), G("", foot(473.5, 557)), G("", foot(650.5, 561)),
          ["g", { transform: "translate(562 296) skewY(1.3)" }, [R(-82, -226, 164, 446, 26, WOOD), R(-69, -213, 138, 420, 16, "#d6eaf4"),
            ["clipPath", { id: "is-glass" }, [R(-69, -213, 138, 420, 16, "#fff")]], ["g", { "clip-path": "url(#is-glass)" }, [P("M-69 178H69V207H-69Z", "#c0d5e8"), P("M-69 -60L20 -213H54L-69 -6ZM-69 26L69 -212V-184L-69 54Z", "#fff", { opacity: .34 }), G("translate(3 197) skewY(-1.3) scale(-.53 .53)", [fig(proud(t), PROUD)])]]]],
          ["circle", { cx: 473.5, cy: 296, r: 9, fill: WOOD }], ["circle", { cx: 650.5, cy: 298, r: 9, fill: WOOD }],
          G("translate(246 556) scale(.62)", [fig(proud(t), PROUD)])];
      }
      var CALM = copy(FIVE.mia);
      function stress(t) {
        var n = LEN.stress, k = .62, air = there(t, 1.7, 3.6, 4, 6.6) + .8 * there(t, 13, 14.2, 14.4, 17), take = there(t, 7.7, 8.7, 13.2, 14.1), lift = there(t, 8.8, 10.3, 11.6, 13), sip = there(t, 10.2, 10.7, 11.2, 11.7), look = there(t, 7.2, 7.9, 12.9, 13.7), closed = t < 7.2 || t > 13.5 || (t > 10.4 && t < 11.5) || (t > 8.5 && t < 8.62) ? 1 : 0;
        air = Math.max(air, .8 * there(t + n, 13, 14.2, 14.4, 17));
        var b1 = t > 14.4 ? soft((t - 14.5) / 1.4) : 1, g1 = t < 2 ? soft((t - .2) / 1.6) : t > 14.4 ? 0 : 1, b2 = t > 8 ? 0 : soft((t - 4) / 2.4), g2 = soft((t - 6.3) / 1.5), oh = loop(t, n, 14.1, 14.6, 16.6, 17.2) + there(t, 3.8, 4.3, 6.2, 6.9);
        CALM.dp = 37 * (1 + .07 * air);
        var N = [2 * air + 9 * take - 5 * lift, -408 - 6 * air + 1.5 * take], r = -3 - 3 * air + 9 * look - 9 * lift - 7 * sip, a = Math.atan2(N[1] + 214, N[0] + 6) + PI / 2;
        var J = [N[0] + 3 * cos(a) + 16 * sin(a), N[1] + 3 * sin(a) - 16 * cos(a)], lips = turned([J[0] + 40, J[1] - 19], J, r), rest = [(438 - 296) / k, (344.5 - 556) / k], tilt = -9 * lift - 20 * sip, off = turned([25, 19], [0, 0], tilt);
        var mug = [mix(rest[0], lips[0] + off[0], lift) + 6 * sin(PI * lift), mix(rest[1], lips[1] + off[1], lift) - 16 * sin(PI * lift)], q = turned([-24, 8], [0, 0], tilt), at1 = [178, -329], hold1 = [mug[0] + q[0], mug[1] + q[1]];
        var p = { H: [-6, -214], N: N, un: 2 * air, uf: 3 * air, front: 1, fl: [196, 0, 184, -212], nl: [166, 0, 172, -206], ft: function () { return [mix(at1[0], hold1[0], take), mix(at1[1], hold1[1], take) - 16 * sin(PI * take)]; }, fd: mix(4, -14 + tilt - 30 * lift, take), fa: [0, 0, mix(.1, .62, take), 0], nt: function (on) { return on(1.5 * air, 62); }, na: [0, 0, 0, 0, 0, 1.06],
          head: { x: 0, y: 0, r: r, o: 0, oh: n2(hold(oh + .4 * sip, 0, 1)), sq: 0, calm: closed, br: .3 + .3 * look, f: .02, ly: -1.1 * look }, item: [G("translate(" + n1(mug[0]) + " " + n1(mug[1]) + ") " + rot(tilt), [L("M20 -13C36 -16 36 13 19 11", PAPER, 7), P("M-21 -25H21V14C21 21 16 25 10 25H-10C-16 25 -21 21 -21 14Z", PAPER), P("M-21 -25H21V-18H-21Z", "#d9e5f0")])] };
        var steam = [], i, f, cup = [296 + mug[0] * k, 556 + mug[1] * k - 16];
        for (i = 0; i < 3; i++) { f = wrap(t / 4 + i / 3, 1); steam.push(L("M0 0C-5 -7 5 -12 0 -19", LINE, 3, { transform: "translate(" + n1(cup[0] - 5 + 5 * i + 2 * sin(f * 5 + i)) + " " + n1(cup[1] - 5 - 26 * f) + ")", opacity: n2(sin(PI * f) * (1 - .85 * lift)) })); }
        function puff(b, g) { return G("translate(" + n1(28 * g) + " " + n1(-7 * g) + ")", [L("M328 279C350 271 372 288 398 278C424 268 422 246 406 247C394 248 396 261 407 261", LINE, 4.5, { pathLength: 100, "stroke-dasharray": n1(100 * b) + " 200", opacity: n2(hold(b * 8, 0, 1) * (1 - g)) }), L("M328 284C354 285 376 302 408 295C432 290 448 298 468 292", LINE, 4.5, { pathLength: 100, "stroke-dasharray": n1(100 * hold(b * 1.1 - .1, 0, 1)) + " 200", opacity: n2(hold(b * 8 - .8, 0, 1) * (1 - g)) })]); }
        return [floor(), G("translate(-24 0)", [shadow(330, 120), shadow(528, 80),
          R(222, 300, 13, 258, 5, WOODD), P("M214 262C220 256 232 256 236 262L240 372H226Z", WOOD), R(354, 446, 12, 112, 5, WOODD), R(236, 446, 12, 112, 5, WOODD),
          put(p, CALM, 296, 556, 1),
          R(222, 434, 150, 15, 7, WOOD), R(222, 446, 13, 112, 5, WOOD), R(350, 446, 13, 112, 5, WOOD),
          R(520, 372, 16, 172, 4, WOODD), P("M472 556C480 542 508 538 528 538S576 542 584 556Z", WOOD), R(384, 360, 288, 15, 7.5, WOOD),
          R(560, 353, 78, 7, 2, PAPER), L("M563 356.500H635", "#d5e0ec", 2), R(552, 346, 90, 7.5, 3.5, "#8fa9c4"), R(552, 342, 90, 5.5, 2.7, "#b7cbe0"),
          G("", steam), puff(b1, g1), puff(b2, g2),
          L("M528 34V128", "#8fa9c4", 4), P("M476 190C476 152 498 128 528 128S580 152 580 190Z", "#5b86bb"), P("M476 190H580V197H476Z", "#4a73a6"), E(528, 198, 15, 8, "#ffe9b0")])];
      }
      var FIVES = {
        stress: stress,
        depression: depression,
        codependency: function (t) {
          var n = LEN.codependency, w = t / n * 2 * PI, a1 = loop(t, n, 13.2, 14.6, 20.4, 21.8), b1 = there(t, 7, 8.4, 12, 13.4), f = 7 * t / n + .13;
          var beatA = a1 * (sin(w * 5) + .5 * sin(w * 8 + 1)), beatB = b1 * (sin(w * 6 + 2) + .4 * sin(w * 9)), nodB = there(t, 2.2, 2.7, 2.8, 3.4) + there(t, 4.6, 5.1, 5.2, 5.8), nodA = there(t, 9, 9.5, 9.6, 10.2) + there(t, 11.4, 11.9, 12, 12.6), sa = 3 * sin(w), sb = 3 * sin(w * 2 + 1.3);
          function umb(ink, dk, sway) { /* in the person's own measure, handle in the hand, leaning back a little so that the head is dry */
            return [G(rot(TILT + sway, GRIP[0], GRIP[1]), [L("M112 -470V-826", "#6f7f92", 7), L("M112 -474V-428C112 -410 92 -410 92 -426", WOODD, 9), G("translate(0 " + -LIFT + ")", [P("M112 -866C-10 -866 -76 -798 -86 -722C-66 -740 -38 -740 -20 -722C0 -742 26 -742 46 -722C66 -744 156 -744 178 -722C198 -742 224 -742 244 -722C262 -740 290 -740 310 -722C300 -798 234 -866 112 -866Z", ink), L("M112 -862C68 -828 50 -778 46 -726M112 -862C156 -828 174 -778 178 -726M104 -864C26 -844 -10 -788 -20 -726M120 -864C198 -844 234 -788 244 -726", dk, 3.4), L("M112 -866V-880", "#6f7f92", 8)])])]; }
          var a = { H: [2 + sa, -384], N: [8 + .7 * sa, -576], fl: [50, 0, 42, -200], nl: [-44, 22, 2, -204], fa: [mix(8, 32, a1) + 3 * beatA, mix(34, 108, a1) + 13 * beatA, .1, 14 - 8 * beatA], na: [0, 80, 1, 0], head: { x: 0, y: 0, r: -1.5 * beatA + 6 * nodA, o: n2(mix(.35, .62 + .2 * sin(w * 21), a1)), sq: 0, br: n2(.6 + .3 * a1), f: .06, ly: 0 }, item: umb("#e2b160", "#cb9945", 0) };
          var b = { H: [0 + sb, -384], N: [8 + .7 * sb, -578], fl: [44, 0, 38, -200], nl: [-40, 20, 0, -204], fa: [mix(4, 30, b1) + 3 * beatB, mix(20, 100, b1) + 12 * beatB, .15, 10 * b1 - 6 * beatB], na: [0, 80, 1, 0], head: { x: 0, y: 0, r: 2 + 6 * nodB - 1.5 * beatB, o: n2(mix(.35, .62 + .2 * sin(w * 19), b1)), sq: 0, br: n2(.5 + .3 * b1), f: .02, ly: 0 }, item: umb("#8f84bb", "#776ca6", 0) };
          a.nt = function () { return [90, -428]; }; b.nt = a.nt;
          var r = rain(f);
          return [["linearGradient", { id: "is-rain", gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 0, y2: 44 }, [["stop", { offset: 0, "stop-color": "#93b6d6", "stop-opacity": 0 }], ["stop", { offset: 1, "stop-color": "#93b6d6" }]]], floor(), E(398, 562, 80, 8, "#a9cde3"), G("", r.rings), shadow(176, 60), shadow(624, 60), put(a, FIVE.kate, 172, 556, 1, UK), put(b, FIVE.sam, 628, 556, -1, UK), G("", r.drops), G("", drips(f * 2 / 7 * 2))];
        },
        transitions: transitions,
        esteem: esteem
      };
      return { scenes: FIVES, length: LEN };
    })();
    function make(e) { var n = document.createElementNS(NS, e[0]), k; n._a = {}; for (k in e[1]) { n._a[k] = e[1][k]; n.setAttribute(k, e[1][k]); } n._k = e[2] ? e[2].map(function (c) { return n.appendChild(make(c)); }) : []; n._t = e[0]; return n; }
    function same(n, e) {
      var a = e[1], k, kids = e[2] || [];
      for (k in a) if (n._a[k] !== a[k]) { n._a[k] = a[k]; n.setAttribute(k, a[k]); }
      for (k in n._a) if (!(k in a)) { delete n._a[k]; n.removeAttribute(k); }
      kids.forEach(function (c, i) {
        var o = n._k[i], fresh;
        if (o && o._t === c[0] && o._k.length === (c[2] ? c[2].length : 0)) { same(o, c); return; }
        fresh = make(c); if (o) n.replaceChild(fresh, o); else n.appendChild(fresh); n._k[i] = fresh;
      });
      while (n._k.length > kids.length) n.removeChild(n._k.pop());
    }
    function group(svg) {
      var home = svg.querySelector(".crew-sit"), leaves = Leaves(svg), tree = make(crew(0)), start = null, now = 0;
      home.textContent = ""; home.appendChild(tree);
      function inView() { var r = home.getBoundingClientRect(); return r.top + r.height * .55 < innerHeight && r.bottom - r.height * .45 > 0; }
      function rustle(c) { var u = now - .1 - Math.hypot(c[0] - 950, c[1] - 520) / 900; return (.45 * soft((u - 1.7) / .3) + .55 * soft((u - 2.6) / .4)) * (1 - soft((u - 4.2) / 1.8)); }
      function draw(t) {
        if (svg.lifeHeld) start = 0; else if (start === null && inView()) start = t;
        now = start === null ? 0 : t - start;
        same(tree, crew(now)); leaves(t, rustle);
        return now;
      }
      draw.away = function () { if (start !== null && now > 1) { start = null; draw(0); } };
      return draw;
    }
    function turns(strip) {
      var all = Array.prototype.map.call(strip.querySelectorAll("svg[data-scene]"), function (svg) { return { svg: svg, name: svg.getAttribute("data-scene"), on: false, t: 0 }; }), last = 0;
      function show(o) {
        var e = G("", ISSUES.scenes[o.name](o.t));
        if (o.tree) same(o.tree, e); else { o.tree = make(e); o.svg.textContent = ""; o.svg.appendChild(o.tree); }
      }
      var eye = new IntersectionObserver(function (list) { list.forEach(function (e) { all.forEach(function (o) { if (o.svg === e.target) o.on = e.isIntersecting; }); }); });
      all.forEach(function (o) { eye.observe(o.svg); });
      return function (t) {
        var step = t - last; last = t;
        all.forEach(function (o) {
          if (strip.lifeHeld) o.t = wrap(t, ISSUES.length[o.name]); else if (o.on && step > 0) o.t = wrap(o.t + step, ISSUES.length[o.name]); else return;
          show(o);
        });
        return t;
      };
    }
    return { group: group, turns: turns };
  })();

  var TELL = 15, OPEN = [128, -120, -24, 1], LOW = [96, -92, 4, 0.5];
  var TALK = [[0].concat(OPEN), [1.0, 140, -134, -30, 1], [1.8, 126, -116, -8, 1], [2.7, 142, -138, -34, 1], [3.6, 128, -118, -14, 1], [5.0].concat(LOW), [9.6].concat(LOW), [10.8, 136, -130, -28, 1], [11.7, 124, -112, -8, 1], [12.7, 140, -136, -32, 1], [14.2].concat(OPEN), [15].concat(OPEN)];
  var NODS = { teller: [[0.9, 0.9, 2], [2.6, 0.9, -2], [6.2, 1.1, 3], [7.8, 1.0, 2.4], [10.7, 0.9, 2], [12.6, 0.9, -2]], listener: [[1.9, 1.0, 3.4], [3.8, 0.9, 2.6], [5.9, 0.9, -2], [11.6, 1.0, 3.2], [13.4, 0.9, 2.4]] };
  var SAYS = { teller: [[0.3, 4.4], [10.2, 14.4]], listener: [[5.4, 8.4]] };
  function Street(svg) {
    var width = svg.viewBox.baseVal.width, small = width < 1000, P = {}, W = {}, leaves = Leaves(svg), young = svg.querySelector(".yt"), yo = young.getAttribute("data-o"), rain = svg.querySelector(".rain"), rv = rain.getAttribute("data-r").split(",").map(Number);
    function get(s) { return Array.prototype.slice.call(svg.querySelectorAll(s)); }
    get(".w").forEach(function (g) { var n = g.getAttribute("data-w"); W[n] = Walker(g, GAIT[n]); });
    get(".p").forEach(function (g) { P[g.getAttribute("data-p")] = { head: Head(g.querySelector(".kh")), near: Arm(g.querySelector(".an")), away: Arm(g.querySelector(".af")), lean: Lean(g), mug: g.querySelector(".mug"), can: g.querySelector(".can") }; });
    var drops = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function () { var p = document.createElementNS(NS, "path"); p.setAttribute("fill", "none"); p.setAttribute("stroke", "#7fa9d6"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-width", n1(4.6 * rv[2])); rain.appendChild(p); return p; });

    function talking(t) {
      var r = wrap(t, TELL), h = pose(TALK, r), sip = visit(r - 9.0, 1.3, 1.0, 1.4), low = 5 * sin(t * 1.3);
      P.teller.near([h[0], h[1]], h[2], h[3]);
      P.teller.lean(1.3 * (visit(r - 0.2, 1.2, 2.6, 1.4) + visit(r - 10, 1.2, 2.4, 1.4)));
      P.teller.head(nods(NODS.teller, r), talk(SAYS.teller, r));
      var x = mix(106, 74, sip) + 10 * sin(PI * sip), y = mix(-94, -212, sip) + low * 0.3 * (1 - sip), roll = -16 * sip, a = turned([x - 34, y - 18], [x, y - 20], roll), b = turned([x - 26, y - 25], [x, y - 20], roll), dir = mix(-14, -44, sip);
      set(P.listener.mug, "transform", "translate(" + n1(x) + " " + n1(y) + ") rotate(" + n1(roll) + " 0 -20) scale(.92)");
      P.listener.near(a, dir, undefined, mix(112, 92, sip));
      P.listener.away(b, dir, undefined, mix(112, 92, sip));
      P.listener.lean(0.5 * sin(t * 0.7));
      P.listener.head(nods(NODS.listener, r) - 4 * visit(r - 10.0, 0.4, 0.5, 0.5), talk(SAYS.listener, r));
    }
    function water(t) {
      var r = wrap(t, 9), up = visit(r - 0.4, 1.3, 3.8, 1.4), tip = visit(r - 1.2, 0.9, 2.7, 0.8), W = [mix(128, 132, up), mix(-62, -92, up)], roll = 34 * tip, k = rv[2], lean = 2 * up;
      P.grandma.lean(lean);
      P.grandma.near(W, mix(24, 6, up));
      set(P.grandma.can, "transform", "translate(" + n1(W[0] + 12) + " " + n1(W[1] + 2) + ") rotate(" + n1(roll) + ")");
      P.grandma.away([mix(46, 58, up), 12], 74);
      P.grandma.head(3 * tip - 6 * visit(r - 6.4, 0.7, 0.8, 0.7), 0);
      var tipAt = turned([W[0] + 94, W[1] + 32], [W[0] + 12, W[1] + 2], roll); tipAt = turned(tipAt, [0, 0], lean);
      var hx = rv[0] - 268 * k, hy = rv[1] - 378 * k, sx = hx + tipAt[0] * k, sy = hy + tipAt[1] * k, fall = rv[1] - 4 * k - sy;
      drops.forEach(function (d, i) {
        var u = wrap(t * 1.7 + i / drops.length, 1), born = r - u / 1.7, on = born > 1.9 && born < 4.95, s = (i % 3 - 1) * 7 * k, v = u * u;
        if (!on) { set(d, "opacity", 0); return; }
        var x = sx + s * 0.5 + (14 * k + s) * u, y = sy + fall * (0.35 * u + 0.65 * v), l = (15 + 24 * u) * k;
        set(d, "opacity", n2(Math.min(1, u * 8, (1 - u) * 9)));
        set(d, "d", "M" + n1(x) + " " + n1(y) + "l" + n1(1.2 * k) + " " + n1(Math.min(l, rv[1] - y)));
      });
      set(young, "transform", "rotate(" + n2(0.5 * sin(t * 1.2) + 0.9 * tip * sin(t * 3.1)) + " " + yo + ")");
      var pt = visit(r - 4.6, 1.0, 2.0, 1.1), q = 6 * sin(t * 5.2) * visit(r - 5.6, 0.4, 0.8, 0.5);
      P.boy.near([mix(14, 122, pt) + 26 * sin(PI * pt) + q * 0.4, mix(12, -236, pt) + q], mix(84, -46, pt));
      P.boy.away([40, 16], 76);
      P.boy.lean(2 * tip - 1.5 * pt);
      P.boy.head(8 * tip * (1 - pt) - 9 * pt, 0.8 * talk([[5.4, 7.0]], r));
    }
    var edge = small ? 40 : 60, all = width + 2 * edge, gap = { man: 6, woman: small ? 1.5 : 4 };
    function place(n, t) {
      var w = W[n], len = all / w.speed, start = (w.dir > 0 ? w.x0 + edge : width + edge - w.x0) / w.speed, u = wrap(t + start, len + gap[n]);
      return u > len ? null : { t: u, x: w.dir > 0 ? -edge + w.speed * u : width + edge - w.speed * u };
    }
    return function (t) {
      var at = {}, info = {}, near = 0;
      if (P.teller) talking(t);
      water(t);
      leaves(t);
      Object.keys(W).forEach(function (n) { at[n] = place(n, t); });
      if (at.man && at.woman) near = visit(170 - (at.man.x - at.woman.x), 50, 14, 60);
      Object.keys(W).forEach(function (n) {
        if (!at[n]) { W[n].hide(); return; }
        info[n] = { x: at[n].x, legs: W[n].set(at[n].t, at[n].x, near * (n === "man" ? 9 : 7)) };
      });
      return info;
    };
  }

  function run(svg, draw, clock) {
    var last = 0, frame = 0, seen = false, inMenu = svg.classList.contains("m-pic");
    svg.lifeAt = function (t) { svg.lifeHeld = true; check(); return draw(t); };
    draw(clock);
    function tick(ms) {
      clock += Math.min(0.05, (ms - last) / 1000 || 0);
      last = ms;
      draw(clock);
      frame = requestAnimationFrame(tick);
    }
    function check() {
      var open = document.documentElement.classList.contains("menu-open"), go = seen && !document.hidden && open === inMenu && !svg.lifeHeld;
      if (go && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
      if (!go && frame) { cancelAnimationFrame(frame); frame = 0; }
    }
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; if (!seen && draw.away) draw.away(); check(); }).observe(svg);
    new MutationObserver(check).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", check);
  }
  Array.prototype.forEach.call(document.querySelectorAll(".lift"), function (s) { run(s, Crew.group(s), 0); });
  Array.prototype.forEach.call(document.querySelectorAll(".strip"), function (s) { run(s, Crew.turns(s), 0); });
  Array.prototype.forEach.call(document.querySelectorAll(".scene, .m-pic"), function (s) { run(s, Street(s), 0); });
})();
