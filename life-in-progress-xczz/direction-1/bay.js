(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.Bay = api; api.start(); }
})(this, function () {
  var PI = Math.PI, sin = Math.sin, cos = Math.cos;
  function f(v) { return Math.round(v * 10) / 10; }
  function deg(a) { return a * 180 / PI; }
  function rad(a) { return a * PI / 180; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(a, b, t) { return a + (b - a) * t; }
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
  function P(p) { return p.map(function (q) { return f(q[0]) + " " + f(q[1]); }).join(" "); }
  function bone(p, len, a) { return [p[0] + len * sin(a), p[1] + len * cos(a)]; }

  function limb(j, w, open) {
    var c = [], W = [], n = 6, r = 0.42, L = [], R = [], i, k, u, a, b, q, h;
    for (i = 0; i < j.length - 1; i++) {
      a = j[i]; b = j[i + 1];
      var s = i ? r : 0, e = i === j.length - 2 ? 1 : 1 - r;
      for (k = 0; k <= n; k++) { u = s + (e - s) * k / n; c.push([mix(a[0], b[0], u), mix(a[1], b[1], u)]); W.push(mix(w[i], w[i + 1], u)); }
      if (i < j.length - 2) {
        q = j[i + 2];
        var A = c[c.length - 1], B = [mix(b[0], q[0], r), mix(b[1], q[1], r)], wa = W[W.length - 1], wb = mix(w[i + 1], w[i + 2], r);
        for (k = 1; k < 8; k++) {
          u = k / 8;
          c.push([(1 - u) * (1 - u) * A[0] + 2 * u * (1 - u) * b[0] + u * u * B[0], (1 - u) * (1 - u) * A[1] + 2 * u * (1 - u) * b[1] + u * u * B[1]]);
          W.push(wa + (wb - wa) * u + (w[i + 1] - (wa + wb) / 2) * 2 * u * (1 - u));
        }
      }
    }
    c.forEach(function (p, i) {
      a = c[Math.max(0, i - 1)]; b = c[Math.min(c.length - 1, i + 1)];
      var dx = b[0] - a[0], dy = b[1] - a[1], o = W[i] / 2;
      h = Math.sqrt(dx * dx + dy * dy) || 1;
      L.push([p[0] - dy / h * o, p[1] + dx / h * o]); R.push([p[0] + dy / h * o, p[1] - dx / h * o]);
    });
    function cap(p, q) {
      var x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, z = Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1])) / 2, t = Math.atan2(p[1] - y, p[0] - x);
      return [1, 2, 3, 4].map(function (k) { return [x + z * cos(t - PI * k / 5), y + z * sin(t - PI * k / 5)]; });
    }
    var m = c.length - 1, pts = L.concat(open ? [] : cap(L[m], R[m]), R.slice().reverse(), open ? [] : cap(R[0], L[0]));
    return { d: "M" + P(pts) + "Z", back: L, front: R };
  }
  function seam(l, a, b, inset) {
    var n = l.back.length, o = [];
    for (var i = Math.round(a * n); i < Math.round(b * n); i += 2) o.push([mix(l.back[i][0], l.front[i][0], inset || 0.07), mix(l.back[i][1], l.front[i][1], inset || 0.07)]);
    return "M" + P(o);
  }

  var S = 80, THIGH = 67.4, SHIN = 66, TOE = 46;
  function planted(u, a) {
    var c = cos(rad(a)), s = sin(rad(a)), q = a > 0 ? 19 + 10 * Math.min(1, a / TOE) : -9;
    return a ? [u + q - (q * c - 17.6 * s), -(q * s + 17.6 * c), a] : [u, -17.6, 0];
  }
  function endOf(N) { return (N + 0.6) * S + 2; }
  function foot(X, j, N) {
    var n = Math.floor(X / S + 1e-9), ends = N !== undefined, r, p, a, w, A, B, u;
    if (ends && n > N) n = N;
    if (wrap(n - j, 2)) n -= 1;
    u = (n + 0.6) * S; r = X - n * S;
    var lastSwing = ends && n === N - 1;
    if (r <= 1.2 * S || (ends && n === N)) {
      p = r / (2 * S);
      a = ends && n === N && p > 0.09 ? 0 : p < 0.09 ? -15 * (1 - p / 0.09) : p < 0.31 ? 0 : TOE * Math.pow((p - 0.31) / 0.29, 1.5);
      return planted(u, a);
    }
    w = lastSwing ? (r - 1.2 * S) / (endOf(N) - (N + 0.2) * S) : (r - 1.2 * S) / (0.8 * S);
    A = planted(u, TOE);
    B = lastSwing ? planted((N + 0.6) * S - 7, 0) : planted(u + 2 * S, -15);
    if (w >= 1) return B;
    var e = mix(w, soft(w), 0.75);
    return [mix(A[0], B[0], e), mix(A[1], B[1], soft(w)) - (lastSwing ? 7 : 5) * sin(PI * w), lastSwing ? curve(w, [[0, TOE], [0.14, 50], [0.6, 14], [1, 0]]) : curve(w, [[0, TOE], [0.14, 52], [0.55, 14], [0.86, -13], [1, -15]])];
  }
  function knee(h, a) {
    var dx = a[0] - h[0], dy = a[1] - h[1], d = Math.sqrt(dx * dx + dy * dy), m = Math.min(d, (THIGH + SHIN) * 0.9995);
    var t = Math.acos(clamp((THIGH * THIGH + m * m - SHIN * SHIN) / (2 * THIGH * m), -1, 1));
    return bone(h, THIGH, Math.atan2(dx, dy) + t);
  }
  function low(X, N) { return 4 + 4.5 * cos(2 * PI * (X / S - 0.1)); }
  function leg(E, k, o, j, hip, w, col) {
    var a = foot(o.X, j, o.N), x = a[0] - o.X, g = o.ground ? o.ground(x) : 0, sl = o.ground ? deg(Math.atan((o.ground(x + 12) - o.ground(x - 12)) / 24)) : 0;
    var h = [hip + (o.shift || 0), -150 + low(o.X, o.N) + (o.drop || 0)], ank = [x, a[1] + g], q = knee(h, ank), z = Math.sqrt((ank[0] - q[0]) * (ank[0] - q[0]) + (ank[1] - q[1]) * (ank[1] - q[1])) || 1;
    E.g(k + "-foot", "translate(" + f(ank[0]) + " " + f(ank[1]) + ") rotate(" + f(a[2] + sl) + ")", function () { E.s(k === "w-near" ? "w-shoe-near" : k === "w-far" ? "w-shoe-far" : k === "a-near" ? "a-shoe-near" : "a-shoe-far"); });
    E.p(k + "-leg", limb([h, q, [ank[0] + (q[0] - ank[0]) * 3 / z, ank[1] + (q[1] - ank[1]) * 3 / z]], w, true).d, col);
  }
  function bodyAt(o, lean) { return "translate(" + f(o.shift || 0) + " " + f(low(o.X, o.N) + (o.drop || 0)) + ") rotate(" + f(lean) + " 0 -150)"; }
  function headAt(x, y, nod) { return "translate(" + x + " " + y + ") rotate(" + f(nod) + " -3 17)"; }

  function woman(E, o) {
    var c = cos(PI * o.X / S), at = bodyAt(o, 1 + 0.4 * sin(2 * PI * o.X / S));
    E.g("w-behind", at, function () {
      var s = [4, -235], a = rad(3 + 17 * c), b = a + rad(20 + 9 * c), e = bone(s, 48, a), h = bone(e, 43, b);
      E.p("w-arm2", limb([s, e, h], [21, 18, 14]).d, "#c27d6b");
      h = bone(h, 5, b);
      E.g("w-hand2", "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(b)) + ")", function () { E.s("w-hand"); });
    });
    leg(E, "w-far", o, 1, -2, [34, 25, 17], "#33507a");
    leg(E, "w-near", o, 0, 4, [37, 28, 18], "#3f5d86");
    E.g("w-front", at, function () {
      E.s("w-body");
      var s = [-4, -234], a = rad(-6 - 5 * c), b = a + rad(17 - 4 * c), e = bone(s, 48.5, a), w = bone(e, 44, b), h = bone(w, 3, b), k = bone(w, 11, b);
      E.g("w-bag", "translate(" + f(k[0]) + " " + f(k[1]) + ") rotate(" + f(3.2 * cos(PI * o.X / S - 0.9)) + ")", function () { E.s("w-bag"); });
      E.g("w-hand1", "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(b)) + ")", function () { E.s("w-hand"); });
      var l = limb([s, e, w], [25, 21, 16]);
      E.p("w-arm1", l.d, "#e6a593");
      E.l("w-fold", seam(l, 0.06, 0.98), "#c27d6b", 2);
      E.g("w-head", headAt(3, -271, 0.9 * sin(2 * PI * o.X / S + 0.6)), function () { E.s("w-head"); });
    });
  }
  function man(E, o) {
    var c = cos(PI * o.X / S) * (o.calm === undefined ? 1 : o.calm), at = bodyAt(o, 1 + (o.lean || 0));
    E.g("a-behind", at, function () {
      var s = [5, -234], a = rad(9 + 6 * c), b = a + rad(17 + 3 * c), e = bone(s, 46.5, a), h = bone(e, 43, b), k;
      E.p("a-arm2", limb([s, e, h], [21, 18, 14]).d, "#dfd9c9");
      h = bone(h, 5, b); k = bone(h, 12, b);
      E.g("a-hand2", "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(b)) + ")", function () { E.s("a-hand"); });
      E.g("a-box", "translate(" + f(k[0]) + " " + f(k[1]) + ") rotate(" + f(-2.4 * c) + ")", function () { E.s("a-box"); });
    });
    leg(E, "a-far", o, 1, -2, [35, 26, 18], "#786653");
    leg(E, "a-near", o, 0, 4, [38, 29, 19], "#8a7763");
    E.g("a-front", at, function () {
      E.s("a-body");
      var up = 1.6 * c, h = [37.5, -197 + up];
      E.g("a-rod", "translate(37.5 " + f(-197 + up) + ") rotate(" + f(0.7 * c + (o.sway || 0)) + ")", function () { E.s("a-rod"); });
      var l = limb([[-4, -233], [-12, -186 + up * 0.5], [h[0] - 6.5, h[1] + 1]], [25, 21, 15]);
      E.p("a-arm1", l.d, "#f3efe4");
      E.l("a-fold", seam(l, 0.06, 0.66), "#dfd9c9", 1.8);
      E.g("a-fist", "translate(37.5 " + f(-197 + up) + ")", function () { E.s("a-fist"); });
      E.g("a-head", headAt(3, -271, o.nod || 0), function () { E.s("a-head"); });
    });
  }
  function captain(E, o) {
    E.s("c-far"); E.s("c-legs"); E.s("c-body");
    E.g("c-head", headAt(4, -272, o.nod || 0), function () { E.s("c-head"); });
    var s = [-2, -232], a = rad(mix(-7, 80, o.up)), b = a + rad(mix(15, 84, soft(o.up * 1.25)) + (o.wag || 0)), e = bone(s, 44, a), w = bone(e, 46, b), l = limb([s, e, w], [24, 20, 14]), h = bone(w, 5, b);
    E.p("c-arm", l.d, "#4b6c98");
    E.l("c-fold", seam(l, 0.12, 0.94), "#3e5d87", 2);
    E.g("c-hand", "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(180 - deg(b)) + ") scale(" + mix(0.88, 1, o.up).toFixed(2) + ")", function () {
      E.s("c-palm");
      E.g("c-thumb", "translate(" + f(mix(-4.2, 5.4, o.up)) + " 0) scale(" + f(mix(-0.72, 1, o.up)) + " 1)", function () { E.s("c-thumb"); });
    });
  }

  function trunk(y, h, lx, ly) {
    return { at: "matrix(1 0 " + (-lx / h).toFixed(4) + " " + (1 - ly / h).toFixed(4) + " " + f(lx * y / h) + " " + f(ly * y / h) + ")", go: function (p) { var t = (y - p[1]) / h; return [p[0] + lx * t, p[1] + ly * t]; } };
  }
  function face(E, k, look, ear) {
    [-1, 1].forEach(function (s) { E.g(k + "-ear" + s, "translate(" + f(s * (ear - (look * s > 0 ? 3.6 * Math.abs(look) : 0))) + " 0)", function () { if (k === "g") E.s("g-ear"); }); });
    E.s(k + "-skull");
    E.g(k + "-face", "translate(" + f(look * 4.4) + " " + f(0.8 * Math.abs(look)) + ") scale(" + (1 - 0.06 * Math.abs(look)).toFixed(3) + " 1)", function () { E.s(k + "-face"); });
    E.g(k + "-hair", "translate(" + f(look * 1.1) + " 0)", function () { E.s(k + "-hair"); });
  }
  function grandpa(E, o) {
    var t = trunk(-146, 104, o.lx, o.ly);
    E.s("g-legs");
    E.g("g-body", t.at, function () { E.s("g-body"); });
    [-1, 1].forEach(function (s) {
      var sh = t.go([s * 29, -229]), l = limb([sh, [s * 39 + o.lx * 0.45, -192 + o.ly * 0.35], [s * 28, -168]], [21, 20, 15]);
      E.p("g-arm" + s, l.d, "#6f9a86");
      E.l("g-fold" + s, "M" + P((s < 0 ? l.front : l.back).slice(3, 12).map(function (p, i) { var q = (s < 0 ? l.back : l.front)[i + 3]; return [mix(p[0], q[0], 0.1), mix(p[1], q[1], 0.1)]; })), "#5f8a76", 1.8);
    });
    var n = t.go([0, -250]);
    E.g("g-head", "translate(" + f(n[0]) + " " + f(n[1] - 22) + ") rotate(" + f(o.roll) + " 0 20)", function () { face(E, "g", o.look, 21.4); });
  }
  function grandpaHands(E) { [-1, 1].forEach(function (s) { E.g("g-hand" + s, "translate(" + s * 27 + " -164)", function () { E.s("g-hand"); }); }); }
  function pointing(o, s) {
    var q = o.point && o.side === s ? o.point : 0;
    return { q: q, e: [curve(q, [[0, 30], [0.42, 37], [1, 40]]), curve(q, [[0, -147], [0.42, -184], [1, -181]])], w: [curve(q, [[0, 21], [0.42, 47], [1, 66]]), curve(q, [[0, -167], [0.42, -198], [1, -156]])] };
  }
  function girl(E, o) {
    var t = trunk(-116, 78, o.lx, o.ly), n = t.go([0, -194]);
    E.s("k-legs");
    E.g("k-body", t.at, function () { E.s("k-body"); });
    [-1, 1].forEach(function (s) {
      var a = pointing(o, s), l = limb([t.go([s * 20.5, -174]), [s * a.e[0], a.e[1]], [s * a.w[0], a.w[1]]], [16, 16, 12]);
      E.p("k-arm" + s, l.d, "#f2d27a");
    });
    [-1, 1].forEach(function (s) {
      var x = n[0] + s * 18 + o.look, y = n[1] - 16, ex = s * 20 + o.lx * 0.7 + (o.braid || 0), ey = -174 + o.ly * 0.7;
      E.l("k-braid" + s, "M" + f(x) + " " + f(y) + "C" + f(x + s * 6) + " " + f(y + 12) + " " + f(ex + s * 2) + " " + f(ey - 12) + " " + f(ex) + " " + f(ey), "#2f2a2b", 8.4);
      E.l("k-tie" + s, "M" + f(ex + s * 0.4) + " " + f(ey - 2) + "l" + f(-s * 0.8) + " 5", "#7f9cc4", 8);
      E.l("k-end" + s, "M" + f(ex - s * 0.6) + " " + f(ey + 6) + "l" + f(-s * 0.8) + " 6", "#2f2a2b", 6.4);
    });
    E.g("k-head", "translate(" + f(n[0]) + " " + f(n[1] - 19) + ") rotate(" + f(o.roll) + " 0 18)", function () { face(E, "k", o.look, 0); });
  }
  function girlHands(E, o) {
    [-1, 1].forEach(function (s) {
      var a = pointing(o, s), over = a.q > 0.3, up = a.q >= 0.42, dir = deg(Math.atan2(a.w[1] - a.e[1], s * (a.w[0] - a.e[0])));
      E.g("k-over" + s, "", function () { var z = trunk(-116, 78, o.lx, o.ly).go([s * 20.5, -174]); E.p("k-arm-over" + s, limb([[mix(z[0], s * a.e[0], 0.56), mix(z[1], a.e[1], 0.56)], [s * a.e[0], a.e[1]], [s * a.w[0], a.w[1]]], [15.6, 16, 12]).d, "#f2d27a"); }, !over);
      E.g("k-hand" + s, "translate(" + f(a.q ? s * (a.w[0] - 1) : s * 20) + " " + f(a.q ? a.w[1] + 3 : -164) + ")", function () { E.s("k-hand"); }, up);
      E.g("k-point" + s, "translate(" + f(s * a.w[0]) + " " + f(a.w[1]) + ") rotate(" + f(dir) + ") scale(.92 " + s * 0.92 + ")", function () { E.s("k-point"); }, !up);
    });
  }

  function swan(E, k, o) {
    var a = curve(o.dip, [[0, 53], [0.5, 50], [1, 38]]), b = curve(o.dip, [[0, 131], [0.35, 92], [1, -22]]) + (o.sway || 0), c = curve(o.dip, [[0, 64.5], [0.35, 42], [1, -58]]) + (o.sway || 0) * 0.6;
    function go(p, l, d) { return [p[0] + l * cos(rad(d)), p[1] - l * sin(rad(d))]; }
    var p = [30, -8], q = go(p, 25, a), r = go(q, 29, b), h = go(r, 23.3, c);
    E.g(k, "translate(" + f(o.x) + " " + f(o.y) + ") scale(" + (o.k * o.dir).toFixed(3) + " " + o.k + ")", function () {
      E.s("s-body");
      E.g(k + "-up", "translate(0 " + f(o.bob || 0) + ")", function () {
        E.p(k + "-neck", limb([p, q, r, h], [17, 12.5, 9.4, 9.4]).d, "#ffffff");
        E.g(k + "-head", "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(curve(o.dip, [[0, 0], [0.4, 10], [1, 52]])) + ")", function () { E.s("s-head"); });
      });
    });
  }

  var scenes = {
    wide: { dy: 322, rise: 12, peak: 560, x0: -20, x1: 1262, end: 40, s: 0.352, ps: 0.4, g: 604, k: 668, waves: 6, swans: [488, 504, 0.62, 0.58], turn: [-55, 1010], boat: [0, 0], pier: 452, stop: 1448, N: 12,
      walk: [1845, -45, 7, 830], a: 520, b: 790, still: { woman: 262, man: 1560, a: 596, b: 702 }, hello: 1700 },
    phone: { dy: 292, rise: 8, peak: 250, x0: -20, x1: 514, end: 34, s: 0.372, ps: 0.42, g: 256, k: 322, waves: 4, swans: [470, 484, 0.66, 0.62], turn: [-55, 695], boat: [-950, 164], pier: 616, stop: 502, N: 5,
      walk: [688, -48, 12, 440], a: 130, b: 430, still: { woman: 142, man: 566, a: 196, b: 300 }, hello: 612 }
  };
  function deck(G, x) {
    function y(x) { return x > G.x1 ? G.dy - G.rise + G.end : G.dy - G.rise + (x < G.peak ? G.rise * Math.pow((x - G.peak) / (G.peak - G.x0), 2) : G.end * Math.pow((x - G.peak) / (G.x1 - G.peak), 2)); }
    return (y(x - 30) + 2 * y(x - 15) + 3 * y(x) + 2 * y(x + 15) + y(x + 30)) / 9;
  }
  function draw(E, kind, q) {
    var G = scenes[kind], s = G.s, i;
    function wave(i) { E.g("wave" + i, "translate(" + f(q.waves[i]) + " " + f(q.waves[i] / 16) + ")", function () { E.s(kind + "-wave" + i); }); }
    var wy = deck(G, q.woman.x);
    q.woman.ground = function (u) { return (deck(G, q.woman.x - s * u) - wy) / s; };
    E.g("w", "translate(" + f(q.woman.x) + " " + f(wy) + ") scale(-" + s + " " + s + ")", function () { woman(E, q.woman); }, q.woman.away);
    function at(x) { return "translate(" + x + " " + f(deck(G, x)) + ") scale(" + s + ")"; }
    E.g("g", at(G.g), function () { grandpa(E, q.grandpa); });
    E.g("k", at(G.k), function () { girl(E, q.girl); });
    E.s(kind + "-front"); E.s(kind + "-walk");
    E.g("g2", at(G.g), function () { grandpaHands(E); });
    E.g("k2", at(G.k), function () { girlHands(E, q.girl); });
    for (i = 0; i < G.waves; i++) wave(i);
    swan(E, "sa", q.a); swan(E, "sb", q.b);
    E.g("boat", "translate(" + G.boat[0] + " " + G.boat[1] + ")", function () {
      E.s("boat-shade");
      E.g("rock", "translate(0 " + f(q.heave) + ") rotate(" + q.rock.toFixed(2) + " 1110 505)", function () {
        E.s("boat");
        E.g("c", "translate(1304 469) scale(" + G.ps + ")", function () { captain(E, q.captain); });
        E.s("hull");
      });
    });
    E.g("pier", "", function () { E.s(kind + "-pier"); });
    var r = rad(q.rock), px = 1344 - 1110, py = 450 - 505, rx = 1110 + px * cos(r) - py * sin(r) + G.boat[0], ry = 505 + px * sin(r) + py * cos(r) + q.heave + G.boat[1], ex = 1406 + G.boat[0] + (kind === "phone" ? 2 : 0), ey = 436 + G.boat[1];
    E.l("rope", "M" + f(rx) + " " + f(ry) + "Q" + f((rx + ex) / 2 - 3) + " " + f(Math.max(ry, ey) + 25 - 1.6 * (ry - 450 - G.boat[1])) + " " + f(ex) + " " + f(ey), "#c9b799", 2.6);
    E.g("a", "translate(" + f(q.man.x) + " " + G.pier + ") scale(-" + G.ps + " " + G.ps + ")", function () { man(E, q.man); }, q.man.away);
  }

  function still(kind) {
    var G = scenes[kind], W = G.swans, i, w = [];
    for (i = 0; i < G.waves; i++) w.push(0);
    return { woman: { x: G.still.woman, X: 0 }, grandpa: { look: 0, lx: 0, ly: 0, roll: 0 }, girl: { look: 0, lx: 0, ly: 0, roll: 0 }, waves: w,
      a: { x: G.still.a, y: W[0], k: W[2], dir: 1, dip: 0 }, b: { x: G.still.b, y: W[1], k: W[3], dir: -1, dip: 1 }, rock: 0, heave: 0, captain: { up: 1 }, man: { x: G.still.man, X: 0 } };
  }
  var PACE = 112, SWIM = 13;
  function moving(kind, t, c) {
    var G = scenes[kind], W = G.swans, q = { waves: [] }, i, len = G.turn[1] - G.turn[0];
    var v = PACE * G.s, all = (G.walk[0] - G.walk[1]) / v, round = all + G.walk[2], w = wrap(t + (G.walk[0] - G.walk[3]) / v, round), x = G.walk[0] - v * w;
    q.woman = { x: x, X: (G.walk[0] - x) / G.s, away: w > all };
    function lane(way) { way = wrap(way, 2 * len); return way < len ? { x: G.turn[0] + way, y: W[0], dir: 1 } : { x: G.turn[1] - (way - len), y: W[1], dir: -1 }; }
    function A(t) { return lane(G.a - G.turn[0] + SWIM * t); }
    function B(t) { return lane(len + G.turn[1] - G.b + SWIM * 0.92 * t); }
    q.a = A(t); q.b = B(t);
    q.a.k = W[2]; q.b.k = W[3];
    q.a.dip = 0; q.a.sway = 2.6 * sin(t * 0.9) + 1.4 * sin(t * 0.37); q.a.bob = 0.5 * sin(t * 1.3);
    q.b.sway = 2 * sin(t * 0.8 + 2); q.b.bob = 0.5 * sin(t * 1.15 + 1);
    var d = wrap(t - 3.6, 19);
    q.b.dip = visit(d, 1.5, 1.1, 1.6); q.b.sway *= 1 - q.b.dip;
    function look(px, u) {
      var a = A(u), b = B(u), s = 0, n = 0.25;
      [a, b].forEach(function (o) { var e = o.x - px, m = Math.exp(-e * e / 40000); s += m * clamp(e / 150, -1, 1); n += m; });
      return s / n;
    }
    var every = 17, first = 8.6, n = Math.max(0, Math.floor((t - first) / every)), u = t - first - n * every, near = null, best = 1e9;
    [A(first + n * every + 1.6), B(first + n * every + 1.6)].forEach(function (o) { var e = Math.abs(o.x - G.k); if (e < best && e > 14) { best = e; near = o; } });
    var sees = near && best < 250, side = near && near.x < G.k ? -1 : 1, p = sees ? visit(u, 1.35, 2.1, 1.35) : 0, lean = sees ? visit(u - 0.7, 1.3, 2.2, 1.5) : 0;
    var gl = visit(wrap(t - 15.5, 23), 0.9, 1.5, 1), kg = visit(wrap(t - 19.4, 29), 0.8, 1.3, 0.9);
    var lg = mix(mix(look(G.g, t - 0.5), side * 0.8, lean), 1, gl * (1 - lean)), lk = mix(mix(look(G.k, t), side, p), -1, kg * (1 - p));
    q.grandpa = { look: lg, lx: side * 4.5 * lean + 0.8 * sin(t * 0.5), ly: 7 * lean + 0.5 * sin(t * 0.83), roll: 2.6 * lg };
    q.girl = { look: lk, lx: side * 4 * p + 0.7 * sin(t * 0.62 + 1), ly: 2.2 * p + 0.5 * sin(t * 0.97 + 2), roll: 3 * lk, point: p, side: side, braid: 0.8 * sin(t * 0.7) - side * p };
    q.rock = 0.55 * sin(t * 1.08) + 0.16 * sin(t * 1.9 + 1); q.heave = 1.2 * sin(t * 1.08 + 1.1);
    for (i = 0; i < G.waves; i++) q.waves.push((13 + i * 1.3) * sin(2 * PI * t / (10 + i * 1.7) + i * 1.9));
    var end = endOf(G.N), slow = 1.5, dec = PACE * slow / 2, t1 = (end - dec) / PACE, arrive = t1 + slow, X;
    if (c < 0) X = 0;
    else if (c < t1) X = PACE * c;
    else { u = Math.min(slow, c - t1); X = end - dec + PACE * (u - u * u / (2 * slow)); }
    var there = c - arrive, calm = 1 - soft((c - t1) / slow);
    q.man = { x: G.stop + (end - X) * G.ps, X: X, N: G.N, away: c < 0, calm: calm, sway: there > 0 ? 0.35 * sin(there * 0.9) : 0, lean: there > 0 ? 0.5 * sin(there * 0.55) * soft(there / 2) : 0 };
    var chat = there < 0 ? 0 : wrap(there, 12.5);
    q.man.nod = there < 0 ? 0 : 11 * visit(chat - 0.25, 0.45, 0.12, 0.6) + 5 * visit(chat - 1.5, 0.4, 0.05, 0.5);
    function wave(z) { return z < 0 || z > 4.7 ? 0 : visit(z, 1.35, 1.75, 1.5); }
    var z1 = c - (arrive - 3.4), z2 = wrap(t + (G.hello - G.walk[3]) / v, round), z = z1 >= 0 && z1 < 5 ? z1 : t > 8 && z2 < 5 ? z2 : -1;
    q.captain = { up: wave(z), wag: z > 0 ? 13 * sin((z - 1.05) * 2 * PI / 0.84) * visit(z - 1.05, 0.35, 1.55, 0.4) : 0, nod: there > 0 ? 6 * visit(wrap(there - 6.2, 12.5), 0.45, 0.1, 0.6) : 0 };
    return q;
  }

  function Pen(svg) {
    var el = {}, was = {};
    Array.prototype.forEach.call(svg.querySelectorAll("[data-k]"), function (n) { el[n.getAttribute("data-k")] = n; });
    function set(k, a, v) { if (was[k + a] !== v) { was[k + a] = v; el[k].setAttribute(a, v); } }
    return {
      s: function () {},
      p: function (k, d) { set(k, "d", d); },
      l: function (k, d) { set(k, "d", d); },
      g: function (k, t, inner, away) { set(k, "display", away ? "none" : "inline"); if (away) return; if (t) set(k, "transform", t); inner(); }
    };
  }
  function live(svg, kind) {
    var pen = new Pen(svg), t = 0, c = -1, last = 0, on = false, id = 0, me;
    function frame(now) {
      id = 0;
      if (!on || document.hidden) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now; t += dt;
      if (c >= 0) c += dt;
      draw(pen, kind, moving(kind, t, c));
      go();
    }
    function go() { if (on && !id && !me.held) id = requestAnimationFrame(frame); }
    me = { svg: svg, kind: kind, held: false, show: function (a, b) { me.held = true; draw(pen, kind, moving(kind, a, b)); } };
    new IntersectionObserver(function (e) {
      e = e[e.length - 1];
      on = e.isIntersecting && e.boundingClientRect.width > 0;
      last = 0;
      if (!on) c = -1;
      else if (c < 0 && e.intersectionRatio > 0.38) c = 0;
      go();
    }, { threshold: [0, 0.4, 0.6] }).observe(svg);
    document.addEventListener("visibilitychange", function () { last = 0; go(); });
    draw(pen, kind, moving(kind, 0, -1));
    return me;
  }
  return {
    draw: draw, still: still, moving: moving, foot: foot, knee: knee, low: low, live: [], endOf: endOf,
    start: function () {
      var still = matchMedia("(prefers-reduced-motion: reduce)").matches, all = this.live;
      Array.prototype.forEach.call(document.querySelectorAll("svg[data-scene]"), function (s) {
        var img = s.parentNode.querySelector("img");
        function here() { s.style.visibility = ""; }
        if (img && !img.complete) { s.style.visibility = "hidden"; img.addEventListener("load", here); img.addEventListener("error", here); }
        if (!still) all.push(live(s, s.getAttribute("data-scene")));
      });
    }
  };
});
