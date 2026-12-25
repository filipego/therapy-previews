(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.Garden = api; api.start(); }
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
    var c = cos(PI * o.X / S), swing = o.swing || 1, at = "translate(0 " + f(low(o.X)) + ") rotate(" + f(1 + 0.4 * sin(2 * PI * o.X / S)) + " 0 -150)", grip = null;
    E.g(id + "-behind", at, function () {
      var s = [5, -233], a = o.hold ? rad(20 + 4 * c) : rad(2 + 18 * swing * c), b = a + (o.hold ? rad(44 + 3 * c) : rad(19 + 10 * c)), e = bone(s, UP, a), h = bone(e, FORE, b);
      grip = hand(E, id + "-hand2", id, h, b);
      E.p(id + "-arm2", limb([s, e, h], [21, 18, 15]).d, C.top2);
    });
    leg(E, id, "far", o, C.leg2);
    leg(E, id, "near", o, C.leg);
    E.g(id + "-front", at, function () {
      var tip = "translate(2 -269) rotate(" + f((o.nod || 0) + 0.9 * sin(2 * PI * o.X / S + 0.6)) + " -3 17)";
      if (o.turn !== undefined) E.g(id + "-hair", tip, function () { heads(E, id, o, "hair"); });
      E.s(id + "-neck");
      E.s(id + "-body");
      var s = [-3, -233], a = rad(2 - 18 * swing * c), b = a + rad(19 - 9 * c), e = bone(s, UP, a), h = bone(e, FORE, b), l = limb([s, e, h], [25, 21, 16]);
      hand(E, id + "-hand1", id, h, b);
      E.p(id + "-arm1", l.d, C.top);
      E.l(id + "-fold", seam(l, "back", 0.05, 0.97), C.line, 1.8);
      E.l(id + "-fold2", seam(l, "front", 0.3, 0.97), C.line, 1.4);
      E.s(id + "-collar");
      E.g(id + "-head", tip, function () { heads(E, id, o, "head"); });
    });
    return grip && [grip[0], grip[1] + low(o.X)];
  }
  function heads(E, id, o, part) {
    if (o.turn === undefined) { E.s(id + "-" + part); return; }
    var v = o.turn < 0.3 ? 0 : o.turn < 0.7 ? 1 : 2;
    [0, 1, 2].forEach(function (i) { E.g(id + "-" + part + "-v" + i, "", function () { E.s(id + "-" + part + i); }, i !== v); });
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
    fore("d-f2", 0.5, "#d3a55c", 3); hind("d-h2", 0, "#d3a55c", 3);
    E.g("d-tail", "translate(-47 " + f(-71 + bob) + ") rotate(" + f(o.wag || 0) + ")", function () { E.s("d-tail"); });
    E.g("d-body", "translate(0 " + f(bob) + ")", function () { E.s("d-body"); });
    fore("d-f1", 0, "#e6bc78", 0); hind("d-h1", 0.5, "#e6bc78", 0);
    E.g("d-head", "translate(36 " + f(-82 + bob) + ") rotate(" + f((o.nod || 0) + 1.5 * sin(4 * PI * o.X / 78 + 1)) + ")", function () { E.s("d-head"); });
  }

  var CAN = 1.28;
  function tilt(p, a) { return function (x, y) { var c = cos(rad(a)), s = sin(rad(a)); return [p[0] + CAN * (x * c - y * s), p[1] + CAN * (x * s + y * c)]; }; }
  function pour(t) {
    var w = wrap(t, 13), go = visit(w - 5, 1.3, 4.4, 1.6), up = Math.max(visit(w - 4.3, 0.8, 0.5, 1), visit(w - 10.4, 0.8, 0.8, 1));
    return { x: 61 + 15 * go + 1.2 * sin(t * 1.3), y: -159 - 7 * up + 0.7 * sin(t * 0.9), a: 25 - 20 * up, lean: 3 + 2.6 * go - 0.8 * up, look: go - 0.5 * up };
  }
  function gardener(E, o) {
    var t = o.t, p = pour(t), at = "rotate(" + f(p.lean) + " 0 -150)", T = tilt([p.x, p.y], p.a), rear = T(-22, 31);
    E.s("g-legs");
    var d = "", i, n, fall = 0.6;
    for (i = 0; i < 5; i++) for (n = 0; n < 7; n++) {
      var age = wrap(t / fall + n / 7 + i * 0.37, 1), then = pour(t - age * fall);
      if (then.a < 15) continue;
      var q = tilt([then.x, then.y], then.a)(49.5 - i * 2.6, 20 - i * 3), r = rad(then.lean), x = q[0] * cos(r) - (q[1] + 150) * sin(r), y = q[0] * sin(r) + (q[1] + 150) * cos(r) - 150;
      var vx = 26 + i * 9, sec = age * fall, X = x + 2 + vx * sec, Y = y + 1 + 30 * sec + 200 * sec * sec;
      if (Y < -24) d += "M" + f(X) + " " + f(Y) + "l" + f(vx * 0.05) + " " + f((30 + 400 * sec) * 0.05);
    }
    E.l("g-water", d || "M0 0", "#8cc4de", 1.9);
    E.g("g-up", at, function () {
      var s2 = [6, -232], e2 = joint(s2, [p.x - 9, p.y - 5], UP, FORE, -1), w2 = [p.x - 9, p.y - 5], b2 = Math.atan2(w2[0] - e2[0], w2[1] - e2[1]);
      E.p("g-arm2", limb([s2, e2, w2], [21, 18, 15]).d, "#e695ab");
      E.s("g-neck"); E.s("g-body");
      E.g("g-can", "translate(" + f(p.x) + " " + f(p.y) + ") rotate(" + f(p.a) + ") scale(" + CAN + ")", function () { E.s("g-can"); });
      E.g("g-hand2", "translate(" + f(p.x) + " " + f(p.y) + ") rotate(" + f(p.a * 0.5) + ")", function () { E.s("g-fist"); });
      var s = [-3, -233], v = [rear[0] - 8, rear[1] - 6], e = joint(s, v, UP, FORE, -1), l = limb([s, e, v], [25, 21, 16]), b = Math.atan2(v[0] - e[0], v[1] - e[1]);
      E.g("g-hand1", "translate(" + f(v[0]) + " " + f(v[1]) + ") rotate(" + f(-deg(b)) + ")", function () { E.s("g-grip"); });
      E.p("g-arm1", l.d, "#f3aabd");
      E.l("g-fold", seam(l, "back", 0.05, 0.97), "#d9849c", 1.8);
      E.l("g-fold2", seam(l, "front", 0.3, 0.97), "#d9849c", 1.4);
      E.s("g-collar");
      E.g("g-head", "translate(4 -269) rotate(" + f(15 - 4 * p.look) + " -3 17)", function () { E.s("g-head"); });
    });
  }

  var REST = [-14, -111], OUT = [-39, -113], TAKE = 1, LET = 1.95, FELL = 2.25;
  function turned(d) { return soft((d - TAKE) / (FELL - TAKE)); }
  function page(q) { var a = PI * (1 - q); return [21 * cos(a), -145 - 21 * sin(a)]; }
  var tip = [[-0.4, REST], [0, REST], [0.55, OUT], [TAKE, page(0)], [1.24, page(turned(1.24))], [1.48, page(turned(1.48))], [1.72, page(turned(1.72))], [LET, page(turned(LET))], [2.42, [-25, -154]], [2.85, OUT], [3.4, REST], [3.8, REST]];
  var bend = [[-0.4, [-37, -145]], [0, [-37, -145]], [0.55, [-46, -147]], [TAKE, [-46, -148]], [1.48, [-41, -146]], [LET, [-37, -145]], [2.42, [-46, -148]], [2.85, [-46, -147]], [3.4, [-37, -145]], [3.8, [-37, -145]]];
  function along(k, t) { return [0, 1].map(function (n) { return curve(t, k.map(function (p) { return [p[0], p[1][n]]; })); }); }
  function reader(E, o) {
    var d = o.d, q = d > 0 && d < 3.4 ? turned(d) : 0, p = page(q), behind = d > 0.55 && d < 2.85;
    E.s("r-legs"); E.s("r-body");
    E.g("r-head", "translate(0 " + f(-226 + 0.5 * sin(o.t * 0.9)) + ") rotate(" + f(o.head || 0) + " 0 18)", function () { E.s("r-head"); });
    function arm(k, m, el, to) {
      var h = dist(el, to), u = [(to[0] - el[0]) / h, (to[1] - el[1]) / h], w = [to[0] - 13 * u[0], to[1] - 13 * u[1]], b = Math.atan2(u[0], u[1]);
      var l = limb([[m * 26, -184], el, w], [19, 17, 14]), c = limb([bone(w, 1.5, b), bone(w, 7, b)], [15, 14.6], true);
      E.g("r-hand" + k, "translate(" + f(w[0]) + " " + f(w[1]) + ") rotate(" + f(-deg(b)) + ") scale(" + -m * 0.92 + " 0.92)", function () { E.s("r-hand"); });
      E.p("r-arm" + k, l.d, "#8fb3cf");
      E.l("r-fold" + k, seam(l, m < 0 ? "front" : "back", 0.1, 0.4) + seam(l, "front", 0.6, 1) + seam(l, "back", 0.6, 1), "#6c93b3", 1.6);
      E.p("r-cuff" + k, c.d, "#7ba2c1");
    }
    var el = along(bend, d), to = along(tip, d);
    E.p("r-page", "M0 -142L" + f(p[0]) + " " + f(p[1]) + "L" + f(p[0]) + " " + f(p[1] + 28) + "L0 -114Z", "#fff");
    E.l("r-edge", "M0 -142L" + f(p[0]) + " " + f(p[1]) + "L" + f(p[0]) + " " + f(p[1] + 28), "#b3c2c4", 1.3);
    E.g("r-back", "", function () { arm("1", -1, el, to); }, !behind);
    E.s("r-book");
    E.g("r-over", "", function () { arm("3", -1, el, to); }, behind);
    arm("2", 1, [37, -145], [14, -111]);
  }

  var scenes = {
    wide: { path: [[-120, 520], [0, 511], [220, 494], [430, 479], [700, 466], [980, 458], [1200, 459], [1450, 467], [1650, 480], [1800, 494], [1920, 508]], far: 373, k: 0.33 / 107, half: 15 / 107, from: -80, to: 1880,
      friends: 760, dog: 1150, reader: [560, 540, 0.52], gardener: [1238, 548, 0.555], rest: 3 },
    slim: { path: [[-60, 270], [0, 263], [110, 248], [215, 241], [310, 243], [400, 253], [460, 262]], far: 189, k: 0.21 / 61, half: 8.4 / 61, from: -42, to: 442,
      friends: 140, dog: 378, reader: [92, 293, 0.32], gardener: [236, 291, 0.335], rest: 2 }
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
  var HIM = { top: "#7fb08a", top2: "#6a9c77", line: "#55856a", leg: "#6b7780", leg2: "#59646c" }, HER = { top: "#f8d67c", top2: "#e9c263", line: "#cfa040", leg: "#7793ae", leg2: "#64809b" }, OWN = { top: "#7fbdbb", top2: "#69a8a6", line: "#4d8b89", leg: "#7d8894", leg2: "#6a7580" };
  function draw(E, kind, q) {
    var G = scenes[kind];
    E.g("walk", "", function () {
      on(E, G, "o", q.dog.x, -0.62, -1, q.dog.away, function (ground) {
        E.s("o-shade");
        var h = walker(E, "o", { X: q.dog.X / near(G, -0.62), ground: ground, hold: true, legs: [32, 23, 17] }, OWN), g = ground(128), n = [128 + 45, -84 + g];
        E.g("d", "translate(128 " + f(g) + ")", function () { dog(E, { X: q.dog.X / near(G, -0.62), wag: q.dog.wag, nod: q.dog.nod }); });
        E.l("leash", "M" + f(h[0]) + " " + f(h[1]) + "Q" + f((h[0] + n[0]) / 2 - 4) + " " + f(Math.max(h[1], n[1]) + 6) + " " + f(n[0] + 1) + " " + f(n[1] - 6), "#d76f8b", 2.6);
      });
      on(E, G, "h", q.her.x, -0.12, 1, q.her.away, function (ground) { E.s("h-shade"); walker(E, "h", { X: q.her.X / near(G, -0.12), ground: ground, turn: q.her.turn, nod: q.her.nod, swing: 0.9, legs: [33, 24, 18] }, HER); });
      on(E, G, "m", q.him.x, 0.5, 1, q.him.away, function (ground) { E.s("m-shade"); walker(E, "m", { X: q.him.X / near(G, 0.5), ground: ground, nod: q.him.nod }, HIM); });
    });
    if (G.reader) E.g("r", "translate(" + G.reader[0] + " " + G.reader[1] + ") scale(" + G.reader[2] + ")", function () { reader(E, q.reader); });
    E.g("g", "translate(" + G.gardener[0] + " " + G.gardener[1] + ") scale(" + G.gardener[2] + ")", function () { gardener(E, q.gardener); });
  }
  function moving(kind, t) {
    var G = scenes[kind], round, q = {}, s, x;
    way(G); round = G.all + G.rest * PACE;
    function to(start) { return wrap(wayAt(G, start) + PACE * t, round); }
    s = to(G.friends); x = placeAt(G, Math.min(s, G.all));
    q.him = { x: x, X: s, away: s > G.all };
    var z = s + 60;
    q.her = { x: placeAt(G, Math.min(z, G.all)), X: z + 0.42 * S, away: s > G.all || z > G.all };
    var c = wrap(t + 3, 9.5);
    q.her.turn = t < 0 ? 0 : visit(c - 1.6, 0.55, 2.5, 0.55); q.her.nod = 3 * visit(c - 2.6, 0.35, 0.05, 0.4);
    q.him.nod = 5 * visit(c - 3.3, 0.4, 0.1, 0.5) + 3 * visit(c - 7, 0.4, 0.1, 0.5);
    s = wrap(G.all - wayAt(G, G.dog) + PACE * 0.94 * t, round + 200);
    q.dog = { x: placeAt(G, G.all - Math.min(s, G.all)), X: s, away: s > G.all, wag: 9 * sin(t * 7.5), nod: 5 * visit(wrap(t - 3, 8), 0.5, 0.8, 0.6) };
    q.reader = { t: t, d: wrap(t, 9) - 1, head: 1.5 * sin(t * 1.15) };
    q.gardener = { t: t };
    return q;
  }
  function still(kind) { return moving(kind, 0); }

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
    draw: draw, still: still, moving: moving, scenes: scenes, middle: middle, wide: wide, size: size, live: [], limb: limb, joint: joint, bone: bone, seam: seam,
    start: function () {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      var all = this.live;
      Array.prototype.forEach.call(document.querySelectorAll("svg[data-scene]"), function (s) { all.push(live(s, s.getAttribute("data-scene"))); });
    }
  };
});
