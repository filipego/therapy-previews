(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.Street = api; api.start(); }
})(this, function () {
  var PI = Math.PI, sin = Math.sin, cos = Math.cos;
  function f(v) { return Math.round(v * 10) / 10; }
  function rad(a) { return a * PI / 180; }
  function deg(a) { return a * 180 / PI; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function soft(t) { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
  function wrap(v, n) { return ((v % n) + n) % n; }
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
  function foot(X, j) {
    var n = Math.floor(X / S + 1e-9), r, p, a, w, A, B, u;
    if (wrap(n - j, 2)) n -= 1;
    u = (n + 0.6) * S; r = X - n * S;
    if (r <= 1.2 * S) {
      p = r / (2 * S);
      a = p < 0.09 ? -15 * (1 - p / 0.09) : p < 0.31 ? 0 : TOE * Math.pow((p - 0.31) / 0.29, 1.5);
      return planted(u, a);
    }
    w = (r - 1.2 * S) / (0.8 * S);
    A = planted(u, TOE); B = planted(u + 2 * S, -15);
    var e = mix(w, soft(w), 0.75);
    return [mix(A[0], B[0], e), mix(A[1], B[1], soft(w)) - 5 * sin(PI * w), curve(w, [[0, TOE], [0.14, 52], [0.55, 14], [0.86, -13], [1, -15]])];
  }
  function knee(h, a) {
    var dx = a[0] - h[0], dy = a[1] - h[1], d = Math.sqrt(dx * dx + dy * dy), m = Math.min(d, (THIGH + SHIN) * 0.9995);
    var t = Math.acos(clamp((THIGH * THIGH + m * m - SHIN * SHIN) / (2 * THIGH * m), -1, 1));
    return bone(h, THIGH, Math.atan2(dx, dy) + t);
  }
  function low(X) { return 4 + 4.5 * cos(2 * PI * (X / S - 0.1)); }

  var CAST = {
    ann: { a: ["#8dadcb", "#6d8fb2"], w: [25, 21, 16], l: ["#8d899c", "#767287"], g: [35, 26, 17], swing: 1, worry: "stove" },
    ben: { a: ["#7d7092", "#64597a"], w: [27, 22, 16.5], l: ["#d9c9ae", "#c4b294"], g: [39, 30, 20], swing: 0.9, worry: "door" },
    lia: { a: ["#f0d592", "#d9b96f"], w: [25, 21, 16], l: ["#7b9dbf", "#6386aa"], g: [37, 28, 18], swing: 1, worry: "heart" },
    kai: { a: ["#a3bf97", "#84a279"], w: [27, 23, 17], l: ["#7d7990", "#67637a"], g: [36, 28, 20], swing: 1.1, worry: "mic" },
    tom: { a: ["#c3b7d4", "#a598ba"], w: [26, 22, 17], l: ["#a19daf", "#8a8699"], g: [38, 30, 21], swing: 0.72, worry: "soap" }
  };
  var ORDER = ["ann", "ben", "lia", "kai", "tom"];

  function person(E, id, o) {
    var C = CAST[id], c = cos(PI * o.X / S), at = "translate(0 " + f(low(o.X)) + ") rotate(" + f(mix(2.2, 0.6, o.glad) + 0.4 * sin(2 * PI * o.X / S)) + " 0 -150)";
    function arm(side, s, way) {
      var v = c * way * C.swing, a = rad(2 + 19 * v), b = a + rad(21 + 9 * v), e = bone(s, 47.5, a), w = bone(e, 43.5, b), h = bone(w, 4, b), l = limb([s, e, w], C.w);
      E.g(id + "-hand" + side, "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(b)) + ")", function () { E.s(id + "-hand"); });
      E.p(id + "-arm" + side, l.d, C.a[side]);
      if (!side) E.l(id + "-fold", seam(l, 0.08, 0.96), C.a[1], 1.9);
    }
    function leg(side, hip) {
      var a = foot(o.X, side), x = a[0] - o.X, h = [hip, -150 + low(o.X)], ank = [x, a[1]], q = knee(h, ank), z = Math.sqrt((ank[0] - q[0]) * (ank[0] - q[0]) + (ank[1] - q[1]) * (ank[1] - q[1])) || 1;
      E.g(id + "-foot" + side, "translate(" + f(ank[0]) + " " + f(ank[1]) + ") rotate(" + f(a[2]) + ")", function () { E.s(id + "-shoe" + side); });
      E.p(id + "-leg" + side, limb([h, q, [ank[0] + (q[0] - ank[0]) * 3 / z, ank[1] + (q[1] - ank[1]) * 3 / z]], C.g, true).d, C.l[side]);
    }
    E.g(id + "-behind", at, function () { arm(1, [5, -234], 1); });
    leg(1, -2); leg(0, 4);
    E.g(id + "-front", at, function () {
      E.s(id + "-body");
      E.g(id + "-head", "translate(3 -271) rotate(" + f(mix(5, -1, o.glad) + 0.9 * sin(2 * PI * o.X / S + 0.6)) + " -3 17)", function () {
        E.s(id + "-head");
        E.g(id + "-low", "", function () { E.s(id + "-worried"); }, o.glad > 0.5);
        E.g(id + "-high", "", function () { E.s(id + "-smile"); }, o.glad <= 0.5);
      });
      E.s(id + "-over");
      arm(0, [-4, -233], -1);
    });
  }

  function worry(E, id, t) {
    var k = CAST[id].worry, z, q, i;
    if (k === "door") {
      E.s("door-frame");
      z = wrap(t, 3.4); q = z < 0.5 ? soft(z / 0.5) : z < 1 ? 1 : z < 1.5 ? 1 - soft((z - 1) / 0.5) : 0;
      var a = rad(40 * q), w = 36 * cos(a), d = 8.5 * sin(a);
      E.p("door-leaf", "M" + P([[-18, -33], [-18 + w, -33 - d], [-18 + w, 33 + d], [-18, 33]]) + "Z", "#75688a");
      function panel(n, y0, y1) { function at(u, y) { return [-18 + w * u, y * (1 + d / 33 * u)]; } E.p("door-p" + n, "M" + P([at(0.2, y0), at(0.78, y0), at(0.78, y1), at(0.2, y1)]) + "Z", "#8f82a5"); }
      panel(1, -26, -4); panel(2, 8, 26);
      E.g("door-knob", "translate(" + f(-18 + w * 0.88) + " 2)", function () { E.s("door-knob"); });
    } else if (k === "stove") {
      z = wrap(t, 4.4); q = z < 2.6 ? 1 : z < 2.9 ? 1 - soft((z - 2.6) / 0.3) : z < 3.6 ? 0 : soft((z - 3.6) / 0.35);
      E.s("stove");
      for (i = 0; i < 5; i++) E.g("flame" + i, "translate(" + (-15 + i * 7.5) + " 14.5) scale(" + f(0.9 + 0.1 * q) + " " + (0.001 + q * (0.86 + 0.2 * sin(t * 9 + i * 1.9))).toFixed(3) + ")", function () { E.s("flame"); });
      E.g("steam", "translate(0 " + f(-1.6 * sin(t * 1.7)) + ")", function () { E.s("steam"); });
    } else if (k === "heart") {
      z = wrap(t, 0.74) / 0.74; q = Math.exp(-Math.pow((z - 0.14) / 0.09, 2)) + 0.55 * Math.exp(-Math.pow((z - 0.42) / 0.1, 2));
      E.g("heart", "scale(" + (1 + 0.13 * q).toFixed(3) + ")", function () { E.s("heart"); });
    } else if (k === "mic") {
      E.g("mic", "translate(0 34) rotate(" + f(2.4 * sin(t * 13) * Math.max(0, sin(t * 1.4))) + ")", function () { E.s("mic"); });
      [1, 3, 0, 2, 4].forEach(function (i) { var far = i % 2; E.g("seat" + i, "translate(" + [-30, -15, 0, 15, 30][i] + " " + (far ? 27 : 31) + ") rotate(" + f(2.4 * sin(t * 1.6 + i * 2.1)) + " 0 9)", function () { E.s(far ? "seat-far" : "seat"); }); });
    } else {
      E.s("soap");
      for (i = 0; i < 4; i++) {
        z = wrap(t / 3.2 + i / 4, 1);
        E.g("foam" + i, "translate(" + f([12, 24, 18, 30][i] + 2.4 * sin(z * 6 + i)) + " " + f(18 - 42 * z) + ") scale(" + (0.35 + 0.65 * soft(z * 2.2) - 0.35 * soft((z - 0.82) / 0.18)).toFixed(3) + ")", function () { E.s("foam"); }, z > 0.985);
      }
    }
  }

  var scenes = {
    wide: { s: 0.64, y: [678, 686], lane: [666, 716], from: -100, hide: 1300, let: [850, 1040], door: 985, first: 4.9, step: 10, order: ORDER, k: 1 },
    phone: { s: 0.62, y: [528, 536], lane: [518, 562], from: -110, hide: 600, let: [285, 440], door: 400, first: 5.2, step: 7.5, order: ["ann", "ben", "lia", "kai"], k: 1 }
  };
  var PACE = 108;
  function moving(kind, t) {
    var G = scenes[kind], v = PACE * G.s, way = (G.hide - G.from) / v, round = G.order.length * G.step, inside = 6.6, people = {};
    G.order.forEach(function (id, i) {
      var z = wrap(t + G.first - i * G.step, round), q;
      if (z <= way) q = { x: G.from + v * z, X: PACE * z, dir: 1, glad: 0 };
      else if (z >= way + inside && z <= 2 * way + inside) q = { x: G.hide - v * (z - way - inside), X: PACE * (z - way - inside), dir: -1, glad: 1 };
      else q = { away: true, x: 0, X: 0, dir: 1, glad: 0 };
      q.let = q.away || q.glad ? 0 : 1 - soft((q.x - G.let[0]) / (G.let[1] - G.let[0]));
      q.y = f(mix(G.y[q.glad], G.lane[q.glad], soft((G.door - 24 - q.x) / (260 * G.s / 0.64)))); q.t = t + i * 1.3;
      people[id] = q;
    });
    return people;
  }
  function draw(E, kind, q) {
    var G = scenes[kind];
    var line = G.order.filter(function (id) { return !q[id].glad; }).concat(G.order.filter(function (id) { return q[id].glad; }));
    if (E.order) E.order(line, G.order[0] + "-mind");
    line.forEach(function (id) {
      var o = q[id];
      E.g(id, "translate(" + f(o.x) + " " + o.y + ") scale(" + G.s * o.dir + " " + G.s + ")", function () { person(E, id, o); }, !!o.away);
    });
    G.order.forEach(function (id) {
      var o = q[id], b = o.let, hx = o.x + 2 * G.s, hy = o.y - 304 * G.s;
      E.g(id + "-mind", "translate(" + f(hx) + " " + f(hy + 2) + ") scale(" + (b * G.k).toFixed(3) + ")", function () {
        E.s("dots");
        E.g(id + "-cloud", "translate(" + f(4 + 2.6 * sin(o.t * 1.1)) + " " + f(-90 + 2 * sin(o.t * 1.7)) + ")", function () {
          E.s("cloud");
          worry(E, id, o.t);
        });
      }, b < 0.02);
    });
  }

  CAST.joy = { a: ["#b7a9cb", "#9686ae"], w: [25, 21, 16], l: ["#7b9dbf", "#6386aa"], g: [37, 28, 19] };
  CAST.leo = { a: ["#a3bf97", "#84a279"], w: [27, 22.5, 16.5], l: ["#d9c9ae", "#c4b294"], g: [39, 30, 20] };
  function reach(s, w, a, b) {
    var dx = w[0] - s[0], dy = w[1] - s[1], d = Math.min(Math.sqrt(dx * dx + dy * dy), a + b - 0.4), t = Math.atan2(dx, dy);
    return bone(s, a, t - Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)));
  }
  function standing(E, id, o) {
    var C = CAST[id], at = "rotate(" + f(o.lean || 0) + " 0 -150)";
    function arm(side, s, w, turn) {
      var e = reach(s, w, 47.5, 43.5), b = Math.atan2(w[0] - e[0], w[1] - e[1]), h = bone(w, 4, b), l = limb([s, e, w], C.w);
      E.g(id + "-hand" + side, "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(b) + (turn || 0)) + ")", function () { E.s(id + "-hand" + side); });
      E.p(id + "-arm" + side, l.d, C.a[side]);
      if (!side) E.l(id + "-fold", seam(l, 0.08, 0.96), C.a[1], 1.9);
    }
    E.g(id + "-behind", at, function () { arm(1, [5, -234], o.far, o.turn); });
    [1, 0].forEach(function (side) {
      var x = side ? 13 : -9, h = [side ? 3 : 0, -150], q = [mix(h[0], x, 0.5) + 2.4, -84];
      E.g(id + "-foot" + side, "translate(" + x + " -17.6)", function () { E.s(id + "-shoe" + side); });
      E.p(id + "-leg" + side, limb([h, q, [x, -19]], C.g, true).d, C.l[side]);
    });
    E.g(id + "-front", at, function () {
      E.s(id + "-body");
      E.g(id + "-head", "translate(3 -271) rotate(" + f(o.nod || 0) + " -3 17)", function () { E.s(id + "-head"); });
      E.s(id + "-over");
      arm(0, [-4, -233], o.near);
    });
  }
  function home(E, t) {
    var z = wrap(t, 9), hers = visit(z - 0.4, 0.9, 1.5, 1.1), his = visit(z - 4.6, 1, 1.7, 1.2), yes = visit(z - 2.2, 0.4, 0.1, 0.5) + 0.7 * visit(z - 3.2, 0.4, 0.1, 0.5), sure = visit(z - 6.4, 0.4, 0.1, 0.5) + 0.7 * visit(z - 7.4, 0.4, 0.1, 0.5);
    E.g("joy", "translate(222 0) scale(.73)", function () {
      standing(E, "joy", { near: [16.5, -199 + 0.5 * sin(t * 1.1)], far: [mix(47, 58, hers), mix(-176, -199, hers) + 2.4 * sin(t * 4.2) * hers], turn: 8, nod: 6 * sure - 1.5 * hers, lean: 0.5 + 0.8 * hers });
    });
    E.g("leo", "translate(372 -29) scale(-.75 .75)", function () {
      standing(E, "leo", { near: [2, -147 + 0.6 * sin(t * 0.9)], far: [mix(34, 61, his), mix(-161, -185, his) + 2 * sin(t * 3.8) * his], turn: 8, nod: 4 + 6 * yes - 1.5 * his, lean: 0.4 + 1 * his });
    });
  }
  CAST.sam = { a: ["#a3bf97", "#84a279"], w: [27, 22.5, 16.5], l: ["#8d899c", "#767287"], g: [36, 29, 19] };
  CAST.mei = { a: ["#f0d592", "#d9b96f"], w: [25, 21, 16], l: ["#7d7092", "#64597a"], g: [35, 28, 18] };
  function seated(E, id, o) {
    var C = CAST[id], at = "translate(0 62) rotate(" + f(o.lean) + " 0 -150)";
    function leg(side, q, a) {
      E.g(id + "-foot" + side, "translate(" + a + " -17.6)", function () { E.s(id + "-shoe" + side); });
      E.p(id + "-leg" + side, limb([[side ? 4 : 0, -89], q, [a, -19]], C.g, true).d, C.l[side]);
    }
    function arm(side, s, w, turn) {
      var e = reach(s, w, 47.5, 43.5), b = Math.atan2(w[0] - e[0], w[1] - e[1]), h = bone(w, 4, b), l = limb([s, e, w], C.w);
      E.g(id + "-hand" + side, "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(b) + turn) + ")", function () { E.s(id + "-hand" + side); });
      E.p(id + "-arm" + side, l.d, C.a[side]);
      if (!side) E.l(id + "-fold", seam(l, 0.08, 0.96), C.a[1], 1.9);
    }
    leg(1, o.knees[1], o.feet[1]); leg(0, o.knees[0], o.feet[0]);
    E.s(id + "-things");
    E.g(id + "-behind", at, function () { arm(1, [5, -234], o.far, o.turn[1]); });
    E.g(id + "-front", at, function () {
      E.s(id + "-body");
      E.g(id + "-head", "translate(3 -271) rotate(" + f(o.nod) + " -3 17)", function () {
        E.s(id + "-head");
        E.p(id + "-mouth", "M18.700 6.200Q15.600 9.800 11.800 7.400Q" + f(13.6 + 0.6 * o.say) + " " + f(9.4 + 4.6 * o.say) + " " + f(17.9 - 0.3 * o.say) + " " + f(8.2 + 2.6 * o.say) + "Z", C.lip);
      });
      E.s(id + "-over");
      arm(0, [-4, -233], o.near, o.turn[0]);
    });
  }
  CAST.sam.lip = "#b9604f"; CAST.mei.lip = "#b35d4b";
  function call(E, t) {
    var z = wrap(t, 11), he = visit(z - 0.5, 0.9, 2.7, 1.1), she = visit(z - 6, 0.9, 2.7, 1.1);
    function words(v, a) { return v < 0.25 ? 0 : v * Math.max(0, 0.5 + 0.5 * sin(t * 8.6 + a) + 0.25 * sin(t * 5.1)) / 1.25; }
    function yes(s) { return visit(z - s, 0.4, 0.05, 0.5) + 0.7 * visit(z - s - 1, 0.4, 0.05, 0.5); }
    var hears = yes(7.6), agrees = yes(2.1);
    E.g("sam", "translate(166 338) scale(1.06)", function () {
      seated(E, "sam", { knees: [[66, -93], [74, -97]], feet: [66, 90], lean: -4 + 1.4 * he, near: [50, -186 + 0.4 * sin(t * 1.1)], turn: [2, 26 * he],
        far: [mix(58, 60, he), mix(-194, -226, he) + 2.4 * sin(t * 4.1) * he], nod: 21 - 3 * he + 6 * hears, say: words(he, 0) });
    });
    E.g("mei", "translate(566 338) scale(-1.06 1.06)", function () {
      seated(E, "mei", { knees: [[64, -92], [72, -96]], feet: [58, 80], lean: 1.5 + 1.2 * she, near: [mix(57, 56, she), mix(-193, -228, she) + 2.4 * sin(t * 3.9) * she], turn: [mix(4, 34, she), 0],
        far: [78, -201 + 0.4 * sin(t * 1.2)], nod: 11 - 2 * she + 6 * agrees, say: words(she, 1) });
    });
  }
  function graduate(E, id, o) {
    var head = "translate(3 -271) rotate(" + f(o.nod) + " -3 17)";
    function arm(name, x, a) { E.g(id + "-" + name, "rotate(" + f(a) + " " + x + " -229)", function () { E.s(id + "-" + name); }); }
    E.s(id + "-legs");
    E.g(id + "-top", "rotate(" + f(o.lean) + " 0 -60)", function () {
      if (o.around !== undefined) arm("around", 27, o.around);
      E.g(id + "-mane", head, function () { E.s(id + "-mane"); });
      E.s(id + "-body");
      E.g(id + "-head", head, function () {
        E.s(id + "-head");
        E.g(id + "-tassel", "translate(-17.500 -29) rotate(" + f(o.swing) + ")", function () { E.s("tassel"); });
      });
      if (o.down !== undefined) arm("down", 27, o.down);
      arm("hold", -25, o.hold);
      E.s(id + "-hood");
      if (o.down !== undefined) E.s(id + "-friend");
    });
  }
  function grad(E, t) {
    var z = wrap(t, 10), her = visit(z - 0.6, 1, 1.5, 1.2), his = visit(z - 5.4, 1, 1.5, 1.2), joy = 1.2 * sin(t * 5.4) * her, cheer = 1 * sin(t * 5.4) * his;
    var laugh = visit(z - 6.6, 0.4, 0.1, 0.5) + 0.7 * visit(z - 7.6, 0.4, 0.1, 0.5), yes = visit(z - 1.8, 0.4, 0.1, 0.5) + 0.7 * visit(z - 2.8, 0.4, 0.1, 0.5);
    E.g("raj", "translate(262 352) scale(-1.03 1.03)", function () {
      graduate(E, "raj", { lean: 0.6 * his, nod: 5 - 4 * his + 5 * yes, swing: 5 * sin(t * 2.1 + 2) * (0.25 + his + yes) + 3 * his, around: 0.5 * sin(t * 0.9), hold: -7 * his + cheer });
    });
    E.g("amy", "translate(154 352)", function () {
      graduate(E, "amy", { lean: 0.6 * her, nod: 2 - 4 * her + 5 * laugh, swing: 5 * sin(t * 2.1) * (0.25 + her + laugh) + 3 * her, down: 0.6 * sin(t * 1.1), hold: -8 * (1 - her) + joy });
    });
  }
  function visit(t, up, hold, down) { return t < 0 ? 0 : t < up ? soft(t / up) : t < up + hold ? 1 : 1 - soft((t - up - hold) / down); }

  function Pen(svg) {
    var el = {}, was = {};
    Array.prototype.forEach.call(svg.querySelectorAll("[data-k]"), function (n) { el[n.getAttribute("data-k")] = n; });
    function set(k, a, v) { if (was[k + a] !== v) { was[k + a] = v; el[k].setAttribute(a, v); } }
    return {
      order: function (ids, before) {
        if (was.order === ids.join()) return;
        was.order = ids.join();
        ids.forEach(function (id) { svg.insertBefore(el[id], el[before]); });
      },
      s: function () {},
      p: function (k, d) { set(k, "d", d); },
      l: function (k, d) { set(k, "d", d); },
      g: function (k, t, inner, away) { set(k, "display", away ? "none" : "inline"); if (away) return; if (t) set(k, "transform", t); inner(); }
    };
  }
  function live(svg, kind) {
    var pen = new Pen(svg), t = 0, last = 0, on = false, id = 0, me;
    function show(t) { if (kind === "home") home(pen, t); else if (kind === "call") call(pen, t); else if (kind === "grad") grad(pen, t); else draw(pen, kind, moving(kind, t)); }
    function frame(now) {
      id = 0;
      if (!on || document.hidden) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now; t += dt;
      show(t);
      go();
    }
    function go() { if (on && !id && !me.held) id = requestAnimationFrame(frame); }
    me = { svg: svg, kind: kind, held: false, show: function (a) { me.held = true; show(a); } };
    new IntersectionObserver(function (e) {
      e = e[e.length - 1];
      on = e.isIntersecting && e.boundingClientRect.width > 0;
      last = 0; go();
    }).observe(svg);
    document.addEventListener("visibilitychange", function () { last = 0; go(); });
    return me;
  }
  return {
    draw: draw, moving: moving, home: home, call: call, grad: grad, scenes: scenes, cast: CAST, live: [],
    start: function () {
      var all = this.live;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      Array.prototype.forEach.call(document.querySelectorAll("svg[data-street]"), function (s) { all.push(live(s, s.getAttribute("data-street"))); });
    }
  };
});
