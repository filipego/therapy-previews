(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Scenes = api;
})(this, function () {
  var PI = Math.PI, sin = Math.sin, cos = Math.cos;
  function f(v) { return Math.round(v * 10) / 10; }
  function f3(v) { return Math.round(v * 1000) / 1000; }
  function rad(a) { return a * PI / 180; }
  function deg(a) { return a * 180 / PI; }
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

  function limb(j, w, open, round) {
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
      return (round ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [1, 2, 3, 4]).map(function (k) { var u = t - PI * k / (round ? 10 : 5); return [x + z * cos(u), y + z * sin(u)]; });
    }
    var m = c.length - 1, pts = L.concat(open ? [] : cap(L[m], R[m]), R.slice().reverse(), open ? [] : cap(R[0], L[0]));
    return { d: "M" + P(pts) + "Z", back: L, front: R };
  }
  function seam(l, a, b, inset, other) {
    var n = l.back.length, o = [], A = other ? l.front : l.back, B = other ? l.back : l.front;
    for (var i = Math.round(a * n); i < Math.round(b * n); i += 2) o.push([mix(A[i][0], B[i][0], inset || 0.07), mix(A[i][1], B[i][1], inset || 0.07)]);
    return "M" + P(o);
  }
  function reach(s, w, a, b, way) {
    var dx = w[0] - s[0], dy = w[1] - s[1], d = clamp(Math.sqrt(dx * dx + dy * dy), Math.abs(a - b) + 1, a + b - 0.3), t = Math.atan2(dx, dy);
    return bone(s, a, t - (way || 1) * Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)));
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
  function low(X) { return 4 + 4.5 * cos(2 * PI * (X / S - 0.1)); }

  var CAST = {
    meg: { a: ["#e8aa9d", "#cf8c7e"], w: [25, 21, 16], l: ["#767a90", "#616579"], g: [35, 26, 17], swing: 1 },
    rosa: { a: ["#8f97cd", "#737bb4"], w: [25, 21, 16], l: ["#6d7f9f", "#596a89"], g: [36, 27, 18], swing: 0.8 },
    beto: { a: ["#a9c89a", "#8bae7b"], w: [27, 23, 18], l: ["#8c93b5", "#757c9e"], g: [38, 29, 20], swing: 1.1 },
    carl: { a: ["#6b74b0", "#565e97"], w: [27, 22.5, 16.5], l: ["#a5a3ad", "#8c8a96"], g: [39, 30, 20], swing: 0.8 },
    jun: { a: ["#f3dfa9", "#dcc381"], w: [25, 21, 16], l: ["#6b74b0", "#565e97"], g: [36, 27, 18], swing: 1 },
    dee: { a: ["#e8aa9d", "#cf8c7e"], w: [25, 21, 16], l: ["#6d7f9f", "#596a89"], g: [37, 28, 18], swing: 1 },
    luis: { a: ["#9cbd8d", "#80a271"], w: [27, 22.5, 16.5], l: ["#7f8296", "#6a6d81"], g: [39, 30, 20], swing: 1 },
    kid: { a: ["#8f97cd", "#737bb4"], w: [27, 23, 18], l: ["#c9b48f", "#b19b75"], g: [38, 29, 21], swing: 1 },
    ivy: { a: ["#f3dfa9", "#dcc381"], w: [26, 22, 17], l: ["#8bae7b", "#739764"], g: [37, 28, 20], swing: 1 },
    ruth: { a: ["#b9bfe2", "#9aa1cd"], w: [25, 21, 16], l: ["#767a90", "#616579"], g: [36, 28, 19], swing: 0.7 },
    gus: { a: ["#9cbd8d", "#80a271"], w: [27, 22.5, 16.5], l: ["#a08f78", "#887862"], g: [39, 30, 20], swing: 0.55 },
    nan: { a: ["#b9bfe2", "#9aa1cd"], w: [25, 21, 16], l: ["#767a90", "#616579"], g: [36, 28, 19], swing: 0.55 },
    zoe: { a: ["#e8aa9d", "#cf8c7e"], w: [25, 21, 16], l: ["#5f6aa6", "#4e588f"], g: [35, 26, 17], swing: 1 },
    ken: { a: ["#f3dfa9", "#dcc381"], w: [26, 22, 16.5], l: ["#5c6072", "#4a4e5f"], g: [35, 26, 17], swing: 1 }
  };

  CAST.meg.back = { coat: "#dd9a8c", line: "#c17f71", hem: -104, skin: "#f8dcc7", hair: "#ad6340", tail: 1 };
  CAST.rosa.back = { coat: "#7f88c4", line: "#666fac", hem: -129, skin: "#d3a079", hair: "#4c342a", long: 1 };
  CAST.beto.back = { coat: "#97ba87", line: "#7d9f6d", hem: -134, extra: [-27, 0.62], skin: "#d3a079", hair: "#3b2820" };
  CAST.carl.back = { coat: "#5d66a2", line: "#4b5389", hem: -104, extra: [-25, 0.94], bag: "#c4a57c", skin: "#9a6647", hair: "#2b2422", glass: "#3f4152" };
  CAST.beto.big = 1.3; CAST.kid.big = 1.18; CAST.ivy.big = 1.18;

  function person(E, id, o) {
    var C = CAST[id], c = o.X === undefined ? 0 : cos(PI * o.X / S) * (o.calm === undefined ? 1 : o.calm), sink = o.X === undefined ? (o.dip || 0) : low(o.X), sway = o.X === undefined ? 0 : sin(2 * PI * o.X / S);
    var at = "translate(0 " + f(sink) + ") rotate(" + f((o.lean || 0) + 0.4 * sway) + " 0 -150)", U = 47.5, V = 43.5;
    function arm(side, s, way) {
      var t = side ? o.far : o.near, k = id + "-", a, b, e, w, h, l, turn = (side ? o.turnFar : o.turnNear) || 0;
      if (t) { w = [t[0], t[1]]; e = reach(s, w, U, V, t[2] || 1); if (dist(e, w) > V + 0.5) w = bone(e, V, Math.atan2(w[0] - e[0], w[1] - e[1])); b = Math.atan2(w[0] - e[0], w[1] - e[1]); }
      else { var v = c * way * C.swing; a = rad(2 + 19 * v); b = a + rad(21 + 9 * v); e = bone(s, U, a); w = bone(e, V, b); }
      h = bone(w, 4, b); l = limb([s, e, w], C.w);
      if ((side ? o.holdFar : o.holdNear)) E.g(k + "thing" + side, "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(b) + turn) + ")", function () { (side ? o.holdFar : o.holdNear)(-(-deg(b) + turn)); });
      E.g(k + "hand" + side, "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(b) + turn) + ")", function () { E.s(id + "-hand" + ((side ? o.gripFar : o.gripNear) || "")); });
      E.p(k + "arm" + side, l.d, C.a[side]);
      if (!side) E.l(k + "fold", seam(l, 0.08, 0.96), C.a[1], 1.9);
      return h;
    }
    function leg(side, hip) {
      var a, x, g = 0, sl = 0, h, ank, q, z;
      if (o.X === undefined) { a = [o.feet ? o.feet[side] : side ? 13 : -9, -17.6, 0]; x = a[0]; h = [side ? 3 : 0, -150 + sink]; ank = [x, -17.6]; q = [mix(h[0], x, 0.5) + 2.4, -84 + sink / 2]; }
      else { a = foot(o.X, side, o.N); x = a[0] - o.X; if (o.ground) { g = o.ground(x); sl = deg(Math.atan((o.ground(x + 12) - o.ground(x - 12)) / 24)); } h = [hip, -150 + sink]; ank = [x, a[1] + g]; q = knee(h, ank); }
      z = dist(ank, q) || 1;
      E.g(id + "-foot" + side, "translate(" + f(ank[0]) + " " + f(ank[1]) + ") rotate(" + f(a[2] + sl) + ")", function () { E.s(id + "-shoe" + side); });
      E.p(id + "-leg" + side, limb([h, q, [ank[0] + (q[0] - ank[0]) * 3 / z, ank[1] + (q[1] - ank[1]) * 3 / z]], C.g, true).d, C.l[side]);
    }
    if (!o.farInFront) E.g(id + "-behind", at, function () { arm(1, [5, -234], 1); });
    leg(1, -2); leg(0, 4);
    E.g(id + "-front", at, function () {
      E.s(id + "-body");
      if (o.farInFront) arm(1, [9, -232], 1);
      E.g(id + "-head", "translate(3 -271) rotate(" + f((o.nod || 0) + 0.9 * (o.X === undefined ? 0 : sin(2 * PI * o.X / S + 0.6))) + " -3 17)" + (C.big ? " translate(-3 17) scale(" + C.big + ") translate(3 -17)" : ""), function () { E.s(id + "-head"); });
      E.s(id + "-over");
      arm(0, [-4, -233], -1);
    });
  }

  function away(E, id, o) {
    var C = CAST[id], B = C.back, u = o.u, si = sin(u * PI / 2), co = cos(u * PI / 2), k = id + "-b-", sh = mix(21, 33, si), hem = mix(28, 35, si), y1 = B.hem, up = o.up, tint = Math.min(1, u);
    [0, 1].forEach(function (s) {
      var x = o.fx[s], h = [s ? co + 12.5 * si : -co - 12.5 * si, -150 + up], fy = o.feet[s] - o.lift[s] - 13 * o.roll[s], q = [mix(h[0], x, 0.5) + (s ? 1.5 : -1.5) * si + 2 * co, mix(h[1], fy - 14, 0.5) - o.lift[s] * 0.35];
      E.g(k + "foot" + s, "translate(" + f(x) + " " + f(fy) + ")", function () {
        E.g(k + "sole" + s, "scale(1 " + f3(Math.max(0.05, o.roll[s])) + ")", function () { E.s(id + "-sole"); }, o.roll[s] < 0.05);
        E.g(k + "toe" + s, "translate(0 -17.6) scale(" + f3(co < 0 ? Math.min(-0.3, co) : Math.max(0.3, co)) + " 1)", function () { E.s(id + "-shoe" + (1 - s)); }, Math.abs(co) < 0.31);
        E.s(id + "-heel");
      });
      E.p(k + "leg" + s, limb([h, q, [x, fy - 14]], [C.g[0] - 3, C.g[1] - 1, C.g[2]], true).d, C.l[s]);
      E.a(k + "leg" + s, "fill", color(C.l[1 - s], C.l[s], tint));
    });
    E.g(k + "top", "translate(0 " + f(up) + ") rotate(" + f(o.lean || 0) + " 0 -150)", function () {
      function arm(s, n) {
        var a = [s ? -4 * co + 28 * si : 4 * co - 28 * si, -231], t = (s ? o.right : o.left) || { w: 0 }, w = [s ? 6 * co + 34 * si : 8 * co - 34 * si, -141.5 + (s ? 1 : -1) * 4 * (o.swing || 0)], up1 = 47.5, up2 = 43.5, e, b;
        var r = mix(dist(a, w) / 89.7, 1, t.w || 0); up1 *= r; up2 *= r;
        if (t.w && t.arc) w = bone(a, mix(dist(a, w), dist(a, t.to), t.w), mix(Math.atan2(w[0] - a[0], w[1] - a[1]), Math.atan2(t.to[0] - a[0], t.to[1] - a[1]), t.w));
        else if (t.w) w = [mix(w[0], t.to[0], t.w), mix(w[1], t.to[1], t.w)];
        if (t.front) { var far = (dist(a, w) + 3) * 1.1 / 91; up1 = mix(up1, Math.min(up1, 47.5 * far), t.arc ? 1 : t.w); up2 = mix(up2, Math.min(up2, 43.5 * far), t.arc ? 1 : t.w); }
        e = reach(a, w, up1, up2, 1);
        if (s) { var e2 = reach(a, w, up1, up2, -1), q = soft((u - 0.2) / 0.7); e = [mix(e[0], e2[0], q), mix(e[1], e2[1], q)]; }
        if (t.w && t.way) { var e3 = reach(a, w, up1, up2, t.way), q3 = soft(t.w / 0.7); e = [mix(e[0], e3[0], q3), mix(e[1], e3[1], q3)]; }
        if (dist(e, w) > up2 + 0.5) w = bone(e, up2, Math.atan2(w[0] - e[0], w[1] - e[1]));
        b = Math.atan2(w[0] - e[0], w[1] - e[1]);
        if (t.upper || t.fore) {
          var m = s ? 1 : -1, tilt = rad(o.lean || 0), px = t.to[0], py = t.to[1] - up + 150, on = [px * cos(tilt) + py * sin(tilt), py * cos(tilt) - px * sin(tilt) - 150];
          var a0 = m * Math.atan2(e[0] - a[0], e[1] - a[1]), b0 = m * b, l1 = mix(dist(a, e), 47.5, t.fore), l2 = mix(dist(e, w), 43.5, t.fore), a1, b1, el, i;
          var root = a, tx, ty; b1 = 2.6;
          for (i = 0; i < 8; i++) {
            tx = m * (on[0] - root[0]) - 4 * sin(b1); ty = on[1] - root[1] - 4 * cos(b1);
            el = reach([0, 0], [tx, ty], 47.5, 43.5, 1);
            a1 = Math.atan2(el[0], el[1]); b1 = Math.atan2(tx - el[0], ty - el[1]);
            if (b1 < -PI / 2) b1 += 2 * PI;
            root = [a[0] + m * 1.5 * soft(mix(a0, a1, t.upper) / 1.5), a[1] - 5 * soft(mix(a0, a1, t.upper) / 1.5)];
          }
          a = root; a1 = mix(a0, a1, t.upper); b1 = mix(b0, b1, t.fore); l2 *= 1 - (t.away || 0);
          e = bone(a, l1, m * a1); w = bone(e, l2, m * b1); b = m * b1;
          t.turn = m * mix(b1 + t.drag, t.palm, t.flat);
        }
        var h = bone(w, 4, b), l = limb([a, e, w], C.w);
        E.g(k + "hand" + n, "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(t.turn === undefined ? b : t.turn)) + ")", function () { E.s(id + "-hand"); });
        E.p(k + "arm" + n, l.d, C.a[s]);
        E.a(k + "arm" + n, "fill", color(C.a[1 - s], C.a[s], tint));
      }
      function extra() { if (B.extra) E.g(k + "extra", "translate(" + f(B.extra[0] * co) + " 0) scale(" + f3(mix(B.extra[1], 1, si)) + " 1)", function () { E.s(id + "-extra"); }); }
      function fore(t) { return t && t.front && t.w ? 1 - soft(t.w / 0.13) : 1; }
      var lead = fore(o.right), lead0 = Math.min(fore(o.left), soft((u - 0.72) / 0.23));
      E.g(k + "rear0", "", function () { arm(0, 0); }, lead0 > 0.995);
      E.g(k + "rear", "", function () { arm(1, 1); }, lead > 0.995);
      E.g(k + "neck", "translate(" + f(2 * co) + " 0)", function () { E.s(id + "-bneck"); });
      E.p(k + "body", "M" + P([[-sh * 0.5, -248]]) + "C" + P([[-sh * 0.8, -246], [-sh - 1, -238], [-sh, -222]]) + "C" + P([[-sh + 1, -196], [-hem + 5, -170], [-hem, y1]]) + "C" + P([[-hem * 0.4, y1 + 7], [hem * 0.4, y1 + 7], [hem, y1]]) + "C" + P([[hem - 5, -170], [sh - 1, -196], [sh, -222]]) + "C" + P([[sh + 1, -238], [sh * 0.8, -246], [sh * 0.5, -248]]) + "Z", B.coat);
      var m = -(sh - 3) * co, m2 = -(hem - 3) * co;
      E.l(k + "seam", "M" + P([[m * 0.8, -236]]) + "C" + P([[m + si, -200], [mix(m, m2, 0.5) + si, -170], [m2, y1 + 3 + 2 * si]]), B.line, 1.7);
      if (B.bag) { E.l(k + "strap", "M" + P([[-10 * co - 21 * si, -243]]) + "Q" + P([[4 - 16 * co, -205], [30 - 25 * co, -164]]), B.bag, 4.6); extra(); }
      E.g(k + "fore0", "", function () { arm(0, 3); }, lead0 < 0.005);
      E.g(k + "fore", "", function () { arm(1, 2); }, lead < 0.005);
      E.a(k + "fore0", "opacity", f3(lead0)); E.a(k + "fore", "opacity", f3(lead));
      if (!B.bag) extra();
      E.g(k + "collar", "scale(" + f3(mix(0.78, 1, si)) + " 1)", function () { E.s(id + "-bcollar"); });
      E.g(k + "head", "translate(" + f(3 * co) + " -271) rotate(" + f(o.nod || 0) + " 0 17)" + (C.big ? " translate(0 17) scale(" + C.big + ") translate(0 -17)" : ""), function () {
       E.g(k + "way", "scale(" + (u > 1 ? -1 : 1) + " 1)", function () {
        co = Math.abs(co);
        var v = u > 1 ? 2 - u : u, ear = 17 * si - 3.4 * co, edge = B.long ? Math.min(18.6, ear + 6) : Math.min(18.6, ear - 0.6 + 2.2 * si * si), wide = (edge + 18.6) / 37.2, no = Math.max(18.4, 24 * co), ch = Math.max(12.5, 18.6 * co), br = 18.4;
        if (!B.long) E.g(k + "ear0", "translate(" + f(-mix(12, 16.8, si)) + " -1)", function () { E.s(id + "-ear"); });
        E.s(id + "-nape");
        E.p(k + "face", "M0-22L" + P([[br - 3, -22]]) + "C" + P([[br, -19], [br + 0.3, -13], [br - 0.2, -9]]) + "C" + P([[br + 0.2, -7], [no - 0.6, -4.4], [no, -1.6]]) + "C" + P([[no, 0.6], [Math.max(17.8, no - 3.4), 1], [17.8, 2.4]]) + "C" + P([[17.8, 5], [ch, 8], [ch, 11]]) + "C" + P([[ch - 0.4, 16], [ch - 5, 20], [2, 20]]) + "L-10 14Z", B.skin);
        var ey = 0.81 + v * PI / 2; E.g(k + "eye", "translate(" + f(18 * sin(ey)) + " -5.4) scale(" + f3(Math.max(0.1, cos(ey) / 0.69)) + " 1)", function () { E.s("b-eye"); }, ey > 1.5);
        E.p(k + "crown", "M-17-6C-20-27-13-34 0-33.500C12-33 " + P([[br + 2.6, -25], [br + 0.9, -15]]) + "C" + P([[mix(edge, br, 0.7), -17], [edge + 1, -15], [edge, -4]]) + "Z", B.hair);
        if (B.glass) E.l(k + "glass", "M" + P([[ear, -4]]) + "L" + P([[Math.max(ear, br - 0.4), -5.4]]), B.glass, 1.5);
        E.g(k + "hair", "translate(" + f(edge - 18.6 * wide) + " 0) scale(" + f3(wide) + " 1)", function () { E.s(id + "-hair"); });
        if (!B.long) E.g(k + "ear1", "translate(" + f(ear) + " -0.5) scale(" + f3(mix(1, 0.92, si)) + " 1)", function () { E.s(id + "-ear"); });
        if (B.tail) E.g(k + "tail", "translate(" + f(-17 * co) + " 0)", function () { E.s(id + "-tail"); });
       });
      });
    });
  }

  function facing(E, id, o) {
    var K = FRONT[id], hy = K.head || -272, up = o.up || 0;
    E.s(id + "-legs");
    E.g(id + "-top", "translate(0 " + f(up) + ") rotate(" + f(o.lean || 0) + " 0 -146)", function () {
      E.s(id + "-body");
      [-1, 1].forEach(function (s) {
        var n = s < 0 ? 0 : 1, a = [s * K.sh[0], K.sh[1]], t = o.hands && o.hands[n], w = t || [s * K.rest[0], K.rest[1]], e = reach(a, w, K.arm[0], K.arm[1], s < 0 ? 1 : -1), b;
        if (t && t[2]) e = reach(a, w, K.arm[0], K.arm[1], t[2]);
        if (dist(e, w) > K.arm[1] + 0.4) w = bone(e, K.arm[1], Math.atan2(w[0] - e[0], w[1] - e[1]));
        b = Math.atan2(w[0] - e[0], w[1] - e[1]);
        var l = limb([a, e, w], K.w, false, K.round), h = bone(w, 3.4, b), in_ = K.pocket && K.pocket[n] && !t;
        if (!in_) E.g(id + "-hand" + n, "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(b)) + ") scale(" + f3((s < 0 ? 1 : -1) * (K.hand || 1)) + " " + (K.hand || 1) + ")", function () { E.s(id + (o.hold && o.hold[n] ? "-clasp" : "-hand")); });
        E.p(id + "-arm" + n, l.d, K.a);
        E.l(id + "-fold" + n, seam(l, 0.12, 0.92, 0.08, s < 0), K.a2, 1.8);
      });
      E.s(id + "-over");
      var L = o.look || 0, N = o.nod || 0;
      E.g(id + "-head", "translate(0 " + hy + ") rotate(" + f(o.roll || 0) + " 0 20)" + (K.small ? " translate(0 22) scale(" + K.small + ") translate(0 -22)" : ""), function () {
        E.s(id + "-back");
        E.g(id + "-skull", "translate(" + f(L * 0.8) + " " + f(N * 1.2) + ")", function () { E.s(id + "-skull"); });
        E.g(id + "-face", "translate(" + f(L * 5) + " " + f(N * 4) + ") scale(" + f3(1 - 0.07 * Math.abs(L)) + " " + f3(1 - 0.05 * Math.abs(N)) + ")", function () { E.s(id + "-face"); });
        E.g(id + "-hair", "translate(" + f(L * 1.4) + " " + f(N * 1.4) + ")", function () { E.s(id + "-hair"); });
      });
    });
  }
  function turned(E, id, o) {
    var K = TURN[id], sink = o.dip || 0, lean = o.lean || 0, sway = o.sway || 0, ra = rad(-lean), feet = K.feet || [-9, 11];
    function into(p) { var x = p[0] - sway, y = p[1] - sink + 146; return [x * cos(ra) - y * sin(ra), x * sin(ra) + y * cos(ra) - 146]; }
    function arm(side) {
      var s = [side ? K.sh[1] : K.sh[0], (side ? -229.5 : -230) - ((side ? o.liftFar : o.liftNear) || 0)], U = K.arm[0], V = K.arm[1], L = V + K.palm, g = side ? o.far : o.near, w, e, b, h, l, c = side ? K.a[1] : K.a[0], v = (side ? o.swingFar : o.swingNear) || 0;
      if (g) { if (!g[3]) g = into(g); e = reach(s, g, U, L, g[2] || 1); b = Math.atan2(g[0] - e[0], g[1] - e[1]); }
      else { e = bone(s, U, rad((side ? 4 : -3) + 0.8 * v)); b = rad((side ? 17 : 9) + v); }
      w = bone(e, V, b); h = bone(w, 3.4, b); l = limb([s, e, w], K.w, false, true);
      E.g(id + "-hand" + side, "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(b) + ((side ? o.turnFar : o.turnNear) || 0)) + ") scale(" + (K.hand || 1) + ")", function () { E.s(id + "-" + ((side ? o.gripFar : o.gripNear) || "hand")); });
      E.p(id + "-arm" + side, l.d, c);
      E.l(id + "-fold" + side, seam(l, side ? 0.3 : 0.44, 0.95, 0.04), K.a[2], 1.5);
      if (!side) E.l(id + "-edge", seam(l, 0.22, 0.95, 0.04, true), K.a[2], 1.5);
    }
    function leg(side) {
      var h = [(side ? 9 : -9) + sway, -150 + sink], a = [feet[side], -17.6 - (side ? 2 : 0)], q = [mix(h[0], a[0], 0.5) + 2.6 + 1.7 * Math.max(0, sink), -84 + sink / 2], z = dist(a, q);
      E.g(id + "-foot" + side, "translate(" + f(a[0]) + " " + f(a[1]) + ")", function () { E.s(id + "-tshoe" + side); });
      E.p(id + "-leg" + side, limb([h, q, [a[0] + (q[0] - a[0]) * 3 / z, a[1] + (q[1] - a[1]) * 3 / z]], K.g, true).d, K.l[side]);
    }
    var at = "translate(" + f(sway) + " " + f(sink) + ") rotate(" + f(lean) + " 0 -146)";
    E.g(id + "-behind", at, function () { arm(1); });
    leg(1); leg(0);
    E.g(id + "-front", at, function () {
      E.s(id + "-tbody"); arm(0); E.s(id + "-tover");
      E.g(id + "-head", "translate(" + (K.at ? K.at[0] : 3) + " " + (K.at ? K.at[1] : -272) + ") rotate(" + f(o.nod || 0) + " -3 16)", function () {
        E.s(id + "-tback"); E.s(id + "-tskull"); E.s(id + "-tface");
        var m = K.mouth, k = o.talk || 0, y = 11.6, X = 10.6, w = 1 - 0.12 * k;
        E.p(id + "-mouth", "M" + f(X - 4.6 * w) + " " + f(y) + "Q" + X + " " + f(y + 3.2 - 1.6 * k) + " " + f(X + 4.4 * w) + " " + f(y - 1) + "Q" + f(X + k) + " " + f(y + 3.4 + 5 * k) + " " + f(X - 4.6 * w) + " " + f(y) + "Z", m);
        E.l(id + "-smile", "M" + f(X - 4.6 * w) + " " + f(y) + "Q" + X + " " + f(y + 3.3 - 1.6 * k) + " " + f(X + 4.4 * w) + " " + f(y - 1), m, 1.6);
        E.s(id + "-thair");
      });
    });
  }
  function raise(id, side, to, k) {
    var K = TURN[id], s = [K.sh[side], side ? -229.5 : -230], e = bone(s, K.arm[0], rad(side ? 4 : -3)), p = bone(e, K.arm[1] + K.palm, rad(side ? 17 : 9));
    return bone(s, mix(dist(s, p), dist(s, to), k), mix(Math.atan2(p[0] - s[0], p[1] - s[1]), Math.atan2(to[0] - s[0], to[1] - s[1]), k)).concat([1, 1]);
  }
  function words(t) { return clamp(0.42 + 0.34 * sin(t * 11.3) + 0.3 * sin(t * 17.1 + 1), 0, 1); }
  var TURN = {
    amy: { sh: [-22, 16.5], arm: [44, 41], palm: 9.5, w: [20, 17, 13], a: ["#a9b0da", "#9da4d0", "#8890c2"], l: ["#6d7f9f", "#596a89"], g: [33, 26, 19], hand: 0.92, mouth: "#a4584c" },
    rob: { sh: [-23.5, 18], arm: [46, 43.5], palm: 10, w: [23, 19.5, 15], a: ["#8fb380", "#82a673", "#6f9460"], l: ["#a5a3ad", "#8c8a96"], g: [36, 28, 21], mouth: "#a4584c" },
    mia: { sh: [-22, 16.5], arm: [43, 40.5], palm: 9.3, w: [20, 17, 13], a: ["#efd89c", "#e0c787", "#ccb06a"], l: ["#5f6aa6", "#4e588f"], g: [32, 25, 18.5], hand: 0.9, mouth: "#a4584c", feet: [-7, 10] },
    dre: { sh: [-23.5, 18], arm: [46, 43.5], palm: 10, w: [23, 19.5, 15], a: ["#6d76b3", "#626ba8", "#555e98"], l: ["#c9b48f", "#b19b75"], g: [36, 28, 21], mouth: "#54231c", feet: [-12, 13] }
  };
  var FRONT = {};
  FRONT = {
    lil: { round: 1, sh: [16, -141], rest: [21, -88], arm: [27, 26.5], w: [14.5, 13, 10.5], a: "#eab0a4", a2: "#d59385", hand: 0.7, head: -176, small: 0.84 },
    ed: { sh: [29, -231], rest: [31, -154], arm: [42, 41], w: [23.5, 20, 15.5], a: "#c9b48f", a2: "#b19b75", pocket: [1, 1] }
  };
  var DAY = 38, PACE = 108;
  function color(a, b, t) {
    function h(c, i) { return parseInt(c.substr(1 + i * 2, 2), 16); }
    return "#" + [0, 1, 2].map(function (i) { var v = Math.round(mix(h(a, i), h(b, i), t)).toString(16); return v.length < 2 ? "0" + v : v; }).join("");
  }
  function sky(t) { return wrap(t, DAY) * 30 / DAY; }
  function part(t) { t = sky(t); return t < 9.6 ? 0 : t < 19.6 ? 1 : 2; }
  function dusk(t) { t = sky(t); return t < 1 ? 1 - soft((t + 2) / 3) : t < 18.2 ? 0 : t < 21.4 ? soft((t - 18.2) / 3.2) : t < 28 ? 1 : 1 - soft((t - 28) / 3); }
  var DOORS = {
    wide: { s: 0.56, y: 966, dir: 1, N: 26, step: [966, 939, 921, 904], sill: 889, spot: 0.265, aside: 0, leaf: [1097, 1172, 696, 889], x: 1134, sun: [[0, 640, 690], [4, 735, 372], [10, 985, 176], [15, 1235, 196], [19.4, 1420, 480], [20.5, 1440, 560]], moon: [[19, 712, 420], [24, 768, 214], [31, 832, 176]] },
    slim: { s: 0.62, y: 566, dir: -1, N: 9, step: [566, 541, 523, 506], sill: 491, spot: 0.24, aside: 3, leaf: [117, 198, 276, 491], x: 158, sun: [[0, 606, 90], [4, 572, -24], [10, 500, -74], [15, 410, -62], [19.4, 348, 60], [20.5, 340, 90]], moon: [[19, 600, 90], [24, 548, -52], [31, 470, -74]] }
  };
  var SOLO = {
    at: 66,
    feet: [[0, 0.34, 0, 54, 0], [0.3, 0.62, 1, 78, 0], [0.66, 1.1, 0, 50, 1], [1.1, 1.54, 1, 72, 2], [1.54, 1.98, 0, 45, 3], [1.98, 2.36, 1, 69, 3],
      [3.2, 3.64, 0, 37, 4], [3.64, 4.08, 1, 60, 5.2], [4.08, 4.5, 0, 28, 6.2], [4.5, 4.92, 1, 34, 6.9], [4.92, 5.34, 0, -16, 7.3], [5.34, 5.76, 1, -14, 7.5], [5.76, 6.18, 0, -66, 7.6], [6.18, 6.55, 1, -44, 7.6]],
    head: [[4.0, 0], [4.8, -0.35]], inside: 4.08,
    pull: [[2.05, 0], [2.55, 1], [3.3, 1], [3.85, 0]]
  };
  var SHE = {
    at: 44,
    feet: [[0, 0.34, 0, 32, 0], [0.3, 0.62, 1, 56, 0], [0.66, 1.1, 0, 34, 1], [1.1, 1.54, 1, 62, 2], [1.54, 1.98, 0, 42, 3], [1.98, 2.36, 1, 66, 3],
      [4.05, 4.4, 0, 6, 3], [4.4, 4.75, 1, 28, 3], [4.75, 5.1, 0, -46, 3], [5.1, 5.45, 1, -22, 3],
      [8.15, 8.57, 1, 26, 3.25], [8.57, 8.99, 0, 4, 3.5], [8.99, 9.43, 1, 50, 4], [9.43, 9.87, 0, 27, 5.2], [9.87, 10.3, 1, 53, 6.4], [10.3, 10.71, 0, 44, 7.2], [10.71, 11.12, 1, 92, 7.6], [11.12, 11.52, 0, 94, 7.8], [11.52, 11.91, 1, 142, 7.8], [11.91, 12.26, 0, 140, 7.8], [12.26, 12.56, 1, 176, 7.8]],
    head: [[4.9, 0], [5.5, 0.3], [7.7, 0.3], [8.2, 0.36], [9.1, 0.24], [9.9, 0.04], [10.3, 0.04], [11, 0.38]], inside: 10.6,
    pull: [[2.2, 0], [2.75, 1], [3.6, 1], [4.2, 0]], hold: [[0.95, 1], [1.35, 0]],
    upper: [[4.6, 0], [5.32, 1], [9.5, 1], [10.0, -0.25], [10.5, 0]], fore: [[4.88, 0], [5.62, 1], [9.55, 1], [10.45, 0]], flat: [[5.1, 0], [5.62, 1], [9.5, 1], [9.85, 0]],
    sway: [[7.7, 0], [8.2, 7], [8.9, 0]], lean: [[4.9, 0], [5.5, 1.5], [7.7, 1.5], [8.2, 3.2], [9.2, 0.5], [9.9, 0]],
    nod: [[5.0, 0], [5.6, 4], [7.4, 4], [8.2, 0]]
  };
  var HE = {
    at: 120, k: 0.64,
    feet: [[0, 0.34, 0, 112, 0], [0.3, 0.62, 1, 128, 0], [1.15, 1.55, 0, 115, 1], [1.55, 1.92, 1, 131, 1], [2, 2.4, 0, 118, 2], [2.4, 2.77, 1, 134, 2],
      [5.15, 5.55, 0, 94, 3], [5.55, 5.93, 1, 88, 3.5], [5.93, 6.31, 0, 45, 4], [6.31, 6.69, 1, 52, 5.2], [6.69, 7.05, 0, 38, 6.3], [7.05, 7.41, 1, 66, 7], [7.41, 7.77, 0, 70, 7.4], [7.77, 8.1, 1, 106, 7.4], [8.1, 8.42, 0, 118, 7.4], [8.42, 8.74, 1, 152, 7.4], [8.74, 9.06, 0, 156, 7.4], [9.06, 9.38, 1, 176, 7.4]],
    head: [[4.95, 0], [5.45, -0.4], [6.05, -0.35], [6.45, -0.1], [6.75, 0], [7.3, 0.42]], inside: 6.69, hold: [[0.95, 1], [1.35, 0]],
    nod: [[2.5, 0], [3, -8], [4.8, -8], [5.3, 0]]
  };
  var GUESTS = [
    { turn: 5.6, who: { meg: SOLO }, door: [[2.55, 0], [3.5, 78], [6.2, 78], [7.3, 0]], end: 7.4 },
    { turn: 13.2, who: { rosa: SHE, beto: HE }, door: [[2.75, 0], [3.95, 66], [8.5, 66], [9.5, 78], [12.2, 78], [13.7, 0]], end: 13.8 },
    { turn: 30.3, who: { carl: SOLO }, door: [[2.55, 0], [3.5, 78], [6.2, 78], [7.3, 0]], end: 7.4 }
  ];
  function glide(t, L) {
    var n = L.length, i = 0;
    if (t <= L[0][0]) return L[0][1];
    if (t >= L[n - 1][0]) return L[n - 1][1];
    while (t > L[i + 1][0]) i++;
    function slope(j) { return j < 0 || j > n - 2 ? 0 : (L[j + 1][1] - L[j][1]) / (L[j + 1][0] - L[j][0]); }
    function at(j) { var a = slope(j - 1), b = slope(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }
    var h = L[i + 1][0] - L[i][0], p = (t - L[i][0]) / h, q = p * p, r = q * p;
    return (2 * r - 3 * q + 1) * L[i][1] + (r - 2 * q + p) * h * at(i) + (3 * q - 2 * r) * L[i + 1][1] + (r - q) * h * at(i + 1);
  }
  function pace(P, G, go) {
    var s = G.s, k = P.k || 1, low = P.k ? 5 : 0, feet = P.feet.map(function (q) { return q[3] < 0 && q[4] === 3 ? [q[0], q[1], q[2], q[3] - G.aside, q[4]] : q; });
    function X(x) { return G.leaf[0] + x * s; }
    function Y(v) { var i = Math.min(2, Math.floor(v)), a = G.step[0] + low; return v <= 3 ? mix(i ? G.step[i] : a, G.step[i + 1], v - i) : v <= 4 ? mix(G.step[3], G.sill - 1, v - 3) : G.sill - 1 - (v - 4) * 10 * s; }
    var F = [0, 1].map(function () { return { x: X(P.at), y: Y(0), lift: 0, roll: 0, on: 0 }; }), was = [[P.at, 0], [P.at, 0]], bx = [], by = [], side = 0, i, a;
    for (i = 0; i < feet.length; i++) {
      a = feet[i];
      var j = a[2], from = was[j], other = was[1 - j], p = (go - a[0]) / (a[1] - a[0]), gap = !i || a[0] - feet[i - 1][1] > 0.05;
      if (gap) { bx.push([a[0], X((from[0] + other[0]) / 2)]); by.push([a[0], Y((from[1] + other[1]) / 2)]); }
      was[j] = [a[3], a[4]];
      bx.push([a[1], X((a[3] + other[0]) / 2)]);
      by.push([a[1], mix(Y(other[1]), Y(a[4]), 0.25)]);
      if (p < 0 && go > a[0] - 0.15) F[j].roll = 0.6 * soft((go - a[0] + 0.15) / 0.15);
      if (p >= 0) {
        var e = mix(p, soft(p), 0.8), rise = a[4] <= 3 && a[4] > from[1] ? soft(p * 1.3) : e;
        F[j].x = p >= 1 ? X(a[3]) : mix(X(from[0]), X(a[3]), e);
        F[j].y = p >= 1 ? Y(a[4]) : mix(Y(from[1]), Y(a[4]), rise);
        F[j].on = p > 0 && p < 1 ? sin(PI * p) : 0;
        F[j].lift = F[j].on * (a[4] <= 3 && a[4] > from[1] ? 13 : 8);
        F[j].roll = p < 1 ? mix(0.6, 1, Math.min(1, p * 6)) * (1 - soft((p - 0.12) / 0.6)) : 0;
      }
    }
    var x = glide(go, bx), y = glide(go, by), scale = s * k * (y < G.sill ? 1 - (G.sill - y) / (270 * s) : 1), swing = F[1].on - F[0].on;
    return { x: x - 2.2 * s * k * swing, y: y, scale: scale, feet: F, swing: swing, up: -3 * Math.max(F[0].on, F[1].on) };
  }
  function hero(E, t, kind) {
    var G = DOORS[kind], z = sky(t), d = dusk(t), end = endOf(G.N), s = G.s, open = 0, hold = kind + "-";
    var early = z < 12 ? 1 - soft((z - 6) / 5) : 0;
    E.a(hold + "sky", "fill", color(color("#dfeafb", "#e9eefb", early), "#e6e4fb", d));
    E.a(hold + "dusk", "opacity", f3(d * 0.24));
    E.a(hold + "lit", "opacity", f3(d));
    E.a(hold + "tr", "opacity", f3(d));
    E.a(hold + "night", "opacity", f3(clamp(d * 1.6 - 0.6, 0, 1)));
    var u = z > 27 ? z - 30 : z;
    function way(k, v) { return [curve(v, k.map(function (q) { return [q[0], q[1]]; })), curve(v, k.map(function (q) { return [q[0], q[2]]; }))]; }
    var a = way(G.sun, u), m = way(G.moon, z < 5 ? z + 30 : z);
    E.g(hold + "sun", "translate(" + f(a[0]) + " " + f(a[1]) + ")", function () {}, z > 20.6 && z < 27.5);
    E.g(hold + "moon", "translate(" + f(m[0]) + " " + f(m[1]) + ")", function () {});
    E.a(hold + "clouds", "opacity", f3(1 - d));
    CLOUD[kind].forEach(function (c, i) {
      var from = kind === "wide" ? 690 : 300, x = from + wrap(c[0] - from + t * (5 + i * 1.4), (kind === "wide" ? 1850 : 740) - from);
      E.g(hold + "cloud" + i, "translate(" + f(x) + " " + c[1] + ")", function () {});
      E.a(hold + "cl" + i, "opacity", f3(clamp((x - from) / 110, 0, 1)));
    });
    var T1 = (end - 80) / PACE, slow = 1.5, arrive = T1 + slow;
    function when(g) { return wrap(t - g.turn + arrive, DAY) - arrive; }
    GUESTS.forEach(function (g) { open = Math.max(open, glide(when(g), g.door)); });
    var L = G.leaf, an = rad(open), wd = (L[1] - L[0]) * cos(an), dy = 9 * sin(an), x0 = L[1] - wd;
    GUESTS.forEach(function (g) {
      var go = when(g), w = go + arrive, X, names = Object.keys(g.who), pair = names.length > 1;
      if (w < T1) X = PACE * w; else { var v = Math.min(slow, w - T1); X = Math.min(end, end - 81 + PACE * (v - v * v / (2 * slow))); }
      names.forEach(function (id) {
        var P = g.who[id], kid = !!P.k, k = P.k || 1, ahead = G.dir > 0;
        E.g(id + "-side", "translate(" + f(L[0] + P.at * s - G.dir * (end - X) * s) + " " + (G.y + (kid ? 5 : 0)) + ") scale(" + f3(s * k * G.dir) + " " + f3(s * k) + ")", function () {
          var o = { X: X, calm: 1 - soft((w - T1) / slow) }, b = sin(2 * PI * X / S);
          if (kid) { o.N = 60; o.X = endOf(60) - (end - X) / k; }
          else o.N = G.N;
          if (pair) { if (kid) o[ahead ? "far" : "near"] = ahead ? [-24, -196 - 3 * b, -1] : [29, -214 - 3 * b, 1]; else o[ahead ? "near" : "far"] = ahead ? [39, -152 - 2 * b, 1] : [-37, -149 - 2 * b, -1]; }
          person(E, id, o);
        }, go > 0);
        var B = pace(P, G, go), D = G.dir, tip = P.lean ? glide(go, P.lean) : 0, c = B.scale, moved = P.sway ? B.x += glide(go, P.sway) * s : 0, L0 = D > 0 ? 0 : 1, face = D * 0.88 * Math.pow(1 - clamp(go / 0.72, 0, 1), 2) + glide(go, P.head);
        E.put(id + "-back", hold + (go >= P.inside && go < g.end ? "in" : "out"));
        E.g(id + "-back", "translate(" + f(B.x) + " " + f(B.y) + ") scale(" + f3(c * D) + " " + f3(c) + ")", function () {
          var F = L0 ? [B.feet[1], B.feet[0]] : B.feet, o = { u: 1 - D * face, up: B.up, fx: [], feet: [], lift: [], roll: [], swing: B.swing * D, lean: (0.7 * B.swing + tip) * D, nod: P.nod ? glide(go, P.nod) * D : 0 };
          F.forEach(function (q, i) { o.fx[i] = (q.x - B.x) / (c * D); o.feet[i] = (q.y - B.y) / c; o.lift[i] = q.lift; o.roll[i] = q.roll; });
          function hand(left, x, y, w, front, way, arc) { o[(left ? 0 : 1) === L0 ? "left" : "right"] = { to: [(x - B.x) / (c * D), (y - B.y) / c], w: w, front: front, way: way, arc: arc }; }
          var a = P.pull ? glide(go, P.pull) : 0, b = P.fore ? Math.max(glide(go, P.fore), glide(go, P.upper)) : 0, h = P.hold ? glide(go, P.hold) : 0;
          if (a) hand(1, Math.min(mix(x0, L[1], 0.055), B.x + 10 * c), mix(L[2], L[3], 0.55), a, 1, 0);
          if (b) {
            hand(0, x0 - 3 * s, mix(L[2] + dy, L[3] - dy, G.spot), 0, 0, 0);
            var g2 = o[L0 ? "left" : "right"], free = glide(go, P.fore);
            g2.upper = glide(go, P.upper); g2.fore = free; g2.flat = glide(go, P.flat); g2.palm = 2.3;
            g2.away = (go > 9 ? 0.32 : 0.36) * Math.pow(sin(PI * free), 2);
            g2.drag = go > 9 ? 0.12 * sin(PI * free) : -0.15 * sin(PI * free);
          }
          if (h) { if (kid) hand(1, B.x - 47 * c, B.y - 208 * c, h, 0, D > 0 ? -1 : 1); else hand(0, B.x + 46 * c, B.y - 147 * c, h, 0, 0); }
          away(E, id, o);
        }, go <= 0 || go > g.end);
      });
    });
    function q(ux, vy) { var X = mix(x0, L[1], ux), e = dy * (1 - ux); return [X, mix(L[2] + e, L[3] - e, vy)]; }
    E.p(hold + "leaf", "M" + P([q(0, 0), q(1, 0), q(1, 1), q(0, 1)]) + "Z", "#fff");
    E.p(hold + "glass", "M" + P([q(0.12, 0.035), q(0.88, 0.035), q(0.88, 0.93), q(0.12, 0.93)]) + "Z", "#dfe7f3");
    E.l(hold + "pull", "M" + P([q(0.055, 0.44), q(0.055, 0.62)]), "#8a8fa5", 3);
    E.a(hold + "leaf", "fill", color("#ffffff", "#dddcf0", d));
    E.a(hold + "leaf2", "fill", color("#ffffff", "#dddcf0", d));
    E.a(hold + "glass", "fill", color("#dfe7f3", "#fdeebd", d));
    E.a(hold + "glass2", "fill", color("#dfe7f3", "#fdeebd", d));
    E.a(hold + "hall", "fill", color("#f3ecdc", "#fdf3d3", d));
  }
  var CLOUD = { wide: [[930, 250], [1390, 330], [1130, 130]], slim: [[360, 14], [600, -84]] };
  function now(t, n, from, up, hold, down) { return visit(wrap(t - from, n), up, hold, down); }
  var GROUP = {
    one: function (E, t) {
      var u = now(t, 7, 1.2, 1.1, 0.8, 1.2), b = sin(t * 1.5);
      E.g("one-a", "translate(150 0)", function () {
        person(E, "jun", { feet: [-11, 14], dip: 0.8 * b, lean: -1.6 * u, nod: -5 * u + 1.2 * sin(t * 0.9) + 3 * now(t, 7, 4.6, 0.6, 0.6, 0.6), near: [mix(38, 33, u), mix(-180, -231, u) + 0.8 * b, 1], holdNear: function (r) { E.g("one-cup", "rotate(" + f(r - 24 * u) + ") translate(6 " + f(mix(-9, -11, u)) + ")", function () { E.s("cup"); }); } });
      });
    },
    two: function (E, t) {
      var w = 4 * sin(t * 1.15), y = -160 + 2.5 * sin(t * 2.3);
      E.g("two-a", "translate(98 0)", function () { person(E, "dee", { feet: [-10, 13], dip: 0.7 * sin(t * 1.4), lean: 0.8 * sin(t * 1.15), nod: 5 * now(t, 6, 0.6, 0.5, 0.3, 0.5) + 1 * sin(t), near: [57 + w, y, 1], far: [mix(23, 34, now(t, 6, 3, 0.7, 1, 0.8)), mix(-146, -196, now(t, 6, 3, 0.7, 1, 0.8)), 1] }); });
      E.g("two-b", "translate(222 0) scale(-1.04 1.04)", function () { person(E, "luis", { feet: [-10, 13], dip: 0.7 * sin(t * 1.4 + 1.6), lean: 0.8 * sin(t * 1.15 + 2), nod: 6 * now(t, 6, 3.6, 0.4, 0.2, 0.4) + 4 * now(t, 6, 4.7, 0.4, 0.2, 0.4), near: [(124 - 57 - w) / 1.04 - 4, (y + 2) / 1.04, 1] }); });
    },
    three: function (E, t) {
      var u = wrap(t + 1, 4.4) - 1;
      var h = u > 0 && u < 0.9 ? 13 * sin(PI * u / 0.9) : u > 1.05 && u < 1.85 ? 9 * sin(PI * (u - 1.05) / 0.8) : 0;
      var dip = curve(u, [[-0.6, 0], [-0.45, 0], [-0.14, 4], [0.02, 0], [0.88, 0], [0.98, 3], [1.07, 0], [1.83, 0], [1.98, 3.4], [2.35, 0], [2.6, 0]]);
      var rise = curve(u, [[-0.7, 0], [-0.5, 0], [-0.16, -2.5], [0.12, 3], [0.45, 7.5], [0.78, 3], [0.99, -2.4], [1.18, 1], [1.45, 5], [1.72, 1.5], [1.98, -2.6], [2.45, 0], [2.7, 0]]);
      var give = curve(u, [[-0.7, 0], [-0.5, 0], [-0.18, 2.4], [0.2, 0], [0.45, -0.4], [0.75, 0], [1.02, 2.4], [1.4, 0], [1.75, 0.2], [2.04, 2.8], [2.6, 0], [2.8, 0]]);
      var up = clamp(h / 13, 0, 1), la = now(t, 8.8, 0.2, 0.7, 2.4, 0.8), lb = now(t, 8.8, 3.9, 0.7, 2.6, 0.8), J = [66, -149 - rise];
      function girl(s) {
        var a = [s * 16, -141 + dip], w = [s * J[0], J[1] + h], e = reach(a, w, 27, 26.5 + 5.5, s), b = Math.atan2(w[0] - e[0], w[1] - e[1]);
        w = bone(e, 26.5, b); return [w[0], w[1] - dip, s];
      }
      E.g("three-c", "translate(181 " + f(-h) + ")", function () { facing(E, "lil", { up: dip, look: mix(0, -0.9, la) + mix(0, 0.9, lb), nod: -0.9 * Math.max(la, lb), hands: [girl(-1), girl(1)] }); });
      E.g("three-a", "translate(50 0) scale(.96)", function () { turned(E, "amy", { dip: give + 0.5 + 0.5 * sin(t * 1.4), lean: 2.2 + 0.7 * sin(t * 0.71), nod: 19 - 5 * up + 0.6 * give, far: [(181 - J[0] - 50) / 0.96, J[1] / 0.96], liftFar: 2.2 * up, gripFar: "clasp", swingNear: 7 * up + 1.5 * sin(t * 0.9) }); });
      E.g("three-b", "translate(308 0) scale(-1.03 1.03)", function () { turned(E, "rob", { dip: 0.8 * give + 0.5 + 0.5 * sin(t * 1.2 + 1.8), lean: 1.6 - 1.6 * up + 0.6 * sin(t * 0.55 + 2), nod: 23 - 4 * up + 0.9 * sin(t * 0.8), far: [(308 - 181 - J[0]) / 1.03, J[1] / 1.03], liftFar: 1.6 * up, gripFar: "clasp", swingNear: -3 * up + 1.2 * sin(t * 0.7 + 1) }); });
    },
    four: function (E, t) {
      var T = 1.9, n = Math.floor(t / T), q = t / T - n, right = n % 2 === 0, k = 0.8, A = 66, B = 254;
      function arms(mine) {
        var thr = mine ? visit(q * T + 0.32, 0.3, 0.05, 0.5) + visit(q * T - T + 0.32, 0.3, 0.2, 0.4) : 0, get = mine ? 0 : visit(q * T - 0.55, 0.6, 1, 0.1), back = mine ? visit(q * T, 0.01, 0.0, 0.3) : 0;
        return { up: thr, get: get, back: back };
      }
      function hand(m) { return [mix(39, 58, Math.max(m.up, m.get * 0.55)), mix(-172, -212, m.up) - 8 * m.get]; }
      var a = arms(right), b = arms(!right), ha = hand(a), hb = hand(b), L = [A + ha[0] * k + 7, ha[1] * k - 6], R = [B - hb[0] * k - 7, hb[1] * k - 6], fly = clamp((q * T - 0.06) / 1.28, 0, 1), from = right ? L : R, to = right ? R : L;
      var bx = mix(from[0], to[0], fly), by = mix(from[1], to[1], fly) - 92 * 4 * fly * (1 - fly) * 0.72;
      E.g("four-a", "translate(" + A + " 0) scale(" + k + ")", function () { person(E, "kid", { feet: [-14, 17], dip: 3 * a.get + 1 * sin(t * 2), lean: 3 * a.up - 1, nod: right ? -9 * sin(PI * fly) : -9 * sin(PI * fly) + 4 * a.get, near: [ha[0] - 1, ha[1] + 3, 1], far: [ha[0] + 5, ha[1] - 3, 1] }); });
      E.g("four-b", "translate(" + B + " 0) scale(" + -k + " " + k + ")", function () { person(E, "ivy", { feet: [-14, 17], dip: 3 * b.get + 1 * sin(t * 2 + 1), lean: 3 * b.up - 1, nod: -9 * sin(PI * fly) + 4 * b.get, near: [hb[0] - 1, hb[1] + 3, 1], far: [hb[0] + 5, hb[1] - 3, 1] }); });
      E.g("four-ball", "translate(" + f(bx) + " " + f(by) + ") rotate(" + f(t * 140 * (right ? 1 : 1)) + ")", function () { E.s("ball"); });
    },
    five: function (E, t) {
      var n = 9.6, sa = now(t, n, 0.4, 0.4, 3, 0.4), sb = now(t, n, 5.1, 0.4, 2.9, 0.4), ga = now(t, n, 0.35, 0.8, 2.3, 0.9), gb = now(t, n, 5, 0.8, 2.2, 0.9);
      var ba = now(t, n, 1.35, 0.35, 0, 0.45) + 0.8 * now(t, n, 2.35, 0.35, 0, 0.45), bb = now(t, n, 6.1, 0.35, 0, 0.45) + 0.7 * now(t, n, 7, 0.35, 0, 0.45);
      var ya = now(t, n, 6.3, 0.25, 0, 0.35) + 0.8 * now(t, n, 7.5, 0.25, 0, 0.35), yb = now(t, n, 1.8, 0.25, 0, 0.35) + 0.7 * now(t, n, 2.3, 0.25, 0, 0.35) + now(t, n, 3.5, 0.3, 0, 0.4);
      var tilt = 0.3 + 0.9 * sin(t * 0.8), top = [-39 + 133 * sin(rad(tilt)), -133 * cos(rad(tilt))];
      E.g("five-a", "translate(86 0) scale(.95)", function () { turned(E, "mia", { sway: 1.8 * sin(t * 0.65), dip: 0.6 + 0.5 * sin(t * 1.5), lean: 0.4 + 1.6 * sa, nod: -4 + 5 * ya - 1.5 * ba, talk: sa * words(t), near: raise("mia", 0, [36 + 6 * ba, -184 - 15 * ba], ga), turnNear: -14 * ga, swingFar: 3 + 2 * sin(t * 0.9) }); });
      E.g("five-b", "translate(240 0) scale(-1.02 1.02)", function () {
        E.g("five-board", "translate(-39 0) rotate(" + f(tilt) + ") scale(-1 1)", function () { E.s("dre-tboard"); });
        turned(E, "dre", { sway: 1.5 * sin(t * 0.5 + 2), dip: 0.6 + 0.5 * sin(t * 1.3 + 1), lean: 0.6 + 1.2 * sb, nod: 6 + 4.5 * yb - 1.2 * bb, talk: sb * words(t + 0.4), near: [top[0], top[1] - 1], far: raise("dre", 1, [75 + 6 * bb, -169 - 24 * bb], gb), turnFar: -8 * gb - 8 * bb });
      });
    },
    six: function (E, t) {
      var g = now(t, 7.2, 0.6, 0.9, 1.5, 1), h = now(t, 7.2, 1.9, 0.4, 0.2, 0.5), y = now(t, 7.2, 4.2, 0.4, 0.1, 0.4) + now(t, 7.2, 5.1, 0.4, 0.1, 0.4);
      E.g("six-a", "translate(100 0) scale(.96)", function () { person(E, "ruth", { feet: [-10, 12], dip: 0.7 * sin(t * 1.4), lean: 1.4 * g, nod: 1.5 * sin(t * 1.1) + 3 * h, near: [mix(24, 50, g), mix(-147, -190, g) - 9 * h, 1], far: [mix(26, 46, now(t, 7.2, 1.1, 0.8, 0.9, 0.9)), mix(-148, -178, now(t, 7.2, 1.1, 0.8, 0.9, 0.9)), 1] }); });
      E.g("six-b", "translate(230 0) scale(1.03)", function () { facing(E, "ed", { up: 0.8 * sin(t * 1.3 + 1), look: -0.85, nod: 0.1 + 1.3 * y, roll: -2 * g }); });
    }
  };
  var DS = 46;
  function dogLeg(E, id, side, front, X, off) {
    var hip = [front ? 34 : -37, front ? -62 : -64], p = wrap(X / (2 * DS) + off, 1), st = 0.6, reachX = 0.6 * DS, x, y = 0, a = 0, w;
    if (p < st) x = mix(reachX, -reachX, p / st);
    else { w = (p - st) / (1 - st); x = mix(-reachX, reachX, mix(w, soft(w), 0.6)); y = -9 * sin(PI * w); a = mix(26, -6, w); }
    var foot = [hip[0] + x + (front ? 2 : -3), -5 + y], k = reach(hip, foot, 31, 31, front ? 1 : -1), up = front ? k : reach(hip, foot, 31, 31, 1);
    E.g(id + "-paw" + side + front, "translate(" + f(foot[0]) + " " + f(foot[1]) + ") rotate(" + f(a) + ")", function () { E.s("paw" + side); });
    E.p(id + "-leg" + side + front, limb([hip, up, foot], front ? [19, 12, 9] : [25, 14, 9]).d, side ? "#cd9f5e" : "#dfb475");
  }
  function dog(E, id, X, t, nod) {
    var b = 1.5 * cos(2 * PI * X / DS), w = 9 * sin(t * 6.2);
    E.g(id + "-tail", "translate(-50 " + f(-78 + b) + ") rotate(" + f(w) + ")", function () { E.s("tail"); });
    dogLeg(E, id, 1, 0, X, 0.5); dogLeg(E, id, 1, 1, X, 0.02);
    E.g(id + "-trunk", "translate(0 " + f(b) + ")", function () { E.s("trunk"); });
    dogLeg(E, id, 0, 0, X, 0); dogLeg(E, id, 0, 1, X, 0.52);
    E.g(id + "-chest", "translate(0 " + f(b) + ")", function () { E.s("chest"); });
    E.g(id + "-dhead", "translate(48 " + f(-96 + b * 1.2) + ") rotate(" + f(nod) + ")", function () { E.s("dhead"); });
  }
  function rider(E, id, X, t) {
    var C = CAST[id], R = 47, turn = X / R, ped = turn / 2.7, hip = [-34, -152], crank = [-3, -52], r = 22, ln = 19 + 0.6 * sin(ped * 2), bar = [54, -160];
    function pedal(s) { var a = ped + (s ? PI : 0); return [crank[0] + r * sin(a), crank[1] - r * cos(a)]; }
    function leg(s) {
      var p = pedal(s), a = 6 + 9 * sin(ped + (s ? PI : 0) + 2.4), h = [hip[0] + (s ? 3 : 0), hip[1] + 6], q = [p[0] - 9, p[1] - 17.6], k = knee(h, q);
      E.g(id + "-foot" + s, "translate(" + f(q[0]) + " " + f(q[1]) + ") rotate(" + f(a) + ")", function () { E.s(id + "-shoe" + s); });
      E.p(id + "-leg" + s, limb([h, k, q], C.g, true).d, C.l[s]);
      E.g(id + "-ped" + s, "translate(" + f(p[0]) + " " + f(p[1]) + ")", function () { E.s("pedal"); });
    }
    function arm(s) {
      var A = rad(-ln), dx = bar[0] + (s ? 3 : 0) - hip[0], dy = bar[1] - hip[1], w = [dx * cos(A) - dy * sin(A) + 0, dx * sin(A) + dy * cos(A) - 150], a = s ? [5, -234] : [-4, -233], e = reach(a, w, 47.5, 43.5, 1);
      if (dist(e, w) > 44) w = bone(e, 43.5, Math.atan2(w[0] - e[0], w[1] - e[1]));
      var b = Math.atan2(w[0] - e[0], w[1] - e[1]), l = limb([a, e, w], C.w), h = bone(w, 3, b);
      E.g(id + "-hand" + s, "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(-deg(b)) + ")", function () { E.s(id + "-handgrip"); });
      E.p(id + "-arm" + s, l.d, C.a[s]);
      if (!s) E.l(id + "-fold", seam(l, 0.08, 0.96), C.a[1], 1.9);
    }
    var at = "translate(" + hip[0] + " " + f(hip[1] + 150) + ") rotate(" + f(ln) + " 0 -150)";
    E.g(id + "-behind", at, function () { arm(1); });
    leg(1);
    E.g(id + "-wheel0", "translate(-66 -47) rotate(" + f(deg(turn) % 360) + ")", function () { E.s("wheel"); });
    E.g(id + "-wheel1", "translate(66 -47) rotate(" + f(deg(turn) % 360) + ")", function () { E.s("wheel"); });
    E.s("bike");
    E.g(id + "-crank", "translate(" + crank[0] + " " + crank[1] + ") rotate(" + f(deg(ped) % 360) + ")", function () { E.s("crank"); });
    leg(0);
    E.g(id + "-front", at, function () {
      E.s(id + "-body");
      E.g(id + "-head", "translate(3 -271) rotate(" + f(-ln + 4 + 1.2 * sin(t * 1.3)) + " -3 17)", function () { E.s(id + "-head"); });
      E.s(id + "-over");
      arm(0);
    });
  }
  var PATH = { river: { w: 1733, y: 318, s: 0.62, gap: 210 }, brook: { w: 700, y: 318, s: 0.62, gap: 190 } };
  function greenway(E, t, k) {
    var G = PATH[k], s = G.s, W = G.w + 2 * G.gap, wide = k === "river", i;
    function along(v, start, dir) { var q = wrap(start + v * t, W); return dir > 0 ? q - G.gap : G.w + G.gap - q; }
    var LAP = 20.6;
    function slot(v, enter, from) { return from + v * wrap(t - enter, LAP); }
    var vb = wide ? 172 : 128, xb = wide ? along(vb, 330, 1) : slot(vb, 19.3, -80);
    E.g(k + "-bike", "translate(" + f(xb) + " " + (G.y - 13) + ") scale(" + s * 0.97 + ")", function () { rider(E, "ken", vb * t / (s * 0.97), t); });
    var vz = wide ? 56 : 44, zd = wide ? -1 : 1, xz = wide ? along(vz, 640, -1) : slot(vz, 4.5, -145), Xz = vz * t / s, dn = 3 * sin(t * 0.8), hz = [40, -170 + 2 * sin(2 * PI * Xz / S)];
    E.g(k + "-zoe", "translate(" + f(xz) + " " + (G.y + 2) + ") scale(" + zd * s + " " + s + ")", function () {
      E.g("zoe-dog", "translate(150 3) scale(.98)", function () { dog(E, "kona", Xz / 0.98, t, dn); });
      E.l("zoe-leash", "M" + f(hz[0] + 7) + " " + f(hz[1] + 12) + "C" + f(hz[0] + 40) + " " + f(hz[1] + 68) + " 150 -86 190 " + f(-88 + 1.5 * cos(2 * PI * Xz / DS)), "#7f88c4", 3);
      person(E, "zoe", { X: Xz, lean: 1, far: [hz[0], hz[1], 1], farInFront: false, gripFar: "grip", nod: 2 + 3 * sin(t * 0.7) });
    });
    var vc = 44, xc = wide ? along(vc, 830, 1) : slot(vc, 0, -70), Xc = vc * t / s, tk = visit(wrap(t, 9) - 1, 0.6, 2.2, 0.7), tk2 = visit(wrap(t, 9) - 5.2, 0.6, 1.6, 0.7);
    E.g(k + "-couple", "translate(" + f(xc) + " " + (G.y + 15) + ") scale(" + s + ")", function () {
      E.g("gus-all", "translate(46 -9)", function () { person(E, "gus", { X: Xc + 26, nod: 1 - 4 * tk2 + 2 * tk, lean: 1 }); });
      E.g("nan-all", "translate(0 0) scale(.96)", function () { person(E, "nan", { X: Xc / 0.96, nod: 1 - 5 * tk, lean: 1, near: [48, -186 - 1.5 * cos(2 * PI * Xc / S), 1] }); });
    });
    for (i = 0; i < 3; i++) {
      var vd = [9, 9, 7][i], xd = wide ? along(vd, [900, 806, 1560][i], i < 2 ? 1 : -1) : along(vd, [300, 212, 640][i], i < 2 ? 1 : -1), bob = 1.3 * sin(t * 1.7 + i * 2);
      E.g(k + "-duck" + i, "translate(" + f(xd) + " " + f([232, 236, 250][i] + bob) + ") scale(" + (i < 2 ? 1 : -1) * [0.92, 0.86, 0.95][i] + " " + [0.92, 0.86, 0.95][i] + ")", function () {
        E.g(k + "-dh" + i, "rotate(" + f(3 * sin(t * 1.1 + i)) + " 12 -8)", function () { E.s(i === 1 ? "hen-head" : "duck-head"); });
        E.s(i === 1 ? "hen" : "duck");
      });
    }
    for (i = 0; i < (wide ? 9 : 4); i++) E.g(k + "-rip" + i, "translate(" + f(5 * sin(t * 0.55 + i * 1.7)) + " 0)", function () {});
  }
  function Pen(svg) {
    var el = {}, was = {};
    Array.prototype.forEach.call(svg.querySelectorAll("[data-k]"), function (n) { el[n.getAttribute("data-k")] = n; });
    function set(k, a, v) { if (was[k + a] !== v) { was[k + a] = v; el[k].setAttribute(a, v); } }
    return {
      s: function () {},
      a: set,
      p: function (k, d) { set(k, "d", d); },
      l: function (k, d) { set(k, "d", d); },
      g: function (k, t, inner, off) { set(k, "display", off ? "none" : "inline"); if (off) return; if (t) set(k, "transform", t); inner(); },
      put: function (k, slot) { if (was[k + "@"] !== slot) { was[k + "@"] = slot; el[slot].appendChild(el[k]); } }
    };
  }
  var api = {
    person: person, away: away, facing: facing, turned: turned, turn: TURN, foot: foot, knee: knee, low: low, endOf: endOf, limb: limb, reach: reach, bone: bone,
    cast: CAST, front: FRONT, visit: visit, soft: soft, wrap: wrap, mix: mix, curve: curve, live: [], kinds: {},
    start: function () {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      Array.prototype.forEach.call(document.querySelectorAll("svg[data-live]"), function (s) { api.live.push(run(s, s.getAttribute("data-live"))); });
    },
    AT: { wide: 4.7, slim: 4.7, one: 0, two: 3.4, three: 0.45, four: 0.7, five: 1.7, six: 2, river: 9, brook: 12 }
  };
  function run(svg, kind) {
    var pen = new Pen(svg), t = api.AT[kind] || 0, last = 0, on = false, id = 0, me;
    function frame(now) {
      id = 0;
      if (!on || document.hidden) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now; t += dt;
      api.kinds[kind](pen, t);
      go();
    }
    function go() { if (on && !id && !me.held) id = requestAnimationFrame(frame); }
    me = { svg: svg, kind: kind, held: false, show: function (a) { me.held = true; t = a; api.kinds[kind](pen, a); }, now: function () { return on ? t : -1; }, free: function () { me.held = false; last = 0; go(); } };
    new IntersectionObserver(function (e) {
      e = e[e.length - 1];
      on = e.isIntersecting && e.boundingClientRect.width > 0;
      last = 0; go();
    }).observe(svg);
    document.addEventListener("visibilitychange", function () { last = 0; go(); });
    return me;
  }
  api.kinds.wide = function (E, t) { hero(E, t, "wide"); };
  api.kinds.slim = function (E, t) { hero(E, t, "slim"); };
  api.part = part;
  Object.keys(GROUP).forEach(function (k) { api.kinds[k] = GROUP[k]; });
  api.kinds.river = function (E, t) { greenway(E, t, "river"); };
  api.kinds.brook = function (E, t) { greenway(E, t, "brook"); };
  return api;
});
