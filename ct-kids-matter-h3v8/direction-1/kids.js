(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.Kids = api; api.start(); }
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

  var UP = 29.4, LOW = 27, CUT = [0.24, 0.34];
  function arm(E, k, col, A, B, C, o) {
    var near = !!o.body, w = near ? [14.5, 12.6, 10.6] : [13.6, 11.8, 10.2], l = limb(A, B, C, w, 12);
    E.g(k + "-hand", "translate(" + f(C[0] + 2 * cos(l.end)) + " " + f(C[1] + 2 * sin(l.end)) + ") rotate(" + f(deg(l.end) - 90) + ") scale(" + (o.thumb < 0 ? -0.92 : 0.92) + " .92)", function () {
      o.hands.forEach(function (h, i) { if (o.hands.length > 1) E.g(k + "-hand" + i, "", function () { E.s(h); }, i !== (o.show || 0)); else E.s(h); });
    });
    E.p(k, l.d, col);
    if (near) { if (!o.under) E.l(k + "-f1", fold(l.front, l.T, (o.cut || CUT)[0], o.body, 1, o.exact), o.line, 1.15); E.l(k + "-f2", fold(l.back, l.T, (o.cut || CUT)[1], o.body, o.under ? 0.86 : 1, o.exact), o.line, 1.15); }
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
  var YS = sin(rad(47)), YC = cos(rad(47)), PS = sin(rad(12)), PC = cos(rad(12));
  var CHEST = outline("M3 -117C-3 -115.5 -8 -111 -9.5 -101C-11 -88 -9.5 -72 -11.5 -49C-2 -42.5 15 -44 26 -52C29 -62 37 -73 32.5 -87C30 -97 27.5 -108 22.5 -113.5C20 -116 17.5 -117.2 15.5 -117.8C12 -114 6 -113.5 3 -117Z");
  function flat(p) { return [YS * p[2] - YC * p[0], -PC * p[1] + PS * (YC * p[2] + YS * p[0])]; }
  function elbow(A, C, a, b, to) {
    var d = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], D = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]), m, k, h, l;
    d = d.map(function (v) { return v / D; }); D = Math.min(D, a + b - 0.1);
    k = (a * a - b * b + D * D) / (2 * D); h = Math.sqrt(Math.max(0, a * a - k * k));
    m = d[0] * to[0] + d[1] * to[1] + d[2] * to[2]; to = to.map(function (v, i) { return v - m * d[i]; }); l = Math.sqrt(to[0] * to[0] + to[1] * to[1] + to[2] * to[2]);
    return A.map(function (v, i) { return v + d[i] * k + to[i] / l * h; });
  }
  function profile(E, k, who, o) {
    E.s("head-" + who);
    E.g(k + "-eye", "translate(" + f(11.3 + (o.look || 0)) + " " + f(-21.3 + (o.low || 0)) + ") scale(1 " + f(Math.max(0.12, 1 - (o.blink || 0))) + ")", function () { E.s("eye"); });
    if (o.talk === undefined) { E.s("smile-" + who); return; }
    E.g(k + "-say", "", function () { E.s("speak-" + who); }, !o.talk);
    E.g(k + "-smile", "", function () { E.s("smile-" + who); }, !!o.talk);
  }
  function toward(A, tip, len, s) {
    var w = [mix(tip[0], A[0], 0.25), mix(tip[1], A[1], 0.25)], i, e, a;
    for (i = 0; i < 9; i++) { e = joint(A, w, UP, LOW, s); a = Math.atan2(w[1] - e[1], w[0] - e[0]); w = [tip[0] - len * cos(a), tip[1] - len * sin(a)]; }
    return w;
  }
  function kneeler(E, k, who, o) {
    var D = 29, tip = o.lean - o.leanStill, near = joint([-3, -101.5], o.near, UP, LOW), far = o.far;
    if (o.leanStill !== undefined) far = [far[0] * cos(rad(-tip)) - (far[1] + 58) * sin(rad(-tip)), far[0] * sin(rad(-tip)) + (far[1] + 58) * cos(rad(-tip)) - 58];
    E.g(k + "-behind", "translate(0 " + D + ") rotate(" + f(o.lean) + " 0 -58)", function () {
      arm(E, k + "-arm2", who + ".top2", [3.5, -101], joint([3.5, -101], far, UP, LOW), far, { hands: o.farHand || ["rest-" + who], show: o.farShow || 0, thumb: o.farThumb || -1 });
    });
    E.s("kneel-" + who);
    E.g(k + "-front", "translate(0 " + D + ") rotate(" + f(o.lean) + " 0 -58)", function () {
      E.s("seat-" + who);
      if (o.toy) {
        var v = Math.atan2(o.near[1] - near[1], o.near[0] - near[0]), z = v - PI / 2;
        E.g(k + "-toy", "translate(" + f(o.near[0] + 2 * cos(v) + 0.92 * (cos(z) - 14 * sin(z))) + " " + f(o.near[1] + 2 * sin(v) + 0.92 * (sin(z) + 14 * cos(z))) + ") rotate(" + f(180 - o.lean) + ") scale(-.92 .92)", function () { E.s(o.toy); });
      }
      arm(E, k + "-arm1", who + ".top", [-3, -101.5], near, o.near, { hands: o.nearHand || ["rest-" + who], show: o.nearShow || 0, thumb: o.nearThumb || 1, body: SEAT, exact: true, cut: o.cut, line: who + ".fold" });
      E.g(k + "-head", "translate(-.5 -114.5) rotate(" + f(o.nod) + ") scale(" + (o.size || 0.86) + ")", function () { profile(E, k, who, o); });
    });
  }
  var S1 = [13.5, 112.5, 13], S2 = [-14, 113, 13];
  function sitter(E, k, who, o) {
    E.s("legs-" + who);
    E.g(k + "-up", "rotate(" + f(o.lean) + " 8 -52)", function () {
      E.s("torso-" + who);
      function side(n, S, w, h, to) {
        arm(E, k + "-arm" + n, who + ".top", flat(S), flat(elbow(S, w, 28.5, 27, to)), flat(w), { hands: h.names.map(function (x) { return x + "-" + who; }), show: h.show || 0, thumb: h.thumb, body: CHEST, exact: true, line: who + (h.plain ? ".top" : ".fold"), under: n === 2 });
      }
      side(2, S2, o.far, o.farHand, [-0.3, -1, -0.45]);
      side(1, S1, o.near, o.nearHand, [0.45, -1, -0.4]);
      E.g(k + "-head", "translate(" + (o.at || 9.5) + " -115) rotate(" + f(o.nod) + ") scale(.86)", function () {
        profile(E, k, who, o);
      });
    });
  }

  function clock(L) {
    var o = {};
    o.up = function (t, from, rise, hold, down) { return visit(wrap(t - from, L), rise, hold, down); };
    o.wave = function (t, n, p) { return sin(2 * PI * n * t / L + (p || 0)); };
    o.says = function (t, a, b) { var u = wrap(t - a, L); return u < wrap(b - a, L) && o.wave(t, Math.round(L * 1.4)) + o.wave(t, Math.round(L * 0.85), 1) > -0.45; };
    o.nods = function (t, at) { return at.reduce(function (s, a) { return s + o.up(t, a, 0.45, 0.05, 0.6); }, 0); };
    o.blinks = function (t, p) { var n = Math.round(L / 4.3), u = wrap(t + p, L / n); return u < 0.2 ? sin(PI * u / 0.2) : 0; };
    return o;
  }

  var ROOM = { K: 2.15, girl: [853, 586], ther: [1062, 604], boy: [466, 622], dad: [1400, 596], kid: 0.655, small: 0.545, board: [735, 0.788, -0.128, 0.978, 320] };
  function paper(u, v) { var b = ROOM.board, K = ROOM.K; return [b[0] + K * u * b[1], b[4] + K * (u * b[2] + v * b[3])]; }
  function roomLayers(E, q) {
    var K = ROOM.K;
    return {
      boy: function () {
        var k = K * ROOM.small;
        E.g("b", "translate(" + ROOM.boy + ") scale(-" + f(k) + " " + f(k) + ")", function () { kneeler(E, "b", "boy", q.boy); });
      },
      girl: function () {
        var k = K * ROOM.kid, g = q.girl;
        E.g("g", "translate(" + ROOM.girl + ") scale(-" + f(k) + " " + f(k) + ")", function () {
          var a = rad(-g.lean), p = paper(g.tip[0], g.tip[1]), x = (ROOM.girl[0] - p[0]) / k, y = (p[1] - ROOM.girl[1]) / k + 97, t = [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a) - 97], w, r;
          w = toward(A1, t, 18.2, 1);
          w = [mix(w[0], g.rest[0], g.down), mix(w[1], g.rest[1], g.down)];
          E.g("g-behind", "rotate(" + f(g.lean) + " 0 -97)", function () { r = g.off; arm(E, "g-arm2", "girl.top2", A2, joint(A2, r, UP, LOW), r, { hands: ["rest-girl"], thumb: -1 }); });
          E.s("legs-girl");
          E.g("g-up", "rotate(" + f(g.lean) + " 0 -97)", function () {
            E.s("torso-girl");
            arm(E, "g-arm1", "girl.top", A1, joint(A1, w, UP, LOW), w, { hands: ["color-girl"], thumb: 1, body: STAND, exact: true, cut: [0.3, 0.02], line: "girl.fold" });
            E.g("g-head", "translate(-.5 -154) rotate(" + f(g.nod) + ") scale(1.16)", function () { profile(E, "g", "girl", g); });
          });
        });
      },
      ther: function () { E.g("t", "translate(" + ROOM.ther + ") scale(-" + K + " " + K + ")", function () { kneeler(E, "t", "ther", q.ther); }); },
      dad: function () {
        E.g("d", "translate(" + ROOM.dad + ") scale(-" + K + " " + K + ")", function () {
          E.s("sofa");
          E.g("d1", "translate(" + f(YC * 24) + " " + f(-PS * YS * 24) + ")", function () { sitter(E, "d", "dad", q.dad); });
          E.s("sofa-near");
        });
      }
    };
  }
  var RT = 28, R = clock(RT);
  function roomAt(t) {
    t = wrap(t, RT);
    var down = R.up(t, 15.4, 1.3, 3.4, 1.5), go = (1 - R.up(t, 7.2, 0.5, 1, 0.5)) * (1 - R.up(t, 14.6, 0.7, 5.4, 0.7)), s = R.wave(t, 44), c = R.up(t, 1.5, 1.6, 4.6, 1.6), b = R.up(t, 16.4, 1.4, 4, 1.5), d = R.up(t, 21.6, 1.4, 3.4, 1.5), m = R.up(t, 9, 1.6, 7.5, 1.7),
      peek = R.up(t, 9.4, 1.3, 2.1, 1.4) + R.up(t, 17.4, 1.3, 1.5, 1.4), eyes = R.up(t, 9.05, 0.5, 2.95, 0.6) + R.up(t, 17.05, 0.5, 2.35, 0.6);
    return {
      girl: {
        tip: [16 + 4.6 * s * go + 5 * R.wave(t, 2), 1 - 6 * s * go + 5 * R.wave(t, 3, 0.8)], down: down, rest: [15, -93], off: [21.5, -116.5],
        lean: 1.5 + 0.5 * R.wave(t, 4) - 2 * down, nod: 6 + 0.7 * R.wave(t, 6) - 5 * down, blink: R.blinks(t, 0.7), low: 0.5 - 0.5 * down, look: 0.3
      },
      ther: {
        lean: 1.5 + 0.4 * R.wave(t, 4, 1) + 1.2 * b, nod: -7 + 1.2 * R.wave(t, 10) * b + 5 * R.nods(t, [3.2, 12, 23.4]), blink: R.blinks(t, 2), talk: R.says(t, 16.8, 22), low: -0.2, look: 0.3,
        near: [29, -61], far: [mix(37, 42, b) + b * 1.5 * R.wave(t, 15), mix(-63, -94, b) + b * 1.8 * R.wave(t, 17, 1) - 3 * sin(PI * b)], farHand: ["rest-ther", "open-ther"], farShow: b > 0.45 ? 1 : 0, farThumb: b > 0.45 ? 1 : -1
      },
      boy: {
        lean: 5 + 0.6 * R.wave(t, 5, 2) + 1.5 * m, nod: -2 + 1.2 * R.wave(t, 7, 1), blink: R.blinks(t, 3.1), size: 1.22, low: 0.2,
        near: [mix(43, 49, m), mix(-113, -115, m) - 4 * sin(PI * m)], far: [31, -68], cut: [0.3, 0.06], nearHand: ["hold-boy"], toy: "doll-boy", leanStill: 5, farHand: ["rest-boy"]
      },
      dad: {
        lean: 3 + 0.3 * R.wave(t, 4, 2) * (1 - peek) + 1.5 * d, at: 6.6, nod: 1 + 0.5 * R.wave(t, 7, 1) * (1 - peek) + 10 * peek + 1.3 * R.wave(t, 11, 1) * d + 4 * R.nods(t, [5.2, 15]), blink: R.blinks(t, 1.4), talk: R.says(t, 21.9, 26.2),
        near: [9, 70, 40], far: mix3([-9, 70, 41], [-20, 88, 42], d).map(function (v, i) { return v + (i === 1 ? d * 1.6 * R.wave(t, 15) : 0); }), nearHand: { names: ["rest"], thumb: 1 }, farHand: { names: ["rest", "open"], show: d > 0.45 ? 1 : 0, thumb: d > 0.45 ? 1 : -1 },
        look: 0.3 - 0.2 * eyes, low: -0.1 + 0.9 * eyes
      }
    };
  }
  var TOWNS = {"town":{"cars":[{"p":[[1262.0,362.0],[1256.0,361.97],[1249.99,361.89],[1243.99,361.78],[1237.99,361.66],[1231.98,361.55],[1225.98,361.47],[1219.98,361.45],[1213.97,361.5],[1207.97,361.64],[1201.97,361.89],[1195.98,362.25],[1189.99,362.65],[1184.0,363.11],[1178.02,363.62],[1172.04,364.18],[1166.07,364.81],[1160.11,365.5],[1154.15,366.27],[1148.21,367.13],[1142.28,368.08],[1136.37,369.13],[1130.49,370.33],[1124.66,371.77],[1118.9,373.46],[1113.19,375.32],[1107.52,377.28],[1101.85,379.26],[1096.16,381.18],[1090.42,382.95],[1084.61,384.45],[1078.72,385.62],[1072.8,386.6],[1066.85,387.41],[1060.88,388.06],[1054.9,388.53],[1048.9,388.84],[1042.9,388.98],[1036.89,389.0],[1030.89,388.94],[1024.89,388.76],[1018.9,388.41],[1012.92,387.83],[1006.98,386.96],[1001.1,385.78],[995.3,384.22],[989.62,382.28],[984.05,380.04],[978.57,377.58],[973.16,374.97],[967.81,372.25],[962.49,369.48],[957.17,366.69],[951.84,363.93],[946.51,361.17],[941.29,358.19],[936.16,355.07],[931.07,351.89],[925.94,348.76],[920.74,345.77],[915.39,343.04],[909.88,340.68],[904.19,338.76],[898.41,337.13],[892.56,335.77],[886.66,334.67],[880.72,333.8],[874.75,333.16],[868.76,332.74],[862.76,332.51],[856.76,332.49],[850.76,332.67],[844.77,333.1],[838.8,333.77],[832.87,334.65],[826.96,335.72],[821.08,336.93],[815.22,338.24],[809.38,339.65],[803.58,341.18],[797.81,342.84],[792.06,344.58],[786.34,346.4],[780.63,348.27],[774.94,350.19],[769.27,352.15],[763.6,354.14],[757.95,356.16],[752.3,358.2],[746.66,360.26],[741.03,362.34],[735.4,364.42],[729.78,366.52],[724.15,368.63],[718.53,370.74],[712.92,372.86],[707.3,374.98],[701.68,377.09],[696.06,379.21],[690.44,381.32],[684.81,383.41],[679.18,385.5],[673.55,387.58],[667.91,389.64],[662.26,391.68],[656.61,393.69],[650.94,395.67],[645.27,397.64],[639.59,399.6],[633.92,401.57],[628.25,403.55],[622.58,405.52],[616.91,407.5],[611.24,409.47],[605.57,411.45],[599.9,413.42],[594.23,415.39],[588.56,417.35],[582.88,419.31],[577.2,421.27],[571.52,423.21],[565.84,425.14],[560.15,427.07],[554.46,428.98],[548.76,430.87],[543.06,432.75],[537.35,434.6],[531.63,436.42],[525.89,438.21],[520.15,439.95],[514.4,441.67],[508.64,443.38],[502.88,445.06],[497.1,446.69],[491.3,448.25],[485.48,449.71],[479.63,451.06],[473.75,452.29],[467.85,453.38],[461.92,454.32],[455.97,455.13],[450.0,455.82],[444.03,456.44],[438.05,456.99],[432.07,457.5],[426.09,457.99],[420.1,458.49],[414.11,458.87],[408.11,459.05],[402.11,459.32],[396.15,459.98],[390.22,460.94],[384.32,462.05],[378.47,463.37],[372.68,464.97],[366.98,466.87],[361.4,469.06],[355.91,471.5],[350.51,474.13],[345.19,476.9],[339.92,479.79],[334.72,482.78],[329.56,485.85],[324.44,489.0],[319.37,492.21],[314.33,495.47],[309.34,498.8],[304.45,502.29],[299.66,505.91],[294.94,509.62],[290.27,513.4],[285.64,517.21],[281.02,521.05],[276.4,524.88],[271.76,528.69],[267.08,532.46],[262.36,536.16],[257.55,539.77],[252.65,543.23],[247.63,546.52],[242.51,549.65],[237.31,552.65],[232.04,555.54],[226.72,558.33],[221.38,561.06],[216.01,563.75],[210.65,566.45],[205.31,569.19],[200.0,572.0]],"d":6.004,"stops":[0,222.1,414.3,876.6,1128.7],"homes":["Prospect","Waterbury","Brookfield","Danbury"],"v":64,"home":3.4,"from":9.8},{"p":[[1262.0,362.0],[1268.04,362.22],[1274.09,362.31],[1280.13,362.34],[1286.18,362.34],[1292.22,362.38],[1298.27,362.5],[1304.31,362.75],[1310.34,363.17],[1316.35,363.81],[1322.33,364.7],[1328.26,365.84],[1334.16,367.17],[1340.02,368.66],[1345.84,370.29],[1351.63,372.04],[1357.38,373.89],[1363.1,375.84],[1368.8,377.86],[1374.47,379.96],[1380.12,382.1],[1385.76,384.29],[1391.38,386.52],[1396.98,388.78],[1402.58,391.08],[1408.1,393.54],[1413.54,396.16],[1418.93,398.9],[1424.28,401.72],[1429.59,404.6],[1434.89,407.51],[1440.19,410.43],[1445.49,413.34],[1450.81,416.21],[1456.16,419.01],[1461.57,421.72],[1467.04,424.29],[1472.59,426.68],[1478.25,428.8],[1484.03,430.57],[1489.91,431.98],[1495.86,433.03],[1501.86,433.77],[1507.88,434.28],[1513.92,434.65],[1519.95,434.99],[1525.98,435.4],[1532.0,436.0]],"d":6.0453,"stops":[0,284.1],"homes":["Wallingford"],"v":52,"home":9,"from":3}],"car":1.0,"lane":7.3,"bend":24.0},"town-slim":{"cars":[{"p":[[284.0,231.0],[280.29,231.07],[276.58,231.03],[272.86,230.97],[269.15,230.95],[265.44,231.04],[261.74,231.29],[258.06,231.8],[254.44,232.6],[250.88,233.66],[247.39,234.92],[243.95,236.32],[240.55,237.8],[237.16,239.32],[233.77,240.82],[230.35,242.28],[226.99,243.85],[223.69,245.56],[220.43,247.33],[217.16,249.08],[213.83,250.73],[210.43,252.21],[206.91,253.38],[203.27,254.1],[199.57,254.44],[195.86,254.47],[192.16,254.24],[188.48,253.74],[184.84,253.02],[181.25,252.07],[177.73,250.9],[174.33,249.41],[171.09,247.59],[167.98,245.57],[164.96,243.41],[162.0,241.18],[159.04,238.93],[156.05,236.73],[153.02,234.58],[150.09,232.31],[147.21,229.97],[144.32,227.63],[141.38,225.38],[138.3,223.3],[135.04,221.52],[131.62,220.08],[128.1,218.91],[124.51,217.99],[120.86,217.32],[117.17,216.89],[113.46,216.67],[109.75,216.65],[106.05,216.84],[102.36,217.25],[98.71,217.93],[95.14,218.95],[91.69,220.32],[88.37,221.98],[85.22,223.93],[82.28,226.2],[79.66,228.82],[77.43,231.79],[75.65,235.04],[74.24,238.48],[73.09,242.01],[72.11,245.59],[71.28,249.2],[70.66,252.86],[70.17,256.54],[69.79,260.24],[69.48,263.93],[69.23,267.64],[69.01,271.34],[68.81,275.05],[68.62,278.76],[68.43,282.47],[68.23,286.17],[68.01,289.88],[67.78,293.58],[67.59,297.29],[67.42,301.0],[67.27,304.71],[67.14,308.42],[67.02,312.13],[66.91,315.84],[66.79,319.55],[66.67,323.26],[66.53,326.97],[66.38,330.68]],"d":3.7122,"stops":[0,89.1,181.9,323.0],"homes":["Prospect","Waterbury","Brookfield"],"v":24,"home":3,"from":12.1}],"car":0.66,"lane":4.85,"bend":14.879999999999999}};
  function spot(r, s) {
    var i = s / r.d, k = clamp(Math.floor(i), 0, r.p.length - 2);
    return mixp(r.p[k], r.p[k + 1], i - k);
  }
  function onRoad(r, s, n) {
    var p = spot(r, s), a = spot(r, s - n), b = spot(r, s + n);
    return [p[0], p[1], Math.atan2((b[1] - a[1]) / DS, b[0] - a[0])];
  }
  function effort(r, G) {
    if (r.e) return r.e;
    var e = [0], i, a, b, c, d, out = [0, 1].map(function (v) { return place(G, r, 0, v); });
    for (i = 1; i < r.p.length; i++) {
      d = r.d;
      out = out.map(function (q, v) { var z = place(G, r, i * r.d, v); d = Math.max(d, Math.sqrt((z[0] - q[0]) * (z[0] - q[0]) + (z[1] - q[1]) * (z[1] - q[1]))); return z; });
      a = onRoad(r, (i - 0.5) * r.d - G.bend, G.bend)[2]; b = onRoad(r, (i - 0.5) * r.d + G.bend, G.bend)[2]; c = Math.abs(wrap(b - a + PI, 2 * PI) - PI) / (2 * G.bend);
      e.push(e[i - 1] + d * (1 + Math.min(0.55, 34 * G.car * c)));
    }
    return (r.e = e);
  }
  function toEffort(r, s, G) { var e = effort(r, G), i = clamp(s / r.d, 0, e.length - 1.001), k = Math.floor(i); return mix(e[k], e[k + 1], i - k); }
  function toPlace(r, v) { var e = effort(r), k = 0; while (k < e.length - 2 && e[k + 1] < v) k++; return r.d * (k + clamp((v - e[k]) / (e[k + 1] - e[k]), 0, 1)); }
  function trip(r, t, G) {
    var w = [], T = 0, i, a, b, d, lit = [], stops = r.stops.map(function (s) { return toEffort(r, s, G); });
    for (i = 1; i < r.stops.length; i++) { d = (stops[i] - stops[i - 1]) / r.v + 0.9; w.push([T, T + d, stops[i - 1], stops[i]]); T += d + 2.6; }
    d = stops[stops.length - 1] / r.v + 0.9; w.push([T, T + d, stops[stops.length - 1], 0]); T += d + r.home;
    t = wrap(t + r.from, T);
    var s = 0, turn = 0, end = w[w.length - 2][1];
    w.forEach(function (q, j) {
      if (t < q[0]) return;
      a = q[2]; b = q[3];
      d = q[1] - q[0]; var u = clamp((t - q[0]) / d, 0, 1), e = 0.12;
      u = u < e ? u * u / (2 * e * (1 - e)) : u > 1 - e ? 1 - (1 - u) * (1 - u) / (2 * e * (1 - e)) : (u - e / 2) / (1 - e);
      s = toPlace(r, mix(a, b, u));
    });
    for (i = 1; i < r.stops.length; i++) {
      var q = w[i - 1], gone = w[w.length - 1];
      var pass = gone[0] + (gone[2] - stops[i]) / r.v + 2.2;
      lit.push(t < q[1] - 0.2 ? 0 : t < pass ? soft((t - q[1] + 0.2) / 0.9) : 1 - soft((t - pass) / 1.6));
    }
    turn = soft((t - end - 0.5) / 1.7);
    return { s: s, turn: turn, lit: lit, away: s < 1 };
  }
  var DOWN_ = rad(44), DS = sin(DOWN_), DC = cos(DOWN_), PAINT = [["#7fabc6", "#6a96b2", "#527d99", "#8a5a40", "#3a2d2b"], ["#efcf74", "#e2bb55", "#c39c3d", "#f6dccd", "#8a5a40"]];
  function plan(x0, x1, w, r) {
    var o = [], c = [[x1 - r, w - r, 0], [x0 + r, w - r, 90], [x0 + r, r - w, 180], [x1 - r, r - w, 270]];
    c.forEach(function (q) { for (var i = 0; i <= 4; i++) { var a = rad(q[2] + 22.5 * i); o.push([q[0] + r * cos(a), q[1] + r * sin(a), cos(a), sin(a)]); } });
    return o;
  }
  var BODY = plan(-6.7, 6.7, 2.95, 1.5), SILL = plan(-6.4, 6.4, 2.7, 1.4), GLASS = plan(-5, 3, 2.6, 0.9), ROOF = plan(-3.7, 1, 2.15, 0.8);
  function hull(p) {
    p = p.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function half(l) { var o = []; l.forEach(function (c) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (c[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (c[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(c); }); o.pop(); return o; }
    return half(p).concat(half(p.reverse()));
  }
  function mapCar(E, k, n, h) {
    var c = PAINT[n], S = 2.3, C = cos(h), Z = sin(h);
    function at(x, y, z) { return [S * (x * C - y * Z), -S * ((x * Z + y * C) * DS + z * DC)]; }
    function seen(x, y) { return -(x * Z + y * C); }
    function lay(o, z) { return o.map(function (p) { return at(p[0], p[1], z); }); }
    function shape(id, p, col) { E.p(k + id, p.length ? "M" + path(p) + "Z" : "M0 0", col); }
    function end(id, lo, z0, up, z1, dir, col) {
      var a = [], b = [];
      lo.forEach(function (p, i) { if (p[2] * dir > 0.35 && seen(p[2], p[3]) > -0.02) { a.push([p[3], at(p[0], p[1], z0)]); b.push([p[3], at(up[i][0], up[i][1], z1)]); } });
      function by(m, n) { return m[0] - n[0]; }
      function pt(q) { return q[1]; }
      shape(id, a.sort(by).map(pt).concat(b.sort(by).reverse().map(pt)), col);
    }
    function round(id, x, y, z, r, col, grow) {
      var p = [], i, a; r *= grow === undefined ? 1 : clamp(grow, 0, 1);
      for (i = 0; i < 18; i++) { a = PI * i / 9; p.push(at(x + r * cos(a), y, z + r * sin(a))); }
      shape(id, p, col);
    }
    function light(id, x, y, look, col) {
      var g = clamp(seen(cos(look), sin(look)) * 2.6, 0, 1), p = [], i, a;
      for (i = 0; i < 8; i++) { a = PI * i / 4; p.push(at(x - sin(look) * 0.62 * g * cos(a), y + cos(look) * 0.62 * g * cos(a), 2.15 + 0.42 * g * sin(a))); }
      shape(id, p, col);
    }
    function dot(c, r) { var o = [], i; for (i = 0; i < 12; i++) o.push([c[0] + r * cos(PI * i / 6), c[1] + r * sin(PI * i / 6)]); return o; }
    var side = C > 0 ? -1 : 1, near = Math.min(1, Math.abs(C) * 3);
    shape("-sh", hull(lay(BODY, 0)).map(function (p) { return [p[0] * 1.03 + 0.8, p[1] * 1.03 + 1]; }), "#b4bfc2");
    shape("-low", hull(lay(SILL, 0.75).concat(lay(BODY, 1.6), lay(BODY, 2.7))), c[2]);
    end("-front", BODY, 1, BODY, 2.7, 1, c[1]); end("-rear", BODY, 1, BODY, 2.7, -1, c[1]);
    [-4.1, 4.1].forEach(function (x, i) {
      round("-w" + i, x, side * 2.96, 1.15, 1.5, "#4d585c", near); round("-h" + i, x, side * 3, 1.15, 0.65, "#e3e9ea", near);
    });
    light("-l0", 6.35, 1.75, rad(22), "#fff6d6"); light("-l1", 6.35, -1.75, rad(-22), "#fff6d6");
    light("-l2", -6.35, 1.8, rad(158), "#d5705c"); light("-l3", -6.35, -1.8, rad(-158), "#d5705c");
    shape("-top", lay(BODY, 2.75), c[0]);
    shape("-glass", hull(lay(GLASS, 2.75).concat(lay(ROOF, 4.7))), "#c4dae5");
    end("-wind", GLASS, 2.75, ROOF, 4.7, 1, "#e3eff4"); end("-back", GLASS, 2.75, ROOF, 4.7, -1, "#b3ccd9");
    var d = at(0.95, 1.2, 3.2), e = at(0.45, 1.2, 3.5);
    shape("-hair", dot(e, 1.8), c[4]);
    shape("-head", dot(d, 1.5), c[3]);
    E.l(k + "-post", [[-5, 2.6, -3.7, 2.15], [3, 2.6, 1, 2.15], [-5, -2.6, -3.7, -2.15], [3, -2.6, 1, -2.15], [-1.2, 2.6, -1.4, 2.15], [-1.2, -2.6, -1.4, -2.15]].map(function (p, i) {
      var y = p[1] > 0 ? 1 : -1, x = i > 3 ? 0 : p[0] > 0 ? 1 : -1;
      if (x) { p = [p[0] - 0.3 * x, p[1] - 0.3 * y, p[2] - 0.25 * x, p[3] - 0.25 * y]; }
      return seen(0, y) > 0 || seen(x, 0) > 0 ? "M" + path([at(p[0], p[1], 2.75), at(p[2], p[3], 4.7)]) : "";
    }).join("") || "M0 0", c[1], 0.9);
    shape("-roof", lay(ROOF, 4.8), c[0]);
  }
  function place(G, r, s, v) {
    var p = onRoad(r, s, 3 * G.car), b = p[2] - PI * v;
    return [p[0] - G.lane * sin(b), p[1] + G.lane * cos(b) * DS, b];
  }
  function drive(G, r, c) {
    var a = place(G, r, c.s, c.turn), e = 9.4 * G.car, v = c.turn, m = place(G, r, c.s - e, v), n = place(G, r, c.s + e, v), g = v > 0.5 ? -1 : 1;
    if (v > 0 && v < 1) return { x: a[0], y: a[1], h: -a[2] };
    return { x: (m[0] + n[0]) / 2, y: (m[1] + n[1]) / 2, h: -Math.atan2(g * (n[1] - m[1]) / DS, g * (n[0] - m[0])) };
  }
  function townLayers(E, q, kind) {
    var G = TOWNS[kind];
    return {
      cars: function () {
        G.cars.forEach(function (r, i) {
          var z = drive(G, r, q[i]), k = "car" + i;
          E.g(k, "translate(" + f(z.x) + " " + f(z.y) + ") scale(" + G.car + ")", function () { mapCar(E, k, i, z.h); }, q[i].away);
        });
      },
      lights: function () { G.cars.forEach(function (r, i) { r.homes.forEach(function (n, j) { E.o("lit" + i + j, f(q[i].lit[j]), function () { E.s("lit-" + kind + "-" + n); }); }); }); }
    };
  }
  function townAt(t, kind) { return TOWNS[kind].cars.map(function (r) { return trip(r, t, TOWNS[kind]); }); }
  function townStill(kind) { return townAt(0, kind); }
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
  var STREETS = {
    street: { man: { k: 0.59, y: 443, from: -110, to: 1860, start: 1130, rest: 6 }, pair: { k: 0.57, y: 432, from: -110, to: 1860, start: 690, rest: 6 }, tell: [965, 330, 0.335], hear: [997, 330, 0.335],
      bus: { k: 1, y: 398, from: -540, to: 1780, start: 70, v: 88, rest: 12 }, car: { k: 1, y: 358.5, from: 1770, to: -210, start: 1382, v: 104, rest: 15 } },
    "street-slim": { man: { k: 0.42, y: 283, from: -80, to: 440, start: 268, rest: 4 }, pair: { k: 0.41, y: 274, from: -80, to: 440, start: 62, rest: 4 },
      bus: { k: 0.6, y: 252, from: -330, to: 430, start: -318, v: 46, rest: 12 }, car: { k: 0.6, y: 227.5, from: 420, to: -130, start: 143, v: 52, rest: 11 } }
  };
  var PACE = 62;
  function stroll(w, pace, t) {
    var way = w.to > w.from ? 1 : -1, v = pace * w.k, all = Math.abs(w.to - w.from) / v, s = wrap(t + Math.abs(w.start - w.from) / v, all + w.rest);
    return { x: w.from + way * v * s, X: pace * t, away: s > all };
  }
  function streetLayers(E, q, kind) {
    var G = STREETS[kind];
    function spot(p, flip) { return "translate(" + p[0] + " " + p[1] + ") scale(" + (flip ? -p[2] : p[2]) + " " + p[2] + ")"; }
    function wheel(n, x, y, turn, p) { E.g(n + "-at", "translate(" + x + " " + y + ")", function () { E.s("tread" + p); E.g(n, "rotate(" + f(turn) + ")", function () { E.s("wheel" + p); }); }); }
    return {
      car: function () { E.g("auto", "translate(" + f(q.car.x) + " " + G.car.y + ") scale(" + G.car.k + ")", function () { E.s("auto-under"); E.g("auto-up", "translate(0 " + f(q.car.bob) + ")", function () { E.s("auto-" + kind); }); wheel("cw1", 33.7, -12.9, q.car.turn, "2"); wheel("cw2", 137.5, -12.9, q.car.turn, "2"); }, q.car.away); },
      bus: function () {
        E.g("bus", "translate(" + f(q.bus.x) + " " + G.bus.y + ") scale(" + G.bus.k + ")", function () {
          E.s("bus-under");
          E.g("bus-up", "translate(0 " + f(q.bus.bob) + ")", function () { E.s("bus-" + kind); });
          wheel("bw1", 104.6, -23.0, q.bus.turn, ""); wheel("bw2", 329.4, -23.0, q.bus.turn, "");
        }, q.bus.away);
      },
      neighbors: function () { if (G.tell) { E.g("t", spot(G.tell), function () { neighbor(E, "t", "tell", q.tell); }); E.g("h", spot(G.hear, true), function () { neighbor(E, "h", "hear", q.hear); }); } },
      walkers: function () {
        E.g("pair", "translate(" + f(q.pair.x) + " " + G.pair.y + ") scale(" + G.pair.k + ")", function () { pair(E, q.pair); }, q.pair.away);
        E.g("man", "translate(" + f(q.man.x) + " " + G.man.y + ") scale(" + G.man.k + ")", function () { man(E, q.man); }, q.man.away);
      }
    };
  }
  function streetAt(t, kind) {
    var G = STREETS[kind], q = {}, c, o, w;
    o = stroll(G.man, PACE * G.pair.k / G.man.k, t); o.S = 55; o.X += 2; c = cos(PI * o.X / o.S);
    o.who = "man"; o.lean = 0.8 + 0.4 * sin(2 * PI * o.X / o.S); o.nod = 0.8 * sin(2 * PI * o.X / o.S + 0.6);
    o.far = swing(A2, -8 + 14 * c, 2 + 18 * c); o.farHand = "walk";
    o.near = swing(A1, -3 - 3.5 * c, 45 - 3 * c); o.nearHand = "hold";
    o.pull = 1.6 * sin(t * 1.3) + 1.2 * sin(t * 0.47); o.sag = 1.6 * c - 0.8 * o.pull;
    o.dog = { X: o.X / 0.95, wag: 13 * sin(t * 9.5) * (0.55 + 0.45 * sin(t * 0.8)), nod: 2.4 * sin(4 * PI * o.X / 0.95 / 52 + 1) + 3 * sin(t * 0.6) };
    q.man = o;
    o = stroll(G.pair, PACE, t);
    var look = visit(wrap(t, 11) - 3, 0.9, 2.4, 1.1);
    var m = { who: "mom", X: o.X + 51.5, S: 50 }, n = { who: "kid", X: o.X / 0.62 + 2, S: 60 }, b = cos(PI * n.X / n.S), H = [31 + 1.1 * sin(t * 1.7), -90 + 0.9 * b];
    c = cos(PI * m.X / m.S);
    m.lean = 0.8 + 0.4 * sin(2 * PI * m.X / m.S); m.nod = 5 + 0.7 * sin(2 * PI * m.X / m.S + 0.6);
    m.far = swing(A2, -9 + 13 * c, 16 * c); m.farHand = "walk";
    var v1 = [H[0] - 7.6, H[1] - low(m) - 4.8], v2 = [(H[0] - 66) / 0.62 + 11, H[1] / 0.62 - low(n) + 3.4];
    m.near = [joint(A1, v1, UP, LOW), v1]; m.nearHand = "hold";
    n.lean = 1.2 + 0.7 * sin(2 * PI * n.X / n.S); n.nod = -10 + 1.2 * sin(2 * PI * n.X / n.S) + 17 * look; n.size = 1.12;
    n.far = [joint(A2, v2, 30.6, 26, -1), v2]; n.farHand = "hold";
    n.near = swing(A1, 4 - 17 * b, 17 - 23 * b); n.nearHand = "walk";
    o.mom = m; o.kid = n; q.pair = o;
    var z = wrap(t + 1.6, 15), a = visit(z, 0.95, 5.6, 1), e = visit(z - 8.2, 0.95, 4.2, 1), s1 = z > 0.5 && z < 7 && sin(z * 13) + 0.7 * sin(z * 7.7) > -0.15, s2 = z > 8.6 && z < 13.4 && sin(z * 12.2) + 0.7 * sin(z * 8.3) > -0.15;
    q.tell = { g: a, rest: [-6, 14], high: [7, 104], beat: a * (11 * sin(z * 3.1) + 5 * sin(z * 5.3 + 1)), off: [4, 5], lean: 0.8 * sin(t * 0.7) + 1.2 * a, nod: 2 * sin(z * 2.2) * a + 7 * visit(z - 9.6, 0.4, 0.05, 0.5) + 6 * visit(z - 11.6, 0.4, 0.05, 0.5), talk: s1 };
    q.hear = { g: e, rest: [-9, 18], high: [2, 82], beat: e * (9 * sin(z * 2.7 + 1) + 4 * sin(z * 4.9)), off: [5, 7], lean: 0.8 * sin(t * 0.6 + 2) + 1.2 * e, nod: 3 + 1.8 * sin(z * 2.4) * e + 7 * visit(z - 2.2, 0.4, 0.05, 0.5) + 6 * visit(z - 3.2, 0.4, 0.05, 0.5) + 7 * visit(z - 5.6, 0.4, 0.05, 0.5), talk: s2 };
    w = G.bus; o = stroll({ from: w.from, to: w.to, start: w.start, rest: w.rest, k: 1 }, w.v, t); o.bob = 0.7 * sin(t * 2.3) * sin(t * 0.9); o.turn = deg((o.x - w.from) / w.k / 22.475); q.bus = o;
    w = G.car; o = stroll({ from: w.from, to: w.to, start: w.start, rest: w.rest, k: 1 }, w.v, t); o.bob = 0.4 * sin(t * 2.9) * sin(t * 1.1); o.turn = deg((o.x - w.from) / w.k / 12.6); q.car = o;
    return q;
  }
  var FAM = {
    y: 880,
    boy: { k: 1.85, sx: 17, wx: 16, hx: 17.2, hy: -90, head: 0.98, hip: 7.1 },
    mom: { k: 2.08, sx: 17.4, wx: 14.5, hx: 17.6, hy: -90, head: 0.93, hip: 7.8 },
    dad: { k: 2.22, sx: 21, wx: 18.4, hx: 18.8, hy: -89, head: 0.93, hip: 8.3 },
    sis: { k: 1.75, sx: 16, wx: 15.2, hx: 17, hy: -88, head: 1.02, hip: 7.4 }
  };
  var FT = 46.5, FS = 43.7;
  function famAt(g, o, x, y) {
    var a = rad(o.lean), Y = (y + 97) * o.tall;
    return [o.x + g.k * (x * cos(a) - Y * sin(a)), FAM.y + g.k * (x * sin(a) + Y * cos(a) - 97 - o.h)];
  }
  function heelShoe(E, k, who, x, y, a, turn) {
    var s = sin(rad(a)), c = cos(rad(a)), h = 1.5 + 6.5 * c, m = Math.max(24 * s, 2.2), top = h - 2.5 * s;
    function sole(w, y0, y1) {
      var l = y1 - y0;
      function half(q) { return [[q * 4, 0, q * (5.4 + w), 0.05, q * (5.4 + w), 0.2], [q * (5.4 + w), 0.36, q * (4.7 + w), 0.42, q * (5.2 + w), 0.52], [q * (6 + w), 0.62, q * (7.2 + w), 0.68, q * (6.9 + w), 0.8], [q * (6.2 + w), 0.95, q * 3.4, 1, 0, 1]]; }
      function put(c) { return "C" + c.map(function (v, n) { return f(n % 2 ? y0 + l * v : v); }).join(" "); }
      function back(h) { var p = [[0, 0]], o = ""; h.forEach(function (c) { p.push([c[4], c[5]]); }); for (var n = h.length - 1; n >= 0; n--) o += put([h[n][2], h[n][3], h[n][0], h[n][1], p[n][0], p[n][1]]); return o; }
      return "M0 " + f(y0) + half(1).map(put).join("") + back(half(-1)) + "Z";
    }
    E.g(k, "translate(" + f(x) + " " + f(y) + ") rotate(" + f(turn) + ")", function () {
      var v = mix(-3.4, 0, clamp(s * 3, 0, 1));
      E.p(k + "-rim", sole(1.3 + v, h - 3, h + m + 1.8 * s), "f" + who + ".shoe");
      E.p(k + "-sole", sole(v, top, h + m), "fam.sole");
      E.l(k + "-tread", s < 0.3 ? "M0 0" : [0.14, 0.58, 0.72, 0.86].map(function (p, i) { var q = top + (h + m - top) * p, w = i ? 4.4 : 3.2; return "M" + -w + " " + f(q) + "Q0 " + f(q + 1.5 * s) + " " + w + " " + f(q); }).join(""), "fam.tread", 1);
      E.p(k + "-heel", "M-4.6 -5C-4.8 -1 -6.2 " + f(h * 0.5) + " -5.8 " + f(h - 0.6) + "Q0 " + f(h - 0.6) + " 5.8 " + f(h - 0.6) + "C6.2 " + f(h * 0.5) + " 4.8 -1 4.6 -5Z", "f" + who + ".shoe");
      E.l(k + "-band", "M-5.3 " + f(h) + "Q0 " + f(h + 1.4 * s) + " 5.3 " + f(h), "fam.sole", 2.6);
      E.l(k + "-tab", "M0 -2V" + f(h * 0.42), "f" + who + ".cuff", 3);
    });
  }
  function footH(a) { return 2.6 + 6.5 * cos(rad(a)) + Math.max(24 * sin(rad(a)), 0); }
  function famPlant(g, o, s, l) {
    var X = (l.x - o.x) / g.k - s * g.hip, a = Math.asin(clamp(X / (FT + FS), -0.9, 0.9)) + s * rad(l.knee || 0), b = Math.asin(clamp((X - FT * sin(a)) / FS, -0.9, 0.9)), M = (FT * cos(a) + FS * cos(b)) * 0.998, V = 97 + o.h - (l.lift || 0), toe = l.toe || 0, i;
    for (i = 0; i < 124 && toe < 62 && V - footH(toe) > M; i++) toe += 0.5;
    if (i && toe < 62) toe -= 0.5 * clamp((footH(toe) - V + M) / Math.max(1e-6, footH(toe) - footH(toe - 0.5)), 0, 1);
    var F = deg(Math.acos(clamp((V - footH(toe)) / M, 0.3, 1)));
    return { a: deg(a), b: deg(b), fwd: F, back: F, toe: toe, turn: l.turn };
  }
  function backLeg(E, k, who, g, o, i) {
    var s = i ? 1 : -1, l = famPlant(g, o, s, o.legs[i]), z = o.air || 0, h = [s * g.hip, -97 - o.h], w = o.slim ? [18.5, 14.4, 11.6] : [19.4, 17, 15.4], F, B, n, a, e, d;
    if (z) Object.keys(l).forEach(function (p) { l[p] = mix(l[p], g.fly[i][p], z); });
    F = l.fwd; B = l.back;
    n = [h[0] + FT * sin(rad(l.a)), h[1] + FT * cos(rad(l.a)) * cos(rad(F))];
    a = [n[0] + FS * sin(rad(l.b)), n[1] + FS * cos(rad(l.b)) * cos(rad(B))];
    d = dist(n, a); e = mixp(a, n, 5 / d);
    E.l(k + "-ankle", "M" + path([mixp(a, n, 10 / d), mixp(a, n, 1 / d)]), "fam.sock", 7.4);
    heelShoe(E, k + "-shoe", who, a[0], a[1], l.toe, l.turn);
    E.p(k, limb(h, n, e, w, 11).d, "f" + who + ".leg");
    var bend = clamp((F + B - 54) / 18, 0, 1), v = 5.5 * bend;
    E.l(k + "-bend", "M" + f(n[0] - v) + " " + f(n[1] - 1) + "Q" + f(n[0]) + " " + f(n[1] + 1.6) + " " + f(n[0] + v) + " " + f(n[1] - 1.4), "f" + who + ".seam", f(1.2 * bend));
    if (o.cuff) { var u = Math.atan2(a[1] - n[1], a[0] - n[0]); E.l(k + "-cuff", "M" + path([[e[0] - sin(u) * (w[2] / 2 - 0.9), e[1] + cos(u) * (w[2] / 2 - 0.9)], [e[0] + sin(u) * (w[2] / 2 - 0.9), e[1] - cos(u) * (w[2] / 2 - 0.9)]]), "f" + who + ".cuff", 4.4); }
    return n;
  }
  function backShirt(g, low, wide) {
    var s = g.sx, w = g.wx, x = g.hx + wide, y = g.hy - low;
    function side(q) { return [[q * (s - 3), -155.4], [q * s, -150.5], [q * (s + 1), -146], [q * (s + 0.2), -137], [q * (s - 1.2), -127], [q * (s - 2), -121], [q * w, -119], [q * w, -115.5], [q * (w + 0.2), -109], [q * x, -107.5], [q * x, y]]; }
    function c(a, b, d) { return "C" + f(a[0]) + " " + f(a[1]) + " " + f(b[0]) + " " + f(b[1]) + " " + f(d[0]) + " " + f(d[1]); }
    var L = side(-1), R = side(1);
    return "M-6 -158.4" + c([-9, -156.8], L[0], L[1]) + c(L[2], L[3], L[4]) + c(L[5], L[6], L[7]) + c(L[8], L[9], L[10]) + c([-6, y + 3], [6, y + 3], R[10]) + c(R[9], R[8], R[7]) + c(R[6], R[5], R[4]) + c(R[3], R[2], R[1]) + c(R[0], [9, -156.8], [6, -158.4]) + "Q0 -155 -6 -158.4Z";
  }
  function P2(p) { return f(p[0]) + " " + f(p[1]); }
  function famShoulder(g, o, q, at) {
    var S = famAt(g, o, q * (g.sx - 5.4), -148.5), up = clamp(((S[1] - at[1]) / (56.4 * g.k) + 0.55) / 1.35, 0, 1);
    return { up: up, at: famAt(g, o, q * (g.sx - 5.2 - 0.6 * up), -147.5 - 3 * up) };
  }
  function meet(q, a, b, p) {
    for (var i = 0; i < 8; i++) [[a, 1], [b, -1]].forEach(function (w) {
      var g = FAM[w[0]], A = famShoulder(g, q[w[0]], w[1], p).at, d = dist(A, p), L = 0.99 * g.k * (UP + LOW + 6);
      if (d > L) p = mixp(A, p, L / d);
    });
    return p;
  }
  function backArm(E, k, who, g, o, q, h) {
    var K = g.k, Z = famShoulder(g, o, q, h.at), up = Z.up, A = Z.at, n = clamp(dist(A, h.at) / ((UP + LOW + (h.len || 0)) * K * (h.ext || 0.96)), 0.5, 1), U = UP * K * n, W = LOW * K * n, H = (h.len || 0) * K, t = h.at, w = [mix(t[0], A[0], 0.2), mix(t[1], A[1], 0.2)], i, e, a, s = q * (h.bend || 1);
    for (i = 0; i < 16; i++) { e = joint(A, w, U, W, s); a = Math.atan2(w[1] - e[1], w[0] - e[0]); w = [t[0] - H * cos(a), t[1] - H * sin(a)]; }
    e = joint(A, w, U, W, s); a = Math.atan2(w[1] - e[1], w[0] - e[0]);
    E.p(k, limb(mixp(A, e, 0.47), e, w, [11.8 * K, 10.8 * K, 8.4 * K], 9 * K * n).d, "f" + who + ".skin");
    var u = Math.atan2(e[1] - A[1], e[0] - A[0]), N = [sin(u), -cos(u)], c = 0.56 * U, r = 7.9 * K, z = [A[0] + cos(u) * c, A[1] + sin(u) * c],
      out = [z[0] + q * N[0] * r, z[1] + q * N[1] * r], inn = [z[0] - q * N[0] * r, z[1] - q * N[1] * r], T = famAt(g, o, q * 7, -157.4), B = famAt(g, o, q * (g.sx - 1.4 - 1.2 * up), -134 + 12 * up),
      p1 = [A[0] + q * N[0] * r * 1.04, A[1] + q * N[1] * r * 1.04], p2 = [mix(A[0] - q * N[0] * r, B[0], 0.35), mix(A[1] - q * N[1] * r, B[1], 0.35)];
    var D = [cos(u), sin(u)], v = 0.45 * dist(T, p1), t1 = famAt(g, o, q * 11.5, -156.4);
    E.p(k + "-sleeve", "M" + P2(T) + "C" + P2(t1) + " " + P2([p1[0] - D[0] * v, p1[1] - D[1] * v]) + " " + P2(p1) + "L" + P2(out) + "Q" + P2([z[0] + D[0] * 1.8 * K, z[1] + D[1] * 1.8 * K]) + " " + P2(inn) + "Q" + P2(p2) + " " + P2(B) + "L" + P2(famAt(g, o, q * 2, -132)) + "Z", "f" + who + ".top");
    var f0 = famAt(g, o, q * (g.sx - 2 - 0.4 * up), -131 + 10 * up), f1 = famAt(g, o, q * (g.sx - 5.6 - 1.6 * up), -142.5 + 4 * up);
    E.l(k + "-fold", "M" + P2(f0) + "Q" + P2([mix(f0[0], f1[0], 0.35), mix(f0[1], f1[1], 0.75)]) + " " + P2(f1), "f" + who + ".fold", f(1.15 * K));
    E.g(k + "-hand", "translate(" + f(w[0] + 1.5 * K * cos(a)) + " " + f(w[1] + 1.5 * K * sin(a)) + ") rotate(" + f(deg(a) - 90 + (h.turn || 0)) + ") scale(" + f((h.flip || 1) * 0.88 * K) + " " + f(0.88 * K) + ")", function () {
      h.hands.forEach(function (p, i) { E.g(k + "-h" + i, "", function () { E.s(p + "-f" + who); }, i !== (h.show || 0)); });
    });
  }
  function famBody(E, k, who, o) {
    var g = FAM[who], H = -97 - o.h;
    E.g(k + "-low", "translate(" + f(o.x) + " " + FAM.y + ") scale(" + g.k + ")", function () {
      backLeg(E, k + "-leg0", who, g, o, 0); backLeg(E, k + "-leg1", who, g, o, 1);
      E.p(k + "-seat", "M" + f(1.5 - g.hx) + " " + f(H - 1) + "C" + f(0.4 - g.hx) + " " + f(H + 3) + " " + f(-g.hip - 9.6) + " " + f(H + 6) + " " + f(-g.hip - 9.4) + " " + f(H + 12) + "L0 " + f(H + 15) + "L" + f(g.hip + 9.4) + " " + f(H + 12) + "C" + f(g.hip + 9.6) + " " + f(H + 6) + " " + f(g.hx - 0.4) + " " + f(H + 3) + " " + f(g.hx - 1.5) + " " + f(H - 1) + "Z", "f" + who + ".leg");
      E.l(k + "-seam", "M0 " + f(H + 4) + "V" + f(H + 12.5) + "M-13.6 " + f(H + 10) + "V" + f(H + 16.500) + "q4 3 8 0V" + f(H + 10) + "M5.6 " + f(H + 10) + "V" + f(H + 16.5) + "q4 3 8 0V" + f(H + 10), "f" + who + ".seam", 1.1);
      E.g(k + "-up", "translate(0 " + f(-o.h) + ") rotate(" + f(o.lean) + " 0 -97) translate(0 " + f(-97 * (1 - o.tall)) + ") scale(1 " + f(o.tall) + ")", function () {
        E.p(k + "-shirt", backShirt(g, o.hem || 0, o.wide || 0), "f" + who + ".top");
        E.s("back-f" + who);
      });
    });
  }
  function famHead(E, k, who, o) {
    var g = FAM[who];
    E.g(k + "-top", "translate(" + f(o.x) + " " + FAM.y + ") scale(" + g.k + ")", function () {
      E.g(k + "-neck", "translate(0 " + f(-o.h) + ") rotate(" + f(o.lean) + " 0 -97) translate(0 " + f(-97 * (1 - o.tall)) + ") scale(1 " + f(o.tall) + ")", function () { E.s("nape-f" + who); });
      E.g(k + "-tilt", "translate(0 " + f(-o.h) + ") rotate(" + f(o.lean) + " 0 -97) translate(0 " + f(-97 - 58 * o.tall) + ") rotate(" + f(o.nod) + ") scale(" + g.head + ")", function () {
        E.g(k + "-ear0", "translate(" + -12.9 + " -17.500) scale(-1 1)", function () { E.s("ear-f" + who); }, who === "mom" || who === "sis");
        E.g(k + "-ear1", "translate(" + 12.9 + " -17.5)", function () { E.s("ear-f" + who); }, who === "mom" || who === "sis");
        E.g(k + "-hair", "", function () {
          if (who !== "mom") { E.s("nob-f" + who); return; }
          var l = o.hair, y = mix(19, 9, l), x = mix(12.6, 18, l), m = mix(16.4, 19, l), z = o.sway || 0;
          E.p(k + "-long", "M0 -37.6C-10 -37.6 -15 -30 -14.6 -20C-14.4 -13 " + f(-m) + " -8 " + f(-m + 0.4 * z) + " " + f(y - 15) + "C" + f(-m + 0.6 * z) + " " + f(y - 8) + " " + f(-x - 1.5 + z) + " " + f(y - 4) + " " + f(-x + z) + " " + f(y + 1) + "C" + f(-x + 4 + z) + " " + f(y + 2.5) + " " + f(-5.5 + z) + " " + f(y + 2) + " " + f(-3.5 + z) + " " + f(y + 5.5) + "C" + f(-1 + z) + " " + f(y + 3) + " " + f(3 + z) + " " + f(y + 6) + " " + f(6 + z) + " " + f(y + 3.5) + "C" + f(8 + z) + " " + f(y + 3) + " " + f(x - 2 + z) + " " + f(y + 2.5) + " " + f(x + z) + " " + f(y) + "C" + f(x + 1.5 + z) + " " + f(y - 4) + " " + f(m + 0.6 * z) + " " + f(y - 8) + " " + f(m + 0.4 * z) + " " + f(y - 15) + "C" + f(m) + " -8 14.4 -13 14.6 -20C15 -30 10 -37.6 0 -37.6Z", "fmom.hair");
          E.l(k + "-strands", "M-1 -31.5C-9 -26 -9.500 -14 " + f(-0.62 * m + 0.5 * z) + " " + f(y - 12) + "Q" + f(-0.7 * m + z) + " " + f(y - 7) + " " + f(-0.55 * x + z) + " " + f(y - 3) + "M1.5 -31.5C9.5 -26 9 -15 " + f(0.55 * m + 0.5 * z) + " " + f(y - 13) + "Q" + f(0.66 * m + z) + " " + f(y - 7) + " " + f(0.5 * x + z) + " " + f(y - 3) + "M.5 -24C1.5 -14 -1.5 -6 " + f(0.5 * z) + " " + f(y - 8), "fmom.strand", 1.1);
        });
      });
    });
  }
  function familyLayers(E, q) {
    var A = q.arms;
    function arms(k, w, n) { var g = FAM[w]; if (n !== 1) backArm(E, k + "-a0", w, g, q[w], -1, A[w][0]); if (n !== 0) backArm(E, k + "-a1", w, g, q[w], 1, A[w][1]); }
    return {
      shade: function () { ["boy", "mom", "dad", "sis"].forEach(function (w) { var o = q[w], h = clamp(o.h / 40, 0, 1), k = FAM[w].k; E.g("fs-" + w, "translate(" + f(o.x) + " " + (FAM.y + 3) + ") scale(" + f(k * (1 - 0.32 * h)) + ")", function () { E.o("fso-" + w, f(1 - 0.4 * h), function () { E.s("shade"); }); }); }); },
      family: function () {
        famBody(E, "fm", "mom", q.mom); famBody(E, "fd", "dad", q.dad); famBody(E, "fb", "boy", q.boy); famBody(E, "fg", "sis", q.sis);
        arms("fb", "boy"); famHead(E, "fb", "boy", q.boy);
        arms("fg", "sis");
        arms("fm", "mom"); famHead(E, "fm", "mom", q.mom);
        arms("fd", "dad"); famHead(E, "fd", "dad", q.dad);
        famHead(E, "fg", "sis", q.sis);
      }
    };
  }
  FAM.boy.fly = [{ a: -3, b: -1, fwd: 14, back: 26, toe: 62, turn: 0 }, { a: 4, b: 11, fwd: 18, back: 36, toe: 58, turn: -16 }];
  FAM.mom.fly = [{ a: -4, b: 1, fwd: 10, back: 22, toe: 62, turn: 2 }, { a: 4, b: 8, fwd: 16, back: 32, toe: 58, turn: -22 }];
  FAM.dad.fly = [{ a: -15, b: -8, fwd: 16, back: 36, toe: 60, turn: 34 }, { a: 13, b: 13, fwd: 14, back: 30, toe: 62, turn: -3 }];
  FAM.sis.fly = [{ a: -2, b: 2, fwd: 18, back: 40, toe: 60, turn: 26 }, { a: 1, b: 4, fwd: 14, back: 30, toe: 64, turn: 8 }];
  var HOP = 1.76, DOWN = 2.2, JUMP = [[0, 0], [0.16, -9], [0.31, -17], [0.41, -15], [0.5, 0], [0.58, 14], [0.67, 25], [0.77, 31.8], [0.9, 34], [1.03, 31.8], [1.13, 25], [1.22, 14], [1.3, 0], [1.38, -10.5], [1.47, -15], [1.57, -13.2], [1.67, -7.6], [HOP, 0], [1.82, 5], [1.9, 9.1], [1.98, 10.5], [2.06, 9.1], [2.14, 5], [DOWN, 0], [2.27, -6], [2.35, -9.5], [2.44, -8.8], [2.58, -4], [2.74, -0.8], [2.9, 0], [3.05, -0.6], [3.2, 0]];
  var CAST = {
    boy: { late: 0.08, top: 33, dip: 0.8, x: [[0, 166], [0.5, 166], [0.9, 164], [1.25, 171], [1.55, 172], [1.76, 188], [1.98, 221], [2.2, 254], [2.4, 262], [2.7, 263]], stand: [147, 185], land: [148, 197], home: [243, 279], push: 0, knee: [2.5, 3.5],
      lean: [[0, 0], [0.4, 1], [0.9, -4], [1.4, -2], [1.62, 2], [1.8, 6], [2.05, 4], [2.3, -1], [2.6, 2], [3, 4]], nod: [[0, 3], [0.4, 2], [0.9, -4], [1.4, 2], [1.8, 4], [2.1, 0], [2.35, 4], [2.7, 3], [3.2, 7]], wide: 1.2, trim: { cuff: true } },
    mom: { late: 0, top: 28, dip: 0.85, x: [[0, 284], [0.5, 284], [0.9, 282], [1.25, 287], [1.55, 288], [1.76, 298], [1.98, 319.5], [2.2, 341], [2.4, 346], [2.68, 346]], stand: [264, 304], land: [255, 321], home: [326, 366], push: 0, knee: [2.5, 3.5],
      lean: [[0, 0], [0.4, 1], [0.9, 1], [1.4, 1], [1.62, 1], [1.8, 4], [2.05, 3], [2.3, -1], [2.6, 0], [3, 1]], nod: [[0, -3], [0.4, -2], [0.9, 3], [1.4, -3], [1.8, 2], [2.1, 0], [2.35, 3], [2.6, 2], [3.1, 8]], wide: 0.8, trim: { slim: true, cuff: true } },
    dad: { late: 0, top: 34, dip: 1, x: [[0, 454], [0.5, 454], [0.9, 452], [1.25, 450], [1.55, 450], [1.76, 448], [1.98, 443], [2.2, 438], [2.5, 437]], stand: [423, 485], land: [402, 498], home: [408, 466], push: -1, knee: [3, 4.5],
      lean: [[0, 0], [0.4, -1], [0.9, -1], [1.4, -1], [1.8, 0], [2.6, 0], [3, -1]], nod: [[0, 3], [0.4, 2], [0.9, -2], [1.4, 3], [2, 0], [2.35, 3], [2.7, -3], [3.2, -8]], wide: 1.4, trim: { cuff: true } },
    sis: { late: 0.1, top: 45, dip: 0.8, x: [[0, 598], [0.5, 598], [0.9, 602], [1.25, 594], [1.55, 593], [1.76, 582], [1.98, 560], [2.2, 538.5], [2.4, 534.5], [2.7, 534]], stand: [579.5, 616.5], land: [572, 612], home: [518, 554], push: 1, knee: [2.5, 3.5],
      lean: [[0, 0], [0.4, -1], [0.9, 2], [1.4, 1], [1.62, -1], [1.8, -6], [2.05, -4], [2.3, 1], [2.6, -2.5], [3.1, -5]], nod: [[0, -4], [0.4, -3], [0.9, 6], [1.4, -3], [1.8, -3], [2.1, 0], [2.35, -3], [2.6, -3], [3, -4.5], [3.75, -7.5]], wide: 1.6, trim: { slim: true } }
  };
  var LET = 1.84, JOIN = {
    bm: [[0, 227, 697], [0.2, 227, 706], [0.38, 226, 712], [0.47, 220, 664], [0.55, 208, 580], [0.64, 190, 498], [0.76, 175, 450], [0.9, 168, 437], [1.05, 170, 443], [1.2, 178, 462], [1.34, 189, 494], [1.47, 203, 525], [1.55, 212, 566], [1.62, 226, 612], [1.69, 240, 652], [1.76, 252, 678], [1.84, 258, 684]],
    md: [[0, 363, 684], [0.2, 363, 694], [0.38, 363, 700], [0.47, 360, 645], [0.55, 354, 545], [0.64, 348, 450], [0.76, 343, 398], [0.9, 341, 384], [1.05, 342, 391], [1.2, 347, 420], [1.34, 352, 468], [1.47, 359, 510], [1.55, 364, 556], [1.62, 369, 612], [1.69, 374, 652], [1.76, 378, 678], [1.84, 380, 682]],
    ds: [[0, 539, 677], [0.2, 540, 687], [0.38, 541, 694], [0.47, 547, 645], [0.55, 559, 570], [0.64, 573, 496], [0.76, 584, 453], [0.9, 588, 442], [1.05, 586, 447], [1.2, 580, 468], [1.34, 571, 502], [1.47, 560, 535], [1.55, 550, 566], [1.62, 539, 612], [1.69, 529, 652], [1.76, 522, 678], [1.84, 519, 684]]
  };
  var REACH = {
    boy: [[[0, -42, 704], [0.2, -46, 706], [0.4, -50, 702], [0.52, -60, 640], [0.64, -62, 550], [0.76, -62, 492], [0.95, -62, 476], [1.12, -64, 500], [1.28, -65, 580], [1.42, -70, 660], [1.55, -70, 690], [1.75, -60, 698], [1.95, -72, 650], [2.12, -75, 636], [2.32, -62, 684], [2.55, -46, 706], [2.85, -38, 706]], [[1.84, 258, 684], [1.92, 269, 662], [2.02, 286, 645], [2.14, 304, 647], [2.35, 326, 666], [2.6, 340, 666], [2.85, 345, 662]]],
    mom: [[[1.84, 258, 684], [1.98, 244, 660], [2.14, 232, 630], [2.35, 236, 626], [2.6, 246, 626], [2.85, 249, 624]], [[1.84, 380, 682], [1.92, 389, 655], [2.02, 402, 635], [2.14, 415, 636], [2.35, 430, 648], [2.6, 439, 646], [2.85, 441, 642]]],
    dad: [[[1.84, 380, 682], [1.98, 361, 636], [2.14, 342, 606], [2.35, 330, 600], [2.6, 327, 597], [2.85, 327, 594]], [[1.84, 519, 684], [1.98, 532, 642], [2.14, 546, 628], [2.35, 556, 638], [2.6, 554, 634], [2.85, 553, 632]]],
    sis: [[[1.84, 519, 684], [1.92, 509, 658], [2.02, 497, 640], [2.14, 482, 640], [2.35, 464, 660], [2.6, 454, 666], [2.85, 451, 662]], [[0, 38, 712], [0.2, 42, 713], [0.4, 46, 708], [0.52, 62, 640], [0.64, 78, 550], [0.76, 83, 490], [0.95, 84, 474], [1.12, 88, 492], [1.28, 92, 560], [1.42, 92, 622], [1.55, 88, 660], [1.75, 70, 690], [1.95, 82, 650], [2.12, 86, 636], [2.32, 72, 684], [2.55, 52, 708], [2.85, 43, 710]]]
  };
  function way(t, k) { return [curve(t, k.map(function (p) { return [p[0], p[1]]; })), curve(t, k.map(function (p) { return [p[0], p[2]]; }))]; }
  var HUG = 4.2;
  function familyAt(t) {
    var q = { arms: {} }, free = soft((t - LET) / 0.3), set = soft((t - 2.35) / 0.5), calm = soft((t - 3) / 1.2);
    Object.keys(CAST).forEach(function (w, n) {
      var c = CAST[w], g = FAM[w], late = c.late * (1 - soft((t - 2.4) / 0.5)), e = t - late, v = curve(e, JUMP), h = v > 0 ? v * (e < HOP ? c.top / 34 : 1) : v * c.dip, low = clamp(-v / 17, 0, 1), x = curve(t - late * soft((t - 1.3) / 0.3), c.x),
        breath = calm * sin(2 * PI * t / [3.7, 4.1, 4.4, 3.4][n] + n * 1.7), look = calm * sin(2 * PI * t / [7.3, 8.9, 8.1, 9.7][n] + n * 2.1), air = clamp((v - 13) / 21, 0, 1);
      function foot(i) {
        var F = { x: mix(c.stand[i], c.land[i], soft((e - 0.68) / 0.44)), lift: 0, toe: t > 1 ? 4 * low : 0, turn: i ? 4 : -4, knee: 1.2 + c.knee[e < 0.9 ? 0 : 1] * low };
        var from = HOP + (c.push < 0 ? 0 : i === c.push ? 0.02 : -0.05), to = DOWN + (c.push < 0 ? 0 : i === c.push ? 0.02 : -0.02), u = clamp((e - from) / (to - from), 0, 1);
        F.x = mix(F.x, c.home[i], u * u * (3 - 2 * u)); F.lift = u > 0 && u < 1 ? Math.max(0, h) + 6 * sin(PI * u) : 0; F.toe += 26 * sin(PI * u) * (1 - 0.6 * u);
        return F;
      }
      var o = { x: x, h: h, lean: curve(e, c.lean) + 0.35 * look, tall: 1 - 0.05 * low + 0.004 * breath, nod: curve(e, c.nod) + 1.1 * look, air: air * air * (3 - 2 * air), legs: [foot(0), foot(1)],
        hem: curve(e, [[0, 0], [0.55, 0], [0.9, 2], [1.2, 4], [1.42, 4], [1.62, 0.6], [1.8, 0]]), wide: c.wide * curve(e, [[0, 0], [0.55, 0], [0.9, 1], [1.4, 1], [1.7, 0]]) };
      Object.keys(c.trim).forEach(function (p) { o[p] = c.trim[p]; });
      if (w === "mom") { o.hair = clamp(curve(t, [[0, 0], [0.45, 0], [0.6, 0], [0.9, 0.3], [1.1, 0.7], [1.25, 0.95], [1.42, 0.65], [1.58, 0.1], [1.7, 0], [1.98, 0], [2.14, 0.22], [2.28, 0.1], [2.42, 0], [3, 0]]), 0, 1); o.sway = curve(t, [[0, 0], [1.7, 0], [1.92, -3], [2.16, -2.4], [2.36, 2.6], [2.62, -1], [2.9, 0]]); }
      q[w] = o;
    });
    var hold = {};
    if (t < LET) [["bm", "boy", "mom"], ["md", "mom", "dad"], ["ds", "dad", "sis"]].forEach(function (j) { hold[j[0]] = meet(q, j[1], j[2], way(t, JOIN[j[0]])); });
    function inner(join, keys, len, piece, f0, f1, turn, ext) {
      return { at: t < LET ? hold[join] : way(t, keys), len: len * (1 - free), ext: mix(0.97, ext, set), turn: turn * set, hands: [piece, "free", "open"], show: t < LET ? 0 : t < 2.5 ? 2 : 1, flip: t < LET ? f0 : f1 };
    }
    function outer(w, keys, f0) {
      var p = way(t - CAST[w].late * (1 - soft((t - 1.6) / 0.3)), keys), up = curve(t, [[0, 0], [0.45, 0], [0.62, 1], [1.15, 1], [1.45, 0.1], [1.7, 0]]);
      return { at: [q[w].x + p[0], p[1]], ext: 0.98, bend: mix(-1, 1, clamp(up, 0, 1)), hands: ["free", "open"], show: t > 0.5 && t < 2.4 ? 1 : 0, flip: f0 };
    }
    q.arms = {
      boy: [outer("boy", REACH.boy[0], 1), inner("bm", REACH.boy[1], 6.4, "in", 1, 1, 6, 0.94)],
      mom: [inner("bm", REACH.mom[0], 6, "grip", 1, -1, -42, 0.93), inner("md", REACH.mom[1], 6, "in", 1, 1, 6, 0.93)],
      dad: [inner("md", REACH.dad[0], 6, "grip", 1, -1, -36, 0.93), inner("ds", REACH.dad[1], 6, "grip", -1, 1, 30, 0.93)],
      sis: [inner("ds", REACH.sis[0], 6.4, "in", -1, -1, -8, 0.95), outer("sis", REACH.sis[1], -1)]
    };
    if (t >= LET) Object.keys(q.arms).forEach(function (w) {
      var i = w === "boy" ? [1] : w === "sis" ? [0] : [0, 1], g = FAM[w];
      i.forEach(function (n) { var h = q.arms[w][n], A = famShoulder(g, q[w], n ? 1 : -1, h.at).at, L = g.k * (UP + LOW + h.len) * 0.99, d = dist(A, h.at); if (d > L) h.at = mixp(A, h.at, L / d); });
    });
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
      o: function (k, v, inner) { set(k, "opacity", v); inner(); },
      g: function (k, t, inner, away) { set(k, "display", away ? "none" : "inline"); if (away) return; if (t) set(k, "transform", t); inner(); }
    };
  }
  function draw(pen, kind, q, of) { var L = of.layers(pen, kind, q); Object.keys(L).forEach(function (k) { L[k](); }); }
  function live(svg, kind, of) {
    var pen = new Pen(svg), t = 0, last = 0, on = false, id = 0, once = of.once && of.once[kind], begun = !once, me;
    function frame(now) {
      id = 0;
      if (!on || document.hidden || me.held) return;
      t += last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      draw(pen, kind, of.moving(kind, t), of);
      go();
    }
    function go() { if (on && begun && !id && !me.held) id = requestAnimationFrame(frame); }
    me = { svg: svg, kind: kind, held: false, show: function (s) { me.held = true; draw(pen, kind, of.moving(kind, s), of); } };
    new IntersectionObserver(function (e) {
      e = e[e.length - 1];
      on = e.isIntersecting && e.boundingClientRect.width > 0;
      if (once && on && e.intersectionRatio >= 0.45) begun = true;
      if (once && !on && !me.held) { begun = false; t = 0; draw(pen, kind, of.moving(kind, 0), of); }
      last = 0;
      go();
    }, { threshold: once ? [0, 0.45] : 0 }).observe(svg);
    document.addEventListener("visibilitychange", function () { last = 0; go(); });
    draw(pen, kind, of.moving(kind, 0), of);
    return me;
  }
  var ALL = { room: [roomLayers, roomAt], town: [townLayers, townAt, townStill], "town-slim": [townLayers, townAt, townStill], street: [streetLayers, streetAt], "street-slim": [streetLayers, streetAt], family: [familyLayers, familyAt, function () { return familyAt(HUG); }] };
  var api = {
    kinds: Object.keys(ALL),
    layers: function (E, kind, q) { return ALL[kind][0](E, q, kind); },
    moving: function (kind, t) { return ALL[kind][1](t, kind); },
    still: function (kind) { return ALL[kind][2] ? ALL[kind][2](kind) : ALL[kind][1](0, kind); },
    once: { family: true },
    live: [],
    start: function () {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      Array.prototype.forEach.call(document.querySelectorAll("svg[data-scene]"), function (s) { api.live.push(live(s, s.getAttribute("data-scene"), api)); });
    }
  };
  return api;
});
