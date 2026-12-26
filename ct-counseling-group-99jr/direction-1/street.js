(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.Street = api; api.start(); }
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
      return [1, 2, 3, 4, 5, 6, 7].map(function (k) { return [x + z * cos(t - PI * k / 8), y + z * sin(t - PI * k / 8)]; });
    }
    var m = c.length - 1, pts = L.concat(open ? [] : cap(L[m], R[m]), R.slice().reverse(), open ? [] : cap(R[0], L[0]));
    return { d: "M" + P(pts) + "Z", back: L, front: R, pts: pts };
  }
  function round(l) {
    var p = l.pts, n = p.length, o = "";
    p.forEach(function (a, i) { var b = p[(i + 1) % n]; o += (i ? "Q" + P([a]) + " " : "M") + f((a[0] + b[0]) / 2) + " " + f((a[1] + b[1]) / 2); });
    return o + "Z";
  }
  function roundLine(p) {
    var o = "M" + P([p[0]]);
    for (var i = 1; i < p.length - 1; i++) o += "Q" + P([p[i]]) + " " + f((p[i][0] + p[i + 1][0]) / 2) + " " + f((p[i][1] + p[i + 1][1]) / 2);
    return o + "L" + P([p[p.length - 1]]);
  }
  function seam(l, a, b, inset, front, soft) {
    var n = l.back.length, o = [], A = front ? l.front : l.back, B = front ? l.back : l.front;
    for (var i = Math.round(a * n); i < Math.round(b * n); i += 2) o.push([mix(A[i][0], B[i][0], inset || 0.07), mix(A[i][1], B[i][1], inset || 0.07)]);
    return soft ? roundLine(o) : "M" + P(o);
  }


  var S = 80, THIGH = 67.4, SHIN = 66, TOE = 46;
  function planted(u, a) {
    var c = cos(rad(a)), s = sin(rad(a)), q = a > 0 ? 19 + 10 * Math.min(1, a / TOE) : -9;
    return a ? [u + q - (q * c - 17.6 * s), -(q * s + 17.6 * c), a] : [u, -17.6, 0];
  }
  function foot(X, j) {
    var n = Math.floor(X / S + 1e-9), r, p, w, A, B, u;
    if (wrap(n - j, 2)) n -= 1;
    u = (n + 0.6) * S; r = X - n * S;
    if (r <= 1.2 * S) {
      p = r / (2 * S);
      return planted(u, p < 0.09 ? -15 * (1 - p / 0.09) : p < 0.31 ? 0 : TOE * Math.pow((p - 0.31) / 0.29, 1.5));
    }
    w = (r - 1.2 * S) / (0.8 * S); A = planted(u, TOE); B = planted(u + 2 * S, -15);
    if (w >= 1) return B;
    var e = mix(w, soft(w), 0.75);
    return [mix(A[0], B[0], e), mix(A[1], B[1], soft(w)) - 5 * sin(PI * w), curve(w, [[0, TOE], [0.14, 52], [0.55, 14], [0.86, -13], [1, -15]])];
  }
  function joint(a, b, l1, l2, s) {
    var dx = b[0] - a[0], dy = b[1] - a[1], m = clamp(Math.sqrt(dx * dx + dy * dy), Math.abs(l1 - l2) + 0.1, (l1 + l2) * 0.9995);
    return bone(a, l1, Math.atan2(dx, dy) + s * Math.acos(clamp((l1 * l1 + m * m - l2 * l2) / (2 * l1 * m), -1, 1)));
  }
  function low(X) { return 4 + 4.5 * cos(2 * PI * (X / S - 0.1)); }
  function stride(E, k, X, j, hip, w, col) {
    var a = foot(X, j), x = a[0] - X, h = [hip, -150 + low(X)], ank = [x, a[1]], q = joint(h, ank, THIGH, SHIN, 1), z = Math.sqrt((ank[0] - q[0]) * (ank[0] - q[0]) + (ank[1] - q[1]) * (ank[1] - q[1])) || 1;
    E.g(k + "-foot" + j, "translate(" + f(ank[0]) + " " + f(ank[1]) + ") rotate(" + f(a[2]) + ")", function () { E.s(k + "-shoe"); });
    E.p(k + "-leg" + j, limb([h, q, [ank[0] + (q[0] - ank[0]) * 3 / z, ank[1] + (q[1] - ank[1]) * 3 / z]], w, true).d, col);
  }
  function lean(X) { return 1 + 0.4 * sin(2 * PI * X / S); }
  function bodyAt(X) { return "translate(0 " + f(low(X)) + ") rotate(" + f(lean(X)) + " 0 -150)"; }
  function outOf(X, p) { var a = rad(lean(X)), x = p[0], y = p[1] + 150; return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a) - 150 + low(X)]; }
  function into(X, p) { var a = -rad(lean(X)), x = p[0], y = p[1] + 150 - low(X); return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a) - 150]; }
  function walker(E, k, X, c, near, far, through) {
    var w = cos(PI * X / S), at = bodyAt(X);
    function arm(id, s, hand, sw, col, W) {
      var a = rad(sw[0]), b = a + rad(sw[1]), e = hand ? joint(s, hand, 48, 43 + (hand[2] || 0), -1) : bone(s, 48, a), h;
      if (hand) b = Math.atan2(hand[0] - e[0], hand[1] - e[1]);
      h = bone(e, 43, b);
      var l = limb([s, e, h], W), q = bone(h, 4, b);
      if (id < 2 || !through) E.g(k + "-hand" + id, "translate(" + f(q[0]) + " " + f(q[1]) + ") rotate(" + f(-deg(b)) + ")", function () { E.s(k + "-hand"); });
      E.p(k + "-arm" + id, l.d, col);
      return l;
    }
    function sleeve() { E.l(k + "-fold", seam(arm(1, [-4, -234], near, [4 - 17 * w, 18 - 8 * w], c.sleeve, [25, 21, 16]), 0.06, 0.98), c.line, 2); }
    E.g(k + "-behind", at, function () { arm(2, [4, -235], far, c.calm ? [-7 + 8 * w, 12 + 4 * w] : [3 + 19 * w, 20 + 9 * w], c.sleeve2, [21, 18, 14]); });
    if (through) through();
    stride(E, k, X, 1, -2, c.w || [34, 25, 17], c.leg2);
    stride(E, k, X, 0, 4, c.w ? c.w.map(function (v) { return v + 2; }) : [37, 28, 18], c.leg);
    E.g(k + "-front", at, function () {
      if (c.tail) E.g(k + "-tail", "translate(3 -269) rotate(" + f((c.look || 0) + 5 * sin(2 * PI * X / S - 0.7)) + " -19 -17)", function () { E.s(k + "-tail"); });
      E.s(k + "-body");
      if (!c.apart) sleeve();
      E.g(k + "-head", "translate(3 -269) rotate(" + f((c.look || 0) + 0.9 * sin(2 * PI * X / S + 0.6)) + " -3 17)", function () { E.s(k + "-head"); });
    });
    return function () { E.g(k + "-near", at, sleeve); };
  }
  function gardener(E, o) {
    E.s("v-legs");
    E.g("v-top", "rotate(" + f(2 + 4 * o.pour) + " 0 -150)", function () {
      var u = o.pour, can = [46 + 6 * u, -176 - 12 * u], tip = 4 + 27 * u, n = [can[0] - 4, can[1] - 2], g = [can[0] + 15 * cos(rad(tip)) - 34 * sin(rad(tip)), can[1] + 15 * sin(rad(tip)) + 34 * cos(rad(tip))];
      var far = limb([[5, -234], joint([5, -234], g, 48, 43, 1), g], [21, 17, 13]), l = limb([[-4, -233], joint([-4, -233], n, 48, 43, -1), n], [25, 20, 15]);
      E.p("v-arm2", far.d, "#7ba0b3");
      E.s("v-body");
      E.g("v-can", "translate(" + f(can[0]) + " " + f(can[1]) + ") rotate(" + f(tip) + ")", function () { E.s("v-can"); });
      E.g("v-hand1", "translate(" + f(n[0]) + " " + f(n[1]) + ") rotate(" + f(-52 + 10 * u) + ")", function () { E.s("v-hand"); });
      E.p("v-arm1", l.d, "#97b9c9");
      E.l("v-fold", seam(l, 0.06, 0.96), "#6f94a8", 2);
      E.g("v-head", "translate(3 -269) rotate(" + f(12 + o.nod) + " -3 17)", function () { E.s("v-head"); });
    });
    E.g("v-water", "translate(0 " + f(o.drip) + ")", function () { E.s("v-water"); }, o.pour < 0.93);
  }
  function bird(E, k, o) {
    var y = -11 * o.w, m = 3 - 6 * o.w;
    E.g(k, "translate(" + f(o.x) + " " + f(o.y) + ") rotate(" + f(o.r) + ") scale(" + o.s + ")", function () {
      E.p(k + "-wing", "M0 0C-5 " + f(m - 6) + " -11 " + f(y * 0.8 - 5) + " -17 " + f(y * 0.75 - 1) + "C-21 " + f(y * 0.9) + " -25 " + f(y + 4) + " -29 " + f(y + 9) + "C-23 " + f(y * 0.8 + 5) + " -10 " + f(y * 0.4 + 3) + " 0 5C10 " + f(y * 0.4 + 3) + " 23 " + f(y * 0.8 + 5) + " 29 " + f(y + 9) + "C25 " + f(y + 4) + " 21 " + f(y * 0.9) + " 17 " + f(y * 0.75 - 1) + "C11 " + f(y * 0.8 - 5) + " 5 " + f(m - 6) + " 0 0Z", "#9fbac5");
      E.s("bird");
    });
  }
  var K = 0.21, KID = 0.62, HER = 0.94;
  function woman(E, x, y, X) {
    E.g("w", "translate(" + f(x) + " " + y + ") scale(" + K + ")", function () { walker(E, "w", X, { tail: true, sleeve: "#dd9079", sleeve2: "#c67b65", line: "#bf7560", leg: "#5d7f80", leg2: "#4f6f71" }); });
  }
  function family(E, x, y, X, look) {
    var B = -54, H = [-7 + 1.5 * sin(PI * X / S), -145], a = Math.atan2(H[0] + 4, 89), g = outOf(X, bone(H, 13, a)), at = "translate(" + f(x) + " " + y + ") scale(" + -K + " " + K + ")", own;
    var c = into(X / KID, [(g[0] - B) / KID, (g[1] - 6) / KID]).concat(12);
    E.g("d", at, function () { own = walker(E, "d", X, { apart: true, calm: true, sleeve: "#7fa58d", sleeve2: "#6c9179", line: "#628770", leg: "#5f677b", leg2: "#51596c", look: 7 * look }, H); });
    E.g("c", "translate(" + f(x - B * K) + " " + (y + 1.2) + ") scale(" + (-K * KID).toFixed(4) + " " + (K * KID).toFixed(4) + ")", function () { walker(E, "c", X / KID, { sleeve: "#b9a5d6", sleeve2: "#a490c4", line: "#9682b8", leg: "#6f6b98", leg2: "#5f5b87", look: -11 * look }, null, c); });
    E.g("dn", at, function () { own(); E.g("d-thumb", "translate(" + f(g[0]) + " " + f(g[1]) + ")", function () { E.s("c-thumb"); }); });
  }
  function couple(E, x, y, X, look) {
    var B = -42, H = [35 + 1.2 * sin(PI * X / S), -171], g = outOf(X, [20, -196]), X2 = (X + B) / HER, c = into(X2, [(g[0] - B) / HER, (g[1] - 3) / HER]), own;
    E.g("m", "translate(" + f(x) + " " + y + ") scale(" + K + ")", function () { own = walker(E, "m", X, { apart: true, calm: true, sleeve: "#d0ae80", sleeve2: "#ba9768", line: "#b08d5f", leg: "#76808f", leg2: "#667080", look: 4 * look }, H); });
    E.g("h", "translate(" + f(x + B * K) + " " + (y + 0.8) + ") scale(" + (K * HER).toFixed(4) + ")", function () {
      walker(E, "h", X2, { sleeve: "#b8737f", sleeve2: "#a2606c", line: "#98566a", leg: "#626675", leg2: "#545867", look: -5 * look }, null, c, function () {
        E.g("mn", "translate(" + f(-B / HER) + " " + f(-0.8 / K / HER) + ") scale(" + (1 / HER).toFixed(4) + ")", function () { own(); E.g("h-rest", "translate(" + f(g[0]) + " " + f(g[1]) + ") rotate(-24)", function () { E.s("h-rest"); }); });
      });
    });
  }
  function atHome(E, q) {
    var HIP = [0, -88], LEAN = -12, a = rad(LEAN);
    function out(p) { var x = p[0], y = p[1] + 150; return [x * cos(a) - y * sin(a) + HIP[0], x * sin(a) + y * cos(a) + HIP[1]]; }
    function leg(k, h, ank, w, col) {
      var j = joint(h, ank, THIGH, SHIN, 1), z = Math.sqrt((ank[0] - j[0]) * (ank[0] - j[0]) + (ank[1] - j[1]) * (ank[1] - j[1]));
      E.g("r-foot" + k, "translate(" + f(ank[0]) + " " + f(ank[1]) + ")", function () { E.s(k > 1 ? "r-shoe2" : "r-shoe"); });
      E.p("r-leg" + k, round(limb([h, j, [ank[0] + (j[0] - ank[0]) * 3 / z, ank[1] + (j[1] - ank[1]) * 3 / z]], w, true)), col);
    }
    var ph = [51, -165 - 1.5 * q.up], tilt = 35, u = rad(tilt);
    function on(x, y) { return [ph[0] + x * cos(u) - y * sin(u), ph[1] + x * sin(u) + y * cos(u)]; }
    var s1 = out([-4, -233]), s2 = out([5, -235]), w1 = on(-6, 22), w2 = on(8, 13);
    var near = limb([s1, joint(s1, w1, 48, 43, -1), w1], [25, 21, 14]), far = limb([s2, joint(s2, w2, 48, 43, -1), w2], [21, 18, 13]);
    var at = "translate(" + f(ph[0]) + " " + f(ph[1]) + ") rotate(" + tilt + ")", body = "translate(0 " + (HIP[1] + 150) + ") rotate(" + LEAN + " 0 -150)", head = "translate(3 -269) rotate(" + f(29 - 21 * q.up) + " -3 17)";
    E.s("r-room");
    leg(2, [5, -87], [105, -17.6], [33, 25, 17], "#43605a");
    E.p("r-arm2", round(far), "#7d9fb1");
    leg(1, [0, -88], [65, -17.6], [37, 28, 18], "#52736a");
    E.s("r-hip");
    E.g("r-hairs", body, function () { E.g("r-hair", head, function () { E.s("r-hair"); }); });
    E.g("r-top", body, function () { E.s("r-body"); });
    E.s("r-frame");
    E.g("r-phone", at, function () { E.s("r-phone"); E.s("r-grip"); });
    E.g("r-hand1", at, function () {
      E.g("r-thumb", "rotate(" + f(-15 + 15 * q.tap) + " -6 10)", function () { E.p("r-thumb1", "M-10.500 11C-10 5-7.500-1-5.500-5C-4.500-7.500-1.800-7-2-4.500C-2.500 0-3 5-3.500 11Z", "#f3cbb0"); });
      E.s("r-tap");
    });
    E.p("r-arm1", round(near), "#93b4c4");
    E.l("r-fold", seam(near, 0.06, 0.97, 0.07, false, true), "#7293a6", 1.8);
    E.g("r-heads", body, function () {
      E.g("r-head", head, function () {
        E.s("r-head");
        E.g("r-eye", "translate(" + f(0.9 - 0.4 * q.up) + " " + f(1.4 - 1.6 * q.up) + ")", function () { E.p("r-pupil", "M11.800-5.200C11.800-8 15-8 15-5.200C15-2.200 11.800-2.200 11.800-5.200Z", "#2c2f36"); });
        E.l("r-lid", "M9.600 " + f(-4.4 - 1.7 * q.up) + "Q12.400 " + f(-8.2 - 1.5 * q.up) + " 16.800 " + f(-6.6 - 1.2 * q.up), "#6b4a30", 1.2);
        E.l("r-smile", "M18.700 " + f(7.2 - 0.3 * q.up) + "Q" + f(15.8 - 0.4 * q.up) + " " + f(9.4 + 2.2 * q.up) + " " + f(13 - 2 * q.up) + " " + f(6.8 - 1.3 * q.up), "#9a4f45", 1.4);
      });
    });
    dog(E, q);
  }
  function dog(E, q) {
    var d = q.dog, hx = mix(155, 161, d), hy = mix(-22, -60, d) - 5 * sin(PI * d), t0 = [255, -12], w = q.wag, m = bone(t0, 16, rad(118 + 14 * w + 10 * d)), e = bone(m, 18, rad(128 + 30 * w + 24 * d));
    E.g("g", "translate(14 0)", function () {
    E.p("g-tail", round(limb([t0, m, e], [11, 9, 5])), "#b98e5f");
    E.s("g-back");
    E.s("g-body");
    E.p("g-neck", round(limb([[192, -24], [mix(180, 178, d), mix(-26, -42, d)], [hx + 9, hy + 3]], [40, 32, 25])), "#c69c6d");
    E.s("g-paw");
    E.g("g-head", "translate(" + f(hx) + " " + f(hy) + ") rotate(" + f(-4 + 12 * d) + ")", function () {
      E.s("g-head");
      E.g("g-eye", "translate(-9 -7) scale(1 " + f(0.3 + 0.7 * d) + ")", function () { E.p("g-pupil", "M-2 0C-2-3.200 2-3.200 2 0C2 3.200-2 3.200-2 0Z", "#2e2925"); });
    });
    });
  }
  function homeAt(t) {
    var u = wrap(t, 12), tap = 0;
    [0.7, 1.5, 2.2, 3.4, 4.1].forEach(function (k) { tap = Math.max(tap, visit(u - k, 0.16, 0.05, 0.24)); });
    return { tap: tap, up: visit(u - 4.8, 0.8, 2.6, 1), dog: visit(u - 5.5, 0.9, 3, 1.1), wag: sin((u - 6) * 8.5) * visit(u - 6, 0.6, 2.4, 0.8) };
  }
  function petals(E, list) {
    list.forEach(function (p, i) { E.g("p" + i, "translate(" + f(p.x) + " " + f(p.y) + ") rotate(" + f(p.r) + ") scale(" + p.s.toFixed(2) + ")", function () { E.s("petal"); }, p.s < 0.03); });
  }
  function drawWide(E, q) {
    q.birds.forEach(function (b, i) { bird(E, "b" + i, b); });
    E.g("v", "translate(" + q.vx + " " + q.vy + ") scale(0.2)", function () { gardener(E, q.v); });
    petals(E, q.petals);
    couple(E, q.m[0], q.m[1], q.m[2], q.near);
    family(E, q.d[0], q.d[1], q.d[2], q.look);
    woman(E, q.w[0], q.w[1], q.w[2]);
  }
  function common(t) {
    var u = wrap(t + 1, 8);
    return {
      v: { pour: visit(u - 0.6, 1.3, 3.6, 1.2), nod: 4 * visit(u - 0.6, 1.3, 3.6, 1.2) + 1.5 * sin(t * 0.7), drip: 3 * sin(t * 13) },
      look: visit(wrap(t, 9) - 1.5, 0.8, 2.6, 0.9), near: visit(wrap(t + 4, 11) - 2, 0.9, 3, 1)
    };
  }
  function fly(t, p, k, s, cx, y0, w) {
    var z = t * 0.2 * k + p, bt = wrap(t * 0.36 + p, 1), flap = bt < 0.6 ? sin(t * 9 + p * 5) * soft(Math.min(bt, 0.6 - bt) * 6) : 0;
    return { x: cx + w * sin(z), y: y0 + 9 * sin(z * 2 + p), r: 9 * cos(z) * cos(z * 2 + p), s: s, w: 0.25 + 0.75 * flap };
  }
  function fall(t, x, top, low) {
    return [0, 1, 2, 3, 4].map(function (i) {
      var u = wrap(t / 7 + i * 0.217, 1);
      return { x: x + (i * 37) % 104 - 52 - 26 * u + 7 * sin(u * 9 + i), y: top + (i % 3) * 14 + (low - top - (i % 3) * 14) * u, r: 200 * u + 70 * i, s: Math.min(1, u * 9, (1 - u) * 14) };
    });
  }
  function way(t, from, speed, length, back) { var a = wrap(t * speed + from + 80, length + 160) - 80; return back ? [length - a, a / K] : [a, a / K]; }
  function wideAt(t) {
    var q = common(t), w = way(t, 470, 30, 2040), d = way(t, 840, 24, 2040, true), m = way(t, 1470, 19, 2040);
    q.birds = [fly(t, 0.4, 1, 0.5, 520, 42, 150), fly(t, 2.3, 0.85, 0.42, 1180, 46, 170)];
    q.vx = 936; q.vy = 304; q.w = [w[0], 324, w[1]]; q.d = [d[0], 321, d[1]]; q.m = [m[0], 317, m[1]]; q.petals = fall(t, 1930, 170, 304);
    return q;
  }
  function tallAt(t) {
    var q = common(t), w = way(t, 160, 27, 600), d = way(t, 170, 22, 600, true), m = way(t, 250, 18, 600);
    q.birds = [fly(t, 0.4, 1, 0.5, 250, 20, 110), fly(t, 2.3, 0.85, 0.42, 452, 18, 90)];
    q.vx = 218; q.vy = 568; q.w = [w[0], 260, w[1]]; q.d = [d[0], 585, d[1]]; q.m = [m[0], 889, m[1]]; q.petals = fall(t, 526, 742, 876);
    return q;
  }
  var scenes = { wide: { draw: drawWide, at: wideAt, still: 1.9 }, tall: { draw: drawWide, at: tallAt, still: 1.9 }, home: { draw: atHome, at: homeAt, still: 1.72 } };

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
  function live(svg, name) {
    var sc = scenes[name], pen = new Pen(svg), t = sc.still, last = 0, on = false, id = 0, me;
    function frame(now) {
      id = 0;
      if (!on || document.hidden) return;
      t += last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      sc.draw(pen, sc.at(t));
      go();
    }
    function go() { if (on && !id && !me.held) id = requestAnimationFrame(frame); }
    me = { svg: svg, name: name, held: false, show: function (a) { me.held = true; sc.draw(pen, sc.at(a)); } };
    new IntersectionObserver(function (e) {
      e = e[e.length - 1];
      on = e.isIntersecting && e.boundingClientRect.width > 0;
      last = 0;
      svg.classList.toggle("run", on);
      go();
    }).observe(svg);
    document.addEventListener("visibilitychange", function () { last = 0; go(); });
    return me;
  }
  return {
    scenes: scenes, live: [], f: f, limb: limb,
    start: function () {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      var all = this.live;
      Array.prototype.forEach.call(document.querySelectorAll("svg[data-scene]"), function (s) { all.push(live(s, s.getAttribute("data-scene"))); });
    }
  };
});
