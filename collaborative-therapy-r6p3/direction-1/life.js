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

  var ROUND = 21, TT = -96, REST = [116, TT - 12, 2, 0];
  var TELL = [[0].concat(REST), [1.1, 150, -142, -24, 1], [1.9, 143, -128, -4, 1], [2.7, 160, -156, -34, 1], [3.5, 149, -136, -12, 1], [4.3, 157, -150, -28, 1], [5.6].concat(REST),
    [13.4].concat(REST), [14.6, 146, -138, -18, 1], [15.4, 158, -160, -40, 1], [16.2, 148, -140, -14, 1], [17.1, 154, -150, -26, 1], [18.5].concat(REST)];
  var NOD = {
    teller: [[1.0, 0.9, 1.8], [2.5, 0.9, -2], [4.0, 0.9, 1.6], [7.0, 1.1, 3], [8.6, 1.0, 2.2], [14.4, 0.9, 1.8], [15.3, 1.0, -2.4], [16.9, 0.9, 1.6], [19.6, 1.1, 2.6]],
    listener: [[1.9, 1.0, 3.2], [3.7, 0.9, 2.4], [6.6, 0.9, 2], [7.7, 1.0, -2], [15.0, 1.0, 3], [16.6, 0.8, 2.6], [18.9, 1.0, -2.2]]
  };
  var SAY = { teller: [[0.7, 5.0], [14.0, 18.0]], listener: [[6.2, 8.6], [18.8, 20.2]] };

  function Farm(svg) {
    var width = svg.viewBox.baseVal.width, small = width < 1000, P = {}, W = {}, now;
    function get(s, c) { return Array.prototype.slice.call((c || svg).querySelectorAll(s)); }
    get(".w").forEach(function (g) { var n = g.getAttribute("data-w"); W[n] = Walker(g, GAIT[n]); });
    get(".p").forEach(function (g) {
      var n = g.getAttribute("data-p"), h = g.querySelector(".kh"), a = g.querySelector(".an"), b = g.querySelector(".af"), m = g.querySelector(".mug");
      P[n] = { g: g, head: h && Head(h), near: a && Arm(a), away: b && Arm(b), lean: Lean(g), mug: m, ah: g.querySelector(".ah"), ear: g.querySelector(".ear"), jaw: g.querySelector(".jaw") };
      if (P[n].ah) P[n].at = P[n].ah.getAttribute("transform");
    });

    function picnic(t) {
      var r = wrap(t, ROUND), h = pose(TELL, r), up = visit(r - 9.2, 1.5, 1.5, 1.5), tip = visit(r - 10.55, 0.45, 0.65, 0.5);
      P.teller.near([h[0], h[1]], h[2], h[3]);
      P.teller.lean(1.1 * (visit(r - 0.6, 1.4, 2.6, 1.6) + visit(r - 14, 1.4, 2.2, 1.6)));
      P.teller.head(nods(NOD.teller, r), talk(SAY.teller, r));
      var x = mix(168, 90, up) + 10 * sin(PI * up), y = mix(TT, -204, up), roll = -4 * up - 24 * tip, my = y - 4 * tip;
      set(P.listener.mug, "transform", "translate(" + n1(x) + " " + n1(my) + ") rotate(" + n1(roll) + " -12 -34) scale(.95)");
      var o = [x - 11, my - 32], a = turned([x - mix(42, 27, up), my + mix(-17, 3, up)], o, roll), b = turned([x - mix(32, 19, up), my + mix(-24, -2, up)], o, roll), dir = mix(0, -52, up) + roll * 0.6, arm = mix(112, 86, up);
      P.listener.near(a, dir, undefined, arm);
      P.listener.away(b, dir, undefined, arm);
      P.listener.head(nods(NOD.listener, r) - 5 * tip + 1.5 * up * (1 - tip), talk(SAY.listener, r));
    }

    var pat = P.pat && P.pat.g, target = pat && pat.getAttribute("data-t").split(",").map(Number);
    function fence(t) {
      var r = wrap(t, 12.5), out = visit(r - 0.3, 1.7, 3.9, 1.2), sniff = visit(r - 2.0, 1.1, 2.9, 1.3), tickle = visit(r - 6.0, 0.5, 0.5, 1.1), nose = sniff * sin(r * 8.4) * visit(r - 2.9, 0.4, 1.5, 0.5);
      var lean = 4.2 * out - 2.2 * tickle;
      P.boy.lean(lean);
      P.boy.near([mix(150, 176, out) - 14 * tickle, mix(-136, -156, out) + 6 * tickle], mix(14, 2, out) + 5 * tickle);
      P.boy.away([40 - 5 * out, 16], 76);
      P.boy.head(2.2 * out - 7 * tickle + 1.2 * tickle * sin(r * 11), 0);
      set(P.sheep.ah, "transform", "translate(" + n1(178 + 21 * sniff) + " " + n1(-336 + 5 * sniff + 2 * nose) + ") rotate(" + n1(-20 - 5 * sniff + 2.6 * nose) + ") scale(1.06)");
      ear(P.sheep, t, 5.3, 1);
      var c = visit(r - 6.4, 1.1, 2.0, 1.3), p = 7 * (visit(r - 7.4, 0.32, 0, 0.34) + visit(r - 8.15, 0.32, 0, 0.34));
      P.grandma.head(5 * c - 1.5 * sniff, 0);
      P.grandma.lean(0.8 * out);
      if (pat) {
        var s = 188 * target[2], g = turned([0, -s], [0, 0], lean), dx = g[0], dy = g[1] + s;
        P.pat.near([target[0] + dx, target[1] + dy - p], 24 - p * 0.9);
      }
    }
    function ear(a, t, every, way) {
      if (!a.ear) return;
      var r = wrap(t, every), o = a.ear.getAttribute("data-o").split(",");
      set(a.ear, "transform", "rotate(" + n1(way * 16 * visit(r - 2, 0.14, 0, 0.22) + way * 11 * visit(r - 2.42, 0.14, 0, 0.26)) + " " + o[0] + " " + o[1] + ")");
    }
    function animals(t) {
      if (P.sheep2) {
        var r = wrap(t, 7.6), pull = visit(r - 0.4, 0.5, 0.05, 0.6) + visit(r - 1.7, 0.5, 0.05, 0.6) + visit(r - 3.0, 0.5, 0.05, 0.6), move = visit(r - 3.9, 1.3, 1.1, 1.3);
        set(P.sheep2.ah, "transform", "translate(" + n1(200 + 5 * move) + " " + n1(-104 - 5 * pull - 6 * move) + ") rotate(" + n1(26 - 5 * pull - 9 * move) + ") scale(1.06)");
        ear(P.sheep2, t + 1.7, 6.1, 1);
      }
      if (P.goat) {
        var g = wrap(t, 13), look = visit(g - 2, 1.6, 3.2, 1.8), chew = sin(t * 2 * PI / 0.92) * (1 - 0.85 * visit(g - 3.4, 0.6, 1.6, 0.6));
        set(P.goat.ah, "transform", "translate(150 " + n1(-356 + 6 * look) + ") rotate(" + n1(-10 + 11 * look + 0.6 * chew) + ")");
        set(P.goat.jaw, "transform", "translate(" + n1(2.2 * chew) + " " + n1(1.6 * Math.abs(chew)) + ") rotate(" + n1(3 * sin(t * 2 * PI / 0.92 - 0.8)) + " 62 84)");
        ear(P.goat, t + 3.1, 4.7, 1);
      }
    }

    var edge = small ? 40 : 60, all = width + 2 * edge, gap = { man: small ? 0 : 4.5, woman: small ? 0 : 8 };
    function place(n, t) {
      var w = W[n], len = all / w.speed, start = (w.dir > 0 ? w.x0 + edge : width + edge - w.x0) / w.speed, turn = len + gap[n], u;
      if (small) {
        var lens = [all / W.woman.speed, W.man ? all / W.man.speed : 0], round = lens[0] + lens[1] + 2.4;
        u = n === "woman" ? wrap(t + start, round) : wrap(t + (W.woman.x0 + edge) / W.woman.speed - lens[0] - 1.2, round);
        if (u > len) return null;
      } else { u = wrap(t + start, turn); if (u > len) return null; }
      return { t: u, x: w.dir > 0 ? -edge + w.speed * u : width + edge - w.speed * u };
    }
    function walk(t) {
      var at = {}, info = {}, near = 0;
      Object.keys(W).forEach(function (n) { at[n] = place(n, t); });
      if (!small && at.man && at.woman) { var d = at.woman.x - at.man.x; near = visit(150 - d, 45, 12, 55); }
      Object.keys(W).forEach(function (n) {
        var w = W[n], a = at[n];
        if (!a) { w.hide(); return; }
        info[n] = { x: a.x, legs: w.set(a.t, a.x, near * (n === "man" ? 9 : 7)) };
      });
      return info;
    }
    function draw(t) {
      now = t;
      if (P.teller) picnic(t);
      fence(t);
      animals(t);
      return walk(t);
    }
    return draw;
  }

  function Lady(svg) {
    var head = svg.querySelector(".kh"), v = head.getAttribute("data-h").split(",").map(Number), eye = svg.querySelector(".eye"), lid = svg.querySelector(".lid"), grip = svg.querySelector(".grip"), sl = svg.querySelector(".slv").children;
    var K = svg.getAttribute("data-k").split(",").map(Number), S = [K[0], K[1]], W0 = [K[2], K[3]], H0 = K[4], away = Arm(svg.querySelector(".af")), A0 = [K[5], K[6]], lean = Lean(svg.querySelector(".p"));
    return function (t) {
      var r = wrap(t, 11), up = visit(r - 3.6, 1.0, 3.4, 1.2), hand = visit(r - 3.75, 1.2, 3.1, 1.35), yes = visit(r - 6.6, 0.32, 0.02, 0.42) + 0.7 * visit(r - 7.3, 0.3, 0.02, 0.4);
      var eyes = visit(r - 3.45, 0.5, 3.75, 0.7), down = soft((r - 4.9) / 1.6), tilt = -17 * up + 7 * down * up + 4 * yes + 0.7 * sin(t * 1.1) * (1 - up);
      lean(0.35 * sin(t * 0.9) - 0.6 * up);
      set(head, "transform", "translate(" + v[0] + " " + v[1] + ") scale(" + v[2] + ") rotate(" + n2(v[3] + tilt) + " 0 -20)");
      set(eye, "transform", "translate(" + n2(mix(1.2, 2.2, eyes)) + " " + n2(mix(1.6, -0.9 + 1.5 * down, eyes) + 0.5 * sin(t * 2.1) * (1 - eyes)) + ")");
      set(lid, "transform", "translate(0 " + n2(-1.7 * eyes) + ")");
      var W = [W0[0] - 5 * hand + 0.8 * sin(t * 0.9 + 1), W0[1] + 17 * hand + 1.4 * sin(t * 1.25)], ha = H0 + 11 * hand + 1.2 * sin(t * 1.25 + 0.6);
      var b = bend(S, W, 112, 98, 1), e = b[0], wr = b[1], q = b[2] * RAD, m = limb([S, e, wr], [45, 38, 30], 22, true, false), B = side(clean(m.B), 0.03), a = B[0];
      set(grip, "transform", "translate(" + n1(wr[0] + 7 * cos(q)) + " " + n1(wr[1] + 7 * sin(q)) + ") rotate(" + n1(ha) + ")");
      set(sl[0], "d", m.d);
      set(sl[1], "d", "M" + pt([S[0] + 3, S[1] - 21]) + "C" + pt([S[0] + 15, S[1] - 21]) + " " + pt([a[0] - 0.5, a[1] - 14]) + " " + pt(a) + "L" + B.slice(1).map(pt).join(" "));
      set(sl[2], "d", line(side(clean(m.A), 0.05)));
      var c0 = mid(e, wr, 0.86), c1 = mid(e, wr, 1.02), nx = -sin(q), ny = cos(q);
      set(sl[3], "d", "M" + [[c0, 16.6], [c1, 16.4], [c1, -16.4], [c0, -16.6]].map(function (z) { return pt([z[0][0] + nx * z[1], z[0][1] + ny * z[1]]); }).join("L") + "Z");
      away([A0[0] + 1.6 * sin(t * 0.9), A0[1]], 78 + 0.8 * sin(t * 0.9));
      return { wrist: wr, up: up };
    };
  }

  var seas = {
    wide: {
      width: 1733, out: 72, grow: 1,
      lanes: {
        far: [[-100, 44], [120, 47], [262, 50], [450, 61], [640, 74], [1000, 62], [1400, 44], [1600, 40], [1840, 37]],
        near: [[-100, 96], [120, 93], [262, 92], [450, 106], [640, 122], [968, 146], [1130, 128], [1290, 100], [1430, 82], [1600, 78], [1840, 75]],
        south: [[-100, 589], [210, 588], [500, 566], [850, 538], [1200, 518], [1560, 470], [1840, 438]],
        coast: [[-100, 630], [210, 629], [600, 612], [1200, 566], [1560, 549], [1840, 540]]
      },
      boats: [["far", 640, 0.7, -1, "#6b7f9b", 6], ["near", 262, 0.92, 1, "#7b5a9c", 8], ["near", 968, 0.82, 1, "#7b5a9c", 8],
        ["south", 1560, 0, 1, "#7b5a9c", 8.5], ["south", 210, 0, 1, "#6b7f9b", 8.5], ["coast", 1200, 0, -1, "#6b7f9b", 7.5]],
      ferry: { a: [640, 444], b: [705, 437], r: 10.4, s: 0.55, stops: [0.8, 0.42], from: 14 },
      gulls: [[863, 565.3, 225, 18.9, 1.2, 60, 3.24, 3.43, 0], [985.9, 530.8, 193, 18.4, 0.98, 60, 3.59, 0.29, 5], [751.7, 589, 219, 14.9, 0.9, 60, 2.97, 2.8, 9]]
    },
    mid: {
      width: 1733, out: 90, grow: 1.35,
      lanes: {
        near: [[-120, 92], [120, 90], [262, 90], [450, 104], [640, 118], [968, 138], [1130, 124], [1290, 97], [1430, 80], [1600, 76], [1860, 73]],
        coast: [[-120, 610], [210, 608], [600, 596], [1200, 560], [1560, 545], [1860, 536]]
      },
      boats: [["near", 262, 1.3, 1, "#7b5a9c", 10], ["near", 968, 1.15, 1, "#7b5a9c", 10], ["coast", 1240, 0, -1, "#6b7f9b", 10], ["coast", 250, 0, -1, "#6b7f9b", 10]],
      ferry: { a: [640, 444], b: [705, 437], r: 10.4, s: 0.68, stops: [0.8, 0.42], from: 14 },
      gulls: [[863, 565.3, 225, 18.9, 1.6, 60, 3.24, 3.43, 0], [985.9, 530.8, 193, 18.4, 1.35, 60, 3.59, 0.29, 5]]
    },
    phone: {
      width: 390, out: 34, grow: 1,
      lanes: {
        sound: [[-60, 69], [66, 65], [150, 57], [230, 44], [285, 35], [315, 31], [450, 27]],
        south: [[-60, 271], [100, 270], [200, 267], [262, 262], [330, 248], [450, 230]]
      },
      boats: [["sound", 62, 0.6, 1, "#7b5a9c", 3.6], ["sound", 228, 0.52, 1, "#7b5a9c", 3.6], ["south", 316, 0.66, -1, "#6b7f9b", 4]],
      ferry: { a: [127, 202.6], b: [135.5, 199.3], r: 3, s: 0.29, stops: [0.9, 0.1], from: 14 },
      gulls: [[319.8, 206.7, 51, 7.1, 0.6, 44, 5.93, 5.9, 0], [317.4, 176.4, 30.5, 8, 0.5, 44, 1.22, 2.94, 4]]
    }
  };
  function Sea(svg) {
    var sea = seas[svg.classList.contains("isle-phone") ? "phone" : svg.classList.contains("isle-mid") ? "mid" : "wide"], box = svg.querySelector(".afloat"), glow = svg.querySelectorAll(".glow");
    function make(tag, at, into) { var e = document.createElementNS(NS, tag), k; for (k in at) e.setAttribute(k, at[k]); (into || box).appendChild(e); return e; }
    function p1(x, y) { return n1(x) + " " + n1(y); }
    box.textContent = "";

    var out = sea.out, round = sea.width + 2 * out;
    var boats = sea.boats.map(function (b, i) {
      var g = make("g", { "class": "sail" });
      make("use", { href: "#wake" }, g);
      return { g: g, hull: make("use", { href: "#sloop", fill: b[4] }, g), lane: sea.lanes[b[0]], x: b[1], size: b[2], way: b[3], speed: b[5], at: i * 1.7 };
    });
    function along(L, x) {
      var i = 1; while (i < L.length - 2 && x > L[i][0]) i++;
      if (x > L[i][0] && i < L.length - 1) i++;
      var a = L[i - 1], b = L[i], q = L[Math.max(0, i - 2)], z = L[Math.min(L.length - 1, i + 1)], w = b[0] - a[0], t = (x - a[0]) / w;
      var m0 = (b[1] - q[1]) / (b[0] - q[0]) * w, m1 = (z[1] - a[1]) / (z[0] - a[0]) * w, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * m1;
    }
    function sail(b, t) {
      var x = wrap(b.x + out + b.way * b.speed * t, round) - out, y = along(b.lane, x), s = b.size || sea.grow * (1.08 - (588 - y) * 0.00237);
      set(b.g, "transform", "translate(" + p1(x, y) + ") scale(" + n2(s * b.way) + " " + n2(s) + ")");
      set(b.hull, "transform", "translate(0 " + n2(0.5 * sin(t * 0.8 + b.at)) + ") rotate(" + n2(1.5 * sin(t * 0.62 + b.at)) + ")");
    }

    var F = sea.ferry;
    var E = 0.42, V = 0.34, R = F.r / E, tilt = (F.b[1] - F.a[1]) / (F.b[0] - F.a[0]), run_ = F.b[0] - F.a[0], full = 2 * run_ + 2 * PI * R;
    function route(d) {
      d = wrap(d, full);
      var x, y, a;
      if (d < run_) { x = F.a[0] + d; y = F.r; a = 0; }
      else if (d < run_ + PI * R) { a = -(d - run_) / R; x = F.b[0] - R * sin(a); y = F.r * cos(a); }
      else if (d < 2 * run_ + PI * R) { x = F.b[0] - (d - run_ - PI * R); y = -F.r; a = -PI; }
      else { a = -PI - (d - 2 * run_ - PI * R) / R; x = F.a[0] + R * sin(-a); y = F.r * cos(a); }
      return [x, F.a[1] + (x - F.a[0]) * tilt + y, a];
    }
    var isle = run_ * F.stops[0], town = run_ + PI * R + run_ * F.stops[1], leg = 19, rest = 6, lap = 2 * (leg + rest);
    function trip(u) { var q = 0.2; u = hold(u, 0, 1); return (u < q ? u * u / (2 * q) : u > 1 - q ? 1 - q - (1 - u) * (1 - u) / (2 * q) : u - q / 2) / (1 - q); }
    function where(t) {
      t = wrap(t, lap);
      return t < leg ? mix(town - full, isle, trip(t / leg)) : t < leg + rest ? isle : t < 2 * leg + rest ? mix(isle, town, trip((t - leg - rest) / leg)) : town;
    }
    var fg = make("g", { "class": "ferry" }), fp = {};
    [["foam", "none", "#fff"], ["low", "#5d7391"], ["high", "#fdfcf8"], ["deck", "#e9e5d9"], ["cabin", "#fdfcf8"], ["panes", "#9db7cc"], ["roof", "#e4e4de"], ["bridge", "#f7f4ec"], ["glass", "#9db7cc"], ["top", "#e4e4de"], ["mast", "none", "#9aa3a6"], ["flag", "#7b4fa0"]].forEach(function (p) {
      var at = { fill: p[1] };
      if (p[2]) { at.stroke = p[2]; at["stroke-linecap"] = "round"; at["stroke-width"] = n2((p[0] === "foam" ? 1.9 : 1.3) * F.s); }
      fp[p[0]] = make("path", at, fg);
    });
    function around(P) {
      P = P.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      function half(Q) { var H = []; Q.forEach(function (p) { while (H.length > 1 && (H[H.length - 1][0] - H[H.length - 2][0]) * (p[1] - H[H.length - 2][1]) - (H[H.length - 1][1] - H[H.length - 2][1]) * (p[0] - H[H.length - 2][0]) <= 0) H.pop(); H.push(p); }); H.pop(); return H; }
      return half(P).concat(half(P.reverse()));
    }
    function shape(P) { return "M" + P.map(function (p) { return n2(p[0]) + " " + n2(p[1]); }).join("L") + "Z"; }
    var HULL = [[-30, 7.4], [-31, 4], [-31, -4], [-30, -7.4], [10, -8], [20, -6.6], [28, -3.4], [33, 0], [28, 3.4], [20, 6.6], [10, 8]];
    function ferry(t) {
      var d = where(t), p = route(d), c = cos(p[2]), n = sin(p[2]), s = F.s;
      function at(u, v, z) { return [p[0] + s * (u * c - v * n), p[1] + s * ((u * n + v * c) * V - z * 0.94)]; }
      function ring(k, z) { return HULL.map(function (q) { return at(q[0] * k, q[1] * k, z); }); }
      function block(u0, u1, v, z0, z1) { var A = [[u0, v], [u0, -v], [u1, -v], [u1, v]]; return [A.map(function (q) { return at(q[0], q[1], z0); }), A.map(function (q) { return at(q[0], q[1], z1); })]; }
      function panes(u0, u1, v, z0, z1, many) {
        var o = "", side = c > 0 ? 1 : -1, i, w = (u1 - u0) / many;
        if (Math.abs(c) > 0.12) for (i = 0; i < many; i++) o += shape([at(u0 + w * (i + 0.2), side * v, z0), at(u0 + w * (i + 0.8), side * v, z0), at(u0 + w * (i + 0.8), side * v, z1), at(u0 + w * (i + 0.2), side * v, z1)]);
        if (Math.abs(n) > 0.12) for (i = -1; i < 2; i += 2) { var e = n > 0 ? u1 : u0; o += shape([at(e, i * v * 0.18, z0), at(e, i * v * 0.78, z0), at(e, i * v * 0.78, z1), at(e, i * v * 0.18, z1)]); }
        return o;
      }
      var W0 = ring(0.9, 0), W1 = ring(0.96, 5), W2 = ring(1, 11), A = block(-25, 17, 6, 11, 20.4), B = block(-15, 8, 4.6, 20.4, 27);
      set(fp.low, "d", shape(around(W0.concat(W1))));
      set(fp.high, "d", shape(around(W1.concat(W2))));
      set(fp.deck, "d", shape(W2));
      set(fp.cabin, "d", shape(around(A[0].concat(A[1]))));
      set(fp.panes, "d", panes(-23.5, 14.5, 6, 13.6, 17.6, 5));
      set(fp.roof, "d", shape(A[1]));
      set(fp.bridge, "d", shape(around(B[0].concat(B[1]))));
      set(fp.glass, "d", panes(-2, 8, 4.6, 22, 25.4, 1));
      set(fp.top, "d", shape(B[1]));
      var m0 = at(-9, 0, 27), m1 = at(-9, 0, 34.5), sway = 1.2 * sin(t * 2.1);
      set(fp.mast, "d", "M" + p1(m0[0], m0[1]) + "L" + p1(m1[0], m1[1]));
      set(fp.flag, "d", shape([m1, at(-17.5, sway, 32.4), at(-9, 0, 30.4)]));
      var fast = (where(t + 0.05) - where(t - 0.05)) / 0.1 / (full / 2 / leg), foam = "";
      if (fast > 0.06) [[-3.4, 9], [3.4, 15]].forEach(function (w) {
        for (var i = 0; i <= 4; i++) {
          var q = route(d - s * 34 - i / 4 * w[1] * (s / 0.55) * hold(fast, 0, 1)), k = w[0] * s;
          foam += (i ? "L" : "M") + n2(q[0] - k * sin(q[2])) + " " + n2(q[1] + k * cos(q[2]) * V + s * 1.5);
        }
      });
      set(fp.foam, "d", foam);
      set(fp.foam, "stroke-opacity", n2(hold(fast * 1.2, 0, 1)));
    }

    var gulls = sea.gulls.map(function (g) {
      var e = make("g", { "class": "gull" }), white = { fill: "#fff", stroke: "#93a1a7", "stroke-width": n2(0.7 * g[4]), "stroke-linejoin": "round" };
      return { g: g, a: make("path", white, e), b: make("path", white, e), tips: make("path", { fill: "#66737a" }, e), bill: make("path", { fill: "#dfa23a" }, e), body: make("path", white, e) };
    });
    function gull(k, t) {
      var g = k.g, w = 2 * PI / g[5], T = 0.55;
      function spot(t) { return [g[0] + g[2] * sin(w * t + g[6]), g[1] + g[3] * sin(2 * w * t + g[7])]; }
      function head(t) { var a = spot(t - 0.05), b = spot(t + 0.05); return Math.atan2((b[1] - a[1]) / 0.4, b[0] - a[0]); }
      var p = spot(t), h = head(t), turn = head(t + 0.3) - head(t - 0.3), s = g[4];
      turn = Math.atan2(sin(turn), cos(turn)) / 0.6;
      var lean = hold(turn * 0.9, -0.55, 0.55), c = cos(h), n = sin(h), cl = cos(lean), sl = sin(lean);
      var beat = wrap(t + g[8], 11), on = visit(beat, 0.5, 1.7, 0.7), f = on * sin(beat * 8.2), lag = on * sin(beat * 8.2 - 0.7);
      function at(u, v, z) { var y = v * cl - z * sl, q = v * sl + z * cl; return [p[0] + s * (u * c - y * n), p[1] + s * ((u * n + y * c) * T - q * 0.84)]; }
      function wing(o) {
        var A = at(4.6, o * 0.8, 0.6), B = at(8.8, o * 8.4, 6.4 + 3.6 * f), C = at(-3.8, o * 20.5, 3 + 9 * lag), D = at(-0.6, o * 9.5, 4.8 + 4 * f), G = at(-4.4, o * 0.8, 0.6);
        var c1 = mid(C, mid(C, B, 0.5), 0.6), c2 = mid(C, mid(C, D, 0.5), 0.5);
        return ["M" + pt2(A) + "Q" + pt2(B) + " " + pt2(C) + "Q" + pt2(D) + " " + pt2(G) + "Z", "M" + pt2(C) + "L" + pt2(c1) + "L" + pt2(c2) + "Z"];
      }
      var a = wing(c > 0 ? -1 : 1), b = wing(c > 0 ? 1 : -1);
      set(k.a, "d", a[0]); set(k.b, "d", b[0]); set(k.tips, "d", a[1] + b[1]);
      var S = [[10, 1.1], [8.6, 2.5], [6, 2.4], [2, 3], [-3, 2.5], [-7, 1.5], [-11.4, 3.1]], up = S.map(function (q) { return at(q[0], q[1], 0.5); }), low = S.map(function (q) { return at(q[0], -q[1], 0.5); }).reverse(), O = up.concat(low), o = "", i;
      for (i = 0; i < O.length; i++) { var q0 = O[i], q1 = O[(i + 1) % O.length], m = mid(q0, q1, 0.5); o += i ? "Q" + pt2(q0) + " " + pt2(m) : "M" + pt2(m); }
      set(k.body, "d", o + "Q" + pt2(O[0]) + " " + pt2(mid(O[0], O[1], 0.5)) + "Z");
      set(k.bill, "d", "M" + pt2(at(8.6, 1.3, 0.4)) + "L" + pt2(at(12.6, 0, 0)) + "L" + pt2(at(8.6, -1.3, 0.4)) + "Z");
    }
    function pt2(p) { return n2(p[0]) + " " + n2(p[1]); }

    var big = glow.length ? +glow[0].getAttribute("r") : 0;
    return function (t) {
      boats.forEach(function (b) { sail(b, t); });
      ferry(t + F.from);
      gulls.forEach(function (g) { gull(g, t); });
      for (var i = 0; i < glow.length; i++) {
        var u = wrap(t, 13.5) - i * 4.5, k = u > 0 && u < 4.5 ? Math.pow(sin(PI * u / 4.5), 2) : 0;
        set(glow[i], "r", n1(big * (1 + 0.72 * k)));
        set(glow[i], "fill-opacity", n2(0.72 * k));
      }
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
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; check(); }).observe(svg);
    new MutationObserver(check).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", check);
  }
  var slim = document.querySelector(".scene-slim"), big = document.querySelector(".scene-wide");
  if (slim && big) {
    var here = slim.querySelector(".w"), him = big.querySelector('[data-w="man"]').cloneNode(true);
    him.setAttribute("data-at", here.getAttribute("data-at"));
    him.setAttribute("data-way", here.getAttribute("data-way"));
    him.replaceChild(here.firstElementChild.cloneNode(true), him.firstElementChild);
    here.parentNode.insertBefore(him, here);
  }
  Array.prototype.forEach.call(document.querySelectorAll(".scene, .m-pic"), function (s) { run(s, Farm(s), 0); });
  Array.prototype.forEach.call(document.querySelectorAll(".isle"), function (s) { run(s, Sea(s), 0); });
  var lady = document.querySelector(".card-lady");
  if (lady) run(lady, Lady(lady), 0.6);
})();
