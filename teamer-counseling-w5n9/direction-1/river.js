(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.River = api; api.start(); }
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
  function dist(a, b) { return Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])); }
  function joint(a, b, U, V, side) {
    var m = Math.min(dist(a, b), (U + V) * 0.9995), t = Math.acos(clamp((U * U + m * m - V * V) / (2 * U * m), -1, 1));
    return bone(a, U, Math.atan2(b[0] - a[0], b[1] - a[1]) + side * t);
  }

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
      var x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, z = dist(p, q) / 2, t = Math.atan2(p[1] - y, p[0] - x);
      return [1, 2, 3, 4].map(function (k) { return [x + z * cos(t - PI * k / 5), y + z * sin(t - PI * k / 5)]; });
    }
    var m = c.length - 1, pts = L.concat(open ? [] : cap(L[m], R[m]), R.slice().reverse(), open ? [] : cap(R[0], L[0]));
    return { d: "M" + P(pts) + "Z", back: L, front: R };
  }
  function seam(l, edge, a, b) {
    var A = l[edge], B = l[edge === "back" ? "front" : "back"], n = A.length, o = [];
    for (var i = Math.round(a * n); i < Math.round(b * n); i += 2) o.push([mix(A[i][0], B[i][0], 0.06), mix(A[i][1], B[i][1], 0.06)]);
    return "M" + P(o);
  }

  var S = 80, THIGH = 67.4, SHIN = 66, TOE = 46, PACE = 108;
  function planted(u, a) {
    var c = cos(rad(a)), s = sin(rad(a)), q = a > 0 ? 19 + 10 * Math.min(1, a / TOE) : -9;
    return a ? [u + q - (q * c - 17.6 * s), -(q * s + 17.6 * c), a] : [u, -17.6, 0];
  }
  function foot(X, j) {
    var n = Math.floor(X / S + 1e-9), r, p, a, w, A, B, u, e;
    if (wrap(n - j, 2)) n -= 1;
    u = (n + 0.6) * S; r = X - n * S;
    if (r <= 1.2 * S) {
      p = r / (2 * S);
      a = p < 0.09 ? -15 * (1 - p / 0.09) : p < 0.31 ? 0 : TOE * Math.pow((p - 0.31) / 0.29, 1.5);
      return planted(u, a);
    }
    w = (r - 1.2 * S) / (0.8 * S); A = planted(u, TOE); B = planted(u + 2 * S, -15); e = mix(w, soft(w), 0.75);
    return [mix(A[0], B[0], e), mix(A[1], B[1], soft(w)) - 5 * sin(PI * w), curve(w, [[0, TOE], [0.14, 52], [0.55, 14], [0.86, -13], [1, -15]])];
  }
  function low(X) { return 3 + 4 * cos(2 * PI * (X / S - 0.1)); }
  function leg(E, id, side, o, col) {
    var j = side === "far" ? 1 : 0, a = foot(o.X, j), x = a[0] - o.X, g = o.ground ? o.ground(x) : 0, sl = o.ground ? deg(Math.atan((o.ground(x + 12) - o.ground(x - 12)) / 24)) : 0;
    var h = [j ? -1 : 3, -150 + low(o.X)], ank = [x, a[1] + g], q = joint(h, ank, THIGH, SHIN, 1), z = dist(q, ank) || 1, w = o.legs || [36, 27, 19];
    E.g(id + "-" + side + "-foot", "translate(" + f(ank[0]) + " " + f(ank[1]) + ") rotate(" + f(a[2] + sl) + ")", function () { E.s(id + (j ? "-shoe2" : "-shoe")); });
    E.p(id + "-" + side + "-leg", limb([h, q, [ank[0] + (q[0] - ank[0]) * 4 / z, ank[1] + (q[1] - ank[1]) * 4 / z]], j ? w.map(function (v) { return v - 2; }) : w, true).d, col);
  }
  var UP = 48, FORE = 44;
  function hand(E, k, id, w, b) { var h = bone(w, 4, b); E.g(k, "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(b)) + ")", function () { E.s(id + "-hand"); }); return bone(w, 14, b); }
  function walker(E, id, o, C) {
    var c = cos(PI * o.X / S) * (o.calm || 1), lean = 1 + 0.4 * sin(2 * PI * o.X / S), dy = low(o.X), at = "translate(0 " + f(dy) + ") rotate(" + f(lean) + " 0 -150)", grip = null;
    function inside(p) { var r = rad(-lean), x = p[0], y = p[1] - dy + 150; return [x * cos(r) - y * sin(r), x * sin(r) + y * cos(r) - 150]; }
    function reach(s, p) {
      var q = inside(p), e = joint(s, q, UP, FORE + 9, -1), u = Math.atan2(q[0] - e[0], q[1] - e[1]);
      return { e: e, w: bone(e, FORE, u), b: u };
    }
    function hang(s, a, b) { var e = bone(s, UP, a); return { e: e, w: bone(e, FORE, b), b: b }; }
    E.g(id + "-behind", at, function () {
      var s = [5, -233], a = o.lead ? rad(20 + 4 * c) : rad(2 + 18 * c), h = o.far ? reach(s, o.far) : hang(s, a, a + (o.lead ? rad(44 + 3 * c) : rad(19 + 10 * c)));
      grip = hand(E, id + "-hand2", id, h.w, h.b);
      E.p(id + "-arm2", limb([s, h.e, h.w], [21, 18, 15]).d, C.top2);
    });
    leg(E, id, "far", o, C.leg2);
    leg(E, id, "near", o, C.leg);
    E.g(id + "-front", at, function () {
      E.s(id + "-neck");
      E.s(id + "-body");
      var s = [-3, -233], a = rad(2 - 18 * c), h = o.near ? reach(s, o.near) : hang(s, a, a + rad(19 - 9 * c)), l = limb([s, h.e, h.w], [25, 21, 16]);
      hand(E, id + "-hand1", id, h.w, h.b);
      E.p(id + "-arm1", l.d, C.top);
      E.l(id + "-fold", seam(l, "back", 0.05, 0.97), C.line, 1.8);
      E.l(id + "-fold2", seam(l, "front", 0.3, 0.97), C.line, 1.4);
      E.s(id + "-collar");
      E.g(id + "-head", "translate(2 -269) rotate(" + f((o.nod || 0) + 0.9 * sin(2 * PI * o.X / S + 0.6)) + " -3 17)", function () { E.s(id + "-head"); });
    });
    return grip && [grip[0], grip[1] + dy];
  }

  function paw(X, off) {
    var L = 78, p = wrap(X / L + off, 1), a = 0.6 * L / 2, u;
    if (p < 0.6) return [a - p * L, 0];
    u = (p - 0.6) / 0.4;
    return [mix(-a, a, soft(u)), -11 * sin(PI * u)];
  }
  function dog(E, o) {
    var bob = 1.4 * cos(4 * PI * o.X / 78);
    function fore(k, off, col, dx) { var p = paw(o.X, off), h = [31 + dx, -54 + bob], q = [h[0] + p[0], -5 + p[1]]; E.p(k, limb([h, joint(h, q, 26, 25, -1), q, [q[0] + 6, q[1] + 1.5]], [15, 10, 8, 7.4]).d, col); }
    function hind(k, off, col, dx) { var p = paw(o.X, off), h = [-35 + dx, -56 + bob], q = [h[0] - 2 + p[0], -5 + p[1]], hock = [q[0] - 5 - p[1] * 0.3, q[1] - 17]; E.p(k, limb([h, joint(h, hock, 22, 21, 1), hock, q, [q[0] + 6, q[1] + 1.5]], [23, 15, 8.6, 8, 7.4]).d, col); }
    fore("d-f2", 0.5, "#80563f", 3); hind("d-h2", 0, "#80563f", 3);
    E.g("d-tail", "translate(-47 " + f(-71 + bob) + ") rotate(" + f(o.wag || 0) + ")", function () { E.s("d-tail"); });
    E.g("d-body", "translate(0 " + f(bob) + ")", function () { E.s("d-body"); });
    fore("d-f1", 0, "#96694e", 0); hind("d-h1", 0.5, "#96694e", 0);
    E.g("d-head", "translate(36 " + f(-82 + bob) + ") rotate(" + f((o.nod || 0) + 1.5 * sin(4 * PI * o.X / 78 + 1)) + ")", function () { E.s("d-head"); });
  }

  function couple(E, o) {
    var a = o.her, b = o.his, ta = 4.2 * a, tb = -3.4 * b;
    E.s("c-legs");
    function spin(x, deg_) { return function (p) { var r = rad(deg_), u = p[0] - x, v = p[1] + 82; return [x + u * cos(r) - v * sin(r), -82 + u * sin(r) + v * cos(r)]; }; }
    var A = spin(-33, ta), B = spin(37, tb), na = A([-33, -205]), nb = B([37, -207]);
    E.g("w-back", "rotate(" + f(ta) + " -33 -82)", function () { E.s("w-back"); });
    E.g("w-head", "translate(" + f(na[0]) + " " + f(na[1]) + ") rotate(" + f(ta + 11 * a + (o.herTilt || 0)) + ")", function () { E.s("w-head"); });
    E.g("b-back", "rotate(" + f(tb) + " 37 -82)", function () { E.s("b-back"); });
    var s = B([15, -187]), h = A([-51, -190]), e = joint(s, h, 40, 38, 1), l = limb([s, e, h], [22, 19, 15]), u = Math.atan2(h[0] - e[0], h[1] - e[1]);
    E.g("b-hand", "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(u)) + ")", function () { E.s("b-hand"); });
    E.p("b-arm", l.d, "#e3a76a");
    E.l("b-fold", seam(l, "front", 0.12, 0.96), "#c98d50", 1.6);
    E.g("b-head", "translate(" + f(nb[0]) + " " + f(nb[1]) + ") rotate(" + f(tb - 11 * b + (o.hisTilt || 0)) + ")", function () { E.s("b-head"); });
    E.s("bench");
  }

  function tiny(E, k, o) {
    E.g(k, "translate(" + f(o.x) + " " + f(o.y) + ") scale(" + (o.dir * o.k).toFixed(3) + " " + o.k.toFixed(3) + ")", function () {
      if (o.bike) { E.s("t-bike"); return; }
      var c = 1.7 * sin(o.x / 2.1);
      E.l(k + "-leg", "M0 -4.400L" + f(c) + " 0M0 -4.400L" + f(-c) + " 0", "#5d6a78", 1.3);
      E.s(k + "-top");
    });
  }

  var scenes = {
    wide: { path: [[-120, 408], [0, 410], [300, 415], [700, 434], [1100, 462], [1500, 490], [1800, 510], [1920, 517]], far: 342.5, k: 0.0029, half: 15 / 107, from: -70, to: 1870,
      family: 900, dog: 1290, bench: [400, 552, 0.575], rest: 2, deck: [122, 1], boat: [800, 381, 1, -70, 1870], W: 1800, waves: 9, folk: [[150, 1, 9], [420, -1, 8.4], [436, -1, 8.4], [700, 1, 26, 1], [842, 1, 9.4], [960, -1, 9.8], [1108, 1, 8.6], [1121, 1, 8.6], [1330, -1, 9.2]] },
    slim: { path: [[-60, 238], [0, 238], [100, 241], [200, 249], [300, 261], [400, 274], [460, 281]], far: 196, k: 0.0041, half: 8.4 / 61, from: -36, to: 440,
      family: 292, dog: 190, bench: [104, 316, 0.36], rest: 1.5, deck: [74, 0.66], boat: [136, 217, 0.62, -40, 440], W: 400, waves: 5, folk: [[60, 1, 6], [150, -1, 5.6], [160, -1, 5.6], [230, 1, 17, 1], [318, -1, 6.2]] }
  };
  function middle(G, x) { return curve(x, G.path); }
  function size(G, x) { return (middle(G, x) - G.far) * G.k; }
  function wide(G, x) { return (middle(G, x) - G.far) * G.half; }
  function way(G) {
    if (G.way) return G.way;
    var o = [[G.from, 0]], x, s = 0;
    for (x = G.from; x < G.to; x += 2) { s += 2 / size(G, x + 1); o.push([x + 2, s]); }
    G.all = s;
    return (G.way = o);
  }
  function wayAt(G, x) { var o = way(G), i = clamp((x - G.from) / 2, 0, o.length - 1.001), n = Math.floor(i); return mix(o[n][1], o[n + 1][1], i - n); }
  function placeAt(G, s) {
    var o = way(G), a = 0, b = o.length - 1, m;
    while (b - a > 1) { m = (a + b) >> 1; if (o[m][1] > s) b = m; else a = m; }
    return mix(o[a][0], o[b][0], (s - o[a][1]) / (o[b][1] - o[a][1]));
  }
  function near(G, lane) { return 1 + lane * G.half; }
  function on(E, G, k, x, lane, dir, away, inner) {
    var z = size(G, x) * near(G, lane), y0 = middle(G, x) + lane * wide(G, x);
    function ground(u) { var v = x + dir * u * z; return (middle(G, v) + lane * wide(G, v) - y0) / z; }
    E.g(k, "translate(" + f(x) + " " + f(y0) + ") scale(" + (dir * z).toFixed(3) + " " + z.toFixed(3) + ")", function () { inner(ground); }, away);
  }
  var DAD = { top: "#6f8fbd", top2: "#5d7ca9", line: "#4d6a95", leg: "#7a7f86", leg2: "#676c73" }, KID = { top: "#f6cf6a", top2: "#e8bd52", line: "#cf9f38", leg: "#6fa8a2", leg2: "#5d958f" }, OLD = { top: "#a9707c", top2: "#96606c", line: "#7d4c58", leg: "#8a8f86", leg2: "#767b72" };
  var KIDS = 0.66, BACK = 82;
  function draw(E, kind, q) {
    var G = scenes[kind], i;
    for (i = 0; i < G.waves; i++) E.g("wave" + i, "translate(" + f(q.waves[i]) + " 0)", function () { E.s(kind + "-wave" + i); });
    E.g("deck", "", function () { q.folk.forEach(function (o, i) { tiny(E, "t" + i, o); }); });
    E.g("boat", "translate(" + f(q.boat.x) + " " + f(q.boat.y) + ") rotate(" + f(q.boat.rock) + ") scale(" + G.boat[2] + ")", function () { E.s("boat"); });
    E.g("walk", "", function () {
      on(E, G, "o", q.dog.x, -0.55, -1, q.dog.away, function (ground) {
        E.s("o-shade");
        var h = walker(E, "o", { X: q.dog.X / near(G, -0.55), ground: ground, lead: true, calm: 0.72, nod: q.dog.look }, OLD), g = ground(128), n = [128 + 35, -78 + g];
        E.g("d", "translate(128 " + f(g) + ")", function () { dog(E, { X: q.dog.X / near(G, -0.55), wag: q.dog.wag, nod: q.dog.nod }); });
        E.l("leash", "M" + f(h[0]) + " " + f(h[1]) + "Q" + f((h[0] + n[0]) / 2 - 4) + " " + f(Math.max(h[1], n[1]) + 6) + " " + f(n[0] + 1) + " " + f(n[1] - 6), "#4c8a6e", 2.6);
      });
      on(E, G, "f", q.dad.x, 0.2, 1, q.dad.away, function (ground) {
        var X = q.dad.X / near(G, 0.2), swing = rad(-12.5 + 2.4 * sin(PI * X / S + 0.5)), M = [-3 + 100.6 * sin(swing), -233 + 100.6 * cos(swing) + low(X)], g = ground(-BACK) + 5;
        E.s("f-shade");
        walker(E, "f", { X: X, ground: ground, near: M, nod: q.dad.nod }, DAD);
        E.g("k", "translate(" + -BACK + " " + f(g) + ") scale(" + KIDS + ")", function () {
          walker(E, "k", { X: X / KIDS + 30, ground: function (u) { return (ground(-BACK + u * KIDS) + 5 - g) / KIDS; }, far: [(M[0] + BACK) / KIDS, (M[1] - g) / KIDS], nod: q.kid.nod, legs: [35, 27, 20] }, KID);
        });
      });
    });
    E.g("c", "translate(" + G.bench[0] + " " + G.bench[1] + ") scale(" + G.bench[2] + ")", function () { couple(E, q.couple); });
  }
  function moving(kind, t) {
    var G = scenes[kind], round, q = { waves: [] }, s, i, c;
    way(G); round = G.all + G.rest * PACE;
    s = wrap(wayAt(G, G.family) + PACE * 0.9 * t, round);
    q.dad = { x: placeAt(G, Math.min(s, G.all)), X: s, away: s > G.all };
    c = wrap(t + 1.2, 11);
    q.kid = { nod: -15 * visit(c - 1.4, 0.8, 2.6, 0.8) }; q.dad.nod = 11 * visit(c - 2.2, 0.8, 1.9, 0.9);
    s = wrap(G.all - wayAt(G, G.dog) + PACE * 0.84 * t, round + 260);
    q.dog = { x: placeAt(G, G.all - Math.min(s, G.all)), X: s, away: s > G.all, wag: 9 * sin(t * 7.5), nod: 5 * visit(wrap(t - 3, 8), 0.5, 0.8, 0.6), look: 9 * visit(wrap(t - 2, 12), 0.7, 1.6, 0.8) };
    c = wrap(t, 15);
    q.couple = { her: visit(c - 1.5, 1.7, 5.6, 1.8), his: visit(c - 2.2, 1.6, 4.5, 1.8), herTilt: 1.2 * sin(t * 0.7), hisTilt: 1.2 * sin(t * 0.55 + 1) };
    q.folk = G.folk.map(function (p) {
      var n = G.W + 40, x = wrap(p[0] + 20 + p[1] * p[2] * t, n) - 20;
      return { x: x, y: G.deck[0], dir: p[1], k: G.deck[1], bike: p[3] };
    });
    q.boat = { x: G.boat[3] + wrap(G.boat[0] - G.boat[3] + 13 * G.boat[2] * t, G.boat[4] - G.boat[3]), y: G.boat[1] + 0.8 * sin(t * 1.1), rock: 1.6 * sin(t * 0.9) };
    for (i = 0; i < G.waves; i++) q.waves.push((9 + i) * (G.W > 900 ? 1 : 0.6) * sin(2 * PI * t / (9 + i * 1.3) + i * 1.9));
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
    var pen = new Pen(svg), t = 0, last = 0, on = false, id = 0, me;
    function frame(now) {
      id = 0;
      if (!on || document.hidden) return;
      t += last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      draw(pen, kind, moving(kind, t));
      go();
    }
    function go() { if (on && !id && !me.held) id = requestAnimationFrame(frame); }
    me = { svg: svg, kind: kind, held: false, show: function (a) { me.held = true; draw(pen, kind, moving(kind, a)); } };
    new IntersectionObserver(function (e) {
      e = e[e.length - 1];
      on = e.isIntersecting && e.boundingClientRect.width > 0;
      last = 0;
      go();
    }).observe(svg);
    document.addEventListener("visibilitychange", function () { last = 0; go(); });
    return me;
  }
  return {
    draw: draw, moving: moving, pose: function (svg, kind, t) { draw(new Pen(svg), kind, moving(kind, t)); }, scenes: scenes, middle: middle, wide: wide, size: size, live: [], limb: limb, joint: joint, bone: bone, seam: seam,
    start: function () {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      var all = this.live;
      Array.prototype.forEach.call(document.querySelectorAll("svg[data-scene]"), function (s) { all.push(live(s, s.getAttribute("data-scene"))); });
    }
  };
});
