(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.River = api; api.start(); }
})(this, function () {
  var PI = Math.PI, sin = Math.sin, cos = Math.cos;
  function f(v) { return Math.round(v * 100) / 100; }
  function deg(a) { return a * 180 / PI; }
  function rad(a) { return a * PI / 180; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function mixp(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; }
  function mix3(a, b, t) { return a.map(function (v, i) { return mix(v, b[i], t); }); }
  function dist(a, b) { return Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])); }
  function soft(t) { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
  function wrap(v, n) { return ((v % n) + n) % n; }
  function visit(t, up, hold, down) { return t < 0 ? 0 : t < up ? soft(t / up) : t < up + hold ? 1 : 1 - soft((t - up - hold) / down); }
  function curve(t, k) {
    var n = k.length, i = 0;
    if (t <= k[0][0]) return k[0][1];
    if (t >= k[n - 1][0]) return k[n - 1][1];
    while (t > k[i + 1][0]) i++;
    function m(j) { return j <= 0 ? (k[1][1] - k[0][1]) / (k[1][0] - k[0][0]) : j >= n - 1 ? (k[n - 1][1] - k[n - 2][1]) / (k[n - 1][0] - k[n - 2][0]) : (k[j + 1][1] - k[j - 1][1]) / (k[j + 1][0] - k[j - 1][0]); }
    var h = k[i + 1][0] - k[i][0], u = (t - k[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * k[i][1] + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * k[i + 1][1] + (u3 - u2) * h * m(i + 1);
  }
  function path(p) { return p.map(function (q) { return f(q[0]) + " " + f(q[1]); }).join("L"); }
  function bone(p, len, a) { return [p[0] + len * sin(a), p[1] + len * cos(a)]; }
  function joint(A, C, u, l, s) {
    var dx = C[0] - A[0], dy = C[1] - A[1], d = Math.min(Math.sqrt(dx * dx + dy * dy), (u + l) * 0.999), k = (u * u - l * l + d * d) / (2 * d), h = Math.sqrt(Math.max(0, u * u - k * k)) * (s || 1);
    dx /= d; dy /= d;
    return [A[0] + dx * k - dy * h, A[1] + dy * k + dx * h];
  }

  function limb(A, B, C, w, r) {
    var u = Math.atan2(B[1] - A[1], B[0] - A[0]), v = Math.atan2(C[1] - B[1], C[0] - B[0]), p = [B[0] - r * cos(u), B[1] - r * sin(u)], q = [B[0] + r * cos(v), B[1] + r * sin(v)], c = [], T = [0], F = [], K = [], i, t;
    for (i = 0; i < 6; i++) c.push(mixp(A, p, i / 6));
    for (i = 0; i < 10; i++) { t = i / 9; c.push([(1 - t) * (1 - t) * p[0] + 2 * t * (1 - t) * B[0] + t * t * q[0], (1 - t) * (1 - t) * p[1] + 2 * t * (1 - t) * B[1] + t * t * q[1]]); }
    for (i = 1; i < 6; i++) c.push(mixp(q, C, i / 5));
    for (i = 1; i < c.length; i++) T.push(T[i - 1] + dist(c[i], c[i - 1]));
    T = T.map(function (l) { return l / T[T.length - 1]; });
    c.forEach(function (z, i) {
      var a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], h = Math.atan2(b[1] - a[1], b[0] - a[0]), t = T[i], W = (t < 0.52 ? mix(w[0], w[1], t / 0.52) : mix(w[1], w[2], (t - 0.52) / 0.48)) / 2;
      F.push([z[0] + sin(h) * W, z[1] - cos(h) * W]); K.push([z[0] - sin(h) * W, z[1] + cos(h) * W]);
    });
    function clean(E) {
      return E.map(function (z, i) {
        var t = T[i], m = 1e9;
        if (t < 0.12 || t > 0.9) return z;
        c.forEach(function (o) { m = Math.min(m, dist(z, o)); });
        return m >= 0.47 * (t >= 0.8 ? w[2] : w[1]) ? z : null;
      });
    }
    F = clean(F); K = clean(K);
    var a = F.filter(Boolean), b = K.filter(Boolean), e = a[a.length - 1], e0 = a[a.length - 2], g = b[b.length - 1], g0 = b[b.length - 2], o = f(w[0] / 2);
    return { front: F, back: K, T: T, end: v,
      d: "M" + path(a) + "Q" + f((e[0] + g[0]) / 2 + (e[0] - e0[0]) * 0.18) + " " + f((e[1] + g[1]) / 2 + (g[1] - g0[1]) * 0.18) + " " + f(g[0]) + " " + f(g[1]) + "L" + path(b.slice().reverse()) + "A" + o + " " + o + " 0 0 1 " + f(a[0][0]) + " " + f(a[0][1]) + "Z" };
  }
  function outline(d) {
    var n = d.match(/[MCLZ]|-?[\d.]+/g), o = [], i = 0, c = "M", q, k, t, u;
    while (i < n.length) {
      if (/[MCLZ]/.test(n[i])) { c = n[i++]; continue; }
      if (c !== "C") { o.push([+n[i], +n[i + 1]]); i += 2; continue; }
      q = [o[o.length - 1], [+n[i], +n[i + 1]], [+n[i + 2], +n[i + 3]], [+n[i + 4], +n[i + 5]]]; i += 6;
      for (k = 1; k < 13; k++) { t = k / 12; u = 1 - t; o.push([0, 1].map(function (z) { return u * u * u * q[0][z] + 3 * u * u * t * q[1][z] + 3 * u * t * t * q[2][z] + t * t * t * q[3][z]; })); }
    }
    return o;
  }
  function inside(p, g) {
    var r = false, i, a, b;
    for (i = 0; i < g.length; i++) { a = g[i]; b = g[(i + 1) % g.length]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) r = !r; }
    return r;
  }
  var STAND = outline("M-5.5 -159.5C-11.5 -157 -14.8 -150 -14.8 -139C-14.8 -123 -13.8 -108 -13.6 -94C-6 -91 7 -91 13.6 -94C14.8 -112 15 -137 12.6 -147.5C11.4 -152.5 9.4 -156.5 6.2 -158.8C3 -156 -2.5 -156.5 -5.5 -159.5Z");
  var SEAT = outline("M-5.5 -116.5C-11.5 -114.5 -15.8 -108.5 -16.8 -99C-17.8 -86 -16.8 -72 -17.5 -51C-9 -45 6 -46 14.5 -55C13.5 -65 14.4 -75 14.3 -84C14.5 -95 12.5 -106.5 7 -115C3.5 -112 -2.5 -113 -5.5 -116.5Z");
  function fold(E, T, from, body, to, exact) {
    var run = [], i, k, a, b, m;
    if (exact) {
      a = []; b = [];
      E.forEach(function (p, j) {
        var h = a.length - 1, u;
        if (!p) return;
        if (h >= 0) [from, to].forEach(function (g) { if (b[h] < g && T[j] > g) { u = (g - b[h]) / (T[j] - b[h]); a.push(mixp(a[h], p, u)); b.push(g); } });
        h = a.length - 1;
        if (h >= 0 && b[h] >= from && !inside(a[h], body) && inside(p, body)) { var x = a[h], y = p, z; for (k = 0; k < 7; k++) { z = mixp(x, y, 0.5); if (inside(z, body)) y = z; else x = z; } a.push(y); b.push(T[j]); }
        a.push(p); b.push(T[j]);
      });
      E = a; T = b;
    }
    for (i = 0; i < E.length; i++) {
      if (!E[i] || T[i] < from || T[i] > to) continue;
      if (inside(E[i], body)) run.push(E[i]);
      else {
        if (run.length) { a = run[run.length - 1]; b = E[i]; for (k = 0; k < 6; k++) { m = mixp(a, b, 0.5); if (inside(m, body)) a = m; else b = m; } run.push(a); }
        if (run.length) break;
      }
    }
    if (run.length < 3) return "M0 0";
    var d = "M" + f(run[0][0]) + " " + f(run[0][1]);
    for (i = 1; i < run.length - 1; i++) d += "Q" + f(run[i][0]) + " " + f(run[i][1]) + " " + f((run[i][0] + run[i + 1][0]) / 2) + " " + f((run[i][1] + run[i + 1][1]) / 2);
    return d + "L" + f(run[run.length - 1][0]) + " " + f(run[run.length - 1][1]);
  }

  var UP = 29.4, LOW = 27;
  function arm(E, k, col, A, B, C, o) {
    var near = !!o.body, w = near ? [14.5, 12.6, 10.6] : [13.6, 11.8, 10.2], l = limb(A, B, C, w, 12);
    E.g(k + "-hand", "translate(" + f(C[0] + 2 * cos(l.end)) + " " + f(C[1] + 2 * sin(l.end)) + ") rotate(" + f(deg(l.end) - 90) + ") scale(" + (o.thumb < 0 ? -0.92 : 0.92) + " .92)", function () {
      o.hands.forEach(function (h, i) { if (o.hands.length > 1) E.g(k + "-hand" + i, "", function () { E.s(h); }, i !== (o.show || 0)); else E.s(h); });
    });
    E.p(k, l.d, col);
    if (near) { if (!o.under) E.l(k + "-f1", fold(l.front, l.T, 0.24, o.body, 1, o.exact), o.line, 1.15); E.l(k + "-f2", fold(l.back, l.T, 0.34, o.body, o.under ? 0.86 : 1, o.exact), o.line, 1.15); }
    return l;
  }
  function swing(A, a, b) { var e = bone(A, UP, rad(a)); return [e, bone(e, LOW, rad(b))]; }

  var THIGH = 46.5, SHIN = 43.7, TOE = 44, ANK = 9;
  function planted(u, a) {
    var c = cos(rad(a)), s = sin(rad(a)), q = a > 0 ? 10 + 6.5 * Math.min(1, a / TOE) : -6;
    return a ? [u + q - (q * c - ANK * s), -(q * s + ANK * c), a] : [u, -ANK, 0];
  }
  function foot(X, S, j) {
    var n = Math.floor(X / S + 1e-9);
    if (wrap(n - j, 2)) n -= 1;
    var u = (n + 0.6) * S, r = X - n * S, p, w, A, B, e;
    if (r <= 1.2 * S) {
      p = r / (2 * S);
      return planted(u, p < 0.09 ? -15 * (1 - p / 0.09) : p < 0.31 ? 0 : TOE * Math.pow((p - 0.31) / 0.29, 1.5));
    }
    w = (r - 1.2 * S) / (0.8 * S); A = planted(u, TOE); B = planted(u + 2 * S, -15); e = mix(w, soft(w), 0.75);
    return [mix(A[0], B[0], e), mix(A[1], B[1], soft(w)) - 3.4 * sin(PI * w), curve(w, [[0, TOE], [0.14, 50], [0.55, 14], [0.86, -13], [1, -15]])];
  }
  function low(o) { return 1.1 + 2.3 * cos(2 * PI * (o.X / o.S - 0.1)); }
  function leg(E, k, o, j, hip, col, shoe) {
    var a = foot(o.X, o.S, j), h = [hip, -97 + low(o)], n = [a[0] - o.X, a[1]], q = joint(h, n, THIGH, SHIN, -1), z = dist(q, n), e = mixp(n, q, 7 / z);
    E.l(k + "-ankle", "M" + f(e[0]) + " " + f(e[1]) + "L" + f(n[0]) + " " + f(n[1]), o.who + ".skin", 7);
    E.g(k + "-foot", "translate(" + f(n[0]) + " " + f(n[1]) + ") rotate(" + f(a[2]) + ")", function () { E.s(shoe); });
    E.p(k, limb(h, q, e, [18, 15, 12.2], 11).d, col);
  }
  function headAt(E, k, y, nod, size, inner) { E.g(k + "-head", "translate(-.5 " + y + ") rotate(" + f(nod) + ") scale(" + size + ")", inner); }
  function face(E, k, who, o) {
    E.s("head-" + who);
    E.g(k + "-eye", "translate(11.3 -21.3)", function () { E.s("eye"); });
    if (o && o.talk !== undefined) { E.g(k + "-say", "", function () { E.s("speak-" + who); }, !o.talk); E.g(k + "-smile", "", function () { E.s("smile-" + who); }, !!o.talk); }
    else E.s("smile-" + who);
  }
  var A1 = [-1.5, -144], A2 = [2.5, -144];
  function walker(E, k, who, o) {
    var at = "translate(0 " + f(low(o)) + ") rotate(" + f(o.lean) + " 0 -97)";
    E.g(k + "-behind", at, function () { arm(E, k + "-arm2", who + ".top2", A2, o.far[0], o.far[1], { hands: [o.farHand + "-" + who] }); });
    leg(E, k + "-leg2", o, 1, 1, who + ".leg2", "shoe-" + who);
    leg(E, k + "-leg1", o, 0, -1, who + ".leg", "shoe-" + who);
    E.g(k + "-front", at, function () {
      E.s("torso-" + who);
      arm(E, k + "-arm1", who + ".top", A1, o.near[0], o.near[1], { hands: [o.nearHand + "-" + who], body: STAND, line: who + ".fold" });
      headAt(E, k, -157.5, o.nod, o.size || 0.86, function () { face(E, k, who); });
    });
  }
  function placed(o, p) { var a = rad(o.lean), x = p[0], y = p[1] + 97; return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a) - 97 + low(o)]; }

  function paw(X, S, ph) {
    var c = wrap(X / (2 * S) + ph, 1), u = c < 0.6 ? 0 : (c - 0.6) / 0.4;
    return c < 0.6 ? [0.6 * S - c * 2 * S, -4] : [mix(-0.6 * S, 0.6 * S, mix(u, soft(u), 0.7)), -4 - 6 * sin(PI * u) * (1 - 0.35 * u)];
  }
  function dog(E, k, o) {
    var S = 26, up = 0.8 * cos(4 * PI * o.X / (2 * S));
    function dleg(n, x, ph, col, w) {
      var p = paw(o.X, S, ph), h = [x, -37 + up], q = [x + 2 + p[0], p[1]], m = joint(h, q, 18.5, 18, n < 2 ? -1 : -1);
      E.l(k + "-l" + n, "M" + f(h[0]) + " " + f(h[1]) + "L" + f(m[0]) + " " + f(m[1]) + "L" + f(q[0]) + " " + f(q[1]) + "h4", col, w);
    }
    dleg(0, 21, 0.75, "dog.far", 7.4); dleg(2, -29, 0.5, "dog.far", 7.4);
    E.g(k + "-tail", "translate(-37 " + f(-48 + up) + ") rotate(" + f(o.wag) + ")", function () { E.s("dog-tail"); });
    E.g(k + "-body", "translate(0 " + f(up) + ")", function () { E.s("dog-body"); });
    dleg(1, 26, 0.25, "dog.near", 8); dleg(3, -31, 0, "dog.near", 8.6);
    E.g(k + "-top", "translate(0 " + f(up) + ")", function () {
      E.g(k + "-head", "rotate(" + f(o.nod) + " 28 -58)", function () { E.s("dog-head"); });
      E.s("dog-collar");
    });
  }
  function man(E, o) {
    var h = placed(o, bone(o.near[1], 7, Math.atan2(o.near[1][0] - o.near[0][0], o.near[1][1] - o.near[0][1]))), DX = 90 + o.pull, c = [DX + 0.95 * 23, 0.95 * (-61 + 0.8 * cos(4 * PI * o.dog.X / 52))];
    E.l("m-leash", "M" + f(h[0]) + " " + f(h[1]) + "Q" + f((h[0] + c[0]) / 2 - 4) + " " + f(c[1] - 24 + o.sag) + " " + f(c[0]) + " " + f(c[1]), "#6c8a9d", 1.5);
    E.g("d", "translate(" + f(DX) + " 0) scale(.95)", function () { dog(E, "d", o.dog); });
    walker(E, "m", "man", o);
  }
  function pair(E, o) {
    E.g("c", "translate(66 0) scale(.62)", function () { walker(E, "c", "kid", o.kid); });
    walker(E, "w", "mom", o.mom);
  }
  function neighbor(E, k, who, o) {
    var at = "rotate(" + f(o.lean) + " 0 -97)", s = swing(A1, mix(o.rest[0], o.high[0], o.g), mix(o.rest[1], o.high[1], o.g) + o.beat);
    E.g(k + "-behind", at, function () { var r = swing(A2, o.off[0], o.off[1]); arm(E, k + "-arm2", who + ".top2", A2, r[0], r[1], { hands: ["walk-" + who] }); });
    E.s("legs-" + who);
    E.g(k + "-front", at, function () {
      E.s("torso-" + who);
      arm(E, k + "-arm1", who + ".top", A1, s[0], s[1], { hands: ["walk-" + who, "open-" + who], show: o.g > 0.45 ? 1 : 0, thumb: o.g > 0.45 ? -1 : 1, body: STAND, line: who + ".fold" });
      headAt(E, k, -157.5, o.nod, 0.86, function () { face(E, k, who, o); });
    });
  }
  function angler(E, o) {
    var at = "rotate(" + f(o.lean) + " 0 -97)", a = rad(o.lift), G = [24, -106 - o.raise], R = [18.6, -24.8], far = [G[0] + R[0] * cos(a) - R[1] * sin(a), G[1] + R[0] * sin(a) + R[1] * cos(a)], T = [64, -85.4], tip = [G[0] + T[0] * cos(a) - T[1] * sin(a), G[1] + T[0] * sin(a) + T[1] * cos(a)];
    var w1 = [G[0] - 6, G[1] - 2], w2 = [far[0] - 6.4, far[1] + 2.6];
    E.g("a-behind", at, function () { arm(E, "a-arm2", "angler.top2", A2, joint(A2, w2, UP, LOW), w2, { hands: ["hold-angler"] }); });
    E.s("legs-angler");
    E.g("a-front", at, function () {
      E.s("torso-angler");
      E.l("a-line", "M" + f(tip[0]) + " " + f(tip[1]) + "Q" + f(mix(tip[0], o.end[0], 0.5) + 9 * (1 - o.taut)) + " " + f(mix(tip[1], o.end[1], 0.42)) + " " + f(o.end[0]) + " " + f(o.end[1]), "#9fb0b8", 0.9);
      E.g("a-rod", "translate(0 " + f(-o.raise) + ") rotate(" + f(o.lift) + " 24 -106)", function () { E.s("rod"); });
      arm(E, "a-arm1", "angler.top", A1, joint(A1, w1, UP, LOW), w1, { hands: ["hold-angler"], body: STAND, line: "angler.fold" });
      headAt(E, "a", -157.5, o.nod, 0.86, function () { face(E, "a", "angler"); });
    });
  }
  var YS = sin(rad(47)), YC = cos(rad(47)), PS = sin(rad(12)), PC = cos(rad(12)), TILT = rad(52), V = [0, sin(TILT), cos(TILT)], N = [0, cos(TILT), -sin(TILT)], BOOK = [-1, 80, 51];
  var CHEST = outline("M3 -117C-3 -115.5 -8 -111 -9.5 -101C-11 -88 -9.5 -72 -11.5 -49C-2 -42.5 15 -44 26 -52C29 -62 37 -73 32.5 -87C30 -97 27.5 -108 22.5 -113.5C20 -116 17.5 -117.2 15.5 -117.8C12 -114 6 -113.5 3 -117Z");
  function flat(p) { return [YS * p[2] - YC * p[0], -PC * p[1] + PS * (YC * p[2] + YS * p[0])]; }
  function onBook(x, y, z) { return [BOOK[0] + x, BOOK[1] + V[1] * y + N[1] * z, BOOK[2] + V[2] * y + N[2] * z]; }
  function lines(ps) { return "M" + ps.map(function (p) { p = flat(p); return f(p[0]) + " " + f(p[1]); }).join("L"); }
  function elbow(A, C, a, b, to) {
    var d = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], D = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]), m, k, h, l;
    d = d.map(function (v) { return v / D; }); D = Math.min(D, a + b - 0.1);
    k = (a * a - b * b + D * D) / (2 * D); h = Math.sqrt(Math.max(0, a * a - k * k));
    m = d[0] * to[0] + d[1] * to[1] + d[2] * to[2]; to = to.map(function (v, i) { return v - m * d[i]; }); l = Math.sqrt(to[0] * to[0] + to[1] * to[1] + to[2] * to[2]);
    return A.map(function (v, i) { return v + d[i] * k + to[i] / l * h; });
  }
  function leaf(t, y, r) { return onBook(-r * cos(t), y, 1.4 + r * sin(t)); }
  var S1 = [13.5, 112.5, 13], S2 = [-14, 113, 13], POLE = [-0.3, -1, -0.45];
  function reach(tip) {
    var w = tip.map(function (v, i) { return v + (S2[i] - v) * 0.2; }), i, e, d;
    for (i = 0; i < 8; i++) { e = elbow(S2, w, 28, 27, POLE); d = tip.map(function (v, j) { return w[j] - e[j]; }); w = tip.map(function (v, j) { return v - d[j] / 27 * 7.5; }); }
    return w;
  }
  function reader(E, o) {
    E.s("bench"); E.s("legs-reader");
    E.g("r-up", "rotate(" + f(o.lean) + " 8 -52)", function () {
      E.s("torso-reader");
      var i, w2 = o.hand, w1 = onBook(20.5, -3, 2), t = rad(o.page), B = 14, W = 19, z = 3.4;
      arm(E, "r-arm2", "reader.top", flat(S2), flat(elbow(S2, w2, 28, 27, POLE)), flat(w2), { hands: ["hold-reader"], thumb: -1, body: CHEST, line: "reader.fold", under: true });
      E.p("r-pages", lines([onBook(-W + 1, B - 1, z + 1.6), onBook(-W / 2, B - 1, 2.6 + z), onBook(0, B - 1, 1), onBook(W / 2, B - 1, 2.6 + z), onBook(W - 1, B - 1, z + 1.6), onBook(W - 1, 1 - B, z + 1.6), onBook(W - 1, 1 - B, z), onBook(0, 1 - B, 0), onBook(1 - W, 1 - B, z)]) + "Z", "#ffffff");
      E.g("r-turn", "", function () {
        var a = [], b = [], r, u;
        for (i = 0; i <= 5; i++) { r = 17 * i / 5; u = t + 0.34 * sin(t) * (1 - i / 5) * (t < PI / 2 ? 1 : -1) * 0.8; a.push(leaf(u, B - 1.5, r)); b.push(leaf(u, 1.5 - B, r)); }
        E.p("r-leaf", lines(a.concat(b.reverse())) + "Z", "#ffffff");
        E.l("r-leaf2", lines(a.concat(b)) + "Z", "#b4c1c8", 0.8);
      }, !o.turning);
      E.p("r-cover", lines([onBook(-W, B, z), onBook(0, B, 0), onBook(W, B, z), onBook(W, -B, z), onBook(0, -B, 0), onBook(-W, -B, z)]) + "Z", "#5f86a0");
      E.l("r-spine", lines([onBook(0, B, 0), onBook(0, -B, 0)]), "#4e738b", 1.6);
      E.g("r-grip", "", function () {
        var x = -W + 0.8, g = 5.2 * o.grip;
        E.p("r-fingers", lines([onBook(x - 1.6, 5, 4), onBook(x + g, 4.6, 2.6), onBook(x + g + 0.6, 0, 2.4), onBook(x + g, -5.6, 2.6), onBook(x - 1.6, -6, 4)]) + "Z", "reader.skin");
        E.l("r-fingers2", lines([onBook(x - 1.6, 5, 4), onBook(x + g, 4.6, 2.6), onBook(x + g + 0.6, 0, 2.4), onBook(x + g, -5.6, 2.6), onBook(x - 1.6, -6, 4)]) + "Z", "reader.skin", 2.6);
        E.l("r-fingers3", lines([onBook(x + 0.5, 1.4, 3), onBook(x + g + 0.6, 1.2, 2.4)]) + lines([onBook(x + 0.5, -2.4, 3), onBook(x + g + 0.6, -2.4, 2.4)]), "reader.line", 0.9);
      }, o.grip < 0.05);
      arm(E, "r-arm1", "reader.top", flat(S1), flat(elbow(S1, w1, 29, 27, [0.35, -1, -0.45])), flat(w1), { hands: ["hold-reader"], body: CHEST, line: "reader.fold" });
      E.g("r-head", "translate(9.5 -115) rotate(" + f(o.nod) + ") scale(.86)", function () {
        E.s("head-reader");
        E.g("r-face", "translate(" + f(o.face[0]) + " " + f(o.face[1]) + ")", function () {
          E.s("face-reader");
          E.g("r-lid", "", function () { E.s("lids-reader"); }, o.open > 0.5);
          E.g("r-eye", "translate(0 -19.8) scale(1 " + f(Math.max(0.2, o.open)) + ")", function () { E.s("eyes-reader"); }, o.open <= 0.5);
        });
        E.g("r-hair", "translate(" + f(0.2 * o.face[0]) + " " + f(0.35 * o.face[1]) + ")", function () { E.s("hair-reader"); });
      });
    });
  }
  function gull(E, k, o) {
    E.g(k, "translate(" + f(o.x) + " " + f(o.y) + ") scale(" + f(o.k * o.dir) + " " + f(o.k) + ") rotate(" + f(o.turn) + ")", function () {
      function wing(n, x, y, a, len, col) {
        var b = rad(a), e = [x - 1.5 - 3 * cos(b), y - 0.62 * len * sin(b)], c = rad(a * 0.72 - 12), t = [e[0] - 0.42 * len * cos(c), e[1] - 0.72 * len * sin(c)];
        E.p(k + n, "M" + f(x + 4) + " " + f(y) + "Q" + f(e[0] + 5.5) + " " + f(mix(y, e[1], 0.6)) + " " + f(e[0] + 2.4) + " " + f(e[1]) + "Q" + f(e[0] - 1) + " " + f(mix(e[1], t[1], 0.55)) + " " + f(t[0]) + " " + f(t[1]) + "Q" + f(e[0] - 4.6) + " " + f(mix(e[1], t[1], 0.2)) + " " + f(e[0] - 3) + " " + f(mix(y, e[1], 0.66)) + "Q" + f(x - 5) + " " + f(mix(y, e[1], 0.3)) + " " + f(x - 5) + " " + f(y + 0.6) + "Z", col);
      }
      wing("-w2", 1.5, -1.4, o.wing * 0.94 + 5, 17, "#b3c1c9");
      E.s("gull");
      wing("-w1", 0, -0.6, o.wing, 18, "#93a5af");
    }, o.away);
  }

  var scenes = {
    wide: { waves: 6, lane: 120, far: [526.9, 523.7, 521.5, 519.4, 516.4, 511.5, 504.9, 500, 498.2, 499.5, 502.6, 505.5, 506.8, 505.7, 502.1, 495.8], near: [535.2, 532.3, 530.1, 527.8, 524.7, 520, 513.8, 509.3, 507.7, 508.5, 510.1, 512, 513.5, 513.2, 510.5, 504.7],
      man: { k: 0.62, from: 1890, to: -40, start: 846, rest: 7 }, pair: { k: 0.56, from: -70, to: 1840, start: 1486, rest: 6 },
      angler: [514, 411.5, 0.33], tell: [1270, 443, 0.36], hear: [1311, 443, 0.36], reader: [462, 578, 0.98],
      ferry: { k: 0.56, y: 368, left: -70, right: 1176, start: 372, v: 17 },
      gulls: [{ dir: 1, x: 640, y: 128, v: 46, a: 26, l: 620, p: 0.4, k: 0.86 }, { dir: 1, x: 566, y: 158, v: 46, a: 24, l: 580, p: 1.5, k: 0.76 }, { dir: -1, x: 1010, y: 214, v: 39, a: 30, l: 700, p: 2.6, k: 0.7 }], sky: [-60, 1860] },
    slim: { waves: 6, lane: 50, near: [280.6, 278.2, 276.1, 274.2, 272.6, 271.1, 269.7, 268.4, 267.2],
      man: { k: 0.42, from: 470, to: -24, start: 338, rest: 4 },
      angler: [172, 220.5, 0.2], reader: [210, 323, 0.68],
      ferry: { k: 0.3, y: 194, left: -40, right: 304, start: 70, v: 8.5 },
      gulls: [{ dir: 1, x: 150, y: 58, v: 21, a: 11, l: 250, p: 0.4, k: 0.5 }, { dir: 1, x: 118, y: 74, v: 21, a: 10, l: 230, p: 1.7, k: 0.44 }], sky: [-20, 420] }
  };
  function ground(L, d, x) { var p = clamp(x / d, 0, L.length - 1.001), i = Math.floor(p); return curve(x / d, L.map(function (y, i) { return [i, y]; }).slice(Math.max(0, i - 1), i + 3)); }
  function spot(p, flip) { return "translate(" + p[0] + " " + p[1] + ") scale(" + (flip ? -p[2] : p[2]) + " " + p[2] + ")"; }
  function layers(E, kind, q) {
    var G = scenes[kind];
    return {
      water: function () { for (var i = 0; i < G.waves; i++) (function (i) { E.g("wave" + i, "translate(" + f(q.waves[i]) + " 0)", function () { E.s(kind + "-wave" + i); }); })(i); },
      ferry: function () {
        E.g("ferry", "translate(" + f(q.ferry.x) + " " + f(G.ferry.y + q.ferry.heave) + ") scale(" + f(G.ferry.k * q.ferry.dir) + " " + G.ferry.k + ")", function () {
          E.g("wake", "translate(0 " + f(-q.ferry.heave) + ")", function () { E.s("wake"); }, !q.ferry.wake);
          E.g("rock", "rotate(" + f(q.ferry.rock) + ")", function () { E.s("ferry"); });
        }, q.ferry.away);
      },
      gulls: function () { G.gulls.forEach(function (g, i) { gull(E, "g" + i, q.gulls[i]); }); },
      angler: function () { E.g("a", spot(G.angler, true), function () { angler(E, q.angler); }); },
      neighbors: function () { if (G.tell) { E.g("t", spot(G.tell), function () { neighbor(E, "t", "tell", q.tell); }); E.g("h", spot(G.hear, true), function () { neighbor(E, "h", "hear", q.hear); }); } },
      walkers: function () {
        if (G.pair) E.g("pair", "translate(" + f(q.pair.x) + " " + f(ground(G.far, G.lane, q.pair.x)) + ") scale(" + G.pair.k + ")", function () { pair(E, q.pair); }, q.pair.away);
        E.g("man", "translate(" + f(q.man.x) + " " + f(ground(G.near, G.lane, q.man.x)) + ") scale(-" + G.man.k + " " + G.man.k + ")", function () { man(E, q.man); }, q.man.away);
      },
      reader: function () { E.g("r", spot(G.reader, true), function () { reader(E, q.reader); }); }
    };
  }

  var PACE = { man: 76, pair: 62 };
  function trip(w, pace, t) {
    var way = w.to > w.from ? 1 : -1, v = pace * w.k, all = Math.abs(w.to - w.from) / v, s = wrap(t + Math.abs(w.start - w.from) / v, all + w.rest);
    return { x: w.from + way * v * s, X: pace * t, away: s > all };
  }
  function moving(kind, t) {
    var G = scenes[kind], q = { waves: [], gulls: [] }, i, c, o;
    for (i = 0; i < G.waves; i++) q.waves.push((kind === "slim" ? 6 : 13) * (1 + i * 0.09) * sin(2 * PI * t / (8.5 + i * 1.6) + i * 1.9));

    o = trip(G.man, PACE.man, t); o.S = 55; o.X += 2; c = cos(PI * o.X / o.S);
    o.who = "man"; o.lean = 0.8 + 0.4 * sin(2 * PI * o.X / o.S); o.nod = 0.8 * sin(2 * PI * o.X / o.S + 0.6);
    o.far = swing(A2, -8 + 14 * c, 2 + 18 * c); o.farHand = "walk";
    o.near = swing(A1, -3 - 3.5 * c, 45 - 3 * c); o.nearHand = "hold";
    o.pull = 1.6 * sin(t * 1.3) + 1.2 * sin(t * 0.47); o.sag = 1.6 * c - 0.8 * o.pull;
    o.dog = { X: o.X / 0.95, wag: 13 * sin(t * 9.5) * (0.55 + 0.45 * sin(t * 0.8)), nod: 2.4 * sin(4 * PI * o.X / 0.95 / 52 + 1) + 3 * sin(t * 0.6) };
    q.man = o;

    if (G.pair) {
      o = trip(G.pair, PACE.pair, t);
      var d = q.man.away ? 999 : q.man.x - 90 * G.man.k - (o.x + 66 * G.pair.k), look = clamp((d + 70) / 60, 0, 1) * clamp((210 - d) / 90, 0, 1);
      var m = { who: "mom", X: o.X + 51.5, S: 50 }, n = { who: "kid", X: o.X / 0.62 + 2, S: 60 }, b = cos(PI * n.X / n.S), H = [31 + 1.1 * sin(t * 1.7), -90 + 0.9 * b];
      c = cos(PI * m.X / m.S);
      m.lean = 0.8 + 0.4 * sin(2 * PI * m.X / m.S); m.nod = 5 + 0.7 * sin(2 * PI * m.X / m.S + 0.6);
      m.far = swing(A2, -9 + 13 * c, 16 * c); m.farHand = "walk";
      var v1 = [H[0] - 7.6, H[1] - low(m) - 4.8], v2 = [(H[0] - 66) / 0.62 + 11, H[1] / 0.62 - low(n) + 3.4];
      m.near = [joint(A1, v1, UP, LOW), v1]; m.nearHand = "hold";
      n.lean = 1.2 + 0.7 * sin(2 * PI * n.X / n.S); n.nod = -10 + 1.2 * sin(2 * PI * n.X / n.S) + 27 * soft(look); n.size = 1.12;
      n.far = [joint(A2, v2, 30.6, 26, -1), v2]; n.farHand = "hold";
      n.near = swing(A1, 4 - 17 * b, 17 - 23 * b); n.nearHand = "walk";
      o.mom = m; o.kid = n; q.pair = o;
    }

    if (G.tell) {
      var z = wrap(t + 1.6, 15), a = visit(z, 0.95, 5.6, 1), e = visit(z - 8.2, 0.95, 4.2, 1), s1 = z > 0.5 && z < 7 && sin(z * 13) + 0.7 * sin(z * 7.7) > -0.15, s2 = z > 8.6 && z < 13.4 && sin(z * 12.2) + 0.7 * sin(z * 8.3) > -0.15;
      q.tell = { g: a, rest: [-6, 14], high: [7, 104], beat: a * (11 * sin(z * 3.1) + 5 * sin(z * 5.3 + 1)), off: [4, 5], lean: 0.8 * sin(t * 0.7) + 1.2 * a, nod: 2 * sin(z * 2.2) * a + 7 * visit(z - 9.6, 0.4, 0.05, 0.5) + 6 * visit(z - 11.6, 0.4, 0.05, 0.5), talk: s1 };
      q.hear = { g: e, rest: [-9, 18], high: [2, 82], beat: e * (9 * sin(z * 2.7 + 1) + 4 * sin(z * 4.9)), off: [5, 7], lean: 0.8 * sin(t * 0.6 + 2) + 1.2 * e, nod: 3 + 1.8 * sin(z * 2.4) * e + 7 * visit(z - 2.2, 0.4, 0.05, 0.5) + 6 * visit(z - 3.2, 0.4, 0.05, 0.5) + 7 * visit(z - 5.6, 0.4, 0.05, 0.5), talk: s2 };
    }

    var y = wrap(t - 2.4, 11.5), l = visit(y, 1.5, 1.1, 1.9);
    q.angler = { lift: 0.9 * sin(t * 1.1) - 15 * l, raise: 5 * l, taut: l, end: [110 + 1.2 * sin(t * 0.9), 34 + 0.8 * sin(t * 1.4)], lean: 0.4 * sin(t * 0.8) - 1.6 * l, nod: 9 + 0.8 * sin(t * 0.6) - 9 * l };

    y = wrap(t - 1.6, 17); l = visit(y - 8.6, 1.15, 2.7, 1.1);
    var p = y > 0 && y < 3.1 ? y : -1;
    var turn = [[0.7, 0], [1.2, 42], [1.62, 82], [2.05, 138], [2.45, 178]], off = 1.62, at = rad(curve(Math.min(p, off), turn)), go = p < 0 ? 0 : p > off ? 1 - soft((p - off) / 1.3) : soft(p / 0.7), hold = onBook(-3, 5, 6), tip = p < 0 ? hold : reach(leaf(at, 7, 16.4));
    q.reader = { lean: 0.35 * sin(t * 1.25), nod: 7 + 0.8 * sin(t * 0.9) * (1 - l) - 8 * l + (p < 0 ? 0 : 1.6 * visit(p, 0.9, 0.7, 1.1)), face: [mix(0.5, 1.2, l), mix(2.6, -0.6, l)], open: clamp((l - 0.22) / 0.16, 0, 1),
      turning: p > 0.7 && p < 2.45, page: curve(p, turn), hand: mix3(hold, tip, go), grip: p < 0 ? 1 : 1 - visit(p, 0.25, 2.55, 0.3) };

    var F = G.ferry, len = F.right - F.left, one = len / F.v, round = 2 * one + 9, s = wrap(t + (F.start - F.left) / F.v, round), back = s > one + 5;
    if (back) s -= one + 5;
    q.ferry = { x: back ? F.right - F.v * s : F.left + F.v * s, dir: back ? -1 : 1, away: s > one, wake: true, rock: 0.5 * sin(t * 0.95), heave: 0.7 * F.k * sin(t * 0.95 + 1) };

    G.gulls.forEach(function (g, i) {
      var W = G.sky[1] - G.sky[0], gap = W * 0.12, x = wrap((g.dir > 0 ? g.x - G.sky[0] : G.sky[1] - g.x) + g.v * t, W + gap), u = 2 * PI * x / g.l + g.p;
      var h = g.a * (sin(u) + 0.35 * sin(u * 1.7 + 1)), sl = g.a * 2 * PI / g.l * (cos(u) + 0.595 * cos(u * 1.7 + 1)), beat = clamp(1.4 * sin(t * 0.9 + i * 2.1) + 0.55 - 2 * sl, 0, 1);
      q.gulls.push({ x: g.dir > 0 ? G.sky[0] + x : G.sky[1] - x, y: g.y + h, dir: g.dir, k: g.k, away: x > W, turn: deg(Math.atan(sl)) * 0.8, wing: mix(24 + 3 * sin(t * 1.7 + i), 16 + 44 * sin(t * 10.2 + i * 1.7), soft(beat)) });
    });
    return q;
  }
  function still(kind) {
    var q = moving(kind, 0), G = scenes[kind], i;
    for (i = 0; i < G.waves; i++) q.waves[i] = 0;
    q.gulls.forEach(function (g) { g.away = true; });
    q.ferry.wake = false; q.ferry.rock = q.ferry.heave = 0;
    return q;
  }

  function Pen(svg) {
    var el = {}, was = {};
    Array.prototype.forEach.call(svg.querySelectorAll("[data-k]"), function (n) { el[n.getAttribute("data-k")] = n; });
    function set(k, a, v) { var i = k + "|" + a; if (was[i] !== v) { was[i] = v; el[k].setAttribute(a, v); } }
    return {
      s: function () {},
      p: function (k, d) { set(k, "d", d); },
      l: function (k, d) { set(k, "d", d); },
      g: function (k, t, inner, away) { set(k, "display", away ? "none" : "inline"); if (away) return; if (t) set(k, "transform", t); inner(); }
    };
  }
  function draw(pen, kind, q, of) { var L = of.layers(pen, kind, q); Object.keys(L).forEach(function (k) { L[k](); }); }
  function live(svg, kind, of) {
    var pen = new Pen(svg), t = 0, last = 0, on = false, id = 0, me;
    function frame(now) {
      id = 0;
      if (!on || document.hidden || me.held) return;
      t += last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      draw(pen, kind, of.moving(kind, t), of);
      go();
    }
    function go() { if (on && !id && !me.held) id = requestAnimationFrame(frame); }
    me = { svg: svg, kind: kind, held: false, show: function (s) { me.held = true; draw(pen, kind, of.moving(kind, s), of); } };
    new IntersectionObserver(function (e) {
      e = e[e.length - 1];
      on = e.isIntersecting && e.boundingClientRect.width > 0;
      last = 0;
      go();
    }).observe(svg);
    document.addEventListener("visibilitychange", function () { last = 0; go(); });
    draw(pen, kind, of.moving(kind, 0), of);
    return me;
  }
  return {
    layers: layers, still: still, moving: moving, scenes: scenes, live: [], run: live,
    kit: { f: f, rad: rad, deg: deg, clamp: clamp, mix: mix, mix3: mix3, wrap: wrap, visit: visit, soft: soft, curve: curve, joint: joint, arm: arm, elbow: elbow, flat: flat, outline: outline, CHEST: CHEST, STAND: STAND, SEAT: SEAT },
    start: function () {
      var all = this.live, me = this;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      Array.prototype.forEach.call(document.querySelectorAll("svg[data-scene]"), function (s) { all.push(live(s, s.getAttribute("data-scene"), me)); });
    }
  };
});
