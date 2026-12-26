(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.People = api; api.start(); }
})(this, function () {
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, INK = "#2c2f36", scenes = {};
  function f(v) { return Math.round(v * 100) / 100; }
  function rad(a) { return a * PI / 180; }
  function deg(a) { return a * 180 / PI; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(a, b, t) { return typeof a === "number" ? a + (b - a) * t : a.map(function (x, i) { return mix(x, b[i], t); }); }
  function soft(t) { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
  function ramp(t, a, b) { return soft((t - a) / (b - a)); }
  function span(t, a, b, c, d) { return ramp(t, a, b) - ramp(t, c, d); }
  function bone(p, len, a) { return [p[0] + len * sin(a), p[1] + len * cos(a)]; }
  function dist(a, b) { return Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])); }
  function turn(p, o, d) { var r = rad(d), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * cos(r) - y * sin(r), o[1] + x * sin(r) + y * cos(r)]; }
  function joint(a, b, U, V, side) {
    var m = Math.min(dist(a, b), (U + V) * 0.9995), t = Math.acos(clamp((U * U + m * m - V * V) / (2 * U * m), -1, 1));
    return bone(a, U, Math.atan2(b[0] - a[0], b[1] - a[1]) + side * t);
  }
  function el(t, a, c) { return { t: t, a: a, c: c || null }; }
  function p(c, d, x) { var a = { fill: c, d: d }; for (var k in x || {}) a[k] = x[k]; return el("path", a); }
  function l(c, w, d, x) { var a = { fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", d: d }; for (var k in x || {}) a[k] = x[k]; return el("path", a); }
  function e(c, x, y, a, b, o) { var q = { fill: c, cx: f(x), cy: f(y), rx: f(a), ry: f(b) }; if (o != null) q.opacity = f(o); return el("ellipse", q); }
  function g(tr, c, o) { var a = {}; if (tr) a.transform = tr; if (o != null) a.opacity = f(o); return el("g", a, c); }
  function at(x, y, r, sx, sy) { return "translate(" + f(x) + " " + f(y) + ")" + (r ? " rotate(" + f(r) + ")" : "") + (sx != null ? " scale(" + f(sx) + " " + f(sy == null ? sx : sy) + ")" : ""); }
  function art(name, tr, away) { var a = {}; if (tr) a.transform = tr; if (away != null) a.display = away ? "none" : "inline"; var n = el("g", a); n.art = name; return n; }
  function text(n) { var s = "<" + n.t, k; for (k in n.a) s += " " + k + '="' + n.a[k] + '"'; if (n.art) return s + ">" + api.art[n.art] + "</g>"; return s + (n.c ? ">" + n.c.map(text).join("") + "</" + n.t + ">" : "/>"); }
  function patch(node, n) {
    if (node.__n === n) return;
    var old = node.__n, k;
    for (k in n.a) if (!old || old.a[k] !== n.a[k]) node.setAttribute(k, n.a[k]);
    if (n.c) for (k = 0; k < n.c.length; k++) patch(node.children[k], n.c[k]);
    node.__n = n;
  }
  function limb(j, w, open) {
    var c = [], W = [], n = 6, r = 0.42, L = [], R = [], i, k, u, a, b, q, h;
    for (i = 0; i < j.length - 1; i++) {
      a = j[i]; b = j[i + 1];
      var s = i ? r : 0, z = i === j.length - 2 ? 1 : 1 - r;
      for (k = 0; k <= n; k++) { u = s + (z - s) * k / n; c.push(mix(a, b, u)); W.push(mix(w[i], w[i + 1], u)); }
      if (i < j.length - 2) {
        q = j[i + 2];
        var A = c[c.length - 1], B = mix(b, q, r), wa = W[W.length - 1], wb = mix(w[i + 1], w[i + 2], r);
        for (k = 1; k < 8; k++) {
          u = k / 8;
          c.push([(1 - u) * (1 - u) * A[0] + 2 * u * (1 - u) * b[0] + u * u * B[0], (1 - u) * (1 - u) * A[1] + 2 * u * (1 - u) * b[1] + u * u * B[1]]);
          W.push(wa + (wb - wa) * u + (w[i + 1] - (wa + wb) / 2) * 2 * u * (1 - u));
        }
      }
    }
    c.forEach(function (v, i) {
      a = c[Math.max(0, i - 1)]; b = c[Math.min(c.length - 1, i + 1)];
      var dx = b[0] - a[0], dy = b[1] - a[1], o = W[i] / 2;
      h = Math.sqrt(dx * dx + dy * dy) || 1;
      L.push([v[0] - dy / h * o, v[1] + dx / h * o]); R.push([v[0] + dy / h * o, v[1] - dx / h * o]);
    });
    function cap(v, q) {
      var x = (v[0] + q[0]) / 2, y = (v[1] + q[1]) / 2, z = dist(v, q) / 2, t = Math.atan2(v[1] - y, v[0] - x);
      return [1, 2, 3, 4, 5, 6, 7].map(function (k) { return [x + z * cos(t - PI * k / 8), y + z * sin(t - PI * k / 8)]; });
    }
    var m = c.length - 1, P = L.concat(open ? [] : cap(L[m], R[m]), R.slice().reverse(), cap(R[0], L[0])), N = P.length, S = mix(P[N - 1], P[0], 0.5), d = "M" + f(S[0]) + " " + f(S[1]);
    P.forEach(function (v, i) {
      var q = mix(v, P[(i + 1) % N], 0.5);
      d += open && (i === m || i === m + 1) ? "L" + f(v[0]) + " " + f(v[1]) + (i === m + 1 ? "L" + f(q[0]) + " " + f(q[1]) : "") : "Q" + f(v[0]) + " " + f(v[1]) + " " + f(q[0]) + " " + f(q[1]);
    });
    return { d: d + "Z", back: L, front: R };
  }
  function seam(q, edge, a, b) {
    var A = q[edge], B = q[edge === "back" ? "front" : "back"], n = A.length, o = [], i;
    for (i = Math.round(a * n); i < Math.round(b * n); i++) { var v = mix(A[i], B[i], 0.05); o.push(f(v[0]) + " " + f(v[1])); }
    return "M" + o.join("L");
  }
  var HANDS = {
    rest: { f: [[[-3.8, 8], [-4.7, 13], [-5, 17]], [[-1, 9], [-1.3, 15], [-1.4, 19.5]], [[2.2, 9], [2.6, 14.5], [2.6, 18.8]], [[4.9, 8], [5.9, 12], [6.2, 15.4]]], t: [[-3.6, 2], [-7.2, 5.5], [-8.6, 9.6]] },
    open: { f: [[[-3.6, 8], [-5, 13.5], [-7.6, 17.4]], [[-1.2, 9], [-2.2, 15.5], [-4.4, 19.8]], [[1.8, 9], [1.4, 15.3], [-.6, 19.4]], [[4.4, 8], [4.6, 12.8], [3.2, 16.4]]], t: [[-3.6, 2], [-8, 4], [-11.4, 6.6]] },
    hold: { f: [[[-3.6, 8], [-5.4, 12.6], [-9, 15]], [[-1.2, 9], [-2.6, 14.6], [-6.4, 17.8]], [[1.8, 9], [1, 14.8], [-2.8, 18.4]], [[4.4, 8], [4.2, 12.8], [1.2, 16]]], t: [[-3.6, 2], [-8.6, 3], [-12.4, 5.4]] }
  };
  function blend(a, b, t) { return { f: mix(a.f, b.f, t), t: mix(a.t, b.t, t) }; }
  function line(q) { return "M" + q.map(function (v) { return f(v[0]) + " " + f(v[1]); }).join("L"); }
  function hand(sk, h, under) {
    var F = [], T = [l(sk[1], 5, line(h.t)), l(sk[0], 4.1, line(h.t))];
    h.f.forEach(function (q) { F.push(l(sk[1], 4.7, line(q)), l(sk[0], 3.8, line(q))); });
    var palm = p(sk[0], "M-4.600-4C-6-.5-6.400 5-5.600 9.500C-2 12 3 12 6.600 9.300C7 5 6 0 4.600-4Z");
    return g(null, (under ? T : []).concat(F, [palm], under ? [] : T));
  }
  var SKIN = { fair: ["#f5d6c2", "#e0b198", "#c0736a", "#eea99b"], pale: ["#f7dfd0", "#e3b9a3", "#c47c74", "#f0b2a6"], tan: ["#dcab84", "#c08c65", "#a85c4c", "#d98d73"], brown: ["#8d5d40", "#70462f", "#94483f", "#a4634a"], deep: ["#74492f", "#623c26", "#8a3f38", "#8f5038"], light: ["#f1cfab", "#d3a67c", "#b9695c", "#e6a48c"] };
  scenes.cbt = (function () {
    var S = SKIN.light, TOP = "#a3d6c6", TOPD = "#74b09f", J = "#6f8db8", JF = "#6381ad", JD = "#55719b", SH = "#e0876f", SHD = "#c26d57", HAIR = "#33292a", HAIRL = "#57484a", BALL = "#e58b73";
    function siding(a) { return l("#cbd6ed", 2.2, a.map(function (q) { return "M" + q[1] + " " + q[0] + "H" + q[2]; }).join("")); }
    var house = g(null, [
      siding([[-236, -242, -212], [-202, -256, -212], [-168, -246, -212], [-202, 58, 116], [-168, 48, 92], [-134, 66, 124], [-100, 92, 122]]),
      g("translate(-130 0)", [p("#fff", "M-74-72V-344H74V-72Z"), p("#5f93a3", "M-63-72V-333H63V-72Z"), p("#72a5b4", "M-50-208V-319H-6V-208ZM6-208V-319H50V-208ZM-50-86V-192H-6V-86ZM6-86V-192H50V-86Z"), e("#f6e6bd", 54.5, -182, 4.4, 4.4)]),
      e("#cbd8ee", -54, 17, 232, 18),
      p("#f6f8fb", "M-220-72H112L124-48H-232Z"), p("#dbe1ec", "M-232-48H124V-24H-232Z"), p("#eef1f7", "M-232-25H124L136-8H-244Z"), p("#d1d8e6", "M-244-8H136V15H-244Z"),
      e("#b5c5e0", 25, 19, 35, 4.6)
    ]);
    function ball(x, y, a) { return g(at(x, y, a), [e(BALL, 0, 0, 14, 14), p("#fff", "M-13.200-4.700C-5-1.700 5-1.700 13.200-4.700A14 14 0 0 1 13.700 2.800C5 5.600-5 5.600-13.700 2.800A14 14 0 0 1-13.200-4.700Z")]); }
    function shoe(d) { return [p(SH, "M-7-7C-8.600-1-9 5-7.600 9.500C-2 13.500 8 15.500 15.500 14.500C20.500 13.500 20.500 8.500 16.500 5.500C11.500 2.500 8.500-1.500 7-7Z"), p("#fff", "M-8.200 6.500C-2 11 8 13 19.300 10.300C19.800 13.500 18 16 15 16.600C7 17.800-3 15.500-7.800 11.600C-8.600 10-8.600 8-8.200 6.500Z"), l("#fff", 1.5, "M3.500 1.500L8.500-1M6.500 4.600L11.800 2.200")]; }
    var shoes = [g("translate(34 3) rotate(-9) scale(.86)", shoe()), g("translate(11 7) scale(.9)", shoe())];
    var shinF = limb([[31, -51], [32.5, -24], [33.5, 4]], [16.5, 14.5, 12.5], true), shinN = limb([[18, -48], [15.5, -20], [11.5, 8]], [17.5, 15.5, 13], true);
    var legs = [p(JF, shinF.d), l(JD, 1.4, "M27.600 1.200Q33.500 4 39.500 1"), p(JF, limb([[8, -62], [20, -59], [31, -54]], [19, 19, 18.5]).d),
      p(J, shinN.d), l(JD, 1.4, "M5.500 4.600Q11.500 7.600 17.800 5.200"), p("#7c9ac4", limb([[-7, -61], [6, -57], [18, -51.5]], [21, 21, 19.5]).d), l(JD, 1.4, "M9.200-46.500C13-41 22-40.500 26.800-46")];
    function draw(o) {
      var up = o.up, lean = o.lean + mix(5, 0, up), H = [-1, -58];
      function T(q) { return turn(q, H, lean); }
      var sn = T([-12.5, mix(-103.5, -106, up)]), sf = T([10, mix(-104, -106.5, up)]), y = mix(2.5, 0, up);
      function arm(s, h, U, V) { var j = joint(s, h, U, V, -1), q = limb([s, j, h], [15, 12.6, 9.6]); return { q: q, a: deg(Math.atan2(h[0] - j[0], h[1] - j[1])) }; }
      var F = arm(sf, o.far, 27, 26), N = arm(sn, o.near, 28, 27), hs = blend(HANDS.rest, HANDS.hold, o.grip);
      var farHand = g(at(o.far[0], o.far[1], -F.a + o.farTurn, -.74, .74), [hand(S, hs, false)]), nearHand = g(at(o.near[0], o.near[1], -N.a + o.nearTurn, -.76, .76), [hand(S, hs, o.grip > .5)]);
      var body = "M-7.500 " + f(-119 + y) + "C-13 " + f(-117.500 + y) + "-20.300 " + f(-115 + y) + "-20.200 " + f(-104 + y) + "C-19-90-17.500-74-17.500-57C-8-52.500 8-53 16.500-58C16-75 17.500-92 17.300 " + f(-104.5 + y) + "C17.300 " + f(-115 + y) + " 11.500 " + f(-117.500 + y) + " 7 " + f(-119 + y) + "Q0 " + f(-111.500 + y) + "-7.500 " + f(-119 + y) + "Z";
      var tilt = lean * .55 + mix(8, -5, up) + o.nod, nk = T([.5, -118 + y]);
      var lk = o.look, br = up * .5 + o.glad * .5, bow = mix(3, -.8, up);
      var face = [
        p(HAIR, "M2-34.500C-14-35-23-25-22.500-9C-22.300 0-23 6-24.500 11.500C-18 16.500-8 16.500-3 12.500L10 10C14 13.500 19 13 22 10C20.500 4 21-2 21-9C21.500-24 16-34 2-34.500Z"),
        p(S[0], "M-15-12C-15.500-25-5-31 4-30.500C14.500-30 19.300-22 19-10C19-5 18.600-2 17.800 1.500C16.600 8 12.500 14.600 6.500 16.200C0 17.200-7.500 13-11.500 7C-14 2.500-15-5-15-12Z"),
        g(at(0, bow), [e(S[3], -1.500, 3.400, 3.500, 2.500, .5), e(S[3], 14.600, 3.200, 2.300, 2.300, .5),
          e(INK, 1.200 + lk[0], -4.200 + lk[1], 1.850, 2.250), e(INK, 12.300 + lk[0], -4.300 + lk[1], 1.700, 2.250),
          l("#4a3b3a", 1.6, "M" + f(-2.4) + " " + f(mix(-8.4, -10, br)) + "q" + f(3.1) + " " + f(mix(-2.6, -2.2, br)) + " 6.200 " + f(mix(-3, -.4, br)) + "M" + f(9.6) + " " + f(mix(-11.500, -10.500, br)) + "q" + f(3) + " " + f(mix(.3, -1.500, br)) + " 5.200 " + f(mix(2.7, .5, br))),
          l(S[1], 1.3, "M8.400-1.600C9.300 0 9.700 1 9.300 1.700C8.900 2.400 7.700 2.400 6.900 1.900"),
          l(S[2], 1.5, "M" + f(mix(3.8, 2.6, o.glad)) + " " + f(mix(9.2, 6.9, o.glad)) + "q" + f(mix(3.2, 4.6, o.glad)) + " " + f(mix(-1.9, 4.2, o.glad)) + " " + f(mix(6.200, 9, o.glad)) + " " + f(mix(0, -.2, o.glad)))]),
        p(HAIR, "M2-34.500C-14-35-23-25-22.500-9C-22.300-2-22.600 3-23.600 9C-17 9.500-12.500 2-11.500-7C-11.200-10-11-12.500-10.500-14.500C-2-11.600 9-12 17-15.500C17.600-13 17.800-10 17.900-7C18.300-1 19 5 21.200 9C20.800 3 21-3 21-9C21.500-24 16-34 2-34.500Z"),
        l(HAIRL, 1.2, "M-3-24.500L-4.500-15.500M4-25V-15.200M10.500-24.500L11.500-16"),
        l("#f3cf79", 3.1, "M-19.500-19.500C-14.500-29.500-6-33.200 3-33.200C11-33.200 16.500-29.500 19.200-21.500")];
      var head = g(at(nk[0] + mix(1.6, .6, up), nk[1], tilt) + " translate(-3 -16.400) scale(1.080)", face);
      var B = ball(o.ball[0], o.ball[1], o.ball[2]), held = o.held;
      var sleeveN = [p(TOP, N.q.d), l(TOPD, 1.3, seam(N.q, "front", .3, .97))], sleeveF = [p("#95cbba", F.q.d), l(TOPD, 1.3, seam(F.q, "back", .32, .97))];
      return [house, g(null, [e("#c9d1e0", 66, -56.500, 14, 2.700, 1 - ramp(-o.ball[1], 72, 88))]), shoes[0], shoes[1]].concat(legs, [
        g(null, held ? [farHand, g(null, sleeveF)] : [farHand, g(null, sleeveF)]),
        g("rotate(" + f(lean) + " " + H[0] + " " + H[1] + ")", [p(S[1], "M-5.500 " + f(-127 + y) + "H6V" + f(-116 + y) + "C3 " + f(-112.500 + y) + "-3 " + f(-112.500 + y) + "-5.500 " + f(-116 + y) + "Z"), p(TOP, body), l(TOPD, 1.3, "M-17.300-62.500C-8-58 8-58.500 16.300-63"), l("#fff", 2.7, "M-7.800 " + f(-118.500 + y) + "Q0 " + f(-111 + y) + " 7.300 " + f(-118.500 + y))]),
        head, B, g(null, sleeveN), nearHand, bubble(o)]);
    }
    var puff = [e("#fff", 14, -196, 4.2, 4.2), e("#fff", 23, -212, 6.8, 6.8), p("#fff", "M-52 34C-72 34-82 18-76 3C-90-8-84-32-65-34C-62-54-38-62-22-50C-8-66 20-64 29-48C48-56 68-42 66-24C84-18 86 6 71 14C70 32 50 40 36 32C22 44-4 44-14 34C-26 42-42 42-52 34Z", { transform: "translate(48 -286) scale(.92)" })];
    var cloud = [p("#a9b1c0", "M-27 8C-38 8-42-5-33-11C-33-23-18-28-11-20C-5-31 14-29 16-16C28-17 33-1 23 6C21 8 18 8 15 8Z")], rays = "", i;
    for (i = 0; i < 10; i++) rays += "M" + f(cos(i * PI / 5) * 23) + " " + f(sin(i * PI / 5) * 23) + "L" + f(cos(i * PI / 5) * 30) + " " + f(sin(i * PI / 5) * 30);
    function bubble(o) {
      var s = o.sun, c = 1 - ramp(s, .1, .85), k = ramp(s, .15, .9);
      return g(null, puff.concat([g("translate(48 -286) scale(.92)", [
        g(at(-4, -8, o.spin, .72 + .28 * k), [e("#f6c955", 0, 0, 16.5, 16.5), l("#f6c955", 4, rays)], k),
        g(at(ramp(s, 0, .7) * 16, 0), cloud.concat([l("#7fa3cf", 3, "M-20 " + f(15 + o.rain) + "L-23 " + f(22 + o.rain) + "M-4 " + f(15 + o.rain) + "L-7 " + f(22 + o.rain) + "M12 " + f(15 + o.rain) + "L9 " + f(22 + o.rain))]), c)])]));
    }
    var KNEE = { near: [13, -65], far: [28, -67] }, LAP = { near: [18, -83], far: [30, -87] }, STEP = { near: [49, -72], far: [60, -78] };
    var still = { sun: 0, up: 0, glad: 0, lean: 0, nod: 0, near: KNEE.near, far: KNEE.far, nearTurn: 26, farTurn: 22, grip: 0, ball: [66, -70, -14], look: [0, 1.2], held: 0, spin: 0, rain: 0 };
    function pose(x) { var o = {}, k; for (k in still) o[k] = still[k]; for (k in x) o[k] = x[k]; return o; }
    var LOOP = 18, IN = [13, -9.5];
    function when(t) {
      t = t % LOOP;
      var sun = ramp(t, 2.2, 4.4) - ramp(t, 15.4, 17.4), up = ramp(t, 3.5, 5) - ramp(t, 15.8, 17.6), glad = ramp(t, 3.8, 5) - ramp(t, 15.9, 17.3);
      var go = ramp(t, 6.1, 7.1), take = ramp(t, 7.3, 8.5), back = ramp(t, 11.7, 12.9), home = ramp(t, 13.1, 14.2);
      function way(k) { return mix(mix(KNEE[k], STEP[k], go - home), LAP[k], take - back); }
      var near = way("near"), far = way("far"), reach = go - home - (take - back), fly = clamp((t - 9.2) / 1.15, 0, 1), air = fly > 0 && fly < 1;
      var dip = 5 * span(t, 8.75, 9.05, 9.05, 9.25) - 4 * span(t, 9.05, 9.25, 9.3, 9.8) + 5 * span(t, 10.2, 10.45, 10.5, 11.1);
      near = [near[0], near[1] + dip]; far = [far[0], far[1] + dip];
      var held = go > .999 && back < 1 || go > .999 && home <= 0, mid = mix(near, far, .5), rest = [66, -70, -14], b = rest;
      var inHands = [LAP.near[0] * .5 + LAP.far[0] * .5 + IN[0], LAP.near[1] * .5 + LAP.far[1] * .5 + IN[1]], carry = take - back;
      b = mix(rest, [inHands[0], inHands[1], 40], carry); b[1] += dip;
      if (air) b = [inHands[0] + 5 * sin(PI * fly), inHands[1] - 4 * (1 - fly) - 33 * 4 * fly * (1 - fly), 40 + 60 * fly];
      var grip = ramp(t, 6.4, 7.2) - ramp(t, 13, 13.8), high = air ? 4 * fly * (1 - fly) : 0;
      var eye = [mix(0, .5, up), mix(1.2, -.7, up)], onBall = ramp(t, 5.8, 6.6) - ramp(t, 13.2, 14.2), low = [1.9, mix(1.4, mix(.9, -1, high), carry)];
      eye = mix(eye, low, onBall);
      return pose({ sun: sun, up: up, glad: glad, lean: 13 * reach + 2 * carry + .5 * sin(t * 1.4), nod: 6 * onBall * (1 - high) - 3 * high * onBall + 1.4 * sin(t * .9),
        near: near, far: far, nearTurn: mix(26, -26, grip), farTurn: mix(22, -22, grip), grip: grip, ball: b, look: eye, held: held ? 1 : 0, spin: t * 5, rain: 2.4 * sin(t * 3.2) });
    }
    function tell(svg, o, t) {
      t = t % LOOP;
      var k = t < 3.6 || t > 15.4 ? 0 : t < 6 ? 1 : t < 14 ? 2 : 1, w = svg.parentNode.querySelectorAll(".cbt-words span"), i;
      if (svg.__k === k) return;
      svg.__k = k;
      for (i = 0; i < w.length; i++) w[i].className = i === k ? "on" : "";
    }
    return { draw: draw, still: when(8.62), at: when, tell: tell, wrap: function (s) {
      return '<svg class="cbt-girl" data-people="cbt" viewBox="-290 -350 474 388" role="img" aria-label="A girl sits on the front step of a house. In her thought bubble a rain cloud turns into a sun, she smiles and tosses her ball">' + s + "</svg>";
    } };
  })();
  var S = 80, TOE = 46;
  function wrap(v, n) { return ((v % n) + n) % n; }
  function planted(u, a) {
    var c = cos(rad(a)), s = sin(rad(a)), q = a > 0 ? 19 + 10 * Math.min(1, a / TOE) : -9;
    return a ? [u + q - (q * c - 17.6 * s), -(q * s + 17.6 * c), a] : [u, -17.6, 0];
  }
  function foot(X, j) {
    var n = Math.floor(X / S + 1e-9), r, q, a, w, A, B, u, z;
    if (wrap(n - j, 2)) n -= 1;
    u = (n + 0.6) * S; r = X - n * S;
    if (r <= 1.2 * S) { q = r / (2 * S); a = q < 0.09 ? -15 * (1 - q / 0.09) : q < 0.31 ? 0 : TOE * Math.pow((q - 0.31) / 0.29, 1.5); return planted(u, a); }
    w = (r - 1.2 * S) / (0.8 * S); A = planted(u, TOE); B = planted(u + 2 * S, -15); z = mix(w, soft(w), 0.75);
    return [mix(A[0], B[0], z), mix(A[1], B[1], soft(w)) - 5 * sin(PI * w), mix(TOE, -15, soft(w))];
  }
  scenes.hero = (function () {
    var T = SKIN.tan, P = SKIN.pale, DAD = "#e5d2b2", DADD = "#bfa57c", PANT = "#5a6d92", PANTD = "#465778", DRESS = "#57a39a", DRESSD = "#3f8880", TEE = "#fbf6ec", TEED = "#dcd2c0", COAT = "#8b9fcd", COATN = "#94a8d5", COATD = "#667bac", JN = "#5f6f8c", JN2 = "#52617c";
    function turned(who, a, x, y, tip, extra) {
      var v = Math.abs(a) > 64 ? 0 : Math.abs(a) > 24 ? 1 : 2, m = a < 0 ? -1 : 1, s = 1.4 * sin(rad(a));
      return g(at(x + s, y), [].concat(extra ? extra(v, m) : [], [["-side", 0], ["-34", 1], ["-rear", 2]].map(function (q) {
        return art(who + q[0], "scale(" + (q[1] === 2 ? 1 : m) + " 1) rotate(" + f(q[1] === 2 ? 0 : tip * (q[1] ? .5 : 1)) + " 0 16)", v !== q[1]);
      })));
    }
    function dad(o) {
      var sn = [-15, -229], h2 = [-24, -146.5], el_ = joint(sn, h2, 43, 41, 1), sr = [25, -230], er = [47, -204], hr = [62, -193.500];
      var R = limb([sr, er, hr], [20, 17, 13.500]), L = limb([sn, el_, h2], [21, 17, 13.500]), la = deg(Math.atan2(h2[0] - el_[0], h2[1] - el_[1]));
      var ln = limb([[-9, -146], [-12, -78], [-12, -12]], [33, 25, 19], true), lf = limb([[13, -146], [13, -78], [14, -15]], [31, 24, 18], true);
      return [art("walk-shoe2", at(13, -20.5) + " scale(-.78 .92)"), art("walk-shoe", at(-13, -17.6) + " scale(-.78 .92)"), p(PANT, lf.d), p(PANT, ln.d), p(PANT, "M-26-160H28.500V-136C16-124-14-124-26-136Z"), l(PANTD, 1.6, "M4.500-134C5.500-112 3.500-92 1.500-74M-22-79Q-14-83-6-80.500M7-143V-122Q15.500-117 23.500-122.500V-143M-21-19.500Q-12-17-3-19.500"),
        art("tan-grip", at(66, -192.500, 3.600)), p(DAD, R.d), l(DADD, 1.5, seam(R, "back", .22, .97)),
        p(DAD, "M-11-251.500C-20-249.500-29-245-31-230C-32.500-206-31.500-180-30.500-146C-16-139.500 17-140 30-147C31-172 35.500-200 33.500-228C31.500-244 20-249.500 11-252Q0-247-11-251.500Z"), l(DADD, 1.6, "M-30-155.500C-15-149 17-149.500 30-156M4-221C14-219.500 24-220 31-222.500"),
        g(at(h2[0], h2[1], -la), [g("translate(0 2.5) scale(-.94 .94)", [hand(T, HANDS.rest)])]), p(DAD, L.d), l(DADD, 1.6, seam(L, "back", .1, .98)), l(DADD, 1.6, seam(L, "front", .2, .98)),
        turned("dad", o.dad, -2.500, -268, o.dadNod), l(DAD, 7, "M-13-250Q-1-245.500 12-250.500"), l(DADD, 1.4, "M-15-246.500Q-1-241 14-247")];
    }
    function kid(o) {
      var sn = [9.5, -145.500], hl = [44, -131 - 13 * o.lift], e2 = joint(sn, hl, 24, 24, -1), sf = [-13, -146], hf = [-15, -101], ef = joint(sf, hf, 24, 22.500, -1), fa = deg(Math.atan2(hf[0] - ef[0], hf[1] - ef[1]));
      var F = limb([sf, ef, hf], [15, 12, 10]), N = limb([sn, e2, hl], [15.5, 12.5, 10.5]);
      function half(s, m) { return limb([s, mix(s, m, .3), mix(s, m, .66)], [18, 17, 16.5]); }
      var ln = limb([[7, -78], [9, -44], [9, -10]], [17, 14.5, 12], true), lf = limb([[-7, -78], [-8, -44], [-8, -12]], [16, 13.5, 11], true), S1 = half(sn, e2), S2 = half(sf, ef);
      return [art("kid-shoe2", at(-7.500, -14.800) + " scale(.6 .72)"), art("kid-shoe", at(9.500, -12.700) + " scale(.6 .72)"), p("#e4be68", lf.d), p("#f3cf79", ln.d), l("#d9b258", 1.4, "M3-15Q9-13 15-15"),
        p(T[1], F.d), g(at(hf[0], hf[1], -fa, .74), [g("translate(0 1)", [hand(T, HANDS.rest)])]), p("#f1ead9", S2.d),
        p(T[1], "M-7.500-168H7.500V-150C4-146-4-146-7.500-150Z"),
        p(TEE, "M-8-157C-14-155.500-20-154-20.500-145C-19.500-134-17-122-17-100H17C17-122 19.500-134 20-145C19.500-154 14-155.500 8-157Q0-151-8-157Z"), l(TEED, 1.4, "M-8.500-156.500Q0-150 8.500-156.500"),
        l(DRESS, 5, "M-13-152C-10-143-3-136 4-124M5-153.500C2-143-7-136-14.500-124"), p(DRESS, "M-18-129C-9-124.500 9-124.500 18-129C17-118 17-108 18-100C21-86 24-76 26-66C13-60-13-60-26-66C-24-76-21-86-18-100C-17-108-17-118-18-129Z"), l(DRESSD, 1.5, "M-17.500-103C-8-99 8-99 17.500-103M-13-92C-15-82-16-74-17-66M4-92C5-82 6-74 6.500-65.500M-5-97L-6-66"),
        g(at(hl[0] + 1, hl[1] - 4, o.stick), [l("#a9835f", 2.6, "M0 14V-44"), art("pinwheel", at(0, -46, o.wind))]),
        p(T[0], N.d), art("tan-fist", at(hl[0] + 1, hl[1] - 4, 6) + " scale(-.82 .82)"), p(TEE, S1.d), l(TEED, 1.500, seam(S1, "back", .05, .98)), l(TEED, 1.300, seam(S1, "front", .3, .98)),
        turned("kid", o.kid, 1.500, -172, o.kidNod, function (v, m) { return v === 2 ? [] : [art("kid-tail", "scale(" + m + " 1) rotate(" + f(o.kidNod * (v ? .5 : 1)) + " 0 16) translate(" + (v ? "-10 -14" : "-13 -14") + ") rotate(" + f(o.tail) + ")")]; })];
    }
    var Y = 235;
    function spot(x, m) { var b = .182 * (x + 500), z = 1187.2 / b - m * .88, y = 1187.2 / z; return { x: x, y: Y + y, k: y / 1.6 * 1.72 / 290 }; }
    function shade(x, a, b) { return e("#cdd8d7", x, 2, a, b, .9); }
    var CX = 866, FO = 742, EYE = 1.6, M = 290 / 1.72;
    function see(X, z, u, H) { return [CX + FO * X / z, Y + FO * (H - u) / z]; }
    function add(a, b, k) { return a.map(function (v, i) { return v + (k == null ? 1 : k) * b[i]; }); }
    function len(a) { return Math.sqrt(a.reduce(function (n, v) { return n + v * v; }, 0)); }
    function dot(a, b) { return a.reduce(function (n, v, i) { return n + v * b[i]; }, 0); }
    function bend(a, b, U, V, pole) {
      var w = add(b, a, -1), m = Math.min(len(w), (U + V) * .9995), n = w.map(function (v) { return v / (len(w) || 1); }), x = (U * U + m * m - V * V) / (2 * m), q = add(pole, n, -dot(pole, n));
      return add(add(a, n, x), q, Math.sqrt(Math.max(0, U * U - x * x)) / (len(q) || 1));
    }
    function around(P) {
      var q = P.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      function side(L) { var h = []; L.forEach(function (c) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (c[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (c[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(c); }); h.pop(); return h; }
      return line(side(q).concat(side(q.reverse()))) + "Z";
    }
    function blendColor(a, b, t) { var q = "#", i; for (i = 1; i < 7; i += 2) q += ("0" + Math.round(mix(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16)).slice(-2); return q; }
    function curve(K, t) {
      var i = clamp(Math.floor(t), 0, K.length - 2), u = t - i, a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)];
      return b.map(function (v, j) { return .5 * (2 * v + (c[j] - a[j]) * u + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * u * u + (3 * v - a[j] - 3 * c[j] + d[j]) * u * u * u); });
    }
    var UPPER = [[-12.500, 4.500, 4], [-14, 0, 4], [-12.500, -4.500, 4], [2, 5.500, 4], [2, -5.500, 4], [17.500, 6.800, 4], [17.500, -6.800, 4], [26, 4, 4], [26, -4, 4], [28.500, 0, 4], [25, 2.500, 8.500], [25, -2.500, 8.500], [15, 5, 13], [15, -5, 13], [6, 5, 20], [6, -5, 20], [-10, 5, 21], [-10, -5, 21], [-13, 0, 19]];
    var LOOSE = { f: [[[-3.200, 8], [-4.300, 11.500], [-3.400, 14.600]], [[-1, 9], [-1.500, 13.200], [-.6, 16.200]], [[1.600, 9], [1.600, 13], [2, 15.600]], [[3.800, 8], [4.300, 11.400], [3.800, 13.800]]], t: [[-3.400, 2], [-5.800, 6], [-5.200, 10.400]] };
    var FWZ = [-.8787, .4773], RTZ = [.4773, .8787], RAIL0 = (function () { var z = 1187.2 / (.182 * (726 + 500)); return [(726 - CX) * z / FO, z]; })();
    function viewAt(d, m) {
      var X = RAIL0[0] + d / M * FWZ[0] - m * RTZ[0], Z = RAIL0[1] + d / M * FWZ[1] - m * RTZ[1], x = CX + FO * X / Z, k = FO / Z / M, F = FWZ[0] - X / Z * FWZ[1], R = Math.sqrt(1 - F * F);
      return { x: x, y: Y + FO * EYE / Z, k: k, side: RTZ[0] - X / Z * RTZ[1] - R, turn: deg(Math.asin(-F)), pr: function (q) { var w = ramp(q[2], 18, 110), z = Z + (q[0] * mix(FWZ[1], R, w) + q[1] * mix(RTZ[1], -F, w)) / M, s = Z / z; return [s * (q[0] * F + q[1] * R), s * (EYE * M - q[2]) - EYE * M]; } };
    }
    function fwd(a, n) { return [n * cos(rad(a)), n * sin(rad(a)), 0]; }
    function rgt(a, n) { return [-n * sin(rad(a)), n * cos(rad(a)), 0]; }
    function plus() { var o = [0, 0, 0], i; for (i = 0; i < arguments.length; i++) o = add(o, arguments[i]); return o; }
    function round0(Q) { var n = Q.length, d = "", s = mix(Q[n - 1], Q[0], .5); d = "M" + s.map(f).join(" "); Q.forEach(function (v, i) { var w = mix(v, Q[(i + 1) % n], .5); d += "Q" + f(v[0]) + " " + f(v[1]) + " " + f(w[0]) + " " + f(w[1]); }); return d + "Z"; }
    function soft0(Q) { if (Q.length < 4) return "M0 0"; var d = "M" + Q[0].map(f).join(" "), i; for (i = 1; i < Q.length - 1; i++) { var w = i === Q.length - 2 ? Q[i + 1] : mix(Q[i], Q[i + 1], .5); d += "Q" + f(Q[i][0]) + " " + f(Q[i][1]) + " " + f(w[0]) + " " + f(w[1]); } return Q.length === 2 ? d + "L" + Q[1].map(f).join(" ") : d; }
    function tube(j, w, r, flat) {
      var a = j[0], b = j[1], c = j[2], u = add(b, a, -1), v = add(c, b, -1), lu = len(u) || 1, lv = len(v) || 1, sides, cap = [], i; u = u.map(function (x) { return x / lu; }); v = v.map(function (x) { return x / lv; });
      var turn = u[0] * v[1] - u[1] * v[0], cs = dot(u, v);
      sides = [1, -1].map(function (s) {
        function off(p1, d, o) { return [p1[0] - s * d[1] * o / 2, p1[1] + s * d[0] * o / 2]; }
        var A = off(a, u, w[0]), B = off(b, u, w[1]), C = off(b, v, w[1]), D = off(c, v, w[2]), e1 = add(B, A, -1), e2 = add(D, C, -1), x = e1[0] * e2[1] - e1[1] * e2[0], X, P1, Q1, o = [], n1 = len(e1) || 1, n2 = len(e2) || 1;
        X = Math.abs(turn) < .02 ? mix(B, C, .5) : add(A, e1, ((C[0] - A[0]) * e2[1] - (C[1] - A[1]) * e2[0]) / x);
        if (dist(X, b) > w[1] * 1.2) X = mix(b, X, w[1] * 1.2 / dist(X, b));
        var out = turn * s < 0, r1 = Math.min(r, n1 * .45), r2 = Math.min(r, n2 * .45);
        P1 = out ? add(B, e1, -r1 / n1) : add(X, e1, -r1 / n1); Q1 = out ? add(C, e2, r2 / n2) : add(X, e2, r2 / n2);
        for (i = 0; i <= 8; i++) o.push(mix(A, P1, i / 8));
        for (i = 1; i < 8; i++) { var t = i / 8; o.push(mix(mix(P1, X, t), mix(X, Q1, t), t)); }
        for (i = 0; i <= 8; i++) o.push(mix(Q1, D, i / 8));
        return o;
      });
      for (i = 1; i < 8 && !flat; i++) { var g1 = Math.atan2(u[1], u[0]) - PI / 2 - PI * i / 8; cap.push([a[0] + w[0] / 2 * cos(g1), a[1] + w[0] / 2 * sin(g1)]); }
      return { d: line(sides[0].concat(sides[1].slice().reverse(), cap)) + "Z", back: sides[0], front: sides[1] };
    }
    function table(T, y) { var i = 0; if (y <= T[0][0]) return T[0].slice(1); while (i < T.length - 2 && T[i + 1][0] < y) i++; var t = clamp((y - T[i][0]) / (T[i + 1][0] - T[i][0]), 0, 1); return mix(T[i].slice(1), T[i + 1].slice(1), t); }
    var KNIT = [[250, 1, 9, 10.500], [246, .5, 11, 17], [241, 0, 13, 24], [234, -.5, 15.500, 29.500], [224, 0, 17.200, 31.200], [210, .5, 17.500, 30.500], [190, .5, 16.800, 28.800], [170, .5, 17, 28.800], [150, .2, 18.500, 30.200], [136, 0, 20, 31.500], [124, 0, 20.800, 32.300]];
    var SKULL = [[-29, 2, 7, 8], [-26, 2, 11.500, 12.500], [-20, 2, 15, 14.800], [-12, 1.900, 16.100, 15.500], [-6, 1.300, 15.600, 15.300], [0, 2.300, 15.300, 14.800], [5, 3.900, 14.200, 13.500], [9, 5.200, 12.800, 11.800], [13, 6.800, 10, 9.300], [16.500, 8.500, 6.800, 6.200], [18.600, 9.500, 3.400, 3.200]];
    var MANE = [[-33, 2, 2.500, 2.500], [-32.200, 1.800, 7, 7], [-30, 1.300, 11.800, 11.800], [-26, .4, 15.600, 15], [-20, -.3, 18, 16.700], [-13, -.6, 18.500, 17.200], [-5, -.9, 18.100, 17.200], [1, -1.200, 16.800, 16.600], [6, -2.200, 13.800, 14], [9.500, -3, 10.500, 10.500], [11.500, -3.500, 7, 7]];
    var LINE = [[-23, 0], [-20.500, 24], [-18, 44], [-14, 56], [-10, 65], [-6, 77], [-2.500, 95], [1, 112], [5, 122], [8, 134], [10.300, 150], [11.500, 180]];
    function head3(V, o, base) {
      var b = rad(o.look - V.turn), sF = sin(b), sR = cos(b), vF = -cos(b), vR = sin(b), n = [], P = SKIN.pale, HAIR = "#e3bd78", LOCK = "#c99f58", nod = rad(o.nod || 0);
      function put(q) {
        var fw = q[0] * cos(nod) - q[2] * sin(nod), y = q[2] * cos(nod) + q[0] * sin(nod), v = V.pr(plus(base, fwd(o.look, fw), rgt(o.look, q[1]), [0, 0, -y])); return v; }
      function on(T, a, y) { var s = table(T, y), c = rad(a); return [s[0] + s[1] * cos(c), s[2] * sin(c), y]; }
      function seen(T, a, y) { var s = table(T, y), c = rad(a), u = cos(c) / s[1], w = sin(c) / s[2]; return (u * vF + w * vR) / Math.sqrt(u * u + w * w); }
      function edge(T, y, side) { var s = table(T, y), u = side * sF * s[1], w = side * sR * s[2]; return deg(Math.atan2(w, u)); }
      function rows(a, z, k) { var o = []; for (var y = a; y < z; y += k) o.push(y); o.push(z); return o; }
      function shell(T, a, z, k) { var L = [], R = []; rows(a, z, k).forEach(function (y) { L.push(put(on(T, edge(T, y, -1), y))); R.push(put(on(T, edge(T, y, 1), y))); }); return L.concat(R.reverse()); }
      function ear(s) { var c = put([-2.600, s * 15.600, .2]), w = Math.sqrt(Math.pow(3.800 * sF, 2) + Math.pow(1.900 * sR, 2)), m = sF < 0 ? -1 : 1;
        return g(at(c[0], c[1]), [e(P[0], 0, 0, w, 5.300), l(P[1], 1.100, "M" + f(-1.400 * m * w / 3.800) + "-2.400C" + f(.8 * m * w / 3.800) + "-3.400 " + f(2.200 * m * w / 3.800) + "-1.600 " + f(m * w / 3.800) + "-.2C0-.1 " + f(.6 * m * w / 3.800) + " 1.800 " + f(-.8 * m * w / 3.800) + " 2.400", { opacity: f(ramp(s * vR, .2, .45)) })]); }
      function bun() { var B0 = [-14, 0, -32], R0 = 11, c = put(B0), B = "#dcb46f";
        function arc(y, up, w, m) { var L = []; for (var a = -w; a <= w; a += 8) { var z = y + up * (1 - Math.pow(a / w, 2)), h = Math.sqrt(R0 * R0 - z * z), d = [-h * cos(rad(a)) * (m || 1), h * sin(rad(a))]; if (d[0] * vF + d[1] * vR > 1.500) L.push(put([B0[0] + d[0], d[1], B0[2] + z])); } return soft0(L); }
        return g(null, [e(B, c[0], c[1], R0, R0 * .96), l(LOCK, 1.200, arc(-2.500, -2.800, 64)), l(LOCK, 1.200, arc(3, 2.600, 56)), l(LOCK, 1.200, arc(-3.600, -2.600, 64, -1))]); }
      function lock(T0) { var L = []; for (var i = 0; i <= 14; i++) { var v = mix(T0[0], T0[1], i / 14), y = v[1] - T0[2] * sin(PI * i / 14); if (seen(MANE, v[0], y) > .3) L.push(put(on(MANE, v[0], y)).map(function (x, j) { return x; })); } return l(LOCK, 1.200, soft0(L)); }
      function tress(s) {
        var A = [], B1 = []; for (var i = 0; i <= 12; i++) { var t = i / 12, y = mix(-13, 12, t), a = s * (mix(77, 81, t) - 11 * t * t), v = table(SKULL, y), c = rad(a), k = mix(1, 1.050, t), vis = ramp(seen(SKULL, a, y), -.02, .22);
          var w = put([v[0] + v[1] * k * cos(c), v[2] * k * sin(c), y]), o1 = mix(3.100, .5, Math.pow(t, 1.300)) * vis * ramp(t, -.120, .420); A.push([w[0] - o1, w[1]]); B1.push([w[0] + o1, w[1]]); }
        return p(HAIR, round0(A.concat(B1.reverse()))); }
      function mane(s) {
        var L = [], R = [];
        rows(-33, 11.300, 1.700).forEach(function (y) {
          var a0 = table(LINE, y)[0], c = [], x = [edge(MANE, y, -1), edge(MANE, y, 1)];
          [a0, 180].forEach(function (a) { if (seen(MANE, s * a, y) > -.001) c.push(s * a); });
          x.forEach(function (a) { if (a * s >= a0 - .01 || Math.abs(Math.abs(a) - 180) < .01) c.push(a); });
          if (!c.length) return;
          c = c.map(function (a) { return put(on(MANE, a, y)); }).sort(function (a, b) { return a[0] - b[0]; }); L.push(c[0]); R.push(c[c.length - 1]);
        });
        return p(HAIR, L.length > 1 ? round0(L.concat(R.reverse())) : "M0 0", { stroke: HAIR, "stroke-width": .8, "stroke-linejoin": "round" });
      }
      var NK = [6, 12, 18, 24, 29].map(function (y) { return y; });
      function neck() { var L = [], R = []; NK.forEach(function (y) { var c = V.pr(plus(base, fwd(o.chest, -3.500 - (y - 6) * .12), [0, 0, -y])); L.push([c[0] - 8.300 - (y > 20 ? 1 : 0), c[1]]); R.push([c[0] + 8.300 + (y > 20 ? 1 : 0), c[1]]); }); return p(P[1], line(L.concat(R.reverse())) + "Z"); }
      function mark(x, y, a, b2, c, al) { var v = put(x), s = Math.max(0, y); return e(c, v[0], v[1], a * Math.max(.42 * ramp(s, .04, .25), s), b2, al == null ? (s > .05 ? 1 : 0) : al * clamp(s * 2, 0, 1)); }
      function strip(R, F) { var L = []; R.forEach(function (r) { var q = F(r), a = deg(Math.asin(clamp(r / table(SKULL, q[1])[2], -1, 1))); if (seen(SKULL, a, q[1]) > .16) L.push(put([q[0], r, q[1]])); }); return soft0(L); }
      function skinF(r, y) { var s = table(SKULL, y); return s[0] + s[1] * Math.sqrt(Math.max(0, 1 - r * r / s[2] / s[2])); }
      var S1 = [], i; for (i = -4; i <= 4; i += 1) S1.push(i);
      function eye(s) { var a = 27 * s; return g(null, [mark([14.900, s * 6.100, -5.200], seen(SKULL, a, -5.200), 1.750, 2.200, INK), l("#b98d4e", 1.500, strip([2.800, 4.500, 6.200, 8, 9.600].map(function (r) { return s * r; }), function (r) { return [skinF(r, -11) - .3, -10.700 - 1.500 * sin(PI * (Math.abs(r) - 2) / 8.500)]; }))]); }
      function nose() { var B0 = put([16.600, 0, -8]), T0 = put([mix(16.800, 21.500, ramp(vF, -.5, -.15)), 0, -1.700]), U0 = put([16.800, 0, 2]), wa = put([16.600, 2.500, .8]), wb = put([16.600, -2.500, .8]), s = vR > 0 ? 1 : -1;
        return g(null, [p(P[0], around([B0, T0, U0, wa, wb]), { stroke: P[0], "stroke-width": 1.600, "stroke-linejoin": "round" }), l(P[1], 1.300, soft0([put([18.600, -s * .4, -4.200]), put([20.800, -s * .6, -1]), put([20.600, -s * .6, 1.400]), put([18.400, s * 1.900, 2.500])]), { opacity: f(ramp(vF, .3, .55)) })]); }
      n.push(bun(), ear(-1), ear(1), p(P[0], round0(shell(SKULL, -29, 18.600, 1.700))),
        g(null, [-1, 1].map(function (s) { return mark([skinF(9.500, 3.600) - .5, s * 9.500, 3.700], seen(SKULL, 42 * s, 3.700), 3.600, 2.600, P[3], .45); })),
        nose(), eye(-1), eye(1), l(P[2], 1.400, strip(S1, function (r) { return [skinF(r, 8), 8.900 - 1.500 * r * r / 16]; }), { opacity: f(ramp(vF, -.25, .05)) }),
        tress(-1), tress(1), mane(-1), mane(1), lock([[40, -20.500], [128, -25], 2]), lock([[-40, -20.500], [-128, -25], 2]), lock([[84, -9], [146, -21], 1.500]), lock([[-84, -9], [-146, -21], 1.500]), lock([[136, 2], [166, -16], 0]), lock([[-136, 2], [-166, -16], 0]),
        g(null, [ear(vR > 0 ? 1 : -1)], f(ramp(Math.abs(vR), .06, .3))), g(null, [bun()], f(1 - ramp(vF, .05, .4))));
      return { neck: neck(), head: g(null, n) };
    }
    var HEEL = [[-13, 5], [-15, 0], [-13, -5], [2, -6], [18, -7.500], [27, -4.500], [30, 0], [27, 4.500], [18, 7.500], [2, 6]];
    var ONRAIL = { f: [[[-3.200, 8], [-3.900, 10.500], [-3.600, 12.500]], [[-1, 9], [-1.200, 11.800], [-1, 13.800]], [[1.600, 9], [1.700, 11.600], [1.800, 13.500]], [[3.800, 8], [4.200, 10.200], [4.100, 12]]], t: [[-3.400, 2], [-5.400, 5], [-5.600, 8]] };
    function her(o) {
      var V = viewAt(o.d, o.m), n = [], P = SKIN.pale, tl = Math.tan(rad(o.lean || 0));
      function lean(u) { return fwd(o.chest, Math.max(0, u - 140) * tl); }
      function mid(u) { var t = clamp((u - 124) / 100, 0, 1); return plus(rgt(o.path, o.sway || 0), lean(u), [0, 0, u + o.hip - 149]); }
      function yaw(u) { return mix(o.hips, o.chest, ramp(u, 135, 215)); }
      function ring(s0, v) { var s = [s0[0], s0[1], s0[2] + (o.stride || 0) * 3 * ramp(-s0[0], -160, -126), s0[3]], a = yaw(s[0]), b = rad(a - V.turn), sF = sin(b), sR = cos(b), vF = -cos(b), vR = sin(b), x = sin(rad(v)), z = cos(rad(v)), F = x * sF + z * vF, R = x * sR + z * vR, h = Math.sqrt(s[2] * s[2] * F * F + s[3] * s[3] * R * R);
        return V.pr(plus(mid(s[0]), fwd(a, s[1] + s[2] * s[2] * F / h), rgt(a, s[3] * s[3] * R / h))); }
      function arc(s, a, b, k) { var L = []; for (var v = a; v <= b + .01; v += k) L.push(ring(s, v)); return L; }
      function side3(s, a) { return sin(rad(a - V.turn)) * s; }
      function leg(j) {
        var F = o.feet[j], s = j ? -1 : 1, tone = ramp(side3(s, o.hips0), -.16, .16), c = cos(rad(F.pitch)), q = sin(rad(F.pitch)), low = 0;
        function foot(v) { var x = v[0] - F.pivot, u = v[2] || 0; return [F.pivot + x * c - u * q, v[1], x * q + u * c]; }
        HEEL.forEach(function (v) { low = Math.min(low, foot(v)[2]); });
        function spot3(v) { var w = foot(v); return plus([F.f, F.r, w[2] - low + F.lift], fwd(F.h, w[0]), rgt(F.h, w[1])); }
        var H = plus(rgt(o.path, o.sway || 0), rgt(o.hips, s * 12), [0, 0, o.hip]), A = spot3([-2, 0, 19]), K = bend(H, A, 67.400, 65, fwd(mix(o.hips, F.h, .5), 1));
        if (o.test) o.test.push(Math.sqrt(dot(add(A, H, -1), add(A, H, -1))) / 132.400);
        var slip = V.side * F.r;
        function put(v) { return add(V.pr(spot3(v)), [slip, 0]); }
        if (o.marks) { var mk = put([F.pivot, 0, 0]); o.marks[j] = [V.x + V.k * mk[0], V.y + V.k * mk[1], F.stands ? F.pivot : 0]; }
        var bottom = HEEL.map(function (v) { return put([v[0], v[1], 0]); }), rim = bottom.concat(HEEL.map(function (v) { return put([v[0], v[1], 3.600]); })), area = 0; bottom.forEach(function (v, i) { var w = bottom[(i + 1) % bottom.length]; area += v[0] * w[1] - w[0] * v[1]; });
        var under = area < -4, up1 = blendColor("#7e5a3f", "#8a6347", tone), up2 = p(up1, around(UPPER.map(function (v) { return put(v); })), { stroke: up1, "stroke-width": 2.400, "stroke-linejoin": "round" }), sole = p("#e8dccd", around(rim), { stroke: "#e8dccd", "stroke-width": 1.400, "stroke-linejoin": "round" });
        var back = around([[-13.500, 4.200, 5], [-13.500, -4.200, 5], [-13, 4.300, 18.500], [-13, -4.300, 18.500]].map(function (v) { return put(v); })), toe = rad(F.h - V.turn), lace = l("#5a3d29", 1.300, line([[13, -4, 15], [14, 0, 15.500], [13, 4, 15]].map(function (v) { return put(v); })) + line([[8.500, -4, 18.500], [9.500, 0, 19], [8.500, 4, 18.500]].map(function (v) { return put(v); })), { opacity: f(ramp(-cos(toe), -.25, .1)) });
        return g(null, [g(null, [sole], under ? 0 : 1), up2, g(null, [sole, p("#cdb79c", round0(HEEL.map(function (v) { return put([v[0] * .86 + 1, v[1] * .74, 0]); }))), l("#e8dccd", 1.400, line([put([-1, -5, 0]), put([-1, 5, 0])]))], under ? 1 : 0), p(blendColor("#704e37", "#7c583e", tone), back, { opacity: f(ramp(cos(toe), .2, .5)) }), lace, p(blendColor(JN2, JN, tone), tube([mix(H, K, .33), K, A].map(function (v, i) { return add(V.pr(v), [slip * i / 2, 0]); }), [31.500, 25.500, 18.500], 9, true).d)]);
      }
      function arm(j) {
        var s = j ? -1 : 1, t = rad(o.arms[j]), b = t + rad(14 + .5 * Math.max(0, o.arms[j])), g1 = o.hands[j], face = side3(s, o.chest0), wide = 7 * (1 - ramp(Math.abs(face), .15, .6)) * (1 - g1);
        var S = plus(mid(222), fwd(o.chest, -.5), rgt(o.chest, s * 20.500)), E = plus(S, fwd(o.chest, 45 * sin(t)), rgt(o.chest, s * (8 + wide * .6)), [0, 0, -44.300 * cos(t)]), W = plus(E, fwd(o.chest, 41 * sin(b)), rgt(o.chest, s * (1.500 + wide * .4)), [0, 0, -41 * cos(b)]);
        if (g1 > 0) {
          W = mix(W, [HOME - o.d + (j ? 38 : -24), M * o.m - 9, 199], g1); W[2] += 30 * g1 * (1 - g1); E = bend(S, W, 45.200, 41.200, plus(rgt(o.chest, s * .45), fwd(o.chest, -.35), [0, 0, -1])); }
        var q = [S, E, W].map(V.pr), L = tube(q, [20.500, 17.800, 14.400], 11), a = deg(Math.atan2(q[2][0] - q[1][0], q[2][1] - q[1][1])), sF = sin(rad(o.chest0 - V.turn)), sc = mix(clamp(dist(q[1], q[2]) / 41, .72, 1), .84, g1), m = L.back.length - 1, from = mix(.6, .34, ramp(face, -.2, .3)), left = q[0][0] < 0, inner = f(ramp(Math.abs(face), .03, .28));
        var paw = hand(P, blend(LOOSE, ONRAIL, ramp(g1, .45, .95))); paw.c.slice(-2).forEach(function (v) { v.a.opacity = f(ramp(Math.abs(sF), .03, .25)); });
        return g(null, [g(at(q[2][0], q[2][1], mix(-a, -82, ramp(g1, .3, .95))), [g("translate(0 -.5) scale(" + (sF < 0 ? .9 : -.9) + " " + f(.9 * sc) + ")", [paw])]),
          p(COAT, L.d), l(COATD, 1.300, seam(L, "back", from, .95), { opacity: left ? 1 : inner }), l(COATD, 1.300, seam(L, "front", from, mix(.95, .5, ramp(g1, .1, .5))), { opacity: left ? inner : 1 }), l(COATD, 1.300, "M" + mix(L.back[m - 1], L.front[m - 1], .05).map(f).join(" ") + "Q" + add(mix(L.back[m - 1], L.front[m - 1], .5), add(q[2], q[1], -1), .05).map(f).join(" ") + " " + mix(L.back[m - 1], L.front[m - 1], .95).map(f).join(" "))]);
      }
      var near = side3(1, o.hips0) > 0 ? 0 : 1, nearArm = side3(1, o.chest0) > 0 ? 0 : 1, bottom = KNIT[KNIT.length - 1], hemS = [134, 0, 20, 32], cb = rad(o.chest - V.turn), base = plus(mid(249), fwd(o.look, 2.500), lean(262), lean(249).map(function (v) { return -v; }), [0, 0, 18.500]);
      var body = KNIT.map(function (s) { return ring(s, -90); }).concat(arc(bottom, -90, 90, 15), KNIT.slice().reverse().map(function (s) { return ring(s, 90); }));
      function down(sgn, u0) { return soft0(KNIT.filter(function (s) { return s[0] < u0; }).map(function (s) { var a = yaw(s[0]); return V.pr(plus(mid(s[0]), fwd(a, s[1] + sgn * (s[2] - .3)))); })); }
      var hd = head3(V, o, base);
      n.push(shade(0, 40, 6), arm(1 - nearArm), leg(1 - near), leg(near), hd.neck, p(COAT, round0(body)), l(COATD, 1.500, soft0(arc(hemS, -88, 88, 11))), l(COATD, 1.400, down(-1, 240), { opacity: f(ramp(cos(cb), .1, .4)) }));
      n.push(hd.head, l("#f7f3ea", 6.500, soft0(arc([248, 1, 8.500, 9.500], -90, 90, 15))), arm(nearArm));
      return el("g", { "class": "walker", transform: at(V.x, V.y, 0, V.k), display: o.gone ? "none" : "inline" }, n);
    }
    var HOME = -58, PACE = 80, BEAT = .58, REST = 11.500, GAP = 2.200;
    var OUTP = { "-1": [8, .44, 84], 0: [-8, .44, 94, 58], 1: [30, .565, 24, 8], 2: [92, .584, 4, 0] }, OUTB = [[0, .44], [-3, .447], [11, .487], [31, .54], [61, .582], [94, .605], [131, .617], [170, .62], [210, .62], [250, .62], [290, .62]];
    var INP = { 0: [8, .44, 84], "-1": [-8, .44, 94], "-2": [34, .53, 142, 112], "-3": [100, .655, 177, 150] }, INB = [[298, .62], [258, .62], [218, .62], [178, .62], [139, .617], [101, .608], [67, .585], [36, .54], [14, .49], [2, .448], [0, .44]];
    function print(back, i) { return back ? INP[i] || [178 + PACE * (-4 - i), i % 2 ? .656 : .584, 180] : OUTP[i] || [PACE * i - 70, i % 2 ? .656 : .584, 0]; }
    function bodyAt(back, q) { return back ? q < -4.500 ? [178 + PACE * (-3.500 - q), .62] : curve(INB, (q + 5) * 2) : q > 4 ? [PACE * q - 110, .62] : curve(OUTB, q * 2); }
    function gait(back, q, j) {
      var odd = back ? 1 - j : j, i = Math.floor((q - odd) / 2) * 2 + odd, first = back ? -1e9 : odd ? -1 : 0, last = back ? odd ? -1 : 0 : 1e9; i = clamp(i, first, last);
      var A = print(back, i), B = i < last ? print(back, i + 2) : A, r = i < last ? q - i : Math.min(q - i, .4), prev = i > first ? print(back, i - 2) : A;
      function far(a, b) { return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow((a[1] - b[1]) * M, 2)); }
      function xy(a) { return [a[0], -a[1] * M]; }
      function toe(a, h) { var v = xy(a), c = rad(a[2]), e1 = rad(h); return [v[0] + 30 * (cos(c) - cos(e1)), v[1] + 30 * (sin(c) - sin(e1))]; }
      var up = clamp(far(A, B) / 160, .32, 1), land = clamp((far(prev, A) - 45) / 110, 0, 1), next = clamp((far(A, B) - 45) / 110, 0, 1), w = clamp((r - 1.12) / .88, 0, 1), h1 = A[3] == null ? A[2] : A[3], o;
      if (w <= 0) {
        var t = clamp((r - .5) / .62, 0, 1), h = mix(A[2], h1, ramp(r, .6, 1.12)), v = toe(A, h);
        return { f: v[0], r: v[1], h: h, pitch: r < .16 ? 17 * land * (1 - ramp(r, 0, .16)) : -46 * up * t * t * (!back && i === -1 ? ramp(q, 0, .13) : 1), pivot: r < .3 ? -13 : 30, lift: 0, stands: 1 };
      }
      var go = w * w * (3 - 2 * w) * .75 + .25 * w, a = toe(A, h1), b = xy(B), side = back && i === -3 ? -.13 : !back && i === 0 ? .04 : 0;
      return { f: mix(a[0], b[0], go), r: mix(a[1], b[1], go) + side * M * sin(PI * go), h: mix(h1, B[2], ramp(w, .05, .85)), pitch: w < .72 ? mix(-46 * up, 2 * next, soft(w / .72)) : mix(2 * next, 17 * next, soft((w - .72) / .28)), pivot: mix(30, -13, soft((w - .1) * 1.2)), lift: 8 * mix(.6, 1, up) * sin(PI * Math.pow(w, .75)), stands: 0 };
    }
    var OUTT = [[0, 0, .9], [.86, 1, 1.35], [1.530, 2, 1.6], [2.140, 3, 1.724]], INT = [[-2.660, -4, 1.724], [-2.080, -3, 1.690], [-1.470, -2, 1.550], [-.780, -1, 1.35], [0, 0, 1]];
    function steps(T, t) {
      var n = T.length - 1, i = 0; if (t <= T[0][0]) return T[0][1] + (T === INT ? (t - T[0][0]) / BEAT : 0); if (t >= T[n][0]) return T[n][1] + (T === OUTT ? (t - T[n][0]) / BEAT : 0);
      while (T[i + 1][0] < t) i++; var a = T[i], b = T[i + 1], h = b[0] - a[0], s = (t - a[0]) / h, s2 = s * s, s3 = s2 * s;
      return (2 * s3 - 3 * s2 + 1) * a[1] + (s3 - 2 * s2 + s) * h * a[2] + (3 * s2 - 2 * s3) * b[1] + (s3 - s2) * h * b[2];
    }
    function walk(back, t) {
      var q = steps(back ? INT : OUTT, t), B = bodyAt(back, q), on = back ? ramp(-q, .8, 2.800) : ramp(q, .6, 2.600), ph = back ? q + 1 : q, c = cos(PI * ph) * on, home = 90, away = back ? 180 : 0;
      function yaw(a, b) { var v = ramp(t, a, b); return back ? mix(away, home, v) : mix(home, away, v); }
      var look = back ? yaw(-2.150, -.550) : yaw(-.600, .700), chest = back ? yaw(-1.900, -.250) : yaw(-.250, 1.050), hips = back ? yaw(-1.700, -.050) : yaw(0, 1.350);
      var o = { d: B[0] + HOME, m: B[1], path: hips, hips0: hips, chest0: chest, hips: hips - 4 * c, chest: chest + 4 * c, look: look, sway: 2 * sin(PI * ph) * on, lean: mix(1.200, 2, on), stride: on, arms: [mix(2, -17 * c, on), mix(2, 17 * c, on)], hands: back ? [0, 0] : [1 - ramp(t, -1, -.15), 1 - ramp(t, -1.200, -.35)] };
      o.feet = [0, 1].map(function (j) { var F = gait(back, q, j); F.f -= B[0]; F.r += B[1] * M; return F; });
      o.hip = hipsAt(back, q); return o;
    }
    var HIPS = {};
    function reach(back, q) {
      var B = bodyAt(back, q), h = 151, yaw = rad(back ? mix(180, 90, ramp(q, -2.200, -.050)) : mix(90, 0, ramp(q, 0, 1.700)));
      [0, 1].forEach(function (j) { var F = gait(back, q, j), a = rad(F.pitch), x0 = -2 - F.pivot, x = F.pivot + x0 * cos(a) - 19 * sin(a), z = x0 * sin(a) + 19 * cos(a), low = 0, s = j ? -12 : 12, e1 = rad(F.h);
        HEEL.forEach(function (v) { low = Math.min(low, (v[0] - F.pivot) * sin(a)); });
        var dx = F.f + x * cos(e1) - B[0] + s * sin(yaw), dy = F.r + x * sin(e1) + B[1] * M - s * cos(yaw); h = Math.min(h, z - low + F.lift + Math.sqrt(Math.max(0, 131.600 * 131.600 - dx * dx - dy * dy))); });
      return h;
    }
    function hipsAt(back, q) {
      var key = back ? "in" : "out", H = HIPS[key], i, j;
      if (!H) { var raw = []; for (i = 0; i <= 400; i++) raw.push(reach(back, back ? -8 + i / 50 : i / 50)); H = HIPS[key] = raw.map(function (v, n) { var s = 0, m = 0; for (j = -7; j <= 7; j++) { var k = 8 - Math.abs(j); s += k * raw[clamp(n + j, 0, 400)]; m += k; } return s / m; }); }
      if (back && q < -6) q = -6 + ((q + 6) % 2); if (!back && q > 6) q = 6 + (q - 6) % 2;
      var t = clamp((back ? q + 8 : q) * 50, 0, 399.999), a = Math.floor(t); return mix(151, mix(H[a], H[a + 1], t - a), ramp(Math.abs(q), 0, .6));
    }
    function rest(u) {
      var o = walk(true, 0), w = span(u, 5.300, 6.500, 8.400, 9.600); o.hands = [ramp(u, 0, 1), ramp(u, .150, 1.150)]; o.look = 90 + 24 * w; o.chest = o.chest0 = 90 + 7 * span(u, 5.500, 6.900, 8.500, 9.900); o.hip += .35 * sin(u * 1.500) * ramp(u, 0, 1) * ramp(REST - 1.200 - u, 0, 1); return o;
    }
    var seenFrom = 0, seenTo = 1733, trip = null;
    function gone(back) {
      var t = 2, V, w; do { t += .1; w = bodyAt(back, steps(back ? INT : OUTT, back ? -t : t)); V = viewAt(w[0] + HOME, w[1]); } while (V.x + 62 * V.k > seenFrom && t < 40); return t; }
    function round(t) {
      if (!trip || !t || t < trip.at) trip = { at: -3.500, out: gone(false), back: gone(true) };
      while (t >= trip.at + REST + trip.out + GAP + trip.back) trip = { at: trip.at + REST + trip.out + GAP + trip.back, out: gone(false), back: gone(true) };
      var u = t - trip.at, o;
      if (u < REST - 1.200) return rest(u);
      u -= REST; if (u < trip.out) return walk(false, u);
      u -= trip.out + GAP; o = walk(true, Math.min(0, Math.max(0, u) - trip.back)); if (u < 0) o.gone = 1; return o;
    }
    var GULLS = [
      { v: 1, T: 33, t0: 11.4, dur: 25, beat: 1.6, glide: [3.1, 5.6], K: [[-90, 130, 74], [120, 92, 78], [330, 74, 84], [540, 96, 92], [760, 100, 90], [960, 72, 84], [1190, 96, 80], [1440, 78, 76], [1640, 62, 72], [1840, 40, 70]] },
      { T: 47, t0: 41, dur: 33, beat: 2, glide: [2.6, 5.2], K: [[1810, 168, 50], [1600, 128, 52], [1390, 136, 56], [1180, 118, 60], [960, 88, 62], [730, 62, 60], [480, 76, 56], [220, 62, 52], [-70, 88, 50]] },
      { T: 58, t0: 9, dur: 44, beat: 2.2, glide: [1.6, 6.4], K: [[1800, 96, 34], [1640, 122, 37], [1470, 150, 42], [1330, 160, 43], [1240, 140, 38], [1290, 112, 33], [1420, 108, 34], [1500, 128, 39], [1400, 146, 43], [1260, 124, 42], [1330, 84, 36], [1540, 70, 34], [1800, 48, 33]] },
      { T: 71, t0: 52, dur: 36, beat: 2.1, glide: [2, 5.6], K: [[-60, 118, 36], [110, 100, 38], [290, 96, 42], [440, 118, 44], [520, 104, 38], [440, 78, 34], [280, 66, 35], [110, 74, 38], [-60, 58, 40]] }
    ];
    function gull(b, t, i) {
      var u = ((t + b.t0) % b.T) / b.dur, n = b.K.length - 1, gone = u >= 1;
      function place(w) { var c = curve(b.K, clamp(w, 0, 1) * n), k = c[2] / 1.35; return [(c[0] - CX) / k, -(c[1] - Y) / k, FO / k, c[0], c[1], k]; }
      u = Math.min(u, 1); var h = .004, A = place(Math.max(0, u - h)), B = place(Math.min(1, u + h)), C = place(u), v = [B[0] - A[0], B[2] - A[2], B[1] - A[1]], sp = len(v) || 1;
      var D = place(Math.max(0, u - 3 * h)), E = place(Math.min(1, u + 3 * h)), h0 = Math.atan2(C[2] - D[2], C[0] - D[0]), h1 = Math.atan2(E[2] - C[2], E[0] - C[0]), dh = Math.atan2(sin(h1 - h0), cos(h1 - h0));
      var bank = clamp(dh * 1.9, -.62, .62) + .07 * sin(t * .8 + i * 2), F = [v[0] / sp, v[1] / sp, clamp(v[2] / sp, -.3, .3)], R = [F[1], -F[0], 0], q = len(R); R = R.map(function (w) { return w / q; });
      var g1 = b.glide[1], c = (t + i * 1.7) % (g1 + b.glide[0]), on = c < g1 ? 0 : ramp(c, g1, g1 + .35) * (1 - ramp(c, g1 + b.glide[0] - .45, g1 + b.glide[0])), ph = 2 * PI * b.beat * (c - g1), S = C[5] * .675, e = clamp((Y - C[4]) / FO, 0, .3) * 1.7 + .12;
      var U = [-sin(bank) * R[0], -sin(bank) * R[1], cos(bank)], Rb = [R[0] * cos(bank), R[1] * cos(bank), sin(bank)], bob = -.05 * sin(ph + .5) * on;
      function P3(f1, s, z) { var w = add(add(F.map(function (x) { return x * f1; }), Rb, s), U, z + bob); return [w[0] * S, (-w[2] + w[1] * e) * S]; }
      function wing(m) {
        var a = rad(mix(13, 6 + 33 * cos(ph), on)), up = clamp(-sin(ph), 0, 1) * 0 + clamp(sin(ph - PI), 0, 1), fold = on * up, b2 = a + rad(mix(-19, -10 + 26 * cos(ph - .95) - 24 * fold, on));
        var y1 = .1 + .43 * cos(a), z1 = .05 + .43 * sin(a), L = .62 * (1 - .2 * fold), y2 = y1 + L * cos(b2), z2 = z1 + L * sin(b2), sw = .1 + .2 * fold;
        function o1(k) { return [mix(y1, y2, k), mix(z1, z2, k)]; }
        var m1 = o1(.42), m2 = o1(.74), inner = [P3(.13, m * .05, .05), P3(.25, m * y1, z1), P3(.03, m * m1[0], m1[1]), P3(-.05, m * y1 * .8, z1 * .8), P3(-.1, m * .05, .04)], outer = [P3(.25, m * y1, z1), P3(.2 - sw * .55, m * m2[0], m2[1]), P3(.03 - sw * .1, m * m2[0], m2[1]), P3(0, m * m1[0], m1[1]), P3(-.05, m * y1 * .85, z1 * .85)], tip = [P3(.2 - sw * .55, m * m2[0], m2[1]), P3(-.02 - sw, m * y2, z2), P3(.03 - sw * .1, m * m2[0], m2[1])];
        function face(Q) { var n1 = 0; Q.forEach(function (c0, j) { var d = Q[(j + 1) % Q.length]; n1 += c0[0] * d[1] - d[0] * c0[1]; }); return n1 * m > 0; }
        function part(Q, top, under) { var col = face(Q) ? top : under; return p(col, line(Q) + "Z", { stroke: col, "stroke-width": f(S * .022), "stroke-linejoin": "round" }); }
        return g(null, [part(inner, "#a3b3bf", "#dbe4e8"), part(outer, "#97a8b5", "#cfdae0"), part(tip, "#3c4853", "#48545f")]);
      }
      var near = Rb[1] < 0 ? 1 : -1, head = P3(.29, 0, .055), bill = P3(.41, 0, .03);
      return el("g", { "class": "gull", transform: at(C[3], C[4]), display: gone ? "none" : "inline" }, [wing(-near), l("#eef3f4", S * .055, line([bill, head])), l("#e9b44c", S * .04, line([P3(.345, 0, .045), bill])),
        p("#f8fafa", around([P3(-.36, .1, .02), P3(-.36, -.1, .02), P3(-.17, 0, .05), P3(-.17, 0, -.03)]), { stroke: "#c5d1d8", "stroke-width": f(S * .018), "stroke-linejoin": "round" }),
        l("#c5d1d8", S * .185, line([P3(-.13, 0, 0), P3(.13, 0, .01)])), l("#f8fafa", S * .15, line([P3(-.13, 0, .005), P3(.13, 0, .015)])), l("#f8fafa", S * .13, line([P3(.1, 0, .02), head])), e2("#2f3a44", P3(.315, near * .045, .07), S * .017), wing(near)]);
    }
    function e2(c, q, r) { return e(c, q[0], q[1], r, r); }

    var OVER = 66.6;
    function afloat(X, z) { var p = see(X, z, 0, OVER); return { X: X, z: z, x: p[0], y: p[1], k: FO / z }; }
    function boat(b) { var c = cos(b.a), s = sin(b.a), o = see(b.X, b.z, 0, OVER); return function (x, r, u) { var q = see(b.X + x * s + r * c, b.z + x * c - r * s, u, OVER); return [q[0] - o[0], q[1] - o[1]]; }; }
    var STROKE = 2.9, DRIVE = .37, WAYS = {}, RIVER = { wide: [1500, 124, .568], phone: [1089, 152, .32] };
    function rush(t) { var c = (t / STROKE) % 1; return 2.6 * (1 + .12 * sin(2 * PI * (c - .2))); }
    function crewWay(phone) {
      var key = phone ? "phone" : "wide", w = WAYS[key]; if (w) return w;
      var R = RIVER[key], h = .05, z = R[1], X = (R[0] - CX) / FO * z, a = Math.atan(R[2]), i, b; w = WAYS[key] = [];
      for (i = 0; i < 6000; i++) { var v = rush(i * h) * h; w.push([X, z]); X += v * sin(a); z += v * cos(a); b = afloat(X, z); if (b.y < Y + .0605 * (b.x + 500)) break; }
      w.a = a; w.T = i * h; return w;
    }
    function crewAt(t, phone) { var W = crewWay(phone), j = clamp(t / .05, 0, W.length - 1.001), n = Math.floor(j), w = mix(W[n], W[n + 1], j - n), b = afloat(w[0], w[1]); b.a = W.a; return b; }
    var TEAM = [["pale", "#3b2b28"], ["deep", "#1f1a1c"], ["tan", "#2b2220"], ["fair", "#c08a4a"], ["light", "#2b2220"], ["pale", "#a8703f"], ["brown", "#1f1a1c"], ["fair", "#3b2b28"]], PIN = [6.300, 4.900, 3.500, 2.100, .7, -.7, -2.100, -3.500];
    function sweepOf(c) { return c < DRIVE ? mix(52, -34, soft(c / DRIVE) * .35 + .65 * c / DRIVE) : mix(-34, 52, soft((c - DRIVE - .04) / (.96 - DRIVE))); }
    function crew(t, phone) {
      var CREW = crewWay(phone).T, b = crewAt(t, phone), c = (t / STROKE) % 1, to = boat(b), k = b.k, n = [], a = rad(sweepOf(c)), wet = c < DRIVE, lift = wet ? 0 : sin(PI * clamp((c - DRIVE) / (1 - DRIVE), 0, 1)), legs = wet ? ramp(c / DRIVE, 0, .72) : 1 - ramp(c, DRIVE + .2, .97), back = wet ? ramp(c / DRIVE, .3, .95) : 1 - ramp(c, DRIVE + .08, DRIVE + .36);
      function lines(q) { return line(q.map(function (w) { return to(w[0], w[1], w[2]); })); }
      function thick(m, least) { return f(Math.max(least, k * m)); }
      function oar(i) {
        var m = i % 2 ? 1 : -1, x = PIN[i], h = m * .82, tip = wet ? -.02 : .06 + .35 * lift;
        function on(d) { return [x + d * sin(a), h + m * d * cos(a), .34 + (tip - .34) * d / 2.65 * (d > 0 ? 1 : .75)]; }
        return [on, g(null, [l("#7a4f2a", thick(.09, .75), lines([on(-1.02), on(2.3)])), l("#cf4a35", thick(wet ? .3 : .2, 1.2), lines([on(2.1), on(2.75)]))])];
      }
      var oars = PIN.map(function (x, i) { return oar(i); });
      function rower(i) {
        var x = PIN[i], m = i % 2 ? 1 : -1, on = oars[i][0], seat = x + mix(.08, .72, legs), lean = rad(mix(-27, 17, back)), S = [seat + .56 * sin(lean), 0, .33 + .56 * cos(lean)], head = [S[0] + .2 * sin(lean) - .03, 0, S[2] + .3], hip = [seat, 0, .36], foot = [x - .42, 0, .24], kn = bend(hip, foot, .46, .46, [0, 0, 1]), sk = SKIN[TEAM[i][0]][0], h1 = on(-.98), h2 = on(-.62), q = to(head[0], 0, head[2]);
        return g(null, [l(sk, thick(.15, .5), lines([hip, kn, foot])), l("#d24b36", thick(.48, 1.5), lines([[hip[0], 0, hip[2] + .1], [S[0], 0, S[2] - .1]])), l(sk, thick(.12, .5), lines([[S[0], -.19, S[2] - .05], m < 0 ? h2 : h1])), l(sk, thick(.12, .5), lines([[S[0], .19, S[2] - .05], m < 0 ? h1 : h2])),
          e(sk, q[0], q[1], Math.max(.7, k * .15), Math.max(.8, k * .18)), l(TEAM[i][1], thick(.2, .6), lines([[head[0] - .02, 0, head[2] + .12], [head[0] + .12, 0, head[2] + .06]]))]);
      }
      [0, 1].forEach(function (ago) {
        var t1 = (Math.floor(t / STROKE - DRIVE) + DRIVE - ago) * STROKE, old = t - t1, q = crewAt(t1, phone), th = boat(q), a1 = rad(-34), A = clamp(1 - old / (STROKE * 1.7), 0, 1) * (t1 > 0 ? 1 : 0), r = (.3 + .2 * old) * q.k, e1 = clamp((q.y - Y) / FO, .1, 1);
        n.push(g(null, PIN.map(function (x, i) { var m = i % 2 ? 1 : -1, w = th(x + 2.5 * sin(a1), m * (.82 + 2.5 * cos(a1)), 0), o1 = e("none", q.x - b.x + w[0], q.y - b.y + w[1], r, r * e1); o1.a.stroke = "#fff"; o1.a["stroke-width"] = f(Math.max(.4, q.k * .09)); return o1; }), A * .9));
      });
      var top = [[-8.4, 0, .24], [-6.4, .2, .27], [-4, .31, .29], [0, .33, .3], [4.6, .31, .3], [7.2, .18, .28], [9.2, 0, .26], [7.2, -.18, .28], [4.6, -.31, .3], [0, -.33, .3], [-4, -.31, .29], [-6.4, -.2, .27]], low = [[-8.2, 0, 0], [-4, .27, 0], [0, .3, 0], [4.6, .27, 0], [8.9, 0, 0], [4.6, -.27, 0], [0, -.3, 0], [-4, -.27, 0]];
      function pts(q) { return q.map(function (w) { return to(w[0], w[1], w[2]); }); }
      n.push(l("#fff", thick(.1, .5), lines([[-8.5, 0, 0], [-15, .35, 0]]), { opacity: .7 }), l("#fff", thick(.08, .4), lines([[-8.5, 0, 0], [-13.5, -.6, 0]]), { opacity: .55 }));
      n.push(p("#2f4f78", around(pts(top.concat(low))), { stroke: "#2f4f78", "stroke-width": thick(.1, .6), "stroke-linejoin": "round" }), p("#e9dfc8", line(pts(top)) + "Z"), p("#24406a", line(pts([[-5.9, .2, .28], [-4, .27, .3], [0, .29, .31], [4.6, .27, .31], [7, .16, .29], [7, -.16, .29], [4.6, -.27, .31], [0, -.29, .31], [-4, -.27, .3], [-5.9, -.2, .28]])) + "Z"));
      PIN.forEach(function (x, i) { n.push(rower(i)); });
      oars.forEach(function (q) { n.push(q[1]); });
      var cx = to(-5.3, 0, 1.22);
      n.push(g(null, [l("#33466a", thick(.18, .6), lines([[-5.35, .05, .32], [-4.95, .08, .56], [-4.62, .08, .3]])), l("#e8c266", thick(.42, 1.2), lines([[-5.38, 0, .42], [-5.36, 0, .84]])), e(SKIN.light[0], cx[0], cx[1], Math.max(.7, k * .15), Math.max(.8, k * .18)), l("#33466a", thick(.17, .6), lines([[-5.44, 0, 1.36], [-5.12, 0, 1.34]]))]));
      return el("g", { "class": "crew", transform: at(b.x, b.y), display: t < 0 || t >= CREW ? "none" : "inline" }, n);
    }

    var LEGS = null, RIG = 28;
    function sloopAt(t, home) {
      if (!LEGS) { LEGS = []; var X = 0, D = 0, h = .1, T = 140; for (var i = 0; i <= T / h; i++) { var tt = i * h, a = tt < 50 ? 104 : tt < 70 ? mix(104, -76, soft((tt - 50) / 20)) : tt < 120 ? -76 : mix(-76, 104, soft((tt - 120) / 20)); LEGS.push([X, D, rad(a)]); X += 1.7 * h * sin(rad(a)); D += 1.7 * h * cos(rad(a)); }
        var n = LEGS.length - 1, ex = LEGS[n][0], ed = LEGS[n][1]; LEGS.forEach(function (w, j) { w[0] -= ex * j / n; w[1] -= ed * j / n; }); }
      var j = (t % 140) / .1, k = Math.floor(j), w = mix(LEGS[k], LEGS[Math.min(k + 1, LEGS.length - 1)], j - k), z = FO * OVER / (home[1] - Y), b = afloat((home[0] - CX) / FO * z + w[0] * home[2], z + w[1] * home[2]);
      b.a = w[2]; return b;
    }
    function sloop(t, home) {
      var b = sloopAt(t, home), to = boat(b), k = b.k, wind = rad(14), r = Math.atan2(sin(wind - b.a), cos(wind - b.a)), swing = -clamp(r * .42, -.7, .7), heel = .05 * clamp(swing * 2, -1, 1) + .01 * sin(t * .7);
      function q(x, s, u) { return to(x, s * cos(heel) + u * sin(heel), u * cos(heel) - s * sin(heel) * .5); }
      function boom(d, u, belly) { return q(4 - d * cos(swing), d * sin(swing) + (belly || 0) * Math.sign(swing || 1) * Math.min(1, Math.abs(swing) * 3), u); }
      var deck = [[-11.6, 2.2, 2.9], [-11.8, 0, 3], [-11.6, -2.2, 2.9], [-4, 3.7, 2.2], [-4, -3.7, 2.2], [3, 3.8, 2.2], [3, -3.8, 2.2], [9, 2, 3], [9, -2, 3], [11.8, 0, 3.7]], low = [[-10.8, 1.4, 0], [-10.8, -1.4, 0], [-3, 3.2, 0], [-3, -3.2, 0], [4, 3, 0], [4, -3, 0], [10.8, 0, 0]];
      function P2(Q) { return Q.map(function (w) { return q(w[0], w[1], w[2]); }); }
      function sail(Q) { return "M" + Q[0].map(f2).join(" ") + Q.slice(1).map(function (w) { return w.length === 2 ? "L" + w.map(f2).join(" ") : "Q" + w.map(f2).join(" "); }).join("") + "Z"; }
      var tack = boom(.4, 4.4), clew = boom(16.5, 5), peak = boom(10.5, 24.5), throat = boom(.4, 18.6), main = sail([tack, boom(8.500, 4, .8).concat(clew), boom(15.200, 14, 1.4).concat(peak), throat]);
      var jh = q(3.8, 0, 21), jt = q(19.5, 0, 5), jc = q(5.6, 5 * sin(swing), 4.8), jib = sail([jt, q(11.200, 1.4 * swing, 12.700).concat(jh), q(6.300, 6 * sin(swing), 12).concat(jc), q(12.500, 2.8 * sin(swing), 4.200).concat(jt)]);
      function down(d) { return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, function (m, x, y) { return x + " " + f2(-y * .55 + 1); }); }
      var near = cos(b.a - PI / 2) > 0;
      return el("g", { "class": "sloop", transform: at(b.x, b.y) }, [p("#fff", down(main), { opacity: .45 }), p("#fff", down(jib), { opacity: .35 }), p("#8a6a55", around(P2(low).concat(P2(deck).map(function (w) { return [w[0], -w[1] * .55 + 1]; }))), { opacity: .28 }), l("#fff", .7, line([to(-11, 0, 0), to(-24, 1, 0)]), { opacity: .7 }),
        l("#6b4630", Math.max(.7, k * .45), line([q(11, 0, 3.4), jt])), p("#8a5a3a", around(P2(low.concat(deck))), { stroke: "#8a5a3a", "stroke-width": .6, "stroke-linejoin": "round" }), l("#f3ead8", Math.max(.6, k * .4), line(P2(near ? [deck[0], deck[3], deck[5], deck[7], deck[9]] : [deck[2], deck[4], deck[6], deck[8], deck[9]]).map(function (w) { return [w[0], w[1] + k * .7]; }))),
        g(null, [[-9.500, "#3f5f86"], [-6.500, "#b0563f"], [6.500, "#3f7f74"]].map(function (m) { return l(m[1], Math.max(.8, k * .5), line([q(m[0], near ? .8 : -.8, 2.400), q(m[0], near ? .8 : -.8, 3.950)])); })),
        l("#6b4630", Math.max(.8, k * .5), line([q(4, 0, 2.4), q(3.8, 0, 21.5)])), l("#6b4630", Math.max(.6, k * .3), line([q(3.8, 0, 20.5), q(3.7, 0, RIG)])), l("#6b4630", .35, line([jt, jh])), p("#fffdf6", jib, { stroke: "#93a9ad", "stroke-width": .5, "stroke-linejoin": "round" }), p("#fffdf6", main, { stroke: "#93a9ad", "stroke-width": .5, "stroke-linejoin": "round" }),
        l("#6b4630", Math.max(.7, k * .4), line([tack, clew])), l("#6b4630", Math.max(.6, k * .35), line([throat, peak]))]);
    }
    function f2(v) { return Math.round(v * 100) / 100; }
    function draw(o) {
      var d = spot(1010, .42), c = spot(862, .4);
      return [art("hero-back"), g(at(o.g[0], 0), [art("glint-1")], o.g[1]), g(at(o.g[2], 0), [art("glint-2")], o.g[3]), g(at(o.g[4], 0), [art("glint-3")], o.g[5]), sloop(o.t, o.phone ? [1136, 313, .2] : [1296, 322, 1]), crew(o.row, o.phone), gull(GULLS[2], o.t, 2), gull(GULLS[3], o.t, 3), gull(GULLS[1], o.t, 1), gull(GULLS[0], o.t, 0), art("hero-deck"), art("hero-rail"),
        her(o.she),
        g(at(c.x, c.y, 0, c.k), [shade(2, 34, 5)].concat(kid(o))),
        g(at(d.x, d.y, 0, d.k), [shade(2, 48, 6.5)].concat(dad(o)))];
    }
    function when(t) {
      var r = t % 17, phone = seenTo < 1300, o = { she: round(t), t: t, row: (t + (phone ? 17 : 16)) % (crewWay(phone).T + 10), phone: phone };
      function turnTo(list) { var a = list[0][1], j; for (j = 1; j < list.length; j++) a = mix(a, list[j][1], ramp(r, list[j][0], list[j][0] + (list[j][2] || .9))); return a; }
      o.kid = turnTo([[0, 82], [14.4, 44, 1], [15.9, 82, 1]]);
      o.dad = turnTo([[0, -82], [3.2, -42, 1.1], [11, -82, 1.1], [14.9, -42, 1], [16, -82, 1]]);
      o.lift = span(r, 5.2, 6.6, 9.2, 10.6);
      o.dadNod = 13 + 5 * (span(r, 1.1, 1.5, 1.5, 1.95) + .7 * span(r, 1.95, 2.3, 2.3, 2.75) + span(r, 12.7, 13.1, 13.1, 13.55) + .7 * span(r, 13.55, 13.9, 13.9, 14.35)) - 11 * (span(r, 3.2, 4, 10.9, 11.8) + span(r, 14.9, 15.6, 16, 16.8));
      o.kidNod = -15 + 13 * span(r, 4.4, 5.4, 9.4, 10.4) - 3 * span(r, 12.8, 13.2, 13.6, 14.2) + 12 * span(r, 14.4, 15.2, 15.9, 16.8);
      o.stick = 15 - 4 * o.lift + 1.2 * sin(t * 1.1);
      o.wind = 18 + 150 * t + 34 * (1 - cos(t * .8)) + 22 * (1 - cos(t * .37));
      o.tail = 3.2 * sin(t * 1.5) + 1.6 * sin(t * 2.6);
      o.g = [7 * sin(t * .5), .5 + .32 * sin(t * .9), 8 * sin(t * .42 + 2), .5 + .32 * sin(t * .8 + 2.1), 7 * sin(t * .47 + 4), .5 + .32 * sin(t * .7 + 4.2)];
      return o;
    }
    return { draw: draw, still: when(0), at: when, her: her, walk: walk, rest: rest, round: round, viewAt: viewAt, see: function (a, b) { seenFrom = a; seenTo = b; }, crewAt: crewAt, crew: crew, sloop: sloop, gull: gull, gulls: GULLS, wrap: function (s) { return '<svg class="hero-scene" data-people="hero" viewBox="0 0 1733 604" role="img" aria-label="A father and his daughter stand at the railing of the Walkway Over the Hudson, high above the river. She holds a pinwheel">' + s + "</svg>"; } };
  })();
  var WOOD = "#d3a877", WOODD = "#b78b5b", FLOOR = "#dfe7e6";
  function box(c, x, y, w, h, r) { return el("rect", { x: x, y: y, width: w, height: h, rx: r || 0, fill: c }); }
  function floor() { return l(FLOOR, 2.4, "M14 1.200H426"); }
  function sitter(o) {
    var s = o.skin, lean = o.lean || 0, H = [0, -86], out = {};
    function T(q) { return turn(q, H, lean); }
    var sn = T([-3, -170]), sf = T([5, -170]);
    function arm(a, h, w, U, V) { var j = joint(a, h, U || 47, V || 43, -1), L = limb([a, j, h], w); return { L: L, a: deg(Math.atan2(h[0] - j[0], h[1] - j[1])) }; }
    var N = arm(sn, o.near, [23, 19, 14.5]), F = arm(sf, o.far, [20, 17, 13.5]);
    function hold(A, h, sh, d, flip) { return g(at(h[0], h[1], d == null ? -A.a : -d, flip ? -1 : 1, 1), [g("translate(0 2.5)", [hand(s, sh || HANDS.rest)])]); }
    var fk = o.farKnee || [60, -88], fa = o.farFoot || [66, -17.6];
    out.far = [hold(F, o.far, o.farHand, o.farDir, o.farFlip), p(o.top2, F.L.d)];
    out.legFar = [g(at(fa[0], fa[1]) + " scale(.92)", [art(o.shoe + "2")]), p(o.legs2, limb([[6, -87], fk, [fa[0] - 1, fa[1] + 4]], [30, 23, 16], true).d)];
    var nk = o.cross ? [60, -106] : [60, -90], na = o.cross ? [90, -46] : o.nearFoot || [56, -17.6], nt = o.cross ? -24 : 0;
    out.legNear = [g(at(na[0], na[1], nt) + " scale(.92)", [art(o.shoe)]), p(o.legs, limb([[1, -88], nk, [na[0] - (o.cross ? 2 : 1), na[1] + 4]], [34, 26, 17], true).d)];
    out.body = [g("rotate(" + f(lean) + " 0 -86)", [p(s[1], "M-7-206L8-200L10-176L-11-176Z"), p(o.top, "M-12-185C-21-182-25-168-25-146C-25-116-26-94-26-76C-12-69 14-69 25-75C27-98 27-120 26-138C27-157 25-173 15-184Q2-177-12-185Z"), l(o.topD, 1.6, "M-25.500-82C-12-75.500 14-75.500 25-81.500"), l(o.collar, 5.5, "M-11-184.500Q2-176.500 14-183")])];
    out.arm = [p(o.top, N.L.d), l(o.topD, 1.5, seam(N.L, "back", .14, .95)), l(o.topD, 1.2, seam(N.L, "front", .35, .95))];
    out.hand = [hold(N, o.near, o.nearHand, o.nearDir, o.nearFlip)];
    var n = T([1.5, -206]);
    out.head = [art(o.head, at(n[0], n[1], lean * .5 + (o.nod || 0)))];
    return out;
  }
  function flip(x, c) { return g("translate(" + x + " 0) scale(-1 1)", c); }
  function chair(c, d) {
    return { back: [l(WOODD, 6, "M-36-60L-46-2M34-60L42-2"), g("rotate(-7 -34 -70)", [box(c, -50, -178, 24, 116, 11)]), box(c, -44, -78, 98, 26, 11), l(d, 1.6, "M-36-54.500H46")], rail: [l(WOOD, 7, "M-46-112C-20-117 20-117 44-113C48-112 48-108 47-104L42-2M-44-112L-40-2")] };
  }
  function stool(c, d) { return [l(WOODD, 6, "M-20-62L-28-2M20-62L28-2"), box(c, -32, -77, 64, 18, 8), l(d, 1.5, "M-24-61.500H24")]; }

  scenes.adults = (function () {
    var A = chair("#b9d9d1", "#93bdb3"), B = chair("#c8d5ee", "#a3b6da");
    function draw(o) {
      var m = sitter({ skin: SKIN.fair, top: "#7f9cc7", topD: "#6381ae", top2: "#718ebb", collar: "#fff", legs: "#8d8478", legs2: "#7e766b", shoe: "sv-brown", head: "sv-man", lean: 6 + o.mLean, nod: o.mNod, near: o.talk, nearHand: HANDS.open, nearDir: o.talkDir, far: [54, -106], farDir: 38, farFoot: [72, -17.6], nearFoot: [50, -17.6] });
      var w = sitter({ skin: SKIN.light, top: "#e3d1b4", topD: "#bda580", top2: "#d7c3a3", collar: "#fff", legs: "#5b6c8c", legs2: "#4e5e7c", shoe: "sv-navy", head: "sv-th1", lean: -3 + o.wLean, nod: 3 + o.wNod, near: [44, -124], nearDir: 52, far: [55, -125], farDir: 48, cross: true, farFoot: [52, -17.6], farKnee: [58, -88] });
      function set(q, c) { return c.back.concat(q.far, q.legFar, q.legNear, q.body, c.rail, q.arm, q.hand, q.head); }
      return [floor(), g("translate(94 0)", set(m, A)), flip(346, set(w, B))];
    }
    var still = { talk: [58, -138], talkDir: 104, mLean: 0, mNod: 2, wLean: 0, wNod: 0 };
    return { draw: draw, still: still, len: 5, at: function (t) {
      var a = span(t, .2, .9, 1.1, 1.7) + .75 * span(t, 1.7, 2.3, 2.5, 3.2);
      return { talk: [58 + 7 * a, -138 - 13 * a], talkDir: 104 + 12 * a, mLean: 1.4 * span(t, .2, 1, 2.6, 3.4), mNod: 2 + 2.5 * a, wLean: 0, wNod: 6 * (span(t, 2, 2.4, 2.4, 2.9) + .8 * span(t, 2.9, 3.3, 3.3, 3.9)) };
    }, wrap: wrapper("adults", "A man in an armchair talks, a therapist in the chair across from him listens") };
  })();

  scenes.teens = (function () {
    function grip(sk, q) {
      var F = [], T = mix([[-1, 4], [-3.500, 9.500], [-2.500, 16]], [[-3, 3], [-8, 7], [-9.500, 12.500]], q);
      mix([[[-3.800, 7], [-4.600, 14], [-4, 21]], [[-1, 8], [-.8, 16], [0, 23]], [[2, 8], [3, 15.500], [4, 22]], [[4.800, 7], [6.400, 13], [7.600, 18]]], [[[-3.800, 7], [-5.600, 13.500], [-5.800, 18.500]], [[-1, 8], [-1.600, 15.500], [-1.200, 20.500]], [[2, 8], [2.800, 15], [3.600, 19.500]], [[4.800, 7], [6.600, 12.500], [7.800, 16.500]]], q).forEach(function (v) { F.push(l(sk[1], 4.900, line(v)), l(sk[0], 4, line(v))); });
      return { back: F, front: [p(sk[0], "M-4.600-4C-6-.5-6.400 5-5.200 9C-2 11.500 3 11.500 6.200 9C7 5 6 0 4.600-4Z"), l(sk[1], 5.200, line(T)), l(sk[0], 4.300, line(T))] };
    }
    function block(c, d, x, y, r) { return g(at(x, y, r), [box(c, -10, -10, 20, 20, 2.5), l(d, 1.2, "M-6 4.500H3M-3-3.500H6")]); }
    function draw(o) {
      var K = .87, b = sitter({ skin: SKIN.brown, top: "#f0cf80", topD: "#d3ad55", top2: "#e5c270", collar: "#fff", legs: "#6f8db8", legs2: "#6381ad", shoe: "sv-coral", head: "sv-boy", lean: 7 + o.bLean, nod: -9 + o.bNod, near: o.hand, far: [66, -138], farDir: 84, farFoot: [58, -17.6], nearFoot: [44, -17.6] });
      var w = sitter({ skin: SKIN.pale, top: "#93c4b9", topD: "#6fa598", top2: "#84b6ab", collar: "#fff", legs: "#7a7f93", legs2: "#6c7186", shoe: "sv-brown", head: "sv-th2", lean: 5 + o.wLean, nod: 9 + o.wNod, near: [60, -122], nearDir: 86, far: [74, -123], farDir: 86, farFoot: [58, -17.6], nearFoot: [44, -17.6] });
      var tx = 179, G = grip(SKIN.brown, o.open);
      return [floor(), g("translate(84 0) scale(" + K + ")", stool("#c8d5ee", "#a3b6da").concat(b.legFar, b.legNear, b.body)), flip(366, stool("#c8d5ee", "#a3b6da").concat(w.legFar, w.legNear, w.body)),
        l(WOODD, 6.500, "M176-104V-2.500M284-104V-2.500"), box(WOOD, 128, -115, 194, 9, 4), l(WOODD, 1.5, "M133-107H317"),
        g("translate(84 0) scale(" + K + ")", b.far), flip(366, w.far),
        block("#e58b73", "#cb7059", tx, -125, 0), block("#f3d58f", "#d3ad55", tx + 1.5, -145, 0), block("#a9d3c6", "#80b3a3", 222, -125, 0), block("#e6c79f", "#c9a271", 247, -125, 0),
g("translate(84 0) scale(" + K + ") " + at(o.hand[0], o.hand[1], -o.handDir), [g("translate(0 4.500) scale(1.060)", G.back)]),
        block("#a7c4e8", "#7f9fc9", o.block[0], o.block[1], 0),
        g("translate(84 0) scale(" + K + ") " + at(o.hand[0], o.hand[1], -o.handDir), [g("translate(0 4.500) scale(1.060)", G.front)]), g("translate(84 0) scale(" + K + ")", b.arm.concat(b.head)), flip(366, w.arm.concat(w.hand, w.head))];
    }
    var still = { hand: [87.600, -211], handDir: 50, block: [179, -168], open: 0, bLean: 0, bNod: 0, wLean: 0, wNod: 0 };
    return { draw: draw, still: still, len: 6.2, at: function (t) {
      var d = span(t, .3, 1, 4.9, 5.6), u = span(t, 1.35, 2.2, 3.5, 4.4);
      return { hand: [87.600 - 11 * u, -211 + 3 * d / .87 - 9 * u], handDir: 50 + 26 * u, block: [179, -168 + 3 * d], open: span(t, 1.05, 1.4, 4.35, 4.7), bLean: -1.5 * u, bNod: 2 * d - 2 * u, wLean: 0, wNod: 6 * (span(t, 2.1, 2.5, 2.5, 3) + .7 * span(t, 3, 3.35, 3.35, 3.9)) };
    }, wrap: wrapper("teens", "A boy puts a wooden block on a small tower while a therapist watches") };
  })();

  var WAVE = { f: [[[-3.6, 8], [-5.6, 13.5], [-7, 18]], [[-1, 9], [-1.800, 15.5], [-2.2, 20.5]], [[1.9, 9], [2.6, 15.2], [3, 19.8]], [[4.6, 8], [6.8, 12.4], [8.2, 16.2]]], t: [[-3.8, 2], [-8.6, 5], [-12, 8.6]] };
  scenes.online = (function () {
    function draw(o) {
      var w = sitter({ skin: SKIN.pale, top: "#a9a3cf", topD: "#8a83b6", top2: "#9b95c4", collar: "#fff", legs: "#5f6f8c", legs2: "#52617c", shoe: "sv-navy", head: "sv-woman", lean: 3 + o.wLean, nod: 3 + o.wNod, near: [55 + o.reach, -170], nearHand: WAVE, nearDir: 170 + o.wave, nearFlip: 1, far: [47, -108], farDir: 58, farFoot: [66, -17.6], nearFoot: [50, -17.6] });
      var scr = "matrix(.53 0 -.25 1 279.600 -139)";
      return [floor(), g("translate(104 0)", [l(WOODD, 6, "M-28-76L-34-2M26-76L32-2M-30-80L-42-168"), box("#c8d5ee", -36, -80, 70, 10, 5), g("rotate(-7 -34 -80)", [box("#c8d5ee", -42, -172, 12, 60, 6)])].concat(w.legFar, w.legNear, w.far, w.body)),
        l(WOODD, 6.500, "M209-122V-2.500M397-122V-2.500"), box(WOOD, 152, -133, 262, 9, 4), l(WOODD, 1.5, "M158-125H408"),
        box("#aebac6", 218, -138.500, 107, 5.500, 2.700), l("#dfe5ea", 1.300, "M221-137.200H322"), l("#8b98a5", 1.100, "M226-138.900H271", { "stroke-dasharray": "2.600 1.400", "stroke-linecap": "butt" }),
        p("#4b5765", "M281-139H326.800L343.300-205H297.500Z", { stroke: "#4b5765", "stroke-width": 2, "stroke-linejoin": "round" }), l("#3f4a57", 4, "M283-139.300H321"),
        g(scr, [box("#5f6c7b", -3, -66, 86, 66, 5), box("#e3f1ee", 2, -62, 76, 57, 2.5),
          el("svg", { x: 1, y: -62, width: 78, height: 57, viewBox: "0 0 78 57" }, [p("#cfe6e1", "M58 6H74V24H58Z"), p("#fff", "M65 6H67V24H65ZM58 14H74V16H58Z"),
            p("#fbf6ec", "M8 60C8 47 20 43.500 29 42Q36 46.500 43 42C53 43.500 63 47 63 60Z"), p("#623c26", "M30 35H42V43Q36 46.500 30 43Z"),
            g(at(36, 26, o.thNod, -.92, .7), [art("sv-screen")]),
            p("#efe7d6", limb([[60, 60], [65 + o.thHand, 49]], [11, 9]).d), g(at(65 + o.thHand, 49, 180 + o.thWave, .84, .64), [hand(SKIN.deep, WAVE)])])]),
        p("#e58b73", "M176-152H192L190.500-133H177.500Z"), l("#e58b73", 3, "M192-148.500C198-149 198-139 191.500-139"),
        p("#7fb08f", "M392-152C382-158 378-172 383-181C389-177 393-168 393-160C392-172 395-184 402-190C407-181 404-168 398-158C403-166 410-169 415-168C414-158 407-153 399-151Z"), l("#659a78", 1.3, "M386-174Q391-162 394-153M401-184Q398-168 396-153"), p("#c8d5ee", "M384-154H408L404-133H388Z"),
        g("translate(104 0)", w.arm.concat(w.hand, w.head))];
    }
    var still = { wLean: 0, wNod: 0, wave: 0, reach: 0, thNod: 0, thWave: -14, thHand: 0 };
    return { draw: draw, still: still, len: 5, at: function (t) {
      var a = span(t, .2, .7, 2, 2.6), b = span(t, 1.6, 2.1, 3.5, 4.1), x = sin(2 * PI * 1.35 * (t - .2)), y = sin(2 * PI * 1.35 * (t - 1.6));
      return { wLean: 0, wNod: 3 * span(t, 2.4, 2.9, 3.3, 3.9), wave: 15 * a * x, reach: 2.4 * a * x, thNod: -4 * span(t, 1.7, 2.1, 2.5, 3), thWave: -14 + 15 * b * y, thHand: 1.6 * b * y };
    }, wrap: wrapper("online", "A woman at home waves at her laptop, the therapist on the screen waves back") };
  })();

  scenes.team = (function () {
    var POINT = { f: [[[-3.6, 8], [-4.4, 14.5], [-4.8, 21.5]], [[-1, 9], [-2, 13.4], [-4, 11.5]], [[2, 9], [1.8, 13.4], [-.8, 12.2]], [[4.6, 8], [4.6, 12], [2, 11.6]]], t: [[-3.8, 2], [-7.4, 6.4], [-6.4, 11.4]] };
    var PEN = { f: [[[-3.6, 8], [-5.4, 13], [-4.2, 17.6]], [[-1, 9], [-2, 14.4], [-2.6, 18]], [[2, 9], [2, 13.8], [.2, 16.4]], [[4.6, 8], [5, 12], [3.2, 14.6]]], t: [[-3.8, 2], [-8.2, 7.4], [-6, 14.6]] };
    function cuff(c, d) { return g(null, [p(c, "M-4-8C-7-6.500-7.900-1.500-7.400 2.600Q0 5 7.400 2.600C7.900-1.500 7-6.500 4-8Z"), l(d, 1.300, "M-7.500 2.400Q0 4.800 7.500 2.400"), l(d, 1, "M-7.600-.8Q0 1.500 7.600-.8")]); }
    function person(o) {
      var s = o.skin, sl = [-27, -168], sr = [27, -168];
      function arm(a, h, j) { var L = limb([a, j, h], [21, 18, 14]); return { L: L, a: deg(Math.atan2(h[0] - j[0], h[1] - j[1])), e: j }; }
      var L = arm(sl, o.left, o.le), R = arm(sr, o.right, o.re);
      return { legs: [p(o.top, "M-31-126H31V-97C31-94 29.500-92.500 27-92Q0-88-27-92C-29.500-92.500-31-94-31-97Z")].concat([-14, 14].reduce(function (n, x) { return n.concat([p(o.shoeC, "M" + (x - 9) + "-12C" + (x - 12.5) + "-6 " + (x - 13) + " 0 " + (x - 11.5) + " 2H" + (x + 11.5) + "C" + (x + 13) + " 0 " + (x + 12.5) + "-6 " + (x + 9) + "-12Z"), p("#e8e3da", "M" + (x - 12.4) + "-1.500H" + (x + 12.4) + "V.500C" + (x + 12.4) + " 1.600 " + (x + 11.5) + " 2 " + (x + 10.5) + " 2H" + (x - 10.5) + "C" + (x - 11.5) + " 2 " + (x - 12.4) + " 1.600 " + (x - 12.4) + " .500Z"),
          p(o.legs, "M" + (x - 14) + "-86C" + (x - 14.5) + "-99 " + (x + 14.5) + "-99 " + (x + 14) + "-86C" + (x + 13.5) + "-60 " + (x + 11) + "-30 " + (x + 10) + "-9H" + (x - 10) + "C" + (x - 11) + "-30 " + (x - 13.5) + "-60 " + (x - 14) + "-86Z"), l(o.legsD, 1.4, "M" + (x - 8) + "-80Q" + x + "-75 " + (x + 8) + "-80M" + (x - 9.5) + "-14H" + (x + 9.5))]); }, [])),
        body: [p(s[1], "M-9-198H9V-180C4-175-4-175-9-180Z"), p(o.top, "M-11-187C-21-184.500-36-182-38.500-168C-37-146-32-128-31-100H31C32-128 37-146 38.500-168C36-182 21-184.500 11-187Q0-178-11-187Z"), l(o.collar, 4.5, "M-12-186.500Q0-176.500 12-186.500")].concat(o.over || []),
        arms: [p(o.top, L.L.d), p(o.top, R.L.d), l(o.topD, 1.5, seam(L.L, "front", o.l0 || .2, o.ls || .97)), l(o.topD, 1.5, seam(R.L, "back", .2, o.rs || .97))],
        L: L, R: R, head: [g(at(0, -205, 0) + (o.mirror ? " scale(-1 1)" : "") + " rotate(" + f(o.nod) + ")", [art(o.head)])] };
    }
    function draw(o) {
      var y = -16, A = person({ skin: SKIN.fair, top: "#8fb0a6", topD: "#6d9186", collar: "#fff", legs: "#6f7486", legsD: "#585d70", shoeC: "#7a5a45", head: "sv-old", nod: 17 + o.aNod, left: [12, -121], le: [-34, -122.5], ls: .88, right: [43 + o.point, -132 + o.lift], re: [25 + .5 * o.point, -124], rs: .6 });
      var braid = [0, 1, 2, 3, 4].map(function (i) { return p(i % 2 ? "#3d3132" : "#2f2526", "M" + f(12 - i * .3) + " " + (-188 + i * 8) + "C" + f(21 - i) + " " + (-190 + i * 8) + " " + f(24 - i) + " " + (-180 + i * 8) + " " + f(18 - i * .3) + " " + (-177 + i * 8) + "C" + f(11 + i * .3) + " " + (-176 + i * 8) + " " + f(8 + i * .4) + " " + (-184 + i * 8) + " " + f(12 - i * .3) + " " + (-188 + i * 8) + "Z"); }).concat([l("#57a39a", 3, "M13.800-145.500H19"), p("#2f2526", "M13.500-144.500H19.200C20-139 18.500-135 16-133C14-135.500 12.800-140 13.500-144.500Z")]);
      var B = person({ skin: SKIN.tan, top: "#9bb8dd", topD: "#7595c0", collar: "#fff", legs: "#5b6c8c", legsD: "#475775", shoeC: "#8f6a4d", head: "sv-young", mirror: true, nod: 17 + o.bNod, left: [-26.500 + o.pen[0], -132.500 + o.pen[1]], le: [-41 + .6 * o.pen[0], -124], l0: .07, ls: .27, right: [22, -121], re: [40, -122.5], rs: .5 });
      function put(x, c) { return g("translate(" + x + " " + y + ")", c); }
      function seatBack(x) { return g("translate(" + x + " -4)", [l(WOODD, 6, "M-33-70L-37 2M33-70L37 2"), box("#c8d5ee", -40, -82, 80, 14, 6)]); }
      var wx = 272 - 26.500 + o.pen[0], wy = y - 132.500 + o.pen[1];
      return [floor(), seatBack(162), seatBack(272), g("translate(162 -4)", A.legs), g("translate(272 -4)", B.legs), put(162, A.body), put(272, B.body),
        l(WOODD, 6.500, "M97-119V-2.500M339-119V-2.500"), box(WOOD, 78, -130, 280, 9, 4), l(WOODD, 1.500, "M84-122H352"),
        put(162, A.arms), put(272, B.arms), put(272, braid),
        g("translate(14 0)", [l("#5f80b2", 2.800, "M179-131.300H265"), p("#e3e8ef", "M181-133C190-139 212-141.500 222-135.500C232-141.500 254-139 263-133L262-132H182Z"),
        l("#b9c4d3", .8, "M183-133.700C192-137.500 211-139.300 222-134.300C233-139.300 252-137.500 261-133.700"), l("#fff", 2.200, "M182-134C191-140 212-142.300 222-136.300C232-142.300 253-140 262-134"), l("#9fb0c6", 1.200, "M222-136.500V-131.500")]),
        put(162, [g(at(12, -121, -88, -1, 1), [g("translate(0 1)", [hand(SKIN.fair, HANDS.rest), cuff("#8fb0a6", "#6d9186")])])]), put(272, [g(at(22, -121, 88), [g("translate(0 1)", [hand(SKIN.tan, HANDS.rest), cuff("#9bb8dd", "#7595c0")])])]),
        l("#4f6d94", 2.6, "M" + f(wx + 18) + " " + f(wy + 10) + "L" + f(wx + 1) + " " + f(wy - 14)),
        put(162, [g(at(43 + o.point, -132 + o.lift, -74 + o.pointTurn, .92), [hand(SKIN.fair, POINT), cuff("#8fb0a6", "#6d9186")])]), put(272, [g(at(-26.500 + o.pen[0], -132.500 + o.pen[1], -58, -.92, .92), [hand(SKIN.tan, PEN), cuff("#9bb8dd", "#7595c0")])]), put(162, A.head), put(272, B.head)];
    }
    var still = { aNod: 0, bNod: 0, point: 0, lift: 0, pointTurn: 0, pen: [0, 0] };
    return { draw: draw, still: still, len: 6.4, at: function (t) {
      var a = span(t, .3, 1.6, 1.9, 2.6), w = ramp(t, 2.8, 4.9) - ramp(t, 5.2, 5.9), n = span(t, 2.8, 3, 4.7, 4.9);
      return { aNod: 1.5 * a, bNod: 1.5 * span(t, 2.7, 3.2, 5.2, 5.9), point: 5 * a, lift: -.8 * a, pointTurn: -3 * a, pen: [6.5 * w, 1.4 * n * sin(2 * PI * 2.6 * t) - 2 * span(t, 4.9, 5.2, 5.6, 5.9)] };
    }, wrap: wrapper("team", "Two therapists sit side by side over a notebook, one points at a line, the other writes") };
  })();
  function wrapper(k, words) { return function (s) { return '<svg class="svc-pic" data-people="' + k + '" viewBox="0 -268 440 280" role="img" aria-label="' + words + '">' + s + "</svg>"; }; }
  function start() {
    document.querySelectorAll("svg[data-people]").forEach(function (svg) {
      var s = scenes[svg.getAttribute("data-people")];
      if (!s || !s.see) return;
      function look() { var a = svg.getBoundingClientRect(), b = svg.parentNode.getBoundingClientRect(), k = svg.viewBox.baseVal.width / a.width; s.see((b.left - a.left) * k, (b.right - a.left) * k); }
      look(); addEventListener("resize", look);
      s.draw(s.at(0)).forEach(function (n, i) { patch(svg.children[i], n); });
    });
    if (!window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var row = [];
    document.querySelectorAll("svg[data-people]").forEach(function (svg) {
      var s = scenes[svg.getAttribute("data-people")], from = null, on = false, spent = 0;
      if (!s) return;
      if (s.len) { row.push({ svg: svg, s: s, on: false }); return; }
      function tick(now) {
        if (!on) { from = null; return; }
        if (from == null) from = now;
        spent += Math.min(now - from, 60); from = now;
        var o = s.at(spent / 1000), n = s.draw(o);
        for (var i = 0; i < n.length; i++) patch(svg.children[i], n[i]);
        if (s.tell) s.tell(svg, o, spent / 1000);
        requestAnimationFrame(tick);
      }
      new IntersectionObserver(function (v) { var was = on; on = v[v.length - 1].isIntersecting; if (on && !was) requestAnimationFrame(tick); }, { rootMargin: "60px" }).observe(svg);
    });
    if (row.length) turns(row);
  }
  function turns(row) {
    var who = null, last = -1, t = 0, from = null, awake = false, seen;
    function pass(now) {
      if (from != null) t += Math.min(now - from, 60) / 1000;
      from = now;
      if (who) {
        var over = t >= who.s.len, n = who.s.draw(over ? who.s.still : who.s.at(t));
        for (var i = 0; i < n.length; i++) patch(who.svg.children[i], n[i]);
        if (over) { who = null; t = 0; }
      } else if (t > .8) {
        for (var k = 1; k <= row.length && !who; k++) if (row[(last + k) % row.length].on) who = row[last = (last + k) % row.length];
        t = 0;
        if (!who) { awake = false; from = null; return; }
      }
      requestAnimationFrame(pass);
    }
    seen = new IntersectionObserver(function (v) {
      v.forEach(function (x) { row.forEach(function (q) { if (q.svg === x.target) q.on = x.intersectionRatio >= .6; }); });
      if (!awake && row.some(function (q) { return q.on; })) { awake = true; t = 0; from = null; requestAnimationFrame(pass); }
    }, { threshold: [0, .6] });
    row.forEach(function (q) { seen.observe(q.svg); });
  }
  var api = { start: start, scenes: scenes, art: {}, text: function (n) { return n.map(text).join(""); } };
  return api;
});
