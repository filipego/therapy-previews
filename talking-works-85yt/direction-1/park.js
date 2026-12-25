(function (root, rig) {
  if (typeof module === "object" && module.exports) { module.exports = rig; return; }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.IntersectionObserver) return;
  live(rig);

  function live(R) {
    var n1 = R.n1, mix = R.mix, limb = R.limb, RAD = R.RAD, PI = Math.PI;
    function soft(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * t * (t * (t * 6 - 15) + 10); }
    function turned(p, o, deg) { var c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c]; }
    function wrap(v, n) { return ((v % n) + n) % n; }
    function list(s, c) { return Array.prototype.slice.call(c.querySelectorAll(s)); }
    function put(el, a, v) { if (el) el.setAttribute(a, v); }

    function Arm(groups) {
      var spec = JSON.parse(groups[0].getAttribute("data-a")), all = groups[0].classList.contains("a3") ? groups[0].children : null;
      var back = groups[0].classList.contains("a3b") ? groups[0].children : null, front = groups[1] ? groups[1].children : null, hand = (all || front)[0], h = hand.children, k = spec.c < 1 ? 1 : 0;
      function sleeve(kids, i, m) { put(kids[i], "d", m.d); put(kids[i + 1], "d", m.a); put(kids[i + 2], "d", m.b); if (m.c) put(kids[i + 3], "d", m.c); }
      return function (W, ha, o) {
        var a = R.armShape(spec, W, ha, o), i;
        put(hand, "transform", a.hand);
        for (i = 0; i < 4; i++) put(h[i], "d", a.shape.f[i]);
        put(h[4], "d", a.shape.p); put(h[5], "d", a.shape.t); put(h[6], "opacity", a.shape.s);
        if (all) { if (k) put(all[1], "d", a.bare); sleeve(all, 1 + k, a.back); } else { sleeve(back, 0, a.back); sleeve(front, 1, a.front); }
      };
    }
    function Leg(g) {
      var spec = JSON.parse(g.getAttribute("data-l")), shoe = g.children[0], leg = g.children[1], v = R.view(spec.y, spec.p), J = spec.j, a0 = v.apply(null, J[2]);
      return function (deg) {
        var c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), F = J[2][0] - J[1][0], U = J[2][1] - J[1][1], A = [J[1][0] + F * c - U * s, J[1][1] + F * s + U * c, J[2][2]], a = v.apply(null, A);
        put(leg, "d", limb([v.apply(null, J[0]), v.apply(null, J[1]), a], spec.w, 54, true, false).d);
        put(shoe, "transform", "translate(" + n1(a[0] - a0[0]) + " " + n1(a[1] - a0[1]) + ") rotate(" + n1(-deg * v.c) + " " + n1(a0[0]) + " " + n1(a0[1]) + ")");
      };
    }
    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function Turner(g, v) {
      var O = g.getAttribute("data-o").split("|").map(function (s) { return s.split(" ").map(Number); }), C = g.getAttribute("data-c").split(" ").map(function (s) { return s.split(",").map(Number); });
      var q = function (s) { return g.querySelector(s); }, ck = list(".ck", g), ey = list(".ey", g), bw = list(".bw", g), er = list(".er", g), lips = q(".mo"), ink = lips.getAttribute("stroke"), N = O[0].length, was = -1;
      function curls(f) { return C.map(function (c) { var r = c[3] * f(c), x = -6 + c[0] * co - c[2] * si; return r < 0.5 ? "" : "M" + n1(x - r) + " " + c[1] + "a" + n1(r) + " " + n1(r) + " 0 1 0 " + n1(2 * r) + " 0a" + n1(r) + " " + n1(r) + " 0 1 0 " + n1(-2 * r) + " 0"; }).join(""); }
      var co, si;
      return function (nod, say, deg, lid) {
        put(g, "transform", "translate(" + v[0] + " " + v[1] + ") rotate(" + n1(nod * (deg > 90 ? -0.6 : 1)) + " 0 -8)");
        var w = clamp(deg / 45), m = clamp((deg - 45) / 90), d = "", i, a, r;
        co = Math.cos(deg * RAD); si = Math.sin(deg * RAD);
        function X(phi) { return -6 + 33 * Math.cos((deg + phi) * RAD); }
        function S(phi) { return Math.sin((deg + phi) * RAD); }
        if (deg !== was) {
          for (i = 0; i < N; i++) {
            a = 2 * PI * i / N; r = mix(O[0][i], mix(O[1][i], O[1][(N * 1.5 - i) % N], m), w);
            d += (i ? "L" : "M") + n1(-5 + r * Math.cos(a)) + " " + n1(-52 + r * Math.sin(a));
          }
          put(q(".so"), "d", d + "Z");
          put(q(".hb"), "d", curls(function () { return 1; }));
          put(q(".hf"), "d", curls(function (c) { return soft((c[0] * si + c[2] * co + 14) / 14); }) || "M0 0");
          [1, -1].forEach(function (s, j) {
            var x = X(27 * s), f = clamp(S(27 * s) * 2.2 + 0.25), h = 7.6 * f, y = mix(-64.6, -61.8, w), c = S(47 * s);
            put(ey[j], "cx", n1(x)); put(ey[j], "cy", n1(mix(-52, -49, w))); put(ey[j], "rx", n1(3 * f));
            put(bw[j], "d", "M" + n1(x - h) + " " + n1(y) + "Q" + n1(x) + " " + n1(y - 4.4 * f) + " " + n1(x + h) + " " + n1(y)); put(bw[j], "stroke-opacity", f > 0.15 ? 1 : 0);
            put(ck[j], "cx", n1(X(47 * s))); put(ck[j], "cy", n1(mix(-35, -32.4, w))); put(ck[j], "rx", n1(6.8 * clamp(0.6 + 0.9 * c)));
            c = S(92 * s); put(er[j], "transform", "translate(" + n1(X(92 * s)) + " -46.5) scale(" + n1(10 * s * clamp(c * 1.7)) / 10 + " 1)"); put(er[j], "opacity", c > 0.06 ? 1 : 0);
          });
          put(q(".ns"), "transform", "translate(" + n1(-6 + 34 * co) + " 0) scale(" + Math.round(100 * Math.max(-1, Math.min(1, co / 0.6))) / 100 + " 1)"); put(q(".ns"), "stroke-opacity", Math.round(100 * clamp((deg - 16) / 14)) / 100);
          was = deg;
        }
        var z = clamp(deg / 32), left = X(18), right = X(-18), mid1 = (left + right) / 2, o = say < 0.06 ? 0 : say;
        function pair(x, y, x2, y2) { return n1(mix(x, x2, z)) + " " + n1(mix(y, y2, z)); }
        put(lips, "d", !o ? "M" + pair(27.5, -24.6, left, -21.6) + "Q" + pair(32, -21, mid1, -16.9) + " " + pair(38, -24.3, right, -21.6)
          : "M" + pair(27.5, -24.8, left + 0.6, -21.6) + "Q" + pair(32, -23, mid1, -20) + " " + pair(38, -24.8, right - 0.6, -21.6) + "L" + pair(38 - o * 0.8, -24 + o * 3.2, right - 0.6, -21.6) + "Q" + pair(32, -21 + o * 5, mid1, -17 + o * 6.5) + " " + pair(27.5, -24.8, left + 0.6, -21.6) + "Z");
        put(lips, "fill", o ? ink : "none");
        ey.forEach(function (e) { put(e, "ry", n1(4.3 * (1 - 0.82 * (lid || 0)))); });
      };
    }
    function Head(g, behind) {
      var v = g.getAttribute("data-h").split(",").map(Number), kind = g.getAttribute("data-v") || "side", lips = g.querySelector(".mo"), rest = lips && lips.getAttribute("d"), ink = lips && lips.getAttribute("stroke");
      if (kind === "turn") return Turner(g, v);
      var face = list(".fc", g), eyes = list(".ey", g).map(function (e) { return [e, +e.getAttribute("ry")]; }), was = 0, shut = 0;
      return function (nod, say, look, lid) {
        var half = kind === "half", t = "translate(" + v[0] + " " + v[1] + ") scale(" + v[2] + ") rotate(" + n1(v[3] + nod * (half ? 0.55 : 1)) + " 0 -8)";
        put(g, "transform", t); put(behind, "transform", t);
        if (half) face.forEach(function (f) { put(f, "transform", "translate(" + n1((look || 0) * 2) + " " + n1(nod * 0.62) + ")"); });
        say = say < 0.06 ? 0 : say;
        if (lips && (say || was)) {
          put(lips, "d", !say ? rest : half ? "M8 -21.500Q14.500 -20 21 -21.800Q20 " + n1(-19 + say * 3.6) + " 14.500 " + n1(-18.4 + say * 3.8) + "Q9 " + n1(-19 + say * 3.6) + " 8 -21.500Z"
            : "M38 -24.8Q32 -23 27.5 -24.8Q32 " + n1(-21 + say * 5) + " " + n1(38 - say * 0.8) + " " + n1(-24 + say * 3.2) + "Z");
          put(lips, "fill", say ? ink : "none");
        }
        was = say;
        if (lid || shut) eyes.forEach(function (e) { put(e[0], "ry", n1(e[1] * (1 - 0.82 * (lid || 0)))); });
        shut = lid;
      };
    }

    var TELL = {
      elder: [[0.2, 116, 47, 40, 12, 0], [1.3, 148, 108, 46, -30, 1], [2.2, 138, 88, 58, -8, 1], [3.1, 152, 118, 38, -36, 1], [4, 140, 92, 56, -12, 1], [4.8, 148, 106, 46, -26, 1], [6.1, 116, 47, 40, 12, 0]],
      auburn: [[7.4, 96, 48, 6, 14, 0], [8.4, 112, 92, 34, -24, 1], [9.2, 104, 76, 44, -6, 1], [10, 114, 96, 32, -28, 1], [11.2, 96, 48, 6, 14, 0]],
      latino: [[0.2, 30, -24, 74, 74, 0], [1.5, 140, 100, 74, -24, 1], [2.4, 128, 78, 88, -2, 1], [3.3, 146, 116, 66, -34, 1], [4.2, 132, 84, 84, -8, 1], [5, 142, 104, 72, -26, 1], [6.5, 30, -24, 74, 74, 0]],
      coat: [[7.2, 22, -26, -78, 80, 0], [8.5, 126, 92, -66, -24, 1], [9.4, 116, 70, -78, 0, 1], [10.3, 130, 104, -58, -34, 1], [11.2, 120, 78, -74, -8, 1], [12.6, 22, -26, -78, 80, 0]],
      girl: [[0.3, 104, 46, 30, 10, 0], [1.1, 116, 88, 74, -20, 1], [1.8, 108, 66, 84, 2, 1], [2.5, 122, 112, 66, -40, 1], [3.3, 110, 72, 80, -4, 1], [4.1, 120, 104, 70, -34, 1], [4.8, 112, 78, 76, -12, 1], [5.9, 104, 46, 30, 10, 0]],
      girl2: [[0.5, 106, 46, -30, 14, 0], [1.4, 138, 142, -76, -40, 1], [2.2, 130, 112, -84, -14, 1], [2.9, 142, 158, -70, -50, 1], [3.8, 132, 118, -82, -18, 1], [4.6, 138, 146, -76, -42, 1], [6.1, 106, 46, -30, 14, 0]],
      grandma: [[7, 112, 46, 18, 4, 0], [8, 142, 92, 28, -26, 1], [8.8, 136, 78, 36, -8, 1], [9.5, 142, 90, 28, -24, 1], [10.6, 112, 46, 18, 4, 0]]
    };
    var GROUP = { elder: 16.5, auburn: 16.5, latino: 18.5, coat: 18.5, girl: 15, grandma: 15, grandpa: 15 };
    var NOD = {
      elder: [[1.2, 0.9, 1.8], [2.9, 0.9, -1.8], [4.5, 0.9, 1.6], [8.6, 1.1, 3], [10.1, 1, 2.4], [13.4, 1.6, -1.8]],
      auburn: [[2.1, 1.1, 5], [4.3, 1, 4], [5.9, 1.2, -4], [8.3, 1, 3], [9.9, 1, -3], [13.6, 1.5, 4]],
      latino: [[1.3, 1, 2], [3.1, 1, -2.2], [4.8, 0.9, 2], [9.2, 1.1, 3.4], [11, 1, 2.6], [15, 1.6, -2]],
      coat: [[2, 1.1, 5], [4, 1, 4], [6.2, 1.2, -4], [8.4, 1, 3], [10.2, 1, -3.4], [11.6, 1, 3], [15.6, 1.5, 4]],
      girl: [[1, 0.7, 4], [2.2, 0.7, -5], [3.6, 0.7, 4], [4.5, 0.7, -4], [8.4, 1, 4], [11.4, 1.1, -4]],
      grandma: [[1.7, 1.1, 5], [3.5, 1, 4], [5.4, 1.2, -4], [8, 1, 3], [9.4, 1, 3], [13, 1.5, -3]],
      grandpa: [[2.7, 1.2, 5], [5, 1.1, 4], [9, 1.2, 4], [11.2, 0.9, 4], [12.2, 0.9, -3]]
    };
    var SAY = { elder: [[0.7, 5.6]], auburn: [[7.7, 10.6]], coat: [[7.7, 12]], girl: [[0.5, 5.4]], grandma: [[7.3, 10]], grandpa: [[10.8, 12.4]] };
    var SWAY = { elder: [0.9, 5.3, 0], auburn: [0.7, 6.1, 2], latino: [0.9, 5.7, 1], coat: [0.7, 6.7, 3], girl: [1.3, 3.9, 0.5], grandma: [0.5, 6.4, 1.5], grandpa: [0.6, 7.1, 4] };
    function pose(K, t) {
      var n = K.length - 1, i, u, a, b;
      if (t <= K[0][0] || t >= K[n][0]) return K[0].slice(1);
      for (i = 1; t > K[i][0]; i++);
      a = K[i - 1]; b = K[i]; u = soft((t - a[0]) / (b[0] - a[0]));
      return a.slice(1).map(function (v, j) { return mix(v, b[j + 1], u); });
    }
    function nod(L, t) { var s = 0; L.forEach(function (n) { var u = (t - n[0]) / n[1]; if (u > 0 && u < 1) s += n[2] * Math.pow(Math.sin(PI * u), 2); }); return s; }
    function say(L, t) {
      var s = 0;
      (L || []).forEach(function (l) { if (t > l[0] && t < l[1]) s = Math.min(1, (t - l[0]) * 4, (l[1] - t) * 4) * Math.max(0, Math.sin(t * 13.1) * 0.62 + Math.sin(t * 21.7 + 1) * 0.38); });
      return s;
    }
    function blink(t, every, from) { var u = wrap(t + from, every) / 0.17; return u < 1 ? Math.sin(PI * u) : 0; }

    var FEET = 372, ON = 0.6, PACE = 74;
    function Swing(g) {
      var v = g.getAttribute("data-a").split(",").map(Number), k = g.children, S = [v[0], v[1]], w = [v[4], v[5], v[6]];
      return function (W, ha) {
        var b = R.bend(S, W, 112, 98, v[2]), m = limb([S, b[0], b[1]], w, 20, true, true);
        put(k[0], "transform", "translate(" + n1(b[1][0] + 6 * Math.cos(ha * RAD)) + " " + n1(b[1][1] + 6 * Math.sin(ha * RAD)) + ") rotate(" + n1(ha) + ")");
        put(k[1], "d", m.d);
        if (k[2]) { put(k[2], "d", R.side(m.A, 0.17)); put(k[3], "d", R.side(m.B, 0.17)); }
      };
    }
    function Walker(g, step, off, calm) {
      var at = g.getAttribute("data-at").split(",").map(Number), x0 = at[0], gy = at[1], k = at[2], q = function (s) { return g.querySelector(s); };
      var body = q(".wb"), arms = [q(".an"), q(".af")].map(Swing), head = Head(q(".kh")), legs = [q(".ln"), q(".lf")], pack = q(".pk"), bag = q(".bg");
      var lw = legs[0].getAttribute("data-l").split(",").map(Number), D = 340 * step, a = 80 * step, beat = D * k / (PACE * at[4]);
      function foot(p, G) {
        var x = a - D * p, tilt, h;
        if (p < 0.1) { tilt = -13 * (1 - soft(p / 0.1)); h = turned([-17, 21], [0, 0], tilt); return [x - 17 - h[0], G - h[1], tilt]; }
        if (p < 0.38) return [x, G - 21, 0];
        tilt = 33 * Math.pow((p - 0.38) / (ON - 0.38), 1.7); h = turned([40, 21], [0, 0], tilt);
        return [x + 40 - h[0], G - h[1], tilt];
      }
      function leg(el, p, G) {
        var o;
        p -= Math.floor(p);
        if (p < ON) o = foot(p, G);
        else {
          var u = (p - ON) / (1 - ON), s = foot(ON - 1e-6, G), e = foot(0, G), m0 = -D * 0.12, m1 = -D * (1 - ON) * 0.55, u2 = u * u, u3 = u2 * u;
          o = [(2 * u3 - 3 * u2 + 1) * s[0] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * e[0] + (u3 - u2) * m1,
            mix(s[1], e[1], soft(u)) - 24 * Math.pow(Math.sin(PI * u), 1.2),
            u < 0.2 ? mix(33, 42, soft(u / 0.2)) : u < 0.85 ? mix(42, -14, soft((u - 0.2) / 0.65)) : mix(-14, -13, (u - 0.85) / 0.15)];
        }
        var A = turned([0, -8], [0, 0], o[2]), an = [o[0] + A[0], o[1] + A[1]], K = R.bend([0, 0], an, 176, 172, -1);
        put(el.children[0], "transform", "translate(" + n1(o[0]) + " " + n1(o[1]) + ") rotate(" + n1(o[2]) + ")");
        put(el.children[1], "d", limb([[0, 0], K[0], K[1]], lw, 54, true, false).d);
        return { shoe: o, reach: Math.hypot(an[0], an[1]), part: p };
      }
      function swing(s) { return [10 + mix(-62, 62, s) * calm, mix(5, -13, s) + 84 * s * (1 - s), 77 + mix(23, -23, s) * calm]; }
      return {
        k: k,
        set: function (t, x, dir, nods, talk, lid, look) {
          var f = t / beat + off, w = 2 * PI * f, bob = 3.4 * Math.cos(2 * w), s = 0.5 - 0.5 * Math.cos(w), n = swing(s), r = swing(1 - s), info;
          g.style.display = "";
          put(g, "transform", "translate(" + Math.round((x - x0) * 100) / 100 + " 0)");
          put(body, "transform", "translate(" + x0 + " " + Math.round((gy - (FEET - bob) * k) * 100) / 100 + ") scale(" + dir * k + " " + k + ")");
          info = [leg(legs[0], f, FEET - bob), leg(legs[1], f + 0.5, FEET - bob)];
          if (bag) {
            var sway = 2 * Math.sin(w - 0.4), h = turned([-14, -10], [6, -206], sway);
            put(bag, "transform", "rotate(" + n1(sway) + " 6 -206)");
            arms[0](h, 74 + sway);
          } else arms[0]([n[0], n[1]], n[2]);
          arms[1]([r[0] + 6, r[1]], r[2]);
          if (pack) put(pack, "transform", "rotate(3) translate(0 " + n1(2 * Math.cos(2 * w - 0.9)) + ") rotate(" + n1(Math.sin(2 * w - 0.6)) + " -46 -186)");
          head(0.9 * Math.cos(2 * w - 0.7) + nods, talk, look || 0, lid);
          return info;
        },
        hide: function () { g.style.display = "none"; }
      };
    }
    var START = 3.15, GAIT = { pack: [1.02, 0.07, 0.6], curly: [0.96, 0.65, 1] };
    var BACK = [[1.3, 4.7], [8, 10.7]], ROUND = 13;
    function glance(t) {
      var a = 0, lid = 0;
      BACK.forEach(function (b) { a = Math.max(a, soft((t - b[0]) / 0.7) - soft((t - b[1]) / 0.75)); [b[0] + 0.12, b[1] + 0.12].forEach(function (s) { var u = (t - s) / 0.3; if (u > 0 && u < 1) lid = Math.sin(PI * u); }); });
      return [Math.round(1270 * a) / 10, lid];
    }

    function Park(svg) {
      var width = svg.viewBox.baseVal.width, small = width < 1000, P = {}, W = {}, now;
      list(".w", svg).forEach(function (g) { var n = g.getAttribute("data-w"), at = g.getAttribute("data-at").split(","); W[n] = Walker(g, GAIT[n][0], GAIT[n][1], GAIT[n][2]); W[n].at = +at[0]; });
      list(".p", svg).forEach(function (g) {
        var n = g.getAttribute("data-p"), arms = {};
        list("[data-n]", g).forEach(function (a) { var m = a.getAttribute("data-n"); (arms[m] = arms[m] || []).push(a); });
        P[n] = { head: Head(g.querySelector(".kh"), g.querySelector(".kb")), up: list(".up", g), arm: TELL[n] ? Arm(n === "coat" ? arms.l : arms.r) : null, two: TELL[n + "2"] ? Arm(arms.l) : null, legs: list(".l3", g).map(Leg) };
      });
      var pair = W.pack && W.curly, gap = pair ? W.curly.at - W.pack.at : 0, edge = small ? 40 : 60, pace = PACE * (small ? 0.62 : 1), cross = (width + 2 * edge + gap) / pace, rest = small ? 12 : 7, round = cross + rest;
      var first = !pair ? 0 : small ? -5.4 : (W.curly.at + edge) / pace - START;

      function draw(t) {
        var info = {};
        now = t;
        Object.keys(P).forEach(function (n, i) {
          var p = P[n], r = wrap(t, GROUP[n]), h, sw = SWAY[n], s = sw[0] * Math.sin(2 * PI * t / sw[1] + sw[2]);
          p.up.forEach(function (u) { put(u, "transform", "rotate(" + (Math.round(s * 100) / 100) + ")"); });
          if (p.arm) { h = pose(TELL[n], r); p.arm([h[0], h[1], h[2]], h[3], h[4]); }
          if (p.two) { h = pose(TELL[n + "2"], r); p.two([h[0], h[1], h[2]], h[3], h[4]); }
          if (n === "girl") { p.legs[0](9 * Math.sin(t * 2.3 + 1.5)); p.legs[1](9 * Math.sin(t * 2.3)); }
          if (n === "auburn") p.legs[0](2.6 * Math.sin(t * 1.5) * Math.sin(t * 0.31));
          p.head(nod(NOD[n], r), say(SAY[n], r), 0.6 * Math.sin(t * 0.47 + i * 1.7), blink(t, 4.3 + i * 0.37, i * 1.31));
        });
        if (pair) {
          var u = first + t, trip = Math.floor(u / round), s = u - trip * round, dir = trip % 2 ? -1 : 1, talk = wrap(u, ROUND), back = glance(talk);
          if (u < 0 || s > cross) { W.pack.hide(); W.curly.hide(); }
          else {
            var x = -edge + pace * s, y = x - gap;
            if (dir < 0) { x = width - x; y = width - y; }
            info.curly = { x: x, dir: dir, legs: W.curly.set(u, x, dir, nod([[2.5, 1, 2], [3.7, 0.9, -2], [9.1, 1.2, 3]], talk), say([[0.4, 5.6]], talk), Math.max(back[1], blink(t, 5.1, 3.6)), back[0]) };
            info.pack = { x: y, dir: dir, legs: W.pack.set(u, y, dir, nod([[2.4, 1.1, 3], [4.6, 1, 2.4], [8.2, 1, -2]], talk), say([[6.8, 10.4]], talk), blink(t, 4.7, 3)) };
          }
        }
        return info;
      }
      svg.parkAt = draw;
      svg.parkRound = round;
      svg.parkStart = START;
      var clock = svg.parkStart, last = 0, frame = 0, seen = false, inMenu = svg.classList.contains("m-pic");
      draw(clock);
      function tick(ms) {
        clock += Math.min(0.05, (ms - last) / 1000 || 0);
        last = ms;
        draw(clock);
        frame = requestAnimationFrame(tick);
      }
      function check() {
        var open = document.documentElement.classList.contains("menu-open"), go = seen && !document.hidden && open === inMenu && !svg.parkHeld;
        if (go && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
        if (!go && frame) { cancelAnimationFrame(frame); frame = 0; }
      }
      new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; check(); }).observe(svg);
      new MutationObserver(check).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      document.addEventListener("visibilitychange", check);
      svg.parkCheck = check;
    }
    Array.prototype.forEach.call(document.querySelectorAll(".scene, .m-pic"), Park);
  }
})(this, (function () {
  var RAD = Math.PI / 180, UA = 112, FA = 98;
  function n1(v) { v = Math.round(v * 10) / 10; return v === 0 ? 0 : v; }
  function pt(p) { return n1(p[0]) + " " + n1(p[1]); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function mid(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; }
  function far(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  function limb(P, w, r, cap0, cap1) {
    var c = [P[0]], i, k, L = [0], J = [0], A = [], B = [];
    for (i = 1; i < P.length - 1; i++) {
      var a = P[i - 1], b = P[i], e = P[i + 1], da = far(a, b) || 1, de = far(b, e) || 1;
      var p = mid(b, a, Math.min(r, da * 0.45) / da), q = mid(b, e, Math.min(r, de * 0.45) / de);
      for (k = 0; k <= 12; k++) c.push(mid(mid(p, b, k / 12), mid(b, q, k / 12), k / 12));
    }
    c.push(P[P.length - 1]);
    for (i = 1; i < c.length; i++) L.push(L[i - 1] + far(c[i - 1], c[i]));
    for (i = 1; i < P.length; i++) J.push(J[i - 1] + far(P[i - 1], P[i]));
    function wide(l) {
      l = l / (L[L.length - 1] || 1) * J[J.length - 1];
      for (var i = 1; i < J.length; i++) if (l <= J[i] + 1e-6) return w[i - 1] + (w[i] - w[i - 1]) * (l - J[i - 1]) / ((J[i] - J[i - 1]) || 1);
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
    return { d: s, A: A, B: B, L: L, h: h0 };
  }
  function bend(s, w, l1, l2, way) {
    var d = Math.max(Math.min(far(s, w), l1 + l2 - 0.5), Math.abs(l1 - l2) + 0.5), a = Math.atan2(w[1] - s[1], w[0] - s[0]);
    var c = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    var e = [s[0] + l1 * Math.cos(a + way * c), s[1] + l1 * Math.sin(a + way * c)], b = Math.atan2(w[1] - e[1], w[0] - e[0]);
    return [e, [e[0] + l2 * Math.cos(b), e[1] + l2 * Math.sin(b)], b / RAD];
  }
  function side(L, from) {
    var all = 0, go = 0, out = [], i, d;
    for (i = 1; i < L.length; i++) all += far(L[i - 1], L[i]);
    for (i = 1; i < L.length; i++) {
      d = far(L[i - 1], L[i]);
      if (go + d >= from * all) { if (!out.length) out.push(mid(L[i - 1], L[i], Math.max(0, (from * all - go) / (d || 1)))); out.push(L[i]); }
      go += d;
    }
    return "M" + out.map(pt).join("L");
  }
  function tidy(L) {
    for (var i = 0; i < L.length - 3; i++) for (var k = L.length - 2; k > i + 1; k--) {
      var a = L[i], b = L[i + 1], c = L[k], d = L[k + 1], x = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
      if (!x) continue;
      var t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / x, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / x;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return L.slice(0, i + 1).concat([mid(a, b, t)], L.slice(k + 1));
    }
    return L;
  }
  function view(yaw, down) {
    var c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), cp = Math.sqrt(1 - down * down);
    var f = function (F, U, R) { var z = F * s + R * c; return [F * c - R * s, -U * cp + z * down, z]; };
    f.c = c; f.s = s; f.sp = down; f.cp = cp; f.yaw = yaw;
    return f;
  }
  function reach(S, W, pole) {
    var dx = W[0] - S[0], dy = W[1] - S[1], dz = W[2] - S[2], d = Math.hypot(dx, dy, dz) || 1, m = Math.max(Math.min(d, UA + FA - 0.6), 30);
    var u = [dx / d, dy / d, dz / d], a = (UA * UA - FA * FA + m * m) / (2 * m), h = Math.sqrt(Math.max(0, UA * UA - a * a));
    var k = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2], p = [pole[0] - k * u[0], pole[1] - k * u[1], pole[2] - k * u[2]], l = Math.hypot(p[0], p[1], p[2]) || 1;
    return [[S[0] + u[0] * a + p[0] / l * h, S[1] + u[1] * a + p[1] / l * h, S[2] + u[2] * a + p[2] / l * h], [S[0] + u[0] * m, S[1] + u[1] * m, S[2] + u[2] * m]];
  }
  function handShape(o) {
    var R = [[-6.3, 1, 17], [-2.1, 0, 21], [2.2, 0, 20.5], [6.2, -2, 16]], O = [[-5.8, -13, 20], [-1.8, -4, 23], [2.4, 4, 22], [6.2, 13, 18]];
    return {
      f: R.map(function (r, i) {
        var y = mix(r[0], O[i][0], o), a = mix(r[1], O[i][1], o) * RAD, l = mix(r[2], O[i][2], o), x = mix(18, 17, o);
        return "M" + n1(x) + " " + n1(y) + "Q" + n1(x + l * 0.57) + " " + n1(y + l * 0.55 * Math.sin(a) + mix(-1.4, 1.2, o)) + " " + n1(x + l * Math.cos(a)) + " " + n1(y + l * Math.sin(a) + mix(1.5, -1.5, o));
      }),
      p: "M-9 -8.5C2 " + n1(mix(-10, -9.5, o)) + " 13 -10.2 " + n1(mix(20, 19, o)) + " -8.5C" + n1(mix(24, 23, o)) + " -4 " + n1(mix(24, 23, o)) + " 4.5 " + n1(mix(20, 19, o)) + " 8.7C10 11 0 10.2 -9 8.5Z",
      t: "M5 " + n1(mix(6, -5.5, o)) + "C10.5 " + n1(mix(12, -13, o)) + " 14.5 " + n1(mix(13, -15, o)) + " " + n1(mix(22, 19, o)) + " " + n1(mix(12, -17, o)),
      s: n1(Math.max(0, 1 - o * 2))
    };
  }
  function armShape(spec, W, ha, o) {
    var v = view(spec.y, spec.p), J = reach(spec.s, W, spec.e), S = v.apply(null, spec.s), E = v.apply(null, J[0]), Q = v.apply(null, J[1]), w = spec.w, cuff = spec.c < 1, P = [S, E, Q];
    if (ha === null || ha === undefined) ha = Math.atan2(Q[1] - E[1], Q[0] - E[0]) / RAD;
    var ww = cuff ? [w[0], w[1] + 1, w[2] + 6] : w, m = limb(P, ww, 24, true, !cuff), out = { wrist: Q, elbow: E, shoulder: S, shape: handShape(o || 0) }, up = mid(S, E, 0.62), i;
    out.hand = "translate(" + n1(Q[0] + 6 * Math.cos(ha * RAD)) + " " + n1(Q[1] + 6 * Math.sin(ha * RAD)) + ") rotate(" + n1(ha) + ")" + (spec.f < 0 ? " scale(1 -1)" : "");
    if (cuff) {
      for (i = 0; i < m.L.length - 1 && m.L[i] < spec.c * m.L[m.L.length - 1]; i++);
      var a = m.A.slice(0, i + 1), b = m.B.slice(0, i + 1);
      out.bare = limb(P, [w[0] - 10, w[1] - 10, 21], 24, true, true).d;
      out.back = { d: "M" + a.map(pt).join("L") + "L" + b.slice().reverse().map(pt).join(" ") + "A" + m.h + " " + m.h + " 0 0 0 " + pt(a[0]) + "Z", a: side(tidy(a), 0.2), b: side(tidy(b), 0.2), c: "M" + pt(a[i]) + "L" + pt(b[i]) };
      return out;
    }
    out.back = { d: m.d, a: side(tidy(m.A), 0.2), b: side(tidy(m.B), 0.2) };
    m = limb([up, E, Q], [mix(w[0], w[1], 0.62), w[1], w[2]], 24, true, true);
    out.front = { d: m.d, a: side(tidy(m.A), 0.12), b: side(tidy(m.B), 0.12) };
    return out;
  }
  return { RAD: RAD, n1: n1, pt: pt, mix: mix, mid: mid, far: far, limb: limb, bend: bend, side: side, view: view, reach: reach, handShape: handShape, armShape: armShape };
})());
