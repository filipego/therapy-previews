(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  var cos = Math.cos, sin = Math.sin, PI = Math.PI, abs = Math.abs, sq = Math.sqrt, TILT = 0.06, FINE = 100;
  function n(v) { return String(Math.round(v * FINE) / FINE); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(v) { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }
  function wrap(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function mix(a, b, t) {
    if (t <= 0) return a; if (t >= 1) return b;
    for (var o = "#", i = 1; i < 7; i += 2) { var p = parseInt(a.substr(i, 2), 16); o += ("0" + Math.round(p + (parseInt(b.substr(i, 2), 16) - p) * t).toString(16)).slice(-2); }
    return o;
  }
  function view(q, x, y, k, lean) {
    var c = cos(q), s = sin(q);
    return { q: q, c: c, s: s, x: x, y: y, k: k, lean: lean || 0,
      at: function (X, Y, Z) { Z -= Y * this.lean; return [x + k * (X * c + Z * s), y + k * (Y + TILT * (Z * c - X * s))]; } };
  }
  function inside(v, X, Y, Z, k, turn, lean) { var p = v.at(X, Y, Z); return view(v.q - (turn || 0), p[0], p[1], v.k * k, lean); }

  function ring0(x, y, a, b) { return "M" + n(x - a) + " " + n(y) + "a" + n(a) + " " + n(b) + " 0 1 1 " + n(2 * a) + " 0a" + n(a) + " " + n(b) + " 0 1 1 " + n(-2 * a) + " 0Z"; }
  function limb(v, P, flat, dy) {
    flat = flat || 1; var w = sq(v.c * v.c + flat * flat * v.s * v.s), d = "", last, one = [], two = [];
    function close() { if (one.length) d += "M" + one.concat(two.reverse()).join("L") + "Z"; one = []; two = []; }
    for (var i = 0; i < P.length; i++) {
      var p = v.at(P[i][0], P[i][1], P[i][2]), r = P[i][3] * v.k, X = p[0] / w, Y = p[1] + (dy || 0);
      d += ring0(p[0], Y, r * w, r);
      if (last) {
        var dx = X - last[0], dy2 = Y - last[1], D = sq(dx * dx + dy2 * dy2), k = (last[2] - r) / (D || 1);
        if (D > 0.05 && abs(k) < 1) {
          var t = Math.atan2(dy2, dx), g = Math.acos(k), a = t + g, b = t - g;
          one.push(n((last[0] + last[2] * cos(b)) * w) + " " + n(last[1] + last[2] * sin(b)), n((X + r * cos(b)) * w) + " " + n(Y + r * sin(b)));
          two.push(n((last[0] + last[2] * cos(a)) * w) + " " + n(last[1] + last[2] * sin(a)), n((X + r * cos(a)) * w) + " " + n(Y + r * sin(a)));
        } else close();
      }
      last = [X, Y, r];
    }
    close();
    return d;
  }
  function poly(L, open) { for (var d = "", i = 0; i < L.length; i++) d += (i ? "L" : "M") + n(L[i][0]) + " " + n(L[i][1]); return d && d + (open ? "" : "Z"); }
  function seen(v, A, B, up, flat) {
    var L = sq((B[0] - A[0]) * (B[0] - A[0]) + (B[1] - A[1]) * (B[1] - A[1])) || 1, ax = (B[0] - A[0]) / L, ay = (B[1] - A[1]) / L, tp = (A[2] - B[2]) / L;
    var a = -v.s * up[0] - TILT * up[1], b = v.c / flat, e = tp * (-v.s * ax - TILT * ay), m = sq(a * a + b * b) || 1e-6;
    return [Math.atan2(b, a), Math.acos(clamp(-e / m, -1, 1))];
  }
  function tubeAt(v, A, B, up, flat, t, b, more) {
    var r = (A[2] + (B[2] - A[2]) * t) * more, x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t;
    return v.at(x + up[0] * r * cos(b), y + up[1] * r * cos(b), r * flat * sin(b));
  }
  function band(v, A, B, up, flat, t0, t1, lo, hi, more, steps) {
    var S = seen(v, A, B, up, flat), l = [], r = [];
    for (var i = 0; i <= steps; i++) {
      var t = t0 + (t1 - t0) * i / steps, a = lo(i / steps), b = hi(i / steps), m = (a + b) / 2, h = (b - a) / 2, d = wrap(S[0] - m), x = Math.max(-h, d - S[1]), y = Math.min(h, d + S[1]);
      if (y <= x) continue;
      l.push(tubeAt(v, A, B, up, flat, t, m + x, more)); r.unshift(tubeAt(v, A, B, up, flat, t, m + y, more));
    }
    if (l.length < 2) return "";
    return poly(l.concat(capRow(v, A, B, up, flat, t1, lo(1), hi(1), more, S, 1), r, capRow(v, A, B, up, flat, t0, lo(0), hi(0), more, S, -1)));
  }
  function capRow(v, A, B, up, flat, t, a, b, more, S, dir) {
    var m = (a + b) / 2, h = (b - a) / 2, d = wrap(S[0] - m), x = Math.max(-h, d - S[1]), y = Math.min(h, d + S[1]), o = [];
    if (y > x) for (var i = 1; i < 6; i++) o.push(tubeAt(v, A, B, up, flat, t, m + (dir > 0 ? x + (y - x) * i / 6 : y - (y - x) * i / 6), more));
    return o;
  }
  function strap(v, A, B, up, flat, t, more) {
    var S = seen(v, A, B, up, flat), o = [];
    if (S[1] <= 0) return "";
    for (var i = 0; i <= 12; i++) o.push(tubeAt(v, A, B, up, flat, t, S[0] - S[1] + 2 * S[1] * i / 12, more));
    return poly(o, true);
  }
  function onBall(az, el) { return [cos(el) * cos(az), sin(el), cos(el) * sin(az)]; }
  function eye(v, flat) { var w = [-v.s, -TILT, v.c / flat], l = sq(w[0] * w[0] + w[1] * w[1] + w[2] * w[2]); return [w[0] / l, w[1] / l, w[2] / l]; }
  function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function ballAt(v, C, u, flat) { return v.at(C[0] + u[0] * C[3], C[1] + u[1] * C[3], C[2] + u[2] * C[3] * flat); }
  function mark(v, C, flat, az, el, a, b) {
    var u = onBall(az, el), w = eye(v, flat), f = dot3(u, w), p; if (f < 0.14) return "";
    p = ballAt(v, C, u, flat); a *= v.k * ease((f - 0.12) * 1.9); return a < 0.12 ? "" : ring0(p[0], p[1], a, b * v.k);
  }
  function spot(v, C, flat, az, el, r, turn) {
    var u = onBall(az, el), w = eye(v, flat), f = dot3(u, w), L = [], i; if (f < 0.1) return "";
    var ta = [-sin(az), 0, cos(az)], te = [-sin(el) * cos(az), cos(el), -sin(el) * sin(az)], m = ease((f - 0.1) * 4), S = [1, 0.86, 1.08, 0.84, 1.1];
    for (i = 0; i < 5; i++) { var g = turn + i * 0.4 * PI, a = r * m * S[i] * cos(g), b = r * m * S[i] * sin(g); L.push(v.at(C[0] + u[0] * C[3] + ta[0] * a + te[0] * b, C[1] + u[1] * C[3] + te[1] * b, (C[2] + u[2] * C[3] + ta[2] * a + te[2] * b) * flat)); }
    return poly(L);
  }
  function curve(P) {
    var o = [], i, j, k; for (i = 0; i < P.length - 1; i++) for (j = 0; j < 4; j++) {
      var a = P[i ? i - 1 : 0], b = P[i], e = P[i + 1], g = P[Math.min(P.length - 1, i + 2)], t = j / 4, x = [];
      for (k = 0; k < 4; k++) x.push(0.5 * (2 * b[k] + (e[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * e[k] - g[k]) * t * t + (3 * b[k] - a[k] - 3 * e[k] + g[k]) * t * t * t)); o.push(x);
    }
    return o.concat([P[P.length - 1]]);
  }
  function trace(v, C, flat, L, closed) {
    var w = eye(v, flat), d = "", on = false, i, u, f, pu, pf, x;
    for (i = 0; i < L.length; i++) {
      u = onBall(L[i][0], L[i][1]); f = dot3(u, w);
      if (i && (f > 0) !== (pf > 0)) { x = pf / (pf - f); x = ballAt(v, C, [pu[0] + (u[0] - pu[0]) * x, pu[1] + (u[1] - pu[1]) * x, pu[2] + (u[2] - pu[2]) * x], flat); d += (on ? "L" : "M") + n(x[0]) + " " + n(x[1]); on = true; }
      if (f > 0) { x = ballAt(v, C, u, flat); d += (on ? "L" : "M") + n(x[0]) + " " + n(x[1]); on = true; } else on = false;
      pu = u; pf = f;
    }
    return d + (closed && d ? "Z" : "");
  }
  function behindFace(v, C, flat, e, edge) {
    var w = eye(v, flat), F = [cos(e), sin(e), 0], U = [sin(e), -cos(e), 0], N = 32, L = [], i, a, r, u;
    function limbAt(t) { return ballAt(v, C, [g1[0] * cos(t) + g2[0] * sin(t), g1[1] * cos(t) + g2[1] * sin(t), g1[2] * cos(t) + g2[2] * sin(t)], flat); }
    function inFace(u) { return Math.acos(clamp(dot3(u, F), -1, 1)) < edge(Math.atan2(u[2], dot3(u, U))); }
    var g1 = [w[2], 0, -w[0]], l = sq(g1[0] * g1[0] + g1[2] * g1[2]) || 1; g1 = [g1[0] / l, 0, g1[2] / l];
    var g2 = [w[1] * g1[2] - w[2] * g1[1], w[2] * g1[0] - w[0] * g1[2], w[0] * g1[1] - w[1] * g1[0]];
    for (i = 0; i < N; i++) { a = i / N * 2 * PI; r = edge(wrap(a)); u = [F[0] * cos(r) + U[0] * cos(a) * sin(r), F[1] * cos(r) + U[1] * cos(a) * sin(r), sin(a) * sin(r)]; L.push([u, dot3(u, w)]); }
    var start = -1, count = 0;
    for (i = 0; i < N; i++) if (L[i][1] > 0) { count++; if (L[(i + N - 1) % N][1] <= 0) start = i; }
    var c = ballAt(v, C, [0, 0, 0], flat), wide = C[3] * v.k * sq(v.c * v.c + flat * flat * v.s * v.s), disk = ring0(c[0], c[1], wide, C[3] * v.k);
    if (!count) return inFace(w) ? "" : disk;
    if (count === N) return disk + poly(L.map(function (p) { return ballAt(v, C, p[0], flat); }));
    function cross(p, q) { var x = p[1] / (p[1] - q[1]), m = [0, 1, 2].map(function (j) { return p[0][j] + (q[0][j] - p[0][j]) * x; }); return Math.atan2(dot3(m, g2), dot3(m, g1)); }
    var o = [], end = start; while (L[(end + 1) % N][1] > 0) end++;
    var t0 = cross(L[(start + N - 1) % N], L[start]), t1 = cross(L[end % N], L[(end + 1) % N]);
    o.push(limbAt(t0)); for (i = start; i <= end; i++) o.push(ballAt(v, C, L[i % N][0], flat));
    var way = wrap(t0 - t1); if (way < 0) way += 2 * PI;                       /* back along the rim, over the hair and never over the face */
    var h = t1 + way / 2; if (inFace([g1[0] * cos(h) + g2[0] * sin(h), g1[1] * cos(h) + g2[1] * sin(h), g1[2] * cos(h) + g2[2] * sin(h)])) way -= 2 * PI;
    for (i = 0; i <= 22; i++) o.push(limbAt(t1 + way * i / 22));
    return poly(o);
  }
  var SKIN = { a: ["#f3d0b4", "#dfae8c", "#c9705c"], c: ["#cf9a72", "#b17d57", "#9b4f42"], d: ["#a06c4b", "#84553a", "#803b34"], e: ["#7d5139", "#643f2c", "#c07a68"], f: ["#f8dcc7", "#e6bb9d", "#cc7563"], g: ["#f4d4b8", "#dcae8a", "#c26a56"] };
  var ORANGE = ["#f7c98e", "#f2b06a"], WHITE = ["#ffffff", "#dbe6e3"], TEAL = ["#8ecabe", "#6fb3a7"], SAND = ["#fbe3c4", "#f0d0a6"], DEEP = ["#4f8f86", "#3f6f69"], INK = "#2c2a2a";
  var RIDER = [
    { skin: "f", hair: "pig", h: ["#d9a863", "#e9c48c"], brow: "#a87c42", top: ORANGE, leg: ["#fbf6ec", "#e9e1d0"], shoe: "#4f8f86" },
    { skin: "e", hair: "short", h: ["#26201e", "#463b37"], brow: "#26201e", top: WHITE, leg: ["#7f9a9c", "#6a8587"], shoe: "#e0964f", wave: 1, lean: 0.36 },
    { skin: "g", hair: "bob", h: ["#2b2524", "#4c4240"], brow: "#2b2524", top: TEAL, leg: ["#fbf6ec", "#e9e1d0"], shoe: "#e0964f" },
    { skin: "c", hair: "curl", h: ["#33241f", "#574139"], brow: "#33241f", top: SAND, leg: ["#4f8f86", "#3f6f69"], shoe: "#ffffff", lean: 0.34 },
    { skin: "a", hair: "short", h: ["#a9623c", "#c5825b"], brow: "#a9623c", top: DEEP, leg: ["#fbf6ec", "#e9e1d0"], shoe: "#e0964f" },
    { skin: "d", hair: "puffs", h: ["#2b2320", "#4c3f3a"], brow: "#2b2320", top: ORANGE, leg: ["#7f9a9c", "#6a8587"], shoe: "#ffffff" }
  ];
  function rad(d) { return d * PI / 180; }
  function elbow(S, W, a, b, hint) {     /* where the elbow is: a and b are the arm lengths, hint the way it points */
    var d = [W[0] - S[0], W[1] - S[1], W[2] - S[2]], L = sq(dot3(d, d)), k = Math.min(L, a + b - 0.5), x = (a * a + k * k - b * b) / (2 * k), h = sq(Math.max(0, a * a - x * x));
    d = d.map(function (p) { return p / L; }); var g = dot3(hint, d), p = hint.map(function (q, i) { return q - d[i] * g; }), m = sq(dot3(p, p)) || 1;
    return [0, 1, 2].map(function (i) { return S[i] + d[i] * x + p[i] / m * h; });
  }
  function P4(p, r) { return [p[0], p[1], p[2], r]; }
  function arm(put, key, v, S, W, hint, o, fist) {
    var E = elbow(S, W, 44, 41, hint), a = P4(S, 11.5), b = P4(E, 9.6), c = P4(W, 7.6), k = SKIN[o.skin];
    put(key + "h", k[0], limb(v, fist));
    put(key + "d", o.top[1], limb(v, [a, b, c], 1, 0.45));
    put(key, o.top[0], limb(v, [a, b, c]));
  }
  function waving(t) { var K = [[0, 4], [0.22, 4], [0.32, -18], [0.43, 14], [0.54, -18], [0.65, 12], [0.76, 4], [1, 4]], x = (t / 4.6) % 1, i = 1; while (K[i][0] < x) i++; return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * ease((x - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); }

  function rider(o, a, t) {              /* a: the view of the animal */
    var parts = {}, k = SKIN[o.skin], lean = o.lean || 0.27, v = inside(a, -10, -14.5, 0, 0.27, 0, lean), still = inside(a, -10, -14.5, 0, 0.27, 0, 0), s = a.c >= 0 ? 1 : -1;
    function into(name) { parts[name] = parts[name] || []; return function (key, fill, d, line, op) { if (op == null) op = 1; if (d && op > 0.02) parts[name].push([name + key, fill, d, line || 0, op]); }; }
    [1, -1].forEach(function (z) {
      var p = into(z === s ? "legNear" : "legFar"), hip = [-3, 0, 14 * z, 15.5], knee = [42, 25, 57 * z, 12.6], foot = [33, 73, 59 * z, 9.4];
      p("s" + z, o.shoe, limb(still, [[30, 84, 59 * z, 9], [50, 87, 61 * z, 7.4]]));
      p("d" + z, o.leg[1], limb(still, [hip, knee, foot], 1, 0.4));
      p("l" + z, o.leg[0], limb(still, [hip, knee, foot]));
    });
    var p = into("body");
    p("t", o.top[0], limb(v, [[0, -2, -9, 15], [-1, -84, -17, 13], [-1, -84, 17, 13], [0, -2, 9, 15], [0, -2, -9, 15]]) + limb(v, [[0, -2, 0, 17], [-1, -84, 0, 16]]));
    p("c", o.top[1], limb(v, [[1, -99, -4, 9.4], [1, -99, 4, 9.4]]));
    p("n", k[1], limb(v, [[2, -103, 0, 8.4], [3, -112, 0, 8.4]]));
    head(into("head"), o, k, inside(v, 2, -102, 0, 1.14, rad(47), 0), t);
    [1, -1].forEach(function (z) {
      var up = o.wave && z === 1, q = into(up ? "armUp" : z === s ? "armNear" : "armFar"), S = [-1, -86, 20 * z];
      if (up) {
        var w = rad(waving(t) + 12), ray = function (g) { return [-0.72 * sin(g), -cos(g), 0.69 * sin(g)]; }, dir = ray(w), E = [-27, -108, 47], W = [E[0] + 40 * dir[0], E[1] + 40 * dir[1], E[2] + 40 * dir[2]], h = [W[0] + dir[0] * 9, W[1] + dir[1] * 9, W[2] + dir[2] * 9];
        q("h", k[0], limb(v, [P4(W, 5.6), P4(h, 6.4)]) + [-0.62, -0.22, 0.18, 0.56].map(function (g) { var u = ray(w + g); return limb(v, [[h[0] + u[0] * 4, h[1] + u[1] * 4, h[2] + u[2] * 4, 2.7], [h[0] + u[0] * 14, h[1] + u[1] * 14, h[2] + u[2] * 14, 2.2]]); }).join(""));
        q("d", o.top[1], limb(v, [P4(S, 11.5), P4(E, 9.6), P4(W, 7.6)], 1, 0.45));
        q("a", o.top[0], limb(v, [P4(S, 11.5), P4(E, 9.6), P4(W, 7.6)]));
      } else {
        var y = z > 0 ? -44 : -58; if (o.wave) y = -46;
        arm(q, "a", v, S, [29, y + 1, 9 * z + y * lean], [-0.3, 0.8, 0.6 * z], o, [[35, y, 9 * z + y * lean, 7.6], [43.5, y, 4 * z + y * lean, 6.8]]);
      }
    });
    return parts;
  }
  var HAIRLINE = {                       /* how far the hair stays from the middle of the face: forehead, sides, neck */
    short: [66, 82, 94], curl: [66, 80, 92], pig: [68, 84, 92], puffs: [66, 84, 92], bob: [51, 74, 86]
  };
  function head(p, o, k, v, t) {
    var S = [1, -36, 0, 21], J = [4.2, -14.6, 0, 12.6], F = 0.94, H = HAIRLINE[o.hair], hair = o.h[0], front = -v.s, side = v.c >= 0 ? 1 : -1, back = "", over = "", i;
    var shell = [0.2, -36.6, 0, 22.6];
    function lock(P, z, f) { if (z * v.c - P[0][0] * v.s * 0.02 > 0) over += limb(v, P, f); else back += limb(v, P, f); }
    if (o.hair === "bob") {
      [1, -1].forEach(function (z) { lock([[-5, -38, 19.5 * z, 7.5], [-4, -22, 20 * z, 7], [-3, -8, 18.5 * z, 6]], z); });
      var nape = limb(v, [[-10, -34, 0, 15], [-13, -20, 0, 13], [-13, -9, 0, 10]]) + limb(v, [[-12, -10, -9, 8.5], [-12, -10, 9, 8.5]]);
      if (front > 0) back += nape; else over += nape;
    }
    if (o.hair === "pig") [1, -1].forEach(function (z) { lock([[-12, -46, 17 * z, 6], [-20, -40, 26 * z, 6.4], [-23, -25, 28 * z, 4.6], [-24, -17, 27 * z, 2.2]], z); });
    if (o.hair === "puffs") [1, -1].forEach(function (z) { lock([[-4, -56, 17 * z, 11.5]], z); });
    if (o.hair === "curl") {
      for (i = 0; i < 17; i++) {
        var y = 1 - 1.32 * (i + 0.5) / 17, g = i * 2.39996, u = [sq(1 - y * y) * cos(g), -y, sq(1 - y * y) * sin(g)];
        if (u[0] > 0.45 && u[1] > -0.62) continue;
        var ball = [[S[0] + u[0] * 21, S[1] + u[1] * 21.5, u[2] * 20, 7.4]];
        if (u[2] * v.c - u[0] * v.s > 0) over += limb(v, ball); else back += limb(v, ball);
      }
    }
    function ear(z) { var f = z === side, c = v.at(-1, -28, 21 * z), a = v.k * (1.6 + 3.6 * abs(v.c)); p("e" + z, k[0], ring0(c[0], c[1], a, 6 * v.k)); if (f && abs(v.c) > 0.35) p("i" + z, k[1], "M" + n(c[0] - 1.6 * v.k * v.c * z) + " " + n(c[1] - 2.4 * v.k) + "q" + n(2.6 * v.k * v.c * z) + " " + n(0.4 * v.k) + " " + n(1.6 * v.k * v.c * z) + " " + n(4 * v.k), 1.3 * v.k); }
    if (back) p("b", hair, back);
    if (o.hair !== "bob") ear(-side);
    p("s", k[0], limb(v, [S, J], F) + limb(v, [[20.6, -24, 0, 3.6]]));
    [1, -1].forEach(function (z) {
      p("r" + z, k[2], mark(v, J, F, rad(52) * z, rad(-22), 4.4, 4.2), 0, 0.2);
      p("y" + z, INK, mark(v, S, F, rad(22) * z, rad(20), 2, 2.4));
      p("w" + z, o.brow, trace(v, S, F, [[rad(12) * z, rad(1)], [rad(17) * z, rad(-1.4)], [rad(23) * z, rad(-2.4)], [rad(29) * z, rad(-1.4)], [rad(34) * z, rad(1.4)]]), 1.9 * v.k);
    });
    p("n", k[1], trace(v, [1, -36, 0, 23.6], F, [[rad(-7), rad(37)], [0, rad(40)], [rad(7), rad(37)]]), 1.5 * v.k);
    var lip = [], m; for (i = -4; i <= 4; i++) lip.push([rad(9 * i), rad(-9)]); for (i = 3; i >= -3; i--) lip.push([rad(9 * i), rad(-9 + 34 * sq(1 - i * i / 16))]);
    m = trace(v, J, F, lip, true); p("m", "#ffffff", m); p("u", k[2], m, 1.1 * v.k);
    p("h", hair, behindFace(v, shell, F, rad(40), function (a) { var c = cos(a); return rad(c > 0 ? H[1] + (H[0] - H[1]) * c * c : H[1] + (H[2] - H[1]) * c * c); }), "evenodd");
    if (o.hair !== "bob") ear(side);
    if (over) p("o", hair, over);
    p("g", o.h[1], [1, -1].map(function (z) { return trace(v, [0.2, -36.6, 0, 22.8], F, [[rad(62) * z, rad(-50)], [rad(78) * z, rad(-49)], [rad(94) * z, rad(-45)], [rad(108) * z, rad(-39)], [rad(122) * z, rad(-31)], [rad(136) * z, rad(-20)]]); }).join(""), 1.5 * v.k);
  }

  var ANIMAL = [
    { kind: "horse", c: "#fffdf8", d: "#e6e2d6", m: "#f2b06a", s1: "#6fb3a7", s2: "#4f8f86", n: "#cfc3ae" },
    { kind: "giraffe", c: "#fbe3c4", d: "#f2b06a", m: "#f2b06a", s1: "#8ecabe", s2: "#4f8f86", n: "#d99a5c" },
    { kind: "horse", c: "#addad0", d: "#8ecabe", m: "#fffdf8", s1: "#f7c98e", s2: "#e0964f", n: "#6fb3a7" },
    { kind: "lion", c: "#f7c98e", d: "#f2b06a", m: "#e0964f", s1: "#8ecabe", s2: "#4f8f86", n: "#a9673a" },
    { kind: "horse", c: "#fffdf8", d: "#e6e2d6", m: "#6fb3a7", s1: "#f7c98e", s2: "#e0964f", n: "#cfc3ae" },
    { kind: "horse", c: "#fbe3c4", d: "#efcfa3", m: "#4f8f86", s1: "#6fb3a7", s2: "#3f6f69", n: "#d3a673" }
  ];
  var LEGS = {
    horse: [[[22, 4, 7.5, 8.5], [42, 14, 7.5, 5.4], [38, 29, 7, 3.8]], [[-28, 2, 7, 11], [-38, 22, 7.5, 6], [-52, 28, 7, 3.8]], [[18, 6, -7.5, 8], [34, 24, -7.5, 5], [24, 36, -7, 3.6]], [[-24, 6, -7, 9], [-26, 26, -7.5, 5.4], [-39, 36, -7, 3.6]]],
    giraffe: [[[20, 2, 7, 8], [36, 18, 7, 5], [32, 34, 6.5, 3.5]], [[-28, 0, 6.5, 10], [-35, 22, 7, 5.4], [-47, 32, 6.5, 3.5]], [[16, 4, -7, 7.5], [26, 24, -7, 4.6], [18, 38, -6.5, 3.4]], [[-24, 4, -6.5, 8], [-24, 26, -7, 4.8], [-35, 38, -6.5, 3.4]]],
    lion: [[[20, 3, 7.5, 9], [40, 13, 7.5, 6], [39, 28, 7, 4.8]], [[-28, 2, 7, 11.5], [-38, 21, 7.5, 6.4], [-50, 28, 7, 4.8]], [[16, 6, -7.5, 8.5], [32, 22, -7.5, 6], [26, 35, -7, 4.6]], [[-24, 6, -7, 9.5], [-24, 26, -7.5, 6], [-36, 35, -7, 4.6]]]
  };
  var TRUNK = { horse: [[-24, -1, 0, 16], [0, 1, 0, 15.5], [20, -3, 0, 15.5]], giraffe: [[-24, -2, 0, 14.5], [0, -2, 0, 14.5], [18, -7, 0, 14.5]], lion: [[-24, -1, 0, 15.5], [0, 0, 0, 15], [18, -4, 0, 15.5]] };
  var UP = [0, -1], WIDE = 0.88;

  function hoof(P) {                     /* a small block with its two lower corners rounded off */
    var A = P[1], B = P[2], C = P[3], D = P[0], at = function (p, q, x) { return n(mix2(p[0], q[0], x)) + " " + n(mix2(p[1], q[1], x)); };
    return "M" + at(D, D, 0) + "L" + at(A, A, 0) + "L" + at(A, B, 0.72) + "Q" + at(B, B, 0) + " " + at(B, C, 0.18) + "L" + at(B, C, 0.82) + "Q" + at(C, C, 0) + " " + at(C, D, 0.28) + "Z";
  }
  function mix2(p, q, x) { return p + (q - p) * x; }

  function draw(i, q, bob, t) {
    var A = ANIMAL[i], out = [], a = view(q, 0, bob, 0.94, 0), f = -a.s, front = Math.max(0, f), away = f < 0, side = a.c >= 0 ? 1 : -1, trunk = TRUNK[A.kind], R = rider(RIDER[i], a, t);
    function put(key, fill, d, line, op) { if (op == null) op = 1; if (d && op > 0.02) out.push([key, fill, d, line || 0, op]); }
    function add(L) { if (L) out.push.apply(out, L); }
    function pole(y0, y1, key) { put("p" + key, "#f7c98e", "M-2.6 " + n(y0) + "H2.6V" + n(y1) + "H-2.6Z"); put("q" + key, "#fdeccf", "M-2.6 " + n(y0) + "H-.9V" + n(y1) + "H-2.6Z"); }
    var parts = KIND[A.kind](A, a, f, front, side);
    if (!away) parts.tail(put); else parts.neck(put);
    pole(0, 60, "a");
    var ends = [];
    LEGS[A.kind].map(function (L, j) { return [(L[0][2] * a.c - L[0][0] * a.s), L, j]; }).sort(function (x, y) { return x[0] - y[0]; }).forEach(function (e) {
      if ((e[1][0][0] > 0) === !away) ends.push(e); else leg(e);
    });
    function leg(e) {
      var L = e[1], E = L[2], K = L[1], dx = E[0] - K[0], dy = E[1] - K[1], l = sq(dx * dx + dy * dy), r = E[3];
      var tone = mix(A.c, A.d, 1 - ease((e[0] + 7) / 14)), p = a.at(E[0] + dx / l * 2, E[1] + dy / l * 2, E[2]), g = -Math.atan2(dx * a.c, dy) * 0.45, h = a.k * (r + 0.3);
      if (A.kind === "lion") put("h" + e[2], tone, limb(a, [[E[0] + 1, E[1] + 1.5, E[2], r + 0.6], [E[0] + 5, E[1] + 2.6, E[2], r - 0.6]]));
      else put("h" + e[2], A.s2, hoof([[-h, -1], [h, -1], [h * 1.1 + a.c * 0.7, 4.6], [-h * 1.1 + a.c * 0.7, 4.6]].map(function (o) { return [p[0] + o[0] * cos(g) - o[1] * sin(g), p[1] + o[0] * sin(g) + o[1] * cos(g)]; })));
      put("l" + e[2], tone, limb(a, L));
    }
    var turned = abs(f) > (away ? (a.c > 0 ? 0.8 : 0.4) : (a.c > 0 ? 0.96 : 0.93));
    var raised = 12 * a.c + 6.7 * a.s > 0;
    if (!raised) add(R.armUp);
    add(!turned || away ? R.armFar : 0);
    if (away) { if (turned) add(R.armNear); pole(-156, 0, "b"); }
    if (f > 0.12) parts.cantle(put);
    add(R.body); add(R.head);
    if (!away) { pole(-156, 0, "b"); if (turned) add(R.armFar); }
    if (!turned || !away) add(R.armNear);
    if (raised) add(R.armUp);
    if (f <= 0.12) parts.cantle(put);
    if (parts.over && !away) parts.neck(put);
    var M = [0, trunk[1][1], trunk[1][3]], T0 = trunk[0], T2 = trunk[2], tone = mix(A.c, A.d, A.kind === "giraffe" ? 0 : 0.14 * front), mid = [-17, M[1], M[2]], end = [11, M[1] - 0.6, M[2]];
    function to(d) { return function (x) { return rad(d(x)); }; }
    function rim(key, fill, X, half, more) { put(key, fill, X.map(function (x) { for (var L = [], i = -10; i <= 10; i++) { var g = rad(half * i / 10), e = M[2] * more; L.push(a.at(x, M[1] - e * cos(g), e * WIDE * sin(g))); } return poly(a.s > 0 ? L.reverse() : L); }).join("")); }
    rim("cr", A.s1, [-17, 11], 112, 1.075); rim("cq", A.s2, [-11, 6], 66, 1.12);
    add(R.legFar); if (abs(f) < 0.9) ends.forEach(leg);
    put("t", tone, limb(a, trunk, WIDE));
    put("tb", A.d, band(a, [-15, M[1], M[2]], [13, M[1] - 0.4, M[2]], UP, WIDE, 0, 1, to(function (x) { return 180 - 48 * sq(1 - (2 * x - 1) * (2 * x - 1)); }), to(function (x) { return 180 + 48 * sq(1 - (2 * x - 1) * (2 * x - 1)); }), 1, 10), 0, 0.75);
    if (away) parts.chest(put); else parts.rump(put);
    put("c1", A.s1, band(a, mid, end, UP, WIDE, 0, 1, to(function (x) { return -110 - 8 * sin(x * PI); }), to(function (x) { return 110 + 8 * sin(x * PI); }), 1.045, 8));
    put("c2", A.s2, band(a, [-13, M[1], M[2]], [8, M[1] - 0.6, M[2]], UP, WIDE, 0, 1, to(function (x) { return -46 - 26 * sin(x * PI); }), to(function (x) { return 46 + 26 * sin(x * PI); }), 1.08, 8));
    if (parts.over && away) parts.over(put);
    add(R.legNear); if (abs(f) >= 0.9) ends.forEach(leg);
    if (away) { put("te", tone, behindFace(a, T0, WIDE, 0, function () { return Math.acos((-17.5 - T0[0]) / T0[3]); }), "evenodd"); parts.rump(put); parts.tail(put); }
    else { put("te", tone, behindFace(a, T2, WIDE, PI, function () { return Math.acos((T2[0] - 11.5) / T2[3]); }), "evenodd"); parts.chest(put); (parts.over || parts.neck)(put); }
    return out;
  }

  var KIND = {
    horse: function (A, a, f, front, side) {
      var N0 = [24, -13, 11.6], N1 = [38, -36, 8.5], H0 = [38, -38, 0, 9], H1 = [55, -29, 0, 6], H2 = [58, -27, 0, 5.4], CREST = [-0.87, -0.5], NF = 0.8, HF = 0.82, up = [-0.47, -0.88];
      var reinP = function (z) { return [[50.5, -28.6, 6.1], [44, -21.4, 8.6], [36, -17.4, 10.8], [27, -18.8, 12], [17, -19.8, 11.6], [9, -18.8, 10.8]].map(function (p) { return [p[0], p[1], p[2] * z]; }); };
      function cheek(put, z) { put("cs" + z, A.s2, poly([[50.5, -28.8, 6], [44, -31, 8.1], [37.5, -36, 8.4], [33, -44, 6.8]].map(function (p) { return a.at(p[0], p[1], p[2] * z); }), true), 1.8); }
      function rein(put, z) { put("rn" + z, A.s2, poly(reinP(z).map(function (p) { return a.at(p[0], p[1], p[2]); }), true), 2); }
      return {
        tail: function (put) { put("tl", A.m, limb(a, curve([[-39.4, -8, 0, 1.8], [-45, -10, 0, 4.6], [-52, -3, 0, 6], [-54, 9, 0, 6], [-57.5, 19, 0, 4.2], [-65, 25, 0, 1]]))); },
        cantle: function (put) { put("ct", A.s2, limb(a, [[-16.2, -16.5, -7, 2.4], [-17, -18.6, 0, 2.6], [-16.2, -16.5, 7, 2.4]])); },
        rump: function () {},
        chest: function (put) {
          var C = [20, -3, 0, 15.9], L = []; for (var i = -7; i <= 7; i++) L.push([rad(13.5 * i), rad(34 - 24 * i * i / 49)]);
          put("bs", A.s2, trace(a, C, WIDE, L), 2.1); put("ro", A.s1, mark(a, C, WIDE, 0, rad(34), 3.4, 3.4)); put("rp", A.m, mark(a, C, WIDE, 0, rad(34), 1.6, 1.6));
        },
        neck: function (put) {
          var crest = [[16.5, -21, 5.4], [18.5, -28, 6], [22, -35, 6.2], [26.5, -42, 5.8], [32, -46.5, 4.6]];
          put("m1", A.m, crest.map(function (p, j) { return limb(a, [[p[0], p[1], -3.2, p[2]], [p[0], p[1], 3.2, p[2]]]); }).join(""));
          rein(put, -side);
          put("n", mix(A.c, A.d, 0.14 * front), limb(a, [[N0[0], N0[1], 0, N0[2]], [N1[0], N1[1], 0, N1[2]]], NF));
          [side, -side].forEach(function (z) { put("ea" + z, A.c, limb(a, [[34.5, -45, 4.4 * z, 3.4], [35.5, -51, 5.2 * z, 2.4], [36, -57, 5.6 * z, 0.6]])); put("ei" + z, A.n, f > 0.15 ? limb(a, [[37, -47, 4.8 * z, 1.4], [36.6, -53.5, 5.4 * z, 0.5]]) : "", 0, 0.9 * ease((f - 0.15) * 3)); });
          var sh = 1.3 * ease((f + 0.4) / 0.4) + 1.4 * front;
          put("hd", A.d, sh > 0.05 ? limb(a, [H0, H1, H2], HF, sh) : "");
          cheek(put, -side);
          put("hh", A.c, limb(a, [H0, H1, H2], HF));
          cheek(put, side);
          var edge = function (x) { return rad(26 + 56 * sin(Math.min(1, 0.18 + x * 0.95) * PI * 0.62) + 9 * abs(sin(x * PI * 3.2))); };
          put("m2", A.m, band(a, N0, N1, CREST, NF, 0.3, 1.26, function (x) { return -edge(x); }, edge, 1.05, 16));
          put("fl", A.m, limb(a, [[36, -47, 0, 4], [42.5, -45.2, 0, 3.4], [47, -40, 0, 1.6]]));
          var T0 = [38, -38, 9], T1 = [55, -29, 6];
          put("nb", A.s2, strap(a, T0, T1, up, HF, 0.74, 1.04), 1.8);
          [1, -1].forEach(function (z) {
            put("ey" + z, INK, mark(a, [40, -37.4, 0, 9], HF, rad(62) * z, rad(-6), 1.9, 2.1));
            put("no" + z, A.n, mark(a, H2, HF, rad(34) * z, rad(-12), 1.3, 1.1));
          });
          var L = []; for (var i = -6; i <= 6; i++) L.push([rad(13 * i), rad(30 - 14 * i * i / 36)]);
          put("mo", A.n, trace(a, H2, HF, L), 1.2);
          rein(put, side);
        }
      };
    },
    giraffe: function (A, a, f, front, side) {
      var N0 = [22, -18, 10.6], N1 = [36, -56, 7.4], N2 = [39, -70, 6.6], H0 = [39, -73, 0, 7.6], H1 = [55, -66, 0, 5], CREST = [-0.94, -0.34], NF = 0.86, HF = 0.86;
      function dab(put, key, C, flat, az, el, r) { put(key, A.d, spot(a, C, flat, az, el, r * 1.12, az * 2.3 + el)); }
      return {
        tail: function (put) { put("tl", A.d, limb(a, [[-37, -8, 0, 1.6], [-41.5, -3, 0, 1.6], [-44, 6, 0, 1.6], [-44, 14, 0, 1.6]]) + limb(a, [[-44, 15, 0, 3], [-44.5, 19, 0, 3.6]])); },
        cantle: function (put) { put("ct", A.s2, limb(a, [[-16.2, -16, -6.5, 2.4], [-17, -18, 0, 2.6], [-16.2, -16, 6.5, 2.4]])); },
        rump: function (put) {
          var B = [-24, -2, 0, 14.7]; [[62, -12, 3.6], [96, -44, 3.8], [112, 8, 3.6], [140, -24, 3.8], [146, 15, 3.2]].forEach(function (s, j) { [1, -1].forEach(function (z) { dab(put, "b" + j + z, B, WIDE, rad(s[0]) * z, rad(s[1]), s[2]); }); });
        },
        chest: function (put) {
          var C = [18, -7, 0, 14.7]; [[72, 24, 3.4], [34, 34, 3.4]].forEach(function (s, j) { [1, -1].forEach(function (z) { dab(put, "k" + j + z, C, WIDE, rad(s[0]) * z, rad(s[1]), s[2]); }); });
        },
        neck: function (put) {
          var tube = [[N0[0], N0[1], 0, N0[2]], [N1[0], N1[1], 0, N1[2]], [N2[0], N2[1], 0, N2[2]]];
          put("n", A.c, limb(a, tube, NF));
          [[0.2, 76, 4.3], [0.36, 112, 3.8], [0.34, 26, 3.6], [0.52, 70, 3.9], [0.62, 138, 3.4], [0.74, 34, 3], [0.8, 96, 3.3], [0.98, 66, 2.8]].forEach(function (s, j) {
            [1, -1].forEach(function (z) { var r = N0[2] + (N1[2] - N0[2]) * s[0], C = [N0[0] + (N1[0] - N0[0]) * s[0], N0[1] + (N1[1] - N0[1]) * s[0], 0, r]; dab(put, "s" + j + z, C, NF, rad(180 - s[1]) * z, 0, s[2]); });
          });
          put("m2", A.d, band(a, N0, N1, CREST, NF, 0.12, 1.2, function () { return -rad(15); }, function () { return rad(15); }, 1.05, 8));
          [side, -side].forEach(function (z) { put("ea" + z, A.c, limb(a, [[34.5, -76, 5.5 * z, 2.8], [31, -79, 10 * z, 2.8], [28.5, -80, 14 * z, 1]])); put("ho" + z, A.d, limb(a, [[37.5, -78, 3 * z, 1.5], [37.5, -88, 4 * z, 1.4]])); put("hk" + z, A.s2, limb(a, [[37.6, -90, 4.2 * z, 2.9]])); });
          var sh = 1.1 * ease((f + 0.4) / 0.4) + 1.2 * front;
          put("hd", A.d, sh > 0.05 ? limb(a, [H0, H1], HF, sh) : "", 0, 0.6);
          put("hh", A.c, limb(a, [H0, H1], HF));
          put("mz", A.d, limb(a, [[56.4, -65.4, 0, 3.9]], 1), 0, 0.35 * ease((f + 0.2) * 4));
          [1, -1].forEach(function (z) { put("ey" + z, INK, mark(a, [40.5, -72.6, 0, 7.6], HF, rad(64) * z, rad(-14), 1.8, 2)); put("no" + z, A.n, mark(a, H1, HF, rad(32) * z, rad(-14), 1.1, 1)); });
          var L = []; for (var i = -6; i <= 6; i++) L.push([rad(13 * i), rad(34 - 14 * i * i / 36)]);
          put("mo", A.n, trace(a, H1, HF, L), 1.2);
        }
      };
    },
    lion: function (A, a, f, front, side) {
      var M = [30, -27, 0, 22.3], open = 76 - 38 * ease((-f - 0.05) / 0.6), F0 = [42, -29, 0, 12.6], F1 = [51.5, -23.5, 0, 7.6];
      function face(put) { put("fs", A.d, limb(a, [F0, F1], 1, 0.9 + 0.8 * front)); put("ff", A.c, limb(a, [F0, F1])); }
      function muzzle(put) {      /* the face, the hood around it, the ears */
        if (f > -0.85) face(put);
        put("ho", A.m, behindFace(a, M, 1, 0.1, function (g) { return rad(open + 6 * abs(sin(4.5 * g))); }) + (f > -0.3 ? behindFace(a, M, 1, 0.1, function (g) { return rad(109 + 26 * cos(g)); }) : ""), "evenodd");
        [side, -side].forEach(function (z) { put("ea" + z, A.c, limb(a, [[33, -46, 12 * z, 4.6]])); put("ei" + z, A.d, f > 0 ? limb(a, [[35.4, -45.6, 12.2 * z, 2.5]]) : "", 0, ease(f * 4)); });
        if (f < -0.5) return;
        var i, N = [55, -21.6, 0, 4.6];
        [1, -1].forEach(function (z) { put("ey" + z, INK, mark(a, F0, 1, rad(34) * z, rad(-14), 1.9, 2.2)); });
        put("wh", "#fdeccf", limb(a, [[55, -21.6, 0, 4.4]]), 0, ease((f + 0.44) * 3));
        put("no", A.n, mark(a, F1, 1, 0, rad(-28), 3.2, 2.1));
        put("nl", A.n, trace(a, N, 1, [[0, rad(-30)], [0, rad(20)]]), 1.1);
        var L = []; for (i = -5; i <= 5; i++) L.push([rad(15 * i), rad(20 + 16 * abs(sin(i / 5 * PI)))]);
        put("mo", A.n, trace(a, N, 1, L), 1.1);
      }
      return {
        tail: function (put) { put("tl", A.c, limb(a, curve([[-37, -7, 0, 2.3], [-46, -10, 0, 2.3], [-54, -19, 0, 2.3], [-56, -29, 0, 2.3]]))); put("tt", A.m, limb(a, curve([[-56, -29, 0, 3.4], [-56.5, -35, 0, 5.2], [-56, -42, 0, 1]]))); },
        cantle: function (put) { put("ct", A.s2, limb(a, [[-16.2, -16, -7, 2.4], [-17, -18, 0, 2.6], [-16.2, -16, 7, 2.4]])); },
        rump: function () {}, chest: function () {},
        neck: function (put) {
          var ruff = limb(a, [M]), i;
          for (i = 0; i < 22; i++) { var x = 0.3 - 1.25 * (i + 0.5) / 22, g = i * 2.39996, r = sq(1 - x * x); ruff += limb(a, [[M[0] + x * 18.5, M[1] + r * cos(g) * 19, r * sin(g) * 18.5, 7.2]]); }
          for (i = 0; i < 9; i++) ruff += limb(a, [[34, M[1] + 19.5 * cos(i / 9 * 2 * PI), 19 * sin(i / 9 * 2 * PI), 7.4]]);
          put("ca", A.c, limb(a, [[18, -4, 0, 15], [27, -18, 0, 13]], WIDE));
          put("mn", A.m, ruff);
          if (f <= -0.3) muzzle(put);
        },
        over: function (put) {
          if (f <= -0.3) return;
          put("mo2", A.m, behindFace(a, [M[0], M[1], 0, 22.3], 1, rad(116), function (g) { return rad(26 + 7 * abs(sin(3.5 * g)) + 44 * ease(-f / 0.3)); }), "evenodd");
          muzzle(put);
        }
      };
    }
  };
  var NS = "http://www.w3.org/2000/svg", TURN = 27, BOB = 3.4, clock = 0, before = 0, frame = 0, gap = 16, cost = 0;
  var rides = Array.prototype.map.call(document.querySelectorAll(".park"), function (park) {
    return { park: park, back: park.querySelector(".cr-back"), front: park.querySelector(".cr-front"), menu: !!park.closest("#menu"), near: false, items: null };
  }).filter(function (r) { return r.back && r.front; });

  function build(r) {
    r.back.replaceChildren(); r.front.replaceChildren();
    r.items = ANIMAL.map(function () { return { g: document.createElementNS(NS, "g"), parts: {}, order: "" }; });
  }
  function paint(item, list) {
    var order = "", i, p, el, was;
    for (i = 0; i < list.length; i++) {
      p = list[i]; was = item.parts[p[0]]; order += p[0] + " ";
      if (!was) { el = document.createElementNS(NS, "path"); was = item.parts[p[0]] = { el: el }; }
      el = was.el;
      if (was.d !== p[2]) el.setAttribute("d", was.d = p[2]);
      if (was.c !== p[1] || was.l !== p[3]) {
        var line = typeof p[3] === "number" && p[3];
        el.setAttribute("fill", line ? "none" : p[1]);
        if (line) { el.setAttribute("stroke", p[1]); el.setAttribute("stroke-width", n(line)); }
        else if (p[3]) el.setAttribute("fill-rule", p[3]);
        was.c = p[1]; was.l = p[3];
      }
      if (was.o !== p[4]) el.setAttribute("opacity", n(was.o = p[4]));
    }
    if (order === item.order) return;
    item.order = order;
    var at = item.g.firstChild;
    for (i = 0; i < list.length; i++) { el = item.parts[list[i][0]].el; if (el === at) at = at.nextSibling; else item.g.insertBefore(el, at); }
    while (at) { el = at.nextSibling; item.g.removeChild(at); at = el; }
  }
  function show(on) {
    var all = ANIMAL.map(function (A, i) {
      var q = 2 * PI * ((clock / TURN + i / 6) % 1);
      return { i: i, z: cos(q), at: "translate(" + n(152 * sin(q)) + " " + n(9 * cos(q) - 72) + ")", list: draw(i, q, -8 * cos(2 * PI * (clock / BOB + i * 0.37)), clock) };
    }).sort(function (a, b) { return a.z - b.z; });
    on.forEach(function (r) {
      if (!r.items) build(r);
      var count = { back: 0, front: 0 };
      all.forEach(function (one) {
        var item = r.items[one.i], side = one.z < 0 ? "back" : "front";
        paint(item, one.list);
        item.g.setAttribute("transform", one.at);
        var there = r[side].childNodes[count[side]++];
        if (there !== item.g) r[side].insertBefore(item.g, there || null);
      });
    });
  }
  function seenNow() { var open = document.documentElement.classList.contains("menu-open"); return rides.filter(function (r) { return r.near && r.menu === open; }); }
  function step(now) {
    frame = 0;
    var on = seenNow();
    if (!on.length) { before = 0; return; }
    frame = requestAnimationFrame(step);
    if (before && now - before < gap - 4) return;
    if (before) clock += Math.min(0.1, (now - before) / 1000);
    before = now;
    var began = performance.now();
    show(on);
    cost += (performance.now() - began - cost) * 0.1;
    if (cost > 5) gap = 33;
  }
  function wake() { if (!frame) frame = requestAnimationFrame(step); }

  var eyes = new IntersectionObserver(function (list) {
    list.forEach(function (e) { rides.forEach(function (r) { if (r.park === e.target) r.near = e.isIntersecting; }); });
    wake();
  }, { rootMargin: "200px 0px" });
  rides.forEach(function (r) { eyes.observe(r.park); });
})();
